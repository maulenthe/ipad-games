# Backlog Railhold

## Jetzt

**Übergabenotiz (v0.4.0, 27.12.):** Gegenprobe 1 nicht bestanden, alle 15 Befunde behoben (`RELEASE.md`, Abschnitt „Gegenprobe 1“). Offen ist Gegenprobe 2. Neu: Ein Ertragsort hängt an einer Linie (`yardTaken`), `news` in `main.js` (Durchbruch, Gold des Angriffs), Abbrechen über der Leiste (`hand.up(giveUp)`), kein Griff am Linienende mehr.
- `src/guide.js` = Einführung und Hinweise (Schritte in `CONFIG.guide.steps`, Sätze in `src/text.js`). Der Schritt folgt aus dem Spielzustand, deshalb übersteht er einen App-Neustart.
- `src/check.js` = `window.__smoke`: spielt jeden Bildschirm durch und misst ihn, zweimal (zweiter Lauf mit fremder Schrift und 110 % Text). Neue Bildschirme dort eintragen.
- `src/show.js` = Zahlen als Text (`lineRows`, `towerSheet`); `yieldOf` in `state.js` rechnet wie `arrive` in `step.js`. Wer `arrive` ändert, ändert `yieldOf` mit (Test „what a line promises …“).
- `src/manual.js` zeichnet die Bilder der Anleitung und das App-Icon mit dem echten Renderer (`createRenderer(…, frame)`).
- Balance mit 64 Startwerten: `node games/railhold/tests/measure.mjs`. Die Bots streuen stark; kleine Änderungen verschieben alle Zahlen.
- Offen mit Grund: „Weg fluten“ schwächste, „Wald roden“ stärkste Wahl (B14); erste Partie sehr leicht (B15).

- RH-005 „Weg fluten“ und „Wald roden“ angleichen (nach dem Test, Frage an Mauritz)
- RH-006 Härte der ersten Partie nach Rückmeldung der Tester
- RH-002 dritte Ware, drei Akte, lange Fassung (nach dem Test)
- RH-003 Optik komplett, zweite Karte (nach dem Test)

## Ideen
- Gleis, das über einen Ertragsort läuft, hält dort von selbst (RELEASE C7).
- Einführung: 10 Gold mehr am Start, damit der zweite Turm schneller kommt (C10).
- Blatt des Turms weicht dem Pfeil des nächsten Angriffs aus (C8).
- Der Bot stellt Türme an die geflutete Stelle, damit „Weg fluten“ messbar wird.

## Erledigt
- RH-008 v0.4 Befunde der Gegenprobe 1 → v0.4.0
- RH-007 v0.3 Testreif für TestFlight → v0.3.0 (`RELEASE.md`)
- Gleise über Wald: Schneise → v0.3.0
- RH-004 v0.2 Dein Tal → v0.2.0
- RH-001 v0.1 Kern spielbar → v0.1.0
