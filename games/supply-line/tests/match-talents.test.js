// Kommandant in der Partie: HUD badge and goal card show the talents of the running match (Design-Grundsatz 8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { matchTalents, talentRows, talentBadge } from '../src/commander.js';
import { goalModel } from '../src/campaign.js';

const ALL = Object.fromEntries(CONFIG.commander.branches.flatMap((br) => br.nodes.map((id) => [id, true])));

test('no talents: no badge, no rows', () => {
  assert.equal(talentBadge({}), null);
  assert.equal(talentBadge(undefined), null);
  assert.deepEqual(matchTalents({}), []);
  assert.deepEqual(talentRows(null), []);
});

test('talents in branch order with branch icon and before → after number', () => {
  const list = matchTalents({ drill: true, quickCarriers: true });
  assert.deepEqual(list.map((t) => t.id), ['quickCarriers', 'drill']);
  assert.equal(list[0].icon, 'depot');
  assert.equal(list[1].icon, 'crossbow');
  assert.match(list[1].delta.text, /→/);
});

test('the goal card groups by branch: at most 3 rows, even with all 15 talents', () => {
  const rows = talentRows(ALL);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => r.count), [5, 5, 5]);
  assert.match(rows[0].names, /^Flinke Träger · Weites Netz/);
  const one = talentRows({ wideNet: true, quickCarriers: true });
  assert.deepEqual(one, [{ icon: 'depot', name: 'Logistik', count: 2, names: 'Flinke Träger · Weites Netz', items: [
    { name: 'Flinke Träger', label: 'Träger', text: '6 → 6,9 Felder/s' },
    { name: 'Weites Netz', label: 'Netzradius HQ', text: '4 → 4,5 Felder' },
  ] }]);
});

test('the HUD badge counts the talents and shows the icon of the strongest branch', () => {
  assert.deepEqual(talentBadge({ drill: true, bigMags: true, quickCarriers: true }), { count: 3, icon: 'crossbow' });
  assert.deepEqual(talentBadge(ALL).count, 15);
  const m = goalModel({ done: 0, running: false, total: 10, lives: 20, startLives: 20, talents: talentBadge({ drill: true }) });
  assert.deepEqual(m.talents, { count: 1, icon: 'crossbow' });
  assert.equal(goalModel({ done: 0, running: false, total: 10, lives: 20, startLives: 20 }).talents, null);
});

test('ui: badge in the goal button, talent list in the goal card', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /class: 'goal-cmd hidden'/);
  assert.match(ui, /goalCmd\.classList\.toggle\('hidden', !m\.talents\)/);
  assert.match(ui, /class: 'cmd-match'/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.goal-cmd \{/);
  assert.match(css, /\.cmd-match-row \{/);
});

// QA 2026-12-02: every screen shows the numbers the player really plays with (difficulty + talents).
test('start gold follows the difficulty: tree, goal card and menu blurb', async () => {
  const { nodeDelta, levelWithTalents, commanderModel } = await import('../src/commander.js');
  const { level } = await import('../src/sim/difficulty.js');
  assert.equal(nodeDelta('startGold').text, '260 → 300 Gold');
  assert.equal(nodeDelta('startGold', 'easy').text, '320 → 360 Gold');
  assert.equal(nodeDelta('startGold', 'easy').label, 'Startgold Leicht');
  const card = talentRows({ startGold: true }, 'easy');
  assert.deepEqual(card[0].items[0], { name: 'Startkapital', label: 'Startgold Leicht', text: '320 → 360 Gold' });
  const tree = commanderModel({ kohlental: { easy: { win: true } } }, { startGold: true }, 'easy');
  assert.equal(tree.branches[1].nodes[0].delta.text, '320 → 360 Gold');
  // menu: „260 Gold + 40 Startkapital“, without the talent unchanged
  assert.match(levelWithTalents(level('normal'), { startGold: true }).blurb, /260 Gold \+ 40 Startkapital\./);
  assert.match(levelWithTalents(level('iron'), { startGold: true }).campaignBlurb, /260 Gold \+ 40 Startkapital\./);
  assert.match(levelWithTalents(level('easy'), { startGold: true }).blurb, /320 Gold \+ 40 Startkapital\./);
  assert.deepEqual(levelWithTalents(level('normal'), {}), level('normal'));
  assert.equal(levelWithTalents(level('normal'), { wideNet: true }).blurb, level('normal').blurb);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /r\.items\.map\(\(i\) => el\('small'/);
});
