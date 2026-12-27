# Hub Tycoon – Balance

Tabelle neu messen: `node games/hub-tycoon/tests/measure.mjs`. Messungen vor v0.83 galten der alten Wirtschaft (Git-Historie).

## 2026-12-26 – v0.86.0, Bot-Partien, 64 Seeds je Zeile

Geändert: Jet 270 → 280, Geld je Landung ganz gerundet. Keine Schranke gelockert.

| Level | Aktion alle 2 s / 6 s / 10 s: gewonnen von 64 | Sterne 1/2/3 (2-s-Bot) | ohne Ausbau |
|---|---|---|---|
| 1 | 64 / 63 / 63 | 1/4/59 | – |
| 2 | 61 / 58 / 55 | 6/38/17 | – |
| 3 | 62 / 53 / 28 | 16/37/9 | – |
| 4 | 60 / 47 / 20 | 20/34/6 | – |
| 5 | 64 / 54 / 39 | 9/38/17 | 58 Siege, 30/24/4 |
| 6 | 63 / 54 / 29 | 12/32/19 | 63 Siege, 26/36/1 |

Ein Sieg dauert 186–235 s Spielzeit. Nur warten verliert jedes Level nach 59–81 s. Die Einführung dauert 93–97 s, wenn man dem Finger folgt.

## 2026-12-25 – v0.83.0, Bot-Partien, 20 Seeds je Zeile

| Level | Aktion alle | gewonnen | Sterne 1/2/3 |
|---|---|---|---|
| 1 | 2 s / 6 s / 10 s | 20 / 20 / 20 | 0/1/19 · 0/5/15 · 1/5/14 |
| 2 | 2 s / 6 s / 10 s | 20 / 17 / 15 | 6/10/4 · 3/10/4 · 3/9/3 |
| 3 | 2 s / 6 s / 10 s | 20 / 18 / 11 | 0/15/5 · 4/11/3 · 6/4/1 |
| 4 | 2 s / 6 s / 10 s | 20 / 15 / 8 | 8/10/2 · 10/5/0 · 7/1/0 |

Dauer eines Siegs 188–233 s Spielzeit. Nur warten verliert Level 1 nach 81 s, Level 2–4 nach 59–78 s. Längste Zeit ohne sinnvolle Aktion: 18 s. Rote Ringe je Sieg (2-s-Bot): mindestens 8.
