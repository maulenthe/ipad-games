# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Ziel: v1.0** nach der Checkliste in `VISION.md` Abschnitt 0 (Gesellschafter, 2026-11-29). Zielbild: 4–6 Tage.
**Fahrplan danach** (Gesellschafter, 2026-11-30): v1.1 Kommandant mit Talentbaum → v1.2 neue Ketten und Türme → v1.3 Endlos mit Modifikatoren. Siehe „Später“.
Baue keine neuen Systeme außerhalb der Checkliste. Jede Version bringt etwas für das **Spielgefühl** und etwas für die **Grafik**.

## Jetzt

> **Nächstes Item:** SOFORT Clean-Pass (Gesellschafter 03.12.): Bildschirm für Bildschirm, Regeln in `ART.md` „Clean-Pass“. Offen: Endfenster und Kampagne (Art 03.12.), dann übrige Bildschirme (Menü, Forschung, Talentbaum, Fabrik-/Depot-Panel, Einstellungen) je einmal prüfen. Danach „v1.0-Kandidat (Clean-Pass)“ melden, dann Deutsch und Englisch (CEO 03.12.).
> **Stand v0.77.3:** Leerer Rahmen (QA-SOFORT 03.12., Grafik): globale Regel `.hidden { display: none !important; }` in `style.css` (vorher fehlte `.goal-cmd.hidden`), `.unlock-card .btn` 48 px. Test `hidden-rule.test.js`.
> **Stand v0.77.2:** Eine Karte zur Zeit (CEO-Befunde 3, 4 + QA 03.12., Lesbarkeit): Wellen-Knopf in der Welle `WAVE_RUN` („N Gegner übrig“, „Vordersten zeigen ›“) ohne Wellen-Nummer; `updateBanner` setzt Warnungen auf null, solange `tutorialActive()` (Panel-Warnung bleibt); `renderNext` zeigt kein `.rp-next` mehr (CSS entfernt), `tuckReport()` klappt die Bilanz beim Öffnen eines Panels zum Chip, ohne die wartende Lernkarte zu öffnen. `.uc-cost` eigene Zeile in zwei Spalten. Test `clean-layers.test.js`.
> **Stand v0.77.1:** Tutorial nach dem Neuladen (QA 03.12., Spielgefühl): `dispatch` in `main.js` speichert sofort bei `SAVE_NOW` (build, demolish, startWave, upgradeTower, upgradeDepot, research); `rewind(index, state)` in `tutorial.js` setzt beim Start auf den ersten früheren Bau- oder Wellen-Schritt zurück, den die Partie nicht zeigt. Test `tutorial-reload.test.js`.
> **Stand v0.77.0:** Clean-Pass Turm-Panel (CEO-Befunde 1, 2, 5, 6 + QA 03.12., Grafik, Lesbarkeit): `upgradeTree` ohne Preise, `deltaList` liefert immer drei Plätze (`.dslot`), Pfad hat immer 8 Plätze (Kopf, Baum, Knopf, Hauptwert, Balken, Zusatz, Kette, Notiz); CSS `.paths:not(.one) > .path` mit `grid-template-rows: subgrid`, `.deltas` `display: contents`. Kopf zeigt nur `TOWER_HEAD_LINES` (Munition, Engpass) + Warnung, Rest in `.pdetails` hinter `.btn.pmore` (`detailsOpen` bleibt je Seitenaufruf). `chainWarn` nur ohne grüne Prognose (`chain.next` aus `nextForecast()` in `pathModel`). Test `clean-panel.test.js`.
> **Stand v0.76.17:** Ein erster Schritt im Tutorial (QA Kohlental 1/10–3/10, Lesbarkeit, Spielgefühl): `lockText(progress)` in `tutorial.js` → `{ sub, toast }`; Schritt-Feld `lock` (`sawmill`, `boltshop`, `crossbow`, `tower2`), Karten mit Knopf → „Tippe zuerst auf „<next>““, sonst `waveLock.sub`. `main.js` nutzt es für den gesperrten Wellen-Knopf und den Toast (`waveLock.then`). Test in `tutorial-wave-lock.test.js`.
> **Stand v0.76.16:** Turm-Panel lesbar (Art Kohlental W1, Grafik, Lesbarkeit): alle Panel-Texte ≥ 13 px, Preis und Wirkung 15 px (`.cost`, `.dbar-row > span b`, `.uc-cost`). `costParts(text)` in `ui.js` trennt Sperre und Preis auf dem Ausbau-Knopf (`.why-t` 13 px, `b` 15 px, Umbruch nur zwischen den Teilen). `chainWarn(c)`: Ketten-Zeile nur bei Mangel, eine Zeile „⚠ Bedarf · Kette“ + Rat mit Preis; der Munitions-Chip fehlt, sobald die Kette bekannt ist. Kopf enger (`gap` 4 px), Titelspalte 115 px ≥ „Munition kommt“ 110 px. `PER_GOLD_NOTE` kürzer. Test `panel-fonts.test.js`.
> **Stand v0.76.15:** Kampagnen-Karte mit drei Stern-Zielen (QA Fenster „Kampagne“, Lesbarkeit, Grafik): `starRows(lives, challenge)` in `campaign.js` (`win`, `lives`, `challenge`), Zeilen `.star-row` in `ui.js` (Text links, `.tp` rechts mit `nowrap`), Spalte `minmax(385px, 42%)`, `.card-chal` Zeilenhöhe 1,25. Gemessen bei 1180 × 820: Liste 776 von 785 px, keine Zeile bricht um. Test `star-rows.test.js`.
> **Stand v0.76.14:** Nachschub-Balken in der Wellen-Vorschau (QA Eisenkessel W10, Grafik, Lesbarkeit): `needBar(demand, gain)` in `wavebar.js` (`made`, `need`, `gap`, `after`, `closes`, Anteile `share`), `supplyStep` liefert bei `kind === 'chain'` auch `gain` (`fixAdvice` → `gain`), `supplyPreview` in `main.js` → `need: needBar(…)`, `needBarEl` in `ui.js` (`.need-bar`: grün hergestellt, rot Lücke, Strich = Bedarf, helle Linie = nach dem Bau). `needLine` bleibt für Tests. Test `need-bar.test.js`.
> **Stand v0.76.13:** Bauphase mit 1× (QA Kohlental W6, Spielgefühl): `simSpeed(speed, phase, buildMax)` in `engine/loop.js`, `getSpeed` in `main.js` nutzt es (`CONFIG.sim.buildSpeedMax` = 1). `ui.setSpeedCap(n)` → Klasse `run` (gestrichelter Rahmen) am laufenden Knopf, gewählter Knopf blass; Hinweis `CONFIG.sim.buildSpeedNote` einmal je Seitenaufruf (nicht im Tutorial). Test `build-speed.test.js`.
> **Stand v0.76.12:** Depot-Rat mit Preis, Rest und Ort (QA Rostfluss W5, Lesbarkeit, Grafik): `supplyStep(state, check)` in `netplan.js` liefert `{ kind, text }` (`supplyAdvice` = Text), letzter Schritt `depotAdvice(state)` („+1 Depot nahe den Türmen · 40 Gold · noch 4 von 4 frei“, „… fehlen N“, an der Grenze „Depots 4 von 4 · versetze ein Depot …“ mit `buildLimit`/`buildCost`). „Zeigen ›“ (`showDryTowers` in `main.js`) setzt bei `kind === 'depot'` `dryMark.spot` = `depotSpotFor(state, ids)` (freies Feld mit kleinster Summe der Abstände), `drawDryMarks` zeichnet ein grünes Feld „+ Depot“. `forecastLink(f, hint)` verspricht „mit Menge und Preis“ nur, wenn der Rat „N Gold“ enthält. Tests `depot-advice.test.js`, `one-step.test.js`.
> **Stand v0.76.11:** Niederlage „zu wenig Munition“ mit Menge und Preis (QA Kohlental W13, Spielgefühl, Lesbarkeit): `breachReport(state, needs)` rechnet `ammoBalance` mit dem gemessenen Bedarf der verlorenen Welle (`fc.last` → `lostWaveNeeds()` in `main.js`, `fc.shown` ist in der Welle leer) und liefert `fix` (`types`, `counts`, `cost`). `endSummary` hängt `fix` an `m.idle`, `idleFixText` in `sim/stats.js` → „411 Gold nicht genutzt – das sind +5 Sägewerke, +2 Werkstätten (240 Gold).“ bzw. „… kosten 240 Gold, es fehlen 29.“ Test `breach-fix-gold.test.js`.
> **Stand v0.76.10:** Rest QA Turm-Panel (Lesbarkeit, Grafik): Bei Engpass ersetzt eine Zeile „Engpass · HQ ausbauen“ (`supplyText().short` in `netplan.js`, Klasse `bad`/`warn`) die Zeile „Nachschub“. Turm-Zustände höchstens 14 Zeichen („Munition kommt“, „Keine Munition“, „Nicht im Netz“), damit der Kopf einzeilig bleibt (Titelspalte 113 px). Gemessen bei 1180 × 820 mit Engpass und „zu wenig“ in beiden Spalten: 584 von 592 px. Test in `panel-tiers.test.js`.
> **Stand v0.76.9:** Turm-Panel in jeder Stufe (QA Armbrust W7, Grafik, Lesbarkeit): `pathLayout(paths)` in `ui.js` → genau ein Pfad ohne `next`: `.paths.one`, Leiste `.path.done` (Baum ohne Preise, `CONFIG.panel.doneNote`), offener Pfad `.path.wide` (Raster: Kopf | Baum, Knopf + `upchain` links, `deltas` rechts). „Ziel“ in `.seg.target`. „Verbrauch“ als Zeile `use` direkt unter „Munition“ (`main.js`, Warnung `pwarn` danach). Engere Abstände nur in `.info`. Gemessen bei 1180 × 820 (Grenze 592 px): 0/0 587, II/0 und II/I 542, II/II 441, I/II 518. Rest (Engpass-Zeile) erledigt in v0.76.10. Test `panel-tiers.test.js`.
> **Stand v0.76.8:** Ehrliche Endbilanz (QA Kohlental ohne Türme, Spielgefühl, Lesbarkeit): `summarize` → `noTowers` (`towerTime` = 0), `readyTile(m, breach)` in `sim/stats.js` („–“ + `stats.noTowerText`, Klasse `.end-tile.none` grau), `endTips` ohne Tipp beim Grund `none`, „Besiegt von“ mit `stats.noTowerKillsText`, leeres „Hergestellt“ mit `stats.noGoodsText`. Test `end-no-towers.test.js`.
> **Stand v0.76.7:** Turm-Panel ohne Scrollen bei 1180 × 820 (Art, Grafik, Lesbarkeit): `lockPrice(why, cost)` in `sim/learn.js` → Knopf „🔒 Welle 4 · 25 Gold“ / „🔒 Forschung · 60 Gold“ (`pathModel` in `main.js`, `.cost.why` 12 px eine Zeile); `upChainRow` in `ui.js` drei kurze Zeilen („Bedarf 82 → 91“, „Kette 60/min · zu wenig“, Rat als Icon + Anzahl `count` aus `chainView` + Preis), Zeilen umbrechen statt abschneiden. Gemessen: Panel 610 px, kein Scrollen, keine Zeile breiter als die Spalte. Test `upgrade-lock-price.test.js`.
> **Stand v0.76.6:** Ein Name je Front (QA Eisenkessel, Grafik, Lesbarkeit): Pier-Namen nicht mehr in der Gelände-Ebene, sondern je Frame (`drawPierNames` in `render.js`); Routen mit Anmarsch-Schild am Rand (`signRoutes` in `gatesign.js`, `entrySigned` in `main.js`) zeigen keinen Namen, sonst steht er ganz im Bild (`pierLabelX`, Abstand `gateSign.labelMargin`). Test `pier-names.test.js`.
> **Stand v0.76.5:** Bau-Hinweis verdeckt keine Bauplätze (QA Kohlental, Lesbarkeit, Grafik): `ui.setToolFit(covers, pinned)` misst die ganze Karte, `hintSlim` → Klasse `.slim` (eine Zeile: Gut, Stand, Rat mit Preis; ohne Balken, „pro Minute“ und Bedienzeile), wenn sie über einem freien Feld des Gebäudes liegt (`coversBuildable` mit `canBuildTool`/`screenTile` in `main.js`, je Frame `toolFit()`) oder ein Feld gewählt ist. Neues Werkzeug zeigt zuerst die ganze Karte. Test `hint-slim.test.js`.
> **Stand v0.76.4:** Bau-Rat geprüft (CEO 02.12. aus Codex-Review, Spielgefühl): `sim/trial.js` (`trialSpot` freies Netz-Feld mit der meisten Pfad-Strecke, offene Punkte ×`trial.openWeight`; `trialState` baut Armbrust/Turm/Fabriken + Armbrust/Ausbau auf einer Kopie; `trialBetter` weniger ♥ oder keine Niederlage; `trialSteps` Rat, dann Ausbau). `forecastStart(…, { realOnly })`. `main.js`: `wantedStep`, `updateTrial` (Rest des Frame-Budgets nach der Prognose), `checkedNow` → `coverView().checked` und `livesCause` (`NO_STEP`). `coverStep` zeigt nur den geprüften Schritt. Test `advice-trial.test.js` (QA-Stand Kohlental vor W8, 7 Armbrüste, 554 Gold).
> **Stand v0.76.3:** Ein Rat macht die Prognose nie schlechter (QA Kohlental W8, Spielgefühl): `coverStep` in `wavebar.js` gibt bei grüner Prognose (`supply.forecast && supply.ok`) keinen Turm-Rat und kein freies Gold; Armbrust-Rat prüft `ammoBalance(…, 'crossbow', forecastNeeds()).fix` (`crossbowFix` mit Cache, `coverView` in `main.js`) → Rat `chain` mit `chainFirst`; `livesCause(…, ammoFix)` ebenso. Test `advice-safe.test.js`.
> **Stand v0.76.2:** Talente mit echten Zahlen (QA 02.12., Lesbarkeit): `nodeDelta(id, difficulty)` (Startgold je Schwierigkeit, Label „Startgold Leicht“), `commanderModel(…, difficulty)`, `matchTalents`/`talentRows(talents, difficulty)` mit `items` (Name, Label, Vorher → Nachher) je Talent; Ziel-Karte eine Zeile je Talent, Karte höchstens Bildschirmhöhe, Liste `.cmd-match` scrollt, 380 px breit; `levelWithTalents` für Hauptmenü- und Kampagnen-Text. Test in `match-talents.test.js`.
> **Stand v0.76.1:** Talentbaum in Ast-Farben (Art 02.12., Grafik, Lesbarkeit): `THEME.branch` (Logistik `ok`, Industrie `copper`, Feuerkraft `brass`) als `--branch` je Spalte; Linie 3 px durch die Kreise (`::before`/`::after`, Farbe bis zum letzten genommenen Knoten über `:has(+ .on)`); Zustände `on`/`open`/`poor`/`locked` mit grauen Zahlen; Ast-Balken (`max` im Modell); Menü-Knopf mit `commanderModel().top` (28 px). Test in `commander.test.js`.
> **Stand v0.76.0:** Kommandant in der Partie (Grafik, Lesbarkeit, Motivation): `matchTalents`, `talentRows` (je Ast eine Zeile, höchstens 3), `talentBadge` in `commander.js`; `hudGoal` → `goalModel({ talents })` → Schild `.goal-cmd` im Ziel-Knopf („15 Talente“ mit Ast-Icon); Ziel-Karte `.cmd-match` (`goalText` in `main.js`, `showGoalCard` in `ui.js`). Geprüft bei 1180 × 820 mit allen 15 Talenten (Karte passt). Test `match-talents.test.js`.
> **Stand v0.75.1:** SL-041 Ein Rat (QA Eisenkessel W8/W9, Spielgefühl, Lesbarkeit): `dryStep` in `netplan.js` (Reihenfolge wie `supplyAdvice`: Netz aus → Kette/Herstellung → Knoten ausgelastet oder Turm nahe am Knoten (`homeNode`, `dryWarning.nearShare` = 0,6 des Radius) → „Baue das HQ aus“ → Depot), genutzt von `warning` (Banner „Front bricht“ und Warnung) in `hints.js`; `deliveryStuck` nach `netplan.js`. `supplyAdvice` letzter Schritt: Turm nahe am Knoten → „HQ liefert zu langsam · HQ ausbauen“. Bilanz: `forecastLink` in `wavebar.js`, `ui.setReportLink` tauscht den Rat, sobald die Prognose fertig ist. Vorschau: `coverStep` (Rat `first`: „Zuerst Nachschub, dann Türme“, kein Gold-Rat bei rotem Munitionsmangel). Test `one-step.test.js`.
> **Stand v0.75.0:** SL-040b Kommandant (CEO-SOFORT 02.12. Schritt 2a + 2c, Grafik, Lesbarkeit, Motivation): `src/commander.js` (`commanderModel`, `nodeDelta`: Vorher/Nachher mit denselben Regeln wie die Partie), `openCommander` in `ui.js` (3 Spalten, Linien zwischen Knoten, Zustände `on`/`open`/`poor`/`locked` mit Schloss, „TP: N von M verteilt“ mit Balken, „Neu verteilen“), Knopf im Hauptmenü (`titleModel().talents`), „+1 TP“ an freien Sternen der Kampagne, Endbilanz „+N Talentpunkte“ (`tp-gain`). Handler `commanderModel`/`onTalent`/`onTalentReset` in `main.js` speichern `meta.talents`. Test `commander.test.js`. Geprüft bei 1180 × 820 (Menü und Baum passen ohne Scrollen).
> **Stand v0.74.0:** SL-040a Talentbaum in der Simulation (CEO-SOFORT 02.12. Schritt 2b, Spielgefühl): `CONFIG.commander` (Äste, Knoten, Kosten 1-2-2-3-4, Wirkungen), `sim/talents.js` (`hasTalent`, `talentMul`, `talentAdd`, `buildCost`, `upgradeCost`, `refundRate`; Meta: `talentPoints`, `validTalents`, `nodeState`, `toggleTalent`). `createState(…, talents)` kopiert nach `state.talents`; `SAVE_VERSION` 19 + Migration. Wirkungen: Träger (`stepCarriers`), Netzradius (`netRadius` in `network.js`), volle Türme (`build`), Durchsatz (`refillTokens`), Feldbahn (Token je Gut 1/carry in `send`, Depot-Preis), Startgold, Fabriken (`recipeTime`, `supply.js`), Rohstoff-Preise, Labor-FP, Rückbau (`refundFor(b, state)`), Schaden (`damageEnemy`), Magazine (`capOf`), Reichweite (`towerRange` in `towers.js` an allen 7 Stellen), Ausbau-Preis (`nextTier(b, path, state)`), Ersatzmagazin (`b.spare` in `startWave`, `spareShot` in `stepTowers`). Bauleiste zeigt Partie-Preise (`pricesOf` in `main.js`, `setTool(…, prices)`). Test `talents.test.js` (jeder Knoten vorher/nachher, Migration, Meta, Grenzen).
> **Stand v0.73.1:** Turmformen auf der Karte (Art Eisenkessel W10, Grafik, Lesbarkeit): Armbrust mit Stahlplatte, Bogen 0,3 vor der Mitte, Sehne als V hinter die Mitte, Schaft ab der Mitte bis `anim.crossbowStock` (höchstens 0,3); Mörser von oben (`anim.mortarTop`: Kupferring, Loch `THEME.ink`, Mündung 0,12 zum Ziel, Zwilling bei Taktik III). Träger-Marken: `mergeTokens` in `marks.js`, eine Marke mit Zahl ab `anim.tokenMerge`. Tipp-Zeile `hint` in `cardRects` (Tor-Schilder weichen aus). Test `tower-shapes.test.js`.
> **Stand v0.73.0:** Ein Bedarf (QA Rostfluss W12/W14, Spielgefühl, Lesbarkeit): `forecastStep` spielt nach der echten Kopie eine Kopie mit vollen Türmen (`topUp`), `forecastResult.needs` je Gut; `ammoBalance(…, needs)` und `upgradeBalance(…, needs)` (`needOf` in `sim/supply.js`), `forecastNeeds()` in `main.js`; `supplyAdvice` rechnet mit `demand` statt `chainAdvice`. `fixFor` in Runden mit `counts`/`cost`, `fixPart`, `supply.plural`, `priceText` in `ui.js`. Test `one-demand.test.js`.
> **Stand v0.72.3:** Lernkarten-Überschrift je Karte (`tipHead` in `maps.<id>.campaign.learn`, `showUnlock` in `ui.js`): „Wann?“ nur bei Zeitpunkt, sonst „So geht’s:“ (QA, Lesbarkeit). Test in `learn.test.js`.
> **Stand v0.72.2:** Kampagne ohne `storage`/`depot3` (Balance-Auftrag): `maps.<id>.campaign.tech` aller 5 Karten, `checkDepotUpgrade` → „Höchste Stufe auf dieser Karte“, `upgradeModel` ohne Knopf, wenn `techAllowed` fehlt. Hauptbots unverändert 20 · 15 · 19 · 15 · 13 ♥; Test in `campaign-maps.test.js`.
> **Stand v0.72.1:** Armbrust-Icon (QA Kohlental, Grafik, Lesbarkeit): `drawBuildingShape` ohne Gebäude und ohne Zielwinkel = Icon-Pose (`icon` in `render.js`: nach oben, Bogen 0,34, Sehne gerade und mindestens 1,2 px, Bolzenspitze); Test `crossbow-icon.test.js`.
> **Stand v0.72.0:** Prognose zählt die Leben (QA Kohlental W6/W7, Spielgefühl): `forecastResult` liefert `lives`/`fatal` (Kopie gegen echten Stand), `forecastLine` → „Prognose: −N ♥“ / „Niederlage“, `livesCause` (Grund + Schritt, `fireStep` in `sim/forecast.js`: Armbrust / Turm / Ausbau mit Herausforderungs-Grenze), Mini-Zeile „⚠ −N ♥“, `moreWarn` nur bei Munitionsmangel (`short`). Test `forecast-lives.test.js`.
> **Stand v0.71.1:** Prognose auf einen Blick (QA Wellen-Vorschau, Lesbarkeit): `forecastLine` → „Prognose: N % leer“ (höchstens 20 Zeichen, Test in `forecast.test.js`), `.chip.supply small` 13 px, Titel `nowrap`, „Zeigen ›“ rechts.
> **Stand v0.71.0:** Ein Zeichen heißt: hier handeln (Art Eisenkessel W10, Lesbarkeit): `chipShown` in `marks.js` (Lager voll nur in der Netz-Ansicht), Lagerbalken Messing bei `outputFull` (`render.js`), Chip-Größe und -Lage `anim.statusMark.edgePx`/`maxShare`, `boldBolt` in `icons.js` (unter 24 px und im Lieferungs-Sprite). Test `status-mark.test.js`, Bild mit `BOTH_E` bis Welle 10 geprüft.
> **Stand v0.70.3:** Ein Rat für den Nachschub (QA Kohlental W7 und W4, Spielgefühl): `fixAdvice` von `netplan.js` nach `sim/supply.js`, die Niederlage „leere Türme“ nutzt `ammoBalance` + `fixAdvice` (Titel „Durchbruch: zu wenig …“, Icon = Gebäude), sonst `breach.slowFix` (Depot). Bau-Hinweis: `toolBalance` in `main.js` hängt die Prognose an (`next`), `balanceLevel` → `tight` (orange „knapp“, `.bal-note`). Tests `breach-dry`, `balance-forecast`.
> **Stand v0.70.2:** SL-036 Wartungshalle 60 Gold, Forschung „Wartung“ 60 FP (`buildings.servicehall.cost`, `tech.nodes.service.cost`). Messung Eisenkessel Normal, `BOTH_E` + `spend`, „Wartung“ nach dem Labor, 2 Hallen Sparbetrieb nach der 2. Zeche: 90/110 N W12, 60/60 S 15 ♥ (Schnellfeuer S 9 ♥), ohne Hallen S 13 ♥; Test in `service-hall.test.js` (Balance-Auftrag, Spielgefühl).
> **Stand v0.70.1:** Ausbau-Karte mit Ketten-Bilanz (`upgradeBalance` in `sim/supply.js`, `chainView`/`upChainRow` in `ui.js`, `.upchain`): Kette, Bedarf vorher → nachher, „reicht“ / „zu wenig → +1 …“ (`fixFor`); ersetzt den Chip „höchstens … /min“, nur bei Mehrbedarf (QA Kupferschlucht W3 Teil 2, Lesbarkeit).
> **Stand v0.70.0:** Nachschub-Prognose: Die Vorschau spielt die nächste Welle auf einer Kopie des Spielstands in Scheiben (`sim/forecast.js`: `forecastStart/Step/Result`, Werte `forecast` in `config.js`, höchstens 4 ms je Frame) und zeigt „Prognose: Türme ca. N % ohne …“ mit Bedarf gegen Herstellung (`demand`, `needLine` in `wavebar.js`) und Rat (`supplyAdvice` nutzt `demand` → `fixAdvice`); „Mehr Gegner“ nur bei Mangel in der Prognose (`moreWarn` in `ui.js`; QA Kupferschlucht W3, Spielgefühl, Nachschub-Puzzle).
> **Stand v0.69.13:** „In Reichweite“ unter dem Richtwert nennt freies Gold ab `preview.idleTowers` = 2 Armbrüsten (`coverGold` in `sim/breach.js` mit Herausforderungs-Grenze und Depot-Kosten, `coverGoldText` in `wavebar.js`, `.act.gold`; QA Kohlental W4, Lesbarkeit, Spielgefühl).
> **Stand v0.69.12:** Tutorial sperrt „Welle rufen“ in der Bauphase vor dem Schritt `waveFrom` (`waveLocked` in `tutorial.js`, Texte `tutorial.waveLock`); der Countdown kann die Welle weiter starten, keine Sackgasse (QA Tutorial 2/10, Spielgefühl).
> **Stand v0.69.11:** Leben-Stern-Meldung auch, wenn die Welle im selben Moment endet (`livesStarNotice` in `campaign.js`: Phase `wave` oder `build`; `starWatch.lostWave` in `main.js`), Bilanz mit Schild „★ Leben-Stern verloren“ (`starLost`, `.rp-starlost`; QA Kohlental, Spielgefühl, Lesbarkeit).
> **Stand v0.69.10:** Schild am Tor nach der Niederlage in fester Bildschirmgröße (`breachPlate` in `render.js`, Werte `breachSign`: Schrift 15 px, Höhe 30 px), außerhalb des pulsierenden Rings (1,4 Felder); Gebäude-Panel `.info` deckend (`THEME.panelSolid`, CSS `--panel-solid`; QA Messingküste, Grafik, Lesbarkeit).
> **Stand v0.69.9:** Niederlage „leere Türme“: ein Turm zählt erst ab `breach.dryWaveShare` = 20 % der Wellenzeit leer (`dryMinSeconds` in `sim/breach.js`, mindestens `stats.drySeconds`); in langen Wellen zählt `noAmmo` im Moment der Niederlage nur mit dieser Zeit. Kachel „Türme feuerbereit“ zeigt darunter „Welle N: X %“ (QA Messingküste, Spielgefühl, Lesbarkeit).
> **Stand v0.69.8:** `gapNetShare` in `sim/breach.js` misst den Anteil der roten Strecke, den eine Armbrust von einem freien Netz-Feld erreicht; Niederlage „Depot zuerst“ unter `breach.netShare` = 50 % („größtenteils“ ab > 0). Bauphase: `depotStep` rät `depot` / `depotMove` (Depot-Grenze) nur, wenn kein Punkt einer roten Strecke erreichbar ist (erste Minuten behalten „Baue eine Armbrust“). Fix zu v0.69.6: Feld-Cache prüfte Felder nur für den ersten Punkt (QA Kupferschlucht, Spielgefühl, Nachschub-Puzzle).
> **Stand v0.69.7:** Endfenster nach der Niederlage: Knopf „Nochmal“ zweizeilig (`btn primary retry` in `openEnd`, `.btn.retry` in `style.css`), Karte und Schwierigkeit klein ohne Umbruch; geprüft bei 1180 × 820 mit Kupferschlucht · Normal und Messingküste · Eisern (QA, Grafik, Lesbarkeit).
> **Stand v0.69.6:** Niederlage „zu wenig Reichweite“: Liegt kein Bauplatz im Netz in Armbrust-Reichweite der roten Strecke (`gapOffNet` in `sim/breach.js`, `offNet` im Bericht), rät der Grund „Baue zuerst ein Depot zur roten Strecke, dann Türme dort“; die Gold-Zeile im Endfenster zieht die Depot-Kosten ab (`idleGold(…, depot)`, `endSummary` in `main.js`; QA Kupferschlucht, Spielgefühl, Lesbarkeit).
> **Stand v0.69.5:** Ein Nachschub-Rat: Warnung (`actDry`, `dryAdvice` in `hints.js`), Bilanz (`reportAdvice` in `main.js`) und Vorschau (`supplyAdvice`) nutzen `chainAdvice` in `netplan.js` (Glied fehlt → Kette zu klein, mit Zwischenspeicher je Netz-Stand); „Baue mehr Fabriken …“ nur als letzter Ersatz (QA Kohlental, Lesbarkeit).
> **Stand v0.69.4:** ✓-Knopf liegt nie auf einem Feld, auf dem das gewählte Gebäude stehen darf: Seiten rechts, unten, oben, links, dann 1 Feld weiter (`confirmPlace` mit `covers`, `coversBuildable` in `placement.js`, `validGrid` in `main.js`; QA Tutorial 2/10, Spielgefühl, Lesbarkeit).
> **Stand v0.69.3:** Messingküste ohne Panzerkäfer in Welle 12 (`maps.messingkueste.campaign.waves`): `SOLID_M` `spend` 15 ♥, `surplus` 14 ♥ (vorher 2), Eisern `surplus` S 4 ♥, `OPEN_M` weiter N W14 (Balance-Auftrag, Spielgefühl).
> **Stand v0.69.2:** Niederlagen-Grund zählt die Türme, die in der verlorenen Welle leer standen (`dryInWave` in `sim/breach.js` aus `dry.list` des Wellenberichts bzw. `waveDry`); 0 leere Türme → Reichweite oder Feuerkraft; ab `breach.idleGold` = 100 Gold nennt der Grund das übrige Gold (QA Eisenkessel, Spielgefühl, Lesbarkeit).
> **Stand v0.69.1:** Wellen-Vorschau: Schild „neu“ in der Namenszelle (`previewRow` in `wavebar.js`, `.chip .nm`), Fronten-Spalten fest 42 px, Test `preview-columns.test.js` für Messingküste und Eisenkessel (QA Eisenkessel, Lesbarkeit).
> **Stand v0.69.0:** Feld-Schilder eines Guts, das der Spieler schon fördert, sind klein und blass ohne Rand (`fieldSignQuiet` in `sim/fields.js`, Werte `fieldSign.quietScale/quietAlpha`); das passende Förder-Werkzeug zeigt sie wieder voll (eigener Blick auf die Karte mit Netz: leere Felder waren größer als die eigenen Gebäude, Grafik, Lesbarkeit).
> **Stand v0.68.4:** Kohlental-Finale ohne Klippe: Welle 14 = Skelett 13 + 6 Flieger + 16 Läufer ab 30 s + Dampfkoloss (`campaign.waves` in `config.js`). Bot `mixed` S 17 ♥ (vorher 10), Eisern `mixed` S 7 ♥ (vorher N W14). Messung in `BALANCE.md` (eigener Spieltest-Befund aus den Ideen, Spielgefühl).
> **Stand v0.68.3:** Tor- und Anmarsch-Schilder weichen dem Bau-Hinweis und dem ✓-Knopf aus (`cardRects` in `ui.js` mit `toolInfo`, `confirmBtn`; QA Rostfluss, Grafik, Lesbarkeit).
> **Stand v0.68.2:** Turm-Panel: Legende „je Gold 1× = so gut wie ein neuer Turm“ neben „Ausbau“ (`PER_GOLD_NOTE`, `hasPerGold` in `ui.js`, `.ctl-note`), Ausbau-Werte mit einer Nachkommastelle (QA, Lesbarkeit, kein Hover auf dem iPad).
> **Stand v0.68.1:** Offener Bau-Vorschlag mit ✓ blendet die Wellen-Vorschau aus (`#ui.pin-open`, `confirmOpen` in `ui.js`), die Zeile über „Welle rufen“ hebt den Vorschlag auf (`onUnpin`; QA Rostfluss, Spielgefühl, Lesbarkeit).
> **Stand v0.68.0:** Neue Gegnerart mit Schild „neu“ in der Wellen-Vorschau (`newEnemyTypes` in `sim/waves.js`, `freshMarked` in `main.js`); Tipp „Neu in Welle N“ nennt den Konter der Karte (`newEnemyText` in `hints.js` mit `counterTip`), Gegner-Texte ohne Turm-Rat (eigener Spieltest Kohlental Welle 8, Spielgefühl, Lesbarkeit).
> **Stand v0.67.2:** Munitions-Warnung als Plakette an der oberen rechten Ecke, höchstens 60 % der Turmgröße, mindestens 16 px, über allen Gebäuden (`warnBadgeSize` in `marks.js`, `drawBadges` in `render.js`; Art, Grafik, Lesbarkeit).
> **Stand v0.67.1:** Turm-Panel „Verbrauch“ in zwei Zeilen (Zeilenart `two`, CSS `pre-line`); Tutorial-Rahmen „♥ Tor“ fehlt bei offenem Panel (QA, Lesbarkeit).
> **Stand v0.67.0:** Schild „» Anmarsch“ am Bildrand (Begriff „Eingang“ ist im GLOSSAR schon belegt), wenn der Pfadanfang nicht frei sichtbar ist (`entriesOf`/`entrySpot` in `sim/map.js`, `entryName` und `kind` in `gatesign.js`, `.gate-sign.entry`); Tipp fährt zum Anmarsch (`glideToEntry`; QA Kupferschlucht, Grafik, Lesbarkeit).
> **Stand v0.66.0:** Herausforderung vor der Wahl sichtbar: Bau-Karte mit „4 / 4 ★“ (`buildLimit` in `sim/challenge.js`, `limitsView` in `main.js`), rot an der Grenze; ✓-Knopf rot „Bauen · ★ verlieren“ und breiter (`breaks` in `confirmPlace`, `buildConfirm.wWarn`; QA, Spielgefühl, Lesbarkeit).
> **Stand v0.65.0:** Nachschub-Zeile der Vorschau antippbar („Zeigen ›“): Kamera rahmt die Türme, die in der letzten Welle leer standen, Ring und Schild „18 s leer“ für `preview.dryMarkSeconds` (`dry.list` in `recordWave`, `list` in `supplyCheck`, `drawDryMarks`; QA-Idee, Spielgefühl, Nachschub-Puzzle).
> **Stand v0.64.0:** Offenes Gebäude-Panel blendet die Wellen-Vorschau aus (`#ui.panel-open`), eine Zeile über „Welle rufen“ zeigt Welle, Gegner, Boss und die schlimmste Warnung (`previewSummary` in `wavebar.js`); Tipp schließt das Panel (QA, Grafik, Lesbarkeit).
> **Stand v0.63.4:** Nachschub-Zeile der Vorschau mit Schwere „Türme 21 % der Zeit ohne Bolzen“ (`lost`, `level` in `supplyCheck`, rot ab `preview.supplyLowShare` = 10 %) und einem gemessenen Rat (`supplyAdvice` in `netplan.js`: Glied fehlt → Produktion zu klein → Knoten ausgelastet → Weg; QA, Spielgefühl, Nachschub-Puzzle).
> **Stand v0.63.3:** Tutorial-Schritt 1 zeigt den ganzen Pfad über der Lernkarte (`view: 'route'`, `routeBox` in `sim/map.js`) und rahmt das Tor („♥ Tor“, `gate: true`, `.spot-gate`); der nächste Schritt gleitet zurück zur Startansicht (Art, Grafik, Lesbarkeit).
> **Stand v0.63.2:** Boss-Zeile der Wellen-Vorschau hat die Klasse `chip is-boss` statt `boss` (die Regel `.boss` gilt nur für den Boss-Lebensbalken; QA, Lesbarkeit).
> **Stand v0.63.1:** Richtwert „In Reichweite“ je Welle: bis Welle 3 gut ab 8 s, danach 12 s (`coverGoal` in `sim/breach.js`, `preview.coverEarly`). Messung Kohlental Normal: 2 Armbrüste 9,6 s halten Welle 1–3 ohne Verlust, Welle 4 −6 ♥; 3 Armbrüste 13,3 s halten bis Welle 5 (eigener Spieltest, Spielgefühl: kein Widerspruch zum Tutorial).
> **Stand v0.63.0:** Kampagne: Rohstofffelder ohne Kette auf der Karte sind Boden (`terrainUnused` in `sim/tech.js`; Placement, Terrain-Schicht, Kartenbild, Turm-Plätze). Kohlental zeigt nur Wald (eigener Spieltest erste Minute, Grafik, Lesbarkeit).
> **Stand v0.62.0:** Bilanz zeigt die Serie „✓ N ohne Verlust“ ab 2 Wellen (`clean` in `waveReport`, Wert `stats.cleanStreak`; Spielgefühl, Erfolg spürbar).
> **Stand v0.61.1:** „In Reichweite“ in 3 Stufen: rot < 8 s, orange 8–12 s „knapp“ mit Rat, grün ab 12 s (`level`, `advice` in `coverageHint`; Rat hält die Turm-Grenze; QA, Lesbarkeit).
> **Stand v0.61.0:** Sieg mit offenen Sternen: Knopf „Nochmal“ mit dem offenen Ziel, Meldung „Ziel dieser Partie“ (`openStars` in `campaign.js`, `replayView` in `main.js`); Kampagne zeigt Sterne je Schwierigkeit „★ 4/15“ (Gesellschafter-Frage „Will ich sofort weiterspielen? Gibt es nach 2 Stunden neue Ziele?“, Spielgefühl, Motivation).
> **Stand v0.60.8:** Kampagne: gesperrte Karte grau mit Schloss (Plan und Zeile), gewonnene Karte mit Häkchen, jede Karte mit 3 Sternplätzen (`cardState` in `campaign.js`; Art, Grafik, Lesbarkeit).
> **Stand v0.60.7:** Kampagne als Liste, eine Zeile je Karte mit Plan-Bild der ganzen Karte (`mapplan.js`, `drawMapPlan`, Farben `THEME.plan`, Größe `campaign.pic`; QA, Grafik, Lesbarkeit).
> **Stand v0.60.6:** Neuer Turm in der Bauphase mit Munition unterwegs zeigt grau „Bolzen unterwegs“, kein ⚠, kein roter Ring (`ammoComing` in `marks.js`; QA, Spielgefühl).
> **Stand v0.60.5:** Engpass im Turm-Panel und Ring auf der Karte nur bei echtem Mangel (`starving` in `netplan.js`): in der Welle wenig/keine Munition oder `drySeconds` leer, in der Bauphase der Turm aus der letzten Bilanz. Vorher riet das Panel beim Auffüllen des ersten Turms „HQ ausbauen“ (eigener Spieltest, erste Minute, Spielgefühl).
> **Stand v0.60.4:** Auswahl unter dem Gebäude-Panel gleitet links neben das Panel (`revealLeftOf`), „Netz-Ansicht“ rahmt alle Gebäude in den freien Bereich (`fitBoxView`, Werte unter `camera.panelGap/netPad/freeMargin`; Art, Grafik, Lesbarkeit).
> **Talentbaum-Entwurf (v1.1) in VISION.md §0.3:** 3 Äste × 5 Knoten, 1 Stern = 1 TP (höchstens 45), Kosten 1/2/2/3/4, jederzeit neu verteilbar. **Kein Code vor der Freigabe** (Mauritz oder CEO-Review).
> **Stand v0.60.3:** Wellen-Karte während der Welle einzeilig (48 px), Startansicht im freien Bereich zwischen HUD und Bau-Leiste zentriert (Art, Grafik, Lesbarkeit).
> **Stand v0.60.2:** Tor-Schild nur bei verdecktem Tor (`gateSeen`: im Bild und unter keinem HUD-Element), am oberen und unteren Rand rückt es seitlich an Karten vorbei, Höhe 44 px (QA, Grafik, Lesbarkeit).
> **Stand v0.60.1:** Fehlt ein Glied der Kette (Werkstatt ohne Sägewerk), nennen Warnung, Turm-Panel, Bilanz, Vorschau und Niederlage es: „Baue ein Sägewerk für Holz“ (`missingLink`, `linkAdvice` in `sim/supply.js`; QA, Spielgefühl).
> **Stand v0.60.0:** Forschung öffnet Felder sichtbar: Schilder springen auf mit goldenen Ringen, Meldung „Neue Felder: Erz, Kohle“ (`fieldsOpenedBy`); kein Schild für Ketten, die die Kampagnenkarte nicht anbietet (Spielgefühl, Progression mit Gefühl).
> **Stand v0.59.0:** Feld-Schilder: jedes freie Rohstofffeld zeigt das Icon seines Guts, bei gewählter Förderung leuchten die passenden Felder gold (`src/sim/fields.js`, Werte unter `fieldSign`; CEO-Befund „Kartenstart wirkt leer“, Grafik, Lesbarkeit).
> **Stand v0.58.0:** Tor-Schilder am Bildrand („♥ Nordtor“ mit Pfeil, `src/gatesign.js`, Werte unter `gateSign`), Tipp fährt zum Tor, weichen Lernkarte, Tutorial und Wellen-Vorschau aus, fehlen unter dem Gebäude-Panel (QA, Grafik, Lesbarkeit).
> **Stand v0.57.3:** Turm-Panel „Engpass: HQ überlastet“ rot, „ausgelastet“ orange; Begriff im GLOSSAR (QA, Lesbarkeit).
> **Stand v0.57.2:** An der Turm-Grenze der Herausforderung (`towerRoom` = 0) raten Durchbruch-Kasten, Gegner-Tipp und End-Tipp nur zum Ausbau (QA, Spielgefühl, Lesbarkeit).
> **Stand v0.57.0:** Hauptmenü mit festem Schaubild (eigener Zustand aus `sim/showcase.js`, Werte in `config.js` unter `menu.showcase`): Netz mit fließenden Gütern, 5 Armbrüste, Gegner auf dem Pfad (Art, erster Eindruck, Grafik).
> **Stand v0.56.4:** Leer-Warnung nur bei echter Not: Gegner in Reichweite oder 3 s der Welle leer, mit Munition unterwegs 8 s (QA, Spielgefühl).
> **Stand v0.57.1:** Eisenkessel „Höchstens 8 Türme“ (vorher 16, band nicht). Messung Normal / Eisern, `spend`: `BOTH_E` 14 Türme S 13 / 3 ♥ (bricht die Grenze) · `LEAN_E` 8 Türme (4 Armbrüste, 4 Mörser, beide Fronten) S 18 / 8 ♥ · `LEAN_BOWS_E` 8 Türme (nur 2 Armbrüste an den Fronten) S 4 ♥ / N W10. Befund: Die Grenze bindet, die Mischung ist die Entscheidung (Balance, Spielgefühl).
> **Stand v0.56.3:** Wellen-Vorschau rechts neben den Reitern, Bau-Hinweis so breit wie die Reiterleiste, Test prüft die Rechtecke bei 1180 × 820 (QA, Grafik, Lesbarkeit).
> **Stand v0.56.2:** Messingküste startet mit beiden Stegen über der Wellen-Vorschau (QA, Grafik, Lesbarkeit).
> **Stand v0.56.1:** Kupferschlucht „Höchstens 4 Armbrüste“, Rostfluss „Höchstens 4 Depots“ (Balance: der dritte Stern kostet etwas). Rat zu ungenutztem Gold hält die Grenze (QA). **Offen:** Eisenkessel braucht eine Herausforderung, die bindet (16 Türme binden nicht) – erst messen, dann wählen.
> **Stand v0.56.0:** Wellen-Vorschau mit Nachschub-Zeile (rot „Bolzen: 4 von 5 Türmen leer in Welle 6“, grün „Nachschub reicht“) und Richtwert „gut ab 12 s“ (QA, Spielgefühl, Nachschub-Puzzle).
> **Stand v0.55.2:** Wellen-Vorschau mit „Gegner N (+M)“, orange ab +15 % (QA, Spielgefühl, Nachschub-Puzzle).
> **Stand v0.55.1:** Turm-Panel ohne Scrollen: Abriss als Symbol-Knopf im Kopf, Wirkung und je Gold in einer Zeile (Art, Grafik, Lesbarkeit).
> **Stand v0.55.0:** Vorschau „In Reichweite: N s je Gegner“ (schwächster Weg, Zusammenfluss zählt für jeden Weg), rote Strichlinie nur bei Gefahr (QA, Lesbarkeit, Spielgefühl).
> **Stand v0.54.3:** Meldung prüft den Platz über großen Fenstern (Kampagne, Anleitung, Endfenster) erneut und wartet sonst (Lesbarkeit).
> **Stand v0.54.2:** Warnung in 2 Zeilen (was passiert, was du baust), Kampagne passt ohne Scrollen in 820 px (QA, Lesbarkeit).
> **Stand v0.54.1:** Wartende Neu-Karte öffnet mit dem ersten Tippen auf den Wellen-Knopf, der Knopf nennt sie (QA, Spielgefühl).
> **Stand v0.54.0:** Kampagne ohne Meisterstufe (Türme bis Stufe 2), Messingküste „Höchstens 8 Armbrüste“ (Balance, Spielgefühl).
> **Stand v0.53.4:** Letzte Tutorial-Karte schließt sich nach 8 s oder mit der nächsten Welle, danach kommen die Tipps (QA, Spielgefühl).
> **Stand v0.53.3:** Ausbau-Spalten im Turm-Panel ohne Überlappung, Meldungen nie auf offenen Fenstern (Art, QA, Lesbarkeit).
> **Stand v0.53.2:** Turm-Panel „zuletzt · höchstens“, Engpass im Wellen-Bericht mit Anzahl leerer Türme, Titel ohne „Bilanz“ bei Verlust (QA, Spielgefühl, Lesbarkeit).
> **Stand v0.53.1:** Tutorial nennt den geschlossenen Reiter zuerst; Forschungsknoten mit Preis und „noch N FP“ (QA, Lesbarkeit).
> **Stand v0.53.0:** Bauphase: Pfad ohne Turm-Reichweite rot gestrichelt, Wellen-Vorschau mit „Pfad gedeckt: N %“ (QA, Lesbarkeit, Spielgefühl).
> **Stand v0.52.1:** Wellen-Karte voll deckend, auch gedämpft und während der Welle (Art, Grafik, Lesbarkeit).
> **Stand v0.52.0:** Bau-Hinweis nennt bei „zu wenig“ den Bau, der die Lücke schließt, mit +N/min; grau „noch kein Bedarf“ bei 0 (QA, Kern-Puzzle).
> **Stand v0.51.2:** Tipp und Herausforderungs-Meldung liegen nie auf dem Bau-Hinweis (QA, Lesbarkeit).
> **Stand v0.51.1:** Anleitung: Ketten als Icon-Zeilen, 7 kurze Punkte mit Icons, ✕ immer sichtbar (QA, Grafik, Lesbarkeit).
> **Stand v0.51.0:** Bau-Hinweis mit Munitions-Bilanz: Herstellung und Bedarf im Kampf als Balken, rot bei zu wenig (QA, Kern-Puzzle, Lesbarkeit).
> **Stand v0.50.5:** Kohlental: Panzerkäfer in Welle 8 und 10 warnen vor dem Boss (Balance, Spielgefühl).
> **Stand v0.35.0:** Klare Kampagne, ein Grund bei der Niederlage, Depot-Vorschlag mit Wald (SL-034). v0.34.0: Ausbau stärker als Neubau (SL-026 Teil 2, Checkliste 7 ✅). v0.33.0: Karte 5 Eisenkessel (zwei Fronten). Damit hat die Kampagne 5 Karten (Checkliste 2 ✅). v0.32.0: QA-Befunde: „Nochmal“ nach der Niederlage, Meldungen nacheinander. Davor v0.31.0: Karte 4 Rostfluss mit Fluss und Brücken (SL-032). Davor: Karte 3 Kupferschlucht. Ruhige Karte und klare Munition (Art, SL-028 Teil 1). Tutorial wartet beim Depot, Karte weicht dem Ziel aus (QA). Sterne mit Karten-Herausforderung (SL-033) und Niederlage auf der Karte (SL-024) fertig. Davor: Netz-Vorschläge (SL-023), Bauen mit Bestätigen (SL-030), Turmstufen sichtbar (SL-026 Teil 1), Boss-Auftritt (SL-025).
> **Lieblingsspiel (Gesellschafter, 2026-11-30):** v1.0 = 5 Karten, jede mit genau einer neuen Idee und einer Herausforderung. SL-032 (Karten 3–5) ist der größte offene Block.
> **Stand v0.50.4:** Eisenkessel startet mit einer Ansicht, die Erz, Kohle und beide Fronten zeigt (QA, Lesbarkeit).
> **Stand v0.50.3:** Ausbau-Karte: Nebenwerte als Icon-Chips, Munition in Kupfer, „je Gold“ als Abzeichen (Art, Grafik).
> **Stand v0.50.2:** Niederlage-Tipp nennt nur Türme, die die Karte hat, sonst die nötige Forschung (QA).
> **Stand v0.50.1:** Ausbau-Karten zeigen Munition pro Minute vorher → nachher, auch bei Kadenz (Lesbarkeit, Nachschub-Puzzle).
> **Stand v0.50.0:** Turm wieder bereit: grüner Ring „bereit“, wenn ein leerer Turm wieder Munition hat (Spielgefühl).
> **Stand v0.49.0:** Leben-Stern in der Ziel-Leiste pulsiert orange, wenn er in Gefahr ist, und fällt beim Verlust (Spielgefühl).
> **Stand v0.48.2:** Turm-Panel nennt das HQ als Quelle und Engpass, das HQ zählt nicht als Depot (QA).
> **Stand v0.48.1:** Eine Meldung liegt nie über dem Knopf „✓ Bauen“ und seinem Preis (QA, Lesbarkeit).
> **Stand v0.48.0:** Sterne im Endfenster nacheinander, neuer Stern springt gold auf mit „neu“ (Spielgefühl).
> **Stand v0.47.1:** Tutorial-Rahmen gestrichelt dampfweiß, Auswahl bleibt gold (Art, Lesbarkeit).
> **Stand v0.47.0:** Die Bilanz nennt beim Engpass den Turm, der am längsten leer stand, „Zeigen ›“ führt hin (Spielgefühl).
> **Stand v0.46.2:** Forschungsknoten „Sparmunition“ mit kurzem Namen in einer Zeile (QA).
> **Stand v0.46.1:** Kampagne zeigt die ganze Beschreibung und die Sternziele auch auf gesperrten Karten (QA, Lesbarkeit).
> **Stand v0.46.0:** Der Wellen-Knopf zeigt während der Welle einen Balken und führt mit „Zeigen ›“ zum vordersten Gegner (Spielgefühl).
> **Stand v0.45.4:** Ein Tipp weicht dem Pfad aus: Er steht oben, links, rechts oder über der Bauleiste, dort wo am wenigsten Pfad liegt (Lesbarkeit).
> **Stand v0.45.3:** Warnung im Turm-Panel nur für den gewählten Turm, Karte mit „Zeigen ›“; klare Verlust-Zeile, ein Name „Armbrust“ (Art, QA, Lesbarkeit).
> **Stand v0.45.2:** Karte „Neu: …“ nur in der Bauphase, wartende Karten nacheinander (QA).
> **Stand v0.45.1:** Nach dem Neustart zuerst das Hauptmenü, die beendete Partie als Knopf „Letzte Partie ansehen“ (QA).
> **Stand v0.45.0:** Nach dem Sieg startet „Weiter: Karte N · Name ›“ die nächste Karte direkt, mit Bild, neuer Idee und Herausforderung (Spielgefühl).
> **Stand v0.44.9:** Front bricht: nur der Pfad in Reichweite leerer Türme wird rot, HQ und Gebäude bleiben lesbar (Lesbarkeit).
> **Stand v0.44.8:** Karte „Neu: …“ nennt den stehenden Countdown.
> **Stand v0.44.7:** Karte „Neu: …“ als zweite Seite der Bilanz, Countdown wartet, Warnzeile über der Karte (QA).
> **Stand v0.44.6:** Die Blase „−N ♥“ am Tor blendet nach 3 s aus und liegt unter Panel und Vorschau (QA).
> **Stand v0.44.5:** Wer dem Tutorial folgt, hält Welle 1 ohne Verlust: zweite Armbrust vor der Welle (QA).
> **Stand v0.44.4:** Boss-Karte unter der Ziel-Leiste, nicht auf dem Pfad und nicht über dem Turm-Panel.
> **Stand v0.44.3:** Beim Wellenstart ist der Pfad frei: Bilanz als kleiner Knopf, Banner unter der Ziel-Leiste (QA).
> **Stand v0.44.2:** Tippen auf ein eigenes Gebäude im Baumodus öffnet sein Panel (QA).
> **Stand v0.44.1:** Politur-Pass fertig, alle 5 Karten geprüft → **v1.0-Kandidat**. Bis zur Freigabe nur Befunde, Politur und Balance.
> **Stand v0.44.0:** Warnungen als Zeile unten links, nie über dem Pfad (Politur-Pass Teil 1).
> **Stand v0.43.0:** Pfad zeigt die Laufrichtung mit leisen Pfeilen (SL-028 fertig, Checkliste 10/10 → v1.0-Kandidat nach Politur-Pass).
> **Stand v0.42.0:** Front bricht während der Welle sichtbar: rote Reichweite leerer Türme, rote Warnung mit Grund, Pfeil zur Stelle (SL-025, Checkliste 9/10).
> **Stand v0.41.1:** Turm-Panel passt bei 1180×820, Sperrgrund auf dem Knopf, „Verbrauch“ mit Einheit (QA).
> **Stand v0.41.0:** Ungenutztes Gold in HUD, Bilanz und Endfenster; Lebens-Diagramm ganz sichtbar (QA).
> **Stand v0.40.1:** Tutorial-Schritt 9 wartet auf das Ende von Welle 1 (QA).
> **Stand v0.40.0:** Tesla- und Mörser-Ausbau günstiger, Je Gold ≥ 1,4× (Balance).
> **Stand v0.39.0:** Ausbau-Karten mit großer Hauptzeile und Wirkungs-Balken (Art).
> **Stand v0.38.0:** Armbrust-Ausbau schlägt den Neubau (Balance), Messingküste braucht den Mörser (Panzerkäfer ab Welle 12).
> **Stand v0.37.0:** Eisern schaffbar (SL-029 Balance), Status-Zeichen mit Gut-Icon (SL-028), Rat nennt den echten Engpass (QA). Checkliste 8/10.
> **Nächste Session:** Befunde von Gesellschafter, QA und Art abarbeiten. v1.1 Talentbaum erst nach der Freigabe durch den Gesellschafter.
> **Richtung (Gesellschafter, 21:45):** Kern = Nachschub-Puzzle. Reihenfolge: QA-Befunde (SL-031) → Ausbau stärker → Ursache der Niederlage + Boss → Klarheits-Pass → Karten 3–5 → v1.0-Abschluss.
> Hinweis Balancing: Prüfe Änderungen am Balancing immer mit mehreren Bot-Varianten.

### SL-036 Wartungshalle lohnt sich (Balance-Auftrag 2026-12-02)
- [x] Preis senken: `buildings.servicehall.cost` 90 → 60, `tech.nodes.service.cost` 110 → 60 (Vorschlag Balance). Messen mit `BOTH_E` + 2 Hallen Sparbetrieb auf Eisenkessel (Ziel: mindestens so viele ♥ wie ohne Hallen) und den Herausforderungs-Bots; Test in `service-hall.test.js`. (v0.70.2)

### SL-024 Erfolg spürbar machen (Checkliste 5)
- [x] Wellenbilanz nach jeder Welle: Gold verdient, Leben verloren, Munition geliefert, bester Turm, Engpass. (v0.19.0)
- [x] Niederlage nennt die Ursache klar (Gegnerart, leere Türme, Reichweite, Feuerkraft) und zeigt die Stelle auf der Karte. (v0.28.0)

### SL-025 Druck und Drama (Checkliste 6)
- [x] Alarm, wenn Gegner nahe am Ausgang sind (Rand leuchtet rot, Pfeil zur Stelle). (v0.21.0)
- [x] Sichtbare Gefahr, wenn die Front bricht (Türme ohne Munition, Gegner durch). (v0.42.0)
- [x] Boss-Auftritt mit Ankündigung und eigenem Banner. (v0.26.0)

### SL-028 Klarheits-Pass (Checkliste 8)
- [x] Ruhiger Boden und ruhige Rohstofffelder, Munition am Turm groß und klar (Art-Befunde). (v0.29.0)
- [x] Gebäude-Status als Chip mit Gut-Icon (wartet auf Gut, Lager voll, nicht im Netz, pausiert), mindestens 22 px auf jedem Zoom. (v0.36.0)
- [x] Grafik klar und minimal (Richtung Mini Metro): Zierrat nur, wo er nicht stört. Pfad: leise Pfeile in Laufrichtung statt Mittellinie. (v0.43.0)

### SL-032 Karten 3–5 (Checkliste 2)
Jede Karte bringt **genau eine neue Idee** für das Nachschub-Puzzle, eine Herausforderung (`campaign.challenge`) und einen Bot-Test (Sieg, passive Niederlage, Herausforderung erreichbar).
- [x] Karte 3 „Kupferschlucht“: Kette D (Kupfer → Spulen) und Tesla-Spule, Kupfer und Kohle auf entgegengesetzten Seiten. Herausforderung „Höchstens 12 Türme“. Bot-Test: passiv und nur Armbrüste verlieren, Kette D gewinnt in 23 Min. mit 10 Türmen. (v0.30.0)
- [x] Karte 4 „Rostfluss“: Fluss teilt die Karte, Träger kommen nur über 2 Brücken (`bridgesOnly`). Erz, Kohle und Tor am anderen Ufer, Panzerkäfer ab Welle 5. Herausforderung „Höchstens 6 Depots“. Bot-Test: passiv und nur linkes Ufer verlieren, über die Brücke gewinnt in 25 Min. mit 5 Depots. (v0.31.0)
- [x] Karte 5 „Eisenkessel“: zwei Fronten mit je einem Tor (`fronts`, `gatesOf`, `exitRoute`), Alarm und Niederlage zeigen das richtige Tor, die inneren Pfade laufen am HQ vorbei. Herausforderung „Höchstens 16 Türme“. Bot-Test: passiv und nur Nordfront verlieren, beide Fronten gewinnen in 24 Min. mit 14 Türmen. (v0.33.0)

### SL-029 v1.0-Abschluss (Checkliste 9)
- [x] Balance aller Kampagnenkarten und Schwierigkeiten per Bot (Messung in `BALANCE.md`): Eisern in der Kampagne mit Gegner-LP wie Normal und 10 Leben. (v0.37.0)
- [x] Politur-Pass nach STANDARDS §9: alle 5 Karten bei 1180×820 bis zum Endfenster geprüft. (v0.44.1)

### SL-035 Befunde vom 30.11. (Balance, Art, QA)
- [x] Armbrust-Ausbau lohnt sich mehr als eine weitere Armbrust, Bot `mixed` gewinnt Kohlental. (v0.38.0)
- [x] Mörser und Tesla mit derselben Frage prüfen: Stufe 1–2 günstiger, Je Gold ≥ 1,4× (Balance). (v0.40.0)
- [x] Ausbau-Karten im Turm-Panel lesbar: große Hauptzeile Vorher → Nachher mit Balken, Werte ≥ 13 px, Preise ≥ 12 px (Art). (v0.39.0)
- [x] Tutorial-Schritt „Welle rufen“ erst nach dem Ende von Welle 1 (QA). (v0.40.1)
- [x] Ungenutztes Gold zeigen: Wellenbericht, Endfenster, Gold im HUD orange (QA). (v0.41.0)
- [x] Fenster „Niederlage“ bei 1180×820: ganzes Diagramm ohne Scrollen sichtbar (QA). (v0.41.0)
- [x] Karte „Neu: …“ in der Bauphase lesen, Warnzeile verdeckt keine Karte (QA). (v0.44.7)
- [x] Front bricht ohne rote Fläche über HQ und Gebäuden: roter Pfad in Reichweite, dünner Rand (Lesbarkeit). (v0.44.9)
- [x] Nach dem Sieg direkt die nächste Karte: Hauptknopf mit Bild, neuer Idee und Herausforderung (Spielgefühl, „Will ich sofort die nächste Karte starten?“). (v0.45.0)
- [x] Nach dem Neustart zuerst das Hauptmenü, Endfenster über „Letzte Partie ansehen“ (QA). (v0.45.1)
- [x] Karte „Neu: …“ öffnet nie während einer Welle, wartet auf die nächste Bilanz (QA). (v0.45.2)
- [x] Warnung im Turm-Panel nur für den gewählten Turm, sonst Zeile mit „Zeigen ›“ (Art). (v0.45.3)
- [x] Verlust-Zeile „Du hast N von M Leben durch … verloren.“, ein Name „Armbrust“ (QA). (v0.45.3)
- [x] Kampagne: ganze Beschreibung (bis 4 Zeilen) und Sternziele auch auf gesperrten Karten (QA). (v0.46.1)
- [x] Forschung: Knoten „Sparmunition“ statt „Munitionseffizienz“, Name in einer Zeile (QA). (v0.46.2)
- [x] Bilanz: Engpass nennt den Turm, der am längsten leer stand, mit „Zeigen ›“ (Spielgefühl). (v0.47.0)
- [x] Tutorial-Rahmen gestrichelt in Dampfweiß, langsamer Puls; Auswahlrahmen bleibt durchgezogen gold (Art). (v0.47.1)
- [x] Endfenster: Sterne nacheinander aufdecken, neuer Stern mit Sprung und „neu“ (Spielgefühl, Erfolg spürbar). (v0.48.0)
- [x] Meldung (Toast) weicht dem Knopf „✓ Bauen“ aus, Preis immer sichtbar (QA). (v0.48.1)
- [x] Turm-Panel: HQ zählt nicht als Depot, Engpass „HQ ausgelastet · HQ ausbauen“ (QA). (v0.48.2)
- [x] Leben-Stern in Gefahr: Stern pulsiert orange, fällt beim Verlust, je eine Meldung (Spielgefühl, Druck und Drama). (v0.49.0)
- [x] Turm wieder bereit: grüner Ring „bereit“ nach mindestens 2 s ohne Munition oder Netz (Spielgefühl, Nachschub sichtbar). (v0.50.0)
- [x] Ausbau-Karte: Munition pro Minute vorher → nachher, „▲ mehr“ orange, „▼ weniger“ grün, auch bei Kadenz (Lesbarkeit). (v0.50.1)
- [x] Engpass im Turm-Panel nur bei echtem Mangel, kein „HQ ausbauen“ beim Auffüllen des ersten Turms (eigener Spieltest). (v0.60.5)
- [x] Bilanz mit Serie „✓ N ohne Verlust“ (Spielgefühl, Erfolg spürbar). (v0.62.0)
- [x] Nachschub-Zeile „Zeigen ›“ markiert die leeren Türme der letzten Welle auf der Karte (QA 2026-12-01, Idee). (v0.65.0)
- [x] Nur ein Panel rechts: Gebäude-Panel blendet die Wellen-Vorschau aus, Zeile über „Welle rufen“ (QA 2026-12-01). (v0.64.0)
- [x] Kampagne: ungenutzte Rohstofffelder sind Boden, Kohlental zeigt nur Wald (eigener Spieltest, Lesbarkeit). (v0.63.0)
- [x] Richtwert „In Reichweite“ passt zur Welle: kein „knapp“ vor Welle 1–3, Warnung vor dem Schwarm in Welle 4 (eigener Spieltest, Spielgefühl). (v0.63.1)
- [x] Wellen-Vorschau: „In Reichweite“ rot / orange mit Rat / grün (QA 2026-12-01). (v0.61.1)
- [x] Munitions-Warnung als Plakette an der Turm-Ecke, Turm-Symbol bleibt sichtbar (Art 2026-12-01). (v0.67.2)
- [x] Neuer Gegner: Schild „neu“ in der Vorschau, Tipp mit dem Konter der Karte statt „Baue Dampfmörser“ im Kohlental (eigener Spieltest). (v0.68.0)
- [x] Tor-Schild nie auf dem Bau-Hinweis oder dem ✓-Knopf (QA 2026-12-01). (v0.68.3)
- [x] Turm-Panel: „je Gold“ ohne Hover erklärt, Werte mit einer Nachkommastelle (QA 2026-12-01). (v0.68.2)
- [x] ✓-Knopf und Warnung „★ verlieren“ nie unter der Wellen-Vorschau (QA 2026-12-01, SOFORT). (v0.68.1)
- [x] Feld-Schilder treten zurück, sobald das Gut gefördert wird; eigene Gebäude stehen vorn (Grafik, Lesbarkeit). (v0.69.0)
- [x] Kohlental-Finale ohne Klippe: Läufer in drei Gruppen, Bauen und Ausbauen behält den Leben-Stern (Idee „Kohlental-Finale prüfen“, Spielgefühl). (v0.68.4)
- [x] Bauphase: „Baue zuerst ein Depot zur roten Strecke“, an der Depot-Grenze „Reiße ein Depot ab …“; genauere Prüfung „außerhalb des Netzes“ (eigener Spieltest zu QA 2026-12-02). (v0.69.8)
- [x] Endfenster: „Nochmal“ groß, „Karte · Schwierigkeit“ klein darunter (QA 2026-12-02). (v0.69.7)
- [x] Niederlage: rote Strecke außerhalb des Netzes → „Baue zuerst ein Depot zur roten Strecke“, Gold-Zeile mit Depot (QA 2026-12-02). (v0.69.6)
- [x] Ausbau-Karte zeigt die Ketten-Bilanz wie der Bau-Hinweis (QA 2026-12-02, Teil 2). (v0.70.1)
- [x] Nachschub-Prognose für die nächste Welle mit Bedarf gegen Herstellung (QA 2026-12-02, Kupferschlucht W3). (v0.70.0)
- [x] Ein Bedarf in Vorschau, Bau-Hinweis und Ausbau-Karte; Rat mit Menge und Preis (QA 2026-12-02, Rostfluss W12/W14). (v0.73.0)
- [x] Lernkarten: „Wann?“ nur bei Zeitpunkt, sonst „So geht’s:“ (QA 2026-12-02). (v0.72.3)
- [x] Kamera rückt nach links, wenn die Auswahl unter dem offenen Gebäude-Panel liegt; „Netz-Ansicht“ rahmt das Netz in den freien Bereich (Art 2026-12-01, Rest). (v0.60.4)

## Später

- **v1.1 Kommandant mit Talentbaum:** Sterne geben Talentpunkte. 3 Äste (Logistik, Industrie, Feuerkraft), je 4–5 Knoten, spürbare, aber faire Boni. Jederzeit neu verteilbar. Neue Sterne auf alten Karten bringen neue Punkte (Grundlage: `meta.stars` mit Sieg, Leben, Herausforderung je Karte und Schwierigkeit).
- **v1.2 Neue Ketten und Türme:** Jede Kette bringt ein neues Puzzle (anderes Gut, andere Lieferlogik) und einen Turm mit eigener Rolle.
- **v1.3 Wiederspielwert:** Endlos mit Modifikatoren („Gegner schneller“, „Depots teurer“), Rekord je Karte und Schwierigkeit.

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- **Sieg-Welle mitwachsen lassen:** `waves.victoryWave` mit jedem neuen Turm anheben (Mörser → 20 erledigt in v0.5.0, Flamme → 30, Tesla → 40).
- **Gold-Überschuss im späten Spiel:** erledigt in v0.8.0 – der Bot gibt Restgold für Ausbau aus (`spend: true`). Prüfe in SL-010, ob menschliche Spieler genauso knapp gewinnen.
- **Auto-Ausbau-Hinweis:** Zeige im Netz-Overlay Depots mit Engpass deutlicher – der Bot verlor vor allem durch überlastete Depots und leere Armbrüste.
- **Kette B näher ans HQ:** Kette B braucht 5 Depots bis zu Erz und Kohle (≈ 200 Gold). Prüfen, ob das als Hürde zu hoch ist, sobald der Gesellschafter gespielt hat.
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt

- Art-Befund Turm-Panel: alle Texte ≥ 13 px, Preis und Wirkung 15 px, Ketten-Zeile nur bei Mangel. Test `panel-fonts.test.js`. (v0.76.16)
- QA-Befund Rostfluss: Depot-Rat mit Preis, Rest der Depot-Grenze und Feld auf der Karte; Bilanz verspricht Preis nur mit Preis. Test `depot-advice.test.js`. (v0.76.12)
- QA-Befund Niederlage-Grund und Gold-Zeile mit Fabriken, Menge und Preis statt Armbrüsten, Test `breach-fix-gold.test.js`. (v0.76.11)
- QA-Befund Rat der Vorschau verschlechtert die Prognose: kein Turm-Rat bei grüner Prognose, Bolzen-Check vor der Armbrust, Test `advice-safe.test.js`. (v0.76.3)
- QA-Befund Talente in der Partie ohne Wirkung, Startgold falsch: Zeile je Talent, Werte je Schwierigkeit, Test in `match-talents.test.js`. (v0.76.2)
- Art-Befund Talentbaum grau und ohne Äste: Ast-Farben, Linie, Zustände, Menü-Icon, Test in `commander.test.js`. (v0.76.1)
- Balance-Auftrag Lagerhaus und Depot III: aus den Kampagnen-Bäumen, Test in `campaign-maps.test.js`. (v0.72.2)
- QA-Befund Armbrust-Icon wie Verbotszeichen: Icon-Pose nach oben, Test `crossbow-icon.test.js`. (v0.72.1)
- QA-Befund grüne Prognose trotz Lebensverlust: Leben in der Prognose, Test `forecast-lives.test.js`. (v0.72.0)
- QA-Befund drei verschiedene Räte bei leeren Türmen: `chainAdvice`, Test `advice-one.test.js`. (v0.69.5)
- QA-Befund ✓-Knopf auf dem nächsten Waldfeld: Seitenwahl mit `coversBuildable`, Tests in `build-confirm.test.js`. (v0.69.4)
- Balance-Auftrag Messingküste Ausbau vor Welle 12: Käfer erst ab Welle 13, Test in `campaign-maps.test.js`. (v0.69.3)
- QA-Befund Nachschub-Zeile ohne Schwere und Rat: `supplyCheck.lost/level`, `supplyAdvice`, Tests in `supply-preview.test.js`. (v0.63.4)
- Art-Befund Tutorial 1/10 ohne Tor: Routen-Ansicht und Tor-Rahmen, Test `tutorial-route.test.js`. (v0.63.3)
- QA-Befund Boss-Zeile springt aus der Vorschau: Klasse `is-boss`, Test `boss-chip.test.js`. (v0.63.2)
- Spielgefühl Forschung: Feld-Schild springt auf beim Freischalten (`signSeen`/`signOpened` in `render.js`), Meldung nennt neue Felder, `fieldSignState` „hidden“ ohne Kette auf der Kampagnenkarte; Tests in `field-signs.test.js`. (v0.60.0)
- CEO-Befund „Kartenstart wirkt leer“: Feld-Schilder (`mapFields`/`fieldSignState` in `sim/fields.js`, `drawFieldSigns` in `render.js`), Test `field-signs.test.js`. (v0.59.0)
- Balance Eisenkessel-Herausforderung: `maxTowers 8`. Bot-Tests in `eisenkessel.test.js`: `BOTH_E` bricht sie, `LEAN_E` hält sie und gewinnt mit Leben-Stern, `LEAN_BOWS_E` (falsche Mischung) hält schlechter. (v0.57.1)
- Art Menü-Schaubild: `createShowcase()`/`stepShowcase()` in `sim/showcase.js` (fester Seed, Wellen 2–4 wiederholt, Turmlager nie unter der Warnmarke), `showcaseFrame()` in `main.js` zeichnet es nur ohne laufende Partie. Test in `menu-showcase.test.js`. (v0.57.0)
- QA Startansicht Messingküste: `camera.rows`/`cols` der Karte, `fitRowsView(…, width)` passt Zeilen und Spalten ein, unterer Rand = Wellen-Knopf − `camera.previewReserve` (80 px). Test in `start-view.test.js`. (v0.56.2)
- Balance Herausforderungen: Kupferschlucht `maxBuilt crossbow 4`, Rostfluss `maxBuilt depot 4`. Bot-Tests: `TESLA_K`/`BRIDGE_R` brechen sie, `LEAN_K`/`LEAN_R` halten sie und gewinnen. QA Rat: `crossbowRoom()` in `sim/challenge.js`, `idleGold(…, room)` mit `limited`, `idleText()` in `ui.js`. Test in `challenge.test.js`. (v0.56.1)
- QA Nachschub-Vorschau: `supplyCheck()`/`supplyLine()` in `sim/stats.js` aus dem letzten `history`-Eintrag (`dry`), `.chip.supply.ok/.low` in der Vorschau, Hersteller-Name aus `recipe.out`. Richtwert `preview.coverGoodSeconds` (12 s). Test `supply-preview.test.js`. (v0.56.0)
- QA Gegner-Zahl: `countChange()` in `sim/waves.js`, `.chip.str .cnt` in der Vorschau, orange ab `preview.moreRatio`. Test in `wave-strength.test.js`. (v0.55.2)
- Art Turm-Panel: `.btn.demolish` mit `demolishIcon()` (SVG) im `.info-head`, Bestätigung `.pconfirm` (`CONFIG.panel.demolishArmSeconds`), breiter Knopf unten entfällt. `.dbar-top` (Wirkung + Balken), `.dbar-row` ohne Umbruch. Debug-Hook `__game.select(id)` für Panel-Messungen. (v0.55.1)
- QA Deckung je Weg: `pathCoverage()` liefert `seconds` je Route (ganzer Weg mit gemeinsamem Abschnitt, Läufer-Tempo `breach.refEnemy`), `inReach`, `weakest`. `coverageHint()` warnt unter `breach.coverLowSeconds` (8 s) und zeigt Lücken nur auf schwachen Wegen (`lowGaps`). Niederlage „zu wenig Reichweite“ nutzt dieselbe Zeit. Tests in `path-cover.test.js`. (v0.55.0)
- QA Zahlen: Verbrauch-Zeile aus `flow.perMinute` („zuletzt“) und Nennwert („höchstens“), Chip auf der Ausbau-Karte mit „höchstens“. `recordWave` speichert `dry.count/towers/ammo`, `dryText()` in `sim/stats.js` (aus main.js verschoben). `.rp-head` mit Umbruch. Tests in `wave-dry.test.js`. (v0.53.2)
- QA Tutorial-Reiter: `stepText(step, state, openTab, tool)` in `tutorial.js` setzt „Tippe auf „Reiter““ vor Bau-Schritte, `ui.openTab()`. Forschungsknoten: Fußzeile „N FP“ + `.rest` „noch N FP“. Test in `tutorial.test.js`. (v0.53.1)
- QA Pfad gedeckt: `coverageHint()` in `sim/breach.js` (nur Bauphase, nur mit Turm), `drawCover()` in `render.js` unter den Gebäuden, Zeile `.chip.cover` in der Vorschau, rot unter `breach.coverLow`. Test `path-cover.test.js`. (v0.53.0)
- Art Wellen-Karte: `.wave-btn.dim`, `.running` und `:disabled` ohne `opacity`, Panel-Farbe auf `--bg` (deckend), kein Leuchten. Test in `wave-bar.test.js`. (v0.52.1)
- QA Lücke schließen: `fixFor()` in `sim/supply.js` prüft je einen weiteren Bau jeder Kettenstufe (allein und zusammen, nur freie Typen), wählt den günstigsten, der die Lücke schließt, sonst den mit der meisten Munition je Gold; Zeile `.bal-fix` im Bau-Hinweis. Test in `ammo-balance.test.js`. (v0.52.0)
- QA Bau-Hinweis frei: `toolInfo` und `confirmBtn` sperren Tipp-Plätze in `hintSlots()`, ohne freien Platz wartet der Tipp (`.hint.away`); weiche Meldung (`showToast(…, soft)`) wartet bei offenem Bau-Hinweis. Test in `tip-dodge.test.js`. (v0.51.2)
- QA Anleitung: `chainStages()` in `sim/supply.js` leitet jede Kette aus den Rezepten ab, `chainRow()` in `ui.js` zeichnet sie als Icon-Zeile, Punkte mit Icons, ✕ sticky (`.panel.help`). Test in `ammo-balance.test.js`. (v0.51.1)
- QA Bolzen-Bilanz im Bau-Hinweis: `ammoBalance()` in `sim/supply.js` (Herstellung der Kette, begrenzt durch das schwächste Glied; Bedarf = Dauerfeuer × `CONFIG.supply.fightShare` 0,25, gemessen 15–45 %), zwei Balken in `.tool-bal`, Toast weicht dem Bau-Hinweis aus. Test `ammo-balance.test.js`. (v0.51.0)
- Balance Kohlental: Panzerkäfer in Welle 8 (2) und 10 (3), Bot-Test „armour warns before the boss“ in `campaign-maps.test.js`. (v0.50.5)
- QA Eisenkessel-Startansicht: `camera.rows` je Karte, `fitRowsView()` in `engine/camera.js` passt Zoom und Lage zwischen obere Leiste und Bauleiste (Test `start-view.test.js`). (v0.50.4)
- Art Ausbau-Karte: Nebenwerte als Icon-Chips ≥ 13 px, Mehrverbrauch als Kupfer-Chip mit Munitions-Icon statt Warndreieck, „je Gold“ als Abzeichen neben „Wirkung“ (`deltaList()` in `ui.js`). (v0.50.3)
- QA Niederlage-Tipp: Konter nur mit Türmen der Karte, sonst mit der nötigen Forschung (`counterTip()`, `towerAccess()`, Test `counter-tip.test.js`). (v0.50.2)
- Spielgefühl laufende Welle: Balken im Wellen-Knopf (Anteil der Gegner, die weg sind), Tippen führt die Kamera zum Gegner mit dem kürzesten Weg zum Tor (`src/wavebar.js`, Test `wave-bar.test.js`). (v0.46.0)
- Lesbarkeit Tipps: Ein offener Tipp prüft alle 0,25 s vier Plätze (oben, links, rechts, über der Bauleiste) und nimmt den Platz mit den wenigsten Pfad-Feldern, ohne andere Panels zu verdecken (`src/dodge.js`, Test `tip-dodge.test.js`). (v0.45.4)
- Politur Boss-Karte: unter der Ziel-Leiste statt auf dem Pfad, ersetzt kurz die Boss-Leiste (`under-card`), höchstens 460 px breit, Tipps warten (Test `wave-start-clear.test.js`). (v0.44.4)
- QA-Befund Wellenstart: Bilanz klappt beim Wellenstart zum Knopf „Bilanz Welle N“ zu (`foldReport`/`clearReport` in `ui.js`), Wellen-Banner einzeilig unter der Ziel-Leiste (Test `wave-start-clear.test.js`). (v0.44.3)
- QA-Befund Baumodus: Tippen auf ein eigenes Gebäude beendet den Baumodus und öffnet sein Panel (`buildTap` in `placement.js`, Test in `build-confirm.test.js`). (v0.44.2)
- Politur-Pass Teil 2: alle 5 Karten (Kohlental, Messingküste, Kupferschlucht, Rostfluss, Eisenkessel) bei 1180×820 bis zum Endfenster gespielt (Sieg und Niederlage, Bot-Spielstand + Playwright). Behoben: Endfenster rollte beim Sieg (Sterne jetzt in einer Zeile), Lebens-Stern klarer, Turm-Werte ohne „…“ – v0.44.1
- Politur-Pass Teil 1 (Art-Befund): Warnung als eine Zeile unten links (`.alert` in `ui.js`/`style.css`, `short`/`focus` aus `warning()` in `hints.js`), Tipp darauf öffnet den Turm, voller Rat im Turm-Panel unter „Munition“, auch während eines Bosses – v0.44.0
- SL-029 Balance: alle 5 Karten × 3 Schwierigkeiten per Bot gemessen, Eisern in der Kampagne mit `campaignHp: 1` (`levelHp` in `sim/difficulty.js`), Endlos unverändert (Tests in `balance-difficulty.test.js`) – v0.37.0
- SL-028 Status-Zeichen: Chip mit Gut-Icon am Gebäude (`statusMark` in `marks.js`, `statusChip` in `render.js`, Größe in `CONFIG.anim.statusMark`), kein Blinken mehr – v0.36.0
- QA-Befunde Rat und Tutorial: Warnung bei leeren Türmen unterscheidet „zu wenig gemacht“ und „Netz liefert zu langsam“ (`deliveryStuck` in `hints.js`), keine Herausforderung im Tutorial, Erklärung am Ende (`challengeIntro`) – v0.35.1
- SL-032 Karte 5 Eisenkessel: zwei Fronten mit eigenem Tor (`fronts`, `gatesOf`, `exitRoute` in `sim/map.js`), Alarm-Pfeil zum Tor der durchbrechenden Front, Niederlage markiert das Tor der gebrochenen Front (`brokenExit` in `sim/breach.js`), Karte „Zwei Fronten“, Herausforderung „Höchstens 16 Türme“ (Tests in `eisenkessel.test.js`) – v0.33.0
- QA-Befunde Niederlage und Meldungen: Hauptknopf „Nochmal“ mit Grund der letzten Niederlage (`retryMap` in `main.js`), Knöpfe der Statistik bleiben unten sichtbar, Karte „Neu: …“ wartet auf die Bilanz, Tipps warten auf offene Karten (`cardOpen` in `ui.js`), mitgebrachte Forschung zählt nicht in der Statistik – v0.32.0
- SL-032 Karte 4 Rostfluss: Fluss mit 2 Brücken, Träger und Netz kommen nur über Brücken (`bridgesOnly`, `supplyClear`, `wetAt` in `sim/map.js`, Netz in `sim/network.js`, Vorschläge in `netplan.js`), Brücke als heller Holzsteg mit Messing-Geländer (`drawBridge`), Karte „Fluss und Brücken“, Herausforderung „Höchstens 6 Depots“ (Tests in `rostfluss.test.js`) – v0.31.0
- SL-024 Teil 2 Niederlage auf der Karte (FEEDBACK CEO): `src/sim/breach.js` (`pathCoverage`, `breachReport`) bestimmt den Grund (leere Türme, Reichweite, Feuerkraft, Werte in `CONFIG.breach`). Nach der Niederlage: roter Ring und Schild am Tor, letzte Lücke vor dem Tor rot gestrichelt, Türme ohne Munition mit rotem Ring, Grund oben in der Statistik mit „Auf der Karte zeigen“ (Tests in `breach.test.js`) – v0.28.0

- SL-033 Sterne mit Karten-Herausforderung (Gesellschafter 2026-11-30, Stufe 1): ★ Sieg, ★ mindestens 75 % Leben, ★ Herausforderung (`src/sim/challenge.js`: `maxBuilt`, `maxTier`, `maxTowers`, einmal verfehlt = verfehlt). Kohlental „Höchstens 4 Depots“, Messingküste „Kein Turm-Ausbau über Stufe 2“. Sichtbar in Kampagne, beim Start, in der Ziel-Leiste (Stern mit Ring), Warnung am Bau-Schild und im Ausbau-Fenster, roter Hinweis beim Verfehlen. Sterne als Marken `{ win, lives, challenge }`, alte Zahlen bleiben erhalten. `SAVE_VERSION` 16 mit Migration. Bot-Tests: Herausforderung je Karte erreichbar (`challenge.test.js`) – v0.27.0

- SL-034 QA- und CEO-Befunde Lesbarkeit: Kampagne mit 3 Karten je Reihe und fester Fußleiste (Schwierigkeit, Zurück, Start). Niederlage mit einem Hauptgrund und Gebäude-Icon („Du hast keine Bolzenwerkstatt …“, `supplyGap` in `sim/breach.js`), keine Tipps, die dem Grund widersprechen (`endTips` in `sim/stats.js`). Depot-Vorschlag und Bauvorschau nennen Rohstofffelder („9 Turmplätze · 2 Wald“). Tests – v0.35.0
- SL-026 Teil 2 Ausbau stärker als Neubau (Checkliste 7, Balance-Auftrag): Stufe 1–2 aller 4 Türme günstiger und stärker, „Je Gold“ 0,95–1,15× Neubau (+23–84 % Wirkung). Schadens-Stufen brauchen im selben Maß mehr Munition („stärker, aber hungriger“). Gegner-LP der Kampagne neu: Kohlental 1,0, Messingküste 1,1, Kupferschlucht 1,05, Rostfluss 1,15, Eisenkessel 0,9, Messingküste klassisch Rampe bis ×2. Bot-Test je Karte: gleiche Bauliste mit Ausbau ≥ 5 Leben mehr oder Sieg statt Niederlage (`upgrade-value.test.js`), Bot-Modi `surplus` und `mixed` in `helpers.js` – v0.34.0
- SL-025 Boss-Auftritt: Karte „Ankündigung“ nach der Welle vor dem Boss, Karte „… ist da!“ beim Auftritt mit Fakten (`src/boss.js`, Test), Boss rot in der Wellenvorschau – v0.26.0
- SL-026 Teil 1 Turmstufen sichtbar: Ring der Stufen am Sockel (`tierCollar`), Modell ändert sich je Stufe bei allen 4 Türmen, Ausbau-Effekt mit „Stufe II“ (`upgradeAnim`, `upgradeBurst` in `render.js`), Wirkung mit Reichweite und Effekten (`towerPower`) und „Je Gold“ in der Vorschau (Tests) – v0.25.0
- SL-031 QA-Befunde Forschung, Tutorial und Verluste: Forschungsfenster ohne Labor zeigt „Labor wählen“, Tutorial-Schritt „Welle rufen“ wartet (`hold`), neuer Schritt „zweite Armbrust“ (`count` in `tutorial.js`), Bilanz und Toast nennen Verluste rot mit Grund, Wellenvorschau zeigt „Stärke“ zur letzten Welle (`waveStrength`, `strengthRatio` in `sim/waves.js`, Tests) – v0.24.0
- SL-030 Bauen sicher machen (Checkliste 10): Tippen setzt eine Vorschau, „✓ Bauen“ daneben baut (`confirmPlace()` in `placement.js`, Test), ein Finger verschiebt immer die Karte, Long-Press zieht die Vorschau, „✕ Auswahl aufheben“ links an der Bauleiste. Tutorial-Texte angepasst – v0.23.0
- SL-023 Netz-Bauvorschläge (Checkliste 4): Bis zu 3 Sterne markieren gute Depot-Plätze (Rohstoffe, Turmplätze am Pfad, getrennte Gebäude), die Vorschau zeigt neue Felder und neu versorgte Gebäude mit Text („+11 Felder · 5 am Pfad“), ein angetippter Turm zeigt seinen Lieferweg und das Depot mit Engpass. `src/netplan.js`, `networkWith()` in `sim/network.js` (Tests) – v0.22.0
- Fehlerbehebung: Der Alarm-Rand fing seit v0.21.0 alle Taps ab (CSS-Test) – v0.21.1
- QA-Befunde + SL-025 Teil 1 (Alarm): Überblick zum Start (Kamera zeigt die ganze Karte, dann Fahrt zum Start), Tor am Pfadende (`gateSpot` in `sim/map.js`, Test), roter Rand bei Leben-Verlust, Pfeil zum Tor mit „−N ♥“ (tippen = Kamera zum Tor), „Netz-Ansicht“, Tutorial-Text „Werkstatt“ – v0.21.0
- SL-027 Forschung als illustrierter Baum (Checkliste 7, Info-Pass Punkt 2): Äste als Spalten, eine Zeile je Tiefe, Linien (SVG) zu den Nachfolgern, Icon je Knoten (`drawTechIcon` in `icons.js`), Status-Farben, Detailkarte mit Wirkung, Kosten, Voraussetzung und Knopf „Erforschen“. `techDepth()` in `sim/tech.js` (Test) – v0.20.0
- SL-024 Teil 1 Wellenbilanz (Checkliste 5, Info-Pass Punkt 5): Karte nach jeder Welle mit Gold, Leben, Lieferungen, Versorgung, bestem Turm, Balkendiagramm „Gold je Welle“ und Engpass-Hinweis. `waveReport()` in `stats.js` rechnet aus der Wellen-Historie (alte Einträge ohne neue Felder zählen als 0, daher ohne Migration) – v0.19.0

- Info-Pass Teil 2 (FEEDBACK CEO, Punkt 1): Icons für alle 10 Güter und 7 Turm-Effekte (`src/icons.js`), Lieferungen als Marke mit Güter-Icon (Sprite je Gut, `drawImage`), Icons in den Zeilen des Infopanels. Test: jedes Gut hat ein Icon – v0.18.0

- Info-Pass Teil 1 (FEEDBACK CEO, Design-Grundsätze 8 und 9): Ziel-Leiste im HUD (Wellen, Boss-Welle, Sterne der aktuellen Leben, Karte beim Tippen; `goalModel` in `campaign.js`), Turm-Ausbau als Baum mit Knoten, Kosten und Schloss, Vorher/Nachher je Ausbau (`upgradeDelta`, „Wirkung“ = Schaden pro Minute über alle Treffer). Tests in `info-pass.test.js` – v0.17.0

- SL-022 Gestaffeltes Lernen im Kohlental: Stufen als Daten (`campaign.learn`, `src/sim/learn.js`): Depot nach der ersten Armbrust, Labor und Forschung nach Welle 2, Turm-Ausbau nach Welle 4. Gesperrtes ist ausgeblendet bzw. nennt den Zeitpunkt. Karte mit „Wozu?“ und „Wann?“ beim Freischalten (nicht während des Tutorials), goldener Puls am Knopf, Punkt am Reiter. `SAVE_VERSION` 15 mit Migration. Tests in `learn.test.js` – v0.16.0

- SL-021 Kurze Kampagnenkarten: Wellenplan und Forschung je Karte (`CONFIG.maps[id].campaign`), Boss in der letzten Welle, Endlos danach mit dem Gerüst. Kohlental 14 Wellen (Kette A, HP 90 %), Messingküste 15 Wellen (Ketten B und C, Wartung). Fremde Gebäude und Forschung sind ausgeblendet. Alte Partien laufen „klassisch“ weiter (Migration v14), Rekorde merken die Wellenzahl, ein Sieg schlägt jede Niederlage. Bot-Tests je Karte (`campaign-maps.test.js`). Grafik: Gelände mit Flecken, Grasbüscheln, Steinen, Bäumen mit Stamm und Schatten, Ufer mit Gischt – v0.15.0

- SL-020 Hauptmenü und Kampagnen-Gerüst: Hauptmenü beim Start (Weiterspielen, Neues Spiel, Kampagne, Schwierigkeit, Anleitung, Einstellungen), Kamera zieht hinter dem Menü über die Karte, Emblem mit Zahnrädern. Kampagne mit Freischaltung und 1–3 Sternen je Karte und Schwierigkeit (`src/campaign.js`, Tests), Sterne und „Neue Karte frei“ in der Statistik, ältere Siege werden Sterne. HQ als Fabrikhalle mit Rauch, Licht, Fahne, Schild und Netz-Puls; Schatten unter allen Gebäuden – v0.14.0

- SL-014 Wartungshalle (statt Reparaturwerkstatt, Regel in VISION §6): Forschung „Wartung“ (Logistik, nach Kette B), 90 Gold, Umkreis 3, nächste Halle zählt, 1 Eisen pro 30 s Welle, Modi Schnellfeuer (+25 % Feuerrate, gleiche Munition pro Minute) und Sparbetrieb (−30 % Munition). Infopanel mit Modus-Wahl, Linien zu gewarteten Türmen, Bauvorschau, Tipp. Bot mit 3 Hallen im Sparbetrieb gewinnt Welle 40 mit 7 statt 3 Leben (Schnellfeuer: 2 Leben) – v0.13.0

- SL-018 Spielgefühl-Pass: Bauvorschau am Finger (Reichweite, Mindestabstand, Netzradius, Ziehen + Loslassen baut, Bauleiste bricht ab, Baumodus mit 2-Finger-Kamera), Labor-Pause, Niederlage-Tipp mit Gegnerart und Konter (`stats.livesBy`), Wellenvorschau je Steg mit Stegnamen auf der Karte, gedämpfter Wellenknopf vor Tutorial-Schritt „wave“. Bots unverändert – v0.12.0

- SL-013 Schwierigkeit Leicht/Normal/Eisern (Werte in `config.js`, Wahl bei „Neue Partie“), Rekord je Karte und Schwierigkeit, Endlos-Modus nach dem Sieg (Wellen 31–40 im Kreis, mehr Gegner, +5 % LP je Welle, Leviathan alle 10 Wellen). Bots: Leicht – passiv verliert in Welle 4 statt 3, nur Armbrüste in Welle 18 statt 15; solider Bot gewinnt ohne Verlust. Eisern – solider Bot verliert in Welle 12. Endlos – solider Bot hält bis Welle 42 (Kohlental) bzw. 46 (Messingküste) – v0.11.0

- SL-012 Karte 2 „Messingküste“: 2 Pfade von 2 Stegen, die sich am HQ vereinen, Wasser (nicht bebaubar), nur 3 Kohlefelder, Lebenspunkte-Anstieg ab Welle 20 (`hpRamp`). Kartenwahl mit Vorschaubild und Rekord je Karte, Tipps mit Orten der Karte, Zielmodus „Erster“ zählt die Reststrecke bis zum Ausgang. Bot `SOLID_M` gewinnt Welle 40 mit 8 Leben (≈ 82 min), `PASSIVE_M` verliert in Welle 3 – v0.10.0

- SL-011 Statistik-Endscreen und Politur-Pass: Statistik mit Kennzahlen, Kills je Turmart, bestem Turm, Ausgaben je Bereich, Gütern, Lebenskurve, Tipp und Rekord; „Karte ansehen“; App-Icon, Startbilder und Startbildschirm im Spielstil; Boss-Tipps korrigiert; Politur-Tests (Texte ↔ Werte, Icons, Startbilder) – v0.9.0

- SL-017 Geführtes Tutorial: 9 Schritte als Daten in `config.js` (Spotlight auf Knopf, dann Feld), Countdown steht bis Welle 1, überspringbar, im Menü neu startbar, Fortschritt im Meta-Speicher. Tipps einmalig, mit ✕ schließbar, im Menü abschaltbar (`src/hints.js`). Warnungen bleiben – v0.8.4

- SL-010 Bot-Balancing, Langlauf-Test (40 Wellen headless ≈ 5 s, Schritt im Mittel < 0,1 ms), Performance-Messung im Browser (Endspiel: Zeichnen ≤ 7,2 ms bei Zoom 1, 1,6 ms herausgezoomt), Gelände in 2 Auflösungen, Entwickler-Anzeige, Gegner-Obergrenze. Solider Bot gewinnt Welle 40 mit 3–4 Leben, passiver verliert in Welle 3 – v0.8.3

- SL-009 Bosse (Dampfkoloss Welle 20, Eiserner Leviathan Welle 40, Brut beim Tod, Bossbalken) und Signalturm (+15 % Reichweite, Forschung Signaltechnik). Bot `SOLID_D` gewinnt Welle 40 mit 6 Leben – v0.8.2

- SL-008 Kette D: Kupfermine, Wickelei, Tesla-Spule (Kettenblitz, Ausbaulinien Kette/Überladung, Betäubung, Puls), Heiler, Labor mit Spulen, Sieg nach Welle 40. Bot `SOLID_D` (mit Ausgabe des Restgolds) gewinnt Welle 40 mit 4 Leben in ca. 80 min, ohne Kette D verliert er in Welle 36. Nachschub-Planung schneller (40-Wellen-Lauf ≈ 4 s statt 10 s) – v0.8.0

- SL-007 Kette C: Ölpumpe, Raffinerie, Flammenwerfer (Kegel, Brand, Ausbaulinien Glut/Druck mit Brandpfütze und Panzerbrecher), Flieger, Schildträger, Labor mit Brandöl, Sieg nach Welle 30. Bot `SOLID_C` gewinnt Welle 30 mit 6 Leben, ohne Kette C verliert er vorher – v0.7.0

- SL-006 Ausbaulinien für Armbrust und Mörser (je 2 × 3 Stufen, Bloons-Regel, Stufe 3 per Forschung „Meisterstufe“), Rauch/Verlangsamung, Haftminen, Mehrfachziele, Durchschlag. Bot mit Ausbau gewinnt Welle 20 gleich gut wie Bot mit mehr Türmen – v0.6.0

- SL-005 Kette B: Erzmine, Zeche, Schmelze (2 Eingänge), Gießerei, Dampfmörser (Fläche, Mindestabstand, Flugzeit), Panzerkäfer (Panzerung 4, 2 Leben), Labor mit Eisen (3 FP), Bauleiste mit Reitern, Sieg nach Welle 20. Bot `SOLID_B` gewinnt Welle 20 knapp, reine Armbrust verliert in Welle 15 – v0.5.0

- Schreibregeln (CEO-Auftrag): `GLOSSAR.md`, alle Spieltexte nach STANDARDS §10 gekürzt – v0.4.2
- Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Look nach ART.md, dezente Animationen, Wellenbanner, Fehlerbehandlung, Backup-Spielstand, Auto-Pause, Abriss-Bestätigung, Fuzz- und Determinismus-Test – v0.4.1
- SL-004 Technologiebaum v1 + Labor: Labor (Bolzen → FP), Baum mit 3 Ästen (Doppelschicht, Depot II/III, Lagerhaus, Munitionseffizienz, Notreserve; Kette B angekündigt), Depot-/HQ-Ausbau – v0.4.0
- SL-003 Lesbarkeit der Logistik: Netz-Ansicht mit Depot-Auslastung, Raten pro Minute, Zielmodi, Nachschub-Priorität, Munitionswarnung – v0.3.0
- SL-002 Wellenrhythmus: Früher rufen mit Bonus, Wellenvorschau, 40-Wellen-Gerüst, Schwarm; Sieg vorläufig nach Welle 15 (`victoryWave`) – v0.2.0
- SL-001 Spielbarer Kern-Loop: Karte Kohlental, Depot-Netz mit Durchsatz, Kette A, Armbrust mit Munition, Wellen 1–10, Sieg/Niederlage, Abriss 70 % – v0.1.0
- SL-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
