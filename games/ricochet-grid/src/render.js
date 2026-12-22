// Draws the field. Reads the state, never changes it. Glow comes from pre-rendered sprites and from
// drawing a line three times with 'lighter' – no shadowBlur and no filter inside the frame loop (ART.md).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { UNIT_GLYPH, ENEMY_GLYPH, ENEMY_LINE, MOD_GLYPH, NODE_GLYPH, CORE_MARK, hexagon, tierMarks } from './glyphs.js';
import { advance, touch } from './sim/units.js';
import { steerUnit, steerKind } from './sim/place.js';
import { TRAIL, NUM_TIME, DMG_TIME } from './fx.js';
import { waveDef } from './sim/waves.js';
import { EDGES, lineReach, eightPoint } from './sim/state.js';

const { w: W, h: H, cell: CELL } = CONFIG.field;
const CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
const SEGMENTS = 20;               // integrity ring
const RIPPLE_TIME = 0.2, RIPPLE_RUN = 120;
const PART_COLOR = [THEME.ember, THEME.ion, THEME.volt, THEME.rose];
const PART_HOT = [THEME.emberHot, THEME.ionHot, '#fff6d0', '#ffd0e2'];
const FACES = { runner: 1, divider: 1, half: 1, shield: 1, ram: 1, jumper: 1, thief: 1 }; // enemies that look where they walk
export const path = new Float32Array(256); // scratch: preview polyline (x/y pairs)
const marks = new Uint8Array(128);         // 1 = this point of the preview is a bounce
const probe = { type: 'weaver', x: 0, y: 0, ang: 0, ha: 0 }; // scratch: a point on the figure of eight

const ghost = { type: 'runner', x: 0, y: 0, vx: 0, vy: 0 }; // scratch: a unit that runs ahead for the preview
// scratch: a copy of a held unit, steered to where the finger points (the new course is drawn before the finger lifts)
const steered = { type: 'runner', tier: 1, x: 0, y: 0, px: 0, py: 0, hx: 0, hy: 0, ha: 0, hr: 0, oa: 0, s: 0, dir: 1, ang: 0, spd: 0, vx: 0, vy: 0, orbit: 0 };
const COUNTER_X = W - 64, COUNTER_Y = 54;      // where the light counter of the HUD sits (field px)
const NUM_FONT = `300 20px ${THEME.fontNum}`, DMG_FONT = `400 26px ${THEME.fontNum}`;
const INWARD = [Math.PI / 2, Math.PI, -Math.PI / 2, 0]; // direction into the field per edge N E S W
const WARN = CONFIG.feel.warn;
const NUM_TEXT = Array.from({ length: 100 }, (_, i) => `+${i}`); // no string is built per frame
const numText = (v) => NUM_TEXT[v < 100 ? v | 0 : 99];
const ZOOM = CONFIG.units.runner.r / 14; // signs of the units are drawn this much larger than their 24 px raster
const CORE = CONFIG.core.r, RING = CORE + 16, P = CONFIG.pulse, F = CONFIG.flick;
const LOOK = CONFIG.look;
// scratch: the members of each flock on the field, by place on its ring (a flock is drawn as one shape)
const FLOCKS = 64, MEMBERS = 8;
const flockX = new Float32Array(FLOCKS * MEMBERS), flockY = new Float32Array(FLOCKS * MEMBERS), flockMask = new Uint8Array(FLOCKS);
const ring = new Int16Array(MEMBERS);
let mx = 0, my = 0; // scratch: a midpoint of a flock loop

/**
 * First bounces of a bouncer, with the same code the sim moves it.
 * From its home by default, or from (x, y) in direction `a` (a flick in a wave).
 * Fills `path` with x/y pairs, returns the number of points.
 */
export function previewPath(u, state, bounces = 3, x = u.hx, y = u.hy, a = u.ha) {
  ghost.type = u.type; ghost.x = x; ghost.y = y;
  ghost.vx = Math.cos(a) * u.spd; ghost.vy = Math.sin(a) * u.spd;
  let n = 0, done = 0, stub = 0;
  marks.fill(0);
  path[n++] = ghost.x; path[n++] = ghost.y;
  for (let i = 0; i < 900 && n < path.length - 2; i++) {
    const side = advance(ghost, state);
    if (done > bounces - 1 && (stub += u.spd / CONFIG.tickRate) > 70) break; // a short stub shows where it goes after the last bounce
    if (side >= 0) { marks[n / 2] = 1; path[n++] = touch.x; path[n++] = touch.y; done++; }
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
    // Dark glass: a faint sheen falls diagonally across the plate.
    const sheen = g.createLinearGradient(0, 0, W * 0.6, H);
    sheen.addColorStop(0, 'rgba(120,200,230,0.035)'); sheen.addColorStop(0.45, 'rgba(120,200,230,0)');
    sheen.addColorStop(0.62, 'rgba(120,200,230,0.02)'); sheen.addColorStop(1, 'rgba(120,200,230,0)');
    g.fillStyle = sheen; g.fillRect(0, 0, W, H);
    // Grid with depth: faint at the rim, brighter towards the core (a second, lit grid masked by a radial fade).
    const lines = (ctx, every, color, width) => {
      ctx.beginPath();
      for (let i = 0; i * CELL <= W; i += every) { ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, H); }
      for (let j = 0; j * CELL <= H; j += every) { ctx.moveTo(0, j * CELL); ctx.lineTo(W, j * CELL); }
      ctx.strokeStyle = color; ctx.lineWidth = width / k; ctx.stroke();
    };
    lines(g, 1, THEME.grid, 1); lines(g, 5, THEME.gridHi, 1);
    const lit = document.createElement('canvas');
    lit.width = pw; lit.height = ph;
    const l = lit.getContext('2d');
    l.setTransform(k, 0, 0, k, ox, oy);
    lines(l, 1, THEME.gridHi, 1); lines(l, 5, '#2b5f86', 1.2);
    const fade = l.createRadialGradient(CX, CY, 60, CX, CY, 560);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    l.globalCompositeOperation = 'destination-in'; l.fillStyle = fade; l.fillRect(0, 0, W, H);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(lit, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.setTransform(k, 0, 0, k, ox, oy);
    // Soft halo around the core, vignette towards the frame.
    const halo = g.createRadialGradient(CX, CY, 0, CX, CY, 360);
    halo.addColorStop(0, 'rgba(92,242,255,0.10)'); halo.addColorStop(1, 'rgba(92,242,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    const vig = g.createRadialGradient(CX, CY, H * 0.45, CX, CY, W * 0.72);
    vig.addColorStop(0, 'rgba(4,6,11,0)'); vig.addColorStop(1, 'rgba(4,6,11,0.82)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
    return c;
  }

  // The soft glow of the field: a small buffer, drawn each frame and laid over the picture (ART.md: bloom in 1/4 size).
  const G = CONFIG.render;
  const glow = document.createElement('canvas'), gctx = glow.getContext('2d');
  let gk = 1, glowOn = true;
  function sizeGlow() {
    glow.width = Math.max(1, Math.ceil(pw / G.glowRes)); glow.height = Math.max(1, Math.ceil(ph / G.glowRes));
    gk = k / G.glowRes;
  }

  /** Draws the glowing things of this frame into the small buffer: trails, light walls, units, the core. */
  function fillGlow(state, fx, alpha, wave) {
    const g = gctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, glow.width, glow.height);
    g.setTransform(gk, 0, 0, gk, ox / G.glowRes, oy / G.glowRes);
    g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = THEME.ion;
    const n = wave ? fx.trailCount : 0;
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i], base = i * TRAIL * 2;
      let lx = u.px + (u.x - u.px) * alpha, ly = u.py + (u.y - u.py) * alpha;
      g.fillStyle = THEME.ion; g.globalAlpha = 0.9;
      g.beginPath(); g.arc(lx, ly, 22, 0, TAU); g.fill();
      for (let j = 0; j < n; j += 8) { // bands of eight ticks: the buffer is small, the bands do not show
        g.beginPath(); g.moveTo(lx, ly);
        for (let q = j; q < Math.min(n, j + 8); q++) {
          const at = ((fx.trailHead - 1 - q + TRAIL * 2) % TRAIL) * 2;
          lx = fx.trail[base + at]; ly = fx.trail[base + at + 1];
          g.lineTo(lx, ly);
        }
        const f = 1 - j / TRAIL;
        g.globalAlpha = 0.55 * f * f; g.lineWidth = 26; g.stroke();
      }
    }
    if (wave) {
      const rt = state.rt;
      g.beginPath();
      for (let i = 0; i < rt.walls.length; i++) { const w = rt.walls[i]; if (w.until > rt.waveTick) { g.moveTo(w.x1, w.y1); g.lineTo(w.x2, w.y2); } }
      g.globalAlpha = 0.45; g.lineWidth = 18; g.stroke();
    }
    g.beginPath(); hexagon(g, CX, CY, CORE);
    g.strokeStyle = state.phase === 'lost' ? THEME.ember : THEME.ion; g.globalAlpha = 0.7; g.lineWidth = 16; g.stroke();
    g.globalAlpha = 1;
  }

  /**
   * Lays the buffer over the field in one pass. The reflection in the glass is folded into the small buffer first
   * (the buffer drawn onto itself, lower and fainter), so the big picture is touched only once.
   */
  function putGlow() {
    const r = G.glowRes, sx = ox / r, sy = oy / r, sw = (W * k) / r, sh = (H * k) / r;
    gctx.setTransform(1, 0, 0, 1, 0, 0);
    gctx.globalAlpha = G.mirrorAlpha / G.glow;
    gctx.drawImage(glow, 0, (G.mirror * k) / r);
    gctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = G.glow;
    ctx.drawImage(glow, sx, sy, sw, sh, ox, oy, W * k, H * k);
    ctx.globalAlpha = 1;
    ctx.setTransform(k, 0, 0, k, ox, oy);
  }

  let sharp = CONFIG.render.sharp[0]; // highest device pixel ratio the canvas uses (lowered when frames get slow)
  /** Frames are slow: draw with fewer pixels, at last without the soft glow. Returns false when there is nothing left to lower. */
  function lower() {
    const next = CONFIG.render.sharp.find(v => v < Math.min(sharp, window.devicePixelRatio || 1));
    if (!next) { const had = glowOn; glowOn = false; return had; } // last step: the soft glow goes, the lines stay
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
    sizeGlow();
  }

  function put(sp, x, y, ang, size = 1) {
    const c = Math.cos(ang) * k * size, s = Math.sin(ang) * k * size;
    ctx.setTransform(c, s, -s, c, ox + x * k, oy + y * k);
    ctx.drawImage(sp.c, -sp.half, -sp.half, sp.half * 2, sp.half * 2);
  }

  /** Strokes the current path three times: wide and faint, medium, sharp. */
  /** A boss arrives in a moment: its gate on the frame burns rose, three arrows point into the field. */
  function drawWarn(fx, time) {
    const p = Math.min(1, fx.warnT / WARN), fade = fx.warnT > WARN ? 1 - (fx.warnT - WARN) / 0.25 : 1;
    const beat = 0.55 + 0.45 * Math.cos(time * TAU * 3), a = INWARD[fx.warnEdge], c = Math.cos(a), s = Math.sin(a);
    const len = 60 + 120 * (1 - (1 - p) * (1 - p)), x = fx.warnX + c * 8, y = fx.warnY + s * 8; // just inside the frame
    ctx.beginPath(); ctx.moveTo(x - s * len, y + c * len); ctx.lineTo(x + s * len, y - c * len);
    glowStroke(THEME.rose, '#ffd0e2', 4, fade * (0.6 + 0.4 * beat));
    for (let i = 0; i < 3; i++) { // chevrons, the front one lights first
      const d = 34 + i * 30, w = 26 - i * 5, on = Math.max(0, Math.min(1, p * 4 - i));
      if (!on) continue;
      const tx = x + c * d, ty = y + s * d;
      ctx.beginPath(); ctx.moveTo(tx - c * 12 - s * w, ty - s * 12 + c * w); ctx.lineTo(tx, ty); ctx.lineTo(tx - c * 12 + s * w, ty - s * 12 - c * w);
      glowStroke(THEME.rose, '#ffd0e2', 2.5, fade * on * (0.4 + 0.6 * beat));
    }
  }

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
      const lo = 1 + I, x = Math.min(W - lo, Math.max(lo, r.x)), y = Math.min(H - lo, Math.max(lo, r.y));
      ctx.beginPath();
      for (let dir = -1; dir <= 1; dir += 2) {
        const a = run * dir, b = (run - 46 * (1 - p)) * dir;
        if (horiz) { ctx.moveTo(clamp(x + a, lo, W - lo), y); ctx.lineTo(clamp(x + b, lo, W - lo), y); }
        else { ctx.moveTo(x, clamp(y + a, lo, H - lo)); ctx.lineTo(x, clamp(y + b, lo, H - lo)); }
      }
      glowStroke(THEME.ion, THEME.ionHot, 3, 1 - p);
      ctx.globalAlpha = (1 - p) * (1 - p);
      put(sprites.spark, x, y, 0, 2.4 - p);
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
    const load = state.phase === 'wave' ? 1 - state.rt.pulseCd / ((P.cooldown / (1 + (state.rt.m.pulseRate || 0))) * CONFIG.tickRate) : 1;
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
        // A long band of light: it thins and fades out softly; the hot core line only in its first half.
        const f = 1 - j / TRAIL, a = 0.75 * f * f, w = 0.45 + 0.55 * f, hot = u.kick > 0 ? 1.8 : 1; // a flicked unit: hot and wide
        ctx.strokeStyle = THEME.ion;
        ctx.globalAlpha = a * 0.16; ctx.lineWidth = 16 * w * hot; ctx.stroke();
        ctx.globalAlpha = a * 0.5; ctx.lineWidth = 6 * w * hot; ctx.stroke();
        if (f > 0.5) { ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = a; ctx.lineWidth = 1.8 * w * hot; ctx.stroke(); }
      }
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
  }

  /** The path of a unit as a polyline into `path` (from its home, or from where it is: `here`). Returns the point count. */
  function tracePath(state, u, here) {
    const def = CONFIG.units[u.type];
    marks.fill(0);
    if (def.path === 'orbit') {
      for (let i = 0; i <= 64; i++) { path[i * 2] = CX + Math.cos((i / 64) * TAU) * u.orbit; path[i * 2 + 1] = CY + Math.sin((i / 64) * TAU) * u.orbit; }
      return 65;
    }
    if (def.path === 'eight') {
      probe.ha = u.ha;
      for (let i = 0; i <= 64; i++) { eightPoint(probe, (i / 64) * TAU); path[i * 2] = probe.x; path[i * 2 + 1] = probe.y; }
      return 65;
    }
    if (def.path === 'line') {
      const reach = lineReach(u), c = Math.cos(u.ha), sn = Math.sin(u.ha);
      path[0] = CX - c * reach; path[1] = CY - sn * reach; path[2] = CX + c * reach; path[3] = CY + sn * reach;
      marks[0] = marks[1] = 1;
      return 2;
    }
    if (steerKind(u.type) === 'move') { // the anchor: its field
      for (let i = 0; i <= 64; i++) { path[i * 2] = u.x + Math.cos((i / 64) * TAU) * def.field; path[i * 2 + 1] = u.y + Math.sin((i / 64) * TAU) * def.field; }
      return 65;
    }
    return here ? previewPath(u, state, CONFIG.aim.bounces, u.x, u.y, Math.atan2(u.vy, u.vx)) : previewPath(u, state, CONFIG.aim.bounces);
  }

  function strokePath(n) {
    ctx.beginPath(); ctx.moveTo(path[0], path[1]);
    for (let i = 1; i < n; i++) ctx.lineTo(path[i * 2], path[i * 2 + 1]);
  }

  /**
   * A steer in the making: a ring at the held unit (it glows), the finger, and the new course of the unit when the
   * finger lifts – a hot line. Too short a drag shows only the ring (letting go there costs nothing).
   */
  function drawFlick(state, f, alpha) {
    const u = state.units.find(o => o.id === f.id);
    if (!u) return;
    const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha;
    ctx.beginPath(); ctx.arc(x, y, 44, 0, TAU);
    glowStroke(THEME.ion, THEME.ionHot, 2.4, 1);
    put(sprites.unit[u.type], x, y, u.ang, CONFIG.tier.speed[u.tier - 1] * 1.25); // the held unit burns brighter
    ctx.setTransform(k, 0, 0, k, ox, oy);
    if (!f.ok) return;
    for (const key in steered) steered[key] = u[key];
    steerUnit(steered, f.x, f.y, true);
    const n = tracePath(state, steered, true);
    strokePath(n);
    glowStroke(THEME.ion, THEME.ionHot, 2.6, 0.95);
    ctx.fillStyle = THEME.ionHot;
    for (let i = 1; i < n - 1; i++) { if (!marks[i]) continue; ctx.beginPath(); ctx.arc(path[i * 2], path[i * 2 + 1], 6, 0, TAU); ctx.fill(); }
    if (steerKind(u.type) !== 'aim') { // where the unit will be, and which way it runs
      const a = steered.ang, ex = steered.x + Math.cos(a) * 46, ey = steered.y + Math.sin(a) * 46;
      ctx.beginPath(); ctx.moveTo(steered.x, steered.y); ctx.lineTo(ex, ey);
      ctx.moveTo(ex - Math.cos(a - 0.5) * 16, ey - Math.sin(a - 0.5) * 16); ctx.lineTo(ex, ey); ctx.lineTo(ex - Math.cos(a + 0.5) * 16, ey - Math.sin(a + 0.5) * 16);
      glowStroke(THEME.ion, THEME.ionHot, 2.6, 0.95);
    }
    ctx.beginPath(); ctx.arc(f.x, f.y, 26, 0, TAU); // where the finger points
    ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;
  }

  /**
   * The end of a run, in under two seconds. Held: two rings of light run from the core over the whole field and the
   * frame lights up. Fallen: the field goes dark from the rim, an ember ring closes in on the core.
   */
  function drawFinale(fx, time) {
    const t = fx.finale;
    if (fx.finaleWon) {
      for (let r = 0; r < 2; r++) {
        const p = clamp((t - r * 0.25) / 1.1, 0, 1);
        if (p <= 0 || p >= 1) continue;
        ctx.beginPath(); ctx.arc(CX, CY, CORE + 820 * (1 - (1 - p) * (1 - p)), 0, TAU);
        glowStroke(r ? THEME.volt : THEME.ion, r ? '#fff6d0' : THEME.ionHot, 3, 1 - p);
      }
      ctx.beginPath(); ctx.rect(3, 3, W - 6, H - 6);
      glowStroke(THEME.ion, THEME.ionHot, 2.4, clamp(t / 0.3, 0, 1) * (0.6 + 0.2 * Math.sin(time * 6)));
      return;
    }
    const p = clamp(t / 1.3, 0, 1), e = p * p * (3 - 2 * p);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = THEME.void; ctx.globalAlpha = 0.55 * e;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath(); ctx.arc(CX, CY, CORE + 700 * (1 - e), 0, TAU);
    glowStroke(THEME.ember, THEME.emberHot, 2.6, 0.9 * (1 - p * 0.6));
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
      ctx.setLineDash([7, 9]); ctx.lineDashOffset = -time * 26;
      ctx.strokeStyle = on ? THEME.ion : THEME.ionDim; ctx.lineWidth = on ? 3 : 2; ctx.globalAlpha = on ? 1 : selected === null ? 0.9 : 0.45;
      if (on && (def.pulseRadius || def.range)) { // selected: how far it reaches
        ctx.beginPath(); ctx.arc(u.x, u.y, def.pulseRadius || def.range, 0, TAU); ctx.stroke();
      }
      const n = tracePath(state, u, false);
      strokePath(n);
      ctx.stroke();
      ctx.setLineDash([]);
      // A small dot at every bounce (and at both ends of an axis).
      ctx.fillStyle = on ? THEME.ionHot : THEME.ion;
      for (let i = 0; i < n; i++) { if (!marks[i]) continue; ctx.beginPath(); ctx.arc(path[i * 2], path[i * 2 + 1], on ? 5 : 3.6, 0, TAU); ctx.fill(); }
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
    // Core hit, boss falls, core pulse: the picture jolts once (at most 6 px, ART.md) and settles.
    let sx = 0, sy = 0;
    if (fx.joltT < fx.joltLen) { const q = 1 - fx.joltT / fx.joltLen, amp = fx.joltAmp * q * q; sx = Math.cos(fx.joltAng) * amp; sy = Math.sin(fx.joltAng) * amp; }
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
    if (glowOn) { fillGlow(state, fx, alpha, wave); putGlow(); }

    drawFrame(state, fx, time, opts.shop, I);
    if (wave && rt.pace < 1) { // slow motion: the frame of the field stands in hot light
      ctx.beginPath(); ctx.rect(5, 5, W - 10, H - 10);
      glowStroke(THEME.ion, THEME.ionHot, 2, (1 - rt.pace) * 0.8);
    }
    // Wave start: a ring of light runs from the core across the grid, a wide faint echo follows it.
    for (let r = 0; r < 2; r++) {
      const p = (fx.ring - r * 0.1) / 0.6;
      if (p <= 0 || p >= 1) continue;
      ctx.beginPath(); ctx.arc(CX, CY, 40 + 760 * (1 - (1 - p) * (1 - p)), 0, TAU);
      glowStroke(THEME.ion, THEME.ionHot, r ? 5 : 2, (1 - p) * (r ? 0.35 : 1));
    }
    // A boss falls: a wave runs over the grid from where it stood.
    if (fx.boom < 0.9) {
      const p = fx.boom / 0.9;
      ctx.beginPath(); ctx.arc(fx.boomX, fx.boomY, 30 + 1100 * (1 - (1 - p) * (1 - p)), 0, TAU);
      glowStroke(THEME.rose, '#ffd0e2', 3, 1 - p);
    }
    if (wave && fx.warnT < WARN + 0.25) drawWarn(fx, time);
    if (opts.shop) {
      drawPreview(state, time, opts.selected);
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
      // Enemies never stand still: they turn slowly, heavy ones breathe, a Springer hops. Far ones are quiet lines, near
      // ones burn (the two or three real dangers stand out); elite and bosses always burn.
      flockMask.fill(0);
      let boss = null;
      for (let i = 0; i < rt.top; i++) {
        const e = rt.enemies[i];
        if (!e.alive) continue;
        const def = CONFIG.enemies[e.type];
        const x = e.px + (e.x - e.px) * alpha, y = e.py + (e.y - e.py) * alpha;
        const ang = FACES[e.type] ? Math.atan2(e.dy, e.dx) + (def.boss ? 0 : Math.sin(time * 5 + e.spin) * 0.18) : def.sats ? time * 0.3 : e.spin + time * 0.7;
        const size = def.leap ? 1 + 0.22 * Math.abs(Math.sin(time * 7 + e.spin)) : def.r > 16 ? 1 + 0.05 * Math.sin(time * 2.4 + e.spin) : 1;
        const light = def.rose ? Math.min(1, near(x, y) / LOOK.dim) : near(x, y); // rose stays full, except under the core number
        if (def.boss && !boss) boss = e;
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
            ctx.strokeStyle = THEME.ember; ctx.globalAlpha = 0.45 * light; ctx.lineWidth = 1.4; ctx.stroke();
            ctx.setLineDash([]); ctx.globalAlpha = 1;
          }
        } else if (def.hp >= LOOK.lifeFrom && e.hp < e.maxHp) { // a tough one that took a blow: what is left, as an arc
          ctx.setTransform(k, 0, 0, k, ox, oy);
          ctx.beginPath(); ctx.arc(x, y, e.r + 8, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, e.hp / e.maxHp));
          ctx.strokeStyle = def.rose ? THEME.rose : THEME.emberHot; ctx.globalAlpha = 0.8 * light; ctx.lineWidth = 2; ctx.stroke();
        }
        if (e.grp) { // a flock member: remember its place on the ring, draw it as a small point
          const g = e.grp % FLOCKS, at = g * MEMBERS + (e.k % MEMBERS);
          flockX[at] = x; flockY[at] = y; flockMask[g] |= 1 << (e.k % MEMBERS);
        }
        ctx.globalAlpha = light;
        put(e.flash > 0 ? sprites.flash[e.type] : sprites.enemy[e.type], x, y, ang, e.grp ? LOOK.flockDot * size : size);
        if (e.carry > 0) put(sprites.shard, x, y, time * 3, 0.9); // a thief with its loot
      }
      ctx.globalAlpha = 1;
      // Flocks: one soft loop through the members in the order of their ring (not a hexagon: that is the Brocken).
      // A member that fell far behind breaks the loop into plain lines.
      ctx.setTransform(k, 0, 0, k, ox, oy);
      for (let g = 0; g < FLOCKS; g++) {
        const m = flockMask[g];
        if (!m || !(m & (m - 1))) continue; // none or one left: no shape
        let n = 0, cx = 0, cy = 0, whole = true, prev = -1, first = -1;
        for (let j = 0; j < MEMBERS; j++) {
          if (!(m & (1 << j))) continue;
          const at = g * MEMBERS + j;
          ring[n++] = at; cx += flockX[at]; cy += flockY[at];
          if (prev >= 0 && Math.abs(flockX[at] - flockX[prev]) + Math.abs(flockY[at] - flockY[prev]) > LOOK.flockGap) whole = false;
          if (first < 0) first = at;
          prev = at;
        }
        if (Math.abs(flockX[first] - flockX[prev]) + Math.abs(flockY[first] - flockY[prev]) > LOOK.flockGap) whole = false;
        ctx.beginPath();
        if (whole && n > 2) { // smooth: through the midpoints, the members are the bends
          const mid = (i) => { const a = ring[i % n], b = ring[(i + 1) % n]; mx = (flockX[a] + flockX[b]) / 2; my = (flockY[a] + flockY[b]) / 2; };
          mid(0); ctx.moveTo(mx, my);
          for (let i = 1; i <= n; i++) { const at = ring[i % n]; mid(i); ctx.quadraticCurveTo(flockX[at], flockY[at], mx, my); }
        } else {
          for (let i = 0; i < n; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, flockX[ring[i]], flockY[ring[i]]);
        }
        glowStroke(THEME.ember, THEME.emberHot, 1.4, near(cx / n, cy / n));
      }
      if (boss) { // a boss is an event: its life also runs as a long rose line along the bottom of the field
        const L = LOOK.bossBar, y = H - LOOK.bossBarY, share = Math.max(0, boss.hp / boss.maxHp);
        ctx.beginPath(); ctx.moveTo(CX - L / 2, y); ctx.lineTo(CX + L / 2, y);
        ctx.strokeStyle = THEME.rose; ctx.globalAlpha = 0.2; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(CX - L / 2, y); ctx.lineTo(CX - L / 2 + L * share, y);
        glowStroke(THEME.rose, '#ffd0e2', 3, 1);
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
      ctx.strokeStyle = PART_COLOR[c]; ctx.globalAlpha = 0.22; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = PART_HOT[c]; ctx.globalAlpha = 1; ctx.lineWidth = 1.8; ctx.stroke();
    }

    if (fx.finaleOn) drawFinale(fx, time);
    drawCore(state, fx, time);
    // Core pulse: a hot ring runs out to the edge of its reach.
    if (fx.blast < 0.38) {
      const q = fx.blast / 0.38, e = 1 - (1 - q) * (1 - q) * (1 - q);
      ctx.beginPath(); ctx.arc(CX, CY, CORE + (P.radius - CORE) * e, 0, TAU);
      glowStroke(THEME.ion, THEME.ionHot, 5 * (1 - q) + 1.5, 1 - q * q);
      // Behind the front: a band of pressed light, and an echo a moment later.
      const R = CORE + (P.radius - CORE) * e, band = 10 + 50 * (1 - q);
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, TAU); ctx.arc(CX, CY, Math.max(CORE, R - band), 0, TAU, true);
      ctx.fillStyle = THEME.ion; ctx.globalAlpha = 0.16 * (1 - q); ctx.fill(); ctx.globalAlpha = 1;
      if (q > 0.2) { ctx.beginPath(); ctx.arc(CX, CY, CORE + (P.radius - CORE) * 0.82 * e, 0, TAU); glowStroke(THEME.ion, THEME.ionHot, 1, 0.5 * (1 - q)); }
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
    // Heavy blows: their number jumps out of the enemy and rises (few: fx.js lets one through every 0.2 s).
    for (const n of fx.dmgs) {
      if (n.t >= DMG_TIME) continue;
      if (ctx.font !== DMG_FONT) { ctx.font = DMG_FONT; ctx.fillStyle = THEME.ionHot; }
      const p = n.t / DMG_TIME, z = p < 0.15 ? 1.3 - 2 * p : 1;
      ctx.globalAlpha = p < 0.6 ? 1 : (1 - p) / 0.4;
      ctx.setTransform(k * z, 0, 0, k * z, fox + n.x * k, foy + (n.y - 30 * (1 - (1 - p) * (1 - p))) * k);
      ctx.fillText(n.text, 0, 0);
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
    // Colour means something: ion = mine, ember = enemy, rose = boss, volt = light.
    const gold = (mod && type === 'magnet') || (node && (type === 'sold' || type === 'zins' || type === 'sog'));
    const color = boss ? THEME.rose : enemy ? THEME.ember : gold ? THEME.volt : THEME.ion;
    const hot = boss ? '#ffd0e2' : enemy ? THEME.emberHot : gold ? '#fff6d0' : THEME.ionHot;
    const line = (enemy ? Math.min(3.4, ENEMY_LINE[type] + 1) : 4) * (px / 32) / zoom;
    g.lineJoin = g.lineCap = 'round';
    g.translate(px, tier > 1 ? px * 0.86 : px); g.scale(zoom, zoom);
    g.beginPath();
    if (tier > 1) tierMarks(g, tier, 17);
    if (mod) MOD_GLYPH[type](g);
    else if (node) NODE_GLYPH[type](g);
    else if (core) { hexagon(g, 0, 0, 11.5); CORE_MARK[type](g); }
    else { g.rotate(-Math.PI / 2); if (enemy) ENEMY_GLYPH[type](g, r); else UNIT_GLYPH[type](g); }
    g.strokeStyle = color; g.lineWidth = line; g.shadowColor = color; g.shadowBlur = px * 0.3;
    g.stroke(); g.shadowBlur = 0; g.strokeStyle = hot; g.lineWidth = line * 0.4; g.stroke();
    const url = c.toDataURL();
    icons.set(key, url);
    return url;
  }

  resize();
  return { render, resize, lower, view, iconUrl, drawMini };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

/** How strongly an enemy at (x, y) burns: quiet far out, full near the core; faint under the core number of the HUD. */
export function near(x, y) {
  const d = Math.hypot(x - CX, y - CY);
  const q = LOOK.dim + (1 - LOOK.dim) * clamp((LOOK.far - d) / (LOOK.far - LOOK.near), 0, 1);
  return y < LOOK.hudY && Math.abs(x - CX) < LOOK.hudW ? q * LOOK.hudDim : q;
}

// Shop cards: a small running preview of a unit on its path (a mini field, drawn while the workshop is open).
const MINI_TAIL = 16, MINI_STEP = 0.035;
const mini = new Float32Array((MINI_TAIL + 1) * 2); // scratch: the unit now and where it was
const tri = (v) => { const f = v - Math.floor(v); return f < 0.5 ? f * 2 : 2 - f * 2; }; // 0..1..0
/** Where a unit of `type` is at time t in a box w × h (into mini[i*2], mini[i*2+1]). */
function miniAt(type, t, w, h, i) {
  const def = CONFIG.units[type], cx = w / 2, cy = h / 2, m = 14;
  let x = cx, y = cy;
  if (def.path === 'orbit') { const a = t * 1.6, r = h * (def.orbit > 150 ? 0.38 : 0.3); x = cx + Math.cos(a) * r * 1.6; y = cy + Math.sin(a) * r; }
  else if (def.path === 'eight') { const a = t * 1.5; x = cx + Math.sin(a) * w * 0.34; y = cy + Math.sin(2 * a) * h * 0.3; }
  else if (def.path === 'line') { x = m + tri(t * 0.55) * (w - 2 * m); }
  else if (def.steer === 'move') { x = cx + Math.sin(t * 0.7) * w * 0.12; }
  else { const v = 0.25 + Math.min(1, def.speed / 600) * 0.3; x = m + tri(t * v) * (w - 2 * m); y = m + tri(t * v * 1.9 + 0.3) * (h - 2 * m); }
  mini[i * 2] = x; mini[i * 2 + 1] = y;
}

/** One frame of a card preview. `c` = canvas (its size in device px), `dpr` = device px per CSS px. */
function drawMini(c, type, tier, t, dpr) {
  const g = c.getContext('2d'), w = c.width / dpr, h = c.height / dpr, def = CONFIG.units[type];
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, c.width, c.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.lineCap = g.lineJoin = 'round';
  g.globalCompositeOperation = 'lighter';
  const big = 1 + 0.2 * (tier - 1), hot = tier > 1; // a stronger version: larger and brighter
  if (def.path !== 'bounce' && def.steer !== 'move') { g.beginPath(); hexagon(g, w / 2, h / 2, 6); g.strokeStyle = THEME.ionDim; g.lineWidth = 1.5; g.stroke(); }
  for (let i = 0; i <= MINI_TAIL; i++) miniAt(type, t - i * MINI_STEP * (type === 'tracer' ? 2.5 : 1), w, h, i);
  for (let i = 0; i < MINI_TAIL; i++) { // the trail: a band that fades out
    const f = 1 - i / MINI_TAIL;
    g.beginPath(); g.moveTo(mini[i * 2], mini[i * 2 + 1]); g.lineTo(mini[i * 2 + 2], mini[i * 2 + 3]);
    g.strokeStyle = THEME.ion; g.globalAlpha = 0.18 * f; g.lineWidth = 9 * big; g.stroke();
    g.globalAlpha = (hot ? 0.95 : 0.7) * f * f; g.lineWidth = 2.2 * big; g.stroke();
  }
  if (def.field) { g.beginPath(); g.arc(mini[0], mini[1], h * 0.38, 0, TAU); g.strokeStyle = THEME.ion; g.globalAlpha = 0.35; g.lineWidth = 1; g.stroke(); }
  const ang = Math.atan2(mini[1] - mini[3], mini[0] - mini[2]), z = 0.72 * big;
  g.translate(mini[0], mini[1]); g.rotate(ang); g.scale(z, z);
  g.beginPath(); UNIT_GLYPH[type](g);
  g.strokeStyle = THEME.ion;
  g.globalAlpha = hot ? 0.28 : 0.16; g.lineWidth = 9; g.stroke();
  g.globalAlpha = hot ? 0.5 : 0.32; g.lineWidth = 4.5; g.stroke();
  g.strokeStyle = THEME.ionHot; g.globalAlpha = 1; g.lineWidth = hot ? 2.4 : 1.8; g.stroke();
  g.globalAlpha = 1;
}
