// Draws the field. Reads the state, never changes it. Glow comes from pre-rendered sprites and from
// drawing a line three times with 'lighter' – no shadowBlur and no filter inside the frame loop (ART.md).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { UNIT_GLYPH, ENEMY_GLYPH, ENEMY_LINE, ITEM_GLYPH, VALUE_GLYPH, SIGN_GLYPH, CORE_MARK, hexagon, tierMarks } from './glyphs.js';
import { TRAIL, CORE_TRAIL, DMG_TIME, HIT_TIME } from './fx.js';
import { value } from './sim/mods.js';
import { markRadius } from './sim/enemies.js';

const { w: W, h: H, cell: CELL, top: TOP } = CONFIG.field; // TOP = upper edge of the field; above it lies the band of the numbers
const KINDS = Object.keys(CONFIG.enemies);
const CX = W / 2, CY = H / 2, TAU = Math.PI * 2, T = CONFIG.tickRate;
const RIPPLE_TIME = 0.2, RIPPLE_RUN = 120;
const PART_COLOR = [THEME.ember, THEME.ion, THEME.volt, THEME.rose];
const PART_HOT = [THEME.emberHot, THEME.ionHot, '#fff6d0', '#ffd0e2'];
const FACES = { runner: 1, divider: 1, half: 1, charger: 1, shooter: 1, ram: 1 }; // enemies that look at the core
const DMG_FONT = `400 26px ${THEME.fontNum}`, WORTH_FONT = `400 17px ${THEME.fontNum}`;
const WORTH = Array.from({ length: 100 }, (_, i) => String(i)); // what a big light is worth, as text (nothing is built per frame)
const ZOOM = 1.8; // signs of the units are drawn this much larger than their 24 px raster
const BOLT_TAIL = 0.13; // seconds of its way a bolt drags behind it
const CORE = CONFIG.core.r, RING = CORE + 11, LOOK = CONFIG.look, WARN = CONFIG.feel.warn, SAFE = CONFIG.core.safe * T;
// Every unit type leaves its own trail: `len` ticks, `w` width, `style` line | dots | rails (see drawTrail).
const TRAILS = {
  runner: { len: 24, w: 1.1, style: 'line' }, orbiter: { len: 12, w: 1.2, style: 'line' }, shuttle: { len: 14, w: 0.7, style: 'rails' },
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
    s.bolt = sprite(CONFIG.bolt.r + 13, 13, THEME.ember, '#ffffff', (g) => { g.moveTo(0, 0); g.lineTo(0.01, 0); }, 12, 1); // a filled point with an ember glow …
    { const g = s.bolt.c.getContext('2d'); g.beginPath(); g.arc(0, 0, CONFIG.bolt.r * 0.72, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); } // … and a wide white-hot heart: no enemy looks like it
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
    g.fillStyle = THEME.void; g.fillRect(0, 0, W, TOP - 1); // the band of the numbers is not field: plain glass, no grid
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
        g.globalAlpha = 0.3 * f * f; g.lineWidth = 20; g.stroke();
      }
      if (CONFIG.units[u.type].burn && wallPath(g, state.rt, i, 0, 0)) { g.globalAlpha = 0.22; g.lineWidth = 16; g.stroke(); }
    }
    g.globalAlpha = 1;
  }
  const trailAt = (fx, i, q) => i * TRAIL * 2 + ((fx.trailHead - 1 - q + TRAIL * 2) % TRAIL) * 2;

  /** Path of the light walls of unit `slot`; `late` = 1: only those about to fade (drawn paler). Returns whether there is any. */
  function wallPath(c, rt, slot, late, time) {
    let any = false;
    c.beginPath();
    for (let i = 0; i < rt.walls.length; i++) {
      const w = rt.walls[i], left = w.until - rt.waveTick;
      if (left <= 0 || w.slot !== slot) continue;
      if (time && (left < (w.until - w.born) * 0.2) !== !!late) continue;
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
    ctx.beginPath(); ctx.rect(1, TOP, W - 2, H - TOP - 1); // the field begins under the band of the numbers
    glowStroke(THEME.ionDim, THEME.ionDim, 1.5);
    if (I > 0.5) { // Gegen-Kern: the frame has closed in
      const y = Math.max(TOP, 1 + I);
      ctx.beginPath(); ctx.rect(1 + I, y, W - 2 - 2 * I, H - 1 - I - y);
      glowStroke(THEME.rose, '#ffd0e2', 1.6, 0.9);
    }
    // Bounce: the frame lights up in the colour of the unit and a small wave runs along it to both sides.
    for (const r of fx.ripples) {
      if (r.t >= RIPPLE_TIME) continue;
      const p = r.t / RIPPLE_TIME, run = RIPPLE_RUN * (1 - (1 - p) * (1 - p)), horiz = r.side === 0 || r.side === 2;
      const lo = 1 + I, x = clamp(r.x, lo, W - lo), y = clamp(r.y, Math.max(TOP, lo), H - lo);
      ctx.beginPath();
      for (let dir = -1; dir <= 1; dir += 2) {
        const a = run * dir, b = (run - 46 * (1 - p)) * dir;
        if (horiz) { ctx.moveTo(clamp(x + a, lo, W - lo), y); ctx.lineTo(clamp(x + b, lo, W - lo), y); }
        else { ctx.moveTo(x, clamp(y + a, Math.max(TOP, lo), H - lo)); ctx.lineTo(x, clamp(y + b, Math.max(TOP, lo), H - lo)); }
      }
      glowStroke(slotColor(state, r.slot), THEME.ionHot, 3, 1 - p);
      ctx.globalAlpha = (1 - p) * (1 - p);
      put(sprites.spark, x, y, 0, 2.4 - p);
      field(); ctx.globalAlpha = 1;
    }
    if (fx.coreHit < 0.3) { // the core was hit: the whole frame flashes ember
      ctx.beginPath(); ctx.rect(1, TOP, W - 2, H - TOP - 1);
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
      ctx.beginPath(); ctx.arc(mx, my, CONFIG.core.collect * (1 + value(state.rt.m, 'collect')), 0, TAU);
      ctx.setLineDash([2, 10]); ctx.lineDashOffset = -time * 10; ctx.strokeStyle = THEME.volt; ctx.globalAlpha = 0.34; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // Just hit: it is a pale ghost while nothing can hurt it, and a ring around it runs out with that time (no blinking).
    const safe = wave ? me.safe / SAFE : 0, seen = safe > 0 ? 0.45 : 1, v = Math.hypot(me.vx, me.vy) / CONFIG.core.speed;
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
    if (safe > 0) { ctx.beginPath(); ctx.arc(mx, my, RING + 9, -Math.PI / 2, -Math.PI / 2 + TAU * safe); ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 0.8; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }
    // Life: a full ring that shrinks; low life burns ember.
    const share = state.core.hp / state.core.maxHp, a0 = -Math.PI / 2;
    ctx.beginPath(); ctx.arc(mx, my, RING, 0, TAU); ctx.strokeStyle = THEME.gridHi; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, my, RING, a0, a0 + TAU * Math.max(0.001, share));
    glowStroke(low ? THEME.ember : THEME.ion, low ? THEME.emberHot : THEME.ion, 4, low && !calm ? 0.7 + 0.3 * Math.sin(time * 9) : 0.95);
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
        const f = 1 - j / tr.len, a = 0.6 * f * f, w = (0.45 + 0.55 * f) * tr.w;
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
        const p = clamp((rt.waveTick + alpha - m.born) / (m.at - m.born), 0, 1), r0 = markRadius(m.type, m.n), r = r0 * (CONFIG.mark.ring - (CONFIG.mark.ring - 1) * p), q = 6 + r0 * 0.18;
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
      const lane = def.ai === 'charge' && e.mode === 1 ? def.dash * def.dashTime + def.r : def.ai === 'ram' && e.mode === 0 ? 1500 : 0;
      const life = def.boss || (def.hp >= LOOK.lifeFrom && e.hp < e.maxHp);
      if (lane || life) {
        field();
        if (lane) drawLane(x, y, e.dx, e.dy, lane, e.r * 2, 1 - e.timer / ((def.aim || def.wait) * T), color);
        if (life) { // what is left of a tough one, as an arc
          ctx.beginPath(); ctx.arc(x, y, e.r + 10, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, e.hp / e.maxHp));
          ctx.strokeStyle = def.rose ? THEME.rose : THEME.emberHot; ctx.globalAlpha = 0.85 * light; ctx.lineWidth = def.boss ? 5 : 2.4; ctx.stroke();
        }
      }
      ctx.globalAlpha = light; ctx.globalCompositeOperation = 'source-over';
      put(e.flash > 0 || (lane && !calm && e.timer % 20 < 8) ? sprites.flash[e.type] : sprites.enemy[e.type], x, y, ang, size); // 3 times a second
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.globalAlpha = 1;
    // Bolts: a white-hot dot that drags a short tail (no ring: rings are the swarm).
    field();
    ctx.beginPath();
    for (const b of rt.bolts) { if (!b.alive) continue; const x = b.px + (b.x - b.px) * alpha, y = b.py + (b.y - b.py) * alpha; ctx.moveTo(x, y); ctx.lineTo(x - b.vx * BOLT_TAIL, y - b.vy * BOLT_TAIL); }
    ctx.strokeStyle = THEME.ember; ctx.globalAlpha = 0.5; ctx.lineWidth = 6; ctx.stroke(); ctx.globalAlpha = 1;
    for (const b of rt.bolts) if (b.alive) put(sprites.bolt, b.px + (b.x - b.px) * alpha, b.py + (b.y - b.py) * alpha, 0, 1);
    field();
  }

  function drawUnits(state, fx, alpha, time) {
    const rt = state.rt;
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i], def = CONFIG.units[u.type], color = THEME.unit[u.type], top = u.tier === CONFIG.tier.max;
      const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha;
      field();
      drawTrail(fx, u, i, x, y);
      if (def.burn) for (let late = 0; late < 2; late++) { // walls of light: bright, then pale before they go out
        if (!wallPath(ctx, rt, i, late, time)) continue;
        ctx.strokeStyle = color; ctx.globalAlpha = late ? 0.06 : 0.16; ctx.lineWidth = 8; ctx.stroke(); // a quiet line: enemies in front of it stay readable
        ctx.globalAlpha = late ? 0.35 : 0.8; ctx.lineWidth = 2.4; ctx.stroke(); ctx.globalAlpha = 1;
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
      if (p.slot === -2) glowStroke(THEME.ember, THEME.emberHot, 2.4, 0.8 * (1 - q)); // the push of a hit: in the colour of the hit
      else glowStroke(slotColor(state, p.slot), '#ffffff', 3, 1 - q);
    }
  }

  /** The stick under the finger, in screen px. */
  function drawStick(stick) {
    const S = CONFIG.stick;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath(); ctx.arc(stick.bx, stick.by, S.max, 0, TAU);
    ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(stick.x, stick.y, 24, 0, TAU);
    ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.stroke();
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

  /** A fingertip in screen px: a capsule that comes in from below right; `press` 0–1 = how firmly it lies on the glass. */
  function drawFinger(x, y, press, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4);
    const r = 15, lift = (1 - press) * 10;
    ctx.translate(lift * 0.4, lift);
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.lineTo(r, 64); ctx.lineTo(-r, 64); ctx.closePath();
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = THEME.void2; ctx.globalAlpha = 0.9 * alpha; ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; glowStroke(THEME.ionHot, '#ffffff', 2.2, alpha);
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.arc(0, -2, 6, Math.PI, 0); ctx.strokeStyle = THEME.ionHot; ctx.globalAlpha = 0.6 * alpha; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore(); ctx.globalAlpha = 1;
  }

  /**
   * Guided first run: the mark of the step at the thing itself. `g` = { mark, t (seconds in the step), bold }.
   * finger: a fingertip lands beside the core, drags, and an arrow shows the core where it would run · light: a ring
   * on the nearest light (bold: a line to it) · unit: a ring on the first unit · cross: rings on the arrival signs ·
   * core: a ring on the core.
   */
  function drawGuide(state, g, time, alpha) {
    const rt = state.rt, beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(time * 5), size = g.bold ? 1.3 : 1;
    if (g.mark === 'core') { ctx.beginPath(); ctx.arc(mx, my, 62 + 8 * beat, 0, TAU); glowStroke(THEME.ion, THEME.ionHot, 2.4, 0.9); return; }
    if (g.mark === 'unit' && state.units[0]) {
      const u = state.units[0], x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha;
      ctx.beginPath(); ctx.arc(x, y, 44 + 6 * beat, 0, TAU); glowStroke(THEME.unit[u.type], '#ffffff', 2.6, 1);
      return;
    }
    if (g.mark === 'foe') { // every enemy on the field gets a ring: this is what to keep away from
      ctx.beginPath();
      for (let i = 0; i < rt.top; i++) { const e = rt.enemies[i]; if (!e.alive) continue; const r = e.r + 16 + 4 * beat; ctx.moveTo(e.x + r, e.y); ctx.arc(e.x, e.y, r, 0, TAU); }
      glowStroke(THEME.ember, THEME.emberHot, 2, 0.9);
      return;
    }
    if (g.mark === 'cross') {
      ctx.beginPath();
      for (const m of rt.marks) if (m.alive) { const r = CONFIG.enemies[m.type].r + 34 + 6 * beat; ctx.moveTo(m.x + r, m.y); ctx.arc(m.x, m.y, r, 0, TAU); }
      glowStroke(THEME.ionHot, '#ffffff', 2, 0.9);
      return;
    }
    if (g.mark === 'fade') { // the light that runs out next
      let best = null, born = Infinity;
      for (let i = 0; i < rt.shardTop; i++) { const s = rt.shards[i]; if (s.alive && !s.pull && s.born < born) { born = s.born; best = s; } }
      if (best) { ctx.beginPath(); ctx.arc(best.x, best.y, 22 + 6 * beat, 0, TAU); glowStroke(THEME.volt, '#fff6d0', 2.2, 0.9); }
      return;
    }
    if (g.mark === 'light') {
      let best = null, d2 = Infinity;
      for (let i = 0; i < rt.shardTop; i++) { const s = rt.shards[i]; if (!s.alive || s.pull) continue; const d = (s.x - mx) ** 2 + (s.y - my) ** 2; if (d < d2) { d2 = d; best = s; } }
      // The circle that gathers light, bright: this is what the sentence means.
      ctx.beginPath(); ctx.arc(mx, my, CONFIG.core.collect * (1 + value(rt.m, 'collect')), 0, TAU); ctx.setLineDash([2, 10]); ctx.lineDashOffset = calm ? 0 : -time * 10; glowStroke(THEME.volt, '#fff6d0', 2.4, 0.6 + 0.4 * beat); ctx.setLineDash([]);
      if (!best) return;
      ctx.beginPath(); ctx.arc(best.x, best.y, (24 + 8 * beat) * size, 0, TAU); glowStroke(THEME.volt, '#fff6d0', 2.6, 1);
      if (g.bold) { ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(best.x, best.y); ctx.setLineDash([10, 10]); ctx.lineDashOffset = calm ? 0 : -time * 40; ctx.strokeStyle = THEME.volt; ctx.globalAlpha = 0.8; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
      return;
    }
    if (g.mark !== 'finger') return;
    // The steering, in screen px (the same size on every device): the finger lands below the core, slides a short way
    // to the right and RESTS there – a pale core keeps running that way for as long as it rests. Back to the middle:
    // the pale core stands. Then the finger lifts.
    const p = calm ? 0.5 : (g.t % 4.2) / 4.2, way = CONFIG.stick.full * size;
    const sx = (ox + mx * k) / dpr, sy = (oy + my * k) / dpr, bx = sx - way / 2, by = sy + Math.max(96, 150 * view.scale);
    const out = clamp((p - 0.12) / 0.1, 0, 1), back = clamp((p - 0.72) / 0.08, 0, 1), push = out * (1 - back); // 0 = middle, 1 = pushed
    const press = clamp((p - 0.04) / 0.06, 0, 1) * clamp((0.96 - p) / 0.06, 0, 1), fade = clamp(p / 0.05, 0, 1) * clamp((1 - p) / 0.05, 0, 1);
    const run = clamp((p - 0.14) / 0.6, 0, 1), gx = sx + 60 + run * Math.min(260, view.w * 0.24), fx2 = bx + way * push;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (press > 0) {
      // The stick as it will look: its ring where the finger landed, the finger a short way off the middle.
      ctx.beginPath(); ctx.arc(bx, by, CONFIG.stick.max, 0, TAU); ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.3 * press; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(fx2, by, 24, 0, TAU); ctx.globalAlpha = 0.6 * press; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
      if (run > 0) { // the way the core runs while the finger rests, and the pale core at its head
        ctx.beginPath(); ctx.moveTo(sx + 40, sy); ctx.lineTo(gx - 30, sy); ctx.setLineDash([3, 9]); ctx.strokeStyle = THEME.ion; ctx.globalAlpha = 0.8 * press; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); hexagon(ctx, gx, sy, 20); ctx.globalAlpha = 1; glowStroke(THEME.ion, THEME.ionHot, 2.4, 0.9 * press);
        if (push > 0.5) { ctx.beginPath(); ctx.moveTo(gx + 28, sy - 10); ctx.lineTo(gx + 38, sy); ctx.lineTo(gx + 28, sy + 10); glowStroke(THEME.ion, THEME.ionHot, 2.6, press); } // it is running
      }
    }
    drawFinger(fx2, by, press, calm ? 1 : fade);
    field();
  }

  /**
   * One frame. `alpha` blends between the last two sim ticks. `opts`: stick, inShop, guide ({ mark, t, bold } of the
   * guided first run), calm (reduced motion: no jolt, nothing pulses).
   */
  let calm = false;
  function render(state, fx, alpha, time, opts) {
    calm = !!opts.calm;
    const rt = state.rt, wave = state.phase === 'wave', me = rt.me;
    mx = me.px + (me.x - me.px) * alpha; my = me.py + (me.y - me.py) * alpha;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0);
    // Core hit, boss falls: the picture jolts once (at most 6 px, ART.md) and settles.
    const fox = ox, foy = oy;
    if (!calm && fx.joltT < fx.joltLen) { const q = 1 - fx.joltT / fx.joltLen, amp = fx.joltAmp * q * q * k; ox += Math.cos(fx.joltAng) * amp; oy += Math.sin(fx.joltAng) * amp; }
    field();
    // Everything of the field is drawn below the band of the numbers: no trail, no lane, no glow runs behind them.
    ctx.save(); ctx.beginPath(); ctx.rect(0, TOP - 2, W, H - TOP + 2); ctx.clip();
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
      ctx.beginPath(); ctx.rect(3, TOP + 2, W - 6, H - TOP - 5);
      glowStroke(THEME.rose, '#ffd0e2', 3, calm ? 0.8 : 0.35 + 0.55 * Math.abs(Math.cos(time * 6)));
    }
    if (wave) {
      drawMarks(rt, alpha);
      // Light lies still and bright. In its last seconds it shrinks and pales until it is gone (no blinking); the
      // light of the guided first wave never runs out. A big one carries what it is worth.
      const fade = state.intro && state.wave === 1 ? Infinity : CONFIG.economy.fade * T, blink = CONFIG.economy.blink * T;
      let worth = false;
      for (let i = 0; i < rt.shardTop; i++) {
        const s = rt.shards[i];
        if (!s.alive) continue;
        const left = s.pull ? 1 : clamp((fade - (rt.waveTick - s.born)) / blink, 0, 1), big = s.val >= LOOK.worth;
        ctx.globalAlpha = 0.35 + 0.65 * left;
        put(sprites.shard, s.px + (s.x - s.px) * alpha, s.py + (s.y - s.py) * alpha, 0, (big ? 1.5 : 1) * (0.45 + 0.55 * left));
        if (big) worth = true;
      }
      ctx.globalAlpha = 1;
      if (worth) { // few: only brutes, elites and bosses drop them
        ctx.font = WORTH_FONT; ctx.fillStyle = THEME.volt; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const z = Math.max(1, 14 / (17 * view.scale)); // never under 14 px on the glass
        for (let i = 0; i < rt.shardTop; i++) {
          const s = rt.shards[i];
          if (!s.alive || s.val < LOOK.worth) continue;
          ctx.setTransform(k * z, 0, 0, k * z, ox + (s.px + (s.x - s.px) * alpha + 13) * k, oy + (s.py + (s.y - s.py) * alpha) * k);
          ctx.fillText(WORTH[Math.min(99, s.val)], 0, 0);
        }
        field();
      }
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
    if (wave && opts.guide && opts.guide.mark) { field(); drawGuide(state, opts.guide, time, alpha); }
    // Heavy blows: their number jumps out of the enemy and rises (few: fx.js lets one through every 0.2 s).
    // A hit on the core: what it cost, in ember, larger and longer.
    ctx.font = DMG_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalCompositeOperation = 'source-over';
    for (const n of fx.dmgs) {
      const len = n.own ? HIT_TIME : DMG_TIME;
      if (n.t >= len) continue;
      const p = n.t / len, z = (p < 0.15 ? 1.3 - 2 * p : 1) * (n.own ? 1.5 : 1) * Math.max(1, 14 / (26 * view.scale)); // never under 14 px on the glass
      ctx.fillStyle = n.own ? THEME.emberHot : THEME.ionHot;
      ctx.globalAlpha = p < 0.6 ? 1 : (1 - p) / 0.4;
      if (n.own) { ctx.strokeStyle = THEME.void; ctx.lineWidth = 5; ctx.lineJoin = 'round'; }
      ctx.setTransform(k * z, 0, 0, k * z, fox + n.x * k, foy + (n.y - 30 * (1 - (1 - p) * (1 - p))) * k);
      if (n.own) ctx.strokeText(n.text, 0, 0); // a dark rim: it reads on any trail
      ctx.fillText(n.text, 0, 0);
      if (n.own && n.kind >= 0) { // and who it was: the sign of that enemy kind (or of its bolt) beside the number
        const type = KINDS[n.kind], sx = n.x + (18 + 9 * n.text.length) * z, sy = n.y - 30 * (1 - (1 - p) * (1 - p)), keep = ox, keepY = oy;
        ox = fox; oy = foy;
        if (n.bolt) put(sprites.bolt, sx + 14 * z, sy, 0, 1.5 * z); else put(sprites.enemy[type], sx + 16 * z, sy, 0, (15 / CONFIG.enemies[type].r) * z);
        ox = keep; oy = keepY;
      }
    }
    ctx.restore(); // the clip of the field ends here
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    ox = fox; oy = foy;
    if (wave && opts.stick && opts.stick.on) drawStick(opts.stick);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Icon as a data URL for the DOM: 'unit' | 'enemy' | 'item' | 'value' | 'core' | 'sign' (same signs and colours as on the field). */
  const icons = new Map();
  function iconUrl(kind, type, px = 64) {
    const key = `${kind}:${type}:${px}`;
    if (icons.has(key)) return icons.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = px * 2;
    const g = c.getContext('2d');
    const enemy = kind === 'enemy', rose = enemy && CONFIG.enemies[type].rose, r = enemy ? CONFIG.enemies[type].r : 12;
    const zoom = (px * 2 * 0.3) / Math.max(r, 9);
    const color = kind === 'unit' ? THEME.unit[type] : rose ? THEME.rose : enemy ? THEME.ember : kind === 'sign' && type !== 'star' ? (type === 'light' ? THEME.volt : THEME.ember) : THEME.ion;
    const line = (enemy ? Math.min(3.4, ENEMY_LINE[type] + 1) : 3.4) * (px / 32) / zoom;
    g.lineJoin = g.lineCap = 'round';
    g.translate(px, px); g.scale(zoom, zoom);
    g.beginPath();
    if (kind === 'item') ITEM_GLYPH[type](g);
    else if (kind === 'value') VALUE_GLYPH[type](g);
    else if (kind === 'sign') SIGN_GLYPH[type](g);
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
  return { render, resize, lower, view, iconUrl, drawMini, drawHelp };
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

/**
 * Pictures of "So spielst du": the game itself in a small box, one per card (`id` of a card in texts.js).
 * `c` = canvas (its size in device px), `t` = seconds (pass a fixed value for a still picture).
 */
function drawHelp(c, id, t, dpr) {
  const g = c.getContext('2d'), w = c.width / dpr, h = c.height / dpr, cx = w / 2, cy = h / 2, u = Math.min(w, h) / 200;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, w, h);
  g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  const stroke = (col, width, a = 1) => { g.strokeStyle = col; g.globalAlpha = a * 0.25; g.lineWidth = width * 3; g.stroke(); g.globalAlpha = a; g.lineWidth = width; g.stroke(); g.globalAlpha = 1; };
  const at = (x, y, ang, z, draw) => { g.save(); g.translate(x, y); g.rotate(ang); g.scale(z * u, z * u); g.beginPath(); draw(g); g.restore(); };
  const foe = (x, y, ang, type = 'runner', a = 0.9) => { at(x, y, ang, 1, (q) => ENEMY_GLYPH[type](q, 11)); stroke(THEME.ember, 1.8, a); };
  const me = (x, y) => { at(x, y, 0, 1, (q) => hexagon(q, 0, 0, 13)); stroke(THEME.ionHot, 2.2); g.beginPath(); g.arc(x, y, 21 * u, 0, TAU); stroke(THEME.ion, 2); };
  const light = (x, y, a = 1) => { at(x, y, 0, 0.75, SIGN_GLYPH.light); stroke(THEME.volt, 1.8, a); };
  const unit = (type, x, y, ang) => { at(x, y, ang, 1, UNIT_GLYPH[type]); stroke(THEME.unit[type], 2.2); };
  const loop = (period) => (t % period) / period;
  if (id === 'goal') { // the core holds out; the row of marks below is the run: twenty waves, the bosses in rose
    me(cx, cy - 14 * u);
    const a = t * 2.2; unit('orbiter', cx + Math.cos(a) * 46 * u, cy - 14 * u + Math.sin(a) * 46 * u, a + Math.PI / 2);
    for (let i = 0; i < 5; i++) { const b = i * 1.26 + 0.4, d = 1 - 0.25 * loop(3 + i * 0.4); foe(cx + Math.cos(b) * d * (w / 2 - 26 * u), cy - 14 * u + Math.sin(b) * d * (h / 2 - 46 * u), b + Math.PI); }
    const n = CONFIG.waves, x0 = w * 0.1, gap = (w * 0.8) / (n - 1), now = Math.floor(t * 1.5) % (n + 4);
    for (let i = 0; i < n; i++) {
      const boss = Object.keys(CONFIG.waveTable[i].mix).some(k => CONFIG.enemies[k].boss);
      g.beginPath(); g.moveTo(x0 + i * gap, h - 14 * u); g.lineTo(x0 + i * gap, h - (boss ? 34 : 26) * u);
      stroke(boss ? THEME.rose : THEME.ion, 2.4 * u, i <= now ? 1 : 0.3);
    }
  } else if (id === 'move') { // the finger slides a short way and rests – the core keeps running that way until it goes back
    const p = loop(4), out = clamp((p - 0.1) / 0.1, 0, 1), back = clamp((p - 0.7) / 0.08, 0, 1), push = out * (1 - back), on = p > 0.05 && p < 0.92 ? 1 : 0.25;
    const run = clamp((p - 0.12) / 0.6, 0, 1), bx = cx - 30 * u, by = cy + 46 * u;
    g.beginPath(); g.arc(bx, by, 34 * u, 0, TAU); stroke(THEME.ion, 1.4, 0.5 * on);
    g.beginPath(); g.arc(bx + 26 * u * push, by, 15 * u, 0, TAU); stroke(THEME.ionHot, 2, on);
    const x0 = w * 0.16, x = x0 + (w * 0.62) * run, y = cy - 40 * u;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x, y); stroke(THEME.ion, 5 * u, 0.3);
    me(x, y);
    if (push > 0.5) { g.beginPath(); g.moveTo(x + 30 * u, y - 8 * u); g.lineTo(x + 38 * u, y); g.lineTo(x + 30 * u, y + 8 * u); stroke(THEME.ionHot, 2.2); }
  } else if (id === 'shop') { // light flies to the core; a card costs light
    const x = w * 0.28;
    me(x, cy);
    g.beginPath(); g.arc(x, cy, 58 * u, 0, TAU); g.setLineDash([2, 8]); stroke(THEME.volt, 1.4, 0.5); g.setLineDash([]);
    for (let i = 0; i < 3; i++) { const p = loop(1.8 + i * 0.5), a = 1.9 + i * 1.25, d = (88 - 70 * p * p) * u; light(x + Math.cos(a) * d, cy + Math.sin(a) * d, 1 - p * 0.3); }
    const kx = w * 0.72, kw = 76 * u, kh = 118 * u;
    g.beginPath(); g.moveTo(kx - kw / 2 + 10 * u, cy - kh / 2); g.lineTo(kx + kw / 2, cy - kh / 2); g.lineTo(kx + kw / 2, cy + kh / 2 - 10 * u); g.lineTo(kx + kw / 2 - 10 * u, cy + kh / 2); g.lineTo(kx - kw / 2, cy + kh / 2); g.lineTo(kx - kw / 2, cy - kh / 2 + 10 * u); g.closePath();
    stroke(THEME.ionDim, 1.6);
    unit('orbiter', kx, cy - 22 * u, t * 1.4);
    light(kx - 14 * u, cy + 34 * u);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = THEME.volt; g.font = `300 ${Math.round(22 * u)}px ${THEME.fontNum}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(String(CONFIG.units.orbiter.price), kx - 2 * u, cy + 35 * u);
    g.globalCompositeOperation = 'lighter';
    g.beginPath(); g.moveTo(w * 0.47, cy); g.lineTo(w * 0.56, cy); g.moveTo(w * 0.53, cy - 6 * u); g.lineTo(w * 0.56, cy); g.lineTo(w * 0.53, cy + 6 * u); stroke(THEME.inkDim, 2);
  } else if (id === 'danger') { // the cross where an enemy will stand, the lane of a charger, a bolt
    const p = loop(2.2), x = w * 0.24, y = cy - 26 * u;
    if (p < 0.6) { const q = p / 0.6; at(x, y, 0, 1.5, SIGN_GLYPH.cross); stroke(THEME.ember, 1.8, 0.4 + 0.6 * q); g.beginPath(); g.arc(x, y, (34 - 14 * q) * u, 0, TAU * q); stroke(THEME.ember, 1.6); }
    else foe(x, y, 0.5, 'runner');
    const lx = w * 0.16, ly = cy + 52 * u, len = w * 0.68, q = loop(2.8);
    g.beginPath(); g.rect(lx, ly - 13 * u, len, 26 * u); g.fillStyle = THEME.ember; g.globalAlpha = 0.14; g.fill(); g.globalAlpha = 1;
    g.beginPath(); g.moveTo(lx, ly - 13 * u); g.lineTo(lx + len, ly - 13 * u); g.moveTo(lx, ly + 13 * u); g.lineTo(lx + len, ly + 13 * u); stroke(THEME.ember, 1.2, 0.7);
    foe(lx + (q < 0.6 ? 0 : (q - 0.6) / 0.4) * len * 0.9, ly, 0, 'charger');
    me(w * 0.72, cy - 30 * u);
    g.beginPath(); g.arc(w * 0.72 - (26 + 50 * (1 - loop(1.9))) * u, cy - 30 * u, 5 * u, 0, TAU); stroke(THEME.emberHot, 2.4);
  } else { // tips: run in arcs – the pack follows and never gets you
    const a = t * 1.5, rx = 62 * u, ry = 44 * u;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.setLineDash([3, 8]); stroke(THEME.ionDim, 1.6); g.setLineDash([]);
    me(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    for (let i = 0; i < 3; i++) { const b = a - 0.9 - i * 0.42, d = 1 - 0.1 * i; foe(cx + Math.cos(b) * rx * d, cy + Math.sin(b) * ry * d, b + Math.PI / 2 + 0.3); }
    light(cx + 8 * u, cy - 6 * u); light(cx - 16 * u, cy + 10 * u, 0.7);
  }
}

/**
 * The app icon (ART.md): black glass, the core as a hot hexagon, one cyan course with a bounce at the frame.
 * Fills the whole canvas, nothing is see-through. Drawn once by the scene `icon` (scenes.mjs).
 */
export function drawAppIcon(c) {
  const s = c.width, g = c.getContext('2d', { alpha: false }), p = (v) => v * s;
  g.fillStyle = THEME.void; g.fillRect(0, 0, s, s);
  g.lineCap = g.lineJoin = 'round';
  for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(p(i / 8), 0); g.lineTo(p(i / 8), s); g.moveTo(0, p(i / 8)); g.lineTo(s, p(i / 8)); g.strokeStyle = i % 4 ? THEME.grid : THEME.gridHi; g.lineWidth = s / 400; g.stroke(); }
  const halo = g.createRadialGradient(p(0.38), p(0.64), 0, p(0.38), p(0.64), p(0.5));
  halo.addColorStop(0, 'rgba(92,242,255,0.22)'); halo.addColorStop(1, 'rgba(92,242,255,0)');
  g.fillStyle = halo; g.fillRect(0, 0, s, s);
  const glow = (color, hot, width) => {
    g.shadowColor = color; g.strokeStyle = color; g.lineWidth = p(width);
    g.shadowBlur = p(0.05); g.stroke(); g.shadowBlur = p(0.02); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = hot; g.lineWidth = p(width * 0.4); g.stroke();
  };
  // The frame at the top, and the course of a runner that bounces off it.
  g.beginPath(); g.moveTo(p(0.1), p(0.16)); g.lineTo(p(0.9), p(0.16)); glow(THEME.ionDim, THEME.ionDim, 0.008);
  const A = [0.1, 0.92], B = [0.6, 0.16], C2 = [0.83, 0.5];
  const trail = g.createLinearGradient(p(A[0]), p(A[1]), p(B[0]), p(B[1]));
  trail.addColorStop(0, 'rgba(53,226,255,0)'); trail.addColorStop(1, THEME.unit.runner);
  g.beginPath(); g.moveTo(p(A[0]), p(A[1])); g.lineTo(p(B[0]), p(B[1])); g.strokeStyle = trail; g.lineWidth = p(0.022); g.shadowColor = THEME.unit.runner; g.shadowBlur = p(0.04); g.stroke(); g.shadowBlur = 0;
  g.beginPath(); g.moveTo(p(B[0]), p(B[1])); g.lineTo(p(C2[0]), p(C2[1])); glow(THEME.unit.runner, '#ffffff', 0.022);
  g.beginPath(); g.moveTo(p(B[0] - 0.13), p(0.16)); g.lineTo(p(B[0] + 0.13), p(0.16)); glow(THEME.ion, '#ffffff', 0.016);
  g.save(); g.translate(p(C2[0]), p(C2[1])); g.rotate(Math.atan2(C2[1] - B[1], C2[0] - B[0])); g.scale(s / 150, s / 150);
  g.beginPath(); UNIT_GLYPH.runner(g); g.fillStyle = THEME.void; g.fill(); g.restore();
  g.save(); g.translate(p(C2[0]), p(C2[1])); g.rotate(Math.atan2(C2[1] - B[1], C2[0] - B[0])); g.scale(s / 150, s / 150);
  g.beginPath(); UNIT_GLYPH.runner(g); g.restore(); glow(THEME.unit.runner, '#ffffff', 0.016);
  // The core: a hot hexagon in its ring of life.
  g.beginPath(); hexagon(g, p(0.38), p(0.64), p(0.125)); g.fillStyle = THEME.void; g.fill();
  g.fillStyle = 'rgba(234,255,255,0.22)'; g.fill(); glow(THEME.ion, '#ffffff', 0.02);
  g.beginPath(); g.arc(p(0.38), p(0.64), p(0.2), 0, TAU); glow(THEME.ion, THEME.ionHot, 0.014);
}
