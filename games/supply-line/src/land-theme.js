// Values of the look „Die Feldkarte“ (Gesellschafter 28.12.; ART.md): paper, washes, ink. View only.
// Sizes in tiles. Pictures: assets/map-*.webp, built by assets/build-map.py.
const INK = '#3a281a';

/** How a sign gets its colour (src/signs.js; px of the 192 px cell, shares). */
export const SIGN_LOOK = { rim: '#fbf4e0', rimW: 5, spill: 0.45, spillX: 5, spillY: 4, thin: 'rgba(0,0,0,0.55)' };

const GREEN = '#b9c98a';
const DAY = {
  white: 0, paper: null, // white laid over the sheet first, then a colour multiplied over the sheet
  blot: ['#c3cf93', '#dcc58c', '#b7c98f'], blots: 0.045, blotA: 0.42,
  patch: { forest: '#a9bf78', ore: '#c9bfa9', copper: '#d9b08c', coal: '#b3aca4', oil: '#b0a698' }, patchA: 0.62, fieldA: 0.12,
  trees: ['tree', 'tree', 'treePair', 'treeTall'], tree: '#9db96c', treeK: 1.7, wood: [3, 4, 4], hedge: '#b4c886',
  sea: ['#94bdce', '#b0d0da', '#c3dce1', '#d0e4e4'], rim: '#b0d0da',
  road: '#bd9464', roadPaper: '#ecdcb6', spill: '#a97f4e',
  crops: ['#ecd29a', '#d3dda9', '#efdcae'], ink: INK,
  heap: { ore: '#d8cfbd', copper: '#dc8f5e' }, mark: { peak: '#b4bfc6', loco: '#c4ccd4', lighthouse: '#e6a794' },
  piece: { house: '#e2ab86', hut: '#cda87c', cart: '#e3c983', boat: '#cda87c', boulder: '#cfc7b4', wall: '#d3cab6', woodpile: '#d4a874', heap: '#bdb3a2' },
};
const ROCK = { ...DAY, paper: '#f3f2ec', white: 0.18, blot: ['#bcc6c2', '#c9cfae', '#b5c2c6'],
  patch: { ...DAY.patch, forest: '#9db69a' }, trees: ['pine', 'pinePair', 'pine'], tree: '#a3bd9c', treeK: 2.35, road: '#b2906a' };
const SNOW = { ...ROCK, paper: '#f4f8fc', white: 0.62, blot: ['#c3d5ea', '#d3e1ef', '#c9d8ec'], blotA: 0.4, trees: ['snowPine', 'snowPinePair', 'snowPine'], tree: '#c3d6dc',
  patch: { ...DAY.patch, forest: '#b9cdd6' }, sea: ['#9fc4d8', '#b6d4e2', '#c6dfe9', '#d2e7ee'], rim: '#b6d4e2', road: '#a98f76', roadPaper: '#ece4d4', spill: '#93a4bb',
  piece: { ...DAY.piece, snowhut: '#d3b89c', tent: '#e0c896', sled: '#d4b48a', fishrack: '#cbb08c', cairn: '#c6c9cc', snowfence: '#cdb596', woodpile: '#d0ac80' } };
export const LAND = {
  looks: {
    day: DAY,
    mountainDay: ROCK,
    coastDay: { ...ROCK, paper: '#f3efe2', blot: ['#c6cf9c', '#dccb98', '#bccbb0'], patch: { ...DAY.patch, forest: '#a6bd92' } },
    winterDay: SNOW,
    // Polarnacht: the same sheet at night – dark tinted paper, the lamps lay warm circles on it
    winter: { ...SNOW, white: 0.2, paper: '#67748f', blotA: 0.3, blot: ['#7d90b4', '#8ea0bd', '#76889f'], patchA: 0.4, tree: '#aebfd0', road: '#aba08d', roadPaper: '#cfc6b6', spill: '#54607a' },
  },
  heapSize: 1.02,
  // scenery kind → [sign, size]; every other kind keeps its drawing
  pieces: { house: ['house', 1.05], hut: ['hut', 0.9], fence: ['fence', 1.0], cart: ['cart', 0.9], boulder: ['boulder', 0.6], rockhead: ['boulder', 1.05], wall: ['wall', 1.0],
    boat: ['boat', 0.95], woodpile: ['woodpile', 0.85], snowhut: ['snowhut', 1.05], tent: ['tent', 1.0], sled: ['sled', 0.95], fishrack: ['fishrack', 0.95],
    cairn: ['cairn', 0.85], snowfence: ['snowfence', 0.95] },
  windows: { house: [0.24, 0.66], hut: [0.33, 0.62], snowhut: [0.27, 0.66], tent: [0.33, 0.62] }, // where the lamp burns in the drawn house (tile)
  hedgeTree: 0.62, white: '#ffffff',
  tip: 2.3,
  marks: { peak: 1.55, loco: 1.35, lighthouse: 1.7 }, // landmark signs, × their block
  rose: { size: 3.8, alpha: 0.72, clear: 2 },
  furrow: { gap: 0.3, w: 1.1, a: 0.62 },
  way: { w: 0.8, ink: 0.045, bend: 0.32, wobble: 0.022, step: 0.7, rut: 0.16 },
  grain: 0.5, washTiles: 9,
  border: { gap: 0.1, band: 0.13, reach: 0.72 }, // map frame: thin line, scale band, thin line on the free paper edge
  table: { color: '#a98c60', a: 0.55 },
  sway: { lean: 0.035, gust: 0.28, cross: 0.5 }, // lean = how far the top moves (share of the height)
  water: { share: 0.34, len: [0.35, 0.7], alpha: 0.6, glint: ['rgba(250,244,226,0)', 'rgba(250,244,226,1)'] },
  cloud: { period: 80, cross: 52, w: 17, h: 11, alpha: 0.14, color: ['rgba(96,72,44,0.55)', 'rgba(96,72,44,0)'] }, // seconds, tiles
};

/** Washes of the player's buildings and towers and of the enemies (towers and halls: THEME.chain). */
export const PIECE = {
  building: { sawmill: '#cf9f62', mine: '#b9ae99', colliery: '#a29b95', coppermine: '#d28d60', pump: '#b0a08e', saline: '#a4ccd6', gaswell: '#9fc6d8',
    lab: '#86bfb2', hq: '#dc8a58' },
  size: { hq: 1.1, sawmill: 1.12, saline: 1.12 }, sizeOf: 1.08, idleA: 0.62,
  weapon: { crossbow: 0.82, mortar: 0.66, flamer: 0.82, tesla: 0.7, flak: 0.84, cannon: 0.94, acidSprayer: 0.76 },
  base: '#e8d5ab', weaponWash: '#fbf4e0', master: '#e8b940', grow: 0.05, recoil: 0.07, ink: INK, pip: { a: '#c23a28', b: '#2f7f8c', r: 0.045 },
  foe: { runner: '#dc4a30', swarm: '#e8802e', beetle: '#c4402c', shield: '#c23f58', flyer: '#dc4a30', healer: '#eb9a86', airship: '#cf5436', convoy: '#d2a05e',
    jammer: '#a274ca', saboteur: '#a274ca', sapper: '#a274ca', colossus: '#c03c2a', leviathan: '#a8385c' },
  foeK: 3.7, foeSize: { swarm: 4.2, flyer: 4.4, airship: 3.9, convoy: 3.4, colossus: 3.0, leviathan: 2.9, healer: 3.5 },
  ground: 'rgba(58,40,26,0.20)',
};
