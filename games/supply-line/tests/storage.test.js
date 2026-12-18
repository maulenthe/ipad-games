import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from '../src/engine/storage.js';
import { createSaver } from '../src/engine/save.js';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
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

test('a failed save after backup recovery keeps the recoverable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const first = createState(3);
  const second = createState(3);
  second.gold += 20;
  assert.equal(saver.save(first), true);
  assert.equal(saver.save(second), true);
  device.setItem('supply-line:save', '{broken');
  const recovered = saver.load();
  assert.equal(recovered.gold, first.gold);
  const originalSet = device.setItem;
  device.setItem = (key, value) => {
    if (key === 'supply-line:save') throw new Error('quota');
    originalSet(key, value);
  };
  recovered.gold += 10;
  assert.equal(saver.save(recovered), false);
  assert.equal(saver.load().gold, first.gold, 'the last good backup remains loadable');
  device.setItem = originalSet;
  assert.equal(saver.save(recovered), true);
  assert.equal(saver.load().gold, recovered.gold);
  recovered.gold += 10;
  assert.equal(saver.save(recovered), true);
  device.setItem('supply-line:save', '{broken again');
  assert.equal(saver.load().gold, first.gold + 10, 'normal backup rotation resumes');
});

test('a structurally incomplete main save falls back to the last playable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const first = createState(7);
  const second = createState(7);
  second.gold += 10;
  assert.equal(saver.save(first), true);
  assert.equal(saver.save(second), true);
  device.setItem('supply-line:save', JSON.stringify({ saveVersion: second.saveVersion }));
  assert.equal(saver.load().gold, first.gold);
});

test('a main save with a building list but missing essential game fields uses the backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const first = createState(8);
  const second = createState(8);
  second.gold += 10;
  assert.equal(saver.save(first), true);
  assert.equal(saver.save(second), true);
  for (const broken of [
    { saveVersion: second.saveVersion, buildings: [] },
    { ...second, world: null },
    { ...second, gold: null },
    { ...second, lives: 'many' },
  ]) {
    device.setItem('supply-line:save', JSON.stringify(broken));
    assert.equal(saver.load().gold, first.gold);
  }
});

test('a main save missing active game collections uses the intact backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const first = createState(11);
  const second = createState(11);
  second.gold += 10;
  assert.equal(saver.save(first), true);
  assert.equal(saver.save(second), true);
  for (const field of ['enemies', 'carriers', 'shells', 'spawnQueue', 'mines', 'puddles', 'fx']) {
    for (const value of [undefined, null, {}]) {
      device.setItem('supply-line:save', JSON.stringify({ ...second, [field]: value }));
      assert.equal(saver.load().gold, first.gold, `${field} ${String(value)} falls back`);
    }
  }
  for (const field of ['tech', 'stats']) {
    for (const value of [undefined, null, []]) {
      device.setItem('supply-line:save', JSON.stringify({ ...second, [field]: value }));
      assert.equal(saver.load().gold, first.gold, `${field} ${String(value)} falls back`);
    }
  }
});

test('an invalid building entry in a main save does not hide the playable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const previous = createState(12);
  const current = createState(12);
  current.gold += 10;
  assert.equal(saver.save(previous), true);
  assert.equal(saver.save(current), true);
  for (const invalid of [null, 42, 'hq', []]) {
    current.buildings[0] = invalid;
    device.setItem('supply-line:save', JSON.stringify(current));
    const loaded = saver.load();
    assert.equal(loaded.gold, previous.gold);
    assert.deepEqual(loaded.buildings, previous.buildings);
  }
});

test('invalid enemy or carrier entries do not hide the playable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const previous = createState(13);
  const current = createState(13);
  current.gold += 10;
  assert.equal(saver.save(previous), true);
  assert.equal(saver.save(current), true);
  for (const field of ['enemies', 'carriers']) {
    for (const invalid of [null, 42, 'entry', []]) {
      device.setItem('supply-line:save', JSON.stringify({ ...current, [field]: [invalid] }));
      assert.equal(saver.load().gold, previous.gold, `${field}: invalid entry falls back`);
    }
  }
  device.setItem('supply-line:save', JSON.stringify(current));
  assert.equal(saver.load().gold, current.gold, 'valid current save remains preferred');
});

test('invalid wave and effect entries do not hide a playable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const previous = createState(14);
  const current = createState(14);
  current.gold += 10;
  assert.equal(saver.save(previous), true);
  assert.equal(saver.save(current), true);
  for (const field of ['shells', 'spawnQueue', 'mines', 'puddles', 'fx']) {
    for (const invalid of [null, 42, 'entry', []]) {
      device.setItem('supply-line:save', JSON.stringify({ ...current, [field]: [invalid] }));
      assert.equal(saver.load().gold, previous.gold, `${field}: invalid entry falls back`);
    }
  }
  device.setItem('supply-line:save', JSON.stringify(current));
  assert.equal(saver.load().gold, current.gold, 'valid current save remains preferred');
});

test('an unknown building type falls back to the playable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const previous = createState(15);
  const current = createState(15);
  current.gold += 10;
  assert.equal(saver.save(previous), true);
  assert.equal(saver.save(current), true);
  for (const type of [undefined, null, 42, 'missing-building', '__proto__']) {
    const buildings = current.buildings.map(building => ({ ...building, type }));
    device.setItem('supply-line:save', JSON.stringify({ ...current, buildings }));
    assert.equal(saver.load().gold, previous.gold, `${String(type)} falls back`);
  }
  device.setItem('supply-line:save', JSON.stringify(current));
  assert.equal(saver.load().gold, current.gold);
});

test('a building with damaged coordinates falls back to the playable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const previous = createState(16);
  const current = createState(16);
  current.gold += 10;
  assert.equal(saver.save(previous), true);
  assert.equal(saver.save(current), true);
  for (const field of ['col', 'row']) {
    for (const value of [undefined, null, '2', 1.5]) {
      const buildings = current.buildings.map(building => ({ ...building, [field]: value }));
      device.setItem('supply-line:save', JSON.stringify({ ...current, buildings }));
      assert.equal(saver.load().gold, previous.gold, `${field} ${String(value)} falls back`);
    }
  }
  device.setItem('supply-line:save', JSON.stringify(current));
  assert.equal(saver.load().gold, current.gold);
});

test('a building outside the map does not hide the playable backup', () => {
  const device = memory();
  const saver = createSaver('supply-line', createStorage(() => device));
  const previous = createState(18);
  const current = createState(18);
  current.gold += 10;
  assert.equal(saver.save(previous), true);
  assert.equal(saver.save(current), true);
  for (const [field, value] of [['col', -1], ['row', -1], ['col', current.world.cols], ['row', current.world.rows]]) {
    const buildings = current.buildings.map(building => ({ ...building, [field]: value }));
    device.setItem('supply-line:save', JSON.stringify({ ...current, buildings }));
    assert.equal(saver.load().gold, previous.gold, `${field} ${value} falls back`);
  }
  const edge = structuredClone(current);
  const b = edge.buildings[0];
  const size = CONFIG.buildings[b.type].size;
  b.col = edge.world.cols - size;
  b.row = edge.world.rows - size;
  device.setItem('supply-line:save', JSON.stringify(edge));
  assert.equal(saver.load().gold, current.gold, 'a building ending exactly at the map edge remains loadable');
  device.setItem('supply-line:save', JSON.stringify(current));
  assert.equal(saver.load().gold, current.gold);
});
