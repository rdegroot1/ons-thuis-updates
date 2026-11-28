/* Alleen interne voortgang en een gecontroleerd verzoek om opnieuw te lezen.
   Geen sleutel, opties, bestanden of installatie-opdrachten via deze API. */
export function createUpdateStatus({now=()=>Date.now(),wake=()=>{},version='1.0.2'}={}){
 const state={format:1,helperVersion:version,phase:'starting',busy:false,checkedAt:null,lastSuccessAt:null,installedVersion:null,latestVersion:null,preparedVersion:null,confirmed:false,error:null};
 let requested=false,lastRequest=0;
 const stamp=()=>new Date(now()).toISOString();
 const snapshot=()=>({...state});
 function start(){requested=false;state.busy=true;state.phase='checking';state.error=null;}
 function prepared(value){if(/^\d+\.\d+\.\d+$/.test(value)){state.preparedVersion=value;state.phase='preparing';}}
 function confirm({installed,latest}){if(![installed,latest].every(v=>typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v))){fail();return;}state.busy=false;state.checkedAt=state.lastSuccessAt=stamp();state.installedVersion=installed;state.latestVersion=latest;state.confirmed=true;state.phase=installed===latest?'current':'available';state.error=null;}
 function fail(){state.busy=false;state.checkedAt=stamp();state.confirmed=false;state.phase='error';state.error='Updatecontrole niet bevestigd. De vorige bevestiging blijft herkenbaar; er wordt niets automatisch geïnstalleerd.';}
 function request(){if(state.busy||requested)return{status:'checking'};if(lastRequest&&now()-lastRequest<30000)return{status:'rate_limited'};lastRequest=now();requested=true;state.phase='queued';wake();return{status:'accepted'};}
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
 async function handle(req){const u=new URL(req.url);if(u.search)return reply({message:'Geen queryparameters.'},400);if(u.pathname==='/status'&&req.method==='GET')return reply(snapshot());if(u.pathname!=='/check'||req.method!=='POST')return reply({message:'Onbekende statusactie.'},405);if(req.headers.get('x-thuis-action')!=='app-updates'||!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return reply({message:'Open vanuit Ons thuis.'},403);let text=await req.text();if(text.length>100)return reply({message:'Ongeldige aanvraag.'},400);try{const data=JSON.parse(text);if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length)throw Error();}catch{return reply({message:'Ongeldige aanvraag.'},400);}const r=request();return reply(r,r.status==='rate_limited'?429:202);}
 return{snapshot,start,prepared,confirm,fail,request,handle,get requested(){return requested;}};
}
