// SL-071 (QA-Spaß 06.12.): every milestone card shows what it does to THIS match – „Leben 4 → 5 nach Welle 35“,
// „Gold 685 → 1.085“, „5 Depots · nächstes 56 → 78 Gold“ – so the player can count before he picks. Pure: the
// values come from the same functions the match uses, once with the bonus taken (a shallow copy of the state).
import { CONFIG } from '../config.js';
import { waveCount, waveGroups, waveSpec, waveBonus, planned, planHp, mapHpFactor } from './waves.js';
import { levelHp } from './difficulty.js';
import { buildCost } from './talents.js';
import { recipeTime } from './tech.js';
import { modMul } from './modifiers.js';
import { pathCoverage } from './breach.js';
import { def } from './network.js';

const M = CONFIG.milestones;
// +1: a bigger value helps the player, −1: a smaller one helps.
const GOOD = { depotCost: -1, buildTime: 1, waveGold: 1, extraction: 1, bossHp: -1, enemySpeed: -1 };
const BOSS_LOOK = 30; // waves to look ahead for the next boss

/** First wave after the current one with a boss, within BOSS_LOOK waves (null without). */
export function nextBossWave(state) {
  for (let n = state.wave + 1; n <= state.wave + BOSS_LOOK; n++) {
    const g = waveGroups(n, state).find((x) => CONFIG.enemies[x.type].boss);
    if (g) return { wave: n, type: g.type };
  }
  return null;
}

/** HP of one boss of `type` in wave `num` (like spawnEnemy, without the Tross factor). */
function bossHp(state, num, type) {
  const hp = CONFIG.enemies[type].hp * waveSpec(num, state).hp * mapHpFactor(state.mapId, planned(num, state).at)
    * planHp(state, num) * levelHp(state);
  return Math.round(hp * modMul(state, 'bossHp'));
}

/** Raw goods per minute of all field works (finite fields that ran dry do not count). */
function rawRate(state) {
  let n = 0;
  let perMin = 0;
  for (const b of state.buildings) {
    if (!def(b.type).terrain || b.status === 'depleted') continue;
    n++;
    perMin += 60 / recipeTime(state, b);
  }
  return { n, perMin };
}

/**
 * What bonus `id` changes in this match: [{ kind, good, from, to, n?, wave? }], gains first. kind names the text
 * (main.js milestoneLine). Rows without a number in this match (no works, no tower, no boss ahead) are left out.
 */
export function milestoneDelta(state, id) {
  const p = M.pool[id];
  if (!p) return [];
  const after = { ...state, milestones: [...(state.milestones ?? []), id] };
  const rows = [];
  if (p.lifeEvery) {
    const k = Math.max(0, state.wave - waveCount(state));
    rows.push({ kind: 'lives', good: true, from: state.lives, to: state.lives + 1, wave: waveCount(state) + (Math.floor(k / p.lifeEvery) + 1) * p.lifeEvery });
  }
  if (p.gold) rows.push({ kind: 'gold', good: true, from: state.gold, to: state.gold + p.gold });
  const boss = (p.bossFp || p.effects?.bossHp) ? nextBossWave(state) : null;
  if (p.bossFp) rows.push({ kind: 'bossFp', good: true, from: Math.floor(state.fp), to: Math.floor(state.fp) + p.bossFp, wave: boss?.wave ?? null });
  for (const [key, f] of Object.entries(p.effects ?? {})) {
    const good = (f > 1) === (GOOD[key] > 0);
    let row = null;
    if (key === 'depotCost') {
      const n = state.buildings.filter((b) => b.type === 'depot').length;
      row = { from: buildCost(state, 'depot'), to: buildCost(after, 'depot'), n };
    } else if (key === 'buildTime') {
      row = { from: Math.round(CONFIG.waves.buildSeconds * modMul(state, 'buildTime')), to: Math.round(CONFIG.waves.buildSeconds * modMul(after, 'buildTime')) };
    } else if (key === 'waveGold') {
      const base = waveBonus(state.wave + 1, state);
      row = { from: Math.round(base * modMul(state, 'waveGold')), to: Math.round(base * modMul(after, 'waveGold')) };
    } else if (key === 'extraction') {
      const a = rawRate(state);
      if (a.n) row = { from: a.perMin, to: rawRate(after).perMin, n: a.n };
    } else if (key === 'bossHp') {
      if (boss) row = { from: bossHp(state, boss.wave, boss.type), to: bossHp(after, boss.wave, boss.type), wave: boss.wave };
    } else if (key === 'enemySpeed') {
      const s = pathCoverage(state).inReach;
      if (s > 0) row = { from: s, to: s / f };
    }
    if (row) rows.push({ kind: key, good, ...row });
  }
  return rows.sort((a, b) => Number(b.good) - Number(a.good));
}
