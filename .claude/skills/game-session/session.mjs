// Helpers for the game session flow in CLAUDE.md. Git stays with the agent (commit messages need its attribution).
//   node .claude/skills/game-session/session.mjs lock <slug>             -> exit 3 if another session holds a fresh lock
//   node .claude/skills/game-session/session.mjs bump <slug> patch|minor -> new version in src/config.js and meta.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const [cmd, slug, part] = process.argv.slice(2);
const dir = new URL(`../../../games/${slug}/`, import.meta.url);
if (!slug || !existsSync(dir)) { console.error(`Unbekanntes Spiel: ${slug}`); process.exit(1); }
const LOCK_HOURS = 3;

if (cmd === 'lock') {
  const file = new URL('.session-lock', dir);
  if (existsSync(file)) {
    const age = (Date.now() - Date.parse(readFileSync(file, 'utf8').trim())) / 3.6e6;
    if (age < LOCK_HOURS) { console.log(`Andere Session aktiv (Sperre ${age.toFixed(1)} h alt)`); process.exit(3); }
  }
  writeFileSync(file, new Date().toISOString().replace(/\.\d+Z$/, 'Z') + '\n');
  console.log('Sperre gesetzt');
} else if (cmd === 'bump' && (part === 'patch' || part === 'minor')) {
  const cfg = new URL('src/config.js', dir), meta = new URL('meta.json', dir);
  const src = readFileSync(cfg, 'utf8');
  const old = src.match(/version: '(\d+)\.(\d+)\.(\d+)'/);
  if (!old) { console.error('Keine Version in src/config.js'); process.exit(1); }
  const [, ma, mi, pa] = old.map(Number);
  const next = part === 'minor' ? `${ma}.${mi + 1}.0` : `${ma}.${mi}.${pa + 1}`;
  writeFileSync(cfg, src.replace(old[0], `version: '${next}'`));
  writeFileSync(meta, readFileSync(meta, 'utf8').replace(/"version": "[^"]*"/, `"version": "${next}"`));
  console.log(next);
} else {
  console.error('Aufruf: session.mjs lock <slug> | bump <slug> patch|minor'); process.exit(1);
}
