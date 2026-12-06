# Politur-Liste (Phase 3)

Kurswechsel des Gesellschafters (2026-12-03, 21:30): **Breite vor Politur.** Politur-Befunde von QA und Art warten hier auf Phase 3.
Eine Zeile je Befund (verwandte Befunde in einer Zeile). Volltexte mit Messwerten: Git-Historie dieser Datei (Stand v0.211.2) und von `FEEDBACK.md`.
Halbiert am 06.12. (Ernte, CEO): nach Wirkung für den Spieler sortiert (oben = größte Wirkung). Format: `- [ ] (Quelle, Datum) Befund – Vorschlag`

## Offen

### 1. Neuling versteht nicht (Erstspieler)
- [ ] (QA-Spaß, 07.12.) **„Gebaut: Armbrust“ liest niemand** (Blick ist unten am Turm). – Meldung weglassen; das Gebäude auf der Karte ist Bestätigung genug.
- [ ] (CEO, 03.12.) **Fachwörter ohne Erklärung:** „FP“, „TP“, „Countdown steht“, „Feuerkraft“, „Nachschub“. – Beim ersten Auftreten ausschreiben oder ein Halbsatz.
- [ ] (QA, 06.12.) **Telegramm-Warnung nennt den Preis des Gegenmittels nicht** (Rostfluss Gastkarte W5: Mörser braucht Erz + Kohle am anderen Ufer, ≈ 400 Gold). Die Werkmeister-Notiz nennt W7 und W10, nicht W4 (Läufer ×1,3, kostet 3 von 10 ♥). – „Mörser braucht Granaten (Erz + Kohle, ≈ 400 Gold) · spare ab Welle 2“.
- [ ] (CEO, 03.12.) **Rat ohne Ort:** „HQ überlastet · HQ ausbauen“ und „Kurz leer: rufe, wenn die Türme voll sind“ sagen nicht, wo man tippt. – Tipp auf den Rat wählt das HQ bzw. zeigt die leeren Türme.
- [ ] (QA, 03.12.) **Vorschau und Niederlage nennen verschiedene Ursachen** (Kohlental W10: „Zu wenig Bolzen“ / „zu wenig Feuerkraft“). Für den Gold-Plan gelöst (v0.213.0). – Rest: eine Funktion „Was fehlt?“ für beide.
- [ ] (QA/CEO, 03.–04.12.) **Tutorial:** Schritt 1/10 rückt nicht weiter, wenn man schon baut; nach „Überspringen“ keine Aufgabe; Welle 1 dauert 60 s ohne Aufgabe; rotes ⚠ in Welle 1 ohne Erklärung; Labor-Lernkarte kommt vor dem Bedarf (W2 statt ≈ W9). – Je Punkt der Vorschlag in der Git-Historie.
- [ ] (Art H4, 06.12.) **Tutorial-Rest:** am Ende einmal alle Lampen blinken; Lernkarten mit Ort nutzen den Sucher; Karte höchstens 330 × 190 px.
- [ ] (QA, 04.–05.12.) **Lernkarten versprechen, was noch fehlt:** „Neu: Saboteur“ zeigt ohne Verbindung keinen violetten Ring; Vorposten-Zeile nennt die Zielwahl „Netz“ nicht; Frostsee-Tipp nennt „dunkelgrüne Felder“ (dort Kiefern mit Schnee); Nordlager-Wald-Tipp ohne Trennzeichen. – Text nach Lage und Biom.
- [ ] (QA, 04.12.) **Sperr-Meldung ohne Urteil** („Umweg +1 Depot · Depot 35 % → 43 %“, kein Depot wird frei). – Urteil in einem Satz: „lohnt nicht: kein Depot wird frei“.
- [ ] (QA, 06.12.) **★-Frage (Frostsee W8):** zwei Zahlen für „ohne ★“ (2 ♥ bis W9 und Prognose 3 von 17 ♥); nach „★ geben“ fehlt die Bestätigung in ♥; der Knopf steht auch an der Schmelze ohne Wirkung. – Nach dem Ja zur Probe mit Art K1/K2 lösen.

### 2. HUD deckt Karte und Knöpfe
- [ ] (CEO/Gesellschafter, 03.12.) **U9 Karte frei:** Pfade, Tore und Front-Namen liegen unter Bauleiste oder Wellen-Vorschau (Eisenkessel Süd-Front W4/W10/W18, Eisgang-Tor, Polarnacht Brücke, Nordlager Waldfeld und Luftweg-Knick; QA 07.12.: Frostsee W15 nach Laden – Boss-Zug und Käfer laufen unter Gold, Leben und Zielleiste, Zahlen schwer lesbar). – Start-Kamera passt die Karte in die freie Fläche; Namen wie Tor-Schilder an den sichtbaren Rand. Test: kein Pfad-Feld unter HUD.
- [ ] (CEO, 05.12.) **Unterkante voll** (Eisgang W12: Warnband, Kartenschild, Vorschau und Rufknopf in 120 px); Boss-Leiste deckt Gebäude (Eisenkessel W15). – Kartenschilder nie über der Bauleiste; Boss-Leiste halbtransparent.
- [ ] (QA, 04.12.) **Leiste „3 enemies left · Show the lead enemy ›“ deckt den Knopf „Lab“** (Bergpass, 6 Bau-Knöpfe). – Leiste über die Bauleiste heben.
- [ ] (QA, 04.–05.12.) **Knöpfe und Texte verdeckt:** Lernkarte „Neu: Bergpass“ über „Auswahl aufheben“; Geist-Depot-Knopf „✓ Bauen ● 40“ über den Chips; Toast über „Zeigen ›“ (Ausgeschöpft W10); Toast „Erforscht“ auf dem Rand des Forschungsfensters. – Feste Plätze, keine Überlappung mit Tipp-Zielen.
- [ ] (QA, 05.12.) **Forschung: „Zurück zum Spiel“ unten abgeschnitten** (Hafenfestung, 1180 × 820, Inhalt 734 px, Fenster 703 px). – Knopf fest unten im Fenster.
- [ ] (QA, 04.–06.12.) **Schilder auf Gegnern und Gebäuden:** „Front bricht“ auf HQ-Schild und Läufern, „Anmarsch“ über den ersten Gegnern (Zoom 2,2), Rand-Schilder der Stege in der Kartenmitte, „8 Turmplätze“ unter dem Turm-Symbol, rotes Schild „No route to HQ“ unter dem Depot-Panel, Bau-Tipp über „South gate“. – Schilder 0,6 Felder vom Pfad, nie über Panels.
- [ ] (QA, 04.–05.12.) **Kamera zeigt Schwarz:** „Vordersten zeigen“ am Kartenrand (ein Drittel schwarz), Netz-Ansicht links 260 px leer; Art B5.4: höchstens 1,5 Felder über die Plattenkante. – Kamera auf Plattenkante + Rand begrenzen.
- [ ] (QA/Art, 04.12.) **Durchscheinend:** Vorrats-Zahl durch den Wellen-Knopf (Karte 8), Karten-Liste durch die Fußleiste der Kampagne. – Hintergründe deckend `#161b18`.

### 3. Texte und Englisch
- [ ] (QA, 05.12.) **Ein Ding, zwei Namen:** Menü „Kampagne“, Bildschirm „Feldzug“; Englisch „Ice Break“ / „Thaw“ / „The ice has broken“. – Ein Begriff je Ding nach `GLOSSAR.md`.
- [ ] (QA, 04.12.) **Wellen-Vorschau abgeschnitten** („× Munition fe…“, Hafenfestung W10); Seilbahn-Panel „Throughpu…“ (Bergpass, Englisch). – Kürzer oder zweizeilig.
- [ ] (QA, 05.12.) **Forschung:** „Braucht: Fließband oder …“ steht noch, wenn erfüllt; geschlossene Weichen-Seite sagt nur „andere Wahl“. – „✓ Fließband“; die gewählte Seite nennen.
- [ ] (QA, 05.12.) **Lieferung zum Start: nur die Holzkette nennt ihren Wert.** – Jede Lieferung mit Wert („Wert 100 FP“).
- [ ] (QA, 06.12.) **Zahlen ohne Tausender-Punkt** in weiteren Zeilen (Endfenster-Rest). – `int()` aus `i18n.js` überall, wo Gold steht.

### 4. Ende-Bühne, Feldzug, Endlos
- [ ] (QA, 05.12.) **Ende-Bühne:** Stern „Sieg“ erklärt nur „Sieg“; verfehlte Sterne durchgestrichen in ≈ 10 px auf hellem Bild; Marke „Durchbruch“ schneidet den oberen Fensterrand. – „Karte gewonnen (Normal)“; Beschriftung ohne Durchstrich auf dunklem Grund.
- [ ] (QA, 04.12.) **Endfenster:** „Hergestellt“ zeigt nur 4 Güter (Salz und Säure fehlen); Diagramm-Etiketten „Boss 13“/„Boss 15“ übereinander. – Alle Güter; Etikett weglassen bei < 40 px Abstand.
- [ ] (QA, 03.12.) **Hauptmenü nach einer Niederlage:** großer Knopf „Letzte Partie ansehen“, „Feedback“ zweimal. – Kleine Textzeile; Feedback an einer Stelle.
- [ ] (QA, 05.–06.12.) **Feldzug:** „Sieg: 1.720–2.100 Punkte“ allein rechts unter den Sternen; Lieferpfeil auf dem Namen „Eisenkessel“; Rekord-Zeile in Gold. – Zeile zum Karten-Text; Pfeil vom Namen weg; Rekord grau 13 px.
- [ ] (QA, 06.12.) **Meilensteine:** Icon „Akkord“ ◒ unlesbar; Karten ungleich hoch. – Icon wie die Baubar-Icons; Text kürzer.
- [ ] (QA, 06.12.) **Brücken-Weg setzt nur das erste Depot als Vorschau** (Eisgang W7). – Nach dem Bau die nächste Marke als Vorschau.

### 5. Optik
- [ ] (QA, 06.12.) **Plakette „I · KOHLENTAL“ im Tutorial ≈ 6 px; Holztisch beim Herauszoomen fast schwarz.** – Mindestgröße in Bildschirm-Pixeln.
- [ ] (QA, 06.12.) **Gletscher: Eiszunge bei Start-Zoom fast so dunkel wie Wasser.** – Zunge heller oder Fließbögen kräftiger.
- [ ] (Art B5.2, 06.12.) **Bäume unter dem Sägewerk:** Kronen unter dem Gebäude, keine Stümpfe; leeres Feld (Endlos) zeigt noch Kronen. – Gelände-Cache kennt Sägewerke.
- [ ] (QA, 04.–05.12.) **Gleiches sieht gleich aus:** Wartungshalle ≈ Depot, Seilbahn ≈ Depot (kein Seil), Kettenfarben A und B bei Zoom 0,75–1. – Eigene Zeichen (Gondel, Seil), mehr Abstand in `THEME.chain`.
- [ ] (QA, 04.–05.12.) **Lesbarkeit im Kampf:** Flieger liegen als Block auf den Läufern (Frostsee W8); Sturm in der Bosswelle nur grauer Schleier. – Flieger 0,3 Felder seitlich; Sturm mit Böen-Strichen oder weg.
- [ ] (CEO/Gesellschafter, 03.12.) **U7 Rot sparen; U8 Bauleiste:** mehrere rote Schilder für eine Ursache; türkise Punkte ohne Bedeutung. – Rot nur für „kostet jetzt Leben“, ein Schild je Ursache; Punkt nur für Neues.
- [ ] (QA/Art F, 04.12.) **Effekt-Details:** Leuchtturm-Kegel über den Kartenrand (Clip auf die Welt); Bogenarme schnappen 60 ms, Zündflamme am Flammenwerfer, Säure-Lache, Boss-Auge erlischt zuletzt.

## Erledigt in der Ernte (06.12., v0.211.3)
- [x] Karte ziehen und zoomen wird nie gezeigt (v0.214.0): einmaliger Fingerzeig ab Karte 2 (`src/panhint.js`), endet beim ersten Ziehen oder Zoomen.
- [x] Welle 10 auf Kohlental ist eine Wand (v0.213.0): Die Vorschau rechnet das freie Gold als Ausbauten durch („Dein Gold hält die Welle“, Tap = Turm); das Endfenster nennt denselben Plan.
- [x] „· STOP“ allein in der Zeile; Gastkarte „Mörser oder „Durchschlag““; „1 enemies left“; „1650 Gold“ ohne Punkt; „Lieferung zum Start“ ohne Zurück; „+40 Iron“. Gestrichen als überholt: Kohlehalden (Art B5), Hafen-Wasser (B2/B6), Abendlicht Kap. I (B4), ★ kaum sichtbar (→ Art K1).
- [x] U6 Eine Meldung zur Zeit (v0.212.0): ein Platz unter der Zielleiste, Warteschlange (`src/msgqueue.js`), Taps zuerst, Tipp wartet, Herausforderung ab Partie 2, Tempo-Hinweis nicht bei offener Karte.
