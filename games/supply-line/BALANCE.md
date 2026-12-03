# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-03 – SLC-003, Endlos-Boden
Normal, Seed 1, Rostfluss `BRIDGE_R`: Verlustwellen ohne / schnell / Depot / Rohstoffe / Bosse / Forschung / Bauzeit = 48 / 45 / 45 / 45 / 45 / 38 / 45. Erste Endlos-Welle 110 % der Bossstärke, Bosse mit Herausforderung +150 % LP; alle Hauptbots erreichen mit jeder Einzelregel Welle 12. Die folgende SLC-001-Messung beschreibt den früheren Stand.
## 2026-12-03 – SLC-001, Einzelmodifikatoren ab Welle 1

Normal, Seed 1, Hauptbots mit Gold für Ausbauten. Zahlen sind die letzte erreichte Welle einschließlich der Verlustwelle. Bei „Ohne Forschung“ entfallen Aufträge, die neue Forschung brauchen, einschließlich zweier Rohstoffbetriebe außerhalb der Reichweite von Depots der Stufe I auf Eisenkessel.

| Karte | Ohne Modifikator | Schnellere Gegner | Teurere Depots | Knappe Rohstoffe | Zähe Bosse | Ohne Forschung | Kurze Bauphase |
|---|---:|---:|---:|---:|---:|---:|---:|
| Rostfluss | 35 | 32 | 32 | 29 | 34 | 29 | 32 |
| Minimum der übrigen vier Karten | 21 | 21 | 21 | 18 | 21 | 12 | 14 |

Auf Rostfluss gewinnt `BRIDGE_R` ohne Modifikator die Kampagne und schließt 19 Endlos-Wellen ab. Alle Einzelregeln kosten dort 1–6 Wellen, alle Hauptbots erreichen Welle 12. +40 % Boss-LP kosteten `BRIDGE_R` keine Welle, +75 % kosteten eine.

## 2026-12-03 07:57 – v0.78.16, Talentbaum × Schwierigkeit, Druck je Welle, Leicht

| Messung (Kohlental `LAB_K` · Messing `SOLID_M` · Kupfer `TESLA_K` · Rost `BRIDGE_R` · Eisen `BOTH_E`, Hauptbot + `spend`, Seeds 1–5 gleich) | Ergebnis | Befund |
|---|---|---|
| passiv Leicht / Normal · Hauptbot Leicht / Normal / Eisern | N W4 / N W3 · S 30 (kein ♥ verloren) / 20 · 15 · 19 · 15 · 13 / 10 · 5 · 9 · 5 · 3 ♥, 17,7–27,4 Min. | unverändert seit v0.78.7 |
| Eisern, ein voller Ast (12 TP): Logistik / Industrie / Feuerkraft | 10 · 10 · 10 · 3 · 10 / 10 · 8 · 10 · 10 · 6 / 10 · 10 · 10 · 6 · 10 ♥ | jeder Ast schließt 3–4 Karten, keiner alle |
| Knoten 1–3 je Ast (15 TP): Eisern / Normal | 10 · 10 · 10 · 10 · 9 / 20 · 20 · 20 · 20 · 19 ♥; Eisen 22,9 → 18,5 Min. | nicht nötig, aber stark: mit den TP der Normal-Kampagne ist Eisern fast ohne Verlust, Stern „Leben“ überall sicher |
| Eisern, 5 TP: Logistik 1–3 / Feuerkraft 1–3 | 10 · 5 · 1 · 4 · 5 / 10 · 10 · 10 · 3 · 3 ♥ | Logistik 1–3 kostet den Bot auf Kupfer 9 → 1 ♥ (Tempo, starre Bauliste, wie 02.12.) |
| Nebenbots und Bauliste 50 / 70 / 85 % + `spend`: Leicht · Normal | Leicht S in 19 von 22 Läufen · Normal Nebenbots N W12–14, 70 % gewinnt 5 von 5 (Kupfer 1 ♥) · `LEAN_E` (8 Türme) S 18 / Eisern S 8 statt 13 / 3 ♥ | Leicht verzeiht viel; Ausbau schlägt mehr Türme |
| ♥-Verlust je Welle, Normal | Messing −4 in W10 · Kupfer −1 in W7 · Rost −5 in W7 · Eisen −7 in W8–14 | Verlust kommt meist in einer Welle |
| Tiefster Gegner je Welle in % des Pfads, Normal | Kohlental ≤ 69 % · Kupfer 100 % in W7, danach 45–58 % (W8–15) · Rost 90 % in W9–10 · Eisen 100 % in W8, 10, 12, 14 | Kupfer ab W8 ohne Druck für den Tesla-Bot; `CROSSBOWS_K` und 50 % verlieren dort |
| Gold beim Wellenende · FP am Partieende | 31–234 Gold · 7 · 62 · 402 · 349 · 265 FP | kein Überschuss; FP erst in den letzten 2 Wellen |

Kein neuer Auftrag: kein neuer klarer Befund, und die Vorgabe „Balance nicht ändern“ (Gesellschafter, 03.12.) gilt. Talentstärke und Kupfer-Spätphase beobachten, wenn Mauritz Eisern spielt. Auftrag Messingküste `hp` 1,08 bleibt offen.

## 2026-12-03 04:57 – v0.78.7, Kampagne Normal/Eisern, Strategie-Vielfalt je Karte

| Messung (Kohlental `LAB_K` · Messing `SOLID_M` · Kupfer `TESLA_K` · Rost `BRIDGE_R` · Eisen `BOTH_E`, Seeds 1–5 gleich) | Ergebnis | Befund |
|---|---|---|
| passiv / Hauptbot + `spend` Normal / Eisern | N W2–3 / S 20 · 15 · 19 · 15 · 13 / 10 · 5 · 9 · 5 · 3 ♥, 22,1–27,4 Min. | unverändert, im Ziel |
| Wirtschaft zuerst (alle Ketten vor dem 1. Turm) / Verteidigung zuerst (alle Türme vor der 2. Kette) | N W3 auf allen 5 / N W10 · 9 · 9 · 6 · 9 | beide Extreme verlieren |
| Nebenbot `OPEN_M` · `CROSSBOWS_K` · `WEST_R` · `NORTH_E` | N W14 · W12 · W12 · W14 | jede Karte verlangt ihre Idee |
| Ausbau vor Neubau `mixed` mit 2 / 1 / 0,5 Stufen je Turm | S nur Kohlental / S Kohlental, Rost, Eisen / S 4 von 5 (Messing N W12) | viel Ausbau früh bremst die Ketten: feuerbereit 79–84 % statt 90–100 % |
| Wirkung je Gold, Stufe 1–2 (Kampagne) · je Bolzen | 0,95–1,78× eines neuen Turms · Kadenz 1,0×, Präzision 1,25–1,82× | Ausbau lohnt im Gold; bei Bolzen-Mangel nur Präzision |
| −50 Gold nach Welle 6 (ein Fehler) | S 6 · N W12 · S 6 · S 10 · S 14 ♥ | Messingküste kippt allein |
| Messing `hp` 1,1 / 1,08 / 1,05: Hauptbot · −50 Gold · `OPEN_M` | 15 ♥ · N W12 · N W14 / 19 ♥ · 7 ♥ · N W14 / 20 ♥ · 13 ♥ · S 1 ♥ | 1,08 hält die Idee (Mörser Pflicht) → Auftrag |
| Gold beim Wellenstart, Hauptbot | 30–234, max. 272 | kein Überschuss, kein Mangel |

## 2026-12-03 01:57 – v0.77.2, Endlos nach der Kampagne, Modifikatoren der Codex-Spur (SLC-001) simuliert

| Messung (Kohlental `LAB_K` · Messing `SOLID_M` · Kupfer `TESLA_K` · Rost `BRIDGE_R` · Eisen `BOTH_E`, Hauptbot + `spend`, Seeds 1–5 gleich) | Ergebnis | Befund |
|---|---|---|
| passiv Leicht / Normal · Hauptbot Leicht / Normal / Eisern | N W4 / N W3 · S 30 auf allen 5 / 20 · 15 · 19 · 15 · 13 / 10 · 5 · 9 · 5 · 3 ♥, 17,7–27,4 Min. | unverändert, im Ziel (Leicht Eisen 17,7 Min. knapp kurz) |
| Endlos-Wellen nach dem Sieg: Normal / Leicht / Eisern / Normal + alle 15 Talente | +6 · 16 · 6 · 19 · 13 / +10 · 22 · 8 · 26 · 16 / +4 · 16 · 6 · 16 · 10 / +9 · 22 · 8 · 20 · 16 | Basis für SLC-001; Kohlental und Kupfer kurz (nur Kette A bzw. Tesla) |
| Endlos: Ende | Kupfer 19 → 0 ♥ in einer Welle (W22, erste Heiler), Messing 15 → 0 ♥ (W32); Rost und Eisen über 3–6 Wellen | Abbruch kommt in den großen Wellen (17, 20, 23 …) |
| Endlos: Gold / mehr Armbrüste / Stufe 3 frei | Gold +450 je Welle bis 5 000 · 13–49 Armbrüste mehr: Messing +3, Kupfer +1, Rost ±0, Eisen 13 → 10 · Stufe 3: Kupfer +2, Eisen 13 → 10 | Grenze ist der Nachschub, nicht das Gold – Kern-Puzzle hält |
| Modifikator ab Endlos-Start: schneller +15 % / knapp −25 % / Bosse +40 % / Bauphase −40 % | +4 · 16 · 7 · 16 · 10 / +4 · 14 · 6 · 19 · 10 / +6 · 16 · 6 · 19 · 10 / +4 · 16 · 6 · 19 · 10 | kostet 0–3 Wellen |
| Modifikator ab Endlos-Start: Depots +30 % / ohne Forschung | +6 · 16 · 6 · 19 · 13 / gleich | keine Wirkung, Faktor ×1,2 / ×1,5 gratis (Vorschlag in `CO_CEO.md`) |
| Modifikator ab Welle 1: schneller +15 % / +10 % · ohne Forschung · Bauphase −40 % / −25 % | 3 von 5 N / 5 von 5 S (Messing, Eisen 1 ♥) · 3 von 5 N · Eisen N W14 / Eisen N W14 | +15 % zu stark; Eisenkessel reagiert am stärksten |

## 2026-12-02 11:30 – v0.76.0, Talentbaum je Ast, Kampagne, Hauptbot + `spend` (SL-Agent)

| Messung (Kohlental `LAB_K` · Messing `SOLID_M` · Kupfer `TESLA_K` · Rost `BRIDGE_R` · Eisen `BOTH_E`) | Ergebnis | Befund |
|---|---|---|
| Normal: ohne / Logistik voll / Industrie voll / Feuerkraft voll (je 12 TP) | 20·15·19·15·13 / 20·20·20·13·20 / 20·18·20·20·16 / 20·20·20·16·20 ♥ | jeder Ast hilft auf 4–5 Karten, keiner auf allen gleich |
| Eisern: ohne / Logistik / Industrie / Feuerkraft | 10·5·9·5·3 / 10·10·10·3·10 / 10·8·10·10·6 / 10·10·10·6·10 ♥ | Industrie stark auf Rostfluss, Logistik und Feuerkraft auf Eisenkessel |
| Normal, halber Ast (Knoten 1–3, 5 TP): L / I / F | 20·15·11·14·15 / 20·18·20·20·10 / 20·20·20·13·13 ♥ | Ausreißer nach unten (Kupfer L, Eisen I) |
| Einzelknoten mit Ausreißer, Seeds 1–4 gleich | Kupfer Volle Türme 19 → 13 ♥, Rost Flinke Träger / Weites Netz 15 → 11 ♥, Kupfer Flinke Träger / Weites Netz ohne Wirkung | Tempo: Wellen enden früher (Kupfer W7 bei 573 s statt 597 s), die starre Bauliste hat weniger Produktionszeit bis W10. Kein Regelfehler, ein Spieler sieht die Prognose |
| Grenze der Messung | Bots nutzen Voller Rückbau, Feldlabor und Startkapital kaum (feste Bauliste) | Industrie misst der Bot zu schwach; Werte bleiben, bis QA oder Gesellschafter spielen |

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
