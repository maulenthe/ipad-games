// QA 2026-12-02 (Kupferschlucht W3): supply forecast for the next wave. The wave preview used to report only
// how the ammo held in the LAST wave, so an upgrade that eats more bolts showed green until the towers stood
// empty. The forecast plays the next wave on a copy of the state – with the player's current towers,
// upgrades and stocks, as if the wave were called now – and measures how long the towers stand without ammo.
// Pure and deterministic (the copy carries the seeded RNG); main.js steps the job in slices across frames.
import { CONFIG } from '../config.js';
import { step } from './state.js';
import { startWave, waveCount } from './waves.js';
import { supplyCheck } from './stats.js';
import { def } from './network.js';
import { ammoBalance } from './supply.js';
import { crossbowRoom, towerRoom } from './challenge.js';

const DT = 1 / CONFIG.sim.tickRate;

/** True when a forecast makes sense: build phase with a next wave and at least one tower. */
export function forecastable(state) {
  if (state.phase !== 'build' || state.wave < CONFIG.forecast.fromWave) return false;
  if (state.wave >= waveCount(state) && !state.endless) return false;
  return state.buildings.some((b) => def(b.type).tower);
}

/**
 * Key of everything the forecast depends on apart from the stocks (they are refreshed by time):
 * wave, network, buildings with their upgrades and modes, research.
 */
export function forecastKey(state) {
  let k = `${state.wave}|${state.netRev ?? 0}|${Object.keys(state.tech ?? {}).length}`;
  for (const b of state.buildings) k += `|${b.id}${b.ups ? `:${b.ups[0]}${b.ups[1]}` : ''}${b.mode ? `:${b.mode}` : ''}${b.paused ? 'p' : ''}${b.target ? `:${b.target}` : ''}`;
  return k;
}

/** Ammo each tower has used so far (by id), to measure the use in the forecast wave. */
function usedNow(s) {
  const m = {};
  for (const b of s.buildings) {
    const g = def(b.type).tower?.ammo;
    if (g) m[b.id] = b.used?.[g] ?? 0;
  }
  return m;
}

/** Starts a forecast job for the next wave, or null when none makes sense. */
export function forecastStart(state) {
  if (!forecastable(state)) return null;
  const s = JSON.parse(JSON.stringify(state));
  s.hold = false;
  startWave(s, false); // returns the early bonus (0 here), not success
  if (s.phase !== 'wave') return null;
  return { s, wave: s.wave, ticks: 0, used0: usedNow(s), done: false, failed: false };
}

/** Advances the job by at most n ticks. Returns true when it is done (wave over or tick cap reached). */
export function forecastStep(job, n) {
  if (job.done) return true;
  const s = job.s;
  for (let i = 0; i < n; i++) {
    if (s.phase !== 'wave') { job.done = true; return true; }
    step(s, DT);
    job.ticks++;
    if (job.ticks >= CONFIG.forecast.maxTicks) { job.done = true; job.failed = true; return true; }
  }
  if (s.phase !== 'wave') job.done = true;
  return job.done;
}

/** Runs a job to its end in one go (tests, tools). */
export function forecastRun(state) {
  const job = forecastStart(state);
  if (!job) return null;
  while (!forecastStep(job, 1000));
  return forecastResult(state, job);
}

/**
 * Result of a finished job, same shape as supplyCheck plus { forecast: true, lives, fatal } (lives the wave would
 * cost; fatal when the match would be lost). For a shortage also
 * demand: { good, need, made } per minute – what the towers would fire in this wave if they never
 * stood empty (use ÷ ready share ÷ wave minutes) and what the chain makes (ammoBalance). null when
 * the job failed or did not reach the end of the wave.
 */
export function forecastResult(state, job) {
  if (!job?.done || job.failed) return null;
  const c = supplyCheck(job.s);
  if (!c || c.wave !== job.wave) return null;
  // QA 2026-12-02 (Kohlental W6/W7): the forecast also counts the lives the wave would cost. Green means
  // „I hold this wave“ only when the supply lasts AND no enemy reaches the gate. fatal: the match would end.
  const res = { ...c, forecast: true, lives: Math.max(0, state.lives - Math.max(0, job.s.lives)), fatal: job.s.lives <= 0 };
  if (c.ok) return res;
  const worst = state.buildings.find((b) => b.id === c.id);
  const good = c.ammo ?? (worst ? def(worst.type).tower?.ammo : null);
  if (!good) return res;
  let used = 0;
  for (const b of job.s.buildings) {
    if (def(b.type).tower?.ammo !== good) continue;
    used += (b.used?.[good] ?? 0) - (job.used0[b.id] ?? 0);
  }
  const minutes = (job.s.waveTime ?? 0) / 60;
  const ready = c.lost != null ? Math.max(CONFIG.forecast.minReady, 1 - c.lost / 100) : 1;
  const tower = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].tower?.ammo === good);
  const bal = tower ? ammoBalance(state, tower) : null;
  if (minutes > 0 && bal) res.demand = { good, need: Math.round(used / ready / minutes), made: bal.made };
  return res;
}

/**
 * QA 2026-12-02 (Kohlental W6/W7): the step against lost lives when the supply holds (the towers lack firepower):
 * 'tower' / 'crossbow' – the gold buys another tower (at the crossbow limit of the challenge a tower of another
 * kind), 'upgrade' – at the tower limit or without gold for a tower. The preview runs the forecast again after
 * each step, so one tower at a time is enough.
 */
export function fireStep(state) {
  if (towerRoom(state) === 0) return 'upgrade';
  const cost = def('crossbow').cost;
  if (state.gold < cost) return 'upgrade';
  return crossbowRoom(state) === 0 ? 'tower' : 'crossbow';
}
