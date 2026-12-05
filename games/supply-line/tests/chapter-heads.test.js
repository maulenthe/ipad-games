// H1 (Art 04.12.): the campaign starts each chapter with a head – picture, „KAPITEL I“, name, stars or lock line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/config.js';
import { campaignOrder, chapterHeads, chapterLine } from '../src/campaign.js';
import { EN } from '../src/lang/en.js';
import { tr } from '../src/i18n.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function maps(unlockedUpTo, marks = {}) {
  const order = campaignOrder();
  return order.map((id, i) => ({ id, unlocked: i <= unlockedUpTo, lockedBy: i > 0 ? `M${i}` : '', marks: marks[id] ?? {} }));
}

test('Kapitel I bis III: Karten 1–5, 6–10, Kapitel III ab Karte 11', () => {
  const heads = chapterHeads(maps(0), 'normal');
  assert.equal(heads.length, 3);
  assert.deepEqual(heads[0].maps, [0, 1, 2, 3, 4]);
  assert.deepEqual(heads[1].maps, [5, 6, 7, 8, 9]);
  assert.deepEqual(heads[2].maps, [10, 11, 12, 13, 14]);
  assert.equal(heads[2].soon, false);
  assert.equal(heads[2].locked, true);
  assert.equal(chapterLine(heads[2]), 'Gewinne zuerst M10');
  assert.equal(chapterHeads(maps(10), 'normal')[2].locked, false);
});

test('Sterne je Schwierigkeit, Sperre nennt die Karte davor', () => {
  const won = { win: true, lives: true, challenge: false };
  const heads = chapterHeads(maps(1, { kohlental: { normal: won, easy: { win: true } } }), 'normal');
  assert.equal(heads[0].got, 2);
  assert.equal(heads[0].max, 15);
  assert.equal(heads[0].locked, false);
  assert.equal(chapterLine(heads[0]), '★ 2 / 15 · 5 Karten');
  assert.equal(chapterHeads(maps(1, { kohlental: { easy: { win: true } } }), 'easy')[0].got, 1);
  assert.equal(heads[1].locked, true);
  assert.equal(chapterLine(heads[1]), 'Gewinne zuerst M5');
  assert.equal(chapterHeads(maps(5), 'normal')[1].locked, false);
});

test('Jedes Kapitel hat sein Titelbild im Repo und englische Texte', () => {
  for (const c of CONFIG.campaign.chapters) {
    assert.ok(existsSync(ROOT + c.image), c.image);
  }
  for (const key of ['KAPITEL {n}', 'Kommt bald', 'Gewinne zuerst {map}', '★ {got} / {max} · {n} Karten']) assert.ok(EN.text[key], key);
  assert.equal(tr('en', 'KAPITEL {n}', { n: 'II' }), 'CHAPTER II');
  assert.equal(EN.config.campaign.chapters.length, CONFIG.campaign.chapters.length);
  assert.ok(EN.config.campaign.chapters.every((c) => c.name));
});
