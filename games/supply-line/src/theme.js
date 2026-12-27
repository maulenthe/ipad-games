// The one place for colours, fonts and line styles (ART.md "Industrie-Blaupause bei Nacht").
// Canvas code reads THEME directly; the DOM gets the same values as CSS custom properties
// (applyTheme), so style.css contains no colour literals either.

// Biomes (ART.md "Art Bible 2.0" B): a biome changes only these rows – brass, copper, patina, signal red, all goods
// and HUD colours stay the same in every chapter. Every map names its biome (CONFIG.maps.<id>.biome, default coal).
// coal = chapter I with the old ground and patches; since ART B4 (Art 05.12.) „im Abendlicht“: warm tint in the network,
// lamp pools, a cool tone outside and coal heaps (limit per map: Kohlental, the first match, stays calm with 4).
// feature: ground decoration – domes (chapter II, ART U1), snow drifts or heaps on at most `share` of the empty tiles.
// light.cool (B4): a tint of the ground outside the network (blend, opacity), drawn under the dusk.
// light: Netzlicht (ART B, layer 3) – glow inside the network (additive), dusk outside, both with their opacity.
// A2 (Art 04.12.): path L* 23–27 in every biome, edge = path + 6; glowA keeps the lit ground ≤ ground + 6 L*.
// plan: campaign map plan (drawMapPlan) – ground, forest, field, water in the biome, path/HQ/gates as everywhere.
const BASE_PLAN = { ground: '#efe2c2', forest: '#b4c886', field: '#c9bfa9', water: '#9fc4d2' };

// ART U1 (Art 09.12.) „Ein Berg ist eine Form, kein Muster“: chapter II has at most `max` domes instead of scattered
// rings – a free 3 × 3 ground area whose centre is ≥ 2 tiles from path, bridge and water (domeSpots in terrainview.js),
// `apart` tiles between centres. Each dome: `rings` closed rings `gap` tiles apart, outer radius `radius` (tiles), one
// shared wobble of ±`wobble` over `knots` points; ring stroke 1 px from `outer` to `inner` alpha. Slope light: a
// 135° gradient up to the outer ring (light top left, shade bottom right = biome shadow at half), soft edge `soft` tiles.
const DOMES = { kind: 'domes', apart: 4.5, radius: [1.4, 2.0], wobble: 0.12, knots: 6, line: '#e8efe9',
  outer: 0.08, inner: 0.16, light: 'rgba(232,239,233,0.05)', shade: 'rgba(10,14,18,0.14)', soft: 0.3 };
// ART AE1 „Schotterweg statt Asphalt“ (Art 14.12., chapter II by day): grains per path tile (tileHash, never on a grid;
// size in px), two cart tracks 1 px (mixed into the path colour, `off` tiles from the middle), a stone curb `curbW` tiles
// on each side with a 1 px shadow to the bottom right (the way lies lower than the meadow).
const GRAVEL = { light: '#6b6255', lightA: 0.55, dark: '#2f2a24', darkA: 0.5, nLight: 6, nDark: 3, size: [1.5, 2.5], reach: 0.36,
  tracks: { color: '#2f2a24', alpha: 0.30, width: 1, off: 0.18 }, curb: '#8a8172', curbW: 0.06, curbShadow: 'rgba(58,52,45,0.4)' };
// ART AL1 „Ein Feldweg, über den die Kohle fuhr“ (Art 17.12., chapter I by day): the same keys as GRAVEL – clods of earth
// (light), coal dust ≤ 2.5 px (dark, never a deposit), two wheel tracks per lane, a grass curb instead of the edge line.
const COALWAY = { light: '#6e5638', lightA: 0.50, dark: '#24211e', darkA: 0.55, nLight: 5, nDark: 4, size: [1.5, 2.5], reach: 0.36,
  tracks: { color: '#3a2b1c', alpha: 0.35, width: 1.5, off: 0.20 }, curb: '#7f9a58', curbW: 0.07, curbShadow: 'rgba(60,45,25,0.35)',
  // ART AL2: a grass tuft of 3 strokes (len tiles, w px, fanned ± fan degrees away from the path) every gap tiles on both
  // edges, its foot on the grass curb; never at a gate (gateGap tiles), over water, a bridge or on another path line.
  // POLISH Art 17.12. (Kohlental W9: „v v v“ – a seam, no grass): gap, length (lenMin–len) and fan per tuft from tileHash,
  // every `pairEvery`-th tuft only 2 strokes.
  tuft: { color: '#6a8a4a', len: 0.14, lenMin: 0.08, w: 1.5, fan: [20, 35], pairEvery: 4, gap: [0.8, 1.8], gateGap: 1.2 } };
// ART AM „Eine festgefahrene Schlittenbahn, in den Schnee geschnitten“ (Art 17.12., chapter III by day): the keys of
// GRAVEL without a curb (the edge stays the snow band) – rime and snow clods (light, ≤ 2 px), grit (dark), two deep
// runner tracks. AM2 `wall`: the snow band becomes a wall – a blue shadow band inside the path on the edges whose wall
// shades the sun from the top left (n·(1,1) < -sun), a light crown `crown` tiles outside the path edge (all edges), and
// snow clods (half discs, Ø d tiles, flat side on the path edge) every gap tiles with a shadow `drop` tiles to the
// bottom right. Edge points every `step` tiles; none at a gate (gateGap), over water, a bridge or an ice ford.
const WINTERWAY = { light: '#e9eef2', lightA: 0.45, dark: '#2a2420', darkA: 0.5, nLight: 4, nDark: 3, size: [1.5, 2], reach: 0.34,
  // ART AN „Spuren fahren, sie liegen nicht“ (Art 17.12., 19:37; winterview.js sledTracks): only dark, no rime lip
  // (light in a groove reads as a rail head). Pieces `piece` tiles with gaps `gap`, a pair `gauge` apart, ends ≤ `ends`
  // apart, sway ≤ ±`sway`, aslant ≤ `skew`, bends cut by `cut`; fade out within `fade` tiles of a gate, bridge or ford.
  // `second`: a fainter pair shifted `shift` to one side on every other section of `on` tiles. Its gaps are wider and
  // it is 2 px (AN gives 0.5–1.2 tile pieces, no gap): so all tracks stay ≤ 12 % of the path (AN limit, snow-way.test.js).
  tracks: { color: '#2a2420', alpha: 0.70, width: 2.5, gauge: 0.30, piece: [0.8, 1.8], gap: [0.15, 0.5], ends: 0.1,
    sway: 0.06, skew: 0.04, cut: 0.1, fade: 1,
    second: { alpha: 0.35, width: 2, shift: [0.08, 0.12], piece: [0.5, 1.2], gap: [0.6, 1.4], on: [1.5, 3.5] } },
  wall: { step: 0.25, gateGap: 1.2, shadow: 'rgba(40,55,90,0.30)', shadowW: 0.06, sun: 0.3, light: 'rgba(255,255,255,0.55)', lightW: 3,
    crown: 0.05, clod: { color: '#f1f4f6', d: [0.14, 0.22], gap: [1.5, 3], drop: 0.03 } } };
const BIOMES = {
  coal: {
    ground: '#1b211d', patch: ['rgba(127,191,154,0.015)', 'rgba(0,0,0,0.03)'], patchAlpha: 1, path: '#4a3a2a', pathEdge: '#5c4a36',
    terrain: { forest: ['#2b3f32', '#3b5a45'], water: ['#14262b', '#2b4a52'] },
    // POLISH (Art 07.12., Kohlental at zoom 1.5): patches read as camouflage (2–3 tiles, ΔL* ≈ 3.4). Now at most one
    // tile wide (half axes in tiles: base + hash × spread, hash < 0.22) and fainter, so they never stack (ΔL* ≤ 1.5).
    patchSize: { rx: [0.3, 0.9], ry: [0.2, 0.6] },
    // ART B4.5 Halden: flat hills on empty ground ≥ 2 tiles from the path, never next to each other.
    feature: { kind: 'heaps', color: '#23262a', coal: '#3a3a3f', share: 0.06, size: [0.8, 1.2], dot: 0.08, gap: 3, hqFree: 4,
      max: 8, limit: { kohlental: 4 } },
    // ART B4.1–B4.3 (blend 'color' like winter: B4 asks soft-light @ 0.16, measured that leaves the ground grey,
    // R − B +1): the lamp hue at the ground brightness inside, a cool tone outside, small warm pools under the lamps.
    light: { glow: '#ffd9a0', glowA: 0.2, blend: 'color', dusk: '#0c0f0d', duskA: 0.30,
      cool: { color: '#1c2a33', alpha: 0.10, blend: 'color' },
      // ART O3 (Art 07.12.): the HQ is the first lamp of chapter I – pool r 1.8 tiles, centre @ 0.07, a flat core
      // (hqCore: share of the radius at hqCoreA × the centre) so the ground 1 tile beside the HQ is warm, not only under it.
      pool: { color: '#ffb870', alpha: 0.06, depot: 0.8, hq: 1.8, hqAlpha: 0.07, hqCore: 0.7, hqCoreA: 0.75 } },
    shadow: 'rgba(0,0,0,0.35)', smoke: '#f1ede4', plan: BASE_PLAN,
  },
  // Chapter II, sea side: slate, 1–2 wide domes with 2 rings (gentle hills), cool light. ART U4: night not black.
  coast: {
    ground: '#232b31', patch: ['#222b2a', '#2a3036'], patchAlpha: 0, path: '#433e36', pathEdge: '#55503f',
    terrain: { forest: ['#263a35', '#35514a'], water: ['#132a33', 'rgba(241,237,228,0.28)'] },
    feature: { ...DOMES, max: 2, rings: 2, gap: 0.5 },
    light: { glow: '#e6f0ff', glowA: 0.019, dusk: '#0a0e12', duskA: 0.12 }, // U4: glow 0.03 → 0.019 keeps the plate ≥ 8 L* above
    shadow: 'rgba(10,14,18,0.28)', smoke: '#f1ede4',
    plan: { ground: '#e4e4d8', forest: '#a6bd92', field: '#c9bfa9', water: '#9fc4d2' },
  },
  // Chapter II, mountain side: the same chapter palette, rockier ground, up to 3 domes with 4 rings. ART U4.
  mountain: {
    ground: '#252c32', patch: ['#2a3036', '#262c31'], patchAlpha: 0, path: '#433e36', pathEdge: '#55503f',
    terrain: { forest: ['#263a35', '#35514a'], water: ['#132a33', 'rgba(241,237,228,0.28)'] },
    feature: { ...DOMES, max: 3, rings: 4, gap: 0.35 },
    light: { glow: '#e6f0ff', glowA: 0.019, dusk: '#0a0e12', duskA: 0.12 }, // U4: glow 0.03 → 0.019 keeps the plate ≥ 8 L* above
    shadow: 'rgba(10,14,18,0.28)', smoke: '#f1ede4',
    plan: { ground: '#e4e4d8', forest: '#a6bd92', field: '#c9bfa9', water: '#9fc4d2' },
  },
  // Chapter III (from map 11), ART B3 „Kalte Nacht, warme Lampen“: snow by night, ice instead of water, no patches
  // (ART B3.1: patches read as camouflage; coast and mountain drop them too). The net light tints the snow warm
  // (soft-light, B3.3) instead of brightening it; depots and the HQ add a small lamp pool; walls carry snow on top.
  winter: {
    ground: '#262d36', patch: ['#303845', '#2a313b'], patchAlpha: 0, path: '#403b38', pathEdge: 'rgba(138,150,163,0.35)',
    terrain: { forest: ['#2a3436', '#2c3a3a'], water: ['#2f3c48', 'rgba(138,150,163,0.4)'] },
    // ART W4 (Art 12.12.): drifts as moon edges – arcs 1.0–1.5 tiles (len: [min, spread]), light top edge 1.5 px.
    feature: { kind: 'drifts', color: 'rgba(201,211,220,0.18)', lee: 'rgba(30,36,44,0.5)', share: 0.06, len: [1, 0.5], width: 1.5 },
    // blend 'color' (B3.3 asks soft-light @ 0.20; measured that leaves the snow grey, R − B −7): hue of the lamp,
    // brightness of the snow – warm R − B ≥ +6 with a lift of ≈ 1 L*, one even tint inside the network.
    // ART W4: dusk cool blue, not black (#06080c @ 0.45 left two thirds of Polarnacht at #181c23).
    light: { glow: '#ffc87a', glowA: 0.3, blend: 'color', dusk: '#0b1424', duskA: 0.30,
      pool: { color: '#ffc87a', alpha: 0.06, depot: 0.8, hq: 1.2 } },
    factory: { light: '#ffc87a', glowMul: 1.25, smoke: '#dfe6ee', lifeMul: 1.3 },
    snowEdge: { color: 'rgba(223,230,238,0.45)', width: 2 },
    shadow: 'rgba(0,0,0,0.40)', smoke: '#dfe6ee',
    plan: { ground: '#e6edf3', forest: '#b9cdd6', field: '#c9bfa9', water: '#9fc4d2' },
  },
  // Optik-Probe „helle Platte“ (CEO 08.12., only the maps in CONFIG.dayPlate): chapter I by day – a warm meadow, an
  // earth path (contrast ground : path ≥ 3:1, tested), dark pieces read on light ground, soft shadows to the bottom
  // right. The net light stays a warm accent (lamp hue inside, a light cool shade outside). Provisional until ART.md
  // fixes the „Tag“ palette. grid: dark lines (the light grid vanishes on light ground).
  day: {
    ground: '#a9b57c', patch: ['rgba(255,246,210,0.04)', 'rgba(70,84,40,0.03)'], patchAlpha: 1, path: '#54402b', pathEdge: '#6e5638',
    // ART Y5: the bridge deck by day – light planks (deck : river ≥ 2:1), plank gaps, brass rails
    terrain: { forest: ['#7f9a58', '#6a8a4a'], water: ['#5f9cb2', 'rgba(255,255,255,0.4)'], bridge: ['#c9a878', '#8a6a48', '#d4a24c'] },
    patchSize: { rx: [0.3, 0.9], ry: [0.2, 0.6] },
    // ART Q2: no heaps by day (a grey disc without a symbol reads as a deposit). ART Q1 „Das Netz bringt die Farbe“:
    // no glow (it turned into a mustard spot), a light haze outside instead of dusk (never darken by day), the path
    // outside keeps half of it (pathShare: you see enemies coming), small soft-light lamp pools at HQ and depots.
    // ART AC2 (14.12.): haze 0.30 → 0.18 (at 0.30 houses and water outside turned milky), water keeps half of it.
    light: { glow: '#ffc06a', glowA: 0, blend: 'color', dusk: '#ecdfc0', duskA: 0.18, pathShare: 0.5, waterShare: 0.5,
      pool: { color: '#ffe2a8', alpha: 0.10, depot: 0.6, hq: 1.2, blend: 'soft-light' } },
    // ART AC1 „Äcker und Hecken“ (farmview.js, sizes and gaps in tiles): fields within ±5 L* of the ground, furrows
    // ≤ 0.15 alpha (more flickers when panning), ≤ 35 % of the ground, never 2 tiles near path, water or a resource.
    fields: { size: { w: [3, 6], h: [2, 4] }, tall: 0.3, near: 4, gap: 2, hedgeGap: 2, hqGap: 4, tipGap: 2, rain: 1, share: 0.35, max: 8,
      limit: { kohlental: 6 }, radius: 0.25,
      // clover #95a866 (AC1) is 5.5 L* below the ground – the limit ±5 L* wins: #9aac68 (−3.9 L*)
      tones: [{ color: '#c4bd7a', furrows: true }, { color: '#9aac68', furrows: false }, { color: '#b8b48a', furrows: true }],
      furrow: { color: 'rgba(90,90,50,0.12)', gap: 0.25, inset: 0.15 },
      // ART AD3: bushes 0.14–0.24 tiles apart 0.18–0.26 (tileHash), from `lMin` tiles wide an L on 2 sides joined at a
      // corner, one tree at the open end of each hedge (shadow Q2); a band 0.12 tiles wide under the bushes joins them
      hedge: { color: '#5f7a45', light: '#7f9a58', size: [0.14, 0.24], gap: [0.18, 0.26], jitter: 0.06, dot: 0.06, gate: 0.3, shadow: [0.03, 0.04], band: 0.12,
        lMin: 4, tree: { size: 0.4, crown: '#6a8a4a', light: '#7f9a58', dot: 0.12, shadow: [0.08, 0.1] } } },
    // ART AC3 „Eine Halde als Wahrzeichen“: one spoil tip (Kohlental 1, else ≤ 2), the only thing with height outside
    // the network; nearest to the HQ outside its ring (the first picture). Hidden under a building (tipCover).
    tip: { hqFree: 4, pathGap: 2, oreGap: 4, apart: 8, max: 2, limit: { kohlental: 1 },
      // ART AD3 „Halde mit Höhe“: peak off-centre to the top left (the cone leans into the light), darker flanks
      // (light : shade ≥ 2 : 1), a ridge line from the peak to the bottom right, a longer shadow, a dark rail bed
      size: 2.0, oval: 0.8, peak: [-0.22, -0.22], soft: 0.12, light: '#8a8478', shade: '#4d4840',
      ridge: { color: 'rgba(47,44,39,0.45)', w: 1.5 },
      drop: 0.35, tuft: { color: '#95a866', size: 0.10, count: [10, 14] },
      rail: { bed: '#3e3830', bedW: 0.12, line: '#d4a24c', lineW: 1.5 } },
    // ART Q2: flyers over the meadow – a dark contour and a ground shadow to the bottom right (tiles, opacity)
    air: { outline: '#2a2f2c', outlineW: 1.5, shadow: [0.25, 0.25], shadowA: 0.30 },
    grid: '#2c3320', plate: '#8f9a66', // plate: raw site plate (ART I1) a step darker than the meadow, not lighter
    shadow: 'rgba(40,48,20,0.30)', smoke: '#6a6660', plan: BASE_PLAN,
    // ART AD1 „Förderer als Holzdeck“: a raw site is a dark plank deck (L* 35–45) with a light sign; AD2: tower socket of
    // chapter I in warm cast iron (II and III keep THEME.socket).
    deck: { fill: '#6b5539', joint: '#4a3a26', light: '#8a7252', size: 0.84, radius: 0.08, joints: 3, gap: 0.21, shadow: [0.08, 0.10], up: 0.04, shadowCol: 'rgba(40,48,20,0.30)' },
    socket: { plate: '#463f38', gearPlate: '#4c443c' },
    gravel: COALWAY,
  },
  // ART Y step 2 (Q3 Spalte II „klarer Morgen“, only mountain maps in CONFIG.dayPlate): sage rock, gravel path, pines,
  // contour rings around the domes (#4a5a52 @ 0.22, 1 px). The map keeps its biome `mountain` (slopes, domes, peak).
  mountainDay: {
    ground: '#b4bba6', patch: ['#b4bba6', '#b4bba6'], patchAlpha: 0, path: '#4c453c', pathEdge: '#6b6255',
    terrain: { forest: ['#6f8a72', '#5f7a64'], water: ['#5f9cb2', 'rgba(255,255,255,0.4)'], bridge: ['#c9a878', '#8a6a48', '#d4a24c'] },
    // ART AJ3: each ring a filled layer (`layer` over the one below, ≈ +1.4 L*), a light edge top left and a crescent of
    // shadow `drop` tiles down right instead of the contour line – a cardboard relief model (Art 16.12., 19:37).
    feature: { ...DOMES, max: 3, rings: 4, gap: 0.35, line: null, layer: 'rgba(255,255,255,0.06)',
      edgeLight: 'rgba(255,255,255,0.30)', edgeShade: 'rgba(30,40,45,0.14)', drop: 0.07,
      light: 'rgba(255,255,255,0.16)', shade: 'rgba(30,40,45,0.18)' }, // ART AF2: the dome gets its roundness
    light: { glow: '#ffc06a', glowA: 0, blend: 'color', dusk: '#dde3e6', duskA: 0.18, pathShare: 0.5, waterShare: 0.5, // ART AC2
      pool: { color: '#ffe2a8', alpha: 0.10, depot: 0.6, hq: 1.2, blend: 'soft-light' } },
    air: { outline: '#2a2f2c', outlineW: 1.5, shadow: [0.25, 0.25], shadowA: 0.30 },
    grid: '#27302c', plate: '#9ea592', // raw site plate a step darker than the rock
    shadow: 'rgba(30,40,45,0.28)', smoke: '#6a6660',
    plan: { ground: '#e4e4d8', forest: '#a6bd92', field: '#c9bfa9', water: '#9fc4d2' },
    deck: { fill: '#6b5539', joint: '#4a3a26', light: '#8a7252', size: 0.84, radius: 0.08, joints: 3, gap: 0.21, shadow: [0.08, 0.10], up: 0.04, shadowCol: 'rgba(30,40,45,0.28)' }, // ART AD1

    gravel: GRAVEL,
  },
  // ART Y step 3 (Q3 Spalte II without contour lines, only coast maps in CONFIG.dayPlate): the mountain morning, the
  // domes keep only their soft light (no rings); sea by depth in coastArt.depthDay, a sand beach with still foam (Y2).
  coastDay: {
    ground: '#b4bba6', patch: ['#b4bba6', '#b4bba6'], patchAlpha: 0, path: '#4c453c', pathEdge: '#6b6255',
    terrain: { forest: ['#6f8a72', '#5f7a64'], water: ['#3f7a92', 'rgba(244,241,232,0.5)'], bridge: ['#c9a878', '#8a6a48', '#d4a24c'] },
    feature: { ...DOMES, max: 2, rings: 0, gap: 0.5, light: 'rgba(255,255,255,0.12)', shade: 'rgba(30,40,45,0.10)' },
    light: { glow: '#ffc06a', glowA: 0, blend: 'color', dusk: '#dde3e6', duskA: 0.18, pathShare: 0.5, waterShare: 0.5, // ART AC2
      pool: { color: '#ffe2a8', alpha: 0.10, depot: 0.6, hq: 1.2, blend: 'soft-light' } },
    air: { outline: '#2a2f2c', outlineW: 1.5, shadow: [0.25, 0.25], shadowA: 0.30 },
    grid: '#27302c', plate: '#9ea592',
    shadow: 'rgba(30,40,45,0.28)', smoke: '#6a6660',
    plan: { ground: '#e4e4d8', forest: '#a6bd92', field: '#c9bfa9', water: '#9fc4d2' },
    // ART AE2 „Weiden mit Trockenmauer“ (farmview.js pastureRects, sizes in tiles): ≤ 5 plots ≥ 3 × 3 on plain ground,
    // ≤ 35 % of it, outside 3 tiles around the HQ, a dry-stone L (also along the lane, 0.5 tiles from it), a gate, boulders.
    // No sheep and no white (white is salt, Q3).
    pasture: { size: { w: [3, 5], h: [3, 4] }, tall: 0.3, near: 4, gap: 1, hedgeGap: 0, hqGap: 4, tipGap: 0, rain: 1, share: 0.35, max: 5,
      radius: 0.15, tones: [{ color: '#adb79c', furrows: false }], inset: { open: 0.08, edge: 0.45 }, hedge: { lMin: 3 },
      tuft: { color: '#7f8f72', alpha: 0.6, len: 0.12, w: 1.2, every: 0.8 },
      wall: { stone: [0.14, 0.09], step: 0.16, light: '#a39a89', base: '#6b6255', shadow: [0.08, 0.10] },
      gate: { len: 0.4, post: '#5e4e3c', postD: 0.06, rail: '#8a7252', railW: 1.5, railGap: 0.03 },
      boulder: { d: 0.3, color: '#948c7e', light: '#b8b0a0' } },
    // ART AE3 „Strandhafer“: on the land side of the beach a tuft of 3 blades every `step` tiles, `depth` tiles inland
    marram: { color: '#8a9a6a', h: 0.16, w: 1.2, step: 0.5, depth: [0.12, 0.4] },
    deck: { fill: '#6b5539', joint: '#4a3a26', light: '#8a7252', size: 0.84, radius: 0.08, joints: 3, gap: 0.21, shadow: [0.08, 0.10], up: 0.04, shadowCol: 'rgba(30,40,45,0.28)' }, // ART AD1

    gravel: GRAVEL,
  },
  // Probe „Wintertag“ (ART W1, Q3 Spalte III; only winter maps in CONFIG.dayPlate): snow by day, low sun from the top
  // left. The map keeps its biome `winter` (ice, pines, train), only the palette changes (map.look). Dark pieces stand
  // on light snow. Drifts: white 2 px arcs (Q3), longer than at night.
  // QA-Spaß 12.12. (7/10): a lightening haze made the network a grey spot on whiter snow („Schmutz“), its edge unseen.
  // On snow the network is the clean snow (ground one step lighter than Q3), outside lies a cool blue veil (dusk), and
  // a snow edge marks the border of the network (rim, ART AG1; the poles of 12.12. stood like nails on the snow).
  winterDay: {
    ground: '#cdd5de', patch: ['#cdd5de', '#cdd5de'], patchAlpha: 0, path: '#4c4038', gravel: WINTERWAY, // ART AM1: clay, not asphalt
    pathEdge: 'rgba(241,244,246,0.6)',
    terrain: { forest: ['#6f8580', '#4d6660'], water: ['#a9c3d6', 'rgba(93,116,135,0.5)'] },
    feature: { kind: 'drifts', color: 'rgba(255,255,255,0.35)', lee: null, share: 0.06, len: [1.5, 1.5], width: 2 }, // Q3: no lee line
    light: { glow: '#ffc06a', glowA: 0, blend: 'color', dusk: '#9fb0c8', duskA: 0.28, pathShare: 0.5,
      pool: { color: '#ffe2a8', alpha: 0.10, depot: 0.6, hq: 1.2, blend: 'soft-light' },
      // POLISH (Art 15.12.): lightA 0.55 → 0.25 – on the glacier ice the seam was 1.61 : 1, a net of white arcs.
      // ART AG1 (15.12.): the edge is a snow edge, not a fence – light seam inside (lightW px, lightIn tiles in), shadow
      // band outside (band tiles, two strokes: near at full, far at farA – soft to 0). Points every step tiles.
      rim: { step: 0.25, light: '#ffffff', lightA: 0.25, lightW: 2, lightIn: 0.05, shadow: 'rgba(40,55,90,0.16)', band: 0.15, farA: 0.4 } },
    // ART W3 „Gegner und Effekte auf Schnee“: cloth on snow is only ≈ 1.2 : 1 – contour and a stronger shadow carry the
    // flyer; a hit is a white snow breath (Ø size tiles, alpha → 0 in life s, ≤ max live) instead of gold sparks;
    // smoke around slowed enemies @ smokeA.
    air: { outline: '#2a2f2c', outlineW: 1.5, shadow: [0.25, 0.25], shadowA: 0.35 },
    hit: { color: '#ffffff', alpha: 0.6, life: 0.25, size: 0.4, max: 12 }, smokeA: 0.45,
    factory: { light: '#ffc87a', glowMul: 1, smoke: '#6a6660', lifeMul: 1.3 },
    snowEdge: { color: 'rgba(255,255,255,0.75)', width: 2 },
    grid: '#2f3a48', plate: '#a7b1bd', // raw site plate a step darker than the snow
    shadow: 'rgba(40,55,90,0.28)', smoke: '#6a6660',
    plan: { ground: '#e6edf3', forest: '#b9cdd6', field: '#c9bfa9', water: '#9fc4d2' },
    // ART AD1: chapter III deck a cooler brown with a snow edge on top (tiles, opacity)
    deck: { fill: '#6b5c4c', joint: '#4a3a26', light: '#8a7252', size: 0.84, radius: 0.08, joints: 3, gap: 0.21, shadow: [0.08, 0.10], up: 0.04, shadowCol: 'rgba(40,55,90,0.28)',
      snow: { color: '#f1f4f6', a: 0.7, h: 0.05 } },
  },
};

// ART B3.1/B3.2 (winter details, drawn by winterview.js). Sizes in tiles, line widths in px at zoom 1.
// QA-Spaß 08.12. (map 8 „Ausgeschöpft“): terraces of the open pit (slopeview.js drawTerraces). shade × step per
// level (alpha, deeper = darker), a light lip at the upper edge of each step, a shadow band (tiles) just below it.
const TERRACE = { shade: '#05070a', step: 0.11, lip: 'rgba(222,206,178,0.5)', lipW: 2.5, shadow: 'rgba(0,0,0,0.32)', shadowW: 0.16 };
// ART Y3 (Ausgeschöpft by day): no black – each bench a cool grey-blue veil `step` deeper (toward #8a9296), a sand lip,
// the biome shadow under it. The deepest bench keeps ground : path ≥ 3.5:1 (day-plate.test.js), so the lips and
// shadows carry the steps, not the darkness.
const TERRACE_DAY = { shade: '#6c787e', step: 0.06, lip: '#e2d6b8', lipW: 2.5, shadow: 'rgba(30,40,45,0.28)', shadowW: 0.16 };

const WINTER_ART = {
  snow: '#dfe6ee',
  band: { color: '#8a96a3', alpha: 0.35, path: 0.1, wobble: 0.03 },
  tracks: { color: '#2f2b29', alpha: 0.6, width: 1.5, off: 0.18 },
  pine: { size: 0.34, color: '#2c3a3a', cap: 0.6, capColor: '#c9d3dc', shadow: 'rgba(0,0,0,0.35)' }, // cap: ART W4
  oreRim: 0.3,
  ice: { crack: 'rgba(138,150,163,0.4)', crackLight: 'rgba(223,230,238,0.15)', snow: 'rgba(58,68,82,0.5)', snowShare: 0.1,
    gloss: 'rgba(223,230,238,0.06)', glossW: 0.3,
    // QA-Spaß 05.12.: map 12 before the thaw – pale ice (tint over the dark ice) with darker cracks (it will break)
    pale: { fill: '#b9d2e3', alpha: 0.3, crack: 'rgba(19,42,51,0.75)' },
    // QA-Spaß 08.12. (map 12): the ice cracks in the build phases before the thaw (sim/thaw.js crackStage). Per stage:
    // extra cracks per 3 × 3 block, dark line width (tiles), light edge (px). Stage 2 cracks show the open water.
    stages: [{ extra: 1, width: 0.04, edge: 1 }, { extra: 2, width: 0.11, edge: 1.5 }] },
  // Map 12 „Eisgang“ after the thaw: open water (the colour of the ice hole) with drifting floes (share of the tiles);
  // before it, every link over the ice: a pale dashed line with a crack mark (screen px).
  open: { water: '#132a33', floe: '#c9d3dd', floeA: 0.75, floes: 0.3 },
  // Map 13 „Gletscher“ (ART B6.4): an ice tongue – opaque fill (L* 24, never brighter than the path), flow arcs every
  // `ogive.step` tiles (middle `sag` downstream, light line px + dark line 1 px `off` px lower), crevasses only at the
  // long sides (share of the 2 × 2 blocks, length in tiles), lateral moraine (n stones per tile in a band w tiles,
  // Ø dia), snow band only at the end of the tongue. light: share of the net light that reaches the ice (0.10 / 0.30).
  glacier: { fill: '#2b3d52', crack: 'rgba(19,42,51,0.7)', crackLight: 'rgba(223,230,238,0.25)', share: 0.6,
    len: [0.45, 0.7], edge: 0.12, edgeA: 0.5, light: 0.33,
    // POLISH 5 (QA 06.12.: at start zoom the tongue read as dark as water): fill bluer (L* 25, still ≤ path), arcs
    // 3 px light + 2 px shade at zoom 1 (1.5 px vanished below zoom 0.7).
    ogive: { step: 1.2, sag: 0.25, color: '#dfe6ee', alpha: 0.32, w: 3, shade: '#1e242c', shadeA: 0.45, shadeW: 2, off: 3 },
    moraine: { w: 0.18, n: 8, dia: [0.05, 0.09], stone: '#4a4640', rim: '#6a655c' } },
  thaw: { line: '#c9e2f2', alpha: 0.75, width: 2.5, dash: 5, mark: 7, crack: '#132a33', ring: '#8fc3e0' },
  hole: { fill: '#132a33', rim: 'rgba(223,230,238,0.5)', r: 0.25, rimW: 2, flame: '#8fc3e0', flameA: 0.6, flameR: 0.06, flicker: 3 },
  // B3.4: snowed-in train (landmark), snow fences
  loco: { body: '#3a3330', rail: '#5a5f66', snowA: 0.5, tilt: 15 },
  fence: { color: '#5a5f66', width: 1.5, post: 0.16, gap: 0.16, share: 0.5 },
};

// Probe „Wintertag“ (ART W1): the winter parts by day – pines with a white cap, light ice with a slate rim and cracks,
// white snow on the ice and the train, the path edge a white snow wall, shadows blue on the snow (Q3).
const WINTER_DAY_ART = {
  ...WINTER_ART,
  band: { ...WINTER_ART.band, color: '#f1f4f6', alpha: 0.6 },
  pine: { ...WINTER_ART.pine, color: '#4d6660', cap: 0.8, capColor: '#f1f4f6', shadow: 'rgba(40,55,90,0.28)' },
  ice: { ...WINTER_ART.ice, crack: 'rgba(93,116,135,0.5)', crackLight: 'rgba(255,255,255,0.35)', snow: 'rgba(241,244,246,0.55)',
    gloss: 'rgba(255,255,255,0.25)' },
  iceArc: { color: '#5d7487', alpha: 0.9 }, // the ice rim at the shore (Q3: rim #5d7487, 2 px)
  // ART Y step 4 (Eisgang, Gletscher): by night open water and the glacier are dark (L* 15–25) – by day a black gorge
  // and a navy block on the snow. By day: open water blue as a river by day (shoreArt.riverDay.deep #3f7a92), white
  // floes; the ice hole one step deeper; the glacier light blue ice (fill : path ≥ 3.5:1, a step darker
  // than the snow), white flow arcs with a slate shade, slate crevasses, moraine as the mountain scree by day.
  open: { ...WINTER_ART.open, water: '#3f7a92', floe: '#f1f4f6', floeA: 0.85 },
  hole: { ...WINTER_ART.hole, fill: '#37708a', rim: 'rgba(255,255,255,0.7)' },
  glacier: { ...WINTER_ART.glacier, fill: '#8fb0c8', crack: 'rgba(61,84,104,0.75)', crackLight: 'rgba(255,255,255,0.5)',
    ogive: { ...WINTER_ART.glacier.ogive, color: '#f1f4f6', alpha: 0.5, shade: '#5d7487', shadeA: 0.4 },
    moraine: { ...WINTER_ART.glacier.moraine, stone: '#7e7a6e', rim: '#cfcabb' } },
  // Links over the ice by day: a slate-blue dashed line (the colour of the water to come), a white disc with a ring.
  thaw: { ...WINTER_ART.thaw, line: '#2f5f75', alpha: 0.8, disc: '#f1f4f6', ring: '#2f5f75', crack: '#2f5f75' },
  loco: { ...WINTER_ART.loco, body: '#4a413b', snowA: 0.7 },
  fence: { ...WINTER_ART.fence, share: 0 }, // POLISH (Art 15.12.): by day the snow fences read as dark scratches – the poles mark the way (AG2)
  snow: '#ffffff',
  // ART W2 „Spur im Schnee“ (wayview.js): under every way a track per stage – sizes in tiles, a = opacity.
  // 0 Fußspur: dot pairs every `step` (no dashed line), 1 Furche with a soft edge (px), 2 geräumtes Bett with a white
  // snow wall each side (px). Limit: ≤ 0.34 tiles, @ ≤ 0.6, never darker than the enemy path.
  track: {
    // QA 14.12. (Gletscher): #8e9cab @ 0.55 vanished on the glacier ice (1.13:1) – slate dots, a bit larger,
    // ≥ 1.8:1 on snow and ≥ 1.8:1 on the glacier (day-plate.test.js).
    foot: { dia: 0.09, apart: 0.08, step: 0.2, color: '#3d5468', a: 0.6 },
    furrow: { w: 0.22, soft: 2, color: '#9aa6b3', a: 0.5 },
    bed: { w: 0.34, color: '#7e8a98', a: 0.55, wall: '#ffffff', wallA: 0.6, wallW: 1.5 },
  },
};

// ART B5 „Felder sind Gelände, die Karte ist eine Modellplatte“ (src/fieldart.js, src/boardview.js). Sizes in tiles.
const FIELD_ART = {
  // B5.1: 3 circles per field tile instead of a square, a soft seam (surface colour @ seamA, Ø + 2 × seam).
  edge: { circles: 3, dia: [0.78, 0.92], jitter: 0.1, inner: [0.15, 0.85], seam: 0.08, seamA: 0.5 },
  // B5.2: the wood as a canopy (winter keeps the pines of B3.1). Trees: edge tile / inner tile [min, max].
  forest: {
    coal: { ground: '#223027', kind: 'leaf', crown: '#2f4a39', light: '#3b5a45', dia: [0.42, 0.56], trees: [2, 3, 4] },
    coast: { ground: '#21302d', kind: 'pine', crown: '#263a35', light: '#35514a', size: 0.34, trees: [2, 3, 3] },
    shadow: [0.05, 0.07], lightOff: -0.07, lightK: 0.6, reach: 0.1,
  },
  // B5.2 (ART_ARCHIV): a forest tile under a sawmill loses its crowns, 1 stump in each free corner; a worked-out
  // field (map 8, Endlos „Feld leer“) shows stumps only. Sizes in tiles.
  stump: { dia: 0.1, color: '#6e4a2c', face: '#a07a52', shadow: 'rgba(0,0,0,0.35)', shadowOff: 0.02,
    corners: [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]] },
  // B5.3: ore and copper as scree, coal as glossy lumps, oil as puddles (at most 5 parts per tile).
  ore: { ground: '#2a2924', stone: '#4a4640', rim: '#6a655c', fleck: '#d9a05a', dia: [0.14, 0.22], n: [4, 5], flecks: 2,
    fleckDia: 0.05 },
  copper: { ground: '#2a2924', stone: '#4a4440', rim: '#6a655c', fleck: '#c8743c', dia: [0.14, 0.22], n: [4, 5], flecks: 2,
    fleckDia: 0.05 },
  coal: { ground: '#1e2022', lump: '#141619', gloss: '#8a8f98', glossA: 0.6, glossPx: 1.5, dia: [0.12, 0.18], n: [4, 5] },
  oil: { ground: '#191b1c', pool: '#0e0f10', gloss: '#5a6a7a', glossA: 0.4, size: [0.3, 0.16], n: 2 },
};
// Optik-Probe „helle Platte“: the same parts by day (biome `day`) – wood deep green, scree and coal clearly apart.
// ART Y step 2 (Q3 Spalte II): pines and ore of the mountains by day; coal, oil and copper as in chapter I by day.
FIELD_ART.mountainDay = {
  forest: { ...FIELD_ART.forest.coast, ground: '#6f8a72', crown: '#5f7a64', light: '#86a08a' },
  ore: { ...FIELD_ART.ore, ground: '#a7a294', stone: '#7e7a6e', rim: '#cfcabb' },
};
FIELD_ART.coastDay = FIELD_ART.mountainDay; // ART Y step 3: chapter II shares its day fields
FIELD_ART.day = {
  forest: { ...FIELD_ART.forest.coal, ground: '#6f8c4c', crown: '#4f7438', light: '#6e9a4c' },
  ore: { ...FIELD_ART.ore, ground: '#b3a184', stone: '#8a7a62', rim: '#d6c6a6' },
  copper: { ...FIELD_ART.copper, ground: '#b39c84', stone: '#8a6e5a', rim: '#d6bca6' },
  coal: { ...FIELD_ART.coal, ground: '#6c6a66', lump: '#2a2a2e', gloss: '#c9ced6' },
  oil: { ...FIELD_ART.oil, ground: '#8c8a80', pool: '#24252a', gloss: '#8a9aaa' },
};

// ART B5.4 the model board: a dark table outside the map, a wooden edge with brass, corner brackets, a chapter plate.
// Look „Die Feldkarte“ (28.12.): the sheet lies on a warm table; its free edge carries the drawn map frame.
const BOARD = {
  table: '#a88a5e', woodA: 0.4, grain: '#8a6f48', grainGap: 3, grainWave: 0.1, grainLen: 4,
  edge: { width: 0.8, color: '#efe2c2', brass: '#8f641c', brassA: 0.4, dark: '#3a281a', darkA: 0.35 },
  shadow: { dx: 0.14, dy: 0.18, color: 'rgba(58,40,26,0.45)', blur: 10 },
  bracket: { len: 0.55, width: 0.09, color: '#8f641c', light: '#3a281a', lightA: 0.5, screw: 0.06, screwColor: '#1a1f1c' },
  plate: { w: 3, h: 0.56, color: '#fbf4e0', text: '#33231a', font: 0.3, shadow: 'rgba(0,0,0,0.35)', minPx: 11 }, // B5.4 asks 2.4 × 0.5: too small at zoom 0.6; text ≥ minPx on screen (POLISH 5)
};

export const THEME = {
  biomes: BIOMES,
  winterArt: WINTER_ART,
  winterArtDay: WINTER_DAY_ART, // Probe „Wintertag“ (ART W1), winterview.js setWinterLook
  terrace: TERRACE,
  terraceDay: TERRACE_DAY,
  fieldArt: FIELD_ART,
  board: BOARD,
  // --- Palette (ART.md) ---------------------------------------------------
  bg: '#d8c49b', // outside the map, boot colour (index.html uses the same value)
  ground: '#1b211d',
  grid: 'rgba(232,239,233,0.06)',
  // ART B4.4 Raster nur im Licht (all biomes): baked into the terrain @ out, raised to lit inside the network light,
  // to build everywhere while a building is being placed (opacities of `color`).
  gridLight: { color: '#422f1f', out: 0.02, lit: 0.05, build: 0.06 },
  path: '#4a3a2a', // ART A2: the enemy path is a quiet dark lane (L* 23–27), never the brightest surface
  pathEdge: '#5c4a36',
  // SL-028: quiet chevrons along the path (direction to the gate), together 0.16. ART R1.1: after a held wave only the
  // quiet part stays (the cache) until the next wave starts; the loud part lies over it (0.065 + 0.102 ≈ 0.16).
  pathArrow: { quiet: 'rgba(58,40,26,0.42)', loud: 'rgba(58,40,26,0.34)', width: 0.06 },
  // Probe Luftweg (Frostsee): the air route off the lanes – dashed line flowing to the exit (screen px), flyer rhombs
  // every `every` tiles (size in tiles). ART V: signal red @ 0.45, the enemies' way, not brass (brass is the player's).
  // Stronger while air enemies are on the map.
  airway: { line: '#8c3a2c', glyph: '#8c3a2c', alpha: 0.45, alphaWave: 0.65, width: 2.5, dash: 8, gap: 6, flow: 14,
    every: 2.4, size: 0.42,
    // Luftweg-Abdeckung (QA-Spaß 05.12.): where a supplied flak reaches the air route it glows warm (halo + core, screen
    // px); a flak without shrapnel or network marks its stretch in red dashes; the build preview adds a pulsing light line.
    cover: { core: '#a57412', halo: 'rgba(165,107,18,0.28)', coreW: 3.5, haloW: 11, dry: '#923225', dryW: 3, dryDash: 4, dryGap: 5,
      gain: '#a57a12', gainW: 5, pulse: 2.2,
      // ART X2 (12.12.): by day (CONFIG.dayPlate) gold reads as a brass line of the player's network. A supplied stretch is
      // a solid red line with dark crosses every `every` tiles (size = cross Ø in tiles, screen px widths); the preview
      // pulses its crosses between lo and hi. No gold, brass or patina on the air route by day. By night the gold stays.
      day: { line: 'rgba(140,58,44,0.55)', lineW: 2.5, cross: 'rgba(231,217,185,0.75)', crossW: 2, every: 0.6, size: 0.22, lo: 0.4, hi: 0.9 } } },
  brass: '#8f641c',
  brassDark: '#6e4d18',
  copper: '#a5532a',
  copperDark: '#7d4626',
  steam: '#412e1f',
  ok: '#3f6d4e', // network / patina green
  danger: '#a8342a',
  warn: '#96610f',
  idle: '#9c4f14', // QA 2026-11-30: unused gold while lives are missing (HUD, wave report, end screen)
  gold: '#8a5a0c',
  research: '#2c6f68',

  // --- Neutrals -------------------------------------------------------------
  steel: '#b9a57e',
  steelDark: '#d9c9a4',
  steelLight: '#6b543c',
  ink: '#3a281a',
  outline: 'rgba(58,40,26,0.9)',
  shade: 'rgba(58,40,26,0.65)',
  gaugeTrack: 'rgba(246,236,212,0.95)', // Art 2026-11-30: empty part of the tower ammo bar, visible on dark ground
  gaugeRim: '#3a281a',
  panel: 'rgba(247,238,215,0.97)',
  panelSolid: '#f7eed7', // QA 2026-12-02: the building panel covers the map fully (no map text shines through)
  panelLine: '#b49a6c',
  text: '#33231a',
  muted: '#69513a',
  field: '#fdf7e6',

  // --- Overlays ---------------------------------------------------------------
  netFill: 'rgba(67,116,88,0.09)',
  netRing: 'rgba(137,104,47,0.55)',
  // SL-050 network view: depot links – idle (quiet), flowing (brass), locked by the player (grey, dashed).
  link: 'rgba(137,104,47,0.3)',
  linkFlow: '#89682f',
  linkLocked: 'rgba(96,74,53,0.75)',
  valid: 'rgba(67,116,88,0.28)',
  validEdge: 'rgba(67,116,88,0.8)',
  range: 'rgba(65,46,31,0.1)',
  rangeEdge: 'rgba(65,46,31,0.6)',
  // Placement preview at the finger (SL-018): invalid tile = signal red, valid = the range colours.
  ghostBad: 'rgba(146,50,37,0.16)',
  ghostBadEdge: 'rgba(146,50,37,0.85)',
  load: { ok: '#437458', busy: '#9b6f1c', full: '#923225' },
  // SL-023 network planning: tiles a new depot adds, suggestion markers, supply route of a tower.
  netNew: 'rgba(67,116,88,0.3)',
  netNewEdge: 'rgba(67,116,88,0.7)',
  suggest: '#a57a12',
  suggestFill: 'rgba(165,122,18,0.16)',
  route: 'rgba(65,46,31,0.85)',

  // QA 2026-12-01: campaign map plan – few, clear colours (path light, gates red, HQ gold, water blue).
  plan: {
    ground: '#efe2c2', forest: '#b4c886', field: '#c9bfa9', water: '#9fc4d2', path: '#8a5f36',
    bridge: '#89682f', hq: '#8a5a0c', hqRim: '#3a281a', gate: '#923225', gateRim: '#3a281a',
  },

  // --- Content colours --------------------------------------------------------
  terrain: {
    forest: ['#2b3f32', '#3b5a45'], // flat patina-green wood (~25 %), big quiet trees
    ore: ['#3b3e43', '#8d8f96'],
    coal: ['#17181a', '#3a3a3f'],
    oil: ['#141416', '#4a4239'],
    copper: ['#30231a', '#c8743c'],
    water: ['#14262b', '#2b4a52'], // Messingküste: dark sea, muted wave strokes
    bridge: ['#7a6448', '#5a4632', '#d4a24c'], // SL-032 map 4: deck, plank gaps, brass rails (a supply crossing)
  },
  // Ground details (SL-021): quiet, darker than every building, so the map stays readable.
  decor: {
    patchLight: 'rgba(127,191,154,0.015)',
    patchDark: 'rgba(0,0,0,0.03)',
  },
  goods: {
    wood: '#8b5e3c', bolts: '#816336', ore: '#8b8172', coal: '#3a332e', iron: '#7d8790',
    grenades: '#5b6068', oil: '#2f2a2a', fireoil: '#9b531d', copper: '#a75f2f', coils: '#8c582c',
    salt: '#f1ead8', acid: '#a9bb38', // chain E (ART D3: the acid colour is the accent of the acid sprayer)
    gas: '#326885', flak: '#81884e', // chain F (ART D3: the olive shell is the accent of the flak)
    powder: '#7a539f', // chain G (20.12.): powder violet-grey, the accent of the cannon
  },
  // Goods icons (src/icons.js) and carrier tokens on the map.
  icons: {
    woodEnd: '#846234', steel: '#8a939b', fletch: '#a53d32', stoneLight: '#b5aa98', oreFleck: '#8a612e',
    coalLight: '#7b736b', ironLight: '#b7c0c7', copperLight: '#965921', fuse: '#8b5e3c', spark: '#a57a12',
    oilEdge: '#9a835e', oilSheen: '#9a835e', glass: 'rgba(68,49,33,0.55)', core: '#5a4a3a',
    token: '#f7eed7',
    fxHot: '#956123', fxCool: '#397e73', // effect icons: damage / fire rate, range
  },
  buildings: {
    wood: '#6e4a2c', // sawmill body
    lab: '#2c4a52',
    glass: 'rgba(241,237,228,0.85)',
    mine: '#4b4e55', // ore mine head frame base
    colliery: '#26272b',
    brick: '#6e3a28', // smelter
    glow: '#f08a3c', // smelter / mortar glow
    cast: '#3e434b', // foundry
    pump: '#2b2a2e',
    tank: '#8a4a2a', // refinery / flamer fuel tank
    coil: '#e0a06a', // tesla winding
    brine: '#3f7486', // saltworks pans (water)
    brineEdge: '#5d93a3',
    vat: '#2e3a2c', // acid works / acid sprayer bulb (dark glass)
    gasFlame: '#bfe3f5', // gas well flare (chain F)
  },
  enemies: {
    // ART M1 (Art 07.12.): the runner is a wind-up automaton – dark face, brass eye and a turning brass key,
    // red only as the rim (a column of 20 runners was the biggest red area on the map).
    runner: { body: '#d9604c', core: '#f2a08f', face: '#7a2f27', eye: '#e3b55f', key: '#c99a46' },
    swarm: { body: '#e0a03c', core: '#f6d08a', wing: 'rgba(241,237,228,0.45)' },
    beetle: { body: '#a8604f', core: '#5f3229', plate: '#d9a08f' },
    // ART V1 (Art 09.12.): „Messing gehört dem Spieler“ – the flyer is a sail: canvas cloth, one red element (the leading
    // edge, edgeW px at the 1.5-px contour), a dark spine along the flight (tiles) instead of a brass core. singed = the
    // cloth of a tumbling flyer (Sperrfeuer); its edge blinks 1 ↔ blinkLow every `blink` s.
    flyer: { body: '#e6e0d2', edge: '#d9604c', edgeW: 2.5, spine: '#3a2a22', spineL: 0.30, spineW: 0.06,
      singed: '#9a948a', blink: 0.25, blinkLow: 0.4, wing: 'rgba(241,237,228,0.55)' },
    shield: { body: '#b45f6e', core: '#f2b8c0', face: '#6d2b37', eye: '#e3b55f', key: '#c99a46' },
    healer: { body: '#d8d2c4', core: '#7fbf9a' },
    colossus: { body: '#8c4a3c', core: '#f2a08f', plate: '#c9cdd2' },
    leviathan: { body: '#4f5560', core: '#e5604f', plate: '#d4a24c' },
    // Kapitel III: armoured air ship – warm envelope with ribs, dark gondola, brass fins (flies: soft shadow below).
    airship: { body: '#b8705a', core: '#3e2f2a', plate: '#e2b39a', fin: '#d4a24c' },
    // ART AK1 (Art 16.12.): a wind-up cart of dark iron with an amber lower edge, brass gear wheels and key, 3 open
    // crates of bolts in the goods colour; track = the two ruts behind it (AK2, enemypass.js).
    convoy: { body: '#3a342c', edge: '#f08a3c', light: '#f1ede4', lightA: 0.14, wheel: '#2a2620', brass: '#d4a24c',
      crate: '#8b5e3c', bolt: '#d9b98a', rope: '#8a6a3c', track: '#2a1d14', trackA: 0.25 },
    // SL-052 net enemies (ART.md E1: violet attacks the network). Saboteur = pointed triangle with a pincer,
    // Sappeur = flat half dome with a drill in front (plate = drill grooves), Störsender = circle with an antenna.
    saboteur: { body: '#8e6bb8', core: '#e2d1f2' },
    sapper: { body: '#8e6bb8', core: '#e2d1f2', plate: '#2a1f38' },
    jammer: { body: '#8e6bb8', core: '#e2d1f2' }, // Störsender: circle with an antenna
  },
  bolt: '#126ca5',
  signal: 'rgba(57,126,115,0.55)',
  service: 'rgba(137,104,47,0.75)', // Wartungshalle radius and links to the towers it maintains (SL-014)
  boltCore: '#3a281a',
  heal: 'rgba(67,116,88,0.5)',
  shieldRing: '#296c8f',
  shieldFill: 'rgba(41,108,143,0.18)',
  fire: '#9b531d',
  // ART Z1: map text signs – one pill form, the edge tells the meaning (♥/gate, lack and tips, good, info)
  sign: { fill: '#f9f1dc', fillAlpha: 0.96, text: '#33231a', loss: '#a8342a', lack: '#9b531d', tip: '#9b531d', good: '#437458', info: '#89682f' },
  fireCore: '#a57a12',
  puddle: 'rgba(155,83,29,0.35)',
  shell: '#3a281a',
  blast: 'rgba(155,83,29,0.85)',
  minRange: 'rgba(146,50,37,0.1)',
  minRangeEdge: 'rgba(146,50,37,0.55)',
  locked: 'rgba(58,40,26,0.55)',
  hp: '#437458',
  flash: '#fdf7e6', // ART F3: a hit mixes the body 50 % with steam white, never pure white
  // ART F „Kämpfe mit Uhrwerk-Gefühl“ (src/fxview.js): bolt, sparks, gears, impact, flames, acid, tesla arc.
  fx: {
    bolt: '#3a281a', spark: '#5a2d1c', gear: '#89682f', gearRim: '#7a5a22', impact: '#a8421c', splinter: '#9a835e',
    scorch: '#3a281a', shell: '#3a281a', shellRim: '#a75f2f', steam: '#a59a8a',
    jumpOutline: 'rgba(249,241,220,0.95)', // Ernte 07.12.: outline of the forecast pop „+5 ♥“ (forecastjump.js)
    flames: ['#d98a1e', '#c2561c', '#a8342a'], acid: '#95ac2a', acidInk: '#3a281a', arc: '#1f6399', netZap: '#a27bc9',
    // ART B3.5 Luftkampf: olive burst ring (= blast radius), dark burst puff, gold tracer and muzzle flash
    flakRing: '#81884e', flakPuff: '#5a4a3a', tracer: '#3a281a', muzzle: '#a57a12',
    // ART M2 „Licht an der Front“ (frontlight.js, blend 'lighter'), Art decision 16.12.: one muzzle ≈ +8 L* on the dark
    // ground; cap = the summed alpha at a spot centre that keeps every pixel ≤ +14 L* (tested in front-light.test.js).
    front: { muzzle: { color: '#ffc87a', alpha: 0.08 }, cap: 0.135 },
    // ART T „Panzer spricht“: ricochet and bounce mark (night / day), the Kratzer sparks by day (Q2)
    rico: '#4e3a28', ricoDay: '#9a835e', sparkDay: '#bb601b',
    slowSmoke: 0.35, // alpha of the smoke around slowed enemies (a biome may set its own smokeA, ART W3)
  },
  // ART E3.3 Boss-Auftritt: heavy shadow, metal rim (only bosses have one), leviathan crest, colossus plates, eye glow.
  // Sizes in tiles unless noted; rim/outline in world px.
  boss: {
    shadow: { dx: 0.10, dy: 0.16, scale: 1.1, color: '#3a281a', alpha: 0.35 },
    outline: '#3a281a', outlineW: 1.5,
    rim: { colossus: { color: '#a75f2f', w: 2 }, leviathan: { color: '#89682f', w: 3 } },
    crest: { spikes: 3, height: 0.16, spread: 0.34, base: 0.26, color: '#89682f' }, // spread/base × body radius
    plates: { color: '#4e3a28', w: 1.5, rows: [-0.5, -0.12, 0.26] }, // colossus: 3 plates across, rows × body radius
    eye: { r: 0.2, alpha: [0.20, 0.35] }, // glow radius in tiles (Ø 0.4), pulses with the step
    dust: '#3a281a', // E3.2: the path colour is lightened towards this for the dust ring
    print: '#3a281a', // E3.3 footprints (alpha: CONFIG.anim.boss.printAlpha)
    steam: { colossus: '#a59a8a', leviathan: '#5a4a3a' }, // E3.3: white steam / dark smoke
  },
  shadow: 'rgba(58,40,26,0.28)', // ground shadow under buildings (SL-020)
  reserveSpent: 'rgba(58,40,26,0.55)', // SL-055 map 8: grey veil over a worked-out resource field
  hqGlow: 'rgba(137,104,47,0.16)', // warm light around the HQ
  hqGlowEnd: 'rgba(137,104,47,0)',
  window: '#e0a437', // lit windows
  gate: { stone: '#cdb78d', stoneLight: '#e6d6b1', bars: '#3a281a', sign: '#f9f1dc' }, // exit gate (QA, SL-025)
  // ART AE4 „Die Festung am Tor“ (only maps with `fortress`, by day; tiles): per gate a crenellated wall across the lane
  // (`reach` beyond the lane's edge, `thick` deep), open over the lane with two pillars, a round tower with a still brass
  // flag at each end; a low wall (`low`) joins the gates along the map edge. Terrain, not a building: L* 50–62, no red.
  // reach 1.8 instead of AE4's 1.2: the gate towers (drawGate) cover the lane ±1.22 tiles, at 1.2 the round tower hid the wall.
  fortress: { wall: '#8a8172', merlon: '#a39a89', merlonSize: [0.12, 0.10], merlonStep: 0.3, reach: 1.8, thick: 0.35, edge: 0.47,
    pillar: '#6b6255', pillarSize: 0.15, tower: '#948c7e', ring: '#6b6255', towerD: 0.8, flag: '#d4a24c', pole: '#5e4e3c', flagLen: 0.25,
    low: 0.2, shadow: [0.08, 0.10] },

  // --- Type & lines -----------------------------------------------------------
  font: 'ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif', // titles, numbers and map labels
  fontText: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif', // running text
  lineWidth: 2, // world px (ART.md)
  radius: 6, // world px

  // ART R1 „Die Welle ist gehalten“ (heldfx.js): light dots and the ring on every reached piece; coins in the HUD.
  held: { dot: '#a57a12', ring: '#a57a12', coin: '#89682f', coinRim: '#8a6a2c', plus: '#437458', bedDay: '#6a8a4a', bedNight: '#e3d4b3' },

  // --- DOM-only tints (CSS custom properties) -----------------------------------
  css: {
    // Design system „Supply Line“ (Gesellschafter 08.12., docs/design/supply-line.md): 7 type steps, the 8 grid, 3 radii.
    // style.css uses only these variables for font-size and border-radius (test design-tokens.test.js).
    'fs-display': '28px', 'fs-title': '22px', 'fs-headline': '17px', 'fs-body': '15px', 'fs-value': '15px', 'fs-label': '13px',
    'fs-micro': '12px',
    'space-1': '4px', 'space-2': '8px', 'space-3': '12px', 'space-4': '16px', 'space-5': '24px', 'space-6': '32px',
    'radius-s': '6px', 'radius-m': '12px', 'radius-l': '16px', 'radius-round': '999px',
    'hud-fade': 'rgba(247,238,215,0.97)',
    'hud-fade-end': 'rgba(247,238,215,0.90)',
    scrim: 'rgba(58,40,26,0.45)',
    // ART O1 (Art 07.12.): the dim around the tutorial finder in the dusk colour of the coal biome (light.dusk #0c0f0d)
    // @ 0.20 instead of black @ 0.38 – the plate stays an evening, not a night (ground outside the finder ≥ L* 7).
    'spot-dim': 'rgba(58,40,26,0.2)', // tutorial spotlight: everything outside the focus
    // ART H4: the tutorial finder (brass corners, a light pool), the coach card with a row of signal lamps
    'spot-arm': '#8a5a0c', 'spot-pool': 'rgba(165,106,18,0.1)', 'coach-bg': 'rgba(249,241,220,0.98)', 'coach-disc': '#f3e6c8',
    'lamp-off': '#e1d1ae', 'lamp-glow': 'rgba(165,122,18,0.4)', 'coach-count': '#604a35', 'coach-ink': '#fdf7e6',
    subtle: 'rgba(58,40,26,0.04)',
    hairline: 'rgba(58,40,26,0.06)',
    'brass-tint': 'rgba(137,104,47,0.16)',
    'brass-tint-strong': 'rgba(137,104,47,0.38)',
    // 05.12. target mode „Netz“: violet of the net enemies (ART.md E1, enemies.saboteur) on the panel button.
    // ART E3.1 boss bar: panel, red edge, HP track, the damage of the last 0.6 s as a light rest.
    'boss-bg': 'rgba(249,241,220,0.96)', 'boss-bar': 'rgba(249,241,220,0.82)', // POLISH 2 (CEO 05.12.): the bar lets buildings show through
    'boss-line': 'rgba(146,50,37,0.6)', 'boss-track': 'rgba(58,40,26,0.2)', 'boss-trail': '#963622',
    // ART H3.1 end stage: gradient #161b18 @ 0.95 → 0, subline #f1ede4 @ 0.75, star outline, missed star, glow, sparks.
    'stage-shade': 'rgba(247,238,215,0.97)', 'stage-shade-end': 'rgba(247,238,215,0)', 'stage-sub': 'rgba(65,46,31,0.75)',
    'stage-star-edge': '#3a281a', 'stage-star-off': 'rgba(65,46,31,0.25)', 'stage-glow': 'rgba(165,106,18,0.25)',
    'stage-spark': '#a57a12', 'stage-lose-line': 'rgba(146,50,37,0.6)',
    'boss-vig': 'rgba(146,50,37,0.10)', // E3.2: red edge vignette when a boss enters (≤ 0.12)
    'net-text': '#573781', 'net-line': '#594276', 'net-tint': 'rgba(89,66,118,0.18)', 'net-text-on': '#493524',
    'research-tint': 'rgba(57,126,115,0.18)',
    'gold-ring': '#ab7d2b',
    'coin-rim': '#8a6a2c', // ART R1.4: the coins of a held wave (fill --brass, text „+N“ --good)
    'title-shade': 'rgba(244,234,210,0.96)', // main menu: dark side behind the buttons
    'title-shade-end': 'rgba(244,234,210,0)',
    'title-shade-mid': 'rgba(244,234,210,0.82)', // ART H2.5: the gradient over the chapter picture (0.92 → 0.80 → 0 at 58 %)
    'net-label-shadow': '#f6ecd4', // SLC-022 campaign net: map names stay readable on the chapter pictures
    'camp-stage': '#f1e6cc', 'camp-bar': '#ede1c5', 'camp-edge': '#e5d7b7', // ART H2.1: full-screen campaign
    'gold-glow': 'rgba(153,114,31,0.25)', // next node of an upgrade tree
    'gold-glow-soft': 'rgba(153,114,31,0.08)',
    'hurt-glow': 'rgba(146,50,37,0.35)', // alarm: red edge flash, marker halo
    'front-glow': 'rgba(146,50,37,0.25)', // SL-025: banner "Front bricht" (pulse)
    'front-glow-soft': 'rgba(146,50,37,0.12)',
    'rest-glow': 'rgba(136,105,48,0.28)', // QA-Spaß 07.12.: tempo button offers „Rest 3×“ (pulse)
    'rest-glow-soft': 'rgba(136,105,48,0.12)',
    'hurt-glow-soft': 'rgba(146,50,37,0.12)',
    ink: '#fdf7e6', // SL-030: text and tick on the gold ✓ button
    'lock-disc': 'rgba(249,241,220,0.92)', // Art 2026-12-01: dark disc under the lock on a locked campaign card
    'ink-line': 'rgba(58,40,26,0.4)',
    'drop-shadow': 'rgba(58,40,26,0.28)',
  },
};

// ART D1: tower socket by stage – plain plate (0/I), darker plate under the brass teeth (II/III), dark rim.
// ART AD1: the sign of a raw site on its plank deck – light on dark (metal, brass), dark parts as contour.
THEME.deckInk = { steelLight: '#dcdcd4', steel: '#dcdcd4', steelDark: '#b9b9b0', brass: '#d4a24c', copper: '#d4a24c',
  copperDark: '#a87e38', brassDark: '#a87e38', ink: '#2a2f2c' };
THEME.deckIdleA = 0.55; // ART AD1 / A3: the sign of a site without work, the deck stays
THEME.socket = { plate: '#f3e6c8', gearPlate: '#ead9b2', rim: '#3a281a', lampA: 0.9, glowA: 0.06,
  // SLC-017 Meisterstück, ART J2: wreath Ø `dia` tiles, `width` wide, `points` star points (`point` long, `pointW` wide)
  // under the weapon. Weapon in brass: steel/iron parts → `brass`, highlights → `edge` (lit) or brass (no ammo), dark
  // parts → `deep`, parts that were brass → `light`. Glow Ø `glow.r` × 2 under the tower (only with ammo, not under
  // `glow.minZoom`); without ammo the wreath @ `dryA`. buy = the moment of purchase (ring Ø from → to, life s, 8 sparks).
  master: { ring: '#c08a1e', dia: 1.02, width: 0.06, points: 8, point: 0.08, pointW: 0.045,
    brass: '#c9942f', edge: '#e0b452', deep: '#8a5f1c', light: '#d9a43a', dryA: 0.5,
    glow: { r: 0.65, color: '#a57a12', alpha: 0.10, minZoom: 0.7 },
    buy: { from: 0.3, to: 0.7, life: 0.5, alpha: 0.6, sparks: 8, spark: 0.18 } } };
// ART J1 „Die lange Schicht“ (endless, src/shiftview.js): one light per shift of 10 endless waves. dusk/light = factors on
// the biome dusk (outside, at most duskMax) and the network glow (inside); vignette = screen edge in vigColor (alpha, px);
// dawn = band at the top (share of the height) in the chapter colour;
// nodeMax = cap of the depot glows (I3, 0.30 → 0.34).
// end = CSS filter of the endless end picture. sign = phase sign (J1.2) in brass.
THEME.endlessShift = {
  phases: [
    { id: 'dusk', dusk: 1, light: 1, vignette: 0, vigPx: 0, dawn: 0, nodeMax: 0.30, end: '' },
    { id: 'night', dusk: 1.35, light: 1.25, vignette: 0.12, vigPx: 100, dawn: 0, nodeMax: 0.30,
      end: 'brightness(0.75) saturate(0.85)' },
    { id: 'deep', dusk: 1.6, light: 1.4, vignette: 0.18, vigPx: 120, dawn: 0, nodeMax: 0.34,
      end: 'brightness(0.6) saturate(0.7)' },
    { id: 'dawn', dusk: 0.75, light: 0.85, vignette: 0, vigPx: 0, dawn: 1, nodeMax: 0.30,
      end: 'brightness(0.95) sepia(0.15)' },
  ],
  duskMax: 0.6,
  vigColor: '#000000',
  dawnShare: 0.25,
  dawnColor: { coal: ['#e8a08a', 0.07], coast: ['#f4d9b0', 0.06], mountain: ['#f4d9b0', 0.06], winter: ['#e8a08a', 0.07] },
  sign: '#d4a24c',
};
// ART B6.1 (Art 06.12.): soft shores – 3 land circles per edge water ↔ land (centre at `at` ±jitter along the edge,
// Ø dia, reaching `reach` into the water – measured: Ø 0.30–0.46 on the edge read as a string of beads, big circles
// with the centre in the land give gentle bends), a band (Ø + band.w) in mud / gravel / snow, foam or snow arcs (± spread rad,
// px at zoom 1) on the water side, a land circle Ø `corner` on every outer water corner, a water circle Ø `cut` at
// every land tip. Sizes in tiles. Coast: pebbles in the band (share of the circles).
THEME.shoreArt = {
  at: [0.17, 0.5, 0.83], jitter: 0.08, dia: [0.6, 0.8], reach: [0.06, 0.22], corner: 0.5, cut: 0, // cut 0: big circles round the land tips already (Ø 0.36 read as a dark hole)
  band: { w: 0.14, coal: '#2a2a22', coast: '#3a3a36', mountain: '#3a3a36' },
  snow: { color: '#8a96a3', alpha: 0.35 }, snowArc: { color: '#dfe6ee', alpha: 0.22 },
  foam: '#f1ede4', foamA: 0.28, foamW: 1.5, spread: 0.6,
  pebble: '#6a665b', pebbles: 0.5, pebbleR: 0.03,
  surf: 0.1, // coast: the live surf runs this far beyond the band
  // B6.2 river (all water except coast and ice): dark middle, the old water colour `rim` tiles beyond the land circles,
  // 1 current stroke per tile (len, 1 px), at least `gap` from a bridge or path and `bank` from a bank across.
  river: { deep: '#101f24', openDeep: '#0d1e25', rim: 0.3, stroke: '#2b4a52', len: 0.35, gap: 0.15, bank: 0.4 },
  // ART Y5 (13.12.): a river by day (biome 'day') – blue middle (never darker, else a gorge), white current strokes,
  // a gravel bank `bandW` tiles, a shadow `shadowW` tiles under the bridge on the water (bottom and right, sun top left).
  riverDay: { deep: '#3f7a92', stroke: '#ffffff', strokeA: 0.35, band: '#a89f86', bandW: 0.08,
    shadow: 'rgba(20,40,50,0.35)', shadowW: 0.08 },
  // ART Y2 „Brandung“ (coast by day): a sand beach `bandW` tiles, still foam `foamW` px @ foamA `foamGap` tiles off it
  // (the foam does not move by day: the unrest budget belongs to the enemies).
  coastDay: { band: '#cbbf9a', bandW: 0.15, foam: '#f4f1e8', foamA: 0.5, foamW: 2, foamGap: 0.1 },
};
// ART Y (13.12.): pier names by day – a dark halo (screen px) under the light text, on meadow and on water.
THEME.pierHalo = { color: 'rgba(249,241,220,0.95)', w: 3.5 };
// ART D2: crossbow parts – magazine box of path B.
THEME.magazine = '#cbb891';
// ART B2 (Art 04.12.): three features per biome at the edge of the field – coast: beach and surf, quay wall,
// lighthouse; mountain: rock ridge, avalanche fence, peak. Sizes in tiles.
THEME.coastArt = {
  // QA-Spaß 04.12.: water by depth (shallow L* 26 → open sea L* 12), fewer wave marks on deep water – the coast line
  // reads at zoom 0.45. The beach is a soft shore since ART B6.1 (THEME.shoreArt).
  depth: ['#1d424b', '#18363f', '#132a33', '#0f222a'],
  // ART AB1: the ladder is a soft gradient – Euclidean distance to the land in tiles at each colour, sampled with
  // depthPx cells per tile (seaview.js). AB2: rare glints instead of the wave grid – share of water tiles with a glint
  // near the shore (distance < nearD) and in the open sea, place inside the tile, length and lift in tiles, w in px.
  depthStops: [0, 1.3, 2.6, 4], depthPx: 4,
  glint: { near: 0.30, far: 0.10, nearD: 1.5, inset: 0.2, sameRow: 0.2, len: 0.22, lift: 0.03, w: 1.5, tilt: 10,
    day: { color: '#ffffff', alpha: 0.35 }, night: { color: '#f1ede4', alpha: 0.18 } },
  // ART AB3: the quay wall has height – a shadow `w` tiles wide on the water, a water line `lineAt` tiles in front of
  // the stone (lineW px), both round in the corners of the basin (radius `round` tiles).
  quayShade: { shadow: 'rgba(20,40,50,0.30)', w: 0.10, line: '#ffffff', lineA: 0.18, lineAt: 0.12, lineW: 1, round: 0.12 },
  // ART AB4: a barge at the quay per `per` quay edges (≤ max), len × wide tiles, `gap` tiles off the stone, deck
  // `inset` tiles inside the hull, beams at these shares of the length, shadow `drop` tiles to the bottom right.
  barge: { per: 8, max: 3, space: 3, len: 0.9, wide: 0.34, gap: 0.06, inset: 0.05, beams: [-0.18, 0.08],
    hull: '#5a4632', deck: '#c9a878', beam: '#8a6a48', beamW: 1.5, outline: '#2a2f2c', outlineW: 1, shadow: 'rgba(20,40,50,0.30)', drop: 0.04 },
  // ART Y step 3: the sea by day – Q3 Meer `#3f7a92` in the middle of the ladder, shallow lighter, open sea a step deeper
  depthDay: ['#5f9cb2', '#4d8aa2', '#3f7a92', '#37708a'], foam: '#f1ede4', foamA: [0.28, 0.14], foamGap: 0.12, foamW: 0.035,
  quay: '#5a5f66', quayW: 0.14, joint: '#1a1f1c', jointStep: 0.5, bollard: '#1a1f1c', bollardR: 0.04, bollardStep: 2,
  tower: { r: 0.35, red: '#e5604f', white: 'rgba(241,237,228,0.8)', lantern: 0.11, rim: '#1a1f1c' },
  beam: { color: '#e6f0ff', alpha: 0.06, length: 4, angle: 40 },
};
// ART AH (Art 15.12.): the salt garden of Salzküste – dams (lehm like the beach, light edge on the sun side), six flat
// basins from sea blue over turquoise and muted pink to the white crust (L* 54 → 92), cracks and 3 salt cones in the
// crust. Sizes in tiles. Night (no day plate): every colour under `night.color` @ alpha, crust and cones @ saltAlpha.
THEME.saltGarden = {
  dam: '#c2b48e', light: '#e6dcc0', mainW: 0.26, damW: 0.18, round: 0.10,
  basins: ['#4d8aa2', '#6fa9b6', '#93bfb8', '#c39c9a', '#d8c0b9', '#ebe7dd'], glint: 0.09,
  sluice: { w: 0.34, h: 0.16, fill: '#5a4632', rim: '#2a2f2c', dot: '#d4a24c', dotR: 0.02, dotDx: 0.09 },
  crack: { color: '#cfc8b8', alpha: 0.5, n: [4, 6], len: [0.4, 0.8], top: 0.9, margin: 0.25 },
  cones: { d: [0.45, 0.40, 0.35], at: [0.55, 1.15, 1.7], dy: 0.45, light: '#fbfaf6', shade: '#d6d0c2', drop: 0.10 },
  night: { color: '#0a0e12', alpha: 0.45, saltAlpha: 0.35 },
};
// ART AF (Art 15.12.): scree and rock of the mountain by day (slope edge AF1, massif AF4, rock heads AF2).
const SCREE = { depth: 1.5, top: 6, bottom: 1, d: [0.042, 0.104], color: '#7e7a6e', alpha: 0.7 };
const ROCK = { fill: '#8a928a', light: '#d2d6c8', shadow: 'rgba(30,40,45,0.28)', drop: [0.08, 0.10] };
THEME.mountainArt = {
  peak: ['#2a3036', '#323a41', '#3a4148'], snow: '#dfe6ee', snowA: 0.55,
  // ART U3 „Das Massiv“: main peak `main` × the block, neighbours `near` × the main peak (left, right), `up` tiles higher.
  massif: { main: 0.78, near: [0.6, 0.45], up: 0.7 },
  // ART AF4 „Das Massiv bei Tag“: faces [shade, middle, light] (darkest L* ≥ 45), snow, a scree fan at the foot (AF1).
  day: { peak: ['#6e776f', '#9aa194', '#c9cdbf'], snow: '#f1f4f6', snowA: 0.9, shadow: 'rgba(30,40,45,0.28)', fan: { ...SCREE, depth: 1 } },
  // ART AF2/AF3 (mountainview.js landPieces): rock heads on the domes (n blocks `spread` tiles from the centre, together
  // Ø ≤ 0.8), dwarf pine groups (crowns Ø `size`, `gap` tiles apart, no ground plate – the forest has one and crowns
  // ≥ 0.45), boulders Ø `size` (a pair: the second `pairGap` to the bottom right). groups ≤ 7, `groupGap` apart;
  // boulders ≤ 8, `boulderGap` from pines and each other; `forestGap` tiles (Chebyshev) to a forest field, outside
  // `hqGap` tiles around the HQ; `foot` = tiles in front of the slope foot that come first; the massif group lies
  // `massifGap` tiles below the peak block. `pair` = share of boulder pieces that are a pair.
  land: { groups: 7, groupGap: 3, boulders: 8, boulderGap: 2, pair: 0.35, forestGap: 2, hqGap: 3, foot: [1, 4], massifGap: 1.5,
    head: { len: [0.26, 0.34], depth: [0.2, 0.26], spread: 0.14 },
    latsche: { size: [0.26, 0.38], gap: [0.2, 0.35] },
    boulder: { size: [0.3, 0.5], pairGap: 0.35 } },
};
// ART U2 „Der Hang als Bergstriche“ (slopeview.js, night values; chapter II has no day plate): hachures `len` tiles long
// down the fall line (half as long at the bottom edge), `w` px, `every` tiles apart, a row every `step` tiles; the top
// edge a line `edgeW` px; the band tilts from `lift` (top) to `sink` (bottom). Jitter (tiles across, share of the length)
// breaks the grid; the strokes fade in `fadeSteps` bands to `fade` × alpha at the bottom edge. Avalanche fences: `n`
// along the top edge, `len` tiles, `inset` tiles below it, `posts` posts `post` tiles long.
// ART Y2/Y4: hachures only in the top `depth` tiles under the top edge (rows in brick bond), below only the tilt.
// QA-Spaß 13.12. (Bergpass: „wie ein Lineal“): each hachure is a wedge `wedge` tiles wide at the top, a point downhill;
// no line on the top edge. w = width of the lesson's light strokes (px).
// Fewer, larger wedges (0.8 × 0.2 tiles, 3 rows in the top 2 tiles) – they still read at start zoom; no fences.
THEME.slopeArt = { len: 0.8, w: 1.5, wedge: 0.2, every: 0.45, step: 0.8, depth: 2, jitter: 0.07, jitterLen: 0.2, fadeSteps: 3,
  fade: 0.45, color: 'rgba(232,239,233,0.18)', lift: 'rgba(255,255,255,0.04)', sink: 'rgba(0,0,0,0.06)' };
// ART AF1 (Art 15.12.) „Der Hang als Felskante mit Geröll“ by day (slopeview.js, mountainview.js; replaces the wedges):
// face = Boden −4 L*, soft over `soft` tiles at the foot; rock blocks on the top edge every ≈ `every` tiles (jittered),
// `len` × `depth` tiles, jutting `over` tiles onto the plateau, light edge 1 px, shadow Q3 `drop`; scree in the top
// `depth` tiles downhill (`top` → `bottom` stones per tile², Ø `d` tiles: 2–5 px at 48 px); a gully every ≈ `every`.
// The lesson's light strokes still run down the (unseen) hachure lines (drawSlopeFlash, THEME.slopeArt).
// ART AJ (Art 16.12.) „Grünes Tal, steinerne Höhe“: the face is a ramp from `face` at the edge to the valley ground at the
// foot (AJ2); the rock edge in 2 rows (`row2`: every other block, `down` tiles downhill, shorter), a shadow band `shade`
// `w` tiles downhill under the edge, scree 2 tiles (POLISH AF rest). AJ1 plateau: the land above the edge up to the map
// border in `color` (valley L* −2 … −4, another hue), fading over `fade` tiles where the slope ends inside the map; grit dots
// Ø `d` tiles, one per `per` tile² (tileHash).
THEME.slopeArtDay = { face: '#a9ad9a', soft: 0.3, scree: { ...SCREE, depth: 2 },
  shade: { w: 0.3, color: 'rgba(30,40,45,0.22)' },
  // Art 16.12., 19:37 (Grenze AJ): the stone heath 2–4 L* darker than the valley, never lighter (lighter reads as haze, Q1)
  plateau: { color: '#b4afa0', fade: 3, grit: { d: [0.021, 0.042], color: '#8f8a7e', alpha: 0.35, per: 0.6 } },
  // Art 16.12., 19:37 (rest AJ): the edge wanders ±`wander` tiles (one value per tile along it, eased), blocks 0.25–0.4
  // tiles; `lipOver` tiles of stone past the widest wander, a point of the line every `lipStep` tiles (mountainDay only)
  rock: { ...ROCK, fill: '#7f877f', every: 0.4, len: [0.25, 0.4], depth: [0.25, 0.4], over: 0.1, row2: { down: 0.2, len: [0.25, 0.4] },
    wander: 0.2, lipOver: 0.05, lipStep: 0.1 },
  gully: { every: 1.2, len: [0.6, 1.0], from: 0.3, bend: 0.08, w: 1, color: 'rgba(94,106,98,0.30)' } };
THEME.clear = 'rgba(0,0,0,0)'; // the transparent middle stop of a gradient (slope and dome light)
// ART A2 Kantenlicht: light from top left – a hairline on the top and left contour of every body and socket.
THEME.edgeLight = { color: 'rgba(241,237,228,0.14)', width: 0.5 }; // width × the outline width of the box
// ART P3 Szenerie (sceneryview.js): dark model pieces (body L* 16–22, darker than any building), outline 1.5 px in the
// ground patch colour of the chapter, never brass. Window dark outside the net light, lit in the chapter's lamp colour.
THEME.scenery = {
  outlineW: 1.5, windowDark: '#2a2f2c', windowA: 0.9, glowA: 0.10,
  I: { body: '#2c2f2a', roof: '#35302b', line: '#2f3a33', light: '#ffd9a0' },
  II: { body: '#2b3135', roof: '#30353a', line: '#2a3036', light: '#e6f0ff' },
  III: { body: '#2d3237', roof: '#36312d', line: '#303845', light: '#ffc87a', snow: '#c9d3dc', snowA: 0.5, flag: '#7a3a2c' },  // Optik-Probe „helle Platte“: model pieces by day – mid-dark wood and slate on the meadow, a soft shadow
  // (shadow, offset `drop` tiles to the bottom right) instead of the night windows' dark.
  // ART Q3/Q1: body and roof of chapter I by day, lit windows #ffd36b, dark ones #4a4232 (not black on the meadow).
  day: { body: '#85735a', roof: '#6a5a48', line: '#4a4232', light: '#ffd36b', windowDark: '#4a4232',
    shadow: 'rgba(40,48,20,0.30)', drop: [0.08, 0.10] },
  // ART W1/Q3 Spalte III: chapter III by day – grey-brown wood, snow roofs, long blue shadows (low winter sun).
  winterDay: { body: '#948c80', roof: '#7a7268', line: '#4a4232', light: '#ffd36b', windowDark: '#4a4232',
    snow: '#f1f4f6', snowA: 0.85, flag: '#b4533c', shadow: 'rgba(40,55,90,0.28)', drop: [0.14, 0.10] }, // flag: ART P3.W pole
  // ART Y step 2 (Q3 Spalte II): chapter II by day – stone body, slate roof, the clear morning shadow.
  mountainDay: { body: '#8a8072', roof: '#5e6a70', line: '#4a4232', light: '#ffd36b', windowDark: '#4a4232',
    shadow: 'rgba(30,40,45,0.28)', drop: [0.08, 0.10],
    rock: '#8a928a', rockLight: '#d2d6c8', pine: '#5f7a64', pineLight: '#7f9a82' }, // ART AF2/AF3 (rock as AF1)
};
THEME.scenery.coastDay = THEME.scenery.mountainDay; // ART Y step 3: one chapter, one morning
// ART AA1 (Art 13.12.) „Messing liegt nie auf Gras“: the ways by day (wayview.js), chapters I and II the same.
// Sizes in tiles unless `px`. 0 path: a solid trodden line; 1 cart road: dark dam, copper on top; 2 track: gravel bed
// with an edge and a drop shadow, sleepers, two brass rails. cutGap: the bed is open over a cut (saboteur).
const DAY_WAY = {
  // POLISH (Art 16.12., Kohlental W9 at start zoom): the trodden path read only at second glance (1.95 : 1 on the lit
  // meadow). Darker earth (≥ 2.8 : 1 on every day ground, still lighter than the dam) and never thinner than minPx screen px.
  path: { color: '#644f34', a: 0.85, w: 0.08, minPx: 3 },
  dam: { color: '#4a3826', a: 0.9, w: 0.13, metal: '#c8743c', metalPx: 3 },
  bed: { color: '#6f675c', w: 0.30, edge: '#4c453c', edgeA: 0.5, edgePx: 1, drop: 0.04,
    sleeper: '#3a2d20', sleeperPx: 2, sleeperLen: 0.24, every: 0.25, rail: '#d4a24c', railPx: 1.5, apart: 0.14 },
  spark: '#e07a2c', // C1 grow spark by day (Q2)
  cutGap: 0.4,
  outline: '#2a2f2c', // AA2: contour of a basket (light goods on light ground)
};
for (const k of ['day', 'mountainDay', 'coastDay']) THEME.biomes[k].way = DAY_WAY;
THEME.mask = '#000000'; // Netzlicht: ink that erases the dusk (destination-out)
// ART I1/I3 (Art 05.12.): network nodes are stops on a line plan – a brass ring without a tile. Sizes in tiles
// (radius = half the diameter of ART), line widths in tiles (× 48 = px at zoom 1). The depot lamp has the net light
// colour of the biome (biome.light.glow), drawn @ lampA over the dark fill so it stays at L* ≤ 85 (A1).
THEME.role = {
  node: {
    ring: '#c9942f', fill: '#1f2522', r: 0.31, ringW: 4 / 48, offRingA: 0.6,
    lampR: 0.10, lampA: 0.85, off: '#3a2d20', glowR: 0.35, glowA: 0.18, flareA: 0.26, glowMax: 0.30,
    ring2R: 0.38, ring2W: 1.5 / 48, ring2A: 0.7, glow2R: 0.425, rivet: '#f1ede4', rivetR: 0.025,
    symbolR: 0.15, topLampR: 0.05, shadowR: 0.33, shadowOff: 0.04,
    // POLISH 5 „Gleiches sieht gleich aus“ (QA 04.–05.12.): every node has its own outline, not only its symbol.
    // Service hall = cog ring (teeth × toothW tiles, toothOut beyond the ring).
    teeth: 10, toothW: 0.075, toothOut: 0.065,
  },
  // I1 Werkhalle (processing): body 0.84 × 0.64 flush with the tile bottom, saw-tooth roof 3 × 0.28 wide, 0.12 high
  // (steep side right, teeth in the chain colour), chimney 0.10 × 0.22 at the right corner, feature Ø ≤ 0.34 on the front.
  hall: { body: '#e4d6b5', w: 0.84, h: 0.64, tooth: 0.12, chimneyW: 0.10, chimneyH: 0.22, feature: 0.34,
    chainA: 0.85, idleA: 0.45, roof: '#e8dabb' },
  // Probe „Werk mit Weiche“ (ART S4, tiles per stage): Tempo makes the hall wider (one more roof tooth each), Sparwerk
  // raises the chimney and gives it a copper band.
  factoryWay: { wider: 0.08, higher: 0.15, band: 0.035 },
  // I1 Rohstoff: a flat plate 0.80 × 0.80 (radius 0.08), the field pattern stays visible at the edge; chain band
  // 0.06 high at its lower edge.
  raw: { plate: 0.80, radius: 0.08, lift: 8, band: 0.06, bandA: 0.70, rim: '#3a281a', shadowOff: 0.04 },
  // I2 chain dot on the tower socket (bottom left), Ø 0.12, 1 px outline.
  dot: { r: 0.06, rim: '#3a281a', at: 0.36 },
  // ART X1 (12.12., only maps in CONFIG.dayPlate): „Ein Haus hat ein Dach und eine Wand.“ A wall strip `wall` tiles
  // high at the bottom of the body (the roof above it is that much shorter), a roof edge top and left at roof +edge L*.
  // Material per role (roof / wall); the raw plate only gets a lower lip (`lip` tiles, rim @ lipA): it lies flat.
  day: { wall: 0.10, edge: 14, lip: 0.05, lipA: 0.5,
    hall: { roof: '#5a3a2e', wall: '#432a21' }, // Werkhalle: brick
    lab: { roof: '#284c4c', wall: '#1c3636' }, // Labor: patina
    hq: { roof: '#33302c', wall: '#24221f' } }, // HQ and Vorposten: slate
};
// ART I2 Kettenfarbe (Art 05.12.): one chain = one colour, from its good (A, B and D use a substitute).
// Measured CIELAB ΔE ≥ 20 to each other and to brass. Never on ways, carriers, nodes or the HQ.
// POLISH 5 (QA 04.–05.12.): A and B looked alike at zoom 0.75–1 (both light, L* 77/76). A is now a light cream
// (L* 82), B a cooler, darker steel (L* 61): they differ in lightness, which reads at every zoom (ΔE A–B ≥ 35).
// ART K (Art 06.12.): factory states at the building (factorystate.js). Sizes in tiles, times in seconds.
// prio (K1): badge Ø, star Ø, badge centre offset from the building centre, frame 2 px @ frameA with gap and radius,
// pop 0.7 → 1.1 → 1.0 over `pop`, shrink over `shrink`, light dot Ø `dot` @ dotA over `ride` s, under minZoom only the frame.
// frost (K2): rime caps (cap thick, from capFrom of the slope), snow band, 3 icicles (iceW × iceL at iceAt of the
// body width), smoke rises at smokeRise × speed.
THEME.factory = {
  prio: { badge: 0.38, star: 0.24, at: -0.36, fill: '#ede1c5', gold: '#a57a12', rimW: 1.5, frameW: 2, frameA: 0.55,
    gap: 0.04, radius: 0.08, pop: 0.25, shrink: 0.2, popFrom: 0.7, popPeak: 1.1, dot: 0.16, dotA: 0.8, ride: 0.8, minZoom: 0.7 },
  frost: { rime: '#443121', rimeA: 0.6, cap: 0.035, capFrom: 0.45, band: 0.05, bandA: 0.35, ice: '#4c3927', iceA: 0.55,
    iceW: 0.05, iceL: 0.08, iceAt: [0.18, 0.42, 0.66], smokeRise: 0.6 },
};
THEME.chain = { A: '#dcae66', B: '#838993', C: '#d9702c', D: '#4d94c4', E: '#a9bb38', F: '#7f8a4c', G: '#9a70bf' };
// SLC-022 Feldzug-Karte, values from ART.md H2 (Art 05.12., 13:37) – the campaign is a model railway board.
// node = ring box in px (THEME.role.node.r × node = ring radius); pad = room for the chapter title (top) and the map
// names (bottom); picA/picLocked = title picture opacity (locked also grey); shade = dark veil, vignette = edge of every
// field; seam = line between chapters.
// H2.3 lines by state: locked = dots, open = dashed path, won = track (2 brass rails, sleepers). band = the delivery to
// the picked map in its colour between the rails, arrow at the target ring. portal = tunnel on a chapter seam. train =
// the chosen delivery (loco copper, 2 wagons in the delivery colour): run s to the target ring, hold s there with a glow.
// grow = s a new track needs after a victory. H2.4 rings: lamp Ø per chapter light, glow Ø, ring3 = second ring of a map
// with 3 stars, flag = HQ flag on the next map. H2.2 names: size, outline.
THEME.campaignNet = {
  ground: '#efe2c2', node: 52, pad: { top: 64, bottom: 68 }, picA: 0.95, picLocked: 0.5, picGrey: 0.6, shade: 'rgba(246,236,212,0.12)',
  vignette: '#f1e6cc', vignetteA: 0.5, seam: 'rgba(137,104,47,0.25)',
  dot: { color: '#412e1f', a: 0.18, w: 2, gap: 10 },
  path: { color: '#412e1f', a: 0.28, w: 2, dash: [6, 7] },
  rail: { color: '#89682f', a: 0.85, w: 1.5, gauge: 5 }, sleeper: { color: '#6b543c', len: 7, w: 2, step: 9 },
  band: { w: 3, a: 0.85, offerA: 0.5 }, arrow: 9,
  portal: { w: 14, h: 10, fill: '#6b543c', rim: '#89682f', rimW: 1.5, gap: 6 },
  train: { loco: '#a75f2f', locoW: 12, locoH: 8, radius: 2, chimney: '#3a281a', chimneyR: 1.5, wagonW: 9, wagonH: 7,
    gap: 2, run: 3.0, hold: 0.8, holdGlowA: 0.26, still: 0.6,
    badge: { r: 12, icon: 18, dy: -17, fill: '#ecdfc2', rimW: 2 } },
  // SL-070: the kit sign beside every delivery line (tap = pick it). at = share of the line from the giving ring, off = px
  // beside the line (rail half + sign radius), r = sign radius, node = button box of a ring (px from its centre).
  tag: { at: 0.5, off: 30, r: 22, node: { w: 96, top: -28, bottom: 56 } },
  grow: 0.8,
  lamps: ['#c98a1e', '#4d94c4', '#c98a1e'], lampR: 8, lampOff: '#b9a57e', glowR: 48, glowA: 0.32,
  ring3: { r: 31, w: 1.5, color: '#89682f', a: 0.7 }, picked: 1.15, lockedA: 0.5,
  flag: { color: '#89682f', mast: '#412e1f', w: 10, h: 7, mastH: 14 },
  name: { size: 14, pickedSize: 15, color: '#412e1f', picked: '#89682f', outline: '#f1e6cc', outlineA: 0.85, outlineW: 4,
    lockedA: 0.55, dy: 31, starSize: 11, starDy: 46, starOff: 'rgba(65,46,31,0.45)', otherA: 0.6 },
};

/** Writes the theme as CSS custom properties (--bg, --panel, ...) onto an element. */
export function applyTheme(el) {
  const vars = {
    bg: THEME.bg, panel: THEME.panel, 'panel-solid': THEME.panelSolid, line: THEME.panelLine, text: THEME.text, muted: THEME.muted,
    accent: THEME.brass, brass: THEME.brass, steam: THEME.steam, copper: THEME.copper, good: THEME.ok, warn: THEME.warn, idle: THEME.idle,
    danger: THEME.danger, gold: THEME.gold, research: THEME.research, field: THEME.field, font: THEME.font, 'font-text': THEME.fontText,
    ...THEME.css,
  };
  for (const [k, v] of Object.entries(THEME.chain)) vars[`chain-${k.toLowerCase()}`] = v; // ART I2: --chain-a … --chain-f
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(`--${k}`, v);
}

/** Biome of a map (ART.md B): its rows from THEME.biomes, chapter I (coal) for maps without one. */
export function biomeOf(name) {
  return THEME.biomes[name] ?? THEME.biomes.coal;
}

/** Hex colour '#rrggbb' with an opacity as a CSS colour (Netzlicht gradients, netlight.js). */
export function tint(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** ART F1: '#rrggbb' or '#rgb' with opacity a as an rgba() string (null for any other colour). */
export function hexAlpha(hex, a) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/(.)/g, '$1$1') : m[1];
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Opaque colour of `top` laid over `base` with opacity k (both #rrggbb) – no alpha piles up where shapes overlap. */
export function mixHex(base, top, k) {
  const p = (h, i) => parseInt(h.slice(i, i + 2), 16);
  const c = [1, 3, 5].map((i) => Math.round(p(base, i) * (1 - k) + p(top, i) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Depot store (v0.238): the small bar under a depot – dark track, brass fill; `w`/`h` in tiles, at least `minPx` high.
// hqTop: the HQ bar starts under its plate („HQ II“ ends at 1.06 of the piece).
THEME.depotStore = { track: 'rgba(249,241,220,0.95)', fill: THEME.brass, w: 0.7, h: 0.09, minPx: 3, gap: 0.04, hqTop: 1.1 };
// ART S (09.12.): a way shows on the piece – „weiter wächst nach außen, stärker nach innen und oben“. Sizes in tiles.
// Leitstelle / Umschlag grow outwards (mast, arms, rail ring; switch tongues), Zeughaus / Arsenal inwards and up
// (crates, merlons, shield; crates in the ring). Under `detailZoom` only the silhouette (mast, merlons, tongues).
THEME.branch = {
  minZoom: 0.35, detailZoom: 0.6,
  crate: '#d0a468', crateEdge: '#3a281a', band: THEME.brass,
  mast: { w: 0.08, h: 0.55, lamp: 0.14, arm: 0.3, armW: 2, cone: 40, coneLen: 0.8, coneCol: '#a57a12', coneA: 0.10, turn: 4, busy: 0.05 },
  rail: { r: 1.25, w: 2, a: 0.55, tongue: 0.25 },
  stack: 0.2, merlon: { n: 5, w: 0.14, h: 0.10 }, shield: { d: 0.3, cross: '#412e1f' },
  notch: { size: 0.10, w: 2, max: 3, gap: 0.06 },
  tongue: { len: 0.22, w: 3, stop: 0.08 },
  box: { size: 0.15, at: 0.145, lift: 0.03 },
  // S3: the preview of the new land – soft shape (night: biome light, day: the haze lifts), brass edge, tower spots
  preview: { a: 0.14, day: { color: '#5a6a3c', a: 0.10, blend: 'multiply' }, dash: [6, 6], speed: 12, edgeW: 2, edgeA: 0.7,
    spot: 0.10, spots: 10, ghostA: 0.5, fade: 0.3, landPulse: 0.6 }, // landPulse: rings per second on fresh spots (main.js landSpots)
};
