# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-02 10:50 – v0.74.0, Talentbaum (SL), Kampagne Eisern, Hauptbot + `spend`

| Messung (Eisenkessel `BOTH_E` · Rostfluss `BRIDGE_R` · Messing `SOLID_M`, Eisern = 10 ♥) | Ergebnis | Befund |
|---|---|---|
| ohne Talente / alle 36 TP | 3 · 5 · 5 ♥ / 10 · 10 · 10 ♥ (Normal: Eisen 13 → 20) | alle Lecks zu |
| je ein Knoten, Eisenkessel | Feldbahn 10, Ersatzmagazin 9, Großer Umschlag 8, Drill 7, Volle Türme 6 ♥; Flinke Träger, Größere Magazine, Günstiger Ausbau N W14, Scharfe Augen N W12 | Bot spielt chaotisch, einzelne Knoten ändern seine Ziele |
| alle Werte halbiert / Ersatzmagazin 3 Schuss allein | 10 · 9 · 10 ♥ / Eisen 10 ♥ | auch kleine Werte schließen die knappen Stellen |
| alle 36 TP: passiv Kohlental / passiv Eisen / nur Nordfront | N W4 / N W4 / N W15 | Talente ersetzen den Nachschub nicht |

## 2026-12-02 08:00 – v0.71.1, Kampagne Normal, Seeds 1–5 (alle gleich)

| Messung (Karten: Kohlental · Messing · Kupfer · Rost · Eisen) | Ergebnis | Befund |
|---|---|---|
| passiv / Hauptbot + `spend` | N W3 (5,5–6,9 Min.) / S 20 · 15 · 19 · 15 · 13 ♥, 22–27 Min. | unverändert, im Ziel |
| 2 Wartungshallen Sparbetrieb / Schnellfeuer („Wartung“ nach Labor) | – · 10 · 19 · 15 · 17 ♥ / – · 12 · 19 · 15 · 14 ♥ | lohnt nur auf Eisenkessel (SL-036 wirkt) |
| Gleich, Forschung gratis | Messing 7 / 9 ♥ (Hallen nehmen Eisen der Granaten) · Kupfer 16 ♥ (Halle ohne Eisen) | auf Messing eine Falle |
| Lagerhaus gratis ab Depot II / ab W1 | 20 · 16 · 19 · 15 · 13 / 20 · 16 · 13 · 14 · 13 ♥ | lohnt nie (Auftrag) |
| Depot III gratis ab W1 | keine Änderung auf allen 5 Karten, Depots an 10–21 Wellenenden voll | lohnt nie (Auftrag) |
| Ohne Doppelschicht / ohne Notreserve | 20 · 15 · 19 · 15 · 12 / 20 · 15 · 19 · 15 · 13 ♥ | Bots spüren beide kaum |
| Sparmunition / Kette B gratis früh | Messing 19 · Rost 16 · Eisen 17 ♥ / Messing 19 ♥ | wichtigste Forschungen |
| FP am Partieende (Labor ab W9–10) | 7 · 62 · 402 · 349 · 265 FP | Überschuss erst in den letzten 2 Wellen |

## 2026-12-02 05:00 – v0.69.10, Kampagne Normal, Seeds 1/2/3/5 (alle gleich)

| Messung (Karten: Kohlental · Messing · Kupfer · Rost · Eisen) | Ergebnis | Befund |
|---|---|---|
| passiv / Hauptbot + `spend` | N W3 / S 20 · 15 · 19 · 15 · 13 ♥, 22–27 Min. | Messing 13 → 15 ♥ (v0.69.3) |
| Hauptbot ohne Ausbau / + `surplus` / + `mixed` (2 Stufen) | S 4 · S 15 · N W14 · N W15 · N W14 / S 20 · 14 · 19 · 15 · 10 / S 17 · N W13 · W10 · W12 · W12 | Ausbau Pflicht, Ausbau vor Neubau verliert |
| Eisern / Leicht (Nebenbot) | wie Normal / S 30 · 30 · 7 · 6 · 4 ♥ | unverändert |
| Kohlental Tutorial-Aufbau (2 Armbr., Depot), danach nichts | W1–3 0 ♥, W4 −6 ♥ mit 252 Gold übrig, N W6 | erste Gefahr in W4 (QA-Auftrag) |
| Tutorial-Aufbau + 1 / + 2 Armbrüste (je 50 Gold) | W1–5 0 ♥ / W1–6 0 ♥ | 1 Armbrust genügt für W4 |
| Wartungshalle: Hauptbot + „Wartung“ + 2 Hallen (Schnell / Spar) | Messing N W14 / N W14 · Eisen N W13 / S 7 ♥ · Kupfer kein Eisen | Halle schadet (Auftrag) |
| Gleich, ohne Eisenverbrauch / mit Halle 60 Gold + Forschung 60 FP | wie oben / Messing S 12 / 10 · Eisen S 14 / 17 ♥ (ohne Hallen 13) | Preis ist das Problem |
| Lagerhaus, Depot III zusätzlich erforscht | keine Änderung auf allen 5 Karten | kein Bot braucht sie |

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
