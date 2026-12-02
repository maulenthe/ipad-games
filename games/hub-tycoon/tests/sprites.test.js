import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const assets = new URL('../assets/', import.meta.url);

test('Nordlicht Air uses approved artwork and falls back when the preferred image fails', async () => {
  const originalImage = globalThis.Image;
  const originalFetch = globalThis.fetch;
  const manifest = await readFile(new URL('ASSETS.md', assets), 'utf8');
  const loadNames = [];
  globalThis.fetch = async () => ({ ok: true, text: async () => manifest });
  globalThis.Image = class {
    async decode() {
      const filename = new URL(this.src).pathname.split('/').at(-1);
      loadNames.push(filename);
      if (filename === 'plane-rival-narrowbody-v4.png') throw new Error('image missing');
      this.complete = true;
      this.naturalWidth = 1024;
    }
  };
  try {
    const { loadSprite, spriteReady, drawSprite, rivalPlaneSpriteName } = await import('../src/sprites.js');
    const image = loadSprite(rivalPlaneSpriteName);
    await spriteReady(rivalPlaneSpriteName);
    assert.deepEqual(loadNames, ['plane-rival-narrowbody-v4.png', 'plane-rival-narrowbody-v2.png']);
    assert.equal(loadSprite(rivalPlaneSpriteName), image);
    assert.equal(drawSprite({ drawImage: (drawn) => assert.equal(drawn, image) }, image, 0, 0, 36), true);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalImage === undefined) delete globalThis.Image;
    else globalThis.Image = originalImage;
  }
});
