# Glossar – Wörter im Spiel

| Wort | Bedeutung | Im Code |
|---|---|---|
| Reisender | ein Zeichen an einem Flughafen oder im Flugzeug | Eintrag in `waiting`, `load` |
| Halle | Warteplätze eines Flughafens (10, ausbaubar) | `state.hall` |
| Ring | Zeit, bis ein voller Flughafen überläuft | `city.ring` 0–1 |
| Route | Verbindung zweier Flughäfen, eine Farbe | `state.routes` |
| Hangar | freie Flugzeuge, unten im Bild | `plane.route === null` |
| Umsetzen | Flugzeug auf eine andere Route ziehen | `movePlane` |
| Wochenende | eine von zwei Belohnungen | `state.choice`, `perks` |
| Andrang (Messe, Ferien) | viele Reisende auf einmal, vorher mit Fahne | `state.rush` |
| Kasse | Geld ab Level 3 | `state.cash` in Tsd. € |
