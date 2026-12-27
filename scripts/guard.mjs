// Security guard (CEO, 2026-12-03). Runs in CI before the tests and locally with `npm run guard`.
// It keeps the three promises the studio makes about this repo:
//   1. Only the known workflows exist, and only assets.yml and gemini.yml may read a secret (each its own).
//   2. Game code talks to no foreign server and runs no generated code.
//   3. The project has no dependencies and no install hooks.
// A failing guard blocks the deploy. Change the allow-lists below only with a reason in the commit message.
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const WORKFLOWS = { 'pages.yml': [], 'assets.yml': ['IMAGE_API_KEY', 'GEMINI_API_KEY'], 'gemini.yml': ['GEMINI_API_KEY'] }; // file -> secrets it may read
const URL_OK = [
  'https://github.com/maulenthe/ipad-games/', // feedback link (opens a tab, sends nothing by itself)
  'https://api.github.com/repos/', // studio start page: public commit list
  'http://www.w3.org/', // SVG / XML namespaces
];
const BANNED = [/\beval\s*\(/, /new\s+Function\s*\(/, /XMLHttpRequest/, /\bWebSocket\b/, /sendBeacon/, /importScripts/, /document\.cookie/];
const problems = [];
const bad = (file, msg) => problems.push(`${file}: ${msg}`);

// 1. Workflows
const wfDir = join(ROOT, '.github/workflows');
for (const f of await readdir(wfDir)) {
  if (!(f in WORKFLOWS)) { bad(`.github/workflows/${f}`, 'unbekannter Workflow (nicht in scripts/guard.mjs erlaubt)'); continue; }
  const text = await readFile(join(wfDir, f), 'utf8');
  if (/pull_request_target|workflow_run/.test(text)) bad(f, 'Trigger pull_request_target/workflow_run ist verboten');
  for (const m of text.matchAll(/secrets\.([A-Za-z0-9_]+)/g)) {
    if (m[1] !== 'GITHUB_TOKEN' && !WORKFLOWS[f].includes(m[1])) bad(f, `liest Secret ${m[1]} (nicht erlaubt)`);
  }
  if (/toJSON\s*\(\s*secrets\s*\)/i.test(text)) bad(f, 'gibt alle Secrets aus');
}

// 2. Game code and pages
async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === 'tests' || e.name === 'out') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(js|mjs|html|css|webmanifest)$/.test(e.name)) yield p;
  }
}
const targets = [];
for await (const p of walk(join(ROOT, 'games'))) targets.push(p);
if (existsSync(join(ROOT, 'stable'))) for await (const p of walk(join(ROOT, 'stable'))) targets.push(p);
for (const f of ['index.html', 'gate.js']) targets.push(join(ROOT, f));
for (const p of targets) {
  const rel = p.slice(ROOT.length);
  const text = await readFile(p, 'utf8');
  for (const m of text.matchAll(/https?:\/\/[^\s'"`)<>]+/g)) {
    if (!URL_OK.some((u) => m[0].startsWith(u))) bad(rel, `fremde Adresse ${m[0].slice(0, 80)}`);
  }
  if (/(^|[^:\w])\/\/[a-z0-9-]+\.[a-z]{2,}\//i.test(text.replace(/https?:\/\/[^\s'"`)<>]+/g, '')) && /src=|href=|url\(/.test(text)) {
    for (const m of text.matchAll(/(?:src|href)=["']\/\/[^"']+|url\(\s*["']?\/\/[^)]+/g)) bad(rel, `protokoll-relative Adresse ${m[0].slice(0, 60)}`);
  }
  if (rel.startsWith('games/') || rel.startsWith('stable/')) {
    for (const re of BANNED) if (re.test(text)) bad(rel, `verbotenes Muster ${re}`);
  }
}

// 3. No dependencies, no install hooks
const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
for (const k of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
  if (pkg[k] && Object.keys(pkg[k]).length) bad('package.json', `${k} ist nicht leer`);
}
for (const k of Object.keys(pkg.scripts ?? {})) if (/^(pre|post)?install$|^prepare$/.test(k)) bad('package.json', `Install-Hook "${k}"`);
for (const f of ['package-lock.json', '.npmrc']) if (existsSync(join(ROOT, f))) bad(f, 'Datei ist nicht erlaubt (keine Abhängigkeiten)');

if (problems.length) {
  console.error(`Guard: ${problems.length} Verstoß/Verstöße\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Guard grün: ${Object.keys(WORKFLOWS).length} Workflows, ${targets.length} Dateien geprüft.`);
