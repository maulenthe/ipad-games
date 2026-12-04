// Optional balance experiment: node --test games/supply-line/tests/endless-hq-timing.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { waveCount } from '../src/sim/waves.js';
import { validTalents } from '../src/sim/talents.js';
import { playBot } from './helpers.js';
import { SOLID_M } from './bots-messing.js';

test('measure whether postponing the optional HQ IV purchase changes survival', t => {
  const opts = { seed: 2, mapId: 'messingkueste', difficulty: 'easy', rules: 'campaign', spend: 'mixed', endless: true, untilWave: 55,
    talents: { quickCarriers: true, wideNet: true, fullTowers: true, bigHub: true, startGold: true, goodTools: true, cheapRaw: true, fieldLab: true, drill: true, bigMags: true, sharpEyes: true, cheapUpgrade: true, spareMag: true } };
  assert.deepEqual(validTalents(opts.talents, 30), opts.talents);
  const stages = CONFIG.endlessHQ.stages;
  function run(delay, patch = {}, reserve = true) {
    const first = { ...stages[0], ...patch };
    const locked = [first, stages[1]].map(stage => ({ ...stage, afterWave: Number.MAX_SAFE_INTEGER }));
    let bought = null;
    let max = 1;
    let checkpoint = null;
    const reserveUnits = CONFIG.endlessHQ.reserveUnits;
    try {
      CONFIG.endlessHQ.reserveUnits = reserve ? reserveUnits : 0;
      CONFIG.endlessHQ.stages = locked;
      const state = playBot(SOLID_M, { ...opts, onWave(s) {
        const hq = s.buildings.find(b => b.type === 'hq' && !b.outpost);
        if (s.endless && hq.level < 3) applyAction(s, { type: 'upgradeDepot', id: hq.id });
        if (delay !== null && s.endless && hq.level === 3 && s.wave >= waveCount(s) + delay) {
          // The bot normally auto-buys a full HQ: expose IV only for this deliberate choice.
          CONFIG.endlessHQ.stages = [first, locked[1]];
          try {
            const r = applyAction(s, { type: 'upgradeDepot', id: hq.id });
            if (r.ok) bought = { wave: s.wave, gold: Math.round(s.gold) };
          } finally { CONFIG.endlessHQ.stages = locked; }
        }
        max = Math.max(max, hq.level);
        if (s.wave === 44 && !checkpoint) {
          const towers = s.buildings.filter(b => CONFIG.buildings[b.type]?.tower);
          const depots = s.buildings.filter(b => CONFIG.buildings[b.type]?.depot && b.type !== 'hq');
          checkpoint = { shots: s.stats.shots, kills: s.stats.kills, shells: s.shells.length,
            shotsByType: Object.fromEntries([...new Set(towers.map(b => b.type))].map(type => [type, towers.filter(b => b.type === type).reduce((n, b) => n + b.shots, 0)])),
            ammunition: Object.fromEntries(towers.map(b => { const ammo = CONFIG.buildings[b.type].tower.ammo; return [`${b.type}:${b.col},${b.row}`, { stock: b.input[ammo] ?? 0, incoming: b.incoming[ammo] ?? 0 }]; })), towers: towers.length, tiers: towers.reduce((n, b) => n + (b.ups ?? []).reduce((a, v) => a + v, 0), 0),
            depots: depots.map(b => `${b.col},${b.row}:${b.level}`), spent: { ...s.stats.spent }, delivered: s.stats.delivered };
        }
      } });
      return { wave: state.wave, phase: state.phase, seconds: Math.round(state.time), bought, max, checkpoint };
    } finally { CONFIG.endlessHQ.stages = stages; CONFIG.endlessHQ.reserveUnits = reserveUnits; }
  }
  const control = run(null);
  const early = run(5);
  const later = run(8);
  const late = run(12);
  const old = CONFIG.buildings.hq.upgrades[1];
  const latePaidNoop = run(12, { radius: old.radius, throughput: old.throughput }, false);
  const lateFreeNoop = run(12, { radius: old.radius, throughput: old.throughput, cost: 0 }, false);
  const lateNoReserve = run(12, {}, false);
  const lateRadius = run(12, { throughput: old.throughput }, false);
  const lateThroughput = run(12, { radius: old.radius }, false);
  const differences = (left, right) => Object.keys(left.ammunition).flatMap(key => {
    const a = left.ammunition[key], b = right.ammunition[key];
    return b && (a.stock !== b.stock || a.incoming !== b.incoming) ? [{ key, control: a, changed: b }] : [];
  });
  t.diagnostic(`W44 Munition Radius: ${JSON.stringify(differences(control.checkpoint, lateRadius.checkpoint))}`);
  t.diagnostic(`W44 Munition Durchsatz: ${JSON.stringify(differences(control.checkpoint, lateThroughput.checkpoint))}`);
  const brief = ({ checkpoint, ...rest }) => rest;
  const counts = ({ ammunition, ...rest }) => rest;
  t.diagnostic(`W44 Bauten: Kontrolle ${JSON.stringify(counts(control.checkpoint))}; nur Radius ${JSON.stringify(counts(lateRadius.checkpoint))}; nur Durchsatz ${JSON.stringify(counts(lateThroughput.checkpoint))}`);
  t.diagnostic(`kein HQ IV: ${JSON.stringify(brief(control))}; früh: ${JSON.stringify(brief(early))}; später: ${JSON.stringify(brief(later))}; spät: ${JSON.stringify(brief(late))}; spät nur Kauf: ${JSON.stringify(brief(latePaidNoop))}; spät gratis ohne Wirkung: ${JSON.stringify(brief(lateFreeNoop))}; spät ohne Reserve: ${JSON.stringify(brief(lateNoReserve))}; nur Radius: ${JSON.stringify(brief(lateRadius))}; nur Durchsatz: ${JSON.stringify(brief(lateThroughput))}`);
  assert.equal(control.max, 3);
  for (const result of [early, later, late, latePaidNoop, lateFreeNoop, lateNoReserve, lateRadius, lateThroughput]) assert.ok(result.bought && result.max === 4, 'each strategy must buy HQ IV');
});
