import { buildingDef } from './sim/rules.js';
import { slotLinks, synergyBonus } from './sim/synergies.js';
import { loadSprite, drawSprite, drawBuildingSprite, houseSpriteName, keepSpriteName, troopSpriteName, setSpriteNight, setSpriteScale, warmSprite } from './sprites.js';
import { createBattlePainter } from './render-battle.js';
import { drawFog } from './fog.js';
import { shownEnemies, stepPose, troopBetween } from './motion.js';
import { createPreviewPainter } from './render-preview.js';
// Drawing only – never mutates game state. Colours come from theme.js (ART.md: pastel fairy-tale realm).
import { CONFIG } from './config.js';
import { oval, softLight, strikeLines, synergyText, archerBow, drawPool, lightPool, hitShake, depthOrder, depthY, drawPuff } from './drawing.js';
import { THEME, alpha, blendPalette } from './theme.js';
import { applyCamera } from './engine/camera.js';
import { attackEntrance, pointOnPath, mapBounds } from './sim/map.js';
import { createSignPainter, isRoadBarrierSlot } from './render-signs.js';
import { keepStage } from './sim/keep.js';
import { onPost, wallSections } from './sim/troops.js';
import { buildRadius, terrainOf } from './sim/terrain.js';
import { campShares } from './sim/weak-point.js';
import { detourCorner, walkersAround } from './sim/detour.js';
import { paintLandscape, drawForestWind, drawVillageGround, drawVillageAir, drawFootprint, villageLanes } from './landscape.js';
import { drawWallLine, drawWallBank, gateStage, wallGates, wallAlarms, wallPosterns, stoneStrips } from './render-walls.js';
import { fortress } from './sim/fortress.js';
import { crewSpot, bowmanPose, drawBowman, fightSince, drawFightRing, drawFightFlash } from './tower-crew.js';
import { drawVillageProps, drawSlotTrades, drawDamage, drawRuin, ruinSigns, drawPlinth, chimneyTop, drawChimneyStack, drawChimneySmoke, windGust } from './village-props.js';
import { drillSpots, drillOffset, drawCarts, drawVillagers, homeLight, morningSmoke } from './village-life.js';
import { drawAnimals, herdLeaves } from './village-animals.js';
import { drawWater } from './water.js';
import { createTrailPainter } from './render-trails.js';
import { createYardPainter, yardBanners } from './keep-yard.js';

const A = THEME.accent;
const TAU = Math.PI * 2;
const firstPaths = Object.fromEntries(Object.entries(CONFIG.upgrades).map(([type, paths]) => [type, Object.keys(paths)[0]]));
const BUILD_ANIM = 0.4; // seconds: scaffold -> finished building
const COIN_ANIM = 1.4;
const STATIC_SCALE = 1; // offscreen pixels per world unit
const viewRect = { minX: 0, maxX: 0, minY: 0, maxY: 0 }; // the world px the camera shows (reused every frame)
const FIREFLIES = 26;
const CLOUDS = 4;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const TOWERED_WALL = { type: 'palisade', path: 'stone', level: 3 };
const troopAt = { x: 0, y: 0 };
const troopPose = { lift: 0, tilt: 0 };

export function createRenderer(canvas) {
  const campSprite = loadSprite('enemy-camp');
  let threatWave = null;
  let threats = [];
  const keepSprites = CONFIG.castle.stages.map((_, i) => loadSprite(keepSpriteName(i)));
  const keepGrown = { stage: -1, t0: -Infinity }; // when the keep reached the stage it shows
  const ctx = canvas.getContext('2d', { alpha: false });
  let dpr = 1;
  let blend = 0; // 0 = day palette, 1 = night palette
  const depthSlots = []; // NK-123: reused every frame (no allocation)
  const wallDepth = new Map(); // QA 15.12.: slot id that draws a wooden wall line → the line's front end (reused every frame)
  const depthKey = (s) => wallDepth.get(s.id) ?? depthY(s);
  // NK-180: strips of stone walls among the buildings, back to front (entries reused; strips cached per wall line).
  const stoneOrder = []; const stonePool = []; const stripsOf = new Map();
  const byKey = (a, b) => a.st.key - b.st.key;
  function queueStone(state, line, b) {
    const lift = b.level >= 3 ? THEME.masonry.fort.h : THEME.masonry.stone.h;
    let cut = stripsOf.get(line);
    if (cut?.lift !== lift) { cut = { lift, strips: stoneStrips(line, lift) }; stripsOf.set(line, cut); }
    if (!wallHide(state, line, Infinity).length) return false; // no building near it: one place under them all
    const gates = wallGates(state, line);
    const w = { line: { start: line.start, end: line.end, hide: [] }, b, gates, alarms: wallAlarms(state, line), posterns: posternsOf(state, line, gates) };
    for (const st of cut.strips) {
      const e = stonePool[stoneOrder.length] ?? (stonePool[stoneOrder.length] = { st: null, w: null });
      e.st = st; e.w = w; stoneOrder.push(e);
    }
    return true;
  }
  let stoneNext = 0;
  function drawStoneUpTo(key, now) {
    for (; stoneNext < stoneOrder.length && stoneOrder[stoneNext].st.key < key; stoneNext++) {
      const { st, w } = stoneOrder[stoneNext];
      ctx.save();
      const x0 = Math.max(st.x0, -1e5); const y0 = Math.max(st.y0, -1e5);
      ctx.beginPath(); ctx.rect(x0, y0, Math.min(st.x1, 1e5) - x0, Math.min(st.y1, 1e5) - y0); ctx.clip();
      drawWallLine(ctx, w.line, blend, glow, w.b, w.gates, now, w.alarms, w.posterns);
      ctx.restore();
    }
  }
  function drawWoodLine(state, s, strongest, now) {
    const line = s.wallLine;
    const gates = wallGates(state, line);
    const hidden = { start: line.start, end: line.end, hide: wallHide(state, line, wallDepth.get(s.id)) };
    drawWallLine(ctx, hidden, blend, glow, s.pathId == null ? strongest : s.building, gates, now, wallAlarms(state, line),
      posternsOf(state, line, gates));
  }
  let lastNow = 0;
  const P = blendPalette(0);

  // Render-only memory (not game state): build animations, morning coins.
  const builtAt = new Map(); // slot id -> { type, t0 }
  const chimneys = []; let chimneyCount = 0; // NK-129: chimney tops of this frame, objects reused

  /** NK-129: the chimney of a drawn building picture smokes (stronger in the evening once its people are home). */
  function noteChimney(s, name, dy, size, scale, mirror, lit) {
    const CH = THEME.village.chimney;
    const top = chimneys[chimneyCount] ?? (chimneys[chimneyCount] = { x: 0, y: 0, seed: 0, strength: 0 });
    if (!chimneyTop(name, s.x, s.y, dy, size, scale, mirror, top)) return;
    top.seed = s.id;
    top.strength = (CH.day + (CH.night - CH.day) * blend) * lit;
    chimneyCount++;
  }
  const pose = { face: 1, draw: 0, aim: false }; // NK-176 bowman pose, reused every frame
  const shown = new Map(); // troop id -> drawn position; troops walk between yard and post instead of jumping
  const coins = []; // { x, y, t0 }
  let lastPhase = null;
  let primed = false;

  // Offscreen static layers: the grown terrain and the roads, painted once by day and once by night (STANDARDS §3).
  // Dusk and dawn cross-fade the two layers instead of repainting the terrain.
  const layers = [0, 1].map(() => { const cv = document.createElement('canvas'); return { cv, c: cv.getContext('2d'), key: '' }; });
  let generation = 0; // bumped by reset(): a new game repaints both terrain layers
  let statBounds = null;
  const drawTrails = createTrailPainter();
  const yardPainter = createYardPainter();
  const bannerAt = { x: 0, y: 0, i: 0 };
  let yardBannerKey = -1;
  let yardBannerList = [];

  function resize(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(CONFIG.render.maxPixels / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  // --- Static layer ---------------------------------------------------------

  function drawStatic(state, layer, t) {
    const b = mapBounds();
    const pad = 200;
    statBounds = { x: b.minX - pad, y: b.minY - pad, w: b.maxX - b.minX + 2 * pad, h: b.maxY - b.minY + 2 * pad };
    layer.cv.width = Math.ceil(statBounds.w * STATIC_SCALE);
    layer.cv.height = Math.ceil(statBounds.h * STATIC_SCALE);
    const c = layer.c;
    const pal = blendPalette(t);
    c.setTransform(STATIC_SCALE, 0, 0, STATIC_SCALE, -statBounds.x * STATIC_SCALE, -statBounds.y * STATIC_SCALE);
    c.fillStyle = pal.bg;
    c.fillRect(statBounds.x, statBounds.y, statBounds.w, statBounds.h);
    paintLandscape(c, state, terrainOf(state), statBounds, t, pal, true);
  }

  function ensureStatic(state) {
    const key = `${generation}|${state.campaign}`;
    layers.forEach((layer, t) => {
      const needed = t ? blend > 0 : blend < 1;
      if (!needed) return;
      if (layer.key !== key) { layer.key = key; drawStatic(state, layer, t); }
      ctx.globalAlpha = t ? blend : 1;
      ctx.drawImage(layer.cv, statBounds.x, statBounds.y, statBounds.w, statBounds.h);
    });
    ctx.globalAlpha = 1;
  }

  // --- Ambient life -------------------------------------------------------------

  function drawClouds(now) {
    if (blend > 0.95) return;
    ctx.fillStyle = alpha(THEME.day.shadow, 0.022 * (1 - blend));
    for (let i = 0; i < CLOUDS; i++) {
      const x = ((now * 9 + i * 650) % 2600) - 1300;
      const y = -650 + i * 420 + Math.sin(now * 0.05 + i) * 40;
      ctx.beginPath(); ctx.ellipse(x, y, 220, 110, 0, 0, TAU); ctx.fill();
    }
  }

  function drawFireflies(now) {
    if (blend < 0.05) return;
    ctx.fillStyle = alpha(A.firefly, 0.8 * blend);
    for (let i = 0; i < FIREFLIES; i++) {
      const ang = i * 2.399;
      const rad = 110 + (i * 37) % 200;
      const x = Math.cos(ang) * rad + Math.sin(now * 0.4 + i) * 22;
      const y = Math.sin(ang) * rad + Math.cos(now * 0.33 + i * 1.3) * 18;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now * 2 + i * 1.7);
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function lightTexture() {
    const light = document.createElement('canvas');
    light.width = light.height = 320;
    const paint = light.getContext('2d');
    paint.fillStyle = softLight(paint, 160, 160, 160, A.light);
    paint.fillRect(0, 0, 320, 320);
    return light;
  }

  const glow = lightTexture();
  // NK-162: the doors of each wall line, laid out again only when the lanes change (villageLanes keeps its array until then).
  const posterns = new WeakMap();
  function posternsOf(state, line, gates) {
    const lanes = villageLanes(state);
    let hit = posterns.get(line);
    if (hit?.lanes !== lanes) { hit = { lanes, doors: wallPosterns(line, lanes, gates) }; posterns.set(line, hit); }
    return hit.doors;
  }
  const { beginSigns, strokeDetour, drawDetours, drawAttackSigns, drawMark, drawBadge } = createSignPainter(ctx);
  const { drawEnemies, drawProjectiles, drawFx } = createBattlePainter(ctx, { P, shadow, hpBar });
  const { drawGroundChoices, drawPairSpots, drawRingPlan, drawWallGhost, drawWallLineGhost, drawWallDraft, drawHoldRing } = createPreviewPainter(ctx, { glow, drawBadge });
  /** NK-113: warm light falls from the keep and every lit building onto the ground around its foot. Houses light up when their people are home. */
  function drawLights(state, now) {
    if (blend < 0.05) return;
    const L = THEME.nightLight;
    drawPool(ctx, 0, L.keepDrop, L.keepRx, L.keepRy, L.opacity * blend);
    for (const s of state.slots) {
      const b = s.building;
      if (!b || b.ruined || s.kind === 'wall') continue;
      const lit = b.type === 'house' ? homeLight(s.id, now) : 1;
      if (lit <= 0) continue;
      const f = 1 + L.flicker * Math.sin(now * 3.1 + s.id) * Math.sin(now * 1.7 + s.id * 2);
      const scale = THEME.upgrade.scale[b.level];
      drawPool(ctx, s.x, s.y + L.drop, L.rx * scale, L.ry * scale, L.opacity * blend * lit * f);
    }
  }

  /** NK-113/NK-114: the windows of a building picture glow at night (spill on the wall around them). `lit` dims a house until its people are home. */
  function drawWindows(name, x, y, size, lit, seed, now) {
    const L = THEME.nightLight;
    const k = lit * blend;
    if (k <= 0.05) return;
    const f = 1 + L.flicker * Math.sin(now * 4.3 + seed * 3);
    for (const [u, v, rx, ry] of L.windows[name] ?? []) {
      const wx = x + u * size; const wy = y + v * size;
      drawPool(ctx, wx, wy, rx * size * 2.2, ry * size * 1.8, L.windowOpacity * 0.5 * k * f);
      drawPool(ctx, wx, wy, rx * size, ry * size, L.windowOpacity * k * f);
    }
  }

  function drawNightRoads(state) {
    if (state.phase !== 'night' || !blend) return;
    const light = THEME.battleLight;
    ctx.beginPath();
    for (const { pathId } of state.wave.attacks) {
      const { pts } = state.paths[pathId];
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = alpha(A.gold, light.roadOpacity * blend);
    ctx.lineWidth = light.roadWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawAttackCamps(state, now) {
    if (state.phase !== 'day' && state.phase !== 'night') return;
    const { size, roadside, glow: glowAlpha } = THEME.attackCamp;
    const setback = CONFIG.map.campBack;
    // QA 13.12.: by day each camp sends up violet smoke, the heavier its attack the taller (`campShares`, once per wave).
    readThreats(state);
    const day = 1 - blend;
    const gust = windGust(now);
    for (let a = 0; a < state.wave.attacks.length; a++) {
      const { pathId } = state.wave.attacks[a];
      const { x, y, ux, uy } = attackEntrance(state.paths[pathId], tmp);
      const cx = x - ux * setback - uy * roadside;
      const cy = y - uy * setback + ux * roadside;
      if (!drawSprite(ctx, campSprite, cx, cy, size)) {
        const r = size / 2;
        oval(ctx, cx, cy + r * 0.38, r * 0.7, r * 0.21, P.shadow);
        ctx.fillStyle = P.enemy;
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.68, cy + r * 0.38);
        ctx.lineTo(cx - r * 0.06, cy - r * 0.55);
        ctx.lineTo(cx + r * 0.56, cy + r * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = A.woodDark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx + r * 0.57, cy + r * 0.38);
        ctx.lineTo(cx + r * 0.57, cy - r * 0.55);
        ctx.stroke();
        ctx.fillStyle = P.enemy;
        ctx.fillRect(cx + r * 0.57, cy - r * 0.55, r * 0.42, r * 0.25);
        oval(ctx, cx + r * 0.38, cy + r * 0.45, r * 0.12, r * 0.09, A.fire);
      }
      if (day > 0.05) drawCampSmoke(cx, cy - size * 0.1, threats[a], day, gust, now, pathId);
      // NK-131: the camp fire burns in the enemy's cold violet – the danger shows by its light before the first figure walks.
      // QA 13.12.: by day the fire already glimmers violet, a little stronger for a heavier attack.
      const C = THEME.enemyTorch.camp;
      const glimmer = C.opacity * blend + C.day * (0.5 + 0.5 * threats[a]) * day;
      if (glimmer > 0.05) {
        const f = 1 + 0.08 * Math.sin(now * 5 + pathId);
        drawPool(ctx, cx, cy + C.drop, C.rx * f, C.ry * f, glimmer, lightPool(THEME.enemyTorch.color));
      }
      if (blend > 0.05) {
        const radius = size * (0.27 + 0.025 * Math.sin(now * 5 + pathId));
        ctx.globalAlpha = blend * glowAlpha;
        ctx.drawImage(glow, cx - radius, cy + size * 0.18 - radius, radius * 2, radius * 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  /** QA 13.12.: a column of violet smoke over a camp; `share` (0..1) of the heaviest attack sets its height and puffs. */
  function drawCampSmoke(x, y, share, day, gust, now, seed) {
    const S = THEME.campSmoke;
    const puffs = Math.round(S.puffs[0] + (S.puffs[1] - S.puffs[0]) * share);
    const rise = S.rise[0] + (S.rise[1] - S.rise[0]) * share;
    const lean = S.lean * gust / THEME.village.wind.bend;
    for (let i = 0; i < puffs; i++) {
      const k = (now * S.speed + i / puffs + seed * 0.37) % 1;
      const r = S.r0 + k * S.grow * (0.6 + 0.4 * share);
      const px = x + Math.sin(now * 0.8 + i * 2.1 + seed) * S.wobble * k + k * k * lean;
      drawPuff(ctx, px, y - k * rise, r, r * 0.86, S.color, k, S.alpha * day * (1 - k) * Math.min(1, k * 6));
    }
  }

  // --- Wave preview ------------------------------------------------------------

  /** Each attack's share of the heaviest one, once per wave. */
  function readThreats(state) {
    if (threatWave !== state.wave) { threatWave = state.wave; threats = campShares(state); }
  }

  /** By day the side the enemy comes from glows red: a cone from the edge of the land to the keep, with chevrons walking inwards. */
  function drawAttackSides(state, now) {
    const day = 1 - blend;
    if (state.phase !== 'day' || day < 0.02) return;
    readThreats(state);
    const S = THEME.attackSide;
    for (let i = 0; i < state.wave.attacks.length; i++) {
      const path = state.paths[state.wave.attacks[i].pathId];
      const from = Math.max(0, path.entryD - S.out);
      const to = path.length - CONFIG.map.castle.radius - 30;
      const strong = 0.6 + 0.4 * (threats[i] ?? 1);
      ctx.beginPath();
      const STEPS = 18;
      for (let k = 0; k <= 2 * STEPS + 1; k++) {
        const side = k <= STEPS ? 1 : -1;
        const u = (k <= STEPS ? k : 2 * STEPS + 1 - k) / STEPS;
        const q = pointOnPath(path, from + (to - from) * u, tmp);
        const w = (S.wide + (S.tip - S.wide) * u) * strong * side;
        const x = q.x - q.uy * w; const y = q.y + q.ux * w;
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
      const a = pointOnPath(path, from, tmp); const ax = a.x; const ay = a.y;
      const b = pointOnPath(path, to, tmp);
      const g = ctx.createLinearGradient(ax, ay, b.x, b.y);
      g.addColorStop(0, alpha(THEME.squad.danger, 0)); // no edge out there: the danger comes out of the land
      g.addColorStop(0.3, alpha(THEME.squad.danger, S.far * strong * day));
      g.addColorStop(1, alpha(THEME.squad.danger, S.near * day));
      ctx.fillStyle = g; ctx.fill();
      for (let c = 0; c < S.chevrons; c++) {
        const u = ((calm ? 0.12 : now * S.speed / S.chevrons) + c / S.chevrons) % 1;
        const q = pointOnPath(path, from + 60 + (to - from - 60) * u, tmp);
        const size = S.size * strong * (1.5 - 0.6 * u);
        ctx.globalAlpha = day * Math.min(1, u * 5, (1 - u) * 5);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [color, w] of [[A.previewText, size * 0.72], [THEME.squad.danger, size * 0.42]]) {
          ctx.strokeStyle = color; ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(q.x - q.ux * size - q.uy * size, q.y - q.uy * size + q.ux * size);
          ctx.lineTo(q.x, q.y);
          ctx.lineTo(q.x - q.ux * size + q.uy * size, q.y - q.uy * size - q.ux * size);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  /** At night: threatened wall sections pulse red, the way of a squad under way shows as a dashed line, a manned section carries a shield
   * with its soldiers. The number is what the player decides with: is this wall manned? */
  function drawSquadSigns(state, now, z) {
    const Q = THEME.squad;
    const pulse = 0.5 + 0.5 * Math.sin(now * Q.pulse);
    for (const sec of wallSections(state)) {
      const { slot, soldiers, coming, threatened } = sec;
      const line = slot.wallLine ?? singleLine(slot);
      if (threatened) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = alpha(Q.danger, (soldiers ? 0.3 : 0.4 + 0.5 * pulse) * blend);
        ctx.lineWidth = 12 + (soldiers ? 0 : 10 * pulse);
        ctx.beginPath(); ctx.moveTo(line.start.x, line.start.y); ctx.lineTo(line.end.x, line.end.y); ctx.stroke();
      }
      const frac = slot.building.hp / slot.building.maxHp;
      if (!soldiers && !coming && !threatened) continue;
      const n = soldiers + coming;
      const text = n ? n + (soldiers ? n === 1 ? ' Soldat' : ' Soldaten' : ' unterwegs') : 'Unbesetzt';
      drawBadge(slot.x, slot.y - Q.lift, text + (frac < 1 ? ' · Mauer ' + Math.round(100 * frac) + ' %' : ''), z, Q.ink, soldiers || coming ? Q.badge : THEME.ui.danger);
    }
    ctx.setLineDash([10 / z, 9 / z]); ctx.lineDashOffset = -now * 40 / z;
    ctx.strokeStyle = alpha(Q.route, 0.9); ctx.lineWidth = 3.5 / z;
    for (const home of state.slots) {
      if (home.post == null) continue;
      const t = state.troops.find((x) => x.home === home.id && !x.retreat);
      if (!t || onPost(t)) continue;
      ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.postX, t.postY); ctx.stroke();
      ctx.beginPath(); ctx.arc(t.postX, t.postY, 14, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // --- Slots and buildings ----------------------------------------------------------

  /** Neighbour bonuses as green lines; each number stands at the building that gets it. */
  function drawLinks(x, y, links, z, type) {
    ctx.strokeStyle = THEME.painted.groveDay;
    ctx.lineWidth = 3 / z;
    for (const { partner } of links) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(partner.x, partner.y);
      ctx.stroke();
    }
    const lift = CONFIG.map.slotRadius * 2.2;
    for (const { partner, beneficiary, rule } of links) {
      // The own bonus sits below (the ground bonus already sits above), a given bonus above the partner.
      if (beneficiary === type) drawBadge(x, y + lift, synergyText(rule, true), z, THEME.ui.text, THEME.ui.panel);
      else drawBadge(partner.x, partner.y - lift, synergyText(rule, true), z, THEME.ui.text, THEME.ui.panel);
    }
  }

  function drawSelection(s, z) {
    ctx.strokeStyle = A.select;
    ctx.lineWidth = 5 / z;
    ctx.beginPath(); ctx.arc(s.x, s.y, CONFIG.map.slotRadius + 12, 0, TAU); ctx.stroke();
  }

  function hpBar(x, y, w, frac) {
    if (frac >= 1) return;
    ctx.fillStyle = alpha(A.hpBg, 0.6);
    ctx.beginPath(); ctx.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, 8, 4); ctx.fill();
    ctx.fillStyle = frac > 0.35 ? A.hp : A.hpLow;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y, Math.max(0.01, w * frac), 5, 2.5); ctx.fill();
  }

  function shadow(x, y, rx, ry) {
    ctx.fillStyle = alpha(THEME.day.shadow, P.shadowAlpha);
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
  }

  function windowColor() { return blend > 0.5 ? A.window : alpha(THEME.ui.text, 0.35); }

  function drawHouse(x, y) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.roundRect(x - 18, y - 6, 36, 22, 5); ctx.fill();
    ctx.fillStyle = P.roof;
    ctx.beginPath(); ctx.moveTo(x - 24, y - 3); ctx.quadraticCurveTo(x, y - 34, x + 24, y - 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = windowColor(); // windows glow warm at night
    ctx.beginPath(); ctx.roundRect(x - 11, y + 2, 7, 7, 2); ctx.roundRect(x + 4, y + 2, 7, 7, 2); ctx.fill();
  }

  function drawTower(x, y, top = A.towerTop) {
    shadow(x + 3, y + 16, 25, 9);
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.arc(x, y, 21, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 20, 5.5, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = top;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = windowColor();
    ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
  }

  // NK-116: a single palisade is a short wall across the road – upright stakes (or masonry), no gate, torches at night.
  function singleLine(s) {
    const px = -s.uy; const py = s.ux; const half = THEME.wall.single;
    return { start: { x: s.x - px * half, y: s.y - py * half }, end: { x: s.x + px * half, y: s.y + py * half } };
  }

  /** QA 15.12.: the buildings drawn before a wall (`depthKey` below its own) that stand near it – its logs leave room for them. */
  function wallHide(state, line, key) {
    const H = THEME.wall.hide;
    const x0 = Math.min(line.start.x, line.end.x) - H.half; const x1 = Math.max(line.start.x, line.end.x) + H.half;
    const y0 = Math.min(line.start.y, line.end.y) - H.foot - H.clear; const y1 = Math.max(line.start.y, line.end.y) + H.top;
    const hide = [];
    for (const o of state.slots) {
      const b = o.building;
      if (!b || b.ruined || o.kind === 'wall' || depthKey(o) > key) continue;
      if (o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1) hide.push(o);
    }
    return hide;
  }

  function drawPalisade(state, s, now) {
    const line = singleLine(s);
    line.hide = wallHide(state, line, depthY(s));
    drawWallLine(ctx, line, blend, glow, s.building, [], now);
  }

  function drawBarracks(x, y) {
    shadow(x + 3, y + 15, 26, 8);
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.roundRect(x - 22, y - 8, 44, 24, 6); ctx.fill();
    ctx.fillStyle = A.towerTop;
    ctx.beginPath(); ctx.roundRect(x - 24, y - 14, 48, 9, 4); ctx.fill();
    // Banner on a pole.
    ctx.fillStyle = A.woodDark; ctx.fillRect(x + 12, y - 40, 3, 28);
    ctx.fillStyle = P.roof;
    ctx.beginPath(); ctx.moveTo(x + 15, y - 40); ctx.lineTo(x + 32, y - 34); ctx.lineTo(x + 15, y - 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = windowColor();
    ctx.beginPath(); ctx.roundRect(x - 6, y + 2, 12, 14, [6, 6, 0, 0]); ctx.fill();
  }

  function drawMine(x, y) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.moveTo(x - 24, y + 14); ctx.quadraticCurveTo(x, y - 34, x + 24, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = A.hpBg;
    ctx.beginPath(); ctx.roundRect(x - 9, y - 2, 18, 16, [9, 9, 0, 0]); ctx.fill();
    ctx.fillStyle = A.gold;
    ctx.beginPath(); ctx.arc(x - 16, y + 14, 5, 0, TAU); ctx.arc(x + 15, y + 15, 4, 0, TAU); ctx.fill();
  }

  function drawLumber(x, y) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = A.wood;
    ctx.beginPath(); ctx.roundRect(x - 18, y - 4, 36, 20, 5); ctx.fill();
    ctx.fillStyle = A.forest;
    ctx.beginPath(); ctx.moveTo(x - 22, y - 2); ctx.lineTo(x, y - 26); ctx.lineTo(x + 22, y - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = A.woodDark;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 26 + i * 7, y + 16, 4, 0, TAU); ctx.fill(); }
  }

  function drawMason(x, y) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.roundRect(x - 18, y - 8, 36, 24, 4); ctx.fill();
    ctx.strokeStyle = alpha(THEME.ui.text, 0.25); ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 18, y); ctx.lineTo(x + 18, y); ctx.moveTo(x - 18, y + 8); ctx.lineTo(x + 18, y + 8);
    ctx.moveTo(x - 6, y - 8); ctx.lineTo(x - 6, y); ctx.moveTo(x + 6, y); ctx.lineTo(x + 6, y + 8);
    ctx.stroke();
    ctx.fillStyle = P.roof;
    ctx.beginPath(); ctx.roundRect(x - 21, y - 16, 42, 9, 4); ctx.fill();
  }

  function drawTroopFallback(t, x, y) {
    ctx.fillStyle = t.hit > 0 ? A.flash : A.troop;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill();
    ctx.strokeStyle = alpha(A.troopOutline, 0.8 * blend);
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.arc(x, y - 7, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = A.gold;
    ctx.beginPath(); ctx.roundRect(x + 3, y - 3, 6, 9, 2); ctx.fill();
  }

  /** Where a troop is drawn: on its yard by day (NK-080), at its sim position at night; it walks between both. */
  function troopPlace(t, spots, now, dt, step) {
    const spot = spots?.get(t.id);
    troopBetween(t, step, troopAt);
    let tx = troopAt.x; let ty = troopAt.y;
    if (spot) { const [dx, dy] = drillOffset(t.id, now); tx = spot[0] + dx; ty = spot[1] + dy; }
    let p = shown.get(t.id);
    if (!p) { p = { x: tx, y: ty }; shown.set(t.id, p); }
    const d = Math.hypot(tx - p.x, ty - p.y);
    const reach = THEME.life.walk * dt;
    if (d <= THEME.motion.snap) p.walk = (p.walk ?? 0) + Math.min(d, reach);
    if (d <= reach || d > THEME.life.snap) { p.x = tx; p.y = ty; } else { p.x += (tx - p.x) / d * reach; p.y += (ty - p.y) / d * reach; }
    return p;
  }

  function drawTroops(state, terrain, now, dt, step) {
    const size = THEME.troopSpriteSize;
    const spots = state.phase === 'day' ? drillSpots(state, terrain) : null;
    for (const t of state.troops) {
      const p = troopPlace(t, spots, now, dt, step);
      const { x, y } = p;
      ctx.globalAlpha = t.retreat ? 0.55 : 1;
      shadow(x + 2, y + 8, 10, 4);
      const path = state.slots[t.home]?.building?.path;
      const sprite = loadSprite(troopSpriteName(path));
      // Troops on the march take steps as far as they walk (the shadow stays on the ground).
      const lift = state.phase === 'night' ? stepPose(p.walk ?? 0, size / 2, troopPose).lift : 0;
      const drawn = drawSprite(ctx, sprite, x, y + 8 - size / 2 - lift, size);
      if (!drawn) drawTroopFallback(t, x, y);
      if (drawn && t.hit > 0) strikeLines(ctx, x, y - 8, t.hit, CONFIG.fx.hitFlash, A.flash);
      if (t.guard) {
        ctx.strokeStyle = A.gold;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(x, y + 8, 14, 5, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (t.hp < t.maxHp) hpBar(x, y - size + 2, 18, t.hp / t.maxHp);
    }
    // Forget fallen troops.
    if (shown.size > state.troops.length + 8) {
      const alive = new Set(state.troops.map((t) => t.id));
      for (const id of shown.keys()) if (!alive.has(id)) shown.delete(id);
    }
  }

  /** A burnt-out building: a patch of ash, two charred beams and a heap of rubble (it smoulders in drawDamage). */
  function drawBuilding(state, s, now) {
    const b = s.building;
    if (!b) { builtAt.delete(s.id); return; }
    if (b.ruined) { builtAt.delete(s.id); drawRuin(ctx, s, now, blend); return; }
    let rec = builtAt.get(s.id);
    if (!rec || rec.type !== b.type || rec.level !== b.level || rec.path !== b.path) {
      rec = { type: b.type, level: b.level, path: b.path, t0: primed ? now : now - BUILD_ANIM };
      builtAt.set(s.id, rec);
    }
    const k = Math.min(1, (now - rec.t0) / BUILD_ANIM);
    const flash = b.hit > 0;
    ctx.save();
    if (flash) ctx.translate(hitShake(b.hit, CONFIG.fx.hitFlash), 0);
    if (k < 1) {
      // Scaffold first, then the building grows in; a small dust cloud.
      const e = easeOut(k);
      ctx.strokeStyle = alpha(A.woodDark, 1 - e);
      ctx.lineWidth = 3;
      ctx.strokeRect(s.x - 18, s.y - 18, 36, 36);
      ctx.fillStyle = alpha(THEME.day.fog, 0.7 * (1 - e));
      ctx.beginPath(); ctx.arc(s.x, s.y + 10, 20 + 22 * e, 0, TAU); ctx.fill();
      ctx.translate(s.x, s.y); ctx.scale(e, e); ctx.translate(-s.x, -s.y);
    }
    const baseScale = s.kind === 'wall' ? 1 : 1.12;
    const scale = baseScale * THEME.upgrade.scale[b.level];
    ctx.translate(s.x, s.y); ctx.scale(scale, scale); ctx.translate(-s.x, -s.y);
    // NK-165: the master stage stands on a cobbled stone plinth – level 3 reads at a glance, not only by size.
    // NK-169: level 2 gets only the kerb, so an open stage reads at a glance too.
    if (b.level >= 2 && CONFIG.buildings[b.type].slot !== 'wall') drawPlinth(ctx, s, blend, b.level === 2);
    if (b.type === 'house') {
      // The picture's door looks to the lower left: a house whose lane leaves to the right is mirrored (door to the lane).
      const lane = villageLanes(state).find(l => l.seed === s.id);
      const mirror = lane && lane.cx > s.x;
      if (mirror) { ctx.translate(s.x, 0); ctx.scale(-1, 1); ctx.translate(-s.x, 0); }
      const look = !b.path && houseSpriteName(s.id);
      const drawn = ((look && drawSprite(ctx, loadSprite(look), s.x, s.y - 6, 61) && look) || drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 6, 61));
      if (!drawn) drawHouse(s.x, s.y);
      else {
        const lit = homeLight(s.id, now);
        drawWindows(drawn, s.x, s.y - 6, 61, lit, s.id, now);
        drawChimneyStack(ctx, drawn, s.x, s.y - 6, 61, blend);
        if (k >= 1) noteChimney(s, drawn, -6, 61, scale, mirror, 0.4 + 0.6 * lit);
      }
    }
    else if (b.type === 'archer') {
      const drawn = drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64);
      const spot = drawn && crewSpot(drawn);
      if (spot) drawBowman(ctx, s.x + spot[0] * 64, s.y - 5 + spot[1] * 64, bowmanPose(state, s, now, pose), blend);
      else if (!drawn) {
        drawTower(s.x, s.y);
        oval(ctx, s.x, s.y - 6, 11, 9, P.stone);
        archerBow(ctx, s.x, s.y - 6, 10);
      }
    }
    else if (b.type === 'mage') {
      const drawn = drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64);
      if (drawn) {
        drawWindows(drawn, s.x, s.y - 5, 64, 1, s.id, now);
        // NK-176: at night the orb on the roof glows in the tower's colour.
        const MT = THEME.village.tower;
        if (blend > 0.05) {
          drawPool(ctx, s.x + MT.orb[0] * 64, s.y - 5 + MT.orb[1] * 64, MT.orbGlow, MT.orbGlow,
            blend * (0.8 + 0.2 * Math.sin(now * 1.6 + s.id)), lightPool(MT.rune[b.path] ?? MT.rune.base));
        }
      } else {
        drawTower(s.x, s.y, b.path === 'fire' ? A.fire : b.path === 'frost' ? A.towerTop : A.grove);
        ctx.fillStyle = A.grove;
        ctx.beginPath(); ctx.moveTo(s.x, s.y - 23); ctx.lineTo(s.x + 9, s.y - 8);
        ctx.lineTo(s.x, s.y + 1); ctx.lineTo(s.x - 9, s.y - 8); ctx.closePath(); ctx.fill();
      }
    } else if (b.type === 'farm') {
      const drawn = drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64);
      if (drawn) {
        drawChimneyStack(ctx, drawn, s.x, s.y - 5, 64, blend);
        if (k >= 1) noteChimney(s, drawn, -5, 64, scale, false, 1);
      } else {
        ctx.fillStyle = A.forest;
        ctx.beginPath(); ctx.roundRect(s.x - 25, s.y + 4, 50, 17, 6); ctx.fill();
        drawHouse(s.x, s.y - 9);
        ctx.fillStyle = A.gold;
        for (let i = -2; i <= 2; i++) ctx.fillRect(s.x + i * 9 - 2, s.y + 10, 4, 8);
      }
    } else if (b.type === 'palisade') {
      // A wall line is drawn whole by drawWallLine (its gates shake when hit); a single palisade is drawn here.
      if (!s.wallLine) drawPalisade(state, s, now);
    }
    else if (b.type === 'barracks') {
      const drawn = drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 3, 66);
      if (drawn) {
        drawWindows(drawn, s.x, s.y - 3, 66, 1, s.id, now);
        drawChimneyStack(ctx, drawn, s.x, s.y - 3, 66, blend);
        if (k >= 1) noteChimney(s, drawn, -3, 66, scale, false, 1);
      } else drawBarracks(s.x, s.y);
    }
    else if (b.type === 'mine') {
      if (!drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64)) drawMine(s.x, s.y);
    }
    else if (b.type === 'lumber') {
      if (!drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 61)) drawLumber(s.x, s.y);
    }
    else if (b.type === 'mason' && (!drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 4, 64))) {
      drawMason(s.x, s.y);
    }
    if (b.level > 1) {
      const first = firstPaths[b.type] === b.path;
      if (b.type === 'archer' || b.type === 'mage') {
        drawTowerPennant(s.x + 23, s.y - 27, b.type === 'mage'
          ? (first ? A.fire : A.towerTop) : (first ? A.gold : A.grove));
      }
      ctx.fillStyle = first ? A.gold : A.grove;
      for (let i = 0; i < b.level - 1; i++) {
        const x = s.x - 20 + i * 10;
        const y = s.y - 15;
        ctx.beginPath();
        if (first) ctx.arc(x, y, 4, 0, TAU);
        else {
          ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y);
          ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y); ctx.closePath();
        }
        ctx.fill();
      }
    }
    ctx.restore();
    if (flash) strikeLines(ctx, s.x, s.y, b.hit, CONFIG.fx.hitFlash, A.fire);
    hpBar(s.x, s.y + 28, 40, b.hp / b.maxHp);
  }

  function drawTowerPennant(x, y, color) {
    ctx.beginPath();
    ctx.moveTo(x, y + 18);
    ctx.lineTo(x, y);
    ctx.strokeStyle = A.woodDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6, y + 4, x + 13, y + 1);
    ctx.lineTo(x + 10, y + 7);
    ctx.lineTo(x + 13, y + 11);
    ctx.quadraticCurveTo(x + 6, y + 14, x, y + 10);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.stroke();
  }

  /** The keep grows with its stage: wooden tower, stone tower, stone castle, fortress. Larger sprite, wider yard, more torches. */
  function drawCastle(state, now) {
    const R = CONFIG.map.castle.radius;
    const K = THEME.keep;
    const flash = state.castle.hit > 0;
    const stage = keepStage(state);
    if (keepGrown.stage !== stage) { keepGrown.t0 = primed && stage > keepGrown.stage ? now : -Infinity; keepGrown.stage = stage; }
    const grow = Math.min(1, (now - keepGrown.t0) / K.growSeconds);
    const yard = K.yard[stage];
    const yardY = R * 0.42;
    // NK-138: the yard grows with the keep – trodden earth, gravel, cobbles, flagstones – with a soft rim and banners.
    yardPainter.drawGround(ctx, stage, yard, yard * 0.6, yardY, blend);
    if (yardBannerKey !== stage) { yardBannerKey = stage; yardBannerList = yardBanners(stage, yard, yard * 0.6, yardY); }
    for (const b of yardBannerList) if (!b.front) yardPainter.drawBanner(ctx, b, now, blend);
    // NK-116: at night only the torchlight warms the yard.
    if (blend > 0.05) drawPool(ctx, 0, yardY, yard, yard * 0.6, blend * K.yardLight);
    const size = R * K.size[stage];
    const spriteY = -size * K.lift[stage];
    const barY = yardY + yard * 0.6 + 8;
    const sprite = keepSprites[stage];
    const sx = flash ? hitShake(state.castle.hit, CONFIG.fx.hitFlash) : 0;
    // A new stage rises from the ground out of a ring of dust, a little too tall, then settles.
    ctx.save();
    if (grow < 1) {
      const e = 1 - (1 - grow) ** 3;
      ctx.translate(0, yardY + yard * 0.3); ctx.scale(0.94 + 0.06 * e, 0.55 + 0.45 * e + 0.12 * Math.sin(Math.PI * grow)); ctx.translate(0, -yardY - yard * 0.3);
    }
    const drawn = drawSprite(ctx, sprite, sx, spriteY, size) && keepSpriteName(stage);
    if (drawn) drawWindows(drawn, sx, spriteY, size, 1, 0, now);
    if (!drawn) {
      // Canvas keep: the same stone tower, scaled with the stage.
      const k = K.size[stage] / K.size[2];
      ctx.save(); ctx.scale(k, k);
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      ctx.fillStyle = stage < 2 ? A.wood : P.stone;
      ctx.beginPath(); ctx.roundRect(-R * 0.8, -R * 0.8, R * 1.6, R * 1.6, 8); ctx.fill();
      for (const [dx, dy] of corners) { ctx.beginPath(); ctx.arc(dx * R * 0.8, dy * R * 0.8, R * 0.34, 0, TAU); ctx.fill(); }
      ctx.fillStyle = P.roof;
      for (const [dx, dy] of corners) { ctx.beginPath(); ctx.arc(dx * R * 0.8, dy * R * 0.8, R * 0.18, 0, TAU); ctx.fill(); }
      ctx.fillStyle = A.towerTop;
      ctx.beginPath(); ctx.moveTo(-R * 0.5, -R * 0.05); ctx.quadraticCurveTo(0, -R * 0.95, R * 0.5, -R * 0.05); ctx.closePath(); ctx.fill();
      ctx.fillStyle = windowColor();
      ctx.beginPath(); ctx.roundRect(-R * 0.12, R * 0.08, R * 0.24, R * 0.32, [R * 0.12, R * 0.12, 0, 0]); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    if (grow < 1) {
      ctx.fillStyle = THEME.day.fog;
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU; const r = yard * (0.7 + 0.6 * grow);
        ctx.globalAlpha = 0.75 * (1 - grow);
        ctx.beginPath(); ctx.arc(Math.cos(a) * r, yardY + Math.sin(a) * r * 0.6 - 20 * grow, 15 + 14 * grow, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (flash) strikeLines(ctx, 0, 0, state.castle.hit, CONFIG.fx.hitFlash, A.fire);
    for (const b of yardBannerList) if (b.front) yardPainter.drawBanner(ctx, b, now, blend);
    // Torches along the front of the yard burn at night; every stage adds some.
    if (blend > 0.05) {
      const n = K.torches[stage];
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.12 + 0.76 * (n === 1 ? 0.5 : i / (n - 1)));
        const x = Math.cos(a) * yard; const y = yardY + Math.sin(a) * yard * 0.6;
        const flicker = 0.85 + 0.15 * Math.sin(now * 9 + i * 2.1);
        drawPool(ctx, x, y - 15, 16, 16, blend * 0.7 * flicker);
        ctx.globalAlpha = blend;
        ctx.fillStyle = A.woodDark; ctx.fillRect(x - 1.5, y - 12, 3, 14);
        oval(ctx, x, y - 15, 3 * flicker, 5 * flicker, A.fire);
        ctx.globalAlpha = 1;
      }
    }
    hpBar(0, barY, 70 + stage * 10, state.castle.hp / state.castle.maxHp);
  }

  function drawCoins(now) {
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      const k = (now - c.t0) / COIN_ANIM;
      if (k >= 1) { coins.splice(i, 1); continue; }
      if (k < 0) continue;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = A.gold;
      ctx.beginPath(); ctx.arc(c.x, c.y - 24 - easeOut(k) * 50, 8, 0, TAU); ctx.fill();
      ctx.strokeStyle = A.woodDark; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawRange(state, slot) {
    const b = slot.building;
    const def = b && !b.ruined ? buildingDef(b.type, b.level, b.path) : null;
    const range = def?.range;
    if (!range) return;
    ctx.fillStyle = alpha(A.select, 0.16);
    ctx.strokeStyle = alpha(A.select, 0.9);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(slot.x, slot.y, range + synergyBonus(state, slot, 'range'), 0, TAU); ctx.fill(); ctx.stroke();
  }

  function onPhase(state, now) {
    if (lastPhase === 'night' && state.phase === 'day') {
      // Morning: small coins rise above the castle and every house.
      coins.push({ x: 0, y: -10, t0: now });
      let i = 1;
      for (const s of state.slots) {
        if (s.building?.type === 'house' && !s.building.ruined) coins.push({ x: s.x, y: s.y, t0: now + 0.12 * i++ });
      }
    }
    lastPhase = state.phase;
  }

  /** view: { selectedSlot, now: seconds, placement, attackEdges, hudBottom } */
  function draw(state, cam, view) {
    const now = view.now;
    const dt = Math.min(0.1, Math.max(0, now - lastNow));
    lastNow = now;
    const nightTarget = state.phase === 'night' || state.phase === 'lost' ? 1 : 0;
    if (!primed) { blend = nightTarget; lastPhase = state.phase; }
    const stepAmt = dt / THEME.dayNightSeconds;
    blend = nightTarget > blend ? Math.min(nightTarget, blend + stepAmt) : Math.max(nightTarget, blend - stepAmt);
    blendPalette(blend, P);
    if (lastPhase !== state.phase) onPhase(state, now);
    const z = cam.zoom;
    const hudEdge = cam.y + (view.hudBottom - cam.viewH / 2) / z;
    const { bottomPadding } = THEME.attackEdge;
    beginSigns(view.sheetEdge ?? Infinity, { left: cam.x - cam.viewW / 2 / z + THEME.signs.screenMargin / z,
      right: cam.x + cam.viewW / 2 / z - THEME.signs.screenMargin / z,
      bottom: cam.y + (cam.viewH / 2 - bottomPadding) / z }, (view.covers ?? []).map(r => ({
      left: cam.x + (r.left - cam.viewW / 2) / z, top: cam.y + (r.top - cam.viewH / 2) / z,
      right: cam.x + (r.right - cam.viewW / 2) / z, bottom: cam.y + (r.bottom - cam.viewH / 2) / z })));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    applyCamera(ctx, cam, dpr);
    setSpriteScale(z * dpr);

    ensureStatic(state);
    const terrain = terrainOf(state);
    viewRect.minX = cam.x - cam.viewW / 2 / z; viewRect.maxX = cam.x + cam.viewW / 2 / z;
    viewRect.minY = cam.y - cam.viewH / 2 / z; viewRect.maxY = cam.y + cam.viewH / 2 / z;
    drawForestWind(ctx, state, terrain, viewRect, windGust(now), now, blend);
    drawWater(ctx, terrain, state.paths, now, blend);
    const dark = blend > 0.5 ? 1 : 0;
    // QA 12.12.: shown from the morning report, the trail pulses stronger for a moment.
    const flash = view.roadFocus?.trail ? 0.5 + 0.5 * Math.sin(now * 6) : 0;
    drawTrails(ctx, state, `${generation}|${state.night}|${dark}`, dark, flash);
    drawClouds(now);
    drawNightRoads(state);
    drawVillageGround(ctx, state, terrain, now, blend, glow);
    drawVillageProps(ctx, state, terrain, now, blend, glow);
    drawLights(state, now);
    drawAnimals(ctx, state, terrain, now, blend);
    drawCarts(ctx, state, now, blend);
    drawVillagers(ctx, state, terrain, now, blend, z, view.modal);
    drawAttackSides(state, now);
    drawAttackCamps(state, now);
    const sel = view.selectedSlot != null ? state.slots[view.selectedSlot] : null;
    if (sel) drawRange(state, sel);
    if (sel) drawSelection(sel, z);
    // Draw each wall line once (it stands while one of its road sections stands).
    // A ring wall looks like the strongest wall on the roads: the ring grows with them.
    let strongest = null;
    for (const s of state.slots) {
      const b = s.building;
      if (s.wallLine && s.pathId != null && b?.type === 'palisade' && !b.ruined && (!strongest || b.level > strongest.level)) strongest = b;
    }
    // QA 15.12.: a wooden wall line stands among the buildings at its front end, its logs leave room for the buildings drawn
    // first (`wallHide`). NK-180: masonry near buildings stands among them in strips (`queueStone`); masonry far from any
    // building lies under them. The ground of every wall comes first, under all buildings.
    wallDepth.clear();
    stoneOrder.length = 0; stoneNext = 0;
    if (stripsOf.size > THEME.masonry.cache) stripsOf.clear();
    for (const s of state.slots) {
      const line = s.wallLine;
      if (!line) {
        if (s.kind === 'wall' && s.building?.type === 'palisade' && !s.building.ruined) drawWallBank(ctx, singleLine(s), blend, s.building);
        continue;
      }
      if (line.parts.find(id => isRoadBarrierSlot(state, id)) !== s.id) continue;
      const own = s.pathId == null ? strongest : s.building;
      // v0.154: once the keep is a Burg, every stone wall carries corner towers.
      const b = own?.path === 'stone' && own.level === 2 && keepStage(state) >= THEME.keep.wallTowersFrom ? TOWERED_WALL : own;
      if (!(b?.path === 'stone' && b.level >= 2)) {
        drawWallBank(ctx, line, blend, b);
        wallDepth.set(s.id, Math.max(line.start.y, line.end.y));
        continue;
      }
      if (queueStone(state, line, b)) { drawWallBank(ctx, line, blend, b); continue; }
      const gates = wallGates(state, line);
      drawWallLine(ctx, line, blend, glow, b, gates, now, wallAlarms(state, line), posternsOf(state, line, gates));
    }
    stoneOrder.sort(byKey);
    // QA-Spaß 16.12.: a gold ring at the foot of every tower that fights right now (under the buildings).
    if (state.phase === 'night') for (const s of state.slots) { const t = fightSince(state, s); if (t >= 0) drawFightRing(ctx, s, t, z); }
    // NK-123: back to front – buildings behind the keep, the keep, then the buildings in front of it.
    const front = depthOrder(state.slots, CONFIG.map.castle.radius * THEME.keep.front, depthSlots, depthKey);
    setSpriteNight(blend);
    chimneyCount = 0;
    const keepKey = CONFIG.map.castle.radius * THEME.keep.front;
    for (let i = 0; i < depthSlots.length; i++) {
      if (i === front) { drawStoneUpTo(keepKey, now); drawCastle(state, now); }
      const s = depthSlots[i];
      drawStoneUpTo(depthKey(s), now);
      if (wallDepth.has(s.id)) drawWoodLine(state, s, strongest, now);
      drawBuilding(state, s, now);
      if (s.building && !s.building.ruined && s.kind !== 'wall') drawSlotTrades(ctx, s, now, blend); // NK-177
    }
    if (front === depthSlots.length) { drawStoneUpTo(keepKey, now); drawCastle(state, now); }
    drawStoneUpTo(Infinity, now);
    setSpriteNight(0);
    if (blend < 0.01) warmSprite();
    if (state.phase === 'night') for (const s of state.slots) { const t = fightSince(state, s); if (t >= 0) drawFightFlash(ctx, s, t, z); }
    // NK 3.0 point 4: a closed fortress flies a banner over every gate (the guards there shoot).
    // v0.154: from the Palisadenburg on every gate flies the keep's banner, closed ring or not.
    const closed = keepStage(state) > 0 || (state.phase === 'night' ? state.nightReport?.fortress : state.phase === 'day' && fortress(state).closed);
    if (closed) {
      for (const s of state.slots) {
        const b = s.building;
        if (s.kind !== 'wall' || s.pathId == null || !b || b.ruined) continue;
        const gate = THEME.wall.gate[gateStage(b)];
        bannerAt.x = s.x + gate.half; bannerAt.y = s.y - gate.height - THEME.wall.banner; bannerAt.i = s.id;
        yardPainter.drawBanner(ctx, bannerAt, now, blend);
      }
    }
    drawDamage(ctx, state, now, blend, -CONFIG.map.castle.radius * THEME.keep.size[keepStage(state)] * 0.3,
      (id) => morningSmoke(state, id, now));
    drawChimneySmoke(ctx, chimneys, chimneyCount, now, blend);
    drawVillageAir(ctx, state, now, blend, terrain);
    // Ring wall preview: the way that stays open, and a ring on the gap it slips through.
    const closes = view.placement?.wallLine?.ring ? view.placement.closes ?? [] : [];
    drawDetours(state, z, new Set(closes.filter(g => g.detour).map(g => g.slot)));
    // QA 15.12.: in the fortress plan the dashed ring already shows what stays open – one gap sign, not two.
    const gaps = view.placement?.fortress ? [] : closes;
    if (view.placement) drawGroundChoices(state, terrain, view.placement, z, now, view.sheetEdge ?? Infinity);
    if (view.placement) drawPairSpots(view.placement, z, now, view.sheetEdge ?? Infinity);
    const blocked = view.placement?.blocked;
    if (view.placement && (blocked || view.placement.preview) && !view.placement.wallLine
      && CONFIG.buildings[view.placement.type].slot !== 'wall') {
      const at = blocked ?? view.placement.preview;
      drawFootprint(ctx, terrain, buildRadius(state), at.x, at.y, !blocked, z);
    }
    if (view.placement?.draft) drawWallDraft(view.placement.draft, cam, z, blend, now);
    else if (view.placement?.wallLine) {
      drawRingPlan(view.placement.fortress?.lines?.slice(1), z);
      for (const line of view.placement.wallLines ?? [view.placement.wallLine]) drawWallLineGhost(line, z, blend);
    }
    if (view.press) drawHoldRing(view.press, z, now, view.pressSeconds);
    for (const { pathId, detour } of view.placement?.detours ?? []) {
      if (detour && walkersAround(state, pathId, detour).length) strokeDetour(detour, alpha(A.preview, 0.9), z);
    }
    for (const { slot, detour } of gaps) if (detour) strokeDetour(detour, alpha(THEME.ui.accentText, 0.9), z);
    const preview = view.placement?.preview;
    if (preview) {
      const { x, y, kind, ux, uy } = preview;
      const { type, links = [] } = view.placement;
      const baseRange = CONFIG.buildings[type].range;
      const bonus = links.find(({ beneficiary, rule }) => beneficiary === type && rule.effect === 'range')?.rule.amount ?? 0;
      const ground = view.placement.ground;
      const lift = ground?.active && ground.effect === 'range' ? ground.amount : 0;
      const radius = baseRange ? baseRange + bonus + lift : CONFIG.placement.spacing / 2;
      if (ground?.active) drawBadge(x, y - 58, '✓ ' + ground.label + ' +' + ground.amount + ' ' + ground.unit, z, THEME.ui.text, THEME.ui.panel);
      // NK-184: building on a hill pasture sends its flock away – say it before the tap (only a sign, no cost).
      if (kind !== 'wall' && herdLeaves(state, terrain, x, y)) drawBadge(x, y + THEME.herdSign.below, 'Die Schafe ziehen weg', z, THEME.ui.text, THEME.ui.panel);
      ctx.strokeStyle = A.select;
      ctx.fillStyle = alpha(A.select, 0.14);
      ctx.lineWidth = 3 / z;
      // A wall drawn with the finger shows itself: no ring on its first gate (Gegenprobe 20.12.).
      if (!view.placement.wallLines) { ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill(); ctx.stroke(); }
      if (kind === 'wall' && !view.placement.wallLine) drawWallGhost(x, y, ux, uy, z); // a drawn wall shows itself
      else { ctx.beginPath(); ctx.arc(x, y, CONFIG.map.slotRadius, 0, TAU); ctx.stroke(); }
      drawLinks(x, y, links, z, type);
    } else if (sel && state.phase === 'day') {
      drawLinks(sel.x, sel.y, slotLinks(state, sel), z, sel.building?.type);
    }
    const step = view.alpha ?? 1; // how far the picture is between the last two sim steps
    drawTroops(state, terrain, now, dt, step);
    drawEnemies(state, shownEnemies(state, step, dt), blend, now);
    drawProjectiles(state, blend, step, 1 / CONFIG.sim.tickRate);
    drawFx(state);
    // The fog lies over land and figures (they walk out of it); signs stay readable on top.
    drawFog(ctx, state.paths, viewRect, now, blend);
    if (state.phase === 'night') drawSquadSigns(state, now, z);
    for (const r of ruinSigns(state)) drawBadge(r.x, r.y, r.text, z, r.poor ? THEME.ui.danger : THEME.ui.text, THEME.ui.panel);
    drawFireflies(now);
    drawCoins(now);
    // The ring goes first: road signs stay readable on top of it.
    if (view.roadFocus) drawMark(view.roadFocus, now, z, view.roadFocus.label, THEME.ui.danger);
    for (const { slot, detour } of gaps) {
      if (detour) drawMark(detourCorner(state.slots[slot], detour), now, z, '⚠ Hier ist der Ring noch offen', THEME.ui.accentText, true);
    }
    drawAttackSigns(state, z, hudEdge, view.attackEdges);
    primed = true;
  }

  /** Forget render-only memory (new game / loaded save). */
  function reset() {
    primed = false;
    builtAt.clear();
    shown.clear();
    coins.length = 0;
    lastPhase = null;
    generation++;
  }

  return { resize, draw, reset };
}
