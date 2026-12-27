// Image pipeline (Gesellschafter, 2026-11-29): turns requests in games/<slug>/assets/requests.json
// into PNG files in games/<slug>/assets/. Runs in GitHub Actions (.github/workflows/assets.yml).
// Only requests without an existing file are generated. Needs IMAGE_API_KEY (OpenAI) in the environment.
// requests.json: [{ "name": "tower-archer", "prompt": "...", "size": "1024x1024", "background": "transparent" }]
// Gemini (Gesellschafter, 2026-12-27): { ..., "provider": "gemini", "aspect": "16:9", "imageSize": "2K",
//   "refs": ["chapter-1-kohlerevier.png"] } – refs are existing files in the same assets folder that the model
//   sees as style or layout reference. Needs GEMINI_API_KEY. Transparency is cut out by the magenta key.
// style.txt (optional, same folder): style text put in front of every prompt, so a game keeps one look.
import { readdir, readFile, writeFile, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { KEY_PROMPT, decodePng, encodePng, keyMagenta } from './png-key.mjs';

const KEY = process.env.IMAGE_API_KEY;
const GKEY = process.env.GEMINI_API_KEY;
const GMODELS = [...new Set([process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-2.1', 'gemini-3.1-flash-image', 'gemini-2.5-flash-image'])];
// The Interactions API nests the picture in steps → content; search for the first block with image data.
const findImage = (o) => {
  if (!o || typeof o !== 'object') return null;
  if (o.type === 'image' && typeof o.data === 'string') return o.data;
  for (const v of Object.values(o)) { const hit = findImage(v); if (hit) return hit; }
  return null;
};
async function gemini(dir, r, prompt) {
  const transparent = r.background === 'transparent';
  const text = transparent ? `${prompt.replace(/(a |an )?(fully )?transparent (png )?background/gi, 'flat pure magenta (#FF00FF) background')}\n\n${KEY_PROMPT}` : prompt;
  const input = [{ type: 'text', text }];
  for (const ref of (r.refs || []).slice(0, 3)) {
    if (!/^[a-z0-9][a-z0-9.-]{0,60}\.(png|webp|jpg)$/.test(ref) || !existsSync(join(dir, ref))) { console.log(`skip Referenz ${ref}`); continue; }
    const ext = ref.split('.').pop();
    input.push({ type: 'image', mime_type: ext === 'jpg' ? 'image/jpeg' : `image/${ext}`, data: (await readFile(join(dir, ref))).toString('base64') });
  }
  const response_format = { type: 'image', mime_type: 'image/png', image_size: r.imageSize || '1K' };
  if (r.aspect) response_format.aspect_ratio = r.aspect;
  for (const model of GMODELS) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', headers: { 'x-goog-api-key': GKEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input, response_format }),
    });
    if (!res.ok) {
      const t = (await res.text()).slice(0, 300);
      if ([400, 404].includes(res.status) && /model/i.test(t)) { console.log(`Modell ${model} lehnt ab (${res.status}), nehme das nächste.`); continue; }
      return { error: `${res.status} ${t}` };
    }
    const b64 = findImage(await res.json());
    return b64 ? { b64, model, keyed: transparent } : { error: 'keine Bilddaten' };
  }
  return { error: 'kein Gemini-Bildmodell erreichbar' };
}
// Cheap by default (Gesellschafter): small model, low quality. The others are fallbacks if a model is gone
// or rejects a parameter (gpt-image-2 rejects background=transparent, so it comes last).
const MODELS = [...new Set([process.env.IMAGE_MODEL || 'gpt-image-1-mini', 'gpt-image-1-mini', 'gpt-image-1.5', 'gpt-image-1', 'gpt-image-2'])];
const QUALITY = process.env.IMAGE_QUALITY || 'low';
const MAX = Number(process.env.IMAGE_MAX || 8); // cost guard per run
const MONTH_MAX = Number(process.env.IMAGE_MONTHLY_MAX || 200); // cost guard per calendar month (all games), counted from the ASSETS.md logs
const ROOT = new URL('../games/', import.meta.url).pathname;
const NAME = /^[a-z0-9][a-z0-9-]{0,48}$/;

if (!KEY && !GKEY) { console.log('IMAGE_API_KEY und GEMINI_API_KEY fehlen – nichts zu tun.'); process.exit(0); }

// Monthly cap (CEO, 2026-12-03): the number of runs is not limited, so the month is.
const month = new Date().toISOString().slice(0, 7);
let monthMade = 0;
for (const slug of (await readdir(ROOT))) {
  const log = join(ROOT, slug, 'assets', 'ASSETS.md');
  if (!existsSync(log)) continue;
  monthMade += (await readFile(log, 'utf8')).split('\n').filter((l) => l.startsWith('- `') && l.includes(`, ${month}-`)).length;
}
if (monthMade >= MONTH_MAX) { console.log(`Monatsgrenze erreicht: ${monthMade}/${MONTH_MAX} Bilder in ${month}. Nichts erzeugt.`); process.exit(0); }
console.log(`Bilder in ${month}: ${monthMade}/${MONTH_MAX}.`);

let made = 0;
for (const slug of (await readdir(ROOT))) {
  const dir = join(ROOT, slug, 'assets');
  if (!existsSync(dir)) continue;
  // requests.json (game agent) + requests-art.json (Art-Director) – separate files, so PRs do not collide.
  const files = (await readdir(dir)).filter((f) => /^requests(-[a-z]+)?\.json$/.test(f));
  const reqs = [];
  for (const f of files) {
    try { reqs.push(...JSON.parse(await readFile(join(dir, f), 'utf8'))); } catch (e) { console.log(`FEHLER ${slug}/${f}: ${e.message}`); process.exitCode = 1; }
  }
  const style = existsSync(join(dir, 'style.txt')) ? (await readFile(join(dir, 'style.txt'), 'utf8')).trim() : '';
  for (const r of reqs) {
    if (made >= MAX || monthMade + made >= MONTH_MAX) break;
    if (!NAME.test(r.name ?? '')) { console.log(`skip ${slug}: ungültiger Name ${r.name}`); continue; }
    const out = join(dir, `${r.name}.png`);
    if (existsSync(out)) continue;
    if (r.provider === 'gemini') {
      if (!GKEY) { console.log(`skip ${slug}/${r.name}: GEMINI_API_KEY fehlt`); continue; }
      const g = await gemini(dir, r, [style, r.prompt].filter(Boolean).join('\n\n'));
      if (g.error) { console.log(`FEHLER ${slug}/${r.name}: ${g.error}`); process.exitCode = 1; continue; }
      let gpng = Buffer.from(g.b64, 'base64');
      if (g.keyed) {
        try { const img = decodePng(gpng); keyMagenta(img); gpng = encodePng(img); } catch (e) { console.log(`FEHLER ${slug}/${r.name}: Freistellen – ${e.message}`); process.exitCode = 1; continue; }
      }
      await writeFile(out, gpng);
      await appendFile(join(dir, 'ASSETS.md'), `- \`${r.name}.png\` – ${g.model}${g.keyed ? ' (Farbschlüssel freigestellt)' : ''}, ${r.aspect || '1:1'} ${r.imageSize || '1K'}, ${new Date().toISOString().slice(0, 10)}: ${r.prompt.replace(/\s+/g, ' ').slice(0, 200)}\n`);
      console.log(`ok ${slug}/${r.name}.png (Gemini)`);
      made++;
      continue;
    }
    if (!KEY) { console.log(`skip ${slug}/${r.name}: IMAGE_API_KEY fehlt`); continue; }
    const body = { prompt: [style, r.prompt].filter(Boolean).join('\n\n'), size: r.size || '1024x1024', quality: r.quality || QUALITY, n: 1 };
    if (r.background) body.background = r.background;
    let res = null;
    let MODEL = '';
    let keyed = false;
    const call = (m, b) => fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...b, model: m }),
    });
    for (const m of MODELS) {
      MODEL = m;
      res = await call(m, body);
      if (res.ok || ![400, 404].includes(res.status)) break;
      const t = await res.clone().text();
      let err = {};
      try { err = JSON.parse(t).error || {}; } catch { /* not JSON */ }
      // Model exists but cannot do transparency: ask for a magenta background and cut it out ourselves.
      if (err.param === 'background' && body.background === 'transparent') {
        // The word "transparent" makes the model paint a fake checkerboard, so it is replaced by the key color.
        const prompt = body.prompt.replace(/(a |an )?(fully )?transparent (png )?background/gi, 'flat pure magenta (#FF00FF) background');
        res = await call(m, { ...body, background: 'opaque', prompt: `${prompt}\n\n${KEY_PROMPT}` });
        keyed = res.ok;
        if (res.ok || ![400, 404].includes(res.status)) break;
        continue;
      }
      // Model missing or a parameter this model does not support → try the next model. Otherwise a real request error.
      if (!(err.param === 'model' || err.param === 'background' || /model/i.test(err.message || t))) break;
      console.log(`Modell ${m} lehnt ab (${res.status}: ${(err.message || t).slice(0, 120)}), nehme das nächste.`);
    }
    if (!res.ok) { console.log(`FEHLER ${slug}/${r.name}: ${res.status} ${(await res.text()).slice(0, 300)}`); process.exitCode = 1; continue; }
    const json = await res.json();
    const b64 = json.data?.[0]?.b64_json;
    if (!b64) { console.log(`FEHLER ${slug}/${r.name}: keine Bilddaten`); process.exitCode = 1; continue; }
    let png = Buffer.from(b64, 'base64');
    if (keyed) {
      try { const img = decodePng(png); keyMagenta(img); png = encodePng(img); } catch (e) { console.log(`FEHLER ${slug}/${r.name}: Freistellen – ${e.message}`); process.exitCode = 1; continue; }
    }
    await writeFile(out, png);
    await appendFile(join(dir, 'ASSETS.md'), `- \`${r.name}.png\` – ${MODEL}${keyed ? ' (Farbschlüssel freigestellt)' : ''}, ${body.size}, ${new Date().toISOString().slice(0, 10)}: ${r.prompt.replace(/\s+/g, ' ').slice(0, 200)}\n`);
    console.log(`ok ${slug}/${r.name}.png`);
    made++;
  }
}
console.log(`${made} Grafik(en) erzeugt.`);
