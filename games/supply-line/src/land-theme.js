// Values of the painted landscape („Gemalte Modellbahn-Landschaft“, Gesellschafter 27.12.; ART.md AQ). View only.
// Sizes in tiles. Pictures: assets/land-*.webp, built by assets/build-land.py.
const DAY = {
  texture: 'land-meadow', textureTiles: 8, blot: ['rgba(170,132,66,0.42)', 'rgba(48,70,28,0.40)', 'rgba(176,178,98,0.30)'], blots: 0.1,
  trees: [0, 1, 2, 3, 0, 1], hedgeTree: 1, treeK: 1.75, wood: [4, 4, 4], earth: 'rgba(122,92,52,0.42)',
  water: { deep: '#2b6273', rim: '#3a7685', band: '#7c6844', bandW: 0.16 }, pathShade: '#2a1d12', fieldA: { forest: 0.22, ore: 0.5, copper: 0.5, coal: 0.55 }, grainA: 0,
};
const STONE = { ...DAY, texture: 'land-heath', blot: ['rgba(140,110,66,0.34)', 'rgba(60,78,52,0.32)', 'rgba(200,196,168,0.28)'],
  trees: [4, 4, 5], treeK: 2.5, wood: [3, 4, 4], earth: 'rgba(104,92,70,0.40)', pathShade: '#211c16', plateauA: 0.5, grainA: 0.55 };
export const LAND = {
  looks: {
    day: DAY,
    mountainDay: STONE,
    coastDay: { ...STONE, grainA: 0.3, sea: 'rgba(18,62,78,0.38)', pastureA: 0.3 },
    winterDay: { ...STONE, texture: 'land-snow', textureTiles: 9, blot: ['rgba(120,142,176,0.14)', 'rgba(255,255,255,0.25)'], trees: [6, 7, 6], treeK: 1.9, earth: 'rgba(120,136,160,0.30)', grainA: 0.35,
      fieldA: { ...DAY.fieldA, forest: 0.4 } },
  },
  heaps: { copper: 8, coal: 9, ore: 11 }, heapSize: 1.12,
  // scenery kind → [cell, size]; every other kind keeps its drawing
  pieces: { house: [12, 1.15], hut: [13, 1.0], fence: [14, 1.25], cart: [15, 0.8], boulder: [10, 0.6], rockhead: [10, 1.25], wall: [11, 0.9] },
  windows: { house: [0.3, 0.8], hut: [0.29, 0.73] }, // the painted window (tile)
  hedge: { w: 0.42, tree: 0.72 },
  tip: { size: 2.3, top: 1.35 },
  crop: { tiles: 6, green: 'rgba(86,112,42,0.58)', edge: 'rgba(60,44,20,0.35)' },
  shadow: { color: '#141a10', alpha: 0.42, near: 0.09, far: 0.2 }, // two soft copies of the outline towards the bottom right
  frame: { light: 'rgba(255,226,170,0.30)', gleam: 'rgba(255,226,170,0.05)', soft: 'rgba(0,0,0,0.08)', shade: 'rgba(0,0,0,0.45)',
    cast: ['rgba(12,10,6,0.5)', 'rgba(12,10,6,0)'], corner: 1.35 },
  sway: { lean: 0.075, gust: 0.32, cross: 0.55 }, // lean = how far the top moves (share of the height)
  water: { share: 0.4, len: [0.5, 1.1], alpha: 0.34, glint: ['rgba(236,246,244,0)', 'rgba(236,246,244,1)'] },
  cloud: { period: 70, cross: 46, w: 17, h: 11, alpha: 0.17, color: ['rgba(16,24,40,0.55)', 'rgba(16,24,40,0)'] }, // seconds, tiles
  building: { color: '#0c0f08', grow: 0.26, dx: 0.13, dy: 0.17, alpha: 0.42 },
};
