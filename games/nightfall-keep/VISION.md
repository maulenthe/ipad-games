# Nightfall Keep – Spezifikation

> Festgelegt mit dem Gesellschafter am 2026-11-29. Entwicklungstempo: normal (Fokus des Studios liegt zuerst auf Supply Line).

## 1. Pitch

**Bei Tag aufbauen, bei Nacht verteidigen – und das Reich Stück für Stück in die Dunkelheit hinein erweitern.**
Jede Münze ist eine Entscheidung: Wirtschaft für morgen, Mauern für heute Nacht oder Truppen, um neues Land zu erobern?

**Vorbilder:** Thronefall (Kern-Loop, feste Bauplätze, Minimalismus), Kingdom Two Crowns (Expansion ins Unbekannte),
Bloons TD 6 (Upgrade-Pfade), Civilization (Technologie-/Erlassbaum).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | **45–90 Minuten** (ein „Reich“ ≈ 30 Nächte), jederzeit pausierbar, Autosave |
| Held | **Kein Held.** Nachts steuerst du **Fähigkeiten** (z. B. Feuerregen), keine Einheit |
| Bauen | **Wachsendes Reich:** feste Bauplätze, die Karte wächst durch Eroberung neuer Gebiete |
| Progression | **Upgrade-Bäume im Spiel** (Gebäude-Pfade + Kronrat-Baum innerhalb der Partie) |
| Grafik | **Minimalistisch-flach** |

## 3. Kern-Loop

1. **Tag** (Zeit steht): Gold auf feste Bauplätze im eigenen Gebiet verteilen – Wirtschaft, Verteidigung, Upgrades.
   **Wellenvorschau** zeigt, aus welchen Richtungen welche Gegner kommen.
2. **Expansion** (am Tag): Angrenzende **Gebiete** (Hexfelder-Regionen der Karte) sind dunkel. Eine Region erobern kostet Gold + Truppen
   (aus der Kaserne) und gibt neue Bauplätze, Rohstoffe (Wald, Steinbruch, Gold-Mine, Heiliger Hain) – aber verlängert die Front.
3. **Nacht** (Action, 1×/2×/3×): Gegner greifen von den Rändern des Reichs an. Türme, Mauern und Truppen kämpfen automatisch.
   Der Spieler setzt **Königsfähigkeiten** mit Abklingzeit ein (Feuerregen auf Zielgebiet, Sammelruf = Truppen-Buff, Leuchtfeuer = Gegner verlangsamen),
   bezahlt mit **Mana** aus Heiligen Hainen.
4. **Morgen:** Einkommen, Reparaturen. Zerstörte Gebäude bleiben Ruinen bis zum Wiederaufbau.
5. **Ziel:** 30 Nächte überleben (Boss in Nacht 10, 20, 30). Niederlage, wenn die Burg fällt.

## 4. Gebäude (feste Bauplätze, je 3 Stufen, ab Stufe 2 zwei Pfade)

| Gebäude | Rolle | Pfad A | Pfad B |
|---|---|---|---|
| Haus | Gold pro Morgen | Markt (mehr Gold) | Gilde (Rabatt auf Upgrades) |
| Hof | Nahrung → Truppenunterhalt | Großhof | Vorratslager (Truppen heilen nachts) |
| Bogenturm | Fernkampf | Langbogen (Reichweite) | Ballista (Durchschlag) |
| Magierturm | Flächenschaden | Feuer (Brand) | Frost (Verlangsamung) |
| Palisade → Mauer | Blockieren | Steinmauer (viel LP) | Stachelwall (Schaden bei Kontakt) |
| Kaserne | Truppen (Verteidiger + Eroberung) | Ritter (zäh) | Speerträger (gegen Reiter/Bosse) |
| Heiliger Hain (nur auf Hain-Feldern) | Mana für Fähigkeiten | Druidenkreis (mehr Mana) | Wächterbaum (verteidigt sich selbst) |

## 5. Kronrat (Upgrade-Baum innerhalb der Partie)

Jede überlebte Nacht gibt **1 Kronpunkt**, Bosse geben 3. Drei Äste: **Wirtschaft** (Steuern, Handelsrouten), **Militär**
(Stufe-3-Upgrades, neue Truppen), **Magie** (neue Königsfähigkeiten, Mana-Regeneration). Ein voller Ast ist bis Nacht 30 möglich,
alle drei nicht → echte Entscheidung.

In den ersten acht Nächten kannst du zwei Beschlüsse je Ast frei kombinieren. Der dritte Beschluss legt die Spezialisierung fest.
Die Handelsburg erhält eine Markthalle, die Militärburg ein Torhaus und die Magieburg eine Sternwarte. Ein gemerkter Stand erlaubt die Rückkehr vor den Beschluss.

## 6. Gegner

Plünderer (Standard), Wölfe (schnell, in Rudeln), Rammböcke (gegen Mauern), Fledermausschwärme (fliegen über Mauern),
Schamanen (heilen), Oger (Elite), Bosse: Nachtkönig (10), Schattenhydra (20), Die Finsternis (30).
Mit jeder eroberten Region wächst die Front → mehr Angriffsrichtungen.

## 7. Bedienung (iPad)

Tap auf Bauplatz → Panel mit Bau-/Upgrade-Optionen. Tap auf dunkle Region → Eroberungs-Panel (Kosten, Belohnung, neue Front).
Nachts: Fähigkeiten-Leiste unten, Fähigkeit wählen → Tap auf Ziel. Drag/Pinch für Kamera. Button „Nacht beginnen“ unten rechts.

## 8. Look & Feel

Flach-minimalistisch: Tag in warmen Grün-/Ockertönen, Nacht in tiefem Blau, Gebäude werfen Lichtkreise.
Unerobertes Land ist dunkel mit Nebelrand. Sound per WebAudio.

## 9. Version 1.0

2 Karten, alle Gebäude mit Pfaden, Kronrat mit 3 Ästen (je ~6 Knoten), 3 Königsfähigkeiten + 3 freischaltbare, alle Gegner + 3 Bosse,
Schwierigkeitsgrade, Statistik-Endscreen, Bot-Balancing (passiv verliert früh, solide gewinnt Normal).

## 10. Nicht-Ziele

Steuerbarer Held, freies Bauen, Mikromanagement einzelner Soldaten, Multiplayer, Meta-Progression zwischen Partien (vorerst).
