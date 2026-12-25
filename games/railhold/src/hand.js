// The drawing hand: one finger pulls lines, moves their ends, bends their legs and drops trains.
// While the finger is down the preview IS the line; the sim only hears about it on release.
import { CONFIG } from './config.js';
import { applyAction } from './sim/actions.js';
import { cargoMax, headway, lineWare, station } from './sim/state.js';
import { buildPath, nearest, sample } from './sim/route.js';
import { TEXT } from './text.js';

const SNAP = 44, LEAVE = 60, BACK = 26, HANDLE = 56;
const out = { d: 0, gap: 0 }, P = { x: 0, y: 0, a: 0 };

export function createHand({ get, fx, changed, hint }) {
  const h = {
    mode: null, // new/end: pulls the tip · mid: bends a leg · back: started at a lonely tower · token: carries a reward
    line: 0, ware: null, stops: [], leg: 0, x: 0, y: 0, // finger, world px
    snapped: null, joined: null, token: null, armed: null, target: null, selected: 0, label: '',
    tip: { x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0 }, // where the loose end is drawn: finger or station plus a spring
    loose: null, // retracting end after release
  };
  let block = null, before = '', startX = 0, startY = 0, moved = false, old = 0;

  const st = (id) => station(get(), id);
  const dist = (a) => Math.hypot(a.x - h.x, a.y - h.y);
  const lineOf = (id) => get().lines.find((l) => l.id === id);
  /** Place of the round handle beyond the end of a line. */
  h.handle = (l, to) => { sample(l._path, l._path.len + HANDLE, to); return to; };
  h.active = () => h.mode !== null;
  h.rubber = () => (h.mode === 'new' || h.mode === 'end' || h.mode === 'mid' || h.mode === 'back') && !h.snapped;

  function retarget() { // the tip changes its owner (finger <-> station): keep its place, let the spring close the gap
    const t = h.tip, s = h.snapped ? st(h.snapped) : h, nx = s.x, ny = s.y;
    t.ox += t.x - nx; t.oy += t.y - ny; t.x = nx; t.y = ny;
  }
  function snap(id) { h.snapped = id; retarget(); }

  function find(x, y, max, ok) {
    let best = null, gap = max;
    const s = get();
    for (const list of [s.towers, s.depots]) for (const t of list) {
      const g = Math.hypot(t.x - x, t.y - y);
      if (g < gap && (!ok || ok(t))) { gap = g; best = t; }
    }
    return best;
  }

  h.down = (x, y) => {
    const s = get();
    h.x = startX = x; h.y = startY = y; moved = false; block = null; h.joined = null; h.snapped = null; h.loose = null; h.label = ''; before = ''; old = 0;
    const t = h.tip; t.ox = t.oy = t.vx = t.vy = 0; t.x = x; t.y = y;
    if (h.armed) { h.mode = 'token'; h.token = h.armed; h.armed = null; aim(); return; }
    // 1. handle of a line end, 2. station, 3. a leg of a line.
    let grab = null, gap = 30;
    for (const l of s.lines) { h.handle(l, P); const g = Math.hypot(P.x - x, P.y - y); if (g < gap) { gap = g; grab = l; } }
    const at = find(x, y, 42);
    if (!grab && at && at.id[0] === 't') grab = [...s.lines].reverse().find((l) => l.stops.at(-1) === at.id) || null;
    if (grab) { take(grab, 'end'); if (at && at.id === grab.stops.at(-1)) { block = at.id; h.tip.x = at.x; h.tip.y = at.y; h.snapped = at.id; } return; }
    if (at && at.id[0] === 'd') {
      if (s.freeLines < 1) { hint(TEXT.noLine, 'line'); pickLeg(x, y); return; }
      h.mode = 'new'; h.line = 0; h.ware = at.ware; h.stops = [at.id]; block = at.id; h.snapped = at.id; h.tip.x = at.x; h.tip.y = at.y;
      fx.pop(at.id); return;
    }
    if (at && !s.lines.some((l) => l.stops.includes(at.id))) {
      h.mode = 'back'; h.line = 0; h.ware = at.ware; h.stops = [at.id]; block = at.id; h.snapped = at.id; h.tip.x = at.x; h.tip.y = at.y; fx.pop(at.id); return;
    }
    pickLeg(x, y);
  };

  function take(l, mode) {
    h.mode = mode; h.line = l.id; h.ware = lineWare(get(), l); h.stops = [...l.stops]; before = l.stops.join();
    old = headway(l._path.len, l.stops.length, l.trains.length);
  }

  function pickLeg(x, y) {
    let best = null, gap = 26, d = 0;
    for (const l of get().lines) { nearest(l._path, x, y, out); if (out.gap < gap) { gap = out.gap; d = out.d; best = l; } }
    if (!best) { h.selected = 0; return; }
    take(best, 'mid');
    let i = 0;
    while (i < best._path.stop.length - 2 && best._path.stop[i + 1] <= d) i++;
    h.leg = i;
    const on = find(x, y, BACK, (t) => best.stops.includes(t.id));
    block = on?.id ?? null;
    sample(best._path, d, P); h.tip.x = x; h.tip.y = y; h.tip.ox = P.x - x; h.tip.oy = P.y - y; // the line glides under the finger
  }

  h.move = (x, y) => {
    if (!h.mode) return;
    if (!moved && Math.hypot(x - startX, y - startY) > 8) moved = true;
    // Fast swipes: look at every 14 px of the way, so no tower is jumped over.
    const n = Math.max(1, Math.ceil(Math.hypot(x - h.x, y - h.y) / 14)), x0 = h.x, y0 = h.y;
    for (let i = 1; i <= n; i++) { h.x = x0 + (x - x0) * i / n; h.y = y0 + (y - y0) * i / n; if (moved) touch(); }
    if (!h.snapped) { h.tip.x = h.x; h.tip.y = h.y; }
  };

  function touch() {
    if (h.mode === 'token') { aim(); return; }
    if (h.snapped && dist(st(h.snapped)) > LEAVE) { if (h.joined && h.mode === 'back') h.joined = null; snap(null); }
    if (block && dist(st(block)) > LEAVE) block = null;
    const at = find(h.x, h.y, SNAP, (t) => t.ware === h.ware);
    if (!at || at.id === block) return;
    if (h.mode === 'back') {
      if (h.joined) return;
      const l = at.id[0] === 't' && get().lines.find((q) => q.stops.at(-1) === at.id);
      if (at.id[0] === 'd' ? get().freeLines > 0 : l) { h.joined = at.id; h.line = l ? l.id : 0; catchIt(at); }
      else if (at.id[0] === 't' && !h.stops.includes(at.id) && !get().lines.some((q) => q.stops.includes(at.id))) { h.stops.push(at.id); catchIt(at); }
      return;
    }
    const i = h.stops.indexOf(at.id);
    if (h.mode === 'mid') {
      if (i < 0) { h.stops.splice(h.leg + 1, 0, at.id); h.leg++; catchIt(at); }
      else if ((i === h.leg || i === h.leg + 1) && i > 0 && h.stops.length > 2 && dist(at) < BACK) { // touch a stop of this leg: it leaves the line
        h.stops.splice(i, 1); block = at.id; fx.release(at.id);
        if (i === h.leg) h.leg--;
        if (h.leg >= h.stops.length - 1) h.mode = 'end';
        label();
      }
      return;
    }
    const last = h.stops.length - 1;
    if (i < 0) { h.stops.push(at.id); catchIt(at); }
    else if (i === last - 1) { fx.release(h.stops.pop()); block = at.id; snap(at.id); label(); } // back to the stop before: the end lets go
    else if (i === last && last > 0 && dist(at) < BACK) { h.stops.pop(); block = at.id; fx.release(at.id); snap(null); label(); }
  }

  function catchIt(at) { block = at.id; snap(at.id); fx.snap(at.id); label(); }

  /** What this line brings: seconds between two deliveries, before → after. */
  function label() {
    const s = get();
    const stops = h.mode === 'back' ? (h.joined ? joinedStops() : []) : h.stops;
    if (stops.length < 2) { h.label = ''; return; }
    const l = h.line && lineOf(h.line), p = buildPath(stops.map((id) => station(s, id)));
    const now = Math.round(headway(p.len, stops.length, l ? l.trains.length : 1));
    h.label = TEXT.every(l && Math.round(old || headway(l._path.len, l.stops.length, l.trains.length)), now);
  }
  const joinedStops = () => {
    const chain = [...h.stops].reverse(), l = h.line && lineOf(h.line);
    return l ? [...l.stops, ...h.stops.slice().reverse()] : [h.joined, ...chain];
  };

  function aim() { // token: nearest line or tower under the finger
    const s = get(); h.target = null; h.label = '';
    if (h.token === 'up') {
      const t = find(h.x, h.y, 60, (q) => q.id[0] === 't' && q.level < CONFIG.towers.maxLevel);
      if (t) h.target = t.id;
      return;
    }
    let gap = 60;
    for (const l of s.lines) { nearest(l._path, h.x, h.y, out); if (out.gap < gap) { gap = out.gap; h.target = l.id; } }
    const l = h.target && lineOf(h.target);
    if (!l) return;
    const n = l.trains.length;
    if (h.token === 'train') h.label = TEXT.every(Math.round(headway(l._path.len, l.stops.length, n)), Math.round(headway(l._path.len, l.stops.length, n + 1)));
    else { const c = l.trains.reduce((a, t) => a + cargoMax(t), 0); h.label = TEXT.cargo(c, c + CONFIG.train.wagon); }
  }

  /** A reward is lifted from the tray. */
  h.lift = (kind, x, y) => { h.down(x, y); h.mode = 'token'; h.token = kind; h.snapped = null; h.selected = 0; startX = x; startY = y; };

  h.up = () => {
    const s = get(), mode = h.mode;
    if (!mode) return;
    const ok = (a) => { const r = applyAction(s, a); if (r) changed(); return r; };
    h.mode = null; h.label = '';
    if (mode === 'token') {
      const kind = h.token; h.token = null;
      if (h.target && ok({ type: 'drop', kind, target: h.target })) h.armed = null;
      else if (!moved) h.armed = kind; // a tap on the tray arms it, the next tap places it
      else hint(TEXT.noFit, kind);
      h.target = null;
      return;
    }
    if (!moved) { h.snapped = null; h.selected = h.line && h.selected !== h.line ? h.line : 0; return; }
    h.selected = 0;
    let done = false;
    if (mode === 'back') { if (h.joined) done = ok(h.line ? { type: 'route', line: h.line, stops: joinedStops() } : { type: 'line', stops: joinedStops() }); }
    else if (!h.line) { if (h.stops.length > 1) done = ok({ type: 'line', stops: h.stops }); }
    else if (h.stops.join() !== before) done = ok({ type: 'route', line: h.line, stops: h.stops });
    if (!h.snapped) letGo(mode, done);
    h.snapped = null;
  };
  function letGo(mode, done) { // the loose end whips back
    const a = st(h.stops[mode === 'mid' ? h.leg : h.stops.length - 1]);
    h.loose = { x: a.x, y: a.y, ware: h.ware, stops: done || h.line ? null : [...h.stops] };
    h.tip.ox += h.tip.x - a.x; h.tip.oy += h.tip.y - a.y; h.tip.x = a.x; h.tip.y = a.y;
  }
  h.cancel = () => { h.mode = null; h.token = null; h.target = null; h.label = ''; h.snapped = null; };

  /** Spring of the tip: stiff, with one small overshoot. */
  h.tick = (dt) => {
    const t = h.tip, n = Math.max(1, Math.ceil(dt / 0.008)), q = dt / n;
    for (let i = 0; i < n; i++) {
      t.vx += (-900 * t.ox - 34 * t.vx) * q; t.vy += (-900 * t.oy - 34 * t.vy) * q;
      t.ox += t.vx * q; t.oy += t.vy * q;
    }
    if (h.loose && Math.hypot(t.ox, t.oy) < 2) h.loose = null;
  };
  return h;
}
