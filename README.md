# Ons thuis updates

Een kleine Home Assistant-app die nieuwe versies van een bestaande lokale **Ons thuis**-installatie klaarzet. Vervolgens installeer je via Home Assistant met **Bijwerken**. Er wordt niet automatisch geïnstalleerd, opnieuw gebouwd of herstart.

De broncode van het gezinsdashboard staat in een **privérepository**. Deze openbare repository bevat uitsluitend de algemene update-app: geen avatars, gezinsgegevens, contacten of accounts.

## Eenmalig instellen

1. Maak een Home Assistant-back-up inclusief Ons thuis. Laat de huidige app geïnstalleerd.
2. Voeg bij **Instellingen → Apps → App Store → ⋮ → Repositories** deze URL toe:
   `https://github.com/rdegroot1/ons-thuis-updates`
3. Installeer **Ons thuis updates**. Laat de bron `rdegroot1/ons-thuis` en het interval van 60 minuten staan. Start de update-app en zet starten bij opstarten aan.
4. Open het **Logboek** van de update-app. Daar staat een regel die begint met `ssh-ed25519`. Dat is de openbare leessleutel, geen wachtwoord.
5. Open op GitHub de privérepository **rdegroot1/ons-thuis → Settings → Deploy keys → Add deploy key**. Plak die openbare sleutel, geef hem de naam *Home Assistant Ons thuis updates* en laat **Allow write access UIT**. De privésleutel blijft op Home Assistant in de opslag van de update-app.
6. Herstart alleen **Ons thuis updates** om meteen opnieuw te controleren. Zonder herstart probeert hij het na het ingestelde interval.
7. Wacht op het logbericht dat versie 0.27.34 klaarstaat. Open de **bestaande Ons thuis-app** en kies **Bijwerken**. Als Home Assistant het vraagt, maak je eerst de aangeboden back-up. Zet volledig automatisch installeren niet aan.
8. Open het dashboard opnieuw. Controleer agenda, contacten, parkeren en de gekozen speakers. De versie staat bij de appinformatie. Voor het iiyama-profiel: Instellingen → Dit scherm.

## Wat behouden blijft

De oorspronkelijke app blijft **local_ons_thuis**. De update-app vervangt alleen de bronmap `/addons/ons_thuis` en verandert de persoonlijke appopslag `/data` van Ons thuis niet. Het is geen verhuizing naar een andere app en er hoeft niets verwijderd te worden. De update-app heeft zijn eigen afzonderlijke `/data`-opslag voor de leessleutel, Git-downloads en reservekopieën van bronbestanden.

Een bestaande niet-standaard mapnaam of een installatie die al uit een andere repository komt wordt niet automatisch omgezet. De update-app stopt met een melding als de verwachte lokale app ontbreekt.

## Vrijgeven van versies

Het dashboard wordt alleen van de branch **stable** opgehaald. De privérepository bevat een workflow die tests, het releasebestand en de Docker-build controleert voordat een nieuwe commit naar stable gaat. Op Home Assistant wordt opnieuw elke bestandsgrootte en SHA-256 gecontroleerd en de serverimport getest vóór de bronmap wordt vervangen. Dit zijn controles op volledigheid; de alleen-lezen GitHub-sleutel en de vastgelegde GitHub-hostsleutels beschermen de verbinding. Wijzig schrijfrechten of GitHub-hostsleutels niet om een fout te omzeilen.

Niet bereikbaar, beschadigd, een oudere versie, foutieve paden of een mislukte serverimport: geen bronvervanging. Geen updateopdracht wordt automatisch aan de bestaande app gegeven. De update-app mag de App Store verversen en heeft daarvoor Supervisor-managerrechten plus schrijftoegang tot de lokale apps-map. De code gebruikt uitsluitend de vaste map `ons_thuis`.

## Herstel

Bij een geslaagde voorbereiding blijft een reservekopie van de vorige **bronbestanden** in de privéopslag van de update-app staan. Dit vervangt geen Home Assistant-back-up van agenda, contacten en instellingen.

Een onderbroken mapwissel wordt bij de volgende controle herkend. Ontbreekt alleen de doelmap, dan wordt de vorige map teruggezet. Bij een onduidelijke toestand blijven beide mappen bewaard en meldt het log dat handmatige controle nodig is. Verwijder dan geen app of opslag.

Is een geïnstalleerde dashboardversie defect, stop Ons thuis en herstel de eerder gemaakte Home Assistant-back-up. Start niet zowel een lokale als een tweede repository-installatie: dat kan dubbele geplande acties geven. Als terugval kun je ook het bekende Dropbox-pakket als bronbestanden terugzetten en de bestaande app opnieuw bouwen.

## Als Bijwerken grijs blijft

Werk **Ons thuis updates** bij naar **1.0.1** of nieuwer via de App Store. Laat de dashboard-app en beide gegevensopslagen geïnstalleerd. De SSH-sleutel hoeft niet opnieuw te worden aangemaakt. Start de update-app en lees de laatste melding:

- `Home Assistant bevestigt: geïnstalleerd 0.27.32, nieuwste 0.27.34`: de nieuwe versie is werkelijk door Supervisor herkend. Sluit een al open updatevenster en open de bestaande Ons thuis-app opnieuw.
- `Bronversie ... maar Home Assistant meldt nog nieuwste ...`: de bronbestanden zijn klaar, maar de App Store heeft ze nog niet erkend. Deel deze status en de relevante fout uit het Supervisor-logboek; ga niet verwijderen of opnieuw installeren.
- `Meerdere of afwijkende Ons thuis-bronbestanden`: er is bijvoorbeeld nog een kopie van een oude bronmap. Verwijder niet blind een map; controleer eerst welke bron de bestaande app gebruikt.

De reparatie raakt geen contacten, agenda, instellingen of andere appgegevens aan.

## Controle

`node --test tests/*.test.mjs` controleert bestandshashes, geblokkeerde paden, downgrades, importfouten, reservekopie, behoud van appgegevens, symlinks en onderbroken mapwissels. De echte Home Assistant-installatie is niet vanuit de ontwikkelomgeving benaderbaar; de eenmalige lokale aansluiting is nog nodig.

## Updateoverzicht in het dashboard

Vanaf dashboard 0.27.38 en update-app 1.0.2 toont Instellingen → Updates de voorbereiding en versiebevestiging. **Controleren** vraagt een nieuwe broncontrole aan. **Installeren in Home Assistant** opent de bestaande appinformatie; installeren en een eventuele back-up blijven daar handmatig. De interne statusverbinding publiceert geen hostpoort en geeft geen sleutels of inloggegevens terug. Werk de update-app één keer bij naar 1.0.2 om deze controleknop te gebruiken.
