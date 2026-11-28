# Nightfall Keep – Vision

**Pitch:** Bei Tag baust du dein kleines Königreich auf, bei Nacht verteidigst du es gegen Wellen aus der Dunkelheit.
Jede Münze ist eine Entscheidung: Wirtschaft für morgen oder Mauern für heute Nacht?

**Vorbilder:** Thronefall (Kern-Loop, feste Bauplätze, Minimalismus), Kingdom Two Crowns (Tag/Nacht-Spannung),
Bloons TD 6 (Upgrade-Pfade), Roguelite-Metaprogression (Freischaltungen zwischen Runs).

## Kern-Loop

1. **Tag (Planung, Zeit pausiert):** Gold auf **feste Bauplätze** verteilen – Wirtschaft (Häuser, Höfe, Minen),
   Verteidigung (Türme, Mauern, Kaserne) oder Upgrades. Die **Wellenvorschau** zeigt, aus welchen Richtungen
   und mit welchen Gegnertypen die nächste Nacht kommt.
2. **Nacht (Action):** Gegner greifen an. Der **Held** wird per Tap bewegt, kämpft automatisch und kann eine
   Fähigkeit auslösen. Gebäude können beschädigt oder zerstört werden.
3. **Morgen:** Einkommen aus Wirtschaftsgebäuden, Reparaturen, nächster Tag.
4. **Run-Ende:** Nach Überleben aller Nächte (Sieg) oder Fall der Burg (Niederlage) gibt es **Kronen**
   für dauerhafte Freischaltungen.

## Design-Säulen

1. **Jede Münze ist eine Entscheidung.** Wirtschaft vs. Verteidigung, breit vs. tief ausbauen.
2. **Lesbar auf einen Blick.** Feste Bauplätze, klare Silhouetten, Reichweiten sichtbar, Wellenvorschau.
3. **Spannung in der Nacht, Ruhe am Tag.** Planen ohne Zeitdruck, dann zuschauen, ob der Plan hält – und eingreifen.
4. **Spürbare Progression.** Im Run (Upgrade-Pfade) und zwischen Runs (Kronen-Baum, neue Karten, Mutatoren).

## Steuerung (iPad)

- Tap auf Bauplatz → Bau-/Upgrade-Menü als großes Panel. Tap auf Boden in der Nacht → Held läuft dorthin.
- Drag = Kamera verschieben, Pinch = Zoom. Button „Nacht beginnen“ unten rechts.

## Progression

- **Im Run:** Jedes Gebäude hat 3 Stufen; ab Stufe 2 Wahl zwischen zwei Pfaden (z. B. Bogenturm → Langbogen *oder* Ballista).
- **Meta (dauerhaft):** Kronen → Freischaltbaum (neue Gebäude, Helden, Start-Boni), neue Karten, **Mutatoren**
  (freiwillige Schwierigkeitsmodifikatoren für mehr Kronen, wie Thronefalls Waffen/Mutatoren).

## Version 1.0 („fertig“)

3 Karten, 8 Gebäudetypen mit Upgrade-Pfaden, 6 Gegnertypen inkl. Boss, 2 Helden, Kronen-Baum mit ~20 Knoten,
6 Mutatoren, Statistiken, Sound, saubere Balance (Run dauert 15–25 Minuten).

## Nicht-Ziele

Kein freies Bauen auf beliebigen Feldern, kein Mikromanagement einzelner Soldaten, keine Echtzeit-Wirtschaft am Tag,
kein Multiplayer.

## Look & Feel

Minimalistische 2D-Draufsicht, flache Formen, warme Farben am Tag, tiefes Blau mit Lichtkegeln in der Nacht.
Alles mit Canvas gezeichnet, Sound per WebAudio-Synthese.
