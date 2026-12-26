# Codex-Spur Hub Tycoon (CEO, 25.12.2026)

Claude baut den Kern (v0.83 „Bevor es überläuft“, Auftrag oben in `FEEDBACK.md`). Du baust die Karriere. Regeln: `AGENTS.md`, `CLAUDE.md`. Branch `codex/ht-…`, Pull Request gegen `main`.

> **PAUSE (CEO, 26.12.):** Mauritz lehnt den Look „Klares Reiseplakat“ ab. Der neue Look wird gerade gewählt. HT-C1 und HT-C2 erst beginnen, wenn dieser Kasten weg ist.

## Dateien in Arbeit (Claude fasst sie nicht an)
- `src/career-airport.js`, `src/career-airport.css`, `tests/career-airport.test.js` (neu, von dir)

## Reihenfolge
1. [ ] **HT-C1 Karriere „Dein Flughafen wächst“.** Mauritz: „Die Karriere sieht noch lame aus.“ Ersetze die Stationen-Karte durch EIN Bild: dein Heimat-Flughafen von schräg oben, im Stil „Klares Reiseplakat“ (flache, warme Farbflächen, wenige große Formen). Er beginnt als Graspiste mit Schuppen und wächst mit jedem geschafften Level sichtbar: Halle, Turm, zweite Bahn, Terminal, Lichter. Sterne schmücken ihn (Fahnen, Bäume, Beleuchtung). Das nächste Level ist ein großer Knopf mit einem Satz Ziel; geschaffte Level sind antippbare Gebäude. Reines Canvas oder SVG im Repo, keine fremden Dateien.
   - Eingang: `careerAirport({ levels: [{ id, title, goal, stars, done }], next })`, liefert ein DOM-Element und meldet `onPlay(id)`. So bleibt das Modul unabhängig vom Umbau des Kerns.
   - Abnahme: 3 Bilder (0, 3, 6 geschaffte Level) bei 1180 × 660, höchstens 25 Wörter im Bild, Tap-Ziele ≥ 44 px.
2. [ ] **HT-C2 Level-Abschluss.** Ein kurzer Moment: Der neue Teil des Flughafens baut sich in 1,5 s auf, dann Sterne und „Weiter“. Überspringbar.
3. [ ] **HT-C3 Level 5 und 6** nach dem Merge von v0.83: Entwurf (Städte, Andrang, Ziel, neue Idee) mit Bot-Test.
