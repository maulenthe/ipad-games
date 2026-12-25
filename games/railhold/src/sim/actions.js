// Every change by the player goes through applyAction. Returns true if the action was valid.
import { CONFIG } from '../config.js';
import { emit, rebuild, station } from './state.js';
import { nearest, sample } from './route.js';

const near = { d: 0, gap: 0 };

/** Stops must be: one open depot, then towers of its ware, none twice. */
export function validStops(s, stops) {
  if (!Array.isArray(stops) || stops.length < CONFIG.line.minStops || new Set(stops).size !== stops.length) return false;
  if (stops.some((id) => typeof id !== 'string')) return false;
  const depot = stops[0][0] === 'd' && station(s, stops[0]);
  if (!depot) return false;
  return stops.slice(1).every((id) => id[0] === 't' && station(s, id)?.ware === depot.ware);
}

// A new train stands loaded at the depot. It needs a moment to start, so redrawing a line is no shortcut home.
const newTrain = (wait) => ({ pos: 0, dir: 1, cargo: CONFIG.train.cargo, wagons: 0, wait, stop: 0 });

function removeLine(s, l) {
  s.lines.splice(s.lines.indexOf(l), 1);
  s.freeLines++;
  s.tray.train += l.trains.length - 1; // each line owns one locomotive, extra ones go back to the tray
  for (const t of l.trains) s.tray.wagon += t.wagons;
  rebuild(s);
}

const DO = {
  line(s, a) {
    if (s.freeLines < 1 || !validStops(s, a.stops)) return false;
    const l = { id: s.nextId++, stops: [...a.stops], trains: [newTrain(s.phase === 'intro' ? 0.2 : CONFIG.train.start)] };
    s.lines.push(l); s.freeLines--;
    if (s.phase === 'intro') s.phase = 'play';
    rebuild(s);
    emit(s, 'line', 0, 0, l.id);
    return true;
  },
  route(s, a) {
    const l = s.lines.find((x) => x.id === a.line);
    if (!l) return false;
    if (Array.isArray(a.stops) && a.stops.length < 2) { removeLine(s, l); return true; }
    if (!validStops(s, a.stops) || a.stops[0] !== l.stops[0]) return false;
    if (a.stops.join() === l.stops.join()) return false;
    const old = l.trains.map((t) => { return sample(l._path, t.pos, {}); });
    l.stops = [...a.stops];
    rebuild(s);
    l.trains.forEach((t, i) => { // trains stay where they are, or jump to the nearest place on the new line
      nearest(l._path, old[i].x, old[i].y, near);
      t.pos = near.d; t.stop = -1; t.wait = Math.min(t.wait, 0.2);
    });
    s.stats.routes++;
    emit(s, 'line', 0, 0, l.id);
    return true;
  },
  remove(s, a) {
    const l = s.lines.find((x) => x.id === a.line);
    if (!l) return false;
    removeLine(s, l);
    return true;
  },
  drop(s, a) {
    if (!(s.tray[a.kind] > 0)) return false;
    if (a.kind === 'up') {
      const t = s.towers.find((x) => x.id === a.target);
      if (!t || t.level >= CONFIG.towers.maxLevel) return false;
      t.level++;
      emit(s, 'up', t.x, t.y, t.ware);
    } else {
      const l = s.lines.find((x) => x.id === a.target);
      if (!l) return false;
      if (a.kind === 'train') {
        if (l.trains.length >= CONFIG.train.maxTrains) return false;
        l.trains.push(newTrain(CONFIG.train.start));
      } else {
        const t = l.trains.reduce((m, x) => (x.wagons < m.wagons ? x : m));
        if (t.wagons >= CONFIG.train.maxWagons) return false;
        t.wagons++;
      }
      emit(s, 'line', 0, 0, l.id);
    }
    s.tray[a.kind]--; s.stats.drops++;
    return true;
  },
  reward(s, a) {
    if (s.phase !== 'reward' || !s.offer?.[a.pick]) return false;
    const kind = s.offer[a.pick];
    if (kind === 'line') s.freeLines++; else s.tray[kind]++;
    s.offer = null; s.phase = 'play';
    return true;
  },
};

export function applyAction(s, a) {
  if (!a || !Object.hasOwn(DO, a.type) || s.phase === 'won' || s.phase === 'lost') return false;
  if (s.phase === 'reward' && a.type !== 'reward') return false;
  return DO[a.type](s, a);
}
