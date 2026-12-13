// Measurement (SL-Lead 13.12., Kurs 3 „Ausbaupfade für Depot und HQ“): Polarnacht with the depot and HQ ways. Since the
// Spaß-Tor kept „Meisterstufe im Finale“ (CEO 12.12.), the probe no longer blocks the ways there. Every row of
// tests/lesson-margins.mjs for Polarnacht, per combination: depot way (- / Umschlag / Arsenal) × HQ way (- / Leitstelle /
// Zeughaus). ♥ or L<wave>. Usage: node tests/polar-ways-try.mjs [depot combos e.g. -,0,1] [hq combos] [map]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const pick = (a) => (a ?? '-,0,1').split(',').map((x) => (x === '-' ? null : +x));
const depots = pick(process.argv[2]);
const hqs = pick(process.argv[3]);
const map = process.argv[4] ?? 'polarnacht';
const base = { d: CONFIG.depotBranches, h: CONFIG.hqBranches };
for (const [mapId, label, orders, opts] of ROWS) {
  if (mapId !== map) continue;
  const out = [];
  for (const d of depots) {
    for (const h of hqs) {
      CONFIG.depotBranches = d == null ? base.d.filter((m) => m !== map) : [...base.d, map];
      CONFIG.hqBranches = h == null ? base.h.filter((m) => m !== map) : [...base.h, map];
      const s = playBot(orders, { ...opts, way: (st, b) => (b?.type === 'hq' ? (h ?? 0) : (d ?? 0)) });
      out.push(`${d ?? '-'}${h ?? '-'}:${s.phase === 'won' ? s.lives : `L${s.wave}`}`);
    }
  }
  console.log(`${label.padEnd(8)} ${out.map((x) => x.padStart(7)).join(' ')}`);
}
CONFIG.depotBranches = base.d;
CONFIG.hqBranches = base.h;
