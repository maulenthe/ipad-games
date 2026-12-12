# Studio-Qualitätsstandard

Verbindlich für alle Spiele. Ziel: **durchdacht, stabil, umfangreich und liebevoll gestaltet.**
Der CEO prüft jedes Review gegen diese Datei. Die gestalterischen Details je Spiel stehen in `games/<slug>/ART.md`.

## 1. Definition of Done (für jedes Backlog-Item)

Ein Item ist erst fertig, wenn **alles** erfüllt ist:

- [ ] Alle Akzeptanzkriterien erfüllt, Verhalten passt zur VISION.md.
- [ ] Neue Regeln haben Tests in `tests/`; `npm test` und `npm run smoke` grün.
- [ ] Bei Änderungen an UI oder Grafik: Screenshot angesehen (1180×820; 1366×1024 nur bei Layout-Änderungen): nichts abgeschnitten, nichts überlappt, alles lesbar. Sonst genügt der grüne Smoke-Test.
- [ ] Gestaltung entspricht `ART.md` (Farben nur aus `src/theme.js`, Typografie, Animationen).
- [ ] Jede Spieleraktion hat sichtbares Feedback (≤ 100 ms), jeder Fehler eine verständliche deutsche Meldung.
- [ ] Neue Inhalte sind im Tutorial/in den Tipps berücksichtigt, wenn Spieler sie verstehen müssen.
- [ ] Spielstand-Kompatibilität: Migration + Test, wenn sich der State ändert.
- [ ] CHANGELOG (Spielersprache), BACKLOG, Version gepflegt.

## 2. Stabilität

- **Keine unbehandelten Fehler.** Globale Fehlerbehandlung in `main.js` (`window.onerror`, `unhandledrejection`): Spiel pausieren,
  freundliche Meldung „Etwas ist schiefgelaufen – dein Spielstand ist gesichert“ mit Knopf „Weiterspielen“ / „Letzten Stand laden“.
- **Spielstand robust:** Autosave alle 15 s + bei `visibilitychange`; zusätzlich ein **Backup-Slot** (vorheriger Autosave).
  Lädt der Hauptstand nicht, wird das Backup genommen. Speichern nie während eines halben Simulationsschritts.
- **Invarianten-Tests:** Für jedes Spiel ein **Fuzz-Test**: 2.000 zufällige Aktionen (seeded) auf zufällige Ziele → kein Absturz,
  keine negativen Ressourcen, keine NaN-Werte, State bleibt serialisierbar.
- **Langlauf-Test:** Eine komplette Partie headless simulieren (Bot), Laufzeit < 10 s im Test, keine Fehler.
- **Determinismus:** gleicher Seed + gleiche Aktionen = gleicher Endzustand (Test).

## 3. Performance-Budget (iPad)

- 60 FPS bei voller Endgame-Belastung. Budget: Simulation ≤ 4 ms, Rendering ≤ 8 ms pro Frame.
- Feste Obergrenzen für Entitäten (Gegner, Projektile, Partikel, Güterpunkte) in `config.js`; **Object-Pooling** für Projektile/Partikel.
- Statische Ebenen (Boden, Gitter, Karte) in einen Offscreen-Canvas vorrendern und nur bei Änderung neu zeichnen.
- Kein DOM-Update pro Frame (HUD nur bei Wertänderung), keine Allokationen in heißen Schleifen.
- Optionaler Debug-Overlay (über Menü → „Entwickler“): FPS, Frame-Zeit, Entitäten-Anzahl.

## 4. Bedienung und Lesbarkeit

- Tap-Ziele ≥ 44 px, Abstand zwischen Zielen ≥ 8 px. Kein Hover, keine Tastatur, keine Doppeltipps nötig.
- Schriftgrößen: Fließtext in Panels ≥ 15 px, HUD-Zahlen ≥ 17 px, kleinste Beschriftung 13 px.
- Kontrast Text/Hintergrund ≥ 4.5 : 1. Information nie **nur** über Farbe (zusätzlich Form/Icon/Text).
- Zahlen im deutschen Format (1.250, 3,5 s). Große Zahlen kompakt (12,4 Tsd.).
- Destruktive Aktionen (Abriss, Neues Spiel, Kredit) mit Bestätigung **oder** Rückgängig (5 s).
- Spiel pausiert automatisch, wenn die App in den Hintergrund geht. Safe Areas beachten.
- Jedes Panel schließt per ✕ **und** Tap daneben. Panels überdecken nie die gerade relevante Spielfläche (rechts/unten andocken).

## 4a. Spieler zuerst: Ruhe im Bild (Gesellschafter, 2026-12-03 – gilt vor jeder anderen Gestaltungsregel)

Jedes Element auf dem Bildschirm muss eine dieser drei Fragen des Spielers beantworten. Sonst fliegt es raus oder läuft im Hintergrund.
1. **Tun:** Was kann ich jetzt machen? (bauen, ausbauen, Welle rufen)
2. **Entscheiden:** Was kostet und bringt diese Wahl? (vor dem Tippen, eine Zahl, Vorher → Nachher)
3. **Wissen:** Hält meine Verteidigung? Wo hakt es? Wie weit bin ich?

**Drei Stufen für jede Information:**
- **Immer sichtbar** (nur das, was der Spieler in jeder Sekunde braucht): Gold, Leben, Welle mit Fortschritt, Pause/Tempo, Menü, Bauleiste, Welle-rufen-Knopf mit einer Prognose-Zeile.
- **Auf Antippen** (Panel, „Details“): alle Werte, Raten, Effizienz („je Gold“), Rezepte, Statistik.
- **Im Hintergrund** (das Spiel erledigt es still): Autosave, Logistik-Routing, Vorrang, Zielwahl der Türme, Erinnerungen, die keine Handlung brauchen.

**Bild-Budget in der Partie (1180 × 820):**
- Kopfleiste: höchstens 6 Elemente. Kein Spieltitel, keine Version, keine Abkürzung ohne Icon.
- Höchstens **eine** Meldung zur Zeit (Toast, Tipp oder Lernkarte), immer am selben Platz, nie in der Kartenmitte, verschwindet von selbst.
- Ein Panel zeigt oben höchstens **3 Zeilen** Zustand und **eine** Hauptaktion. Der Rest liegt hinter „Details“.
- **Eine Diagnose, ein Ort:** Eine Funktion berechnet „Was fehlt?“. Sie erscheint an genau einer Stelle (Wellen-Vorschau). Panels zeigen nur ihren eigenen Zustand und den Knopf „Zeigen“.
- **Rot nur für „kostet jetzt Leben“.** Bernstein für „bald knapp“. Alles andere neutral.
- Die Kopf- und Bauleiste verdecken keinen Pfad und kein Baufeld, das gerade wichtig ist (Kamera passt die Karte in die freie Fläche ein).
- Neue Elemente nur, wenn dafür ein altes geht oder hinter „Details“ wandert. **Weglassen vor Hinzufügen.**

**Prüffrage vor jedem Paket:** „Was will der Spieler hier tun, entscheiden, wissen – und zeigt der Bildschirm genau das, einmal, am richtigen Ort?“

## 5. Gestaltung (für alle)

- **Ein Thema pro Spiel** in `src/theme.js`: Farbpalette (max. 8 Farben + Neutraltöne), Schrift-Stack, Linienstärken, Radien, Schatten.
  Keine Farb-Literale außerhalb von `theme.js`.
- **Effekte: dezent.** Weiche Übergänge (ease-out, 150–300 ms), kurzes Aufleuchten bei Treffern, kleine Partikel beim Bauen/Zerstören,
  sanftes Ein-/Ausblenden von Panels. **Kein Screen-Shake, keine fliegenden Schadenszahlen-Fluten**, keine blinkenden Elemente außer Warnungen.
- Einheitliche Icon-Sprache je Spiel (gleiche Strichstärke, gleiche Größe, per Canvas/SVG-Pfad gezeichnet).
- Leerlauf soll lebendig wirken: kleine, ruhige Animationen (Dampf, Lichtflackern, ziehende Wolken), nie ablenkend.
- **Liebe zum Detail:** Gebäude haben Bau-Animation, Upgrades sind sichtbar am Modell, Zustände (wartet, arbeitet, beschädigt) sind am Objekt ablesbar.

## 6. Audio

**Keine Priorität** (Entscheidung des Gesellschafters). Baue kein Audio, solange kein Auftrag es verlangt.

## 7. Einstieg: geführte erste Partie

- Beim allerersten Start: **geführtes Tutorial** (5–10 Schritte) in der ersten Partie – Hervorhebung des Ziels (Spotlight),
  kurzer Text (≤ 2 Sätze), Weiter erst nach der verlangten Aktion. Überspringbar, im Menü neu startbar.
- Danach **Kontext-Tipps** beim ersten Auftreten neuer Mechaniken/Gegner (einmalig, abschaltbar).
- Tutorial-Fortschritt im Meta-Speicher. Tutorial-Schritte sind Daten in `config.js`, nicht hartkodierte Abläufe.

## 8. Umfang (Content-Ziele bis v1.0)

Siehe VISION.md je Spiel. Grundsatz: **Tiefe vor Breite** – jedes neue Element muss eine neue Entscheidung schaffen,
nicht nur eine größere Zahl. Jede Partie soll sich durch Karte/Zufall/Strategie anders anfühlen.

## 9. Politur-Pass (vor v0.9 und v1.0, eigenes Backlog-Item)

Konsistenz aller Texte (Duzen, kurze Sätze), Icon-Vollständigkeit, alle Panels in beiden Formaten, Ladeverhalten ohne Flackern,
Endscreen mit Statistik, App-Icon und Startbildschirm im Stil des Spiels, Performance-Messung im Endgame, Fuzz- und Langlauf-Tests grün.

## 10. Schreibregeln (an ASD-STE100 angelehnt, ca. 80 %)

Gilt für: Regeln, Spezifikationen, Backlog-Items, Aufträge, Berichte, Tutorial- und UI-Texte.
Nicht für: Story-, Flavor- und Stimmungstexte (dort darf die Sprache lebendig sein).

1. **Ein Satz – eine Anweisung.** Anweisungen im Imperativ: „Baue …“, „Prüfe …“.
2. **Kurze Sätze.** Anweisungen ≤ 20 Wörter, Beschreibungen ≤ 25 Wörter. Absätze ≤ 6 Sätze.
3. **Aktiv statt Passiv.** „Der Turm verbraucht 1 Bolzen pro Schuss.“ – nicht „Es wird 1 Bolzen verbraucht.“
4. **Ein Begriff – eine Bedeutung.** Begriffe aus dem Glossar (`games/<slug>/GLOSSAR.md`) immer gleich verwenden. Keine Synonyme.
5. **Konkret statt vage.** Zahlen, Bedingungen und Grenzen nennen („bei < 20 % Munition“), keine Wörter wie „etwas“, „ziemlich“, „ggf.“.
6. **Bedingung vor Handlung.** „Wenn die Sperre aktiv ist, beende die Session.“
7. **Warnungen zuerst.** Sicherheits- oder Datenverlust-Hinweise stehen vor der Handlung, nicht danach.
8. **Listen für Abläufe.** Schritte nummerieren, ein Schritt pro Zeile.
9. **Im Spiel:** Tutorial-Texte ≤ 2 Sätze, ≤ 20 Wörter je Satz, Du-Form, aktive Verben. Buttons = Verb oder Verb + Objekt („Welle starten“).
10. **Keine KI-Spuren** (nach dem Skill „humanizer“ von blader, MIT; gilt auch für Berichte an Mauritz und Story-Texte). Jeder Satz bringt dem Leser etwas Neues. Prüfe vor dem Absenden und streiche:
    - Inszenierung statt Aussage: „nicht X, sondern Y“ ohne echten Gegensatz, Schluss-Satz, der den Punkt wiederholt, Anlauf vor dem Punkt („Die eine Sache:“, „Das Entscheidende:“).
    - Rhythmus nach Regel: Dreier-Aufzählungen ohne Grund, Gedankenstrich als Bindewort in jedem Satz, gleiche Satzanfänge.
    - Aufblähen: „entscheidend“, „wegweisend“, „nahtlos“, „robust“, „spürbar“ ohne Zahl; Werbesprache.
    - Fett als Schmuck: Fett nur für das eine Wort, das der Leser nicht übersehen darf.
    - Chat-Reste: „Gerne!“, „Hier ist …“, „Ich hoffe, das hilft“, Hinweise auf das eigene Dokument („Dieser Bericht zeigt …“).
    - Bekanntes neu erklären: Mauritz kennt das Studio; die Entscheidung steht zuerst.
    Deutsche Anführungszeichen „…“ bleiben.

**Glossar:** Jedes Spiel führt `GLOSSAR.md` mit den festen Begriffen (z. B. Depot, Netz, Durchsatz, Welle, Bauphase).
Neue Begriffe ergänzt der Agent dort, bevor er sie verwendet.
