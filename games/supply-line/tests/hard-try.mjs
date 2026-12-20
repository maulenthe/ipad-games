// Balance tool (Gesellschafter 20.12., „zu leicht, zu viel Gold“): every campaign map with its main bot (first row of
// lesson-margins.mjs) and the passive bot (the first two towers of the main bot, nothing else).
// Prints ♥ at the end (L = lost at wave), the gold that lay unused when the last wave was called (stats.callGold), the
// gold at the end, the wave orders met and the wave the passive bot loses.
// Goal: main bot ≤ a third of the ♥, passive bot loses before half of the waves, ≤ 150 gold unused.
// Usage: node games/supply-line/tests/hard-try.mjs [mode=hard] [map,map…|all] [difficulty=normal]
//   base – the map without pressure, the bot as in the lesson tests
//   hard – the match as the game starts it (CONFIG.pressure); the bot claims its wave orders and spends spare gold (HARD)
//   find – hard for the factors FROM..TO in steps of STEP (env, default 1..1.6, 0.02): one line of ♥ per map
// Env: P=1.12 (pressure of the listed maps, instead of CONFIG.pressure)
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { ROWS } from './lesson-margins.mjs';

/** The main bot of a map as a player of today: it claims its wave orders and puts spare gold into the defence. */
export function hardBot(map) {
  const [, label, orders, opts] = ROWS.find((r) => r[0] === map);
  const each = (s) => { opts.each?.(s); if (s.orderPay) applyAction(s, { type: 'claimOrder' }); };
  return { label, orders, opts: { ...opts, hard: true, grow: opts.grow ?? HARD_GROW.includes(map), each } };
}
/** Maps whose main bot left gold unused at the last call (BALANCE.md 20.12.): on the hard line it spends it. */
export const HARD_GROW = ['bergpass', 'gletscher', 'eisenkessel', 'polarnacht'];

/** The passive bot: two towers, no chain. A bot whose towers need a depot first builds nothing. */
export function passiveBot(map, extra = {}) {
  const [, , orders] = ROWS.find((r) => r[0] === map);
  try { return playBot(orders.filter((o) => CONFIG.buildings[o[0]]?.tower).slice(0, 2), { mapId: map, rules: 'campaign', ...extra }); }
  catch { return playBot([], { mapId: map, rules: 'campaign', ...extra }); }
}

if (import.meta.url === `file://${process.argv[1]}`) main();

function main() {
  const [mode = 'hard', maps = 'all', difficulty = 'normal'] = process.argv.slice(2);
  const list = [...new Set(ROWS.map((r) => r[0]))].filter((m) => maps === 'all' || maps.split(',').includes(m));
  const cell = (s) => (s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`);
  for (const map of list) {
    const n = CONFIG.maps[map].campaign.waves.length;
    if (process.env.P) CONFIG.pressure.maps[map] = Number(process.env.P);
    if (mode === 'find') {
      const out = [];
      const [from, to, step] = [Number(process.env.FROM ?? 1), Number(process.env.TO ?? 1.6), Number(process.env.STEP ?? 0.02)];
      let lost = 0;
      for (let f = from; f <= to + 1e-9 && lost < 3; f += step) {
        const hp = Math.round(f * 1000) / 1000;
        CONFIG.pressure.maps[map] = hp;
        const b = hardBot(map);
        const s = playBot(b.orders, { ...b.opts, difficulty });
        lost = s.phase === 'won' ? 0 : lost + 1;
        out.push(`${hp}:${cell(s)}`);
      }
      console.log(`${map.padEnd(14)} ${out.join(' ')}`);
      continue;
    }
    const b = mode === 'base' ? (() => { const r = ROWS.find((x) => x[0] === map); return { label: r[1], orders: r[2], opts: r[3] }; })() : hardBot(map);
    const s = playBot(b.orders, { ...b.opts, difficulty });
    const p = passiveBot(map, { difficulty, hard: mode !== 'base' });
    console.log(`${map.padEnd(14)} ${b.label.padEnd(7)} ×${String(s.pressure).padEnd(5)} W${String(n).padEnd(2)} ${cell(s).padEnd(4)} · unused at last call ${String(Math.round(s.stats.callGold ?? 0)).padStart(5)} · end ${String(Math.round(s.gold)).padStart(5)} · orders ${s.stats.orders ?? 0} · passive L${p.wave}/${n}${p.wave < n / 2 ? '' : ' (late!)'}`);
  }
}
