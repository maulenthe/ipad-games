# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-20 – v0.375.0, „zu leicht, zu viel Gold“: Druck je Karte auf Normal (SL-Lead, `tests/hard-try.mjs`, Seed 1, Kampagne)
Auftrag des Gesellschafters: Hauptbot ≤ ein Drittel der ♥ (≤ 7 von 20), passiv verliert vor der Hälfte, ≤ 150 Gold ungenutzt. „vorher“ = Bot der Lektions-Tests ohne Faktor. „nachher“ = Partie, wie das Spiel sie startet (`CONFIG.pressure`); der Bot holt seine Wellen-Aufträge ab und gibt freies Gold aus (`hardBot`).
| Karte (Hauptbot) | vorher ♥ · Gold beim letzten Ruf | Faktor | nachher ♥ · Gold beim letzten Ruf |
|---|---|---|---|
| kohlental (`air`) | 18 · 11 | × 1,18 | 7 · 19 |
| messingkueste (`B`) | 20 · 17 | × 1,3 | 3 · 15 |
| kupferschlucht (`tesla`) | 18 · 39 | × 1,092 | 4 · 77 |
| rostfluss (`bridge`) | 17 · 1 | × 1,2 | 17 · 1 |
| eisenkessel (`both`) | 16 · 105 | × 1,14 | 5 · 12 |
| bergpass (`fuß`) | 18 · 457 | × 1,26 | 4 · 560 |
| salzkueste (`acid`) | 20 · 7 | × 1,15 | 4 · 8 |
| vorposten (`link`) | 16 · 18 | × 1,025 | 4 · 10 |
| hafenfestung (`all`) | 15 · 14 | × 1,1 | 5 · 4 |
| frostsee (`flak`) | 19 · 30 | × 1,2 | 6 · 27 |
| eisgang (`bridge`) | 15 · 0 | × 1,14 | 4 · 11 |
| gletscher (`ice`) | 12 · 896 | × 1,096 | 6 · 4 |
| ausgeschoepft (`main`) | 17 · 21 | × 1 | 20 · 21 |
| nordlager (`east`) | 12 · 7 | × 1,08 | 6 · 248 |
| polarnacht (`bridge`) | 7 · 122 | × 1,06 | 5 · 64 |
**Passiv** (2 Türme, keine Kette): verliert vorher und nachher überall in W3–W4. **Leicht** (kein Faktor): 12 Karten 30 ♥, Kohlental 28, Hafenfestung und Nordlager 27. **Eisern** (kein Faktor): wie 17.12.
**So gemessen:** `hard-try.mjs find` spielt je Karte die Faktoren 1,00–1,60 in Schritten von 0,02 (an der Kante 0,004). Die Karten kippen sprunghaft und nicht gleichmäßig (Salzküste × 1,14: 19 ♥, × 1,144: Niederlage W23, × 1,15: 4 ♥). Ein gemeinsamer Faktor geht nicht: × 1,1 lässt 8 von 15 Hauptbots verlieren.
**Offen:** Rostfluss (ab × 1,276 Niederlage in W10, knapp darunter 13 ♥ – × 1,2 gewählt) und Ausgeschöpft (jeder Faktor über 1 leert die Wälder: 20 ♥ oder Niederlage) haben kein Band. Bergpass und Nordlager lassen Gold liegen (Depot-Grenze der Herausforderung, Stufen-Grenze des Bots). Eisern hat jetzt auf 14 Karten schwächere Gegner als Normal, aber nur 10 ♥.
**Gold obendrauf:** Die Bots der Lektions-Tests rufen nie früh und holen keine Aufträge. Rufbonus bei sofortigem Ruf jeder Welle: Kohlental 628 Gold auf 2.602 (24 %), Frostsee 1.592 auf 9.764 – bleibt (er trägt die Arsenal-Lektion am Bergpass, `arsenal-moment.test.js`). Auftrags-Belohnung halbiert (5 + 2 je Welle statt 10 + 3): Kohlental höchstens 300 statt 470; mit 10 + 3 gewann ein Bot mit Aufträgen auf 9 Karten 1–4 ♥ mehr.
**Kette G (v0.376.0, `tests/chain-g-try.mjs`):** Eisenkessel `BOTH_E` 16 ♥, mit Forschung zuerst + 1 Pulvermühle + 2 Kanonen ab W9 19 ♥ (Kanonen 9 % des Schadens, 272 Pulver, 36 Bolzen weniger); mit Faktor × 1,14: 10 → 12 ♥. Eine dritte Kanone bringt nichts ohne zweite Mühle.
Schranke: `hard.test.js` (Band je Karte, passiv, Gold beim letzten Ruf, Aufträge ≤ 12 % des Golds). Die Lektions-Tests der Karten spielen weiter ohne Faktor (`playBot` ohne `hard`): Sie prüfen die Lektion, nicht den Druck.

## 2026-12-17 – Balance-Agent: Kohlental mit Luftweg (v0.368.5), alle Karten × Schwierigkeit, Erschwernisse, Forschung
Kampagne, Hauptbot je Karte aus `lesson-margins.mjs`, Zeile 1 mit Seeds 1–5, sonst Seed 1 oder 1–2 (alle Seeds gleich). „Bau-Stopp ab Wn“ = ab Welle n kein Gold mehr ausgeben.
| Messung | Ergebnis | Befund |
|---|---|---|
| Kohlental `LAB_K_AIR` · `LAB_K` blind · `SOLID` · passiv (Leicht / Normal / Eisern) | 28 · 25 · 25 · L4 / 18 · 15 · 10 · L3 / 8 · 5 · L14 · L2; 21–24 Min. | Die Linie lohnt auf jeder Stufe 3 ♥ |
| Kohlental: Woher kommen die ♥-Verluste? `hpRamp` 1,14 → 1,10 / 1,08, `hp` 0,95; 2 statt 3 Flieger im Finale | Hauptbot immer 18 ♥; blind 13–15 ♥; Finale mit 2 Fliegern: blind 16 ♥ | Nur Flieger kosten ♥: W11 −2 für jeden Bot (der Hauptbot baut die Linie erst nach W11, Listenplatz 40), Finale blind −3 |
| Ausbau: ohne · Türme zuerst · gemischt (Normal) | Kohlental 16 · 18 · 15 (Leicht 28 · 28 · 25); ohne Ausbau verlieren 10 von 14 Karten; Salzküste 20 · 20 · L18 | Ausbau ist nötig, außer auf Karte 1 und der Salzküste |
| Alle 15 Karten, Hauptbot (Normal / Eisern / Leicht) | Kap. I 16–20, II 15–20, III 7–19 ♥ / Polarnacht L22, sonst 2–10 ♥ / 12 Karten 30 ♥ ohne Verlust, Kohlental 28 ♥ | Wie 15.12.; Dauer Kap. I 21–28, II/III 28–44 Min. |
| Späte Wellen: Bau-Stopp ab W12 / W15 / W20 | Kohlental 2 ♥ · Eisenkessel `BOTH_E` L18 · Salzküste L23 | Späte Wellen fragen. Gold „am Ende“ (Eisenkessel 1.475) ist das Kopfgeld des Finales |
| Erschwernisse: verlorene Karten (von 15) | Ohne Forschung ×1,5: 11 · Schnellere Gegner ×1,3: 7 · Knappe Rohstoffe ×1,4: 7 · Teurere Depots ×1,2: 5 · Kurze Bauphase ×1,2: 3 · Zähe Bosse ×1,2: 1 | Die Reihenfolge der Punkte passt. Salzküste, Kupferschlucht, Rostfluss: 5 von 6 kosten 0 ♥ |
| Forschung: eigener Plan · nur Freischaltung · nur Sparmunition | 15 · 3 · 8 Karten gewonnen | Forschung ist nötig; Sparmunition trägt am meisten |
| HT v0.67.0 (Seeds 1, 3, 7): passiv · ruhig · aktiv · überdehnt | Europanetz 0★ · 1★ · 3★ · Pleite (15 Min.), Alpenkreuz gleich (21 Min.) | Kein Befund. NK seit 16.12. nur Bild-Änderungen |
Kein Auftrag: kein klarer Befund. Hinweis zum Bot: `LAB_K_AIR` mit der Linie an Platz 34 (wie in `kohlental-air.test.js`) wäre der Spieler, der die Karte nach W9 liest.

## 2026-12-16 – v0.366.0, Kohlental mit Luftweg (SL-Lead, `tests/kohlen-air-try.mjs`, Seed 1, Kampagne)
QA-Spaß 16.12. (erste Partie 6/10): „Die Flieger in W11 sind keine Entscheidung.“ Luftweg Spalte 19 ab der Karte nach W10, nur Kampagne (`airOf`). `LAB_K` ignoriert die Linie, `LAB_K_AIR` baut Depot (15,13) + 3 Armbrüste mit „Langer Lauf“ (Listenplatz 40; ist jetzt Hauptbot in `lesson-margins.mjs`).

| Kohlental | vorher `LAB_K` (Pfad) | `LAB_K` blind | `LAB_K_AIR` |
|---|---|---|---|
| Leicht spend / mixed / ohne Ausbau | 30 / 30 / 28 | 25 / 25 / 22 | 28 / 25 / 28 |
| Normal | 20 / 16 / 8 | 15 / 15 / 2 | 18 / 15 / 16 |
| Eisern | 10 / 6 / L14 | 5 / 5 / L14 | 8 / 5 / 6 |

Verworfen: Finale mit 6 Fliegern auf der Linie (blind 12 ♥; ein Bot, der baut und zugleich ausbaut und die Linie deckt, verlor W14 an Läufern, weil die Armbrüste an der Linie die Liste verzögern). 4 Armbrüste + „Langer Lauf“ hielten 19 ♥. 2 Armbrüste: 17 ♥ – zu knapp für die Leiter (Karte 1 ≥ Eisenkessel + 2 ♥, `ladder.test.js`). Der Bot mit „mixed“ baut die Linie zu spät (15 ♥ wie blind). Spalte 14–17 statt 19: die Türme am HQ decken die Linie teilweise, blind 12–15 ♥, weniger Frage. Passiv verliert W2–W4.

## 2026-12-16 – v0.365.0, Feindlicher Tross im Eisenkessel (SL-Lead, `tests/convoy-c1-try.mjs`, Seeds 1–2 gleich)
Wagen W5 (Süd), W9 (Nord), W12 (2, beide Fronten); W10 +4 Schildträger; `hp` bleibt 1,1.
| Bot | vorher | Tross | alle Wagen durch (`WAGON_HP=1e6`) |
|---|---|---|---|
| BOTH_E Normal | 16 ♥ | 16 ♥ (3 ✓, 1 ✗) | 3 ♥ |
| LEAN_E Normal | 18 ♥ | 17 ♥ | 3 ♥ |
| BOTH_E / LEAN_E Eisern | 6 / 8 ♥ | 6 / 7 ♥ | – |
| BOTH_E / LEAN_E Leicht | 30 ♥ | 30 ♥ (4 ✓) | – |
| NORTH_E / PASSIVE_E | L15 / L3 | L15 / L3 | – |
Verworfen: ohne Schildträger in W10 macht ein gefangener W9-Wagen den Eisenkessel zur leichtesten Karte von Kapitel I (BOTH_E 20 ♥, `ladder.test.js`); `hp` 1,15–1,3 oder `lateHp` 1,8–2,0 kippen dagegen sprunghaft (LEAN_E 4–15 ♥, Eisern verliert). Wagen in W10 statt W9 entscheidet nichts (gleich mit und ohne Wagen).

## 2026-12-16 – v0.363.0, Forschung: jeder Knoten hat einen Grund (SL-Lead, `tests/tech-pick.mjs`, Seed 1, Normal)
Der Hauptbot behält seine Bauliste; die Forschung wählt `tech-pick.mjs` selbst (gierig, dann jede Weiche gedreht, dann jeder Knoten ohne Nutzen gestrichen). Vorher (v0.362.0) nie im Plan: Forschungsflügel, Hartkern, Feldwerkstatt, Akkord, Fernversorgung, Exerzierplatz → gelöscht. Danach fiel Notmunition aus jedem Plan (Polarnacht: Lastkarren + Doppelschicht + Fließband halten ohne sie 13 ♥) → gelöscht.
| Knoten | Karten im Plan (von 15) |
|---|---|
| Sparmunition · Lastkarren · Doppelschicht | 13 · 10 · 9 |
| Notreserve · Depot II · Fließband | 4 · 4 · 3 (Ausgeschöpft, Nordlager, Polarnacht) |
| Weitblick · Umschlaghalle | 2 (Hafenfestung, Gletscher) · 2 (Vorposten, Hafenfestung) |
| Schnellträger · Meisterstufe | 1 (Vorposten) · 1 (Nordlager; nur 2 Karten bieten sie) |
Hauptbots mit eigener Liste vorher und nachher gleich (Kohlental 20 ♥ … Polarnacht 7 ♥). FP am Ende frei: 123–1.055 (Hafenfestung) – FP bleiben ein Überschuss.

## 2026-12-16 – „Ein Plan mit Preis“: Zwei Wege vor dem Finale (SL-Lead, `tests/twoways-try.mjs`, Seed 1, gemessen, nicht gebaut)
Bot baut bis zur ersten Welle, danach spart der Spieler. Je Welle: „voll“ = heutiger Gold-Plan (bester Finale-Pfad), „billig“ = die ersten k Ausbauten dieses Plans, die kleinste Zahl, die das Finale hält; „später“ = billig jetzt, der Rest eine Welle später als neuer Plan.
| Karte, Welle | Gold | ohne Bau | voll | billig | später |
|---|---|---|---|---|---|
| Vorposten `LINK_V` W18 | 596 | L22 | 8 Ausbauten, 560 → −10 ♥ | – (1–7 verlieren) | – |
| Vorposten W19 | 1.164 | L22 | 11, 740 → −5 ♥ | 7, 480 → −14 ♥ (9: −2 ♥, 8: L22) | W20 +4 → L22 |
| Vorposten W20 | 1.913 | L22 | 11, 740 → **L22** | 7, 480 → −13 ♥ | W21 +4 → −5 ♥ |
| Nordlager `EAST_N` W21–W23 | 800–1.865 | −7 ♥ / L25 | 2–6 Ausbauten, 600–1.720 → hält | **1 Ausbau, 320 → hält** | hält |
| Eisgang `BRIDGE_E` W22–W25 | 350–2.388 | L26 | kein Ausbau mehr frei | – | – |
Befund: (1) **Das gesparte Gold zählt später nicht.** Der Plan endet bei ≈ 740 Gold (Vorposten) – danach gibt es auf den Finale-Pfaden nichts mehr zu kaufen; 700–1.400 Gold bleiben liegen. Eisgang: kein Ausbau mehr frei. Eine Zeile mit zwei Wegen („billig, Gold für später“ gegen „sicher“) hätte auf keiner der drei Karten einen zweiten Nutzen. (2) **Nordlager: ein Ausbau reicht.** Mörser auf Stufe 3 (320 Gold) hält das Finale wie der ganze Plan; der Ausblick nennt heute 1.200–1.720 Gold. (3) **Vorposten springt:** 7 Ausbauten halten, 8 fallen, 9 halten besser als 11; in W20 verliert der ganze Plan, 7 Ausbauten halten – der Ausblick zeigt dort heute keinen Ausbau-Weg. Folge für die Probe: nicht zwei Wege, sondern **der kleinste Plan, der hält** (Ausbau für Ausbau von klein nach groß gerechnet). Auf dem Vorposten ist jede Zahl wackelig (Grenzfall), auf dem Nordlager eindeutig.

## 2026-12-16 – Endlos: Preis der Gold-Meilensteine (SL-Lead, `tests/milestone-price-try.mjs`, gemessen, nicht gebaut)
Eisenkessel `BOTH_E`, Endlos mit `grow` und Dauerforschung, je Zeile ein Meilenstein bevorzugt (danach Reihenfolge des Pools). Seeds 1–3 gleich.
| Bevorzugt | Ende | ohne Minus |
|---|---|---|
| Raubbau | L65 | – |
| Feldlazarett · Normteile · Kopfgeld · Lange Schicht | L62 | Lange Schicht ohne −25 % Gold: L62 |
| Kriegsanleihe heute (−30 % Wellengold) | L58 | ohne Minus: L58 |
| Kriegsanleihe mit `{ extraction: 0.8 }` (Vorschlag Balance) | L48 | – |
Befund: Der Balance-Befund stimmt im Kern – das Minus „Gold am Wellenende“ kostet nichts (mit und ohne Minus gleich). Die Kriegsanleihe endet trotzdem 4–7 Wellen früher, weil das „+400 Gold“ nichts bringt und der Platz für einen echten Vorteil fehlt. Mit `extraction 0,8` kostet sie 17 Wellen gegen Raubbau und bleibt ohne Nutzen: eine Falle, keine Wahl. Darum nicht gebaut. Nötig ist ein neues Plus (Platz oder Nachschub) – eine Design-Frage für die Feature-Runde.

## 2026-12-16 – Balance-Agent: Gletscher W20 (v0.359.8), Endlos und Meilensteine, Forschung
| Messung | Ergebnis | Befund |
|---|---|---|
| Gletscher `STAY_G` vor W20 (772 Gold), Mine + 1 / 2 / 3 / 4 / 6 Flak, dann `spendGold` | 3 ♥ · 14 ♥ · 14 ♥ · **16 ♥** · 16 ♥ (Seeds 1, 3 gleich) | Ohne Mine L20; ohne Ausbau nach W20 L22 |
| Dasselbe mit 300 Gold weniger: 2 / 3 / 4 Flak | 10 ♥ · 14 ♥ · 16 ♥ | Mehr Flak ist immer besser, keine Gold-Wahl |
| Endlos (`grow`, Dauerforschung): Eisenkessel · Hafenfestung · Frostsee | W65 (115 Min.) · W62–W65 · W68 (108 Min.) | Kein ♥-Verlust W10–W50, dann Klippe in 5–13 Wellen |
| Meilenstein bevorzugt: keiner · Raubbau · Lazarett · Normteile · Kopfgeld · Kriegsanleihe | Eisenkessel 62 · 65 · 65 · 65 · 65 · 65; Hafen 62 · 62 · 65 · 62 · 65 · 62 | Wahl ändert ≤ 3 Wellen |
| Endlos: halbes Wellengold ab W21 · `hpGrowth` 0,065 / 0,08 · `countGrowth` 0,08 · Boden 0,07 | W65 / W68 gleich · W58 · W58 / W64 · W65 / W60 | Gold nicht die Grenze; Karte voll ab W45–W50 |
| Kriegsanleihe mit `extraction: 0.8` statt `waveGold: 0.7` | Eisenkessel W65 → W58, Hafen W62 → W58 | Der Preis zählt (Auftrag in `FEEDBACK.md`) |
| Forschung `tech-use.mjs` (Hauptbots, Normal) | 250–1.464 FP frei am Ende, keine Weiche gewählt | Unverändert seit 14.12. (Auftrag SL 1.1 Punkt 5 offen) |
| NK (v0.139.0, 3 Seeds, Normal): passiv · Dorf · Belagerung/Bergfried | passiv fällt N1–N6 auf allen 10 Karten; Dorf fällt auf Zitadelle, Klippe, Tiefwald, Gipfel; Belagerung und Bergfried gewinnen alle | Kein Befund |

## 2026-12-15 – v0.351.2, Vorposten `lateHp` 1,6 → 2,1 (SL-Lead, Vorschlag des Balance-Agenten übernommen)

| Bot (Normal, `spend: 'mixed'`) | ohne `grow` | mit `grow` |
|---|---|---|
| `LINK_V` (verbunden) | L22 | 16 ♥ |
| `SPLIT_FE` (getrennt, Flammen an beiden HQ) | L21 | 5 ♥ (Seeds 1, 2) |
| `SPLIT_V` (getrennt, nur Armbrüste) | – | L19 |

Passiv L3, Leicht `LINK_V` 30 ♥. Geprüft in `vorposten.test.js`, `late-waves.test.js`, `choice-waves.test.js` (Hauptbot `link` in `lesson-margins.mjs` jetzt mit `grow`).
