import {promises as fs} from 'node:fs';
import path from 'node:path';
import {execFile as execFileCb} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const execFile=promisify(execFileCb);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const compareVersions=(a,b)=>{const aa=a.split('.').map(Number),bb=b.split('.').map(Number);for(let i=0;i<3;i++){if(aa[i]!==bb[i])return aa[i]>bb[i]?1:-1;}return 0;};
export function configVersion(text){const version=/^version:\s*["']?(\d+\.\d+\.\d+)["']?\s*$/m.exec(text)?.[1];if(!version||!/^slug:\s*ons_thuis\s*$/m.test(text))throw Error('Geen geldige Ons thuis-configuratie.');return version;}
export function validateManifest(value){
 if(!value||value.format!==1||!/^\d+\.\d+\.\d+$/.test(value.version)||!Array.isArray(value.files)||!value.files.length||value.files.length>2000)throw Error('Ongeldig releasebestand.');
 const seen=new Set();let total=0;
 for(const item of value.files){
  if(!item||typeof item.path!=='string'||!/^ons_thuis\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(item.path)||item.path.split('/').some(x=>['data','node_modules'].includes(x))||seen.has(item.path)||!Number.isSafeInteger(item.size)||item.size<0||item.size>16*1024*1024||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('Ongeldige of dubbele releasebestanden.');
  if(/\/(?:options\.json|.*(?:token|secret|password|credentials)\.json)$/.test(item.path))throw Error('Privéopslag hoort niet in een release.');
  seen.add(item.path);total+=item.size;
 }
 if(total>64*1024*1024||!['config.yaml','Dockerfile','local-server.mjs','meal-shopping-selection.mjs'].every(f=>seen.has('ons_thuis/'+f)))throw Error('Onvolledig of te groot updatepakket.');
 return value;
}
const exists=async p=>{try{await fs.lstat(p);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}};
async function atomicJson(file,value){await fs.writeFile(file+'.tmp',JSON.stringify(value),{mode:0o600});await fs.rename(file+'.tmp',file);}
export async function stageRelease(manifest,readBlob,stage){
 validateManifest(manifest);await fs.mkdir(stage,{recursive:true,mode:0o700});
 for(const item of manifest.files){const bytes=Buffer.from(await readBlob(item.path));if(bytes.length!==item.size||sha(bytes)!==item.sha256)throw Error('Updatebestand komt niet overeen met de gecontroleerde release.');const file=path.join(stage,item.path.slice('ons_thuis/'.length));await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});await fs.writeFile(file,bytes,{mode:0o600,flag:'wx'});}
 if(configVersion(await fs.readFile(path.join(stage,'config.yaml'),'utf8'))!==manifest.version)throw Error('Versienummer komt niet overeen.');
}
export async function assertPlainTree(dir){const stat=await fs.lstat(dir);if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('De lokale appmap moet een gewone map zijn.');for(const item of await fs.readdir(dir,{withFileTypes:true})){if(item.isSymbolicLink()||(!item.isFile()&&!item.isDirectory()))throw Error('De lokale app bevat bijzondere bestanden; handmatige controle nodig.');if(item.isDirectory())await assertPlainTree(path.join(dir,item.name));}}
export function createInstaller({addons='/addons',data='/data',preflight=async()=>{}}={}){
 const target=path.join(addons,'ons_thuis'),stage=path.join(addons,'.ons-thuis-update-staging'),previous=path.join(addons,'.ons-thuis-update-previous'),journal=path.join(data,'update-journal.json');
 async function recover(){
  if(!await exists(journal)){if(await exists(previous))throw Error('Er staat een eerdere overdracht klaar; handmatige controle nodig.');return;}
  const record=JSON.parse(await fs.readFile(journal,'utf8'));
  if(record.format!==1||!['prepared','swapped'].includes(record.phase))throw Error('Overdrachtslog ongeldig; niets gewijzigd.');
  if(await exists(previous)){
   if(!await exists(target))await fs.rename(previous,target);
   else if(record.phase==='swapped'&&configVersion(await fs.readFile(path.join(target,'config.yaml'),'utf8'))===record.version)await fs.rm(previous,{recursive:true});
   else{throw Error('Overdracht onderbroken. Oude en nieuwe bronmap bewaard voor controle.');}
  }
  await fs.rm(stage,{recursive:true,force:true});await fs.unlink(journal);
 }
 async function install(manifest,readBlob){
  await fs.mkdir(data,{recursive:true,mode:0o700});await recover();
  // No new local app is installed silently, and no existing app data directory is touched.
  if(!await exists(target))throw Error('De bestaande lokale map /addons/ons_thuis ontbreekt. Installeer deze route alleen bij de bestaande lokale app.');
  await assertPlainTree(target);
  const current=configVersion(await fs.readFile(path.join(target,'config.yaml'),'utf8'));validateManifest(manifest);
  if(compareVersions(manifest.version,current)<=0)return {status:'unchanged',version:current};
  await fs.rm(stage,{recursive:true,force:true});
  try{
   await stageRelease(manifest,readBlob,stage);await preflight(stage);
   const backup=path.join(data,'source-backups',current+'-'+Date.now());await fs.mkdir(path.dirname(backup),{recursive:true,mode:0o700});await fs.cp(target,backup,{recursive:true,errorOnExist:true,force:false});
   await atomicJson(journal,{format:1,phase:'prepared',version:manifest.version});
   await fs.rename(target,previous);
   try{await fs.rename(stage,target);}catch(error){await fs.rename(previous,target);throw error;}
   await atomicJson(journal,{format:1,phase:'swapped',version:manifest.version});
   await fs.rm(previous,{recursive:true});await fs.unlink(journal);
   return {status:'prepared',version:manifest.version};
  }catch(error){if(!await exists(journal))await fs.rm(stage,{recursive:true,force:true});throw error;}
 }
 return {install,recover};
}
async function run(){
 process.umask(0o077);
 const options=JSON.parse(await fs.readFile('/data/options.json','utf8'));
 const repo=options.repository||'rdegroot1/ons-thuis';
 if(!/^[A-Za-z0-9-]+\/[A-Za-z0-9_-]+$/.test(repo))throw Error('Gebruik een GitHub-naam zoals eigenaar/repository.');
 const interval=Number.isInteger(options.interval_minutes)?Math.min(1440,Math.max(15,options.interval_minutes)):60;
 const key='/data/id_ed25519';
 if(!await exists(key))await execFile('ssh-keygen',['-t','ed25519','-N','','-C','ons-thuis-updates-read-only','-f',key]);
 console.log('Voeg deze OPENBARE sleutel éénmalig toe bij de privérepository → Settings → Deploy keys. Laat Allow write access UIT:');
 console.log((await fs.readFile(key+'.pub','utf8')).trim());
 const repoDir='/data/repository';await fs.mkdir(repoDir,{recursive:true,mode:0o700});
 const env={...process.env,GIT_TERMINAL_PROMPT:'0',GIT_SSH_COMMAND:'ssh -i /data/id_ed25519 -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=/app/github_known_hosts'};
 const git=async args=>(await execFile('git',['-C',repoDir,...args],{env,timeout:120000,maxBuffer:64*1024*1024,encoding:'buffer'})).stdout;
 if(!await exists(path.join(repoDir,'.git')))await git(['init']);
 try{await git(['remote','get-url','origin']);await git(['remote','set-url','origin','git@github.com:'+repo+'.git']);}catch{await git(['remote','add','origin','git@github.com:'+repo+'.git']);}
 const installer=createInstaller({preflight:async dir=>{await execFile(process.execPath,['--input-type=module','-e',"await import('./local-server.mjs')"],{cwd:dir,timeout:60000,maxBuffer:1024*1024});}});
 async function reloadStore(){const token=process.env.SUPERVISOR_TOKEN;if(!token)throw Error('Supervisor-toegang ontbreekt.');const response=await fetch('http://supervisor/store/reload',{method:'POST',headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(120000)});const body=await response.json();if(!response.ok||body.result!=='ok')throw Error('Bronbestanden staan klaar, maar App Store verversen is niet bevestigd.');}
 while(true){
  try{
   const token=process.env.SUPERVISOR_TOKEN;if(!token)throw Error('Supervisor-toegang ontbreekt.');
   const infoResponse=await fetch('http://supervisor/addons/local_ons_thuis/info',{headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
   const info=await infoResponse.json();if(!infoResponse.ok||info.result!=='ok'||typeof info.data?.version!=='string')throw Error('De bestaande lokale app local_ons_thuis is niet gevonden. Er wordt geen nieuwe app geïnstalleerd.');
   await installer.recover();await git(['fetch','--depth=1','origin','stable']);
   const commit=(await git(['rev-parse','FETCH_HEAD'])).toString('utf8').trim();if(!/^[a-f0-9]{40}$/.test(commit))throw Error('Ongeldige releaseverwijzing.');
   const manifest=validateManifest(JSON.parse((await git(['show',commit+':release.json'])).toString('utf8')));
   const result=await installer.install(manifest,file=>git(['show',commit+':'+file]));
   await reloadStore();
   console.log(result.status==='prepared'?'Versie '+result.version+' staat klaar. Kies in Home Assistant bij Ons thuis: Bijwerken.':'Bronversie '+result.version+' gecontroleerd. Installeren blijft handmatig.');
  }catch(error){
   // Child-process errors can include key paths and repository details; never log credentials or stderr.
   console.error(error?.code||error?.killed?'Ophalen of controle mislukt. Controleer de alleen-lezen deploy key en de bestaande lokale app; er is geen installatie uitgevoerd.':String(error.message||'Updatecontrole mislukt.'));
  }
  await new Promise(resolve=>setTimeout(resolve,interval*60000));
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))run().catch(()=>{console.error('Update-app kon niet starten. Controleer de configuratie.');process.exitCode=1;});
