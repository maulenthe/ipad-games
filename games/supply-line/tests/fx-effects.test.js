// ART.md F „Kämpfe mit Uhrwerk-Gefühl“ (src/fxview.js): death with a brass gear (bosses 3, net enemies a violet
// short-circuit instead), sparks only on armour, at most 40 effect parts (gears always stay), less near the overview.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import {
  fxAllowed, fxAlive, resetFx, spawnDeath, spawnSparks, noteFx, drawParticles, softPuff, KIND,
} from '../src/fxview.js';

const X = CONFIG.anim.fx;
const T = 48;

/** Canvas stand-in: counts drawing calls, keeps globalAlpha. */
function fakeCtx() {
  const calls = { fill: 0, stroke: 0, arc: 0 };
  const noop = () => {};
  return {
    calls, globalAlpha: 1, lineCap: 'butt', fillStyle: '', strokeStyle: '', lineWidth: 1,
    save: noop, restore: noop, translate: noop, rotate: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    ellipse: noop, arc() { calls.arc++; }, fill() { calls.fill++; }, stroke() { calls.stroke++; }, drawImage: noop,
  };
}

test('Tod: 6 Teile in Körperfarbe und ein Zahnrad', () => {
  resetFx();
  assert.equal(spawnDeath('runner', 100, 100, T, 0, 1, false), X.death.shards + 1);
});

test('Tod bei Tempo 3×: halb so viele Teile, das Zahnrad bleibt', () => {
  resetFx();
  assert.equal(spawnDeath('runner', 100, 100, T, 0, 1, true), Math.ceil(X.death.shards / 2) + 1);
});

test('Unter Zoom 0,7: Tod nur mit Zahnrad, keine Funken', () => {
  resetFx();
  assert.equal(spawnDeath('runner', 100, 100, T, 0, X.minZoom - 0.1, false), 1);
  spawnSparks(100, 100, 0, T, 0, X.minZoom - 0.1);
  assert.equal(fxAlive(), 1);
});

test('Boss: 3 Zahnräder, ein Messing-Ring und das Auge', () => {
  resetFx();
  const boss = Object.keys(CONFIG.enemies).find((k) => CONFIG.enemies[k].boss);
  assert.equal(spawnDeath(boss, 100, 100, T, 0, 1, false), X.death.shards + X.death.bossGears + 2); // ring + eye (POLISH 5)
});

test('Netz-Gegner sterben ohne Zahnrad, mit violettem Kurzschluss', () => {
  resetFx();
  assert.equal(spawnDeath('saboteur', 100, 100, T, 0, 1, false), X.death.shards + 1);
  assert.equal(THEME.fx.netZap, '#a27bc9');
});

test('Budget: höchstens 40 Effekt-Teile, Zahnräder kommen immer dazu', () => {
  resetFx();
  for (let i = 0; i < 20; i++) spawnDeath('runner', 100, 100, T, 0, 1, false);
  assert.equal(fxAlive(), X.maxParts + 20, '40 Teile plus 20 Zahnräder');
  assert.equal(fxAllowed(X.maxParts, KIND.SPARK), false);
  assert.equal(fxAllowed(X.maxParts, KIND.GEAR), true);
});

test('Teile laufen ab und geben ihren Platz frei', () => {
  resetFx();
  spawnDeath('runner', 100, 100, T, 0, 1, false);
  const ctx = fakeCtx();
  drawParticles(ctx, T, 0.1);
  assert.ok(ctx.calls.fill > 0);
  drawParticles(ctx, T, X.death.gearLife + 0.01);
  assert.equal(fxAlive(), 0);
});

test('Neue Treffer auf Panzer geben Funken, ungepanzerte Gegner nicht', () => {
  resetFx();
  const beetle = { id: 1, type: 'beetle', x: 3, y: 3, hp: 10 };
  const runner = { id: 2, type: 'runner', x: 5, y: 5, hp: 10 };
  const state = { enemies: [beetle, runner], fx: [{ kind: 'shot', id: 1, x: 1, y: 3, x2: 3, y2: 3, ttl: 0.1, max: 0.12 }] };
  assert.equal(noteFx(state, T, 0, 1, false), 0, 'alte Einträge eines neuen Spielstands zählen nicht');
  state.fx.push({ kind: 'shot', id: 2, x: 1, y: 5, x2: 5, y2: 5, ttl: 0.12, max: 0.12 });
  assert.equal(noteFx(state, T, 0.02, 1, false), 0, 'Läufer: kein Funke');
  state.fx.push({ kind: 'shot', id: 1, x: 1, y: 3, x2: 3, y2: 3, ttl: 0.12, max: 0.12 });
  assert.equal(noteFx(state, T, 0.04, 1, false), X.spark.n, 'Panzerkäfer: 3 Funken');
  assert.equal(noteFx(state, T, 0.06, 1, false), 0, 'jeder Eintrag nur einmal');
});

test('Mörser-Einschlag: Splitter und ein Brandfleck', () => {
  resetFx();
  const state = { enemies: [], fx: [] };
  noteFx(state, T, 0, 1, false);
  state.fx.push({ kind: 'blast', x: 4, y: 4, r: 1.2, ttl: 0.25, max: 0.25 });
  assert.equal(noteFx(state, T, 0.02, 1, false), X.blast.splinters);
});

test('Weicher Rauch: ohne Canvas ein Ersatzkreis, Deckkraft danach wie vorher', () => {
  const ctx = fakeCtx();
  ctx.globalAlpha = 0.8;
  softPuff(ctx, 10, 10, 8, 0.3, '#f1ede4');
  assert.equal(ctx.calls.fill, 1);
  assert.equal(ctx.globalAlpha, 0.8);
  softPuff(ctx, 10, 10, 8, 0, '#f1ede4');
  assert.equal(ctx.calls.fill, 1, 'unsichtbar = nichts zeichnen');
});

// Look „Die Feldkarte“ (28.12.): Geschosse und Spritzer sind Tinte auf Papier, vorher Gold auf dunklem Grund.
test('Farben nach ART F: Tinte, auf dem Papier deutlich zu sehen', () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  const paper = lum(THEME.board.edge.color) + 0.05;
  for (const k of ['bolt', 'spark', 'gear', 'impact', 'tracer']) assert.ok(paper / (lum(THEME.fx[k]) + 0.05) >= 3, `${k} auf Papier ≥ 3 : 1`);
  assert.ok(lum(THEME.flash) > 0.9 && THEME.flash !== '#ffffff', 'Treffer mischt mit Papierweiß, nie reines Weiß');
});
