# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### Übergabenotiz (2026-11-30)

- **Stand v0.22.1:** Kompakte Kopfleiste mit getrenntem Tempo und Pause. Das Tutorial endet mit dem Blick auf die Wartenden.
- **Nächster Schritt:** Investitionen mit Rendite-Anzeige. Danach folgen Jahresbilanz und Konkurrenz gemäß SOFORT-Auftrag 23:55.
- **Spielstand:** Version 18 beginnt den Wertverlauf beim Laden. Laufende Kampagnen behalten ihre Sternziele.
- **Technik:** Alle Aktionen laufen über `src/sim/actions.js`. Nachfrage steht in `demand.js`, Vermittlung in `network.js`, Abflug und Umrüstung in `flights.js`.
- **Tests:** `tests/route-forecast.test.js` prüft Nachfrage, Auslastung und Kosten einschließlich Leasing. Die Balance-Bots decken beide Profile ab.

## Als Nächstes

1. **Tycoon-Wirtschaft.** Ergänze Investitionen mit Rendite und Jahresbilanz.
2. **Vier Entscheidungen.** Ergänze die Vorschau für Hub, Profil und Route oder Takt. Kauf oder Leasing ist mit HT-023 abgedeckt.
3. **Druck und Übersicht.** Ergänze eine Konkurrenz-Airline auf umkämpften Routen. Wartende Figuren und Überlastung sind mit HT-024 sichtbar.
4. **Welt-Kampagne und Freigabe.** Ergänze Kapitel für Nordamerika, Asien und die Welt. Prüfe Freies Spiel, die Bot-Balance auf beiden iPad-Formaten.

## Später

- Ereignisse wie Messen, Ferien und Streiks

- HT-007 neu zuschneiden: Kredite und Unternehmenswert nach der v1.0-Checkliste. Das starre Fünf-Jahres-Ziel ist zurückgestellt.

- HT-009 Alle 24 Städte, Endlos-Modus, Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Balancing (Stand v0.4.0, Bot-Läufe): Passiv (3 Routen, 3 Flugzeuge) fällt in 5 Jahren auf Reputation ≈ 20. Wachsender Bot mit Premium + Hubs hält Reputation ≈ 99, kauft aber zu viele Flugzeuge und geht pleite. Terminal-Ausbau (HT-005) ist nötig, damit große Netze tragen. In HT-008 prüfen: Grenznutzen pro Flugzeug, Kauf-Heuristik des Bots.
- Kamera: Doppeltipp auf eine Stadt zoomt hin. „Alles zeigen“-Knopf, wenn neue Städte außerhalb des Bildes erscheinen.

## Erledigt

- QA: Kopfleiste bei 1180 px und Tutorial-Abschluss in Berlin–Paris – v0.22.1
- HT-027 Nachfragekurve und Kostenvergleich vor der Preiswahl – v0.22.0

- HT-026 Unternehmenswert im HUD, Wochenverlauf und Wertziel für den dritten Stern – v0.21.0

- HT-025 Städte-Takt mit Anschlussfrist, verteilte Ankünfte und ruhige Terminalwarnung – v0.20.0

- HT-024 Wartende Figuren nach Ziel und sichtbare Warnung vor Rufverlust – v0.19.0

- HT-023 Kauf oder Leasing, Kostenvergleich, Rückgabe im Hangar und Terminal-Grafik – v0.18.0

- HT-022 Europa-Kampagne, gestaffelte Freischaltung, Flugzeug-Sprites und gefüllte Ergebnissterne – v0.17.0

- HT-021 Ruhiger Start und Referenz-Bots für alle drei Szenarien – v0.16.0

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
