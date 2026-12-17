// HUD-Entwurf (CEO 09.12.): top bar, tower panel order, upgrade cards with the price on the button only, equal build tiles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { ammoWord } from '../src/infomodel.js';
import { EN } from '../src/lang/en.js';

const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const hud = css.slice(css.indexOf('=== HUD-Entwurf'));

test('ammo as one word: leer at 0, knapp below the panel threshold, else reicht', () => {
  assert.deepEqual(ammoWord(0, 20), { word: 'leer', tone: 'bad' });
  assert.deepEqual(ammoWord(8, 20), { word: 'knapp', tone: 'warn' });
  assert.equal(CONFIG.panel.ammoTight, 0.5);
  assert.deepEqual(ammoWord(10, 20), { word: 'reicht', tone: 'good' });
  assert.deepEqual(ammoWord(20, 20), { word: 'reicht', tone: 'good' });
  // QA 14.12. (Salzküste W22): a full tower the forecast of the next wave sees empty says when, in amber
  assert.deepEqual(ammoWord(30, 30, 23), { word: 'leer in W23', tone: 'warn' });
  assert.deepEqual(ammoWord(0, 30, 23), { word: 'leer', tone: 'bad' }, 'empty now stays „leer“');
  // QA 14.12. (Eisgang W26): 1 bolt left, a shot needs 2 – the word says „leer“ like the head „Keine Munition“
  assert.deepEqual(ammoWord(1, 30, 27, 2), { word: 'leer', tone: 'bad' });
  assert.deepEqual(ammoWord(2, 30, 27, 2), { word: 'leer in W27', tone: 'warn' });
  assert.ok(EN.text['leer in W{n}']);
  // the model asks the forecast only in the build phase, for this tower
  assert.match(readFileSync(new URL('../src/infomodel.js', import.meta.url), 'utf8'), /state\.phase === 'build' \? nextForecast\(\) : null;\n\s+const dryWave = fc\?\.emptyIds\?\.includes\(b\.id\) \? fc\.wave : null;/);
});

test('top bar: resources left, the wave block alone in the middle, three buttons right; 44 px buttons, 32 px chips', () => {
  assert.match(ui, /el\('div', \{ class: 'hud-bar' \}, resources,\s*el\('div', \{ class: 'hud-mid' \}, goalBtn\)/);
  assert.match(hud, /\.hud-resources \.res \{ height: 32px;/);
  assert.match(hud, /\.hud-right \.btn \{ min-width: 44px; min-height: 44px;/);
  assert.match(hud, /\.hud-bar \{ min-height: calc\(var\(--safe-t\) \+ 64px\)/);
});

test('upgrade card: the tier name is a line under the name, the button carries only the price', () => {
  // POLISH (QA 12.12.): empty when the value row below carries the same word („Durchschlag 0 → 4“)
  assert.match(ui, /box\.append\(el\('div', \{ class: 'psub' \}, same \? '' : p\.next\.name\)\)/);
  assert.match(ui, /onclick: \(\) => handlers\.onTowerUpgrade\(id, i\),\s*\}, costs\[i\] = el\('span', \{ class: 'cost' \}\)\)\);/);
  assert.match(hud, /\.ctl-label \{ text-transform: none;/);
});

test('build bar: equal tiles without group lines, price as a chip', () => {
  assert.match(hud, /\.build-btn \{ width: 96px; height: 80px;/);
  assert.match(hud, /\.build-btn\.group-start::before \{ content: none; \}/);
  assert.match(hud, /\.build-btn \.cost::before \{ content: none; \}/);
});
