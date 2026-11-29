# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

> **Übergabenotiz (Codex, 2026-11-29, Stand v0.5.0)**
> - **Stand:** HT-004 ist umgesetzt. Die Flotte hat drei Typen. Verschobene Flugzeuge fliegen zu Ende und rüsten einen Spieltag um.
> - **Spielstände:** Version 6 ergänzt das Ziel eines geplanten Routenwechsels. Die Migration erhält Narrowbodies und laufende Flüge.
> - **Nächster Schritt:** HT-011 Tutorial (CEO), danach HT-006 Airline-Entwicklung.
> - **Logik:** Spieleraktionen stehen in `src/sim/actions.js`. Flottenregeln stehen in `fleet.js`. `flights.js` verarbeitet die Landung vor dem Routenwechsel.
> - **Routing:** Wartegruppen speichern das Endziel in `dest` und den nächsten Flughafen in `next`. Boarding prüft `next === plane.to`.
>   `network.js` hält die Routing-Tabelle außerhalb des Spielstands. Passe die Netz-Signatur an, wenn neue Regeln die Pfadsuche beeinflussen.
> - **Architektur:** `demand.js` regelt Nachfrage, Geduld, Überlastung und Freischaltung. `state.js` schließt Wochen und Monate ab.
>   Farben stehen in `src/theme.js`, Symbole in `src/shapes.js` und Panels in `src/panels.js`.
> - **Tests:** `tests/helpers.js` enthält den einfachen Test-Bot. Der Smoke-Hook `window.__smoke` baut drei Routen und simuliert zwölf Tage.

> **CEO-Review 2026-11-29:** HT-011 kommt vor HT-006. Die erste Partie startet heute mit einer Textwand („So spielst du“, 9 Regeln).
> Nightfall Keep und Supply Line führen die erste Partie schon. Der Gesellschafter testet bald – der Einstieg zählt mehr als ein neuer Baum.

### HT-011 Geführtes Tutorial (STANDARDS §7, ART.md)
- Führe die erste Partie in 5–10 Schritten: Spotlight auf das Ziel, ≤ 2 Sätze, weiter erst nach der Aktion.
- Speichere den Fortschritt im Meta-Speicher. Lege die Schritte als Daten in `config.js` ab. Ermögliche Überspringen und Neustart im Menü.
- Ersetze die Textwand „So spielst du“ beim Start. Die Regeln bleiben im Menü als Nachschlagen.
- Die Zeit steht, bis die erste Route offen ist (Wochenkosten und Reputation laufen im Tutorial nicht weg).
- Pflichtschritte: Route ziehen, Route antippen und Flugzeug kaufen, Ticketpreis wählen, wartende Passagiere lesen, Woche abwarten (Monatsbilanz).

## Als Nächstes

### HT-006 Airline-Entwicklungsbaum (VISION §6)

### HT-007 Kredite, 5-Jahres-Ziel, Unternehmenswert, Endscreen

### HT-008 Ereignisse, Bot-Balancing, Langlauf und Performance
- Ereignisse (Messe, Ferien, Streik). Balancing per Bot-Simulation: Baue auf Jules' `tests/bot/` auf (Pull Request). Halte `createState`, `step` und `applyAction` stabil. Kein Audio (Entscheidung des Gesellschafters).
- Langlauf-Test über eine Partie mit Endgame-Netz. Miss die Performance im Endgame (Sim ≤ 4 ms, Render ≤ 8 ms, STANDARDS §2/§3).

## Später

- HT-009 Alle 24 Städte, Endlos-Modus, Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Balancing (Stand v0.4.0, Bot-Läufe): Passiv (3 Routen, 3 Flugzeuge) fällt in 5 Jahren auf Reputation ≈ 20. Wachsender Bot mit Premium + Hubs hält Reputation ≈ 99, kauft aber zu viele Flugzeuge und geht pleite. Terminal-Ausbau (HT-005) ist nötig, damit große Netze tragen. In HT-008 prüfen: Grenznutzen pro Flugzeug, Kauf-Heuristik des Bots.
- Kamera: Doppeltipp auf eine Stadt zoomt hin. „Alles zeigen“-Knopf, wenn neue Städte außerhalb des Bildes erscheinen.

## Erledigt

- HT-005 Flughäfen ausbauen – v0.6.0

- HT-004 Flotte mit Turboprop, Narrowbody und Widebody, Reichweite, Routenwechsel und Sitzplätze pro Woche – v0.5.0
- HT-003 Umsteigen (max. 1 Umstieg, Umweg-Grenze, Umbuchen), Hub-Status (Bonus, Kapazität, Gebühr), Reputation über Service-Quote – v0.4.0
- HT-002 Ticketpreise (3 Preisstufen pro Route), Routen-Gewinn, Monatsbilanz mit schwächster Route – v0.3.0
- HT-010 Stil- und Stabilitäts-Pass: Kartenpapier-Look nach ART.md (`theme.js`), Städte-Symbole, Überlastungs-Ring, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz-, Determinismus- und Langlauf-Test, Entwickler-Anzeige, Glossar – v0.2.0
- HT-001 Spielbarer Kern-Loop: Europakarte, Routen per Drag, Narrowbody, Passagiere mit Zielsymbolen, Terminal-Kapazität, Wirtschaft, Reputation, Game Over – v0.1.0
- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
