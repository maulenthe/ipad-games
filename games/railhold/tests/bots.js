// Three players for the balance limits in VISION.md: "warten", "starr" (connects, never changes) and "gut".
import { CONFIG } from '../src/config.js';
import { newGame, station, headway } from '../src/sim/state.js';
import { applyAction as act } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { buildPath } from '../src/sim/route.js';

const pathLen = (s, stops) => buildPath(stops.map((id) => station(s, id))).len;

/** Cheapest place to insert a tower into a list of stops. */
function insert(s, stops, id) {
  let best = null, cost = Infinity;
  for (let i = 1; i <= stops.length; i++) {
    const next = [...stops.slice(0, i), id, ...stops.slice(i)], c = pathLen(s, next);
    if (c < cost) { cost = c; best = next; }
  }
  return { stops: best, cost };
}
const linked = (s, id) => s.lines.some((l) => l.stops.includes(id));

/** Connects a new tower the simple way: the line that grows least, or a new line. */
function connect(s, t) {
  const depot = s.depots.find((d) => d.ware === t.ware);
  if (!depot) return;
  let pick = null, cost = Infinity;
  for (const l of s.lines) {
    if (l.stops[0] !== depot.id) continue;
    const r = insert(s, l.stops, t.id), c = r.cost - l._path.len + l.stops.length * 40;
    if (c < cost) { cost = c; pick = { type: 'route', line: l.id, stops: r.stops }; }
  }
  if (s.freeLines > 0 && (cost > 200 || !pick)) pick = { type: 'line', stops: [depot.id, t.id] };
  if (pick) act(s, pick);
}

const BOTS = {
  warten(s) { if (s.phase === 'intro') act(s, { type: 'line', stops: ['d0', 't0'] }); if (s.phase === 'reward') act(s, { type: 'reward', pick: 0 }); },
  starr(s) {
    if (s.phase === 'reward') act(s, { type: 'reward', pick: 0 });
    for (const t of s.towers) if (!linked(s, t.id)) connect(s, t);
    for (const k of ['train', 'wagon']) if (s.tray[k] && s.lines[0]) act(s, { type: 'drop', kind: k, target: s.lines[0].id });
    if (s.tray.up) act(s, { type: 'drop', kind: 'up', target: s.towers[0].id });
  },
  gut(s) {
    if (s.phase === 'reward') {
      const rank = { line: 4, train: 3, wagon: 2, up: 1 };
      act(s, { type: 'reward', pick: rank[s.offer[0]] >= rank[s.offer[1]] ? 0 : 1 });
    }
    // Before each attack: the towers on its roads and the thirsty ones are served, full towers elsewhere can wait.
    const hot = new Set([...(s.plan?.groups.map((g) => g.road) ?? []), ...s.enemies.map((e) => e.road)]);
    const max = (t) => CONFIG.towers[t.ware].stock;
    for (const d of s.depots) {
      const mine = s.towers.filter((t) => t.ware === d.ware);
      const need = mine.map((t) => ({ t, v: (CONFIG.sites[t.site].roads.some((r) => hot.has(r)) ? 2 : 0) + 1.5 * (1 - t.stock / max(t)) }))
        .filter((x) => x.v > 0.6).sort((a, b) => b.v - a.v);
      if (!need.length) continue;
      const own = s.lines.filter((l) => l.stops[0] === d.id).length;
      const total = s.lines.length + s.freeLines, quota = s.depots.length > 1 ? (d.ware === 'bolt' ? Math.ceil(total / 2) : Math.floor(total / 2)) : total;
      while (s.lines.filter((l) => l.stops[0] === d.id).length > quota) act(s, { type: 'remove', line: s.lines.find((l) => l.stops[0] === d.id).id });
      const n = Math.min(quota, need.length, own + s.freeLines);
      if (n < 1) continue;
      const routes = need.slice(0, 1).map((x) => [d.id, x.t.id]);
      for (const { t } of need.slice(1)) {
        let best = -1, cost = Infinity, stops = null;
        routes.forEach((r, i) => { const q = insert(s, r, t.id), c = headway(q.cost, q.stops.length) * (q.stops.length - 1); if (c < cost) { cost = c; best = i; stops = q.stops; } });
        if (routes.length < n) routes.push([d.id, t.id]); else routes[best] = stops;
      }
      const lines = s.lines.filter((l) => l.stops[0] === d.id);
      routes.forEach((r, i) => act(s, lines[i] ? { type: 'route', line: lines[i].id, stops: r } : { type: 'line', stops: r }));
    }
    for (const k of ['train', 'wagon']) while (s.tray[k] && s.lines.length) {
      const l = [...s.lines].sort((a, b) => load(b) - load(a))[0];
      if (!act(s, { type: 'drop', kind: k, target: l.id })) break;
    }
    while (s.tray.up) { const t = [...s.towers].filter((x) => x.level < 3).sort((a, b) => centre(a) - centre(b))[0]; if (!t || !act(s, { type: 'drop', kind: 'up', target: t.id })) break; }
  },
};
const load = (l) => (l._path.len * (l.stops.length - 1)) / l.trains.reduce((a, t) => a + 1 + t.wagons, 0);
const centre = (t) => -CONFIG.sites[t.site].roads.length * 1000 + Math.hypot(t.x - CONFIG.gate.x, t.y - CONFIG.gate.y);

/** Plays a whole game; the bot acts every `every` seconds. */
export function play(bot, seed, every = { warten: 1, starr: 3, gut: 6 }[bot], until = 25 * 60) {
  const s = newGame(seed), n = Math.round(every * CONFIG.tickRate);
  for (let i = 0; i < until * CONFIG.tickRate && s.phase !== 'won' && s.phase !== 'lost'; i++) {
    if (i % n === 0 || s.phase === 'reward') BOTS[bot](s);
    step(s); s._ev.length = 0;
  }
  return s;
}
