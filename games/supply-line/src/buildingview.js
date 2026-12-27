// Building and tower figures (moved out of render.js, Code-Atlas Scheibe 3c, 09.12.): sockets, towers with their
// stages and shot moves, halls, raw sites, depots and the HQ. render.js sets the look of the frame with
// setBuildingLook (biome, zoom, snow edge, HQ flag) and per building setTowerKick / setNodeLook; ui.js and the tests
// draw icons with drawBuildingShape (re-exported by render.js).
import { drawRingNode } from './nodeview.js';
import { drawHall, hallFeature, hallKind, chainsOf, rawKind, drawRawPlate, liftL } from './hallview.js';
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { stamp } from './stamp.js';
import { drawBuildingSign, drawTowerSign } from './pieceview.js';
import { towerStats } from './sim/towers.js';
import { kickGain } from './lod.js';

const A = CONFIG.anim;
const TAU = Math.PI * 2;


export function gear(ctx, x, y, r, teeth, color, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = rot + (i / (teeth * 2)) * TAU;
    const rr = i % 2 === 0 ? r : r * 0.78;
    const a2 = a + Math.PI / (teeth * 2);
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    ctx.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function roundBox(ctx, x, y, w, h, r, fill, stroke) {
  if (skipBody) { skipBody = false; return; } // ART I1: a raw site keeps its feature on the plate, not its old body
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (!stroke) return;
  const lw = THEME.lineWidth * (w / 40);
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
  // ART A2 Kantenlicht: a hairline just inside the top and left contour (light from top left) separates the body
  // from the ground also where its shadow disappears on dark ground.
  const e = THEME.edgeLight;
  if (snowEdge) {
    // ART B3.3: in winter the light edge is snow – only the top edge, 2 px.
    const k = lw * 0.5 + snowEdge.width * 0.5;
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + rr, y + k); ctx.lineTo(x + w - rr, y + k);
    ctx.strokeStyle = snowEdge.color; ctx.lineWidth = snowEdge.width; ctx.stroke();
    return;
  }
  const k = lw * 0.5 + lw * e.width * 0.5;
  const rr = Math.max(0, Math.min(r, w / 2, h / 2) - k);
  ctx.beginPath();
  ctx.moveTo(x + k, y + h - rr - k);
  ctx.lineTo(x + k, y + k + rr);
  ctx.arcTo(x + k, y + k, x + k + rr, y + k, rr);
  ctx.lineTo(x + w - k - rr, y + k);
  ctx.strokeStyle = e.color; ctx.lineWidth = lw * e.width; ctx.stroke();
}

// ART X1: by day a body is a roof over a wall strip (THEME.role.day.wall tiles of the box size s), with a roof edge
// top and left at roof +14 L* (in winter the snow edge on top) instead of the A2 edge light.
function dayBox(ctx, x, y, w, h, r, mat, s) {
  const D = THEME.role.day;
  const wh = s * D.wall;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = mat.wall; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y, w, h - wh, [r, r, 0, 0]);
  ctx.fillStyle = mat.roof; ctx.fill();
  const lw = THEME.lineWidth * (w / 40);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.strokeStyle = THEME.outline; ctx.lineWidth = lw; ctx.stroke();
  const k = lw * 0.5 + 0.5;
  const rr = Math.max(0, Math.min(r, w / 2) - k);
  ctx.beginPath();
  if (snowEdge) ctx.moveTo(x + k + rr, y + k);
  else { ctx.moveTo(x + k, y + h - wh); ctx.lineTo(x + k, y + k + rr); ctx.arcTo(x + k, y + k, x + k + rr, y + k, rr); }
  ctx.lineTo(x + w - k - rr, y + k);
  ctx.strokeStyle = snowEdge ? snowEdge.color : liftL(mat.roof, D.edge);
  ctx.lineWidth = snowEdge ? snowEdge.width : 1;
  ctx.stroke();
}

function chimney(ctx, x, y, s) {
  ctx.fillStyle = THEME.steelDark;
  ctx.fillRect(x, y, s * 0.12, s * 0.22);
}

/**
 * Draws a building into the box (x, y, s). b may be null (icon); otherwise its state is shown
 * (aim, working, level). time drives the slow idle animations.
 */
// ART D1: lamp colour of a stage-III socket = net light colour of the biome (set per frame in draw()).
let socketLamp = THEME.biomes.coal.light.glow;
let smokeCol = THEME.biomes.coal.smoke; // ART F1: smoke colour of the map's biome
// ART B3.5 / F2: 1 right after the tower being drawn fired, falling to 0 (flak recoil, crossbow snap, flamer jet;
// set by drawBuildings, 0 for icons).
let towerKick = 0;
// POLISH (QA-Spaß 07.12.): size factor of the shot moves at the zoom of this frame (kickGain in lod.js)
let kickSize = 1;
const ICON_NODE = { on: true, glowA: THEME.role.node.glowA, level: 1 };
const PLATE_ICON = liftL(THEME.biomes.coal.ground, THEME.role.raw.lift);
let plateFill = PLATE_ICON; // ART I1: raw plate = biome ground + 8 L* (set per frame in draw())
let skipBody = false; // ART I1: the next roundBox (old body of a raw site) is skipped
let chainMap = null; // ART I2: map id whose chains count (set per frame in draw())
let nodeNow = ICON_NODE; // ART I3: look of the ring node being drawn (set by drawBuildings)
let snowEdge = null; // ART B3.3: winter snow edge on buildings (set only while the map's buildings are drawn)
// ART R1.3: the HQ flag – lift 0..1 of the free pole (⅔ in a wave) and its wave phase (main.js, heldfx.flagPose).
let hqFlag = null;
let deck = null; // ART AD1: plank deck of a raw site by day (biome `deck`, set only while the map's buildings are drawn)
let socketDay = null; // ART AD2: socket plate of the day biome (chapter I cast iron), same lifetime as deck
let dayRole = null; // ART X1: THEME.role.day on day maps (CONFIG.dayPlate, set only while the map's buildings are drawn)

/** render.js sets the look of the frame (biome, zoom, the map's buildings) before it draws buildings. */
export function setBuildingLook(o) {
  if ('socketLamp' in o) socketLamp = o.socketLamp;
  if ('smokeCol' in o) smokeCol = o.smokeCol;
  if ('plateFill' in o) plateFill = o.plateFill;
  if ('chainMap' in o) chainMap = o.chainMap;
  if ('kickSize' in o) kickSize = o.kickSize;
  if ('snowEdge' in o) snowEdge = o.snowEdge;
  if ('hqFlag' in o) hqFlag = o.hqFlag;
  if ('dayRole' in o) dayRole = o.dayRole;
  if ('deck' in o) deck = o.deck;
  if ('socketDay' in o) socketDay = o.socketDay;
}
// ART AD1: colours of the sign on a plank deck (light on dark), everything else as THEME.
const DECK_THEME = { ...THEME, ...THEME.deckInk };
/** Per building (no allocation): shot move of the tower and look of the ring node being drawn. */
export function setTowerKick(k) { towerKick = k; }
export function setNodeLook(n) { nodeNow = n; }

/** Socket outline: a circle (sides 0) or a regular polygon with a corner at 3 o'clock (ART D3: 6 = tower E). */
function socketPath(ctx, cx, cy, r, sides) {
  ctx.beginPath();
  if (!sides) { ctx.arc(cx, cy, r, 0, TAU); return; }
  const rot = socketRot(sides);
  for (let i = 0; i < sides; i++) {
    const a = (i * TAU) / sides + rot;
    if (i) ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}

/** ART D3: a square socket (tower F) stands on its edge, not on a corner; hexagon and circle keep 0. */
function socketRot(sides) {
  return sides === 4 ? Math.PI / 4 : 0;
}

/** ART A2 Kantenlicht on a round or polygon socket: the arc (or the edges) facing the light from the top left. */
function edgeLightRim(ctx, cx, cy, r, sides, lw) {
  if (snowEdge && !sides) {
    // ART B3.3: snow on the round socket, arc 200°–340° (the top), 2 px.
    ctx.beginPath(); ctx.arc(cx, cy, r, (200 * Math.PI) / 180, (340 * Math.PI) / 180);
    ctx.strokeStyle = snowEdge.color; ctx.lineWidth = snowEdge.width; ctx.stroke();
    return;
  }
  ctx.beginPath();
  if (!sides) {
    ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 1.7);
  } else {
    const rot = socketRot(sides);
    for (let i = 0; i < sides; i++) {
      const a0 = (i * TAU) / sides + rot;
      const a1 = ((i + 1) * TAU) / sides + rot;
      const mid = (a0 + a1) / 2; // outward normal of this edge
      if (snowEdge ? Math.sin(mid) > -0.5 : Math.cos(mid) + Math.sin(mid) > -0.3) continue; // faces right or down (winter: only up)
      ctx.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
      ctx.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    }
  }
  if (snowEdge) { ctx.strokeStyle = snowEdge.color; ctx.lineWidth = snowEdge.width; ctx.stroke(); return; }
  ctx.strokeStyle = THEME.edgeLight.color; ctx.lineWidth = Math.max(0.5, lw); ctx.stroke();
}

/**
 * ART D1 (Art 04.12.): the socket shows how far a tower is upgraded – the highest stage of its two paths.
 * 0 plain plate (radius r0), I + brass ring, II brass gear with 8 teeth, III larger gear + signal lamp at 4 o'clock
 * in the net light colour of the biome. The weapon on top shows the path (D2). Returns the plate radius.
 * ART D3: `sides` 6 = hexagon socket of tower E (same stage rule; the teeth stand on the 6 edges), 4 = square of tower F.
 */
function towerSocket(ctx, cx, cy, s, ups, r0 = 0.4, sides = 0) {
  // Leistung: the socket only changes with stage, shape, biome lamp, snow and a dry Meisterstück – one stamp each
  const stage = Math.max(ups[0], ups[1]);
  const pad = s * STAMP_OVER;
  const key = `s|${stage}|${r0}|${sides}|${s}|${socketLamp}|${socketDay ? socketDay.plate : ''}|${snowEdge ? snowEdge.color : ''}|${stage >= 4 && masterDry ? 1 : 0}`;
  stamp(ctx, key, cx - s / 2 - pad, cy - s / 2 - pad, s + 2 * pad, s + 2 * pad, (g) => paintSocket(g, cx, cy, s, ups, r0, sides));
  if (stage >= 4) masterPaint(true); // ART J2: a stamp skips masterRing, the weapon is still brass
  return stage >= 2 ? s * (stage >= 3 ? 0.45 : 0.42) - s * 0.06 : s * r0;
}

/** Leistung: room around a building stamp for lamp glow, outlines and overhangs (fraction of the building size). */
const STAMP_OVER = 0.25;
const HALL_GLOW_STEPS = 4;

function paintSocket(ctx, cx, cy, s, ups, r0, sides) {
  const stage = Math.max(ups[0], ups[1]);
  const S = THEME.socket;
  const outer = s * (stage >= 3 ? 0.45 : 0.42);
  const r = stage >= 2 ? outer - s * 0.06 : s * r0;
  // A polygon gets the plate radius as its inner radius (apothem), so its edges sit where the circle would.
  const corner = sides ? r / Math.cos(Math.PI / sides) : r;
  const P = socketDay ?? S; // ART AD2: warm cast iron in chapter I by day
  ctx.fillStyle = stage >= 2 ? P.gearPlate : P.plate;
  socketPath(ctx, cx, cy, corner, sides); ctx.fill();
  ctx.strokeStyle = S.rim; ctx.lineWidth = Math.max(1, s * 0.04); ctx.stroke();
  edgeLightRim(ctx, cx, cy, corner - s * 0.03, sides, s * 0.04 * THEME.edgeLight.width);
  if (stage >= 2) {
    // brass teeth (0.10 wide, 0.06 deep) standing on the rim – 8 on a circle, one per edge on a polygon.
    const n = sides || 8;
    const tip = outer;
    const half = (s * 0.05) / tip;
    const foot = r - s * 0.02;
    ctx.fillStyle = THEME.brass;
    ctx.beginPath();
    const rot = socketRot(sides);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * (TAU / n) + rot;
      ctx.moveTo(cx + Math.cos(a - half * 1.2) * foot, cy + Math.sin(a - half * 1.2) * foot);
      ctx.lineTo(cx + Math.cos(a - half) * tip, cy + Math.sin(a - half) * tip);
      ctx.lineTo(cx + Math.cos(a + half) * tip, cy + Math.sin(a + half) * tip);
      ctx.lineTo(cx + Math.cos(a + half * 1.2) * foot, cy + Math.sin(a + half * 1.2) * foot);
      ctx.closePath();
    }
    ctx.fill();
  }
  if (stage >= 1) {
    ctx.strokeStyle = THEME.brass;
    ctx.lineWidth = Math.max(1, s * 0.04);
    socketPath(ctx, cx, cy, corner - s * 0.04 / (sides ? Math.cos(Math.PI / sides) : 1), sides); ctx.stroke();
  }
  if (stage >= 3) {
    const lx = cx + Math.cos(Math.PI / 6) * (r - s * 0.02);
    const ly = cy + Math.sin(Math.PI / 6) * (r - s * 0.02);
    const a = ctx.globalAlpha;
    ctx.fillStyle = socketLamp;
    ctx.globalAlpha = a * S.glowA;
    ctx.beginPath(); ctx.arc(lx, ly, s * 0.25, 0, TAU); ctx.fill();
    ctx.globalAlpha = a * S.lampA;
    ctx.beginPath(); ctx.arc(lx, ly, s * 0.06, 0, TAU); ctx.fill();
    ctx.strokeStyle = S.rim; ctx.lineWidth = Math.max(1, s * 0.015); ctx.stroke();
    ctx.globalAlpha = a;
  }
  if (stage >= 4) masterRing(ctx, cx, cy, s, outer, sides);
  return r;
}

/**
 * SLC-017 Meisterstück, ART J2: a gold wreath (Ø 1.02 tiles) with 8 star points under the weapon, over the brass teeth.
 * Without ammo it stays @ dryA – the hungry Meisterstück looks matt.
 */
function masterRing(ctx, cx, cy, s, outer, sides) {
  const M = THEME.socket.master;
  const R = s * (M.dia / 2 - M.width / 2);
  const a = ctx.globalAlpha;
  if (masterDry) ctx.globalAlpha = a * M.dryA;
  ctx.strokeStyle = M.ring;
  ctx.lineWidth = Math.max(1, s * M.width);
  socketPath(ctx, cx, cy, sides ? R / Math.cos(Math.PI / sides) : R, sides); ctx.stroke();
  ctx.fillStyle = M.ring;
  ctx.beginPath();
  for (let i = 0; i < M.points; i++) {
    const ang = i * (TAU / M.points) - Math.PI / 2;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    const base = R + s * M.width / 2;
    const tip = base + s * M.point;
    const w = s * M.pointW;
    ctx.moveTo(cx + ux * tip, cy + uy * tip);
    ctx.lineTo(cx + ux * base - uy * w, cy + uy * base + ux * w);
    ctx.lineTo(cx + ux * (base - s * 0.03), cy + uy * (base - s * 0.03));
    ctx.lineTo(cx + ux * base + uy * w, cy + uy * base - ux * w);
    ctx.closePath();
  }
  ctx.fill();
  ctx.strokeStyle = THEME.socket.rim; ctx.lineWidth = Math.max(1, s * 0.012); ctx.stroke();
  ctx.globalAlpha = a;
  masterPaint(true); // ART J2: the weapon drawn next is brass
}

// ART J2: while a Meisterstück draws its weapon, the metal colours of THEME are swapped for brass (restored after the
// shape). Only the tower being drawn is affected; icons (b = null) never are.
const MASTER_SAVED = { steel: '', steelLight: '', steelDark: '', magazine: '', brass: '' };
let masterIsOn = false;
let masterDry = false;
function masterPaint(on) {
  if (on === masterIsOn) return;
  masterIsOn = on;
  if (on) {
    const M = THEME.socket.master;
    for (const k in MASTER_SAVED) MASTER_SAVED[k] = THEME[k];
    THEME.steel = M.brass;
    THEME.magazine = M.brass;
    THEME.steelLight = masterDry ? M.brass : M.edge;
    THEME.steelDark = M.deep;
    THEME.brass = masterDry ? M.brass : M.light;
  } else {
    for (const k in MASTER_SAVED) THEME[k] = MASTER_SAVED[k];
  }
}

/** ART I1: signal tower symbol in a ring – brass mast and lamp, a research-coloured ring pulses slowly from the lamp. */
function signalSymbol(ctx, cx, cy, k, time) {
  ctx.fillStyle = THEME.brass;
  ctx.fillRect(cx - k * 0.18, cy - k * 0.35, k * 0.36, k * 1.25);
  ctx.beginPath(); ctx.arc(cx, cy - k * 0.45, k * 0.42, 0, TAU); ctx.fill();
  const ph = (time * 0.5) % 1;
  const a = ctx.globalAlpha;
  ctx.strokeStyle = THEME.research;
  ctx.lineWidth = Math.max(1, k * 0.15);
  ctx.globalAlpha = a * (1 - ph);
  ctx.beginPath(); ctx.arc(cx, cy - k * 0.45, k * (0.6 + ph * 0.9), 0, TAU); ctx.stroke();
  ctx.globalAlpha = a;
}

/** ART I1: service hall symbol in a ring – brass gear (turns while it works) with the mode sign in its hub. */
function serviceSymbol(ctx, cx, cy, k, rot, mode) {
  gear(ctx, cx, cy, k, 8, THEME.brass, rot);
  ctx.fillStyle = THEME.role.node.fill;
  ctx.beginPath(); ctx.arc(cx, cy, k * 0.55, 0, TAU); ctx.fill();
  ctx.strokeStyle = THEME.role.node.rivet;
  ctx.lineWidth = Math.max(1, k * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mode === 'save') {
    ctx.moveTo(cx, cy - k * 0.32); ctx.lineTo(cx, cy + k * 0.3);
    ctx.moveTo(cx - k * 0.22, cy + k * 0.08); ctx.lineTo(cx, cy + k * 0.3); ctx.lineTo(cx + k * 0.22, cy + k * 0.08);
  } else {
    for (const ox of [-0.18, 0.14]) {
      ctx.moveTo(cx + k * (ox - 0.1), cy - k * 0.25); ctx.lineTo(cx + k * (ox + 0.1), cy); ctx.lineTo(cx + k * (ox - 0.1), cy + k * 0.25);
    }
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** POLISH 5 (ART F2): draws a tower `kick` (1 = just fired … 0 = at rest) after its shot (tests, previews). */
export function drawTowerShot(ctx, type, x, y, s, b, kick) {
  const k0 = towerKick;
  towerKick = kick;
  try { drawBuildingShape(ctx, type, x, y, s, b, 0, b?.aim ?? 0); } finally { towerKick = k0; }
}

export function drawBuildingShape(ctx, type, x, y, s, b = null, time = 0, aim = null) {
  masterDry = false;
  if (b?.ups && Math.max(b.ups[0] ?? 0, b.ups[1] ?? 0) >= 4) {
    const ts = towerStats(b);
    masterDry = !((b.input?.[ts.ammo] ?? 0) >= ts.ammoPerShot);
  }
  drawShape(ctx, type, x, y, s, b, time, aim);
  masterPaint(false);
}

const NO_UPS = [0, 0];
function drawShape(ctx, type, x, y, s, b, time, aim) {
  const m = s * 0.1;
  const cx = x + s / 2;
  const cy = y + s / 2;
  const R = THEME.radius * (s / 48);
  skipBody = false;
  // look „Die Feldkarte“: ink signs with one wash per role (pieceview.js); the shapes below stay until the pictures are in
  if (b?.branch == null || type === 'hq') {
    const works = !b || type === 'hq' || (hallKind(type) ? b.working && b.status === 'working' : !!b.working);
    if (drawBuildingSign(ctx, type, x, y, s, b ? chainMap : null, works)) return;
  }
  if (drawTowerSign(ctx, type, x, y, s, b?.ups ?? NO_UPS, aim ?? (b ? b.aim : -Math.PI / 2), towerKick, socketLamp, masterDry)) return;
  let T = THEME; // ART AD1: a raw site on its plank deck draws its sign light on dark
  if (rawKind(type)) {
    // ART I1/I2: flat plate (ground + 8 L*) with the chain band; the feature on top is the old shape without its body
    const fill = b ? plateFill : PLATE_ICON;
    const chains = chainsOf(b ? chainMap : null, type);
    const lit = !b || !!b.working;
    const lip = !!(b && dayRole);
    const dk = b && dayRole ? deck : null;
    const pad = dk ? s * STAMP_OVER : 0;
    stamp(ctx, `r|${fill}|${chains.join('')}|${lit ? 1 : 0}|${s}|${lip ? 1 : 0}|${dk ? dk.fill : ''}`, x - pad, y - pad, s + 2 * pad, s + 2 * pad,
      (g) => drawRawPlate(g, x, y, s, fill, chains, lit, lip, dk));
    skipBody = true;
    if (dk) {
      T = DECK_THEME;
      ctx.save();
      ctx.translate(0, -s * dk.up); // the sign sits a little above the deck centre (room for the stock bar)
      if (!lit) ctx.globalAlpha *= THEME.deckIdleA; // A3: a site without work shows a faint sign, the deck stays
      try { drawRawSign(ctx, type, x, y, s, b, time, m, cx, cy, R, T); } finally { ctx.restore(); }
      return;
    }
  }
  if (hallKind(type)) {
    // ART I1/I2: a hall with a saw-tooth roof in the chain colour; the colour sinks while the factory stands still
    const lit = !b || (b.working && b.status === 'working');
    // Leistung: the pulse runs in HALL_GLOW_STEPS steps, so a working hall needs only a few stamps
    const glow = b && b.working ? 0.75 + Math.round(Math.sin(time * 3) * HALL_GLOW_STEPS) / HALL_GLOW_STEPS * 0.25 : 0.35;
    const chains = chainsOf(b ? chainMap : null, type);
    const pad = s * STAMP_OVER;
    const way = b?.branch != null ? { branch: b.branch, tier: (b.level ?? 1) - 1 } : null; // Probe „Werk mit Weiche“ (S4)
    const mat = b && dayRole ? dayRole.hall : null; // ART X1: brick roof and wall by day
    stamp(ctx, `h|${type}|${chains.join('')}|${lit ? 1 : 0}|${glow}|${s}|${way ? `${way.branch}${way.tier}` : ''}|${mat ? 1 : 0}`, x - pad, y - pad, s + 2 * pad, s + 2 * pad,
      (g) => drawHall(g, x, y, s, chains, lit, THEME.edgeLight.color, hallFeature(type, glow), way, mat));
    return;
  }
  if (rawKind(type)) { drawRawSign(ctx, type, x, y, s, b, time, m, cx, cy, R, T); return; }
  switch (type) {
    case 'hq': {
      // SL-020: the HQ reads as the centre – a factory hall with a saw-tooth roof, two chimneys,
      // lit windows, a big gear over the gate and a flag.
      // ART X1: by day a slate roof over a wall strip; the brass field, gear and flag move up by `lift` with the roof
      const lift = b && dayRole ? s * THEME.role.day.wall * 0.4 : 0;
      if (lift) {
        dayBox(ctx, x + m * 0.4, y + m * 0.4, s - m * 0.8, s - m * 0.8, R * 2, dayRole.hq, s);
        ctx.save(); ctx.translate(0, -lift);
      } else roundBox(ctx, x + m * 0.4, y + m * 0.4, s - m * 0.8, s - m * 0.8, R * 2, THEME.steelDark, THEME.outline);
      chimney(ctx, x + s * 0.2, y + s * 0.02, s * 0.9);
      chimney(ctx, x + s * 0.68, y + s * 0.06, s * 0.8);
      // saw-tooth roof (3 teeth) above the hall
      const rx = x + s * 0.14;
      const rw = s * 0.72;
      ctx.fillStyle = THEME.copperDark;
      ctx.beginPath();
      ctx.moveTo(rx, y + s * 0.4);
      for (let i = 0; i < 3; i++) {
        ctx.lineTo(rx + (rw / 3) * i, y + s * 0.2);
        ctx.lineTo(rx + (rw / 3) * (i + 1), y + s * 0.34);
      }
      ctx.lineTo(rx + rw, y + s * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = THEME.copper;
      for (let i = 0; i < 3; i++) ctx.fillRect(rx + (rw / 3) * i, y + s * 0.2, s * 0.025, s * 0.15);
      // hall
      roundBox(ctx, rx, y + s * 0.38, rw, s * 0.48, R, THEME.brassDark, THEME.outline);
      // lit windows left and right of the gate
      ctx.fillStyle = THEME.window;
      for (const wx of [0.2, 0.7]) ctx.fillRect(x + s * wx, y + s * 0.47, s * 0.1, s * 0.12);
      gear(ctx, cx, y + s * 0.62, s * 0.17, 10, THEME.brass, time * 0.25);
      ctx.fillStyle = THEME.brassDark;
      ctx.beginPath(); ctx.arc(cx, y + s * 0.62, s * 0.06, 0, TAU); ctx.fill();
      // flag on the right roof edge, waving slowly; ART R1.3: it hangs at ⅔ in a wave and rises when the wave is held
      const px = x + s * 0.88;
      ctx.fillStyle = THEME.steelLight;
      ctx.fillRect(px, y - s * 0.08, s * 0.02, s * 0.46);
      const wave = Math.sin((b && hqFlag ? hqFlag.flagPhase : time) * 2.2) * s * 0.025;
      const fy = y - s * 0.08 + (b && hqFlag ? (1 - hqFlag.flag) * s * 0.3 : 0); // the flag is 0.14 high on a 0.46 pole
      ctx.fillStyle = THEME.gold;
      ctx.beginPath();
      ctx.moveTo(px + s * 0.02, fy);
      ctx.quadraticCurveTo(px + s * 0.1, fy + s * 0.02 + wave, px + s * 0.18, fy + s * 0.06 + wave);
      ctx.quadraticCurveTo(px + s * 0.1, fy + s * 0.1 + wave, px + s * 0.02, fy + s * 0.14);
      ctx.closePath();
      ctx.fill();
      if (lift) ctx.restore();
      break;
    }
    case 'depot': {
      // ART I1/I3: a brass ring with a lamp (nodeview.js); drawBuildings sets nodeNow per building, an icon is lit
      const look = b ? nodeNow : ICON_NODE;
      const edge = snowEdge ? { color: snowEdge.color, width: snowEdge.width, snow: true }
        : { color: THEME.edgeLight.color, width: THEME.role.node.ringW * s * THEME.edgeLight.width };
      drawRingNode(ctx, type, x, y, s, look, socketLamp, edge);
      break;
    }
    case 'crossbow': {
      const ups = b?.ups ?? [0, 0];
      towerSocket(ctx, cx, cy, s, ups); // ART D1
      const icon = !b && aim == null;
      const X = CONFIG.anim.crossbow;
      // Art 2026-12-02: on the map a small steel plate – the brass bow and stock stand out against it
      ctx.fillStyle = icon ? THEME.brassDark : THEME.steel;
      ctx.beginPath(); ctx.arc(cx, cy, s * (icon ? 0.28 : 0.22), 0, TAU); ctx.fill();
      // QA 2026-12-02: as an icon (build bar, report, ghost) the bow points up – a level bow with its string reads
      // as a crossbow at 22 px; the old diagonal stock through the round base read as a „forbidden“ sign (Ø).
      const a = aim ?? (b ? b.aim : -Math.PI / 2);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      // ART D2 path B (Kadenz) behind the string: I/II magazine box, III drum with 6 chambers (turns 60° per shot).
      if (ups[1] >= 3) {
        const dx = -s * X.drumX;
        ctx.fillStyle = THEME.magazine;
        ctx.beginPath(); ctx.arc(dx, 0, s * 0.1, 0, TAU); ctx.fill();
        ctx.strokeStyle = THEME.outline; ctx.lineWidth = s * 0.02; ctx.stroke();
        ctx.fillStyle = THEME.brass;
        const turn = ((b?.shots ?? 0) % 6) * (TAU / 6);
        for (let i = 0; i < 6; i++) {
          const k = turn + i * (TAU / 6);
          ctx.beginPath(); ctx.arc(dx + Math.cos(k) * s * 0.06, Math.sin(k) * s * 0.06, s * 0.018, 0, TAU); ctx.fill();
        }
      } else if (ups[1] >= 1) {
        ctx.fillStyle = THEME.magazine;
        ctx.beginPath(); ctx.roundRect(-s * (X.drumX + 0.05), -s * 0.07, s * 0.1, s * 0.14, s * 0.02); ctx.fill();
        ctx.strokeStyle = THEME.outline; ctx.lineWidth = s * 0.02; ctx.stroke();
      }
      ctx.lineCap = 'round';
      // Art 2026-12-02: the stock runs from the centre forward, never through the base („Ø“). ART D2 path A
      // (Präzision): I long barrel 0.40, III marksman 0.48 (CONFIG.anim.crossbowStock by stage of path A).
      const stock = icon ? 0.24 : CONFIG.anim.crossbowStock[ups[0]];
      // Path B II/III: three bolts in a fan (±14°) – the side bolts are thin steel lines.
      if (!icon && ups[1] >= 2) {
        ctx.strokeStyle = THEME.steelLight;
        ctx.lineWidth = s * 0.04;
        for (const k of [-1, 1]) {
          const fa = k * X.fan;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(fa) * s * (stock + 0.04), Math.sin(fa) * s * (stock + 0.04)); ctx.stroke();
        }
      }
      ctx.strokeStyle = THEME.brass;
      ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(icon ? -s * 0.22 : 0, 0); ctx.lineTo(s * stock, 0); ctx.stroke();
      // bolt head at the front of the stock (icon and map: it shows where the tower aims); Präzision II+: copper wedge
      const tip = icon ? 0.4 : Math.min(stock + 0.08, 0.5);
      const wedge = !icon && ups[0] >= 2;
      ctx.fillStyle = wedge ? THEME.copper : THEME.steelLight;
      const tl = wedge ? 0.18 : 0.15;
      const tw = wedge ? 0.1 : 0.08;
      ctx.beginPath(); ctx.moveTo(s * tip, 0); ctx.lineTo(s * (tip - tl), -s * tw); ctx.lineTo(s * (tip - tl), s * tw); ctx.closePath(); ctx.fill();
      if (!icon && ups[0] >= 3) { // Präzision III: brass scope right of the stock, parallel to it
        ctx.fillStyle = THEME.brass;
        ctx.beginPath(); ctx.roundRect(s * 0.12, s * 0.07, s * 0.2, s * 0.05, s * 0.02); ctx.fill();
        ctx.strokeStyle = THEME.outline; ctx.lineWidth = s * 0.015; ctx.stroke();
      }
      // a wide, thick bow – the bow is the shape one reads first (icon and map). Path A I+: 0.10 wider; II+: double.
      const bowR = icon ? 0.34 : 0.3 + (ups[0] >= 1 ? X.bowWide : 0);
      // POLISH 5 / ART F2: after a shot the arms snap `snapDx` tiles forward and the string runs straight (snap s)
      const snap = icon ? 0 : towerKick;
      const bowX = icon ? -0.06 : -0.02 + snap * X.snapDx * kickSize;
      ctx.strokeStyle = THEME.brass;
      ctx.lineWidth = s * (icon ? 0.09 : 0.085);
      ctx.beginPath(); ctx.arc(s * bowX, 0, s * bowR, -1.15, 1.15); ctx.stroke(); // bow
      if (!icon && ups[0] >= 2) {
        ctx.lineWidth = s * 0.04;
        ctx.beginPath(); ctx.arc(s * (bowX - 0.04), 0, s * (bowR - 0.04), -1.1, 1.1); ctx.stroke();
      }
      // string: steam-white on the icon (visible at 22 px), dark on the map (a dark string on the brass bow)
      ctx.strokeStyle = icon ? THEME.steam : THEME.ink;
      ctx.globalAlpha *= icon ? 0.95 : 0.9;
      ctx.lineWidth = Math.max(1.2, s * 0.035);
      ctx.beginPath();
      ctx.moveTo(s * bowX + Math.cos(-1.15) * s * bowR, Math.sin(-1.15) * s * bowR);
      if (!icon) ctx.lineTo(s * (-0.12 + snap * (0.12 + bowX + Math.cos(1.15) * bowR)), 0); // drawn back behind the centre: a clear V, never a slash; icon: the string at rest, straight across (a V read as ☮)
      ctx.lineTo(s * bowX + Math.cos(1.15) * s * bowR, Math.sin(1.15) * s * bowR);
      ctx.stroke();
      ctx.restore();
      ctx.lineCap = 'butt';
      break;
    }
    case 'lab': {
      if (b && dayRole) dayBox(ctx, x + m, y + m * 2, s - 2 * m, s - 3 * m, R * 1.2, dayRole.lab, s); // ART X1: patina
      else roundBox(ctx, x + m, y + m * 2, s - 2 * m, s - 3 * m, R * 1.2, THEME.buildings.lab, THEME.outline);
      ctx.fillStyle = THEME.buildings.glass;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.06, y + s * 0.26);
      ctx.lineTo(cx + s * 0.06, y + s * 0.26);
      ctx.lineTo(cx + s * 0.06, y + s * 0.42);
      ctx.lineTo(cx + s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * 0.06, y + s * 0.42);
      ctx.closePath();
      ctx.fill();
      // liquid level breathes gently while researching
      const lvl = b && b.working ? 0.54 + Math.sin(time * 2) * 0.03 : 0.58;
      ctx.fillStyle = THEME.research;
      ctx.beginPath();
      ctx.moveTo(cx + s * (0.06 + (lvl - 0.42) * 0.53), y + s * lvl);
      ctx.lineTo(cx + s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * (0.06 + (lvl - 0.42) * 0.53), y + s * lvl);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'mortar': {
      // squat round base, short fat tube seen from above, tilted towards the target
      const ups = b?.ups ?? [0, 0];
      towerSocket(ctx, cx, cy, s, ups, 0.42); // ART D1
      ctx.fillStyle = THEME.copperDark;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.3, 0, TAU); ctx.fill();
      const a = aim ?? (b ? b.aim : -Math.PI / 2);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      // ART D2 path B (Taktik): I smoke kettle back left, II three sticky mines on the socket rim (brass, dark core)
      if (ups[1] >= 1) {
        ctx.fillStyle = THEME.magazine;
        ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.14, s * 0.07, 0, TAU); ctx.fill();
        ctx.strokeStyle = THEME.outline; ctx.lineWidth = s * 0.02; ctx.stroke();
      }
      if (ups[1] >= 2) {
        for (let i = 0; i < 3; i++) {
          const k = Math.PI * (0.62 + i * 0.16);
          const mx = Math.cos(k) * s * 0.33;
          const my = Math.sin(k) * s * 0.33;
          ctx.fillStyle = THEME.brass;
          ctx.beginPath(); ctx.arc(mx, my, s * 0.04, 0, TAU); ctx.fill();
          ctx.fillStyle = THEME.ink;
          ctx.beginPath(); ctx.arc(mx, my, s * 0.018, 0, TAU); ctx.fill();
        }
      }
      // Art 2026-12-02: seen from above – a short, fat barrel: copper ring with a dark hole, the muzzle at most
      // M.off towards the target (a long barrel with bands read as a battery). Sprengkraft widens the hole
      // (III = Großkaliber), Sperrfeuer (Taktik III) = twin muzzles.
      const M = CONFIG.anim.mortarTop;
      const twin = ups[1] === 3;
      const muzzles = twin ? [-M.twinGap, M.twinGap] : [0];
      const hole = twin ? M.twinHole + ups[0] * 0.01 : M.hole[ups[0]];
      for (const off of muzzles) {
        // tilted tube: its back end sits on the centre, the body joins it to the muzzle
        const R = s * (hole + M.ring);
        ctx.fillStyle = THEME.steelLight;
        ctx.beginPath(); ctx.arc(0, s * off, R, 0, TAU); ctx.fill();
        ctx.fillRect(0, s * off - R, s * M.off, R * 2);
        ctx.fillStyle = THEME.copper;
        ctx.beginPath(); ctx.arc(s * M.off, s * off, R, 0, TAU); ctx.fill();
        ctx.strokeStyle = THEME.outline; ctx.lineWidth = s * 0.03; ctx.stroke();
        // ART D2 path A (Sprengkraft): II four brass bands across the ring (45°), III brass rim at the muzzle
        if (ups[0] >= 2) {
          ctx.strokeStyle = THEME.brass;
          ctx.lineWidth = Math.max(1, s * 0.03);
          ctx.beginPath();
          for (let i = 0; i < 4; i++) {
            const k = Math.PI / 4 + i * (Math.PI / 2);
            ctx.moveTo(s * M.off + Math.cos(k) * s * hole, s * off + Math.sin(k) * s * hole);
            ctx.lineTo(s * M.off + Math.cos(k) * R, s * off + Math.sin(k) * R);
          }
          ctx.stroke();
        }
        if (ups[0] >= 3) {
          ctx.strokeStyle = THEME.brass;
          ctx.lineWidth = Math.max(1.5, s * 0.05);
          ctx.beginPath(); ctx.arc(s * M.off, s * off, R - s * 0.02, 0, TAU); ctx.stroke();
        }
        ctx.fillStyle = THEME.ink;
        ctx.beginPath(); ctx.arc(s * M.off, s * off, s * hole, 0, TAU); ctx.fill();
      }
      ctx.restore();
      break;
    }
    case 'flamer': {
      // round base, fuel tank on the back, short nozzle towards the target
      const a = aim ?? (b ? b.aim : -Math.PI / 2);
      const ups = b?.ups ?? [0, 0];
      towerSocket(ctx, cx, cy, s, ups); // ART D1
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      // ART D2 path A (Glut): I bigger tank, II a second tank beside it, III tanks glow (only with fuel) + pilot flame.
      const F = CONFIG.anim.flamer;
      const tanks = ups[0] >= 2 ? [-0.1, 0.1] : [0];
      const glowOn = ups[0] >= 3 && (!b?.status || b.status === 'ok' || b.status === 'lowAmmo');
      for (const off of tanks) {
        const h = tanks.length > 1 ? 0.09 : (ups[0] >= 1 ? 0.1 : 0.08);
        ctx.fillStyle = THEME.buildings.tank;
        ctx.beginPath(); ctx.roundRect(-s * 0.32, s * (off - h), s * 0.28, s * h * 2, s * h); ctx.fill();
        ctx.strokeStyle = THEME.outline; ctx.lineWidth = s * 0.02; ctx.stroke();
        if (glowOn) {
          const a0 = ctx.globalAlpha;
          ctx.globalAlpha = a0 * (F.glowLow + (F.glowHigh - F.glowLow) * (0.5 + 0.5 * Math.sin(time * TAU / F.glowPeriod)));
          ctx.fillStyle = THEME.fire;
          ctx.beginPath(); ctx.roundRect(-s * 0.3, s * (off - h * 0.6), s * 0.24, s * h * 1.2, s * h * 0.6); ctx.fill();
          ctx.globalAlpha = a0;
        }
      }
      // path B (Druck): I pressure gauge on the tank, II long narrow nozzle with a brass tip, III double nozzle
      const reach = ups[1] >= 2 ? 0.4 : 0.34;
      const half = ups[1] >= 2 ? 0.03 : 0.06;
      const nozzles = ups[1] >= 3 ? [-0.05, 0.05] : [0];
      for (const off of nozzles) {
        ctx.fillStyle = THEME.steelLight;
        ctx.beginPath();
        ctx.moveTo(0, s * (off - 0.05)); ctx.lineTo(s * reach, s * (off - half)); ctx.lineTo(s * reach, s * (off + half)); ctx.lineTo(0, s * (off + 0.05));
        ctx.closePath(); ctx.fill();
        if (ups[1] >= 2) { ctx.fillStyle = THEME.brass; ctx.fillRect(s * (reach - 0.06), s * (off - half), s * 0.06, s * half * 2); }
      }
      if (ups[1] >= 1) {
        const gx = -s * 0.18;
        const gy = -s * (tanks.length > 1 ? 0.19 : 0.13);
        ctx.fillStyle = THEME.steam;
        ctx.beginPath(); ctx.arc(gx, gy, s * 0.05, 0, TAU); ctx.fill();
        ctx.strokeStyle = THEME.ink; ctx.lineWidth = Math.max(1, s * 0.015); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + s * 0.03, gy - s * 0.025); ctx.stroke();
      }
      // pilot flame at the nozzle: Inferno (A III) burns all the time, white-hot
      // POLISH 5 / ART F2: while the jet runs (`jet` s after a shot) the pilot flame grows to Ø `jetR` × 2
      ctx.fillStyle = ups[0] >= 3 ? THEME.fireCore : THEME.fire;
      const pilot = (ups[0] >= 3 ? 0.03 : 0.04) + (F.jetR - (ups[0] >= 3 ? 0.03 : 0.04)) * towerKick * kickSize;
      for (const off of nozzles) { ctx.beginPath(); ctx.arc(s * (reach + 0.03), s * off, s * pilot, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = THEME.brass;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.07, 0, TAU); ctx.fill();
      break;
    }
    case 'tesla': {
      // round base, copper coil column, brass sphere on top; Gewitterturm = larger sphere
      const ups = b?.ups ?? [0, 0];
      towerSocket(ctx, cx, cy, s, ups); // ART D1
      ctx.strokeStyle = THEME.buildings.coil;
      ctx.lineWidth = s * 0.05;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, cy, s * (0.3 - i * 0.07), 0, TAU); ctx.stroke(); }
      // ART D2 path B (Überladung): I iron capacitor ring, II fork of two prongs towards the target, III the ring pulses.
      const Q = CONFIG.anim.tesla;
      if (ups[1] >= 1) {
        const pulse = ups[1] >= 3 && b && b.cooldown > 0 ? Math.min(1, ((time % Q.pulse) / Q.pulse) * 2) : 0;
        ctx.strokeStyle = THEME.goods.iron;
        ctx.lineWidth = Math.max(1, s * 0.04);
        ctx.beginPath(); ctx.arc(cx, cy, s * (0.2 + 0.05 * pulse), 0, TAU); ctx.stroke();
      }
      if (ups[1] >= 2) {
        const fa = aim ?? (b ? b.aim : -Math.PI / 2);
        ctx.strokeStyle = THEME.goods.iron;
        ctx.lineWidth = Math.max(1, s * 0.035);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const k of [-0.22, 0.22]) {
          ctx.moveTo(cx + Math.cos(fa + k) * s * 0.3, cy + Math.sin(fa + k) * s * 0.3);
          ctx.lineTo(cx + Math.cos(fa + k * 0.6) * s * 0.44, cy + Math.sin(fa + k * 0.6) * s * 0.44);
        }
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
      // path A (Kette): I bigger sphere, II two side spheres on the coil, III three in a triangle with a spark arc
      const glow = b && b.cooldown > 0 ? 0.5 + 0.5 * Math.sin(time * 18) : 1;
      ctx.fillStyle = THEME.brass;
      ctx.beginPath(); ctx.arc(cx, cy, s * (ups[0] >= 1 ? 0.09 : 0.07), 0, TAU); ctx.fill();
      if (ups[0] >= 2) {
        const n = ups[0] >= 3 ? 3 : 2;
        const pts = [];
        for (let i = 0; i < n; i++) {
          const k = -Math.PI / 2 + i * (TAU / (n === 2 ? 2 : 3)) + (n === 2 ? Math.PI / 2 : 0);
          pts.push([cx + Math.cos(k) * s * 0.3, cy + Math.sin(k) * s * 0.3]);
        }
        ctx.fillStyle = THEME.brass;
        for (const [px, py] of pts) { ctx.beginPath(); ctx.arc(px, py, s * 0.04, 0, TAU); ctx.fill(); ctx.strokeStyle = THEME.outline; ctx.lineWidth = s * 0.015; ctx.stroke(); }
        if (n === 3 && b && (time % Q.arcEvery) < Q.arcTime) {
          const i0 = Math.floor(time / Q.arcEvery) % 3;
          const [p0, p1] = [pts[i0], pts[(i0 + 1) % 3]];
          ctx.strokeStyle = THEME.bolt;
          ctx.lineWidth = Math.max(1, s * 0.03);
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo((p0[0] + p1[0]) / 2 + (p1[1] - p0[1]) * 0.12, (p0[1] + p1[1]) / 2 - (p1[0] - p0[0]) * 0.12);
          ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
      }
      ctx.globalAlpha *= glow;
      ctx.fillStyle = THEME.bolt;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.04, 0, TAU); ctx.fill();
      ctx.globalAlpha /= glow || 1;
      break;
    }
    case 'flak': {
      // Tower F (ART D3): square socket (stage), a turntable with raised barrels (path B: I longer, II long, III twin),
      // an olive shell drum behind them (path A: I wider drum, II brass bands, III heavy shell glows olive).
      const a = aim ?? (b ? b.aim : -Math.PI / 2);
      const ups = b?.ups ?? [0, 0];
      towerSocket(ctx, cx, cy, s, ups, 0.4, 4);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const reach = ups[1] >= 2 ? 0.46 : ups[1] >= 1 ? 0.42 : 0.38;
      const barrels = ups[1] >= 3 ? [-0.07, 0.07] : [0];
      const kick = -towerKick * CONFIG.anim.fx.air.recoil * kickSize * s; // ART B3.5: 0.05 tiles back for 60 ms after a shot
      for (const off of barrels) {
        ctx.fillStyle = THEME.steelLight;
        ctx.fillRect(kick, s * (off - 0.035), s * reach, s * 0.07);
        ctx.fillStyle = THEME.steelDark;
        ctx.fillRect(kick + s * (reach - 0.06), s * (off - 0.045), s * 0.06, s * 0.09); // muzzle brake
      }
      const dr = s * (ups[0] >= 1 ? 0.17 : 0.15);
      const dx = -s * 0.1;
      const fill = b ? Math.min(1, (b.input?.flak ?? 0) / (CONFIG.buildings.flak.inCap.flak || 1)) : 0.7;
      ctx.fillStyle = THEME.steelDark;
      ctx.beginPath(); ctx.roundRect(dx - dr, -dr, dr * 2, dr * 2, s * 0.05); ctx.fill();
      ctx.strokeStyle = THEME.outline; ctx.lineWidth = Math.max(1, s * 0.02); ctx.stroke();
      if (fill > 0) {
        ctx.fillStyle = THEME.goods.flak; // ART D3: the colour of the ammunition as one accent at the weapon
        const k = dr * (0.35 + 0.5 * fill);
        ctx.beginPath(); ctx.roundRect(dx - k, -k, k * 2, k * 2, s * 0.03); ctx.fill();
      }
      if (ups[0] >= 2) {
        ctx.strokeStyle = THEME.brass; ctx.lineWidth = Math.max(1, s * 0.03);
        ctx.beginPath();
        for (const k of [-0.5, 0.5]) { ctx.moveTo(dx + k * dr, -dr); ctx.lineTo(dx + k * dr, dr); }
        ctx.stroke();
      }
      if (ups[0] >= 3 && fill > 0) {
        ctx.strokeStyle = THEME.goods.flak; ctx.lineWidth = Math.max(1, s * 0.035);
        ctx.beginPath(); ctx.roundRect(dx - dr * 1.25, -dr * 1.25, dr * 2.5, dr * 2.5, s * 0.06); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = THEME.brass;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.06, 0, TAU); ctx.fill();
      break;
    }
    case 'cannon': {
      // Tower G (20.12.): round socket, one long dark barrel on a carriage that turns with the aim, a powder-violet
      // band at the breech (path A: thicker barrel; path B: longer barrel, III a second band).
      const a = aim ?? (b ? b.aim : -Math.PI / 2);
      const ups = b?.ups ?? [0, 0];
      towerSocket(ctx, cx, cy, s, ups, 0.4, 0);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const reach = ups[1] >= 2 ? 0.5 : 0.44;
      const w = ups[0] >= 1 ? 0.2 : 0.16;
      const kick = -towerKick * CONFIG.anim.fx.air.recoil * kickSize * s;
      ctx.fillStyle = THEME.copper; // carriage
      ctx.fillRect(-s * 0.2, -s * 0.16, s * 0.3, s * 0.32);
      ctx.fillStyle = THEME.steelDark;
      ctx.beginPath(); ctx.roundRect(kick - s * 0.14, -s * w / 2, s * (reach + 0.14), s * w, s * 0.05); ctx.fill();
      ctx.strokeStyle = THEME.outline; ctx.lineWidth = Math.max(1, s * 0.02); ctx.stroke();
      ctx.fillStyle = THEME.steelLight;
      ctx.fillRect(kick + s * (reach - 0.05), -s * (w / 2 + 0.015), s * 0.05, s * (w + 0.03)); // muzzle ring
      ctx.fillStyle = THEME.goods.powder; // the colour of the ammunition as one accent at the weapon
      ctx.fillRect(kick - s * 0.08, -s * w / 2, s * 0.06, s * w);
      if (ups[1] >= 3) ctx.fillRect(kick + s * 0.08, -s * w / 2, s * 0.05, s * w);
      ctx.restore();
      break;
    }
    case 'acidSprayer': {
      // Tower E (ART D3): hexagon socket (stage), a dark-glass bulb with acid (path A) and a fan nozzle (path B).
      const a = aim ?? (b ? b.aim : -Math.PI / 2);
      const ups = b?.ups ?? [0, 0];
      towerSocket(ctx, cx, cy, s, ups, 0.4, 6);
      const A = CONFIG.anim.acid;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      // path B (Düse): I longer pipe, II wide fan head, III twin fan heads (Küstennebel). Tip ≤ 0.5 tiles.
      const reach = ups[1] >= 1 ? 0.44 : 0.36;
      const fan = ups[1] >= 2 ? 0.1 : 0.06;
      const heads = ups[1] >= 3 ? [-0.08, 0.08] : [0];
      for (const off of heads) {
        ctx.fillStyle = THEME.steelLight;
        ctx.fillRect(0, s * (off - 0.03), s * (reach - 0.08), s * 0.06);
        ctx.fillStyle = THEME.brass;
        ctx.beginPath();
        ctx.moveTo(s * (reach - 0.1), s * (off - 0.035)); ctx.lineTo(s * reach, s * (off - fan));
        ctx.lineTo(s * reach, s * (off + fan)); ctx.lineTo(s * (reach - 0.1), s * (off + 0.035));
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = THEME.goods.acid; // ART D3: the colour of the ammunition as one accent at the weapon
        ctx.fillRect(s * (reach - 0.025), s * (off - fan), s * 0.025, s * fan * 2);
      }
      // path A (Ätzung): I bigger bulb, II two brass bands, III the acid glows (only with acid in the magazine).
      const br = s * (ups[0] >= 1 ? 0.19 : 0.16);
      const bx = -s * 0.12;
      const fill = b ? Math.min(1, (b.input?.acid ?? 0) / (CONFIG.buildings.acidSprayer.inCap.acid || 1)) : 0.7;
      if (ups[0] >= 3 && fill > 0) {
        const a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * (A.glowLow + (A.glowHigh - A.glowLow) * (0.5 + 0.5 * Math.sin((time * TAU) / A.glowPeriod)));
        ctx.fillStyle = THEME.goods.acid;
        ctx.beginPath(); ctx.arc(bx, 0, br * 1.35, 0, TAU); ctx.fill();
        ctx.globalAlpha = a0;
      }
      ctx.fillStyle = THEME.buildings.vat;
      ctx.beginPath(); ctx.arc(bx, 0, br, 0, TAU); ctx.fill();
      ctx.strokeStyle = THEME.outline; ctx.lineWidth = Math.max(1, s * 0.02); ctx.stroke();
      if (fill > 0) {
        ctx.fillStyle = THEME.goods.acid;
        ctx.beginPath(); ctx.arc(bx, 0, br * (0.35 + 0.45 * fill), 0, TAU); ctx.fill();
      }
      if (ups[0] >= 2) {
        ctx.strokeStyle = THEME.brass; ctx.lineWidth = Math.max(1, s * 0.03);
        ctx.beginPath();
        for (const k of [-0.45, 0.45]) {
          const h = Math.sqrt(1 - k * k) * br;
          ctx.moveTo(bx + k * br, -h); ctx.lineTo(bx + k * br, h);
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = THEME.brass;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.06, 0, TAU); ctx.fill();
      break;
    }
    case 'signal':
    case 'servicehall': {
      // ART I1: support nodes are rings too – their symbol in the middle, a small lamp on top (nodeview.js)
      const look = b ? nodeNow : ICON_NODE;
      const edge = snowEdge ? { color: snowEdge.color, width: snowEdge.width, snow: true }
        : { color: THEME.edgeLight.color, width: THEME.role.node.ringW * s * THEME.edgeLight.width };
      const symbol = type === 'signal'
        ? (g, sx, sy, k) => signalSymbol(g, sx, sy, k, time)
        : (g, sx, sy, k) => serviceSymbol(g, sx, sy, k, b && b.working ? time * 1.6 : 0, b?.mode ?? 'rapid');
      drawRingNode(ctx, type, x, y, s, look, socketLamp, edge, symbol);
      break;
    }
    default:
      roundBox(ctx, x + m, y + m, s - 2 * m, s - 2 * m, R, THEME.steel);
  }
}

/** The sign of a raw site (the old shape without its body); T = THEME, or DECK_THEME on a plank deck (ART AD1). */
function drawRawSign(ctx, type, x, y, s, b, time, m, cx, cy, R, T) {
  switch (type) {
    case 'sawmill': {
      roundBox(ctx, x + m, y + m * 2, s - 2 * m, s - 3 * m, R, T.buildings.wood, T.outline);
      const spin = b && b.working ? time * 4 : 0;
      gear(ctx, cx, cy + s * 0.05, s * 0.27, 12, T.steelLight, spin);
      ctx.fillStyle = T.buildings.wood;
      ctx.beginPath(); ctx.arc(cx, cy + s * 0.05, s * 0.07, 0, TAU); ctx.fill();
      break;
    }
    case 'mine': {
      // head frame with a turning winding wheel over the shaft
      roundBox(ctx, x + m, y + m * 4, s - 2 * m, s - 5 * m, R, T.buildings.mine, T.outline);
      ctx.strokeStyle = T.steelLight;
      ctx.lineWidth = s * 0.05;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.28, y + s * 0.62); ctx.lineTo(cx, y + s * 0.2); ctx.lineTo(x + s * 0.72, y + s * 0.62);
      ctx.stroke();
      ctx.fillStyle = T.ink;
      ctx.fillRect(cx - s * 0.1, y + s * 0.6, s * 0.2, s * 0.2);
      const rot = b && b.working ? time * 2.5 : 0;
      ctx.strokeStyle = T.brass;
      ctx.lineWidth = s * 0.045;
      ctx.beginPath(); ctx.arc(cx, y + s * 0.24, s * 0.11, 0, TAU); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rot) * s * 0.11, y + s * 0.24 + Math.sin(rot) * s * 0.11);
      ctx.lineTo(cx - Math.cos(rot) * s * 0.11, y + s * 0.24 - Math.sin(rot) * s * 0.11);
      ctx.stroke();
      // ore dots on the heap
      ctx.fillStyle = T.goods.ore;
      for (const [ox, oy] of [[0.22, 0.8], [0.8, 0.78]]) { ctx.beginPath(); ctx.arc(x + s * ox, y + s * oy, s * 0.06, 0, TAU); ctx.fill(); }
      break;
    }
    case 'colliery': {
      // pit head: dark hall with a tall winding tower and a coal heap
      roundBox(ctx, x + m, y + m * 4, s - 2 * m, s - 5 * m, R, T.buildings.colliery, T.outline);
      ctx.fillStyle = T.copperDark;
      ctx.fillRect(x + s * 0.56, y + s * 0.14, s * 0.2, s * 0.5);
      const rot = b && b.working ? time * 2.5 : 0;
      gear(ctx, x + s * 0.66, y + s * 0.18, s * 0.12, 8, T.copper, rot);
      // coal heap: dark mound with a few lumps
      ctx.fillStyle = T.ink;
      ctx.beginPath(); ctx.ellipse(x + s * 0.33, y + s * 0.8, s * 0.2, s * 0.16, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = T.steel;
      for (const [ox, oy] of [[0.25, 0.74], [0.36, 0.7], [0.42, 0.77]]) { ctx.beginPath(); ctx.arc(x + s * ox, y + s * oy, s * 0.035, 0, TAU); ctx.fill(); }
      break;
    }
    case 'pump': {
      // pump jack: base, walking beam that nods while working, oil drop
      roundBox(ctx, x + m, y + s * 0.68, s - 2 * m, s * 0.2, R * 0.6, T.buildings.pump, T.outline);
      ctx.fillStyle = T.steelDark;
      ctx.beginPath(); ctx.moveTo(x + s * 0.42, y + s * 0.68); ctx.lineTo(x + s * 0.5, y + s * 0.36); ctx.lineTo(x + s * 0.58, y + s * 0.68); ctx.fill();
      const nod = b && b.working ? Math.sin(time * 2.5) * 0.22 : 0.1;
      ctx.save();
      ctx.translate(x + s * 0.5, y + s * 0.38);
      ctx.rotate(nod);
      ctx.fillStyle = T.copper;
      ctx.fillRect(-s * 0.34, -s * 0.05, s * 0.6, s * 0.1);
      ctx.fillStyle = T.copperDark;
      ctx.beginPath(); ctx.arc(-s * 0.34, 0, s * 0.09, 0, TAU); ctx.fill(); // horse head
      ctx.restore();
      ctx.fillStyle = T.goods.oil;
      ctx.strokeStyle = T.steelLight;
      ctx.lineWidth = s * 0.02;
      ctx.beginPath(); ctx.arc(x + s * 0.78, y + s * 0.5, s * 0.07, 0, TAU); ctx.fill(); ctx.stroke();
      break;
    }
    case 'coppermine': {
      // small shaft with a copper-coloured head frame and copper rhombs on the heap
      roundBox(ctx, x + m, y + m * 4, s - 2 * m, s - 5 * m, R, T.copperDark, T.outline);
      ctx.strokeStyle = T.copper;
      ctx.lineWidth = s * 0.05;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.3, y + s * 0.62); ctx.lineTo(cx, y + s * 0.2); ctx.lineTo(x + s * 0.7, y + s * 0.62);
      ctx.stroke();
      const rot = b && b.working ? time * 2.5 : 0;
      gear(ctx, cx, y + s * 0.22, s * 0.1, 8, T.brass, rot);
      ctx.fillStyle = T.goods.copper;
      for (const [ox, oy] of [[0.2, 0.8], [0.8, 0.78]]) {
        const px = x + s * ox;
        const py = y + s * oy;
        ctx.beginPath(); ctx.moveTo(px, py - s * 0.07); ctx.lineTo(px + s * 0.05, py); ctx.lineTo(px, py + s * 0.07); ctx.lineTo(px - s * 0.05, py); ctx.fill();
      }
      break;
    }
    case 'saline': {
      // Chain E: evaporation pans by the water – 2 × 2 shallow brine pans in a wooden frame, salt heaps on the
      // pans (one heap per 2 salt in stock, at least the pans); the brine shimmers while the works runs.
      roundBox(ctx, x + m, y + m * 2, s - 2 * m, s - 3 * m, R * 0.6, T.buildings.wood, T.outline);
      const pw = (s - 2 * m - s * 0.12) / 2;
      const ph = (s - 3 * m - s * 0.12) / 2;
      const heaps = b ? Math.min(4, Math.ceil((b.output?.salt ?? 0) / 2)) : 2;
      const shimmer = b && b.working ? (time * 0.5) % 1 : 0.5;
      for (let i = 0; i < 4; i++) {
        const px = x + m + s * 0.04 + (i % 2) * (pw + s * 0.04);
        const py = y + m * 2 + s * 0.04 + Math.floor(i / 2) * (ph + s * 0.04);
        ctx.fillStyle = T.buildings.brine;
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = T.buildings.brineEdge;
        ctx.fillRect(px + pw * 0.15, py + ph * (0.2 + 0.6 * ((shimmer + i * 0.25) % 1)), pw * 0.7, Math.max(1, s * 0.02));
        if (i < heaps) {
          ctx.fillStyle = T.goods.salt;
          ctx.beginPath();
          ctx.moveTo(px + pw * 0.2, py + ph * 0.85); ctx.lineTo(px + pw * 0.5, py + ph * 0.3); ctx.lineTo(px + pw * 0.8, py + ph * 0.85);
          ctx.closePath(); ctx.fill();
        }
      }
      break;
    }
    case 'gaswell': {
      // Chain F: a small derrick by the ice – dark base, steel A-frame, a pale blue gas tank (fill = stock) and a cold
      // flare on top while the well works.
      roundBox(ctx, x + m, y + s * 0.55, s - 2 * m, s * 0.35, R, T.steelDark, T.outline);
      ctx.strokeStyle = T.steelLight;
      ctx.lineWidth = Math.max(1, s * 0.05);
      ctx.beginPath();
      ctx.moveTo(x + s * 0.2, y + s * 0.58); ctx.lineTo(x + s * 0.36, y + s * 0.14); ctx.lineTo(x + s * 0.52, y + s * 0.58);
      ctx.moveTo(x + s * 0.25, y + s * 0.44); ctx.lineTo(x + s * 0.47, y + s * 0.44);
      ctx.stroke();
      const level = b ? Math.min(1, (b.output?.gas ?? 0) / (CONFIG.buildings.gaswell.outCap || 1)) : 0.5;
      const tx = x + s * 0.72;
      const ty = y + s * 0.62;
      const tr = s * 0.16;
      ctx.fillStyle = T.buildings.cast;
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, TAU); ctx.fill();
      ctx.strokeStyle = T.outline; ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke();
      ctx.fillStyle = T.goods.gas;
      ctx.beginPath(); ctx.arc(tx, ty, tr * (0.3 + 0.55 * level), 0, TAU); ctx.fill();
      if (b && b.working) {
        const flick = 0.75 + 0.25 * Math.sin(time * 9 + (b.id ?? 0));
        ctx.fillStyle = T.buildings.gasFlame;
        ctx.beginPath();
        ctx.moveTo(x + s * 0.31, y + s * 0.14); ctx.quadraticCurveTo(x + s * 0.36, y + s * (0.14 - 0.12 * flick), x + s * 0.41, y + s * 0.14);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
  }
}
