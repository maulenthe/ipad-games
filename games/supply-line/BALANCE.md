# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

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

## 2026-12-14 – v0.344.1, HQ mit Weiche und Depot mit Weiche auf den längeren Karten nachgemessen (SL-Lead, `tests/hq-rollout-try.mjs`, Seeds 1–3, Leicht und Schwer)
| Karte | Bot | ohne Wahl | Leitstelle | Zeughaus | Lektion |
|---|---|---|---|---|---|
| Bergpass | Fuß / Hang | 18 ♥ / L12 | 18 / L12 | 18 / L12 | bricht: `VALLEY_P` gewinnt mit der Leitstelle (`bergpass.test.js`) |
| Hafenfestung | alle / Mitte | 15 ♥ / L3 | 15 / L3 | 15 / L3 | bricht: Leitstelle – der erste Sturm kostet ein blindes Netz nur 2 ♥ (`storm-cause.test.js`), der Tross fällt schon W12 (`convoy.test.js`) |
| Eisgang | Brücke / ohne Flak / Eis / Ecke | 13 ♥ / L16 / L13 / L12 | 13 / L16 / L13 / L12 | 15 / L16 / L13 / L12 | bricht: mit dem Frostsee-Nachschub und der Leitstelle verliert der Brücken-Bot (`campaign-supply2.test.js`) |
| Salzküste | Säure / Armbrust | 20 ♥ / L23 | 20 / **8 ♥** | 20 / L23 | bricht: Armbrust allein gewinnt mit der Leitstelle |
| Vorposten | verbunden / getrennt | 16 / 14 ♥ | 12 / 15 | 12 / 15 | verbundenes Netz −4 ♥ |
| Frostsee | Flak / Armbrust | 19 ♥ / L18 | 19 / L18 | 19 / L18 | hält – aber Probe „★ als Tausch“ läuft dort |
| Ausgeschöpft | Haupt / ohne Weg | 17 / 3 ♥ | L21 / L22 | L21 / L22 | bricht |
**Depot mit Weiche, Nordlager:** `EAST_N` 12 ♥ ohne Wahl, Umschlag 5 ♥, Arsenal 9 ♥ (die anderen Bots verlieren wie vorher) – Umschlag leert die Wälder weiter zu früh.
**Folgerung:** Keine weitere Karte bekommt heute die HQ- oder Depot-Wahl. Nach dem Spaß-Tor „★ als Tausch“ ist Frostsee der erste Kandidat (beide Wege halten).

## 2026-12-14 – v0.343.0, Weichen im gleichen Platz: welcher Weg gewinnt? (SL-Lead, `tests/switch-niche-try.mjs`)
Hauptbot je Karte mit seinem besten Plan aus `tech-pick.mjs` (Tabelle unten), Normal, Seed 1. Je Weiche beide Seiten im gleichen Forschungs-Platz (die Seite im Plan getauscht; fehlt die Weiche, an ihrem frühesten Platz und am Ende; Weiche II mit der Weiche-I-Seite des Plans oder mit jeder). Kohlental hat keine Weiche. „Besser“ = mehr ♥, bei Gleichstand ≥ 1 Punkt mehr Turmzeit mit Munition.
| Weiche | Seite A gewinnt auf | Seite B gewinnt auf | sonst gleich |
|---|---|---|---|
| Fließband / Forschungsflügel | Hafenfestung, Frostsee, Ausgeschöpft, Nordlager | Messingküste, Bergpass (18 → 20 ♥), Eisgang (13 → 15 ♥) | 7 |
| Schnellträger / Lastkarren | Vorposten (14 / 11 ♥) | 8 Karten (Hafenfestung 15 / 1 ♥, Frostsee 19 / 7 ♥) | 5 |
| Hartkern / Weitblick | Eisgang (15 / 13 ♥) | Messingküste (9 / 16 ♥), Polarnacht (4 / 13 ♥), Hafenfestung, Gletscher | 9 |
| Feldwerkstatt / Akkord | – | Hafenfestung (nur Turmzeit) | 13 |
| Umschlaghalle / Fernversorgung | Salzküste, Vorposten, Hafenfestung (15 / 10 ♥) | – | 11 |
| Notmunition / Exerzierplatz | Polarnacht (nur Turmzeit) | – | 13 |
**Gegenprobe:** Exerzierplatz mit +30 % Schaden statt +15 % und Feldwerkstatt mit −40 % statt −25 % ändern auf keiner der 14 Karten ein Ergebnis.
**Folgerung:** Die Suche von `tech-pick.mjs` hängt Knoten nur hinten an; im frühen Platz sind Forschungsflügel, Hartkern und Akkord auf einzelnen Karten die bessere Wahl. Die drei Knoten der Weiche II (Feldwerkstatt, Fernversorgung, Exerzierplatz) ändern das Ergebnis nie: Sie kommen spät (Weiche II kostet 220–400 FP), die Bots bauen feste Plätze (Radius zählt nicht) und geben Gold nach fester Regel aus (Rabatt zählt kaum), und mehr Schaden ändert ♥ nicht, solange die Munition die Grenze ist. Mehr Zahl hilft hier nicht – die Weiche II braucht ein anderes Ziel (Ebenen-Umbau, Probe, Idee im BACKLOG).

## 2026-12-14 – v0.341.4, Bot wählt seine Forschung selbst; Schnellträger mit Durchsatz (SL-Lead, `tests/tech-pick.mjs`)
Hauptbot je Karte (erste Zeile `lesson-margins.mjs`, Frostsee jetzt mit `grow` wie `frostsee.test.js`: 19 ♥), Normal, Seed 1. Der Bot behält Bauliste und Ketten-Forschung und füllt die übrigen Forschungs-Plätze seiner Liste aus einem Plan (`playBot` Option `plan`). Suche: gierig je Knoten ans Ende (Sieg-♥, sonst Welle; Gleichstand: Anteil Turmzeit mit Munition +1 Punkt), dann je Weiche die andere Seite, dann jeden Knoten streichen, der nichts bringt.
| Karte | Liste | ohne Forschung | Plan (bestes Ergebnis) |
|---|---|---|---|
| Kohlental | 20 ♥ | L14 | Sparmunition, Notreserve → 20 ♥ |
| Messingküste | 20 ♥ | L14 | Depot II, Doppelschicht → 16 ♥ (gierig; die Liste mit 4 Knoten ist besser) |
| Kupferschlucht | 18 ♥ | 18 ♥ | Sparmunition, Lastkarren → 19 ♥ |
| Rostfluss | 17 ♥ | 17 ♥ | Lastkarren → 19 ♥ |
| Eisenkessel | 16 ♥ | L18 | Doppelschicht, Sparmunition, Lastkarren → 20 ♥ |
| Bergpass | 18 ♥ | L14 | Sparmunition, Lastkarren, Doppelschicht, Depot II, Notreserve → 18 ♥ |
| Salzküste | 20 ♥ | L20 | Sparmunition, Lastkarren, Doppelschicht, Umschlaghalle → 20 ♥ |
| Vorposten | 16 ♥ | L12 | **Schnellträger**, Sparmunition → 14 ♥ (vorher Lastkarren → 11 ♥) |
| Hafenfestung | 15 ♥ | L20 | Lastkarren, Doppelschicht, Umschlaghalle, Fließband → 15 ♥ (ohne Sparmunition besser) |
| Frostsee | 19 ♥ | 11 ♥ | Lastkarren, Doppelschicht, Sparmunition, Fließband → 19 ♥ |
| Eisgang | 13 ♥ | L20 | Depot II, Sparmunition, Doppelschicht → 13 ♥ |
| Gletscher | 12 ♥ | L24 | Sparmunition, Doppelschicht, Weitblick, Notreserve, Lastkarren → 16 ♥ |
| Ausgeschöpft | 17 ♥ | L14 | Sparmunition, Lastkarren, Doppelschicht, Fließband → 20 ♥ |
| Nordlager | 12 ♥ | L12 | Sparmunition, Notreserve, Meisterstufe, Fließband → 14 ♥ |
| Polarnacht | 7 ♥ | L22 | Sparmunition, Weitblick, Notreserve, Notmunition → 13 ♥ |
**Wahl je Knoten (15 Karten):** Sparmunition 12 · Doppelschicht 9 · Lastkarren 9 · Notreserve 5 · Fließband 4 · Depot II 3 · Umschlaghalle 2 · Weitblick 2 · Schnellträger 1 · Meisterstufe 1 · Notmunition 1 · **nie:** Forschungsflügel, Hartkern, Fernversorgung, Feldwerkstatt, Akkord, Exerzierplatz.
**Schnellträger vorher nie gewählt** (Lastkarren 10 von 15): Depots schicken die Träger los, ein schnellerer Träger kommt nur früher an. Gleicher Plan, Lastkarren gegen Schnellträger getauscht: mit Tempo 1,3 auf 7 Karten schlechter (Frostsee 19 → 1 ♥, Ausgeschöpft 20 ♥ → L21); mit Tempo 1,6 auf 5 Karten schlechter; **mit Tempo 1,3 und Durchsatz 1,3 gleich auf 9 Karten, besser auf Vorposten (11 → 14 ♥), schlechter auf Frostsee (19 → 7 ♥) und Ausgeschöpft (20 → 18 ♥)** → gebaut. Die Listen-Bots erforschen keine Weiche: Kein Hauptbot ändert sich.
**Folgerung:** Sparmunition ist fast Pflicht (12 von 15), sechs Weichen-Knoten sind nie die Wahl. Die Weiche II kostet 220–400 FP und kommt zu spät. Nächster Schritt: Weiche-II-Knoten und Hartkern mit `tech-pick.mjs` nachmessen; der Umbau in Ebenen (Sparmunition als Wahl) ist eine Probe auf einer Karte.

## 2026-12-14 – v0.341.3, Forschung gemessen: SL 1.1 Punkt 5 „kein Knoten nie oder immer“ (SL-Lead, `tests/tech-use.mjs`, `tests/switch-use.mjs`, `tests/swap-node-try.mjs`)
Hauptbot je Karte (erste Zeile von `lesson-margins.mjs`), Normal, Seed 1. Bots erforschen eine feste Liste: **immer** Depot II, Sparmunition, Notreserve, Doppelschicht (+ Ketten); **nie** eine Weiche.
| Messung | Ergebnis |
|---|---|
| FP am Ende frei | 78 (Kohlental) … 300–700 (Kapitel I/II) … 1.464 (Hafenfestung) – rund ein Drittel bis zwei Drittel aller FP bleiben liegen |
| Weiche I, sobald FP über der eigenen Liste liegen | kommt W13–W24, ändert ♥ nur auf Gletscher, Nordlager und Polarnacht (−2 bis +2, z. B. Gletscher Hartkern +2) |
| Weiche I vor der eigenen Liste (`FIRST=1`) | kommt W9–W18; verdrängt Notreserve/Sparmunition: Vorposten Weitblick 16 → 4 ♥, Nordlager Forschungsflügel 12 → 5 ♥ |
| Doppelschicht → Forschungsflügel getauscht | Eisenkessel 16 → 6 ♥, Salzküste, Eisgang, Polarnacht verlieren – als Weiche wäre Doppelschicht „immer“ |
| Doppelschicht → Fließband (20 % statt 25 %) | Bergpass 18 → 6 ♥, Polarnacht 7 → 1 ♥ – die Bots reagieren auf kleine Werte stark (keine sichere Balance-Grundlage) |
**Folgerung:** Die Weichen sind heute eine Spät-Ebene ohne Wirkung, die Grundknoten Pflicht. Ein Umbau der Ebenen braucht Bots, die selbst wählen (nach Gold und FP, nicht nach Liste), sonst misst jede Änderung nur die Liste. Nicht gebaut.

## 2026-12-14 – v0.340.4, QA-Idee „★ wechselt mit den Wellen“ gemessen, nicht gebaut (SL-Lead, `tests/frost-swap-try.mjs` mit `GROW=0 FROM=10 LATE=…`)
Probelauf am Anfang jeder Bauphase im stehenden Netz (`FLAK_F`, `grow: false`), ♥ nach 2 Wellen, Gießerei / Flakwerk vorn (G / F), Normal, Seed 1 (Seed 2 gleich):
| Variante | Ergebnis |
|---|---|
| heute | G W10–W12, W16–W17 · **F nur W21** · sonst gleich |
| W18, W22, W25 reine Luft (28–32 Flieger + 4 Luftschiffe, ohne Skelett) | G W19 · sonst gleich (19 / 19) |
| reine Luft groß (40–60 Flieger, 6–12 Luftschiffe, + 20 Läufer) | G W18–W20 oder gleich (11 / 11) |
| Sperrfeuer auf dem Frostsee ab W10 | G W10–W12, W16 · F W21 · G W22 (Hauptbot 17 ♥, Armbrust L18) |
| Probelauf 1 Welle voraus statt 2 | G W12, W17 · F W21 fällt weg |
**Grund: Die Flak hungert nie.** Bilanz nach W20 (`ammoBalance`): Schrapnell 75 gemacht / 51 gebraucht, Granaten 40 / 44, **Bolzen 150 / 392**. In einer Luftwelle feuern die Mörser nicht, die Gießerei steht voll, das Eisen fließt ohnehin zum Flakwerk – der ★ regelt sich selbst. Der Engpass des stehenden Netzes sind Bolzen (QA: „der wahre Hebel ist das Gold“). Ein echter Tausch bräuchte mehr Flak-Bedarf als 1/3 des Eisens (mehr Flak-Türme oder teureres Schrapnell) – das ändert die Flak auf 5 Karten, nur mit Ja.

## 2026-12-14 – v0.340.1, ★-Probelauf spielt die ganze Bauphase (SL-Lead, Messung mit `swapTrialRun`)
Probelauf = Partie, wenn der Spieler die Bauphase abwartet (gleiche Zahlen beim Nachspielen, Test in `steer-swap.test.js`). Frostsee, Normal, Seed 1, ★-Wege Gießerei / Flakwerk bis 2 Wellen voraus:
| Bot | W10 | W11 | W12 | W13–W16 | W17 | W18–W20 | W21 | W22+ |
|---|---|---|---|---|---|---|---|---|
| `FLAK_F` `grow: false` (QA-Stand) | 19 / 5 | 19 / 1 | 17 / ✗ | gleich, W16 19 / ✗ | 19 / 7 | gleich (7) | **✗ / 7** | beide ✗ |
| `FLAK_F` (wächst) | 19 / 5 | 19 / 1 | 17 / ✗ | gleich | gleich | gleich | gleich | gleich (17–19) |
Folge für das Spaß-Tor: Ein wachsendes Netz sieht die Frage nur W10–W12, und dort gewinnt immer die Gießerei. Nur ein stehendes Netz sieht nach W21 den Wechsel zu ★ Flakwerk. Die Wellen-Prognose startet die Welle weiter sofort (ohne Rest der Bauphase).

## 2026-12-14 – v0.339.0, Probe „★ als Tausch“: Frostsee mit weichem ★ (SL-Lead, `tests/frost-swap-try.mjs`)
`prioYield` n: Das ★-Werk nimmt n − 1 geteilte Güter, dann ist das andere Werk einmal dran (Zähler, nicht Takt – ein Takt-Wechsel traf den Schmelz-Rhythmus und drehte den ★ um). Normal, Seeds 1–2 gleich.
| Bot | harter ★ | n = 2 | **n = 3** | n = 4 |
|---|---|---|---|---|
| Flak (`FLAK_F`) | 17 ♥, 39 Min. | – (★ wirkungslos, 1:1) | **19 ♥, 39 Min.** | 19 ♥ |
| Fest, W18 | 19 → 3 ♥, L24 | – | **19 → 7 ♥, L24** | 19 → 5 ♥, L24 |
| Gabel nach W17, ★ fest Gießerei / Flakwerk | 19 · 19 · 13 / W18 ✗ | – | **17 · 17 · 4 / W18 ✗** | 17 · 17 · 6 / W18 ✗ |
| Eisern / Leicht / Armbrust / passiv | 7 / 30 ♥ / L22 / L12 | – | **9 / 30 ♥ / L22 / L12** | 9 / 30 ♥ / L22 / L12 |
Gebaut: 3 (QA-Vorschlag „2/3 des Eisens“). Beide Wege kosten jetzt (★ Gießerei W18 −2 ♥), aber W18 mit ★ am Flakwerk bleibt verloren – darum zeigt die Vorschau beide Wege mit Ergebnis.

## 2026-12-14 – v0.338.0, Kapitel III länger: Frostsee 25 → 28 (SL-Lead, `tests/frost-late-try.mjs`)
Bots wie `frostsee.test.js` (`grow`, `spend`), Normal, Seeds 1–3 gleich. Vorher waren W15–W24 leere Skelett-Wellen: Der Hauptbot verlor nach W9 kein ♥ (19 ♥, 33 Min.).
| Bot | 25 W, `lateHp` 2,5 | 28 W, 2,5 | 28 W, **3** | 28 W, 3,5 | 28 W, 4 |
|---|---|---|---|---|---|
| Flak (`FLAK_F`) | 19 ♥, 33 Min. | 19 ♥, 37 Min. | **17 ♥, 39 Min.** | 13 ♥ | 7 ♥ |
| Nur Armbrust | 7 ♥ | L22 | **L22** | L22 | L22 |
| Fest (ohne Nachbau) | L24 | L24 | **W18 → 3 ♥, L24** | L24 | L24 |
| Eisern / Leicht | 9 / 30 ♥ | 9 / 30 ♥ | **7 / 30 ♥** | 3 / 30 ♥ | L28 / 24 ♥ |
Gebaut: 3. Die Spätwellen wechseln Boden (Käfer W16, W24), Luft (Flieger W18, W22, Luftschiffe W25), beides (W19, W26) und Masse (Schwarm W21). Nächster Schritt: Eisgang, Gletscher, Nordlager, Polarnacht (39–41 Min.) – dort sind nur 1–2 Wellen mehr im Rahmen von 45 Min.

Gemessen, nicht gebaut – **Eisgang 25 → 26/27** (`tests/late-c1-try.mjs eisgang`, `K=10`): +Käferkolonne (W25) und Luftschiffe mit Käfern (W26). Mit `lateHp` 2,4–2,5 gewinnt der Hauptbot 11 ♥ (42 Min.), aber Umschlag mit frühem Rufen gewinnt (4 ♥) – die Arsenal-Lektion (`arsenal-moment.test.js`) bricht. Mit 2,55 oder der alten Rampe fällt das Arsenal selbst (L26 bzw. 5 ♥). Nur mit neuem Arsenal-Plan verlängern.
Gemessen, nicht gebaut – **Nordlager 25 → 27** (+Käfer, +24 Flieger, `lateHp` 1,7): Hauptbot 12 → 14 ♥ (39 Min.), die neuen Wellen kosten nichts, Lektionen gleich. Nicht gebaut: Die Wald-Tests („Der letzte Wald“, `finale.test.js`) hängen an festen Wellen; erst nach dem QA-Spaß zum letzten Wald.

## 2026-12-14 – v0.337.0, Kapitel I länger: Kupferschlucht 15 → 17, Rostfluss bleibt 15 (SL-Lead)
Kupferschlucht: W15 14 Flieger, W16 12 Schildträger, `lateHp` 1. TESLA_K 18 ♥ (25 Min., vorher 22), nur Armbrüste L14 wie vorher. Ohne Ausgeben: 4 Tesla-Stufen 11 ♥ gegen 3 neue Spulen 4 ♥ (Lektion hält). `lateHp` 1,2: Hauptbot 18 ♥, aber ohne Ausgeben verlieren beide den Boss mit 1.500 Gold auf der Bank – verworfen.
Rostfluss (getestet, nicht gebaut): W15 8 Käfer, W16 16 Schildträger. Hauptbots gleich (BRIDGE_R 17 ♥, WEST_R L14), aber das fertige Netz ab W11 ohne Bau verliert mit beiden HQ-Wegen (`lateHp` 1) oder beide gleich (0,8: 8/8 ♥ ab W13). Die HQ-Weiche verliert ihren Moment („Zeughaus trägt ein fertiges Netz“). Messingküste 16 (12 Käfer): Hauptbot 20 → 15 ♥, schlechter als die 8-Armbrust-Linie – der Stern hilft dann. Beide bleiben bei 15 Wellen.

## 2026-12-14 – v0.334.3, Erschwernisse × 14 Karten (Balance-Agent)
Hauptbot je Karte (erste Zeile in `tests/lesson-margins.mjs`), Kampagne Normal, je eine Erschwernis, Seeds 1–5 (alle gleich: die Bots würfeln nicht). Frostsee nicht gezählt (fester Bot verliert schon ohne Erschwernis W24). ♥ am Ende, L = verloren.

| Erschwernis (Punkte) | verloren (von 14) | ♥ der Sieger gegenüber ohne |
|---|---|---|
| Zähe Bosse, LP ×1,75 (×1,2) | **0** | 9 Karten ±0, Hafen −13, Kohlental/Messing/Polar −5, Gletscher −2 |
| Zähe Bosse, LP ×2,5 (seit v0.334.5) | 1 (Hafen L22) | 5 Karten ±0, 8 Karten −5 bis −10 (Eisenkessel 16 → 6) |
| Teurere Depots (×1,2) · Kurze Bauphase (×1,2) | 4 · 3 | Ausgeschöpft −15, Vorposten −10 · Messing −11, Ausgeschöpft −7 |
| Schnellere Gegner +10 % (×1,3) | 7 (Kapitel III fast ganz); mit `grow` 7 von 8 | +5 % / +7 %: 3 / 2 verloren, aber Klippen ohne Ordnung (Nordlager L25 bei +5 %, 4 ♥ bei +7 %) |
| Knappe Rohstoffe (×1,4) | 7 | Eisenkessel −6, Hafen −5 |
| Ohne Forschung (×1,5) | 10 | **Eisenkessel 16 → 20, Rostfluss 17 → 19** (ohne Labor mehr Gold für Türme) |

Befunde: (1) Die Punkte folgen der Härte, nur „Zähe Bosse“ kostet nichts. Auf 5 Karten (Bergpass, Salzküste, Vorposten, Kohlental, Kupferschlucht) stirbt der Boss sogar mit LP ×3 vor dem Tor. → Auftrag in `FEEDBACK.md`. (2) „Schnellere Gegner“ wirkt wie LP ×1,1 (13.12.: diese Reserve bricht die meisten Karten). Kein sauberer Hebel, ohne Änderung. (3) „Ohne Forschung“ ist auf Eisenkessel und Rostfluss leichter als ohne Erschwernis und bringt ×1,5 Punkte. Nur notiert. NK: Dornwald nach Nacht 9 ohne Druck, Auftrag in `games/nightfall-keep/FEEDBACK.md`.

## 2026-12-14 – v0.334.0, Gletscher „Die Tasche wird leer“ (SL-Lead)
Messung `node tests/glacier-mid-try.mjs`, Kampagne. Vorher: Erz unbegrenzt, kein Hauptbot verlor ♥ zwischen W10 und W21 (Eis 12 ♥: W9 −4, W22 −4). Jetzt: nur Erz versiegt (`deplete.ore` 37, mit den Spätwellen 80 je Feld), die Tasche (4 Felder) ist nach W16 leer, neue Ader am Nordrand (19–21, 0–2, 9 Felder).

| Zeile | Ergebnis |
|---|---|
| Eis + Ader (`ICE_G`, 2 Depots nach Norden) | **12 ♥**, 40 Min., 11 Depots |
| Eis ohne Ader (`STAY_G`) | **L18** (16 → 0) |
| Rand + Ader (`VALLEY_G`, 3 Depots an der Straße) / ohne | 7 ♥ / L18 |
| Eisern mit / ohne Ader · Leicht mit / ohne | 2 ♥ / L18 · 30 ♥ / L20 |

Erz je Feld (nach Wachstum) ohne Ader: 45 → L16, 80 → L18, 120 → L21, 200 → L25. Schwäche: Ohne Ader fällt die Linie in einer Welle (Mörser und Flak leer), nicht allmählich – die Lernkarte nach W10 und die Zahl am Feld warnen vorher. Prognose vor W20 meldet für den Hauptbot „Niederlage“, er verliert aber 0 ♥ (schon vorher −11 statt 0: die Prognose rechnet ohne weiteren Bau).
