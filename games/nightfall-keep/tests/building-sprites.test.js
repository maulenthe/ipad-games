import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildingSpriteName, houseSpriteName, drawBuildingSprite, loadSprite, spriteReady, troopSpriteName } from '../src/sprites.js';

const assets = new URL('../assets/', import.meta.url);

test('the illustrated upgrade paths use approved sprites and keep their type fallback', async () => {
  const manifest = await readFile(new URL('ASSETS.md', assets), 'utf8');
  const variants = [
    ['archer', 'longbow', 'tower-archer-longbow'],
    ['archer', 'ballista', 'tower-archer-ballista'],
    ['mage', 'fire', 'tower-mage-fire'],
    ['mage', 'frost', 'tower-mage-frost'],
    ['house', 'market', 'village-market'],
    ['house', 'guild', 'village-guild'],
    ['farm', 'estate', 'farm-large'],
    ['farm', 'pantry', 'farm-storehouse'],
    ['palisade', 'stone', 'wall-segment'],
    ['palisade', 'spikes', 'palisade-spikes'],
    ['gate', 'watch', 'gatehouse-watch'],
    ['gate', 'iron', 'gatehouse-iron'],
    ['fireTrap', null, 'fire-trap-v3'],
    ['fireTrap', 'spread', 'fire-trap-spread'],
    ['fireTrap', 'embers', 'fire-trap-embers'],
    ['barracks', null, 'barracks-v2'],
    ['barracks', 'knights', 'barracks-knights'],
    ['barracks', 'spears', 'barracks-spears'],
    ['mine', 'deep', 'gold-mine-deep'],
    ['mine', 'fortified', 'gold-mine-fortified'],
    ['lumber', 'sawmill', 'lumber-sawmill'],
    ['lumber', 'beams', 'lumber-beams'],
    ['mason', 'walls', 'stone-mason-walls'],
    ['mason', 'keep', 'stone-mason-keep'],
    ['mason', null, 'stone-mason'],
  ];
  for (const [type, path, name] of variants) {
    assert.equal(buildingSpriteName(type, path), name);
    assert.ok(manifest.includes('`' + name + '.png`'), name);
    const data = await readFile(new URL(name + '.png', assets));
    assert.equal(data.subarray(1, 4).toString(), 'PNG', name);
  }
  assert.equal(buildingSpriteName('archer'), 'tower-archer');
  assert.equal(buildingSpriteName('mage'), 'tower-mage');
});

test('a missing upgrade image uses the base sprite and shared callers reuse a loaded image', async () => {
  const originalFetch = globalThis.fetch;
  const originalImage = globalThis.Image;
  globalThis.fetch = async () => ({ ok: true, text: async () => '`tower-archer.png` `tower-archer-longbow.png`' });
  globalThis.Image = class {
    complete = false;
    naturalWidth = 0;
    async decode() {
      this.complete = true;
      this.naturalWidth = 1024;
    }
  };
  // The picture is drawn from its small copy (v0.151): the copy remembers which file it was made from.
  const originalDocument = globalThis.document;
  globalThis.document = { createElement: () => { const copy = { getContext: () => ({ drawImage(image) { copy.src = image.src; } }) }; return copy; } };
  try {
    await Promise.all(['tower-archer', 'tower-archer-longbow', 'tower-archer-ballista'].map(spriteReady));
    assert.equal(loadSprite('tower-archer'), loadSprite('tower-archer'));
    const drawn = [];
    const ctx = { drawImage(image) { drawn.push(image.src); } };
    assert.equal(drawBuildingSprite(ctx, 'archer', 'longbow', 0, 0, 64), 'tower-archer-longbow');
    assert.match(drawn.pop(), /tower-archer-longbow\.png$/);
    assert.equal(drawBuildingSprite(ctx, 'archer', 'ballista', 0, 0, 64), 'tower-archer', 'the name of the picture drawn (base, for its windows)');
    assert.match(drawn.pop(), /tower-archer\.png$/);
    assert.equal(drawBuildingSprite(ctx, 'mason', null, 0, 0, 64), '');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
    if (originalImage === undefined) delete globalThis.Image;
    else globalThis.Image = originalImage;
  }
});


test('each barracks path uses its approved troop artwork', async () => {
  const manifest = await readFile(new URL('ASSETS.md', assets), 'utf8');
  for (const [path, name] of [[null, 'troop-soldier'], ['knights', 'troop-knight'], ['spears', 'troop-spearman']]) {
    assert.equal(troopSpriteName(path), name);
    assert.ok(manifest.includes('`' + name + '.png`'), name);
    assert.equal((await readFile(new URL(name + '.png', assets))).subarray(1, 4).toString(), 'PNG', name);
  }
});

test('plain houses take turns between three looks by site; the first look is the base house', async () => {
  const requested = JSON.parse(await readFile(new URL('requests.json', assets), 'utf8')).map(r => r.name);
  const looks = [0, 1, 2, 3].map(houseSpriteName);
  assert.equal(looks[0], buildingSpriteName('house'));
  assert.equal(new Set(looks).size, 3);
  assert.equal(looks[3], looks[0], 'the looks repeat');
  for (const look of looks.slice(1, 3)) assert.ok(requested.includes(look), look + ' is ordered from the picture pipeline');
});
