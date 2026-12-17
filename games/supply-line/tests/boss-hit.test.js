// QA-Spaß 09.12. (Probe „Meisterstufe im Finale“, Polarnacht, 5/10: „die Wahl ist ein Quiz“): the tier-3 card counts
// against the armoured boss of the map, so the number decides and not the tip of the map card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { bossHit } from '../src/sim/combat.js';
import { upgradeDelta } from '../src/sim/towers.js';
import { bossLine, bossCompare } from '../src/infomodel.js';
import { tr } from '../src/i18n.js';

const polar = () => createState(1, 'polarnacht', 'normal', 'campaign');

test('bossHit: the hard line hits the colossus harder, the wide line does not', () => {
  const s = polar();
  const sharp = bossHit(s, 'crossbow', [2, 1], 0); // Scharfschütze
  assert.equal(sharp.type, 'colossus');
  assert.equal(sharp.armor, 4);
  assert.ok(sharp.hitTo >= sharp.hitFrom * 2, `${sharp.hitFrom} → ${sharp.hitTo}`);
  assert.ok(sharp.to < sharp.from, 'slower: less damage per minute …');
  assert.ok(sharp.hold > 1.8, '… but range 7,5 keeps the boss nearly twice as long in the fire');
  assert.equal(bossLine(sharp).up, true);
  // QA 12.12. (Nordlager W22): less per minute, but the green number is the damage per pass – and it rises
  assert.ok(sharp.passTo > sharp.passFrom * 1.5, `${sharp.passFrom} → ${sharp.passTo} per pass`);
  assert.match(bossLine(sharp).text, /^Gegen Dampfkoloss \(Panzerung 4\): ≈ [\d.]+ → [\d.]+ Schaden je Durchgang \(je Treffer 14 → 30\) · 1,9× so lange im Feuer$/);
  assert.equal(tr('en', 'Gegen {name} (Panzerung {a}): ≈ {pf} → {pt} Schaden je Durchgang', { name: 'steam colossus', a: 4, pf: '631', pt: '1,049' }),
    'Against the steam colossus (armor 4): ≈ 631 → 1,049 damage each time it passes');
  const hail = bossHit(s, 'crossbow', [1, 2], 1); // Bolzenhagel: more targets, the same bolt
  assert.equal(hail.hitTo, hail.hitFrom);
  const big = bossHit(s, 'mortar', [2, 1], 0); // Großkaliber
  assert.ok(big.hitTo > big.hitFrom * 2);
  assert.equal(bossHit(s, 'flak', [2, 1], 0), null, 'flak hits only flyers');
  assert.equal(bossHit(createState(1, 'polarnacht', 'normal', 'classic'), 'crossbow', [2, 1], 0), null, 'campaign only');
});

test('QA 10.12.: rate and smoke count against the boss – damage per minute and time in the fire', () => {
  const s = polar();
  const barrage = bossHit(s, 'mortar', [1, 2], 1); // Sperrfeuer: twice as fast, the same shell
  assert.equal(barrage.hitTo, barrage.hitFrom);
  assert.ok(barrage.to >= barrage.from * 1.9, `${barrage.from} → ${barrage.to} /min`);
  assert.equal(bossLine(barrage).up, true);
  const smoke = bossHit(s, 'mortar', [0, 0], 1); // Rauch: no more damage, but 40 % slower for 2 s (one shell every 2 s)
  assert.equal(smoke.to, smoke.from);
  assert.ok(Math.abs(smoke.hold - 1 / 0.6) < 0.01, `hold ${smoke.hold}`);
  const line = bossLine(smoke);
  assert.equal(line.up, true);
  assert.match(line.text, /^Gegen Dampfkoloss \(Panzerung 4\): ≈ [\d.]+ → [\d.]+ Schaden je Durchgang · 1,7× so lange im Feuer$/);
  const mines = bossLine(bossHit(s, 'mortar', [1, 1], 1)); // Haftminen: the shell stays, mines lie on the path
  assert.equal(mines.up, false);
  assert.match(mines.text, /Schaden\/min · dazu Minen auf dem Pfad$/);
  // every crossbow tier that adds shots per minute is green
  for (const ups of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    for (const p of [0, 1]) {
      const h = bossHit(s, 'crossbow', ups, p);
      if (h && h.to > h.from * 1.1) assert.equal(bossLine(h).up, true);
    }
  }
});

test('bossLine: one line in German and English; „bleibt gleich“ only when nothing changes against the boss', () => {
  const s = polar();
  const up = bossLine(bossHit(s, 'crossbow', [1, 0], 0)); // Durchschlag: the hit grows too
  assert.equal(up.up, true);
  assert.match(up.text, /^Gegen Dampfkoloss \(Panzerung 4\): [\d.]+ → [\d.]+ Schaden\/min \(je Treffer 5,5 → 14\)$/, up.text);
  const flat = bossLine({ type: 'colossus', armor: 4, hitFrom: 3, hitTo: 3, from: 546, to: 546, hold: 1 });
  assert.equal(flat.up, false);
  assert.match(flat.text, /546 Schaden\/min – bleibt gleich$/);
  assert.equal(bossLine(null), null);
  const v = { name: 'steam colossus', a: 4, from: '546', to: '1,540', hf: '5.5', ht: '14', h: '1.7' };
  assert.equal(tr('en', 'Gegen {name} (Panzerung {a}): {from} → {to} Schaden/min', v), 'Against the steam colossus (armor 4): 546 → 1,540 damage/min');
  assert.equal(tr('en', 'Gegen {name} (Panzerung {a}): {from} Schaden/min – bleibt gleich', v), 'Against the steam colossus (armor 4): 546 damage/min – no gain');
  assert.equal(tr('en', '(je Treffer {hf} → {ht})', v), '(5.5 → 14 per hit)');
  assert.equal(tr('en', '{h}× so lange im Feuer', v), '1.7× as long under fire');
});

test('tier II counts too: Durchschlag is the big step against the colossus (QA-Spaß 09.12.: 5,5 → 14 for 60 Gold)', () => {
  const s = polar();
  const pierce = bossHit(s, 'crossbow', [1, 0], 0);
  assert.equal(pierce.hitFrom, 5.5);
  assert.equal(pierce.hitTo, 14);
  assert.equal(bossLine(pierce).up, true);
  const splinter = bossHit(s, 'mortar', [1, 0], 0);
  assert.ok(splinter.to > splinter.from * 1.5, `${splinter.from} → ${splinter.to}`);
});

test('the card: every card where the match offers tier 3 (and every tier-3 card) carries the boss line, in the note slot', () => {
  const model = readFileSync(new URL('../src/infomodel.js', import.meta.url), 'utf8');
  assert.match(model, /top === U\.maxTier \|\| next\.tier === U\.maxTier \? bossLine\(bossHit\(/);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
  assert.match(ui, /p\.boss \? el\('div', \{ class: `bosshit/);
});

test('QA 12.12. (Nordlager W22): a green boss line never shows a falling number', () => {
  const s = createState(1, 'nordlager', 'normal', 'campaign');
  const num = (x) => +x.replace(/\./g, '').replace(',', '.');
  let green = 0;
  for (const type of ['crossbow', 'mortar', 'flamer', 'acidSprayer', 'flak', 'tesla']) {
    for (const ups of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 0], [0, 2]]) {
      for (const p of [0, 1]) {
        const l = bossLine(bossHit(s, type, ups, p));
        if (!l?.up) continue;
        green++;
        for (const [, a, b] of l.text.matchAll(/([\d.,]+) → ([\d.,]+)/g)) assert.ok(num(b) > num(a), l.text);
      }
    }
  }
  assert.ok(green > 5, `${green} green lines`);
});

test('QA-Spaß 10.12. (Polarnacht, „ich kaufe beide“): one line compares both paths against the boss, per pass', () => {
  const s = polar();
  const card = (name, ups, p) => ({ name, next: {}, boss: bossLine(bossHit(s, 'crossbow', ups, p)) });
  const cmp = bossCompare([card('Präzision', [1, 0], 0), card('Kadenz', [1, 0], 1)]);
  assert.equal(cmp.name, 'Dampfkoloss');
  assert.deepEqual(cmp.items.map((x) => x.name), ['Präzision', 'Kadenz']);
  for (const it of cmp.items) assert.match(it.pct, /^[+−][\d.]+ %$/);
  // Durchschlag (5,5 → 14 per hit) beats a faster bolt that bounces off the armour
  assert.equal(cmp.items[0].best, true);
  assert.equal(cmp.items[1].best, false);
  const gain = (p) => { const h = bossHit(s, 'crossbow', [1, 0], p); return Math.round((h.passTo / h.passFrom - 1) * 100); };
  assert.equal(cmp.items[0].pct, `+${gain(0)} %`);
  // only with two open paths, both with a boss line, and no mines (the mines are no number per pass)
  assert.equal(bossCompare([card('Präzision', [1, 0], 0), { name: 'Kadenz', next: null, boss: null }]), null);
  const mortar = (p) => ({ name: String(p), next: {}, boss: bossLine(bossHit(s, 'mortar', [1, 1], p)) });
  assert.equal(bossCompare([mortar(0), mortar(1)]), null, 'Haftminen');
  assert.equal(bossCompare(null), null);
  assert.equal(tr('en', '{name} (W{n})', { name: 'Steam colossus', n: 25 }), 'Steam colossus (W25)');
  assert.equal(tr('en', 'Wirkung jetzt'), 'Effect now');
  const ui = readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
  assert.match(ui, /class: 'bosscmp'/);
});

test('QA-Spaß 12.12. (Polarnacht, „zwei Prozentzahlen für dieselbe Wahl“): the table names Wirkung now and the boss wave', () => {
  const s = polar();
  s.wave = 14;
  const card = (type, ups, p) => ({ name: String(p), next: {}, delta: upgradeDelta(type, ups, p), boss: bossLine(bossHit(s, type, ups, p)) });
  const cmp = bossCompare([card('crossbow', [1, 0], 0), card('crossbow', [1, 0], 1)]);
  // the boss row says when it comes (Polarnacht: Dampfkoloss in wave 25)
  assert.equal(bossHit(s, 'crossbow', [1, 0], 0).wave, 25);
  assert.equal(cmp.label, 'Dampfkoloss (W25)');
  // the now row is the card's number (deltaList: Math.round((after / before − 1) × 100))
  for (const [i, it] of cmp.items.entries()) {
    const [a, b] = upgradeDelta('crossbow', [1, 0], i).power;
    assert.equal(it.now, `+${Math.round((b / a - 1) * 100)} %`);
  }
  // Mörser: Granate leads now, Splitter leads against the boss – the two rows lead on different paths
  const m = bossCompare([card('mortar', [0, 0], 0), card('mortar', [0, 0], 1)]);
  assert.deepEqual(m.items.map((x) => [x.nowBest, x.best]), [[true, false], [false, true]]);
  // after the boss wave the row has no wave
  s.wave = 25;
  assert.equal(bossCompare([card('crossbow', [1, 0], 0), card('crossbow', [1, 0], 1)]).label, 'Dampfkoloss');
  const ui = readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
  assert.match(ui, /cmp.nowLabel/, 'the now row names its wave (Jetzt (W9))');
});
