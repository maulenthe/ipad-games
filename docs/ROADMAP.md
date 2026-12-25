# Produkt-Roadmap (verbindlich)

Stand 20.12.2026, 23:00. Quelle: 16 Antworten von Mauritz (20.12.). Diese Datei sagt, **was** das Studio baut und in welcher Reihenfolge. Der Kurs-Kasten in `STUDIO_REPORT.md` verweist hierher. Der CEO pflegt sie nach jedem Feedback von Mauritz.


## Aktueller Plan (CEO, 25.12.) – gilt vor den Abschnitten darunter

Mauritz will Fortschritt in allen Spielen. Ricochet Grid bleibt der erste Kandidat für den App Store, aber erst, wenn es wirklich Spaß macht.

| Spiel | Großes Update jetzt | Danach |
|---|---|---|
| Ricochet Grid | v0.16 „Du bist der Kern“: Kern bewegen, Waffen und Werte, Farbe je Typ | mehr Einheiten und Gegner, dann App-fertig (iPhone, Englisch, offline) |
| Railhold (neu) | v0.1 „Die erste Linie“: Mini Metro trifft Tower Defense | v0.3 drei Waren und Plünderer, v0.5 gemalte Optik komplett |
| Nightfall Keep | v0.154 „Vom Holzturm zur Festung“: Klarheit, Angriffsseite, Bergfried in 5 Stufen | besondere Angriffe, mehr Karten |
| Hub Tycoon | v0.83 „Bevor es überläuft“: Netz zuerst, rote Ringe, Reiseplakat; Codex baut die Karriere | Level 5 und 6 mit Flughafenbau |
| Supply Line | eingefroren | – |

## Ziel

**Ein Spiel im App Store: Ricochet Grid.** Einmalkauf, keine Werbung, kein Tracking. iPad und iPhone im Querformat. Zeitrahmen: 2 bis 3 Monate. Maßstab: Der Freund von Mauritz spielt freiwillig eine zweite Partie.

| Spiel | Rolle | Budget |
|---|---|---|
| Ricochet Grid (RG) | **Fokus**, wird zuerst marktreif | fast alles |
| Nightfall Keep (NK) | Zweitspiel | erst nach dem iPad-Test von Mauritz (Mauern, Bewegung, Nebel), dann kleine Pakete |
| Supply Line (SL) | **pausiert** | 0 |
| Hub Tycoon (HT) | **pausiert** | 0 |

## Arbeitsweise (Token in sichtbare Schritte)

1. **Kein Stundentakt, keine Dauer-Agenten.** QA, Art, Balance, CSO, CEO-Merge und Gemini bleiben aus.
2. **Schleife:** Mauritz spielt täglich 10–15 Minuten und schreibt Feedback in den CEO-Chat. Der CEO (zugleich Produktmanager) macht daraus 1 bis 3 große Pakete, lässt sie bauen, prüft sie selbst am Bild und meldet einen Link.
3. **Ohne Feedback** baut der CEO das nächste Paket dieser Roadmap. Er verpulvert keine Tokens für Kleinkram.
4. **Ein Paket zählt nur, wenn Mauritz es in 10 Sekunden am Bild oder im Spiel merkt.** Kleinkram wird gesammelt und fährt in einem großen Paket mit.
5. **Sparregeln je Session:** nur die Tests des eigenen Spiels (`node --test "games/<slug>/tests/*.test.js"`); die volle Suite läuft nur in der CI. Höchstens 400 Zeilen Doku lesen. Eine Version je Paket, keine Kette von Patch-Versionen. Kein Bericht über 4 Zeilen.
6. **Prüfung:** Der CEO sieht sich jedes Paket in zwei Bildern an, bevor er Mauritz ruft. Was er nicht geprüft hat, sagt er dazu.

## Priorisierung (CEO, 22.12., nach v0.13)

Bewertet nach Wirkung auf „macht Spaß und fühlt sich fertig an“ je Token. Reihenfolge der nächsten großen Schritte:

| # | Schritt | Warum jetzt | Version |
|---|---|---|---|
| 1 | **M3 Klang und Wucht** | Größter Sprung im Gefühl für wenig Code: Ton, Treffer, Boss-Momente. Ein stilles Spiel wirkt unfertig. | v0.14 |
| 2 | **M4a Lesbarkeit und Kurve** | Ab Welle 10 ist das Feld voller Gegner-Umrisse (Poster-Bild v0.13): weniger, dafür bedeutsamere Gegner; klare Bosse; erster Sieg in 3–6 Versuchen. | v0.15 |
| 3 | **M4b Wiederspielwert** | Kerne mit eigenem Bau, Freischalten über Partien, Gefahrstufen sichtbar – der Grund für „noch eine Runde“. | v0.16 |
| 4 | **M5a App-fertig im Web** | iPhone quer, Englisch, offline (Service Worker), Icon. Alles ohne Mac machbar. | v0.17 |
| 5 | **M5b Xcode-Hülle + TestFlight** | Braucht Mauritz am Mac und das Apple-Konto. | v0.9-Beta |
| 6 | **M6 Store** | Seite, Video, Einreichung. | v1.0 |

Regel: Kommt Feedback von Mauritz, geht es vor. Nightfall Keep bleibt bis zu seinem Test liegen.

## Ricochet Grid – Meilensteine

Befund von Mauritz (20.12.): „Ich verstehe nicht, was ich tun und kaufen soll. Zu wenig eigener Anteil. Noch nicht schön genug, zu klein, zu leer. Upgrades brauchen dringend gute Grafik. Klarer, strukturierter, Komplexität Stück für Stück.“

### M1 „Ich spiele“ – Ziel 23.12. → v0.11
Der Spieler hat in jeder Sekunde etwas zu tun und versteht es ohne Text.
- **Zielen vor der Welle**, für jede Einheit, von Anfang an: ziehen = Richtung, Bahn als Linie mit Abprallern.
- **Schnippen in der Welle:** Einheit berühren und ziehen → Zeitlupe, Pfeil zeigt die neue Bahn, loslassen → neue Richtung und Schub. Kostet Fokus (lädt sich durch Treffer).
- **Kern-Puls:** Tipp auf den Kern = Schockwelle als Notbremse, lange Abklingzeit.
- **Schrittweise freischalten:** Partie 1 nur Einheiten, Zielen, Schnippen. Module ab Welle 3, Baum ab Welle 5. Wette und Banden ab Partie 2. Kerne, Archiv und Gefahr nach dem ersten Sieg.
- **Kaufhilfe:** Jede Karte zeigt ihre Rolle als Zeichen und in einem Satz, was sie für MEINEN Bau ändert. In den ersten Wellen ist ein Angebot als „passt jetzt“ markiert.
- **Größer und voller:** Einheiten und Gegner deutlich größer, breitere Spuren, mehr und schwächere Gegner schon in Welle 1, kürzere erste Wellen.
- **Warum verloren:** Das Endbild zeigt am Rahmen, wo die Gegner durchkamen und welcher Typ.

### M2 „Neon“ – Ziel 28.12. → v0.12
Das Standbild ist ein Poster. Lichtrenner-Stimmung, eigenständig.
- Echtes mehrstufiges Leuchten, Glasboden mit Spiegelung, Gitter mit Tiefe, lange stehende Lichtbänder, Abprall-Blitze am Rahmen, Farbwelt je Kern.
- **Upgrades als Schaustück:** Jede Karte, jedes Modul und jeder Baum-Knoten zeigt seine Wirkung als kleine laufende Vorschau (die Einheit fährt ihre Bahn in der Karte). Der Baum ist ein leuchtender Schaltkreis.
- Titel, Übergänge, Sieg und Niederlage als kleine Inszenierung.

### M3 „Klang und Wucht“ – Ziel Anfang Januar → v0.13
- Erzeugte Synth-Klänge (Web Audio, keine Dateien): Abprall, Treffer, Kauf, Verschmelzen, Welle, Boss. Stumm-Schalter.
- Treffer-Rückmeldung, Boss-Momente, Bildruck, Haptik (in der App-Hülle).

### M4 „Tiefe und Balance“ – Ziel Mitte Januar → v0.14
- Jeder der 6 Kerne trägt einen eigenen Bau. Sets und Module mit klaren Synergien, tote Karten raus.
- Partie 15–20 Minuten. Erster Sieg in 3–6 Versuchen. Bot je Kern als Schranke.
- Spieltest mit 3–5 Freunden, Befunde einarbeiten.

### M5 „App“ – Ziel Ende Januar → v0.9-Beta in TestFlight
- iPhone-Layout quer (kompakter Shop, Kopfleiste, sichere Ränder).
- Xcode-Hülle am Mac von Mauritz (schlanke Web-Ansicht, offline, Haptik, Speicherstand sicher). Claude am Mac legt sie an.
- Englisch, Icon, Startbild, Datenschutz-Angabe („keine Daten“), TestFlight mit Freunden.
- Vorarbeit von Mauritz ab jetzt: Apple-Entwicklerkonto anlegen (dauert 1–2 Tage), Xcode einmal öffnen und Lizenz bestätigen.

### M6 „Start“ – Ziel Februar → v1.0
- Store-Seite (Bilder, kurzes Video, Text Deutsch und Englisch), Preis, Einreichung, Nachbesserung nach Apple-Prüfung.

## Danach
Nightfall Keep als zweites Spiel zur Marktreife, mit der App-Hülle und den Regeln aus Ricochet Grid. Supply Line und Hub Tycoon bewertet Mauritz dann neu.

## Setup
- Am Mac in Claude Code die Anthropic-Plugins `claude-code-setup` (empfiehlt Hooks, Skills, Subagenten für dieses Repo) und `claude-md-management` (hält `CLAUDE.md` schlank) installieren und einmal laufen lassen. Der CEO übernimmt nur geprüfte Vorschläge (`SECURITY.md`).
- Im Repo vorhanden und genutzt: `frontend-design`, `unslop`, `game-feel`, `ui-review`, `ponytail`, `game-session`.
- Geprüft und verworfen (22.12.): Astryx und 21st.dev (React-Bausteine, passen nicht zu Canvas ohne Abhängigkeiten), Hairline (Maus-Effekte, das iPad hat keine Maus). Hallmark (Webseiten-Design) erst für die Store-Seite in M6.
