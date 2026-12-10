import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawAirportScene, placeAt, placeRect } from '../src/drawing.js';
import { airportScene, newPart } from '../src/airport-view.js';
import { createNewGame } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { upgradePrice } from '../src/sim/airport.js';
import { int, money } from '../src/sim/format.js';

/** A canvas stand-in that records what is drawn and where. */
function recorder() {
  const ops = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === 'measureText') return (text) => ({ width: text.length * 8 }); // about 15 px bold text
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

test('free places name what they still need, and the next one is highlighted', () => {
  const state = createNewGame('free');
  const id = state.unlocked[0];
  const ladder = CONFIG.milestones;
  const at = (feature) => ladder.find(step => step.unlock === feature).passengers;
  let scene = airportScene(state, id);
  assert.equal(scene.notes.hub, 'ab ' + int(at('hubs')));
  assert.equal(scene.notes.runway, 'ab ' + int(at('airports')));
  assert.equal(scene.notes.marketing, 'ab ' + int(at('airports')));
  assert.equal(scene.next, 'runway', 'the lower threshold comes first');

  // Past the airport milestone the places show their price; the hub still waits for its milestone and routes.
  state.progress.milestone = ladder.findIndex(step => step.unlock === 'airports') + 1;
  state.cash = 1e9;
  scene = airportScene(state, id);
  assert.equal(scene.notes.runway, money(upgradePrice(id, state.airports[id].upgrades, 'runway')));
  assert.equal(scene.next, 'runway');
  state.progress.milestone = ladder.length;
  scene = airportScene(state, id);
  assert.match(scene.notes.hub, /^noch \d Route/);

  // A built part has no free place and no note.
  state.hubs.push(id);
  assert.equal(airportScene(state, id).notes.hub, undefined);

  // Only the next place is drawn in the accent colour.
  const accentStrokes = (s) => picture(s).split(';').filter(op => op === 'strokeStyle=' + THEME.color.accent).length;
  assert.equal(accentStrokes({ ...scene, next: null }), 0);
  assert.equal(accentStrokes(scene), 1);
});

test('the place text is as large as the panel text and wraps instead of squeezing', () => {
  const scene = { terminal: 1, runway: 0, marketing: 0, runwayMax: 2, hub: false, next: 'hub',
    notes: { hub: 'noch 2 Routen', marketing: '100 Tsd. €', runway: '60 Tsd. €' } };
  const { ctx, ops } = recorder();
  drawAirportScene(ctx, scene, { terminal: null });
  const sizes = ops.filter(op => op.startsWith('font=')).map(op => Number(op.match(/ (\d+)px/)[1]));
  assert.equal(Math.min(...sizes) >= 15, true, 'no text below the 15 px panel text');
  // "noch 2 Routen" does not fit 70 units: it breaks into two lines, the shorter pair wins.
  const texts = ops.filter(op => op.startsWith('fillText')).length;
  assert.equal(texts, 3 + 3 + 1, 'hub: name + 2 lines, advertising: name + 2 lines, runway: 1 line');
});

test('a tap on a free place finds it, built parts and empty concrete find nothing', () => {
  const scene = { terminal: 1, runway: 1, marketing: 0, runwayMax: 3, hub: false,
    notes: { hub: 'ab 12.000', marketing: '100 Tsd. €', runway: '60 Tsd. €' } };
  const centre = (part) => { const [x, y, w, h] = placeRect(scene, part); return [x + w / 2, y + h / 2]; };
  for (const part of ['hub', 'marketing', 'runway']) assert.equal(placeAt(scene, ...centre(part)), part);
  // The runway strip is thin, so a finger just above it still hits.
  const [rx, ry] = placeRect(scene, 'runway');
  assert.equal(placeAt(scene, rx + 10, ry - 4), 'runway');
  assert.equal(placeAt(scene, 20, 20), null);
  // A built hub is no free place: a tap there does nothing.
  const built = { ...scene, hub: true, notes: { marketing: '100 Tsd. €' } };
  assert.equal(placeAt(built, ...centre('hub')), null);
  // Places never overlap each other or the plate edge.
  const [hx, , hw] = placeRect(scene, 'hub');
  const [mx, , mw] = placeRect(scene, 'marketing');
  assert.equal(hx + hw < mx && mx + mw <= 304, true);
});
