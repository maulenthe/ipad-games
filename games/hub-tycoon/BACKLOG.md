# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### HT-003 Umsteigen + Hub-Status → v0.4.0
- [ ] Erzeuge Passagiere für alle Städte, die das Netz mit höchstens 1 Umstieg erreicht.
- [ ] Berechne den Weg per Pfadsuche (kürzeste Strecke). Passagiere steigen am Umsteige-Flughafen aus und warten dort auf den Anschluss.
- [ ] Hub-Status: Ernenne einen Flughafen zum Hub (Kosten, doppelter Ring). Umsteiger an einem Hub bringen einen Hub-Bonus.
- [ ] Zeige Umsteiger lesbar an (Symbol des Endziels). Zeige im Routen-Panel den Anteil der Umsteiger.
- [ ] Tests: Pfadsuche, Umstieg, Hub-Bonus, Determinismus.

## Als Nächstes

### HT-004 Flotte: Turboprop / Narrowbody / Widebody, Flugzeuge verschieben

### HT-005 Flughafen-Ausbau (Terminal, Gates, Startbahn, Lounge)

### HT-006 Airline-Entwicklungsbaum (VISION §6)

### HT-007 Kredite, 5-Jahres-Ziel, Unternehmenswert, Endscreen

### HT-011 Geführtes Tutorial (STANDARDS §7, ART.md)
- Führe die erste Partie in 5–10 Schritten: Spotlight auf das Ziel, ≤ 2 Sätze, weiter erst nach der Aktion.
- Speichere den Fortschritt im Meta-Speicher. Lege die Schritte als Daten in `config.js` ab. Ermögliche Überspringen und Neustart im Menü.

### HT-012 Audio-Modul (STANDARDS §6, ART.md)
- Baue `src/audio.js` mit WebAudio-Synthese. Standard: aus. Trenne Effekte und Musik, speichere die Einstellung dauerhaft.
- Effekte: Glockenton beim Ziehen einer Route, „Ding“ bei Ankunft. Musik: generatives Glockenspiel, das mit dem Netz dichter wird.

### HT-008 Ereignisse, Bot-Balancing, Langlauf und Performance
- Ereignisse (Messe, Ferien, Streik). Balancing per Bot-Simulation.
- Langlauf-Test über eine Partie mit Endgame-Netz. Miss die Performance im Endgame (Sim ≤ 4 ms, Render ≤ 8 ms, STANDARDS §2/§3).

## Später

- HT-009 Alle 24 Städte, Endlos-Modus, Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Passive Strategie verliert bisher nur langsam Reputation (≈ 39 nach 2 Jahren). Mehr Druck über Nachfragewachstum in HT-008 (Bot-Balancing) prüfen.
- Kamera: Doppeltipp auf eine Stadt zoomt hin. „Alles zeigen“-Knopf, wenn neue Städte außerhalb des Bildes erscheinen.

## Erledigt

- HT-002 Ticketpreise (3 Preisstufen pro Route), Routen-Gewinn, Monatsbilanz mit schwächster Route – v0.3.0
- HT-010 Stil- und Stabilitäts-Pass: Kartenpapier-Look nach ART.md (`theme.js`), Städte-Symbole, Überlastungs-Ring, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz-, Determinismus- und Langlauf-Test, Entwickler-Anzeige, Glossar – v0.2.0
- HT-001 Spielbarer Kern-Loop: Europakarte, Routen per Drag, Narrowbody, Passagiere mit Zielsymbolen, Terminal-Kapazität, Wirtschaft, Reputation, Game Over – v0.1.0
- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
