# Hoe lang nog tot Kaprun

Aftelpagina voor de wintersport van 21 januari 2027. Gewone statische site zonder build, in de stijl van De Michel.

- `index.html`: aftellen, sneeuw, skigebied, liften, après-ski en lijsten.
- `onderweg.html`: kaart met de auto's en hun resterende rijtijd. Locatie delen staat uit tot je op de knop tikt.
- `snow.json`: het sneeuwbericht. `items.json`: waar de lijsten mee beginnen. `img/`: achtergrondfoto's.

## Groepslink
Met `?groep=CODE` delen vrienden de lijsten en locaties via Firebase. Zonder code werkt de pagina ook, maar blijven vinkjes op je eigen toestel. `?demo` toont verzonnen auto's.
**Zet de code nooit in deze repo**: wie hem heeft, ziet de locaties.

De regels maak je met `node make-rules.mjs <database.rules.json van michel> <code> <uitvoerbestand>`. Bewaar het uitvoerbestand buiten de repo en plak de inhoud in Firebase bij Realtime Database > Rules. De regels van De Michel blijven erin staan.

## Google Maps
Vul in `config.js` een sleutel in voor de Google-kaart en rijtijd met verkeer. Zonder sleutel: OpenStreetMap en een geschatte rijtijd. Beperk de sleutel in Google tot het adres van deze site.

## Testen
`node --test`
