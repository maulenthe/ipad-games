// Balance tool (SL-Lead 06.12.): add saboteurs to the campaign waves of a map before it is built.
// Usage: SAB='{"9":[2,2.5,4],"11":[3,2.2,4]}' node tests/sab-try.mjs <map> <botsModule> <BOT,…> [seeds]
// Each entry adds ['saboteur', n, gap, delay] to that wave; then runs tests/air-try.mjs with WAVES set.
import { CONFIG } from '../src/config.js';
import { execFileSync } from 'node:child_process';

const [map] = process.argv.slice(2);
const sab = JSON.parse(process.env.SAB ?? '{}');
const waves = CONFIG.maps[map].campaign.waves.map((w, i) => {
  const add = sab[i + 1];
  if (!add) return w;
  const base = typeof w === 'number' ? { wave: w, add: [] } : { ...w, add: [...(w.add ?? [])] };
  base.add.push(['saboteur', ...add]);
  return base;
});
const out = execFileSync('node', [new URL('./air-try.mjs', import.meta.url).pathname, ...process.argv.slice(2)],
  { env: { ...process.env, WAVES: JSON.stringify(waves) }, encoding: 'utf8' });
process.stdout.write(out);
