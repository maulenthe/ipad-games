# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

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

## 2026-12-15 – Balance-Agent: Vorposten nach v0.350.0 und alle Karten × Schwierigkeit (`playBot`, Seeds 1–5 gleich)
Kampagne, Hauptbot je Karte aus `lesson-margins.mjs`; Vorposten mit `spend: 'mixed'`, „+ W“ = mit `grow`.
| Messung | Leicht | Normal | Eisern | Gold am Ende (Normal) |
|---|---|---|---|---|
| Vorposten `LINK_V` / + W | 30 ♥ | 16 ♥ / 16 ♥ (Verluste nur W8, W14) | 6 ♥ | 2.064 (W19 208) / 184 |
| Vorposten `SPLIT_FE` / + W · `SPLIT_F` · `SPLIT_V` · passiv | 30 ♥ · L21 · L18 · L4 | 6 / 20 ♥ · L19 · L16 · L3 | L22 · L18 · L14 · L3 | 2.447 / 233 |
| Vorposten `lateHp` 2,1: `LINK_V` / + W · `SPLIT_FE` + W · still ab W16 | 30 / 30 ♥ · 30 ♥ · 5 ♥ | L22 / 16 ♥ · 5 ♥ · L21 | L22 / 6 ♥ · L22 · L21 | 1.898 / 279 |
| Hauptbot, 15 Karten | alle 27–30 ♥ | alle gewinnen, 7–20 ♥ | 2–10 ♥, Polarnacht `BRIDGE_P` L22 | Gletscher 1.338, Hafen 949 |
| Mit Wachstum | – | gleich: Kupfer 18, Eisenkessel 16, Hafen 15, Polarnacht 7 ♥; Gletscher `ICE_G` 12 → 16 ♥ | gleich; Gletscher 2 → 6 ♥ | Gletscher 246 |
| Partiedauer Hauptbot | Kapitel I 20–26 Min. | Kapitel II/III 33–44 Min. | gleich | – |
Befund: Im verbundenen Netz am Vorposten fragen W15–W22 nichts (ab W19 alle 15 Türme auf Stufe 2, +600 Gold je Welle). Mit `lateHp` 2,1 braucht jede Linie das Gold (Auftrag in `FEEDBACK.md`). Kante: 2,0 wie heute, 2,3 auch `LINK_V` + W nur 4 ♥.
Ältere Messungen (v0.341.3 und davor): Git-Historie dieser Datei.

## 2026-12-15 – Nordlager länger: 25 → 28 gemessen, nicht gebaut (SL-Lead, `tests/late-map-try.mjs` Modi `m0`/`m1`/`idle`)
Normal, Seeds 1–3 gleich. Spätwellen: Luftschiffe, Saboteure, Käfer, Flieger, ein Koloss in W22 (Liste im Commit). `m0` = Hauptbot `EAST_N` mit Stufe 3 (harte Linie).
| `lateHp` · Felder | Stufe 3 hart | breit | nur Forschung | ohne letzten Wald | Eisern |
|---|---|---|---|---|---|
| heute (25 W, 1,7) | **12 ♥**, 37 Min. | L25 | L25 (2.465 Gold) | L25 (W22 −6) | 2 ♥ |
| 28 W · 1,3 | 14 ♥, 40 Min. | L28 | L28 | L27 (W26 −6) | 4 ♥ |
| 28 W · 1,4 / 1,45 / 1,5 | 14 ♥ / L28 / L28 | L27 / L28 / L27 | L28 / L27 / L27 | L27 / L28 / L27 | 4 ♥ / L28 / L28 |
| 28 W · 1,4, Wald 0,9–0,97 | L27–L28 | L26–L27 | L26–L27 | L27 | L27–L28 |
| 28 W · Rampe bis W24, 1,4 / 1,55 | L28 / L27 | L27 / L27 | L27 / L26 | L27 / **1 ♥** | L28 / L27 |
Befund: Die Gasse tötet jede Spätwelle (auch Koloss W22, Saboteure, Käfer); es zählt nur die HP-Rampe am Ende. Darum ist 28 W eine Klippe: alle Linien fallen in W26–W28 zugleich, oder (1,3) nur der Hauptbot hält und die Lektion „ohne letzten Wald“ fällt erst W26 statt W22 (`nordlager.test.js` will W15 → W23 ≥ 4 ♥ Verlust). Weniger Wald trifft den Hauptbot vor dem Ohne-Wald-Bot. Nordlager bleibt bei 25 Wellen (Kapitel III 25–28, Ziel 25–30 erfüllt). Mehr Tiefe hier braucht eine Regel, keine Wellen.

## 2026-12-15 – v0.350.0, Vorposten: Öl am Vorposten, Kolosse W19–W21, `lateHp` 0,7 → 1,6 (SL-Lead, `tests/vor-east-try.mjs`)
Normal, Seed 1 (Seed 2 gleich). „Flammen W“ = `SPLIT_F` (nur Westöl), „W+O“ = `SPLIT_FE` (Ost-Öl 22,13 2×1 am Vorposten).
| `lateHp` · Kolosse | Verbunden | Flammen W | W+O (mit Nachbau) | still ab W16 | Herausforderung |
|---|---|---|---|---|---|
| 0,7 · ohne (alt) | 16 ♥, 1.848 Gold | 14 ♥ | 20 ♥ | 16 ♥ | 12 ♥ |
| 1,5 · W19–W21 | 16 ♥ | L19 | 11 ♥ | 3 ♥ | 12 ♥ |
| **1,6 · W19–W21** | **16 ♥, 38 Min.** | **L19** | **6 ♥ (20 ♥), 43 Min.** | **L22** | **12 ♥** |
| 1,7 / 1,8 · W19–W21 | 16 ♥ | L18 | L22 (20 ♥) | L22 | 12 ♥ |
Gewählt 1,6: Stillstand fällt, beide Lektionen gewinnen, Leicht 30 ♥, passiv L3. Nur Armbrüste getrennt (`SPLIT_V`) fallen W16.

## 2026-12-14 – v0.349.1, Fragen die letzten Wellen etwas? Alle 15 Karten (SL-Lead, `tests/late-idle-all.mjs`, `tests/vor-late-try.mjs`)
Hauptbot je Karte (erste Zeile `lesson-margins.mjs`), Normal, Seed 1: einmal ganz, einmal bis 6 Wellen vor Schluss und danach **ohne einen Bau** („still“). ♥-Verlust je Welle der stillen Linie in Klammern.
| Karte | Hauptbot | still ab | still |
|---|---|---|---|
| Kohlental / Messingküste / Rostfluss | 20 / 20 / 17 ♥ | W8 / W9 / W9 | L10 (W10 −20) / L12 (W11 −2, W12 −18) / L13 (W12 −16) |
| Kupferschlucht / Eisenkessel | 18 / 16 ♥ | W11 / W12 | L16 (W14 −10, W15 −4, W16 −4) / L15 (W14 −8, W15 −8) |
| Bergpass / Salzküste / Ausgeschöpft | 18 / 20 / 17 ♥ | W15 / W18 / W16 | L18 (W18 −18) / L23 (W23 −20) / L20 (W20 −17) |
| **Vorposten** | 16 ♥ (1.848 Gold übrig) | W16 | **16 ♥, kein Verlust, 2.928 Gold übrig** |
| Hafenfestung / Frostsee | 15 / 19 ♥ | W16 / W22 | 10 ♥ (W22 −5) / 9 ♥ (W25 −2, W28 −8) |
| Eisgang / Gletscher / Nordlager / Polarnacht | 15 / 12 / 12 / 7 ♥ | W21 / W19 / W19 / W19 | L26 (W24 −12, W26 −3) / L22 (W20 −6, W22 −10) / L22 (W22 −12) / L25 (W22 −10) |
**Folgerung:** Auf 14 Karten kostet Stillstand am Ende ♥ oder die Partie – die Spätwellen fragen. Gletscher und Nordlager brauchen keine Änderung (Übergabe 14.12.). Ausreißer ist **Vorposten**.
**Vorposten, Ursache gemessen, nicht gebaut** (`vor-late-try.mjs`, Env `LATE`, `RAMP`): Das verbundene Netz (`LINK_V`) ist spät fast unverwundbar, der getrennte Weg mit Flammenwerfern (`SPLIT_F`, Lektion „Netze getrennt“) hat keine Reserve. Spät-HP 0,7 → 1,5: still fällt erst im Finale (W22 −16, Klippe). Kolosse in W19–W21 + Spät-HP 1,8: still W20 −5, W21 −5, fällt W22; `LINK_V` 16 ♥ – aber `SPLIT_F` L18 (auch mit `grow` L19). Mehr Käfer, Schilde oder Schwärme, Rampe erst ab W17/W19/W20, schwere Netz-Gegner (12 Saboteure, 6 Sappeure): in jeder Form fällt `SPLIT_F` (L18–L21), bevor die stille Linie ein ♥ verliert. Netz-Gegner kosten das stille Netz nichts (Lager in Depots und Türmen). **Erst der Flammen-Weg braucht Reserve, dann können die Spätwellen fragen** (BACKLOG „Ideen“).

## 2026-12-14 – v0.345.0, Kapitel III länger: Eisgang 25 → 27 (SL-Lead, `tests/late-map-try.mjs`, Arsenal-Zeilen wie `arsenal-moment.test.js`)
Vorher: die Spätwellen W16–W25 nur Flieger und Luftschiffe; `BRIDGE_E` 13 ♥ (39 Min., W18 −2), 1.746 Gold übrig. Die Messung v0.338.0 (unten) fand keine Rampe, bei der die Arsenal-Lektion hält.
| `lateHp` · Spätwellen | Fest | Mit Nachbau | Arsenal + früh rufen | Umschlag + früh rufen |
|---|---|---|---|---|
| 2,1 · schwer (Käfer 8/12/10) | 15 ♥ | 15 ♥ | 12 ♥ | L26 |
| 2,25–2,75 · schwer | 14 → 4 ♥ | 15 ♥ | L26 | L26 |
| 2,4 · leicht (Käfer 5/6/5) | 14 ♥ (spät −1) | 15 ♥ | 12 ♥ | L27 |
| **2,42 · leicht** | **11 ♥, 41 Min. (spät −4)** | **15 ♥** | **10 ♥** | **L26** |
| 2,44 / 2,45 / 2,5 · leicht | 11 / 11 / 12 ♥ | 15 ♥ | L26 / 6 ♥ / L26 | L26 |
Gebaut: 2,42 leicht. Eisern 5 ♥, Leicht 30 ♥, passiv L3, nur Eis L13, Ecke L12. `late-air.test.js` (spät ≥ 2 ♥) und `arsenal-moment.test.js` (Arsenal ≥ 8 ♥) halten nur in 2,41–2,43: schmal. Wer nachbaut, verliert spät nichts; mehr HP nimmt dem Arsenal seinen Moment – mehr Druck braucht eine Regel, nicht HP.

