import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { pointOnPath } from '../src/sim/map.js';
import { enemyAt, enemyInfo } from '../src/sim/enemy-info.js';
import { place } from './helpers.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';

function night() {
  const state = createState(42, 'normal', 'graupass');
  state.gold = 500;
  assert.ok(place(state, 'house', { x: -120, y: 120 }), 'a house to attack');
  state.wave.queue = [];
  assert.equal(applyAction(state, { type: 'startNight' }).ok, true);
  return state;
}
function enemy(state, d, type, hp) {
  const path = state.paths[0];
  const p = pointOnPath(path, d);
  const e = { id: state.nextId++, type, pathId: path.id, d, off: 0, x: p.x, y: p.y, ux: p.ux, uy: p.uy, hp, maxHp: 155, cd: 0, target: null, hit: 0 };
  state.enemies.push(e);
  return e;
}

test('a tap at night finds the nearest living enemy within reach', () => {
  const state = night();
  const near = enemy(state, 200, 'ogre', 100);
  const dead = enemy(state, 205, 'raider', 0);
  assert.equal(enemyAt(state, near.x + 10, near.y, 30), near);
  assert.equal(enemyAt(state, dead.x, dead.y, 1), null, 'a dead enemy is not found');
  assert.equal(enemyAt(state, near.x + 100, near.y + 100, 30), null);
});

test('the enemy card says kind, HP, what it does and which building answers it', () => {
  const state = night();
  const ogre = enemy(state, 200, 'ogre', 99.2);
  assert.deepEqual(enemyInfo(state, ogre), [TEXT.enemyCard.line(TEXT.enemies.ogre.name, 100, 155, TEXT.enemyCard.marches), TEXT.enemies.ogre.answer]);
  ogre.target = { kind: 'castle' };
  assert.ok(enemyInfo(state, ogre)[0].endsWith(TEXT.enemyCard.keep));
  const house = state.slots.find((s) => s.building?.type === 'house');
  ogre.target = { kind: 'slot', id: house.id };
  assert.ok(enemyInfo(state, ogre)[0].endsWith(TEXT.enemyCard.hits(TEXT.buildings.house.name)));
  ogre.way = { slot: 0, t: 0 };
  assert.ok(enemyInfo(state, ogre)[0].endsWith(TEXT.enemyCard.around));
  const king = enemy(state, 200, 'king', 100);
  assert.equal(enemyInfo(state, king)[1], TEXT.armor(CONFIG.enemies.king.armor));
  assert.match(enemyInfo(state, king)[2], /Stufe 3/);
  const raider = enemy(state, 220, 'raider', 10);
  assert.equal(enemyInfo(state, raider).length, 1, 'no answer line for a plain raider');
});
