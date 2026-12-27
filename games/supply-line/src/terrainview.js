// Static terrain layer (moved out of render.js, Code-Atlas Scheibe 3b, 09.12.): ground, biome features, heaps, fields,
// water, bridges, path with chevrons and the gates – painted once into an offscreen canvas per scale (layerAt in
// render.js). render.js re-exports heapSpots for the tests.
import { drawSlopes, drawTerraces, drawPlateau } from './slopeview.js';
import { drawShores, riverStroke } from './shoreview.js';
import { drawFieldFills, fieldSurface, forestLook, drawCanopy, drawGroundParts, stumpSpots, drawStumps } from './fieldart.js';
import { drawBiomeStatic } from './biomeview.js';
import { drawSeaDepth, drawGlints, drawQuayShade, drawBarges } from './seaview.js';
import { drawSaltGarden } from './saltview.js';
import { drawPines, drawWinterPathEdge, drawWinterTracks, drawSledTracks, drawWinterStatic, setWinterLook } from './winterview.js';
import { drawScenery } from './sceneryview.js';
import { drawFields, drawTips, tipSpots, drawPastures, drawMarram } from './farmview.js';
import { THEME, biomeOf, tint } from './theme.js';
import { TERRAIN, TERRAIN_NAMES, gatesOf, gateSpot } from './sim/map.js';
import { onLandmark } from './sim/landmark.js';
import { landOf } from './landart.js';
import { tileHash, domeSpots, domeRadius } from './mountainview.js';

export { domeSpots }; // ART U1 domes live in mountainview.js (AF2 puts a rock head on each)

const TAU = Math.PI * 2;

// Offscreen pixels per world unit. Two layers: sharp (2) for close views and light (1) for
// zoomed-out views, where scaling the big layer down every frame would cost the most.
export const TERRAIN_SCALES = [1, 2];

// Painted snow pines (landart.js wood): how many per tile and how big, like drawPines.
const WINTER_WOOD = { kind: 'snow', size: 0.4, trees: [2, 3, 3] };

function isWaterNear(map, col, row) {
  return map.terrainAt(col, row - 1) === TERRAIN.water || map.terrainAt(col, row + 1) === TERRAIN.water
    || map.terrainAt(col - 1, row) === TERRAIN.water || map.terrainAt(col + 1, row) === TERRAIN.water;
}


/**
 * Ground: a few very soft patches, nothing else (Art 2026-11-30, Mini Metro: the ground is quiet –
 * network, buildings and goods are the brightest things on the map).
 */
function drawGroundPatches(g, map, T, unused, biome) {
  if (!biome.patchAlpha) return; // ART B3.1: chapter II and III have no patches (they read as camouflage)
  const [light, dark] = biome.patch;
  const { rx, ry } = biome.patchSize ?? { rx: [0.7, 3], ry: [0.45, 2] };
  g.globalAlpha = biome.patchAlpha;
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      const t = map.terrainAt(col, r);
      if (t !== TERRAIN.ground && !unused.has(TERRAIN_NAMES[t])) continue;
      const h = tileHash(col, r, 1);
      if (h > 0.22) continue;
      g.fillStyle = h < 0.11 ? light : dark;
      g.beginPath();
      g.ellipse(col * T + T * (0.3 + tileHash(col, r, 2) * 0.4), r * T + T * 0.5, T * (rx[0] + h * rx[1]), T * (ry[0] + h * ry[1]), tileHash(col, r, 3) * Math.PI, 0, TAU);
      g.fill();
    }
  }
  g.globalAlpha = 1;
}

/**
 * Biome feature (ART.md B, chapter II/III): decoration on a few empty ground tiles away from path and fields –
 * domes (chapter II, ART U1), soft snow drifts (winter) or heaps (chapter I).
 */
function drawBiomeFeature(g, map, T, unused, biome) {
  const f = biome.feature;
  if (!f) return;
  if (f.kind === 'heaps') { drawHeaps(g, map, T, f, biome.shadow); return; }
  if (f.kind === 'domes') { drawDomes(g, map, T, f); return; }
  const free = (col, r) => {
    const t = map.terrainAt(col, r);
    return t === TERRAIN.ground || (t !== undefined && t !== TERRAIN.path && t !== TERRAIN.water && t !== TERRAIN.bridge && unused.has(TERRAIN_NAMES[t]));
  };
  g.strokeStyle = f.color;
  g.lineCap = 'round';
  for (let r = 1; r < map.rows - 1; r++) {
    for (let col = 1; col < map.cols - 1; col++) {
      if (tileHash(col, r, 41) >= f.share) continue;
      if (!free(col, r) || !free(col - 1, r) || !free(col + 1, r) || !free(col, r - 1) || !free(col, r + 1)) continue;
      const cx = (col + 0.5) * T;
      const cy = (r + 0.5) * T;
      const rot = (tileHash(col, r, 42) - 0.5) * 0.8;
      // ART B3.1/W4 snow drift: a long flat arc (f.len tiles), open to east-south-east (wind from west-north-west),
      // with a 1 px lee shadow 2 px further into the lee.
      const len = (f.len[0] + tileHash(col, r, 43) * f.len[1]) * T;
      const R = T * 2.6;
      const span = len / (2 * R);
      const wind = 0.38 + rot * 0.2; // direction of the lee (≈ ESE)
      const ox = cx + Math.cos(wind) * R * 0.85;
      const oy = cy + Math.sin(wind) * R * 0.85;
      g.strokeStyle = f.color;
      g.lineWidth = f.width;
      g.beginPath(); g.arc(ox, oy, R, wind + Math.PI - span, wind + Math.PI + span); g.stroke();
      if (!f.lee) continue;
      g.strokeStyle = f.lee;
      g.lineWidth = 1;
      g.beginPath(); g.arc(ox, oy, R - 2, wind + Math.PI - span, wind + Math.PI + span); g.stroke();
    }
  }
  g.lineCap = 'butt';
}

/**
 * ART B4.5 Halden (chapter I): spoil heaps on empty ground at least 2 tiles from the path, `gap` tiles apart, at most
 * `share` of the tiles and `limit[map.id] ?? max` per map. Pure choice in heapSpots (tested), drawing below.
 */
export function heapSpots(map, f) {
  const ground = (c, r) => map.terrainAt(c, r) === TERRAIN.ground;
  const cand = [];
  for (let r = 2; r < map.rows - 2; r++) {
    for (let col = 2; col < map.cols - 2; col++) {
      const h = tileHash(col, r, 51);
      if (h >= f.share) continue;
      // keep the first build ring around the HQ free (a heap there reads as a blocked tile)
      if (map.hq && Math.max(Math.abs(col - map.hq.col), Math.abs(r - map.hq.row)) <= f.hqFree) continue;
      let ok = true;
      for (let dr = -2; dr <= 2 && ok; dr++) {
        for (let dc = -2; dc <= 2 && ok; dc++) {
          const t = map.terrainAt(col + dc, r + dr);
          if (t === TERRAIN.path || t === TERRAIN.bridge || t === TERRAIN.coal) ok = false; // ART B5.3: no heap near coal
          else if (Math.abs(dc) <= 1 && Math.abs(dr) <= 1 && !ground(col + dc, r + dr)) ok = false;
        }
      }
      if (ok) cand.push({ col, row: r, h });
    }
  }
  cand.sort((a, b) => a.h - b.h);
  const max = f.limit?.[map.id] ?? f.max;
  const out = [];
  for (const c of cand) {
    if (out.length >= max) break;
    if (out.some((o) => Math.max(Math.abs(o.col - c.col), Math.abs(o.row - c.row)) < f.gap)) continue;
    out.push(c);
  }
  return out;
}


/** Closed wobbly ring around (cx, cy): radius R px, wobble w[k] at the knots, cosine-blended between them. */
function domeRing(g, cx, cy, R, w, add = false) {
  const n = w.length;
  const steps = n * 8;
  if (!add) g.beginPath(); // add: append the ring to the current path (a clip with a hole)
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    const u = (a / TAU) * n;
    const k = Math.floor(u) % n;
    const m = (1 - Math.cos((u - Math.floor(u)) * Math.PI)) / 2;
    const rr = R * (1 + w[k] * (1 - m) + w[(k + 1) % n] * m);
    if (i) g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else g.moveTo(cx + rr, cy);
  }
  g.closePath();
}

function drawDomes(g, map, T, f) {
  for (const { col, row } of domeSpots(map, f)) {
    const cx = (col + 0.5) * T;
    const cy = (row + 0.5) * T;
    const R = domeRadius(col, row, f) * T;
    const w = Array.from({ length: f.knots }, (_, k) => (tileHash(col, row, 63 + k) * 2 - 1) * f.wobble);
    // slope light: 135° from top left (light) to bottom right (shade), a soft edge in 3 layers
    const d = R * Math.SQRT1_2;
    const grad = g.createLinearGradient(cx - d, cy - d, cx + d, cy + d);
    grad.addColorStop(0, f.light);
    grad.addColorStop(0.5, THEME.clear);
    grad.addColorStop(1, f.shade);
    g.fillStyle = grad;
    g.globalAlpha = 1 / 3;
    for (const s of [-0.5, 0, 0.5]) { domeRing(g, cx, cy, R + s * f.soft * T, w); g.fill(); }
    g.globalAlpha = 1;
    if (f.layer) { domeLayers(g, cx, cy, R, w, f, T); continue; } // ART AJ3 (mountainDay)
    // closed rings, the inner ones brighter (the top of the dome)
    g.lineWidth = 1;
    for (let i = 0; i < f.rings; i++) {
      const a = f.rings > 1 ? f.outer + ((f.inner - f.outer) * i) / (f.rings - 1) : f.outer;
      g.strokeStyle = tint(f.line, a);
      domeRing(g, cx, cy, R - i * f.gap * T, w);
      g.stroke();
    }
  }
}

/**
 * ART AJ3: the rings as stacked cardboard layers. Each layer casts a crescent of shadow `drop` tiles down right onto
 * the one below (outside its own ring – no line around it), is a little lighter, and has a light edge top left
 * (Art 16.12., 19:37: „nur Licht- und Schattenkante“, the rings no longer read as contour lines).
 */
function domeLayers(g, cx, cy, R, w, f, T) {
  const k = 2 * R;
  const off = f.drop * T;
  for (let i = 0; i < f.rings; i++) {
    const r = R - i * f.gap * T;
    g.save();
    g.beginPath();
    g.rect(cx - k, cy - k, 2 * k, 2 * k);
    domeRing(g, cx, cy, r, w, true);
    g.clip('evenodd'); // outside this ring only
    g.fillStyle = f.edgeShade;
    domeRing(g, cx + off, cy + off, r, w);
    g.fill();
    g.restore();
    g.fillStyle = f.layer;
    domeRing(g, cx, cy, r, w);
    g.fill();
    g.save();
    g.beginPath(); g.moveTo(cx + k, cy - k); g.lineTo(cx - k, cy + k); g.lineTo(cx - k, cy - k); g.closePath(); g.clip();
    g.strokeStyle = f.edgeLight;
    g.lineWidth = 1;
    domeRing(g, cx, cy, r, w);
    g.stroke();
    g.restore();
  }
}

function drawHeaps(g, map, T, f, shadow) {
  for (const { col, row } of heapSpots(map, f)) {
    const d = f.size[0] + tileHash(col, row, 52) * (f.size[1] - f.size[0]);
    const cx = (col + 0.5) * T;
    const cy = (row + 0.5) * T;
    const rx = (d / 2) * T;
    const ry = rx * 0.62; // flat hill seen from above at a slight angle
    g.fillStyle = shadow; // ART A: light from top left, shadow to the bottom right
    g.beginPath(); g.ellipse(cx + T * 0.06, cy + T * 0.08, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = f.color;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
    g.strokeStyle = THEME.edgeLight.color; // ART A2: hairline on the top-left contour – a hill, not a hole
    g.lineWidth = 1;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
    g.fillStyle = f.coal;
    for (let i = 0; i < 3; i++) {
      const a = tileHash(col, row, 53 + i) * TAU;
      const k = 0.25 + tileHash(col, row, 56 + i) * 0.4;
      g.beginPath(); g.arc(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, (f.dot / 2) * T, 0, TAU); g.fill();
    }
  }
}

/**
 * SL-032 map 4: a bridge tile – a light deck across the river with plank gaps and brass rails on the
 * water sides. It is brighter than the ground: a bridge is part of the supply puzzle.
 */
function drawBridge(g, map, col, r, T, biome) {
  const [, gap, rail] = biome.terrain.bridge ?? THEME.terrain.bridge;
  const x = col * T;
  const y = r * T;
  const wet = (c, rr) => map.terrainAt(c, rr) === TERRAIN.water;
  // The deck runs from bank to bank: across (planks vertical) if water lies above or below.
  const across = wet(col, r - 1) || wet(col, r + 1) || (!wet(col - 1, r) && !wet(col + 1, r));
  g.strokeStyle = gap;
  g.lineWidth = T * 0.035;
  g.beginPath();
  for (let i = 1; i < 4; i++) {
    if (across) { g.moveTo(x + (i * T) / 4, y + T * 0.12); g.lineTo(x + (i * T) / 4, y + T * 0.88); }
    else { g.moveTo(x + T * 0.12, y + (i * T) / 4); g.lineTo(x + T * 0.88, y + (i * T) / 4); }
  }
  g.stroke();
  g.fillStyle = rail;
  const w = T * 0.09;
  if (wet(col, r - 1)) g.fillRect(x, y, T, w);
  if (wet(col, r + 1)) g.fillRect(x, y + T - w, T, w);
  if (wet(col - 1, r)) g.fillRect(x, y, w, T);
  if (wet(col + 1, r)) g.fillRect(x + T - w, y, w, T);
  if (!map.day || map.biome === 'winter') return;
  // ART Y5: by day the deck casts a shadow on the water below and to the right (sun top left).
  const D = THEME.shoreArt.riverDay;
  g.fillStyle = D.shadow;
  if (wet(col, r + 1)) g.fillRect(x, y + T, T, D.shadowW * T);
  if (wet(col + 1, r)) g.fillRect(x + T, y, D.shadowW * T, T);
}

/**
 * unused: Set of resource terrain names this match never uses (terrainUnused) – drawn as plain ground, so the map
 * shows only what the player can work (Lesbarkeit 2026-12-01: Kohlental showed 4 grey fields without use).
 * clear: { cut, bare } tile sets of the wood without trees (clearingOf: under a sawmill, worked-out field).
 */
export function buildTerrainLayer(map, T, TERRAIN_SCALE, unused = new Set(), open = false, clear = null, hidden = null, cracks = 0, tipsHidden = null) {
  const W = map.cols * T;
  const H = map.rows * T;
  const c = document.createElement('canvas');
  c.width = W * TERRAIN_SCALE;
  c.height = H * TERRAIN_SCALE;
  const g = c.getContext('2d');
  if (!g) return null; // Safari: no canvas memory left (canvasmem.js)
  g.scale(TERRAIN_SCALE, TERRAIN_SCALE);
  const biome = biomeOf(map.look ?? map.biome);
  const coast = map.biome === 'coast'; // ART AB: the sea as a gradient from the shore with rare glints (seaview.js)
  const winter = map.biome === 'winter';
  if (winter) setWinterLook(map.day); // Probe „Wintertag“ (ART W1): pines, ice and train by day
  const ice = winter && !open; // map 12 „Eisgang“: open = the ice broke (sim/thaw.js)
  const river = !coast && !ice; // ART B6.2: rivers, lakes and the open water after the thaw (not coast, not ice)
  // ART Y5: rivers and lakes by day (coast and ice have their own); ART Y step 4: Eisgang's open water after the thaw
  const dayWater = map.day && !coast && (!winter || open);
  const R = dayWater ? { ...THEME.shoreArt.river, ...THEME.shoreArt.riverDay } : THEME.shoreArt.river;
  const sea = map.day ? THEME.coastArt.depthDay : THEME.coastArt.depth; // ART Y step 3: the sea by day
  const cleared = clear && (clear.cut.size || clear.bare.size) ? new Set([...clear.cut, ...clear.bare]) : null;
  // „Gemalte Modellbahn-Landschaft“ (27.12.): the painted kit of this look, or null while its pictures load (flat look)
  const land = landOf(map.look)?.begin(g, map, T, TERRAIN_SCALE) ?? null;
  const groundFill = land ? land.ground : biome.ground;
  g.fillStyle = groundFill;
  g.fillRect(0, 0, W, H);
  if (land) land.blotches(); else drawGroundPatches(g, map, T, unused, biome);
  if (map.look === 'mountainDay') { g.globalAlpha = land?.look.plateauA ?? 1; drawPlateau(g, map, T); g.globalAlpha = 1; } // ART AJ1: the stone plateau above the slope
  drawBiomeFeature(g, map, T, unused, land && biome.feature?.kind === 'domes' ? { ...biome, feature: { ...biome.feature, layer: null, rings: 0 } } : biome); // painted: a soft rise, no rings
  const tips = tipSpots(map, biome.tip); // ART AC: farmland and a spoil tip outside the network (chapter I by day)
  drawFields(g, map, T, biome.fields, biome.shadow, tips, land);
  if (tips.length) drawTips(g, map, T, biome.tip, biome.shadow, tips, tipsHidden, land);
  drawPastures(g, map, T, biome.pasture, biome.shadow, land?.look.pastureA); // ART AE2: pasture behind dry-stone walls (coast by day)

  const pattern = {
    [TERRAIN.forest]: 'forest', [TERRAIN.ore]: 'ore', [TERRAIN.coal]: 'coal', [TERRAIN.oil]: 'oil', [TERRAIN.copper]: 'copper', [TERRAIN.water]: 'water', [TERRAIN.bridge]: 'bridge',
  };
  // Fields: a soft fill first (ART B5.1, fieldart.js), then water and bridges flat, then the marks in a second pass,
  // so a mark may reach into the next tile.
  const kindAt = (c, rr) => { const k = pattern[map.terrainAt(c, rr)]; return k && !unused.has(k) ? k : null; };
  if (land) land.earth(kindAt);
  drawFieldFills(g, map, T, kindAt, (kind) => {
    const colour = fieldSurface(kind, map.look ?? map.biome, (biome.terrain[kind] ?? THEME.terrain[kind])[0]);
    return land ? land.field(kind, colour) : colour;
  });
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      const kind = pattern[map.terrainAt(col, r)];
      if (!kind || unused.has(kind) || (kind !== 'water' && kind !== 'bridge') || (kind === 'water' && coast)) continue;
      g.fillStyle = kind === 'water' && river && land ? land.look.water.deep : kind === 'water' && river ? (winter && !dayWater ? R.openDeep : R.deep) // ART B6.2
        : (biome.terrain[kind] ?? THEME.terrain[kind])[0];
      g.fillRect(col * T, r * T, T, T);
    }
  }
  if (coast) {
    drawSeaDepth(g, map, T, sea); // AB1
    drawSaltGarden(g, map, T); // ART AH: the lagoon of Salzküste is a salt garden
    drawGlints(g, map, T); // AB2
  }
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      const kind = pattern[map.terrainAt(col, r)];
      // ART B3.2: ice, drawn by drawWinterStatic; the coast sea above (seaview.js)
      if (kind !== 'water' || !river || land) continue; // painted: brush strokes (landart.js water)
      // ART B6.2: one static current stroke per tile, parallel to the river (shoreview.js).
      const k = riverStroke(map, col, r);
      if (!k) continue;
      g.strokeStyle = R.stroke;
      g.globalAlpha = R.strokeA ?? 1;
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(k.x0 * T, k.y0 * T); g.lineTo(k.x1 * T, k.y1 * T); g.stroke();
      g.globalAlpha = 1;
    }
  }
  if (land && !ice) land.water();
  // ART B6.1: soft shores over the wave marks, under bridges, scree and the canopy (winter: after the ice).
  // Land circles take the ground colour: a field keeps its own soft edge (B5.1) a little inside its tile.
  const landColour = () => groundFill;
  const waterColour = () => (coast ? sea[0] : land ? land.look.water.rim : (biome.terrain.water ?? THEME.terrain.water)[0]);
  // ART Y2/Y5 by day: a sand beach with still foam (coast), a narrow gravel bank (river)
  const D = map.day && !winter ? (coast ? THEME.shoreArt.coastDay : THEME.shoreArt.riverDay) : null;
  const dayShore = D ? { band: D.band, bandW: D.bandW, ...(D.foam ? { arc: { color: D.foam, alpha: D.foamA, w: D.foamW, gap: D.foamGap } } : {}) } : {};
  if (!winter) {
    drawShores(g, map, T, { ground: biome.ground, landColour, waterColour, pebble: map.biome === 'coast' ? THEME.shoreArt.pebble : null,
      rim: river && land ? land.look.water.rim : river ? (biome.terrain.water ?? THEME.terrain.water)[0] : null, ...dayShore, ...(land && !coast ? { band: land.look.water.band, bandW: land.look.water.bandW } : {}) });
  }
  drawMarram(g, map, T, biome.marram); // ART AE3: marram grass on the land side of the beach (coast by day)
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      const kind = pattern[map.terrainAt(col, r)];
      if (!kind || unused.has(kind) || kind === 'water') continue;
      if (winter && kind === 'forest') { // ART B3.1: pines with snow caps (none under a sawmill or on an empty field)
        if (!cleared?.has(r * map.cols + col)) { if (land) land.wood(col, r, WINTER_WOOD, () => true); else drawPines(g, col, r, T); }
        continue;
      }
      if (kind === 'bridge') {
        drawBridge(g, map, col, r, T, biome);
        continue;
      }
      if (kind === 'forest') continue; // ART B5.2: one canopy for the whole map after this loop (fieldart.js)
      if (land?.heap(kind, col, r)) continue;
      if (THEME.fieldArt[kind]) { drawGroundParts(g, kind, col, r, T, winter, map.look ?? map.biome); continue; } // ART B5.3
    }
  }

  const look = forestLook(map.look ?? map.biome);
  const isWood = (c, rr) => kindAt(c, rr) === 'forest';
  if (look && land) land.canopy(look, isWood, cleared);
  else if (look) drawCanopy(g, map, T, look, isWood, biome.shadow, cleared);
  if (cleared) { // ART B5.2 (POLISH 5): stumps where the trees went
    const spots = [];
    for (const j of cleared) {
      const col = j % map.cols;
      const rr = (j - col) / map.cols;
      if (isWood(col, rr)) spots.push(...stumpSpots(col, rr, clear.cut.has(j) && !clear.bare.has(j), look, isWood));
    }
    drawStumps(g, spots, T);
  }
  drawTerraces(g, map, T); // QA-Spaß 08.12.: map 8 „Ausgeschöpft“ – the steps of the open pit
  if (!winter) drawSlopes(g, map, T); // winter: the slope is a glacier (ART B6.4, winterview.js)
  if (land) land.grain();
  drawScenery(g, map, T, hidden, false, land);
  if (land) land.crownShadows(); // ART P3: model scenery on free ground (pieces under a building left out)

  // Blueprint grid – ART B4.4: quiet outside the network; netlight.js raises it inside the light and while building.
  g.strokeStyle = tint(biome.grid ?? THEME.gridLight.color, THEME.gridLight.out);
  g.lineWidth = 1;
  g.beginPath();
  for (let col = 0; col <= map.cols; col++) { g.moveTo(col * T, 0); g.lineTo(col * T, H); }
  for (let r = 0; r <= map.rows; r++) { g.moveTo(0, r * T); g.lineTo(W, r * T); }
  g.stroke();
  drawBiomeStatic(g, map, T); // ART B2: beach, quay, lighthouse / ridge, fences, peak
  if (coast) {
    drawQuayShade(g, map, T); // ART AB3: the quay wall has height
    drawBarges(g, map, T); // ART AB4: barges at the quay
  }
  if (winter) drawWinterStatic(g, map, T, biome.ground, open, { landColour, waterColour }, cracks); // ART B3.2 + B6.1: ice, soft snow shore
  if (map.trail) drawScenery(g, map, T, hidden, true); // QA-Spaß 15.12.: the poles of the way over the glacier

  // Paths: every drawn polyline once (a branch ends at its junction), piers over water get posts.
  const line = (pts, w, color, dash) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.setLineDash(dash ?? []);
    g.beginPath();
    g.moveTo(pts[0][0] * T, pts[0][1] * T);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * T, pts[i][1] * T);
    g.stroke();
  };
  const gravel = biome.gravel; // ART AE1: chapter II by day – a gravel way with a stone curb, tracks and grains
  if (winter) drawWinterPathEdge(g, map.lines, T, biome.ground); // ART B3.1: ragged snow edge
  else if (gravel) {
    const w = T * (0.82 + gravel.curbW * 2);
    g.save(); g.translate(1, 1);
    for (const pts of map.lines) line(pts, w, gravel.curbShadow);
    g.restore();
    for (const pts of map.lines) line(pts, w, gravel.curb);
  } else for (const pts of map.lines) line(pts, T * 0.96, biome.pathEdge);
  for (const pts of map.lines) line(pts, T * 0.82, land ? land.look.pathShade : biome.path);
  if (land) { // the way lies in the ground: its top and left edge throw a shadow onto it
    g.save(); g.translate(T * 0.03, T * 0.035);
    for (const pts of map.lines) line(pts, T * 0.76, land.road);
    g.restore();
  }
  // ART B3.1: frozen clay with two wheel tracks; AE1/AL1/AM1 by day with the way's own tracks
  if (gravel?.tracks.second) drawSledTracks(g, map, T, biome.path, gravel.tracks); // ART AN: chapter III by day
  else if (winter || gravel) drawWinterTracks(g, map.lines, T, biome.path, gravel?.tracks, land?.road);
  if (gravel) {
    drawGravel(g, map, T, gravel);
    if (gravel.tuft) drawTufts(g, map, T, gravel);
    if (gravel.wall) drawSnowWall(g, map, T, gravel.wall); // ART AM2
  }
  // SL-028 (Mini Metro): instead of a centre dash, quiet chevrons every few tiles show where enemies walk. The cache
  // holds them at their quiet strength (ART R1.1); drawPathArrows lays the rest over them while the road is not still.
  g.setLineDash([]);
  g.strokeStyle = THEME.pathArrow.quiet;
  g.lineWidth = T * THEME.pathArrow.width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  chevrons(g, map, T);
  g.stroke();
  g.lineCap = 'butt';
  g.fillStyle = biome.pathEdge;
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      if (map.terrainAt(col, r) !== TERRAIN.path || !isWaterNear(map, col, r)) continue;
      // Pier posts stick out of the planks on the water side.
      for (const [side, y0] of [[-1, r - 0.1], [1, r + 0.98]]) {
        if (map.terrainAt(col, r + side) !== TERRAIN.water) continue;
        for (const ox of [0.2, 0.7]) g.fillRect((col + ox) * T, y0 * T, T * 0.12, T * 0.12);
      }
    }
  }

  // Entrance arrow per route (points along the first segment) + exit gate across the last one.
  const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const inside = (x, y, m) => x >= m && y >= m && x <= map.cols - m && y <= map.rows - m;
  g.fillStyle = THEME.danger;
  for (const route of map.routes) {
    const p = route.pts;
    const [dx, dy] = dir(p[0], p[1]);
    // First on-map spot along the route: the arrow sits just inside the map edge.
    let d = 0;
    while (d < 4 && !inside(p[0][0] + dx * d, p[0][1] + dy * d, 0.6)) d += 0.25;
    const ax = p[0][0] + dx * (d + 0.6);
    const ay = p[0][1] + dy * (d + 0.6);
    g.beginPath();
    g.moveTo((ax + dx * 0.7) * T, (ay + dy * 0.7) * T);
    g.lineTo((ax - dy * 0.35) * T, (ay + dx * 0.35) * T);
    g.lineTo((ax + dy * 0.35) * T, (ay - dx * 0.35) * T);
    g.closePath();
    g.fill();
  }
  // Pier names: drawn each frame (drawPierNames), so a name never doubles a sign at the screen edge.
  if (map.fortress && map.day) drawFortress(g, gatesOf(map), T, biome.shadow); // ART AE4
  for (const gate of gatesOf(map)) drawGate(g, gate, T); // SL-032 map 5: one gate per front
  if (land) c.live = land.end(); // crowns, hedges and water glints: drawn every frame (landlive.js)
  return c;
}

/**
 * ART AE1: grains of gravel per path tile (not on piers), placed by tileHash and kept within `reach` tiles of the path's
 * middle line (a corner tile keeps its outer corner free). Pure choice in gravelGrains (tested), drawing in drawGravel.
 * Returns [{ x, y, d, dark }] in tiles (d in px).
 */
export function gravelGrains(map, G) {
  const segs = [];
  for (const pts of map.lines) for (let i = 1; i < pts.length; i++) segs.push([...pts[i - 1], ...pts[i]]);
  const near = (x, y) => segs.some(([x0, y0, x1, y1]) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) <= G.reach;
  });
  const out = [];
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      if (map.terrainAt(col, r) !== TERRAIN.path || isWaterNear(map, col, r)) continue;
      for (let i = 0; i < G.nLight + G.nDark; i++) {
        const x = col + 0.1 + tileHash(col, r, 91 + i) * 0.8;
        const y = r + 0.1 + tileHash(col, r, 101 + i) * 0.8;
        if (!near(x, y)) continue;
        out.push({ x, y, d: G.size[0] + tileHash(col, r, 111 + i) * (G.size[1] - G.size[0]), dark: i >= G.nLight });
      }
    }
  }
  return out;
}

function drawGravel(g, map, T, G) {
  const grains = gravelGrains(map, G);
  for (const dark of [false, true]) {
    g.fillStyle = dark ? G.dark : G.light;
    g.globalAlpha = dark ? G.darkA : G.lightA;
    g.beginPath();
    for (const k of grains) {
      if (k.dark !== dark) continue;
      g.moveTo(k.x * T + k.d / 2, k.y * T);
      g.arc(k.x * T, k.y * T, k.d / 2, 0, TAU);
    }
    g.fill();
  }
  g.globalAlpha = 1;
}

/**
 * ART AL2: grass tufts on both edges of the path (chapter I by day). Walks every path line, a foot every gap[0]–gap[1]
 * tiles (tileHash) on the grass curb; leaves out feet near a gate, on a tile at the water or a bridge, off the map or
 * nearer than the curb to another path line (junctions, inner corners). G = biome gravel with `tuft`.
 * Returns [{ x, y, nx, ny }] in tiles, n = outward.
 */
export function tuftSpots(map, G) {
  const A = G.tuft;
  return edgeSpots(map, 0.41 + G.curbW * 0.8, A.gap, A.gateGap, A.len); // on the curb, just outside the path fill
}

/**
 * Points on both edges of every path line, `foot` tiles from the middle, every gap[0]–gap[1] tiles (tileHash, seeds per
 * side); none near a gate, at the water or a bridge, off the map, or where another path line lies within `foot` (or
 * within `len` further out). Returns [{ x, y, nx, ny }] in tiles, n = outward. Used by AL2 tufts and the AM2 snow wall.
 */
export function edgeSpots(map, foot, gap, gateGap, len, seeds = [137, 131]) {
  const segs = [];
  for (const pts of map.lines) for (let i = 1; i < pts.length; i++) segs.push([...pts[i - 1], ...pts[i]]);
  const dist = (x, y) => Math.min(...segs.map(([x0, y0, x1, y1]) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
  }));
  const gates = gatesOf(map);
  const wet = (c, r) => { const t = map.terrainAt(c, r); return t === TERRAIN.water || t === TERRAIN.bridge || isWaterNear(map, c, r); };
  const out = [];
  segs.forEach(([x0, y0, x1, y1], si) => {
    const l = Math.hypot(x1 - x0, y1 - y0);
    if (!l) return;
    const ux = (x1 - x0) / l;
    const uy = (y1 - y0) / l;
    for (const side of [-1, 1]) {
      const nx = -uy * side;
      const ny = ux * side;
      let k = 0;
      for (let d = gap[0] / 2; d < l; d += gap[0] + tileHash(si, k, seeds[(side + 1) / 2]) * (gap[1] - gap[0]), k++) {
        const x = x0 + ux * d + nx * foot;
        const y = y0 + uy * d + ny * foot;
        if (x < 0.2 || y < 0.2 || x > map.cols - 0.2 || y > map.rows - 0.2) continue;
        if (wet(Math.floor(x0 + ux * d), Math.floor(y0 + uy * d)) || wet(Math.floor(x), Math.floor(y))) continue;
        if (gates.some((gt) => Math.hypot(gt.x - x, gt.y - y) < gateGap)) continue;
        if (dist(x, y) < foot - 0.01 || dist(x + nx * len, y + ny * len) < foot + len - 0.02) continue;
        out.push({ x, y, nx, ny });
      }
    }
  });
  return out;
}

function drawTufts(g, map, T, G) {
  const A = G.tuft;
  g.strokeStyle = A.color;
  g.lineWidth = A.w;
  g.lineCap = 'round';
  g.beginPath();
  tuftSpots(map, G).forEach((s, i) => {
    const cx = Math.floor(s.x * 4);
    const cy = Math.floor(s.y * 4);
    const len = A.lenMin + tileHash(cx, cy, 171) * (A.len - A.lenMin);
    const a = ((A.fan[0] + tileHash(cx, cy, 173) * (A.fan[1] - A.fan[0])) * Math.PI) / 180;
    for (const r of i % A.pairEvery === A.pairEvery - 1 ? [-a / 2, a / 2] : [-a, 0, a]) {
      const dx = s.nx * Math.cos(r) - s.ny * Math.sin(r);
      const dy = s.nx * Math.sin(r) + s.ny * Math.cos(r);
      g.moveTo(s.x * T, s.y * T);
      g.lineTo((s.x + dx * len) * T, (s.y + dy * len) * T);
    }
  });
  g.stroke();
  g.lineCap = 'butt';
}

/**
 * ART AM2: the snow band of chapter III by day becomes a wall – a shadow band inside the path where the wall shades the
 * sun (top and left edges), a light crown on every edge, snow clods with a shadow. One stroke or fill per part, so
 * overlapping pieces never darken (canvas paints the union of a path once). A = biome gravel `wall`.
 */
export function snowWallParts(map, A) {
  const edge = edgeSpots(map, 0.41, [A.step, A.step], A.gateGap, 0.1);
  const C = A.clod;
  const clods = edgeSpots(map, 0.41, C.gap, A.gateGap, C.d[1], [151, 157])
    .map((s, i) => ({ ...s, r: (C.d[0] + tileHash(Math.floor(s.x), Math.floor(s.y), 161 + (i % 3)) * (C.d[1] - C.d[0])) / 2 }));
  return { edge, shade: edge.filter((s) => s.nx + s.ny < -A.sun * Math.SQRT2), clods };
}

function drawSnowWall(g, map, T, A) {
  const { edge, shade, clods } = snowWallParts(map, A);
  const piece = (list, off, w, color) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    for (const s of list) {
      const x = (s.x + s.nx * off) * T;
      const y = (s.y + s.ny * off) * T;
      const h = (A.step / 2) * T; // along the edge: u = (-ny, nx)
      g.moveTo(x + s.ny * h, y - s.nx * h);
      g.lineTo(x - s.ny * h, y + s.nx * h);
    }
    g.stroke();
  };
  g.lineCap = 'butt';
  piece(shade, -A.shadowW / 2, A.shadowW * T, A.shadow);
  piece(edge, A.crown, A.lightW, A.light);
  const C = A.clod;
  for (const [color, dx] of [[A.shadow, C.drop], [C.color, 0]]) {
    g.fillStyle = color;
    g.beginPath();
    for (const s of clods) {
      const a = Math.atan2(s.ny, s.nx);
      const x = (s.x + dx) * T;
      const y = (s.y + dx) * T;
      g.moveTo(x, y);
      g.arc(x, y, s.r * T, a - Math.PI / 2, a + Math.PI / 2);
      g.closePath();
    }
    g.fill();
  }
}

/** SL-028: the path chevrons of a map as subpaths of `g` (a context or a Path2D), world px at tile size T. */
export function chevrons(g, map, T) {
  const STEP = 2.5;
  for (const pts of map.lines) {
    let next = 1.25;
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const l = Math.hypot(x1 - x0, y1 - y0);
      if (!l) continue;
      const ux = (x1 - x0) / l;
      const uy = (y1 - y0) / l;
      // Keep chevrons off the corners (a turn reads as a turn) and on the map.
      for (; next <= run + l; next += STEP) {
        const s = next - run;
        if (s < 0.45 || l - s < 0.45) continue;
        const x = x0 + ux * s;
        const y = y0 + uy * s;
        if (x < 0.3 || y < 0.3 || x > map.cols - 0.3 || y > map.rows - 0.3) continue;
        // Chevron in pixels: tip ahead along (ux, uy), wings behind on both sides (perpendicular -uy, ux).
        const px = x * T;
        const py = y * T;
        const fx = ux * T * 0.13;
        const fy = uy * T * 0.13;
        g.moveTo(px - fx - fy, py - fy + fx);
        g.lineTo(px + fx, py + fy);
        g.lineTo(px - fx + fy, py - fy - fx);
      }
      run += l;
    }
  }
}

/**
 * ART AE4: the fortress at the gates. Per gate a wall across the lane (open over it, a pillar at each edge), merlons on
 * top, a round tower with a still flag at both ends; gates on the same map edge are joined by a low wall between their
 * towers. Pure geometry in fortressParts (tested), tiles; drawing below.
 */
export function fortressParts(gates, F = THEME.fortress) {
  const walls = [];
  const towers = [];
  const pillars = [];
  const lows = [];
  const half = F.edge + F.reach;
  for (const q of gates) {
    const [px, py] = [-q.dy, q.dx]; // across the lane
    for (const s of [-1, 1]) {
      walls.push([q.x + px * s * F.edge, q.y + py * s * F.edge, q.x + px * s * half, q.y + py * s * half]);
      towers.push([q.x + px * s * half, q.y + py * s * half]);
      pillars.push([q.x + px * s * F.edge, q.y + py * s * F.edge]);
    }
  }
  // the low wall: between neighbouring gates that leave over the same map edge (same direction, same line)
  const byEdge = new Map();
  for (const q of gates) {
    const k = `${q.dx},${q.dy},${Math.round(q.dx ? q.x : q.y)}`;
    byEdge.set(k, [...(byEdge.get(k) ?? []), q]);
  }
  for (const list of byEdge.values()) {
    const along = (q) => (list[0].dx ? q.y : q.x);
    list.sort((a, b) => along(a) - along(b));
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]];
      const r = half + F.towerD / 2;
      if (a.dx) lows.push([a.x, a.y + r, b.x, b.y - r]);
      else lows.push([a.x + r, a.y, b.x - r, b.y]);
    }
  }
  return { walls, towers, pillars, lows };
}

function drawFortress(g, gates, T, shadow) {
  const F = THEME.fortress;
  const { walls, towers, pillars, lows } = fortressParts(gates, F);
  const band = (list, w, color, dx = 0, dy = 0) => {
    g.strokeStyle = color;
    g.lineWidth = w * T;
    g.beginPath();
    for (const [x0, y0, x1, y1] of list) { g.moveTo((x0 + dx) * T, (y0 + dy) * T); g.lineTo((x1 + dx) * T, (y1 + dy) * T); }
    g.stroke();
  };
  const [sx, sy] = F.shadow;
  g.lineCap = 'butt';
  band(lows, F.low, shadow, sx, sy);
  band(walls, F.thick, shadow, sx, sy);
  g.fillStyle = shadow;
  for (const [x, y] of towers) { g.beginPath(); g.arc((x + sx) * T, (y + sy) * T, (F.towerD / 2) * T, 0, TAU); g.fill(); }
  band(lows, F.low, F.wall);
  band(walls, F.thick, F.wall);
  // merlons along the middle of each wall
  const [mw, mh] = F.merlonSize;
  g.fillStyle = F.merlon;
  for (const [x0, y0, x1, y1] of walls) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const [w, h] = x0 === x1 ? [mh, mw] : [mw, mh];
    for (let t = F.merlonStep / 2; t < len; t += F.merlonStep) {
      const k = t / len;
      g.fillRect((x0 + (x1 - x0) * k - w / 2) * T, (y0 + (y1 - y0) * k - h / 2) * T, w * T, h * T);
    }
  }
  g.fillStyle = F.pillar;
  const ps = F.pillarSize;
  for (const [x, y] of pillars) g.fillRect((x - ps / 2) * T, (y - ps / 2) * T, ps * T, ps * T);
  for (const [x, y] of towers) {
    g.fillStyle = F.tower;
    g.beginPath(); g.arc(x * T, y * T, (F.towerD / 2) * T, 0, TAU); g.fill();
    g.strokeStyle = F.ring;
    g.lineWidth = 1.5;
    g.stroke();
    // a still flag: a short pole up from the centre, a brass pennant to the right
    const top = y - F.flagLen * 1.4;
    g.strokeStyle = F.pole;
    g.beginPath(); g.moveTo(x * T, y * T); g.lineTo(x * T, top * T); g.stroke();
    g.fillStyle = F.flag;
    g.beginPath();
    g.moveTo(x * T, top * T);
    g.lineTo((x + F.flagLen) * T, (top + F.flagLen * 0.3) * T);
    g.lineTo(x * T, (top + F.flagLen * 0.6) * T);
    g.closePath();
    g.fill();
  }
}

function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.42);
  g.bezierCurveTo(x - s * 0.62, y - s * 0.02, x - s * 0.34, y - s * 0.56, x, y - s * 0.2);
  g.bezierCurveTo(x + s * 0.34, y - s * 0.56, x + s * 0.62, y - s * 0.02, x, y + s * 0.42);
  g.closePath();
}

/**
 * Exit gate (QA, SL-025): two stone towers and a portcullis across the path, plus a red heart sign –
 * enemies that pass here cost lives. Drawn once into the terrain layer. spot from gateSpot (tile units).
 */
function drawGate(g, spot, T) {
  const G = THEME.gate;
  g.save();
  g.translate(spot.x * T, spot.y * T);
  g.rotate(Math.atan2(spot.dy, spot.dx));
  // ground shadow
  g.fillStyle = THEME.shadow;
  g.beginPath(); g.roundRect(-T * 0.36, -T * 1.24, T * 0.84, T * 2.56, T * 0.18); g.fill();
  // portcullis: bars across the path
  g.strokeStyle = G.bars; g.lineWidth = T * 0.07; g.lineCap = 'round';
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-T * 0.08, i * T * 0.2); g.lineTo(T * 0.16, i * T * 0.2); g.stroke(); }
  g.beginPath(); g.moveTo(0, -T * 0.55); g.lineTo(0, T * 0.55); g.lineWidth = T * 0.12; g.stroke();
  // towers on both sides of the path
  for (const side of [-1, 1]) {
    const cy = side * T * 0.86;
    g.beginPath(); g.roundRect(-T * 0.36, cy - T * 0.36, T * 0.72, T * 0.72, T * 0.12);
    g.fillStyle = G.stone; g.fill(); g.lineWidth = T * 0.05; g.strokeStyle = THEME.outline; g.stroke();
    g.beginPath(); g.roundRect(-T * 0.24, cy - T * 0.24, T * 0.48, T * 0.48, T * 0.07);
    g.fillStyle = G.stoneLight; g.fill();
    // battlements
    g.fillStyle = G.stone;
    for (const [ox, oy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(ox * T * 0.24 - T * 0.07, cy + oy * T * 0.24 - T * 0.07, T * 0.14, T * 0.14);
    g.beginPath(); g.arc(0, cy, T * 0.09, 0, Math.PI * 2); g.fillStyle = THEME.danger; g.fill();
  }
  g.restore();
  // heart sign on a post beside the gate, always upright (inward side, so it stays on the map)
  const hx = (spot.x - spot.dx * 1.1) * T + (spot.dy !== 0 ? T * 0.9 : 0);
  const hy = (spot.y - spot.dy * 1.1) * T - (spot.dy === 0 ? T * 1.25 : 0);
  g.beginPath(); g.arc(hx, hy, T * 0.38, 0, Math.PI * 2);
  g.fillStyle = G.sign; g.fill(); g.lineWidth = T * 0.05; g.strokeStyle = THEME.danger; g.stroke();
  heartPath(g, hx, hy + T * 0.02, T * 0.5);
  g.fillStyle = THEME.danger; g.fill();
}
