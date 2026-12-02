# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-02 01:30 – v0.69.3, Messingküste ohne Käfer in Welle 12, Kampagne, Seed 1 (SL-Agent)

| Bot `SOLID_M` | v0.69.2 | v0.69.3 | Befund |
|---|---|---|---|
| `spend` / `surplus` / Eisern `surplus` / `OPEN_M` | S 13 / S 2 / N W12 / N W14 | S 15 / S 14 / S 4 ♥ / N W14 | Ausbau lohnt, Mörser bleibt Pflicht |

## 2026-12-02 02:02 – v0.69.2, Kampagne Normal, Seeds 1/2/3/5 (alle gleich)

| Messung (Karten: Kohlental · Messing · Kupfer · Rost · Eisen) | Ergebnis | Befund |
|---|---|---|
| passiv / Hauptbot + `spend` | N W3 / S 20 · 13 · 19 · 15 · 13 ♥, 22–28 Min. | unverändert |
| Hauptbot ohne Ausbau | S 4 · S 13 · N W14 · N W15 · N W14, 551–983 Gold übrig | Ausbau ist Pflicht |
| Hauptbot + `surplus` (übriges Gold sofort in Ausbau) | S 20 · 2 · 19 · 15 · 10 ♥ | Messing bricht ein (Auftrag) |
| Hauptbot + `mixed` 0,5 / 1 / 2 Stufen je Turm | Kohlental S; Messing N W12; Kupfer S 19 / N W10 / N W10; Rost S 18 / S 14 / N W12; Eisen S 6 / S 3 / N W12 | Ausbau vor Neubau nur in Maßen |
| Bauliste fertig nach Welle | 13 · nie · 11 · 11 · 12; Gold am Wellenende 30–170 | Gold bis zur Schlussphase knapp |
| Kohlental W1–8 ohne Labor: 1 Kette + 4 / 5 / 6 / 8 Armbrüste | bereit in W8: 90 / 72 / 64 / 51 %; mit 6 Armbr. ab W5 83 → 64 % | 1 Kette trägt ca. 5 Armbrüste; QA-Befund ist Lesbarkeit |
| Eisenkessel Hauptbot W14 / W15 | 10 / 8 von 14 Türmen leer (Armbrüste 367 / 585 s); Stufe 2+2 = 4,3× Bolzen | Ausbau braucht Kette, kein Auftrag |
| Messing ohne Käfer in W12 (Vorschlag) | `spend` 15 · `surplus` 14 · Eisern `surplus` S 4 ♥ · `OPEN_M` N W14 · ≤ 8 Armbr. S 8 ♥ | Mörser bleibt Pflicht |

## 2026-12-02 00:30 – v0.68.4, Kohlental-Finale, Kampagne, Seed 1 (SL-Agent)

| Messung (Bot `LAB_K`) | vorher (Skelett 14) | jetzt (Skelett 13 + 6 Flieger + 16 Läufer ab 30 s + Boss) | Befund |
|---|---|---|---|
| Normal: `spend` / `mixed` / ohne Ausbau / `SOLID` | S 19 / S 10 / S 3 ♥ / N W14 | S 20 / S 17 / S 4 ♥ / N W14 | Bauen und Ausbauen behält den Stern |
| Eisern: `spend` / `mixed` | S 9 / N W14 | S 10 / S 7 ♥ | Eisern schaffbar mit dem Tutorial-Weg |
| Leicht: alle Bots | S 27–30 ♥ | S 28–30 ♥ | unverändert |
| Stärke Welle 13 → 14 (LP) | 4140 → 6865 | 4140 → 7213 | Finale bleibt stärkste Welle, aber verteilt |

Befund: Die Klippe kam von der Dichte (40 Läufer im Abstand 0,5 s), nicht von der Stärke. Mit 10–20 Läufern in der späten Gruppe steigt der Verlust gleichmäßig (`mixed` 20 → 11 ♥), vorher sprang er bei kleinen Änderungen von 15 auf 0 ♥.

## 2026-12-01 08:03 – v0.55.2, Kampagne Normal, Seeds 1–5 (alle gleich)

| Messung | Ergebnis | Befund |
|---|---|---|
| Alle 5 Karten: passiv / Hauptbot + `spend` / `mixed` | N W3 / S (19 · 13 · 19 · 15 · 13 ♥) / Kohlental S 10 ♥, sonst N W10–12 | unverändert, 22–28 Min. |
| Nebenbot + `spend` (`SOLID`, `OPEN_M`, `CROSSBOWS_K`, `WEST_R`, `NORTH_E`) | N W14 · W14 · W12 · W12 · W14 | jede Karte verlangt ihre Idee |
| 1. Lebensverlust Hauptbot / `SOLID` Kohlental | W14 · W10 · W7 · W7 · W8 / W10 | Käfer in W8/W10 treffen nur Bau ohne Forschung |
| Herausforderung, Hauptbot: Wert / Grenze / gehalten | Depots 5/4 nein · Armbr. 13/8 nein · Türme 10/12 ja · Depots 5/6 ja · Türme 14/16 ja | 3 von 5 Grenzen kosten nichts (Auftrag) |
| Kupferschlucht `TESLA_K` mit 7 / 8 / 10 / 12 Türmen | S 5 ♥ oder N W7–14 / S 19 / S 19 / S 17 ♥ | Turm-Grenze bindet nicht |
| Kupferschlucht 4 Armbrüste · Rostfluss 4 Depots | S 5 ♥ · S 7 ♥ | echter Verzicht |
| Eisenkessel `BOTH_E` mit 8 / 9 / 10 / 12 / 14 Türmen | S 2 / 15 / 17 / 6 / 13 ♥ | Ergebnis springt stark |
| Gold am Ende ohne `spend` | 472–983 | Ausbau-Gold nötig, sonst verschenkt |

## 2026-12-01 04:57 – v0.53.2, Kampagne Normal, Seeds 1–5 (alle gleich)

| Messung | Ergebnis | Befund |
|---|---|---|
| Alle 5 Karten: passiv / Hauptbot + `spend` / `mixed` | N W3 / S (19 · 13 · 19 · 15 · 13 ♥) / N W10–14 | unverändert seit v0.50.5, Dauer 22–28 Min. |
| 1. Lebensverlust (Hauptbot) | Kohlental W10 · Messing W10 · Kupfer W7 · Rost W7 · Eisen W8 | Druck kommt in der zweiten Hälfte |
| Meisterstufe erforscht (Liste / direkt nach Sparmunition) | nie–W15 / W11 · W14 · W12 · W13 · W14 | zu spät für Stufe 3 |
| Meisterstufe früh: Leben Kohlental / Rost / Eisen | 19 → 18 · 15 → 14 · 13 → 10 ♥ | Forschung ohne Nutzen (Auftrag) |
| Stufe 3 an 2 Armbrüsten (Meisterstufe 70 FP, Stufe 3 −35 %) | bezahlt erst W13–14, Leben ± Rauschen | Gold ist der Engpass |
| Messingküste `SOLID_M`: Stufe ≤ 2 / ≤ 1 | S 13 ♥ / S 13 ♥ | Herausforderung ohne Verzicht |
| Klassisch Kohlental `LAB_K`: ohne / mit Scharfschütze + Kadenz an 4 Armbrüsten | N W20 / N W24 | Stufe 3 wirkt in langen Partien |

Befund: Stufe 3 gehört in Klassisch, nicht in die Kampagne (Auftrag). Korrektur zu 01:57: Die Zeile „Stufe 3 ab Welle 11“ nutzte Gold, das der Bot ohne Stufe 3 nicht hat. Bolzenhagel als Falle ist nicht belegt.

## 2026-12-01 01:57 – v0.50.4, Kampagne Normal, Seeds 1–5 (alle gleich)

| Karte | passiv | Hauptbot ohne / mit `spend` | `mixed` | Nebenbot + `spend` | 1. Lebensverlust |
|---|---|---|---|---|---|
| Kohlental (`SOLID` / `LAB_K`) | N W3 | N W14 (441 G übrig) / N W14 · `LAB_K` S 4 ♥ / S 18 ♥ | N W14 | `LAB_K` S 18 ♥, 22,8 Min. | W14 (alle Bots) |
| Messingküste (`SOLID_M` / `OPEN_M`) | N W3 | S 13 ♥ / S 13 ♥, 27,9 Min. | N W12 | N W14 | W10 |
| Kupferschlucht (`TESLA_K` / `CROSSBOWS_K`) | N W3 | N W14 (790 G) / S 19 ♥, 22,1 Min. | N W10 | N W12 | W7 |
| Rostfluss (`BRIDGE_R` / `WEST_R`) | N W3 | N W15 (983 G) / S 15 ♥, 24,1 Min. | N W12 | N W12 | W7 |
| Eisenkessel (`BOTH_E` / `NORTH_E`) | N W3 | N W14 (551 G) / S 13 ♥, 22,9 Min. | N W12 | N W14 | W8 |
| Kohlental Stufe 3 ab Welle 11 (Bot `LAB_K` + Meisterstufe) | – | 2× Bolzenhagel N W14 · mit Durchschlag S 11 ♥ · 2× Scharfschütze S 19 ♥ · + Kadenz S 20 ♥ | – | Neubau S 18 ♥ | – |
| Abzeichen „je Gold“ Stufe 3 | – | Scharfschütze 0,39 · Bolzenhagel 1,07 · Großkaliber 1,20 · Tesla Pfad 2 0,65 | – | – | – |

Befund: Kohlental hat 13 Wellen ohne Druck, Welle 14 entscheidet (Auftrag). Auf Karte 2–5 verliert jeder Nur-Armbrust-Bot (W12–14): Jede Karte verlangt ihre neue Idee. Das Abzeichen „je Gold“ rät von Scharfschütze ab, die Simulation zeigt das Gegenteil. Bolzenhagel ohne Durchschlag ist gegen Panzerung eine Falle (noch kein Auftrag, Messung folgt).

## 2026-11-30 07:58 – v0.39.0, Kampagne Normal, Seeds 1–5 (alle gleich)

| Messung | Ergebnis | Befund |
|---|---|---|
| Kupferschlucht passiv / nur Armbrüste (`spend`) | N W3 / N W12 | passiv verliert |
| Kupferschlucht `TESLA_K` ohne / mit `spend` / `mixed` | N W14 (790 Gold übrig) / S 19 ♥, 22,1 Min. / N W10 | `mixed`: Bot baut nur 2 Spulen |
| `TESLA_K` + 3 Spulen (300 G) / + 5 Tesla-Stufen (280 G) / + Kette 1–2 ×2 (360 G) | S 14 ♥ / S 10 ♥ / S 14 ♥ | Ausbau nicht besser als Neubau |
| Gleich, Tesla-Preise 40/80/35: Kette 1–2 ×2 (240 G) | S 14 ♥ | Ausbau = Neubau für 80 % des Golds |
| `perGold` Stufe 1–2 | Armbrust 1,15–1,78 · Mörser 0,95–1,14 · Flamme 1,01–1,10 · Tesla 1,04–1,14 | Auftrag Tesla/Mörser |
| Messingküste `SOLID_M` / Kette C statt B (Forschung früh) | S 13 ♥, 27,9 Min. / N W12 | Kette C (160 FP nach Kette B) kommt zu spät, 2 Flammen ohne Schaden |
| Klassisch Kohlental `SOLID_D`, Schaden je Gold | Flamme 271 · Mörser 183 · Armbrust 128 · Tesla 42 | Flamme stark, aber in keinem Kampagnen-Bot |

## 2026-11-30 05:00 – v0.38.0, Armbrust-Ausbau (Game-Agent, nach Balance-Auftrag)

Armbrust: Doppelmagazin 20 Gold / `interval` ×0,6, Dreifachlauf 25 Gold / ×0,65, Langer Lauf 25 Gold. Messingküste Kampagne: Panzerkäfer ab Welle 12 (6/6/10/12), klassisch `hpRamp` 2 → 1,96.

| Karte | `spend` Normal | `mixed` Normal | Eisern (10 ♥) | Befund |
|---|---|---|---|---|
| Kohlental | S 18 ♥ (vorher 14) | S 5 ♥ (vorher N W14) | S 8 ♥ | Ziel erreicht |
| Messingküste | S 13 ♥ | N W12 | S 3 ♥ | Nur Armbrüste + Ausbau: N W14 (ohne Käfer S 14 ♥) |
| Kupferschlucht | S 19 ♥ | N W10 | S 9 ♥ | |
| Rostfluss | S 12 ♥ | N W12 | S 2 ♥ | |
| Eisenkessel | S 13 ♥ | N W12 | S 3 ♥ (vorher N W14) | |

Befund: Auf Karte 2–5 verliert `mixed`, weil der Bot Armbrüste ausbaut statt Mörser und Tesla zu bauen (Bot-Logik, kein Spielfehler). Mörser und Tesla mit derselben Frage noch offen. Klassisch Messingküste 40 Wellen: S 8 ♥, 79 Min.

## 2026-11-30 04:58 – v0.37.0, Kampagne Normal, Seeds 1–5 (alle gleich)

| Karte | passiv | Liste ohne Ausbau | Liste + Ausbau (`spend`) | erst Ausbau (`mixed`) | 6 Türme + Ausbau | 1. Lebensverlust |
|---|---|---|---|---|---|---|
| Kohlental | N W3 | S 4 ♥, 23,8 Min., 504 Gold übrig | S 14 ♥, 22,9 Min. | N W14 (15 T / 30 St.) | N W10 | W14 (Boss) |
| Messingküste | N W3 | S 14 ♥, 27,4 Min. | S 14 ♥, 27,4 Min. | N W14 | N W10 | W10 |
| Kupferschlucht | N W3 | N W14, 790 Gold übrig | S 19 ♥, 22,1 Min. | N W9 | N W10 | W7 |
| Rostfluss | N W3 | N W15, 983 Gold übrig | S 15 ♥, 24,7 Min. | N W9 | N W10 | W7 |
| Eisenkessel | N W3 | N W14, 551 Gold übrig | S 10 ♥, 23,3 Min. | N W12 | N W9 | W8 |

Befund: Bei gleichem Turm-Gold verliert „erst Ausbau“ gegen „erst Turm“ (Kohlental 1600 vs. 1550 Gold). Kein Kampagnen-Bot nutzt den Flammenwerfer (Karte 2–5 frei). Kohlental Welle 1–13 ohne Lebensverlust.
