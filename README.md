# Kinderanästhesie-Rechner

Gewichtsbasierter Rechner für die Kinderanästhesie (Atemweg, Medikamente, Notfall, Infusion, Regional). Reines HTML/CSS/JS, offline-fähig über `sw.js`.

- Dosierungen: `app.js` (`DRUGS`, `EMERGENCY`, `PUMPS`)
- Nach jeder Änderung die Cache-Version in `sw.js` erhöhen und in `index.html` oben in der Updatehistorie (`#history`) einen kurzen Eintrag mit derselben Nummer, dem Datum und der für Anwender sichtbaren Änderung ergänzen. Der Dosis-Check schlägt fehl, wenn der Eintrag fehlt.

Kein Medizinprodukt. Vor jeder Gabe Dosis, Konzentration und Patient prüfen.

## Dosis-Check

`cd tests && npm i jsdom@24 && node dosis-check.js ..` rechnet alle Medikamente für 3–100 kg durch, prüft Höchstdosen und rendert alle Reiter. Muss „alles ok“ ausgeben.
