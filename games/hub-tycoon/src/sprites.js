const assets = new URL('../assets/', import.meta.url);
const sprites = new Map();
let manifest;
const preferredTerminalSprites = {
  'airport-terminal-2': 'airport-terminal-2-v2',
  'airport-terminal-3': 'airport-terminal-3-v2',
};

function sprite(name) {
  if (sprites.has(name)) return sprites.get(name);
  const image = new Image();
  manifest ??= fetch(new URL('ASSETS.md', assets))
    .then((response) => response.ok ? response.text() : '')
    .catch(() => '');
  const ready = manifest.then(async (entries) => {
    const preferred = preferredTerminalSprites[name];
    const options = preferred ? [preferred, name] : [name];
    const filename = options.map(id => id + '.png').find(file => entries.includes('`' + file + '`'));
    if (!filename) return;
    image.src = new URL(filename, assets).href;
    await image.decode();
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
