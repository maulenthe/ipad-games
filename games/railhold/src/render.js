// Draws the state. Never changes it.
import { CONFIG } from './config.js';
import { INK, PAPER, TEXTINK, paintSprites, paintValley, trainCar, warePath } from './paint.js';
import { buildPath, sample } from './sim/route.js';
import { ROADS, enemyAt } from './sim/step.js';
import { cargoMax, rangeOf, station, stockMax } from './sim/state.js';
import { groupSize } from './sim/waves.js';

const P = { x: 0, y: 0, a: 0 }, Q = { x: 0, y: 0, a: 0 }, TAU = Math.PI * 2;
const FONT = '"Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif';

export function createRenderer(bg, c, fx, hand) {
  const g = c.getContext('2d');
  const view = { w: 0, h: 0, k: 1, ox: 0, oy: 0, dpr: 1 };
  let sprites = null, art = {}, sheets = null, time = 0;
  const shown = new Map(); // displayed stock per tower, follows the real one

  function resize() {
    view.w = innerWidth; view.h = innerHeight; view.dpr = Math.min(2, devicePixelRatio || 1);
    view.k = Math.min(view.w / CONFIG.world.w, view.h / CONFIG.world.h);
    view.ox = (view.w - CONFIG.world.w * view.k) / 2; view.oy = (view.h - CONFIG.world.h * view.k) / 2;
    c.width = view.w * view.dpr; c.height = view.h * view.dpr;
    paintValley(bg, view, art['valley']);
    sprites = paintSprites(view.k * view.dpr * 1.15, sheets);
  }
  const setArt = (a, s) => { art = a; sheets = s; resize(); };
  const toWorld = (x, y, out) => { out.x = (x - view.ox) / view.k; out.y = (y - view.oy) / view.k; return out; };

  function trace(p) { g.beginPath(); for (let i = 0; i < p.xs.length; i++) g[i ? 'lineTo' : 'moveTo'](p.xs[i], p.ys[i]); }

  /** One line: paper edge, colour, and a mark that tells lines of the same ware apart (plain, light core, dotted core). */
  function rail(p, ware, mark, wide = 1, alpha = 1) {
    if (p.xs.length < 2) return;
    g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
    trace(p);
    g.save(); g.translate(1.5, 3); g.strokeStyle = 'rgba(42,43,46,.16)'; g.lineWidth = 14 * wide; g.stroke(); g.restore();
    trace(p); g.strokeStyle = PAPER; g.lineWidth = 14 * wide; g.stroke();
    g.strokeStyle = CONFIG.wares[ware].color; g.lineWidth = 10 * wide; g.stroke();
    if (mark % 3) { g.strokeStyle = PAPER; g.lineWidth = 2.6; if (mark % 3 === 2) g.setLineDash([0.1, 9]); g.stroke(); g.setLineDash([]); }
    g.globalAlpha = 1;
  }

  function handle(p, ware, hot) {
    sample(p, p.len, P); sample(p, p.len + 56, Q);
    g.lineCap = 'round';
    for (const [w, col] of [[10, PAPER], [6, CONFIG.wares[ware].color]]) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(Q.x, Q.y); g.stroke();
      g.beginPath(); g.arc(Q.x, Q.y, (hot ? 11 : 8) + (w - 6) / 2, 0, TAU); g.fillStyle = col; g.fill();
    }
    g.fillStyle = PAPER; g.beginPath(); g.arc(Q.x, Q.y, hot ? 5 : 3.4, 0, TAU); g.fill();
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
    let v = shown.get(t.id) ?? t.stock; v += (t.stock - v) * Math.min(1, dt * 9); shown.set(t.id, v);
    let z = sleepy.get(t.id) ?? 1; const want = v < 0.7 ? 1 : 0; z += (want - z) * Math.min(1, dt * 7); sleepy.set(t.id, z);
    const k = fx.scale(t.id), fill = Math.max(0, Math.min(1, v / max)), linked = s.lines.some((l) => l.stops.includes(t.id));
    base(t.x, t.y, 30 * k, t.ware, fill, linked);
    put(sprites[t.ware], t.x, t.y + 11, k, z);
    for (let i = 1; i < t.level; i++) { // pennants for each upgrade
      const x = t.x + (i === 1 ? 20 : -20), y = t.y + 6;
      g.strokeStyle = TEXTINK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 25); g.stroke();
      g.fillStyle = CONFIG.wares[t.ware].dark; g.beginPath(); g.moveTo(x, y - 25); g.lineTo(x + 13, y - 20); g.lineTo(x, y - 14); g.fill();
    }
    if (fill <= CONFIG.towers.warn && (linked || s.phase !== 'intro')) { // it calls for goods: a bubble with the missing shape
      const end = s.lines.find((l) => l.stops[l.stops.length - 1] === t.id); // the bubble keeps clear of the handle
      const side = end && Math.cos(sample(end._path, end._path.len, Q).a) > 0.1 ? -1 : 1;
      const x = t.x + 29 * side, y = t.y - 40, empty = v < 0.7;
      g.fillStyle = empty ? INK : PAPER; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(x - 11 * side, y + 5); g.lineTo(x - 13 * side, y + 17); g.lineTo(x - side, y + 12); g.fill();
      g.strokeStyle = CONFIG.wares[t.ware].color; g.fillStyle = CONFIG.wares[t.ware].color; g.lineWidth = 2.6; warePath(g, t.ware, x, y, 6.5); if (empty) g.stroke(); else { g.stroke(); g.save(); g.clip(); g.fillRect(x - 8, y + 6.5 - 13 * fill / CONFIG.towers.warn, 16, 14); g.restore(); }
    }
  }

  function enemy(s, e, ahead) {
    const cf = CONFIG.enemies[e.kind];
    enemyAt(e, e.d + ahead * cf.speed, P);
    const r = cf.r * (0.72 + 0.28 * e.hp / e.max), hop = Math.sin(e.d * 0.35 + e.off) * 0.08, a = P.a;
    g.save(); g.translate(P.x, P.y);
    g.fillStyle = 'rgba(29,27,38,.18)'; g.beginPath(); g.ellipse(2, r * 0.75, r * 1.05, r * 0.45, 0, 0, TAU); g.fill();
    g.rotate(a); g.scale(1 + hop, 1 - hop);
    // An ink drop that runs: round head, thin tail; brutes have horns.
    g.fillStyle = '#6E4FA3'; drop(r + 2); g.fillStyle = INK; drop(r);
    if (e.kind === 'brute') { g.beginPath(); g.moveTo(r * 0.3, -r * 0.8); g.lineTo(r * 1.35, -r * 1.05); g.lineTo(r * 0.85, -r * 0.3); g.moveTo(r * 0.3, r * 0.8); g.lineTo(r * 1.35, r * 1.05); g.lineTo(r * 0.85, r * 0.3); g.fill(); }
    g.fillStyle = PAPER; g.beginPath(); g.arc(r * 0.45, -r * 0.34, r * 0.17, 0, TAU); g.arc(r * 0.45, r * 0.34, r * 0.17, 0, TAU); g.fill();
    g.restore();
  }
  function drop(r) { g.beginPath(); g.moveTo(-r * 2, 0); g.quadraticCurveTo(-r * 0.9, -r * 0.35, -r * 0.35, -r * 0.9); g.arc(0, 0, r, -1.95, 1.95); g.quadraticCurveTo(-r * 0.9, r * 0.35, -r * 2, 0); g.fill(); }

  function train(l, ware, t, ahead) {
    let d = t.pos;
    if (t.wait <= 0) d = Math.max(0, Math.min(l._path.len, d + t.dir * ahead * CONFIG.train.speed));
    const n = t.wagons, max = cargoMax(t);
    for (let i = n; i >= 0; i--) { // the locomotive leads on the way out and pushes on the way back
      sample(l._path, d + (n / 2 - i) * 25, P);
      const share = n ? Math.max(0, Math.min(1, t.cargo / max * n - (i - 1))) : t.cargo / max;
      trainCar(g, P.x, P.y, P.a, ware, i === 0, share);
      if (i === 0) for (let q = 0; q < 3; q++) if (share * 3 > q + 0.15) { g.fillStyle = CONFIG.wares[ware].color; warePath(g, ware, P.x + Math.cos(P.a) * (q * 5 - 6), P.y + Math.sin(P.a) * (q * 5 - 6), 2.4); g.fill(); }
    }
  }

  function arrows(s) { // where the next attack comes from, and how strong it is
    if (!s.plan || s.phase === 'intro') return;
    const left = s.waveAt - s.t, near = Math.max(0, 1 - left / 20);
    for (const q of s.plan.groups) {
      sample(ROADS[q.road], 78, P);
      const r = 19 + near * 3;
      g.save(); g.translate(P.x, P.y);
      g.fillStyle = INK; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.save(); g.rotate(P.a); g.beginPath(); g.moveTo(r - 2, -9); g.lineTo(r + 11, 0); g.lineTo(r - 2, 9); g.fill(); g.restore();
      g.strokeStyle = '#8E6BC8'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r - 3, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, Math.min(1, 1 - left / CONFIG.waves.every))); g.stroke();
      g.fillStyle = PAPER; g.font = `600 17px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(groupSize(q), 0, 1);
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
    g.fillStyle = PAPER; g.beginPath(); g.roundRect(x - 17, y + 41, 34, 24, 12); g.fill();
    g.fillStyle = s.gate <= 6 ? '#B3261E' : TEXTINK; g.fillText(Math.max(0, s.gate), x, y + 54);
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
      if (h.loose.stops && h.loose.stops.length > 1) rail(buildPath(h.loose.stops.map((i) => station(s, i))), h.loose.ware, 0, w, w);
      rail(buildPath([h.loose, tip]), h.loose.ware, 0, 0.4 + 0.6 * w);
      return;
    }
    if (!h.mode || h.mode === 'token') return;
    const l = h.line && s.lines.find((x) => x.id === h.line), mark = l ? markOf(s, l) : s.lines.filter((x) => x.stops[0] === h.stops[0]).length;
    const pts = h.stops.map((i) => station(s, i));
    // Wherever this ware fits: a quiet ring shows the way.
    for (const t of s.towers) if (t.ware === h.ware && !h.stops.includes(t.id)) { g.strokeStyle = PAPER; g.lineWidth = 5; warePath(g, t.ware, t.x, t.y, 41); g.stroke(); g.strokeStyle = CONFIG.wares[h.ware].color; g.lineWidth = 2.5; g.stroke(); }
    if (h.mode === 'mid') { const i = h.leg + 1; pts.splice(i, 0, { ...tip }); if (h.snapped) pts.splice(i, 1); rail(buildPath(pts), h.ware, mark, 1.12); }
    else {
      if (h.mode === 'back' && h.joined) { pts.push(station(s, h.joined)); }
      else pts.push({ ...tip });
      const p = buildPath(pts);
      rail(p, h.ware, mark, 1.12);
      const e = h.snapped ? null : tip;
      if (e) { g.fillStyle = PAPER; g.beginPath(); g.arc(e.x, e.y, 13, 0, TAU); g.fill(); g.fillStyle = CONFIG.wares[h.ware].color; g.beginPath(); g.arc(e.x, e.y, 9.5, 0, TAU); g.fill(); }
    }
  }

  function overFinger() { // what the finger would hide: a ring around it and the effect above it
    const h = hand;
    if (h.mode === 'token') {
      const l = 58;
      g.save(); g.translate(h.x, h.y - l); g.fillStyle = 'rgba(42,43,46,.22)'; g.beginPath(); g.arc(2, 5, 25, 0, TAU); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.fill();
      icon(g, h.token, 0, 0, 1); g.restore();
    } else if (h.mode && !h.snapped) { g.strokeStyle = 'rgba(246,241,228,.85)'; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, 34, 0, TAU); g.stroke(); }
    if (!h.label) return;
    const x = Math.max(70, Math.min(CONFIG.world.w - 70, h.x)), y = Math.max(22, h.y - (h.mode === 'token' ? 104 : 74));
    g.font = `650 19px ${FONT}`; const w = g.measureText(h.label).width + 44;
    g.fillStyle = PAPER; g.beginPath(); g.roundRect(x - w / 2, y - 17, w, 34, 9); g.fill();
    g.strokeStyle = TEXTINK; g.lineWidth = 2; g.beginPath(); g.arc(x - w / 2 + 18, y, 7, 0, TAU); g.moveTo(x - w / 2 + 18, y - 4); g.lineTo(x - w / 2 + 18, y); g.lineTo(x - w / 2 + 21, y + 1.5); g.stroke();
    g.fillStyle = TEXTINK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(h.label, x - w / 2 + 32, y + 1);
  }

  /** Guided start by doing: a pale fingertip shows the one next move. */
  function guide(s) {
    if (hand.active() || hand.armed) return;
    let a = null, b = null;
    const lonely = s.towers.find((t) => t.ware === 'bolt' && !s.lines.some((l) => l.stops.includes(t.id)));
    if (s.phase === 'intro') { a = s.depots[0]; b = s.towers[0]; }
    else if (s.wave < 2 && lonely && s.lines[0]) { a = hand.handle(s.lines[0], Q); b = lonely; }
    else if (!s.stats.drops && s.lines[0]) {
      const kind = ['train', 'wagon', 'up'].find((k) => s.tray[k] > 0);
      if (kind) { a = { x: CONFIG.world.w / 2, y: CONFIG.world.h - 60 }; if (kind === 'up') b = s.towers[0]; else { sample(s.lines[0]._path, s.lines[0]._path.len / 2, Q); b = Q; } }
    }
    if (!a || !b) return;
    const t = (time % 2.6) / 2.6, m = Math.max(0, Math.min(1, (t - 0.12) / 0.55)), e = m < 0.5 ? 4 * m ** 3 : 1 - (-2 * m + 2) ** 3 / 2;
    const p = buildPath([{ x: a.x, y: a.y }, { x: b.x, y: b.y }]), alpha = Math.min(1, t * 9, (1 - t) * 5);
    if (p.xs.length < 2) return;
    g.globalAlpha = alpha * 0.9; g.strokeStyle = PAPER; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([1, 13]); trace(p); g.stroke(); g.setLineDash([]);
    sample(p, p.len * e, P);
    g.fillStyle = 'rgba(42,43,46,.25)'; g.beginPath(); g.arc(P.x + 2, P.y + 5, 19, 0, TAU); g.fill();
    g.fillStyle = PAPER; g.beginPath(); g.arc(P.x, P.y, 19, 0, TAU); g.fill(); g.strokeStyle = TEXTINK; g.lineWidth = 2.5; g.stroke(); g.globalAlpha = 1;
  }

  const markOf = (s, l) => { let n = 0; for (const x of s.lines) { if (x === l) return n; if (x.stops[0] === l.stops[0]) n++; } return n; };

  function draw(s, alpha, dt, frozen) {
    time += dt; fx.tick(dt); hand.tick(dt);
    const ahead = frozen ? 0 : alpha / CONFIG.tickRate;
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); g.clearRect(0, 0, view.w, view.h);
    g.setTransform(view.k * view.dpr, 0, 0, view.k * view.dpr, view.ox * view.dpr, view.oy * view.dpr);
    arrows(s);
    for (const l of s.lines) {
      if (hand.active() && hand.mode !== 'token' && l.id === hand.line) continue;
      const w = s.depots.find((d) => d.id === l.stops[0]).ware, hot = hand.target === l.id || hand.selected === l.id;
      handle(l._path, w, hot); rail(l._path, w, markOf(s, l), hot ? 1.35 : 1);
    }
    runs(s); drawing(s);
    if (hand.mode === 'token' && hand.token === 'up') for (const t of s.towers) if (t.level < CONFIG.towers.maxLevel) { g.strokeStyle = PAPER; g.lineWidth = hand.target === t.id ? 8 : 3; warePath(g, t.ware, t.x, t.y, 40); g.stroke(); }
    if (hand.target && hand.token === 'up') { const t = station(s, hand.target); g.strokeStyle = 'rgba(246,241,228,.7)'; g.lineWidth = 2; g.beginPath(); g.arc(t.x, t.y, rangeOf(t) * CONFIG.towers.up.range, 0, TAU); g.stroke(); }
    if (hand.snapped && hand.snapped[0] === 't') { const t = station(s, hand.snapped); g.fillStyle = 'rgba(246,241,228,.20)'; g.strokeStyle = 'rgba(246,241,228,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(t.x, t.y, rangeOf(t), 0, TAU); g.fill(); g.stroke(); }
    for (const e of s.enemies) enemy(s, e, ahead);
    gate(s);
    for (const d of s.depots) { const k = fx.scale(d.id); base(d.x, d.y, 38 * k, d.ware, 1, true); put(sprites[`depot${d.ware}`], d.x, d.y + 13, k); }
    for (const t of s.towers) tower(s, t, dt);
    for (const l of s.lines) { const w = s.depots.find((d) => d.id === l.stops[0]).ware; for (const t of l.trains) train(l, w, t, ahead); }
    for (const b of s.shells) { // flying grenade: a high arc with its shadow
      const q = Math.max(0, Math.min(1, 1 - (b.at - s.t - ahead) / CONFIG.towers.shell.flight)), x = b.fx + (b.x - b.fx) * q, y = b.fy - 36 + (b.y - b.fy + 36) * q;
      g.fillStyle = 'rgba(42,43,46,.22)'; g.beginPath(); g.ellipse(x, y + 8, 6, 3, 0, 0, TAU); g.fill();
      g.fillStyle = CONFIG.wares.shell.color; warePath(g, 'shell', x, y - Math.sin(q * Math.PI) * 60, 6); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 1.5; g.stroke();
    }
    effects(); overFinger(); guide(s);
    // The light tells the time: clear morning, plain noon, red evening.
    const day = s.t / (CONFIG.waves.first + CONFIG.waves.every * CONFIG.waves.count), eve = Math.max(0, (day - 0.55) / 0.45);
    if (eve > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(190,84,52,${0.17 * eve})`; g.fillRect(0, 0, c.width, c.height); }
  }
  return { resize, draw, toWorld, setArt, view };
}

/** Pictures for tray and tickets, drawn around x,y in a 44 px box. */
export function icon(g, kind, x, y, k = 1) {
  const y0 = CONFIG.wares.bolt.color;
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'line') { g.strokeStyle = TEXTINK; g.lineWidth = 6; g.beginPath(); g.moveTo(-13, 9); g.lineTo(-5, 9); g.lineTo(5, -8); g.lineTo(13, -8); g.stroke(); g.fillStyle = PAPER; for (const [a, b] of [[-13, 9], [13, -8]]) { g.beginPath(); g.arc(a, b, 5.5, 0, TAU); g.fillStyle = PAPER; g.fill(); g.lineWidth = 3; g.stroke(); } }
  else if (kind === 'train') trainCar(g, 0, 0, 0, 'bolt', true, 1, 1.25);
  else if (kind === 'wagon') trainCar(g, 0, 0, 0, 'bolt', false, 1, 1.45);
  else { g.fillStyle = TEXTINK; g.beginPath(); g.moveTo(-11, 13); g.lineTo(-9, -4); g.lineTo(-13, -4); g.lineTo(0, -16); g.lineTo(13, -4); g.lineTo(9, -4); g.lineTo(11, 13); g.fill(); g.fillStyle = y0; g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 1); g.lineTo(2.2, 1); g.lineTo(2.2, 9); g.lineTo(-2.2, 9); g.lineTo(-2.2, 1); g.lineTo(-6, 1); g.fill(); }
  g.restore();
}
