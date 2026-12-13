// ART R1 „Die Welle ist gehalten“ (moved out of main.js, Code-Atlas Scheibe 36): the moment after a held wave – light
// through the network, coins from the HQ into the gold counter, then the wave report; R2 homes move in with the coins.
// createHeldMoment(host) → { begin, waveStarts, update, since, gold, homes, fireTag, drawNet, flyFromHq }
//   host: { state: () => state, cam, ui: () => ui }
import { CONFIG } from './config.js';
import { worldToScreen } from './engine/camera.js';
import { getNetwork } from './sim/network.js';
import { waveCount } from './sim/waves.js';
import { startLives } from './sim/difficulty.js';
import { heldPlan, drawHeld, coinCount, homeCount, fireTag } from './heldfx.js';

export function createHeldMoment(host) {
  const T = CONFIG.world.tile;
  const { cam } = host;
  let held = null; // { of: state, at (s), plan, gold, coins, report, homesBefore } of the last held wave
  let homesMemo = { of: null, len: -1, n: 0 };
  const mine = () => held?.of === host.state();

  /** A wave ends held: the map shows it first (light, flag, coins); report and chip come after it, never over it. */
  function begin(report, homesBefore) {
    const state = host.state();
    held = { of: state, at: performance.now() / 1000, plan: heldPlan(state, getNetwork(state)), gold: state.lastBonus, coins: false, report, homesBefore };
  }

  /** ART R1: the deferred report of the held wave (once). */
  function heldReport() {
    if (!held?.report) return;
    const r = held.report;
    held.report = null;
    if (mine()) r();
  }

  /** A new wave: called before the moment was over – the report comes now (folded, as always), the counter jumps. */
  function waveStarts() {
    heldReport();
    if (held) held.gold = 0;
  }

  /** ART R1.4: k coins from the main HQ into the gold counter (call: the patina-ringed coin of the early call). */
  function flyFromHq(k, gold, call = false) {
    const hq = host.state().buildings.find((b) => b.type === 'hq' && !b.outpost);
    if (!hq || !k) return;
    const p = worldToScreen(cam, (hq.col + 1) * T, (hq.row + 1) * T);
    host.ui().flyCoins(p.x, p.y, k, gold, call);
  }

  /** ART R1 per frame: the coins leave the HQ at 0.8 s, the report comes at 1.6 s. Age of the moment or null. */
  function update(now) {
    if (!held || !mine()) return null;
    const H = CONFIG.anim.held;
    const age = now - held.at;
    if (!held.coins && age >= H.coins.at) {
      held.coins = true;
      if (host.state().phase === 'build') flyFromHq(coinCount(held.gold), held.gold);
    }
    if (age >= H.total) heldReport();
    return age;
  }

  /** ART R2: scenery groups lived in (one per 3 held waves without loss); the newest one moves in with the coins of R1. */
  function homes(now) {
    const state = host.state();
    const h = state.stats?.history ?? [];
    if (homesMemo.of !== state || homesMemo.len !== h.length) homesMemo = { of: state, len: h.length, n: homeCount(h, startLives(state), waveCount(state)) };
    if (mine() && now - held.at < CONFIG.anim.held.coins.at) return Math.min(held.homesBefore, homesMemo.n);
    return homesMemo.n;
  }

  /** QA-Spaß 13.12.: „🔥 9 Gegner zugleich · 1.240 Schaden“ over the flamer of the held wave (heldfx.js fireTag), or null. */
  function fireTagView(now) {
    const state = host.state();
    if (!mine() || state.phase !== 'build') return null;
    const f = state.stats?.history.at(-1)?.fire;
    return f ? fireTag(f, state.buildings.find((b) => b.id === f.id), now - held.at, T) : null;
  }

  /** ART R1: the Feierabend-Welle over the network (only in the build phase right after the hold). */
  function drawNet(c, now) {
    const state = host.state();
    if (held?.plan && mine() && state.phase === 'build' && !drawHeld(c, held.plan, now - held.at, T, cam.zoom, CONFIG.dayPlate.includes(state.mapId))) held.plan = null;
  }

  return {
    begin, waveStarts, update, homes, fireTag: fireTagView, drawNet, flyFromHq,
    since: (now) => (mine() ? now - held.at : null), // seconds since the hold (flag and arrows), null = none
    gold: () => held?.gold, // wave gold still on its way to the counter
  };
}
