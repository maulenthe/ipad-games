// Draws the state. Never changes it.
import { CONFIG } from './config.js';
import { INK, PAPER, TEXTINK, engine, paintSprites, paintValley, pond, sack, wagon, warePath } from './paint.js';
import { buildPath, sample } from './sim/route.js';
import { DOTS, markAt, wet, woodOpen } from './sim/ground.js';
import { LIFT } from './hand.js';
import { enemyAt, speedOf } from './sim/step.js';
import { cargoMax, hpMax, price, priceNext, rangeOf, station, stockMax } from './sim/state.js';
import { groupSize } from './sim/waves.js';
import { TEXT } from './text.js';
import { BAD, lineRows, siteRows } from './show.js';

const P = { x: 0, y: 0, a: 0 }, Q = { x: 0, y: 0, a: 0 }, R = { x: 0, y: 0, r: 0 }, TAU = Math.PI * 2;
const SOFT = '#5A5B5E', FOE = '#6E4FA3';
const FONT = '"Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif';

/**
 * `frame` = null for the game itself (fills the window), or { w, h, x, y, span } for a small picture of the game:
 * w × h CSS px, centred on world x/y, `span` world px wide ("So spielst du" shows real pieces of the valley).
 */
export function createRenderer(bg, c, fx, hand, frame = null) {
  const g = c.getContext('2d');
  const view = { w: 0, h: 0, k: 1, ox: 0, oy: 0, dpr: 1, slotX: 0 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // nothing swings, pulses or glides by itself
  let sprites = null, art = {}, sheets = null, time = 0, ground = '', last = null;
  const shown = new Map(); // displayed stock per tower, follows the real one

  function resize() {
    view.w = frame ? frame.w : innerWidth; view.h = frame ? frame.h : innerHeight; view.dpr = Math.min(2, devicePixelRatio || 1);
    view.k = frame ? view.w / frame.span : Math.min(view.w / CONFIG.world.w, view.h / CONFIG.world.h);
    view.ox = frame ? view.w / 2 - frame.x * view.k : (view.w - CONFIG.world.w * view.k) / 2; view.oy = frame ? view.h / 2 - frame.y * view.k : (view.h - CONFIG.world.h * view.k) / 2;
    view.slotX = 0;
    c.width = view.w * view.dpr; c.height = view.h * view.dpr;
    ground = '';
    sprites = paintSprites(view.k * view.dpr * 1.15, sheets);
  }
  /** The ground is painted once and again only when a special choice changes the valley. */
  function valley(s) {
    const key = `${s.valley.clear}${s.valley.marsh}`;
    last = s;
    if (key === ground) return;
    ground = key; paintValley(bg, view, art.valley, sheets?.terrain, s);
  }
  const setArt = (a, s) => { art = a; sheets = s; resize(); };
  const getArt = () => [art, sheets];
  const toWorld = (x, y, out) => { out.x = (x - view.ox) / view.k; out.y = (y - view.oy) / view.k; return out; };

  function trace(p) { g.beginPath(); for (let i = 0; i < p.xs.length; i++) g[i ? 'lineTo' : 'moveTo'](p.xs[i], p.ys[i]); }

  const shapes = new WeakMap();
  /** Everything a track needs, once per path: middle, both rails, and the pieces over water. */
  function track(p) {
    let q = shapes.get(p);
    if (q && q.ground === ground) return q;
    q = { mid: new Path2D(), left: new Path2D(), right: new Path2D(), deck: null, aisle: null, ground };
    const n = p.xs.length;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), l = Math.hypot(p.xs[b] - p.xs[a], p.ys[b] - p.ys[a]) || 1;
      const nx = -(p.ys[b] - p.ys[a]) / l * 4.2, ny = (p.xs[b] - p.xs[a]) / l * 4.2, to = i ? 'lineTo' : 'moveTo';
      q.mid[to](p.xs[i], p.ys[i]); q.left[to](p.xs[i] + nx, p.ys[i] + ny); q.right[to](p.xs[i] - nx, p.ys[i] - ny);
    }
    for (let d = 0, on = false; d <= p.len; d += 7) {
      sample(p, d, Q);
      if (wet(Q.x, Q.y, -2)) { q.deck ??= new Path2D(); q.deck[on ? 'lineTo' : 'moveTo'](Q.x, Q.y); on = true; } else on = false;
    }
    for (let d = 0, on = false; d <= p.len; d += 7) { // through a wood: a cleared aisle
      sample(p, d, Q);
      const wood = last && CONFIG.woods.some((w) => woodOpen(last, w) && ((Q.x - w.x) / (w.rx + 4)) ** 2 + ((Q.y - w.y) / (w.ry + 4)) ** 2 <= 1);
      if (wood) { q.aisle ??= new Path2D(); q.aisle[on ? 'lineTo' : 'moveTo'](Q.x, Q.y); on = true; } else on = false;
    }
    shapes.set(p, q);
    return q;
  }
  function stroke(path, w, c) { g.lineWidth = w; g.strokeStyle = c; g.stroke(path); }

  /** A line as a railway in the land: bank, gravel, sleepers and two rails in the colour of its ware. */
  function rail(p, ware, hot = false, alpha = 1) {
    if (p.xs.length < 2) return;
    const q = track(p), col = CONFIG.wares[ware].color;
    g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
    if (q.aisle) { stroke(q.aisle, 44, 'rgba(62,80,66,.34)'); stroke(q.aisle, 36, '#A7B397'); }
    if (hot) stroke(q.mid, 31, 'rgba(246,241,228,.75)');
    g.translate(2, 5); stroke(q.mid, 23, 'rgba(58,66,50,.30)'); g.translate(-2, -5); // the bank
    stroke(q.mid, 22, '#A2946E'); stroke(q.mid, 18.5, '#E2D5AE'); // gravel
    if (q.deck) { // over water: a timber bridge on piers
      g.lineCap = 'butt';
      g.translate(3, 11); stroke(q.deck, 20, 'rgba(38,58,66,.35)'); g.translate(-3, -11);
      g.setLineDash([5, 16]); g.translate(0, 8); stroke(q.deck, 22, '#5B4028'); g.translate(0, -8); g.setLineDash([]);
      stroke(q.deck, 26, '#5B4028'); stroke(q.deck, 21, '#B48A5C');
    }
    g.lineCap = 'butt'; g.setLineDash([3.4, 5.4]); stroke(q.mid, 16, '#5E452D'); g.setLineDash([]);
    g.lineCap = 'round';
    for (const x of [q.left, q.right]) { stroke(x, 5, '#4A2F14'); stroke(x, 3.4, col); }
    g.globalAlpha = 1;
  }

  function base(x, y, r, ware, fill, ready) { // the socket: a glass in the shape of its ware
    const w = CONFIG.wares[ware];
    g.fillStyle = 'rgba(42,43,46,.20)'; warePath(g, ware, x + 2, y + 5, r + 2); g.fill();
    g.fillStyle = PAPER; warePath(g, ware, x, y, r + 2); g.fill();
    g.fillStyle = ready ? '#CFC8B4' : '#BDBBAE'; warePath(g, ware, x, y, r - 1.5); g.fill();
    if (fill > 0.01) {
      g.save(); warePath(g, ware, x, y, r - 1.5); g.clip();
      const top = y + r - fill * r * 2, wave = fill < 0.98 ? 1.6 : 0;
      g.fillStyle = w.color; g.beginPath(); g.moveTo(x - r, y + r); g.lineTo(x - r, top);
      for (let i = 0; i <= 8; i++) g.lineTo(x - r + i * r / 4, top + Math.sin(time * 2.4 + i * 1.1 + x) * wave);
      g.lineTo(x + r, y + r); g.fill(); g.restore();
    }
  }

  function put(sp, x, y, k, asleep = 0) {
    const s = sp.size * k;
    if (asleep < 1) g.drawImage(sp.c, x - s / 2, y - s * 0.78, s, s);
    if (asleep > 0) { g.globalAlpha = asleep; g.drawImage(sp.sleep, x - s / 2, y - s * 0.78, s, s); g.globalAlpha = 1; }
  }

  const sleepy = new Map();
  function tower(s, t, dt) {
    const max = stockMax(t);
    if (t.down) shown.set(t.id, 0);
    let v = shown.get(t.id) ?? t.stock; v += (t.stock - v) * Math.min(1, dt * 9); shown.set(t.id, v);
    let z = sleepy.get(t.id) ?? 1; const want = v < 0.7 ? 1 : 0; z += (want - z) * Math.min(1, dt * 7); sleepy.set(t.id, z);
    const k = fx.scale(t.id), fill = Math.max(0, Math.min(1, v / max)), linked = s.lines.some((l) => l.stops.includes(t.id));
    wounds(t, 37);
    base(t.x, t.y, 30 * k, t.ware, fill, linked);
    put(sprites[t.ware], t.x, t.y + 11, k, z);
    for (let i = 1; i < t.level; i++) { // pennants for each upgrade
      const x = t.x + (i === 1 ? 20 : -20), y = t.y + 6;
      g.strokeStyle = TEXTINK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 25); g.stroke();
      g.fillStyle = CONFIG.wares[t.ware].dark; g.beginPath(); g.moveTo(x, y - 25); g.lineTo(x + 13, y - 20); g.lineTo(x, y - 14); g.fill();
    }
    if (t.down) { ruin(t); return; }
    if (fill <= CONFIG.towers.warn) { // it calls for goods: a bubble with the missing shape
      const side = 1;
      const x = t.x + 29 * side, y = t.y - 40, empty = v < 0.7;
      g.fillStyle = empty ? INK : PAPER; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(x - 11 * side, y + 5); g.lineTo(x - 13 * side, y + 17); g.lineTo(x - side, y + 12); g.fill();
      g.strokeStyle = CONFIG.wares[t.ware].color; g.fillStyle = CONFIG.wares[t.ware].color; g.lineWidth = 2.6; warePath(g, t.ware, x, y, 6.5); if (empty) g.stroke(); else { g.stroke(); g.save(); g.clip(); g.fillRect(x - 8, y + 6.5 - 13 * fill / CONFIG.towers.warn, 16, 14); g.restore(); }
    }
  }

  function wounds(x, r) { // what is left of it, only once it was hit
    const k = x.hp / hpMax(x);
    if (k >= 1 || x.down) return;
    g.lineCap = 'butt'; g.lineWidth = 5; g.strokeStyle = 'rgba(29,27,38,.35)'; g.beginPath(); g.arc(x.x, x.y, r, 0, TAU); g.stroke();
    g.strokeStyle = '#B3261E'; g.beginPath(); g.arc(x.x, x.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke();
  }
  /** Broken tower or plundered yard: it burns until a train comes by. */
  function ruin(x) {
    flames(g, x.x, x.y, calm ? 0 : time);
    if (!calm) for (let i = 0; i < 3; i++) { const q = (time * 0.5 + i / 3) % 1; g.fillStyle = `rgba(60,56,64,${0.35 * (1 - q)})`; g.beginPath(); g.arc(x.x - 14 + i * 14 + q * 8, x.y - 12 - q * 34, 5 + q * 9, 0, TAU); g.fill(); }
    g.fillStyle = INK; g.beginPath(); g.arc(x.x + 30, x.y - 38, 17, 0, TAU); g.fill();
    engine(g, x.x + 30, x.y - 38, 0, 'bolt', 0.72);
  }

  function yard(s, y, dt) {
    const k = fx.scale(y.id), linked = s.lines.some((l) => l.stops.includes(y.id));
    let z = sleepy.get(y.id) ?? 0; z += ((y.down ? 1 : 0) - z) * Math.min(1, dt * 7); sleepy.set(y.id, z);
    wounds(y, 40);
    g.fillStyle = 'rgba(42,43,46,.20)'; g.beginPath(); g.ellipse(y.x + 2, y.y + 9, 41 * k, 27 * k, 0, 0, TAU); g.fill();
    g.fillStyle = linked ? PAPER : '#D9D2BC'; g.beginPath(); g.ellipse(y.x, y.y + 4, 41 * k, 27 * k, 0, 0, TAU); g.fill();
    g.fillStyle = '#C9BA8E'; g.beginPath(); g.ellipse(y.x, y.y + 4, 37 * k, 23.5 * k, 0, 0, TAU); g.fill();
    put(sprites[y.id], y.x, y.y + 6, k, z);
    if (y.down) { ruin(y); return; }
    for (let i = 0; i < Math.min(5, Math.ceil(y.stock / 3)); i++) sack(g, y.x - 26 + i * 13, y.y + 22 - (i % 2) * 2, 7); // gold that waits for a train
  }

  function enemy(s, e, ahead) {
    const cf = CONFIG.enemies[e.kind];
    enemyAt(e, e.d + ahead * speedOf(s, e), P);
    const r = cf.r * (0.72 + 0.28 * e.hp / e.max), hop = Math.sin(e.d * 0.35 + e.off) * 0.08, a = P.a;
    g.save(); g.globalAlpha = Math.max(0, Math.min(1, e.d / 45)); g.translate(P.x, P.y);
    g.fillStyle = 'rgba(29,27,38,.18)'; g.beginPath(); g.ellipse(2, r * 0.75, r * 1.05, r * 0.45, 0, 0, TAU); g.fill();
    g.rotate(a); g.scale(1 + hop, 1 - hop);
    foe(g, e.kind, r);
    g.restore();
  }

  function train(l, ware, t, ahead) {
    let d = t.pos;
    if (t.wait <= 0) d = Math.max(0, Math.min(l._path.len, d + t.dir * ahead * CONFIG.train.speed));
    // The engine leads on the way out and pushes on the way back. Each wagon has four places, a place holds three units.
    const n = t.wagons + 1, per = cargoMax(t) / n / 4;
    let crates = Math.ceil(t.cargo / per - 0.01), sacks = Math.min(4 * n - crates, Math.ceil(t.sacks / per - 0.01));
    for (let i = 0; i < n; i++) {
      sample(l._path, d + (n / 2 - 1 - i) * 27 - 4, P);
      const c = Math.min(4, crates), q = Math.min(4 - c, sacks); crates -= c; sacks -= q;
      wagon(g, P.x, P.y, P.a, ware, c, q);
    }
    sample(l._path, d + (n / 2) * 27, P); engine(g, P.x, P.y, P.a, ware);
    if (t.wait <= 0 && !calm) for (let i = 0; i < 3; i++) { // steam, quiet and short
      const q = (time * 0.9 + i / 3 + t.pos * 0.001) % 1;
      g.fillStyle = `rgba(250,247,238,${0.5 * (1 - q)})`; g.beginPath(); g.arc(P.x + Math.cos(P.a) * 11 - Math.cos(P.a) * t.dir * q * 22, P.y + Math.sin(P.a) * 11 - q * 15 - 3, 2.5 + q * 6, 0, TAU); g.fill();
    }
  }

  function marks(s) { // where the next attack comes from, how many, and what kinds: a black mark beside the road
    if (!s.plan || s.phase === 'intro') return;
    const left = s.waveAt - s.t, near = Math.max(0, 1 - left / 20);
    for (const q of s.plan.groups) {
      markAt(q.road, P);
      const r = 19 + near * 3;
      g.save(); g.translate(P.x, P.y);
      g.fillStyle = INK; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.save(); g.rotate(P.a); g.beginPath(); g.moveTo(r - 2, -9); g.lineTo(r + 11, 0); g.lineTo(r - 2, 9); g.fill(); g.restore();
      g.strokeStyle = '#8E6BC8'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r - 3, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, Math.min(1, 1 - left / CONFIG.waves.every))); g.stroke();
      g.fillStyle = PAPER; g.font = `600 17px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(groupSize(q), 0, 1);
      const kinds = [['brute', q.brute], ['swarm', q.swarm]].filter((k) => k[1] > 0);
      if (kinds.length) { // below the number: the special ones among them
        const w = kinds.length * 46 + 6, y = r + 15;
        g.fillStyle = INK; g.beginPath(); g.roundRect(-w / 2, y - 12, w, 24, 12); g.fill();
        kinds.forEach(([kind, n], i) => {
          const x = -w / 2 + 16 + i * 46;
          g.save(); g.translate(x, y); foe(g, kind, kind === 'brute' ? 6.5 : 4.5); g.restore();
          g.fillStyle = PAPER; g.font = `600 15px ${FONT}`; g.textAlign = 'left'; g.fillText(n, x + 10, y + 1);
        });
      }
      g.restore();
    }
  }

  function gate(s) {
    const { x, y } = CONFIG.gate, k = fx.scale('gate'), n = CONFIG.gate.hp;
    g.fillStyle = 'rgba(42,43,46,.18)'; g.beginPath(); g.arc(x + 2, y + 5, 55, 0, TAU); g.fill();
    g.fillStyle = PAPER; g.beginPath(); g.arc(x, y, 55, 0, TAU); g.fill();
    g.fillStyle = '#B9C2A8'; g.beginPath(); g.arc(x, y, 44, 0, TAU); g.fill();
    g.lineCap = 'butt'; g.lineWidth = 6;
    for (let i = 0; i < n; i++) { // life as a ring of twenty stones
      const a = -Math.PI / 2 + i / n * TAU;
      g.strokeStyle = i < s.gate ? (s.gate <= 6 ? '#B3261E' : TEXTINK) : 'rgba(42,43,46,.16)';
      g.beginPath(); g.arc(x, y, 49.5, a + 0.035, a + TAU / n - 0.035); g.stroke();
    }
    put(sprites.gate, x, y + 14, k);
    g.font = `700 17px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = PAPER; g.beginPath(); g.roundRect(x - 27, y + 41, 54, 24, 12); g.fill();
    g.fillStyle = s.gate <= 6 ? BAD : TEXTINK; heart(g, x - 14, y + 53, 6.5); g.fillText(Math.max(0, s.gate), x + 8, y + 54);
  }

  function effects() {
    for (const f of fx.list) {
      const t = f.t / f.life, out = 1 - (1 - t) ** 3;
      if (f.k === 'bolt') {
        const dx = f.a - f.x, dy = f.b - (f.y - 34), a = Math.min(1, t * 1.4), b = Math.max(0, t * 1.4 - 0.45);
        g.strokeStyle = PAPER; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(f.x + dx * b, f.y - 34 + dy * b); g.lineTo(f.x + dx * a, f.y - 34 + dy * a); g.stroke();
        g.strokeStyle = CONFIG.wares.bolt.color; g.lineWidth = 3; g.stroke();
      } else if (f.k === 'puff') { g.fillStyle = `rgba(246,241,228,${0.8 * (1 - t)})`; g.beginPath(); g.arc(f.x + 6, f.y - out * 12, f.a * (0.5 + out), 0, TAU); g.fill(); }
      else if (f.k === 'boom') {
        g.globalAlpha = 1 - t; g.fillStyle = CONFIG.wares.shell.color; g.beginPath(); g.arc(f.x, f.y, f.a * (0.45 + 0.55 * out), 0, TAU); g.arc(f.x, f.y, f.a * out * 0.92, 0, TAU, true); g.fill();
        g.fillStyle = PAPER; g.beginPath(); g.arc(f.x, f.y, f.a * 0.35 * (1 - t), 0, TAU); g.fill(); g.globalAlpha = 1;
      } else if (f.k === 'ink') { // the drop bursts into a splash that dries on the road
        g.globalAlpha = Math.min(0.75, (1 - t) * 1.2); g.fillStyle = INK; const r = f.a * (0.8 + 0.5 * Math.min(1, out * 1.3));
        g.beginPath(); g.ellipse(f.x, f.y, r, r * 0.62, f.b, 0, TAU);
        for (let i = 0; i < 5; i++) { const a = f.b + i * 1.27, q = r * (1.15 + (i % 3) * 0.35) * Math.min(1, out * 1.5); g.moveTo(f.x + Math.cos(a) * q + r * 0.2, f.y + Math.sin(a) * q * 0.7); g.arc(f.x + Math.cos(a) * q, f.y + Math.sin(a) * q * 0.7, r * (0.2 - (i % 2) * 0.07), 0, TAU); }
        g.fill(); g.globalAlpha = 1;
      } else if (f.k === 'ring') { g.globalAlpha = 1 - t; g.strokeStyle = CONFIG.wares[f.a].color; g.lineWidth = 7 * (1 - t) + 1; warePath(g, f.a, f.x, f.y, 30 + (f.b - 30) * out); g.stroke(); g.globalAlpha = 1; }
      else if (f.k === 'give') { g.globalAlpha = 1 - t; g.fillStyle = CONFIG.wares[f.a].color; for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6, q = 40 * (1 - out) + 12; warePath(g, f.a, f.x + Math.cos(a) * q, f.y + Math.sin(a) * q, 4.5); g.fill(); } g.globalAlpha = 1; }
      else if (f.k === 'plus') { // gold comes home
        const y = f.y - out * 26; g.globalAlpha = Math.min(1, (1 - t) * 2.5); g.font = `700 21px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        g.strokeStyle = PAPER; g.lineWidth = 5; g.strokeText(f.a, f.x - 8, y); g.fillStyle = TEXTINK; g.fillText(f.a, f.x - 8, y); sack(g, f.x - 21, y, 9); g.globalAlpha = 1;
      } else if (f.k === 'sacks') { g.globalAlpha = 1 - t; for (let i = 0; i < Math.min(4, f.a); i++) sack(g, f.x + (i - 1.5) * 15, f.y + 8 - Math.sin(Math.min(1, t * 1.6) * Math.PI) * 26 - i % 2 * 5, 7); g.globalAlpha = 1; }
      else if (f.k === 'smoke') { g.fillStyle = `rgba(48,44,54,${0.6 * (1 - t)})`; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(f.x + Math.cos(i * 1.05) * 34 * out, f.y - 8 + Math.sin(i * 1.05) * 20 * out - out * 14, 9 + 10 * out, 0, TAU); g.fill(); } }
      else if (f.k === 'glow') { g.globalAlpha = 1 - t; g.strokeStyle = PAPER; g.lineWidth = 6 * (1 - t) + 1; g.beginPath(); g.ellipse(f.x, f.y + 4, 40 + 40 * out, 27 + 28 * out, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      else if (f.k === 'back') { const x = f.x + (CONFIG.world.w / 2 - f.x) * out, y = f.y + (640 - f.y) * out; g.globalAlpha = 1 - t * 0.8; put(sprites[f.a], x, y, 1 - 0.55 * out); g.globalAlpha = 1; }
      else if (f.k === 'hurt') { g.globalAlpha = (1 - t) * 0.6; g.strokeStyle = '#B3261E'; g.lineWidth = 8 * (1 - t); g.beginPath(); g.arc(f.x, f.y, 55 + 40 * out, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    }
  }

  /** The light that runs along a new line and wakes its towers. */
  function runs(s) {
    for (const f of fx.list) {
      if (f.k !== 'run') continue;
      const l = s.lines.find((x) => x.id === f.a);
      if (!l) continue;
      const d = f.t * 900, q = 1 - f.t / f.life;
      g.lineCap = 'round'; g.strokeStyle = '#FFF8E2'; g.globalAlpha = 0.4 + 0.6 * q; g.lineWidth = 6; g.beginPath();
      for (let i = 0; i <= 8; i++) { sample(l._path, Math.max(0, Math.min(l._path.len, d - 110 + i * 14)), P); g[i ? 'lineTo' : 'moveTo'](P.x, P.y); }
      g.stroke(); g.globalAlpha = 1;
      l._path.stop.forEach((at, i) => { if (at <= d && at > d - 900 / 50) fx.pop(l.stops[i], 1.1); });
    }
  }

  const tip = { x: 0, y: 0 };
  /** The line under the finger. */
  function drawing(s) {
    const h = hand; tip.x = h.tip.x + h.tip.ox; tip.y = h.tip.y + h.tip.oy;
    if (h.loose) { // let go: the end whips back
      const w = Math.min(1, Math.hypot(h.tip.ox, h.tip.oy) / 40);
      if (h.loose.stops && h.loose.stops.length > 1) rail(buildPath(h.loose.stops.map((i) => station(s, i))), h.loose.ware, false, w);
      rail(buildPath([h.loose, tip]), h.loose.ware, false, 0.4 + 0.6 * w);
      return;
    }
    if (!h.mode || h.mode === 'token' || h.mode === 'site') return;
    const pts = h.stops.map((i) => station(s, i));
    // Wherever this ware fits: a quiet ring shows the way.
    for (const t of s.towers) if (t.ware === h.ware && !h.stops.includes(t.id)) { g.strokeStyle = PAPER; g.lineWidth = 5; warePath(g, t.ware, t.x, t.y, 41); g.stroke(); g.strokeStyle = CONFIG.wares[h.ware].color; g.lineWidth = 2.5; g.stroke(); }
    for (const y of s.yards) if (!h.stops.includes(y.id)) { g.strokeStyle = PAPER; g.lineWidth = 5; g.beginPath(); g.ellipse(y.x, y.y + 4, 48, 34, 0, 0, TAU); g.stroke(); g.strokeStyle = '#8A6A2E'; g.lineWidth = 2.5; g.stroke(); }
    if (h.mode === 'mid') { const i = h.leg + 1; pts.splice(i, 0, { ...tip }); if (h.snapped) pts.splice(i, 1); rail(buildPath(pts), h.ware, true); }
    else {
      if (h.mode === 'back' && h.joined) { pts.push(station(s, h.joined)); }
      else pts.push({ ...tip });
      const p = buildPath(pts);
      rail(p, h.ware, true);
      const e = h.snapped ? null : tip;
      if (e) { g.fillStyle = PAPER; g.beginPath(); g.arc(e.x, e.y, 13, 0, TAU); g.fill(); g.fillStyle = CONFIG.wares[h.ware].color; g.beginPath(); g.arc(e.x, e.y, 9.5, 0, TAU); g.fill(); }
    }
  }

  /** The tower in the hand: what it reaches, how much of the road it hits, and whether the enemy reaches it. */
  function placing(s) {
    const h = hand, p = h.spot;
    if (h.mode !== 'site' || !p) return;
    const x = h.tip.x + h.tip.ox, y = h.tip.y + h.tip.oy, col = CONFIG.wares[h.token].color;
    if (p.why === 'edge') { put(sprites[h.token], x, y + 11, 0.9, 1); return; }
    // The socket glows where the tower will stand (a hill or free ground close by takes it); the tower itself keeps hanging over the finger.
    reachRing(p.x, p.y, p.range, p.ok ? col : null);
    if (p.risk) for (const q of DOTS) if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 < CONFIG.reach ** 2) { g.fillStyle = '#5B3C92'; g.beginPath(); g.arc(q.x, q.y, 5.5, 0, TAU); g.fill(); }
    base(p.x, p.y, 31, h.token, p.ok ? 1 : 0, p.ok);
    if (p.ok) { g.strokeStyle = PAPER; g.lineWidth = 5; warePath(g, h.token, p.x, p.y, 37); g.stroke(); }
    put(sprites[h.token], x, y + 11, 1.06, p.ok ? 0 : 1);
    if (!p.ok) { g.strokeStyle = BAD; g.lineWidth = 5; warePath(g, h.token, p.x, p.y, 34); g.stroke(); }
    label(siteRows(p, h.token, price(s, h.token), priceNext(s, h.token)), x, y, 84);
  }
  function reachRing(x, y, r, col) {
    g.fillStyle = col ? 'rgba(246,241,228,.20)' : 'rgba(42,43,46,.10)'; g.strokeStyle = col ? 'rgba(246,241,228,.9)' : 'rgba(42,43,46,.4)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    if (!col) return;
    g.fillStyle = col; g.globalAlpha = 0.85;
    for (const q of DOTS) if ((q.x - x) ** 2 + (q.y - y) ** 2 < r * r) { g.beginPath(); g.arc(q.x, q.y, 3.4, 0, TAU); g.fill(); } // the piece of road it hits
    g.globalAlpha = 1;
  }

  /**
   * One paper label above (or below) a place: rows of [icon, words, number, colour of the number].
   * It stays inside the part of the world that the screen shows.
   */
  function label(rows, x, y, lift) {
    const H = 30, pad = 10;
    let w1 = 0, w2 = 0;
    for (const q of rows) {
      g.font = `500 16px ${FONT}`; w1 = Math.max(w1, g.measureText(q[1]).width);
      g.font = `650 19px ${FONT}`; w2 = Math.max(w2, q[2] ? g.measureText(q[2]).width + 12 : 0);
    }
    const w = pad * 2 + 30 + w1 + w2, h = rows.length * H + 10;
    const x0 = Math.max(0, -view.ox / view.k), x1 = Math.min(CONFIG.world.w, (view.w - view.ox) / view.k), top = 56 / view.k - view.oy / view.k;
    const lx = Math.max(x0 + 8, Math.min(x1 - w - 8, x - w / 2)), ly = y - lift - h < top ? y + lift * 0.9 : y - lift - h;
    g.fillStyle = 'rgba(42,43,46,.22)'; g.beginPath(); g.roundRect(lx + 1, ly + 3, w, h, 9); g.fill();
    g.fillStyle = PAPER; g.beginPath(); g.roundRect(lx, ly, w, h, 9); g.fill();
    g.textBaseline = 'middle'; g.textAlign = 'left';
    rows.forEach((q, i) => {
      const cy = ly + 5 + H * (i + 0.5);
      icon(g, q[0], lx + pad + 11, cy, 0.5);
      g.font = `500 16px ${FONT}`; g.fillStyle = q[2] ? SOFT : q[3] || TEXTINK; g.fillText(q[1], lx + pad + 30, cy + 1);
      if (q[2]) { g.font = `650 19px ${FONT}`; g.fillStyle = q[3] || TEXTINK; g.textAlign = 'right'; g.fillText(q[2], lx + w - pad, cy + 1); g.textAlign = 'left'; }
    });
  }

  function overFinger(s) { // what the finger would hide: a ring around it and the effect above it
    const h = hand;
    if (h.mode === 'token') {
      g.save(); g.translate(h.tip.x + h.tip.ox, h.tip.y + h.tip.oy); g.fillStyle = 'rgba(42,43,46,.22)'; g.beginPath(); g.arc(2, 5, 28, 0, TAU); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.fill();
      if (h.deny) { g.strokeStyle = BAD; g.lineWidth = 5; g.stroke(); }
      icon(g, h.token, 0, 0, 0.95); g.restore();
    } else if (h.mode && h.mode !== 'site' && !h.snapped) { g.strokeStyle = h.deny ? BAD : 'rgba(246,241,228,.85)'; g.lineWidth = h.deny ? 5 : 3; g.beginPath(); g.arc(h.x, h.y, 34, 0, TAU); g.stroke(); }
    const rows = lineRows(h.info, h.mode === 'token' ? s.depots.find((d) => d.id === s.lines.find((l) => l.id === h.target)?.stops[0])?.ware ?? 'bolt' : h.ware);
    for (const id of h.lost) { const t = station(s, id); g.strokeStyle = BAD; g.lineWidth = 6; g.beginPath(); g.arc(t.x, t.y, 44, 0, TAU); g.stroke(); } // cut off by this drag
    if (h.deny) label([['no', h.deny, '', BAD]], h.x, h.y, h.mode === 'token' ? 96 : 62);
    else if (rows.length) label(rows, h.x, h.y, h.mode === 'token' ? 96 : 62);
  }

  /** The star of the bar and the finger of the intro: a pale fingertip shows the one next move, a ring the one thing meant. */
  function guiding(s, guide) {
    if (!guide || hand.active() || hand.armed || frame) return;
    if (guide.ring(s, R)) {
      const beat = calm ? 0.5 : (time % 1.6) / 1.6, r = R.r + (guide.bold ? 10 : 6) * beat;
      g.globalAlpha = calm ? 0.9 : 1 - beat * 0.7; g.strokeStyle = 'rgba(42,43,46,.35)'; g.lineWidth = 9; g.beginPath(); g.arc(R.x, R.y + 2, r, 0, TAU); g.stroke();
      g.strokeStyle = PAPER; g.lineWidth = 6; g.beginPath(); g.arc(R.x, R.y, r, 0, TAU); g.stroke(); g.globalAlpha = 1;
    }
    if (!view.slotX) return;
    toWorld(view.slotX, view.h - 40, slot);
    const m = guide.finger(s, slot);
    if (!m) return;
    const period = guide.bold ? 1.9 : 2.6, u = calm ? 0.67 : (time % period) / period, q = Math.max(0, Math.min(1, (u - 0.12) / 0.55)), e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2;
    // A tower hangs LIFT px above the finger: the shown finger ends below the place, as the real one must.
    const p = m.ware ? straight(m.from, { x: m.to.x, y: m.to.y + LIFT }) : buildPath([{ x: m.from.x, y: m.from.y }, { x: m.to.x, y: m.to.y }]), alpha = calm ? 1 : Math.min(1, u * 9, (1 - u) * 5), big = guide.bold ? 1.25 : 1;
    if (p.xs.length < 2) return;
    g.globalAlpha = alpha * 0.9; g.strokeStyle = guide.bold ? TEXTINK : PAPER; g.lineWidth = guide.bold ? 6 : 5; g.lineCap = 'round'; g.setLineDash([1, 13]); trace(p); g.stroke(); g.setLineDash([]);
    if (guide.bold) { g.strokeStyle = PAPER; g.lineWidth = 5; g.beginPath(); g.arc(m.to.x, m.to.y, 44, 0, TAU); g.stroke(); }
    sample(p, p.len * e, P);
    if (m.ware) { g.globalAlpha = alpha * 0.9; put(sprites[m.ware], P.x, P.y - LIFT + 11, 0.95); }
    finger(P.x, P.y, 19 * big);
    g.globalAlpha = 1;
  }
  function finger(x, y, r) {
    g.fillStyle = 'rgba(42,43,46,.25)'; g.beginPath(); g.arc(x + 2, y + 5, r, 0, TAU); g.fill();
    g.fillStyle = PAPER; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = TEXTINK; g.lineWidth = 2.5; g.stroke();
  }
  const slot = { x: 0, y: 0 }; // place of the tower slot of the bar, in the world

  const straight = (a, b) => { const len = Math.hypot(b.x - a.x, b.y - a.y); return { xs: [a.x, b.x], ys: [a.y, b.y], at: [0, len], len }; };

  /** The special choice, shown where it happens: both places at once, numbered like the cards. */
  const PLACE = { gold: CONFIG.yards.gold, marsh: CONFIG.marsh, clear: CONFIG.hills[4], depot: CONFIG.depots.d2 };
  function offers(s) {
    s.offer.forEach((kind, i) => {
      const { x, y } = PLACE[kind], swell = calm ? 1 : 1 + 0.02 * Math.sin(time * 3 + i * 2);
      if (kind === 'marsh') { g.globalAlpha = 0.9; pond(g, CONFIG.marsh, sheets?.terrain?.[2]); g.globalAlpha = 1; }
      for (const h of kind === 'clear' ? CONFIG.hills.filter((q) => q.wood) : [null]) {
        const cx = h ? h.x : x, cy = h ? h.y : y, rx = (kind === 'marsh' ? 118 : kind === 'clear' ? 82 : 60) * swell, ry = (kind === 'marsh' ? 56 : kind === 'clear' ? 60 : 50) * swell, on = view.pick === i;
        g.strokeStyle = 'rgba(42,43,46,.35)'; g.lineWidth = on ? 13 : 9; g.beginPath(); g.ellipse(cx, cy + 3, rx, ry, 0, 0, TAU); g.stroke();
        g.strokeStyle = on ? CONFIG.wares.bolt.color : PAPER; g.lineWidth = on ? 9 : 6; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke();
      }
      if (kind === 'gold') { put(sprites.ygold, x, y + 8, 1.1); for (let q = 0; q < 5; q++) sack(g, x - 26 + q * 13, y + 26, 7); }
      if (kind === 'depot') put(sprites.depotbolt, x, y + 13, 1.1);
    });
  }
  /** The numbers of both places, above tracks and trains. */
  function offerNumbers(s) {
    s.offer.forEach((kind, i) => {
      const { x, y } = PLACE[kind];
      const bx = x - (kind === 'marsh' ? 104 : 58), by = y - 46;
      g.fillStyle = TEXTINK; g.beginPath(); g.arc(bx, by, 18, 0, TAU); g.fill(); g.fillStyle = PAPER; g.font = `700 21px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, bx, by + 1);
    });
  }
  /** Which offer lies under the finger, -1 = none. */
  const offerAt = (s, x, y) => s.offer.findIndex((k) => (k === 'clear' ? CONFIG.hills.filter((q) => q.wood) : [PLACE[k]]).some((q) => Math.hypot(q.x - x, q.y - y) < 95));

  function draw(s, alpha, dt, frozen, guide = null) {
    time += dt; fx.tick(dt); hand.tick(calm ? 1 : dt);
    valley(s);
    const ahead = frozen ? 0 : alpha / CONFIG.tickRate;
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); g.clearRect(0, 0, view.w, view.h);
    g.setTransform(view.k * view.dpr, 0, 0, view.k * view.dpr, view.ox * view.dpr, view.oy * view.dpr);
    if (s.phase === 'reward') offers(s);
    for (const l of s.lines) {
      if (hand.active() && hand.mode !== 'token' && hand.mode !== 'site' && l.id === hand.line) continue; // this one is drawn under the finger
      const w = s.depots.find((d) => d.id === l.stops[0]).ware, hot = hand.target === l.id || hand.selected === l.id;
      rail(l._path, w, hot);
    }
    runs(s); drawing(s);
    const seen = hand.picked || (hand.snapped && hand.snapped[0] === 't' ? hand.snapped : null), who = seen && station(s, seen);
    if (who) reachRing(who.x, who.y, rangeOf(who), CONFIG.wares[who.ware].color);
    for (const e of s.enemies) enemy(s, e, ahead);
    gate(s);
    for (const d of s.depots) { const k = fx.scale(d.id); base(d.x, d.y, 38 * k, d.ware, 1, true); put(sprites[`depot${d.ware}`], d.x, d.y + 13, k); }
    for (const y of s.yards) yard(s, y, dt);
    for (const t of s.towers) tower(s, t, dt);
    for (const l of s.lines) { const w = s.depots.find((d) => d.id === l.stops[0]).ware; for (const t of l.trains) train(l, w, t, ahead); }
    for (const b of s.shells) { // flying grenade: a high arc with its shadow
      const q = Math.max(0, Math.min(1, 1 - (b.at - s.t - ahead) / CONFIG.towers.shell.flight)), x = b.fx + (b.x - b.fx) * q, y = b.fy - 36 + (b.y - b.fy + 36) * q;
      g.fillStyle = 'rgba(42,43,46,.22)'; g.beginPath(); g.ellipse(x, y + 8, 6, 3, 0, 0, TAU); g.fill();
      g.fillStyle = CONFIG.wares.shell.color; warePath(g, 'shell', x, y - Math.sin(q * Math.PI) * 60, 6); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 1.5; g.stroke();
    }
    if (s.phase === 'reward') offerNumbers(s);
    marks(s); effects(); placing(s); overFinger(s); guiding(s, guide);
    if (frame?.finger && hand.active()) finger(hand.x, hand.y, 17);
    // The light tells the time: clear morning, plain noon, red evening.
    const day = s.t / (CONFIG.waves.first + CONFIG.waves.every * CONFIG.waves.count), eve = Math.max(0, (day - 0.55) / 0.45);
    if (eve > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(190,84,52,${0.17 * eve})`; g.fillRect(0, 0, c.width, c.height); }
  }
  return { resize, draw, toWorld, setArt, getArt, view, offerAt, get sprites() { return sprites; } };
}

/** An ink drop that runs along +x: round head, thin tail; the brute has horns. Drawn around 0,0. */
function foe(g, kind, r) {
  const drop = (q) => { g.beginPath(); g.moveTo(-q * 2, 0); g.quadraticCurveTo(-q * 0.9, -q * 0.35, -q * 0.35, -q * 0.9); g.arc(0, 0, q, -1.95, 1.95); g.quadraticCurveTo(-q * 0.9, q * 0.35, -q * 2, 0); g.fill(); };
  g.fillStyle = FOE; drop(r + 2); g.fillStyle = INK; drop(r);
  if (kind === 'brute') { g.beginPath(); g.moveTo(r * 0.3, -r * 0.8); g.lineTo(r * 1.35, -r * 1.05); g.lineTo(r * 0.85, -r * 0.3); g.moveTo(r * 0.3, r * 0.8); g.lineTo(r * 1.35, r * 1.05); g.lineTo(r * 0.85, r * 0.3); g.fill(); }
  g.fillStyle = PAPER; g.beginPath(); g.arc(r * 0.45, -r * 0.34, r * 0.17, 0, TAU); g.arc(r * 0.45, r * 0.34, r * 0.17, 0, TAU); g.fill();
}
/** Three flames on a plundered place. */
function flames(g, x, y, time) {
  for (let i = 0; i < 3; i++) {
    const fx0 = x - 14 + i * 14, h = 15 + 4 * Math.sin(time * 9 + i * 2), y0 = y + 6 - (i === 1 ? 7 : 0);
    for (const [k, c] of [[1, '#C8452A'], [0.55, '#F0B541']]) { g.fillStyle = c; g.beginPath(); g.moveTo(fx0 - 6 * k, y0); g.quadraticCurveTo(fx0 - 7 * k, y0 - h * 0.5 * k, fx0, y0 - h * k); g.quadraticCurveTo(fx0 + 7 * k, y0 - h * 0.5 * k, fx0 + 6 * k, y0); g.fill(); }
  }
}
function heart(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.9, y - r * 1.5, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 1.9, y - r * 0.2, x, y + r); g.fill();
}

/** Pictures for bar, labels and the lookup, drawn around x,y in a 44 px box. */
export function icon(g, kind, x, y, k = 1) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'line') {
    g.rotate(-0.5); g.fillStyle = '#5E452D'; for (let i = -2; i <= 2; i++) g.fillRect(i * 8 - 1.8, -11, 3.6, 22);
    for (const y0 of [-6, 6]) { g.strokeStyle = '#4A2F14'; g.lineWidth = 6; g.beginPath(); g.moveTo(-19, y0); g.lineTo(19, y0); g.stroke(); g.strokeStyle = CONFIG.wares.bolt.color; g.lineWidth = 3.6; g.stroke(); }
  } else if (kind === 'train') engine(g, 0, 0, 0, 'bolt', 1.2);
  else if (kind === 'wagon') wagon(g, 0, 0, 0, 'bolt', 2, 2, 1.5);
  else if (kind === 'sack') sack(g, 0, 0, 16);
  else if (kind === 'warebolt' || kind === 'wareshell') { g.fillStyle = CONFIG.wares[kind.slice(4)].dark; warePath(g, kind.slice(4), 0, 0, 16); g.fill(); g.fillStyle = CONFIG.wares[kind.slice(4)].color; warePath(g, kind.slice(4), 0, 0, 13); g.fill(); }
  else if (kind === 'hit') { g.strokeStyle = TEXTINK; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 13, 0, TAU); for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { g.moveTo(a * 8, b * 8); g.lineTo(a * 18, b * 18); } g.stroke(); }
  else if (kind === 'hill') { g.fillStyle = '#6F8A52'; g.beginPath(); g.moveTo(-20, 13); g.quadraticCurveTo(-8, -17, 2, -13); g.quadraticCurveTo(12, -9, 20, 13); g.fill(); }
  else if (kind === 'foe') { g.fillStyle = FOE; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.fillStyle = PAPER; for (const e of [-5, 5]) { g.beginPath(); g.arc(e, -2, 3, 0, TAU); g.fill(); } }
  else if (kind === 'up') { g.fillStyle = TEXTINK; g.beginPath(); g.moveTo(0, -15); g.lineTo(14, 0); g.lineTo(6, 0); g.lineTo(6, 14); g.lineTo(-6, 14); g.lineTo(-6, 0); g.lineTo(-14, 0); g.fill(); }
  else if (kind === 'no') { g.strokeStyle = BAD; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.moveTo(-10, 10); g.lineTo(10, -10); g.stroke(); }
  else if (kind === 'heart') { g.fillStyle = TEXTINK; heart(g, 0, 1, 12); }
  else if (kind === 'runner' || kind === 'swarm' || kind === 'brute') { const r = Math.min(11, CONFIG.enemies[kind].r * 1.15); g.translate(r * 0.5, 0); foe(g, kind, r); }
  else if (kind === 'life') { g.translate(-7, 0); foe(g, 'runner', 7); g.fillStyle = TEXTINK; heart(g, 14, 1, 7); }
  else if (kind === 'arrow') { g.fillStyle = INK; g.beginPath(); g.arc(-3, 0, 15, 0, TAU); g.fill(); g.beginPath(); g.moveTo(10, -8); g.lineTo(21, 0); g.lineTo(10, 8); g.fill(); g.strokeStyle = '#8E6BC8'; g.lineWidth = 3; g.beginPath(); g.arc(-3, 0, 12, -Math.PI / 2, Math.PI * 0.7); g.stroke(); g.fillStyle = PAPER; g.font = `600 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('6', -3, 1); }
  else if (kind === 'fill') { g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); g.fillStyle = '#BDBBAE'; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = CONFIG.wares.bolt.color; g.fillRect(-16, 1, 32, 16); g.restore(); }
  else if (kind === 'call') { g.fillStyle = PAPER; g.beginPath(); g.arc(0, -2, 15, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-12, 4); g.lineTo(-15, 18); g.lineTo(-1, 12); g.fill(); g.strokeStyle = CONFIG.wares.bolt.color; g.lineWidth = 3; g.beginPath(); g.arc(0, -2, 7.5, 0, TAU); g.stroke(); }
  else if (kind === 'fire') flames(g, 0, 8, 0);
  else if (kind === 'fork') { g.rotate(Math.PI / 4); g.fillStyle = PAPER; g.strokeStyle = '#A8A69C'; g.lineWidth = 4; g.beginPath(); g.rect(-9, -9, 18, 18); g.fill(); g.stroke(); }
  else if (kind === 'speed' || kind === 'pause') {
    g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.fill(); g.fillStyle = TEXTINK;
    if (kind === 'pause') { g.fillRect(-7, -8, 5, 16); g.fillRect(2, -8, 5, 16); } else { g.font = `650 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TEXT.twice, 0, 1); }
  } else if (kind === 'road') { g.strokeStyle = '#D9CFAE'; g.lineWidth = 15; g.beginPath(); g.moveTo(-20, 8); g.quadraticCurveTo(0, -2, 20, -10); g.stroke(); g.translate(-2, 3); g.rotate(-0.45); foe(g, 'runner', 6); }
  else if (kind === 'wood') { for (const [dx, dy, r, c] of [[-9, 4, 11, '#6E8468'], [8, 5, 10, '#7C9072'], [0, -6, 12, '#8A9C7A']]) { g.fillStyle = c; g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill(); } g.fillStyle = '#7C9AA3'; g.beginPath(); g.ellipse(12, 15, 10, 4.5, 0, 0, TAU); g.fill(); }
  g.restore();
}
