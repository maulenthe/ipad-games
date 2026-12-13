// QA 04.12.: (1) Ausgeschöpft W8 – with the ammo running short the line of a new enemy names no tower.
// (2) Vorposten W11 – a tower behind a cut link names the cut, not a busy depot (cutOnWay).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork } from '../src/sim/network.js';
import { cutLink, cutOnWay } from '../src/sim/sabotage.js';
import { enemyAdvise, enemyLine } from '../src/hints.js';
import { linkAdvice } from '../src/sim/supply.js';

test('enemyAdvise: kein Turm-Rat, wenn die Munition laut Prognose nicht reicht', () => {
  assert.equal(enemyAdvise(false, true, false, false, false), true);
  assert.equal(enemyAdvise(false, true, false, false, true), false);
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  assert.doesNotMatch(enemyLine(s, 'shield', false), /baue|Armbr/);
});

test('Leere Felder: die Vorschau nennt die Ursache auf jeder Schwierigkeit', () => {
  // missingLink → depleted is covered in ausgeschoepft.test.js; here: the preview uses it without a build advice.
  assert.match(linkAdvice({ good: 'wood', maker: 'sawmill', offline: false, depleted: true }).text, /Feld ist leer/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/supplypreview.js', import.meta.url), 'utf8');
  assert.match(main, /fire \?\? sstep\?\.text \?\? broken \?\? null/);
  assert.match(main, /link && \(link\.depleted \|\| link\.offline\)/);
});

test('cutOnWay: Turm hinter einer gekappten Verbindung nennt den Schnitt', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.gold = 1e5;
  s.countdown = 1e6;
  for (const c of [9, 12, 15, 18, 21]) assert.ok(applyAction(s, { type: 'build', building: 'depot', col: c, row: 11 }).ok);
  const op = s.buildings.find((b) => b.outpost);
  const net = getNetwork(s);
  assert.equal(cutOnWay(s, op), null, 'no cut, nothing on the way');
  // Cut the link next to the outpost side: the outpost keeps its own network, the HQ side is behind the cut.
  const route = net.route(s.buildings.find((b) => b.type === 'hq' && !b.outpost).id, op.id);
  const a = route.at(-2);
  const b = route.at(-3);
  const link = net.links.find((l) => (l.a.id === a && l.b.id === b) || (l.a.id === b && l.b.id === a));
  assert.ok(link);
  cutLink(s, link.key, CONFIG.enemies.saboteur.saboteur.cut);
  const hit = cutOnWay(s, op);
  assert.ok(hit, 'the cut separates the outpost from the HQ side');
  assert.equal(hit.link.key, link.key);
  assert.ok(hit.left > 0);
  // Netz verständlich Teil 4: the panel row comes from feedcause.js (one model for towers, factories, lab, hall).
  const feed = readFileSync(new URL('../src/feedcause.js', import.meta.url), 'utf8');
  assert.match(feed, /out\.row = \[t\('Engpass'\), t\('Verbindung gekappt · noch \{n\} s', \{ n \}\), icons, 'warn'\];/);
});
