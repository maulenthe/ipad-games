// Balance 2026-12-01: in the campaign gold never pays for tier 3 in time, so „Meisterstufe“ was research
// without a use. The campaign stops at tier 2 (except the probe map Polarnacht, 09.12.); classic keeps tier 3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { applyAction } from '../src/sim/actions.js';
import { checkTowerUpgrade, topTier } from '../src/sim/towers.js';

const U = CONFIG.upgrades;

function withTower(rules, mapId = 'kohlental') {
  const s = createState(1, mapId, 'normal', rules);
  const t = makeBuilding(s, 'crossbow', 9, 5);
  t.ups = [2, 1];
  s.buildings.push(t);
  s.gold = 9999;
  s.fp = 9999;
  s.learned = Object.fromEntries((CONFIG.maps[mapId].campaign?.learn ?? []).map((st) => [st.id, true])); // every stage open
  return { s, t };
}

// Probe „Meisterstufe im Finale“ (09.12.): Polarnacht, the last map, offers it (tests/polarnacht.test.js).
const PROBE = 'polarnacht';
const MASTER = [PROBE, 'nordlager']; // rollout 12.12. (Spaß-Tor bleibt)

test('campaign: only the maps with „Meisterstufe“ (Polarnacht, Nordlager since 12.12.) offer it, research says no elsewhere', () => {
  for (const id of MASTER) {
    const p = createState(1, id, 'normal', 'campaign');
    p.fp = 9999;
    p.tech.ammoEff = true;
    assert.equal(applyAction(p, { type: 'research', node: U.tier3Tech }).ok, true, id);
    assert.equal(topTier(p), U.maxTier, id);
  }
  for (const id of CONFIG.campaign.order) {
    if (MASTER.includes(id)) continue;
    assert.ok(!CONFIG.maps[id].campaign.tech.includes(U.tier3Tech), id);
    const s = createState(1, id, 'normal', 'campaign');
    s.fp = 9999;
    s.tech.ammoEff = true;
    assert.equal(applyAction(s, { type: 'research', node: U.tier3Tech }).ok, false, id);
    assert.equal(topTier(s), U.otherMax, id);
  }
});

test('campaign: a tower stops at tier 2 – no tier 3 even with gold and research', () => {
  const { s, t } = withTower('campaign');
  s.tech[U.tier3Tech] = true; // an old save with the research
  const c = checkTowerUpgrade(s, t, 0);
  assert.equal(c.ok, false);
  assert.equal(c.rule, 'max');
  assert.equal(applyAction(s, { type: 'upgradeTower', id: t.id, path: 0 }).ok, false);
  assert.deepEqual(t.ups, [2, 1]);
  assert.equal(checkTowerUpgrade(s, t, 1).ok, true, 'tier 2 of the other path is still open');
});

test('classic: tier 3 stays with „Meisterstufe“', () => {
  const { s, t } = withTower('classic');
  assert.equal(topTier(s), U.maxTier);
  assert.equal(checkTowerUpgrade(s, t, 0).rule, 'tech');
  s.tech.ammoEff = true;
  assert.equal(applyAction(s, { type: 'research', node: U.tier3Tech }).ok, true);
  assert.equal(applyAction(s, { type: 'upgradeTower', id: t.id, path: 0 }).ok, true);
  assert.deepEqual(t.ups, [3, 1]);
});
