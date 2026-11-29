# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt


### Übergabenotiz (2026-11-29)

- **Stand v0.14.0:** Die Nacht ist überspringbar. Morgenbilanz und Burg-LP zeigen den Schaden. Das Tutorial wartet auf den Morgen.
- **Nächster Schritt:** Eroberungen sollen andere Verteidigungspläne eröffnen. Zeige den Vorteil einer Region und die neue Angriffsrichtung vor der Wahl. Verbinde das mit Toren und Fallen.
- **Spielstand:** Version 12 ergänzt die Nachtbilanz. Der Sprung läuft über dieselben Simulationsschritte wie eine normale Nacht. Die fünf Sekunden gehören zur Darstellung.
- **Karte:** Nach der Eroberung werden Pfade und Wellenplan neu erzeugt. Erhalte Slot- und Pfad-IDs in alten Spielständen.
- **Tests:** `tests/campaign.test.js` prüft die Kampagnenbalance. `tests/night-report.test.js` vergleicht Zusehen und Überspringen einschließlich der Niederlage.

## Als Nächstes

1. **Eroberung und Festungsbau.** Prüfe zuerst, wie Holz, Stein und offene Straßen zwei unterschiedliche Verteidigungspläne ermöglichen. Ergänze Tore und Fallen getrennt, sobald ihre Wirkung in der Bauvorschau sichtbar ist.
2. **Kampagne und Endlos.** Ergänze Karten mit anderen Siegzielen. Übernimm die bestehenden Partien und prüfe Laufzeit und Balance je Karte.
3. **Bilderbuch und Freigabe.** Prüfe die Sprite-Stile, Turmstufen, Nachtlicht und die Übersicht in beiden iPad-Formaten.

## Später

- Zurückgestellt bis nach der ersten v1.0: NK-006 Mana, Heiliger Hain, weitere Königsfähigkeiten

- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Reichweitenkreis schon im Bau-Panel als Vorschau zeigen, bevor man den Turm kauft.
- Gegner-Info beim Antippen in der Nacht (LP, Ziel).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.

## Erledigt

- NK-023 Nacht überspringen, Morgenbilanz, durchgängige Burg-LP und Burgbild – v0.14.0

- NK-017 Eroberungsvorschau, drei Nachbarschaftsboni und Baukarten – v0.13.0

- NK-018 Zehn Nächte, Nachtkönig, Sterne und Niederlage erklärt – v0.12.0

- NK-020 Zeichenfundament und Bilderbuch-Wiesen – v0.11.0

- NK-016 Tempo und Morgenbilanz – v0.10.0

- NK-015 Freies Bauen – v0.9.0

- NK-014 Hauptmenü und Schwierigkeit – v0.8.0

- NK-005 Gegner und Bosse für 30 Nächte – v0.7.0

- NK-004 Kronrat-Baum – v0.6.0

- NK-013 Mehr Licht für die erste Nacht – v0.5.1

- NK-011 Die erste Nacht – v0.5.0

- NK-003 Upgrade-Stufen und Pfade, sichtbare Ausbaustufen, Magierturm, Hof und Bot-Balancing – v0.4.0

- NK-002 Expansion: 2 Ringe Regionen, Straßennetz mit Front, Eroberung (Gold + Truppen + Beute), Kaserne + Truppen, Rohstofffelder (Mine, Holzfäller, Steinmetz), Sieg nach Nacht 8, Bot-Tests (Expansion lohnt sich) – v0.3.0

- NK-010 Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Pastell-Stil laut ART.md, weicher Tag/Nacht-Übergang, Bau-Animation, Fehlerbildschirm, Backup-Speicherstand, Fuzz-/Determinismus-/Langlauf-Test, `GLOSSAR.md` – v0.2.0

- NK-001 Spielbarer Kern-Loop: Burg, Bauplätze + Straßenplätze, Haus/Bogenturm/Palisade, Wellenvorschau, Plünderer, Feuerregen, Morgen mit Einkommen/Ruinen, Sieg nach Nacht 5, Bot-Balancing-Tests – v0.1.0

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
