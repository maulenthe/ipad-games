# Politur-Liste (Phase 3)

Kurswechsel des Gesellschafters (2026-12-03, 21:30): **Breite vor Politur.** Politur-Befunde von QA und Art warten hier auf Phase 3.
Eine Zeile je Befund (verwandte Befunde in einer Zeile). Volltexte mit Messwerten: Git-Historie dieser Datei (Stand v0.211.2) und von `FEEDBACK.md`.
Halbiert am 06.12. (Ernte, CEO): nach Wirkung für den Spieler sortiert (oben = größte Wirkung). Format: `- [ ] (Quelle, Datum) Befund – Vorschlag`

## Offen

### 4. Ende-Bühne, Feldzug, Endlos
- [ ] (QA, 07.12.) **Sieg-Fenster zeigt eine alte Warnung:** „★ Leben-Stern in Gefahr: Du darfst noch 2 ♥ verlieren.“ steht über „Sieg!“ (Kohlental Normal W14, 17 ♥). – Warnungen beim Ende der Partie löschen.

### 5. Optik
- [ ] (Art, 07.12.) **Front-Namen „Nordfront“/„Südfront“ in der Endlos-Übersicht ≈ 9 px** (Eisenkessel W25, Start-Ansicht), weiß ohne Schild, kleiner als jede andere Schrift. – Mindestens 11 px in Bildschirm-Pixeln wie die Tor-Schilder, oder unter 26 px je Feld ausblenden (ART N). (Die Winkel-Zeile vom 07.12. ist jetzt Auftrag ART N in `FEEDBACK.md`.)
- [ ] (QA, 07.12.) **Pop „+2 ♥“ liegt auf dem Text „Stufe I“** beim Turm-Ausbau (Kohlental W12, v0.222.1); dazu oben die Meldung „Ausgebaut: …“ – dreimal dieselbe Antwort. – Kommt ein Pop, Stufen-Text weglassen oder Pop eine Zeile höher.
- [ ] (QA, 06.12.) **Plakette „I · KOHLENTAL“ im Tutorial ≈ 6 px; Holztisch beim Herauszoomen fast schwarz.** – Mindestgröße in Bildschirm-Pixeln.
- [ ] (QA, 06.12.) **Gletscher: Eiszunge bei Start-Zoom fast so dunkel wie Wasser.** – Zunge heller oder Fließbögen kräftiger.
- [ ] (Art B5.2, 06.12.) **Bäume unter dem Sägewerk:** Kronen unter dem Gebäude, keine Stümpfe; leeres Feld (Endlos) zeigt noch Kronen. – Gelände-Cache kennt Sägewerke.
- [ ] (QA, 04.–05.12.) **Gleiches sieht gleich aus:** Wartungshalle ≈ Depot, Seilbahn ≈ Depot (kein Seil), Kettenfarben A und B bei Zoom 0,75–1. – Eigene Zeichen (Gondel, Seil), mehr Abstand in `THEME.chain`.
- [ ] (QA, 04.–05.12.) **Lesbarkeit im Kampf:** Flieger liegen als Block auf den Läufern (Frostsee W8); Sturm in der Bosswelle nur grauer Schleier. – Flieger 0,3 Felder seitlich; Sturm mit Böen-Strichen oder weg.
- [ ] (CEO/Gesellschafter, 03.12.) **U7 Rot sparen; U8 Bauleiste:** mehrere rote Schilder für eine Ursache; türkise Punkte ohne Bedeutung. – Rot nur für „kostet jetzt Leben“, ein Schild je Ursache; Punkt nur für Neues.
- [ ] (QA/Art F, 04.12.) **Effekt-Details:** Leuchtturm-Kegel über den Kartenrand (Clip auf die Welt); Bogenarme schnappen 60 ms, Zündflamme am Flammenwerfer, Säure-Lache, Boss-Auge erlischt zuletzt.

## Erledigt in der Ernte (06.12., v0.211.3)
- [x] POLISH 4 (v0.222.4): Weg zurück setzt nach jedem Depot die nächste Marke (`nextGapDepot` in `main.js`, Prüfung `tests/shot-thaw-chain.mjs`: Eisgang W8, 7 Depots mit 7 × ✓); Meilensteine mit Canvas-Icons (`art` in `CONFIG.milestones.pool`) und gleich hohen Karten (`tests/shot-milestone.mjs`).
- [x] Tutorial-Rest Art H4 (v0.222.3): Lampen blinken nach Schritt 10 (`finale` in `ui.js`), Lernkarte zeigt mit dem Sucher auf den neuen Bau-Knopf (`pointLearn`, Prüfbild `tests/shot-learn-spot.mjs`), Karte ≤ 330 × 190 px (Prüfung `tests/coach-size.mjs`, Deutsch und Englisch).
- [x] Labor-Lernkarte nach Welle 5 statt 2 (v0.222.2): Karten W3 Veteranen, W4 Ausbau, W5 Labor, W6 Verbund; Kohlental `hpRamp` 1,15 → 1,14 hält `LAB_K` bei 20 ♥ (Messung `BALANCE.md`).
- [x] Vorschau und Niederlage nennen dieselbe Ursache (v0.222.1): eine Regel `ammoIsCause` in `sim/breach.js` für Endfenster und Vorschau (`forecastAmmoCause`); wenig Leerlauf heißt „✗ Türme zu schwach · Bolzen: nur 10 % der Zeit leer“.
- [x] Gold-Plan nur auf Leicht, sonst „Dein Gold kann …“; jeder Bau zeigt „+N ♥“ (v0.222.0, CEO-Befund 07.12.).
- [x] Werkmeister-Notiz mit der eigenen teuersten Welle (v0.221.3): „Dich kostete Welle 4 am meisten: −3 ♥“ im Telegramm (`worstWave` in `sim/daily.js`, `ownWorstText`).
- [x] ★-Frage fertig (v0.221.2): eine Zahl für „ohne ★“ (die Prognose), die ★-Zeile nennt nur, was ★ rettet („★ rettet bis Welle 9: +14 ♥“), die Bestätigung nennt die ♥, kein ★ an der Schmelze (`steerOf` ohne geteilte Güter = null).
- [x] Lieferzug hält vor dem Kartennamen (v0.221.2, `trainEnd` in `campaignview.js`, wie der Pfeil `arrowGap`).
- [x] Zahl und Einheit (%, ♥, s) brechen in Meldungen nie auseinander (v0.221.2, `keepUnits` in `ui.js`).
- [x] Hauptmenü, Kampagne, Ende-Bühne (v0.219.2): „Letzte Partie“ als kleine Zeile unter dem Hauptknopf (`titleLastLine`), Feedback nicht mehr in den Einstellungen; Punkte-Zeile unter dem Kartentext, Rekord grau 13 px; Chips „Lieferung“/„Erschwernisse“ zweizeilig statt abgeschnitten (Prüfung `CHIPS=1 tests/shot-campaign.mjs`); Lieferpfeil von unten vor dem Namen (`arrowGap`); Durchbruch-Schild wartet, solange ein Fenster offen ist.
- [x] Ende-Bühne und Endfenster (v0.219.1): Stern-Beschriftung auf dunklem Schild ohne Durchstrich, „Karte gewonnen (Normal)“, „Hergestellt“ bis 8 Güter (`CONFIG.stats.goodsMax`), Diagramm-Etiketten ohne Überlappung (`chartLabelGap`).
- [x] Fachwörter, Telegramm-Grad, Endfenster-Zählung (v0.219.0): „Türme zu schwach“ statt „Feuerkraft fehlt“, „Munition knapp“ statt „Nachschub knapp“, „Talentpunkte“ statt „TP“ außerhalb des Kommandanten; „Karte … · Schwierigkeit Eisern“; Endfenster „Werkmeister: Sieg mit 2 ♥“ / „bis Welle 13“ (`dailyRankText`).
- [x] Schilder auf Gegnern und Gebäuden (v0.218.9): Karten-Etiketten (Vorschläge, Depot-Vorschau, Lücke) als letzte Ebene, weg von Fenstern, HUD und Bildrand (`signfit.js` `fitRect`); Rand-Schilder und Alarm über Gegnern durchsichtig (`.thin`), Alarm auch über dem HQ; „Anmarsch“ und Stege nur bis Welle 2 oder mit Boss. Prüfung `tests/sign-cover.mjs`. Nicht mehr nachzustellen: Bau-Tipp über „South gate“ (`cardRects` mit `toolInfo` seit v0.155).
- [x] Texte und Englisch (v0.218.8): Urteil der kleinen Vorschau zweizeilig statt „Munition fe…“ (`.preview-mini.two`, Prüfung `tests/text-clip.mjs` Hafenfestung W10 und Bergpass W14, Deutsch und Englisch); Seilbahn-Panel ganz; `fill()` setzt den Tausender-Punkt für jede ganze Zahl ab 1000 (`lang-thousands.test.js`); Diagramm-Titel im Bericht übersetzt.
- [x] Durchscheinend (v0.218.7): Wellen-Knopf, „Netz-Ansicht“ (an), „Forschung“ (bereit), Haupt-Knöpfe: Tönung auf `--panel-solid`; Kampagnen-Leiste `#161b18` (Test `hud-solid.test.js`).
- [x] Knöpfe und Texte verdeckt (v0.218.6): neue Prüfung `tests/tap-cover.mjs` (jeder Knopf und Text an 5 Punkten, alle 15 Karten). Gefunden und behoben: „Auswahl aufheben“ auf „Forschung“ (Bergpass, `dodge.js` `cancelFit`: schmal ✕ oder über der Leiste), Start-Meldung auf dem Wellen-Banner (Messingküste W1, `msgqueue.js` `yieldMsg`). Nicht mehr nachzustellen (U6, v0.212.0 und `coversBuildable`): Toast über „Zeigen ›“, Toast „Erforscht“ am Fensterrand, ✓ Bauen über den Chips.
- [x] Unterkante voll (v0.218.5): gemessen Eisgang W12 (1180 × 820): Warnung, Bauleiste, Vorschau und Rufknopf liegen nebeneinander, Tor-Schilder bleiben über `alarm.inset.bottom`. Boss-Leiste halbtransparent (`--boss-bar` 0,66, Schrift mit Schatten), Gebäude darunter sichtbar (Eisenkessel W15).
- [x] Kamera zeigt Schwarz (v0.218.2): `clampCamera` mit `panRange` (höchstens `CONFIG.camera.edgeTiles` Tisch, oben ab der Leiste, unten ab der Bauleiste); Hauptmenü-Fahrt bleibt locker.
- [x] Tagesbefehl ohne Scrollen und Preis in eigener Zeile; Lieferung mit einem Angebot nennt die Karte (v0.218.1, `daily-ui.js` `.tg-btns`, `ui.js` `openSupply`).
- [x] U9 Karte frei (v0.218.0): Start-Ansicht ohne Pfad, Tor oder HQ unter dem HUD (`camera.js` `clearView`, `viewRange`; Prüfung `tests/hud-cover.mjs`, auch `LOAD=1` nach dem Laden). Rest: während einer laufenden Welle nach dem Laden bleiben auf Eisgang 2 Felder unter „Netz-Ansicht“; Namen der Fronten am Rand prüfen.
- [x] Jede Zeile sagt, was es kostet (v0.217.0): Telegramm nennt Kette und Gold des Gegenmittels (`counterPrice`, `priceText`); jede Lieferung mit Wert (`worthText`); Forschung „✓ Fließband“ und gewählte Weiche (`reqView`); Wald-Tipp je Biom mit Doppelpunkt (`forestLook`); Saboteur-Karte ohne leeres Ring-Versprechen; Warnung mit Ziel „Netz“; „Kampagne“ statt „Feldzug“, Englisch „Thaw“.
- [x] Knöpfe bleiben frei (v0.216.1): „Zurück zum Spiel“ klebt unten im Forschungsfenster (`.stick-foot`, Prüfung `tests/shot-tech-foot.mjs`); der laufende Wellen-Knopf bricht in zwei Zeilen um, wenn er die Bauleiste trifft (`dodge.js` `waveMeetsBar`, `ui.js` `stackWave`).
- [x] Erste Partie ohne Stolpern (v0.216.0): kein „Gebaut: …“; „Überspringen“ fragt einmal nach; ⚠ in der Tutorial-Karte erklärt; „wartet auf dich“ statt „Countdown steht“; „FP“ erst mit Punkten; Sperre mit Urteil zuerst. Geprüft und gestrichen als schon gelöst: Rat ohne Ort (Tipp auf den Rat führt seit v0.105 zu HQ, Labor oder Türmen), Tutorial 1/10 bei Vorbau (`settle` überspringt erfüllte Bau-Schritte), Welle 1 ohne Aufgabe (Tempo-Hinweis nach 3 Gegnern).
- [x] Karte ziehen und zoomen wird nie gezeigt (v0.214.0): einmaliger Fingerzeig ab Karte 2 (`src/panhint.js`), endet beim ersten Ziehen oder Zoomen.
- [x] Welle 10 auf Kohlental ist eine Wand (v0.213.0): Die Vorschau rechnet das freie Gold als Ausbauten durch („Dein Gold hält die Welle“, Tap = Turm); das Endfenster nennt denselben Plan.
- [x] „· STOP“ allein in der Zeile; Gastkarte „Mörser oder „Durchschlag““; „1 enemies left“; „1650 Gold“ ohne Punkt; „Lieferung zum Start“ ohne Zurück; „+40 Iron“. Gestrichen als überholt: Kohlehalden (Art B5), Hafen-Wasser (B2/B6), Abendlicht Kap. I (B4), ★ kaum sichtbar (→ Art K1).
- [x] U6 Eine Meldung zur Zeit (v0.212.0): ein Platz unter der Zielleiste, Warteschlange (`src/msgqueue.js`), Taps zuerst, Tipp wartet, Herausforderung ab Partie 2, Tempo-Hinweis nicht bei offener Karte.
