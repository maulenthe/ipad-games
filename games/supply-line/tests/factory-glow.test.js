// SL-054 Lebendiges Netz, slice 2 (ART.md C3): factories in rhythm – light pulses once per piece and is out while the
// factory waits; one smoke puff per finished piece, raw-material sites never smoke, at most 24 puffs at full rate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { factoryLight, puffAllowed, piecesMade, notePieces, puffsAlive, FACTORY_SPOTS } from '../src/factoryglow.js';
import { playBot, LAB_K } from './helpers.js';

const F = CONFIG.ways.factory;

function shop(over = {}) {
  return { id: 5, type: 'boltshop', col: 4, row: 4, working: true, status: 'working', progress: 0, made: {}, ...over };
}
const STATE = { mapId: 'kohlental', buildings: [], talents: null, tech: [] };

test('Licht steigt über ein Stück und ist am Ende am hellsten', () => {
  const start = factoryLight(STATE, shop({ progress: 0 }));
  const end = factoryLight(STATE, shop({ progress: 1.99 }));
  assert.equal(start.on, true);
  assert.ok(Math.abs(start.alpha - F.lightLow) < 1e-9);
  assert.ok(end.alpha > start.alpha);
  assert.ok(end.alpha <= F.lightHigh + 1e-9);
});

test('Eine wartende Fabrik ist dunkel', () => {
  for (const status of ['noInput', 'outputFull', 'offline', 'paused']) {
    const l = factoryLight(STATE, shop({ working: false, status }));
    assert.equal(l.on, false, status);
  }
});

test('Rohstoffbetriebe und Türme haben kein Licht, Sägewerk und Labor schon', () => {
  for (const type of ['mine', 'colliery', 'pump', 'coppermine', 'crossbow', 'depot', 'hq']) {
    assert.equal(factoryLight(STATE, shop({ type })), null, type);
  }
  assert.ok(factoryLight(STATE, shop({ type: 'sawmill' })));
  assert.equal(factoryLight(STATE, shop({ type: 'lab' })).lab, true);
  assert.equal(FACTORY_SPOTS.sawmill.smoke, null, 'Sägewerk raucht nicht');
});

test('Rauch-Grenze: bis 24 jedes Stück, darüber jedes zweite', () => {
  assert.equal(puffAllowed(0, 1), true);
  assert.equal(puffAllowed(F.maxPuffs - 1, 1), true);
  assert.equal(puffAllowed(F.maxPuffs, 1), false);
  assert.equal(puffAllowed(F.maxPuffs, 2), true);
  assert.equal(puffAllowed(F.maxPuffs * 2, 2), false);
});

test('Je fertigem Stück ein Wölkchen, nicht beim ersten Bild', () => {
  const s = { ...STATE, buildings: [shop({ made: { bolts: 3 } }), shop({ id: 6, type: 'sawmill', made: { wood: 2 } })] };
  assert.equal(notePieces(s, 48, 0), 0, 'erstes Bild: nur merken');
  s.buildings[0].made.bolts = 6;
  s.buildings[1].made.wood = 3;
  assert.equal(notePieces(s, 48, 0.1), 1, 'Werkstatt raucht, Sägewerk nicht');
  assert.equal(notePieces(s, 48, 0.2), 0, 'nichts Neues');
  assert.equal(puffsAlive(), 1);
  assert.equal(piecesMade(s.buildings[0]), 6);
});

test('Probe Kohlental: in Welle 5 arbeiten Fabriken mit Licht', () => {
  const s = playBot(LAB_K, { untilWave: 5 });
  const lights = s.buildings.map((b) => factoryLight(s, b)).filter(Boolean);
  assert.ok(lights.length >= 3);
  assert.ok(lights.some((l) => l.on));
});
