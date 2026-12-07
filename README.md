# Kinderanästhesie-Rechner

Gewichtsbasierter Rechner für die Kinderanästhesie (Atemweg, Medikamente, Notfall, Infusion, Regional). Reines HTML/CSS/JS, offline-fähig über `sw.js`.

- Dosierungen: `app.js` (`DRUGS`, `EMERGENCY`, `PUMPS`)
- Nach jeder Änderung die Cache-Version in `sw.js` erhöhen.

Kein Medizinprodukt. Vor jeder Gabe Dosis, Konzentration und Patient prüfen.

## Dosis-Check

`cd tests && npm i jsdom@24 && node dosis-check.js ..` rechnet alle Medikamente für 3–100 kg durch, prüft Höchstdosen und rendert alle Reiter. Muss „alles ok“ ausgeben.
