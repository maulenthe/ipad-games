# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

> **Übergabenotiz (Codex, 2026-11-29, Stand v0.7.0)**
> - **Stand:** Das Tutorial führt durch die erste Route und speichert den Fortschritt im Meta-Speicher. Die Spielstände bleiben kompatibel.
> - **Spielstände:** Version 6 ergänzt das Ziel eines geplanten Routenwechsels. Die Migration erhält Narrowbodies und laufende Flüge.
> - **Nächster Schritt:** HT-021 Balance und Tempo. Die Szenarien zeigen Ziel, Sterne und Restzeit. Vervollständige Jahresbilanz und Unternehmenswert in HT-017.
> - **Logik:** Spieleraktionen stehen in `src/sim/actions.js`. Flottenregeln stehen in `fleet.js`. `flights.js` verarbeitet die Landung vor dem Routenwechsel.
> - **Routing:** Wartegruppen speichern das Endziel in `dest` und den nächsten Flughafen in `next`. Boarding prüft `next === plane.to`.
>   `network.js` hält die Routing-Tabelle außerhalb des Spielstands. Passe die Netz-Signatur an, wenn neue Regeln die Pfadsuche beeinflussen.
> - **Architektur:** `demand.js` regelt Nachfrage, Geduld, Überlastung und Freischaltung. `state.js` schließt Wochen und Monate ab.
>   Farben stehen in `src/theme.js`, Symbole in `src/shapes.js` und Panels in `src/panels.js`.
> - **Tests:** `tests/helpers.js` enthält den einfachen Test-Bot. Der Smoke-Hook `window.__smoke` baut drei Routen und simuliert zwölf Tage.

## Als Nächstes

### HT-021 Balance und Tempo

- Arbeitsstand: Neue Berlin–Paris-Partien dauern bei 1× 21 Minuten. Laufende alte Partien behalten ihr Tempo. Beide Profile erreichen im Referenzlauf zwei Sterne. Europanetz, Alpenkreuz und die ruhigen Startschritte brauchen noch Bot-Läufe.
- Referenz vor dem Abgleich (Premium, Seed 17): Berlin–Paris 2 Sterne; Europanetz 64.418 von 65.000 für den zweiten Stern; Alpenkreuz 29.200 von 48.000 für den ersten Stern. Ohne Routen erreichen alle drei Modi null Sterne.

- Prüfe Szenariodauer, Niederlage ohne Handlung und zwei Sterne mit einer einfachen Strategie für alle drei Szenarien.
- Prüfe ruhige erste Minuten und die Folgen von Profil, Kredit und Flottengröße im Bot-Lauf.

### HT-017 Szenarien und Freies Spiel
- Ergänze Sterne, Jahresbilanz, Unternehmenswert und Meilensteine.

### HT-008 Bot-Balancing, Langlauf und Performance
- Referenzlauf für Europanetz steht. Erweitere die Bot-Strategien für freies Spiel und prüfe das Endgame-Netz.
- Langlauf-Test über eine Partie mit Endgame-Netz. Miss die Performance im Endgame (Sim ≤ 4 ms, Render ≤ 8 ms, STANDARDS §2/§3).

## Später

- Ereignisse wie Messen, Ferien und Streiks

- HT-007 neu zuschneiden: Kredite und Unternehmenswert nach der v1.0-Checkliste. Das starre Fünf-Jahres-Ziel ist zurückgestellt.

- HT-009 Alle 24 Städte, Endlos-Modus, Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Balancing (Stand v0.4.0, Bot-Läufe): Passiv (3 Routen, 3 Flugzeuge) fällt in 5 Jahren auf Reputation ≈ 20. Wachsender Bot mit Premium + Hubs hält Reputation ≈ 99, kauft aber zu viele Flugzeuge und geht pleite. Terminal-Ausbau (HT-005) ist nötig, damit große Netze tragen. In HT-008 prüfen: Grenznutzen pro Flugzeug, Kauf-Heuristik des Bots.
- Kamera: Doppeltipp auf eine Stadt zoomt hin. „Alles zeigen“-Knopf, wenn neue Städte außerhalb des Bildes erscheinen.

## Erledigt

- HT-016 Airline-Profil, Kredit, Verwaltung und Pleite-Prognose – v0.15.0

- HT-020 Drei Szenarien, sichtbare Ziele, Sternbilanz, Reputation und Entwicklungspfade – v0.14.0

- HT-015 Monatsgewinn und Kosten direkt im Routenpanel – v0.13.0

- HT-018 Karte und sichtbare Flughafen-Ausbauten – v0.12.0

- HT-019 Europanetz und kompletter Referenzlauf – v0.11.0

- HT-014 Ruhiger Start im freien Spiel – v0.10.0

- HT-013 Hauptmenü, Freies Spiel und Szenario Berlin–Paris – v0.9.0

- HT-006 Airline-Entwicklung – v0.8.0

- HT-011 Geführtes Tutorial – v0.7.0

- HT-005 Flughäfen ausbauen – v0.6.0

- HT-004 Flotte mit Turboprop, Narrowbody und Widebody, Reichweite, Routenwechsel und Sitzplätze pro Woche – v0.5.0
- HT-003 Umsteigen (max. 1 Umstieg, Umweg-Grenze, Umbuchen), Hub-Status (Bonus, Kapazität, Gebühr), Reputation über Service-Quote – v0.4.0
- HT-002 Ticketpreise (3 Preisstufen pro Route), Routen-Gewinn, Monatsbilanz mit schwächster Route – v0.3.0
- HT-010 Stil- und Stabilitäts-Pass: Kartenpapier-Look nach ART.md (`theme.js`), Städte-Symbole, Überlastungs-Ring, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz-, Determinismus- und Langlauf-Test, Entwickler-Anzeige, Glossar – v0.2.0
- HT-001 Spielbarer Kern-Loop: Europakarte, Routen per Drag, Narrowbody, Passagiere mit Zielsymbolen, Terminal-Kapazität, Wirtschaft, Reputation, Game Over – v0.1.0
- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
