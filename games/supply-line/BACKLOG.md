# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Sprint-Ziel (2 Tage, ~16 Sessions):** v0.9 Release-Kandidat laut VISION.md Abschnitt 13.

## Jetzt

> **Stand v0.13.0:** Wartungshalle fertig (SL-014). Karte 3 (SL-015) wartet auf die Rückmeldung des Gesellschafters.
> Nächster Schritt: SL-019 Lieferroute sichtbar machen (aus den Ideen hochgezogen). Danach SL-015, sobald der Gesellschafter gespielt hat.
> Offene Frage: Der solide Bot verliert auf „Eisern“ in Welle 12. Er verliert auch auf „Normal“ 9 Leben in Welle 10–12. Ob ein Mensch „Eisern“ gewinnt, zeigt erst ein Spieltest. Stelle sonst die Werte in `CONFIG.difficulty` nach.
> Hinweis Balancing: Der solide Bot steht vor Welle 38 auf der Kippe. 90 Gold weniger in Welle 31 kosten ihn den Sieg. Prüfe Änderungen am Balancing deshalb immer mit mehreren Varianten.

### SL-019 Lieferroute sichtbar machen
Ziel: Der Spieler sieht, woher ein Turm seine Munition bekommt und wo der Nachschub hängt (Lesbarkeit vor Effekten).
- [ ] Wenn du einen Turm oder eine Fabrik antippst, hebe die Route der letzten Lieferungen über die Depots hervor (dezent, 2 s).
- [ ] Zeige auf der Route das Depot mit Engpass (rot, mit Symbol, nicht nur Farbe).
- [ ] Test für die Routen-Daten (rein, ohne DOM). Kein Einfluss auf die Simulation.

## Später

- SL-015 Karte 3, v1.0-Politur (erst nach Rückmeldung des Gesellschafters zu Karte 1 und 2)

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- **Sieg-Welle mitwachsen lassen:** `waves.victoryWave` mit jedem neuen Turm anheben (Mörser → 20 erledigt in v0.5.0, Flamme → 30, Tesla → 40).
- **Gold-Überschuss im späten Spiel:** erledigt in v0.8.0 – der Bot gibt Restgold für Ausbau aus (`spend: true`). Prüfe in SL-010, ob menschliche Spieler genauso knapp gewinnen.
- **Auto-Ausbau-Hinweis:** Zeige im Netz-Overlay Depots mit Engpass deutlicher – der Bot verlor vor allem durch überlastete Depots und leere Armbrüste.
- **Kette B näher ans HQ:** Kette B braucht 5 Depots bis zu Erz und Kohle (≈ 200 Gold). Prüfen, ob das als Hürde zu hoch ist, sobald der Gesellschafter gespielt hat.
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt

- SL-014 Wartungshalle (statt Reparaturwerkstatt, Regel in VISION §6): Forschung „Wartung“ (Logistik, nach Kette B), 90 Gold, Umkreis 3, nächste Halle zählt, 1 Eisen pro 30 s Welle, Modi Schnellfeuer (+25 % Feuerrate, gleiche Munition pro Minute) und Sparbetrieb (−30 % Munition). Infopanel mit Modus-Wahl, Linien zu gewarteten Türmen, Bauvorschau, Tipp. Bot mit 3 Hallen im Sparbetrieb gewinnt Welle 40 mit 7 statt 3 Leben (Schnellfeuer: 2 Leben) – v0.13.0

- SL-018 Spielgefühl-Pass: Bauvorschau am Finger (Reichweite, Mindestabstand, Netzradius, Ziehen + Loslassen baut, Bauleiste bricht ab, Baumodus mit 2-Finger-Kamera), Labor-Pause, Niederlage-Tipp mit Gegnerart und Konter (`stats.livesBy`), Wellenvorschau je Steg mit Stegnamen auf der Karte, gedämpfter Wellenknopf vor Tutorial-Schritt „wave“. Bots unverändert – v0.12.0

- SL-013 Schwierigkeit Leicht/Normal/Eisern (Werte in `config.js`, Wahl bei „Neue Partie“), Rekord je Karte und Schwierigkeit, Endlos-Modus nach dem Sieg (Wellen 31–40 im Kreis, mehr Gegner, +5 % LP je Welle, Leviathan alle 10 Wellen). Bots: Leicht – passiv verliert in Welle 4 statt 3, nur Armbrüste in Welle 18 statt 15; solider Bot gewinnt ohne Verlust. Eisern – solider Bot verliert in Welle 12. Endlos – solider Bot hält bis Welle 42 (Kohlental) bzw. 46 (Messingküste) – v0.11.0

- SL-012 Karte 2 „Messingküste“: 2 Pfade von 2 Stegen, die sich am HQ vereinen, Wasser (nicht bebaubar), nur 3 Kohlefelder, Lebenspunkte-Anstieg ab Welle 20 (`hpRamp`). Kartenwahl mit Vorschaubild und Rekord je Karte, Tipps mit Orten der Karte, Zielmodus „Erster“ zählt die Reststrecke bis zum Ausgang. Bot `SOLID_M` gewinnt Welle 40 mit 8 Leben (≈ 82 min), `PASSIVE_M` verliert in Welle 3 – v0.10.0

- SL-011 Statistik-Endscreen und Politur-Pass: Statistik mit Kennzahlen, Kills je Turmart, bestem Turm, Ausgaben je Bereich, Gütern, Lebenskurve, Tipp und Rekord; „Karte ansehen“; App-Icon, Startbilder und Startbildschirm im Spielstil; Boss-Tipps korrigiert; Politur-Tests (Texte ↔ Werte, Icons, Startbilder) – v0.9.0

- SL-017 Geführtes Tutorial: 9 Schritte als Daten in `config.js` (Spotlight auf Knopf, dann Feld), Countdown steht bis Welle 1, überspringbar, im Menü neu startbar, Fortschritt im Meta-Speicher. Tipps einmalig, mit ✕ schließbar, im Menü abschaltbar (`src/hints.js`). Warnungen bleiben – v0.8.4

- SL-010 Bot-Balancing, Langlauf-Test (40 Wellen headless ≈ 5 s, Schritt im Mittel < 0,1 ms), Performance-Messung im Browser (Endspiel: Zeichnen ≤ 7,2 ms bei Zoom 1, 1,6 ms herausgezoomt), Gelände in 2 Auflösungen, Entwickler-Anzeige, Gegner-Obergrenze. Solider Bot gewinnt Welle 40 mit 3–4 Leben, passiver verliert in Welle 3 – v0.8.3

- SL-009 Bosse (Dampfkoloss Welle 20, Eiserner Leviathan Welle 40, Brut beim Tod, Bossbalken) und Signalturm (+15 % Reichweite, Forschung Signaltechnik). Bot `SOLID_D` gewinnt Welle 40 mit 6 Leben – v0.8.2

- SL-008 Kette D: Kupfermine, Wickelei, Tesla-Spule (Kettenblitz, Ausbaulinien Kette/Überladung, Betäubung, Puls), Heiler, Labor mit Spulen, Sieg nach Welle 40. Bot `SOLID_D` (mit Ausgabe des Restgolds) gewinnt Welle 40 mit 4 Leben in ca. 80 min, ohne Kette D verliert er in Welle 36. Nachschub-Planung schneller (40-Wellen-Lauf ≈ 4 s statt 10 s) – v0.8.0

- SL-007 Kette C: Ölpumpe, Raffinerie, Flammenwerfer (Kegel, Brand, Ausbaulinien Glut/Druck mit Brandpfütze und Panzerbrecher), Flieger, Schildträger, Labor mit Brandöl, Sieg nach Welle 30. Bot `SOLID_C` gewinnt Welle 30 mit 6 Leben, ohne Kette C verliert er vorher – v0.7.0

- SL-006 Ausbaulinien für Armbrust und Mörser (je 2 × 3 Stufen, Bloons-Regel, Stufe 3 per Forschung „Meisterstufe“), Rauch/Verlangsamung, Haftminen, Mehrfachziele, Durchschlag. Bot mit Ausbau gewinnt Welle 20 gleich gut wie Bot mit mehr Türmen – v0.6.0

- SL-005 Kette B: Erzmine, Zeche, Schmelze (2 Eingänge), Gießerei, Dampfmörser (Fläche, Mindestabstand, Flugzeit), Panzerkäfer (Panzerung 4, 2 Leben), Labor mit Eisen (3 FP), Bauleiste mit Reitern, Sieg nach Welle 20. Bot `SOLID_B` gewinnt Welle 20 knapp, reine Armbrust verliert in Welle 15 – v0.5.0

- Schreibregeln (CEO-Auftrag): `GLOSSAR.md`, alle Spieltexte nach STANDARDS §10 gekürzt – v0.4.2
- Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Look nach ART.md, dezente Animationen, Wellenbanner, Fehlerbehandlung, Backup-Spielstand, Auto-Pause, Abriss-Bestätigung, Fuzz- und Determinismus-Test – v0.4.1
- SL-004 Technologiebaum v1 + Labor: Labor (Bolzen → FP), Baum mit 3 Ästen (Doppelschicht, Depot II/III, Lagerhaus, Munitionseffizienz, Notreserve; Kette B angekündigt), Depot-/HQ-Ausbau – v0.4.0
- SL-003 Lesbarkeit der Logistik: Netz-Ansicht mit Depot-Auslastung, Raten pro Minute, Zielmodi, Nachschub-Priorität, Munitionswarnung – v0.3.0
- SL-002 Wellenrhythmus: Früher rufen mit Bonus, Wellenvorschau, 40-Wellen-Gerüst, Schwarm; Sieg vorläufig nach Welle 15 (`victoryWave`) – v0.2.0
- SL-001 Spielbarer Kern-Loop: Karte Kohlental, Depot-Netz mit Durchsatz, Kette A, Armbrust mit Munition, Wellen 1–10, Sieg/Niederlage, Abriss 70 % – v0.1.0
- SL-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
