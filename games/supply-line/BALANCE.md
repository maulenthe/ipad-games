# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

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
