# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### SOFORT: Partien viel länger (Gesellschafter 09.12.)

0. ~~**NK-089 Lange Belagerung (v0.70.0)**~~ – erledigt: 12–20 Nächte je Karte, zweiter Akt `siege` (Wachstum, neue Gegnerarten, Endgegner), HUD-Zeile, `siegeBot` hält überall (leicht, normal).
1. ~~**NK-090 Neue Angriffsrichtung (v0.71.0)**~~ – erledigt: fünf Karten mit vierter Straße (`opens`), je Nacht drei von vier, Schild „Neuer Weg ab Nacht X“, Karte mit Mauerzug-Knopf. Graupass/Klippenwacht haben keinen freien Platz (Berge, Meer). Schilder überlappen nicht mehr (v0.77.1, `freeRow` in `attack-view.js`).
2. ~~**NK-091 Burgstufen vergrößern das Baugebiet (v0.72.0)**~~ – erledigt: `buildRadius(state)` in `sim/terrain.js` (Basis + `CONFIG.castle.buildGrowth[Stufe]`), Ziel in der Kopfleiste ab Nacht 3, Meldung beim Wachsen, Radius im Bergfried-Fenster; `siegeBot` baut mit Gold übrig Steinmetz + Burgbau. Offen: Die Bots haben selten Gold übrig (nur Graupass erreicht Stufe 3) – Burgbau gegen Türme abwägen (Balance).
3. ~~**NK-092 Endlos wird härter (v0.73.0)**~~ – erledigt: `endlessHpFactor` in `sim/waves.js` (ab Nacht 20 +5 % LP je Nacht), Vorschau im HUD; Test: `villageBot` fällt in Nacht 25–27, `siegeBot` in Nacht 50–52 (vorher > 90).

4. ~~**NK-094 Mauer ohne Turm warnt (v0.74.0, QA 09.12. Weidenfurt 6/10)**~~ – erledigt: `unguardedRoads` zählt auch Straßen mit Mauer, aber ohne Schaden (`walled`, `enemies`); roter Zusatz am Knopf „Nacht starten“; Karte „Neuer Weg“ bietet nach der Mauer „Bogenturm an die Mauer“ (`onSuggestTower`); Kundschafter-Karte unter der Gold-Anzeige.
5. ~~**NK-093 Ringmauer-Lücke zeigen (v0.73.1, v0.75.0)**~~ – erledigt: Fenster „Ringmauer bauen“, Wirkung zuerst; Vorschau zeigt den offenen Weg und einen Ring an der Lücke (`detourCorner` in `sim/detour.js`); Angriffsschild hält Abstand zur Mauer (`THEME.attackBadge.wallGap`).
6. ~~**NK-096 Lücke neben dem Fenster (v0.75.1, QA 09.12.)**~~ – erledigt: `panToShow` in `engine/camera.js` schiebt nach dem Ziehen einer Ringmauer die Lücke in den freien Teil (`CONFIG.camera.gapView`), Schild links vom Fenster, kein doppeltes „Umweg“-Schild.
8. ~~**NK-098 Vorhut in der Morgenbilanz (v0.78.0, QA 09.12. 6/10)**~~ – erledigt: `vanguardReport` in `sim/night-report.js`, `tomorrow` in `morning` (`sim/day.js`), Zeile + Knopf in `ui-report.js` (`onSecureRoad` in `main.js`).
7. ~~**NK-095 Bot-Test „Neuer Weg“ (v0.76.0)**~~ – erledigt: Messung in `BALANCE.md`; erste Nacht einer neuen Straße = Vorhut (`CONFIG.nights.newRoadShare`, kein Endgegner, `planNight` in `sim/waves.js`), Karte nennt es.

### NK 3.0 „Vom Dorf zur Festung“ – Reihenfolge ab 07.12.

1. ~~**NK-060 Probe Graupass (v0.40.0)**~~, ~~**NK-064 3.0 überall, Regionen raus (v0.41.0)**~~ – erledigt.
2. ~~**NK-066 Truppen aufwerten und steuerbar (v0.42.0)**~~ – erledigt.
3. ~~**NK-062 Bergfried wächst, Dorf-Details (v0.43.0)**~~ – erledigt. Offen daraus: Bauleiste unten, Holzstapel, Fackeln an Türmen.
4. ~~**NK-061 Gegner gehen um Mauern herum (v0.44.0)**~~ – erledigt. Offen daraus: schwächste Stelle über eine Fähigkeit (Magierturm), Mauerzug ohne Straße (nur zum Abschließen).
5. ~~**NK-063 Mauerstufen (v0.45.0)**~~ – erledigt. Ausbau und Umrüsten gelten für den ganzen Mauerzug; Steinmauer mit Zinnen, Wehrmauer mit Ecktürmen.
6. ~~**NK-065 Niederlage mit Rat und „Nochmal“ (v0.46.0)**~~ – erledigt (`defeatAdvice` in `campaign.js`).
7. ~~**NK-068a Kundschafter (v0.47.0)**~~ – erledigt: neue Gegnerart mit Antwort-Gebäude (Feuerfalle, Wachtor), Hügel, Schilf, Laternen.
8. ~~**NK-068b Schwächste Stelle über den Magierturm (v0.48.0)**~~, ~~**NK-070 Bauhütte (v0.51.0)**~~ – erledigt.
9. **NK-069 Kampagne G:** ~~Weg mit sechs Karten, Steinkrone Herbst, Weidenfurt, Nebelmoor, Frostmark (v0.49.0)~~ – erledigt. ~~NK-069b Kronland als Lernkarte (v0.50.0)~~ – erledigt. ~~Karte 7 Rabenhöhe (v0.52.0)~~, ~~NK-069c Karten 8–10 (v0.53.0)~~ – erledigt.
10. ~~**NK-071 Das Dorf greift ineinander (v0.56.0)**~~ – erledigt: sechs Nachbarschaftsboni, Trittstein-Pfade, Partner-Linien beim Antippen; `render.js` geteilt (`render-battle.js`).
11. ~~**NK-072 Ausbaupfade als Baum (v0.57.0)**~~ – erledigt: Baum im Gebäude-Panel, Umrüsten im Baum (`sim/upgrade-tree.js`, `ui-upgrades.js`).
12. ~~**NK-067 Erster Bau an die richtige Stelle (v0.58.1)**~~ – erledigt: Anleitung markiert die Stelle schon; die Angriffsspur läuft jetzt bis zum Bergfried.
13. ~~**NK-073 Kronrat-Symbole (v0.57.1)**~~ – erledigt: SVG-Symbole in `council-icons.js` (Gold, dunkle Kontur, runder Grund).
14. ~~**NK-074 Palisaden-Vorschau in Mauerform**~~, ~~**NK-075 Paare finden (v0.58.0)**~~ – erledigt: grüne Punkte an Plätzen mit Paar-Bonus, Pfahl-Vorschau mit dunklem Rand, größere Trittsteine.
15. ~~**NK-076 Gebäude sperren den Umweg (v0.59.0)**~~ – erledigt: Gebäude und Ruinen sind Hindernisse (`walls.buildingBlock`), Wege neu bei jedem Bau; Gegner-Schild am richtigen Rand; „Noch kein Partner“.
16. ~~**NK-077 Bauvorschau zeigt, ob ein Gebäude einen Umweg schließt (v0.60.0)**~~ – erledigt (`buildingEffect` in `wall-line.js`).
17. ~~**NK-078 Optik-Schliff Dorf (v0.61.0)**~~ – erledigt: Zäune, Holzstapel, Baumstümpfe, Übungsplatz, Turmfackeln, Brunnen und Markt (`village-props.js`).
18. ~~**NK-079 Spuren der Nacht (v0.62.0)**~~ – erledigt: Rauch und Feuer bei Schaden (Gebäude und Bergfried), Brandstelle als Ruine (`damageLevel` in `village-props.js`).
19. ~~**NK-080 Truppen leben im Dorf (v0.63.0)**~~ – erledigt: Übungsplatz am Tag, Gehen statt Springen, Kornkarren Hof → Kaserne (`village-life.js`).
20. ~~**NK-081 Warnung vor der Nacht (v0.64.0)**~~ – erledigt: `unguardedRoads` in `sim/weak-point.js`, rote Zeile im HUD, Tippen zeigt die Straße.
21. ~~**NK-082 Straßenname eindeutig (v0.65.0)**~~ – erledigt: `damageLabel` in `sim/night-report.js`, Zeilen der Morgenbilanz zeigen das Gebäude.
22. ~~**NK-083 Lernkarte Mauerzug (v0.66.0)**~~ – erledigt: `suggestWallLine` in `sim/wall-line.js`, Knopf in der Lernkarte (auch Kronland Nacht 2).
23. ~~**NK-085 Warnung mit Schutz und Preis (v0.67.0)**~~ – erledigt (QA 09.12.): Tippen auf die Warnung legt den billigsten Schutz als Vorschau (`offerDefence` in `main.js`).
24. ~~**NK-084 „Der Ort zählt“ sichtbar (v0.68.0)**~~ – erledigt: Ort-Chip je Baukarte (`groundChip` in `ui.js`), Ringe für Wald, Felsen, Goldader (`drawGroundChoices`).
25. ~~**NK-087 Ringmauer (v0.69.0)**~~ – erledigt: Mauerzug ohne Straße schließt Umwege (`ringEffect`, `isRingWall` in `sim/wall-line.js`), Enden rasten ein, Palisade als Pfahlreihe in jeder Richtung (`drawStakes`).
26. ~~**NK-088 Ring im Spiel finden (v0.69.1, v0.77.0)**~~ – erledigt: `ringBot` in `tests/helpers.js`, Messung in `BALANCE.md` (Kosten bleiben), doppelte Ringmauer verboten, Morgenbilanz nennt den Ring.
   ~~**NK-097 Vorhut auf jeder Straße (v0.79.0)**~~ – erledigt: erster Angriff je Straße ab Nacht 2 = Vorhut (`isVanguard`, `state.firstAttack`, Spielstand v26), Schild „Vorhut ·“, `siegeBot` baut in der Belagerung erst Türme. 200 Partien: 15 → 7 verloren, Frostmark nie mehr in Nacht 3.
   ~~**NK-100 Vorhut plündert nur (v0.80.0, QA 09.12.)**~~ – erledigt: Vorhut startet `CONFIG.nights.vanguardDelay` später, `raidHit` in `sim/night-report.js` (Burg nie unter `vanguardRaid`), Flucht in `combat.js` (`flee`). Passive Bots fallen eine Nacht später (Grenzen in `maps.test.js`).
   ~~**NK-099 Rabenhöhe früh (v0.80.1)**~~ – erledigt: Start-Haus weg vom Hügelpfad, Nacht 5 mit einem Schamanen je Straße; `siegeBot` 4 → 2 Niederlagen (Seeds 1–20).
   ~~**NK-101 Rabenhöhe Seed 10/11 (v0.81.0)**~~ – erledigt: Westhügel 100 px vom Hügelpfad weg; `siegeBot` 0 / 40 verloren (`BALANCE.md`).
   ~~**NK-102 Tore und Wall (v0.81.0)**~~ – erledigt: Tor an jeder Straße durch die Mauer (Holz, Stein, Wehrtor; Schaden sichtbar), Erdwall, Schatten, Wehrgang (`render-walls.js`, Test `walls.test.js`).
   ~~**NK-104 Burg größer im Bild (v0.82.1, Art 05.12.)**~~ – erledigt: `THEME.keep.size` und `yard` größer. Noch größer braucht mehr `castleMargin` (Balance prüfen).
   ~~**NK-103 Vorhut plündert (v0.82.0, QA 10.12. 6/10)**~~ – erledigt: `sim/plunder.js` (`plunderTargets`, `takeLoot`, `plunderSummary`), Plünderer verlassen die Straße (`walkToLoot` in `combat.js`), Beute fehlt am Morgen (`day.js`), Ring und „💰 −7“ am Tag (`render-signs.js`), Goldsack und „−5“ in der Nacht.
27. ~~**NK-086 Bäume weichen dem Bau prüfen**~~ – erledigt (gemessen 12.12.): Bäume stehen nur im Wald, und Wald ist kein Bauland (`groundAt` → `forest`). Kein Baum muss weichen. Der Hof will „offene Wiese“ (Abstand zum Wald); ein Waldrand-Bonus für den Hof widerspräche dem. Idee unter „Ideen“.
28. ~~**NK-105 Häuser verschieden (v0.88.0)**~~ – erledigt: drei Haus-Gesichter je Bauplatz (`houseSpriteName` in `sprites.js`), zwei Bilder bestellt.
29. ~~**NK-106 Spur zeigen (v0.89.0, QA 12.12. 6/10)**~~ – erledigt: `detourWalls` im Nachtlog, `detourAt` in der Morgenbilanz (`sim/night-report.js`), Knopf → `onShowTrail` in `main.js` (`roadFocus.trail`), Spur pulsiert (`flash` in `render-trails.js`).
31. ~~**NK-108 Kronrat als Baum (v0.91.0, Art 12.12.)**~~ – erledigt: `ui-council.js` (Siegel je Zweig, eine Karte unten), `councilStatus`/`councilFocus` in `sim/council.js` (Test `council-tree.test.js`), Zweigfarben in `THEME.council`.
32. ~~**NK-109 Das Dorf arbeitet (v0.92.0)**~~ – erledigt: `villagers`/`villagerPose`/`drawVillagers` in `village-life.js` (je Haus zwei, zur nächsten Arbeit und zurück, Test), Erzkarren an der Mine, Kronrat-Texte (QA 12.12.).
30. ~~**NK-107 Gegner antippen (v0.90.0, Idee)**~~ – erledigt: `sim/enemy-info.js` (`enemyAt`, `enemyInfo`, Test), Nacht-Tipp in `main.js` → Karte (`showToast(text, ms)`, `CONFIG.map.enemyCardSeconds`).
33. ~~**NK-110 Fließendes Wasser, Abend im Dorf (v0.93.0)**~~ – erledigt: `src/water.js` (`riverCurve`, `flowMarks`, `markAt`, Brandung; Test `water.test.js`), `homeRun`/`homeArrivals`/`homeLight` in `village-life.js` (Laterne, Haus leuchtet erst mit seinen Leuten; Test).
35. ~~**NK-112 Der Morgen danach (v0.95.0)**~~ – erledigt: `startDawn`/`mendRoutes`/`mendSmoke` in `village-life.js` (Bewohner flicken getroffene Gebäude, Rauch wird dünner; Morgen erst nach der Morgenbilanz, `view.modal`), Leute ohne Arbeit am Brunnen (`job: 'green'`). Tests in `village-life.test.js`.
34. ~~**NK-111 Was das Dorf heimträgt (v0.94.0, QA 12.12. 6/10)**~~ – erledigt: `pair` je Bewohner aus `linkedPairs` (nur `income`-Regeln), `villagerPose` gibt `since` für „home“, Schild „+N 🪙“ an der Tür (`pairTag`, bildschirmfest über `z`); Bewohner größer (`folkScale` 1,9). Test in `village-life.test.js`.

36. ~~**NK-113 Warmes Nachtlicht (v0.96.0)**~~ – erledigt: weicher Lichtfleck je Gebäude (`drawPool`/`warmPool` in `drawing.js`, `screen`), Mondblau auf Gebäudebildern (`setSpriteNight` in `sprites.js`, Kopie je Bild einmal), Test `night-light.test.js`. Fenster leuchten (v0.97.0, `THEME.nightLight.windows` je Haus-Bild, `drawWindows` in `render.js`).
37. ~~**NK-114 Das ganze Dorf leuchtet (v0.98.0)**~~ – erledigt: Fenster für Bergfried (alle 4 Stufen), Kaserne (3 Bilder), Markt, Gilde, Magierturm; `drawBuildingSprite` gibt den Namen des Bildes zurück, `drawWindows(name, x, y, size, lit, seed, now)`. Test in `night-light.test.js`.
38. ~~**NK-115 Anmarsch im Zeitraffer (v0.99.0, QA 13.12. 7/10)**~~ – erledigt: `inPrelude`/`approachSteps` in `sim/combat.js` (`CONFIG.nights.approach.preludeSteps`, bis ein Gegner an `spawnDistance` = Lager steht), Test `prelude.test.js` (≤ 3 s, Nacht Tick für Tick gleich). Startpunkt am Lager verworfen: 7 Balance-Tests rot.
39. ~~**NK-116 Fackeln an der Mauer (v0.100.0, 3.0 Punkt 6)**~~ – erledigt: `wallTorches(line, stage, gates)` in `render-walls.js` (Dorfseite, Abstand je Stufe, dunkel am kaputten Tor; Test `walls.test.js`), Licht als `drawPool`, einzelne Palisade als kurze Mauer (`THEME.wall.single`), Burghof nachts im Mondlicht (`THEME.keep.yardNight`).
40. ~~**NK-117 Jede Nacht endet (v0.100.1, Balance 13.12.)**~~ – erledigt: `walkToLoot` in `sim/combat.js` hält mit `CONFIG.map.arriveEpsilon` (Rundung gab Schritt 0), Test `greedyBot` Kronland/Dornwald Seeds 1–3 in `siege.test.js`.
41. ~~**NK-118 Tor nennt seine LP (v0.101.0, QA 13.12. 7/10)**~~ – erledigt: `gatesUnderAttack(state)` in `sim/weak-point.js` (Test), rotes Schild „🛡 Tor N LP“ nachts in `render.js` (`THEME.wall.hpLift`).
42. ~~**NK-119 Fackeln bei Startzoom lesbar (v0.101.1, QA 13.12.)**~~ – erledigt: Flamme, Kern und Pfahl größer (`THEME.wall.torch.flame/core/pole/halo`).
43. ~~**NK-120 Tor-Treffer ohne weißen Block (v0.101.2)**~~ – erledigt: `hitShake(left, duration)` in `drawing.js` (`THEME.hit`), Tor-Tür rot (`drawGate` in `render-walls.js`, `wallGates` gibt `hit` in Sekunden), weiße Ersatz-Bilder für Gebäude und Burg raus; Test in `walls.test.js`.
44. ~~**NK-121 Wachen auf der Mauer (v0.102.0, 3.0 Punkt 3/6)**~~ – erledigt: `wallGuards(line, stage, gates, now)` in `render-walls.js` (Strecke je Wache, Alarm am Tor; Test), `drawGuard` mit Laterne, `wallGates` zählt `attackers` (nachts), Werte in `THEME.wall.guard`.
45. ~~**NK-122 Mondnacht (v0.103.0, 3.0 Punkt 6, Übergabe 13.12.)**~~ – erledigt: Mondlicht auf Gebäudebildern als `multiply` mit Verlauf (`THEME.nightSprite.top/foot` als Farben, Kopie danach `destination-in` auf den Umriss; `moonlitCopy` in `sprites.js`, Test in `night-light.test.js`). Burg nachts nicht mehr taghell; Felsen nachts dunkler (`rock`/`rockLight` in `theme.js`).
46. ~~**NK-123 Tiefe beim Zeichnen (v0.103.1)**~~ – erledigt: `depthOrder(slots, splitY, out)` in `drawing.js` (Test `depth.test.js`): Gebäude nach y, Burg zwischen hinten und vorn (`THEME.keep.front`); Rauch/Feuer (`drawDamage`) nach allen Gebäuden; Vorschau und Sammelpunkt liegen über der Burg.
47. ~~**NK-124 Wachen, die man sieht (v0.104.0, QA 13.12. 7/10)**~~ – erledigt: Wachen größer und heller (`THEME.wall.guard.scale`, Nachtfarben `guard`/`helm`), kürzere `span` (zwei auf kurzer Mauer); `wallAlarms(state, line)` in `render-walls.js` (angegriffene Gebäude bis `watch` px neben der Mauer), `wallGuards(…, alarms)` gibt `look`, `drawBeam` = Lichtkegel. Test in `walls.test.js`.

48. ~~**NK-125 Felder, Hügel und Wald (v0.105.0, 3.0 Punkt 3/6)**~~ – erledigt: Äcker als Fächer im Zaun (`drawPlot`/`plotPath` in `village-props.js`, `THEME.village.field`; Acker fällt weg, wenn Straße oder Nachbar ihn schneidet; Test in `village-props.test.js`), Hügel mit Schattenseite und Sonnenrand (`crescent` in `landscape.js`, `THEME.hillRelief`), Wald versetzt mit Gruppen und Lichtungen (`THEME.forest`). v0.105.1: Wiesenflecken laufen weich aus (Verlauf statt Scheibe, `paintLandscape`).

49. ~~**NK-126 Vom Dorf zur Festung: Burgstufen lohnen sich (v0.106.0)**~~ – erledigt: `CONFIG.castle.stageIncome/stageDamage/stageRange`; `castleRange` in `sim/council.js`, Gold in `morningIncomeSources` (`sim/day.js`); `keepForecast`/`keepStep` in `sim/keep.js` → Bergfried-Fenster mit Vorher → Nachher und Knopf (`onKeepUpgrade` in `main.js`). Bot `keepBot` + Test je Karte (`maps.test.js`), Regel-Test in `rules.test.js`.

50. ~~**NK-127 Steinmetz oder Turm (v0.106.1, QA 13.12. 6/10)**~~ – erledigt: `CONFIG.castle.stageIncome` = [0, 4, 12, 22] (Stufe 1 zahlt sich nach 7,5 Nächten zurück), Gold-Chip auf der Baukarte (`buildingChips`) und Burg-Gold im `statLine` (`ui.js`). Test in `rules.test.js`.

51. ~~**NK-128 Felder wachsen, Wind im Korn (v0.107.0, 3.0 Punkt 3/6)**~~ – erledigt: Acker und Zaun je Hof-Stufe um `THEME.village.field.grow` größer (Rückfall auf alte Größe, wenn kein Platz), ein Heuhaufen je Stufe (`layout` in `village-props.js`, Schlüssel mit Stufe und Pfad); Ähren biegen sich mit `windGust(now)` (`THEME.village.wind`, still bei `prefers-reduced-motion`). Tests in `village-props.test.js`.

52. ~~**NK-129 Rauch aus dem Kamin, Obstbäume (v0.108.0, 3.0 Punkt 3/6)**~~ – erledigt: `THEME.village.chimney.tops` je Bild (dritter Wert 1 = Ziegelkamin `drawChimneyStack`), `chimneyTop`/`smokePuff`/`drawChimneySmoke` in `village-props.js` (Rauch neigt sich mit `windGust`, abends stärker mit `homeLight`); Obstbaum `fruit` hinter jedem einfachen Haus (`THEME.village.orchard`). Tests in `village-props.test.js`.

53. ~~**NK-130 Hof zeigt die nächste Stufe (v0.109.0, QA 13.12. 7/10)**~~ – erledigt: `farmPlots`/`nextFields` in `village-props.js` (gleiche Rechnung wie der Ausbau, gemerkt je Dorf-Schlüssel), `drawNextFields` (gestrichelter Zaun, helle Äcker, `THEME.village.nextFields`) bei gewähltem Hof am Tag. Test in `village-props.test.js`.

54. ~~**NK-131 Fackeln der Angreifer (v0.110.0, Idee QA 13.12., 3.0 Punkt 6)**~~ – erledigt: kaltes Gegenlicht `THEME.enemyTorch` (Violett gegen Bernstein); `torchBearers(enemies, T, out)` in `render-battle.js` (jeder `every`-te nach id, Endgegner immer, höchstens `max`), Fackel `drawTorch`, Lichtfleck je Gegner und Lager violett (`lightPool(color)` in `drawing.js`). Tests in `night-light.test.js`.

55. ~~**NK-132 Kamin für Vorratslager und Speer-Kaserne (v0.110.1)**~~ – erledigt: Einträge in `THEME.village.chimney.tops`, Test „jeder Hof und jede Kaserne raucht“ in `village-props.test.js`.

56. ~~**NK-133 Rauch über den Lagern (v0.111.0, QA 13.12. 7/10)**~~ – erledigt: `campThreat(state)` in `sim/weak-point.js` (Anteil am stärksten Angriff, Vorhut × `CONFIG.weakPoint.vanguardThreat`, `main` ab `mainShare`; Test in `weak-point.test.js`), violetter Rauch `drawCampSmoke` (`THEME.campSmoke`) und Tag-Glimmen (`THEME.enemyTorch.camp.day`) in `render.js`, Schild „Hauptmacht ·“ in `render-signs.js`. Der Tag hat keine Uhr: Statt „letzte 20 s“ zeigt das Lager den Rauch den ganzen Tag.

57. ~~**NK-134 Tiere im Dorf (v0.112.0, 3.0 Punkt 3/6, Entscheidung C „reagieren“)**~~ – erledigt: `src/village-animals.js` (`pasture`, `sheep`/`sheepPose`/`foldShare`, `henHouse`/`henPose`, `drawAnimals`), Werte in `THEME.life.animals`, `free` aus `village-props.js` exportiert. Test `village-animals.test.js`. Weide nur auf Wiese/Hügel, nicht auf fremden Feldern; dicht gebaute Höfe haben keine Weide.

58. ~~**NK-135 Hauptmacht mit Zahl (v0.112.1, QA 14.12. 7/10)**~~ – erledigt: `campThreat` gibt der Hauptmacht `ratio` und `than` (`sim/weak-point.js`, Test), Schild `mainLabel` mit Himmelsrichtung `compass(path)` in `render-signs.js`.

59. ~~**NK-136 Der Wald wiegt sich (v0.113.0, 3.0 Punkt 6, Übergabe 14.12.)**~~ – erledigt: `forestPlants(state, T)` in `landscape.js` (eine Liste für Bild und Wind, 5. Wert = Stärke), `paintLandscape(…, live)` lässt die helle Krone naher Laubbäume weg, `drawForestWind` zeichnet sie je Bild mit `crownSway` (ein kleines Bild je Größe/Blüte/Tag-Nacht). Werte `THEME.forest.sway/swayReach/blossom`. Test `forest-wind.test.js`. Messung: Dornwald, ganze Karte sichtbar, 1,3 ms je Bild (Chromium ohne GPU).

60. ~~**NK-137a Dornwald zweite Hälfte (v0.113.1, Balance 14.12.)**~~ – erledigt: `campaigns.deepwood.siege.hp` 0,05; Test „Burg nach Nacht 9 unter 80 %“ in `maps.test.js`.
61. ~~**NK-137b Klippenwacht und Nachtzinne: zweite Hälfte fragt nichts**~~ – entschieden (14.12., `BALANCE.md`): keine Änderung. Druck liegt bei den Gebäuden (2–3 je Nacht), späte Fledermäuse ändern nichts, Gold-Rest = Grenze des `troopBot`.

62. ~~**NK-138 Der Burghof wächst mit (v0.114.0, 3.0 Punkt 3/6)**~~ – erledigt: `src/keep-yard.js` (`createYardPainter`: Boden je Stufe einmal als kleines Bild, Tag/Nacht überblendet; `yardBanners`, `rimFactor`, `courtSurface`), Werte in `THEME.keep.court`. Test `keep-yard.test.js`. Blauer Nacht-Teller (`yardNight`, `nightSprite.color`) entfernt.

63. ~~**NK-139 Berge mit Gesicht (v0.115.0, 3.0 Punkt 6, Übergabe 14.12.)**~~ – erledigt: `crag` in `landscape.js` als Felskuppe (Absätze, Felsband, Risse, Brocken, Schneefelder; `THEME.cragForm`), `mountain` mit Grat, Schultergipfel, Felsbändern, Schneekappe, Kiefern (`THEME.mountainForm`). Test `landscape-forms.test.js` (alle Karten Tag/Nacht ohne NaN, Kuppe bleibt im Hügelkreis).

64. ~~**NK-140 Die Klippe am Meer (v0.116.0, 3.0 Punkt 6, Übergabe 14.12.)**~~ – erledigt: `src/coast.js` (`coastProfile`: Graskante, Fuß der Felswand, Wasserlinie, Buchten, Felsen im Meer; `paintCoast` malt einmal ins Gelände-Bild), offenes Meer bis zum Rand, Brandung/Schaumringe/Dünung in `water.js` (`drawSurf`), Werte `THEME.coast`, Farben `deep`/`shallow`/`cliffDark`. Test `coast.test.js` (kein Meer auf Land, kein Bau auf der Felswand).

65. ~~**NK-141 Freie Kuppe zeigt den Turm-Bonus (v0.116.1, QA-Spaß 14.12.)**~~ – erledigt: `freeHills(state)` in `sim/terrain.js` (Hügel im Baugebiet ohne Turm; Test `hill-sign.test.js`), Schild `drawHillSigns` in `render-signs.js` nach allen anderen Schildern (weicht aus), nur am Tag.

66. ~~**NK-142 Die Klippe zählt (v0.117.0, QA-Spaß 14.12. 7/10)**~~ – erledigt: Klippenwacht-Meer 110 px näher, Dünenweg an der Klippe entlang, Hügel `[250, 120, 72]` an der Kante (Schild „▲ Klippe:“ über `THEME.signs.cliffGap` in `render-signs.js`), `terrain.view` erweitert `villageBounds` (Startbild mit Küste). Tests in `hill-sign.test.js` und `camera.test.js`; Bot-Grenzen in `maps.test.js` bleiben grün.

67. ~~**NK-143 Die Heide blüht (v0.118.0, 3.0 Punkt 6, Übergabe 14.12.)**~~ – erledigt: `heathSpots`/`heathCover` in `landscape.js` (Heidekraut-Polster überall, Ginster und Birken nur außerhalb des größten Baugebiets; Werte `THEME.heath`, Farben in `THEME.looks.heath`), Boden olivgrün. Hügel-Schild: nur der freie Hügel nächst am Angriff sagt „Reichweite“, die anderen „▲ +45“ (`drawHillSigns`). Test in `landscape-forms.test.js`.

68. ~~**NK-144 Tümpel im Nebelmoor (v0.119.0, 3.0 Punkt 2/6, Übergabe 14.12.)**~~ – erledigt: `terrain.pools` (nur Moor) → `groundAt` = `water`, `checkGround` „Hier ist ein Moortümpel.“ / „Zu nah am Tümpel.“, `blockedAt` in `sim/detour.js`; Bild in `src/moor.js` (`paintPeat`, `paintMoor`, `paintBoardwalks`, `moorSpots`, Werte `THEME.moor`, Farben `THEME.looks.moor`). Test `moor.test.js`; Bot-Grenzen in `maps.test.js` bleiben grün.

69. ~~**NK-145 Winter in der Frostmark (v0.120.0, 3.0 Punkt 6, Übergabe 14.12.)**~~ – erledigt: `src/frost.js` (`paintIce` mit offener Rinne, `paintSnowRoads`, `paintFrostCover`, `frostSpots`; Werte `THEME.frost`, Farben in `THEME.looks.winter`), Strömung nur in der Rinne (`drawWater`, `THEME.frost.channel`). Test `frost.test.js`.

70. ~~**NK-146 Hügel im Schnee (v0.121.0, Art 14.12.)**~~ – erledigt: `snowHill` in `src/frost.js` (Schlagschatten, Verlauf `snowLit` → `meadow` → `snowShade`, weiche Flanke in Stufen, Grat; Werte `THEME.frost.hill`), Wehen nur im Windschatten (`leeSpots`, `THEME.frost.wind/leeGap/perCell/cell/driftGap`). Test `frost.test.js` (Windschatten, ≤ 12 je Bild, ungleiche Größe und Abstände, Farben).

71. ~~**NK-147 Schilder neben offenen Fenstern (v0.121.1, QA-Spaß 14.12.)**~~ – erledigt: `beginSigns(edge)` merkt sich den Rand des Fensters, `drawBadge` rückt jedes Schild links davon (Strich zum Weg bleibt); `sheetEdge` gilt auch bei offenem Bau-Menü (`ui.isSheetOpen()`). Test `sign-edge.test.js`.
72. ~~**NK-148 Ginster sichtbar (v0.121.2, QA-Spaß 14.12.)**~~ – erledigt: `THEME.heath.gorseMargin/gorseSize/gorseBloom`, kräftigeres Gelb; weiter nur außerhalb des größten Baugebiets. Test: ≥ 5 Büsche im ersten Bild (`landscape-forms.test.js`).
73. ~~**NK-149 Herbst in der Steinkrone, Weiden an der Furt (v0.122.0, 3.0 Punkt 6, Übergabe 14.12.)**~~ – erledigt: `src/autumn.js` (`leafSpots`: Laubteppiche an Wald, Hügel, Felsen; lose Blätter zu dritt; Laubhaufen am Straßenrand außerhalb `autumnOutside`; `drawFallingLeaves` in `drawWeather`), `src/ford.js` (`roadCrossings` für Brücke und Furt, `willowSpots` in Gruppen, `paintFord`), Weidenfurt `look: 'ford'`. Werte `THEME.autumn`, `THEME.ford`, `THEME.weather.leaves`. Test `autumn-ford.test.js`.
74. ~~**NK-150 Das Eis trägt (v0.123.0, QA-Spaß 14.12., 3.0 Punkt 2)**~~ – erledigt: `iceRoad(terrain, path)` und `roadCrossings` in `sim/terrain.js` (Winterkarte, Weg ab Nacht > 1, quert den Bach), Frostmark-Weg „Eispfad“ (`opens: 10`, Nordwest über das Eis) statt „Gletscherweg“; Karte in `lessonFor` (`sim/campaign.js`), Schild in `render-signs.js`, Eisspur `paintIceCrossing` in `frost.js` (`THEME.frost.iceCross`). Tests in `frost.test.js`, `siege.test.js`; Bot-Grenzen in `maps.test.js` grün. Keine Migration: alte Stände behalten ihren Weg im Spielstand.

75. ~~**NK-151 Das Ziel auf einen Blick (v0.124.0, Lesbarkeit, CLAUDE.md Grundsatz 9)**~~ – erledigt: `goalRows(state, guiding)` in `src/hud-goals.js` (Zeilen `siege`, `boss`, `keep`, `endless`, `forecast`; Test `hud-goals.test.js`), Zeilen und Burg-Knopf in `ui.js` (`goalRow`, `handlers.onShowKeep` → `openKeep`), CSS `.goal-*`; Kopfleiste `align-items: flex-start`. Schilder bleiben im Bild (`beginSigns(edge, { left, bottom })`, `THEME.signs.screenMargin`, Test `sign-edge.test.js`).

76. ~~**NK-152 Karte verdeckt den Eispfad (v0.124.1, QA 14.12. SOFORT)**~~ – erledigt: `lessonSpots(state, lesson)` in `sim/campaign.js` (Eis-Querung + Einfahrt; Test in `siege.test.js`), `frameLesson` in `main.js` schiebt die Kamera einmal je Nacht rechts neben die Karte (`ui.lessonRect`, `CONFIG.camera.lessonView`). Schilder bleiben auch rechts im Bild (`screen.right` in `drawBadge`, Test `sign-edge.test.js`).

77. ~~**NK-153 Ruinen nachts lesbar (v0.125.0, 3.0 Punkt 6, Übergabe 14.12.)**~~ – erledigt: `ruinParts(seed)`/`drawRuin(ctx, s, now, t)` in `village-props.js` (Grundmauer mit offener Seite, Pfosten, Schutt, Glut; rotes Licht nachts über `lightPool`), Werte `THEME.village.ruin`. Test in `village-props.test.js`.

78. ~~**NK-154 Die Mauer macht die Festung (v0.126.0, 3.0 Punkt 4, Übergabe 14.12.)**~~ – erledigt: `sim/fortress.js` (`fortress(state)`: Flut auf dem Umweg-Raster von der Burg bis `buildRadius + margin`, Ergebnis gemerkt je Bebauung; `guardBow`), `sim/ring-plan.js` (`planRing`: Straßen zuerst, dann Bögen um die Burg durch die Lücke, Häuser bleiben; `closesRing`), Wachen schießen in `stepShooters` (`nightReport.fortress`, neu bei gefallener Mauer), Zeile „Festung“ in `hud-goals.js` → `onShowFortress` in `main.js`, Fahnen über den Toren (`render.js`), Pfeile in der Morgenbilanz. Werte `CONFIG.walls.fortress`. Bot `fortressBot`, Test `fortress.test.js`, Messung in `BALANCE.md`.

79. ~~**NK-155 Plan für den Ring (v0.126.1, Übergabe 14.12.)**~~ – erledigt: `closeGap` versucht auch das Mauerende auf derselben Seite (kurzer Weg), sonst `bridgeGap` in `sim/ring-plan.js` (gerade Mauer über die engste Stelle von `wayOut(state)` aus `sim/fortress.js`, nie in ein Haus verlängert; Werte `CONFIG.walls.fortress.bridge*`). Nächte ohne Plan 89 → 1 (`BALANCE.md`). Test in `fortress.test.js`.

80. ~~**NK-156 Rauch über der Ruine (v0.128.0, QA-Spaß 14.12.)**~~ – erledigt: `ruinColumn` in `village-props.js` (am Tag, solange die Ruine steht; Werte `THEME.village.ruin.column`), Tippen auf die Säule öffnet die Ruine (`onRuinColumn`, Rückfall in `slotAt` in `main.js`); „null“ im Ruinen-Fenster weg (`ui.js`). Test in `village-props.test.js`.

81. ~~**NK-158 Lücken-Schild und grüne Umweg-Zeile (v0.126.2, QA 15.12.)**~~ – erledigt: `roadFocus.gap` fällt beim Bau einer Mauer weg (`onConfirmPlacement` in `main.js`); Text in `detourLines` (`ui.js`).

82. ~~**NK-157 Zwei Ringe zur Wahl (v0.127.0, QA-Spaß 15.12.)**~~ – erledigt: `ringChoices(state)` in `sim/ring-plan.js` plant drei Ringe (entlang der Mauerenden, `reach` 'near' nah an `castleMargin`, 'far' nah an `buildRadius`; `ringRadius`, `CONFIG.walls.fortress.reach`) und behält den billigsten und den mit den meisten Gebäuden drinnen (`sheltered` in `sim/fortress.js`). Fenster mit zwei Knöpfen (`ringOptions` in `ui.js`), Rest des Rings gestrichelt (`drawRingPlan`, `THEME.ringPlan`), Kamera `frameRing` in `main.js`. Messung `villageBot` Nacht 5: Heide eng 43 Gold / 4 von 11 drinnen, weit 82 / 10 von 11. Test in `fortress.test.js`.

83. ~~**NK-159 Lücke an einer Stelle (v0.127.1, QA 15.12. SOFORT)**~~ – erledigt: `leadLine(lines, gap)` in `sim/ring-plan.js` wählt die Plan-Mauer nächst an `fortress(state).gap` und den Punkt darauf für das Schild (`onShowFortress` in `main.js`); im Festungs-Plan kein Schild „Ring noch offen“ (`render.js`). Test in `fortress.test.js` (alle Karten: gleiche Richtung wie der Ziel-Kasten).

84. ~~**NK-160 Weidenfurt „Anspruchsvoll“ (v0.127.2, Balance 15.12.)**~~ – erledigt: `CONFIG.campaigns.ford.startingGoldBonus` 40 → 80; `siegeBot` 3 von 5 (vorher 0). Offen aus der Messung: Auf Normal entscheidet die Festung keine Partie (`siegeBot` gewinnt ohne Ring); `fortressBot` fällt auf Frostmark „Anspruchsvoll“ in Seed 2 und 3.
85. ~~**NK-161 Festung auf Normal (Balance-Rest NK-160)**~~ – entschieden (15.12., `BALANCE.md`): keine Änderung. Versuch „Plünderer plündern in der Belagerung“ verworfen (senkt den Druck auf die Burg). Der Ring hält die Burg schon deutlich besser, wo Druck ist (Dornwald, Frostmark); ob Normal in der zweiten Hälfte härter werden soll, entscheidet Mauritz.
86. ~~**NK-162 Pforten in der Mauer (v0.129.0, 3.0 Punkt 3/4)**~~ – erledigt: `wallPosterns(line, lanes, gates)` in `render-walls.js` (Kreuzung Dorfweg × Mauerzug, Abstand zu Tor und Mauerende; Test in `walls.test.js`), `drawPostern` (Bogentür, Dach oder Steinbogen, Laterne statt Fackel), Werte `THEME.wall.postern`, Cache je Mauerzug in `render.js` (`posternsOf`, neu nur bei neuen Wegen).
87. ~~**NK-163 Preis über der Ruine (v0.129.1, QA-Spaß 15.12.)**~~ – erledigt: `ruinSigns(state)` in `village-props.js` (am Tag, Gebäude ohne Mauer, `poor` bei zu wenig Gold), `drawBadge` in `render.js`; Schild gehört zum Tipp-Ziel (`THEME.village.ruin.column.signGap/signHit`). Test in `village-props.test.js`.
88. ~~**NK-164 Schilder unter HUD-Kästen (v0.129.2, Spieltest 15.12.)**~~ – erledigt: `ui.coverRects()` (Ziel-Kasten, Kundschafter-Karte) → `view.covers` → `beginSigns(…, boxes)`; `belowCovers` in `attack-view.js` schiebt ein verdecktes Schild unter den Kasten (mit Linie). Tests in `maps.test.js`, `sign-edge.test.js`.
89. ~~**NK-165 Meister stehen auf Stein (v0.130.0, 3.0 Punkt 3/6, Grundsatz 4)**~~ – erledigt: `drawPlinth`/`plinthStones` in `village-props.js` (Pflastersockel unter jedem Gebäude der Stufe 3 außer Mauer-Bauten), Aufruf in `drawBuilding` (`render.js`) im skalierten Bild, Werte `THEME.village.plinth`. Test in `village-props.test.js`.
90. ~~**NK-166 Sockel aus Sandstein (v0.130.1, QA-Spaß 15.12.)**~~ – erledigt: `THEME.village.plinth` warm (Sandstein) mit dunklen Fugen (`joint` um jeden Stein in `drawPlinth`), breiter (`rx` 26). Test in `village-props.test.js` (warm, Fugen dunkler).
91. ~~**NK-167 Bot hält den Mauerplatz frei (v0.130.2, Übergabe 15.12.)**~~ – erledigt: `towers()` in `tests/helpers.js` hält ohne Palisade `CONFIG.placement.spacing` Abstand zu `front(path)`. Nebelmoor „Anspruchsvoll“ Seed 1 fällt in Nacht 9 statt 1 (`BALANCE.md`). Test in `maps.test.js`.
92. ~~**NK-168 Weicher Rauch, kantige Felsen (v0.131.0, 3.0 Punkt 6)**~~ – erledigt: `drawPuff`/`puffStep` in `drawing.js` (weiches Wölkchen-Bild je Farbpaar und Nachtstufe, `THEME.puff`) für Kamin, Lager, Ruine, Schaden; `rockShape`/`boulder` in `landscape.js` (Facetten, Riss, Moos, `THEME.rock`). Test `stones-smoke.test.js`.

93. ~~**NK-170 Hier geht noch was (v0.134.0, QA-Spaß 15.12.)**~~ – erledigt: `upgradeReady(state, slot)` in `sim/upgrade-tree.js` (Tag, intakt, Stufe < 3, keine Mauer, billigster Pfad × Mauerzug ≤ Gold), `drawReadyMark` in `village-props.js` (Stufe 2: goldene Bordsteine vorne, Stufe 1: gestrichelter Gold-Bogen, goldener Stein vorne), Werte `THEME.village.plinth.ready`. Tests in `upgrade-tree.test.js`, `village-props.test.js`.

94. ~~**NK-171 Mauern aus Stein (v0.135.0, 3.0 Punkt 4/6)**~~ – erledigt: `wallFootprint`/`visibleFaces`/`courseJoints`/`portcullisDrop` in `render-walls.js` (Test `masonry.test.js`), `drawMasonry`/`drawMerlons`/`drawFoot`/`drawRoundTower`, Steinmauer einmal als Bild (`wallPic`, Tag/Nacht überblendet), Torhaus `drawStoneGate`. Werte `THEME.masonry`, Farben `masonry*`/`mortar` (Winter: Schnee auf dem Wehrgang).
95. ~~**NK-177 Kaserne, Markt und Gilde leben (v0.139.0, 3.0 Punkt 3/6, Übergabe 16.12.)**~~ – erledigt: `src/village-trades.js` (`tradeProps`: Plätze vor dem Gebäude aus `THEME.village.trades`; `pacePose`/`tradePose`; `drawTrade`, `drawStall`), Ablage je Gebäude in `village-props.js` (`slotTrades`, `drawSlotTrades` direkt nach `drawBuilding` in `render.js`). Test `village-trades.test.js`.
96. ~~**NK-178 Wer kämpft, leuchtet (v0.140.0, QA-Spaß 16.12.)**~~ – erledigt: `fightSince`/`fightWave`/`fightTop`/`drawFightRing`/`drawFightFlash` in `tower-crew.js` (Nacht, `cd > 0` = schoss in der letzten Nachladezeit), Ring vor den Gebäuden, Blitz danach (`render.js`). Werte `THEME.towerCrew.fight` (Linie ≥ 3 Bildschirm-px). Test `tower-fight.test.js`.
97. ~~**NK-179 Holzfäller, Steinmetz und Mine arbeiten (v0.141.0, 3.0 Punkt 3/6, Übergabe 16.12.)**~~ – erledigt: Art `work` in `tradeProps` (`TR.tools` je Gebäude, Platz aus `TR.bench`), Schwung wie die Gilde (`tradePose`, `TR.swingSpeed`), `drawPiece` (Hauklotz, Steinblock, Erzfels; Stufe 3 mehr) und `swinger` (Axt, Meißel-Hammer, Spitzhacke über `TR.heads`) in `village-trades.js`. Test in `village-trades.test.js`.

98. ~~**NK-180 Steinmauern in der Tiefe (v0.142.0, 3.0 Punkt 4/6, Übergabe 16.12.)**~~ – erledigt: `stoneStrips(line, lift)` in `render-walls.js` (flache Mauer in senkrechten Streifen, steile quer, um die Mauerhöhe versetzt; Test `masonry.test.js`), `queueStone`/`drawStoneUpTo` in `render.js` (Streifen mit Clip zwischen den Gebäuden, nur wenn ein Gebäude nah ist), Werte `THEME.masonry.strip/stripSlope`.

99. ~~**NK-181 Hügel mit Gesicht (v0.143.0, 3.0 Punkt 2/6)**~~ – erledigt: `hillFace([x, y, r], i)` in `landscape.js` (Höhenlinien auf der Schattenseite, Grasstriche, Steine, Schafpfad; `paintHillFace` mit multiply/screen), Herde je freiem Hügel (`hillSheep` in `village-animals.js`, `THEME.life.animals.perHill`). Werte `THEME.hillFace`. Test `hill-face.test.js`.

100. ~~**NK-182 Wälder mit Buchten (v0.144.0, 3.0 Punkt 2/6)**~~ – erledigt: `forestReach(f, a)`/`forestGap` in `sim/terrain.js` (Rand nur nach innen, Werte `CONFIG.map.forestLobes`), gilt für Boden, Waldrand-Bedarf, Wege (`detour.js`) und Bild (`forestOutline` in `landscape.js`, Bauvorschau, Herbst, Winter, Baumstümpfe). Test `forest-edge.test.js`.

101. ~~**NK-183 Ruhige Preisschilder (v0.144.1, Lesbarkeit)**~~ – erledigt: `drawReadyTags` in `render-signs.js` gruppiert nach Art und Preis; nur das Gebäude nahe der Burg trägt „▲ 🪙 Preis“, die anderen ein rundes „▲“. Test in `sign-edge.test.js`.
103. ~~**NK-185 Hügel als Höhenzüge (v0.145.0, 3.0 Punkt 2/6)**~~ – erledigt: `lobeReach`/`lobeGap`/`inLobes` in `sim/terrain.js` gemeinsam für Wald und Hügel; `hillReach`/`hillGap` mit `hillAim` (Sporn zur nächsten Straße, aus den Karten-Straßen), Werte `CONFIG.map.hillLobes` (`grow` 1,05 hält die Balance, `BALANCE.md`). Bild: `hillOutline`/`crescent` in `landscape.js` (Hügel, Felskuppe), `snowHill`, Laub, Schneewehen, Wiesenrand, Vorschau-Ring. Test `hill-ridge.test.js`.
104. ~~**NK-186 Schild an der Spornspitze (v0.146.0, QA-Spaß 16.12.)**~~ – erledigt: `spurSpot(state, h)` in `sim/placement.js` (äußerster freier Turmplatz auf dem Sporn, Schritte `CONFIG.placement.spurSteps`), `hillAim` exportiert; Schild mit Nadel und Stab (`THEME.signs.spur`, Cache je Hügel in `render-signs.js`); Kamm `hillCrest`/`paintCrest` in `landscape.js` (`THEME.hillCrest`). Test `hill-spur.test.js`.
105. ~~**NK-187 Felsfelder (v0.147.0, 3.0 Punkt 2/6)**~~ – erledigt: `rockReach`/`rockGap`/`inRocks` in `sim/terrain.js` (Werte `CONFIG.map.rockLobes`, nie über den alten Kreis) für Boden, Steinmetz-Bedarf, offene Wiese und Wege (`blockedAt`); Bild `rockField`/`paintRockField`/`rockOutline` in `landscape.js` (`THEME.rockField`), Vorschau-Ring. Balance gleich (Normal, Seeds 1–4). Test `rock-field.test.js`.
106. ~~**NK-188 Goldader und Moortümpel gewachsen (v0.148.0, 3.0 Punkt 2/6)**~~ – erledigt: `poolReach`/`poolGap`/`inPools` und `oreReach`/`oreGap` in `sim/terrain.js` (Werte `CONFIG.map.poolLobes`/`oreLobes`, nie über den alten Kreis) für Boden, Minen-Bedarf (`NEEDS[type].gap`), Wege (`blockedAt`) und `edgeGap`; `edgeDistance` gelöscht. Bild: `paintOreVein` in `landscape.js` (die Ader war vorher gar nicht gemalt), Tümpel `pool` in `moor.js` über `poolOutline`; Vorschau-Ring `oreOutline`. Tests in `moor.test.js`.
102. ~~**NK-184 Herde im Bau-Geist (v0.149.0, QA-Spaß 16.12.)**~~ – erledigt: `herdLeaves(state, T, x, y)` in `village-animals.js` (gleiche Regel wie `free`: `THEME.village.clearBuilding` + `animals.spread` um den Weideplatz `hx, hy`), Schild unter der Vorschau in `render.js` (`THEME.herdSign`); Test in `hill-face.test.js`. Keine Rat-Zeile.

107. ~~**NK-190 Ruhigeres Bild (v0.149.1, 60 FPS)**~~ – erledigt: `drawStamp`/`clearStamps` in `drawing.js` (Bild je Schlüssel und Tag/Nacht, Dämmerung legt Nacht darüber, `THEME.stamp`); stille Boden-Props (`STILL`, `drawProp` in `village-props.js`), Sockel (`drawPlinthAt`) und Mauerwachen (`paintGuard`, `guard.steps`) als Bilder; `useLook` leert den Vorrat. Graupass Nacht 9 je Bild: Ellipsen 809 → 400, Flächen 1055 → 629. Tests `stamp.test.js`.
108. ~~**NK-191 Tore, Pforten, Schafe als Bilder (v0.149.2, 60 FPS)**~~ – erledigt: `paintGate` (Schlüssel Stufe, Schaden, Steinmuster `gateSeed`; Glut und Fackeln live), `paintPostern` (Laterne live), `sheepKey`/`paintSheep` (Blick, Liegen, `legs` × `heads` Stufen). Graupass Nacht 9 je Bild: Flächen 651 → 361, Linien 177 → 90, Ellipsen 431 → 311. Test `still-walls.test.js`.

109. ~~**NK-192 Ruhige Ausbau-Marken (v0.149.3, Lesbarkeit)**~~ – erledigt: `drawReadyTags` in `render-signs.js` malt nur noch das Schild der Gruppe (Art × Preis, nahe der Burg); die runden „▲“ fallen weg, `drawReadyMark` bleibt. Test in `sign-edge.test.js`. Dazu `FEEDBACK.md`: Stand-Verlauf → Stand je Punkt (Vorgabe CEO: SOFORT bis 18.12. schließen oder zerlegen).

### Übergabenotiz (2026-12-17, v0.149.3)

- **Gelände-Ränder:** `forestReach`/`hillReach`/`rockReach`/`poolReach`/`oreReach(c, a)`, Pfade `…Outline`; nie `r` direkt (nur Berge sind Kreise). Hügel brauchen das Original-Array (Sporn über `WeakMap`). Bild einmal in `paintLandscape`; Looks in `coast.js`, `moor.js`, `frost.js`, `autumn.js`, `ford.js`.
- **Bergfried/Festung:** Stufe `castleProjectLevel`, Werte `CONFIG.castle`, Fenster `openKeep`; `fortress(state).closed`, `ringChoices` nur auf Knopfdruck.
- **Schilder** über `drawBadge` (`render-signs.js`). **Gebäude-Details:** Boden-Props `village-props.js`, hohe Dinge `village-trades.js`, Schütze `tower-crew.js`.
- **Mauern:** je ein Bild je Mauer (`wallPic`); Holz im Gebäude-Durchgang (`depthKey`), Stein in Streifen (`stoneStrips`).
- **Leistung (60 FPS):** Was still steht, als Bild mit `drawStamp` (Props, Sockel, Wachen, Tore, Pforten, Schafe). Graupass Nacht 9 je Bild ≈ 360 Flächen, 310 Ellipsen, 530 Bilder. Messskript: Playwright, Canvas-Aufrufe je Aufrufer zählen. Headless = Software-Raster; auf dem iPad prüfen.
- **Werkzeug:** `window.__game.start(map, seed)`, Bot aus `tests/helpers.js` per `import()`; NK-Tests allein mit `--test-concurrency=8`.
- **CSO 16.12.:** keine neue Probe vor dem Urteil von Mauritz; 25 Versionen fast nur Optik. Darum jetzt Leistung statt Schmuck.
- **Messung 17.12.** (Graupass Nacht 9, je Bild): rund 560 Flächen + Linien; größte Rest-Posten Dorfboden (Kiesel, Trittsteine, Laternen ≈ 105 + 38 Wege), Fackel-Props (19 × 5), Mauerfackeln. JS je Bild headless 9–14 ms, Abschalten des Wald-Winds ohne messbaren Unterschied – weiteres Sparen nur nach einer Messung auf dem iPad.
- Nächstes: NK 3.0 ist in allen 8 Punkten gebaut (Stand je Punkt in `FEEDBACK.md`), es fehlt nur das Urteil von Mauritz. Bis dahin keine neue Optik-Scheibe; nur Befunde aus QA/CEO oder Mauritz.

## Frühere Prüfpunkte

1. **Freigabe.** Mauritz prüft Kronland, Steinkrone, Endlos und Bedienung auf dem iPad.
2. **Niederlage.** Zeige einen passenden Rat und einen direkten Neustart für die Karte (QA).
3. **Bauvorschau.** Kennzeichne aktive Nachbarschaftsboni (QA).

## Später

- Zurückgestellt bis nach der ersten v1.0: NK-006 Heiliger Hain und weitere automatische Verteidigung

- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Hof am Waldrand: Bienenstöcke oder Obstbäume als kleiner Nahrungsbonus – nur, wenn „offene Wiese“ dafür nicht verliert (NK-086).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.

## Erledigt

- **NK-182 Anleitung gibt den Knopf frei (v0.143.1, QA-SOFORT 16.12.):** `guideLift(card, target, gap)` in `tutorial.js` hebt die Karte über den Knopf (`.guide-focus`) oder die markierte Stelle; `ui.guide` misst nur bei neuem Ziel/Text (`guideKey`), Werte `THEME.guide`. Test `guide.test.js`; Browser-Prüfung `elementFromPoint` Schritt 1–3 (beide iPad-Größen). Hügel-Schild am oberen Rand (`THEME.signs.hillLift` 0,7), die Herde bleibt frei.
- **NK-176 Türme mit Besatzung (v0.138.0, 3.0 Punkt 3/6):** `src/tower-crew.js` (`crewSpot` je Bild, `bowmanPose`: Tag schauen, Nacht nächster Gegner in Reichweite, Bogen spannt mit `b.cd`; `drawBowman`), Aufruf im Bogenturm-Zweig von `drawBuilding` (`render.js`). Props `target`, `quiver`, `rune` in `village-props.js` (Werte `THEME.village.tower`), Kugel-Licht am Magierturm (`orb`, `orbGlow`). Werte `THEME.towerCrew`. Test `tower-crew.test.js`.
- **NK-175 Holzmauern in der Tiefe (v0.137.0):** Holz-Mauerzüge zeichnen im Gebäude-Durchgang an ihrem vorderen Ende (`wallDepth`, `depthKey`, `drawWoodLine` in `render.js`); Gebäude davor geben `hide` (`wallHide`). Boden jeder Mauer vorab (`drawWallBank`). Seil, Wehrgang, Stacheln nach `logRuns`; Wachen und Fackeln hinter Gebäuden fallen weg (`hiddenAt`). `THEME.wall.hide.half` 28. Steinmauern bleiben unter den Gebäuden.
- **NK-174 Palisade neben dem Turm (v0.136.1, QA 15.12.):** Einzelne Palisade zählt in der Zeichenreihenfolge an ihrem vorderen Ende (`depthY` in `drawing.js`); Gebäude davor geben `hide` an die Stämme (`palisadeLogs`, `THEME.wall.hide`); steile Mauer endet am Gebäudefuß. Seil je Stamm-Lauf. Wachen `guard.scale` 3,2 → 2,3. Offen: Steinmauer (einzeln) und Mauerzüge nutzen `hide` noch nicht.
- **NK-173 Palisade aus Stämmen (v0.136.0, 3.0 Punkt 4/6):** `palisadeLogs` (rein, Test `palisade.test.js`; steile Mauer = zwei Reihen, `THEME.wall.doubleBelow`), `drawLog` (auch Torpfosten), Seile mit Knoten, Gras am Fuß; `paintWoodWall` als Bild über `wallPic(line, kind, night, gates)` (Cache 48), Bauvorschau live. Farben `stakeShade`, `stakeCut`, `stakeCutShade`, `rope`; Winter: Schnee auf den Spitzen.
- **NK-172 Preis-Schild statt Bogen (v0.135.1, QA 15.12. 5/10):** Gold reicht → Schild „▲ 🪙 Preis“ neben dem Gebäude, vom Weg weg, außerhalb des Plünder-Rings, nach den Warnschildern (`drawReadyTags`, Test in `sign-edge.test.js`).
- **NK-169 Halber Sockel (v0.133.0, QA 15.12.):** Stufe 2 steht in einem Bordstein-Ring mit Fugen, innen Gras; Stufe 3 behält den vollen Sockel (`drawPlinth(…, half)`).
- **NK-170 Ruhige Wiese (v0.132.0, Art 15.12.):** 70 % der Grasbüschel und alle Erdflecken an den Kanten (Wald, Bach, Hügelfuß, Straße, Felsen), freie Wiese höchstens 1 Büschel je 200 px, Blumen in Flecken aus 6–12 Blüten, Hügelkuppe nur Blumen (`meadowSpots`, `THEME.meadowCalm`).
- **Häuser verschieden (v0.88.0):** Ziegel-, Stroh- und Schindeldach je Bauplatz. NK-086 gemessen: kein Baum steht auf Bauland.
- **Spuren im Gras (v0.87.0, QA-Spaß 12.12., Auftrag D):** niedergetretenes Gras, wo Gegner liefen, Fußabdrücke auf der Straße, verblasst in zwei Tagen; Hinweis in der Morgenbilanz.
- **Liebevoller Boden (v0.86.0, Auftrag 3.0 Punkt 6):** Grasbüschel, Klee, Erdflecken, Erdwege mit Spuren, Waldboden mit Büschen, Farnen und Pilzen, Laubkronen aus Bögen, Moos; Tag- und Nachtbild werden überblendet.

- **Wege wachsen mit der Nutzung (v0.85.0, Auftrag 3.0 Punkt 3):** `building.since` (Spielstand v27), `laneWear`/`laneWidth` in `landscape.js`, Karrenspuren und Kiesel ab `THEME.lane.rutsFrom`.

- **Gold zurückholen (v0.84.0, QA 10.12.):** `dropLoot` in `sim/plunder.js`, `recovered` in `nightReport`, „+5“ fliegt zurück (`render-battle.js`).

- **Balance Graupass (v0.83.0):** `siege.hp` 0,15 – Gegner-LP wachsen in der Belagerung; Bot-Test „verliert in N6–12 Gebäude, gewinnt“.

- **NK-090 Neuer Weg in der Belagerung (v0.71.0):** vierte Straße auf fünf Karten ab Nacht 9–11, Schild vorher, Karte mit Mauerzug, Spielstand v25.

- **NK-089 Lange Belagerung (v0.70.0):** 12–20 Nächte je Karte, zweiter Akt mit Wachstum, neuen Gegnerarten und Endgegnern; HUD „Belagerung“; Bot-Test je Karte bis zum Ende.

- NK-080 Truppen leben im Dorf: Übungsplatz, Gehen statt Springen, Kornkarren – v0.63.0
- NK-067 Angriffsspur bis zum Bergfried – v0.58.1
- NK-074 + NK-075 Paare finden: grüne Punkte beim Bauen, Pfahl-Vorschau mit dunklem Rand, größere Trittsteine – v0.58.0
- NK-071 Das Dorf greift ineinander: sechs Nachbarschaftsboni, Trittsteine, Partner-Linien, `render.js` geteilt – v0.56.0
- NK-069c Karte 7 Rabenhöhe (Heide, Hügel, Schamanen) – v0.52.0
- NK-070 Bauhütte im Kronrat: Wiederaufbau zum Viertelpreis, automatisch am Morgen (Auftrag F) – v0.51.0
- QA 08.12.: Lernkarte klappt ein, Himmelsrichtung im Niederlage-Tipp, Kampagnen-Listentext – v0.50.1
- NK-061 Gegner gehen um Mauern herum, Umweg in Vorschau und Bilanz – v0.44.0
- NK-060 Probe 3.0 Graupass: Gelände, freier Bau, wachsendes Dorf – v0.40.0
- NK-050 Zielbild und Reihenfolge für Burgbau und Belagerung – v0.38.2
- NK-049 Freie Gebäudesilhouetten zwischen Baumgruppen – v0.38.1
- NK-048 Angriffsvorschau bei Eroberung und Lager auf aktiven Straßen – v0.38.0
- NK-047 Baumenü nach Ostmark und Überblick zum Nachtstart – v0.37.0
- NK-046 Kronrat mit Vorher-Nachher-Werten – v0.36.0
- NK-045 Truppenfiguren und Kasernenvergleich – v0.35.0
- NK-044 Ausbaubilder und sichtbare Ausbauwerte – v0.34.0
- NK-043 Steinkrone nach dem Tutorial freigeben – v0.33.0
- NK-042 Beute im Kronland und Burgbau in Steinkrone – v0.32.0
- NK-041 Bebilderte Landschaft und Rohstofffelder – v0.31.0
- NK-040 Endlos-Druck, Burgverlauf und Schamanenbild – v0.30.0
- NK-039 Schildformationen und Wellenvorschau in Kronland – v0.29.0
- NK-038 Ausbaubilder für Turmpfade, Steinmetz und Steinmauer – v0.28.0
- NK-037 Festungsbau mit Reichweitenbonus und fester Schaltfläche in der Morgenbilanz – v0.27.0
- NK-036 Ansteigender Angriffsdruck in Endlos – v0.26.0
- NK-035 Kürzeres Nachtende und freie Sicht auf die Karte – v0.25.0
- NK-034 Morgenbilanz mit Gebäudeschäden und Burgzustand – v0.24.1
- NK-031 Kompakte Baukarten mit Gebäudebildern – v0.24.0
- NK-033 Nachtlesbarkeit und freigegebene Gegnerbilder – v0.23.0
- NK-032 Kronland-Balance und Feuerfalle – v0.22.0
- NK-030 Morgenbilanz mit Einkommen, Verlusten und Eroberungsvergleich – v0.21.0

- NK-029 Mittige Startkamera und unterscheidbare Gegner – v0.20.0

- NK-028 Startkamera, Gebäude-Sprites und Turmwimpel – v0.19.0

- NK-027 Schildträger, Magierturm und sichtbare Angriffsvorschau – v0.18.0

- NK-026 Kronland und Steinkrone mit unterschiedlichen Zielen, Endlos mit Bestleistung – v0.17.0

- NK-025 Feuerfallen, automatische Nacht und Auswertung am Morgen – v0.16.0

- NK-024 Eroberungsvorschau für Wald und Steinbruch, Wachtor und Kampfbonus – v0.15.0

- NK-023 Nacht überspringen, Morgenbilanz, durchgängige Burg-LP und Burgbild – v0.14.0

- NK-017 Eroberungsvorschau, drei Nachbarschaftsboni und Baukarten – v0.13.0

- NK-018 Zehn Nächte, Nachtkönig, Sterne und Niederlage erklärt – v0.12.0

- NK-020 Zeichenfundament und Bilderbuch-Wiesen – v0.11.0

- NK-016 Tempo und Morgenbilanz – v0.10.0

- NK-015 Freies Bauen – v0.9.0

- NK-014 Hauptmenü und Schwierigkeit – v0.8.0

- NK-005 Gegner und Bosse für 30 Nächte – v0.7.0

- NK-004 Kronrat-Baum – v0.6.0

- NK-013 Mehr Licht für die erste Nacht – v0.5.1

- NK-011 Die erste Nacht – v0.5.0

- NK-003 Upgrade-Stufen und Pfade, sichtbare Ausbaustufen, Magierturm, Hof und Bot-Balancing – v0.4.0

- NK-002 Expansion: 2 Ringe Regionen, Straßennetz mit Front, Eroberung (Gold + Truppen + Beute), Kaserne + Truppen, Rohstofffelder (Mine, Holzfäller, Steinmetz), Sieg nach Nacht 8, Bot-Tests (Expansion lohnt sich) – v0.3.0

- NK-010 Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Pastell-Stil laut ART.md, weicher Tag/Nacht-Übergang, Bau-Animation, Fehlerbildschirm, Backup-Speicherstand, Fuzz-/Determinismus-/Langlauf-Test, `GLOSSAR.md` – v0.2.0

- NK-001 Spielbarer Kern-Loop: Burg, Bauplätze + Straßenplätze, Haus/Bogenturm/Palisade, Wellenvorschau, Plünderer, Feuerregen, Morgen mit Einkommen/Ruinen, Sieg nach Nacht 5, Bot-Balancing-Tests – v0.1.0

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
