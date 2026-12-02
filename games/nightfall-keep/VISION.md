# Nightfall Keep – Spezifikation

> Festgelegt mit dem Gesellschafter am 2026-11-29. Entwicklungstempo: normal (Fokus des Studios liegt zuerst auf Supply Line).

## Version 1.0

Arbeite die Punkte in dieser Reihenfolge ab. Die Richtung vom 29. November 2026 gilt für die erste v1.0.

1. [x] **Einstieg:** Hauptmenü, Schwierigkeit, Anleitung und Weiterspielen. Starte Steinkrone nach dem Kronland-Tutorial. Öffne vorhandene Partien über „Weiterspielen“.
2. [x] **Freies Bauen:** Platziere, versetze, rüste um und reiße ab. Das Bau-Menü zeigt Wirkung und Kosten.
3. [x] **Festungsbau:** Platziere Mauern, Türme, Wachtore und Feuerfallen. Ein Wachtor verstärkt nahe Truppen. Eine Feuerfalle lässt Gegner passieren und trifft sie im Kreis.
4. [x] **Expansion:** Die Vorschau zeigt Beute, Rohstoffe, Bauplätze, neue Angriffswege und die konkreten Auswirkungen auf Verteidigung und Ertrag. Die Morgenbilanz zeigt den Preis und die Beute der nächsten Eroberung. Vergleiche vor dem Erobern die Wege und Gegner der nächsten Nacht. Die Kamera erfasst anschließend die aktiven Wege. Außerhalb des Blickfelds zeigt ein Pfeil die Richtung und Gegnerzahl.
5. [x] **Nacht:** Die Verteidigung kämpft automatisch. Überspringe sie mit einer fünf Sekunden langen Zusammenfassung. Die Morgenbilanz zeigt Burgzustand, Schäden je Gebäude mit der wichtigsten Angriffsrichtung, Sperren und die Wirkung der Feuerfallen.
6. [x] **Kampagne und Endlos:** Überstehe im Kronland zehn Nächte und den Angriff des Nachtkönigs. Die Kopfleiste in Steinkrone führt zur Kaserne, zum Steinbruch und zum Steinmetz. Baue die Burg vor dem Ende der zehnten Nacht auf Stufe 3 aus. In Endlos zählt jede überstandene Nacht. Ab Nacht 10 steigt der Angriffsdruck pro Nacht um 6,5 Prozentpunkte. Die Kopfleiste zeigt die erwartete Verstärkung. Die Morgenbilanz vergleicht die Burg-LP der letzten sechs Nächte.
7. [x] **Spielzeit und Balance:** Beide Kampagnenkarten bestehen den Bot-Test für 20–30 Minuten. In Kronland nehmen die Angriffsgruppen bis zum Ende zu. Nahe Palisaden oder Steinmauern geben Bogentürmen +115 Reichweite. Im Belastungstest halten Steinmauern und Langbögen gemeinsam mehr Burg-LP als reine Langbögen. Von Nacht 5 bis 8 greift je eine dichte Schildgruppe an. Magiertürme helfen gegen Schildträger. In Steinkrone gewinnt eine Verteidigung, die den Steinbruch erobert und ausbaut. In Kronland gewinnt der Expansionsbot auf „Anspruchsvoll“ mindestens vier von fünf Partien. In Steinkrone erreicht der Steinmetz-Bot Burgstufe 3 in Nacht 9 oder 10. Untätige Reiche verlieren auf beiden Karten früh.
8. [x] **Bilderbuch:** Jeder Ausbaupfad und die Burgstufen in Steinkrone zeigen eigene Bilder. Karte und Auswahl verwenden dasselbe Bild. Die Ausbauwahl zeigt LP und Gold-Ertrag vor und nach dem Kauf. Gebäude und Turmwimpel bleiben auch in der Nacht erkennbar. Baumgruppen lassen die Silhouetten der Gebäude frei. Figuren unterscheiden Soldaten, Ritter und Speerträger. Die Kasernenwahl vergleicht Truppenwerte vor und nach dem Ausbau. Gelände und Eroberungsvorschau nutzen dieselben Bilder für Rohstofffelder. Die Startkamera zeigt die Festung größer. Beide iPad-Formate sind im Browser geprüft.
9. [ ] **iPad-Freigabe:** Mauritz spielt den v1.0-Kandidaten 15 Minuten. Die Simulationstests decken den vollständigen Verlauf beider Kampagnen und Endlos ab.
   - Starte Kronland. Überspringe die erste Nacht. Prüfe die Morgenbilanz.
   - Öffne nach Ostmark das Baumenü. Errichte ein Gebäude frei. Prüfe beim Nachtstart den Blick auf Burg und Angriffswege.
   - Öffne den Kronrat. Vergleiche die Wirkung vor dem ersten Beschluss.
   - Wechsle kurz in eine andere App. Lade das Reich über „Weiterspielen“ und prüfe Gold, Gebäude und Nacht.
   - Prüfe am Ende die Kampagnenwahl für Steinkrone und Endlos. Starte einen neuen Spielstand erst nach der Bestätigung.

## 1. Pitch

**Baue tagsüber eine Festung. Nachts zeigt der Angriff, ob deine Anordnung hält.**
Investiere Gold in Mauern, Türme oder eine Eroberung. Die Wirtschaft bleibt bei Gold und wenigen Rohstoffen.

**Vorbilder:** Thronefall (Kern-Loop, feste Bauplätze, Minimalismus), Kingdom Two Crowns (Expansion ins Unbekannte),
Bloons TD 6 (Upgrade-Pfade), Civilization (Technologie-/Erlassbaum).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | **20–30 Minuten** (kürzere Kampagne mit neu verteilten Bossen), jederzeit pausierbar, Autosave |
| Nacht | Die Verteidigung kämpft automatisch. Du kannst eine fünf Sekunden lange Zusammenfassung wählen. |
| Bauen | Platziere, versetze und baue Gebäude frei im eigenen Gebiet um. Mauern, Tore und Fallen geben der Festung Tiefe. Rohstoffgebäude brauchen ihr Rohstofffeld. |
| Progression | **Upgrade-Bäume im Spiel** (Gebäude-Pfade + Kronrat-Baum innerhalb der Partie) |
| Grafik | **Minimalistisch-flach** |

## 3. Kern-Loop

1. **Tag:** Platziere Gebäude und Mauern frei. Die Wellenvorschau zeigt die nächste Angriffsrichtung.
2. **Expansion:** Prüfe Preis, Ertrag und neue Angriffsrichtungen. Erobere Regionen mit Gold und Truppen.
3. **Nacht:** Sieh der Verteidigung zu oder wähle die fünf Sekunden lange Zusammenfassung.
4. **Morgen:** Prüfe die Bilanz. Plane Reparaturen und den nächsten Ausbau.
5. **Ziel:** Erreiche das Kartenziel und erhalte Sterne. Im Endlos-Modus spielst du bis zum Fall der Burg.

## 4. Gebäude (je 3 Stufen, ab Stufe 2 zwei Pfade)

| Gebäude | Rolle | Pfad A | Pfad B |
|---|---|---|---|
| Haus | Gold pro Morgen | Markt (mehr Gold) | Gilde (Rabatt auf Upgrades) |
| Hof | Nahrung → Truppenunterhalt | Großhof | Vorratslager (Truppen heilen nachts) |
| Bogenturm | Fernkampf | Langbogen (Reichweite) | Ballista (Durchschlag) |
| Magierturm | Flächenschaden | Feuer (Brand) | Frost (Verlangsamung) |
| Palisade → Mauer | Blockieren | Steinmauer (viel LP) | Stachelwall (Schaden bei Kontakt) |
| Kaserne | Truppen (Verteidiger + Eroberung) | Ritter (zäh) | Speerträger (gegen Reiter/Bosse) |

Der Heilige Hain folgt nach der ersten v1.0. Nachts kämpft die Verteidigung automatisch.

## 5. Kronrat (Upgrade-Baum innerhalb der Partie)

Jede überlebte Nacht gibt **1 Kronpunkt**, Bosse geben 3. Drei Äste: **Wirtschaft** (Steuern, Handelsrouten), **Militär**
(Stufe-3-Upgrades, neue Truppen), **Magie** (automatischer Burgsegen, Mana-Regeneration und schneller ladende Feuerfallen). Stimme Punkte und Kosten auf die kürzere Kampagne ab. Ein vollständiger Ast soll möglich sein.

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

Die Kampagne verbindet Karten mit unterschiedlichen Zielen. Endlos nutzt die vorhandene Festung ohne festes Ende.

## 10. Nicht-Ziele

Warenketten, steuerbarer Held, Mikromanagement einzelner Soldaten, Multiplayer.
