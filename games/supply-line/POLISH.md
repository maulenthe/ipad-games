# Politur-Liste (Phase 3)

Kurswechsel des Gesellschafters (2026-12-03, 21:30): **Breite vor Politur.** Politur-Befunde von QA und Art warten hier auf Phase 3.
Eine Zeile je Befund. Den vollen Text mit Messwerten findest du in der Git-Historie von `FEEDBACK.md` (Stand v0.99.0).
Neues wird sofort nach `STANDARDS.md` §4a gebaut. Diese Liste betrifft nur Altes.

Format: `- [ ] (Quelle, Datum) Befund – Vorschlag`

## Offen

- [ ] (CEO, Erstspieler-Pass 03.12.) **Herausforderungs-Toast direkt nach dem Tutorial** („★ Herausforderung dieser Karte: Höchstens 4 Depots …“, 2 Zeilen in der Kartenmitte, während Welle 2 läuft). Ein Neuling kennt Sterne noch nicht. – In der ersten Partie erst in der Bauphase nach Welle 2 zeigen, eine Zeile, am Platz der Tipps.
- [ ] (CEO, Erstspieler-Pass 03.12.) **Nach Welle 2 stehen drei Hinweise zugleich:** Karte „Neu: Labor und Forschung“, Chip „Welle 2 geschafft“, Toast „Bauphase läuft mit 1× …“. – Tempo-Toast in der ersten Partie weglassen, solange eine Lernkarte offen ist.
- [ ] (CEO, Erstspieler-Pass 03.12.) **Fachwörter ohne Erklärung:** „Rufbonus“ (Toast), „FP“ am Forschungs-Knopf, „Countdown steht“ am Wellen-Knopf, „Feuerkraft“ und „Nachschub“ in der Vorschau. – Beim ersten Auftreten ein Halbsatz („Früh gerufen: +78 Gold“), „FP“ erst zeigen, wenn es Punkte gibt.
- [ ] (CEO, Erstspieler-Pass 03.12.) **Toasts liegen in der Kartenmitte** (y ≈ 490 von 820), z. B. „Gebaut: Sägewerk“ über dem Bauplatz. – Fester Platz oben unter der Kopfleiste (wie U6).
- [ ] (CEO, Erstspieler-Pass 03.12.) **Welle 10 auf Kohlental ist eine Wand für Neulinge** (36 Läufer + 3 Panzerkäfer): 11 Armbrüste ohne Ausbau verlieren dort 16 ♥ in einer Welle. Mit Ausbau „Langer Lauf“/„Durchschlag“ hält die Front. – In der ersten Partie vor Welle 8 die Ankündigung „Panzerkäfer: baue Armbrüste mit „Durchschlag“ aus“ als eigene Lernkarte mit Fingerzeig auf einen Turm.
- [ ] (CEO, Erstspieler-Pass 03.12.) **Vorschau-Rat „HQ überlastet · HQ ausbauen“ und „Kurz leer: rufe, wenn die Türme voll sind“** sagen einem Neuling nicht, wo er tippt und wann die Türme voll sind. – Tipp auf den Rat wählt das HQ bzw. zeigt einen Füllstand „Türme voll in 0:20“.
- [ ] (CEO, Erstspieler-Pass 03.12.) **Abkürzung „TP“** im Siegfenster („+3 TP verteilen ›“) und im Menü ohne Erklärung. – Beim ersten Mal ausschreiben: „+3 Talentpunkte verteilen ›“.
- [ ] (CEO, Erstspieler-Pass 03.12.) **Nach „Überspringen“ in Schritt 1** steht der Neuling ohne Aufgabe vor einer leeren Karte (ein Tipp oben, Wellen-Knopf frei). – Nachfrage „Wirklich ohne Tutorial?“ oder die drei ersten Bauten als Geistbilder zeigen.
- [ ] (CEO, Erstspieler-Pass 03.12.) **Karte ziehen und zoomen wird nie gezeigt.** Auf Kohlental passt alles ins Bild, ab Karte 2 nicht mehr. – Einmaliger Tipp mit Fingerzeig beim ersten Start von Karte 2.

- [ ] (CEO/Gesellschafter, 03.12.) **U6 Eine Meldung zur Zeit:** Tipp, Herausforderungs-Toast und Wellen-Banner stehen gleichzeitig. – Eine Warteschlange, ein fester Platz oben Mitte mit Abstand zur Kopfleiste (Tipp beginnt bei y 66, Kopfleiste endet bei y 68), nie über der Kartenmitte, Auto-Ausblenden. Herausforderung nur melden, wenn sie kippt.
- [ ] (CEO/Gesellschafter, 03.12.) **U7 Rot sparen:** Mehrere rote Warnschilder an Türmen, roter Text und roter Toast für dieselbe Ursache. – Rot nur für „kostet jetzt Leben“. Ein Warnschild je Ursache am Ort (an der schwachen Kette), nicht an jedem Turm.
- [ ] (CEO/Gesellschafter, 03.12.) **U8 Bauleiste:** Türkise Punkte auf Reitern und Gebäuden, Bedeutung unklar. – Punkt nur für wirklich Neues, weg nach dem ersten Antippen. Reiter nur bei mehr als 5 Gebäuden.
- [ ] (CEO/Gesellschafter, 03.12.) **U9 Karte frei:** Auf Eisenkessel liegen der untere Pfad und das untere Tor unter der Bauleiste. – Start-Kamera passt die Karte in die freie Fläche zwischen Kopf- und Bauleiste. Test: kein Pfad-Feld unter einem HUD-Element (alle Karten).
- [ ] (QA, 03.12.) **Vorschau und Niederlage nennen verschiedene Ursachen** (Kohlental W10, Normal): Vorschau „Zu wenig Bolzen“, Endfenster „zu wenig Feuerkraft“. – Eine Funktion „Was fehlt?“ liefert beide Texte; die Vorschau nennt den größten Mangel, nicht den billigsten. Test: gleicher Stand → gleiche Ursache.
- [ ] (QA, 03.12.) **Hauptmenü nach einer Niederlage:** großer Knopf „Letzte Partie ansehen“, „Feedback“ zweimal (Knopf heißt seit v0.101.0 „Nochmal spielen“). – „Letzte Partie ansehen“ als kleine Textzeile, „Feedback“ nur an einer Stelle.
- [ ] (QA, 03.12.) **Aufgeklappte Wellen-Vorschau verdeckt den Namen „Süd-Front“** (Eisenkessel, W4 und W10). Die eingeklappte Zeile ist seit v0.98.0 frei. – Front-Namen wie die Tor-Schilder wegschieben oder mit U9 lösen.
- [ ] (Art, 03.12.) **Kampagne: Rekord-Zeile in Gold** zieht den Blick wie ein Ziel (leere Zeile seit v0.97.0 weg). – Rekord in Grau, 13 px, ohne Schwierigkeit („Rekord: Welle 12 · 17 ♥“); Gold nur für Sterne und den gewählten Rahmen.
- [ ] (QA, 03.12.) **Netz-Ansicht: Der Hinweis „Tippe auf den Punkt zwischen zwei Depots …“ liegt über den Depots** (Messingküste W10, y ≈ 495) und verdeckt Sperr-Punkte, die man antippen soll. – Hinweis am festen Platz oben (mit U6 lösen).
- [ ] (QA, 03.12.) **Tutorial Welle 1: rotes ⚠ an der unteren Armbrust**, während der Tipp sagt „Deine Armbrüste schießen von selbst“. Der Neuling sieht eine Warnung, die kein Tipp erklärt. – In Welle 1 des Tutorials das Warnschild weglassen oder im Tipp in einem Halbsatz erklären (mit U7 lösen).
- [ ] (Art, 03.12.) **Partie-Start: drei Hinweise in drei Stilen** (Tipp, Herausforderungs-Toast auf dem Pfad, Wellen-Vorschau). – Mit Zähler in der Bauleiste entfällt der Toast (Zähler pulsiert einmal golden). Tipp und Vorschau mit gleichem Rahmen und Text links. Mit U6 lösen.
- [x] (QA, 04.12.) **Endfenster: „Zum Hauptmenü“ ist abgeschnitten** („Zum Hauptment“, Kohlental Sieg, Deutsch, 1180 × 820, 5 Knöpfe in einer Reihe). „Karte ansehen“ berührt den Rand. – Knopf-Text kürzen („Hauptmenü“) oder die Knöpfe in 2 Reihen setzen. → behoben in v0.105.1 (Ursache war der lange Knopf „Auf Normal: …“ aus v0.104.0; der Knopf heißt wieder „Weiter: <Karte> ›“, gemessen 182 px je Knopf bei 1180 × 820)
- [ ] (QA, 04.12.) **Tutorial Schritt 1/10: Bauen geht schon, die Karte rückt nicht weiter.** Ich baue Sägewerk, Werkstatt und Armbrust, bevor ich „Los geht’s“ tippe. Die Karte bleibt bei 1/10 und verlangt danach dieselben Bauten. – Bauleiste in Schritt 1 sperren oder erfüllte Bau-Schritte überspringen.
- [ ] (CEO Erstspieler-Pass, 03.12.) **Labor-Lernkarte kommt früh.** Kohlental, erste Partie: Die Lernkarte „Labor“ nach Welle 2 kommt, bevor der Spieler das Labor braucht (erst ab etwa Welle 9 rät die Vorschau zum Ausbau). Seit v0.105.0 führt der Rat „Labor ›“ direkt zum Labor.
- [ ] (QA, 03.12.) **Tutorial Welle 1 dauert 60 s bei 1× ohne Aufgabe.** – Aufgabe in Welle 1 geben oder auf Tempo 2× hinweisen.
