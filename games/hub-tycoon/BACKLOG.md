# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

> **Übergabenotiz (Claude → Jules, 2026-11-29, Stand v0.4.0)**
> - **Stand:** HT-001, HT-002, HT-003 und der Stil-/Stabilitäts-Pass (HT-010) sind fertig. Spielbar: Routen ziehen, Narrowbody, Preisstufen, Monatsbilanz, Umsteigen (max. 1), Hubs. 121 Tests grün (`npm test`), Smoke grün.
> - **Nächster Schritt:** HT-004 Flotte (3 Typen, Verschieben), danach HT-005 Terminal-Ausbau. HT-005 ist für das Balancing dringend: Große Netze laufen ohne Terminal-Ausbau dauerhaft voll.
> - **Architektur:** Die Logik liegt in `src/sim/`.
>   - `demand.js`: Spawn, Geduld, Überlastung, Freischaltung.
>   - `flights.js`: Boarding, Ankunft, Umstieg.
>   - `network.js`: Pfadsuche, gecacht pro Netz-Signatur, nicht im Save.
>   - `actions.js`: alle Spieleraktionen. `state.js`: Wochen- und Monatsabschluss, Reputation über Service-Quote.
>   - Farben nur in `src/theme.js`, Symbole in `src/shapes.js`, Panels in `src/panels.js`.
> - **Stolperfallen:**
>   1. Wartegruppen haben `dest` (Endziel) und `next` (nächster Flughafen). Boarding prüft `next === plane.to`.
>   2. `SAVE_VERSION` ist 5. Jede State-Änderung braucht einen Schritt in `migrate.js` plus Test.
>   3. Die Routing-Tabelle wird automatisch neu gebaut, wenn sich Routen oder Hubs ändern. Ändere die Signatur in `network.js`, wenn neue Einflussgrößen dazukommen.
>   4. `tests/helpers.js` → `playBot()` ist der einfache Test-Bot. Jules' `tests/bot/` soll ihn für HT-008 ablösen.
>   5. Smoke-Hook `window.__smoke` baut 3 Routen und simuliert 12 Tage.
>   6. Lokal braucht `npm run smoke` Playwright unter `node_modules/` (z. B. Symlink).

### HT-004 Flotte: Turboprop / Narrowbody / Widebody → v0.5.0
- [ ] 3 Flugzeugtypen nach VISION §5 (Sitze, Reichweite, Tempo, Kosten) in `config.js`. Kaufen per Typ-Auswahl in Flottenleiste und Routen-Panel.
- [ ] Flugzeug zwischen Routen verschieben (kurze Umrüstzeit, keine Neuanschaffung). Reichweite begrenzt die Routenwahl.
- [ ] Widebody ist erst ab Jahr 2 oder mit Airline-Entwicklung verfügbar (bis HT-006: ab Jahr 2).
- [ ] Routen-Panel listet die Flugzeuge mit Typ; Kapazitätsrechnung nutzt die echten Sitze.
- [ ] Tests: Reichweite, Verschieben, Sitzplatzrechnung, Migration.

## Als Nächstes

### HT-005 Flughafen-Ausbau (Terminal, Gates, Startbahn, Lounge)

### HT-006 Airline-Entwicklungsbaum (VISION §6)

### HT-007 Kredite, 5-Jahres-Ziel, Unternehmenswert, Endscreen

### HT-011 Geführtes Tutorial (STANDARDS §7, ART.md)
- Führe die erste Partie in 5–10 Schritten: Spotlight auf das Ziel, ≤ 2 Sätze, weiter erst nach der Aktion.
- Speichere den Fortschritt im Meta-Speicher. Lege die Schritte als Daten in `config.js` ab. Ermögliche Überspringen und Neustart im Menü.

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

- HT-003 Umsteigen (max. 1 Umstieg, Umweg-Grenze, Umbuchen), Hub-Status (Bonus, Kapazität, Gebühr), Reputation über Service-Quote – v0.4.0
- HT-002 Ticketpreise (3 Preisstufen pro Route), Routen-Gewinn, Monatsbilanz mit schwächster Route – v0.3.0
- HT-010 Stil- und Stabilitäts-Pass: Kartenpapier-Look nach ART.md (`theme.js`), Städte-Symbole, Überlastungs-Ring, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz-, Determinismus- und Langlauf-Test, Entwickler-Anzeige, Glossar – v0.2.0
- HT-001 Spielbarer Kern-Loop: Europakarte, Routen per Drag, Narrowbody, Passagiere mit Zielsymbolen, Terminal-Kapazität, Wirtschaft, Reputation, Game Over – v0.1.0
- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
