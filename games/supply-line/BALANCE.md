# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-09 – v0.281.0, Kapitel II: späte Wellen mit eigener Frage (`tests/late-c2.mjs`)

Vorher (v0.280.1): kein Hauptbot verliert nach W14 ein ♥, Gold am Ende Bergpass 1.539, Vorposten 1.620 (fest). Normal, Seed 1 (deterministisch).

| Karte | lateHp | Hauptbot mit Nachbau (`grow`) | fester Bot ohne Nachbau | Lektion-Gegenprobe |
|---|---|---|---|---|
| Bergpass | 0,55 → 0,8 | `FOOT_P` 18 ♥ (L 30 · E 8), 40 Min., 4 Depots | verliert W20 (733 Gold) | Hang verliert W12 |
| Salzküste | 0,55 → 0,7 | `ACID_S` 20 ♥ (L 30 · E 10), 45 Min. | verliert W23 | nur Armbrust mit Nachbau 8 ♥, fest L20 |
| Ausgeschöpft | 0,7 | `MAIN_A` 18 ♥ (unverändert) | 18 ♥ | – |
| Vorposten | 0,7 | `LINK_V` 16 ♥ | 16 ♥ (1.848 Gold) | getrennt 15 → 7 ♥ (fest und Nachbau) |

Befund: Höhere lateHp wirken auch aufs Finale. Käfer-Kolonnen sind eine Klippe (2 ♥ je Käfer; Salzküste 0,8 → Säure verliert W23, 0,95 → W21). Vorposten `LINK_V` hält bis lateHp 1,8 alles; erst 2,0 kostet den festen Bot 11 ♥ im Finale, aber dann verliert getrennt mit Nachbau (L18). Darum bleibt Vorposten bei 0,7.

## 2026-12-09 – v0.271.1, alle 15 Karten × 3 Schwierigkeiten nach den neuen Kartenformen, Spätwellen und Gold

Hauptbot je Karte (erste Zeile in `tests/lesson-margins.mjs`), Kampagne, `spend`, Seeds 1–5. **Die Seeds 1–5 liefern auf allen Karten dasselbe Ergebnis**: Die Kampagne ist deterministisch, eine Messung je Karte genügt.

| Karte | ♥ L · N · E | Dauer N | 1. ♥-Verlust N | Gold am Ende N | Waffen (Abschüsse) |
|---|---|---|---|---|---|
| Kapitel I (1–5) | 30 · 16–20 · 6–10 | 22–24 Min. | W7–W10 (Kohlental, Messing: keiner) | 93–425 | Kohlental 100 % Armbrust |
| Kapitel II (6–10) | 27–30 · 15–20 · 5–10 | 27–45 Min. | W8–W14 (Salzküste: keiner in 24 Wellen) | 163–1.620 | Bergpass 100 % Armbrust, Säure 5 % |
| Frostsee | 30 · 19 · 9 | 33 Min. | W9, danach 16 Wellen keiner | **3.615** (ab W18) | Mörser 71, Armbrust 24, Flak 5 |
| Eisgang · Gletscher | 30 · 12–13 · 2–3 | 38–39 Min. | W9 | 1.732–2.192 | Mörser 58–59, Flak 3–4 |
| Nordlager | 30 · 20 · 10 | 35 Min. | **keiner in 25 Wellen** | **3.012** (ab W20) | Mörser 50, Flak 2 |
| Polarnacht | 30 · 11 · 1 | 35 Min. | W12 | 1.324 | Armbrust 49, Mörser 44, Flak 7 |
| Passiv (alle 15) | – | 4–7 Min. | W1–W2 | – | verliert W2–W4 ✓ |

Das Gold bleibt erst liegen, wenn jeder Turm des Bots auf 2/2 steht (Stufe 3 gibt es in der Kampagne nicht). Danach baut der Bot nichts mehr. Bot mit `grow: true` (baut mit dem Überschuss Türme und Ketten nach): Frostsee bleibt bei 19 ♥, Gold am Ende 225.
**Spätwellen-HP (`hpRamp[2]`), Bot fest / mit `grow`, Normal:** Frostsee 1,0: Flak 19/19 ♥, **ohne Flak L25 / 15 ♥**. 2,0: Flak L24/19, ohne Flak L22/9. **2,5: Flak L24/17, ohne Flak L21/7; Leicht 30/26, Eisern 7/L25.** 3,0: Flak L24/13, 3,5: L24/17 (`grow` streut). Nordlager 1,0: East 20/18, Ecke 20/20, **ohne Flak 10/5 ♥**. **1,2: East L25/16, Ecke 5/13, ohne Flak L25/L23; Eisern East 6, Ecke 3.** 1,3: East L25/12, Ecke L25/L25.
Befund: Mit `grow` geben höhere Spät-HP einen gleichmäßigen Verlauf statt einer Klippe. Die Flak-Lektion auf Frostsee und Nordlager hält heute nur, weil der feste Bot 3.000–4.000 Gold liegen lässt. Auftrag in `FEEDBACK.md`. Nebenbefund: `MIDDLE_H` (Hafenfestung) verliert schon W3 – Bot nach der neuen Form veraltet?

## 2026-12-08 – v0.232.0–v0.235.0, „Keine Welle ohne Wahl“: Kapitel II komplett (Ernte Tag 2)

Messskript `tests/choice-map.mjs` (Normal, Hauptbot): Zustand direkt nach der Welle davor, die Welle auf Kopien – ohne neuen Bau und je mit einem neuen Turm jeder Art, deren Munition das Netz schon macht, oder dem Gold-Plan. **Wahl** = die beste Antwort rettet ≥ 3 ♥. Gold = Gold des Bots beim Rufen.

| Karte | Wahl-Wellen (Antwort, gerettete ♥) | Lücke | Gold ab W9 | Hauptbot L · N · E | Lektion |
|---|---|---|---|---|---|
| Bergpass vorher | W14 (Ausbau +8) | 8 | ≤ 36 | 30 · 18 · 8 | lab 18, solid N W14 |
| **Bergpass** | W6 Schwarm (Armbrust +4), W9 Panzer (Ausbau +4), W10, W12 Flieger (Armbrust), W14 Boss | **2** | ≤ 40 | 30 · 18 · 8 | lab 18, solid N W14 |
| Salzküste vorher | W12 (Säure +8) | 6 | ≤ 88 | 30 · 20 · 10 | acid 20, lab 16 |
| **Salzküste** | W6 Schwarm (Armbrust +4), W9 Panzer (Säure +6), W12 Flieger (Ausbau +8), W15 Panzer (Säure +4) | **2** | ≤ 41 | 30 · 16 · 6 | acid 16, lab 8 |
| Frostsee vorher | W8 (Flak +14) | 7 | ≤ 79 | 30 · 17 · 7 | Flak 17, Armbrust 5 |
| **Frostsee** | W8 Luft (Flak +14), W12 Luft + Panzer (Mörser +8), W13 Schwarm (Mörser +8); W10 Panzer = ★ Gießerei | **3** | ≤ 89 | 30 · 17 · 7 | Flak 17, Armbrust 11 |
| Ausgeschöpft vorher | W12 (Ausbau +12) | 6 | **≤ 476** (Bot wartet auf leere Wälder) | 30 · 18 · – | Bleiben verliert W8 |
| **Ausgeschöpft** | W7 Schwarm (Armbrust +5), W9 Panzer (Ausbau +6), W11 Käfer + Schwarm (Mörser +7), W12 Störsender (Mörser +3); W14 Flieger 1 ♥ | **3** | ≤ 55 | 30 · 16 · – | Bleiben verliert W8; Bot `MAIN_A` mit „Durchschlag“ vor W9, `spend: 'surplus'` (Gold über dem nächsten Bau geht in Stufen, wie bei einem Spieler, der auf leere Wälder wartet) |
| Vorposten vorher | W9 (Ausbau +3) | 6 | ≤ 87 | 30 · 17 · 7 | Verbunden 17, Getrennt 17 |
| **Vorposten** | W9 Schwarm + Saboteure (Ausbau +3), W12 Panzer (Mörser +4), W14 Panzer (Ausbau +6) | **3** | ≤ 18 | 30 · 16 · 6 | Verbunden 16, Getrennt 2; Bot `LEAN_V` (★ 4 Depots) mit „Präzision“ vor W10, 14 ♥. „Netz“ auf allen Türmen kostet jetzt 6 ♥ (Käfer kommen mit den Sappeuren) |
| Hafenfestung vorher | W8, W9 (Armbrust +4) | 6 | ≤ 112 | 30 · 15 · 5 | Alle Fronten 15 |
| **Hafenfestung** | W6 (Armbrust +3), W8 Schild (Armbrust +4), W9 Schwarm (Armbrust +4), W12 Käfer an einer Front (Armbrust +6), W14 Schildwall (Mörser +3); W15 Käfer mit den Bossen | **2** | ≤ 112 | 27 · 15 · 5 | Messung je Front (`trialSpot(…, route)`): ein neuer Turm darf an jeder der drei Fronten stehen |

Salzküste: Der Bot baut Kette E nach 12 statt 24 Aufträgen (Säure steht zu W8, wie bei einem Spieler mit Kette E um W5). Frostsee-Vorrang: ★ nach Vorschau 17 ♥, immer ★ Flak verliert W14 (W12/W13 brauchen Eisen am Boden), 2. Schmelze 4 ♥, ohne ★ verliert W11. Die Vorschau nennt die Gefahr einer neuen oder stark wachsenden Art in Worten („mehr“, ≥ 1,6× und ≥ +4).

## 2026-12-07 – v0.222.2, Kohlental: Labor-Karte nach Welle 5 (POLISH 1)

♥ Normal, Kampagne, Bot `spend` / `mixed` / ohne Ausbau (Seeds gleich). Labor nach n Aufträgen von `SOLID` (`LAB_K` = 9).

| Stufe `research` · `hpRamp` | Labor nach 9 · 12 · 16 | Befund |
|---|---|---|
| nach W2 · 1,15 (alt) | 20/16/7 · 18/17/– · 20/N14/– | Ausgangslage |
| nach W5 · 1,15 | 16/15/7 · 17/14/7 · 20/N14/10 | später forschen kostet 4 ♥ |
| nach W5 · **1,14** | **20/16/8** · 20/17/10 · 20/N14/10 | wie vorher; `SOLID` ohne Forschung 8 ♥ (vorher 4), halbe Abwehr verliert |
| nach W5 · 1,12 | 20/20/8 · 20/20/10 | zu leicht: `mixed` ohne Verlust |

Tagesbefehl neu gemessen (`daily-bench.mjs`): 7 Kohlental-Befehle ändern sich um höchstens ±8 ♥, alle anderen Karten gleich. „Labor nach 16“ mit `mixed` verliert auch mit der alten Stufe: Das Labor kommt dann zu spät für die Forschung vor dem Boss.

## 2026-12-07 – v0.218.1, Tagesbefehl × Erschwernisse, „Ohne Forschung“, Probe Frostsee

Werkmeister = Hauptbot aus `sim/dailybench.js` (`--check`: 0 Abweichungen). Seeds 1–3 gleich. ♥ = Normal · Eisern (Frostsee: Leicht · Normal · Eisern).

| Messung | Ergebnis | Befund |
|---|---|---|
| Befehle 07.12.–02.03. (90 Tage) | alle Eisern; danach 90 Tage Normal | Takt zu lang → Auftrag |
| Werkmeister verloren je Erschwernis, Normal / Eisern | schneller 1/4 · Depots 3/6 · knapp 2/7 · Bosse 0/3 · ohne Forschung 10/10 · Bauphase 0/5 (je von 15) | Eisern 35/90, Normal 16/90 |
| Ohne Forschung: Werkmeister → Bot ohne Labor, Forschung, Depot-Ausbau | Hafen N → 15 · 5, Frostsee N → 17 · 7, Nordlager N → 14 · 4, Ausgeschöpft N → 7 · N, Kohlental N → 4 | Werkmeister hängt → Auftrag |
| derselbe Bot, Messing · Eisen · Bergpass · Salz · Vorposten | N W13–15 auf allen 5 | Wand auf 6 Karten |
| + Ketten der Karte offen · + `waveGold` 1,25 / 1,5 | Messing 12, Salz 15 · Kohlental 2 / 6, Bergpass 1 / 2 ♥ | Gold ist kein Hebel |
| Labor-FP × 0,5 statt ohne Forschung (Hauptbot, Normal) | Kohlental 20 → 20, Eisen 16 → 11, Bergpass 18 → 16, Vorposten 17 → 10, Messing 18 → N W13, Salz 20 → N W12 | Ketten-Karten brauchen die Kette früh |
| Probe Frostsee (für 08:45): `FLAK_F` mit ★ · ohne ★ · `CROSS_F` | mit Frost 30·17·7 · 1·N W10·N W8 · 29·5·N W15 (742 Gold Rest); ohne Frost 30·17·7 · 30·17·7 · 29·11·1; 22–26 Min. | ★ hebt nur den Frost-Verlust auf; Armbrust-Weg bleibt Ausweg |

## 2026-12-06 – v0.196.2, Leiter Kapitel I/II (SL-Lead)

Hauptbot je Karte (`lesson-margins` erste Zeile), Normal. Reserve = hp-Faktor, bei dem der Hauptbot zuerst verliert (`ladder-reserve`, Schritt 0,05).

| Karte | hp vorher → nachher | ♥ Normal vorher → nachher | Reserve vorher → nachher | Befund |
|---|---|---|---|---|
| Kapitel I: Kohlental · Messing · Kupfer · Rost · **Eisenkessel** | 1,05 → 1,08 (Kupfer), 1,03 → 1,04 (Eisen) | 20 · 18 · 19 · 17 · 19 → 20 · 18 · 18 · 17 · **16** | 1,15 · 1,20 · 1,15 · 1,20 · 1,25 → Kupfer 1,10, Eisen 1,20 | Eisenkessel an einer Klippe: 1,06 → 12, 1,10 → 6 ♥; Rampen und späte Gegner-Gruppen wirken nicht (Bot gibt Restgold für Stufen aus) |
| Kapitel II: Bergpass · Salz · Ausgeschöpft · Vorposten · **Hafen** | 1,0 → 0,97 (Ausg.), 0,95 → 1,0 (Hafen) | 18 · 15 · 16 · 17 · 16 → 18 · 20 · 18 · 17 · **15** | 1,15 · 1,10 · 1,05 · 1,15 · > 1,5 → Ausg. 1,10, Hafen 1,45 | Salzküste: Hauptzeile jetzt Säure-Plan (20/10 ♥, ohne Säure 15/5); hp 0,92 nähme der Probe die Wirkung (beide 20 ♥). Hafen verliert feste ♥ an Boss-Lecks, mehr als 1,0 drückt Eisern unter 5 |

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
