# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Sprint-Ziel (2 Tage, ~16 Sessions):** v0.9 Release-Kandidat laut VISION.md Abschnitt 13.

## Jetzt

### SL-008 Kette D + Tesla-Spule + Heiler → v0.8.0
- [ ] Kupfermine (auf Kupferader links unten), Wickelei (1 Kupfer + 1 Kohle → 1 Spule; Konkurrenz um Kohle mit Kette B), Tesla-Spule (Kettenblitz, 1 Spule pro 6 Entladungen, doppelter Schaden an Schilden).
- [ ] Ausbaulinien Tesla nach VISION §6 (Kette, Überladung). Flammenwerfer hat seine Ausbaulinien seit v0.7.0.
- [ ] Gegner Heiler (heilt Gegner im Umkreis). Forschung „Kette D“ nach Kette C. `victoryWave` auf 40. Bot-Balance prüfen.

## Als Nächstes (Sprint-Reihenfolge)

### SL-009 Bosse, vollständige 40 Wellen, Signalturm → v0.8.x

### SL-010 Bot-Balancing → v0.8.x
- **Hinweis:** Jules (externer Agent) baut `tests/bot/` (Bot-Spieler + Balancing-Bericht) als Pull Request. Baue darauf auf. Schreibe keinen eigenen neuen Bot. Halte `createState`, `step` und `applyAction` stabil. Die Bau-Listen `PASSIVE`, `SOLID`, `SOLID_B` in `tests/helpers.js` bleiben als schnelle Regressionstests.
- [ ] Simulation aller 40 Wellen headless. Balancing-Werte anpassen, bis: passiv verliert vor Welle 12, solide gewinnt Normal knapp.
- [ ] **Langlauf-Test** (STANDARDS §2): komplette 40-Wellen-Partie headless, Laufzeit < 10 s, keine Fehler.
- [ ] **Performance-Budget messen** (STANDARDS §3): Endgame-Szenario, Simulation ≤ 4 ms, Rendering ≤ 8 ms pro Frame; Entitäten-Obergrenzen prüfen; Debug-Overlay (Menü → „Entwickler“: FPS, Frame-Zeit, Entitäten).

### SL-017 Geführtes Tutorial → v0.8.x
- [ ] Geführte erste Partie laut ART.md (7 Schritte) mit Spotlight, ≤ 2 Sätze pro Schritt, weiter erst nach der verlangten Aktion. Überspringbar, im Menü neu startbar.
- [ ] Schritte als Daten in `config.js`, Fortschritt im Meta-Speicher. Bestehende Tipps (`hintText` in `main.js`) zu einmaligen, abschaltbaren Kontext-Tipps umbauen.

### SL-011 Statistik-Endscreen + Politur-Pass → v0.9.0 (Release-Kandidat)
- [ ] Statistik-Endscreen ausbauen, Politur-Pass nach STANDARDS §9 (Texte, Icons, beide Formate, App-Icon/Startbild im Stil).

## Später

- SL-012 Karte 2 „Messingküste“ + Kartenauswahl
- SL-013 Schwierigkeitsgrade, Endlos-Modus nach Sieg
- SL-014 Reparaturwerkstatt, weitere Support-Gebäude
- SL-015 Karte 3, v1.0-Politur

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- **Platzierungs-Vorschau:** Beim Bauen eines Turms vor dem Antippen Reichweitenkreis zeigen (Ziehen + Loslassen = bauen), damit Fehl-Taps seltener werden.
- **Lieferroute sichtbar machen:** Beim Antippen eines Turms kurz die Route seiner letzten Lieferung hervorheben.
- **Sieg-Welle mitwachsen lassen:** `waves.victoryWave` mit jedem neuen Turm anheben (Mörser → 20 erledigt in v0.5.0, Flamme → 30, Tesla → 40).
- **Labor nach der Forschung abschalten:** Schalter „Pause“ im Labor, damit es keine Bolzen frisst, wenn nichts mehr zu erforschen ist (der Bot verliert sonst viele Bolzen an das Labor).
- **Gold-Überschuss im späten Spiel:** Der Bot `SOLID_C` endet mit ≈ 2.800 Gold. Prüfe in SL-010, ob späte Wellen härter oder der Wellenbonus kleiner werden muss.
- **Kette B näher ans HQ:** Kette B braucht 5 Depots bis zu Erz und Kohle (≈ 200 Gold). Prüfen, ob das als Hürde zu hoch ist, sobald der Gesellschafter gespielt hat.
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt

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
