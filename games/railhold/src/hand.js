// The drawing hand: one finger sets towers, pulls lines, moves their ends, bends their legs and drops trains.
// While the finger is down the preview IS the line; the sim only hears about it on release.
import { CONFIG } from './config.js';
import { applyAction } from './sim/actions.js';
import { lineWare, price, priceNext, station, yardTaken, yieldOf } from './sim/state.js';
import { magnet } from './sim/ground.js';
import { buildPath, nearest, sample } from './sim/route.js';
import { TEXT } from './text.js';

const SNAP = 44, LEAVE = 60, BACK = 26, HANDLE = 56;
/** What hangs on the finger (tower, train, wagon) floats this far above it, always. The place under that symbol counts, not the finger. */
export const LIFT = 52;
const out = { d: 0, gap: 0 }, P = { x: 0, y: 0, a: 0 };

export function createHand({ get, fx, changed, hint }) {
  const h = {
    mode: null, // new/end: pulls the tip · mid: bends a leg · back: started at a lonely tower · token: carries a train or wagon · site: carries a tower
    line: 0, ware: null, stops: [], leg: 0, x: 0, y: 0, // finger, world px
    snapped: null, joined: null, token: null, armed: null, target: null, selected: 0, picked: null, refused: null, // refused = a stop under the finger that cannot join this line
    deny: '', lost: [], // deny = why letting go here would do nothing · lost = stops of the old line that this drag cuts off
    info: null, spot: null, // info = what the line would bring (before, after) · spot = what the tower would be here
    tip: { x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0 }, // where the loose end is drawn: finger or station plus a spring
    loose: null, // retracting end after release
  };
  let block = null, before = '', startX = 0, startY = 0, moved = false, risen = false, fromBar = false, keep = 0, old = null, tapped = null, wild = false, last = 0;

  const st = (id) => station(get(), id);
  const dist = (a) => Math.hypot(a.x - h.x, a.y - h.y);
  const lineOf = (id) => get().lines.find((l) => l.id === id);
  /** A place just beyond the end of a line (the button of a tapped line sits there). */
  h.handle = (l, to) => { sample(l._path, l._path.len + HANDLE, to); return to; };
  h.active = () => h.mode !== null;
  /** Something hangs on the finger and has left its place: letting go on the bar gives it up. */
  h.dragging = () => h.mode !== null && moved;
  /** Can this stop join the line in the hand? A line that began at a yard takes the first ware it meets. */
  const fits = (t) => (t.id[0] === 'y' ? h.stops.includes(t.id) || !yardTaken(get(), t.id, h.line) : t.id[0] === 'd' && h.mode !== 'back' ? h.stops.includes(t.id) : t.ware === h.ware || wild);

  function retarget() { // the tip changes its owner (finger <-> station): keep its place, let the spring close the gap
    const t = h.tip, s = h.snapped ? st(h.snapped) : h, nx = s.x, ny = s.y;
    t.ox += t.x - nx; t.oy += t.y - ny; t.x = nx; t.y = ny;
  }
  function snap(id) { h.snapped = id; retarget(); }

  function find(x, y, max, ok) {
    let best = null, gap = max;
    const s = get();
    for (const list of [s.towers, s.depots, s.yards]) for (const t of list) {
      const g = Math.hypot(t.x - x, t.y - y);
      if (g < gap && (!ok || ok(t))) { gap = g; best = t; }
    }
    return best;
  }

  h.down = (x, y) => {
    const s = get();
    h.x = startX = x; h.y = startY = y; moved = false; block = null; h.joined = null; h.snapped = null; h.loose = null; h.info = null; h.spot = null; h.refused = null; h.deny = ''; h.lost = []; before = ''; risen = false; fromBar = false; keep = 0; old = null; wild = false; tapped = null; h.picked = null; last = h.selected; h.selected = 0;
    const t = h.tip; t.ox = t.oy = t.vx = t.vy = 0; t.x = x; t.y = y;
    if (h.armed) { carry(h.armed); h.armed = null; hang(); return; }
    // 1. a station (the last stop of a line pulls its end on), 2. a leg of a line.
    let grab = null;
    const at = find(x, y, 42);
    tapped = at?.id ?? null;
    if (!grab && at && at.id[0] !== 'd') grab = [...s.lines].reverse().find((l) => l.stops.at(-1) === at.id) || null;
    if (grab) { // the end of a line. Its last stop stays on it while the finger crosses it on the way to somewhere else
      take(grab, 'end'); block = grab.stops.at(-1);
      if (at && at.id === block) { h.tip.x = at.x; h.tip.y = at.y; h.snapped = at.id; }
      return;
    }
    if (at && at.id[0] === 'd') {
      if (s.lines.length >= CONFIG.line.max || s.gold < price(s, 'line')) { hint(noNewLine(), 'line'); pickLeg(x, y); return; }
      h.mode = 'new'; h.line = 0; h.ware = at.ware; h.stops = [at.id]; block = at.id; h.snapped = at.id; h.tip.x = at.x; h.tip.y = at.y;
      fx.pop(at.id); return;
    }
    if (at && !s.lines.some((l) => l.stops.includes(at.id))) {
      wild = at.id[0] === 'y';
      h.mode = 'back'; h.line = 0; h.ware = at.ware ?? 'bolt'; h.stops = [at.id]; block = at.id; h.snapped = at.id; h.tip.x = at.x; h.tip.y = at.y; fx.pop(at.id); return;
    }
    pickLeg(x, y);
  };

  function take(l, mode) {
    h.mode = mode; h.line = l.id; h.ware = lineWare(get(), l); h.stops = [...l.stops]; keep = l.stops.length - 1; before = l.stops.join();
    old = bring(l);
  }

  function pickLeg(x, y) {
    let best = null, gap = 26, d = 0;
    for (const l of get().lines) { nearest(l._path, x, y, out); if (out.gap < gap) { gap = out.gap; d = out.d; best = l; } }
    if (!best) return;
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
    if (h.mode === 'site' || h.mode === 'token') { h.x = x; h.y = y; hang(); return; }
    // Fast swipes: look at every 14 px of the way, so no tower is jumped over.
    const n = Math.max(1, Math.ceil(Math.hypot(x - h.x, y - h.y) / 14)), x0 = h.x, y0 = h.y;
    for (let i = 1; i <= n; i++) { h.x = x0 + (x - x0) * i / n; h.y = y0 + (y - y0) * i / n; if (moved) touch(); }
    if (moved) reason();
    if (!h.snapped) { h.tip.x = h.x; h.tip.y = h.y; }
  };

  function touch() {
    if (h.snapped && dist(st(h.snapped)) > LEAVE) { if (h.joined && h.mode === 'back') h.joined = null; snap(null); }
    if (block && dist(st(block)) > LEAVE) block = null;
    const at = find(h.x, h.y, SNAP, fits);
    if (!at || at.id === block) return;
    if (h.mode === 'back') {
      if (h.joined) return;
      const s = get(), l = at.id[0] !== 'd' && s.lines.find((q) => q.stops.at(-1) === at.id && (wild || lineWare(s, q) === h.ware));
      if (at.id[0] === 'd' ? s.lines.length < CONFIG.line.max && s.gold >= price(s, 'line') : l) { h.joined = at.id; h.line = l ? l.id : 0; tint(l ? lineWare(s, l) : at.ware); catchIt(at); }
      else if (at.id[0] !== 'd' && !h.stops.includes(at.id) && !get().lines.some((q) => q.stops.includes(at.id))) { h.stops.push(at.id); tint(at.ware); catchIt(at); }
      return;
    }
    const i = h.stops.indexOf(at.id);
    if (h.mode === 'mid') {
      if (i < 0) { h.stops.splice(h.leg + 1, 0, at.id); h.leg++; catchIt(at); }
      else if ((i === h.leg || i === h.leg + 1) && i > 0 && h.stops.length > 2 && dist(at) < BACK) { // touch a stop of this leg: it leaves the line
        h.stops.splice(i, 1); block = at.id; fx.release(at.id);
        if (i === h.leg) h.leg--;
        if (h.leg >= h.stops.length - 1) { h.mode = 'end'; keep = h.stops.length - 1; }
        label();
      }
      return;
    }
    const last = h.stops.length - 1;
    if (i < 0) { h.stops.push(at.id); catchIt(at); }
    else if (last <= keep) return; // pulling a line on never drops a stop it had: only what this drag caught can be let go
    else if (i === last - 1) { fx.release(h.stops.pop()); block = at.id; snap(at.id); label(); } // back to the stop before: the end lets go
    else if (i === last && dist(at) < BACK) { h.stops.pop(); block = at.id; fx.release(at.id); snap(null); label(); }
  }

  /** Why letting go here would do nothing. Said in red while the finger is still down, never only afterwards. */
  function reason() {
    const s = get(), under = h.snapped ? null : find(h.x, h.y, SNAP);
    h.refused = under && !fits(under) ? under.id : null;
    h.deny = h.refused ? (under.id[0] === 'y' ? TEXT.taken : under.id[0] === 'd' && h.mode !== 'back' ? TEXT.oneDepot : TEXT.wrongWare(under))
      : h.mode === 'back' && !h.joined && under?.id[0] === 'd' ? noNewLine()
        : h.mode === 'back' && !h.joined && under && s.lines.some((l) => l.stops.includes(under.id)) ? TEXT.notEnd
          : s.phase === 'intro' && h.mode === 'new' && h.stops.length > 1 && !h.stops.some((id) => id[0] === 't') ? TEXT.firstLine : '';
  }
  const noNewLine = () => { const s = get(), p = price(s, 'line'); return s.lines.length >= CONFIG.line.max ? TEXT.noLine : s.gold < p ? TEXT.noGold(Math.ceil(p - s.gold)) : ''; };

  function catchIt(at) { block = at.id; snap(at.id); fx.snap(at.id); label(); }

  const tint = (ware) => { if (wild && ware) { h.ware = ware; wild = false; } };

  const bring = (l, trains = l.trains.length, more = 0) => yieldOf(get(), l.stops, l._path.len, trains, l.trains.reduce((a, t) => a + t.wagons, more));
  /** What this line brings, before and after: seconds between two loads for a tower, gold per minute. */
  function label() {
    const s = get();
    const stops = h.mode === 'back' ? (h.joined ? joinedStops() : []) : h.stops;
    if (stops.length < 2) { h.info = null; return; }
    const l = h.line && lineOf(h.line); h.lost = l ? l.stops.filter((id) => !stops.includes(id)) : [];
    const p = buildPath(stops.map((id) => station(s, id)));
    h.info = { from: l ? old || bring(l) : null, to: yieldOf(s, stops, p.len, l ? l.trains.length : 1, l ? l.trains.reduce((a, t) => a + t.wagons, 0) : 0), what: 'line', lost: h.lost[0], cost: l ? 0 : price(s, 'line'), next: priceNext(s, 'line'), halts: [l ? l.stops.length - 1 : 0, stops.length - 1] };
  }
  const joinedStops = () => {
    const chain = [...h.stops].reverse(), l = h.line && lineOf(h.line);
    return l ? [...l.stops, ...h.stops.slice().reverse()] : [h.joined, ...chain];
  };

  /** The symbol hangs on the finger: over the finger while it only taps, LIFT px above it as soon as it pulls (a tap may slip a little). */
  function hang() {
    const t = h.tip;
    if (!risen && Math.hypot(h.x - startX, h.y - startY) > (fromBar ? 8 : 24)) { risen = true; t.oy += LIFT; } // the spring lifts it
    t.x = h.x; t.y = h.y - (risen ? LIFT : 0);
    if (h.mode === 'site') h.spot = magnet(get(), h.token, t.x, t.y); else aim();
  }
  /** Why this line takes no more of what is in the hand, or ''. */
  const denied = (s, l, kind) => (kind === 'train' && l.trains.length >= CONFIG.train.maxTrains ? TEXT.noTrain : kind === 'wagon' && l.trains.every((t) => t.wagons >= CONFIG.train.maxWagons) ? TEXT.noWagon
    : s.gold < price(s, kind) ? TEXT.noGold(Math.ceil(price(s, kind) - s.gold)) : '');

  function aim() { // token: the nearest line under the symbol
    const s = get(); h.target = null; h.info = null; h.deny = '';
    let gap = 60;
    for (const l of s.lines) { nearest(l._path, h.tip.x, h.tip.y, out); if (out.gap < gap) { gap = out.gap; h.target = l.id; } }
    const l = h.target && lineOf(h.target);
    if (!l || (h.deny = denied(s, l, h.token))) return;
    const n = l.trains.length;
    h.info = { from: bring(l), to: h.token === 'train' ? bring(l, n + 1) : bring(l, n, 1), what: h.token, cost: price(s, h.token), next: priceNext(s, h.token) };
  }

  function carry(kind) { h.token = kind; h.mode = CONFIG.wares[kind] ? 'site' : 'token'; h.line = 0; h.snapped = null; h.selected = 0; }
  /** Something is lifted from the bar. */
  h.lift = (kind, x, y) => { h.armed = null; h.down(x, y); carry(kind); fromBar = true; };

  /** The finger lifts. `giveUp` = it lifts over the bar: whatever hung on it goes back, nothing is built or changed. */
  h.up = (giveUp = false) => {
    const s = get(), mode = h.mode, deny = h.deny;
    if (!mode) return;
    const ok = (a) => { const r = applyAction(s, a); if (r) changed(); return r; };
    h.mode = null; h.info = null; h.refused = null; h.deny = ''; h.lost = [];
    if (giveUp && moved) { if (mode === 'site' && h.spot) fx.back(h.token, h.spot.x, h.spot.y); if (mode !== 'site' && mode !== 'token') letGo(mode, true); h.token = null; h.spot = null; h.target = null; h.snapped = null; h.selected = 0; return; }
    if (mode === 'site') {
      const { token: ware, spot } = h; h.token = null; h.spot = null;
      if (!moved && startY > CONFIG.world.h - 70) { h.armed = ware; return; } // a tap on the bar arms it, the next tap sets it
      if (spot?.ok && ok({ type: 'build', ware, x: spot.x, y: spot.y })) return;
      if (spot) fx.back(ware, spot.x, spot.y);
      if (spot && spot.why !== 'edge') hint(TEXT.why[spot.why] ?? TEXT.noGold(Math.ceil(price(s, ware) - s.gold)), ware);
      return;
    }
    if (mode === 'token') {
      const kind = h.token; h.token = null;
      const l = h.target && lineOf(h.target);
      if (l && ok({ type: 'drop', kind, target: l.id })) h.armed = null;
      else if (!moved) h.armed = kind; // a tap on the tray arms it, the next tap places it
      else hint(l ? denied(s, l, kind) : TEXT.noFit, kind);
      h.target = null;
      return;
    }
    if (!moved) { h.snapped = null; h.selected = 0; if (tapped && tapped[0] === 't') h.picked = tapped; else if (h.line && last !== h.line) h.selected = h.line; return; }
    h.selected = 0;
    let done = false;
    if (mode === 'back') { if (h.joined) done = ok(h.line ? { type: 'route', line: h.line, stops: joinedStops() } : { type: 'line', stops: joinedStops() }); }
    else if (!h.line) { if (h.stops.length > 1) done = ok({ type: 'line', stops: h.stops }); }
    else if (h.stops.join() !== before) done = ok({ type: 'route', line: h.line, stops: h.stops });
    if (!done && deny) hint(deny);
    if (!h.snapped) letGo(mode, done);
    h.snapped = null;
  };
  function letGo(mode, done) { // the loose end whips back
    const a = st(h.stops[mode === 'mid' ? h.leg : h.stops.length - 1]);
    h.loose = { x: a.x, y: a.y, ware: h.ware, stops: done || h.line ? null : [...h.stops] };
    h.tip.ox += h.tip.x - a.x; h.tip.oy += h.tip.y - a.y; h.tip.x = a.x; h.tip.y = a.y;
  }
  h.cancel = () => { h.mode = null; h.token = null; h.target = null; h.info = null; h.spot = null; h.snapped = null; h.refused = null; h.deny = ''; h.lost = []; };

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
