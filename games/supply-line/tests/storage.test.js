import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from '../src/engine/storage.js';
import { createSaver } from '../src/engine/save.js';
import { createState } from '../src/sim/state.js';
import { langInputs } from '../src/lang/pick.js';

function memory() {
  const values = new Map();
  return { values, getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
}

test('saves, backups, records and settings share an injectable storage boundary', () => {
  const device = memory();
  const storage = createStorage(() => device);
  const saver = createSaver('supply-line', storage);
  const first = createState(123);
  const second = createState(123);
  second.gold = first.gold + 20;
  assert.equal(saver.save(first), true);
  assert.equal(saver.save(second), true);
  assert.equal(saver.load().gold, second.gold);
  saver.saveMeta({ lang: 'en', tipsOn: false, best: { kohlental: { normal: { wave: 5 } } } });
  assert.equal(saver.loadMeta({}).best.kohlental.normal.wave, 5);
  assert.equal(langInputs('supply-line', storage).stored, 'en');
  assert.equal(saver.loadMeta({}).tipsOn, false);
  device.setItem('supply-line:save', '{broken');
  assert.equal(saver.load().gold, first.gold);
  saver.clear();
  assert.equal(saver.load(), null);
  assert.equal(saver.loadMeta({}).lang, 'en');
});

test('unavailable or throwing storage never interrupts a match or language selection', () => {
  for (const provider of [() => null, () => { throw new Error('denied'); }, () => ({
    getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); }, removeItem() { throw new Error('denied'); },
  })]) {
    const storage = createStorage(provider);
    const saver = createSaver('supply-line', storage);
    assert.equal(saver.save(createState(1)), false);
    assert.equal(saver.load(), null);
    assert.deepEqual(saver.loadMeta({ tipsOn: true }), { tipsOn: true });
    assert.doesNotThrow(() => saver.saveMeta({ lang: 'en' }));
    assert.doesNotThrow(() => saver.clear());
    assert.equal(langInputs('supply-line', storage).stored, null);
  }
});

test('a failed backup write leaves the previous main save intact', () => {
  const device = memory();
  const storage = createStorage(() => device);
  const saver = createSaver('supply-line', storage);
  const first = createState(9);
  assert.equal(saver.save(first), true);
  const originalSet = device.setItem;
  device.setItem = (key, value) => {
    if (key.endsWith(':save-backup')) throw new Error('quota');
    originalSet(key, value);
  };
  const next = createState(9);
  next.gold += 10;
  assert.equal(saver.save(next), false);
  assert.equal(saver.load().gold, first.gold);
});
