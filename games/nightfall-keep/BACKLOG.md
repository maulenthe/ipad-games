# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

- **Gegenprobe 2 (Release-Check):** ein neuer fremder Tester auf v0.157, nur Bilder und Finger. Befunde stehen danach in `RELEASE.md`.
- **Nach Gegenprobe 2:** Wer auf „Normal“ nur der Karte des Morgens folgt, gewinnt selten (Kronland 4, Weidenfurt 4, Graupass 9 von 16; Zahlen in `RELEASE.md`). Soll die Karte dort mehr raten (Magierturm, Markt) oder ist „Normal“ so gemeint?
- **Am Gerät offen** (`RELEASE.md`, Abschnitt „Am Gerät offen“): Bildrate in Nacht 12, sichere Ränder, Anruf und Sperre, Gefühl beim Mauer-Ziehen, Urteil von Mauritz zu Mauern und Burg.
- **Nach dem Test:** NK-195 (b) Wer die Angriffsseite ignoriert, fällt auf vier Karten erst nach Nacht 5. · Kronrat: Eine Reihe allein ist für den Bot klar schwächer als mischen (B20).

### Übergabenotiz (2026-12-27, v0.157.0 „Nichts mehr raten“)

- **Gegenprobe 1:** jeder Befund mit Ursache, Status und Test in `RELEASE.md` („Gegenprobe 1“) und `tests/gegenprobe.test.js`.
- **Karte des Morgens:** `sim/morning-choice.js` (`morningChoice`, `growStep`, `houseStep`, `affordOf`, `advise`) und `sim/weak-point.js sideDefence` (Schutz 0..1 und der Plan in Schritten). `main.js secureSide` führt den Schritt aus, den die Karte nennt.
- **Endgegner:** `sim/boss-plan.js` (Zeile in der Karte ab `nights.bossWarn`), Balken oben in `ui.js update`. Der Schutz gegen ihn ist geeicht (`threat.bossStay`); nach einer Balance-Änderung neu messen (Skript-Idee in `RELEASE.md`, Messungen).
- **Mauern:** Anschluss-Kästchen `detour.js anchorEdge`, dichte Mauer der Karte `wall-line.js secureWallLine`, offenes Ende schließen `closeLeak`, Schild „Offen: …“ in `render-signs.js`.
- **Trupps:** Burg als Posten `troops.js KEEP_POST`, Aktion `defendKeep`, Text der Leiste `TEXT.hud.squads`.
- **Bot der Gegenprobe:** `tests/helpers.js cardBot` folgt nur der Karte; Szenen `card-4` … `card-12-end` zeigen sein Dorf mit echten Tipps.
- **Stolperstein:** `#ui > *` gibt jedem Kind Tipps; was unsichtbar über der Karte liegen kann, braucht `pointer-events: none` (der Browser-Check prüft die Meldung).
- **Texte:** weiter alles in `src/texts.js`; Spielstand unverändert v31 (der Posten „Burg“ ist der Wert −1 im vorhandenen Feld `post`).

## Frühere Prüfpunkte

1. **Freigabe.** Mauritz prüft Kronland, Steinkrone, Endlos und Bedienung auf dem iPad. (am Gerät offen)

## Später

- Zurückgestellt bis nach der ersten v1.0: NK-006 Heiliger Hain und weitere automatische Verteidigung

- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Hof am Waldrand: Bienenstöcke oder Obstbäume als kleiner Nahrungsbonus – nur, wenn „offene Wiese“ dafür nicht verliert (NK-086).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.
- Eigene Bilder für Langbogen- und Ballista-Turm je Material und für ein Tor von der Seite (heute Canvas auf dem Turmbild).
- Das Gebäude-Bild in der Bauvorschau auch für Mauern mit Tor (heute nur für Häuser und Türme).
- Ein Sieg-Bild je Karte mit dem eigenen Dorf statt der Burg allein.

## Erledigt

- v0.156.0: NK-196 (b) Langbogen und Ballista, NK-195 (c) Kronrat, NK-195 (d) alte Bilder, Prüfpunkt 2 (Rat nach der Niederlage), Prüfpunkt 3 (Nachbarschaftsboni). NK-196 (c) gestrichen (Wahl enger oder weiter Ring).

Bis v0.149.3: `BACKLOG_ARCHIV.md`.
