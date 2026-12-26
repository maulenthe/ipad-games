# Backlog Railhold

## Jetzt

**Übergabenotiz (v0.2.0, 26.12.):** Türme setzen und Gold sind drin.
- `src/sim/ground.js` = Gelände, Reichweite, Magnet (`judge`, `magnet`). `yieldOf` in `state.js` = die zwei Zahlen über dem Finger, auch für die Bots.
- Regel der Wirtschaft: `goodsShare` – jeder Halt bekommt den gleichen Anteil am Zug (`arrive` in `step.js`).
- `src/hand.js`: neuer Modus `site` (Turm in der Hand, 52 px über dem Finger, Feder nur beim Einrasten).
- Balance (32 Partien): warten und nur Wirtschaft fallen nach etwa 4,7 Min., nur Türme nach 10,2 Min., gut gewinnt 14. Bot-Varianten: `node --test games/railhold/tests/balance.test.js`.
- Bilder `yards`, `terrain` kamen wieder mit Schachbrett und sind von Hand freigestellt.
- Schwach: Türme direkt am Weg lohnen sich für die Bots selten; „Zweites Depot“ ist die schwächste Wahl.

- RH-002 v0.3 dritte Ware, drei Akte, lange Fassung
- RH-003 v0.5 Optik komplett, zweite Karte

## Ideen
- Gleise über Wald: Schneise zeichnen.

## Erledigt
- RH-004 v0.2 Dein Tal → v0.2.0
- RH-001 v0.1 Kern spielbar → v0.1.0
