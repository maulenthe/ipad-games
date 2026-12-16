// QA-Spaß 16.12.: a fighting tower reads at the start zoom – gold ring at its foot, a wave and a flash on every shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { buildingDef } from '../src/sim/rules.js';
import { THEME } from '../src/theme.js';
import { fightSince, fightWave, fightTop } from '../src/tower-crew.js';
import { place } from './helpers.js';

const F = THEME.towerCrew.fight;
const village = () => { const s = createState(7, 'normal', 'graupass'); s.gold = 9999; return s; };

test('a tower fights only at night, between its shots (cd > 0), and never as a ruin or wall', () => {
  const s = village();
  const tower = place(s, 'archer', { x: -160, y: 160 });
  const house = place(s, 'house', { x: 160, y: 160 });
  const def = buildingDef('archer', 1, null);
  tower.building.cd = def.interval;
  assert.equal(fightSince(s, tower), -1, 'by day no ring');
  s.phase = 'night';
  assert.equal(fightSince(s, tower), 0, 'right after the shot');
  tower.building.cd = def.interval * 0.25;
  assert.ok(Math.abs(fightSince(s, tower) - def.interval * 0.75) < 1e-9);
  tower.building.cd = 0;
  assert.equal(fightSince(s, tower), -1, 'no target: the sim leaves cd at 0');
  tower.building.cd = 0.5; tower.building.ruined = true;
  assert.equal(fightSince(s, tower), -1, 'a ruin does not fight');
  house.building.cd = 0.5;
  assert.equal(fightSince(s, house), -1, 'a house has no range');
});

test('the shot wave leaves fast, grows to 1 + grow and is gone after `wave` seconds', () => {
  const a = fightWave(0); assert.equal(a.grow, 0); assert.equal(a.fade, 1);
  const half = fightWave(F.wave / 2);
  assert.ok(half.grow > F.grow * 0.8, 'ease-out: most of the way at half time');
  assert.ok(half.fade > 0 && half.fade < 1);
  assert.equal(fightWave(F.wave), null);
  assert.equal(fightWave(F.wave * 2), null);
});

test('the flash sits on top of the tower: on the bowman for archers, on the orb for mages', () => {
  const s = village();
  for (const type of ['archer', 'mage']) {
    const t = place(s, type, { x: type === 'archer' ? -160 : 160, y: 160 });
    const p = fightTop(t);
    assert.ok(Math.abs(p.x - t.x) < 25, `${type}: above the tower`);
    assert.ok(p.y < t.y - 10 && p.y > t.y - 60, `${type}: on the top of the picture`);
  }
});
