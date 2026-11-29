# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Ziel: v1.0** nach der Checkliste in `VISION.md` Abschnitt 0 (Gesellschafter, 2026-11-29). Zielbild: 4–6 Tage.
Baue keine neuen Systeme außerhalb der Checkliste. Jede Version bringt etwas für das **Spielgefühl** und etwas für die **Grafik**.

## Jetzt

> **Stand v0.14.0:** Hauptmenü und Kampagnen-Gerüst fertig (SL-020). Nächster Schritt: SL-021 kurze Kampagnenkarten.
> Das Backlog folgt der v1.0-Checkliste (SL-020 bis SL-029).
> Hinweis Balancing: Prüfe Änderungen am Balancing immer mit mehreren Bot-Varianten (der solide Bot stand vor Welle 38 auf der Kippe).

### SL-021 Kurze Kampagnenkarten (Checkliste 2, 9)
Ziel: Jede Karte dauert 20–30 Minuten und bringt höchstens 1–2 neue Systeme.
- [ ] Wellenzahl je Karte in `CONFIG.maps` (statt global 40). Sieg nach der letzten Welle der Karte. Endlos bleibt nach dem Sieg.
- [ ] Ketten je Karte festlegen (Karte 1: Kette A, Netz, Forschung, Ausbau). Forschung zeigt nur die Knoten der Karte.
- [ ] Bot-Simulation je Karte: passiver Bot verliert früh, solider Bot gewinnt knapp, Spieldauer 20–30 Minuten.
- [ ] Spielstände mit 40 Wellen laufen weiter (Migration).
- [ ] Grafik: Gelände mit mehr Details (Felsen, Gras, Wellen am Wasser).

### SL-022 Gestaffeltes Lernen in Karte 1 (Checkliste 3)
- [ ] Systeme nacheinander freischalten: Kette → Netz/Depot → Forschung → Turm-Ausbau (Auslöser als Daten in `config.js`).
- [ ] Jede Freischaltung zeigt eine kurze Karte: Wozu dient es? Wann lohnt es sich? („Forsche jetzt, weil …“).
- [ ] Grafik: Freischalt-Moment mit Effekt am Knopf der Bauleiste.

### SL-023 Netz-Bauvorschläge (Checkliste 4, enthält das frühere SL-019)
- [ ] Beim Bau eines Depots zeigt die Vorschau, welche Felder neu ins Netz kommen und welche Türme dann versorgt sind.
- [ ] Vorschläge: markiere 1–3 Felder, auf denen ein Depot das Netz sinnvoll erweitert (Rohstoffe, Pfad).
- [ ] Tippst du einen Turm an, zeigt das Spiel die Route seiner Lieferungen und das Depot mit Engpass (rot mit Symbol).

### SL-024 Erfolg spürbar machen (Checkliste 5)
- [ ] Wellenbilanz nach jeder Welle: Gold verdient, Leben verloren, Munition geliefert, bester Turm, Engpass.
- [ ] Niederlage nennt die Ursache klar (Gegnerart, leere Türme, Engpass) und zeigt die Stelle auf der Karte.

### SL-025 Druck und Drama (Checkliste 6)
- [ ] Alarm, wenn Gegner nahe am Ausgang sind (Rand leuchtet rot, Pfeil zur Stelle).
- [ ] Sichtbare Gefahr, wenn die Front bricht (Türme ohne Munition, Gegner durch).
- [ ] Boss-Auftritt mit Ankündigung und eigenem Banner.

### SL-026 Turmstufen sichtbar, Ausbau als Wow-Moment (Checkliste 7)
- [ ] Jede Ausbaustufe ändert das Modell des Turms sichtbar (Läufe, Aufbauten, Farbe der Ringe).
- [ ] Ausbau mit Effekt (Funken, Ring, kurzer Glanz). Prüfe, ob die Wirkung je Stufe deutlich genug steigt.

### SL-027 Forschung als illustrierter Baum (Checkliste 7)
- [ ] Forschung als Baum mit Icons und Verbindungslinien statt Textliste. Status je Knoten auf einen Blick.

### SL-028 Grafik-Pass (Checkliste 8)
- [ ] Rauch, Zahnräder und Animationen an allen Gebäuden. Zustände am Objekt ablesbar.

### SL-029 v1.0-Abschluss (Checkliste 9)
- [ ] Balance aller Kampagnenkarten und Schwierigkeiten per Bot. Politur-Pass nach STANDARDS §9.

## Später

- SL-015 Karte 3 (wird Teil der Kampagne, Planung in SL-021)

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- **Sieg-Welle mitwachsen lassen:** `waves.victoryWave` mit jedem neuen Turm anheben (Mörser → 20 erledigt in v0.5.0, Flamme → 30, Tesla → 40).
- **Gold-Überschuss im späten Spiel:** erledigt in v0.8.0 – der Bot gibt Restgold für Ausbau aus (`spend: true`). Prüfe in SL-010, ob menschliche Spieler genauso knapp gewinnen.
- **Auto-Ausbau-Hinweis:** Zeige im Netz-Overlay Depots mit Engpass deutlicher – der Bot verlor vor allem durch überlastete Depots und leere Armbrüste.
- **Kette B näher ans HQ:** Kette B braucht 5 Depots bis zu Erz und Kohle (≈ 200 Gold). Prüfen, ob das als Hürde zu hoch ist, sobald der Gesellschafter gespielt hat.
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt

- SL-020 Hauptmenü und Kampagnen-Gerüst: Hauptmenü beim Start (Weiterspielen, Neues Spiel, Kampagne, Schwierigkeit, Anleitung, Einstellungen), Kamera zieht hinter dem Menü über die Karte, Emblem mit Zahnrädern. Kampagne mit Freischaltung und 1–3 Sternen je Karte und Schwierigkeit (`src/campaign.js`, Tests), Sterne und „Neue Karte frei“ in der Statistik, ältere Siege werden Sterne. HQ als Fabrikhalle mit Rauch, Licht, Fahne, Schild und Netz-Puls; Schatten unter allen Gebäuden – v0.14.0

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
