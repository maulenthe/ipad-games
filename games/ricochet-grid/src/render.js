// Draws the field. Reads the state, never changes it. Glow comes from pre-rendered sprites and from
// drawing a line three times with 'lighter' – no shadowBlur and no filter inside the frame loop (ART.md).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { UNIT_GLYPH, ENEMY_GLYPH, ENEMY_LINE, ITEM_GLYPH, VALUE_GLYPH, CORE_MARK, hexagon, tierMarks } from './glyphs.js';
import { TRAIL, CORE_TRAIL, DMG_TIME } from './fx.js';

const { w: W, h: H, cell: CELL } = CONFIG.field;
const CX = W / 2, CY = H / 2, TAU = Math.PI * 2, T = CONFIG.tickRate;
const RIPPLE_TIME = 0.2, RIPPLE_RUN = 120;
const PART_COLOR = [THEME.ember, THEME.ion, THEME.volt, THEME.rose];
const PART_HOT = [THEME.emberHot, THEME.ionHot, '#fff6d0', '#ffd0e2'];
const FACES = { runner: 1, divider: 1, half: 1, charger: 1, shooter: 1, ram: 1 }; // enemies that look at the core
const DMG_FONT = `400 26px ${THEME.fontNum}`;
const ZOOM = 1.8; // signs of the units are drawn this much larger than their 24 px raster
const CORE = CONFIG.core.r, RING = CORE + 11, LOOK = CONFIG.look, WARN = CONFIG.feel.warn;
// Every unit type leaves its own trail: `len` ticks, `w` width, `style` line | dots | rails (see drawTrail).
const TRAILS = {
  runner: { len: 48, w: 1.15, style: 'line' }, orbiter: { len: 15, w: 1.3, style: 'line' }, shuttle: { len: 14, w: 0.7, style: 'rails' },
  tracer: { len: 8, w: 0.8, style: 'line' }, pulsar: { len: 40, w: 1, style: 'dots' },
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let k = 1, ox = 0, oy = 0, pw = 0, ph = 0, dpr = 1; // device px per field px, field origin in device px, canvas size
  let bg = null, sprites = null, halo = null;
  let mx = CX, my = CY; // the core in this frame (blended between two ticks)
  const view = { x: 0, y: 0, w: 0, h: 0, scale: 1 }; // field rectangle in CSS px (for the DOM layer and the finger)

  function sprite(half, line, color, hot, draw, blur = 12, zoom = 1, fill = 0) {
    half *= zoom; line /= zoom;
    const px = Math.ceil(half * 2 * k);
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.translate(px / 2, px / 2); g.scale(k * zoom, k * zoom);
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = color; g.lineWidth = line; g.shadowColor = color;
    g.beginPath(); draw(g);
    if (fill) { // a dark body with a breath of its colour: the silhouette covers what lies behind it
      g.fillStyle = THEME.void; g.globalAlpha = 0.8; g.fill(); g.fillStyle = color; g.globalAlpha = fill; g.fill(); g.globalAlpha = 1;
    }
    g.shadowBlur = blur * k; g.stroke();
    g.shadowBlur = blur * 0.42 * k; g.stroke();
    g.shadowBlur = 0; g.strokeStyle = hot; g.lineWidth = line * 0.4; g.stroke();
    return { c, half };
  }

  function buildSprites() {
    const s = { unit: {}, tier: {}, enemy: {}, flash: {} };
    for (const t of Object.keys(UNIT_GLYPH)) {
      s.unit[t] = sprite(28, 3.6, THEME.unit[t], '#ffffff', UNIT_GLYPH[t], 14, ZOOM, t === 'weaver' ? 0 : 0.3);
      s.tier[t] = [2, 3, 4].map(n => sprite(18, 2.8, THEME.unit[t], '#ffffff', (g) => tierMarks(g, n), 10, ZOOM));
    }
    for (const t of Object.keys(ENEMY_GLYPH)) {
      const r = CONFIG.enemies[t].r, rose = CONFIG.enemies[t].rose; // rose = elite and bosses only
      const blur = r < 11 ? 6 : 12, half = r < 11 ? r * 1.2 + 8 : r * 1.15 + 14; // small enemies come in hundreds: a tight glow
      s.enemy[t] = sprite(half, ENEMY_LINE[t] * 1.2, rose ? THEME.rose : THEME.ember, rose ? '#ffd0e2' : THEME.emberHot, (g) => ENEMY_GLYPH[t](g, r), blur, 1, 0.26);
      s.flash[t] = sprite(half, ENEMY_LINE[t] + 1, '#ffffff', '#ffffff', (g) => ENEMY_GLYPH[t](g, r), blur, 1, 0.5);
    }
    s.shard = sprite(12, 2.2, THEME.volt, '#fff6d0', (g) => { g.moveTo(0, -5); g.lineTo(3.6, 0); g.lineTo(0, 5); g.lineTo(-3.6, 0); g.closePath(); }, 12, 1.6, 0.4);
    s.spark = sprite(16, 3, THEME.ionHot, '#ffffff', (g) => { g.moveTo(0, 0); g.lineTo(0.01, 0); });
    s.bolt = sprite(CONFIG.bolt.r + 13, 3, THEME.ember, '#ffffff', (g) => { g.moveTo(CONFIG.bolt.r * 0.7, 0); g.arc(0, 0, CONFIG.bolt.r * 0.7, 0, TAU); }, 12, 1, 1);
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
    const lines = (c2, every, color, width) => {
      c2.beginPath();
      for (let i = 0; i * CELL <= W; i += every) { c2.moveTo(i * CELL, 0); c2.lineTo(i * CELL, H); }
      for (let j = 0; j * CELL <= H; j += every) { c2.moveTo(0, j * CELL); c2.lineTo(W, j * CELL); }
      c2.strokeStyle = color; c2.lineWidth = width / k; c2.stroke();
    };
    lines(g, 1, THEME.grid, 1); lines(g, 5, THEME.gridHi, 1);
    const lit = document.createElement('canvas');
    lit.width = pw; lit.height = ph;
    const l = lit.getContext('2d');
    l.setTransform(k, 0, 0, k, ox, oy);
    lines(l, 1, THEME.gridHi, 1); lines(l, 5, '#204a6b', 1);
    const fade = l.createRadialGradient(CX, CY, 60, CX, CY, 700);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    l.globalCompositeOperation = 'destination-in'; l.fillStyle = fade; l.fillRect(0, 0, W, H);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(lit, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.setTransform(k, 0, 0, k, ox, oy);
    // Vignette towards the frame (the halo of the core moves with it: fillGlow).
    const vig = g.createRadialGradient(CX, CY, H * 0.45, CX, CY, W * 0.72);
    vig.addColorStop(0, 'rgba(4,6,11,0)'); vig.addColorStop(1, 'rgba(4,6,11,0.6)');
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
    if (halo) return;
    halo = document.createElement('canvas'); halo.width = halo.height = 128;
    const g = halo.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, 'rgba(92,242,255,0.34)'); f.addColorStop(0.35, 'rgba(92,242,255,0.12)'); f.addColorStop(1, 'rgba(92,242,255,0)');
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
  }

  /** Draws the glowing things of this frame into the small buffer: halo of the core, trails, light walls, units. */
  function fillGlow(state, fx, alpha, wave) {
    const g = gctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, glow.width, glow.height);
    g.setTransform(gk, 0, 0, gk, ox / G.glowRes, oy / G.glowRes);
    g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    if (state.phase !== 'lost' && state.phase !== 'shop') g.drawImage(halo, mx - 330, my - 330, 660, 660);
    if (!wave) { g.globalAlpha = 1; return; }
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i], tr = TRAILS[u.type], n = tr ? Math.min(fx.trailCount, tr.len) : 0;
      let lx = u.px + (u.x - u.px) * alpha, ly = u.py + (u.y - u.py) * alpha;
      g.fillStyle = g.strokeStyle = THEME.unit[u.type]; g.globalAlpha = 0.3;
      g.beginPath(); g.arc(lx, ly, 20, 0, TAU); g.fill();
      for (let j = 0; j < n; j += 8) { // bands of eight ticks: the buffer is small, the bands do not show
        g.beginPath(); g.moveTo(lx, ly);
        for (let q = j; q < Math.min(n, j + 8); q++) { const at = trailAt(fx, i, q); lx = fx.trail[at]; ly = fx.trail[at + 1]; g.lineTo(lx, ly); }
        const f = 1 - j / tr.len;
        g.globalAlpha = 0.5 * f * f; g.lineWidth = 24; g.stroke();
      }
      if (CONFIG.units[u.type].burn && wallPath(g, state.rt, i, 0, 0)) { g.globalAlpha = 0.5; g.lineWidth = 20; g.stroke(); }
    }
    g.globalAlpha = 1;
  }
  const trailAt = (fx, i, q) => i * TRAIL * 2 + ((fx.trailHead - 1 - q + TRAIL * 2) % TRAIL) * 2;

  /** Path of the light walls of unit `slot`; `late` = 1: only those about to fade (they flicker). Returns whether there is any. */
  function wallPath(c, rt, slot, late, time) {
    let any = false;
    c.beginPath();
    for (let i = 0; i < rt.walls.length; i++) {
      const w = rt.walls[i], left = w.until - rt.waveTick;
      if (left <= 0 || w.slot !== slot) continue;
      if (time && ((left < (w.until - w.born) * 0.2) !== !!late || (late && Math.sin(time * 46 + i * 2.1) < 0))) continue;
      c.moveTo(w.x1, w.y1); c.lineTo(w.x2, w.y2); any = true;
    }
    return any;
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
    dpr = Math.min(sharp, window.devicePixelRatio || 1);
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
  function glowStroke(color, hot, width, alpha = 1) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.08 * alpha; ctx.lineWidth = width * 5; ctx.stroke();
    ctx.globalAlpha = 0.22 * alpha; ctx.lineWidth = width * 2.6; ctx.stroke();
    ctx.strokeStyle = hot;
    ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const field = () => ctx.setTransform(k, 0, 0, k, ox, oy);
  const slotColor = (state, slot) => (slot >= 0 && state.units[slot] ? THEME.unit[state.units[slot].type] : THEME.ionHot);

  function drawFrame(state, fx, I) {
    ctx.beginPath(); ctx.rect(1, 1, W - 2, H - 2);
    glowStroke(THEME.ionDim, THEME.ionDim, 1.5);
    if (I > 0.5) { // Gegen-Kern: the frame has closed in
      ctx.beginPath(); ctx.rect(1 + I, 1 + I, W - 2 - 2 * I, H - 2 - 2 * I);
      glowStroke(THEME.rose, '#ffd0e2', 1.6, 0.9);
    }
    // Bounce: the frame lights up in the colour of the unit and a small wave runs along it to both sides.
    for (const r of fx.ripples) {
      if (r.t >= RIPPLE_TIME) continue;
      const p = r.t / RIPPLE_TIME, run = RIPPLE_RUN * (1 - (1 - p) * (1 - p)), horiz = r.side === 0 || r.side === 2;
      const lo = 1 + I, x = clamp(r.x, lo, W - lo), y = clamp(r.y, lo, H - lo);
      ctx.beginPath();
      for (let dir = -1; dir <= 1; dir += 2) {
        const a = run * dir, b = (run - 46 * (1 - p)) * dir;
        if (horiz) { ctx.moveTo(clamp(x + a, lo, W - lo), y); ctx.lineTo(clamp(x + b, lo, W - lo), y); }
        else { ctx.moveTo(x, clamp(y + a, lo, H - lo)); ctx.lineTo(x, clamp(y + b, lo, H - lo)); }
      }
      glowStroke(slotColor(state, r.slot), THEME.ionHot, 3, 1 - p);
      ctx.globalAlpha = (1 - p) * (1 - p);
      put(sprites.spark, x, y, 0, 2.4 - p);
      field(); ctx.globalAlpha = 1;
    }
    if (fx.coreHit < 0.3) { // the core was hit: the whole frame flashes ember
      ctx.beginPath(); ctx.rect(1, 1, W - 2, H - 2);
      glowStroke(THEME.ember, THEME.emberHot, 3.5, 1 - fx.coreHit / 0.3);
    }
  }

  /** The player: a hot hexagon that leans into its run, its life as a ring, a short white wake. */
  function drawCore(state, fx, time, wave) {
    const me = state.rt.me, dead = state.phase === 'lost', low = state.core.hp <= state.core.maxHp * 0.3;
    if (wave && !dead) { // wake
      const n = Math.min(fx.trailCount, 14);
      ctx.beginPath(); ctx.moveTo(mx, my);
      for (let q = 0; q < n; q++) { const at = trailAt(fx, CORE_TRAIL, q); ctx.lineTo(fx.trail[at], fx.trail[at + 1]); }
      ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.14; ctx.lineWidth = CORE * 1.5; ctx.stroke();
      ctx.globalAlpha = 0.22; ctx.lineWidth = CORE * 0.7; ctx.stroke(); ctx.globalAlpha = 1;
      // How far it gathers light.
      ctx.beginPath(); ctx.arc(mx, my, CONFIG.core.collect * Math.max(0.3, 1 + (state.rt.m.collect || 0)), 0, TAU);
      ctx.setLineDash([2, 10]); ctx.lineDashOffset = -time * 10; ctx.strokeStyle = THEME.volt; ctx.globalAlpha = 0.34; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // Just hit: it blinks while nothing can hurt it.
    const seen = me.safe > 0 && wave && Math.sin(time * 38) < 0 ? 0.35 : 1, v = Math.hypot(me.vx, me.vy) / CONFIG.core.speed;
    const lean = wave ? Math.min(0.16, 0.13 * v) : 0, a = Math.atan2(me.vy, me.vx), c = Math.cos(a), s = Math.sin(a);
    ctx.save();
    ctx.translate(mx, my);
    if (lean > 0.01) { ctx.rotate(a); ctx.scale(1 + lean, 1 - lean); ctx.rotate(-a); }
    ctx.beginPath(); hexagon(ctx, 0, 0, CORE);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = THEME.void; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalCompositeOperation = 'lighter';
    const hurt = fx.coreHit < 0.16, gold = fx.took < 0.12;
    ctx.fillStyle = dead || hurt ? THEME.ember : gold ? THEME.volt : THEME.ionHot; ctx.globalAlpha = (hurt ? 0.7 : gold ? 0.45 : 0.24) * seen; ctx.fill();
    glowStroke(dead || hurt ? THEME.ember : gold ? THEME.volt : THEME.ion, dead ? THEME.ember : '#ffffff', 3.2, (dead ? 0.5 : 1) * seen);
    ctx.beginPath(); ctx.scale(1.35, 1.35); CORE_MARK[state.kind](ctx);
    ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 0.85 * seen; ctx.lineWidth = 1.4; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.restore();
    if (dead) return;
    // Life: a full ring that shrinks; low life burns ember.
    const share = state.core.hp / state.core.maxHp, a0 = -Math.PI / 2;
    ctx.beginPath(); ctx.arc(mx, my, RING, 0, TAU); ctx.strokeStyle = THEME.gridHi; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, my, RING, a0, a0 + TAU * Math.max(0.001, share));
    glowStroke(low ? THEME.ember : THEME.ion, low ? THEME.emberHot : THEME.ion, 4, low ? 0.7 + 0.3 * Math.sin(time * 9) : 0.95);
    if (v > 0.2 && wave) { // a small wedge shows the way it runs
      const d = RING + 12, x = mx + c * d, y = my + s * d;
      ctx.beginPath(); ctx.moveTo(x - c * 7 - s * 8, y - s * 7 + c * 8); ctx.lineTo(x, y); ctx.lineTo(x - c * 7 + s * 8, y - s * 7 - c * 8);
      ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = Math.min(1, v) * 0.8; ctx.lineWidth = 2.4; ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  function drawTrail(fx, u, i, x, y) {
    const tr = TRAILS[u.type], n = tr ? Math.min(fx.trailCount, tr.len) : 0;
    if (n < 2) return;
    ctx.strokeStyle = ctx.fillStyle = THEME.unit[u.type];
    if (tr.style === 'dots') {
      for (let q = 5; q < n; q += 7) { const at = trailAt(fx, i, q), f = 1 - q / tr.len; ctx.globalAlpha = 0.8 * f; ctx.beginPath(); ctx.arc(fx.trail[at], fx.trail[at + 1], 1.5 + 3 * f, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      return;
    }
    ctx.lineCap = 'butt'; // round caps would double up at the band joints
    const rails = tr.style === 'rails', nx = rails ? -Math.sin(u.ang) * 8 : 0, ny = rails ? Math.cos(u.ang) * 8 : 0;
    for (let side = rails ? -1 : 0; side <= (rails ? 1 : 0); side += 2) {
      let lx = x + nx * side, ly = y + ny * side;
      for (let j = 0; j < n; j += 4) { // bands of four ticks; each band is one stroke with its own opacity
        ctx.beginPath(); ctx.moveTo(lx, ly);
        for (let q = j; q < Math.min(n, j + 4); q++) { const at = trailAt(fx, i, q); lx = fx.trail[at] + nx * side; ly = fx.trail[at + 1] + ny * side; ctx.lineTo(lx, ly); }
        const f = 1 - j / tr.len, a = 0.8 * f * f, w = (0.45 + 0.55 * f) * tr.w;
        ctx.globalAlpha = a * 0.45; ctx.lineWidth = 9 * w; ctx.stroke();
        ctx.globalAlpha = a; ctx.lineWidth = 3 * w; ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
  }

  /** Arrivals: a sign on the ground – a cross in a ring that closes until the enemy stands there. */
  function drawMarks(rt, alpha) {
    for (let pass = 0; pass < 2; pass++) { // ember, then rose (elite, bosses)
      let any = false;
      ctx.beginPath();
      for (const m of rt.marks) {
        if (!m.alive || !!CONFIG.enemies[m.type].rose !== (pass === 1)) continue;
        any = true;
        const p = clamp((rt.waveTick + alpha - m.born) / (m.at - m.born), 0, 1), r0 = CONFIG.enemies[m.type].r + (m.n > 1 ? 14 : 4), r = r0 * (1.9 - 0.9 * p), q = 6 + r0 * 0.18;
        ctx.moveTo(m.x + r, m.y); ctx.arc(m.x, m.y, r, 0, TAU * p);
        ctx.moveTo(m.x - q, m.y - q); ctx.lineTo(m.x + q, m.y + q); ctx.moveTo(m.x + q, m.y - q); ctx.lineTo(m.x - q, m.y + q);
      }
      if (any) glowStroke(pass ? THEME.rose : THEME.ember, pass ? THEME.rose : THEME.ember, pass ? 3 : 2, 0.75);
    }
  }

  /** A lane an enemy is about to dash along: `len` px, filling up with `p` (0–1). */
  function drawLane(x, y, dx, dy, len, width, p, color) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len, y + dy * len);
    ctx.lineCap = 'butt'; ctx.strokeStyle = color; ctx.globalAlpha = 0.16; ctx.lineWidth = width; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len * p, y + dy * len * p);
    ctx.globalAlpha = 0.26; ctx.stroke(); ctx.lineCap = 'round';
    const nx = -dy * width / 2, ny = dx * width / 2;
    ctx.beginPath(); ctx.moveTo(x + nx, y + ny); ctx.lineTo(x + dx * len + nx, y + dy * len + ny); ctx.moveTo(x - nx, y - ny); ctx.lineTo(x + dx * len - nx, y + dy * len - ny);
    ctx.globalAlpha = 0.6; ctx.lineWidth = 1.4; ctx.stroke(); ctx.globalAlpha = 1;
  }

  /** How brightly an enemy burns: quieter far from the core. */
  const near = (x, y) => LOOK.dim + (1 - LOOK.dim) * clamp((LOOK.far - Math.hypot(x - mx, y - my)) / (LOOK.far - LOOK.near), 0, 1);

  function drawEnemies(rt, alpha, time) {
    let boss = null;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const def = CONFIG.enemies[e.type], color = def.rose ? THEME.rose : THEME.ember;
      const x = e.px + (e.x - e.px) * alpha, y = e.py + (e.y - e.py) * alpha;
      const ang = FACES[e.type] ? Math.atan2(e.dy, e.dx) + (def.boss || e.mode ? 0 : Math.sin(time * 5 + e.spin) * 0.18) : def.boss ? time * 0.4 : e.spin + time * 0.7;
      // It swells before it throws; a charger trembles before it dashes; heavy ones breathe.
      const wind = def.wind && e.timer < def.wind * T ? 0.3 * (1 - e.timer / (def.wind * T)) : 0;
      const size = 1 + wind + (def.r > 16 ? 0.05 * Math.sin(time * 2.4 + e.spin) : 0);
      const light = def.rose ? 1 : near(x, y);
      if (def.boss && !boss) boss = e;
      const lane = def.ai === 'charge' && e.mode === 1 ? def.dash * def.dashTime + def.r : def.ai === 'ram' && e.mode === 0 ? 1500 : 0;
      const life = def.boss || (def.hp >= LOOK.lifeFrom && e.hp < e.maxHp);
      if (lane || life) {
        field();
        if (lane) drawLane(x, y, e.dx, e.dy, lane, e.r * 2, 1 - e.timer / ((def.aim || def.wait) * T), color);
        if (life) { // what is left of a tough one, as an arc
          ctx.beginPath(); ctx.arc(x, y, e.r + 10, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, e.hp / e.maxHp));
          ctx.strokeStyle = def.rose ? THEME.rose : THEME.emberHot; ctx.globalAlpha = 0.85 * light; ctx.lineWidth = 2.4; ctx.stroke();
        }
      }
      ctx.globalAlpha = light; ctx.globalCompositeOperation = 'source-over';
      put(e.flash > 0 || (lane && e.timer % 8 < 3) ? sprites.flash[e.type] : sprites.enemy[e.type], x, y, ang, size);
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.globalAlpha = 1;
    for (const b of rt.bolts) if (b.alive) put(sprites.bolt, b.px + (b.x - b.px) * alpha, b.py + (b.y - b.py) * alpha, 0, 1.1 + 0.15 * Math.sin(time * 14 + b.vx));
    field();
    if (boss) { // a boss is an event: its life also runs as a long rose line along the bottom of the field
      const L = LOOK.bossBar, y = H - LOOK.bossBarY, share = Math.max(0, boss.hp / boss.maxHp);
      ctx.beginPath(); ctx.moveTo(CX - L / 2, y); ctx.lineTo(CX + L / 2, y);
      ctx.strokeStyle = THEME.rose; ctx.globalAlpha = 0.2; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CX - L / 2, y); ctx.lineTo(CX - L / 2 + L * share, y);
      glowStroke(THEME.rose, '#ffd0e2', 3, 1);
    }
  }

  function drawUnits(state, fx, alpha, time) {
    const rt = state.rt;
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i], def = CONFIG.units[u.type], color = THEME.unit[u.type], top = u.tier === CONFIG.tier.max;
      const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha;
      field();
      drawTrail(fx, u, i, x, y);
      if (def.burn) for (let late = 0; late < 2; late++) { // walls of light: steady, then flickering
        if (!wallPath(ctx, rt, i, late, time)) continue;
        ctx.strokeStyle = color; ctx.globalAlpha = late ? 0.14 : 0.3; ctx.lineWidth = 10; ctx.stroke();
        ctx.globalAlpha = late ? 0.6 : 1; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1;
      }
      if (def.cut) { // weaver: the thread to the core
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(x, y);
        if (top) { ctx.moveTo(mx, my); ctx.lineTo(2 * mx - x, 2 * my - y); }
        glowStroke(color, '#ffffff', 2.2, 0.9);
      } else if (def.field) { // anchor: the slowing field as a quiet turning ring
        ctx.beginPath(); ctx.arc(x, y, def.field, 0, TAU);
        ctx.fillStyle = color; ctx.globalAlpha = 0.05; ctx.fill();
        ctx.setLineDash([12, 9]); ctx.lineDashOffset = time * 18; ctx.strokeStyle = color; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
    }
    // The signs lie on top and do not add up: close together every type keeps its colour.
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i], size = CONFIG.tier.speed[u.tier - 1], x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha;
      put(sprites.unit[u.type], x, y, u.ang, size);
      if (u.tier === CONFIG.tier.max && u.type === 'orbiter') put(sprites.unit.orbiter, 2 * mx - x, 2 * my - y, u.ang + Math.PI, size);
      if (u.tier > 1) put(sprites.tier[u.type][u.tier - 2], x, y + 19 * ZOOM, 0, 1);
    }
    ctx.globalCompositeOperation = 'lighter';
    field();
    // Shots: short hot dashes in the colour of the gunner (the Glutkern shoots white).
    for (let core = 0; core < 2; core++) {
      let any = false;
      ctx.beginPath();
      for (const s of rt.shots) {
        if (!s.alive || (s.slot < 0) !== (core === 1)) continue;
        const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha;
        ctx.moveTo(x, y); ctx.lineTo(x - s.vx * 0.03, y - s.vy * 0.03); any = true;
      }
      if (!any) continue;
      ctx.strokeStyle = core ? THEME.ion : THEME.unit.gunner; ctx.globalAlpha = 0.45; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 1; ctx.lineWidth = 2.4; ctx.stroke();
    }
    // Shock waves (slot −2: the push of a hit on the core).
    for (const p of fx.pulses) {
      if (p.t >= 0.34) continue;
      const q = p.t / 0.34, e = 1 - (1 - q) * (1 - q);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.2 + 0.8 * e), 0, TAU);
      glowStroke(slotColor(state, p.slot), p.slot === -2 ? THEME.emberHot : '#ffffff', 3, 1 - q);
    }
  }

  /** The stick under the finger, in screen px. When the finger lies over the core, a ring shows where the core is. */
  function drawStick(stick) {
    const S = CONFIG.stick;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath(); ctx.arc(stick.bx, stick.by, S.max, 0, TAU);
    ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(stick.x, stick.y, 24, 0, TAU);
    ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.stroke();
    const sx = (ox + mx * k) / dpr, sy = (oy + my * k) / dpr, d = Math.hypot(sx - stick.x, sy - stick.y);
    if (d < S.near) {
      ctx.beginPath(); ctx.arc(sx, sy, 78, 0, TAU);
      ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 0.75 * Math.min(1, (S.near - d) / 30); ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.globalAlpha = 1;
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
        ctx.beginPath(); ctx.arc(fx.x, fx.y, CORE + 1100 * (1 - (1 - p) * (1 - p)), 0, TAU);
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
    ctx.beginPath(); ctx.arc(fx.x, fx.y, CORE + 900 * (1 - e), 0, TAU);
    glowStroke(THEME.ember, THEME.emberHot, 2.6, 0.9 * (1 - p * 0.6));
  }

  /** Guided first run: a ring travels to and fro – the drag of a finger. */
  function drawHint(time) {
    const x = CX + Math.sin(time * 2.4) * 90, y = H * 0.76;
    ctx.beginPath(); ctx.moveTo(CX - 90, y); ctx.lineTo(CX + 90, y);
    ctx.strokeStyle = THEME.ionDim; ctx.globalAlpha = 0.8; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); glowStroke(THEME.ion, THEME.ionHot, 2.6, 0.9);
  }

  /** One frame. `alpha` blends between the last two sim ticks. `opts`: stick, hint (first run), inShop. */
  function render(state, fx, alpha, time, opts) {
    const rt = state.rt, wave = state.phase === 'wave', me = rt.me;
    mx = me.px + (me.x - me.px) * alpha; my = me.py + (me.y - me.py) * alpha;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0);
    // Core hit, boss falls: the picture jolts once (at most 6 px, ART.md) and settles.
    const fox = ox, foy = oy;
    if (fx.joltT < fx.joltLen) { const q = 1 - fx.joltT / fx.joltLen, amp = fx.joltAmp * q * q * k; ox += Math.cos(fx.joltAng) * amp; oy += Math.sin(fx.joltAng) * amp; }
    field();
    ctx.lineJoin = ctx.lineCap = 'round';
    const I = wave ? fx.inset : 0;
    if (I > 0.5) { // the lost rim of the field goes dark
      ctx.fillStyle = 'rgba(4,6,11,0.6)';
      ctx.fillRect(0, 0, W, I); ctx.fillRect(0, H - I, W, I); ctx.fillRect(0, I, I, H - 2 * I); ctx.fillRect(W - I, I, I, H - 2 * I);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (glowOn) { fillGlow(state, fx, alpha, wave); putGlow(); }
    drawFrame(state, fx, I);
    // Wave start: a ring of light runs from the core across the grid, a wide faint echo follows it.
    for (let r = 0; r < 2; r++) {
      const p = (fx.ring - r * 0.1) / 0.6;
      if (p <= 0 || p >= 1) continue;
      ctx.beginPath(); ctx.arc(fx.x, fx.y, 40 + 760 * (1 - (1 - p) * (1 - p)), 0, TAU);
      glowStroke(THEME.ion, THEME.ionHot, r ? 5 : 2, (1 - p) * (r ? 0.35 : 1));
    }
    if (fx.boom < 0.9) { // a boss falls: a wave runs over the grid from where it stood
      const p = fx.boom / 0.9;
      ctx.beginPath(); ctx.arc(fx.boomX, fx.boomY, 30 + 1100 * (1 - (1 - p) * (1 - p)), 0, TAU);
      glowStroke(THEME.rose, '#ffd0e2', 3, 1 - p);
    }
    if (wave && fx.warnT < WARN + 0.25) { // a boss is about to arrive: the frame beats rose
      ctx.beginPath(); ctx.rect(3, 3, W - 6, H - 6);
      glowStroke(THEME.rose, '#ffd0e2', 3, 0.35 + 0.55 * Math.abs(Math.cos(time * 9)));
    }
    if (wave) {
      drawMarks(rt, alpha);
      const fade = CONFIG.economy.fade * T, blink = CONFIG.economy.blink * T;
      for (let i = 0; i < rt.shardTop; i++) {
        const s = rt.shards[i];
        if (!s.alive) continue;
        const left = fade - (rt.waveTick - s.born);
        ctx.globalAlpha = !s.pull && left < blink ? (Math.sin(time * 18 + i) > 0 ? 0.8 : 0.2) : 0.8 + 0.2 * Math.sin(time * 7 + i * 1.7);
        put(sprites.shard, s.px + (s.x - s.px) * alpha, s.py + (s.y - s.py) * alpha, 0, s.val > 2 ? 1.5 : 1);
      }
      ctx.globalAlpha = 1;
      drawUnits(state, fx, alpha, time);
      drawEnemies(rt, alpha, time);
    }
    for (const f of fx.flies) { // the light of the field flies home at the end of a wave
      if (f.t >= 0.35) continue;
      const p = f.t / 0.35, e = p * p;
      put(sprites.shard, f.x + (fx.x - f.x) * e, f.y + (fx.y - f.y) * e, p * 3, 1 - p * 0.5);
    }
    // Splinters.
    field();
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
    ctx.globalCompositeOperation = 'lighter';
    if (!opts.inShop) drawCore(state, fx, time, wave);
    if (opts.hint) drawHint(time);
    // Heavy blows: their number jumps out of the enemy and rises (few: fx.js lets one through every 0.2 s).
    ctx.font = DMG_FONT; ctx.fillStyle = THEME.ionHot; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const n of fx.dmgs) {
      if (n.t >= DMG_TIME) continue;
      const p = n.t / DMG_TIME, z = p < 0.15 ? 1.3 - 2 * p : 1;
      ctx.globalAlpha = p < 0.6 ? 1 : (1 - p) / 0.4;
      ctx.setTransform(k * z, 0, 0, k * z, fox + n.x * k, foy + (n.y - 30 * (1 - (1 - p) * (1 - p))) * k);
      ctx.fillText(n.text, 0, 0);
    }
    ctx.globalAlpha = 1;
    ox = fox; oy = foy;
    if (wave && opts.stick && opts.stick.on) drawStick(opts.stick);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Icon as a data URL for the DOM: 'unit' | 'enemy' | 'item' | 'value' | 'core' (same signs and colours as on the field). */
  const icons = new Map();
  function iconUrl(kind, type, px = 64) {
    const key = `${kind}:${type}:${px}`;
    if (icons.has(key)) return icons.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = px * 2;
    const g = c.getContext('2d');
    const enemy = kind === 'enemy', rose = enemy && CONFIG.enemies[type].rose, r = enemy ? CONFIG.enemies[type].r : 12;
    const zoom = (px * 2 * 0.3) / Math.max(r, 9);
    const color = kind === 'unit' ? THEME.unit[type] : rose ? THEME.rose : enemy ? THEME.ember : THEME.ion;
    const line = (enemy ? Math.min(3.4, ENEMY_LINE[type] + 1) : 3.4) * (px / 32) / zoom;
    g.lineJoin = g.lineCap = 'round';
    g.translate(px, px); g.scale(zoom, zoom);
    g.beginPath();
    if (kind === 'item') ITEM_GLYPH[type](g);
    else if (kind === 'value') VALUE_GLYPH[type](g);
    else if (kind === 'core') { hexagon(g, 0, 0, 11.5); CORE_MARK[type](g); }
    else { g.rotate(-Math.PI / 2); if (enemy) ENEMY_GLYPH[type](g, r); else UNIT_GLYPH[type](g); }
    if (kind === 'unit' && type !== 'weaver') { g.fillStyle = color; g.globalAlpha = 0.3; g.fill('evenodd'); g.globalAlpha = 1; }
    g.strokeStyle = color; g.lineWidth = line; g.shadowColor = color; g.shadowBlur = px * 0.3;
    g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#ffffff'; g.lineWidth = line * 0.4; g.stroke();
    const url = c.toDataURL();
    icons.set(key, url);
    return url;
  }

  resize();
  return { render, resize, lower, view, iconUrl, drawMini };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// Shop cards: the unit at work in a small field – the core, a pack of enemies, the unit doing what it does.
const TAIL = 18, STEP = 0.03;
const mini = new Float32Array((TAIL + 1) * 2); // scratch: the unit now and where it was
const tri = (v) => { const f = v - Math.floor(v); return f < 0.5 ? f * 2 : 2 - f * 2; }; // 0..1..0
/** Where a unit of `type` is at time t in a box w × h with the core at (cx, cy) (into mini[i*2], mini[i*2+1]). */
function miniAt(type, t, w, h, cx, cy, i) {
  const def = CONFIG.units[type], m = 14;
  let x = cx, y = cy;
  if (def.path === 'orbit') { const a = t * (type === 'pulsar' ? 1.5 : 3), r = h * (type === 'pulsar' ? 0.3 : 0.34); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; }
  else if (def.path === 'eight') { const a = t * 2; x = cx + Math.cos(a) * w * 0.36; y = cy + Math.sin(2 * a) * h * 0.36; }
  else if (def.path === 'lunge') { x = cx + Math.abs(Math.sin(t * 2.4)) * w * 0.4; }
  else if (def.path === 'follow') { x = cx - 24; y = cy - 18; }
  else if (def.path === 'drift') { x = cx + 10; y = cy; }
  else { const v = type === 'runner' ? 0.6 : 0.34; x = m + tri(t * v) * (w - 2 * m); y = m + tri(t * v * 1.8 + 0.3) * (h - 2 * m); }
  mini[i * 2] = x; mini[i * 2 + 1] = y;
}

/** One frame of a card preview. `c` = canvas (its size in device px), `dpr` = device px per CSS px. */
function drawMini(c, type, tier, t, dpr) {
  const g = c.getContext('2d'), w = c.width / dpr, h = c.height / dpr, def = CONFIG.units[type], color = THEME.unit[type];
  const side = def.path === 'lunge' || def.path === 'follow', cx = side ? w * 0.3 : w / 2, cy = side ? h * 0.58 : h / 2; // these work towards one side
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, w, h);
  g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  const stroke = (col, width, a = 1) => { g.strokeStyle = col; g.globalAlpha = a * 0.25; g.lineWidth = width * 3; g.stroke(); g.globalAlpha = a; g.lineWidth = width; g.stroke(); };
  const foe = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); ENEMY_GLYPH.runner(g, 7); stroke(THEME.ember, 1.6, 0.85); g.restore(); };
  g.beginPath(); hexagon(g, cx, cy, 8); stroke(THEME.ionHot, 1.8);
  if (side) foe(w * 0.8, cy, Math.PI); else { foe(cx + h * 0.42 + 12, cy + 8, Math.PI); foe(cx - h * 0.42 - 14, cy - 12, 0.2); }
  const long = type === 'tracer' ? 3 : type === 'runner' ? 1 : 0.6;
  for (let i = 0; i <= TAIL; i++) miniAt(type, t - i * STEP * long, w, h, cx, cy, i);
  const x = mini[0], y = mini[1];
  if (def.cut) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); stroke(color, 1.8, 0.9); }
  else if (def.field) { g.beginPath(); g.arc(x, y, h * 0.42, 0, TAU); g.setLineDash([6, 5]); g.lineDashOffset = -t * 10; stroke(color, 1.6, 0.6); g.setLineDash([]); }
  else if (def.path !== 'follow') for (let i = 0; i < TAIL; i++) { // its trail (the tracer leaves a wall that stays)
    const f = type === 'tracer' ? (i < TAIL - 4 ? 1 : 0.4) : (1 - i / TAIL) ** 2;
    g.beginPath(); g.moveTo(mini[i * 2], mini[i * 2 + 1]); g.lineTo(mini[i * 2 + 2], mini[i * 2 + 3]); stroke(color, 2.4, 0.8 * f);
  }
  if (def.pulse) { const p = (t * 0.9) % 1; g.beginPath(); g.arc(x, y, 6 + h * 0.5 * p, 0, TAU); stroke(color, 2, 1 - p); }
  if (def.range) for (let i = 0; i < 2; i++) { const p = (t * 1.5 + i / 2) % 1, tx = w * 0.8, sx = x + (tx - x) * p, sy = y + (cy - y) * p; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (tx - x) * 0.09, sy + (cy - y) * 0.09); stroke('#ffffff', 2); }
  const ang = def.path === 'follow' ? Math.atan2(cy - y, w * 0.8 - x) : def.path === 'drift' ? t * 0.4 : Math.atan2(mini[1] - mini[3], mini[0] - mini[2]);
  const z = 1 + 0.12 * (tier - 1);
  g.translate(x, y); g.rotate(ang); g.scale(z, z);
  g.beginPath(); UNIT_GLYPH[type](g);
  if (type !== 'weaver') { g.fillStyle = color; g.globalAlpha = 0.35; g.fill('evenodd'); }
  stroke(color, 2.6); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke();
}
