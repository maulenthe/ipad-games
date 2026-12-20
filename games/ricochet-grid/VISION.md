# Ricochet Grid – Vision (verbindlich)

Stand 20.12.2026. Quelle: Idee eines Freundes von Mauritz, 20 Antworten von Mauritz (20.12., 03:30). Diese Datei geht vor allen eigenen Ideen des Agenten. Offene Details entscheidet der RG-Lead im Sinn dieser Datei.

## Das Spiel in einem Satz

Du verteidigst einen leuchtenden Kern in der Mitte des Bildschirms mit bis zu sechs Licht-Einheiten, die auf festen Bahnen über das Gitter jagen und am Bildschirmrand abprallen. **Du spielst selbst mit (Gesellschafter, 20.12., M1):** Du zielst jede Einheit vor der Welle, schnippst sie in der Welle auf neue Bahnen und zündest den Kern-Puls. Zwischen den Wellen kaufst, verschmilzt und wirtschaftest du wie in einem Roguelite-Shop.

## Säulen

1. **Die Bahn ist die Waffe – und der Spieler führt sie.** Jede Einheit hat eine eigene Bahn. **Zielen:** In der Werkstatt dreht Ziehen an einer Einheit ihre Bahn (Linie mit den ersten 3 Abprallern), ohne Ausbau. **Schnippen:** In der Welle berührt der Spieler eine Einheit und zieht; die Zeit läuft mit 15 %, Loslassen gibt die neue Richtung und einen kurzen Schub (mehr Tempo, mehr Schaden). Kostet 1 **Fokus** (3 Speicher, lädt über Zeit und Treffer). **Kern-Puls:** Tipp auf den Kern, Schockwelle mit Rückstoß, 20 s Abklingzeit. Der Spieler hat in jeder Sekunde etwas zu tun und versteht es ohne Text.
2. **Bauen wie im Roguelite-Shop.** Nach jeder Welle: kaufen, verschmelzen, neu würfeln, sperren, verkaufen. Jede Partie wird ein anderer Bau.
3. **Wirtschaften lohnt sich.** Licht ist knapp. Wer früh in Wirtschaft steckt, ist später reich, aber jetzt schwach. Diese Spannung trägt jede Welle.
4. **Schön und klar.** Neon-Linien auf dunklem Gitter (siehe `ART.md`). Wenig Text, große Zahlen, jede Wahl zeigt Vorher → Nachher.
5. **Hart, aber fair.** Der erste Sieg braucht mehrere Versuche. Niederlagen sind lesbar: Der Spieler weiß, wo der Kern getroffen wurde.

## Ablauf einer Partie

- 20 Wellen, zusammen 20 bis 25 Minuten. Welle 1 dauert höchstens 25 s (viele schwache Gegner, ab Sekunde 3 ist etwas los), Welle 20 etwa 75 s.
- **Schrittweise freischalten (erste Partie):** Werkstatt 1 nur zielen und starten; Shop ab Welle 2; Module und Level-up-Karten ab Welle 3; Baum ab Welle 5. Wette und Banden ab Partie 2. Kern-Wahl, Gefahr und Archiv nach dem ersten Sieg oder der dritten Partie; bis dahin zeigt der Titel nur „Spielen“. Die erste Partie wartet, bis der Spieler jede Geste einmal selbst gemacht hat.
- **Kaufhilfe:** Jede Shop-Karte zeigt die Rolle der Einheit; in den Wellen 1–5 trägt ein Angebot die Marke „Passt“. Keine Karte hat mehr als 12 Wörter.
- **Größe:** Einheiten 44 px, Läufer-Gegner 28 px Durchmesser (Feld 1200 × 840).
- Welle 10: Boss. Welle 20: Endboss. Nach dem Sieg wahlweise **Endlos** weiter (Rekord je Kern).
- Gegner kommen von allen vier Rändern und laufen zum Kern. Jeder Gegner am Kern kostet Integrität. Integrität 0 = verloren.
- Gefühl: ausgewogen und fesselnd, nie überladen. Wellen 1–5 sind übersichtlich, aber nie leer (der Spieler schnippt ab der ersten Welle), ab Welle 12 dicht, aber immer lesbar. Höchstens etwa 250 Gegner gleichzeitig.
- Tempo-Knopf 1× / 2×, Pause jederzeit, Autosave zwischen den Wellen und beim Verlassen.
- Phasen: **Welle** → (Level-up-Karten, wenn verdient) → **Werkstatt** (Reiter: Shop · Baum · Aufstellung) → Knopf „Welle starten“.

## Einheiten

- Höchstens **6 Plätze**. Zwei gleiche Einheiten gleicher Stufe **verschmelzen** zur nächsten Stufe (I → II → III → IV). Stufe IV schaltet die Spezialwirkung des Typs frei.
- Jeder Typ hat eine feste Bahn-Art und eine eigene Schadens-Art. Ziel für v0.9: **12 Typen**. Richtwerte, Feinheiten setzt die Balance:

| Typ | Bahn | Schaden | Rolle |
|---|---|---|---|
| Läufer | Abpraller: gerade, prallt am Rand ab | Rammen | billig, schnell |
| Spurleger | Abpraller | Lichtwand hinter sich, brennt Gegner | Fläche sperren |
| Splitter | Abpraller | bei jedem Abprall Fächer aus Splittern | Rand-Kontrolle |
| Schütze | langsamer Abpraller | feuert auf den nächsten Gegner | verlässlich |
| Orbiter | Kreis um den Kern | Rammen | letzter Schutz |
| Pulsar | Kreis um den Kern | Schockwelle alle paar Sekunden | Schwärme |
| Pendler | Linie durch die Mitte, hin und her | Rammen mit hohem Tempo | eine Achse halten |
| Lanze | Pendler auf der Diagonale | Strahl nach vorn, durchdringt | Reihen |
| Weber | Achter-Bahn um den Kern | Lichtfaden zwischen sich und Kern schneidet | Nahfeld |
| Jäger | halb frei, lenkt begrenzt zu Gegnern | Rammen | Ausreißer fangen |
| Anker | driftet sehr langsam | Feld, das Gegner bremst | Zeit kaufen |
| Sammler | Abpraller | schwach, sammelt Licht im weiten Umkreis, +Licht | Wirtschaft |

- **Einfluss auf die Bahn kommt über Käufe** (Wahl von Mauritz: alle vier Wege):
  1. **Winkel und Start wählen:** Die Richtung jeder Einheit setzt der Spieler von Anfang an durch Ziehen (M1). Der Baum-Knoten „Leitstand“ gibt je Stufe für 2 Plätze zusätzlich den Startpunkt frei (Reiter „Aufstellung“) und verlängert die Bahn-Vorschau um 2 Abpraller; früher: Startpunkt und Richtung per Ziehen setzt.
  2. **Bahn-Form ändern:** Module wie „Kurve“ (Bahn krümmt sich), „Zielsuche“ (lenkt leicht zu Gegnern), „Enger Orbit“ / „Weiter Orbit“, „Innenring“ (Abpraller prallen zusätzlich an einem Ring um den Kern ab).
  3. **Abprall-Effekte:** bei jedem Abprall Schockwelle, Tempo-Schub, Teilung in zwei kleine Kopien für kurze Zeit, Schadens-Stapel bis zum nächsten Treffer, +1 Licht.
  4. **Banden:** kaufbare Spiegelwände. Der Spieler stellt sie im Reiter „Aufstellung“ ins Feld (drehen in 15°-Schritten). Einheiten prallen daran ab, Gegner laufen darum herum. Höchstens 4.

## Module (Gegenstände)

- Ziel v0.9: **40 oder mehr**. Keine Platz-Grenze. Stufen: gewöhnlich, selten, episch, legendär (späte Wellen bieten höhere Stufen häufiger).
- Jedes Modul hat **einen Vorteil und oft einen Preis** („+25 % Tempo aller Abpraller, −10 % Schaden“). Reine Plus-Module sind klein.
- Schlagworte verbinden Module und Einheiten zu Bauten: *Abprall*, *Spur*, *Orbit*, *Schuss*, *Licht* (Wirtschaft), *Kern*. Der Shop zeigt, wie viele Teile eines Schlagworts der Spieler schon hat. Sets geben Boni bei 2 / 4 / 6 Teilen.

## Wirtschaft (Wunsch von Mauritz: viel, kreativ)

- **Eine Währung: Licht.** Gegner lassen Licht-Splitter fallen. Einheiten sammeln sie beim Überfahren ein (die Bahn zählt also doppelt). Am Ende der Welle zieht der Kern den Rest ein, aber nur zur Hälfte.
- **Zinsen:** nach jeder Welle +1 Licht je 10 gespartes Licht, Deckel 5. Baum und Module heben Satz und Deckel.
- **Anlagen (Module mit Schlagwort *Licht*):** Dynamo (+Licht je 20 Abpraller), Prämie (+Licht für eine Welle ohne Kern-Schaden), Sparbuch (höherer Zins-Deckel), Recycler (Verkauf zum vollen Preis), Hehler (ein Angebot je Shop zum halben Preis, aber Neu-Würfeln kostet mehr), Kredit (sofort 40 Licht, dafür 10 Wellen lang −6), Aktie (kaufen, Wert schwankt je Welle um −20 bis +35 %, jederzeit verkaufen).
- **Wette vor der Welle:** Der Spieler darf die nächste Welle verschärfen („+30 % Gegner“ oder „Elite dabei“) und bekommt dafür +50 % Licht aus dieser Welle. Eine echte Wahl in jeder Werkstatt.
- **Shop:** 4 Angebote (Einheiten und Module gemischt). Neu würfeln kostet steigend, je Welle zurückgesetzt. Ein Angebot sperren. Verkauf bringt 50 %. Preise steigen mit der Welle (Teuerung).
- **Fähigkeitsbaum in der Partie:** drei Äste, je 8 Knoten mit je bis zu 3 Stufen, bezahlt mit Licht, steigende Preise.
  - **Bahn:** Leitstand, Tempo, Banden-Plätze, Abprall-Kraft, Innenring, Sammel-Radius.
  - **Kraft:** Schaden, Feuerrate, Spur-Dauer, Kern-Integrität, Kern-Schild, Verschmelz-Rabatt.
  - **Wirtschaft:** Zins-Satz, Zins-Deckel, Shop-Rabatt, fünftes Angebot, günstiges Würfeln, Nachlese (Rest am Wellen-Ende zu 100 %), Wett-Bonus.
  - Der Baum ist als Baum sichtbar (Pfade, Sperren, Preis, Vorher → Nachher).
- **Level-up:** Eingesammeltes Licht zählt zugleich als Erfahrung. Je Level nach der Welle **1 aus 3 Werte-Karten**, kostenlos. Schnell: ein Tipp.
- Ziel der Balance: Licht ist immer knapper als die Wünsche. Am Ende einer Sieg-Partie bleiben unter 30 Licht übrig.

## Gegner

- Ziel v0.9: **10 Typen** und **2 Bosse**. Jeder Typ fragt eine andere Antwort ab:
  Läufer (schnell, schwach), Brocken (langsam, zäh), Schwarm (viele winzige), Teiler (zerfällt in zwei), Springer (springt über Spuren), Schildträger (Schild nach vorn, von hinten verwundbar – gut für Abpraller), Löscher (löscht Lichtspuren in seinem Umkreis), Störer (bremst Einheiten in der Nähe), Dieb (stiehlt liegendes Licht und flieht), Elite (groß, lässt viel Licht fallen).
- Boss Welle 10: „Rammbock“ – läuft in geraden Stößen von Rand zu Rand, ruft Schwärme. Boss Welle 20: „Gegen-Kern“ – eigener Kern mit eigenen Orbitern, schrumpft die Spielfläche in Stufen.
- Die Vorschau in der Werkstatt zeigt die Gegner-Typen der nächsten Welle als Icons mit Richtung (welcher Rand).

## Kerne, Dauer-Fortschritt, Gefahr

- **6 Kerne** (wie Charaktere): starker Vorteil, klarer Nachteil. Zwei sind frei, vier werden durch Siege und Erfolge frei. Beispiele: *Prisma* (ausgewogen), *Pendel* (nur Pendler und Lanzen im Shop, +60 % Tempo), *Magnet* (doppelter Sammel-Radius, −20 % Schaden), *Bankhaus* (doppelte Zinsen, 4 statt 6 Plätze), *Spiegel* (2 Banden gratis, Orbiter verboten), *Glutkern* (Kern schießt selbst, Integrität halbiert).
- **Dauer-Fortschritt („Archiv“):** Jede Partie bringt Kern-Splitter (mehr für spätere Wellen und höhere Gefahr). Im Archiv kauft der Spieler kleine dauerhafte Boni (höchstens +10 bis +15 % je Wert) und neue Angebote für den Shop. Das Spiel bleibt auch mit vollem Archiv hart.
- **Gefahrstufen 0–5:** Nach dem ersten Sieg mit einem Kern öffnet Stufe 1 usw. Jede Stufe bringt eine Zusatzregel (mehr Elite, teurerer Shop, schnellere Gegner, zweiter Boss …). Das Menü zeigt je Kern die höchste geschaffte Stufe.
- **Schwierigkeit (Wahl von Mauritz: hart):** Gefahr 0 ist für einen neuen Spieler in 3 bis 6 Versuchen schaffbar. Schranken als Bot-Tests: Der passive Bot (kauft nichts) fällt bis Welle 6. Der Zufalls-Bot fällt vor Welle 15. Der gute Bot gewinnt Gefahr 0 knapp (Integrität unter 40 %) und verliert Gefahr 3.

## Bedienung und Format

- iPad im Querformat (1180 × 820 und 1366 × 1024), Touch. In der Welle: Einheit berühren und ziehen (Schnippen), Tipp auf den Kern (Kern-Puls), Tempo, Pause. In der Werkstatt: an einer Einheit ziehen (Zielen), tippen (kaufen, wählen). Fang-Feld um eine Einheit ≥ 60 px. Tap-Ziele ≥ 44 px.
- Geführte erste Partie: je ein kurzer Satz und ein Ring, der die Geste zeigt, direkt am Objekt – Zielen, Welle starten, Schnippen, Kern-Puls, Shop, Module, Baum. Das Spiel wartet auf die Geste.
- Deutsch. Kein Audio. Keine Namen oder Figuren aus fremden Werken.

## Technik (zusätzlich zu `CLAUDE.md`)

- Deterministische Sim in `src/sim/` mit festem Zeitschritt (60 Hz), Zufall nur über `engine/rng.js`. Alles über `applyAction`. Render interpoliert zwischen Sim-Schritten.
- Viele Objekte: feste Pools (keine Allokation je Frame), Raum-Gitter für Treffer, Spuren als Ring-Puffer.
- Grafik nur live gezeichnet (Canvas 2D). Kein `shadowBlur` und kein `ctx.filter` in der Schleife; Glühen über vorgerenderte Sprites und `globalCompositeOperation = 'lighter'` (siehe `ART.md`).
- Ziel 60 FPS auf dem iPad bei 250 Gegnern, 6 Einheiten und vollen Spuren. Messung mit Playwright im Bericht.
- Engine (Loop, Input, Save, RNG) als Kopie aus `games/nightfall-keep/src/engine/` beginnen und anpassen.

## Versionen

- v0.1 Kern-Schleife spielbar (Kern, 3 Einheiten, 3 Gegner, Wellen, Shop einfach).
- v0.3 alle Bahn-Arten, Verschmelzen, 20 Wellen, Boss 10.
- v0.5 Baum, Wirtschaft komplett, Aufstellung und Banden, 8 Einheiten, 25 Module.
- v0.7 12 Einheiten, 40 Module, 10 Gegner, Endboss, Kerne, Archiv, Gefahrstufen.
- **v0.9** Politur: Optik und Spielgefühl nach `ART.md`, geführte erste Partie, Balance-Schranken grün, 60 FPS, keine bekannten Fehler.
