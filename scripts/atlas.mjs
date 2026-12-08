// Code-Atlas (CEO, 2026-12-08): measures every game's src/ (lines, layer, imports, commits in 10 days) and
// writes docs/atlas/code-atlas.html from docs/atlas/template.html. Needs 10 days of history:
//   git fetch --shallow-since=<date 11 days ago> origin main   (shallow clones)
// Then publish docs/atlas/code-atlas.html to the Code-Atlas artifact. Reads only this repo, writes one file.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { execSync } from 'node:child_process';
const ROOT = new URL('..', import.meta.url).pathname;
const games = { 'supply-line': 'Supply Line', 'hub-tycoon': 'Hub Tycoon', 'nightfall-keep': 'Nightfall Keep' };
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
// churn over 10 days: commits touching each file
const churn = {};
const log = execSync(`git -C ${ROOT} log --since=10.days --name-only --format=format:@@ origin/main`, { maxBuffer: 1 << 28 }).toString();
for (const l of log.split('\n')) if (l && l !== '@@') churn[l] = (churn[l] || 0) + 1;
const out = {};
for (const [slug, title] of Object.entries(games)) {
  const src = join(ROOT, 'games', slug, 'src');
  const files = walk(src);
  const nodes = files.map((p) => {
    const rel = relative(src, p); const text = readFileSync(p, 'utf8');
    const lines = text.split('\n').length;
    const imports = [...text.matchAll(/import\s[^'"]*?from\s+['"](\.[^'"]+)['"]|import\s+['"](\.[^'"]+)['"]/g)]
      .map((m) => relative(src, resolve(dirname(p), m[1] || m[2])));
    const layer = rel.startsWith('sim/') ? 'sim' : rel.startsWith('engine/') ? 'engine' : rel.startsWith('lang/') ? 'lang'
      : /config|theme|-theme|i18n|icons/.test(rel) ? 'config' : /view|render|fx|glow|art|light|stamp|marks|lod/.test(rel) ? 'view'
      : /ui|bar|hint|tutorial|feedback|settings|msg|panhint|sign/.test(rel) ? 'ui' : 'app';
    return { id: rel, lines, imports, layer, churn: churn[`games/${slug}/src/${rel}`] || 0 };
  });
  const ids = new Set(nodes.map((n) => n.id));
  for (const n of nodes) n.imports = n.imports.filter((i) => ids.has(i));
  const fanIn = {}; for (const n of nodes) for (const i of n.imports) fanIn[i] = (fanIn[i] || 0) + 1;
  for (const n of nodes) n.fanIn = fanIn[n.id] || 0;
  // sim importing DOM-ish layers = violation
  const viol = nodes.filter((n) => n.layer === 'sim').flatMap((n) => n.imports.filter((i) => !i.startsWith('sim/') && !i.startsWith('engine/rng') && !/config|i18n/.test(i)).map((i) => `${n.id} → ${i}`));
  const orphans = nodes.filter((n) => n.fanIn === 0 && !/main\.js$/.test(n.id)).map((n) => n.id);
  const tests = readdirSync(join(ROOT, 'games', slug, 'tests')).filter((f) => f.endsWith('.test.js'));
  const testLines = tests.reduce((s, f) => s + readFileSync(join(ROOT, 'games', slug, 'tests', f), 'utf8').split('\n').length, 0);
  const docs = readdirSync(join(ROOT, 'games', slug)).filter((f) => f.endsWith('.md')).map((f) => ({ f, lines: readFileSync(join(ROOT, 'games', slug, f), 'utf8').split('\n').length }));
  const version = JSON.parse(readFileSync(join(ROOT, 'games', slug, 'meta.json'), 'utf8')).version;
  const commits10 = execSync(`git -C ${ROOT} log --since=10.days --oneline origin/main -- games/${slug}`).toString().trim().split('\n').filter(Boolean).length;
  out[slug] = { title, version, nodes, viol, orphans, tests: tests.length, testLines, docs, commits10 };
}
const compact = {};
for (const [k, g] of Object.entries(out)) compact[k] = { title: g.title, version: g.version, tests: g.tests, testLines: g.testLines,
  commits10: g.commits10, orphans: g.orphans, viol: g.viol.length, nodes: g.nodes.map((n) => [n.id, n.lines, n.layer, n.churn, n.fanIn, n.imports.length]) };
const tpl = readFileSync(join(ROOT, 'docs/atlas/template.html'), 'utf8');
writeFileSync(join(ROOT, 'docs/atlas/code-atlas.html'), tpl.replace('__DATA__', JSON.stringify(compact).replace(/</g, '\\u003c')));
for (const [k, g] of Object.entries(out)) console.log(k, g.version, g.nodes.length, 'files', g.nodes.reduce((s, n) => s + n.lines, 0), 'lines');
