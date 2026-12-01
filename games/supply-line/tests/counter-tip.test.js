// QA 2026-12-01: the defeat tip names only towers the player can build or research on this map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { towerAccess } from '../src/sim/tech.js';
import { counterTip } from '../src/sim/stats.js';

const TOWERS = Object.keys(CONFIG.buildings).filter((k) => CONFIG.buildings[k].category === 'tuerme');
// Every word that names a tower: full name, short name, plural and dative forms.
function namesOf(type) {
  const d = CONFIG.buildings[type];
  const out = new Set([d.name, d.short]);
  for (const key of ['plural', 'dative']) {
    for (const block of findForms(key)) if (block[type]) out.add(block[type]);
  }
  return [...out].filter((n) => n && n.length > 3);
}
function findForms(key, obj = CONFIG, out = []) {
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj)) {
    if (k === key && v && typeof v === 'object' && v.crossbow) out.push(v);
    else if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) findForms(key, v, out);
  }
  return out;
}
const mentions = (text, type) => namesOf(type).some((n) => text.includes(n));

test('no counter tip names a tower the map does not have', () => {
  for (const mapId of CONFIG.campaign.order) {
    for (const rules of ['campaign', 'classic']) {
      const s = createState(1, mapId, 'normal', rules);
      for (const enemy of Object.keys(CONFIG.enemies)) {
        const tip = counterTip(s, enemy);
        for (const t of TOWERS) {
          if (mentions(tip, t)) assert.notEqual(towerAccess(s, t), 'none', `${mapId}/${rules}/${enemy}: "${tip}" names ${t}`);
        }
      }
    }
  }
});

test('Kohlental campaign: swarm and beetle tips name the crossbow, not flamer or mortar', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(towerAccess(s, 'crossbow'), 'have');
  assert.equal(towerAccess(s, 'flamer'), 'none');
  assert.equal(towerAccess(s, 'mortar'), 'none');
  assert.match(counterTip(s, 'swarm'), /Armbrüste mit „Kadenz“/);
  assert.doesNotMatch(counterTip(s, 'swarm'), /Flammenwerfer/);
  assert.match(counterTip(s, 'beetle'), /Durchschlag/);
  assert.doesNotMatch(counterTip(s, 'beetle'), /Mörser/);
});

test('a tower that needs research on this map: the tip names the research', () => {
  const s = createState(1, 'messingkueste', 'normal', 'campaign');
  assert.equal(towerAccess(s, 'mortar'), 'research');
  assert.match(counterTip(s, 'beetle'), /erforsche „Kette B“ für Dampfmörser/);
  s.tech.chainB = true;
  assert.equal(towerAccess(s, 'mortar'), 'have');
  assert.match(counterTip(s, 'beetle'), /^Baue Dampfmörser/);
});
