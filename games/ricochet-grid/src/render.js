// Draws the field. Reads the state, never changes it. Glow comes from pre-rendered sprites and from
// drawing a line three times with 'lighter' – no shadowBlur and no filter inside the frame loop (ART.md).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { ROLE_GLYPH, UNIT_GLYPH, ENEMY_GLYPH, ENEMY_LINE, KEY_GLYPH, MOD_GLYPH, NODE_GLYPH, CORE_MARK, ARCHIVE_GLYPH, hexagon, tierMarks } from './glyphs.js';
import { advance, touch } from './sim/units.js';
import { placeable } from './sim/mods.js';
import { nodeInfo } from './sim/tree.js';
import { TRAIL, NUM_TIME } from './fx.js';
import { waveDef } from './sim/waves.js';
import { EDGES, lineReach, eightPoint } from './sim/state.js';

const { w: W, h: H, cell: CELL } = CONFIG.field;
const CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
const SEGMENTS = 20;               // integrity ring
const RIPPLE_TIME = 0.2, RIPPLE_RUN = 120;
const PART_COLOR = [THEME.ember, THEME.ion, THEME.volt, THEME.rose];
const FACES = { runner: 1, divider: 1, half: 1, shield: 1, ram: 1, jumper: 1, thief: 1 }; // enemies that look where they walk
export const path = new Float32Array(256); // scratch: preview polyline (x/y pairs)
const marks = new Uint8Array(128);         // 1 = this point of the preview is a bounce
const probe = { type: 'weaver', x: 0, y: 0, ang: 0, ha: 0 }; // scratch: a point on the figure of eight

const ghost = { type: 'runner', x: 0, y: 0, vx: 0, vy: 0 }; // scratch: a unit that runs ahead for the preview
const COUNTER_X = W - 64, COUNTER_Y = 54;      // where the light counter of the HUD sits (field px)
const NUM_FONT = `300 20px ${THEME.fontNum}`;
const NUM_TEXT = Array.from({ length: 100 }, (_, i) => `+${i}`); // no string is built per frame
const numText = (v) => NUM_TEXT[v < 100 ? v | 0 : 99];
export const HANDLE = 84;          // distance of the aim handle from a unit (Leitstand)
const ZOOM = CONFIG.units.runner.r / 14; // signs of the units are drawn this much larger than their 24 px raster
const CORE = CONFIG.core.r, RING = CORE + 16, P = CONFIG.pulse, F = CONFIG.flick;

/**
 * First bounces of a bouncer, with the same code the sim moves it (frame, mirror walls, inner ring).
 * From its home by default, or from (x, y) in direction `a` (a flick in a wave).
 * Fills `path` with x/y pairs, returns the number of points.
 */
export function previewPath(u, state, bounces = 3, x = u.hx, y = u.hy, a = u.ha) {
  ghost.type = u.type; ghost.x = x; ghost.y = y;
  ghost.vx = Math.cos(a) * u.spd; ghost.vy = Math.sin(a) * u.spd;
  let n = 0, done = 0, stub = 0;
  const bent = !!state.rt.m.curve; // a curved course needs points between the bounces
  marks.fill(0);
  path[n++] = ghost.x; path[n++] = ghost.y;
  for (let i = 0; i < 900 && n < path.length - 2; i++) {
    const side = advance(ghost, state);
    if (done > bounces - 1 && (stub += u.spd / CONFIG.tickRate) > 70) break; // a short stub shows where it goes after the last bounce
    if (side >= 0) { marks[n / 2] = 1; path[n++] = touch.x; path[n++] = touch.y; done++; }
    else if (bent && i % 8 === 7) { path[n++] = ghost.x; path[n++] = ghost.y; }
  }
  path[n++] = ghost.x; path[n++] = ghost.y;
  return n / 2;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let k = 1, ox = 0, oy = 0, pw = 0, ph = 0; // device px per field px, field origin in device px, canvas size
  let bg = null;
  let sprites = null;
  const view = { x: 0, y: 0, w: 0, h: 0, scale: 1 }; // field rectangle in CSS px (for the DOM layer)

  function sprite(half, line, color, hot, draw, blur = 12, zoom = 1) {
    half *= zoom; line /= zoom;
    const px = Math.ceil(half * 2 * k);
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.translate(px / 2, px / 2); g.scale(k * zoom, k * zoom);
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = color; g.lineWidth = line; g.shadowColor = color;
    g.beginPath(); draw(g);
    g.shadowBlur = blur * k; g.stroke();
    g.shadowBlur = blur * 0.42 * k; g.stroke();
    g.shadowBlur = 0; g.strokeStyle = hot; g.lineWidth = line * 0.45; g.stroke();
    return { c, half };
  }

  function buildSprites() {
    const s = { unit: {}, enemy: {}, flash: {}, tier: [] };
    for (let t = 2; t <= CONFIG.tier.max; t++) s.tier[t] = sprite(18, 2.6, THEME.ion, THEME.ionHot, (g) => tierMarks(g, t), 12, ZOOM);
    for (const t of Object.keys(UNIT_GLYPH)) s.unit[t] = sprite(28, 3, THEME.ion, THEME.ionHot, UNIT_GLYPH[t], 14, ZOOM);
    for (const t of Object.keys(ENEMY_GLYPH)) {
      const r = CONFIG.enemies[t].r;
      const boss = CONFIG.enemies[t].rose; // rose = elite and bosses only
      // Small enemies come in hundreds: a tighter glow keeps their sprites small (fill rate at 250 enemies).
      const blur = r < 10 ? 6 : 12, half = r < 10 ? r * 1.2 + 8 : r + 14;
      s.enemy[t] = sprite(half, ENEMY_LINE[t], boss ? THEME.rose : THEME.ember, boss ? '#ffd0e2' : THEME.emberHot, (g) => ENEMY_GLYPH[t](g, r), blur);
      s.flash[t] = sprite(half, ENEMY_LINE[t] + 1, '#ffffff', '#ffffff', (g) => ENEMY_GLYPH[t](g, r), blur);
    }
    s.shard = sprite(12, 2.2, THEME.volt, '#fff6d0', (g) => { g.moveTo(0, -5); g.lineTo(3.6, 0); g.lineTo(0, 5); g.lineTo(-3.6, 0); g.closePath(); }, 12, 1.5);
    s.spark = sprite(16, 3, THEME.ionHot, '#ffffff', (g) => { g.moveTo(0, 0); g.lineTo(0.01, 0); });
    return s;
  }

  function buildBackground() {
    const c = document.createElement('canvas');
    c.width = pw; c.height = ph;
    const g = c.getContext('2d');
    g.fillStyle = THEME.void; g.fillRect(0, 0, pw, ph);
    g.setTransform(k, 0, 0, k, ox, oy);
    // Fine grid, every fifth line brighter.
    for (const [every, color] of [[1, THEME.grid], [5, THEME.gridHi]]) {
      g.beginPath();
      for (let i = 0; i * CELL <= W; i += every) { g.moveTo(i * CELL, 0); g.lineTo(i * CELL, H); }
      for (let j = 0; j * CELL <= H; j += every) { g.moveTo(0, j * CELL); g.lineTo(W, j * CELL); }
      g.strokeStyle = color; g.lineWidth = 1 / k; g.stroke();
    }
    // Soft halo around the core, vignette towards the frame.
    const halo = g.createRadialGradient(CX, CY, 0, CX, CY, 360);
    halo.addColorStop(0, 'rgba(92,242,255,0.10)'); halo.addColorStop(1, 'rgba(92,242,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    const vig = g.createRadialGradient(CX, CY, H * 0.45, CX, CY, W * 0.72);
    vig.addColorStop(0, 'rgba(4,6,11,0)'); vig.addColorStop(1, 'rgba(4,6,11,0.82)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
    return c;
  }

  let sharp = CONFIG.render.sharp[0]; // highest device pixel ratio the canvas uses (lowered when frames get slow)
  /** Frames are slow: draw with fewer pixels. Returns false when there is nothing left to lower. */
  function lower() {
    const next = CONFIG.render.sharp.find(v => v < Math.min(sharp, window.devicePixelRatio || 1));
    if (!next) return false;
    sharp = next;
    resize();
    return true;
  }

  function resize() {
    const dpr = Math.min(sharp, window.devicePixelRatio || 1);
    const vw = window.innerWidth, vh = window.innerHeight;
    pw = canvas.width = Math.round(vw * dpr); ph = canvas.height = Math.round(vh * dpr);
    const scale = Math.min(vw / W, vh / H);
    k = scale * dpr;
    view.scale = scale; view.w = W * scale; view.h = H * scale;
    view.x = (vw - view.w) / 2; view.y = (vh - view.h) / 2;
    ox = view.x * dpr; oy = view.y * dpr;
    bg = buildBackground();
    sprites = buildSprites();
  }

  function put(sp, x, y, ang, size = 1) {
    const c = Math.cos(ang) * k * size, s = Math.sin(ang) * k * size;
    ctx.setTransform(c, s, -s, c, ox + x * k, oy + y * k);
    ctx.drawImage(sp.c, -sp.half, -sp.half, sp.half * 2, sp.half * 2);
  }

  /** Strokes the current path three times: wide and faint, medium, sharp. */
  function glowStroke(color, hot, width, alpha = 1) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.08 * alpha; ctx.lineWidth = width * 5; ctx.stroke();
    ctx.globalAlpha = 0.22 * alpha; ctx.lineWidth = width * 2.6; ctx.stroke();
    ctx.strokeStyle = hot;
    ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawFrame(state, fx, time, shop, I) {
    ctx.beginPath(); ctx.rect(1, 1, W - 2, H - 2);
    glowStroke(THEME.ionDim, THEME.ionDim, 1.5);
    if (I > 0.5) { // Gegen-Kern: the frame has closed in
      ctx.beginPath(); ctx.rect(1 + I, 1 + I, W - 2 - 2 * I, H - 2 - 2 * I);
      glowStroke(THEME.rose, '#ffd0e2', 1.6, 0.9);
    }
    // Workshop: the edges of the next wave glow, three chevrons point inwards.
    if (shop) {
      const pulse = 0.55 + 0.25 * Math.sin(time * 2.2);
      const edges = waveDef(state.wave, state.danger).edges;
      ctx.beginPath();
      for (let i = 0; i < edges.length; i++) {
        const e = EDGES.indexOf(edges[i]);
        const horiz = e === 0 || e === 2, at = e === 0 ? 1 : e === 2 ? H - 1 : e === 1 ? W - 1 : 1;
        if (horiz) { ctx.moveTo(W * 0.08, at); ctx.lineTo(W * 0.92, at); } else { ctx.moveTo(at, H * 0.08); ctx.lineTo(at, H * 0.92); }
        const inx = e === 3 ? 1 : e === 1 ? -1 : 0, iny = e === 0 ? 1 : e === 2 ? -1 : 0;
        // Two groups of three chevrons per edge, at 30 % and 70 % of its length (the middle belongs to the HUD).
        for (let c = 0; c < 6; c++) {
          const d = 16 + (c % 3) * 11 + ((time * 14) % 11), share = c < 3 ? 0.3 : 0.7;
          const mx = horiz ? W * share : at + inx * d, my = horiz ? at + iny * d : H * share;
          ctx.moveTo(mx - (horiz ? 9 : inx * 6), my - (horiz ? iny * 6 : 9));
          ctx.lineTo(mx, my);
          ctx.lineTo(mx + (horiz ? 9 : -inx * 6), my + (horiz ? -iny * 6 : 9));
        }
      }
      glowStroke(THEME.ember, THEME.ember, 1.6, pulse);
    }
    // Bounce: the frame lights up and a small wave runs along it to both sides.
    for (const r of fx.ripples) {
      if (r.t >= RIPPLE_TIME) continue;
      const p = r.t / RIPPLE_TIME, run = RIPPLE_RUN * (1 - (1 - p) * (1 - p)), horiz = r.side === 0 || r.side === 2;
      const band = r.side === 4 ? state.bands[r.wall] : null;
      if (r.side === 4 && !band) continue;
      const lo = 1 + I, x = r.side > 3 ? r.x : Math.min(W - lo, Math.max(lo, r.x)), y = r.side > 3 ? r.y : Math.min(H - lo, Math.max(lo, r.y));
      ctx.beginPath();
      for (let dir = -1; dir <= 1; dir += 2) {
        const a = run * dir, b = (run - 46 * (1 - p)) * dir;
        if (band) { // a mirror wall: the wave runs along the wall and ends at its ends
          const ang = band.a * CONFIG.band.step, tx = Math.cos(ang), ty = Math.sin(ang), half = CONFIG.band.len / 2;
          const s = (x - band.x) * tx + (y - band.y) * ty, sa = clamp(s + a, -half, half), sb = clamp(s + b, -half, half);
          ctx.moveTo(band.x + tx * sa, band.y + ty * sa); ctx.lineTo(band.x + tx * sb, band.y + ty * sb);
        } else if (r.side === 5) { // the inner ring: the wave runs along the ring
          const R = CONFIG.innerRing, th = Math.atan2(y - CY, x - CX);
          ctx.moveTo(CX + Math.cos(th + a / R) * R, CY + Math.sin(th + a / R) * R); ctx.arc(CX, CY, R, th + a / R, th + b / R, dir > 0);
        } else if (horiz) { ctx.moveTo(clamp(x + a, lo, W - lo), y); ctx.lineTo(clamp(x + b, lo, W - lo), y); }
        else { ctx.moveTo(x, clamp(y + a, lo, H - lo)); ctx.lineTo(x, clamp(y + b, lo, H - lo)); }
      }
      glowStroke(THEME.ion, THEME.ionHot, 3, 1 - p);
      ctx.globalAlpha = (1 - p) * (1 - p);
      put(sprites.spark, x, y, 0, 1 + p);
      ctx.setTransform(k, 0, 0, k, ox, oy);
      ctx.globalAlpha = 1;
    }
    // Core hit: the whole frame flashes ember.
    if (fx.coreHit < 0.3) {
      ctx.beginPath(); ctx.rect(1, 1, W - 2, H - 2);
      glowStroke(THEME.ember, THEME.emberHot, 2.5, 1 - fx.coreHit / 0.3);
    }
  }

  function drawCore(state, fx, time) {
    const r = CORE;
    const breath = 0.5 + 0.5 * Math.sin((time * TAU) / 3);
    const dead = state.phase === 'lost';
    if (!dead) { // the mark of the core breathes (Prisma: a small hexagon, as before)
      ctx.beginPath();
      if (state.kind === 'prisma') hexagon(ctx, CX, CY, r * (0.42 + 0.1 * breath));
      else { const z = 2.5 + 0.3 * breath; ctx.translate(CX, CY); ctx.scale(z, z); CORE_MARK[state.kind](ctx); ctx.setTransform(k, 0, 0, k, ox, oy); }
      ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.25 + 0.35 * breath; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath(); hexagon(ctx, CX, CY, r);
    if (dead) glowStroke(THEME.ember, THEME.ember, 2, 0.5); else glowStroke(THEME.ion, THEME.ionHot, 2.2);
    // Integrity ring: one segment per 5 %. Lost segments stay as a faint track.
    const alive = Math.ceil((state.core.hp / state.core.maxHp) * SEGMENTS), gap = 0.07, span = TAU / SEGMENTS;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = alive; i < SEGMENTS; i++) { const a = -Math.PI / 2 + i * span; ctx.moveTo(CX + Math.cos(a + gap) * RING, CY + Math.sin(a + gap) * RING); ctx.arc(CX, CY, RING, a + gap, a + span - gap); }
    ctx.strokeStyle = fx.coreHit < 0.4 ? THEME.ember : THEME.gridHi;
    ctx.globalAlpha = fx.coreHit < 0.4 ? 1 - fx.coreHit / 0.5 : 1; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i < alive; i++) { const a = -Math.PI / 2 + i * span; ctx.moveTo(CX + Math.cos(a + gap) * RING, CY + Math.sin(a + gap) * RING); ctx.arc(CX, CY, RING, a + gap, a + span - gap); }
    glowStroke(THEME.ion, THEME.ion, 3, alive <= SEGMENTS * 0.3 ? 0.65 + 0.35 * Math.sin(time * 9) : 0.9);
    // Shield: one short hot arc per hit it still takes this wave (in the workshop: per hit of the next wave).
    const shield = state.phase === 'wave' ? state.rt.shield : state.rt.m.shield || 0;
    if (shield > 0) {
      ctx.beginPath();
      for (let i = 0; i < shield; i++) { const a = -Math.PI / 2 + (i - (shield - 1) / 2) * 0.5; ctx.moveTo(CX + Math.cos(a - 0.18) * (RING + 22), CY + Math.sin(a - 0.18) * (RING + 22)); ctx.arc(CX, CY, RING + 22, a - 0.18, a + 0.18); }
      glowStroke(THEME.ionHot, THEME.ionHot, 2, 0.9);
    }
    if (dead || state.demo) return;
    // Core pulse: a thin ring fills while it loads; ready, it stands whole and breathes.
    const load = state.phase === 'wave' ? 1 - state.rt.pulseCd / (P.cooldown * CONFIG.tickRate) : 1;
    ctx.beginPath(); ctx.arc(CX, CY, RING + 11, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, load));
    if (load >= 1) glowStroke(THEME.ion, THEME.ionHot, 1.6, 0.55 + 0.35 * breath);
    else { ctx.strokeStyle = THEME.ionDim; ctx.lineWidth = 1.6; ctx.stroke(); }
    // Focus: three strokes below the core, one per flick in store (the one that loads shows how far it is).
    const focus = state.phase === 'wave' ? state.rt.focus : CONFIG.focus.max, no = fx.denied < 0.3;
    for (let i = 0; i < CONFIG.focus.max; i++) {
      const a = Math.PI / 2 + (1 - i) * 0.36, fill = clamp(focus - i, 0, 1);
      ctx.beginPath(); ctx.arc(CX, CY, RING + 34, a - 0.14, a + 0.14);
      ctx.strokeStyle = no ? THEME.ember : THEME.gridHi; ctx.lineWidth = 5; ctx.stroke();
      if (fill <= 0) continue;
      ctx.beginPath(); ctx.arc(CX, CY, RING + 34, a + 0.14 - 0.28 * fill, a + 0.14);
      if (fill >= 1) glowStroke(THEME.ion, THEME.ionHot, 5, 1); else { ctx.strokeStyle = THEME.ionDim; ctx.lineWidth = 5; ctx.stroke(); }
    }
  }

  function drawTrails(state, fx, alpha) {
    const n = fx.trailCount;
    if (n < 2) return;
    ctx.lineCap = 'butt'; // round caps would double up at the band joints
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i], base = i * TRAIL * 2;
      let lx = u.px + (u.x - u.px) * alpha, ly = u.py + (u.y - u.py) * alpha;
      // Bands of four ticks; each band is one stroke with its own opacity.
      for (let j = 0; j < n; j += 4) {
        ctx.beginPath(); ctx.moveTo(lx, ly);
        for (let q = j; q < Math.min(n, j + 4); q++) {
          const at = ((fx.trailHead - 1 - q + TRAIL * 2) % TRAIL) * 2;
          lx = fx.trail[base + at]; ly = fx.trail[base + at + 1];
          ctx.lineTo(lx, ly);
        }
        const a = 0.7 * (1 - j / TRAIL), hot = u.kick > 0 ? 1.8 : 1; // a flicked unit draws a hot, wide trail
        ctx.strokeStyle = hot > 1 ? THEME.ionHot : THEME.ion;
        ctx.globalAlpha = a * 0.2; ctx.lineWidth = 14 * hot; ctx.stroke();
        ctx.globalAlpha = a; ctx.lineWidth = 3.2 * hot; ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
  }

  /** Mirror walls and the inner ring (they belong to the field in every phase). */
  function drawBands(state, place) {
    const B = CONFIG.band;
    if (state.rt.m.innerRing) {
      ctx.beginPath(); ctx.arc(CX, CY, CONFIG.innerRing, 0, TAU);
      glowStroke(THEME.ionDim, THEME.ion, 1.2, 0.8);
    }
    if (!state.bands.length) return;
    ctx.beginPath();
    for (const b of state.bands) {
      const a = b.a * B.step, tx = Math.cos(a) * B.len / 2, ty = Math.sin(a) * B.len / 2;
      ctx.moveTo(b.x - tx, b.y - ty); ctx.lineTo(b.x + tx, b.y + ty);
    }
    glowStroke(THEME.ion, THEME.ionHot, 2.6);
    if (place) { // a grip in the middle: drag to move, tap to turn
      ctx.beginPath();
      for (const b of state.bands) { ctx.moveTo(b.x + 13, b.y); ctx.arc(b.x, b.y, 13, 0, TAU); }
      ctx.strokeStyle = THEME.ionHot; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }

  /** Leitstand: the units the player may set get a grip – a ring on the unit, a small ring ahead for the direction. */
  function drawGrips(state) {
    const n = Math.min(placeable(state), state.units.length);
    ctx.strokeStyle = THEME.ionHot; ctx.lineWidth = 1.4;
    for (let i = 0; i < n; i++) {
      const u = state.units[i], def = CONFIG.units[u.type];
      ctx.beginPath(); ctx.moveTo(u.x + 36, u.y); ctx.arc(u.x, u.y, 36, 0, TAU);
      if (def.path === 'bounce') {
        const hx = u.x + Math.cos(u.ha) * HANDLE, hy = u.y + Math.sin(u.ha) * HANDLE;
        ctx.moveTo(u.x + Math.cos(u.ha) * 36, u.y + Math.sin(u.ha) * 36); ctx.lineTo(hx - Math.cos(u.ha) * 9, hy - Math.sin(u.ha) * 9);
        ctx.moveTo(hx + 9, hy); ctx.arc(hx, hy, 9, 0, TAU);
      }
      ctx.stroke();
    }
  }

  /**
   * A flick in the making: the held unit, the finger and the course the unit takes when the finger lifts –
   * a hot line with its first bounces. Too short a drag shows only the ring (letting go there costs nothing).
   */
  function drawFlick(state, f, alpha) {
    const u = state.units.find(o => o.id === f.id);
    if (!u) return;
    const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha, def = CONFIG.units[u.type];
    const a = Math.atan2(f.y - y, f.x - x);
    ctx.beginPath(); ctx.arc(x, y, 40, 0, TAU);
    glowStroke(THEME.ion, THEME.ionHot, 2, 0.9);
    if (!f.ok) return;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40);
    let ex = f.x, ey = f.y, ea = a;
    if (def.path === 'bounce') {
      const n = previewPath(u, state, CONFIG.aim.bounces, x, y, a);
      for (let i = 1; i < n; i++) ctx.lineTo(path[i * 2], path[i * 2 + 1]);
      ex = path[n * 2 - 2]; ey = path[n * 2 - 1]; ea = Math.atan2(ey - path[n * 2 - 3], ex - path[n * 2 - 4]);
      glowStroke(THEME.ion, THEME.ionHot, 2.6, 0.95);
      ctx.fillStyle = THEME.ionHot;
      for (let i = 1; i < n - 1; i++) { if (!marks[i]) continue; ctx.beginPath(); ctx.arc(path[i * 2], path[i * 2 + 1], 6, 0, TAU); ctx.fill(); }
    } else { // a unit on a fixed path: the arrow shows which way round it will go
      const s = Math.sin(a), c = Math.cos(a);
      const fwd = def.path === 'orbit' ? Math.atan2(y - CY, x - CX) + Math.PI / 2 : def.path === 'line' ? u.ha : u.dir > 0 ? u.ang : u.ang + Math.PI;
      ea = Math.cos(fwd) * c + Math.sin(fwd) * s >= 0 ? fwd : fwd + Math.PI;
      ex = x + Math.cos(ea) * 130; ey = y + Math.sin(ea) * 130;
      ctx.moveTo(x + Math.cos(ea) * 40, y + Math.sin(ea) * 40); ctx.lineTo(ex, ey);
      glowStroke(THEME.ion, THEME.ionHot, 2.6, 0.95);
    }
    ctx.beginPath(); // arrow head at the end of the shown course
    ctx.moveTo(ex - Math.cos(ea - 0.5) * 20, ey - Math.sin(ea - 0.5) * 20); ctx.lineTo(ex, ey); ctx.lineTo(ex - Math.cos(ea + 0.5) * 20, ey - Math.sin(ea + 0.5) * 20);
    glowStroke(THEME.ion, THEME.ionHot, 2.6, 0.95);
    ctx.beginPath(); ctx.arc(f.x, f.y, 26, 0, TAU); // where the finger is
    ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;
  }

  /** Guided first run: a ring shows the gesture – it travels from a to b (drag) or closes in on one point (tap). */
  function drawHint(h, time) {
    const p = (time % 1.5) / 1.5, e = p < 0.2 ? 0 : Math.min(1, (p - 0.2) / 0.6), q = 1 - (1 - e) * (1 - e);
    const x = h.x0 + (h.x1 - h.x0) * q, y = h.y0 + (h.y1 - h.y0) * q, tap = h.x0 === h.x1 && h.y0 === h.y1;
    if (!tap) { ctx.beginPath(); ctx.moveTo(h.x0, h.y0); ctx.lineTo(x, y); glowStroke(THEME.ion, THEME.ionHot, 2, 0.7 * (1 - p * p)); }
    ctx.beginPath(); ctx.arc(x, y, tap ? 60 - 30 * q : 24, 0, TAU);
    glowStroke(THEME.ionHot, THEME.ionHot, 2.4, p < 0.1 ? p / 0.1 : 1 - p * p);
  }

  function drawPreview(state, time, selected) {
    for (const u of state.units) {
      const def = CONFIG.units[u.type], on = u.id === selected;
      ctx.beginPath();
      ctx.setLineDash([7, 9]); ctx.lineDashOffset = -time * 26;
      ctx.strokeStyle = on ? THEME.ion : THEME.ionDim; ctx.lineWidth = on ? 3 : 2; ctx.globalAlpha = on ? 1 : selected === null ? 0.9 : 0.45;
      let n = 0;
      if (on && (def.field || def.seek || def.pulseRadius || def.range)) { // selected: how far it reaches
        const m = state.rt.m;
        ctx.arc(u.x, u.y, def.field || def.seek || (def.pulseRadius ? def.pulseRadius * (1 + (m.pulseR || 0)) : def.range * (1 + (m.range || 0))), 0, TAU);
        ctx.stroke(); ctx.beginPath();
      }
      if (def.path === 'orbit') { ctx.arc(CX, CY, u.orbit, 0, TAU); } else if (def.path === 'eight') {
        probe.ha = u.ha;
        for (let i = 0; i <= 64; i++) { eightPoint(probe, (i / 64) * TAU); if (i) ctx.lineTo(probe.x, probe.y); else ctx.moveTo(probe.x, probe.y); }
      } else if (def.seek) { // a hunter goes where the prey is: only its first stretch is certain
        ctx.moveTo(u.hx, u.hy); ctx.lineTo(u.hx + Math.cos(u.ha) * 90, u.hy + Math.sin(u.ha) * 90);
      } else if (def.path === 'line') {
        const reach = lineReach(u), c = Math.cos(u.ha), sn = Math.sin(u.ha);
        path[0] = CX - c * reach; path[1] = CY - sn * reach; path[2] = CX + c * reach; path[3] = CY + sn * reach;
        ctx.moveTo(path[0], path[1]); ctx.lineTo(path[2], path[3]);
        ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = on ? THEME.ionHot : THEME.ion;
        for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(path[i * 2], path[i * 2 + 1], 3.2, 0, TAU); ctx.fill(); }
        ctx.beginPath();
      } else {
        n = previewPath(u, state, CONFIG.aim.bounces + placeable(state));
        ctx.moveTo(path[0], path[1]);
        for (let i = 1; i < n; i++) ctx.lineTo(path[i * 2], path[i * 2 + 1]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      // A small dot at every bounce.
      ctx.fillStyle = on ? THEME.ionHot : THEME.ion;
      for (let i = 1; i < n - 1; i++) { if (!marks[i]) continue; ctx.beginPath(); ctx.arc(path[i * 2], path[i * 2 + 1], on ? 5 : 3.6, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (on) {
        ctx.beginPath(); ctx.arc(u.x, u.y, 36, 0, TAU);
        ctx.strokeStyle = THEME.ionHot; ctx.lineWidth = 1.2; ctx.stroke();
      }
    }
  }

  /**
   * One frame. `alpha` blends between the last two sim ticks. `opts.shop` shows path previews,
   * `opts.selected` is the id of the selected unit.
   */
  function render(state, fx, alpha, time, opts) {
    const rt = state.rt, wave = state.phase === 'wave';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0);
    // Core hit: the picture jolts by at most 6 px for 120 ms.
    let sx = 0, sy = 0;
    if (fx.coreHit < 0.12) { const amp = 6 * (1 - fx.coreHit / 0.12); sx = Math.cos(fx.hitAng) * amp; sy = Math.sin(fx.hitAng) * amp; }
    const fox = ox, foy = oy;
    ox += sx * k; oy += sy * k;
    ctx.setTransform(k, 0, 0, k, ox, oy);
    ctx.lineJoin = ctx.lineCap = 'round';
    const I = wave ? fx.inset : 0;
    if (I > 0.5) { // the lost rim of the field goes dark
      ctx.fillStyle = 'rgba(4,6,11,0.6)';
      ctx.fillRect(0, 0, W, I); ctx.fillRect(0, H - I, W, I); ctx.fillRect(0, I, I, H - 2 * I); ctx.fillRect(W - I, I, I, H - 2 * I);
    }
    ctx.globalCompositeOperation = 'lighter';

    drawFrame(state, fx, time, opts.shop, I);
    if (wave && rt.pace < 1) { // slow motion: the frame of the field stands in hot light
      ctx.beginPath(); ctx.rect(5, 5, W - 10, H - 10);
      glowStroke(THEME.ion, THEME.ionHot, 2, (1 - rt.pace) * 0.8);
    }
    // Wave start: a ring of light runs from the core across the grid.
    if (fx.ring < 0.5) {
      const p = fx.ring / 0.5;
      ctx.beginPath(); ctx.arc(CX, CY, 40 + 700 * (1 - (1 - p) * (1 - p)), 0, TAU);
      glowStroke(THEME.ion, THEME.ionHot, 2, 1 - p);
    }
    // A boss falls: a wave runs over the grid from where it stood.
    if (fx.boom < 0.9) {
      const p = fx.boom / 0.9;
      ctx.beginPath(); ctx.arc(fx.boomX, fx.boomY, 30 + 1100 * (1 - (1 - p) * (1 - p)), 0, TAU);
      glowStroke(THEME.rose, '#ffd0e2', 3, 1 - p);
    }
    drawBands(state, opts.shop && opts.tab === 'loadout');
    if (opts.shop) {
      drawPreview(state, time, opts.selected);
      if (opts.tab === 'loadout') drawGrips(state);
      if (opts.aim) { // where the finger is while it aims
        ctx.beginPath(); ctx.arc(opts.aim.x, opts.aim.y, 26, 0, TAU);
        ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;
      }
    }

    // Light on the field.
    for (let i = 0; i < rt.shardTop; i++) {
      const s = rt.shards[i];
      if (!s.alive) continue;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 7 + i * 1.7);
      put(sprites.shard, s.x, s.y, 0, 1);
    }
    ctx.globalAlpha = 1;
    // Collected light flies to its unit (or to the core at the end of a wave) on a small curve.
    for (const f of fx.flies) {
      if (f.t >= 0.22) continue;
      const u = f.slot >= 0 ? state.units[f.slot] : null, tx = u ? u.x : CX, ty = u ? u.y : CY;
      const p = f.t / 0.22, e = p * p, lift = Math.sin(p * Math.PI) * 18;
      put(sprites.shard, f.x + (tx - f.x) * e, f.y + (ty - f.y) * e - lift, p * 3, 1 - p * 0.5);
    }

    if (wave) {
      ctx.setTransform(k, 0, 0, k, ox, oy);
      drawTrails(state, fx, alpha);
      // Walls of light: steady, then flickering in the last fifth of their life.
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let i = 0; i < rt.walls.length; i++) {
          const w = rt.walls[i], left = w.until - rt.waveTick;
          if (left <= 0) continue;
          const late = left < (w.until - w.born) * 0.2;
          if (late !== (pass === 1) || (late && Math.sin(time * 46 + i * 2.1) < 0)) continue;
          ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2);
        }
        ctx.strokeStyle = THEME.ion; ctx.globalAlpha = pass ? 0.12 : 0.2; ctx.lineWidth = 7; ctx.stroke();
        ctx.globalAlpha = pass ? 0.6 : 0.95; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Shock waves of the pulsars.
      for (const p of fx.pulses) {
        if (p.t >= 0.32) continue;
        const q = p.t / 0.32;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.25 + 0.75 * (1 - (1 - q) * (1 - q))), 0, TAU);
        glowStroke(THEME.ion, THEME.ionHot, 2, 1 - q);
      }
      // Lancer beams: a hot line that fades at once.
      for (const b of fx.beams) {
        if (b.t >= 0.16) continue;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + Math.cos(b.ang) * b.len, b.y + Math.sin(b.ang) * b.len);
        glowStroke(THEME.ion, THEME.ionHot, 3, 1 - b.t / 0.16);
      }
      for (const u of state.units) {
        const def = CONFIG.units[u.type];
        const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha;
        if (def.cut) { // weaver: the thread to the core
          ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(x, y);
          if (u.tier === CONFIG.tier.max) { ctx.moveTo(CX, CY); ctx.lineTo(2 * CX - x, 2 * CY - y); }
          glowStroke(THEME.ion, THEME.ionHot, 1.4, 0.85);
        } else if (def.field) { // anchor: the slowing field as a quiet turning ring
          ctx.beginPath(); ctx.arc(x, y, def.field, 0, TAU);
          ctx.setLineDash([3, 11]); ctx.lineDashOffset = time * 18;
          ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
      }
      // Shots: short hot lines.
      ctx.beginPath();
      for (const s of rt.shots) {
        if (!s.alive) continue;
        const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha;
        ctx.moveTo(x, y); ctx.lineTo(x - s.vx * 0.022, y - s.vy * 0.022);
      }
      ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.3; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 1; ctx.lineWidth = 1.6; ctx.stroke();
      // Enemies never stand still: they turn slowly, heavy ones breathe, a Springer hops.
      for (let i = 0; i < rt.top; i++) {
        const e = rt.enemies[i];
        if (!e.alive) continue;
        const def = CONFIG.enemies[e.type];
        const x = e.px + (e.x - e.px) * alpha, y = e.py + (e.y - e.py) * alpha;
        const ang = FACES[e.type] ? Math.atan2(e.dy, e.dx) + (def.boss ? 0 : Math.sin(time * 5 + e.spin) * 0.18) : def.sats ? time * 0.3 : e.spin + time * 0.7;
        const size = def.leap ? 1 + 0.22 * Math.abs(Math.sin(time * 7 + e.spin)) : def.r > 16 ? 1 + 0.05 * Math.sin(time * 2.4 + e.spin) : 1;
        if (def.boss || def.jam || def.erase) {
          ctx.setTransform(k, 0, 0, k, ox, oy);
          if (def.charge && e.mode === 0) { // Rammbock: its lane before the charge
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + e.dx * 1500, y + e.dy * 1500);
            ctx.setLineDash([10, 12]); ctx.lineDashOffset = -time * 60;
            ctx.strokeStyle = THEME.rose; ctx.globalAlpha = 0.25 + 0.5 * (1 - e.timer / (def.wait * CONFIG.tickRate)); ctx.lineWidth = 2; ctx.stroke();
            ctx.setLineDash([]); ctx.globalAlpha = 1;
          }
          if (def.boss) { // life as an arc
            ctx.beginPath(); ctx.arc(x, y, e.r + 12, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, e.hp / e.maxHp));
            glowStroke(THEME.rose, THEME.rose, 2.4, 0.9);
          } else { // Störer and Löscher: how far they reach
            ctx.beginPath(); ctx.arc(x, y, def.jam || def.erase, 0, TAU);
            ctx.setLineDash(def.jam ? [2, 9] : [14, 10]); ctx.lineDashOffset = time * (def.jam ? 30 : -12);
            ctx.strokeStyle = THEME.ember; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.4; ctx.stroke();
            ctx.setLineDash([]); ctx.globalAlpha = 1;
          }
        }
        put(e.flash > 0 ? sprites.flash[e.type] : sprites.enemy[e.type], x, y, ang, size);
        if (e.carry > 0) put(sprites.shard, x, y, time * 3, 0.9); // a thief with its loot
      }
    }
    // Splinters.
    ctx.setTransform(k, 0, 0, k, ox, oy);
    for (let c = 0; c < PART_COLOR.length; c++) {
      ctx.beginPath();
      for (const p of fx.parts) {
        if (p.life <= 0 || p.kind !== c) continue;
        const len = 0.07 * (p.life / p.max);
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * len, p.y - p.vy * len);
      }
      ctx.strokeStyle = PART_COLOR[c]; ctx.lineWidth = 2.6; ctx.stroke();
    }

    drawCore(state, fx, time);
    // Core pulse: a hot ring runs out to the edge of its reach.
    if (fx.blast < 0.38) {
      const q = fx.blast / 0.38, e = 1 - (1 - q) * (1 - q) * (1 - q);
      ctx.beginPath(); ctx.arc(CX, CY, CORE + (P.radius - CORE) * e, 0, TAU);
      glowStroke(THEME.ion, THEME.ionHot, 5 * (1 - q) + 1.5, 1 - q * q);
    }
    if (opts.flick) drawFlick(state, opts.flick, alpha);
    if (opts.hint) drawHint(opts.hint, time);
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i];
      const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha;
      // In reach of a Störer a unit flickers.
      ctx.globalAlpha = wave && rt.jammed[i] ? 0.45 + 0.25 * Math.sin(time * 40) : 1;
      if (i === fx.mergeSlot && fx.mergeT < 0.3) { // a part arrives: two signs pull into one
        const p = fx.mergeT / 0.3, d = 46 * (1 - p) * (1 - p);
        ctx.globalAlpha = 0.25 + 0.5 * p;
        put(sprites.unit[u.type], x - d, y, u.ang, 1); put(sprites.unit[u.type], x + d, y, u.ang, 1);
        ctx.globalAlpha = 1;
        if (fx.mergeUp) { // a new tier: a ring runs outwards
          ctx.setTransform(k, 0, 0, k, ox, oy);
          ctx.beginPath(); ctx.arc(x, y, 28 + 90 * (1 - (1 - p) * (1 - p)), 0, TAU);
          glowStroke(THEME.ion, THEME.ionHot, 2, 1 - p);
        }
      }
      put(sprites.unit[u.type], x, y, u.ang, CONFIG.tier.speed[u.tier - 1]);
      if (wave && u.kick > 0) put(sprites.unit[u.type], x, y, u.ang, CONFIG.tier.speed[u.tier - 1] * 1.18); // flicked: the sign burns brighter
      if (u.type === 'orbiter' && u.tier === CONFIG.tier.max) put(sprites.unit[u.type], 2 * CX - x, 2 * CY - y, u.ang + Math.PI, CONFIG.tier.speed[u.tier - 1]);
      if (u.tier > 1) put(sprites.tier[u.tier], x, y + 21 * ZOOM, 0, 1);
    }
    ctx.globalAlpha = 1;
    // Collected light flies to the counter as a number (top right of the field).
    ctx.setTransform(k, 0, 0, k, fox, foy);
    ctx.fillStyle = THEME.volt; ctx.font = NUM_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const n of fx.nums) {
      if (n.t >= NUM_TIME) continue;
      const p = n.t / NUM_TIME, e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // slow, fast, slow
      ctx.globalAlpha = p < 0.15 ? p / 0.15 : 1 - 0.6 * e;
      ctx.fillText(numText(n.val), n.x + (COUNTER_X - n.x) * e, n.y - 18 * (1 - e) + (COUNTER_Y - n.y) * e);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ox = fox; oy = foy;
  }

  /** Icon of a unit or enemy as a data URL for the DOM (same sign as on the field, pointing up). */
  const icons = new Map();
  function iconUrl(kind, type, px = 64, tier = 1) {
    const key = `${kind}:${type}:${px}:${tier}`;
    if (icons.has(key)) return icons.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = px * 2;
    const g = c.getContext('2d');
    const enemy = kind === 'enemy', mod = kind === 'mod', node = kind === 'node', core = kind === 'core', r = enemy ? CONFIG.enemies[type].r : 12;
    const zoom = (px * 2 * 0.3) / Math.max(r, 9);
    const boss = enemy && CONFIG.enemies[type].rose;
    const tag = mod ? CONFIG.modules[type].tags[0] ?? 'none' : node && nodeInfo(type).branch === 'geld' ? 'licht' : '';
    // Colour means something: ion = mine, ember = enemy, rose = boss, volt = light (modules of the economy).
    const color = boss ? THEME.rose : enemy ? THEME.ember : tag === 'licht' || type === 'licht' ? THEME.volt : THEME.ion;
    const hot = boss ? '#ffd0e2' : enemy ? THEME.emberHot : tag === 'licht' ? '#fff6d0' : THEME.ionHot;
    const line = (enemy ? Math.min(3.4, ENEMY_LINE[type] + 1) : 4) * (px / 32) / zoom;
    g.lineJoin = g.lineCap = 'round';
    g.translate(px, tier > 1 ? px * 0.86 : px); g.scale(zoom, zoom);
    g.beginPath();
    if (tier > 1) tierMarks(g, tier, 17);
    if (kind === 'role') ROLE_GLYPH[type](g);
    else if (mod) (MOD_GLYPH[type] || KEY_GLYPH[tag])(g);
    else if (node) NODE_GLYPH[type](g);
    else if (core) { hexagon(g, 0, 0, 11.5); CORE_MARK[type](g); }
    else if (kind === 'archive') ARCHIVE_GLYPH[type](g);
    else { g.rotate(-Math.PI / 2); if (enemy) ENEMY_GLYPH[type](g, r); else UNIT_GLYPH[type](g); }
    g.strokeStyle = color; g.lineWidth = line; g.shadowColor = color; g.shadowBlur = px * 0.3;
    g.stroke(); g.shadowBlur = 0; g.strokeStyle = hot; g.lineWidth = line * 0.4; g.stroke();
    const url = c.toDataURL();
    icons.set(key, url);
    return url;
  }

  resize();
  return { render, resize, lower, view, iconUrl };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
