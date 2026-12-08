// Measurement (SL-Lead 08.12., Paket B „Kapitel-III-Spätwellen härter, Flak lohnender“): the rows of lesson-margins.mjs
// for chapter III (Normal) – lives at the end, lives lost in the late waves, gold left, flak damage per gold.
// Usage: node tests/late-try.mjs [map,map…] [key=json …]  (key: path in CONFIG, set before the late waves are built
// only for campaign.late.* when given as late.c3.hp=1.3 etc. – those need a fresh config, see note)
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';
const [maps = 'frostsee,eisgang,gletscher,nordlager,polarnacht', ...sets] = process.argv.slice(2);
for (const kv of sets) {
  const [k, v] = kv.split('=');
  const keys = k.split('.');
  const last = keys.pop();
  keys.reduce((o, x) => o[x], CONFIG)[last] = JSON.parse(v);
}
// LATE_HP=1.4: HP factor of the last late wave on every chapter III map (hpRamp is built at config load)
if (process.env.LATE_HP) for (const m of ['frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht']) CONFIG.maps[m].campaign.hpRamp[2] = +process.env.LATE_HP;
const plan = Object.fromEntries(maps.split(',').map((m) => [m, null]));
// NOFLAK=1: the main bot of each map once more without chain F (as lesson-margins.mjs `bare`)
const noAir = new Set(['gaswell', 'flakworks', 'flak', 'steerIron']);
const bare = (orders) => {
  const gone = new Set(orders.filter((o) => o[0] === 'flak').map((o) => `${o[1]},${o[2]}`));
  return orders.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`)));
};
const rows = [];
for (const r of ROWS) {
  if (!(r[0] in plan)) continue;
  if (!plan[r[0]]) {
    plan[r[0]] = r;
    if (process.env.NOFLAK) rows.push([r[0], 'ohneF', bare(r[2]), r[3]]);
    if (process.env.GROW) rows.push([r[0], 'grow', r[2], { ...r[3], grow: true }]); // a player who builds with the late gold
    if (process.env.MAIN) { rows.push(r); continue; }
  } else if (process.env.MAIN) continue;
  rows.push(r);
}
for (const [mapId, label, orders, opts] of rows) {
  const s = playBot(orders, { ...opts, difficulty: 'normal' });
  const old = CONFIG.maps[mapId].campaign.hpRamp?.[0] ?? 0; // waves of the old plan before the late waves
  const h = s.stats.history;
  const before = h.find((x) => x.wave === old)?.lives ?? null;
  let fg = 0, fd = 0;
  for (const b of s.buildings) {
    if (b.type !== 'flak') continue;
    const d = CONFIG.buildings.flak;
    fg += d.cost;
    (b.ups ?? []).forEach((n, p) => { for (let i = 0; i < n; i++) fg += d.paths[p].tiers[i].cost; });
    fd += b.dealt ?? 0;
  }
  console.log(`${mapId.padEnd(10)} ${label.padEnd(7)} ${s.phase === 'won' ? 'won ' : `lost W${s.wave}`} ${String(s.lives).padStart(2)} ♥ · Spät −${before == null ? '?' : before - s.lives} ♥ (ab W${old + 1}) · ${Math.round(s.time / 60)} min · Gold ${Math.round(s.gold)}${fg ? ` · Flak ${(fd / fg).toFixed(0)}/G (${s.stats.killsBy.flak ?? 0})` : ''}`);
}
