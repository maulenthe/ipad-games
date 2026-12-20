import { THEME } from './theme.js';

const assets = new URL('../assets/', import.meta.url);
const sprites = new Map();
let manifest;

const buildings = {
  house: 'village-house', archer: 'tower-archer', mage: 'tower-mage', farm: 'farm', barracks: 'barracks-v2',
  palisade: 'palisade', gate: 'gatehouse', fireTrap: 'fire-trap-v3', mine: 'gold-mine',
  lumber: 'lumber-camp', mason: 'stone-mason',
};
const paths = {
  archer: { longbow: 'tower-archer-longbow', ballista: 'tower-archer-ballista' },
  mage: { fire: 'tower-mage-fire', frost: 'tower-mage-frost' },
  house: { market: 'village-market', guild: 'village-guild' },
  farm: { estate: 'farm-large', pantry: 'farm-storehouse' },
  palisade: { stone: 'wall-segment', spikes: 'palisade-spikes' },
  gate: { watch: 'gatehouse-watch', iron: 'gatehouse-iron' },
  fireTrap: { spread: 'fire-trap-spread', embers: 'fire-trap-embers' },
  barracks: { knights: 'barracks-knights', spears: 'barracks-spears' },
  mine: { deep: 'gold-mine-deep', fortified: 'gold-mine-fortified' },
  lumber: { sawmill: 'lumber-sawmill', beams: 'lumber-beams' },
  mason: { walls: 'stone-mason-walls', keep: 'stone-mason-keep' },
};

export function buildingSpriteName(type, path) {
  return paths[type]?.[path] ?? buildings[type];
}

// 3.0 „liebevoller“: plain houses differ by site (thatch, shingles, tiles); a missing picture falls back to the base house.
const houseLooks = ['village-house', 'village-house-thatch', 'village-house-shingle'];

/** Look of a plain house on the site with this id (stable for the whole game). */
export function houseSpriteName(id) {
  return houseLooks[id % houseLooks.length];
}

const enemyVariants = { shieldbearer: 'shieldbearer-v3', ogre: 'ogre-v3', bat: 'bat-v3', shaman: 'shaman-v4' };

export function enemySpriteName(type) {
  return 'enemy-' + (enemyVariants[type] ?? type);
}

const troopSprites = { knights: 'troop-knight', spears: 'troop-spearman' };

export function troopSpriteName(path) {
  return troopSprites[path] ?? 'troop-soldier';
}

function sprite(name) {
  if (sprites.has(name)) return sprites.get(name);
  const image = new Image();
  manifest ??= fetch(new URL('ASSETS.md', assets))
    .then(response => response.ok ? response.text() : '')
    .catch(() => '');
  const filename = name + '.png';
  const ready = manifest.then(async entries => {
    if (!entries.includes('`' + filename + '`')) return;
    image.src = new URL(filename, assets).href;
    await image.decode();
  }).catch(() => {});
  const entry = { image, ready };
  sprites.set(name, entry);
  return entry;
}

export function loadSprite(name) {
  return sprite(name).image;
}

export function spriteReady(name) {
  return sprite(name).ready;
}

let night = 0;
const moonlit = new WeakMap();

/** NK-113: how far buildings drawn from now on are in moonlight (0 by day; the renderer sets it around the buildings). */
export function setSpriteNight(amount) {
  night = amount;
}

let scale = 2;
/** Device pixels per world unit this frame (zoom × pixel ratio): decides whether the small copy of a picture is sharp enough. */
export function setSpriteScale(amount) {
  scale = amount;
}

const small = new WeakMap();
/** A small copy of a sprite, made once (Gesellschafter 20.12., smooth frames): the files are 1024 px, the figures 40–200 px on
 * screen. Shrinking the big file in every frame costs time and flickers at the edges; the copy is shrunk once, with care. */
function smallCopy(image) {
  let copy = small.get(image);
  if (copy) return copy;
  const n = Math.min(THEME.nightSprite.size, image.naturalWidth);
  copy = document.createElement('canvas');
  copy.width = copy.height = n;
  const c = copy.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, 0, 0, n, n);
  small.set(image, copy);
  return copy;
}

/** A moonlit copy of a sprite, made once: the picture multiplied with moon blue (darker at the roof, lighter at the foot). */
function moonlitCopy(image) {
  let copy = moonlit.get(image);
  if (copy) return copy;
  const { top, foot } = THEME.nightSprite;
  const day = smallCopy(image);
  const n = day.width;
  copy = document.createElement('canvas');
  copy.width = copy.height = n;
  const c = copy.getContext('2d');
  c.drawImage(day, 0, 0);
  c.globalCompositeOperation = 'multiply';
  const moon = c.createLinearGradient(0, 0, 0, n);
  moon.addColorStop(0, top);
  moon.addColorStop(1, foot);
  c.fillStyle = moon;
  c.fillRect(0, 0, n, n);
  // Multiply also tints the empty corners: cut the copy back to the picture's own outline.
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(day, 0, 0);
  moonlit.set(image, copy);
  return copy;
}

export function drawSprite(ctx, image, x, y, size) {
  if (!image.complete || image.naturalWidth === 0) return false;
  // Deep night: the moonlit copy covers the day picture completely – draw only the copy.
  if (night < 0.99) {
    // The small copy as long as it is sharp enough on screen; zoomed in close, the full file.
    const sharp = size * scale <= THEME.nightSprite.size * THEME.nightSprite.stretch;
    ctx.drawImage(sharp ? smallCopy(image) : image, x - size / 2, y - size / 2, size, size);
  }
  if (night > 0.01) {
    const opacity = ctx.globalAlpha;
    ctx.globalAlpha = night < 0.99 ? opacity * night : opacity;
    ctx.drawImage(moonlitCopy(image), x - size / 2, y - size / 2, size, size);
    ctx.globalAlpha = opacity;
  } else if (!moonlit.has(image)) waiting = image;
  return true;
}

let waiting = null;
/** Once per frame by day: makes one moonlit copy ahead of the night, so dusk does not stall on a dozen new pictures. */
export function warmSprite() {
  if (waiting) moonlitCopy(waiting);
  waiting = null;
}

/** A missing specialization falls back to its base sprite, then to the caller's drawing. Returns the drawn picture's name ('' if none). */
export function drawBuildingSprite(ctx, type, path, x, y, size) {
  const name = buildingSpriteName(type, path);
  if (name && drawSprite(ctx, loadSprite(name), x, y, size)) return name;
  const base = buildingSpriteName(type);
  return base && base !== name && drawSprite(ctx, loadSprite(base), x, y, size) ? base : '';
}
