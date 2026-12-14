# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-14 – v0.338.0, Kapitel III länger: Frostsee 25 → 28 (SL-Lead, `tests/frost-late-try.mjs`)
Bots wie `frostsee.test.js` (`grow`, `spend`), Normal, Seeds 1–3 gleich. Vorher waren W15–W24 leere Skelett-Wellen: Der Hauptbot verlor nach W9 kein ♥ (19 ♥, 33 Min.).
| Bot | 25 W, `lateHp` 2,5 | 28 W, 2,5 | 28 W, **3** | 28 W, 3,5 | 28 W, 4 |
|---|---|---|---|---|---|
| Flak (`FLAK_F`) | 19 ♥, 33 Min. | 19 ♥, 37 Min. | **17 ♥, 39 Min.** | 13 ♥ | 7 ♥ |
| Nur Armbrust | 7 ♥ | L22 | **L22** | L22 | L22 |
| Fest (ohne Nachbau) | L24 | L24 | **W18 → 3 ♥, L24** | L24 | L24 |
| Eisern / Leicht | 9 / 30 ♥ | 9 / 30 ♥ | **7 / 30 ♥** | 3 / 30 ♥ | L28 / 24 ♥ |
Gebaut: 3. Die Spätwellen wechseln Boden (Käfer W16, W24), Luft (Flieger W18, W22, Luftschiffe W25), beides (W19, W26) und Masse (Schwarm W21). Nächster Schritt: Eisgang, Gletscher, Nordlager, Polarnacht (39–41 Min.) – dort sind nur 1–2 Wellen mehr im Rahmen von 45 Min.

## 2026-12-14 – v0.337.0, Kapitel I länger: Kupferschlucht 15 → 17, Rostfluss bleibt 15 (SL-Lead)
Kupferschlucht: W15 14 Flieger, W16 12 Schildträger, `lateHp` 1. TESLA_K 18 ♥ (25 Min., vorher 22), nur Armbrüste L14 wie vorher. Ohne Ausgeben: 4 Tesla-Stufen 11 ♥ gegen 3 neue Spulen 4 ♥ (Lektion hält). `lateHp` 1,2: Hauptbot 18 ♥, aber ohne Ausgeben verlieren beide den Boss mit 1.500 Gold auf der Bank – verworfen.
Rostfluss (getestet, nicht gebaut): W15 8 Käfer, W16 16 Schildträger. Hauptbots gleich (BRIDGE_R 17 ♥, WEST_R L14), aber das fertige Netz ab W11 ohne Bau verliert mit beiden HQ-Wegen (`lateHp` 1) oder beide gleich (0,8: 8/8 ♥ ab W13). Die HQ-Weiche verliert ihren Moment („Zeughaus trägt ein fertiges Netz“). Messingküste 16 (12 Käfer): Hauptbot 20 → 15 ♥, schlechter als die 8-Armbrust-Linie – der Stern hilft dann. Beide bleiben bei 15 Wellen.

## 2026-12-14 – v0.336.0, Kapitel I länger: Eisenkessel 15 → 18 Wellen (SL-Lead, `tests/late-c1-try.mjs`)
Drei Spätwellen vor dem Finale (`campaign.late`), `lateHp` 1,6. Normal, Seeds 1–3 gleich.

| Bot | vorher (15 W) | 18 W, Spätwellen | Minuten |
|---|---|---|---|
| BOTH_E (Hauptbot) | 16 ♥ | 16 ♥ | 22 → 26 |
| LEAN_E (8 Türme, Stern) | 18 ♥ | 18 ♥ | 21 → 26 |
| NORTH_E (nur Nordklinge) | L15 (Boss) | L15 (Sturm Südtor) | 20 |
| Passiv | L3 | L3 | 6 |

Befund: Der Kessel neben dem HQ trägt beide Fronten; selbst 40 Schildträger + 24 Flieger + 20 Käfer kosten keinem Bot mit vollem Ausbau ein ♥. Erst ab `lateHp` 1,9 kostet das Finale den Kessel mit 8 Türmen (1,9: 10 ♥, 2,0: 2 ♥), BOTH_E bleibt bei 16 ♥. 1,6 lässt den Stern bei 8 Türmen erreichbar. Ohne Ausbau (`spend: false`) fällt BOTH_E schon vorher in W14.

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

## 2026-12-14 – v0.333.0, Nordlager „Der letzte Wald“ (SL-Lead)
Messung `node tests/nord-mid-try.mjs`, Kampagne, Stufe 3 harte Linie wie `nordlager.test.js`. Wald 40 → 30 je Feld: Die Vorposten-Wälder sind nach W15 (Nord) und W21 (Süd) leer, der große Wald südlich der Biegung (18–21, 20–22) war nie genutzt.

| Zeile | vorher (Wald 40) | jetzt (Wald 30) |
|---|---|---|
| Hauptbot mit dem letzten Wald (`EAST_N`, +3 Depots, +2 Sägewerke) | – | **12 ♥** (W16 −2), 37 Min., 9 Depots |
| Gleicher Bot ohne den letzten Wald (`STAY_N`) | 14 ♥, ab W7 kein Verlust | **L25** (W16 −2, W22 −6, W25 −6) |
| ohne Stufe 3 · ohne Flak · Flak am Eingang · Kette | L25 · L20 · L25 · L12 | L25 · L18 · L16 · L12 |
| Eisern mit / ohne Wald · Leicht | 4 ♥ · 27 ♥ | 2 ♥ / L22 · 27 ♥ |

Wald 0,7 des alten Werts: beide Wege verlieren W25. 0,8: mit Wald 10 ♥, ohne L25. 0,85: beide gewinnen. Andere Hebel gemessen, nicht gebaut: mehr Saboteure, Käfer oder Flieger in W15–W24 kosten den Hauptbot kein ♥ (die Gasse tötet alles); eine frühere HP-Rampe (ab W8) bricht die Linie in einer Welle statt allmählich.

## 2026-12-13 – v0.314.0, alle 15 Karten × 3 Schwierigkeiten, HP-Reserve, Klippen (Balance-Agent)
Hauptbot je Karte (erste Zeile in `lesson-margins.mjs`, Frostsee mit `grow`), Kampagne, Seeds 1–2 gleich. Reserve = erster HP-Faktor (Schritt 0,1), bei dem der Hauptbot auf Normal verliert. Passiv (nichts bauen) verliert auf allen 15 Karten W1–W3 ✓.

| Karte | ♥ L · N · E | Dauer N | ♥-Verluste N (Welle: Gegner) | Reserve: Verlust in | Gold W20 → Ende |
|---|---|---|---|---|---|
| Kapitel I (1–5) | 30 · 16–20 · 6–10 | 22–23 Min. | nur W7–W10 (Kohlental, Messing: keiner) | ×1,1–1,3: W10–W12 | – → 93–405 |
| Bergpass · Salzküste · Vorposten | 30 · 16–20 · 6–10 | 35–44 Min. | Berg W9, Vorp. W8 + W14, **Salz: keiner in 24 Wellen** | ×1,2 W10 · **×1,1 W23–24 (20 → 0 ♥)** · ×1,2 W10 | 131–780 → 216–1.927 |
| Hafenfestung · Ausgeschöpft | 27–30 · 15–17 · 5–7 | 28–43 Min. | Hafen W8, Ausg. W14 | ×1,1 W8–W14 · **×1,1 W21 (9 → 0 ♥)** | 814 → 949 · 200 → 247 |
| Frostsee (`grow`; fest) | 30 · 19 · 9 (fest: L24 auf allen drei) | 33 Min. | W9; **fest: 19 ♥ bis W23, W24 −19** | – | 1.162 (fest) → 150 |
| Eisgang · Gletscher | 30 · 12–13 · 2–3 | 39–40 Min. | W9–W12, dann nur Luftschiffe (W18, W22) | ×1,2 W13 · ×1,1 W9–W11, dann L22 | ≈ 200 → 1.218–1.746 |
| Nordlager | 27 · 14 · 4 | 37 Min. | W4, W7 (Flieger) | **×1,1 W25 (10 → 0 ♥)** | 310 → 248 |
| Polarnacht (Stufe 3, wie `polarnacht.test.js`) | 30 · 9 · **L22** | 37 Min. | alle Verluste durch Luftschiffe: W12 −4, W18 −4, W22 −2 | ×1,1 W12–W18 | ≈ 270 → 475 |

**Befunde:** (1) Mehr HP brechen die meisten Karten in W8–W14. Danach hält der Hauptbot fast alles. Auf 4 Karten bricht er erst im Finale, ohne Warnung: Salzküste, Ausgeschöpft, Nordlager, Frostsee (fest). → Auftrag „Ausblick aufs Finale“ in `FEEDBACK.md`. (2) Polarnacht Eisern: der Hauptbot verliert als einziger (09.12.: 1 ♥). Kein sauberer Hebel: Flak-Schaden 16 → 18 ändert nichts, 20 → Polarnacht 14 ♥ / Eisern 4 ♥, aber Gletscher „Tal“ Eisern L22 → 3 ♥ und Nordlager „Ecke“ L25 → 3 ♥ (Lektionen weicher). Polarnacht `hp` 0,78 → 0,70: 15 / 5 ♥, aber „ein Weg“ gewinnt (4 ♥); 0,74: schlechter (8 / L22). Ohne Änderung. (3) Waffen: Flammenwerfer in keinem Hauptbot, Tesla nur Kupferschlucht (29 %), Säure 6 % (Salzküste), Kohlental und Bergpass 100 % Armbrust. (4) Ausblick-Rechenzeit (Node): Salzküste ab W19 10 s, Nordlager ab W20 7 s.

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

Ältere Messungen (bis 09.12.): Git-Historie dieser Datei.
