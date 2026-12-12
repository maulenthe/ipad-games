import { freeLayers, layerAt } from './canvasmem.js';
import { drawTable, buildBoardLayer, drawPlate, plateText, BOARD_MARGIN } from './boardview.js';
import { clearingOf, clearingKey } from './fieldart.js';
import { drawBiomeLive } from './biomeview.js';
import { drawWinterLive } from './winterview.js';
import { createNetLight } from './netlight.js';
import { createShiftLight } from './shiftview.js';
import { nodeLook, isRingNode } from './nodeview.js';
import { noteFactoryStates, drawPrioState, drawPrioRide, drawFrost, frostOf } from './factorystate.js';
import { hallKind, drawChainDot, CHAIN_OF_TOWER, HALL_SPOTS, rawKind, liftL } from './hallview.js';
import { drawWayLines } from './wayview.js';
import { drawBranch, drawArmsNotch, armsNotches, createWayPreview } from './branchview.js';
import { drawIceLinks } from './thawview.js';
import { crackStage } from './sim/thaw.js';
import { drawAirway } from './airview.js';
import { noteBosses, drawBossGround, drawBossSteam } from './bossview.js';
import { sceneryCover, createWindows, homeGroups } from './sceneryview.js';
import { buildPose, drawCorners, drawDust, drawLink, drawUnlink, easeInOut } from './buildfx.js';
import { softPuff, noteFx, drawScorch, drawParticles, zigzag, drawFalls, airLift, drawBounceMarks } from './fxview.js';
// Drawing only – never mutates game state. Look & motion follow ART.md, colours come from theme.js.
import { drawEnemyShape, setEnemyLook } from './enemyview.js';
export { drawEnemyShape }; // ui.js and tests import it from here
import { TERRAIN_SCALES, buildTerrainLayer, chevrons, heapSpots } from './terrainview.js';
export { heapSpots }; // tests import it from here
import { drawBuildingShape, drawTowerShot, gear, setBuildingLook, setTowerKick, setNodeLook } from './buildingview.js';
export { drawBuildingShape, drawTowerShot }; // ui.js and tests import them from here
import { CONFIG } from './config.js';
import { THEME, biomeOf, hexAlpha, tint } from './theme.js';
import { t } from './i18n.js';
import { applyCamera } from './engine/camera.js';
import { beginStamps, stampsOn } from './stamp.js';
import { getMap, TERRAIN, TERRAIN_NAMES, gateSpot, exitRoute, pointOnPath } from './sim/map.js';
import { waveStorms } from './sim/waves.js';
import { getNetwork, def, centerOf, netRadius, linkMid } from './sim/network.js';
import { gapText } from './netgap.js';
import { carrierPos, depotLoadLevel, linkFlowing, depotCap } from './sim/logistics.js';
import { capOf, terrainUnused } from './sim/tech.js';
import { towerStats, tiersOf, towerRange } from './sim/towers.js';
import { servedTowers } from './sim/service.js';
import { goodToken, drawGoodIcon } from './icons.js';
import { statusMark, chipShown, ammoComing, warnBadgeSize, mergeTokens, offsetLine } from './marks.js';
import { lodOf, warnSigns, gaugeShown, SIGN, warnTone, kickGain } from './lod.js';
import { mapPlan, PLAN } from './mapplan.js';
import { pierLabelX } from './gatesign.js';
import { fitRect } from './signfit.js';
import { mapFields, fieldSignState, fieldSignQuiet } from './sim/fields.js';
import { fieldsLeft } from './sim/reserves.js';

/** Resource terrain -> good icon (SL-023 suggestion markers). */
const RES_GOOD = { forest: 'wood', ore: 'ore', coal: 'coal', oil: 'oil', copper: 'copper' };

const A = CONFIG.anim;
// ART B3.5 / F2: how long a shot moves the tower (flak recoil, crossbow snap, flamer jet), s; others none
const KICK_TIME = { flak: A.fx.air.muzzle, crossbow: A.crossbow.snap, flamer: A.flamer.jet };
const ROMAN_TIER = ['', 'I', 'II', 'III'];
// English step 11: canvas texts in the page language (fixed for the page view, so looked up once).
const READY_TEXT = t('bereit');
const CONVOY_THROUGH = t('Tross durch');
const CONVOY_DOWN = t('Tross gefallen');
const TAU = Math.PI * 2;
const tmp = { x: 0, y: 0 };
const tmp2 = { x: 0, y: 0 };

const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
/** ART F3: x offset of status sign k of n above an enemy of radius r (two signs sit side by side). */
const slotX = (n, k, r) => (n === 2 ? (k === 0 ? -0.5 : 0.5) * r : 0);

const trailPt = { x: 0, y: 0 }; // Probe „Sperrfeuer“: reused point of a tumble trail (no allocation per frame)
let smokeCol = THEME.biomes.coal.smoke; // ART F1: smoke colour of the map's biome (also set in buildingview.js)
let socketLamp = THEME.biomes.coal.light.glow; // ART D1: net light colour of the biome (also set in buildingview.js)
let kickSize = 1; // shot move size at this zoom (kickGain), also set in buildingview.js
const CULL_MARGIN = 1.5; // tiles around the view in which buildings still draw (glow, chips, badges)

/**
 * Main menu emblem (SL-020): two meshing gears, a chimney with steam and a line of goods that
 * runs from the small gear around the big one. size = canvas px, t = seconds.
 */
export function drawEmblem(ctx, size, t) {
  const s = size;
  ctx.save();
  ctx.fillStyle = THEME.steelDark;
  ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.47, 0, TAU); ctx.fill();
  ctx.strokeStyle = THEME.brassDark;
  ctx.lineWidth = s * 0.02;
  ctx.stroke();
  // chimney with steam (behind the gears)
  ctx.fillStyle = THEME.steel;
  ctx.fillRect(s * 0.25, s * 0.17, s * 0.09, s * 0.3);
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.25 + i / 3) % 1;
    ctx.globalAlpha = 0.55 * (1 - ph);
    ctx.fillStyle = THEME.steam;
    ctx.beginPath(); ctx.arc(s * (0.3 + ph * 0.1), s * (0.15 - ph * 0.1), s * (0.03 + ph * 0.04), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // meshing gears: the small one turns 12/8 as fast the other way
  const rot = t * 0.4;
  gear(ctx, s * 0.43, s * 0.58, s * 0.24, 12, THEME.brass, rot);
  ctx.fillStyle = THEME.brassDark;
  ctx.beginPath(); ctx.arc(s * 0.43, s * 0.58, s * 0.085, 0, TAU); ctx.fill();
  gear(ctx, s * 0.7, s * 0.36, s * 0.15, 8, THEME.copper, -rot * 1.5 + 0.2);
  ctx.fillStyle = THEME.copperDark;
  ctx.beginPath(); ctx.arc(s * 0.7, s * 0.36, s * 0.05, 0, TAU); ctx.fill();
  // goods line: dots in goods colours glide along an arc
  const goods = [THEME.goods.wood, THEME.goods.bolts, THEME.goods.iron, THEME.goods.fireoil, THEME.goods.coils];
  for (let i = 0; i < 7; i++) {
    const ph = (t * 0.12 + i / 7) % 1;
    const a = -0.2 + ph * 2.3;
    ctx.globalAlpha = Math.min(1, Math.sin(ph * Math.PI) * 2);
    ctx.fillStyle = goods[i % goods.length];
    ctx.beginPath(); ctx.arc(s * 0.5 + Math.cos(a) * s * 0.38, s * 0.5 + Math.sin(a) * s * 0.38, s * 0.03, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/**
 * QA 2026-12-01: campaign map picture as a plan (mapPlan): the whole map at height h, path light, gates red,
 * HQ gold, water blue. The width follows the map (40 × 26 → about 1.5 × h).
 */
export function drawMapPlan(canvas, mapId, h) {
  const P = CONFIG.campaign.pic;
  // Art H1: ground, forest, field and water in the biome of the map – Karte 7 reads as coast already in the list.
  const C = { ...THEME.plan, ...biomeOf(CONFIG.maps[mapId]?.biome).plan };
  const plan = mapPlan(mapId);
  const k = h / plan.rows; // px per tile
  const w = Math.round(plan.cols * k);
  const dpr = 2;
  canvas.width = w * dpr;
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  g.fillStyle = C.ground;
  g.fillRect(0, 0, w, h);
  const colour = [null, C.forest, C.field, C.water, C.path, C.bridge];
  for (let kind = 1; kind < colour.length; kind++) {
    g.fillStyle = colour[kind];
    // The path is one tile wide – at least P.pathMin px, so it reads as a line.
    const pad = kind === PLAN.path ? Math.max(0, (P.pathMin - k) / 2) : 0;
    for (let r = 0; r < plan.rows; r++) {
      for (let c = 0; c < plan.cols; c++) {
        if (plan.cells[r * plan.cols + c] !== kind) continue;
        g.fillRect(c * k - pad, r * k - pad, k + 2 * pad + 0.5, k + 2 * pad + 0.5);
      }
    }
  }
  const hs = Math.max(P.hqMin, plan.hq.size * k);
  const hx = (plan.hq.col + plan.hq.size / 2) * k - hs / 2;
  const hy = (plan.hq.row + plan.hq.size / 2) * k - hs / 2;
  g.fillStyle = C.hqRim;
  g.fillRect(hx - 1.5, hy - 1.5, hs + 3, hs + 3);
  g.fillStyle = C.hq;
  g.fillRect(hx, hy, hs, hs);
  const gr = Math.max(P.gate, P.gateTiles * k);
  for (const gt of plan.gates) {
    const x = Math.min(w - gr - 1, Math.max(gr + 1, gt.x * k));
    const y = Math.min(h - gr - 1, Math.max(gr + 1, gt.y * k));
    g.fillStyle = C.gateRim;
    g.beginPath(); g.arc(x, y, gr + 1.5, 0, TAU); g.fill();
    g.fillStyle = C.gate;
    g.beginPath(); g.arc(x, y, gr, 0, TAU); g.fill();
  }
}

// --- Renderer ------------------------------------------------------------------

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const netLight = createNetLight(); // ART layer 3: dusk outside the network, a lamp per depot
  const shiftLight = createShiftLight(); // ART J1: endless light per shift (dusk, lamps, layer 11)
  let shiftNow = null; // this frame's shift look
  let dpr = 1;
  let terrain = {}; // scale -> canvas
  let terrainMap = null; // map id + unused fields of the cached terrain layer
  let terrainState = null;
  let terrainMapId = null;
  let terrainThaw = 0;
  let terrainClear = 0;
  let terrainClearing = null;
  let terrainHidden = null; // ART P3: scenery pieces under a building (indices)
  let coverKey = '';
  let coverRev = -1;
  let coverState = null;
  const drawWindows = createWindows(); // ART P3: windows light up inside the net light
  let homes = { key: '', set: null }; // ART R2: the lived-in scenery groups of view.homes
  let terrainUnusedSet = new Set();
  let board = {}; // scale -> canvas of the model board (ART B5.4, boardview.js)
  let boardKey = null;
  // Render-side memory (never saved): when a building appeared, displayed tower angles.
  let knownState = null;
  const appeared = new Map();
  const badges = []; // reused every frame: x, y, empty, width per hungry tower
  const signSeen = new Map(); // field -> last sign state (feel: locked -> open pops)
  const signOpened = new Map(); // field -> time its sign opened
  const upgraded = new Map(); // SL-026: tower id -> { ups: [p0, p1], at, path, tier } – the upgrade "wow" plays once
  const shownAim = new Map();
  // POLISH 2 „Schilder“ (QA 05.–06.12.): map labels (ghost „8 Turmplätze“, gap „Kein Weg zum HQ“) are drawn last, over
  // icons, enemies and marks, and move off open cards and the HUD (view.avoid, screen rects).
  const labelQ = []; // this frame's labels: { gap, prio, text, x, y, edge, size } (world px; pill: y = bottom, gap: y = centre)
  const placed = []; // avoid rects of this frame: cards and HUD, then every label already placed
  const labels = []; // screen rects { text, left, top, right, bottom } of the labels drawn (tests/sign-cover.mjs)
  const kicks = new Map(); // ART B3.5 / F2: tower id -> { shots, at } (recoil, snap, jet)
  const shipSeen = new Map(); // ART B3.5: air ship id -> { x, dir } (heading of the bow)
  const hitIds = new Map(); // enemy id -> flash strength (reused every frame)
  const airIds = new Set(); // POLISH 5: ids of living air enemies this frame (their shots aim at the lifted body)
  const bossIds = new Set(); // ART T: a Durchschlag on a boss flashes longer (reused every frame)
  // ART F4: ammo per tower last frame and when a delivery lit the bar tip; buildings seen last frame (demolish).
  const lastAmmo = new Map();
  const ammoLit = new Map();
  const seenB = new Map(); // id -> { b, f }
  const depotFlares = new Map(); // ART I3: depot id -> view time a carrier last left or passed it
  const sinking = []; // { b, t0 } – demolished buildings sink and fade (at most 6)
  const settling = []; // ART P1: { b, t0, dust } – buildings set down in the last 1.2 s (dust ring, link light)
  const pathAim = new Map(); // ART P1.5 + R1 „Gewehr ab“: tower id -> angle to the nearest path tile (its rest between waves)
  let frameNo = 0;
  let lastNow = 0;
  const wayPreview = createWayPreview(); // ART S3
  let wayLast = null; // { g, at }: the last way preview, fades out after the choice
  let beamAngle = -Math.PI / 2; // ART S1: Leitstelle beam
  let beamTime = -1;
  const branchSeen = new Map(); // ART S3: depot/HQ id -> { level, at }
  let zoomNow = 1; // camera zoom of the current frame (screen-size marks)
  let edgeMap = null; // ART N3: map of the cached road edges
  let edgeLines = [];
  let waveNow = false; // U7: a wave runs this frame (only then an empty tower is red)
  let lodNow = 'near'; // ART N detail level of the current frame (src/lod.js)
  const emptySince = new Map(); // tower id -> time it ran empty (ART N2: the longest empty tower keeps the triangle)
  const BADGE = 6; // badges stride: x, y, empty, width, emptySince, building size
  const warnX = [], warnY = [], warnE = [], warnS = [], warnSign = []; // reused per frame (ART N2 grouping)

  function resize(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function visibleRange(cam, map, T) {
    const x0 = cam.x - cam.viewW / 2 / cam.zoom;
    const y0 = cam.y - cam.viewH / 2 / cam.zoom;
    const x1 = cam.x + cam.viewW / 2 / cam.zoom;
    const y1 = cam.y + cam.viewH / 2 / cam.zoom;
    return {
      c0: Math.max(0, Math.floor(x0 / T)),
      r0: Math.max(0, Math.floor(y0 / T)),
      c1: Math.min(map.cols - 1, Math.floor(x1 / T)),
      r1: Math.min(map.rows - 1, Math.floor(y1 / T)),
    };
  }

  function bar(x, y, w, h, frac, color) {
    ctx.fillStyle = THEME.shade;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  }

  /** Status badge with a glyph, so the state is never shown by colour alone. */
  function badge(x, y, color, glyph) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = THEME.outline; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = THEME.ink;
    ctx.fillStyle = THEME.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (glyph === 'x') { ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke(); }
    else if (glyph === 'wait') { for (let i = -1; i <= 1; i++) { ctx.moveTo(x + i * 3.2 + 1.1, y); ctx.arc(x + i * 3.2, y, 1.1, 0, TAU); } ctx.fill(); }
    else if (glyph === 'full') { ctx.fillRect(x - 3.5, y - 3.5, 7, 7); }
    else if (glyph === 'tick') { ctx.moveTo(x - 3.2, y + 0.2); ctx.lineTo(x - 0.8, y + 2.8); ctx.lineTo(x + 3.4, y - 2.8); ctx.stroke(); }
    else if (glyph === 'pause') { ctx.fillRect(x - 3.2, y - 3.5, 2.2, 7); ctx.fillRect(x + 1, y - 3.5, 2.2, 7); }
  }

  /**
   * SL-028: status chip in a top corner of a building. Never smaller on screen than
   * CONFIG.anim.statusMark.px. Amber = waits for an input (its icon), dark with a full bar =
   * store full (its icon), red X = not in the network, grey = paused.
   */
  function statusChip(x, y, s, mark, now, side) {
    const M = CONFIG.anim.statusMark;
    // Art 2026-12-02: the chip stays on its own building – at most M.edgePx screen px (halo included) over the
    // edge, never wider than M.maxShare of the building, so in a dense network each chip shows its building.
    const k0 = Math.min(M.maxK, Math.max(1, M.px / 20 / zoomNow));
    const r = Math.min(10 * k0, s * M.maxShare / 2);
    const k = r / 10;
    const px = 1 / zoomNow;
    const halo = (M.edgePx - 1) * px;
    const cx = side === 'left' ? x + r - px : x + s - r + px;
    const cy = y + r - px;
    const fill = mark.kind === 'offline' ? THEME.danger : mark.kind === 'noInput' ? THEME.warn : mark.kind === 'paused' || mark.kind === 'depleted' ? THEME.muted : THEME.panel;
    if (mark.kind === 'noInput') {
      // Soft halo: the building asks for something.
      const p = 0.5 + 0.5 * Math.sin((now / M.pulse) * TAU);
      ctx.globalAlpha = 0.18 + 0.22 * p;
      ctx.fillStyle = THEME.warn;
      ctx.beginPath(); ctx.arc(cx, cy, r + halo * (0.6 + 0.4 * p), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = mark.kind === 'outputFull' ? THEME.brass : THEME.outline;
    ctx.lineWidth = 1.5 * k;
    ctx.stroke();
    if (mark.kind === 'offline') {
      ctx.strokeStyle = THEME.ink; ctx.lineWidth = 2.2 * k; ctx.lineCap = 'round';
      const a = 3.8 * k;
      ctx.beginPath(); ctx.moveTo(cx - a, cy - a); ctx.lineTo(cx + a, cy + a); ctx.moveTo(cx + a, cy - a); ctx.lineTo(cx - a, cy + a); ctx.stroke();
      ctx.lineCap = 'butt';
    } else if (mark.kind === 'paused') {
      ctx.fillStyle = THEME.ink;
      ctx.fillRect(cx - 4 * k, cy - 4.5 * k, 2.8 * k, 9 * k);
      ctx.fillRect(cx + 1.2 * k, cy - 4.5 * k, 2.8 * k, 9 * k);
    } else if (mark.good) {
      drawGoodIcon(ctx, mark.good, cx, cy - (mark.kind === 'outputFull' ? 1.5 * k : 0), 14 * k);
      if (mark.kind === 'depleted') {
        // SL-055: the field is worked out – the good is struck through.
        ctx.strokeStyle = THEME.ink; ctx.lineWidth = 2 * k; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 5.5 * k, cy + 5.5 * k); ctx.lineTo(cx + 5.5 * k, cy - 5.5 * k); ctx.stroke();
        ctx.lineCap = 'butt';
      }
      if (mark.kind === 'outputFull') {
        // Full bar under the icon: the store is full, the network does not pick up.
        ctx.fillStyle = THEME.brass;
        ctx.fillRect(cx - 5.5 * k, cy + 5.4 * k, 11 * k, 2 * k);
      }
    }
  }

  /** Warning sign, 16 world px wide at k = 1 (k scales it, centre of the sign stays at x, y + 1). */
  function warnIcon(x, y, color, k = 1) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + 1 - 7 * k); ctx.lineTo(x + 8 * k, y + 1 + 7 * k); ctx.lineTo(x - 8 * k, y + 1 + 7 * k);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = THEME.outline; ctx.lineWidth = 1.5 * k; ctx.stroke();
    ctx.fillStyle = THEME.ink;
    ctx.fillRect(x - k, y + 1 - 2 * k, 2 * k, 5 * k);
    ctx.fillRect(x - k, y + 1 + 4 * k, 2 * k, 2 * k);
  }

  /**
   * Tower ammo gauge (Art 2026-11-30): never smaller on screen than CONFIG.anim.ammoGauge, so a hungry
   * tower is visible at the overview zoom. Bar with a dark outline at the bottom, warning sign top right.
   * Art 2026-12-03 (Clean-Pass): an empty tower has exactly one red sign – the red badge (no extra ring).
   */
  function ammoGauge(x, y, s, frac, color, low, empty, lit = 0, since = 0) {
    const G = CONFIG.anim.ammoGauge;
    const z = zoomNow;
    // Art 2026-12-01: the sign is a badge on the top right corner, drawn after all buildings (ART N2 picks its form).
    if (low) badges.push(x + s, y, empty ? 1 : 0, warnBadgeSize(s, z, G), since, s);
    if (!gaugeShown(lodNow, frac)) return; // ART N: Mittel only low gauges, Fern none
    const w = Math.min(s + 4, Math.max(s - 12, G.barW / z));
    const h = Math.min(s * 0.2, Math.max(5, G.barH / z));
    const bx = x + (s - w) / 2;
    const by = y + s - h - 2;
    ctx.fillStyle = THEME.gaugeTrack;
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(bx, by, w * Math.max(0, Math.min(1, frac)), h);
    if (lit > 0) { // ART F4: a delivery lights the new tip of the bar
      const tw = Math.max(3 / z, w * 0.12);
      ctx.globalAlpha = lit;
      ctx.fillStyle = THEME.fx.bolt;
      ctx.fillRect(bx + Math.max(0, w * Math.min(1, frac) - tw), by - h * 0.25, tw, h * 1.5);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = THEME.gaugeRim;
    ctx.lineWidth = Math.max(1.5, 1.5 / z);
    ctx.strokeRect(bx, by, w, h);
  }

  /**
   * Warning badges of hungry towers, on top of every building (flat list, stride BADGE). ART N2: on Mittel and Fern
   * one triangle per group of hungry towers (the longest empty one), other empty towers a red dot, low ones nothing.
   */
  function drawBadges() {
    const n = badges.length / BADGE;
    const T = CONFIG.world.tile;
    const L = CONFIG.lod;
    for (let i = 0; i < n; i++) {
      const o = i * BADGE;
      warnX[i] = (badges[o] - badges[o + 5] / 2) / T;
      warnY[i] = (badges[o + 1] + badges[o + 5] / 2) / T;
      warnE[i] = badges[o + 2];
      warnS[i] = badges[o + 4];
    }
    warnSigns(lodNow, warnX, warnY, warnE, warnS, n, warnSign);
    for (let i = 0; i < n; i++) {
      const o = i * BADGE;
      if (warnSign[i] === SIGN.tri) {
        const w = lodNow === 'near' ? badges[o + 3] : Math.min(badges[o + 3], L.tri * T);
        const k = w / 16;
        warnIcon(badges[o], badges[o + 1] - k, badges[o + 2] && waveNow ? THEME.danger : THEME.warn, k);
      } else if (warnSign[i] === SIGN.dot) {
        const r = Math.max((L.dot * T) / 2, L.dotPx / 2 / zoomNow);
        ctx.beginPath();
        ctx.arc(badges[o], badges[o + 1], r, 0, TAU);
        ctx.fillStyle = waveNow ? THEME.danger : THEME.warn;
        ctx.fill();
        ctx.strokeStyle = THEME.outline;
        ctx.lineWidth = 1 / zoomNow;
        ctx.stroke();
      }
    }
    badges.length = 0;
  }

  /** ART F1: soft smoke puff in the biome's smoke colour (never a hard disc). */
  function puff(x, y, r, a) {
    softPuff(ctx, x, y, r * 1.4, a, smokeCol);
  }

  function drawNetwork(state, net, view, T, vr, map) {
    ctx.fillStyle = THEME.netFill;
    for (let r = vr.r0; r <= vr.r1; r++) {
      for (let c = vr.c0; c <= vr.c1; c++) {
        if (map.terrainAt(c, r) !== TERRAIN.path && net.covered(c, r)) ctx.fillRect(c * T, r * T, T, T);
      }
    }
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    for (const d of net.depots) {
      const c = centerOf(d);
      ctx.strokeStyle = view.valid ? THEME.netRing : THEME.load[depotLoadLevel(d)];
      ctx.beginPath();
      ctx.arc(c.x * T, c.y * T, netRadius(state, d) * T, 0, TAU);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    drawLinks(state, net, T, view.now ?? 0);
    if (!view.valid) {
      for (const d of net.depots) {
        const s = def(d.type).size * T;
        const load = Math.min(1, d.load);
        ctx.fillStyle = THEME.load[depotLoadLevel(d)];
        ctx.beginPath();
        ctx.roundRect(d.col * T + 4, d.row * T - 12, s - 8, 8, 4);
        ctx.fill();
        ctx.fillStyle = THEME.shade;
        ctx.fillRect(d.col * T + 6 + (s - 12) * load, d.row * T - 10, (s - 12) * (1 - load), 4);
      }
    }
    if (view.valid) {
      for (let r = vr.r0; r <= vr.r1; r++) {
        for (let c = vr.c0; c <= vr.c1; c++) {
          if (!view.valid[r * map.cols + c]) continue;
          ctx.fillStyle = THEME.valid;
          ctx.fillRect(c * T + 3, r * T + 3, T - 6, T - 6);
          ctx.strokeStyle = THEME.validEdge;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(c * T + 3, r * T + 3, T - 6, T - 6);
        }
      }
    }
  }

  /**
   * SL-050 (Gesellschafter 03.12.): the links between depots – which ways carry goods right now (brass, moving dashes),
   * which are idle (quiet) and which the player locked (grey, dashed). The tap chips follow in drawLinkChips.
   */
  function drawLinks(state, net, T, now) {
    const px = 1 / zoomNow;
    for (const l of net.links) {
      const a = centerOf(l.a);
      const b = centerOf(l.b);
      const flow = !l.locked && linkFlowing(state, l.key);
      ctx.strokeStyle = l.locked ? THEME.linkLocked : flow ? THEME.linkFlow : THEME.link;
      ctx.lineWidth = (flow ? 3 : 2) * px;
      ctx.setLineDash(l.locked ? [6 * px, 6 * px] : flow ? [10 * px, 8 * px] : []);
      ctx.lineDashOffset = flow ? -(now * 24 * px) % (18 * px) : 0;
      ctx.beginPath(); ctx.moveTo(a.x * T, a.y * T); ctx.lineTo(b.x * T, b.y * T); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }

  /** SL-050: tap chip in the middle of every link, above the buildings (network view, not while building). */
  function drawLinkChips(net, T) {
    const px = 1 / zoomNow;
    for (const l of net.links) {
      const m = linkMid(l);
      const r = (l.locked ? 11 : 7) * px;
      ctx.fillStyle = THEME.panelSolid;
      ctx.strokeStyle = l.locked ? THEME.linkLocked : THEME.brass;
      ctx.lineWidth = 1.5 * px;
      ctx.beginPath(); ctx.arc(m.x * T, m.y * T, r, 0, TAU); ctx.fill(); ctx.stroke();
      if (l.locked) lockGlyph(m.x * T, m.y * T, 10 * px, THEME.steam);
    }
  }

  /** SL-050: a small padlock (body + shackle), s = height in canvas px. */
  function lockGlyph(cx, cy, s, color) {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.16;
    ctx.beginPath(); ctx.arc(cx, cy - s * 0.12, s * 0.24, Math.PI, 0); ctx.stroke();
    ctx.fillRect(cx - s * 0.36, cy - s * 0.1, s * 0.72, s * 0.52);
  }

  /** ART B3.5: the flak points at the nearest flyer in its range, otherwise its barrels rest to the top left. */
  function flakAim(state, b) {
    const c = centerOf(b);
    const R = towerRange(state, b);
    let best = R * R;
    let aim = CONFIG.anim.fx.air.rest;
    for (const e of state.enemies) {
      if (e.hp <= 0 || !CONFIG.enemies[e.type].air) continue;
      const d = (e.x - c.x) ** 2 + (e.y - c.y) ** 2;
      if (d <= best) { best = d; aim = Math.atan2(e.y - airLift(e.type) - c.y, e.x - c.x); } // at the drawn body
    }
    return aim;
  }

  /**
   * ART B3.5 / F2: 1 right after the tower fired (its shot count rose), falling to 0 within `dur` s (flak recoil,
   * crossbow snap, flamer jet). Towers without a shot move (dur undefined) stay 0.
   */
  function kickOf(b, now, dur) {
    if (!dur) return 0;
    const k = kicks.get(b.id);
    if (!k || k.shots !== b.shots) { kicks.set(b.id, { shots: b.shots, at: k ? now : -1e9 }); return k ? 1 : 0; }
    return Math.max(0, 1 - (now - k.at) / dur);
  }

  function towerAim(b, dt, target = b.aim) {
    let shown = shownAim.get(b.id);
    if (shown === undefined) shown = target;
    let diff = target - shown;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const maxStep = A.turnSpeed * dt;
    shown += Math.max(-maxStep, Math.min(maxStep, diff));
    shownAim.set(b.id, shown);
    return shown;
  }

  /** SL-020: warm glow under the HQ and a slow pulse out to its network radius ("the network grows from here"). */
  function drawHqAura(state, b, x, y, s, T, now) {
    const cx = x + s / 2;
    const cy = y + s / 2;
    const g = ctx.createRadialGradient(cx, cy, s * 0.3, cx, cy, s * 1.1);
    g.addColorStop(0, THEME.hqGlow);
    g.addColorStop(1, THEME.hqGlowEnd);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, s * 1.1, 0, TAU); ctx.fill();
    const H = CONFIG.anim.hqPulse;
    const p = (now % H.period) / H.period;
    const r = s * 0.6 + (netRadius(state, b) * T - s * 0.6) * easeOut(p);
    ctx.globalAlpha = H.alpha * (1 - p);
    ctx.strokeStyle = THEME.brass;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /**
   * Field signs (CEO 2026-12-01): one round chip with the good's icon on every free resource field, so the
   * start shows what lies where. Faded while the extractor needs research. With an extractor tool picked,
   * matching fields pulse gold and the others fade (where can I build this?).
   */
  function drawFieldSigns(state, map, T, now, tool) {
    const F = CONFIG.fieldSign;
    const want = tool && def(tool)?.terrain;
    const d = Math.min(F.maxPx / zoomNow, Math.max(F.world * T, F.px / zoomNow));
    const r = d / 2;
    const k = d / 32;
    for (const f of mapFields(map)) {
      const st = fieldSignState(state, map, f);
      // Feel: a field that research opens right now pops once with gold rings (not on load: seen is reset).
      if (signSeen.get(f) === 'locked' && st === 'open') signOpened.set(f, now);
      signSeen.set(f, st);
      if (st === 'hidden') continue;
      const cx = (f.col + 0.5) * T;
      const cy = (f.row + 0.5) * T;
      const hit = want && want === f.kind;
      const quiet = !hit && st === 'open' && fieldSignQuiet(state, f);
      ctx.globalAlpha = want && !hit ? F.otherAlpha : st === 'locked' ? F.lockedAlpha : quiet ? F.quietAlpha : 1;
      if (hit) {
        const p = 0.5 + 0.5 * Math.sin((now / F.pulse) * TAU);
        ctx.fillStyle = THEME.gold;
        ctx.globalAlpha = 0.16 + 0.2 * p;
        ctx.beginPath(); ctx.arc(cx, cy, r * (1.3 + 0.15 * p), 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
      const age = signOpened.has(f) ? now - signOpened.get(f) : Infinity;
      const fresh = age < F.unlockSeconds;
      let rr = quiet ? r * F.quietScale : r;
      if (fresh) {
        const p = age / F.unlockSeconds;
        rr = r * (1 + F.pop * Math.sin(Math.PI * Math.min(1, p * 2)));
        ctx.strokeStyle = THEME.gold;
        ctx.lineWidth = 2.5 * k;
        for (let i = 0; i < F.rings; i++) {
          const q = p * F.rings - i;
          if (q <= 0 || q >= 1) continue;
          ctx.globalAlpha = 1 - q;
          ctx.beginPath(); ctx.arc(cx, cy, r * (1 + (F.reach - 1) * q), 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (age !== Infinity) signOpened.delete(f);
      ctx.fillStyle = THEME.panel;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.fill();
      ctx.strokeStyle = hit || fresh ? THEME.gold : THEME.brassDark; // one quiet brass rim: wood and coal colours vanish on dark ground
      ctx.lineWidth = (hit ? 2.5 : 1.8) * k;
      if (!quiet) ctx.stroke(); // a known good: no rim, the icon alone marks the field
      drawGoodIcon(ctx, f.good, cx, cy, rr * 2 * 0.62);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * SL-055 map 8 (finite fields): every field with a reserve carries a small label with the units left and a bar
   * (left / start). A worked-out field turns grey, its label says 0. Screen size stays readable at any zoom.
   */
  function drawReserves(state, map, T) {
    const R = CONFIG.reserves.look;
    const fs = Math.min(R.maxPx / zoomNow, Math.max(R.world * T, R.px / zoomNow));
    ctx.font = `800 ${fs}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const x of fieldsLeft(state)) {
      const f = x.field;
      if (x.left <= 0) {
        ctx.fillStyle = THEME.reserveSpent;
        for (const j of f.tiles) ctx.fillRect((j % map.cols) * T, Math.floor(j / map.cols) * T, T, T);
      }
      const label = String(Math.ceil(x.left));
      const w = Math.max(fs * 2.2, ctx.measureText(label).width + fs);
      const h = fs * 1.35;
      const cx = (f.col + 0.5) * T;
      const cy = (f.row + 0.5) * T + Math.max(CONFIG.fieldSign.world * T, CONFIG.fieldSign.px / zoomNow) / 2 + h * 0.6;
      ctx.fillStyle = THEME.panel;
      ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      const share = x.max > 0 ? x.left / x.max : 0;
      ctx.fillStyle = share <= R.lowShare ? THEME.warn : THEME.brass;
      ctx.fillRect(cx - w / 2, cy + h / 2 - fs * 0.18, w * share, fs * 0.18);
      ctx.fillStyle = x.left <= 0 ? THEME.muted : THEME.text;
      ctx.fillText(label, cx, cy - fs * 0.05);
    }
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
  }

  /**
   * ART P2 „Abriss“: a demolished piece lifts 0.25 tiles and fades, its link goes out from the piece back to the depot,
   * then the dust ring of P1.3 (only above minZoom).
   */
  function drawSinking(state, T, now, time) {
    const D = A.fx.demolish;
    const dust = A.build.dust;
    for (let i = sinking.length - 1; i >= 0; i--) {
      const k = sinking[i];
      const f = (now - k.t0) / D.life;
      if (f < 0 || f >= 1 + dust.life / D.life) { sinking.splice(i, 1); continue; }
      const s = def(k.b.type).size * T;
      const x = k.b.col * T;
      const y = k.b.row * T;
      if (f >= 1) {
        if (zoomNow >= A.build.minZoom) drawDust(ctx, x, y, s, T, (f - 1) * D.life / dust.life, smokeCol);
        continue;
      }
      const home = k.home !== undefined ? state.buildings.find((h) => h.id === k.home) : null;
      if (home) {
        const a = centerOf(home);
        drawUnlink(ctx, a.x * T, a.y * T, x + s / 2, y + s / 2, f, zoomNow);
      }
      ctx.save();
      ctx.globalAlpha = 1 - f;
      ctx.translate(0, -D.rise * T * easeOut(f));
      setNodeLook({ on: false, glowA: 0, level: k.b.level ?? 1 }); // ART I3: a demolished depot goes dark
      drawBuildingShape(ctx, k.b.type, x, y, s, k.b, time, null);
      ctx.restore();
    }
  }

  /**
   * ART P1: note a building that was just set down – its dust ring (only the last `dustLast` of a quick row of builds)
   * and, for a tower, the angle to the nearest path tile (it looks there once after it lands).
   */
  function noteSettle(state, b, now) {
    const D = A.build.dust;
    let quick = 0;
    for (let i = settling.length - 1; i >= 0; i--) {
      if (now - settling[i].t0 > D.dustGap) break;
      quick++;
      if (quick >= D.dustLast) settling[i].dust = false;
    }
    settling.push({ b, t0: now, dust: true });
    if (!def(b.type).tower) return;
    const map = getMap(state.mapId);
    const c = centerOf(b);
    const R = A.build.detail.path;
    let best = Infinity;
    for (let r = Math.floor(c.y - R); r <= c.y + R; r++) {
      for (let col = Math.floor(c.x - R); col <= c.x + R; col++) {
        if (col < 0 || r < 0 || col >= map.cols || r >= map.rows || map.terrainAt(col, r) !== TERRAIN.path) continue;
        const dd = (col + 0.5 - c.x) ** 2 + (r + 0.5 - c.y) ** 2;
        if (dd < best) { best = dd; pathAim.set(b.id, Math.atan2(r + 0.5 - c.y, col + 0.5 - c.x)); }
      }
    }
  }

  /** ART P1.3/P1.4: dust ring when a piece lands, light dot along the link from its home depot (over the buildings). */
  function drawSettling(net, T, now) {
    for (let i = settling.length - 1; i >= 0; i--) {
      const k = settling[i];
      const age = now - k.t0;
      if (age >= A.build.total || age < 0 || !seenB.has(k.b.id)) {
        settling.splice(i, 1);
        continue;
      }
      const pose = buildPose(age);
      const b = k.b;
      const s = def(b.type).size * T;
      if (pose.dust != null && k.dust && zoomNow >= A.build.minZoom) drawDust(ctx, b.col * T, b.row * T, s, T, pose.dust, smokeCol);
      if (pose.link == null) continue;
      const home = linkHome(net, b);
      if (!home) continue;
      const a = centerOf(home);
      const c = centerOf(b);
      drawLink(ctx, a.x * T, a.y * T, c.x * T, c.y * T, T, pose.link, Math.hypot(c.x - a.x, c.y - a.y), zoomNow);
    }
  }

  /** The node a new building gets its goods from: its home depot, for a depot or HQ the first linked node. */
  function linkHome(net, b) {
    const id = net.homeOf.get(b.id);
    if (id !== undefined && id !== b.id) return net.depotById.get(id) ?? null;
    for (const l of net.links) {
      if (l.a.id === b.id) return l.b;
      if (l.b.id === b.id) return l.a;
    }
    return null;
  }

  /**
   * Leistung (CEO 06.12., Endlos W18): terrain and net light (layer 3: glow, pools, cool tone, grid, dusk – up to 7
   * full-screen layers) as one cached bitmap at the terrain scale. It is built when the light has looked the same for
   * two frames and drawn with one drawImage; while something changes (lamp grows in, shift glides, zoom bucket) the
   * layers are drawn directly as before.
   */
  let lit = null;
  let litKey = '';
  let litPrev = '';
  /** SL-028 + ART R1.1: the loud part of the path chevrons over the quiet ones of the cache (loud 0 = the road is still). */
  let arrowPath = null;
  let arrowKey = '';
  function drawPathArrows(map, T, loud) {
    if (!(loud > 0)) return;
    const key = `${terrainMapId}|${T}`;
    if (key !== arrowKey) { arrowPath = new Path2D(); chevrons(arrowPath, map, T); arrowKey = key; }
    ctx.save();
    ctx.globalAlpha = loud;
    ctx.strokeStyle = THEME.pathArrow.loud;
    ctx.lineWidth = T * THEME.pathArrow.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(arrowPath);
    ctx.restore();
  }

  function drawLitTerrain(state, map, T, scale, now, netView, tool, shift) {
    const W = map.cols * T;
    const H = map.rows * T;
    const src = terrain[scale];
    if (!src) return;
    const sk = CONFIG.perf.litTerrain ? netLight.steadyKey(state, now) : null;
    const key = sk === null ? '' : `${sk}|${terrainMap}|${scale}|${netView}|${tool}|${shift ? `${shift.light}|${shift.dusk}` : ''}`;
    const steady = key !== '' && key === litPrev;
    litPrev = key;
    if (steady && litKey !== key) {
      lit ??= document.createElement('canvas'); // one canvas: a new size replaces its pixels at once (Safari, canvasmem.js)
      if (lit.width !== src.width || lit.height !== src.height) { lit.width = src.width; lit.height = src.height; }
      const g = lit.getContext('2d');
      if (g) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
        g.clearRect(0, 0, lit.width, lit.height);
        g.drawImage(src, 0, 0);
        g.setTransform(scale, 0, 0, scale, 0, 0);
        netLight.draw(g, state, T, now, netView, tool, shift);
        // the light stays on the terrain's own shape (blend modes over transparent pixels would paint the board)
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(src, 0, 0);
        g.globalCompositeOperation = 'source-over';
        litKey = key;
      }
    }
    if (steady && litKey === key) {
      ctx.drawImage(lit, 0, 0, W, H);
      return;
    }
    ctx.drawImage(src, 0, 0, W, H);
    netLight.draw(ctx, state, T, now, netView, tool, shift);
  }

  /** Leistung: the visible world rectangle of this frame (set in draw()), for culling buildings. */
  const cull = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };

  function drawBuildings(state, view, T, time, now, dt) {
    badges.length = 0;
    waveNow = state.phase === 'wave';
    frameNo++;
    drawSinking(state, T, now, time);
    const net = getNetwork(state);
    noteFactoryStates(state, now); // ART K1: Vorrang switches, also of factories outside the view
    const notch = armsNotches(state); // ART S1: Zeughaus notches on the towers it reaches
    for (const b of state.buildings) {
      const d = def(b.type);
      const s = d.size * T;
      const x = b.col * T;
      const y = b.row * T;
      let seen = seenB.get(b.id);
      if (!seen) { seen = { b, f: 0 }; seenB.set(b.id, seen); }
      seen.b = b; seen.f = frameNo; seen.home = net.homeOf.get(b.id); // ART P2: the link goes out with a demolition

      // ART P1 „Aufsetzen“: a new piece comes down over its spot (buildfx.js); dust and link light after the loop.
      if (!appeared.has(b.id)) { appeared.set(b.id, now); noteSettle(state, b, now); }
      const age = now - appeared.get(b.id);
      const up = d.tower ? upgradeAnim(b, now) : null;
      const pose = up ? null : buildPose(age);
      // P1.5: one look at the path after it lands; R1 „Gewehr ab“: between waves every tower rests towards the path
      // (flak keeps watching the sky).
      const swing = !waveNow && (pose ? pose.detail != null : b.type !== 'flak') ? pathAim.get(b.id) : undefined;
      let aim = d.tower ? towerAim(b, dt, swing ?? (b.type === 'flak' ? flakAim(state, b) : b.aim)) : null;
      const spin = A.fx.upgrade.spin;
      if (up && !waveNow && up.p * A.upgradeSeconds < spin) aim += TAU * easeInOut(up.p * A.upgradeSeconds / spin); // ART P2
      setTowerKick(d.tower ? kickOf(b, now, KICK_TIME[b.type] * kickSize) : 0);
      const ring = isRingNode(b.type);
      if (ring) {
        // ART I3: a carrier left or passed the depot in the last step (b.sent) – its lamp glows brighter for a moment
        if (b.sent > 0) depotFlares.set(b.id, now);
        setNodeLook(nodeLook(b, d.depot ? net.depotById.has(b.id) : net.online(b), now, depotFlares.get(b.id), shiftNow));
      }
      // Leistung (Endlos W18): a building outside the view (margin for glow, chips and badges) is not drawn; only its
      // ammo is noted, so no old ammo flash shows when it comes into view. The selected building always draws.
      const m = T * CULL_MARGIN;
      if (b.id !== view.selectedId && b.type !== 'hq'
        && (x + s + m < cull.x0 || x - m > cull.x1 || y + s + m < cull.y0 || y - m > cull.y1)) {
        if (d.tower) lastAmmo.set(b.id, b.input[towerStats(b).ammo]);
        continue;
      }
      // SL-020: soft ground shadow (round for towers and ring nodes), the HQ also gets a warm glow.
      // ART P1.2: while a piece comes down its shadow stays on the ground, offset ×2 → ×1 and opacity ×0.5 → ×1.
      ctx.globalAlpha = pose ? pose.shadowA : 1;
      ctx.fillStyle = THEME.shadow;
      ctx.beginPath();
      let so; // shadow offset (× s) from the body
      if (ring) {
        const N = THEME.role.node;
        so = [N.shadowOff, N.shadowOff];
        ctx.arc(x + s * (0.5 + N.shadowOff * (pose?.shadowOff ?? 1)), y + s * (0.5 + N.shadowOff * (pose?.shadowOff ?? 1)), s * N.shadowR, 0, TAU);
      } else {
        const P = THEME.role.raw;
        so = d.tower ? [0.05, 0.1] : rawKind(b.type) ? [P.shadowOff, P.shadowOff] : [0.06, 0.1];
        const ox = pose ? so[0] * (pose.shadowOff - 1) * s : 0;
        const oy = pose ? so[1] * (pose.shadowOff - 1) * s : 0;
        if (d.tower) ctx.ellipse(x + ox + s * 0.55, y + oy + s * 0.6, s * 0.42, s * 0.38, 0, 0, TAU);
        else if (rawKind(b.type)) { // ART I1: a flat plate casts a low shadow (0.04)
          ctx.roundRect(x + ox + s * ((1 - P.plate) / 2 + P.shadowOff), y + oy + s * ((1 - P.plate) / 2 + P.shadowOff), s * P.plate, s * P.plate, s * P.radius);
        }
        else ctx.roundRect(x + ox + s * 0.1, y + oy + s * 0.14, s * 0.92, s * 0.92, THEME.radius * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
      if (pose?.corners && zoomNow >= A.build.minZoom) drawCorners(ctx, x, y, s, T, pose.corners, zoomNow);
      if (b.type === 'hq') drawHqAura(state, b, x, y, s, T, now);
      if (d.tower && b.ups && Math.max(b.ups[0], b.ups[1]) >= 4) masterGlow(b, x + s / 2, y + s / 2, s);
      if (pose) {
        if (pose.alpha <= 0) continue; // the corners mark the spot, the piece is still above the board
        ctx.save();
        ctx.globalAlpha = pose.alpha;
        ctx.translate(x + s / 2, y + s + pose.dy * T);
        ctx.scale(pose.scale, pose.scale);
        ctx.translate(-(x + s / 2), -(y + s));
        drawBuildingShape(ctx, b.type, x, y, s, b, time, aim);
        ctx.restore();
      } else {
        stampsOn(true);
        drawBuildingShape(ctx, b.type, x, y, s, b, time, aim);
        stampsOn(false);
      }
      if (d.tower) drawChainDot(ctx, x + s / 2, y + s / 2, s, CHAIN_OF_TOWER[b.type]); // ART I2: chain dot on the socket
      if (b.type === 'depot') drawDepotStore(ctx, b, x, y, s, zoomNow);
      if (notch.n && d.tower && zoomNow >= THEME.branch.detailZoom && !notch.skip.includes(b.type) && net.online(b)) drawArmsNotch(ctx, x, y, s, notch.n);
      if (b.branch != null) { // ART S1/S2: the way shows on the piece; the Leitstelle beam turns while carriers run
        if (b.type === 'hq' && b.branch === 0 && time !== beamTime && (b.load ?? 0) > THEME.branch.mast.busy) beamAngle += dt * TAU / THEME.branch.mast.turn;
        if (b.type === 'hq') beamTime = time;
        drawBranch(ctx, b, x, y, s, zoomNow, socketLamp, beamAngle);
        const bu = branchUp(b, now); // ART S3 „Wahl getroffen“: the new part lands like P2 (drop, ring pulse, sparks)
        if (bu) upgradeBurst(x + s / 2, y + s / 2, s, bu, T);
      }
      if (up) upgradeBurst(x + s / 2, y + s / 2, s, up, T);
      if (pose?.detail != null && d.recipe && !d.tower) { // ART P1.5: the first smoke cloud of a new factory
        const p = pose.detail;
        puff(x + s * 0.65, y + s * (0.35 - p * 0.5), s * (0.1 + p * 0.12), 0.5 * (1 - p));
      }

      if (b.type === 'hq') {
        // chimney smoke (always: the HQ is the heart of the network) and a name plate
        for (let i = 0; i < 2; i++) {
          const ph = (time * 0.32 + i * 0.5) % 1;
          puff(x + s * (0.25 + i * 0.47) + ph * s * 0.12, y - ph * s * 0.38, s * (0.06 + ph * 0.09), 0.4 * (1 - ph));
        }
        // CEO 03.12. („HQ-Ausbau sichtbar“): the plate names the stage too („HQ II“), so the player sees on the
        // map that the HQ grows like a depot.
        // The Vorposten keeps its short plate „V“ (a numeral next to it would read as a number).
        const plate = b.outpost ? CONFIG.buildings.hq.outpost.plate : `HQ ${ROMAN_TIER[b.level ?? 1] ?? ''}`.trim();
        const pw = s * (0.12 + 0.075 * plate.length);
        ctx.fillStyle = THEME.panel;
        ctx.beginPath(); ctx.roundRect(x + (s - pw) / 2, y + s * 0.86, pw, s * 0.2, 5); ctx.fill();
        ctx.strokeStyle = THEME.brass; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = THEME.gold;
        ctx.font = `700 ${Math.round(s * 0.14)}px ${THEME.font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(plate, x + s / 2, y + s * 0.965);
        ctx.textBaseline = 'alphabetic';
      }

      // Production steam, every few seconds
      if (b.working) {
        const frost = frostOf(state, b); // ART K2: a frozen hall puffs 2.5× as seldom, its smoke rises slowly
        const ph = ((time * 0.5) / frost + b.id * 0.37) % 1;
        const rise = frost > 1 ? THEME.factory.frost.smokeRise : 1;
        const [sx, sy] = hallKind(b.type) ? HALL_SPOTS.smoke : [0.24, 0.05]; // ART I1: halls smoke from the right chimney
        puff(x + s * sx, y + s * (sy - ph * 0.3 * rise), s * (0.08 + ph * 0.08), 0.45 * (1 - ph));
      }

      if (d.tower) {
        const ts = towerStats(b);
        const cap = capOf(state, b, ts.ammo);
        const ammo = b.input[ts.ammo];
        const frac = ammo / cap;
        // QA 2026-12-01: ammo on the way in the build phase: plain bar, no ⚠, no red ring.
        const calm = ammoComing(state, b);
        const empty = !calm && ammo < ts.ammoPerShot;
        const low = !calm && frac < CONFIG.logistics.lowAmmoAt;
        const tone = warnTone(empty, low, state.phase); // U7: red only while it costs lives (in a wave)
        const color = tone ? THEME[tone] : THEME.goods[ts.ammo];
        if (!empty) emptySince.delete(b.id);
        else if (!emptySince.has(b.id)) emptySince.set(b.id, now);
        const was = lastAmmo.get(b.id);
        if (was !== undefined && ammo > was) ammoLit.set(b.id, now);
        lastAmmo.set(b.id, ammo);
        const litAge = now - (ammoLit.get(b.id) ?? -1e9);
        ammoGauge(x, y, s, frac, color, low, empty, litAge < A.fx.ammoFlash ? 1 - litAge / A.fx.ammoFlash : 0, emptySince.get(b.id) ?? now);
        if (b.prio) {
          ctx.fillStyle = THEME.gold;
          ctx.font = `700 ${Math.round(s * 0.3)}px ${THEME.font}`;
          ctx.textAlign = 'center';
          ctx.fillText('★', x + 9, y + s * 0.3);
        }
      } else if (d.service) {
        bar(x + 6, y + s - 7, s - 12, 4, b.input.iron / d.inCap.iron, THEME.goods.iron);
      } else if (d.lab) {
        const g = b.input.iron >= 1 ? 'iron' : 'bolts';
        bar(x + 6, y + s - 7, s - 12, 4, b.input[g] / capOf(state, b, g), THEME.goods[g]);
      } else if (d.recipe) {
        let out = 0;
        for (const g in b.output) out += b.output[g];
        // Art 2026-12-02: „Lager voll“ needs no action – the store bar turns brass instead of a chip.
        // ART I1: on a raw plate the stock bar sits above the chain band (the band stays visible)
        const P = THEME.role.raw;
        const by = rawKind(b.type) ? y + s * ((1 + P.plate) / 2 - P.band) - 6 : y + s - 7;
        bar(x + 6, by, s - 12, 4, out / d.outCap, b.status === 'outputFull' ? THEME.brass : THEME.steam);
      }

      // ART K1/K2 (Werk-Vorrang, Frost): badge and frame of a factory with Vorrang, rime on a frozen hall.
      if (!d.tower) {
        drawFrost(ctx, state, b, x, y, s);
        drawPrioState(ctx, b, x, y, s, T, zoomNow, now);
      }

      const mark = statusMark(b);
      if (mark && chipShown(mark, view.showNet)) statusChip(x, y, s, mark, now, d.tower ? 'left' : 'right');

      if (view.selectedId === b.id) {
        ctx.strokeStyle = THEME.gold;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, THEME.radius); ctx.stroke();
        const c = centerOf(b);
        if (d.tower) {
          const ts = towerStats(b);
          ctx.fillStyle = THEME.range;
          ctx.strokeStyle = THEME.rangeEdge;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(c.x * T, c.y * T, towerRange(state, b, ts) * T, 0, TAU); ctx.fill(); ctx.stroke();
          if (ts.minRange) {
            ctx.fillStyle = THEME.minRange;
            ctx.strokeStyle = THEME.minRangeEdge;
            ctx.setLineDash([6, 5]);
            ctx.beginPath(); ctx.arc(c.x * T, c.y * T, ts.minRange * T, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        if (d.support) {
          ctx.strokeStyle = d.service ? THEME.service : THEME.signal;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 6]);
          ctx.beginPath(); ctx.arc(c.x * T, c.y * T, d.support.radius * T, 0, TAU); ctx.stroke();
          ctx.setLineDash([]);
        }
        if (d.service) {
          // SL-014: a line and a ring to every tower this hall maintains.
          ctx.strokeStyle = THEME.service;
          ctx.lineWidth = 2;
          for (const t of servedTowers(state, b)) {
            const tc = centerOf(t);
            ctx.beginPath(); ctx.moveTo(c.x * T, c.y * T); ctx.lineTo(tc.x * T, tc.y * T); ctx.stroke();
            ctx.beginPath(); ctx.arc(tc.x * T, tc.y * T, T * 0.48, 0, TAU); ctx.stroke();
          }
        }
        if (d.depot) {
          ctx.strokeStyle = THEME.netRing;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(c.x * T, c.y * T, netRadius(state, b) * T, 0, TAU); ctx.stroke();
        }
      }
    }
    drawSettling(net, T, now);
    // ART P2 „Abriss“: a building gone since the last frame lifts and fades, then a dust ring (drawSinking).
    if (seenB.size > state.buildings.length) {
      for (const [id, k] of seenB) {
        if (k.f === frameNo) continue;
        seenB.delete(id);
        depotFlares.delete(id);
        lastAmmo.delete(id);
        ammoLit.delete(id);
        if (sinking.length < 6) sinking.push({ b: k.b, t0: now, home: k.home });
      }
    }
    drawPrioRide(ctx, T, now); // ART K1: the light dot of the last Vorrang switch
    drawBadges();
  }

  /**
   * Kettenplan mit einem Tipp (sim/chainplan.js): the buildings the chosen tower still misses, as pale ghosts with a
   * dashed brass frame and their build order; a planned depot shows its network ring.
   */
  function drawPlan(state, steps, T, time, now) {
    if (!steps?.length) return;
    const pulse = 0.5 + 0.5 * Math.sin(now * 3);
    ctx.save();
    ctx.font = `800 ${Math.round(T * 0.3)}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    steps.forEach((st, i) => {
      const s = def(st.type).size * T;
      const x = st.col * T;
      const y = st.row * T;
      if (st.type === 'depot') {
        ctx.strokeStyle = THEME.netRing;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, netRadius(state, { type: 'depot' }) * T, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 0.45 + 0.15 * pulse;
      drawBuildingShape(ctx, st.type, x, y, s, null, time, null);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = THEME.gold;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, THEME.radius); ctx.stroke();
      ctx.setLineDash([]);
      const bx = x + s - T * 0.08;
      const by = y + T * 0.08;
      ctx.fillStyle = THEME.gold;
      ctx.beginPath(); ctx.arc(bx, by, T * 0.22, 0, TAU); ctx.fill();
      ctx.fillStyle = THEME.ink;
      ctx.fillText(String(i + 1), bx, by + 1);
    });
    ctx.restore();
  }

  /** Placement preview at the finger (SL-018): building silhouette, range, minimum range, network radius. */
  function drawGhost(g, T, time) {
    if (!g || g.off) return;
    const cx = g.cx * T;
    const cy = g.cy * T;
    const s = g.size * T;
    ctx.lineWidth = 2;
    if (g.range) {
      ctx.fillStyle = g.ok ? THEME.range : THEME.ghostBad;
      ctx.strokeStyle = g.ok ? THEME.rangeEdge : THEME.ghostBadEdge;
      ctx.beginPath(); ctx.arc(cx, cy, g.range * T, 0, TAU); ctx.fill(); ctx.stroke();
      if (g.minRange) {
        ctx.fillStyle = THEME.minRange;
        ctx.strokeStyle = THEME.minRangeEdge;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(cx, cy, g.minRange * T, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (g.gain) {
      // SL-023: tiles the depot adds (green), buildings that come online (green ring with a tick).
      ctx.fillStyle = THEME.netNew;
      for (const [c, r] of g.gain.tiles) ctx.fillRect(c * T + 2, r * T + 2, T - 4, T - 4);
      ctx.strokeStyle = THEME.ok;
      ctx.lineWidth = 2.5;
      for (const o of g.gain.online) {
        ctx.beginPath(); ctx.arc(o.x * T, o.y * T, T * 0.5, 0, TAU); ctx.stroke();
        badge(o.x * T + T * 0.38, o.y * T - T * 0.38, THEME.ok, 'tick');
      }
    }
    if (g.reach && g.reach.d > 0) {
      // Netz verständlich: the gap of an unlinked depot to the network, dashed red with a dot on the network edge.
      const G = CONFIG.netGap;
      ctx.strokeStyle = THEME.danger;
      ctx.lineWidth = Math.max(T * G.line, 2.5 / zoomNow);
      ctx.setLineDash([T * G.dash, T * G.gap]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(g.reach.x * T, g.reach.y * T); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = THEME.danger;
      ctx.beginPath(); ctx.arc(g.reach.x * T, g.reach.y * T, T * 0.1, 0, TAU); ctx.fill();
    }
    if (g.net) {
      ctx.strokeStyle = g.ok ? THEME.netRing : THEME.ghostBadEdge;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, g.net * T, 0, TAU); ctx.stroke();
    }
    if (g.serves) {
      // SL-014: towers a new Wartungshalle would reach get a ring.
      ctx.strokeStyle = g.ok ? THEME.service : THEME.ghostBadEdge;
      ctx.lineWidth = 2;
      for (const t of g.serves) { ctx.beginPath(); ctx.arc(t.x * T, t.y * T, T * 0.48, 0, TAU); ctx.stroke(); }
    }
    if (g.support) {
      ctx.strokeStyle = g.ok ? (g.service ? THEME.service : THEME.signal) : THEME.ghostBadEdge;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.arc(cx, cy, g.support * T, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    const x = g.col * T;
    const y = g.row * T;
    ctx.globalAlpha = g.ok ? 0.75 : 0.45;
    drawBuildingShape(ctx, g.type, x, y, s, null, time, null);
    ctx.globalAlpha = 1;
    // Frame: brass = you can build here, red with a cross = you cannot (not by colour alone).
    ctx.strokeStyle = g.ok ? THEME.gold : THEME.danger;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, THEME.radius); ctx.stroke();
    if (!g.ok) {
      ctx.beginPath();
      ctx.moveTo(x + s * 0.25, y + s * 0.25); ctx.lineTo(x + s * 0.75, y + s * 0.75);
      ctx.moveTo(x + s * 0.75, y + s * 0.25); ctx.lineTo(x + s * 0.25, y + s * 0.75);
      ctx.stroke();
    }
    if (g.label) labelQ.push({ gap: false, prio: 0, text: g.label, x: cx, y: y - T * 0.35, edge: !g.breaks && ((g.gain && g.gain.count) || g.air > 0 || g.fronts?.length) ? THEME.ok : THEME.warn, size: 0 });
  }

  /** Text on a dark rounded plate (world coordinates, centred at x, bottom at y). */
  function pill(text, x, y, T, edge) {
    ctx.font = `700 ${Math.round(T * 0.27)}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + T * 0.36;
    const h = T * 0.46;
    ctx.fillStyle = THEME.panel;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.fillText(text, x, y - h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  /** SL-023: pulsing markers where a depot extends the network well (while you place a depot). */
  function drawSuggestions(list, T, now, ghost) {
    if (!list || !list.length) return;
    const pulse = 0.5 + 0.5 * Math.sin(now * 3.2);
    list.forEach((sg, i) => {
      const x = sg.col * T;
      const y = sg.row * T;
      const cx = x + T / 2;
      const cy = y + T / 2;
      ctx.fillStyle = THEME.suggestFill;
      ctx.beginPath(); ctx.arc(cx, cy, T * (0.62 + 0.1 * pulse), 0, TAU); ctx.fill();
      ctx.strokeStyle = THEME.suggest;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -now * 12;
      ctx.beginPath(); ctx.arc(cx, cy, T * (0.62 + 0.1 * pulse), 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      // Star with the rank (1 = best).
      ctx.fillStyle = THEME.suggest;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const r = (k % 2 ? 0.11 : 0.25) * T;
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = THEME.outline; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = THEME.ink;
      ctx.font = `800 ${Math.round(T * 0.18)}px ${THEME.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cx, cy + 1);
      ctx.textBaseline = 'alphabetic';
      if (sg.res) drawGoodIcon(ctx, RES_GOOD[sg.res] ?? sg.res, cx + T * 0.42, cy - T * 0.42, T * 0.36);
      if (!ghost || ghost.off || ghost.col !== sg.col || ghost.row !== sg.row) labelQ.push({ gap: false, prio: 2, text: sg.text, x: cx, y: y - T * 0.12, edge: THEME.suggest, size: 0 }); // the preview label wins
    });
  }

  /**
   * QA-Spaß 09.12. (Probe „HQ mit Weiche“) and ART S3: while both ways of the selected HQ/depot stand open, the land the
   * wider way adds (soft shape, brass edge, tower spots; towers it brings online with a tick) and the towers the Zeughaus
   * reaches (gold ring, ghost notch). When the ways close (a choice, deselect) the preview fades out.
   */
  function drawWayGain(view, map, T, now) {
    const P = THEME.branch.preview;
    let g = view.wayGain;
    let a = 1;
    if (g) wayLast = { g, at: now };
    else if (wayLast && now - wayLast.at < P.fade) { g = wayLast.g; a = 1 - (now - wayLast.at) / P.fade; }
    else { wayLast = null; return; }
    wayPreview.draw(ctx, g, map, T, now, a, !!map.day, socketLamp);
    ctx.globalAlpha = a;
    for (const o of g.online) {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = THEME.ok;
      ctx.beginPath(); ctx.arc(o.x * T, o.y * T, T * 0.5, 0, TAU); ctx.stroke();
      badge(o.x * T + T * 0.38, o.y * T - T * 0.38, THEME.ok, 'tick');
    }
    for (const t of g.arms) {
      ctx.globalAlpha = a;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = THEME.gold;
      ctx.beginPath(); ctx.arc(t.x * T, t.y * T, T * 0.56, 0, TAU); ctx.stroke();
      drawArmsNotch(ctx, (t.x - 0.5) * T, (t.y - 0.5) * T, T, 1, a * P.ghostA);
    }
    ctx.globalAlpha = 1;
  }

  /** QA-Spaß 09.12. (Weiche 7/10): free tower spots of the last land stage – brass dot with a slow ring (main.js landSpots). */
  function drawLandSpots(spots, T, now) {
    if (!spots?.length) return;
    const P = THEME.branch.preview;
    const k = (now * P.landPulse) % 1;
    ctx.fillStyle = THEME.brass;
    ctx.strokeStyle = THEME.brass;
    ctx.lineWidth = 2;
    for (const [c, r] of spots) {
      const x = (c + 0.5) * T;
      const y = (r + 0.5) * T;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(x, y, P.spot * T * 0.7, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.6 * (1 - k);
      ctx.beginPath(); ctx.arc(x, y, T * (0.12 + 0.28 * k), 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** SL-023: supply route of the selected tower: moving dashes from the source over the depots, bottleneck in red. */
  function drawSupplyRoute(sr, T, now) {
    if (!sr || sr.pts.length < 4) return;
    const p = sr.pts;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = THEME.shade;
    ctx.lineWidth = T * 0.16;
    ctx.beginPath(); ctx.moveTo(p[0] * T, p[1] * T);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * T, p[i + 1] * T);
    ctx.stroke();
    ctx.strokeStyle = THEME.goods[sr.good] ?? THEME.route;
    ctx.lineWidth = T * 0.08;
    ctx.setLineDash([T * 0.22, T * 0.18]);
    ctx.lineDashOffset = -now * T * 1.2; // flows towards the tower
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.lineCap = 'butt';
    // Source: ring with the good's icon.
    ctx.strokeStyle = THEME.goods[sr.good] ?? THEME.route;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p[0] * T, p[1] * T, T * 0.55, 0, TAU); ctx.stroke();
    drawGoodIcon(ctx, sr.good, p[0] * T, p[1] * T - T * 0.75, T * 0.4);
    if (sr.bottleneck) {
      const c = centerOf(sr.bottleneck);
      const col = THEME.load[sr.level];
      const r = T * (0.6 + 0.08 * Math.sin(now * 6));
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(c.x * T, c.y * T, r, 0, TAU); ctx.stroke();
      warnIcon(c.x * T + T * 0.45, c.y * T - T * 0.5, col);
    }
  }

  // Art 2026-12-02: token centres and merge counts of the carriers (grow once, reused each frame).
  let tokX = new Float32Array(64), tokY = new Float32Array(64), tokN = new Uint16Array(64);
  function drawCarriers(state, T) {
    const n = state.carriers.length;
    if (n > tokX.length) { tokX = new Float32Array(n * 2); tokY = new Float32Array(n * 2); tokN = new Uint16Array(n * 2); }
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const k = state.carriers[i];
      carrierPos(k, tmp);
      tokX[i] = tmp.x * T; tokY[i] = tmp.y * T;
      // short tail behind the dot
      carrierPos(k, tmp2, Math.max(0, k.d - A.carrierTail));
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = THEME.goods[k.good];
      ctx.lineWidth = T * 0.12;
      ctx.beginPath(); ctx.moveTo(tmp2.x * T, tmp2.y * T); ctx.lineTo(tokX[i], tokY[i]); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.lineCap = 'butt';
    // Token with the icon of the good (Info-Pass, Punkt 1): you see what travels where.
    // Tokens on top of each other draw as one with a count (Art 2026-12-02: chips never overlap).
    const size = T * A.carrierToken;
    mergeTokens(tokX, tokY, n, size * A.tokenMerge, tokN);
    for (let i = 0; i < n; i++) {
      const c = tokN[i];
      if (!c) continue;
      ctx.drawImage(goodToken(state.carriers[i].good), tokX[i] - size / 2, tokY[i] - size / 2, size, size);
      if (c > 1) {
        const r = size * 0.26;
        const bx = tokX[i] + size * 0.42;
        const by = tokY[i] - size * 0.42;
        ctx.fillStyle = THEME.brass;
        ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = THEME.outline; ctx.lineWidth = Math.max(1, size * 0.05); ctx.stroke();
        ctx.fillStyle = THEME.ink;
        ctx.font = `800 ${Math.round(r * 1.5)}px ${THEME.font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(c), bx, by + r * 0.08);
        ctx.textBaseline = 'alphabetic';
      }
    }
  }

  /** ART B3.5: which way an air ship flies (bow ahead), from its last drawn position; keeps the last heading. */
  function headingOf(e) {
    const last = shipSeen.get(e.id);
    let dir = last?.dir ?? 1;
    if (last && Math.abs(e.x - last.x) > 1e-3) dir = e.x > last.x ? 1 : -1;
    shipSeen.set(e.id, { x: e.x, dir });
    if (shipSeen.size > 64) shipSeen.clear();
    return dir;
  }

  function drawEnemies(state, T, time) {
    hitIds.clear();
    airIds.clear();
    bossIds.clear();
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (CONFIG.enemies[e.type].air) airIds.add(e.id);
      if (CONFIG.enemies[e.type].boss) bossIds.add(e.id);
    }
    for (const f of state.fx) {
      if ((f.kind === 'shot' || f.kind === 'hit') && f.id !== undefined && f.grade !== 1 && !f.miss) { // ART T: a bounce never flashes
        const age = f.max - f.ttl;
        const dur = f.grade === 3 && bossIds.has(f.id) ? A.hitFlashBoss : A.hitFlash;
        if (age < dur) hitIds.set(f.id, Math.max(hitIds.get(f.id) ?? 0, 1 - age / dur));
      }
    }
    // QA 06.12. (Salzküste W12): armoured enemies (beetles, bosses) lie above the runners, so their armour reads;
    // the etched ring is the last layer over all enemies (the core of the acid probe).
    setEnemyLook({ air: biomeOf(getMap(state.mapId).look).air ?? null });
    drawEnemyPass(state, T, time, false);
    drawEnemyPass(state, T, time, true);
    setEnemyLook({ air: null });
    { // „Säure frisst Panzer“ (CEO-Ja 07.12.)
      for (const e of state.enemies) {
        if (e.hp <= 0 || !(e.corrosion?.remaining > 0) || !CONFIG.enemies[e.type].armor) continue;
        drawEtched(e.x * T, (e.y - airLift(e.type)) * T + Math.sin(time * 14 + e.id) * T * 0.03, CONFIG.enemies[e.type].radius * T, T, time + e.id);
      }
      for (const e of state.enemies) { // QA 06.12.: the tag „−3“ says what the ring means (one font set for all)
        if (e.hp <= 0 || !(e.corrosion?.remaining > 0) || !CONFIG.enemies[e.type].armor) continue;
        etchTag(e.x * T, (e.y - airLift(e.type)) * T + Math.sin(time * 14 + e.id) * T * 0.03, CONFIG.enemies[e.type].radius * T, T);
      }
    }
  }

  /** One pass of drawEnemies: armoured = only enemies with armour (drawn on top), else only the others. */
  function drawEnemyPass(state, T, time, armoured) {
    for (const e of state.enemies) {
      if (e.hp <= 0 || !!CONFIG.enemies[e.type].armor !== armoured) continue;
      const r = CONFIG.enemies[e.type].radius * T;
      let x = e.x * T;
      let y = (e.y - airLift(e.type)) * T + Math.sin(time * 14 + e.id) * T * 0.03; // POLISH 5: air flies above its lane
      const tumble = e.shakenT > 0 ? A.fx.air.tumble.wob * T * Math.min(1, e.shakenT) : 0;
      if (tumble) { // Probe „Sperrfeuer“: a tumbling flyer rocks – now every bolt hits it
        x += Math.sin(time * A.fx.air.tumble.wobHz * TAU + e.id) * tumble;
        y += Math.cos(time * A.fx.air.tumble.wobHz * 1.7 * TAU + e.id) * tumble;
      }
      const m = r * 2.2 + T * 0.5; // Leistung: smoke, shield and bars stay inside this margin
      if (x + m < cull.x0 || x - m > cull.x1 || y + m < cull.y0 || y - m > cull.y1) continue;
      if (e.shield > 0) { // energy shield bubble, fades as it weakens
        ctx.globalAlpha = 0.35 + 0.65 * (e.shield / e.maxShield);
        ctx.fillStyle = THEME.shieldFill;
        ctx.strokeStyle = THEME.shieldRing;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, r * 1.55, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (e.slowT > 0) softPuff(ctx, x, y, r * 2.2, 0.35, smokeCol); // smoke ("Rauch") around slowed enemies, soft (ART F1)
      const ship = e.type === 'airship';
      if (ship) setEnemyLook({ ship: headingOf(e) });
      if (tumble) { // the body tilts to and fro (trudeln)
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(time * A.fx.air.tumble.wobHz * TAU + e.id) * A.fx.air.tumble.tilt);
        ctx.translate(-x, -y);
      }
      if (tumble) setEnemyLook({ tumble: true }); // ART V1: grey cloth, blinking edge
      drawEnemyShape(ctx, e.type, x, y, r, time + e.id, hitIds.get(e.id) ?? 0);
      if (tumble) {
        setEnemyLook({ tumble: false });
        ctx.restore();
        // … and trails smoke over the flock: three puffs behind it on its flight line, the oldest the faintest
        const TB = A.fx.air.tumble;
        const map = getMap(state.mapId);
        for (let k = 1; k <= 3; k++) {
          pointOnPath(map, e.pos - (TB.gap * k * r) / T, trailPt, e.route);
          softPuff(ctx, x + (trailPt.x - e.x) * T, y + (trailPt.y - e.y) * T - r * 0.3 * k, r * TB.puff * (0.6 + 0.2 * k), TB.puffAlpha * (1 - k / 4), smokeCol);
        }
      }
      drawStatus(e, x, y, r, T, time);
      if (e.hp < e.maxHp) {
        const w = ship ? (CONFIG.anim.fx.air.shipBar * T) / 2 : Math.max(r, 10); // ART B3.5: ship bar 0.8 tiles
        bar(x - w, y - r - 8, w * 2, 4, e.hp / e.maxHp, THEME.hp);
      }
      if (e.shield > 0 && e.shield < e.maxShield) {
        const w = Math.max(r, 10);
        bar(x - w, y - r - 13, w * 2, 3, e.shield / e.maxShield, THEME.shieldRing);
      }
    }
  }

  /**
   * ART F3 „Zustände“ above the body (they never turn with it): stunned = 2 sparks circle, burning = 2 flickering
   * flames, etched = 3 rising bubbles. At most `status.max` signs, rank stunned > burning > etched.
   */
  function drawStatus(e, x, y, r, T, time) {
    const S = A.fx.status;
    const stun = e.stunT > 0;
    const burn = e.burnT > 0;
    const acid = e.corrosion?.remaining > 0;
    const n = Math.min(S.max, (stun ? 1 : 0) + (burn ? 1 : 0) + (acid ? 1 : 0));
    if (!n) return;
    let k = 0;
    const top = y - r - T * 0.12;
    if (stun) {
      const ox = slotX(n, k++, r);
      ctx.fillStyle = THEME.fx.arc;
      for (let i = 0; i < 2; i++) {
        const a = (time / S.stunTurn) * TAU + i * Math.PI;
        const sx = x + ox + Math.cos(a) * S.stunR * T;
        const sy = top + Math.sin(a) * S.stunR * T * 0.4;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.5, T * 0.035), 0, TAU); ctx.fill();
      }
    }
    if (burn && k < n) {
      const ox = slotX(n, k++, r);
      ctx.fillStyle = THEME.fx.impact;
      for (let i = 0; i < 2; i++) {
        const h = S.flame * T * (0.7 + 0.3 * Math.sin(time * S.flicker * TAU + i * 2.1 + e.id));
        const fx = x + ox + (i - 0.5) * T * 0.09;
        ctx.beginPath();
        ctx.moveTo(fx - T * 0.035, top + T * 0.03);
        ctx.quadraticCurveTo(fx, top - h * 1.4, fx + T * 0.035, top + T * 0.03);
        ctx.fill();
      }
    }
    if (acid && k < n) {
      const ox = slotX(n, k++, r);
      ctx.fillStyle = THEME.fx.acid;
      for (let i = 0; i < 3; i++) {
        const f = ((time + e.id * 0.13) / S.rise + i / 3) % 1;
        ctx.globalAlpha = 1 - f;
        ctx.beginPath(); ctx.arc(x + ox + (i - 1) * T * 0.06, top + T * 0.05 - f * T * 0.3, Math.max(1.2, S.bubble * T), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /**
   * Probe „Säure frisst Panzer“ (06.12.): an armoured enemy that is etched wears a broken acid ring – its armour
   * is open for every tower (sim/corrosion.js etchPierce). The pieces turn slowly, so the ring reads as „eaten“.
   */
  function drawEtched(x, y, r, T, time) {
    const E = A.fx.status.etch;
    const step = TAU / E.parts;
    const turn = time * E.turn;
    ctx.strokeStyle = THEME.fx.acid;
    ctx.lineWidth = Math.max(1.5, E.width * T);
    ctx.lineCap = 'round';
    for (let i = 0; i < E.parts; i++) {
      const a = turn + i * step;
      ctx.beginPath(); ctx.arc(x, y, r * E.ring, a, a + step * (1 - E.gap)); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  /** QA 06.12. (Probe „Säure frisst Panzer“): a small acid tag „−3“ (armour lost) upper right of the etched enemy. */
  function etchTag(x, y, r, T) {
    const G = A.fx.status.etch.tag;
    const fs = Math.max(T * G.font, G.minPx / zoomNow);
    const text = `−${CONFIG.combat.etchArmor}`;
    ctx.font = `800 ${Math.round(fs)}px ${THEME.font}`;
    const w = ctx.measureText(text).width + fs * G.pad * 2;
    const h = fs * 1.25;
    const tx = x + r * G.dx;
    const ty = y - r * G.dy;
    ctx.fillStyle = THEME.fx.acid;
    ctx.beginPath(); ctx.roundRect(tx - w / 2, ty - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = THEME.fx.acidInk;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, tx, ty + fs * 0.05);
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  }

  /** SL-026: { p (0..1), path, tier } while a tower's upgrade animation runs, else null. */
  /** ART S3: a depot/HQ stage on its way just bought – { p, tier } for upgradeBurst, else null. */
  function branchUp(b, now) {
    let e = branchSeen.get(b.id);
    if (!e) { e = { level: b.level, at: -1e9 }; branchSeen.set(b.id, e); }
    if (b.level > e.level) e.at = now;
    e.level = b.level;
    const p = (now - e.at) / A.upgradeSeconds;
    return p >= 0 && p < 1 ? { p, tier: 3 } : null;
  }

  function upgradeAnim(b, now) {
    const ups = tiersOf(b);
    let e = upgraded.get(b.id);
    if (!e) { e = { ups: [ups[0], ups[1]], at: -1e9, path: 0, tier: 0 }; upgraded.set(b.id, e); }
    if (ups[0] !== e.ups[0] || ups[1] !== e.ups[1]) {
      const path = ups[0] !== e.ups[0] ? 0 : 1;
      if (ups[path] > e.ups[path]) { e.at = now; e.path = path; e.tier = ups[path]; }
      e.ups[0] = ups[0]; e.ups[1] = ups[1];
    }
    const p = (now - e.at) / A.upgradeSeconds;
    return p >= 0 && p < 1 ? { p, path: e.path, tier: e.tier } : null;
  }

  /**
   * ART F4 „Ausbau“ (after the tower shape): the new brass parts flash once, 4 sparks fly off the socket rim,
   * stage III lights its signal lamp with a glow; the new stage rises above the tower as „Stufe II“.
   */
  /** ART J2: a pre-rendered warm glow under a Meisterstück with ammo (none under glow.minZoom). */
  let masterSprite = null;
  function masterGlow(b, cx, cy, s) {
    const G = THEME.socket.master.glow;
    if (zoomNow < G.minZoom) return;
    const ts = towerStats(b);
    if (!((b.input?.[ts.ammo] ?? 0) >= ts.ammoPerShot)) return;
    if (!masterSprite) {
      masterSprite = document.createElement('canvas');
      masterSprite.width = masterSprite.height = 64;
      const g = masterSprite.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, tint(G.color, 1));
      gr.addColorStop(0.55, tint(G.color, 0.6));
      gr.addColorStop(1, tint(G.color, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    }
    const r = s * G.r;
    ctx.globalAlpha = G.alpha;
    ctx.drawImage(masterSprite, cx - r, cy - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  /** ART J2 Kauf-Moment: a gold ring Ø 0.6 → 1.4 tiles in 0.5 s and 8 light-brass sparks, once. */
  function masterBuy(cx, cy, s, age) {
    const B = THEME.socket.master.buy;
    if (age >= B.life) return;
    const f = age / B.life;
    const e = easeOut(f);
    const r = s * (B.from + (B.to - B.from) * e);
    ctx.globalAlpha = B.alpha * (1 - f);
    ctx.strokeStyle = THEME.socket.master.ring;
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    if (zoomNow >= A.fx.minZoom) {
      ctx.strokeStyle = THEME.socket.master.light;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < B.sparks; i++) {
        const a = (i / B.sparks) * TAU + Math.PI / 8;
        const r0 = r + s * 0.04;
        const r1 = r0 + s * B.spark * (1 - f);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function upgradeBurst(cx, cy, s, up, T) {
    const U = A.fx.upgrade;
    const rim = s * (up.tier >= 3 ? 0.45 : 0.42);
    ctx.save();
    const t0 = up.p * A.upgradeSeconds;
    if (t0 < U.drop) { // ART P2: the new socket part (a brass ring) drops onto the socket, ease-in
      const k = t0 / U.drop;
      ctx.globalAlpha = Math.min(1, k * 4);
      ctx.strokeStyle = THEME.fx.gear;
      ctx.lineWidth = Math.max(2, s * 0.07);
      ctx.beginPath(); ctx.arc(cx, cy - U.fall * T * (1 - k * k), rim - s * 0.03, 0, TAU); ctx.stroke();
      ctx.restore();
      return;
    }
    const age = t0 - U.drop; // everything below starts when the part lands
    if (up.tier >= 4) { ctx.save(); masterBuy(cx, cy, s, age); ctx.restore(); }
    if (age < U.pulse.life) { // ART P2: brass ring pulse r 0.6 → 1.0 tiles
      const f = age / U.pulse.life;
      ctx.globalAlpha = U.pulse.alpha * (1 - f);
      ctx.strokeStyle = THEME.fx.gear;
      ctx.lineWidth = Math.max(2, s * 0.05);
      ctx.beginPath(); ctx.arc(cx, cy, T * (U.pulse.r[0] + (U.pulse.r[1] - U.pulse.r[0]) * easeOut(f)), 0, TAU); ctx.stroke();
    }
    if (age < U.flash) {
      ctx.globalAlpha = 1 - age / U.flash;
      ctx.strokeStyle = THEME.fx.spark;
      ctx.lineWidth = Math.max(2, s * 0.08);
      ctx.beginPath(); ctx.arc(cx, cy, rim - s * 0.03, 0, TAU); ctx.stroke();
    }
    if (age < U.sparkLife && zoomNow >= A.fx.minZoom) {
      const f = age / U.sparkLife;
      const e = easeOut(f);
      ctx.globalAlpha = 1 - f;
      ctx.strokeStyle = THEME.fx.spark;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < U.sparks; i++) {
        const a = (i / U.sparks) * TAU + Math.PI / 4;
        const r0 = rim + U.spark * T * e;
        const r1 = r0 + U.spark * T * 0.5 * (1 - f);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }
    }
    if (up.tier >= 3 && age < U.lampLife) { // the signal lamp (4 o'clock) switches on with a glow
      const f = age / U.lampLife;
      const r = s * 0.39 - s * 0.02;
      ctx.globalAlpha = U.lampAlpha[0] + (U.lampAlpha[1] - U.lampAlpha[0]) * f;
      ctx.fillStyle = socketLamp;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(Math.PI / 6) * r, cy + Math.sin(Math.PI / 6) * r, T * (U.lamp[0] + (U.lamp[1] - U.lamp[0]) * easeOut(f)) / 2, 0, TAU);
      ctx.fill();
    }
    const k = easeOut(up.p);
    ctx.globalAlpha = Math.min(1, (1 - up.p) * 1.6);
    ctx.font = `800 ${Math.round(s * 0.36)}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ty = cy - s * (0.75 + k * 0.45);
    ctx.lineWidth = 4;
    ctx.strokeStyle = THEME.ink;
    const label = t('Stufe {n}', { n: ROMAN_TIER[up.tier] ?? up.tier });
    ctx.strokeText(label, cx, ty);
    ctx.fillStyle = up.path === 0 ? THEME.gold : THEME.icons.copperLight;
    ctx.fillText(label, cx, ty);
    ctx.restore();
  }

  function drawPuddles(state, T, now) {
    const r = CONFIG.combat.puddleRadius * T;
    for (const p of state.puddles) {
      const fade = Math.min(1, p.ttl / 0.5);
      ctx.globalAlpha = fade * (0.8 + 0.2 * Math.sin(now * 6 + p.id));
      ctx.fillStyle = THEME.puddle;
      ctx.beginPath(); ctx.ellipse(p.x * T, p.y * T, r, r * 0.7, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMines(state, T, now) {
    if (!state.mines.length) return;
    const pulse = 0.6 + 0.4 * Math.sin(now * 4);
    // Leistung (Endlos W18: 15 mines = 45 calls): all shells in one path, all red cores in one path
    const r = T * 0.12;
    const core = T * 0.045;
    ctx.beginPath();
    for (const m of state.mines) { ctx.moveTo(m.x * T + r, m.y * T); ctx.arc(m.x * T, m.y * T, r, 0, TAU); }
    ctx.fillStyle = THEME.shell;
    ctx.strokeStyle = THEME.steelLight;
    ctx.lineWidth = 1.5;
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (const m of state.mines) { ctx.moveTo(m.x * T + core, m.y * T); ctx.arc(m.x * T, m.y * T, core, 0, TAU); }
    ctx.globalAlpha = pulse;
    ctx.fillStyle = THEME.danger;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /**
   * ART F2 Dampfmörser: a steam ring at the muzzle when the shell leaves; the shell (dark, copper rim) flies an arc,
   * its ground shadow stays on the straight line – the shadow shows the height; the shell grows 20 % at the apex.
   */
  function drawShells(state, T) {
    const M = A.fx.mortar;
    for (const k of state.shells) {
      const p = Math.min(1, k.t / k.dur);
      if (k.t < M.ringLife) {
        const f = k.t / M.ringLife;
        ctx.globalAlpha = M.ringAlpha * (1 - f);
        ctx.strokeStyle = THEME.fx.steam;
        ctx.lineWidth = Math.max(1.5, T * 0.05);
        ctx.beginPath(); ctx.arc(k.x0 * T, k.y0 * T, T * (M.ring[0] + (M.ring[1] - M.ring[0]) * easeOut(f)), 0, TAU); ctx.stroke();
      }
      const x = (k.x0 + (k.x - k.x0) * p) * T;
      const ground = (k.y0 + (k.y - k.y0) * p) * T;
      const arc = Math.sin(p * Math.PI);
      const lift = arc * A.shellArc * T;
      ctx.globalAlpha = M.shadowAlpha;
      ctx.fillStyle = THEME.shade;
      ctx.beginPath(); ctx.ellipse(x, ground, M.shadow * T / 2 * 1.2, M.shadow * T / 2 * 0.7, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      const r = Math.max(M.shell * T / 2, 3 / zoomNow) * (1 + M.apexGrow * arc);
      ctx.fillStyle = THEME.fx.shell;
      ctx.strokeStyle = THEME.fx.shellRim;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, ground - lift, r, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawFx(state, T) {
    ctx.lineCap = 'round';
    for (const f of state.fx) {
      const a = Math.max(0, f.ttl / f.max);
      if (f.kind === 'bolt') {
        // ART F2 Tesla: the coil flashes 80 ms, then a zigzag arc per jump (5 segments, new each frame), 40 ms apart
        const X = A.fx.tesla;
        const age = f.max - f.ttl;
        if (age < X.orbTime) {
          ctx.globalAlpha = 1 - age / X.orbTime;
          ctx.fillStyle = THEME.fx.arc;
          ctx.beginPath(); ctx.arc(f.pts[0] * T, f.pts[1] * T, X.orb * T, 0, TAU); ctx.fill();
        }
        const seed = frameNo * 7 + f.seed; // same zigzag for glow and core, a new one each frame
        for (let pass = 0; pass < 2; pass++) {
          ctx.globalAlpha = a * (pass ? 1 : X.glowAlpha);
          ctx.strokeStyle = THEME.fx.arc;
          ctx.lineWidth = pass ? X.width : X.glow;
          ctx.beginPath();
          for (let i = 2, hop = 0; i < f.pts.length; i += 2, hop++) {
            if (age < Math.min(hop * X.hop, f.max * 0.5)) break;
            zigzag(ctx, f.pts[i - 2] * T, f.pts[i - 1] * T, f.pts[i] * T, f.pts[i + 1] * T, X.segs, X.jitter * T, seed + hop * 13);
          }
          ctx.stroke();
        }
      } else if (f.kind === 'pulse' || f.kind === 'heal') {
        ctx.globalAlpha = a * 0.7;
        ctx.strokeStyle = f.kind === 'pulse' ? THEME.bolt : THEME.heal;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(f.x * T, f.y * T, f.r * T * (1 - a * 0.5), 0, TAU); ctx.stroke();
      } else if (f.kind === 'flame') {
        // ART F2: flame parts (yellow → orange → red) or acid drops fly out in the cone; fixed per shot, no jitter
        const P = f.acid ? A.fx.acid : A.fx.flame;
        const p = 1 - a;
        for (let i = 0; i < P.parts; i++) {
          const h = Math.sin((i + 1) * 12.9898 + f.x * 78.233 + f.y * 37.719) * 43758.5453;
          const rnd = h - Math.floor(h);
          const d = (p * 0.6 + i / P.parts) % 1;
          const ang = f.a + (rnd - 0.5) * f.cone * 0.85;
          const dist = f.r * T * (0.12 + 0.88 * d);
          const rad = T * (f.acid ? P.from + (P.to - P.from) * rnd : P.from + (P.to - P.from) * d) / (f.acid ? 2 : 1);
          ctx.globalAlpha = P.alpha * (1 - d * 0.8) * Math.min(1, a * 2);
          ctx.fillStyle = f.acid ? THEME.fx.acid : THEME.fx.flames[d < 0.33 ? 0 : d < 0.66 ? 1 : 2];
          ctx.beginPath(); ctx.arc(f.x * T + Math.cos(ang) * dist, f.y * T + Math.sin(ang) * dist, rad, 0, TAU); ctx.fill();
        }
      } else if (f.kind === 'flak') {
        // ART B3.5: muzzle flash for 60 ms, then the olive shell flies with a gold tracer and no ground shadow
        // (it flies high). The burst itself (ring = blast radius, puff, sparks) comes from fxview.js.
        const AIR = A.fx.air;
        const age = f.max - f.ttl;
        const y2 = f.y2 - AIR.lift; // flak hits only air enemies, drawn lifted (POLISH 5)
        const ang = Math.atan2(y2 - f.y, f.x2 - f.x);
        const mx = f.x + Math.cos(ang) * 0.42;
        const my = f.y + Math.sin(ang) * 0.42;
        if (age < AIR.muzzle) {
          ctx.globalAlpha = 1 - age / AIR.muzzle;
          ctx.fillStyle = THEME.fx.muzzle;
          ctx.beginPath(); ctx.arc(mx * T, my * T, AIR.muzzleR * T, 0, TAU); ctx.fill();
        }
        const p = age / (f.max * AIR.flight);
        if (p < 1) {
          const sx = mx + (f.x2 - mx) * p;
          const sy = my + (y2 - my) * p;
          const back = Math.min(AIR.tracer, Math.hypot(sx - mx, sy - my));
          const tx = sx - Math.cos(ang) * back;
          const ty = sy - Math.sin(ang) * back;
          const g = ctx.createLinearGradient(sx * T, sy * T, tx * T, ty * T);
          g.addColorStop(0, hexAlpha(THEME.fx.tracer, AIR.tracerAlpha));
          g.addColorStop(1, hexAlpha(THEME.fx.tracer, 0));
          ctx.globalAlpha = 1;
          ctx.strokeStyle = g;
          ctx.lineWidth = Math.max(1, T * 0.04);
          ctx.beginPath(); ctx.moveTo(sx * T, sy * T); ctx.lineTo(tx * T, ty * T); ctx.stroke();
          ctx.fillStyle = THEME.goods.flak;
          ctx.beginPath(); ctx.arc(sx * T, sy * T, (AIR.shell / 2) * T, 0, TAU); ctx.fill();
        }
      } else if (f.kind === 'blast') {
        // ART F3 Mörser-Einschlag: orange ring 0 → splash radius (splinters and scorch: fxview.js)
        ctx.globalAlpha = a * A.fx.blast.ringAlpha;
        ctx.strokeStyle = THEME.fx.impact;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(f.x * T, f.y * T, f.r * T * easeOut(1 - a), 0, TAU); ctx.stroke();
      } else if (f.kind === 'shot') {
        // ART F2 Armbrust: a golden bolt flies from the tower to the target, with a short tail
        const B = A.fx.bolt;
        const q = Math.min(1, (1 - a) / B.flight);
        let dx = (f.x2 - f.x) * T;
        let dy = (f.y2 - f.y - (airIds.has(f.id) ? A.fx.air.lift : 0)) * T; // a bolt at a flyer flies to its body
        if (f.miss) { // Probe „Sperrfeuer“: the flyer dodged – the bolt flies on past it, a little to the side
          const M = A.fx.air.miss;
          const l = Math.hypot(dx, dy) || 1;
          const side = ((f.id & 1) ? 1 : -1) * M.side * T;
          const nx = -dy / l;
          const ny = dx / l;
          dx = dx * M.past + nx * side;
          dy = dy * M.past + ny * side;
        }
        const len = Math.hypot(dx, dy) || 1;
        const hx = f.x * T + dx * q;
        const hy = f.y * T + dy * q;
        const ux = dx / len;
        const uy = dy / len;
        const fade = q < 1 ? 1 : a / (1 - B.flight);
        ctx.strokeStyle = THEME.fx.bolt;
        if (zoomNow >= A.fx.minZoom) {
          const tl = Math.min(B.tail * T, len * q);
          ctx.globalAlpha = B.tailAlpha * fade;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(hx - ux * tl, hy - uy * tl); ctx.lineTo(hx, hy); ctx.stroke();
        }
        const bl = Math.min(B.len * T, len * q);
        ctx.globalAlpha = fade;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hx - ux * bl, hy - uy * bl); ctx.lineTo(hx, hy); ctx.stroke();
      } else if (f.kind === 'refill') {
        // Spielgefühl 2026-12-01: supply arrived, the tower can fire again – green ring and „bereit“.
        const p = 1 - a;
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = THEME.ok;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(f.x * T, f.y * T, T * (0.45 + 0.4 * easeOut(p)), 0, TAU); ctx.stroke();
        ctx.fillStyle = THEME.ok;
        ctx.font = `700 ${Math.round(T * 0.26)}px ${THEME.font}`;
        ctx.textAlign = 'center';
        ctx.fillText(READY_TEXT, f.x * T, (f.y - 0.75 - p * 0.3) * T);
      } else if (f.kind === 'gold') {
        ctx.globalAlpha = a;
        ctx.fillStyle = THEME.gold;
        ctx.font = `700 ${Math.round(T * 0.3)}px ${THEME.font}`;
        ctx.textAlign = 'center';
        ctx.fillText(f.text, f.x * T, (f.y - 0.4 - (1 - a) * 0.5) * T);
      } else if (f.kind === 'convoy') {
        // Probe Tross: a wagon fell (green ring, „+15 Bolzen“) or got through (warm ring at the gate, „Tross durch“).
        const p = 1 - a;
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = f.ok ? THEME.ok : THEME.warn;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(f.x * T, f.y * T, T * (0.5 + 0.6 * easeOut(p)), 0, TAU); ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.font = `700 ${Math.round(T * 0.28)}px ${THEME.font}`;
        ctx.textAlign = 'center';
        ctx.fillText(f.ok ? (f.n > 0 ? t('+{n} Bolzen', { n: f.n }) : CONVOY_DOWN) : CONVOY_THROUGH, f.x * T, (f.y - 0.9 - p * 0.3) * T);
      }
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  }

  /** view: { valid: Uint8Array|null, showNet: bool, selectedId, ghost (placement preview|null), suggest (SL-023), supply (SL-023), wayGain (main.js wayView), time (sim), now (real seconds) } */
  function draw(state, cam, view) {
    const T = CONFIG.world.tile;
    const map = getMap(state.mapId);
    const time = view.time ?? 0;
    labelQ.length = 0;
    smokeCol = biomeOf(map.look ?? map.biome).smoke;
    socketLamp = biomeOf(map.look ?? map.biome).light.glow;
    setBuildingLook({
      socketLamp,
      chainMap: state.mapId,
      plateFill: biomeOf(map.look ?? map.biome).plate ?? liftL(biomeOf(map.look ?? map.biome).ground, THEME.role.raw.lift),
      smokeCol,
    });
    const now = view.now ?? 0;
    const dt = Math.min(0.1, Math.max(0, now - lastNow));
    lastNow = now;

    // New game / loaded save: existing buildings appear without animation.
    if (state !== knownState) {
      knownState = state;
      appeared.clear();
      seenB.clear();
      sinking.length = 0;
      settling.length = 0;
      pathAim.clear();
      lastAmmo.clear();
      ammoLit.clear();
      emptySince.clear();
      shownAim.clear();
      signSeen.clear();
      signOpened.clear();
      for (const b of state.buildings) appeared.set(b.id, -1e9);
    }
    if (appeared.size > state.buildings.length * 2 + 16) {
      const alive = new Set(state.buildings.map((b) => b.id));
      for (const id of appeared.keys()) if (!alive.has(id)) { appeared.delete(id); shownAim.delete(id); }
    }
    // Unused fields depend on map and rules only (fixed per match): check again for a new state or map.
    if (coverRev !== state.netRev || coverState !== state) { // ART P3: which scenery pieces stand under a building
      coverRev = state.netRev; coverState = state;
      coverKey = sceneryCover(map, state.buildings);
    }
    const clearNow = `${clearingKey(state.buildings, state.reserves)}|${coverKey}`; // POLISH 5: stumps under sawmills, empty woods
    // Map 12 „Eisgang“: 0–2 the ice cracks before the thaw (crackStage), 3 the ice broke – open water.
    const thawNow = state.thawed ? 3 : crackStage(state);
    if (terrainState !== state || terrainMapId !== state.mapId || terrainThaw !== thawNow || terrainClear !== clearNow) {
      terrainState = state;
      terrainMapId = state.mapId;
      terrainThaw = thawNow;
      terrainClear = clearNow;
      terrainHidden = new Set(coverKey.split(',').filter(Boolean).map(Number));
      const unused = new Set(TERRAIN_NAMES.filter((name) => terrainUnused(state, name)));
      const key = `${state.mapId}|${[...unused].join(',')}|${thawNow}|${clearNow}`;
      if (terrainMap !== key) {
        freeLayers(terrain); terrain = {}; terrainMap = key; terrainUnusedSet = unused;
        const fields = mapFields(map);
        terrainClearing = clearingOf(state.buildings, map.cols, (c, r) => map.terrainAt(c, r) === TERRAIN.forest,
          state.reserves, (i) => fields[i].tiles, (i) => fields[i].kind);
      }
    }
    zoomNow = cam.zoom;
    lodNow = lodOf(T, cam.zoom);
    kickSize = kickGain(cam.zoom);
    setBuildingLook({ kickSize });
    const want = cam.zoom * dpr;
    beginStamps(want, (cam.viewW / 2 - cam.x * cam.zoom) * dpr, (cam.viewH / 2 - cam.y * cam.zoom) * dpr);
    cull.x0 = cam.x - cam.viewW / 2 / cam.zoom;
    cull.x1 = cam.x + cam.viewW / 2 / cam.zoom;
    cull.y0 = cam.y - cam.viewH / 2 / cam.zoom;
    cull.y1 = cam.y + cam.viewH / 2 / cam.zoom;
    const wantScale = TERRAIN_SCALES.find((sc) => sc >= want - 0.05) ?? TERRAIN_SCALES[TERRAIN_SCALES.length - 1];
    const [, scale] = layerAt(terrain, wantScale, (s) => buildTerrainLayer(map, T, s, terrainUnusedSet, terrainThaw === 3, terrainClearing, terrainHidden, terrainThaw % 3));

    // ART B5.4: the table, then the board (edge, shadow, brackets, chapter plate), then the map on it.
    const plate = plateText(state.mapId, state.rules);
    if (boardKey !== state.mapId) { freeLayers(board); board = {}; boardKey = state.mapId; }
    const [boardLayer] = layerAt(board, wantScale, (s) => buildBoardLayer(map, T, s));
    drawTable(ctx, cam, T, canvas.width, canvas.height, dpr, applyCamera);
    ctx.imageSmoothingEnabled = true;
    const bm = BOARD_MARGIN * T;
    if (boardLayer) ctx.drawImage(boardLayer, -bm, -bm, map.cols * T + 2 * bm, map.rows * T + 2 * bm);
    drawPlate(ctx, map, T, cam.zoom, plate); // POLISH 5: at least THEME.board.plate.minPx on screen
    shiftNow = shiftLight.look(state, now);
    drawLitTerrain(state, map, T, scale, now, !!view.showNet, !!view.tool, shiftNow.calm ? null : shiftNow);
    drawPathArrows(map, T, view.arrows ?? 1);
    const netNow = getNetwork(state);
    const homeSigns = drawWindows(ctx, map, T, now, (c, r) => { // ART P3: distance to the lighting depot, −1 = dark
      const d = netNow.depotAt(c + 0.5, r + 0.5);
      if (!d) return -1;
      const k = centerOf(d);
      return Math.hypot(k.x - c - 0.5, k.y - r - 0.5);
    }, terrainHidden, homesOf(map, view.homes ?? 0));
    // QA-Spaß 09.12.: a new home shows „Neu bewohnt“ for CONFIG.anim.held.home.sign s (a label: it moves off cards and the HUD)
    for (const s of homeSigns) labelQ.push({ gap: false, prio: 3, text: t('Neu bewohnt'), x: s.x, y: s.y, edge: THEME.held.dot, size: 0, alpha: s.a });
    drawBiomeLive(ctx, map, T, now); // ART B2: surf, waves, lighthouse beam (coast only)
    drawWinterLive(ctx, state, map, T, now, (b) => CONFIG.buildings[b.type]?.size ?? 1); // ART B3.2: ice holes

    const vr = visibleRange(cam, map, T);
    if (view.fields !== false) drawFieldSigns(state, map, T, now, view.tool);
    if (state.reserves) drawReserves(state, map, T);
    drawWayLines(ctx, state, T, cam.zoom, now, !!view.showNet); // SL-054 probe: ways by traffic, layer 5
    drawIceLinks(ctx, state, T, cam.zoom, now); // map 12 „Eisgang“: links over the ice break after the thaw wave
    drawAirway(ctx, state, map, T, cam.zoom, now, view.ghost); // Luftweg + flak cover (QA-Spaß 05.12.)
    if (view.showNet) drawNetwork(state, getNetwork(state), view, T, vr, map);
    drawCover(view.cover, T);
    drawPierNames(map, view.signRoutes, T, cam);
    drawStormMarks(state, map, T, now);
    setBuildingLook({ snowEdge: biomeOf(map.look ?? map.biome).snowEdge ?? null, hqFlag: view.flag != null ? view : null,
      dayRole: CONFIG.dayPlate.includes(state.mapId) ? THEME.role.day : null }); // ART X1: houses with roof and wall
    drawBuildings(state, view, T, time, now, dt);
    setBuildingLook({ snowEdge: null, hqFlag: null, dayRole: null });
    setTowerKick(0);
    const L = view.layers; // probe views of main.js, drawn in their ART layer (camera set): towers, carts, smoke, foes, marks
    probeLayer(L?.towers); // layer 7: Verbund brackets, veteran chevrons (on the towers, under carriers and enemies)
    drawNetGaps(view.gaps, T, now, !view.tool, cam, view.labelBox, view.gapStar);
    drawWayGain(view, map, T, now);
    drawLandSpots(view.landSpots, T, now);
    drawSupplyRoute(view.supply, T, now);
    drawSuggestions(view.suggest, T, now, view.ghost);
    drawPlan(state, view.plan, T, time, now);
    drawGhost(view.ghost, T, time);
    drawFront(state, view.front, T, now, map);
    if (L?.carts) probeLayer(L.carts); // layer 8: carts and trains on living ways (wayview.js) replace the plain carriers
    else drawCarriers(state, T);
    probeLayer(L?.smoke); // layer 9: factory lights and smoke
    if (view.showNet && !view.valid) drawLinkChips(getNetwork(state), T);
    noteFx(state, T, now, cam.zoom, (view.speed ?? 1) >= 3, view.speed ?? 1, !!map.day); // ART F/T: new hits, deaths, impacts → particles
    drawPuddles(state, T, now);
    drawScorch(ctx, T, now);
    noteBosses(state, T, now, biomeOf(map.look ?? map.biome).path); // ART E3: dust ring on entry, prints and steam (bossview.js)
    drawBossGround(ctx, T, now, cam.zoom); // layer 2½: boss footprints under the enemies
    drawMines(state, T, now);
    drawEnemies(state, T, time);
    drawBossSteam(ctx, T, now, cam.zoom);
    probeLayer(L?.foes); // layer 10: saboteurs, sappers, jammers and their marks
    setEnemyLook({ ship: 1 });
    drawFalls(ctx, T, now, drawEnemyShape); // ART B3.5: shot flyers fall onto their shadow
    drawShells(state, T);
    drawFx(state, T);
    drawParticles(ctx, T, now);
    drawBounceMarks(ctx, state, T, now, !!map.day); // ART T2: „prallt ab“ at the tower
    if (!shiftNow.calm && !view.showNet) {
      // ART J1 layer 11: night vignette or dawn band in screen space, under the warnings (not in the network view).
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      shiftLight.drawScreen(ctx, shiftNow, cam.viewW, cam.viewH, map.biome ?? 'coal');
      applyCamera(ctx, cam, dpr);
    }
    probeLayer(L?.marks); // layer 12: slope flash of the learning card
    drawBreach(state, view.breach, T, now, view.breachPlate !== false);
    drawDryMarks(state, view.dry, T, now);
    drawSoonMarks(state, view.soon, T);
    drawLabels(T, cam, view.avoid);
  }

  /**
   * POLISH 2 „Schilder“: the queued map labels as the last world layer. A label under a card or the HUD moves to the
   * nearest free place next to it (signfit.js); with no free place it is left out (the card says the same).
   */
  function drawLabels(T, cam, avoid) {
    labels.length = 0;
    if (!labelQ.length) return;
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    const z = cam.zoom;
    const view = { left: 0, top: 0, right: cam.viewW, bottom: cam.viewH };
    // The preview label first, then gaps, then suggestions: a later label moves off the earlier ones, too.
    labelQ.sort((a, b) => a.prio - b.prio);
    placed.length = 0;
    if (avoid) for (const a of avoid) placed.push(a);
    for (const l of labelQ) {
      let w, h, top;
      if (l.gap) {
        ctx.font = `700 ${l.size}px ${THEME.font}`;
        w = ctx.measureText(l.text).width + l.size * 1.1;
        h = l.size * 1.5;
        top = l.y - h / 2;
      } else {
        ctx.font = `700 ${Math.round(T * 0.27)}px ${THEME.font}`;
        w = ctx.measureText(l.text).width + T * 0.36;
        h = T * 0.46;
        top = l.y - h;
      }
      const sx = (l.x - w / 2 - cam.x) * z + cam.viewW / 2;
      const sy = (top - cam.y) * z + cam.viewH / 2;
      const r = { left: sx, top: sy, right: sx + w * z, bottom: sy + h * z };
      const m = fitRect(r, placed, view);
      if (!m) continue;
      const x = l.x + m.dx / z;
      const y = l.y + m.dy / z;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = l.alpha ?? 1;
      if (l.gap) gapPill(l.text, x, y, l.edge, l.size);
      else pill(l.text, x, y, T, l.edge);
      ctx.globalAlpha = 1;
      ctx.textBaseline = 'alphabetic';
      const q = { text: l.text, left: r.left + m.dx, top: r.top + m.dy, right: r.right + m.dx, bottom: r.bottom + m.dy };
      labels.push(q);
      placed.push(q);
    }
  }

  /** One probe view of main.js in its layer; save/restore keeps alpha, dash and font of the next layer clean. */
  /** ART R2: Set of the lived-in groups for n homes (cached per map and n). */
  function homesOf(map, n) {
    const key = `${map.id}|${n}`;
    if (homes.key !== key) homes = { key, set: n > 0 ? homeGroups(map, n) : null };
    return homes.set;
  }

  function probeLayer(fn) {
    if (!fn) return;
    ctx.save();
    fn(ctx);
    ctx.restore();
  }

  /** A pill label with text in `color`, centred at (x, y) in world px; the font keeps ≥ 13 screen px. */
  function gapPill(text, x, y, color, size) {
    const w = ctx.measureText(text).width + size * 1.1;
    const h = size * 1.5;
    ctx.fillStyle = THEME.panel;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.1;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + size * 0.04);
  }

  /**
   * Netz verständlich (Gesellschafter 03.12., src/netgap.js): each gap of the network – a dashed red line from the
   * building to the nearest network point, and (without a chosen tool) the ghost depot that closes it with one sentence.
   */
  function drawNetGaps(gaps, T, now, ghosts, cam, box, star) {
    if (!gaps?.length) return;
    const G = CONFIG.netGap;
    const pulse = 0.5 + 0.5 * Math.sin((now / G.pulse) * TAU);
    const size = Math.max(T * G.label, 13 / zoomNow);
    ctx.save();
    ctx.lineCap = 'round';
    for (const g of gaps) {
      if (g.kind === 'cut') continue;
      ctx.strokeStyle = THEME.danger;
      ctx.lineWidth = Math.max(T * G.line, 2.5 / zoomNow);
      ctx.setLineDash([T * G.dash, T * G.gap]);
      ctx.lineDashOffset = -now * T * 0.6;
      ctx.globalAlpha = 0.65 + 0.35 * pulse;
      for (const l of g.lines) {
        ctx.beginPath(); ctx.moveTo(l.x1 * T, l.y1 * T); ctx.lineTo(l.x2 * T, l.y2 * T); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = THEME.danger;
        ctx.beginPath(); ctx.arc(l.x2 * T, l.y2 * T, T * 0.1, 0, TAU); ctx.fill();
        ctx.setLineDash([T * G.dash, T * G.gap]);
      }
      ctx.setLineDash([]);
      if (!ghosts || !g.spot) continue;
      const s = CONFIG.buildings.depot.size * T;
      const x = g.spot.col * T;
      const y = g.spot.row * T;
      ctx.globalAlpha = 0.16 + 0.1 * pulse;
      ctx.fillStyle = THEME.ok;
      ctx.fillRect(x, y, s, s);
      ctx.globalAlpha = 0.75 + 0.25 * pulse;
      ctx.strokeStyle = THEME.ok;
      ctx.lineWidth = T * 0.08;
      ctx.setLineDash([T * 0.18, T * 0.12]);
      ctx.strokeRect(x + T * 0.04, y + T * 0.04, s - T * 0.08, s - T * 0.08);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.font = `700 ${size}px ${THEME.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = THEME.ok;
      ctx.fillText('+', x + s / 2, y + s / 2);
      const label = gapText(g, star).label;
      // QA 2026-12-05 (Eisgang W8): the label stays in the free band between top bar and build bar (box, screen px).
      if (label) labelQ.push({ gap: true, prio: 1, text: label, x: x + s / 2, y: pillY(y - size * 1.05, size * 0.75, cam, box), edge: THEME.danger, size });
    }
    ctx.restore();
  }

  /** World y of a map label of half height h (world units), moved into the screen band box { top, bottom } (px). */
  function pillY(y, h, cam, box) {
    if (!box || !cam) return y;
    const top = cam.y + (box.top - cam.viewH / 2) / cam.zoom + h;
    const bottom = cam.y + (box.bottom - cam.viewH / 2) / cam.zoom - h;
    return bottom < top ? y : Math.min(bottom, Math.max(top, y));
  }

  /** Netz verständlich Teil 3: towers whose ammo runs out soon carry „~40 s“ in amber above them. */
  function drawSoonMarks(state, soon, T) {
    if (!soon?.length) return;
    const size = Math.max(T * 0.26, 12 / zoomNow);
    ctx.save();
    ctx.font = `700 ${size}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const { id, secs } of soon) {
      const b = state.buildings.find((x) => x.id === id);
      if (!b) continue;
      const c = centerOf(b);
      gapPill(t('~{n} s', { n: secs }), c.x * T, (c.y - def(b.type).size / 2) * T - size * 0.9, THEME.warn, size);
    }
    ctx.restore();
  }

  /**
   * Pier names (maps with several routes; the wave preview counts the enemies per pier). QA 2026-12-02 (Eisenkessel):
   * every front has one readable name. A route whose entrance has a sign at the screen edge (signRoutes) shows no
   * name on the map; else the name stands whole inside the view (pierLabelX).
   */
  function drawPierNames(map, signRoutes, T, cam) {
    if (!map.piers) return;
    const half = cam.viewW / 2 / cam.zoom;
    const margin = CONFIG.gateSign.labelMargin / cam.zoom;
    ctx.fillStyle = THEME.text;
    // POLISH 5 (Art 07.12.): on the overview the name never drops under labelPx screen px (≈ 9 px before).
    ctx.font = `700 ${Math.round(Math.max(T * 0.36, CONFIG.gateSign.labelPx / cam.zoom))}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    map.piers.forEach((p, route) => {
      if (signRoutes?.includes(route)) return;
      const halfW = ctx.measureText(p.name).width / 2;
      ctx.fillText(p.name, pierLabelX(p.label[0] * T, halfW, cam.x - half + margin, cam.x + half - margin), p.label[1] * T);
    });
    ctx.textBaseline = 'alphabetic';
  }

  /**
   * QA-Spaß 08.12. (Probe „Sturm auf ein Tor“: „die Front-Zahlen sieht man nur aufgeklappt“): in the build phase before a
   * storm the stormed gate shows the size of the storm on the map, a red pill „36 ▶“ inside the gate (waveStorms).
   */
  let stormMemo = { of: null, wave: -1, list: [] };
  function drawStormMarks(state, map, T, now) {
    if (state.phase !== 'build') return;
    if (stormMemo.of !== state || stormMemo.wave !== state.wave) stormMemo = { of: state, wave: state.wave, list: waveStorms(state.wave + 1, state) };
    if (!stormMemo.list.length) return;
    const S = CONFIG.stormMark;
    const size = Math.max(T * S.size, S.minPx / zoomNow);
    const pulse = 0.5 + 0.5 * Math.sin(now * S.pulse);
    ctx.save();
    ctx.font = `800 ${Math.round(size)}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const st of stormMemo.list) {
      const g = gateSpot(map, exitRoute(map, st.front));
      const x = (g.x - g.dx * S.inset) * T + (g.dy !== 0 ? T * 0.9 : 0);
      const y = (g.y - g.dy * S.inset) * T - (g.dy === 0 ? T * 1.25 : 0);
      ctx.globalAlpha = 0.8 + 0.2 * pulse;
      gapPill(`${st.count} ▶`, x, y, THEME.danger, size);
    }
    ctx.restore();
  }

  /**
   * Spielgefühl (v0.65.0, QA 2026-12-01): after a tap on the supply line of the preview, every tower that stood
   * empty in the last wave gets a pulsing dashed ring and its empty time („14 s leer“). Longest first: red, else orange.
   */
  function drawDryMarks(state, dry, T, now) {
    if (!dry) return;
    const fade = Math.min(1, dry.left / 0.6);
    const pulse = 0.5 + 0.5 * Math.sin(now * 4);
    const top = dry.list[0]?.secs ?? 0;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(T * 0.28)}px ${THEME.font}`;
    for (const { id, secs } of dry.list) {
      const b = state.buildings.find((x) => x.id === id);
      if (!b) continue;
      const c = centerOf(b);
      const col = secs >= top ? THEME.danger : THEME.warn;
      const x = c.x * T;
      const y = c.y * T;
      ctx.globalAlpha = fade * (0.65 + 0.35 * pulse);
      ctx.strokeStyle = col;
      ctx.lineWidth = T * 0.09;
      ctx.setLineDash([T * 0.2, T * 0.14]);
      ctx.beginPath(); ctx.arc(x, y, T * (0.62 + 0.06 * pulse), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      const text = t('{n} s leer', { n: secs });
      const w = ctx.measureText(text).width + T * 0.3;
      const ly = y - T * 1.05;
      ctx.globalAlpha = fade;
      ctx.fillStyle = THEME.panel;
      ctx.beginPath(); ctx.roundRect(x - w / 2, ly - T * 0.21, w, T * 0.42, T * 0.21); ctx.fill();
      ctx.fillStyle = col;
      ctx.fillText(text, x, ly + T * 0.01);
    }
    // QA 2026-12-02 (Rostfluss W5): the free tile for the advised depot – dashed square in the network colour, „+ Depot“.
    if (dry.spot) {
      const size = CONFIG.buildings.depot.size * T;
      const x = dry.spot.col * T;
      const y = dry.spot.row * T;
      ctx.globalAlpha = fade * (0.7 + 0.3 * pulse);
      ctx.fillStyle = THEME.ok;
      ctx.globalAlpha *= 0.18;
      ctx.fillRect(x, y, size, size);
      ctx.globalAlpha = fade * (0.7 + 0.3 * pulse);
      ctx.strokeStyle = THEME.ok;
      ctx.lineWidth = T * 0.08;
      ctx.setLineDash([T * 0.18, T * 0.12]);
      ctx.strokeRect(x + T * 0.04, y + T * 0.04, size - T * 0.08, size - T * 0.08);
      ctx.setLineDash([]);
      const text = '+ Depot';
      const w = ctx.measureText(text).width + T * 0.3;
      const ly = y - T * 0.32;
      ctx.globalAlpha = fade;
      ctx.fillStyle = THEME.panel;
      ctx.beginPath(); ctx.roundRect(x + size / 2 - w / 2, ly - T * 0.21, w, T * 0.42, T * 0.21); ctx.fill();
      ctx.fillStyle = THEME.ok;
      ctx.fillText(text, x + size / 2, ly + T * 0.01);
    }
    ctx.restore();
  }

  /**
   * SL-025: the front breaks during the wave (frontBreak in src/sim/breach.js). Each tower without ammo that
   * lets enemies pass shows its silent reach. Art (v0.45.0, lesbarkeit): the red marks only the path inside
   * that reach (one union, so overlapping reaches never stack). Art 2026-12-03 (Clean-Pass): no reach ring and
   * no tower ring – the red path stretch shows the gap, the tower's red badge is its one sign. ART N3 (07.12.):
   * „Rot ist der Rand, nicht die Fläche“ – two thin red edge lines along the road, never a red road (calm at the HQ).
   */
  function drawFront(state, f, T, now, map) {
    if (!f) return;
    const F = CONFIG.front.look;
    const towers = [];
    for (const id of f.towers) {
      const b = state.buildings.find((x) => x.id === id);
      if (!b) continue;
      const c = centerOf(b);
      towers.push({ b, x: c.x * T, y: c.y * T, r: towerRange(state, b) * T });
    }
    if (!towers.length) return;
    // Path inside the reach: clip to the union of all reaches, then paint the path once.
    ctx.save();
    ctx.beginPath();
    for (const t of towers) { ctx.moveTo(t.x + t.r, t.y); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); }
    ctx.clip();
    ctx.globalAlpha = F.edgeAlpha;
    ctx.strokeStyle = f.held ? THEME.warn : THEME.danger; // QA 07.12.: a second row holds – yellow (U7: red costs lives)
    ctx.lineWidth = F.edgePx / zoomNow;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    ctx.beginPath();
    for (const pts of roadEdges(map)) {
      ctx.moveTo(pts[0][0] * T, pts[0][1] * T);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * T, pts[i][1] * T);
    }
    ctx.stroke();
    ctx.restore();
  }

  /** ART N3: both edges of every road line (the road is 0.82 tiles wide), computed once per map. */
  function roadEdges(map) {
    if (edgeMap === map) return edgeLines;
    edgeMap = map;
    edgeLines = [];
    for (const pts of map.lines) edgeLines.push(offsetLine(pts, 0.4), offsetLine(pts, -0.4));
    return edgeLines;
  }

  /**
   * QA 2026-12-01: build phase – every path stretch without a tower in reach as a calm red dashed line
   * (no pulse, under the buildings), so the gap is visible before the wave, not only after the defeat.
   */
  function drawCover(cover, T) {
    if (!cover || !cover.gaps.length) return;
    const L = CONFIG.cover.look;
    ctx.save();
    ctx.strokeStyle = THEME.danger;
    ctx.globalAlpha = L.alpha;
    ctx.lineWidth = T * L.width;
    ctx.lineCap = 'round';
    ctx.setLineDash([T * L.dash, T * L.gap]);
    for (const g of cover.gaps) {
      if (g.pts.length < 2) continue;
      ctx.beginPath();
      g.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * T, y * T) : ctx.moveTo(x * T, y * T)));
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * SL-024 part 2: after a defeat the map shows where the front broke (src/sim/breach.js):
   * the last stretch without a tower in reach as a red dashed line, towers without ammo with a red ring,
   * and a pulsing red ring at the gate with the reason on a plate.
   */
  function drawBreach(state, br, T, now, plate = true) {
    if (!br) return;
    const pulse = 0.5 + 0.5 * Math.sin(now * 3);
    ctx.save();
    ctx.lineCap = 'round';
    if (br.gap && br.gap.pts.length > 1) {
      ctx.strokeStyle = THEME.danger;
      ctx.globalAlpha = 0.55 + 0.35 * pulse;
      ctx.lineWidth = T * 0.16;
      ctx.setLineDash([T * 0.3, T * 0.22]);
      ctx.lineDashOffset = -now * T * 0.8; // flows towards the gate
      ctx.beginPath();
      br.gap.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * T, y * T) : ctx.moveTo(x * T, y * T)));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
    if (br.empty.length) {
      const empty = new Set(br.empty);
      ctx.strokeStyle = THEME.danger;
      ctx.lineWidth = 3;
      for (const b of state.buildings) {
        if (!empty.has(b.id)) continue;
        const sz = CONFIG.buildings[b.type].size * T;
        const cx = b.col * T + sz / 2;
        const cy = b.row * T + sz / 2;
        ctx.beginPath(); ctx.arc(cx, cy, sz * (0.62 + 0.06 * pulse), 0, Math.PI * 2); ctx.stroke();
      }
    }
    // QA 2026-12-03: the node the advice names („Baue das HQ aus“) gets the same ring as a busy node on a route.
    const node = br.node != null ? state.buildings.find((b) => b.id === br.node) : null;
    if (node) {
      const c = centerOf(node);
      ctx.strokeStyle = THEME.load.full;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(c.x * T, c.y * T, T * (0.6 + 0.08 * pulse) * CONFIG.buildings[node.type].size, 0, Math.PI * 2); ctx.stroke();
      warnIcon(c.x * T + T * 0.45 * CONFIG.buildings[node.type].size, c.y * T - T * 0.5 * CONFIG.buildings[node.type].size, THEME.load.full);
    }
    const gx = br.gate.x * T;
    const gy = br.gate.y * T;
    ctx.strokeStyle = THEME.danger;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.4 + 0.6 * (1 - pulse);
    ctx.beginPath(); ctx.arc(gx, gy, T * (0.9 + 0.5 * pulse), 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(gx, gy, T * 0.8, 0, Math.PI * 2); ctx.stroke();
    // POLISH 4 (QA 05.12.): no plate while the end window is open – it cut the window's top edge, and the window
    // already names the reason. „Karte ansehen“ closes the window and the plate is back at the gate.
    if (plate) breachPlate(state, br, gx, gy, T);
    ctx.restore();
  }

  /**
   * QA 2026-12-02 (Messingküste, Welle 6): the reason at the gate in a fixed screen size (CONFIG.breachSign,
   * text ≥ 13 px at every zoom), outside the pulsing ring: above the gate, or below it near the top edge.
   */
  function breachPlate(state, br, gx, gy, T) {
    const P = CONFIG.breachSign;
    const k = 1 / zoomNow; // screen px -> world px
    ctx.font = `700 ${P.font * k}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(br.title).width + 2 * P.padX * k;
    const h = P.h * k;
    const ring = T * P.ringTiles + P.gap * k; // outer edge of the pulsing ring plus a gap
    const below = br.gate.y < P.topRows;
    const top = below ? gy + ring : gy - ring - h;
    const maxX = state.world.cols * T;
    const x = w >= maxX ? maxX / 2 : Math.min(Math.max(gx, w / 2 + 2 * k), maxX - w / 2 - 2 * k);
    ctx.fillStyle = THEME.panel;
    ctx.strokeStyle = THEME.danger;
    ctx.lineWidth = 2 * k;
    ctx.beginPath(); ctx.roundRect(x - w / 2, top, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.fillText(br.title, x, top + h / 2 + k);
    ctx.textBaseline = 'alphabetic';
  }

  return { resize, draw, labels };
}

/**
 * Depot store (Gesellschafter 07.12.): a small bar under the depot – how full its store is (all ammo goods together).
 * An empty store of a depot without towers shows no bar.
 */
function drawDepotStore(ctx, b, x, y, s, zoom) {
  const cap = depotCap(b);
  let have = 0;
  let goods = 0;
  for (const g in b.store) { have += b.store[g]; goods++; }
  if (!cap || !goods) return;
  const S = THEME.depotStore;
  const w = s * S.w;
  const h = Math.max(s * S.h, S.minPx / zoom);
  const x0 = x + (s - w) / 2;
  const y0 = y + s + s * S.gap;
  ctx.fillStyle = S.track;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = S.fill;
  ctx.fillRect(x0, y0, w * Math.min(1, have / (cap * goods)), h);
}
