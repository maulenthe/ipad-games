# Glossar – Wörter im Spiel

Alle Spieltexte stehen in `src/texts.js`.

| Wort | Bedeutung | Im Code |
|---|---|---|
| Reisender | ein Zeichen an einem Flughafen oder im Flugzeug; hohl = kein Weg | Eintrag in `waiting`, `load` |
| Halle | Warteplätze eines Flughafens (10, ausbaubar), in Fünfer-Gruppen. Nur das: Das Gebäude der Karriere heißt Hangar | `state.hall`, `hallOf` |
| Ring | Zeit, bis ein voller Flughafen überläuft | `city.ring` 0–1 |
| Route | Verbindung zweier Flughäfen, eine Farbe; gestrichelt = kein Flugzeug | `state.routes` |
| unten | freie Flugzeuge in der Leiste am unteren Rand | `plane.route === null` |
| Wochenende | eine von zwei Belohnungen | `state.choice`, `CONFIG.perks` |
| Fahne (Messe, Ferien) | kündigt viele Reisende an einem Flughafen an | `state.rush` |
| Kasse | Geld ab Level 3, ganze Tausend Euro | `state.cash` |
| Schildchen | Gewinn einer Route in dieser Woche | `route.profit` |
| Ausbau | Terminal (+6 Plätze), Zweite Bahn (halbe Zeit am Boden), nur an einem Flughafen | `CONFIG.build` |
| Einführung | der geführte erste Flug, nicht verlierbar | `CONFIG.intro`, `src/guide.js` |
| Dein Flughafen | die Karriere: ein Bild, das mit jedem Level wächst | `src/career.js` |
