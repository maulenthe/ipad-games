// QA 06.12. (Säule 7): the endless end screen names Endlos II – chosen milestones and Dauerforschung levels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { summarize, endlessRun } from '../src/sim/stats.js';

test('endlessRun lists milestones with icon and Dauerforschung levels above 0', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  s.endless = true;
  s.milestones = ['fieldHospital', 'warBonds'];
  s.techLevel = { gunnery: 2, output: 0 };
  const run = endlessRun(s);
  assert.deepEqual(run.milestones.map((x) => x.name), [CONFIG.milestones.pool.fieldHospital.name, CONFIG.milestones.pool.warBonds.name]);
  assert.equal(run.milestones[0].icon, CONFIG.milestones.pool.fieldHospital.icon);
  assert.deepEqual(run.deep, [{ id: 'gunnery', name: CONFIG.tech.nodes.gunnery.name, level: 2 }]);
  assert.deepEqual(summarize(s).endlessRun, run);
});

test('a campaign end screen has no endless lines; an endless run without choices shows empty lists', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  assert.equal(summarize(s).endlessRun, null);
  s.endless = true;
  assert.deepEqual(summarize(s).endlessRun, { milestones: [], deep: [] });
});

test('QA 06.12.: milestone costs carry no second minus (the card puts „−“ in front already)', async () => {
  for (const [id, m] of Object.entries(CONFIG.milestones.pool)) assert.ok(!/−\s*\d/.test(m.minus), `${id}: ${m.minus}`);
  const { readFileSync } = await import('node:fs');
  const en = readFileSync(new URL('../src/lang/en.js', import.meta.url), 'utf8');
  assert.ok(!/minus: '[^']*−\s*\d/.test(en), 'English milestone costs');
});
