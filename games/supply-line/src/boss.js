// SL-025: boss announcement and entrance – pure data for the boss card (no DOM).
import { CONFIG } from './config.js';
import { isOver } from './sim/state.js';
import { waveCount, waveGroups } from './sim/waves.js';
import { getMap, pointOnPath, routeLen } from './sim/map.js';
import { def, centerOf } from './sim/network.js';
import { towerStats, towerRange } from './sim/towers.js';
import { modMul } from './sim/modifiers.js';
import { t } from './i18n.js';

/**
 * Short facts of a boss for the card. hp (optional) comes first as a number (the UI formats it),
 * then armour, lives it costs and what it releases on death.
 */
export function bossFacts(type, hp = null) {
  const e = CONFIG.enemies[type];
  const facts = [];
  if (hp !== null) facts.push(Math.round(hp));
  if (e.armor) facts.push(t('Panzerung {n}', { n: e.armor }));
  facts.push(t('kostet {n} ♥', { n: e.leak }));
  if (e.spawnOnDeath) facts.push(t('lässt {what} frei', { what: e.spawnOnDeath.map(([k, n]) => `${n}× ${CONFIG.enemies[k].name}`).join(', ') }));
  return facts;
}

/** The boss of the next wave: { wave, type, facts } – or null (no boss, match over, no next wave). */
export function nextBoss(state) {
  const wave = state.wave + 1;
  if (isOver(state) || (wave > waveCount(state) && !state.endless)) return null;
  const g = waveGroups(wave, state).find((x) => CONFIG.enemies[x.type].boss);
  return g ? { wave, type: g.type, facts: [...bossFacts(g.type), t('Baue vor dem Ruf aus')] } : null;
}

/**
 * ART E3.1 boss bar: living bosses as rows (at most CONFIG.anim.boss.barMax, in spawn order) and the shown bosses
 * that left the map since the last call – fallen (a death effect with their id exists) or broke through.
 * `seen` (Set of ids shown last call) is updated. Returns { list: [{ id, type, frac, hp }], gone: [{ id, fallen }], first }.
 */
export function bossBar(state, seen) {
  const list = [];
  let first = null;
  for (const e of state.enemies) {
    if (e.hp <= 0 || !CONFIG.enemies[e.type].boss) continue;
    first ??= e;
    if (list.length < CONFIG.anim.boss.barMax) list.push({ id: e.id, type: e.type, frac: e.hp / e.maxHp, hp: e.hp, ...runOf(state, e) });
  }
  const gone = [];
  for (const id of seen) {
    if (list.some((b) => b.id === id)) continue;
    gone.push({ id, fallen: state.fx.some((f) => f.kind === 'death' && f.seed === id) });
    seen.delete(id);
  }
  for (const b of list) seen.add(b.id);
  return { list, gone, first };
}

const pt = { x: 0, y: 0 };
const runs = new Map(); // boss id -> { at, state, run }: the coverage check runs every CONFIG.anim.boss.runEvery sim seconds

function runOf(state, e) {
  let c = runs.get(e.id);
  if (!c || c.state !== state || state.time - c.at >= CONFIG.anim.boss.runEvery || state.time < c.at) {
    if (runs.size > 16) runs.clear();
    c = { at: state.time, state, run: bossRun(state, e) };
    runs.set(e.id, c);
    return c.run;
  }
  // between checks only the arrival time moves on
  return { ...c.run, eta: Math.max(0, c.run.eta - (state.time - c.at)) };
}

/**
 * QA-Spaß 05.12. (Leviathan walks 3.5 min alone over an open loop): what a boss costs and when it arrives.
 * { leak: lives it costs, eta: seconds to the gate at its own speed (stun and slow not counted),
 *   open: true when no tower that can hit it reaches the rest of its route – it has left the last tower behind }.
 */
export function bossRun(state, e) {
  const d = CONFIG.enemies[e.type];
  const map = getMap(state.mapId);
  const len = routeLen(map, e.route);
  const speed = d.speed * modMul(state, 'enemySpeed');
  const eta = speed > 0 ? Math.max(0, (len - e.pos) / speed) : Infinity;
  return { leak: d.leak, eta, open: !coversRest(state, map, e, len, !!d.air) };
}

/** Whether a tower that can hit this enemy reaches any point of its route ahead (sampled every runStep tiles). */
function coversRest(state, map, e, len, air) {
  const step = CONFIG.anim.boss.runStep;
  const towers = [];
  for (const b of state.buildings) {
    if (!def(b.type)?.tower) continue;
    const t = towerStats(b);
    if (air ? t.ground : t.air) continue;
    const c = centerOf(b);
    const r = towerRange(state, b, t);
    towers.push(c.x, c.y, r * r);
  }
  for (let p = e.pos; p <= len; p += step) {
    pointOnPath(map, p, pt, e.route);
    for (let i = 0; i < towers.length; i += 3) {
      const dx = pt.x - towers[i];
      const dy = pt.y - towers[i + 1];
      if (dx * dx + dy * dy <= towers[i + 2]) return true;
    }
  }
  return false;
}
