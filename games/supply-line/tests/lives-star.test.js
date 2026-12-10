// Spielgefühl v0.49.0: the lives star shows when it is at risk and when it is lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { level } from '../src/sim/difficulty.js';
import { goalModel, livesForStar, livesStarNotice, livesStarState, livesStarText, livesToSpare } from '../src/campaign.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';

test('lives star: safe, then risk a few lives above the limit, then lost', () => {
  const start = 20;
  const keep = livesForStar(start); // 15
  const warn = Math.ceil(CONFIG.campaign.stars.warnShare * start);
  assert.equal(livesStarState(start, start), 'safe');
  assert.equal(livesStarState(keep + warn, start), 'safe');
  assert.equal(livesStarState(keep + warn - 1, start), 'risk');
  assert.equal(livesStarState(keep, start), 'risk', 'still kept at the limit');
  assert.equal(livesStarState(keep - 1, start), 'lost');
  assert.equal(livesToSpare(keep + 2, start), 2);
  assert.equal(livesToSpare(keep, start), 0);
  assert.equal(livesToSpare(keep - 3, start), 0);
});

test('lives star: risk on every difficulty leaves at least one life of warning', () => {
  for (const d of CONFIG.difficulty.order) {
    const start = level(d).lives;
    assert.ok(start > 0, d);
    const keep = livesForStar(start);
    assert.equal(livesStarState(keep, start), 'risk', d);
    assert.equal(livesStarState(start, start), 'safe', d);
  }
});

test('lives star texts: one toast when it comes into risk, one when it is lost', () => {
  const start = 20;
  const keep = livesForStar(start);
  assert.equal(livesStarText('safe', 'risk', keep + 2, start), '★ Leben-Stern in Gefahr: Du darfst noch 2 ♥ verlieren.');
  assert.equal(livesStarText('safe', 'risk', keep, start), '★ Leben-Stern in Gefahr: Du darfst kein ♥ mehr verlieren.');
  assert.equal(livesStarText('risk', 'lost', keep - 1, start), `★ Leben-Stern verloren: Du hast weniger als ${keep} ♥.`);
  assert.equal(livesStarText('safe', 'lost', keep - 4, start), `★ Leben-Stern verloren: Du hast weniger als ${keep} ♥.`);
  assert.equal(livesStarText('risk', 'risk', keep, start), null);
  assert.equal(livesStarText('lost', 'risk', keep, start), null, 'no toast backwards');
});

test('goal model carries the lives-star state and the running flag', () => {
  const g = goalModel({ done: 3, running: true, total: 14, lives: 16, startLives: 20 });
  assert.equal(g.livesState, 'risk');
  assert.equal(g.running, true);
  assert.equal(g.marks.lives, true, 'a star at risk is still won');
  assert.equal(goalModel({ done: 3, running: false, total: 14, lives: 14, startLives: 20 }).livesState, 'lost');
});

test('HUD: the risk star glows, a lost star falls, both calm with reduced motion', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.goal-stars i\.life\.risk \{[^}]*animation: star-risk/);
  assert.match(css, /\.goal-stars i\.life\.drop \{[^}]*animation: star-drop/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.goal-stars i\.life\.risk/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /watchLivesStar\(ui\.setGoal\(hudGoal\(state, endlessBase\)\)\)/);
});

// QA 2026-12-02 (Kohlental W4): the last enemies reach the gate in the frame the wave ends.
// The star is lost while the phase is already 'build' – the notice must still come.
function runWave(lives) {
  const s = createState(1);
  const start = level(s.difficulty).lives;
  if (lives != null) s.lives = lives;
  applyAction(s, { type: 'startWave' });
  let last = livesStarState(s.lives, start);
  const flips = [];
  let leaks = [];
  for (let i = 0; i < 20000 && s.phase === 'wave'; i++) {
    const before = s.lives;
    step(s, 1 / 30);
    if (s.lives < before) leaks.push(before - s.lives);
    const now = livesStarState(s.lives, start);
    if (now !== last) flips.push({ phase: s.phase, from: last, to: now, lives: s.lives });
    last = now;
  }
  return { s, start, flips, lost: leaks.reduce((a, b) => a + b, 0), lastLeak: leaks.at(-1) };
}

test('lives star lost with the last leak of a wave still shows (phase already build)', () => {
  const dry = runWave(null); // no towers: every enemy reaches the gate
  assert.ok(dry.lost > 0 && dry.lastLeak > 0);
  const keep = livesForStar(dry.start);
  const run = runWave(keep - 1 + dry.lost); // the last leak takes the star
  assert.equal(run.s.phase, 'build');
  const flip = run.flips.find((f) => f.to === 'lost');
  assert.ok(flip, 'the star is lost in this wave');
  assert.equal(flip.phase, 'build', 'scenario: wave already ended in the same frame');
  assert.equal(livesStarNotice(flip.phase, flip.from, flip.to, flip.lives, run.start), `★ Leben-Stern verloren: Du hast weniger als ${keep} ♥.`);
});

test('lives star notice: only in wave and build phase', () => {
  assert.equal(livesStarNotice('wave', 'safe', 'risk', 17, 20), livesStarText('safe', 'risk', 17, 20));
  assert.equal(livesStarNotice('lost', 'risk', 'lost', 0, 20), null, 'defeat has its own end window');
  assert.equal(livesStarNotice('won', 'risk', 'lost', 14, 20), null);
});

test('wave report names the lost lives star', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/reportview.js', import.meta.url), 'utf8');
  assert.match(ui, /m\.starLost \? \[el\('span', \{ class: 'rp-starlost' \}, t\('★ Leben-Stern verloren'\)\)\]/);
});
