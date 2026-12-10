// Regenerate historical starting and built-network saves using this repository's own Git history.
// Run from the repository root; the checked-in fixtures make tests independent of Git.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const source = 'games/supply-line/src/sim/state.js';
const commits = execFileSync('git', ['log', '--format=%H', '-G', 'SAVE_VERSION\\s*=', 'origin/main', '--', source], { encoding: 'utf8' }).trim().split('\n');
const temp = mkdtempSync(resolve('games/supply-line/tests/.save-history-'));
const fixtures = [];
try {
  for (const commit of commits) {
    const sourceText = execFileSync('git', ['show', `${commit}:${source}`], { encoding: 'utf8' });
    const version = Number(sourceText.match(/export const SAVE_VERSION = (\d+)/)?.[1]);
    if (!version || fixtures.some((f) => f.version === version)) continue;
    const dir = join(temp, String(version));
    mkdirSync(dir);
    const archive = execFileSync('git', ['archive', commit, 'games/supply-line/src'], { maxBuffer: 20 * 1024 * 1024 });
    execFileSync('tar', ['-x', '-C', dir], { input: archive });
    const runner = join(dir, 'create.mjs');
    writeFileSync(runner, `import { createState, step } from './games/supply-line/src/sim/state.js';
import { applyAction } from './games/supply-line/src/sim/actions.js';
const state = createState(17);
for (let i = 0; i < 20; i++) step(state, 0.05);
const progressed = createState(17);
if (progressed.saveVersion === 1) {
  applyAction(progressed, { type: 'toggleMarker', col: 1, row: 1 });
} else {
  progressed.gold = 1500;
  for (const building of ['depot', 'sawmill', 'boltshop', 'crossbow']) {
    let placed = false;
    for (let row = 0; row < progressed.world.rows && !placed; row++) {
      for (let col = 0; col < progressed.world.cols && !placed; col++) {
        placed = applyAction(progressed, { type: 'build', building, col, row }).ok;
      }
    }
  }
  applyAction(progressed, { type: 'startWave' });
}
for (let i = 0; i < 120; i++) step(progressed, 0.05);
process.stdout.write(JSON.stringify({ state, progressed }));
`);
    const { state, progressed } = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }));
    if (state.saveVersion !== version || progressed.saveVersion !== version) throw new Error(`Unexpected save version for ${commit}`);
    fixtures.push({ version, commit, state, progressed });
  }
  fixtures.sort((a, b) => a.version - b.version);
  writeFileSync('games/supply-line/tests/historical-saves.json', JSON.stringify(fixtures) + '\n');
  console.log(`Generated ${fixtures.length} historical saves`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
