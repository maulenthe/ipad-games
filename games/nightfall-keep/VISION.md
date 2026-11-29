# Nightfall Keep – Spezifikation

> Festgelegt mit dem Gesellschafter am 2026-11-29. Entwicklungstempo: normal (Fokus des Studios liegt zuerst auf Supply Line).

## Version 1.0

Diese Ziele stammen aus dem Probespiel des Gesellschafters vom 29. November 2026. Sie geben den Stand für die erste v1.0 vor.

- [x] **Hauptmenü:** Neues Spiel, Weiterspielen, Schwierigkeit, Anleitung, Einstellungen. → Erledigt in NK-014.
- [x] **Freies Bauen (Grundsatzänderung):** Die festen Bauplätze entfallen. Gebäude und Mauern frei im eigenen Gebiet platzieren, ohne Raster. Abreißen, Versetzen und Umrüsten möglich. Spielstand-Migration nicht vergessen.
- [ ] **Mehr Wahl, mehrere Wege zum Sieg:** Unterschiedliche Strategien müssen gewinnen können (z. B. Festung, Schützen, Magie). Synergien zwischen Gebäuden belohnen kluge Anordnung.
- [ ] **Nacht als Spektakel, kurz und knackig:** 30–60 Sekunden. Der Spieler sieht seine Planung wirken (Treffer, Feuer, wankende Mauern). Danach eine klare **Bilanz am Morgen**: Was hielt, was fiel, warum. → NK-016: Tempo und Morgenbilanz stehen. Die Nacht ohne aktive Eingriffe folgt.
- [ ] **Expansion verständlich:** Jede Region zeigt vorher Lohn und Preis (z. B. „+2 Bauflächen, Goldmine, +1 Angriffsrichtung“). Eine Eroberung muss sich spürbar lohnen. Die ersten Nächte führen schrittweise ein: erst bauen, dann erweitern, dann Kronrat.
- [x] **Partielänge 20–30 Minuten**. Zehn Nächte und ein Finale mit dem Nachtkönig. Am Ende erhältst du bis zu drei Sterne. → NK-018. Bei 1× dauern die Gefechte im Referenzlauf rund 24 Minuten. Die Bauzeit bestimmst du selbst.
- [ ] **Spürbare Upgrades:** Jedes Upgrade sieht man sofort an Aussehen und Wirkung.
- [ ] **Grafik: Bilderbuch-Märchen.** Handgemalt wirkend, verspielt, kräftige Farben (Canvas, keine Bilddateien). Passe ART.md an. → NK-020: Wiesen, Baumkronen und Trefferfeedback nutzen das neue Zeichenfundament.
- [x] **Balance** per Bot-Simulation für die kürzere Partie. → Mauern und Schützen gewinnen in den NK-018-Referenzläufen. Untätige Reiche verlieren früh.

## 1. Pitch

**Bei Tag aufbauen, bei Nacht verteidigen – und das Reich Stück für Stück in die Dunkelheit hinein erweitern.**
Jede Münze ist eine Entscheidung: Wirtschaft für morgen, Mauern für heute Nacht oder Truppen, um neues Land zu erobern?

**Vorbilder:** Thronefall (Kern-Loop, feste Bauplätze, Minimalismus), Kingdom Two Crowns (Expansion ins Unbekannte),
Bloons TD 6 (Upgrade-Pfade), Civilization (Technologie-/Erlassbaum).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | **20–30 Minuten** (kürzere Kampagne mit neu verteilten Bossen), jederzeit pausierbar, Autosave |
| Held | Du planst tagsüber. Nachts kämpft die Verteidigung automatisch. |
| Bauen | Platziere, versetze und baue Gebäude frei im eigenen Gebiet um. Palisaden fangen Gegner auf Straßen ab. Rohstoffgebäude brauchen ihr Rohstofffeld. |
| Progression | **Upgrade-Bäume im Spiel** (Gebäude-Pfade + Kronrat-Baum innerhalb der Partie) |
| Grafik | **Minimalistisch-flach** |

## 3. Kern-Loop

1. **Tag:** Platziere Gebäude und Mauern frei. Die Wellenvorschau zeigt die nächste Angriffsrichtung.
2. **Expansion:** Prüfe Preis, Ertrag und neue Angriffsrichtungen. Erobere Regionen mit Gold und Truppen.
3. **Nacht:** Sieh zu, wie deine Verteidigung 30–60 Sekunden lang kämpft.
4. **Morgen:** Prüfe die Bilanz. Plane Reparaturen und den nächsten Ausbau.
5. **Ziel:** Überstehe die Kampagne und erhalte eine Sternwertung. Fällt die Burg, endet die Partie.

## 4. Gebäude (je 3 Stufen, ab Stufe 2 zwei Pfade)

| Gebäude | Rolle | Pfad A | Pfad B |
|---|---|---|---|
| Haus | Gold pro Morgen | Markt (mehr Gold) | Gilde (Rabatt auf Upgrades) |
| Hof | Nahrung → Truppenunterhalt | Großhof | Vorratslager (Truppen heilen nachts) |
| Bogenturm | Fernkampf | Langbogen (Reichweite) | Ballista (Durchschlag) |
| Magierturm | Flächenschaden | Feuer (Brand) | Frost (Verlangsamung) |
| Palisade → Mauer | Blockieren | Steinmauer (viel LP) | Stachelwall (Schaden bei Kontakt) |
| Kaserne | Truppen (Verteidiger + Eroberung) | Ritter (zäh) | Speerträger (gegen Reiter/Bosse) |

Die Entwicklung des Heiligen Hains und aktiver Königsfähigkeiten ist zurückgestellt.

## 5. Kronrat (Upgrade-Baum innerhalb der Partie)

Jede überlebte Nacht gibt **1 Kronpunkt**, Bosse geben 3. Drei Äste: **Wirtschaft** (Steuern, Handelsrouten), **Militär**
(Stufe-3-Upgrades, neue Truppen), **Magie** (neue Königsfähigkeiten, Mana-Regeneration). Stimme Punkte und Kosten auf die kürzere Kampagne ab. Ein vollständiger Ast soll möglich sein.

## 6. Gegner

Plünderer (Standard), Wölfe (schnell, in Rudeln), Rammböcke (gegen Mauern), Fledermausschwärme (fliegen über Mauern),
Schamanen (heilen), Oger (Elite), Bosse: Nachtkönig, Schattenhydra und Die Finsternis. Die kürzere Kampagne verteilt sie neu.
Mit jeder eroberten Region wächst die Front → mehr Angriffsrichtungen.

## 7. Bedienung (iPad)

Tippe auf ein Gebäude, um es auszubauen, zu versetzen oder abzureißen. Tippe auf eine Region, um Kosten und Vorteil zu sehen.
Starte die Nacht über den Spielknopf. Ziehen und Aufziehen bewegen die Karte.

## 8. Look & Feel

Bilderbuch-Märchen mit kräftigen Farben und gezeichneten Formen auf Canvas. Nachts zeigen Licht und Bewegung die Verteidigung.

## 9. Weitere Inhalte

Eine zweite Karte folgt nach v1.0.

## 10. Nicht-Ziele

Steuerbarer Held, Mikromanagement einzelner Soldaten, Multiplayer, Meta-Progression zwischen Partien (vorerst).
