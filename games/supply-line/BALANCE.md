# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-13 – v0.312.0, Depot-Lager an: halten die Lektionen? (SL-Lead, Normal, Seed 1, `tests/store-margins.mjs`)
Alle Zeilen aus `lesson-margins.mjs`, Depot-Lager aus (wie die Bot-Tests) und an (wie beim Spieler: ein gebautes Depot startet mit Lager an). ♥ am Ende, L = verloren in Welle.

| Karte | Zeile | aus | an | | Karte | Zeile | aus | an |
|---|---|---|---|---|---|---|---|---|
| Kohlental | lab / solid | 20 / 8 | 20 / 5 | | Hafenfestung | all / middle | 15 / L3 | 15 / L3 |
| Messingküste | B / bows | 20 / L14 | 20 / L14 | | Frostsee (ohne grow) | flak / bows | L24 / L23 | L24 / L23 |
| Kupferschlucht | tesla / bows | 18 / L14 | 19 / L14 | | Eisgang | bridge / noflak / ice / corner | 13 / L16 / L13 / L12 | 11 / L16 / L13 / L12 |
| Rostfluss | bridge / west | 17 / L14 | 19 / L14 | | Gletscher | ice / valley | 12 / 9 | 12 / 9 |
| Eisenkessel | both / north / lean | 16 / L15 / 18 | 16 / L15 / 18 | | Ausgeschöpft | main / noway | 17 / 3 | 16 / L22 |
| Bergpass | fuß / hang | 18 / L12 | 19 / L12 | | Nordlager | east / link / noflak / corner | 14 / L12 / L20 / L25 | 14 / L14 / L20 / 3 |
| Salzküste | acid / bows | 20 / L23 | 20 / **1** | | Polarnacht | bridge / single / lanes | 7 / L18 / L14 | **12** / **1** / L14 |
| Vorposten | link / split | 16 / 14 | 17 / 14 | | | | | |

**Ergebnis:** Kein Hauptbot verliert mit Lager, die Abstände bleiben groß. Drei schwache Zeilen kippen von „verliert“ auf „knapp gewonnen“: Salzküste nur Armbrust (1 ♥ gegen 20 ♥ mit Säure), Polarnacht nur ein Weg ans Ufer (1 ♥ gegen 12 ♥), Nordlager Ecke (3 ♥ gegen 14 ♥). Das Lager glättet Lücken in der Kette, es ersetzt keine Kette. Ausgeschöpft ohne Weiche verliert mit Lager (das Lager bindet Bolzen, der Wald versiegt). **Keine Änderung**: Die Lektion bleibt sichtbar (1–3 ♥ gegen 12–20 ♥), der dritte Stern fällt auf diesen Wegen.

## 2026-12-12 – v0.309.0, Flammenwerfer: Brand 8 → 12 (SL-Lead)
Mauritz 07.12.: „nie Flammenwerfer, Brandöl nie gebaut“. Messung `tests/flamer-try.mjs [key=value]`, Vorposten `SPLIT_F` (getrennt, Flammenwerfer am HQ), Kampagne Normal, `spend: 'mixed'`.

| `burnDps` | 8 (alt) | 10 | **12** | 14 |
|---|---|---|---|---|
| `SPLIT_F` | 7 ♥ | 11 ♥ | **14 ♥** | 16 ♥ |
| Flammenwerfer, Schaden je Gold | 35 | 37 | **41** | 43 |

Gegenwerte: Armbrust 53 Schaden je Gold, `LINK_V` (verbunden, keine Flammenwerfer) 16 ♥. Billiger (75 → 55 Gold): 8 ♥; Reichweite 2,3 → 2,7: 9 ♥. Befund: Der Brand ist der Hebel. Bei 12 sind „getrennt“ und „verbunden“ fast gleich gut (14 gegen 16 ♥). Kein Hauptbot der Kampagne baut Flammenwerfer, darum ändert sich sonst keine Karte.

## 2026-12-10 – v0.293.14, Werk mit Weiche, Depot-Weiche, Sperrfeuer, früh rufen (Balance-Agent)

Kampagne Normal, Seed 1 (Seeds 2–3 geprüft: gleich). Hauptbot je Karte = erste Zeile in `tests/lesson-margins.mjs`, Frostsee mit `grow` (die Zeile dort fehlt: `FLAK_F` ohne `grow` verliert W24).

| Messung | Ergebnis | Befund |
|---|---|---|
| Ausgeschöpft `MAIN_A`: ohne Weg · Sparwerk ab W12 · Sparwerk 2 Werke ab W6 · alle Werke ab W6 / W9 | 3 ♥ · 17 ♥ · **20 ♥** · L14 / L14 | Sparwerk trägt; früh nur an wenigen Werken |
| Ausgeschöpft Tempo: ab W6 · ab W12 · nur Eisenkette · 2 Werke ab W6 · gratis (0/0 Gold) | L14 · L18 · L21 · L22 · **L21** | Tempo schadet immer, auch gratis → FEEDBACK |
| Ausgeschöpft nach Zeile „Hier“ (Tempo am laufenden Werk) ab W12 · Leicht Tempo ab W12 | 6 ♥ (Sparwerk 17) · 5 ♥ (ohne Weg 30) | Die grüne Zeile führt in die Falle |
| Depot-Weiche, 12 Karten × 4 Spielweisen (alle ⇄/▦, nur am Turm-Haufen, je mit Rufen) | ▦ besser 2×, schlechter 8×, gleich 32× | Arsenal hat fast keinen Moment |
| Bergpass `FOOT_P` ▦ (alle · Haufen · Haufen + Rufen) | 8 · 11 · 7 ♥ (⇄ 18 · 18 · 20) | ▦ Durchsatz 5/6 < alte Stufe 8/14 |
| ▦ Durchsatz 5/6 → 8/10 (Haufen + Rufen) | Bergpass 7 → 20 (⇄ 20), Gletscher 14 → 16 (⇄ 14), Hafen 19 → 20, Eisgang alle ▦ L22 → 13 | ▦ bekommt einen Moment, dominiert nicht → FEEDBACK |
| Eisgang `BRIDGE_E` · ohne Flak · Armbrust statt Flak; Sperrfeuer an / aus | 13 ♥ · L16 · L16 / 8 ♥ · L16 · L18 | Flak war schon nötig (W16: 24 Flieger); Flak 3 % der Abschüsse, 474 Bolzen-Treffer dank Flak |
| Früh rufen (15 s vor Ablauf, ab W3), 15 Karten | besser 8× (+1 bis +5 ♥: Hafen 15 → 20, Polarnacht 7 → 12), gleich 3×, schlechter 4× (Messing L15, Frostsee −5, Eisgang L23, Ausgeschöpft L14) | Echte Wahl je Karte; Kapitel I dann 16–20 Min. |

Befund: Tempo (Werk) und Arsenal (Depot) sind heute Wege ohne Moment. Gold am Ende weiter hoch (Vorposten 1.848, Eisgang 1.746, Gletscher 1.543, Nordlager 3.012). Nightfall Keep (v0.82.1): Graupass N6–12 ohne Verlust → `games/nightfall-keep/FEEDBACK.md`.

## 2026-12-10 – v0.293.9, Vorposten und Nordlager: Wo bleibt das Gold? (SL-Lead, Normal, Seed 1)

| Karte · Versuch | Hauptbot fest / mit `grow` | Gegenprobe fest / mit `grow` | Befund |
|---|---|---|---|
| Vorposten heute (lateHp 0,7) | `LINK_V` 16 ♥ (1.848 Gold) / 16 ♥ | getrennt 7 ♥ / 7 ♥ | nach W14 kein ♥-Verlust |
| Vorposten lateHp 1,2 · 1,5 · 2,0 · 3,0 | 16 · 16 · 16 · L22 / 16 · 16 · 16 · L22 | getrennt L18 (fest), mit `grow` 2 ♥ · L18 · L18 | Verbund hält alle Spätwellen, kippt erst im Finale; `grow` hilft nicht |
| Vorposten Spätwellen +Flieger, +Luftschiffe, +40/60 Läufer, +Heiler/Schilde, +Saboteure ×2 | `LINK_V` immer 16 ♥ / 16 ♥ | getrennt L17–L21 bzw. 1–7 ♥ | Verbund ist unberührbar; jede Last trifft nur „getrennt“ |
| Nordlager mit Depot-Weiche, ≤ 6 Depots, lateHp 1,0 · 1,2 | Umschlag L25 / L25 · Arsenal 20 ♥ / L25 | Eingang 20 ♥ / 13 ♥ (1,2) · ohne Flak 16 ♥ (Umschlag 1,0) | Finale 20 → 0 ♥ in einer Welle; der Eingangs-Plan bleibt besser als die Gasse |

Befund: Beide Karten brauchen eine Gold-Senke ohne neuen Platz (Stufe 3 oder HQ-Stufe IV, beide Proben warten aufs Spaß-Tor). Wellen-Last allein macht Vorposten nicht tiefer, sie bestraft nur den getrennten Plan. Ohne Änderung gelassen.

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
