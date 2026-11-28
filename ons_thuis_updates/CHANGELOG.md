# 1.0.2

Intern statusoverzicht voor het dashboard: voorbereiden, controleren, fout en door Home Assistant bevestigde versies. Een handmatige controle kan zonder herstart worden aangevraagd; dubbele aanvragen worden samengevoegd. Deze controle installeert of herstart de dashboard-app niet. Geen extra hostpoort of openbare sleutelgegevens in de statusrespons. De bestaande SSH-leessleutel en opslag blijven behouden.

# 1.0.1

De update-app bevestigt nu pas een nieuwe versie nadat Home Assistant zelf die versie teruggeeft. Een geslaagde App Store-herlaadopdracht alleen is niet voldoende. Bij een vastgelopen lokale wijzigingsdetectie wordt de tijdstempel van uitsluitend Ons thuis bijgewerkt en één keer opnieuw gecontroleerd. Dubbele bronmappen worden gemeld zonder ze te verwijderen. Een door Home Assistant geblokkeerde update wordt niet als klaar voorgesteld.

Na bijwerken van deze update-app blijft de bestaande SSH-leessleutel bewaard. Herstart de update-app zo nodig en lees de laatste versiebevestiging in het logboek.

# 1.0.0

Eerste versie: periodiek ophalen van gecontroleerde dashboardreleases uit een privérepository, alleen-lezen SSH-sleutel per installatie, behoud van de bestaande lokale app en gegevensopslag. Bestanden en runtime worden gecontroleerd vóór de bronwissel. Installeren blijft via de bestaande Home Assistant-knop Bijwerken.
