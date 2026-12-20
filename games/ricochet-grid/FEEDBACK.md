# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

> **Befund von Mauritz (20.12., nach der ersten Partie):** „Ich verstehe nicht, was ich tun soll und was ich kaufen soll. Zu wenig eigener Spielanteil – kann man nicht verteidigen, schießen oder die Bahnen steuern? Optik noch nicht wirklich schön, zu klein, zu leer. Klarer, strukturierter, die Komplexität Stück für Stück. Upgrades brauchen dringend gute Grafik.“ Roadmap: `docs/ROADMAP.md`.

- [ ] [NORMAL] (RG-Lead, 2026-12-20) Rest aus M1: Orbiter und Pulsar stellen beim Zielen nur ihre Lage auf dem Ring ein, nicht den Radius → Backlog RG-018. Gefühl von Zielen und Schnippen am iPad prüfen → RG-015.

## Übernommen

- [x] [SOFORT] (Gesellschafter über CEO, 2026-12-20) **M1 „Ich spiele“ → v0.11.0, als EIN großes Paket.** Passe `VISION.md` an (diese Vorgabe schlägt die alte). Reihenfolge der Teile, jedes mit Test:
  1. **Zielen vor der Welle, für jede Einheit, von Anfang an (ohne Upgrade).** In der Werkstatt liegt jede Einheit sichtbar auf dem Feld. Ziehen an der Einheit dreht ihre Richtung (Abpraller, Pendler, Lanze) bzw. stellt Radius oder Lage ein (Orbiter, Pulsar, Weber); die Bahn erscheint sofort als Linie mit den ersten 3 Abprallern. Tippen auf einen Platz wählt die Einheit. Der Baum-Knoten „Leitstand“ bekommt eine neue Wirkung (z. B. längere Bahn-Vorschau und Start-Punkt frei setzen). Das Feld der Werkstatt darf dafür größer werden: Die Werkstatt-Leiste ist flach, das Feld bleibt die Bühne.
  2. **Schnippen in der Welle.** Eine Einheit berühren und ziehen: Die Zeit läuft mit 15 %, ein Pfeil zeigt die neue Bahn, Loslassen gibt die neue Richtung und einen kurzen Schub mit mehr Schaden. Kostet 1 **Fokus** (3 Speicher, lädt sich durch Treffer und langsam über die Zeit; Anzeige als drei Striche am Kern). Großes Fang-Feld (≥ 60 px um die Einheit), 1:1 am Finger, abbrechbar (Skill `game-feel`). Über `applyAction`, deterministisch.
  3. **Kern-Puls.** Tipp auf den Kern: Schockwelle, die Gegner im Umkreis zurückwirft und schädigt. Abklingzeit etwa 20 s, sichtbar als Ring, der sich füllt.
  4. **Schrittweise freischalten.** Partie 1: nur Einheiten kaufen, Zielen, Schnippen, Kern-Puls. Module ab Welle 3, Baum ab Welle 5 (jeweils mit einem Satz und einem Leuchten am neuen Reiter). Wette und Banden ab Partie 2. Kern-Wahl, Archiv und Gefahr erst nach dem ersten Sieg bzw. der dritten Partie. Der Titel zeigt bis dahin nur „Spielen“. Die geführte erste Partie erklärt Zielen und Schnippen durch Tun: Der Spieler macht jede Geste einmal selbst.
  5. **Kaufhilfe.** Jede Shop-Karte zeigt die Rolle der Einheit als Zeichen (Nahschutz, Fläche, Jäger, Wirtschaft) und in einem kurzen Satz, was sie für den Bau des Spielers ändert. In den Wellen 1–5 trägt genau ein Angebot die Marke „passt jetzt“ (Regel in `src/sim/`, z. B. fehlende Rolle oder Verschmelzen). Keine Karte hat mehr als 12 Wörter.
  6. **Größer und voller.** Einheiten und Gegner etwa 1,6-mal so groß, Spuren breiter und länger, Splitter größer. Welle 1 beginnt mit mehr, schwächeren Gegnern (es ist ab Sekunde 3 etwas los) und dauert höchstens 25 s. Balance-Schranken neu einstellen: Sie gelten jetzt für einen Bot, der zielt und schnippt (passiv fällt früh; guter Bot gewinnt Gefahr 0 in etwa der Hälfte der Partien).
  7. **Warum verloren.** Das Endbild zeigt am Rahmen, wo die Gegner durchkamen (helle Marken je Rand-Abschnitt) und den Typ, der am meisten Schaden machte, mit einem Satz Rat.
  **Abnahme:** Playwright-Touch, 1180 × 820: eine neue Partie bis Welle 5 nur mit Gesten spielen (zielen, schnippen, Kern-Puls, kaufen). Sieh dir 3 Bilder an (Werkstatt beim Zielen, Welle beim Schnippen, Endbild) und prüfe sie gegen `ART.md`. Bericht: Was merkt Mauritz in den ersten 60 Sekunden? → erledigt in v0.11.0 (alle sieben Teile; Rest siehe „Offen“)

- [x] [SOFORT] (Gesellschafter, 2026-12-20) **Ricochet Grid bis v0.9 bauen.** Spezifikation: `VISION.md` (Spiel) und `ART.md` (Design-System), beide verbindlich. Reihenfolge: die Versionen unten in `VISION.md` (v0.1 → v0.3 → v0.5 → v0.7 → v0.9). Jede Version ist spielbar, getestet und gepusht. Wichtig für Mauritz: viele Einheiten und Module, Optik und Spielgefühl, ein wirklich durchgestaltetes Design, viel Wirtschaft, hart. → erledigt in v0.9.0 (v0.6.0 Gegner und Endboss, v0.6.5 43 Module, v0.7.0 Kerne/Gefahr/Archiv/Endlos, v0.8.0 geführte Partie und Modul-Zeichen, v0.9.0 Balance und Bildrate). Offen bleibt die Messung am iPad → Backlog RG-006.
