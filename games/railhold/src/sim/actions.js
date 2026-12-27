// Every change by the player goes through applyAction. Returns true if the action was valid.
import { CONFIG } from '../config.js';
import { best, coverage, judge } from './ground.js';
import { emit, hpMax, openDepot, openYard, price, rebuild, rangeOf, sellPrice, station, upPrice, yardTaken } from './state.js';
import { nearest, sample } from './route.js';
import { planWave } from './waves.js';

const near = { d: 0, gap: 0 };

/** Stops must be: one open depot, then towers of its ware and yards that hang on no other line, none twice. `self` = the line that is changed. */
function validStops(s, stops, self = 0) {
  if (!Array.isArray(stops) || stops.length < CONFIG.line.minStops || new Set(stops).size !== stops.length) return false;
  if (stops.some((id) => typeof id !== 'string')) return false;
  const depot = stops[0][0] === 'd' && station(s, stops[0]);
  if (!depot) return false;
  return stops.slice(1).every((id) => { const x = station(s, id); return x && (id[0] === 'y' ? !yardTaken(s, id, self) : id[0] === 't' && x.ware === depot.ware); });
}

// A new train stands loaded at the depot. It needs a moment to start, so redrawing a line is no shortcut home.
const newTrain = (wait) => ({ pos: 0, dir: 1, cargo: CONFIG.train.cargo, sacks: 0, gold: 0, wagons: 0, wait, stop: 0 });

function removeLine(s, l) {
  s.lines.splice(s.lines.indexOf(l), 1);
  s.freeLines++;
  s.tray.train += l.trains.length - 1; // each line owns one locomotive, extra ones go back to the tray
  for (const t of l.trains) { s.tray.wagon += t.wagons; s.gold += t.gold; }
  rebuild(s);
}

function reroute(s, l, stops) {
  const old = l.trains.map((t) => sample(l._path, t.pos, {}));
  l.stops = [...stops];
  rebuild(s);
  l.trains.forEach((t, i) => { // trains stay where they are, or jump to the nearest place on the new line
    nearest(l._path, old[i].x, old[i].y, near);
    t.pos = near.d; t.stop = -1; t.wait = Math.min(t.wait, 0.2);
  });
  emit(s, 'line', 0, 0, l.id);
}

const pay = (s, kind) => { const p = price(s, kind); if (!(s.gold >= p)) return false; s.gold -= p; return true; };

const DO = {
  build(s, a) {
    const c = CONFIG.towers[a.ware];
    if (!Object.hasOwn(CONFIG.wares, a.ware) || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return false;
    if (!s.depots.some((d) => d.ware === a.ware)) return false;
    const at = judge(s, a.ware, a.x, a.y), cost = price(s, a.ware);
    if (!at.ok || !pay(s, a.ware)) return false;
    const t = { id: `t${s.nextId++}`, ware: a.ware, x: a.x, y: a.y, hill: at.hill, near: at.risk, stock: 0, level: 1, cool: 0, aim: 0, hp: c.hp, down: false, paid: cost };
    s.towers.push(t);
    emit(s, 'tower', t.x, t.y, t.ware);
    const l = at.join && s.lines.find((q) => q.id === at.join); // set at a track of its ware: the line stops here from now on
    if (l) {
      nearest(l._path, t.x, t.y, near);
      let i = 1; while (i < l.stops.length - 1 && l._path.stop[i] <= near.d) i++;
      reroute(s, l, [...l.stops.slice(0, i), t.id, ...l.stops.slice(i)]);
    }
    return true;
  },
  up(s, a) {
    const t = s.towers.find((x) => x.id === a.tower);
    if (!t || t.level >= CONFIG.towers.maxLevel || s.gold < upPrice(t)) return false;
    s.gold -= upPrice(t); t.paid += upPrice(t); t.level++; t.hp = hpMax(t);
    emit(s, 'up', t.x, t.y, t.ware);
    return true;
  },
  sell(s, a) {
    const t = s.towers.find((x) => x.id === a.tower);
    if (!t || s.phase === 'intro') return false;
    for (const l of [...s.lines]) if (l.stops.includes(t.id)) {
      const rest = l.stops.filter((id) => id !== t.id);
      if (rest.length < 2) removeLine(s, l); else reroute(s, l, rest);
    }
    s.towers.splice(s.towers.indexOf(t), 1); s.gold += sellPrice(t);
    rebuild(s);
    emit(s, 'gold', t.x, t.y, sellPrice(t));
    return true;
  },
  line(s, a) {
    if (!validStops(s, a.stops) || s.lines.length >= CONFIG.line.max) return false;
    if (s.phase === 'intro' && !a.stops.some((id) => id[0] === 't')) return false; // the first line feeds the first tower
    const own = s.freeLines > 0;
    if (!pay(s, 'line')) return false;
    if (own) s.freeLines--; else s.bought.line++;
    const l = { id: s.nextId++, stops: [...a.stops], trains: [newTrain(s.phase === 'intro' ? 0.2 : CONFIG.train.start)] };
    s.lines.push(l);
    if (s.phase === 'intro') { // time begins; the first attack comes where the first tower stands
      const t = s.towers.find((x) => a.stops.includes(x.id));
      s.phase = 'play'; s.plan = planWave(s, 1, best(coverage(t.x, t.y, rangeOf(t))));
    }
    rebuild(s);
    emit(s, 'line', 0, 0, l.id);
    return true;
  },
  route(s, a) {
    const l = s.lines.find((x) => x.id === a.line);
    if (!l) return false;
    if (Array.isArray(a.stops) && a.stops.length < 2) { removeLine(s, l); return true; }
    if (!validStops(s, a.stops, l.id) || a.stops[0] !== l.stops[0] || a.stops.join() === l.stops.join()) return false;
    reroute(s, l, a.stops); s.stats.routes++;
    return true;
  },
  remove(s, a) {
    const l = s.lines.find((x) => x.id === a.line);
    if (!l) return false;
    removeLine(s, l);
    return true;
  },
  drop(s, a) { // a train or a wagon onto a line
    const l = s.lines.find((x) => x.id === a.target);
    if (!l || (a.kind !== 'train' && a.kind !== 'wagon')) return false;
    const t = l.trains.reduce((m, x) => (x.wagons < m.wagons ? x : m));
    if (a.kind === 'train' ? l.trains.length >= CONFIG.train.maxTrains : t.wagons >= CONFIG.train.maxWagons) return false;
    const own = s.tray[a.kind] > 0;
    if (!pay(s, a.kind)) return false;
    if (own) s.tray[a.kind]--; else s.bought[a.kind]++;
    if (a.kind === 'train') l.trains.push(newTrain(CONFIG.train.start)); else t.wagons++;
    emit(s, 'line', 0, 0, l.id);
    return true;
  },
  guide(s, a) { // the intro ends (done or skipped): from now on the gate can fall
    if (a.on !== false || !s.guide) return false;
    s.guide = false;
    return true;
  },
  reward(s, a) {
    const kind = s.phase === 'reward' && s.offer?.[a.pick];
    if (!kind) return false;
    s.valley[kind] = true; s.offer = null; s.phase = 'play';
    if (kind === 'gold') openYard(s, 'gold');
    if (kind === 'depot') { const c = CONFIG.depot2; openDepot(s, 'd2'); s.freeLines += c.lines; s.tray.train += c.trains; s.tray.wagon += c.wagons; } // it comes with lines and rolling stock of its own
    emit(s, 'valley', 0, 0, kind);
    return true;
  },
};

export function applyAction(s, a) {
  if (!a || !Object.hasOwn(DO, a.type) || s.phase === 'won' || s.phase === 'lost') return false;
  if (s.phase === 'reward' && a.type !== 'reward' && a.type !== 'guide') return false;
  return DO[a.type](s, a);
}
