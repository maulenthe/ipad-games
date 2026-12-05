# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Ziel: v1.0** nach der Checkliste in `VISION.md` Abschnitt 0 (Gesellschafter, 2026-11-29). Zielbild: 4–6 Tage.
**Fahrplan danach** (Gesellschafter, 2026-11-30): v1.1 Kommandant mit Talentbaum → v1.2 neue Ketten und Türme → v1.3 Endlos mit Modifikatoren. Siehe „Später“.
Baue keine neuen Systeme außerhalb der Checkliste. Jede Version bringt etwas für das **Spielgefühl** und etwas für die **Grafik**.

## Jetzt

> **Sprint bis So 06.12. (CEO 04.12., 20:45):** Nachtplan in `FEEDBACK.md`: Störsender-Probe fertig, Lese-Last senken, dann **Kapitel III Karte 12** (eine Winter-Regel, sonst nur Bausteine auf `main`). Keine neue Probe, bis der CEO am 05.12., 08:45 über die offenen Proben entscheidet. Danach ausrollen und Karten 13–15.
> **Offene Proben (warten auf Ja):** Saboteur (K9, CEO-Ja), Sappeur (K9), Störsender (K8), Veteranen-Ränge + Verbund (K8), Lebendiges Netz (alle Karten), Forschung mit Weiche (K10), Feindlicher Tross (K10), Kapitel III / Kette F / Flak mit Luftweg (K11 Frostsee), Eisgang (K12).
> 1. ~~**SL-060 Kapitel III, Karte 12 „Eisgang“**~~ (v0.144.0, Probe: Das Eis bricht nach Welle 7). ~~**SL-061 Karte 13 „Gletscher“**~~ (v0.147.0, keine neue Regel, keine Probe). ~~**SL-062 Karte 14 „Nordlager“**~~ (v0.150.0, keine neue Regel: versiegende Felder + Vorposten + Saboteure). ~~**SL-063 Karte 15 „Polarnacht“**~~ (v0.151.0, Finale ohne neue Regel: zwei Fronten + Eisgang + Vorposten). **Kapitel III ist mit 5 Karten komplett.** ~~Probe Forschung fertig machen~~ (v0.152.0: Weiche II je Ast auf K10). Nächstes: nach dem Ja die Proben ausrollen (Punkt 3).
> 2. ~~Restliche Probe-Ansichten in die Ebenen von `render.js`~~ (v0.146.1: `view.layers` towers/carts/smoke/foes/marks, `probeLayers` in `main.js`).
> 3. Nach dem Ja (CEO 05.12., 08:45): ~~Ränge + Verbund auf alle Karten~~ (v0.159.0). ~~Forschung Weiche I + II auf alle Karten~~ (v0.160.0). **Nächstes: SLC-022 Feldzug-Karte** (Probe Kapitel I, reine Logik in `src/sim/front.js`, Optik Art Bible H2), dann Sappeur/Störsender in Kapitel III.
>    Messung für die Entscheidung (05.12., v0.154.0, Hauptbots, Normal): **Ränge + Verbund auf allen Karten** heben den Hauptbot um 0 bis +10 ♥ (Eisenkessel 13 → 20, Vorposten 9 → 19, Frostsee 14 → 19, Polarnacht 14 → 20; Kupfer, Hafen, Nordlager ±0). 9 von 13 Karten dann ohne Verlust. hp × 1,08 gleicht nicht gleichmäßig aus (Kupfer, Rost 19 → 13 ♥; Kohlental, Messing, Eisgang, Gletscher bleiben 20 ♥). Ausrollen also nur mit hp je Karte und neuen Bot-Grenzen (≈ 1 Session).
> Messung hp je Karte (05.12., 05:30, v0.154.0, Hauptbots Normal, Ränge + Verbund an, Faktor × `campaign.hp` → ♥): Kohlental 1,12 → 20 (Tutorial, evtl. aus), Messing 1,2 → 20, Kupfer 1,0 → 19, Rost 1,0 → 17, Eisenkessel 1,2 → 18 (ohne: 13), Bergpass 1,12 → 18, Salzküste 1,2 → 20, Vorposten 1,2 → 14 (ohne: 9), Hafen 1,12 → 15, Frostsee 1,16 → 16, Eisgang 1,12 → 20 (ab 1,2 verloren), Gletscher 1,2 → 19, Nordlager 1,04 → 20 (1,08 schon 13), Polarnacht 1,12 → 14. Ausgeschöpft hat beides schon. Die Bots streuen stark (Eisenkessel 1,3 → 6 ♥, 1,35 → 14 ♥): Bot-Grenzen mit Abstand setzen.
> Ältere Stand-Notizen und die erledigten v1.0-Items: `BACKLOG_ARCHIV.md`.
> **Stand v0.160.0:** Weichen auf Karten 2–15: `src/switches.js` (`SWITCHES`, 12 Knoten mit `pair`), in jeder `campaign.tech` angehängt; Kohlental und freies Spiel ohne. Lernkarte `switches` jetzt auf Messingküste (Hafenfestung ohne). Baum: `.trow.tight` (3 Knoten + „oder“ in einer Reihe). Messung (Hauptbots + Weichen-Befehle am Ende, ein Labor): 0–2 Weichen, Bots bauen das Labor spät (erste Weiche W11–15); Leben unverändert. Ersatz von Sparmunition/Notreserve durch Hartkern verliert auf Messing, Eisenkessel, Bergpass, Ausgeschöpft, Nordlager: die Grundknoten bleiben wichtig. Keine Migration.
> **Stand v0.159.0:** Ränge + Verbund an in jeder Kampagne (`vetOn`/`bondOn`: Karte `veterans`/`bonds` ?? `rules === 'campaign'`; Lernstufe gleicher id hält sie zurück, `stageOpen` in `sim/learn.js`). Kohlental: Karten 'veterans' (W3) und 'bonds' (W6), Ausgeschöpft ohne diese Karten. Rang-Bonus nach der Panzerung (`damageEnemy`). Neu `campaign.hpRamp` [von, bis, max] (`planHp(ctx, num)`): Kohlental [6, 12, 1,15], Messing hp 1,08 + [6, 13, 1,3]. hp: Rost/Kupfer/Ausgeschöpft gleich, Eisenkessel 1,03, Bergpass 1,12, Salz 0,96, Vorposten 1,15, Hafen 0,95, Frost 0,95, Eisgang 0,97, Gletscher 1,02, Nordlager 0,76, Polar 0,86. Keine Migration.
> **Stand v0.158.0:** Signalturm und Wartungshalle als Ring-Knoten (`RING_NODES`, Symbole `signalSymbol`/`serviceSymbol` in `render.js`, Lampe = `net.online(b)`). Art I damit komplett bis auf den Kettenstrich im Panel. Keine Migration.
> **Stand v0.157.0:** Art I1/I2: `src/hallview.js` (Werkhalle `drawHall`, Rohstoff-Platte `drawRawPlate`, `chainsOf(mapId, type)` folgt den Gütern bis zum Turm, Kettenpunkt `drawChainDot`, Bauleisten-Strich `stripCss`). Werte in `THEME.role.hall/raw/dot`, `THEME.chain`, CSS `--chain-a…f`. Alte Körper der Rohstoff-Gebäude überspringt `skipBody` in `render.js`. Offen aus I: Kettenstrich im Panel. Keine Migration.
> **Stand v0.156.0:** Art I3 „Depot als Lampe“: `src/nodeview.js` (Ring-Knoten depot/cableway, `nodeLook`, Lampe in `biome.light.glow`), Werte in `THEME.role.node`, `CONFIG.anim.depotFlare`. Wege enden am Ring (`wayview.js`, `ringGap`). Screenshot-Werkzeug `tests/shot-map.mjs`. Nächstes: I2 Kettenfarbe + I1 Werkhalle/Rohstoff-Platte. Keine Migration.
> **Stand v0.155.0:** Zielwahl „Netz“ sichtbar: Antenne (`netaimview.js`, Ebene towers in `probeLayers`), Zeile `.net-hint` unter „Ziel“ (`netHint` in `main.js`, `nextNetWave` in `sim/waves.js`). Keine Migration.
> **Stand v0.154.1:** Fix Eisgang-Ufer (`netgap.js`): Geist-Schritte `far` nur über Knoten am selben Ufer, sonst Brücke (`gap.bridge`). Nur abgeschnittene Depots ohne Verbraucher → `gap.idle`, kein Geist, keine Zeile. Keine Migration.
> **Stand v0.154.0:** Zielwahl „Netz“ (`targetModes` + 'net', `isNetFoe` in `sim/combat.js`, `planHasNetFoes` in `sim/waves.js`, Panel zeigt sie nur auf Karten mit Netz-Gegnern). Bot-Befehl `['target', col, row, mode]` in `tests/helpers.js`. Messung: Vorposten LINK_V alle Türme „Netz“ 9 → 13 ♥ ohne Schnitt, SPLIT_V verliert, Nordlager EAST_N 20 → 7 ♥. Polarnacht mit Saboteuren (2/3/4/2) verliert weiter in W13, auch mit Wachturm auf „Netz“ an der Brücke (Schnitte HQ–(21,10) und Brücken-Kette). Keine Migration.
> **Stand v0.153.0:** Preisleiter im Kopf der Forschung (`switchLadder` in `sim/tech.js`, `ladderText` in `techdelta.js`). Eisgang W12 28 Flieger, W14 12 Luftschiffe (Balance 05.12.), Test „ohne Flak ≥ 5 ♥ weniger“. Keine Migration.

## Später

- **v1.1 Kommandant mit Talentbaum:** Sterne geben Talentpunkte. 3 Äste (Logistik, Industrie, Feuerkraft), je 4–5 Knoten, spürbare, aber faire Boni. Jederzeit neu verteilbar. Neue Sterne auf alten Karten bringen neue Punkte (Grundlage: `meta.stars` mit Sieg, Leben, Herausforderung je Karte und Schwierigkeit).
- **v1.2 Neue Ketten und Türme:** Jede Kette bringt ein neues Puzzle (anderes Gut, andere Lieferlogik) und einen Turm mit eigener Rolle.
- **v1.3 Wiederspielwert:** Endlos mit Modifikatoren („Gegner schneller“, „Depots teurer“), Rekord je Karte und Schwierigkeit.

## Ideen
- Partietagebuch (Codex-Vorschlag, 03.12.): Wellenstarts und Bauaktionen als Zeitlinie, um Engpässe nachzuvollziehen. Frühestens nach Kapitel II und Endlos II.

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_
- **Wege in Kettenfarbe** (QA-Spaß 05.12., Art I Note 6/10): In der Netz-Ansicht jeden Weg in der Farbe der Kette zeichnen, die ihn nutzt (Sägewerk → Werkstatt → Armbrust hell, Erz → Schmelze → Mörser grau). Dann zeigt die Farbe, welche Kette wo reißt – eine Entscheidung, nicht nur Lesbarkeit. Grundlage: `chainsOf` in `hallview.js`.
- **Nachmessung Ränge + Verbund (Balance-Agent, Seeds 1–5)** (SL-Lead 05.12., v0.159.0): Mit Ränge + Verbund werden Armbrust-Batterien so stark, dass einige Karten-Lektionen im Bot (1 Seed) schwächer wurden. Gelockert und zu prüfen: Messingküste (Kette B 20 ♥ ≈ Armbrüste allein 18 ♥; Ausbau bringt dem Bot nichts, aus `upgrade-value` genommen; Herausforderung 18 = 18 ♥), Eisgang (Flak +4 ♥ statt +5), Eisenkessel (8-Turm-Bot 14 ♥, Stern ab 15), Vorposten (Verbinden = Getrennt 17 ♥; Saboteure/Sappeure kosten keine ♥ mehr; „Netz“ ±1 ♥), Ausgeschöpft (Funkloch kostet keine ♥), Nordlager („Netz“ −2 statt −5 ♥), Endlos nach Rostfluss (3 von 6 Modifikatoren fallen an Welle 38 wie ohne). Hebel-Messung Messing (hp 1,3, 1 Seed, Armbrüste allein): nur Verbund → verliert W14, Verbund ohne Feuerrate-Bonus → verliert W14, nur Ränge → 8 ♥, beides → 20 ♥. Erst die Summe trägt sie. Vorschlag: Verbund-Feuerrate 8 → 4 % oder Rang-Schwellen 12/30/60 → 20/50/100, dann Karten-hp zurück.
- **Saboteure im Finale Polarnacht?** (SL-Lead 05.12., Messung v0.153.0, nicht gebaut): Schon 2/3/4/2 Saboteure in W9/11/13/15 kippen den Hauptbot (BRIDGE 14 ♥ → verliert W13). Sie schneiden am Südtor zuerst die Brücken-Kette (27,13–27,16) und (24,16–27,16); die Südfront verliert in W11 Flak und Mörser (20 → 6 ♥). Armbrüste östlich der Kreuzung (29,14), (29,16) halten sie nicht. Nur mit eigenem Gegenmittel (Zielwahl „Netz-Gegner zuerst“ oder Mörser an der Kreuzung) und neuer Bot-Liste ausrollen.
  Nachmessung 05.12., 05:30 (v0.154.0, Zielwahl „Netz“ da): Ursache ist die Flak am Südufer. Sie bekommt Granaten nur über die Brücken-Verbindung (27,13)–(27,16), die den Südpfad kreuzt. Schon 2 Saboteure in W11 schneiden sie einmal (50 s), W11 bringt 16 Flieger: 20 → 7 ♥. Wachen auf „Netz“ an der Kreuzung (26,16), (28,14) verhindern den Schnitt, ihr Gold fehlt aber der Wirtschaft (W11 trotzdem 20 → 12 ♥). Ein zweiter Strang auf Reihe 17 hilft nicht: Die Kreuzung bleibt die einzige. Ausrollen braucht einen Granaten-Vorrat am Vorposten oder einen Bot mit Flakwerk am Südufer.
- **Saboteur auf weiteren Karten?** (SL-Lead 05.12., Messung v0.154.0, nicht gebaut; Saboteur hat CEO-Ja): 3/4/5/5 Saboteure in W7–W13 je Hauptbot: Eisgang −3 ♥ (nur der Nord-Erz-Weg über den Pfad), Frostsee −4 ♥ (HQ-Wege; Wache auf „Netz“ hält alle Schnitte, ♥ gleich), Hafenfestung ±0 (1 Schnitt), Salzküste −6 ♥, Bergpass verloren (beide vor der Einführung auf Karte 9). Auf 10–12 laufen Proben. Ergebnis: Der Saboteur sitzt schon dort, wo er das Puzzle ändert (9, 13, 14). Breiter Ausbau bringt kaum eine neue Wahl. Nächster Netz-Schritt: Ja zu Sappeur oder Störsender, oder Polarnacht mit Vorrat (oben).
- **Eisgang-Entscheidungskarte** (QA-Spaß 05.12.): In der Bauphase nach Welle 7 zeigt eine Karte beide Wege mit Zahlen nebeneinander: „Ufer aufgeben: +X Gold“ gegen „Brücken-Weg: N Depots, Y Gold“. Grundlage seit v0.149.0: `abandonOffer` (sim/actions.js), Geister-Kette (netgap.js). Nur nach dem Ja zu Eisgang.
- **Eisen-Wahl Flak oder Mörser spürbar machen** (QA-Spaß 04.12., Frostsee Punkt 2): Im Bot-Stand liegen 122 Granaten und 16–26 Schrapnell im HQ. Balance-Lauf: Eisenvorkommen kleiner oder Flakwerk/Gießerei teurer in Eisen, bis eine Wahl entsteht. Erst nach dem Ja zu Frostsee.
- **Luftweg auf weiteren Winterkarten** (SL-Lead 04.12.): je Karte ein eigener Luftweg, der ein Gelände doppelt zählen lässt (See, Schlucht). Nur nach dem Ja zur Probe Luftweg.
- **Kapitel-III-Regel „Schnee“** (SL-Lead 04.12., für Karte 12): Wenig befahrene Verbindungen schneien zu (Träger 30 % langsamer), Karrenweg und Gleis (`sim/ways.js`) bleiben frei. Entscheidung: wenige starke Strecken statt vieler schwacher. Nutzt das Lebendige Netz als Regel, nicht nur als Bild.
- **Helligkeits-Leiter Kapitel II: Netz-Boden heller als Pfad?** (QA-Spaß 04.12., Punkt 1; Entscheidung Art/CEO): Gemessen Hafenfestung v0.134.0, Zoom 0,45: Pfad L* 26,5, Boden im Netzlicht 16–18, außen 11,7. QA schlägt Pfad L* ≈ 18 und Netz-Boden L* ≈ 24 vor; das widerspricht ART A2 (Pfad 23–27, Boden im Licht ≤ 20, Sockel ≥ Boden + 8 → Sockel müsste auf L* 32). Umsetzung wäre klein (`THEME.biomes.coast/mountain` + `brightness-ladder.test.js`), wartet auf eine neue Leiter in `ART.md`.
- **Säurekette läuft leer** (QA-Spaß 04.12., Punkt 3): Säurewerfer 10 % der Kills, Saline und Säurewerk stehen auf „Lager voll“. Mit der Idee unten prüfen (Balance-Lauf).
- **Säure stapelt sich oder stoppt Heilung** (SL-Lead 04.12., Messung v0.130.0): Der Säurewerfer ist je Gold der schwächste Turm; ein neuer Stoß frischt die Ätzung nur auf. Vorschlag für Codex (SLC-031b): Ätzung stapelt bis 3-fach je Gegner, oder geätzte Gegner werden nicht geheilt (Lernkarte verspricht „stark gegen Heiler“). Dann lohnt sich die Kette E auch ohne Bosse.
- Verbund teilt Erfahrung (QA-Spaß 04.12.: fast alle Kills holt der Eckturm): Rang des Verbunds aus den Kills aller Partner, Schwellen mit der Größe. Nur mit Ja zur Probe „Türme mit Charakter“.

- **Sieg-Welle mitwachsen lassen:** `waves.victoryWave` mit jedem neuen Turm anheben (Mörser → 20 erledigt in v0.5.0, Flamme → 30, Tesla → 40).
- **Gold-Überschuss im späten Spiel:** erledigt in v0.8.0 – der Bot gibt Restgold für Ausbau aus (`spend: true`). Prüfe in SL-010, ob menschliche Spieler genauso knapp gewinnen.
- **Auto-Ausbau-Hinweis:** Zeige im Netz-Overlay Depots mit Engpass deutlicher – der Bot verlor vor allem durch überlastete Depots und leere Armbrüste.
- **Kette B näher ans HQ:** Kette B braucht 5 Depots bis zu Erz und Kohle (≈ 200 Gold). Prüfen, ob das als Hürde zu hoch ist, sobald der Gesellschafter gespielt hat.
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt
- Zielwahl „Netz“ (v0.154.0, Idee SL-Lead 04.12.; Konter zum Saboteur).
- Probe „Forschung mit Weiche“ Teil 2: zweite Weiche je Ast, Kosten bis 700 FP, FP/min im Kopf – v0.152.0
- SL-063 Kapitel III, Karte 15 „Polarnacht“ (Finale): zwei Fronten am Fjord, Eisgang nach Welle 8, Vorposten, Brücken-Kette, Bots – v0.151.0
- SLC-016 Endlos-HQ Stufe IV und V (Notreserve, zweiter Ausgang), Migration v30→v31 (Codex, #104) – v0.148.0
- SL-061 Kapitel III, Karte 13 „Gletscher“: drei Wege ans Erz (Eis, Seilbahn, Tal mit Saboteuren), Flak, Gletscher-Ansicht, Bots – v0.147.0
- Probe Luftweg Frostsee (QA-Spaß Punkt 1): Flieger und Luftschiffe fliegen über den See, gestrichelte Linie mit Flieger-Rauten, Lernkarte, Bots – v0.145.0
- QA-Fehler Frostsee: Munitions-Zeile nur bei echter Not (Träger fehlt oder Tiefpunkte fallen, 2 s stabil), Schritt „Baue … aus“ im Radius des Knotens (`ammosoon.js`) – v0.144.1
- Probe Störsender lesbar (QA-Spaß Note 5): Funkloch-Streifen und Wege im Funkloch vor der Welle, Zeile mit „Zeigen ›“, Störsender größer mit Leuchtpunkt, Rat korrigiert – v0.140.0
- QA-Fehler: Endfenster ohne „undefined“ bei leeren Feldern; Funkloch als Ursache in Karten-Zeile, Turm-Panel und `feedcause.js` (`radioHole`) – v0.139.1
- SLC-021 Tagesbefehl: Tagesauswahl je UTC-Tag (Karte, Schwierigkeit, Erschwernis, Seed), Serie, Prüfcode, Teilen, SAVE_VERSION 29; Wertung vorläufig bis SLC-003 (Codex, #100) – v0.136.0
- SLC-030c Bergpass: Steigung als Band quer über die Karte, −40 % Durchsatz je Verbindung über das Band, Seilbahn zählt zu „höchstens 4 Depots“, SAVE_VERSION 28 (Codex, #99) – v0.129.0
- SLC-031b Salzküste: Kette E (Saline, Säurewerk), Säurewerfer mit Ätzung (2 Pfade × 3 Stufen), SAVE_VERSION 27, Säure-Bot gewinnt Leicht/Normal mit 3 Sternen (Codex, #98) – v0.128.0
- SLC-030b Bergpass: Steigungen (Träger ×0,6), Seilbahn (7 Felder, 2 Lieferungen/s, 140 Gold), Herausforderung „höchstens 4 Depots“, SAVE_VERSION 25 (Codex, #97) – v0.120.0
- SLC-031 Salzküste: Lagune sperrt Lieferwege, Kohle östlich der Lagune, Lernkarte nennt die Regel (Codex, #96) – v0.116.1
- SL-053 Probe Veteranen-Ränge (Karte 8): Rang I–III aus Abschüssen, +10 % Schaden je Rang, Winkel am Sockel, Panel-Zeile mit Balken, Abriss nennt den Verlust, Lernkarte, Bot-Test. (v0.113.0)
- Balance Saboteur: gekappte Verbindung 50 s statt 30 s (Saboteure machen den Vorposten nicht mehr leichter), Bot-Test mit und ohne Saboteure. (v0.112.1)
- SLC-031 Karte 7 „Salzküste“: Küsten-Biom, Lagune, Lernkarte, Herausforderung „kein Tor verliert mehr als 1 ♥“, Bot-Test; Kette E und Säurewerfer offen (Codex, #95) – v0.114.0
- SLC-030 Karte 6 „Bergpass“: Berg-Biom, Lernkarte, Herausforderung „höchstens 5 Depots“, Bot-Test; Steigungen und Seilbahn offen (Codex, #94) – v0.109.0
- SL-057 Karte 10 „Hafenfestung“: drei Fronten mit eigenem Tor, 15 Wellen mit 3 Bosswellen, Herausforderung „Kein Tor verliert mehr als 2 ♥“ (neue Art `maxGateLeak`), Bot-Test. (v0.108.0)
- SL-056 Karte 9 „Vorposten“: zweites, kleines HQ mit eigenem Lager und Netz, Ausbau wie ein Depot, Entscheidung getrennt oder verbunden, Herausforderung „höchstens 4 Depots“, Bot-Test. (v0.107.0)
- SL-055 Karte 8 „Ausgeschöpft“: versiegende Vorkommen (Vorrat je Feld, leere Werke, Vorrat im Panel, Meldung, Grund in der Vorschau), Herausforderung „höchstens 4 Sägewerke“, Bot-Test. (v0.106.0)
- SLC-020 Feedback bei Tastatur absichern: Bildschirmgröße vor der Tastatur, Popup-Fehler abgefangen, Browser-Nachbau (Codex, #93) – v0.105.2

- SL-050 Lieferwege, Scheibe 1: Umweg um ausgelastete Depots (≤ 2 Depots länger), Verbindungen in der Netz-Ansicht sperren, fließende Verbindungen sichtbar. (v0.100.0)
- Fehler: englische Reste (Alarm am Tor, „Herausforderung verfehlt“); Kurswechsel übertragen (VISION §0, SL-050–054, `POLISH.md`). (v0.99.1)
- UX-Pass U5 Turm-Panel auf das Nötige: je Pfad Knopf mit Preis, Wert vorher → nachher, eine Zeile „Wirkung“; „je Gold“ entfernt; Zusatzwerte und Kettenbedarf hinter „Details“; beide Spalten gleich, voller Turmname, „Vorrang“ in den Details. (v0.99.0)
- Fehler: Endfenster ohne Weg ins Hauptmenü – jetzt „Zum Hauptmenü“ nach Sieg, Niederlage und Endlos-Ende, keine Schleife über „Kampagne“. (v0.98.1)
- UX-Pass U3 eine Diagnose an einem Ort (keine Leer-Meldung auf der Karte, kein Rat-Kasten im Turm-Panel, „Ursache zeigen ›“), U4 Wellen-Vorschau als eine Zeile („✓ hält“ / „✗ Bolzen fehlen · −3 ♥“), klappt bei ✗ einmal auf; Bau-Vorschlag nur auf Leicht. (v0.98.0)
- UX-Pass U10 Hauptmenü ohne Doppelung (ein Hauptknopf, Schwierigkeit nur in der Kampagne, Anleitung in den Einstellungen), U11 leere Zeilen weg (Rekord, Kommandant). (v0.97.0)
- UX-Pass U1 Kopfleiste schlank (ohne Titel, Version, FP; Erschwernisse im Ziel-Knopf), U2 Pause + ein Tempo-Knopf, U12 Tutorial ohne Echo-Toast. (v0.96.0)
- SLC-004 Feedback-Knopf (Grundform), SLC-005 Endlos-Wellennummer, SLC-006 Kartenansicht nach dem Ende, SLC-007 Bildschirm-Prüfung, SLC-008 App-Speicher, SLC-010 Store-Paket (Entwurf). (v0.95.0, Codex, #91)
- SLC-011 Erschwernisse sauber: eigener Begriff, Icon-Chips, Kopfleisten-Knopf mit aktiven Regeln. (v0.94.0, Codex, #90)
- Englisch Schritt 9: Endfenster (ohne Box „Durchbruch“), Bilanz, Boss-Karte. (v0.89.3, v0.90.0)
- SL-043 Hauptmenü: Titel auf ruhiger Fläche, Schaubild rechts der Knöpfe. (v0.89.4)
- SL-042 Teil Vorschau: Feuerkraft-Schritt vor dem Nachschub-Rat, wenn er laut Probelauf mehr Leben rettet. (v0.87.0)
- Englisch Schritt 6: Panels (Turm, Depot, HQ, Fabrik, Labor, Wartungshalle, Signalturm) mit Ausbau-Karten. (v0.86.0)
- Englisch Schritt 5: Fenster „Forschung“ (Baum, Detail, Gründe, Meldungen). (v0.85.0)
- Art-Befunde Grenz-Chip (Bau-Karte) und Kopf „Kommandant“ (TP genau einmal). (v0.84.3)
- QA-Befund Bauleiste ab Karte 2: nur baubare Karten, eine Reihe bis 6 Bauten, Punkt auf neu erforschten Bauten. (v0.84.2)
- SLC-002 Herausforderungen vor dem Start: Auswahl in der Kartenwahl nach dem ersten Stern, Faktor in der Kopfleiste. (v0.83.0, Codex, #89)
- SLC-001 Modifikatoren in der Simulation: sechs optionale Regeln ab Welle 1, Punktefaktor, Migration v20. (v0.81.0, Codex, #88)
- QA-Befund Niederlage-Rat: Endfenster nimmt den Rat der Warnung („Baue das HQ aus“) und markiert den Knoten. (v0.78.16)
- Art-Befund Forschung: jede Zahl einmal, Knoten gleich gebaut, Linien durchgezogen. (v0.78.15)
- Art-Befund Fabrik-Panel: Rezept als Bild-Zeile mit Balken, Rate einmal, Details hinter einem Knopf. (v0.78.14)
- QA-Befund Niederlage Feuerkraft: Rat und freies Gold einmal in der Box, kein doppelter Tipp, „Besiegt von“ nur bei mehreren Turmarten. (v0.78.7)
- Art-Befund Depot-Panel: Depot und HQ mit Auslastungs-Balken und Ausbau-Karte im Turm-Stil. (v0.78.6)
- QA-Befund Bauphase: Bilanz startet als Kopfzeile, Rat nur in der Vorschau, Tempo-Hinweis einmal je Spieler. (v0.78.5)
- QA-Befund Kupferschlucht W8: Prognose nennt die Leben, die bleiben, rot ab höchstens 2. (v0.78.4)
- Art-Befund Front bricht: ein rotes Zeichen je leerem Turm, kein Reichweiten-Ring, roter Pfad höchstens 0,25. (v0.78.3)
- QA-Befund Kommandant: Kosten eines Talents nur einmal neben dem Namen, Kreis zeigt nur den Zustand. (v0.78.2)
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
