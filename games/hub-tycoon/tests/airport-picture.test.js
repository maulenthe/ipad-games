import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawAirportScene } from '../src/drawing.js';
import { airportScene, newPart } from '../src/airport-view.js';
import { createNewGame } from '../src/sim/state.js';

/** A canvas stand-in that records what is drawn and where. */
function recorder() {
  const ops = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { ops.push(`${String(key)}(${args.map(a => typeof a === 'number' ? Math.round(a) : '').join(',')})`); };
    },
    set(target, key, value) {
      target[key] = value;
      if (key !== 'globalAlpha') ops.push(`${String(key)}=${Array.isArray(value) ? 'dash' : value}`);
      return true;
    },
  });
  return { ctx, ops };
}

function picture(scene) {
  const { ctx, ops } = recorder();
  drawAirportScene(ctx, scene, { terminal: null });
  return ops.join(';');
}

test('every upgrade and the hub change the airport picture', () => {
  const base = { terminal: 0, runway: 0, marketing: 0, runwayMax: 3, hub: false };
  const before = picture(base);
  for (const change of [{ terminal: 1 }, { terminal: 2 }, { runway: 1 }, { runway: 2 }, { marketing: 1 }, { hub: true }]) {
    assert.notEqual(picture({ ...base, ...change }), before, JSON.stringify(change));
  }
  // Higher terminal levels draw a bigger building than lower ones.
  assert.notEqual(picture({ ...base, terminal: 2 }), picture({ ...base, terminal: 3 }));
});

test('free runway places of a city show as outlines, one per level', () => {
  const dashes = (scene) => picture(scene).split(';').filter(op => op.startsWith('setLineDash')).length;
  const none = { terminal: 0, runway: 0, marketing: 1, runwayMax: 2, hub: true };
  assert.equal(dashes(none), 2);
  assert.equal(dashes({ ...none, runway: 1 }), 1);
  assert.equal(dashes({ ...none, runway: 2 }), 0);
});

test('the picture reads the city state and fades in only what was just built', () => {
  const state = createNewGame('free');
  const id = state.unlocked[0];
  const scene = airportScene(state, id);
  assert.equal(scene.runwayMax > 0, true);
  assert.equal(newPart(null, scene), null);
  assert.equal(newPart(scene, scene), null);
  assert.equal(newPart(scene, { ...scene, runway: scene.runway + 1 }), 'runway');
  assert.equal(newPart(scene, { ...scene, hub: true }), 'hub');
});
