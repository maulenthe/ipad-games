# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

- **Gegenprobe (Release-Check):** Zwei fremde Tester nacheinander, nur Bilder und Tipps (`scripts/play.mjs`). Befunde stehen danach in `RELEASE.md`.
- **Am Gerät offen** (`RELEASE.md`, Abschnitt „Am Gerät offen“): Bildrate in Nacht 12, sichere Ränder, Anruf und Sperre, Gefühl beim Mauer-Ziehen, Urteil von Mauritz zu Mauern und Burg.
- **Nach dem Test:** NK-195 (b) Wer die Angriffsseite ignoriert, fällt auf Kronland, Steinkrone, Frostmark und Dornwald erst nach Nacht 5. · Kronrat: Eine Reihe allein ist für den Bot klar schwächer als mischen (B20, Zahlen in `RELEASE.md`).

### Übergabenotiz (2026-12-26, v0.156.0 „Testreif“)

- **Release-Check:** `RELEASE.md` führt Befunde, jede Zahl mit Quelle, Backlog-Status und die Checkliste. Neue Befunde dort eintragen.
- **Texte:** Jedes Wort steht in `src/texts.js` (`TEXT`, `num`, `pct`, `buildingName`). `config.js` hält kein Wort. Ein Test wacht darüber.
- **Einführung:** `src/guide.js`. Der Schritt wird aus dem Spiel gelesen (`guideStep`), nichts wird mitgezählt. Werte: `CONFIG.guide`. Karte, Ring, Linie und Finger: `ui.js guide`. Die Partie der Einführung trägt `state.intro`.
- **Menüs:** `src/ui-menu.js` (Titel, Pause, Karte wählen, „So spielst du“, Fragen, Endbild, Fehler). Bilder der Anleitung: `src/manual-art.js`.
- **Browser-Check:** `src/smoke.js` (`window.__smoke`). Schnell für eine Größe: `node scripts/shots.mjs nightfall-keep check --vp 1180x660`.
- **Szenen:** jeder Bildschirm (`title`, `intro1`–`12`, `manual*`, `lookup*`, `picker`, `pause`, `lost*`, `won`, `broken`, `portrait`), Nahaufnahmen `close*`, Messungen `perf`, `soak`, `start`, Icon `icon`.
- **Spielstand:** v30 → v31 (keine Wörter mehr im Stand, `intro`). Prüfung beim Laden: `sim/save-format.js check`. Testdateien in `tests/fixtures/`.
- **Mauern im Bild:** Wehrgang, zwei Zinnenreihen und Schatten in `paintStoneWall`; offene Torflügel in `paintSideGate`; Sterne statt Punkte (`drawStar`); Langbogen und Ballista in `tower-crew.js`.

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
