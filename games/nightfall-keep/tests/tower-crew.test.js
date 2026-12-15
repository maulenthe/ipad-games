// NK-176: towers with life – a bowman on every archer tower, a target and arrows at its foot, rune stones at the mage tower.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf } from '../src/sim/terrain.js';
import { buildingDef } from '../src/sim/rules.js';
import { applyAction } from '../src/sim/actions.js';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';
import { buildingSpriteName } from '../src/sprites.js';
import { villageProps } from '../src/village-props.js';
import { crewSpot, bowmanPose } from '../src/tower-crew.js';
import { place } from './helpers.js';

const village = () => { const s = createState(7, 'normal', 'graupass'); s.gold = 9999; return s; };

test('every archer tower picture has a place for its bowman', () => {
  for (const path of [null, ...Object.keys(CONFIG.upgrades.archer)]) {
    const spot = crewSpot(buildingSpriteName('archer', path));
    assert.ok(spot, `bowman spot for ${path ?? 'base'}`);
    assert.ok(Math.abs(spot[0]) < 0.4 && spot[1] < 0 && spot[1] > -0.4, 'on the tower top, inside the picture');
  }
  assert.equal(crewSpot('tower-mage'), null, 'a mage tower has no bowman');
});

test('by day the bowman looks out and holds his bow; he turns now and then', () => {
  const s = village();
  const tower = place(s, 'archer', { x: -160, y: 160 });
  const faces = new Set();
  for (let now = 0; now < 60; now += 1) {
    const p = bowmanPose(s, tower, now);
    assert.equal(p.aim, false); assert.equal(p.draw, 0);
    faces.add(p.face);
  }
  assert.deepEqual([...faces].sort(), [-1, 1]);
});

test('at night the bowman aims at the nearest enemy in range and pulls as the tower reloads', () => {
  const s = village();
  const tower = place(s, 'archer', { x: -160, y: 160 });
  const def = buildingDef('archer', 1, null);
  s.phase = 'night';
  s.enemies = [{ x: tower.x + def.range + 40, y: tower.y }, { x: tower.x - def.range * 0.6, y: tower.y }];
  const pose = bowmanPose(s, tower, 0);
  assert.equal(pose.aim, true);
  assert.equal(pose.face, -1, 'turns to the enemy in range, not the one beyond it');
  tower.building.cd = def.interval;
  assert.equal(bowmanPose(s, tower, 0).draw, 0, 'right after the shot the bow is loose');
  tower.building.cd = 0.01;
  assert.ok(bowmanPose(s, tower, 0).draw > 0.95, 'just before the shot the bow is fully drawn');
  s.enemies = [{ x: tower.x + def.range + 40, y: tower.y }];
  assert.equal(bowmanPose(s, tower, 0).aim, false, 'nothing in range: no aim');
});

test('an archer tower keeps a straw target and an arrow barrel at its foot', () => {
  const s = village();
  const tower = place(s, 'archer', { x: -160, y: 160 });
  const props = villageProps(s, terrainOf(s));
  for (const kind of ['target', 'quiver']) {
    const p = props.find(q => q.kind === kind);
    assert.ok(p, kind);
    assert.ok(Math.hypot(p.x - tower.x, p.y - tower.y) < 50, `${kind} stands by the tower`);
  }
});

test('a mage tower has rune stones in its colour', () => {
  const s = village();
  const tower = place(s, 'mage', { x: -160, y: 160 });
  const R = THEME.village.tower.rune;
  let runes = villageProps(s, terrainOf(s)).filter(p => p.kind === 'rune');
  assert.ok(runes.length >= 2, 'at least two stones fit');
  assert.ok(runes.every(r => r.rune === R.base && Math.hypot(r.x - tower.x, r.y - tower.y) < 50));
  assert.ok(applyAction(s, { type: 'upgrade', slot: tower.id, path: 'frost' }).ok);
  runes = villageProps(s, terrainOf(s)).filter(p => p.kind === 'rune');
  assert.ok(runes.length >= 2 && runes.every(r => r.rune === R.frost), 'frost tower: blue glyphs');
});
