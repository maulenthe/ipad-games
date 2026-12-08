import { buildingDef } from './sim/rules.js';
import { synergyBonus } from './sim/synergies.js';
import { loadSprite, drawSprite, drawBuildingSprite, buildingSpriteName, troopSpriteName, enemySpriteName } from './sprites.js';
// Drawing only – never mutates game state. Colours come from theme.js (ART.md: pastel fairy-tale realm).
import { CONFIG } from './config.js';
import { oval, softLight, strikeLines, synergyText, archerBow } from './drawing.js';
import { THEME, alpha, blendPalette } from './theme.js';
import { applyCamera } from './engine/camera.js';
import { attackEntrance, pointOnPath, mapBounds } from './sim/map.js';
import { castleProjectLevel } from './sim/campaign.js';
import { terrainOf, siteRule } from './sim/terrain.js';
import { walkersAround } from './sim/detour.js';
import { paintLandscape, drawVillageGround, drawVillageAir, drawWallLine, drawFootprint } from './landscape.js';

const A = THEME.accent;
const TAU = Math.PI * 2;
const firstPaths = Object.fromEntries(Object.entries(CONFIG.upgrades).map(([type, paths]) => [type, Object.keys(paths)[0]]));
const BUILD_ANIM = 0.4; // seconds: scaffold -> finished building
const COIN_ANIM = 1.4;
const STATIC_SCALE = 1; // offscreen pixels per world unit
const BLEND_STEPS = 24; // static layer is redrawn when the blend crosses a step
const FIREFLIES = 26;
const CLOUDS = 4;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

const isRoadBarrierSlot = (state, id) => {
  const b = state.slots[id]?.building;
  return !!b && !b.ruined && CONFIG.buildings[b.type].blocksRoad !== false;
};

export function createRenderer(canvas) {
  const enemySprites = Object.fromEntries(Object.keys(THEME.enemySpriteSize).map(type =>
    [type, loadSprite(enemySpriteName(type))]));
  const castleSprite = loadSprite('keep-castle');
  const campSprite = loadSprite('enemy-camp');
  // The keep by stage: wooden tower, stone tower, stone castle, fortress.
  const keepSprites = [loadSprite('keep-wood'), castleSprite, loadSprite('keep-castle-2-v2'), loadSprite('keep-castle-3')];
  const ctx = canvas.getContext('2d', { alpha: false });
  let dpr = 1;
  let blend = 0; // 0 = day palette, 1 = night palette
  let lastNow = 0;
  const P = blendPalette(0);

  // Render-only memory (not game state): build animations, morning coins.
  const builtAt = new Map(); // slot id -> { type, t0 }
  const coins = []; // { x, y, t0 }
  let lastPhase = null;
  let primed = false;

  // Offscreen static layer: the grown terrain and the roads (STANDARDS §3).
  const stat = document.createElement('canvas');
  const sctx = stat.getContext('2d');
  let statKey = '';
  let statBounds = null;

  function resize(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(CONFIG.render.maxPixels / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  // --- Static layer ---------------------------------------------------------

  function drawStatic(state, t) {
    const b = mapBounds();
    const pad = 200;
    statBounds = { x: b.minX - pad, y: b.minY - pad, w: b.maxX - b.minX + 2 * pad, h: b.maxY - b.minY + 2 * pad };
    stat.width = Math.ceil(statBounds.w * STATIC_SCALE);
    stat.height = Math.ceil(statBounds.h * STATIC_SCALE);
    const c = sctx;
    const pal = blendPalette(t);
    c.setTransform(STATIC_SCALE, 0, 0, STATIC_SCALE, -statBounds.x * STATIC_SCALE, -statBounds.y * STATIC_SCALE);
    c.fillStyle = pal.bg;
    c.fillRect(statBounds.x, statBounds.y, statBounds.w, statBounds.h);
    paintLandscape(c, state, terrainOf(state), statBounds, t, pal);
  }

  function ensureStatic(state) {
    const step = Math.round(blend * BLEND_STEPS);
    const key = `${step}|${state.campaign}`;
    if (key !== statKey) { statKey = key; drawStatic(state, step / BLEND_STEPS); }
    ctx.drawImage(stat, statBounds.x, statBounds.y, statBounds.w, statBounds.h);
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
  function drawLights(state) {
    if (blend < 0.05) return;
    ctx.globalAlpha = A.lightAlpha * blend * 1.25;
    ctx.drawImage(glow, -160, -160, 320, 320);
    ctx.globalAlpha = A.lightAlpha * blend * 0.85;
    for (const s of state.slots) {
      if (s.building && !s.building.ruined) ctx.drawImage(glow, s.x - 66, s.y - 66, 132, 132);
    }
    ctx.globalAlpha = 1;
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
    const { size, setback, roadside, glow: glowAlpha } = THEME.attackCamp;
    for (const { pathId } of state.wave.attacks) {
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
      if (blend > 0.05) {
        const radius = size * (0.27 + 0.025 * Math.sin(now * 5 + pathId));
        ctx.globalAlpha = blend * glowAlpha;
        ctx.drawImage(glow, cx - radius, cy + size * 0.18 - radius, radius * 2, radius * 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  // --- Wave preview ------------------------------------------------------------

  function drawPreviewPaths(state) {
    if (state.phase !== 'day') return;
    for (const atk of state.wave.attacks) {
      const p = state.paths[atk.pathId];
      ctx.strokeStyle = alpha(A.preview, 0.6);
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      for (let d = 40; d <= p.entryD - 40; d += 20) {
        const q = pointOnPath(p, d, tmp);
        if (d === 40) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const a = attackEntrance(p, tmp);
      drawArrow(a, a.ux, a.uy, 34);
    }
  }

  /** The way enemies take around a wall: a dashed trail off the road. */
  function strokeDetour(detour, color, z) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 / Math.min(1, z);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    detour.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    const end = detour.pts[detour.pts.length - 1]; const before = detour.pts[detour.pts.length - 2];
    const len = Math.hypot(end.x - before.x, end.y - before.y) || 1;
    drawArrow(end, (end.x - before.x) / len, (end.y - before.y) / len, 16);
  }

  /** By day: around which walls tonight's attackers will walk, and how far. */
  function drawDetours(state, z) {
    if (state.phase !== 'day') return;
    for (const { pathId } of state.wave.attacks) {
      for (const wall of state.paths[pathId].walls) {
        if (!wall.detour || !isRoadBarrierSlot(state, wall.slot) || !walkersAround(state, pathId, wall.detour).length) continue;
        strokeDetour(wall.detour, alpha(A.preview, 0.85), z);
        // The badge sits beyond the far corner of the way, away from the road.
        const slot = state.slots[wall.slot];
        let far = wall.detour.pts[0];
        for (const p of wall.detour.pts) if (Math.hypot(p.x - slot.x, p.y - slot.y) > Math.hypot(far.x - slot.x, far.y - slot.y)) far = p;
        const out = Math.hypot(far.x - slot.x, far.y - slot.y) || 1;
        const push = 34 / z;
        drawBadge(far.x + (far.x - slot.x) / out * push, far.y + (far.y - slot.y) / out * push, '↷ Umweg +' + wall.detour.extra, z, A.previewText, A.preview);
      }
    }
  }

  function drawPreviewBadges(state, z, hudEdge, attackEdges) {
    if (state.phase !== 'day') return;
    const R = THEME.attackBadge.reach;
    for (const atk of state.wave.attacks) {
      if (attackEdges.some(edge => edge.pathId === atk.pathId)) continue;
      const path = state.paths[atk.pathId];
      let n = 0;
      let boss;
      for (const k in atk.counts) {
        n += atk.counts[k];
        if (CONFIG.enemies[k].boss) boss = k;
      }
      const badge = pointOnPath(path, Math.min(path.length - R * 0.45, path.entryD + R * 0.15), tmp);
      if (badge.y < hudEdge - R * 0.5) continue;
      const label = boss ? CONFIG.enemies[boss].name : attackLabel(atk.counts, n);
      const fill = !boss && atk.counts.shieldbearer ? A.shieldPreview : A.preview;
      drawBadge(badge.x, badge.y, label, z, A.previewText, fill, badge, hudEdge);
    }
  }

  /** "10 Plünderer" for one kind, else "14 Gegner · 4 Wölfe" naming the toughest other kind. */
  function attackLabel(counts, n) {
    let other = null;
    for (const k in counts) {
      if (counts[k] === n) return enemyCount(n, k);
      if (k !== 'raider' && (!other || CONFIG.enemies[k].hp > CONFIG.enemies[other].hp)) other = k;
    }
    return other ? n + ' Gegner · ' + enemyCount(counts[other], other) : n + ' Gegner';
  }

  /** "1 Schamane", "3 Schamanen". */
  function enemyCount(n, k) {
    return n + ' ' + (n === 1 ? CONFIG.enemies[k].name : CONFIG.enemies[k].plural);
  }

  /** While a tower waits for its spot: every hill in the build area shows its range bonus, so the hill is a choice. */
  function drawHillChoices(terrain, placement, z, now) {
    const rule = siteRule(placement.type);
    if (rule?.ground !== 'hill' || !terrain.hills) return;
    const text = '▲ +' + rule.amount(terrain) + ' ' + rule.unit;
    const p = placement.preview;
    ctx.save();
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -now * 12;
    ctx.strokeStyle = alpha(A.select, 0.8);
    ctx.lineWidth = 3 / z;
    for (const [x, y, r] of terrain.hills) {
      if (Math.hypot(x, y) - r > terrain.buildRadius) continue;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      if (!p || Math.hypot(p.x - x, p.y - y) > r) drawBadge(x, y - r * 0.55, text, z, THEME.ui.text, alpha(THEME.ui.panel, 0.92));
    }
    ctx.restore();
  }

  /** The mage tower's sight: a slowly turning ring on the weakest road, with its numbers. */
  function drawWeakPoint(weak, now, z) {
    const { color, ink, radius } = THEME.weakPoint;
    ctx.save();
    ctx.translate(weak.x, weak.y);
    ctx.rotate(now * 0.4);
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.fillStyle = alpha(color, 0.12 + 0.06 * Math.sin(now * 3));
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawBadge(weak.x, weak.y + radius + 16 / z, '✦ Schwächste Stelle · ' + weak.threat + ' LP gegen ' + weak.dps + ' Schaden/s', z, ink, color);
  }

  function drawArrow(pos, ux, uy, size) {
    const px = -uy; const py = ux;
    ctx.fillStyle = A.preview;
    ctx.beginPath();
    ctx.moveTo(pos.x + ux * size, pos.y + uy * size);
    ctx.lineTo(pos.x - ux * size * 0.4 + px * size * 0.7, pos.y - uy * size * 0.4 + py * size * 0.7);
    ctx.lineTo(pos.x - ux * size * 0.4 - px * size * 0.7, pos.y - uy * size * 0.4 - py * size * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  function drawBadge(x, y, text, z, ink, fill, road = null, hudEdge = -Infinity) {
    const fs = 17 / z;
    ctx.font = `700 ${fs}px ${THEME.font}`;
    const w = ctx.measureText(text).width + fs * 1.2;
    const h = fs * 1.8;
    if (road) {
      // The two roads entering from the north tilt towards each other. Place their badges outside the pair.
      const enteringFromNorth = road.uy > 0.5;
      const side = (road.ux > 0) === enteringFromNorth ? 1 : -1;
      const nx = -road.uy * side;
      const ny = road.ux * side;
      const gap = 23 / z;
      const offset = Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2 + gap;
      ctx.strokeStyle = alpha(fill, 0.85);
      ctx.lineWidth = 2 / z;
      ctx.beginPath();
      ctx.moveTo(x, y);
      x += nx * offset;
      y = Math.max(y + ny * offset, hudEdge + h / 2);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + fs * 0.05);
  }

  // --- Slots and buildings ----------------------------------------------------------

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

  function drawHouse(x, y, flash) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = flash ? A.flash : P.stone;
    ctx.beginPath(); ctx.roundRect(x - 18, y - 6, 36, 22, 5); ctx.fill();
    ctx.fillStyle = flash ? A.flash : P.roof;
    ctx.beginPath(); ctx.moveTo(x - 24, y - 3); ctx.quadraticCurveTo(x, y - 34, x + 24, y - 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = windowColor(); // windows glow warm at night
    ctx.beginPath(); ctx.roundRect(x - 11, y + 2, 7, 7, 2); ctx.roundRect(x + 4, y + 2, 7, 7, 2); ctx.fill();
  }

  function drawTower(x, y, flash, top = A.towerTop) {
    shadow(x + 3, y + 16, 25, 9);
    ctx.fillStyle = flash ? A.flash : P.stone;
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

  function drawPalisade(s, flash, path) {
    const p = s;
    const px = -p.uy; const py = p.ux;
    if (!flash) {
      const angle = Math.atan2(py, px);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.cos(angle) < 0 ? angle + Math.PI : angle);
      const sprite = loadSprite(buildingSpriteName('palisade', path));
      const drawn = drawSprite(ctx, sprite, 0, -5, path === 'stone' ? 76 : 68);
      ctx.restore();
      if (drawn) return;
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = flash ? A.flash : (i % 2 ? A.wood : A.woodDark);
      if (path === 'stone') ctx.strokeStyle = flash ? A.flash : P.stone;
      const cx = s.x + px * i * 8; const cy = s.y + py * i * 8;
      ctx.beginPath(); ctx.moveTo(cx - p.ux * 6, cy - p.uy * 6); ctx.lineTo(cx + p.ux * 6, cy + p.uy * 6); ctx.stroke();
      if (path === 'spikes') {
        ctx.fillStyle = P.stone;
        ctx.beginPath(); ctx.moveTo(cx - p.ux * 15, cy - p.uy * 15);
        ctx.lineTo(cx - p.ux * 5 + px * 3, cy - p.uy * 5 + py * 3);
        ctx.lineTo(cx - p.ux * 5 - px * 3, cy - p.uy * 5 - py * 3);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  function drawGate(slot, flash) {
    const angle = Math.atan2(slot.ux, -slot.uy);
    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = P.stone;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.restore();
    ctx.rotate(Math.sin(2 * angle) * 0.22);
    if (flash || !drawBuildingSprite(ctx, 'gate', slot.building.path, 0, -7, 90)) {
      shadow(2, 9, 35, 10);
      ctx.fillStyle = flash ? A.flash : P.stone;
      ctx.beginPath();
      ctx.roundRect(-29, -15, 58, 29, 5);
      ctx.fill();
      ctx.fillStyle = A.woodDark;
      ctx.beginPath();
      ctx.roundRect(-12, -13, 24, 27, [10, 10, 0, 0]);
      ctx.fill();
      ctx.fillStyle = P.roof;
      for (const x of [-24, 24]) {
        ctx.beginPath();
        ctx.moveTo(x - 11, -12);
        ctx.lineTo(x, -28);
        ctx.lineTo(x + 11, -12);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTrap(slot) {
    const { x, y, building } = slot;
    const def = buildingDef(building.type, building.level, building.path);
    const charged = blend > 0.5 ? building.charges : def.charges;
    if (charged && !building.cd) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(glow, x - 34, y - 34, 68, 68);
      ctx.restore();
    }
    if (!drawBuildingSprite(ctx, building.type, building.path, x, y, 60)) {
      shadow(x + 2, y + 7, 22, 9);
      oval(ctx, x, y + 1, 22, 14, P.stone);
      oval(ctx, x, y, 16, 10, A.woodDark);
      oval(ctx, x, y, 10, 6, charged ? A.fire : A.ruin);
    }
    for (let i = 0; i < def.charges; i++) {
      ctx.fillStyle = i < charged ? A.light : A.ruin;
      ctx.beginPath();
      ctx.arc(x + (i - (def.charges - 1) / 2) * 11, y + 21, 3.8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = A.woodDark;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawBarracks(x, y, flash) {
    shadow(x + 3, y + 15, 26, 8);
    ctx.fillStyle = flash ? A.flash : P.stone;
    ctx.beginPath(); ctx.roundRect(x - 22, y - 8, 44, 24, 6); ctx.fill();
    ctx.fillStyle = flash ? A.flash : A.towerTop;
    ctx.beginPath(); ctx.roundRect(x - 24, y - 14, 48, 9, 4); ctx.fill();
    // Banner on a pole.
    ctx.fillStyle = A.woodDark; ctx.fillRect(x + 12, y - 40, 3, 28);
    ctx.fillStyle = P.roof;
    ctx.beginPath(); ctx.moveTo(x + 15, y - 40); ctx.lineTo(x + 32, y - 34); ctx.lineTo(x + 15, y - 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = windowColor();
    ctx.beginPath(); ctx.roundRect(x - 6, y + 2, 12, 14, [6, 6, 0, 0]); ctx.fill();
  }

  function drawMine(x, y, flash) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = flash ? A.flash : P.stone;
    ctx.beginPath(); ctx.moveTo(x - 24, y + 14); ctx.quadraticCurveTo(x, y - 34, x + 24, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = A.hpBg;
    ctx.beginPath(); ctx.roundRect(x - 9, y - 2, 18, 16, [9, 9, 0, 0]); ctx.fill();
    ctx.fillStyle = A.gold;
    ctx.beginPath(); ctx.arc(x - 16, y + 14, 5, 0, TAU); ctx.arc(x + 15, y + 15, 4, 0, TAU); ctx.fill();
  }

  function drawLumber(x, y, flash) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = flash ? A.flash : A.wood;
    ctx.beginPath(); ctx.roundRect(x - 18, y - 4, 36, 20, 5); ctx.fill();
    ctx.fillStyle = flash ? A.flash : A.forest;
    ctx.beginPath(); ctx.moveTo(x - 22, y - 2); ctx.lineTo(x, y - 26); ctx.lineTo(x + 22, y - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = A.woodDark;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 26 + i * 7, y + 16, 4, 0, TAU); ctx.fill(); }
  }

  function drawMason(x, y, flash) {
    shadow(x + 3, y + 14, 24, 8);
    ctx.fillStyle = flash ? A.flash : P.stone;
    ctx.beginPath(); ctx.roundRect(x - 18, y - 8, 36, 24, 4); ctx.fill();
    ctx.strokeStyle = alpha(THEME.ui.text, 0.25); ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 18, y); ctx.lineTo(x + 18, y); ctx.moveTo(x - 18, y + 8); ctx.lineTo(x + 18, y + 8);
    ctx.moveTo(x - 6, y - 8); ctx.lineTo(x - 6, y); ctx.moveTo(x + 6, y); ctx.lineTo(x + 6, y + 8);
    ctx.stroke();
    ctx.fillStyle = flash ? A.flash : P.roof;
    ctx.beginPath(); ctx.roundRect(x - 21, y - 16, 42, 9, 4); ctx.fill();
  }

  function drawTroopFallback(t) {
    ctx.fillStyle = t.hit > 0 ? A.flash : A.troop;
    ctx.beginPath(); ctx.arc(t.x, t.y, 10, 0, TAU); ctx.fill();
    ctx.strokeStyle = alpha(A.troopOutline, 0.8 * blend);
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = P.stone;
    ctx.beginPath(); ctx.arc(t.x, t.y - 7, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = A.gold;
    ctx.beginPath(); ctx.roundRect(t.x + 3, t.y - 3, 6, 9, 2); ctx.fill();
  }

  function drawTroops(state) {
    const size = THEME.troopSpriteSize;
    for (const t of state.troops) {
      ctx.globalAlpha = t.retreat ? 0.55 : 1;
      shadow(t.x + 2, t.y + 8, 10, 4);
      const path = state.slots[t.home]?.building?.path;
      const sprite = loadSprite(troopSpriteName(path));
      const drawn = drawSprite(ctx, sprite, t.x, t.y + 8 - size / 2, size);
      if (!drawn) drawTroopFallback(t);
      if (drawn && t.hit > 0) strikeLines(ctx, t.x, t.y - 8, t.hit, CONFIG.fx.hitFlash, A.flash);
      if (t.guard) {
        ctx.strokeStyle = A.gold;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, 14, 5, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      hpBar(t.x, t.y - size + 2, 18, t.hp / t.maxHp);
    }
  }

  function rallyFlag(x, y, z, color) {
    ctx.strokeStyle = A.woodDark; ctx.lineWidth = 3 / z;
    ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 30); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x + 20, y - 23); ctx.lineTo(x, y - 16); ctx.closePath(); ctx.fill();
    oval(ctx, x, y + 5, 7, 3, P.shadow);
  }

  /** Rally points: a flag by day; the chosen barracks shows its link, reach and the troops' engage circle. */
  function drawRally(state, rally, sel, z) {
    if (state.phase !== 'day') return;
    for (const s of state.slots) {
      if (s.rally && s.building?.type === 'barracks' && !s.building.ruined) rallyFlag(s.rally.x, s.rally.y, z, A.select);
    }
    const home = rally ? state.slots[rally.slot] : sel?.building?.type === 'barracks' ? sel : null;
    const point = rally?.preview ?? home?.rally;
    if (!home) return;
    if (rally) {
      ctx.setLineDash([12 / z, 9 / z]);
      ctx.strokeStyle = alpha(THEME.ui.panel, 0.7); ctx.lineWidth = 3 / z;
      ctx.beginPath(); ctx.arc(home.x, home.y, CONFIG.troops.rallyRange, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (!point) return;
    ctx.strokeStyle = A.select; ctx.fillStyle = alpha(A.select, 0.14); ctx.lineWidth = 3 / z;
    ctx.beginPath(); ctx.arc(point.x, point.y, CONFIG.troops.engageRadius, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.setLineDash([6 / z, 6 / z]);
    ctx.beginPath(); ctx.moveTo(home.x, home.y); ctx.lineTo(point.x, point.y); ctx.stroke();
    ctx.setLineDash([]);
    rallyFlag(point.x, point.y, z, A.gold);
  }

  function drawRuin(s) {
    ctx.fillStyle = A.ruin;
    for (let i = 0; i < 5; i++) {
      const ang = i * 1.7;
      ctx.beginPath(); ctx.roundRect(s.x + Math.cos(ang) * 11 - 6, s.y + Math.sin(ang) * 9 - 4, 12, 9, 3); ctx.fill();
    }
  }

  function drawBuilding(s, now) {
    const b = s.building;
    if (!b) { builtAt.delete(s.id); return; }
    if (b.ruined) { builtAt.delete(s.id); drawRuin(s); return; }
    let rec = builtAt.get(s.id);
    if (!rec || rec.type !== b.type || rec.level !== b.level || rec.path !== b.path) {
      rec = { type: b.type, level: b.level, path: b.path, t0: primed ? now : now - BUILD_ANIM };
      builtAt.set(s.id, rec);
    }
    const k = Math.min(1, (now - rec.t0) / BUILD_ANIM);
    const flash = b.hit > 0;
    ctx.save();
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
    if (blend > 0.05) {
      // At night each building stands in the warm light of its windows (no plot ring).
      oval(ctx, s.x, s.y + 8, 30, 18, alpha(THEME.landscape.lamp, 0.26 * blend));
    }
    if (b.type === 'house') {
      if (flash || !drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 6, 61)) drawHouse(s.x, s.y, flash);
    }
    else if (b.type === 'archer') {
      if (!drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64)) {
        drawTower(s.x, s.y, flash);
        oval(ctx, s.x, s.y - 6, 11, 9, P.stone);
        archerBow(ctx, s.x, s.y - 6, 10);
      }
    }
    else if (b.type === 'mage') {
      if (!drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64)) {
        drawTower(s.x, s.y, flash, b.path === 'fire' ? A.fire : b.path === 'frost' ? A.towerTop : A.grove);
        ctx.fillStyle = A.grove;
        ctx.beginPath(); ctx.moveTo(s.x, s.y - 23); ctx.lineTo(s.x + 9, s.y - 8);
        ctx.lineTo(s.x, s.y + 1); ctx.lineTo(s.x - 9, s.y - 8); ctx.closePath(); ctx.fill();
      }
    } else if (b.type === 'farm') {
      if (flash || !drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64)) {
        ctx.fillStyle = A.forest;
        ctx.beginPath(); ctx.roundRect(s.x - 25, s.y + 4, 50, 17, 6); ctx.fill();
        drawHouse(s.x, s.y - 9, flash);
        ctx.fillStyle = A.gold;
        for (let i = -2; i <= 2; i++) ctx.fillRect(s.x + i * 9 - 2, s.y + 10, 4, 8);
      }
    } else if (b.type === 'palisade') {
      // A stone wall line is drawn whole by drawWallLine; its road sections only flash when hit.
      if (flash || !(s.wallLine && b.path === 'stone' && b.level >= 2)) drawPalisade(s, flash, b.path);
    }
    else if (b.type === 'gate') drawGate(s, flash);
    else if (b.type === 'fireTrap') drawTrap(s);
    else if (b.type === 'barracks') {
      if (!drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 3, 66)) drawBarracks(s.x, s.y, flash);
    }
    else if (b.type === 'mine') {
      if (flash || !drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 64)) drawMine(s.x, s.y, flash);
    }
    else if (b.type === 'lumber') {
      if (flash || !drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 5, 61)) drawLumber(s.x, s.y, flash);
    }
    else if (b.type === 'mason' && (flash || !drawBuildingSprite(ctx, b.type, b.path, s.x, s.y - 4, 64))) {
      drawMason(s.x, s.y, flash);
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
    const stage = castleProjectLevel(state);
    const yard = K.yard[stage];
    const yardY = R * 0.42;
    // The yard: trodden earth for the wooden tower, a paved court with a stone rim for the castle.
    oval(ctx, 0, yardY, yard, yard * 0.6, stage < 2 ? P.road : P.stone);
    if (stage >= 1) {
      ctx.strokeStyle = stage < 2 ? P.stone : P.roadEdge; ctx.lineWidth = stage + 2;
      ctx.beginPath(); ctx.ellipse(0, yardY, yard, yard * 0.6, 0, 0, TAU); ctx.stroke();
    }
    const size = R * K.size[stage];
    const spriteY = -size * 0.105;
    const barY = yardY + yard * 0.6 + 8;
    const sprite = keepSprites[stage];
    const drawn = drawSprite(ctx, sprite, 0, spriteY, size) || drawSprite(ctx, castleSprite, 0, spriteY, size);
    if (!drawn) {
      // Canvas keep: the same stone tower, scaled with the stage.
      const k = K.size[stage] / K.size[1];
      ctx.save(); ctx.scale(k, k);
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      ctx.fillStyle = flash ? A.flash : stage === 0 ? A.wood : P.stone;
      ctx.beginPath(); ctx.roundRect(-R * 0.8, -R * 0.8, R * 1.6, R * 1.6, 8); ctx.fill();
      for (const [dx, dy] of corners) { ctx.beginPath(); ctx.arc(dx * R * 0.8, dy * R * 0.8, R * 0.34, 0, TAU); ctx.fill(); }
      ctx.fillStyle = P.roof;
      for (const [dx, dy] of corners) { ctx.beginPath(); ctx.arc(dx * R * 0.8, dy * R * 0.8, R * 0.18, 0, TAU); ctx.fill(); }
      ctx.fillStyle = A.towerTop;
      ctx.beginPath(); ctx.moveTo(-R * 0.5, -R * 0.05); ctx.quadraticCurveTo(0, -R * 0.95, R * 0.5, -R * 0.05); ctx.closePath(); ctx.fill();
      ctx.fillStyle = windowColor();
      ctx.beginPath(); ctx.roundRect(-R * 0.12, R * 0.08, R * 0.24, R * 0.32, [R * 0.12, R * 0.12, 0, 0]); ctx.fill();
      ctx.restore();
    } else if (flash) strikeLines(ctx, 0, 0, state.castle.hit, CONFIG.fx.hitFlash, A.fire);
    // Torches along the front of the yard burn at night; every stage adds some.
    if (blend > 0.05) {
      const n = K.torches[stage];
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.12 + 0.76 * (n === 1 ? 0.5 : i / (n - 1)));
        const x = Math.cos(a) * yard; const y = yardY + Math.sin(a) * yard * 0.6;
        const flicker = 0.85 + 0.15 * Math.sin(now * 9 + i * 2.1);
        ctx.globalAlpha = blend * 0.55 * flicker;
        ctx.drawImage(glow, x - 30, y - 42, 60, 60);
        ctx.globalAlpha = blend;
        ctx.fillStyle = A.woodDark; ctx.fillRect(x - 1.5, y - 12, 3, 14);
        oval(ctx, x, y - 15, 3 * flicker, 5 * flicker, A.fire);
        ctx.globalAlpha = 1;
      }
    }
    hpBar(0, barY, 70 + stage * 10, state.castle.hp / state.castle.maxHp);
    if (state.campaign === 'citadel') drawCastleRank(stage, barY - 14);
  }

  function drawCastleRank(current, radius) {
    const max = CONFIG.campaigns.citadel.targetLevel;
    for (let i = 0; i < max; i++) oval(ctx, (i - (max - 1) / 2) * 12, radius + 27, 5, 5,
      i < current ? A.gold : A.woodDark);
  }

  // --- Enemies, missiles, effects ----------------------------------------------------

  function drawEnemies(state) {
    for (const e of state.enemies) {
      const def = CONFIG.enemies[e.type];
      const body = CONFIG.map.slotRadius * (def.boss ? 1.55 : e.type === 'ogre' || e.type === 'ram' ? 1.2
        : e.type === 'wolf' || e.type === 'bat' ? 0.7 : 1);
      if (def.boss) {
        ctx.strokeStyle = alpha(A.eye, 0.8);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, body * 1.3, 0, TAU); ctx.stroke();
      }
      shadow(e.x + 2, e.y + 10, body * 0.75, 5);
      const sprite = enemySprites[e.type];
      const size = THEME.enemySpriteSize[e.type];
      const light = THEME.battleLight;
      const radius = (size ?? body * 2) * light.enemyRadius;
      if (blend) {
        ctx.globalAlpha = light.enemyOpacity * blend;
        ctx.drawImage(glow, e.x - radius, e.y - radius + light.enemyOffset, radius * 2, radius * 2);
        ctx.globalAlpha = 1;
      }
      if (sprite?.complete && sprite.naturalWidth > 0) {
        ctx.save();
        ctx.translate(e.x, e.y);
        // The supplied silhouettes look left. Mirror horizontally as they travel right.
        if (e.ux > 0) ctx.scale(-1, 1);
        drawSprite(ctx, sprite, 0, -6, size);
        ctx.restore();
        if (e.hit > 0) strikeLines(ctx, e.x, e.y, e.hit, CONFIG.fx.hitFlash, A.fire);
        hpBar(e.x, e.y - size / 2 - 8, body, e.hp / e.maxHp);
        continue;
      }
      ctx.fillStyle = e.hit > 0 ? A.flash : P.enemy;
      ctx.strokeStyle = alpha(A.hostileOutline, 0.3 + 0.6 * blend);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (def.flying) {
        ctx.moveTo(e.x, e.y + body * 0.5);
        ctx.lineTo(e.x - body * 1.4, e.y - body);
        ctx.quadraticCurveTo(e.x - body * 0.5, e.y - body * 0.55, e.x, e.y - body * 0.13);
        ctx.quadraticCurveTo(e.x + body * 0.5, e.y - body * 0.55, e.x + body * 1.4, e.y - body);
        ctx.closePath();
      } else if (e.type === 'hydra') {
        ctx.ellipse(e.x, e.y + body * 0.25, body * 1.13, body * 0.65, 0, 0, TAU);
      } else if (e.type === 'ram') {
        ctx.roundRect(e.x - body, e.y - body * 0.45, body * 2, body * 1.1, body * 0.2);
      } else if (e.type === 'wolf') {
        ctx.ellipse(e.x, e.y, body, body * 0.55, Math.atan2(e.uy, e.ux), 0, TAU);
      } else {
        ctx.moveTo(e.x, e.y - body * 0.7);
        ctx.quadraticCurveTo(e.x - body, e.y - body * 0.5, e.x - body, e.y + body * 0.65);
        ctx.quadraticCurveTo(e.x, e.y + body * 1.15, e.x + body, e.y + body * 0.65);
        ctx.quadraticCurveTo(e.x + body, e.y - body * 0.5, e.x, e.y - body * 0.7);
        ctx.closePath();
      }
      ctx.fill(); ctx.stroke();
      if (e.type === 'ram') {
        oval(ctx, e.x - body * 0.65, e.y + body * 0.65, body * 0.28, body * 0.25, A.woodDark);
        oval(ctx, e.x + body * 0.65, e.y + body * 0.65, body * 0.28, body * 0.25, A.woodDark);
        drawEnemyTool(e.x, e.y + body * 0.12, body, A.wood, A.towerTop);
        hpBar(e.x, e.y - body * 1.75, body, e.hp / e.maxHp);
        continue;
      }
      if (e.type === 'hydra') {
        drawHydraHeads(e.x, e.y, body);
        hpBar(e.x, e.y - body * 1.75, body, e.hp / e.maxHp);
        continue;
      }
      ctx.fillStyle = e.hit > 0 ? A.flash : THEME.painted.enemyCowl;
      ctx.beginPath(); ctx.arc(e.x, e.y - body * 0.67, body * 0.64, 0, TAU);
      ctx.fill(); ctx.stroke();
      const ex = e.x + e.ux * 5; const ey = e.y - body * 0.67 + e.uy * 5;
      ctx.fillStyle = A.eye;
      ctx.beginPath();
      ctx.arc(ex - e.uy * 4, ey + e.ux * 4, 2.5, 0, TAU);
      ctx.arc(ex + e.uy * 4, ey - e.ux * 4, 2.5, 0, TAU);
      ctx.fill();
      if (e.type === 'wolf') {
        ctx.fillStyle = P.enemy;
        for (let side = -1; side <= 1; side += 2) {
          ctx.beginPath();
          ctx.moveTo(e.x + side * body * 0.2, e.y - body * 0.85);
          ctx.lineTo(e.x + side * body * 0.72, e.y - body * 1.55);
          ctx.lineTo(e.x + side * body * 0.82, e.y - body * 0.62);
          ctx.closePath(); ctx.fill();
        }
      }
      if (e.type === 'raider') drawEnemyTool(e.x + body * 0.76, e.y, body * 0.7, A.arrowShaft, A.wood);
      else if (e.type === 'ogre') drawEnemyTool(e.x + body * 0.72, e.y, body, A.woodDark, P.stone);
      else if (def.support) drawEnemyTool(e.x + body * 0.82, e.y - body * 0.27, body, A.wood, A.eye);
      else if (e.type === 'king') drawEnemyCrown(e.x, e.y - body * 1.1, body);
      else if (e.type === 'darkness') softHalo(e.x, e.y - body * 0.45, body * 0.8);
      if (def.arrowDamageFactor !== undefined) drawShield(e, body);
      hpBar(e.x, e.y - body * 1.75, body, e.hp / e.maxHp);
    }
  }

  function drawHydraHeads(x, y, body) {
    ctx.lineCap = 'round';
    ctx.lineWidth = body * 0.4;
    ctx.strokeStyle = P.enemy;
    for (let side = -1; side <= 1; side++) {
      const headX = x + body * 0.6 * side;
      const headY = y - body * (1.17 - Math.abs(side) * 0.28);
      ctx.beginPath();
      ctx.moveTo(x, y + body * 0.3);
      ctx.quadraticCurveTo(headX, y - body * 0.15, headX, headY);
      ctx.stroke();
      oval(ctx, headX, headY, body * 0.23, body * 0.3, THEME.painted.enemyCowl);
      oval(ctx, headX, headY - body * 0.08, body * 0.07, body * 0.12, A.eye);
    }
  }

  function softHalo(x, y, radius) {
    oval(ctx, x, y, radius, radius, softLight(ctx, x, y, radius, alpha(A.eye, 0.42)));
  }

  function drawEnemyTool(x, y, body, shaft, head) {
    ctx.strokeStyle = shaft;
    ctx.lineWidth = Math.max(2.5, body * 0.24);
    ctx.beginPath();
    ctx.moveTo(x - body * 0.3, y + body * 0.66);
    ctx.lineTo(x + body * 0.35, y - body * 0.72);
    ctx.stroke();
    oval(ctx, x + body * 0.35, y - body * 0.72, body * 0.24, body * 0.29, head);
  }

  function drawEnemyCrown(x, y, body) {
    ctx.fillStyle = A.gold;
    ctx.beginPath();
    ctx.moveTo(x - body * 0.5, y - body * 0.4);
    ctx.lineTo(x - body * 0.2, y - body * 0.17);
    ctx.lineTo(x, y - body * 0.45);
    ctx.lineTo(x + body * 0.2, y - body * 0.17);
    ctx.lineTo(x + body * 0.5, y - body * 0.4);
    ctx.lineTo(x + body * 0.33, y + body * 0.08);
    ctx.lineTo(x - body * 0.33, y + body * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  function drawShield(enemy, body) {
    const x = enemy.x + enemy.ux * body * 0.46;
    const y = enemy.y + enemy.uy * body * 0.38 + body * 0.12;
    ctx.fillStyle = A.towerTop;
    ctx.strokeStyle = A.arrowShaft;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - body * 0.56, y - body * 0.5);
    ctx.lineTo(x + body * 0.56, y - body * 0.5);
    ctx.quadraticCurveTo(x + body * 0.5, y + body * 0.52, x, y + body * 0.82);
    ctx.quadraticCurveTo(x - body * 0.5, y + body * 0.52, x - body * 0.56, y - body * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    oval(ctx, x, y, body * 0.15, body * 0.15, A.gold);
  }

  function drawProjectiles(state) {
    ctx.strokeStyle = blend > 0.5 ? A.arrowShaft : THEME.ui.text;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const p of state.projectiles) {
      const dx = p.tx - p.x; const dy = p.ty - p.y;
      const d = Math.hypot(dx, dy) || 1;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - (dx / d) * 12, p.y - (dy / d) * 12);
    }
    ctx.stroke();
  }

  function drawStrikes(state, z) {
    for (const s of state.strikes) {
      const k = 1 - s.t / s.max;
      ctx.strokeStyle = alpha(A.fire, 0.85);
      ctx.lineWidth = 3 / z;
      ctx.setLineDash([10 / z, 8 / z]);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      // A few glowing embers fall softly into the circle.
      ctx.fillStyle = A.fire;
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + s.x * 0.01;
        const r = s.radius * (0.2 + ((i * 37) % 70) / 100);
        const tx = s.x + Math.cos(a) * r; const ty = s.y + Math.sin(a) * r;
        const h = (1 - k) * 160;
        ctx.globalAlpha = 0.4 + 0.6 * k;
        ctx.beginPath(); ctx.arc(tx - h * 0.3, ty - h, 4.5, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawFx(state) {
    for (const f of state.fx) {
      const k = f.t / f.max;
      if (f.kind === 'blast' || f.kind === 'magic' || f.kind === 'frost') {
        const color = f.kind === 'frost' ? A.towerTop : f.kind === 'magic' ? A.grove : A.light;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, alpha(color, 0.75 * k));
        g.addColorStop(1, alpha(color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.1 - 0.1 * k), 0, TAU); ctx.fill();
      } else if (f.kind === 'death') {
        ctx.fillStyle = alpha(THEME.day.enemy, 0.45 * k);
        ctx.beginPath(); ctx.arc(f.x, f.y, 8 + (1 - k) * 12, 0, TAU); ctx.fill();
      } else if (f.kind === 'collapse') {
        ctx.fillStyle = alpha(THEME.day.fog, 0.6 * k);
        ctx.beginPath(); ctx.arc(f.x, f.y, 20 + (1 - k) * 30, 0, TAU); ctx.fill();
      }
    }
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
    const range = def?.range ?? def?.guardRange ?? def?.blastRadius;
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

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    applyCamera(ctx, cam, dpr);

    ensureStatic(state);
    drawClouds(now);
    drawNightRoads(state);
    drawLights(state);
    const terrain = terrainOf(state);
    drawVillageGround(ctx, state, terrain, now, blend, glow);
    drawPreviewPaths(state);
    drawAttackCamps(state, now);
    const sel = view.selectedSlot != null ? state.slots[view.selectedSlot] : null;
    if (sel) drawRange(state, sel);
    if (sel) drawSelection(sel, z);
    // Draw each wall line once (it stands while one of its road sections stands).
    for (const s of state.slots) {
      const line = s.wallLine;
      if (!line || line.parts.find(id => isRoadBarrierSlot(state, id)) !== s.id) continue;
      drawWallLine(ctx, line, blend, glow, s.building);
    }
    for (const s of state.slots) drawBuilding(s, now);
    drawVillageAir(ctx, state, now, blend, terrain);
    drawDetours(state, z);
    if (view.placement) drawHillChoices(terrain, view.placement, z, now);
    const blocked = view.placement?.blocked;
    if (view.placement && (blocked || view.placement.preview) && !view.placement.wallLine
      && CONFIG.buildings[view.placement.type].slot !== 'wall') {
      const at = blocked ?? view.placement.preview;
      drawFootprint(ctx, terrain, at.x, at.y, !blocked, z);
    }
    if (view.placement?.wallLine) {
      const line = view.placement.wallLine;
      ctx.beginPath(); ctx.moveTo(line.start.x, line.start.y); ctx.lineTo(line.end.x, line.end.y);
      ctx.strokeStyle = A.select; ctx.lineWidth = 4 / z; ctx.stroke();
    }
    for (const { pathId, detour } of view.placement?.detours ?? []) {
      if (detour && walkersAround(state, pathId, detour).length) strokeDetour(detour, alpha(A.preview, 0.9), z);
    }
    const preview = view.placement?.preview;
    if (preview) {
      const { x, y, kind, ux, uy } = preview;
      const { type, links = [] } = view.placement;
      const baseRange = CONFIG.buildings[type].range ?? CONFIG.buildings[type].guardRange ?? CONFIG.buildings[type].blastRadius;
      const bonus = links.find(({ beneficiary, rule }) => beneficiary === type && rule.effect === 'range')?.rule.amount ?? 0;
      const ground = view.placement.ground;
      const lift = ground?.active && ground.effect === 'range' ? ground.amount : 0;
      const radius = baseRange ? baseRange + bonus + lift : CONFIG.placement.spacing / 2;
      if (ground?.active) drawBadge(x, y - 58, '✓ ' + ground.label + ' +' + ground.amount + ' ' + ground.unit, z, THEME.ui.text, THEME.ui.panel);
      ctx.strokeStyle = A.select;
      ctx.fillStyle = alpha(A.select, 0.14);
      ctx.lineWidth = 3 / z;
      ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      if (kind === 'wall') {
        ctx.moveTo(x - uy * CONFIG.map.slotRadius, y + ux * CONFIG.map.slotRadius);
        ctx.lineTo(x + uy * CONFIG.map.slotRadius, y - ux * CONFIG.map.slotRadius);
      } else {
        ctx.arc(x, y, CONFIG.map.slotRadius, 0, TAU);
      }
      ctx.stroke();
      ctx.strokeStyle = THEME.painted.groveDay;
      ctx.lineWidth = 3 / z;
      for (const { partner, rule } of links) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(partner.x, partner.y);
        ctx.stroke();
        drawBadge((x + partner.x) / 2, (y + partner.y) / 2, synergyText(rule, true), z, THEME.ui.text, THEME.ui.panel);
      }
    }
    drawRally(state, view.rally, sel, z);
    drawCastle(state, now);
    drawTroops(state);
    drawEnemies(state);
    drawProjectiles(state);
    drawStrikes(state, z);
    drawFx(state);
    drawFireflies(now);
    drawCoins(now);
    // The ring goes first: road signs stay readable on top of it.
    if (view.weak && state.phase === 'day') drawWeakPoint(view.weak, now, z);
    drawPreviewBadges(state, z, hudEdge, view.attackEdges);
    primed = true;
  }

  /** Forget render-only memory (new game / loaded save). */
  function reset() {
    primed = false;
    builtAt.clear();
    coins.length = 0;
    lastPhase = null;
    statKey = '';
  }

  return { resize, draw, reset };
}
