// Regenerate historical starting saves using only this repository's own Git history.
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
    writeFileSync(runner, "import { createState, step } from './games/supply-line/src/sim/state.js';\nconst s = createState(17);\nfor (let i = 0; i < 20; i++) step(s, 0.05);\nprocess.stdout.write(JSON.stringify(s));\n");
    const state = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }));
    if (state.saveVersion !== version) throw new Error(`Unexpected save version for ${commit}`);
    fixtures.push({ version, commit, state });
  }
  fixtures.sort((a, b) => a.version - b.version);
  writeFileSync('games/supply-line/tests/historical-saves.json', JSON.stringify(fixtures) + '\n');
  console.log(`Generated ${fixtures.length} historical saves`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
