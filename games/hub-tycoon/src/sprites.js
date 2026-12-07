const assets = new URL('../assets/', import.meta.url);
const sprites = new Map();
let manifest;
export const rivalPlaneSpriteName = 'plane-rival-narrowbody';
const approvedVariants = {
  'airport-terminal-2': ['airport-terminal-2-v2', 'airport-terminal-2'],
  'airport-terminal-3': ['airport-terminal-3-v2', 'airport-terminal-3'],
  [rivalPlaneSpriteName]: ['plane-rival-narrowbody-v4', 'plane-rival-narrowbody-v2'],
};

function sprite(name) {
  if (sprites.has(name)) return sprites.get(name);
  const image = new Image();
  manifest ??= fetch(new URL('ASSETS.md', assets))
    .then((response) => response.ok ? response.text() : '')
    .catch(() => '');
  const ready = manifest.then(async (entries) => {
    for (const id of approvedVariants[name] ?? [name]) {
      const filename = id + '.png';
      if (!entries.includes('`' + filename + '`')) continue;
      try {
        image.src = new URL(filename, assets).href;
        await image.decode();
        return;
      } catch {
        // A missing preferred file may still have an approved alternative.
      }
    }
  });
  const entry = { image, ready: ready.catch(() => {}) };
  sprites.set(name, entry);
  return entry;
}

export const planeSpriteNames = { turboprop: 'plane-turboprop', narrow: 'plane-narrowbody', widebody: 'plane-widebody' };
export const airportFacilitySpriteNames = {
  gates: 'airport-gates',
  runway: 'airport-runway-v2',
  lounge: 'airport-lounge-v2',
  hangar: 'airport-hangar',
};
export const terminalSpriteName = (level) => level ? 'airport-terminal-' + level : null;

export function loadSprite(name) {
  return sprite(name).image;
}

export function spriteReady(name) {
  return sprite(name).ready;
}

export function spritePreview(name, size, fallback) {
  const canvas = document.createElement('canvas');
  canvas.className = 'sprite-preview';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const entry = name ? sprite(name) : null;
  const render = () => {
    ctx.clearRect(0, 0, size, size);
    if (!entry || !drawSprite(ctx, entry.image, size / 2, size / 2, size)) fallback(ctx, size / 2);
  };
  render();
  entry?.ready.then(() => { if (canvas.isConnected) render(); });
  return canvas;
}

export function drawSprite(ctx, image, x, y, size) {
  if (!image.complete || image.naturalWidth === 0) return false;
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  return true;
}
