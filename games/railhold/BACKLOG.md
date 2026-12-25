# Backlog Railhold

## Jetzt

**Übergabenotiz (v0.1.0, 25.12.):** Der Kern ist spielbar.
- `src/hand.js` = Zeichen-Hand (Modi new/end/mid/back/token, Feder am losen Ende), Tests in `tests/hand.test.js`.
- `src/sim/route.js` = Geometrie (gerade und 45°). `src/paint.js` malt Tal und Bauten, `src/render.js` zeichnet je Bild.
- Bilder: `assets/requests.json` bestellt 4 Bilder. `src/assets.js` lädt nur, was in `assets/ASSETS.md` steht. Nach der Ankunft Größe und Ausschnitt am Bild prüfen.
- Balance (20 Partien je Bot): warten fällt nach etwa 4,3 Min., starr im Mittel nach 9,3 Min. (1 Sieg), gut gewinnt 16.
- Offen gegen `VISION.md`: Brücke (braucht einen Fluss), Strom, Plünderer, Akte, Endlos.

- RH-002 v0.3 drei Waren, Plünderer, drei Akte
- RH-003 v0.5 Optik komplett, zweite Karte

## Ideen
- Die Belohnungs-Karten verdecken die Mitte der Karte. Netz während der Wahl sichtbar lassen.

## Erledigt
- RH-001 v0.1 Kern spielbar → v0.1.0
