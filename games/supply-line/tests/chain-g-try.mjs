// Balance tool (Kette G, 20.12.): Eisenkessel with the main bot BOTH_E, without and with the powder chain.
// The bot researches „Kette G“ first (after its lab), builds one powder mill next to the HQ and `n` cannons on the
// free tiles that see the most path. Usage: node games/supply-line/tests/chain-g-try.mjs [cannons=2] [hard=0|1]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { getMap } from '../src/sim/map.js';
import { coverScore } from './grow.js';

/** playBot `each`: research chain G, then one mill near the HQ and up to `n` cannons where they see the most path. */
export function withChainG(n = 2) {
  return (s) => {
    if (!s.tech.chainG) return; // the order list researches it (CHAIN_G_E)
    const count = (type) => s.buildings.filter((b) => b.type === type).length;
    const map = getMap(s.mapId);
    const hq = s.buildings.find((b) => b.type === 'hq');
    const spots = (type) => {
      const out = [];
      for (let row = 0; row < map.rows; row++) for (let col = 0; col < map.cols; col++) if (checkPlacement(s, type, col, row).ok) out.push([col, row]);
      return out;
    };
    if (!count('powdermill')) {
      if (s.gold < CONFIG.buildings.powdermill.cost) return;
      const at = spots('powdermill').sort((a, b) => Math.hypot(a[0] - hq.col, a[1] - hq.row) - Math.hypot(b[0] - hq.col, b[1] - hq.row))[0];
      if (at) applyAction(s, { type: 'build', building: 'powdermill', col: at[0], row: at[1] });
      return;
    }
    if (count('cannon') < n && s.gold >= CONFIG.buildings.cannon.cost) {
      const at = spots('cannon').sort((a, b) => coverScore(map, 'cannon', b[0], b[1]) - coverScore(map, 'cannon', a[0], a[1]))[0];
      if (at && applyAction(s, { type: 'build', building: 'cannon', col: at[0], row: at[1] }).ok) s.firstCannon ??= s.wave;
    }
  };
}

/** BOTH_E with the research „Kette G“ as the first research after the lab. */
const lab = BOTH_E.findIndex((o) => o[0] === 'lab');
export const CHAIN_G_E = [...BOTH_E.slice(0, lab + 1), ['research', 'chainG'], ...BOTH_E.slice(lab + 1)];

if (import.meta.url === `file://${process.argv[1]}`) {
  const [n = '2', hard = '0'] = process.argv.slice(2);
  const opts = { mapId: 'eisenkessel', rules: 'campaign', spend: true, hard: hard === '1' };
  const line = (label, s) => console.log(`${label.padEnd(10)} ${s.phase === 'won' ? `${s.lives} ♥` : `L${s.wave}`} · cannons ${s.buildings.filter((b) => b.type === 'cannon').length} · kills by cannon ${s.stats.killsBy.cannon ?? 0} of ${s.stats.kills} · damage ${Math.round(s.stats.dealtBy.cannon ?? 0)} of ${Math.round(Object.values(s.stats.dealtBy).reduce((a, b) => a + b, 0))} · first cannon W${s.firstCannon ?? '-'} · powder made ${s.stats.made.powder ?? 0} · bolts ${s.stats.made.bolts ?? 0} · grenades ${s.stats.made.grenades ?? 0}`);
  line('BOTH_E', playBot(BOTH_E, opts));
  line(`+ chain G`, playBot(CHAIN_G_E, { ...opts, each: withChainG(Number(n)) }));
}
