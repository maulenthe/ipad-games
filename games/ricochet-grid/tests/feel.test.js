// Sound, weight and haptics (v0.14): voice budget, mute switch, start only after a touch, hit-stop outside the sim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createMixer, createSound, toneLength } from '../src/sound.js';
import { createBuzz } from '../src/haptics.js';
import { createFx } from '../src/fx.js';
import { createState } from '../src/sim/state.js';
import { beginWave, hurt } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { bossAhead } from '../src/sim/waves.js';
import { setEmitter } from '../src/sim/events.js';
import { serialize } from '../src/sim/save-format.js';

const S = CONFIG.sound;

/** A stand-in for the AudioContext that counts what would sound. */
function fakeContext() {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; } });
  const node = (extra = {}) => ({ connect() {}, gain: param(), frequency: param(), Q: param(), pan: param(), ...extra });
  const ctx = { currentTime: 0, sampleRate: 8000, state: 'suspended', destination: node(), started: 0, resumed: 0,
    resume() { this.resumed++; this.state = 'running'; }, suspend() { this.state = 'suspended'; },
    createGain: () => node(), createBiquadFilter: () => node(), createStereoPanner: () => node(),
    createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
    createOscillator: () => node({ type: 'sine', start() { ctx.started++; }, stop() {} }),
    createBufferSource: () => node({ start() { ctx.started++; }, stop() {} }) };
  return ctx;
}
function memory() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; }

test('every tone is short and never loud: under 2 s, gain at most 0.35, the steady ones under 0.2 s', () => {
  for (const [kind, T] of Object.entries(S.tones)) {
    assert.ok(toneLength(T) < 2, `${kind} lasts ${toneLength(T)} s`);
    assert.ok(T.gain <= 0.35, `${kind} too loud`);
    for (const n of T.notes) assert.ok(n[4] >= 0.001, `${kind}: an attack under 1 ms clicks`);
  }
  for (const kind of ['bounce', 'hit', 'kill', 'block', 'big']) assert.ok(toneLength(S.tones[kind]) < 0.2, `${kind} sounds very often and must be short`);
  for (const f of S.scale) assert.ok(f * 2.76 < 4000, 'the bright partial of a bounce stays below 4 kHz (never shrill)');
});

test('100 hits in one second: never more voices than allowed, and every one gets quieter', () => {
  const mix = createMixer();
  let sounded = 0, first = 0, lastGain = 0;
  for (let i = 0; i < 100; i++) {
    const t = i / 100, g = mix.admit('hit', t);
    if (g) { sounded++; if (!first) first = g; lastGain = g; }
    assert.ok(mix.busy(t) <= S.tones.hit.max, `at ${t} s ${mix.busy(t)} voices`);
  }
  assert.ok(sounded <= 1 / S.tones.hit.gap + 1, `${sounded} hits sounded`);
  assert.ok(lastGain < first / 3, `the hundredth hit is quieter (${lastGain.toFixed(4)} vs ${first.toFixed(4)})`);
  // The same second, bounces and kills on top: all voices together stay within the budget.
  const all = createMixer();
  for (let i = 0; i < 300; i++) { const t = i / 300; all.admit(['hit', 'bounce', 'kill'][i % 3], t); assert.ok(all.busy(t) <= S.voices); }
});

test('a full budget leaves ordinary tones silent; an important one (core hit) takes the oldest voice', () => {
  const cfg = { ...S, voices: 2, tones: { a: { gain: 0.1, max: 9, gap: 0, notes: [[0, 'sine', 1, 1, 0.01, 1, 1]] }, core: { gain: 0.3, max: 1, gap: 0, prio: true, notes: [[0, 'sine', 1, 1, 0.01, 0.3, 1]] } } };
  const mix = createMixer(cfg);
  assert.ok(mix.admit('a', 0)); assert.ok(mix.admit('a', 0.01));
  assert.equal(mix.admit('a', 0.02), 0, 'no voice left');
  assert.ok(mix.admit('core', 0.03) > 0, 'the core hit is always heard');
  assert.equal(mix.busy(0.03), 2);
});

test('nothing sounds and no audio is made before the first touch', () => {
  let made = 0;
  const ctx = fakeContext();
  const snd = createSound({ storage: memory(), makeContext: () => { made++; return ctx; } });
  assert.equal(snd.play('kill', 100), false);
  snd.on('hit', 1, 1, 0, 0); snd.frame(0.04, true);
  assert.equal(made, 0, 'the AudioContext waits for a touch');
  assert.equal(snd.unlock(), true);
  assert.equal(made, 1); assert.equal(ctx.resumed, 1, 'a suspended context is woken inside the touch');
  snd.unlock();
  assert.equal(made, 1, 'one context for the whole visit');
  const before = ctx.started;
  assert.equal(snd.play('kill', 100), true);
  assert.ok(ctx.started > before);
  // A browser without Web Audio: the game goes on in silence.
  const none = createSound({ storage: memory(), makeContext: () => null });
  assert.equal(none.unlock(), false); assert.equal(none.play('kill'), false);
});

test('the mute switch silences everything and is remembered on the device', () => {
  const store = memory(), ctx = fakeContext();
  const snd = createSound({ storage: store, makeContext: () => ctx });
  snd.unlock();
  snd.setMuted(true);
  const before = ctx.started;
  assert.equal(snd.play('coreHit'), false);
  snd.on('bounce', 10, 10, 0, 2);
  assert.equal(ctx.started, before, 'a silent game makes no tone at all');
  assert.equal(store.m.get(`${CONFIG.save.slug}:mute`), '1');
  const again = createSound({ storage: store, makeContext: fakeContext });
  assert.equal(again.muted, true, 'the next visit starts silent');
  again.setMuted(false);
  assert.equal(createSound({ storage: store }).muted, false);
  // Storage that throws (private mode) never breaks the switch.
  const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  const s3 = createSound({ storage: broken });
  s3.setMuted(true); assert.equal(s3.muted, true);
});

test('the mute switch is not part of the save', () => {
  const s = createState(3);
  assert.ok(!/mute/i.test(serialize(s)));
});

test('a heavy blow is reported by the sim; small blows and burns are not', () => {
  const s = createState(4);
  beginWave(s);
  const seen = [];
  setEmitter((kind, x, y, a, b) => { if (kind === 'big') seen.push([a, b]); });
  try {
    const brute = spawnAt(s, 'brute', 300, 300, 0);
    hurt(s, brute, brute.maxHp * 0.1, 0);
    hurt(s, brute, brute.maxHp * 0.5, 0, true);
    assert.equal(seen.length, 0, 'a scratch and a burn have no weight');
    hurt(s, brute, brute.maxHp * 0.4, 0);
    assert.equal(seen.length, 1); assert.equal(seen[0][1], 0);
    const swarm = spawnAt(s, 'swarm', 400, 300, 0);
    hurt(s, swarm, 999, 0);
    assert.equal(seen.length, 1, 'a swarm enemy is too small for a heavy blow');
    const ram = spawnAt(s, 'ram', 500, 0, 0);
    hurt(s, ram, ram.maxHp * 0.35, 0);
    assert.deepEqual(seen[1], [ram.maxHp * 0.35, 1], 'a boss blow says so');
  } finally { setEmitter(null); }
});

test('hit-stop lives in the picture: short, at most every half second, the sim never waits for it', () => {
  const fx = createFx(), F = CONFIG.feel;
  fx.on('big', 100, 100, 55, 0);
  assert.equal(fx.freeze, F.stop);
  assert.ok(F.stop >= 0.03 && F.stop <= 0.06 && F.bossStop >= 0.03 && F.bossStop <= 0.06);
  fx.freeze = 0;
  fx.on('big', 100, 100, 55, 1);
  assert.equal(fx.freeze, 0, 'a second heavy blow at once does not stop the picture again');
  fx.update(F.stopGap);
  fx.on('big', 100, 100, 80, 1);
  assert.equal(fx.freeze, F.bossStop);
  // Number splinters: few, each with its number.
  const shown = fx.dmgs.filter(n => n.t < 1).map(n => n.text);
  assert.deepEqual(shown, ['55', '80']);
  // A boss falls: the picture holds its breath and jolts away from it, never more than 6 px (ART.md).
  fx.on('bossDown', 200, 420, 0, 50);
  assert.equal(fx.freeze, F.bossDown); assert.equal(fx.joltT, 0);
  assert.ok(Math.abs(fx.joltAng) < 1e-9, 'the boss stood left of the core: the picture moves right');
  for (const [amp] of Object.values(F.jolt)) assert.ok(amp <= 6);
  fx.reset();
  assert.equal(fx.dmgs.filter(n => n.t < 1).length, 0);
});

test('a boss is announced one second before it arrives, at its gate', () => {
  const s = createState(6);
  beginWave(s);
  s.rt.spawnAt = 0; s.rt.waveTick = 100;
  s.rt.spawns = [{ tick: 120, type: 'runner', edge: 0, t: 0.5 }, { tick: 150, type: 'ram', edge: 1, t: 0.3 }, { tick: 400, type: 'ram', edge: 2, t: 0.5 }];
  assert.equal(bossAhead(s, 30), -1, 'too early');
  assert.equal(bossAhead(s, 60), 1);
  s.rt.spawnAt = 2; s.rt.waveTick = 360;
  assert.equal(bossAhead(s, 60), 2);
  const fx = createFx();
  fx.on('bossWarn', 1200, 252, 1, 0);
  assert.equal(fx.warnT, 0); assert.equal(fx.warnEdge, 1);
});

test('buzz(kind): the shell first, else vibrate, never twice within the gap, unknown kinds do nothing', () => {
  const calls = [];
  const buzz = createBuzz({ nav: { vibrate: (p) => calls.push(p) }, shell: () => null });
  assert.equal(buzz('coreHit', 1), true);
  assert.deepEqual(calls, [CONFIG.haptics.kinds.coreHit]);
  assert.equal(buzz('flick', 1.01), false, 'too close');
  assert.equal(buzz('hit', 5), false, 'a plain hit never buzzes');
  const sent = [];
  const shell = createBuzz({ nav: { vibrate: () => calls.push('x') }, shell: () => ({ postMessage: (k) => sent.push(k) }) });
  shell('bossDown', 2);
  assert.deepEqual(sent, ['bossDown']); assert.equal(calls.length, 1);
  assert.equal(createBuzz({ nav: {}, shell: () => null })('star', 3), false, 'no haptics here: nothing breaks');
});
