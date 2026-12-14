// QA-Spaß 14.12. „Die Landschaft antwortet auf das Netz“: share of each field in the net light for the chapter I main
// bots at waves 1, 5, 9, 13. node games/supply-line/tests/farm-net-try.mjs
import { CONFIG } from '../src/config.js';
import { biomeOf } from '../src/theme.js';
import { getMap } from '../src/sim/map.js';
import { getNetwork } from '../src/sim/network.js';
import { fieldPlots, tipSpots } from '../src/farmview.js';
import { playBot, SOLID } from './helpers.js';
import { SOLID_M } from './bots-messing.js';
import { TESLA_K } from './bots-kupfer.js';
import { BRIDGE_R } from './bots-rost.js';
import { BOTH_E } from './bots-eisen.js';

const BOTS = { kohlental: SOLID, messingkueste: SOLID_M, kupferschlucht: TESLA_K, rostfluss: BRIDGE_R, eisenkessel: BOTH_E };
const D = biomeOf('day');
for (const [mapId, bot] of Object.entries(BOTS)) {
  const map = getMap(mapId);
  const plots = fieldPlots(map, D.fields, tipSpots(map, D.tip));
  const row = [];
  for (const w of [0, 1, 5, 9, 13]) {
    const s = playBot(bot, { untilWave: w, mapId, rules: 'campaign', spend: true });
    const net = getNetwork(s);
    const shares = plots.map((p) => {
      let n = 0;
      for (let r = p.row; r < p.row + p.h; r++) for (let c = p.col; c < p.col + p.w; c++) if (net.covered(c, r)) n++;
      return Math.round((100 * n) / (p.w * p.h));
    });
    const coal = s.buildings.some((b) => b.type === 'colliery' && net.covered(b.col, b.row));
    row.push(`W${w}: ${shares.join('/')}${coal ? ' ⛏' : ''}`);
  }
  console.log(mapId, plots.length, 'Felder ·', row.join(' · '));
}
