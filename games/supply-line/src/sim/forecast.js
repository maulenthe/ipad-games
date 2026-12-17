// QA 2026-12-02 (Kupferschlucht W3): supply forecast for the next wave. The wave preview used to report only
// how the ammo held in the LAST wave, so an upgrade that eats more bolts showed green until the towers stood
// empty. The forecast plays the next wave on a copy of the state – with the player's current towers,
// upgrades and stocks, after the rest of the build phase – and measures how long the towers stand without ammo.
// Pure and deterministic (the copy carries the seeded RNG); main.js steps the job in slices across frames.
import { CONFIG } from '../config.js';
import { step } from './state.js';
import { startWave, waveCount } from './waves.js';
import { supplyCheck } from './stats.js';
import { armorCause, stormCause, broodCause, airCause } from './breach.js';
import { def } from './network.js';
import { ammoBalance, madeOf } from './supply.js';
import { crossbowRoom, towerRoom } from './challenge.js';
import { capOf } from './tech.js';
import { airStarve } from './airstarve.js';
import { getNetwork } from './network.js';

const DT = 1 / CONFIG.sim.tickRate;

/**
 * True when a forecast makes sense: build phase with a next wave. QA-SOFORT 17.12. (Rostfluss W2 without a tower:
 * „Munition reicht“ and no ✗ at the wave button, then W2 −11 ♥ and defeat in W3): also without a tower – the enemies
 * walk to the gate and the forecast counts the lives.
 */
export function forecastable(state) {
  if (state.phase !== 'build' || state.wave < CONFIG.forecast.fromWave) return false;
  return state.wave < waveCount(state) || !!state.endless;
}

/**
 * Key of everything the forecast depends on apart from the stocks (they are refreshed by time):
 * wave, network, buildings with their upgrades and modes, research.
 */
export function forecastKey(state) {
  let k = `${state.wave}|${state.netRev ?? 0}|${Object.keys(state.tech ?? {}).length}`;
  for (const b of state.buildings) k += `|${b.id}${b.ups ? `:${b.ups[0]}${b.ups[1]}` : ''}${b.mode ? `:${b.mode}` : ''}${b.paused ? 'p' : ''}${b.prio ? '*' : ''}${b.target ? `:${b.target}` : ''}`;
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

/**
 * QA 2026-12-02 (Rostfluss W12): the demand must not wander when the player only builds more production. A second
 * copy plays the same wave with full supply – every online tower is topped up before each tick – and measures
 * what the towers fire when they never stand empty. Production does not change this copy (the RNG drives only
 * the enemies), so build hint, upgrade card and wave preview show one demand from one source.
 */
export function topUp(s) {
  const net = getNetwork(s);
  for (const b of s.buildings) {
    const g = def(b.type).tower?.ammo;
    if (g && net.online(b)) b.input[g] = Math.max(b.input[g] ?? 0, capOf(s, b, g));
  }
}

/*
 * QA-SOFORT 14.12. (Frostsee: „zwei Antworten auf dieselbe Frage“) and 15.12. (Vorposten W17: „−11 ♥“ right after a
 * wave, „✓ hält“ 20 s later without a build – the stocks were still empty): the forecast plays the rest of the build
 * phase first, on every map – the match when you do nothing. forecastStart `now` forces the call-now copy (the call
 * button's price „jetzt“).
 */
function startCopy(state, wait, lead = 0) {
  const s = JSON.parse(JSON.stringify(state));
  s.hold = false;
  if (wait) return s;
  for (let t = 0; t < lead && s.phase === 'build'; t += DT) step(s, DT); // a tap `lead` seconds later (callRange)
  if (s.phase === 'build') startWave(s, false); // returns the early bonus (0 here), not success
  return s.phase === 'wave' ? s : null;
}

/**
 * Starts a forecast job for the next wave, or null when none makes sense. realOnly: skip the full-supply copy
 * (CEO 2026-12-02: the trial of a build advice needs only the lives, sim/trial.js). now: call the wave now instead of
 * waiting out the build phase. lead: call the wave this many seconds of build phase later.
 */
export function forecastStart(state, { realOnly = false, now = false, lead = 0 } = {}) {
  if (!forecastable(state)) return null;
  const wait = !now;
  const s = startCopy(state, wait, lead);
  if (!s) return null;
  // Both copies start from the same moment (the live state goes on while the job runs in slices).
  return { s, full: realOnly ? null : startCopy(state, wait), pre: [wait, wait], realDone: false, wave: state.wave + 1, ticks: 0, fullTicks: 0,
    used0: usedNow(s), made0: { ...(s.stats?.made ?? {}) }, done: false, failed: false };
}

/**
 * QA-SOFORT 14.12. (Frostsee W12: „jetzt ✗ −12 ♥“, the call cost 0 ♥): a close wave turns on half a second of carrier
 * timing (0 to −12 ♥ within 3 s). The call-now copies start at each of CONFIG.forecast.callLeads; this joins their
 * results: the worst one, with the best as `low` (lives) and `lowFatal`. null while none finished.
 */
export function callRange(results) {
  const res = results.filter(Boolean);
  if (!res.length) return null;
  const rank = (r) => (r.fatal ? Infinity : r.lives);
  // a joined range (steadyJoin) brings its own best end
  const lowRank = (r) => (r.low == null ? rank(r) : r.lowFatal ? Infinity : r.low);
  const worst = res.reduce((a, b) => (rank(b) > rank(a) ? b : a));
  const best = res.reduce((a, b) => (lowRank(b) < lowRank(a) ? b : a));
  return { ...worst, low: best.low ?? best.lives, lowFatal: best.low == null ? best.fatal : best.lowFatal };
}

/**
 * QA-SOFORT 16.12. (Kohlental W8, Eisenkessel W13: „✓ hält“ and „jetzt ✗ −3 ♥“ came and went every few seconds
 * without a tap): a close wave lands on both sides from round to round (carrier timing). rounds: the results of this
 * wave and this build (same forecast key); next joins them, the oldest drops out after `keep`. The range of the last
 * rounds stands (callRange) until newer rounds outgrow it. prev: the shown result, kept when the range is the same.
 */
export function steadyJoin(rounds, next, keep, prev = null) {
  rounds.push(next);
  while (rounds.length > keep) rounds.shift();
  const j = callRange(rounds);
  if (!prev || !j || prev.wave !== j.wave) return j;
  // a range inside the shown one that is only a little narrower keeps the shown one (no flip back and forth)
  const hi = (r) => (r.fatal ? Infinity : r.lives);
  const lo = (r) => (r.lowFatal ? Infinity : r.low ?? r.lives);
  const inside = hi(j) <= hi(prev) && lo(j) >= lo(prev);
  const narrower = (hi(prev) - hi(j)) + (lo(j) - lo(prev)); // NaN or Infinity when a fatal end changes
  return inside && narrower < CONFIG.forecast.steadyLives ? prev : j;
}

/** Advances copy k (0 real, 1 full supply) by one tick – the rest of the build phase first (pre); true when its wave is over. */
function tick(job, k) {
  const s = k ? job.full : job.s;
  if (job.pre[k]) {
    step(s, DT);
    if (s.phase === 'build') return false;
    job.pre[k] = false;
    return s.phase !== 'wave';
  }
  if (s.phase !== 'wave') return true;
  if (k) topUp(s);
  step(s, DT);
  return s.phase !== 'wave';
}

/**
 * Advances the job by at most n ticks: first the real copy, then the full-supply copy. Returns true when both
 * are done (wave over or tick cap reached).
 */
export function forecastStep(job, n) {
  if (job.done) return true;
  for (let i = 0; i < n; i++) {
    if (!job.realDone) {
      job.realDone = tick(job, 0);
      job.ticks++;
      if (job.ticks >= CONFIG.forecast.maxTicks) { job.done = true; job.failed = true; return true; }
      continue;
    }
    if (!job.full) { job.done = true; return true; }
    const over = tick(job, 1);
    job.fullTicks++;
    if (over || job.fullTicks >= CONFIG.forecast.maxTicks) { job.done = true; return true; }
  }
  return job.done;
}

/** Runs a job to its end in one go (tests, tools). */
export function forecastRun(state) {
  const job = forecastStart(state);
  if (!job) return null;
  while (!forecastStep(job, 1000));
  return forecastResult(state, job);
}

/** Ammo per minute that the towers of the full-supply copy fired, by good: { bolts: 281, … }. */
function fullNeeds(job) {
  const f = job.full;
  const minutes = (f?.waveTime ?? 0) / 60;
  if (!(minutes > 0)) return null;
  const used = {};
  for (const b of f.buildings) {
    const g = def(b.type).tower?.ammo;
    if (g) used[g] = (used[g] ?? 0) + (b.used?.[g] ?? 0) - (job.used0[b.id] ?? 0);
  }
  for (const g in used) used[g] = Math.round(used[g] / minutes);
  return used;
}

/**
 * Result of a finished job, same shape as supplyCheck plus { forecast: true, lives, fatal, needs } (lives the wave
 * would cost; fatal when the match would be lost; needs: ammo per minute by good with full supply, fullNeeds).
 * For a shortage also demand: { good, need, made } per minute – need with full supply, made by the chain
 * (ammoBalance). null when the job failed or did not reach the end of the wave.
 */
export function forecastResult(state, job) {
  if (!job?.done || job.failed) return null;
  const c = supplyCheck(job.s);
  if (!c || c.wave !== job.wave) return null;
  // QA 2026-12-02 (Kohlental W6/W7): the forecast also counts the lives the wave would cost. Green means
  // „I hold this wave“ only when the supply lasts AND no enemy reaches the gate. fatal: the match would end.
  const res = { ...c, forecast: true, lives: Math.max(0, state.lives - Math.max(0, job.s.lives)), fatal: job.s.lives <= 0, waveTime: job.s.waveTime ?? 0 };
  res.needs = fullNeeds(job);
  // QA-SOFORT 14.12. (Eisgang W23: „Türme zu schwach · Bolzen nur 18 % leer“, +6 Sägewerke held the wave with 15 ♥):
  // the lives the full-supply copy loses – when full ammo saves them, the ammo is the cause (breach.js forecastAmmoCause).
  res.fullLives = job.full?.phase === 'wave' ? null : job.full ? Math.max(0, state.lives - Math.max(0, job.full.lives)) : null;
  // QA-Spaß 07.12.: what the chain makes of each good the wave needs – a factory build answers with „Bolzen +60/min“.
  res.made = {};
  for (const g in res.needs ?? {}) res.made[g] = madeOf(state, g);
  res.armor = armorCause(job.s); // QA 08.12. (Vorposten W12): hits that bounce off, before „Bolzen fehlen“
  res.storm = res.lives > 0 ? stormCause(state, job.s) : null; // QA 08.12. (Hafenfestung W18): „✗ Sturm Nordtor“
  res.brood = res.lives > 0 ? broodCause(job.s, res.lives) : null; // QA 09.12. (Polarnacht W25): „✗ Dampfkoloss fällt zu spät“
  res.air = res.lives > 0 ? airCause(state, job.s, res.lives) : null; // QA-SOFORT 15.12. (Gletscher W20): „✗ Flieger brechen durch“
  // QA-SOFORT 15.12. (Gletscher W20, v0.358.5): the flak works gets no iron – „baue Flak“ alone is a dead end.
  res.starve = res.air ? airStarve(state, job.s, job.made0, (job.ticks * DT) / 60, res.needs) : null;
  if (c.ok) return res;
  // QA 07.12. (Frostsee W8): towers that stand (almost) the whole wave empty, and why at their maker.
  res.emptyIds = emptyIds(c, res.waveTime);
  res.empty = emptyCause(state, job.s, res.emptyIds);
  // QA-SOFORT 17.12. (Nordlager W4: „Schrapnell reicht“ beside a flak 52 s empty): what the works really made per minute.
  if (res.empty?.good) {
    const g = def(res.empty.type).tower.ammo;
    res.empty.made = Math.round(((job.s.stats?.made?.[g] ?? 0) - (job.made0[g] ?? 0)) / Math.max(1e-9, (job.ticks * DT) / 60));
  }
  const worst = state.buildings.find((b) => b.id === c.id);
  const good = c.ammo ?? (worst ? def(worst.type).tower?.ammo : null);
  if (!good) return res;
  const tower = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].tower?.ammo === good);
  const bal = tower ? ammoBalance(state, tower, res.needs) : null;
  if (bal && res.needs?.[good] != null) res.demand = { good, need: res.needs[good], made: bal.made };
  return res;
}

/** Ids of the towers empty for at least CONFIG.forecast.emptyShare of the forecast wave (supplyCheck list). */
export function emptyIds(c, waveTime) {
  if (!(waveTime > 0) || !Array.isArray(c?.list)) return [];
  const min = CONFIG.forecast.emptyShare * waveTime;
  return c.list.filter((x) => x.secs >= min).map((x) => x.id);
}

/**
 * QA 07.12. (Frostsee W8: „Die Flak bleibt leer, die Vorschau sagt ‚Bolzen öfter leer‘“): the tower type with the most
 * empty towers and the reason at the maker of its ammo in the copy `s` at the end of the wave.
 * { type, n, maker, good } – maker null: nobody makes the ammo; good: the input the maker lacks (null: it has its
 * inputs, the goods do not arrive). null without empty towers.
 */
export function emptyCause(state, s, ids) {
  if (!ids?.length) return null;
  const count = {};
  for (const id of ids) {
    const b = state.buildings.find((x) => x.id === id);
    if (b) count[b.type] = (count[b.type] ?? 0) + 1;
  }
  const type = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  if (!type) return null;
  const ammo = def(type).tower?.ammo;
  const maker = Object.keys(CONFIG.buildings).find((x) => CONFIG.buildings[x].recipe?.out?.[ammo]) ?? null;
  const out = { type, n: count[type], maker: null, good: null };
  if (!maker) return out;
  const net = getNetwork(s);
  const works = s.buildings.filter((b) => b.type === maker && net.online(b));
  if (!works.length) return { ...out, maker, none: true };
  const need = CONFIG.buildings[maker].recipe.in ?? {};
  // The input most short at the makers (lowest stock against one cycle) – Frostsee: iron before gas.
  let good = null;
  let least = Infinity;
  for (const g in need) {
    const have = Math.min(...works.map((b) => (b.input?.[g] ?? 0) / need[g]));
    if (have < 1 && have < least) { least = have; good = g; }
  }
  return { ...out, maker, good };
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
