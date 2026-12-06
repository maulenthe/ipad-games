# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-06 – v0.187.0, Eisgang-Entscheidung, Probe Säure frisst Panzer, Leiter, Endlos II

Kampagne Seed 1 (Seeds 1–5 sind gleich), `spend`. ♥ = Leicht · Normal · Eisern, „N W14“ = verloren in Welle 14.

| Karte · Bot | Ergebnis | Befund |
|---|---|---|
| Leiter 15 Karten, Hauptbot (`ladder-margins`) | Leicht 25–30, Normal 15–20, Eisern 5–10 ♥, 21–29 Min. | flach, alle im Zeitziel; Hafenfestung 29 Min. am Rand |
| 12 Eisgang `ICE_E` nach Eisbruch: nichts · aufgeben · Brücken-Weg | 26 · 25 · 30 / N W14 · N W13 · N W14 / N W13 · N W13 · N W10; passiv N W3 | beide Wege der Karte verlieren auf Normal → Auftrag |
| 12 Eisgang Klippe W10 (36 Läufer, 0,6 s) | `ICE_E` −20 Gold nach W7: −14 ♥ in W10; `BRIDGE_E` −120 Gold: 16 ♥ | 1 Armbrust entscheidet 14 ♥; 6 Bausätze N W14, 7 Bausätze 18 ♥ |
| 12 Eisgang W10 = Skelett 8 + 3 Panzerkäfer | Brücken-Weg 23 · 5 · N; nichts/aufgeben N W14; `BRIDGE_E` 30 · 16 · 6; ohne Flak 3 | Vorschlag: Brücken-Weg trägt, Lehre bleibt |
| 7 Salzküste Säure frisst Panzer, `etchArmor` aus · 2 · 3 · 4 | Säure-Bot Normal 16 · 16 · 20 · 20, Eisern 6 · 6 · 10 · 10; `LAB_K` 15 · 5 | Probe trägt (+4 ♥, keine Käfer-Verluste), nicht dominant; 3 ist richtig |
| Endlos, Wachstums-Bot alt / Endlos II | Vorposten 55/65, Hafen 49/59, Eisenkessel 45/52, Bergpass 25/25, Ausgeschöpft 30/22, Salzküste 19/19 | Salzküste stirbt in Endlos-Welle 2 (Käfer 13 ♥, mit Säure W25): Endlos II greift dort nicht |
| Endlos Eisenkessel, Meilenstein-Vorzug je 1 von 6 | immer N W48, ♥ vor dem Ende 15–22 | Wahl ändert ♥, nicht das Ende (−18 ♥ in W46–48) |

## 2026-12-05 – v0.152.0, Kapitel III (Karten 11–15) × Schwierigkeit, Flak, Forschung Weiche II

Kampagne, Seeds 1–5 gleich, Bots aus `tests/bots-*.js` mit `spend`. ♥ = Leicht · Normal · Eisern, „N W12“ = verloren in Welle 12.

| Karte · Bot | Ergebnis | Befund |
|---|---|---|
| alle 5: passiv | N W2–4 | passiv verliert |
| 11 Frostsee `FLAK_F` · `CROSS_F` (ohne Flak) · 70 % | 30 · 14 · 4 / 28 · 7 · N W8 / 14 ♥ mit 1.155 Gold Rest, 25–26 Min. | Verlust nur W5–6 (−4 Läufer, −2 Luftschiffe), ab W7 kein Verlust, auch mit 10 Luftschiffen W12 und 32 Fliegern W14; 1 Flak reicht |
| 12 Eisgang `BRIDGE_E` · ohne Kette F · `ICE_E` | 30 · 17 · 7 / – · 20 · 10 / 29 · N W12 · N W12, 22–23 Min. | Kette F kostet 3 ♥: Flak hat keinen Moment → Auftrag |
| 13 Gletscher `ICE_G` · `CABLE_G` · `VALLEY_G` | 30 · 18 · 8 / 30 · 11 · 1 / 30 · 16 · 6, 27 Min. | drei Wege gewinnen; ohne Flak 14 ♥ (Flak lohnt) |
| 14 Nordlager `EAST_N` · `LINK_N` · `HOME_N` · 85 % | 30 · 20 · 10 / 28 · N W13 · N W13 / N W15 · N W12 · N W12 / 1 ♥, 20–23 Min. | Hauptbot ohne Verlust, aber Kippe: hp 0,7 → 0,75 = N W14 (−18 in einer Welle); hp ist kein sauberer Hebel |
| 15 Polarnacht `BRIDGE_P` · `ALONE_P` · `ICE_P` · 70 % | 30 · 14 · 4 / 14 · N W12 · N W12 / N W14 · N W12 · N W11 / N W13, 26–28 Min. | Finale hält; Leiter Eisern 4 · 7 · 8 · 10 · 4 ♥ (Auftakt so schwer wie Finale) |
| Talente 15 TP (Knoten 1–3 je Ast), Eisern | 10 ♥ auf allen 5 Karten | stark, nicht nötig (wie Kapitel II) |
| 10 Hafenfestung, Forschung: frühes Labor (Bau 12) + je 2 Weichen / `ALL_H` 1–2 Labore | 10–12 ♥, eine Variante N / 16 ♥, Weichen erst W13–15 | Weiche ändert ≤ 2 ♥; ab W10 kein Verlust, Forschung kann sich nicht auszahlen |

## 2026-12-04 – v0.112.0, Kapitel II (Karten 6, 8, 9, 10) × Schwierigkeit, Saboteur

Kampagne, Seeds 1–5 gleich. ♥ = Leicht · Normal · Eisern, „N W14“ = verloren in Welle 14. Ältere Messungen vor dem 03.12. sind entfernt (Git-Verlauf).

| Karte · Bot | Ergebnis | Befund |
|---|---|---|
| alle 4 Karten: passiv / Wirtschaft zuerst / Türme zuerst | N W2–4 / N W2–3 / N W3–4 oder Bau scheitert (kein Netz) | Extreme verlieren |
| 6 Bergpass · `LAB_K` (Kohlental-Bot) · `SOLID` · 70 % der Liste | 30 · 20 · 10 / 30 · N W14 · N W14 / 30 · N W14 · N W14, 20–22 Min. | Hauptbot ohne Verlust, Druck nur in Welle 10 und 14 → `CO_CEO.md` (hp 1,03 oder SLC-030b) |
| 8 Ausgeschöpft · `MAIN_A` · `STAY_A` · 70 % | 30 · 13 · 3 / N W9 · N W8 · N W8 / 21 · N W13 · N W12, 22–26 Min. | Idee bindet (Bleiben verliert); schwerste Karte von Kapitel II; Verlust schon in Welle 4 (−3 ♥) |
| 9 Vorposten · `LINK_V` · `LEAN_V` · `SPLIT_V` · 70 % | 30 · 19 · 9 / 30 · 10 · N W12 / 30 · N W15 · N W14 / 30 · 4 · N W15, 22–26 Min. | Verbinden dominiert; 4–5 Schnitte je Partie |
| 9 Saboteur: ohne / Läufer statt Saboteur / Schnitt 45 · 50 · 60 s / Gold 3 | `LINK_V` Normal 13 / 19 / 19 · 12 · 4 / 15 ♥; `LEAN_V` 8 / 8 / 7 · 7 · 6 / N W13 | Schnitt 30–45 s wirkt nicht, Gold trägt → Auftrag Schnitt 50 s |
| 10 Hafenfestung · `ALL_H` · `FORT_H` · `THIN_SOUTH_H` · 70 % | 30 · 18 · 8 / 30 · 20 · 10 / 18 · N W10 · N W9 / 30 · 17 · 7, 27–28 Min. | Finale auf Eisern leichter als Eisenkessel (3 ♥); 70 % mit 780–880 Gold Rest gewinnt |
| 10 `hp` 0,85 → 0,9 / 0,95 / 1,0 | `FORT_H` Eisern 10 → N W10 / 10 / N W10; `ALL_H` Normal 18 → 16 / 5 / 8 | Koloss in Welle 10 (Mitte) entscheidet allein; `hp` ist kein sauberer Hebel, kein Auftrag |
| Talente (9 oder 15 TP), alle 4 Karten Eisern | 10 · 10 · 10 · 10 ♥ (Ausgeschöpft ohne: 3 ♥) | Talente heben Eisern auf verlustfrei – stark, nicht nötig |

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
