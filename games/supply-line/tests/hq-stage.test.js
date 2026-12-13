// CEO 03.12. („HQ-Ausbau sichtbar“): Mauritz did not notice that the HQ grows to stage II and III.
// The map plate names the stage („HQ II“), the research card names the HQ, the panel shows the next stage with its lock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { depotView } from '../src/depotview.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the HQ plate on the map shows the stage, the Vorposten keeps „V“', () => {
  const r = read('src/sitemarks.js'); // Code-Atlas Scheibe 18: the plate moved out of render.js
  assert.match(r, /const plate = b\.outpost \? CONFIG\.buildings\.hq\.outpost\.plate : `HQ \$\{ROMAN_TIER\[b\.level \?\? 1\] \?\? ''\}`\.trim\(\);/);
  assert.match(r, /ctx\.fillText\(plate, x \+ s \/ 2, y \+ s \* 0\.965\);/);
});

test('the research card says that „Depot II“ upgrades the HQ', () => {
  const card = CONFIG.maps.kohlental.campaign.learn.find((x) => x.id === 'research');
  assert.match(card.text, /„Depot II“ baust du HQ und Depots auf Stufe II aus/);
});

test('the HQ panel shows the next stage with its research lock and price', () => {
  const v = depotView({ kind: 'hq', level: 1, stages: 2, load: 0.2, loadLevel: 'ok', now: { radius: 4, throughput: 5 },
    next: { level: 2, cost: 80, radius: 5, throughput: 10, tech: 'Depot II' }, gold: 500 });
  const next = v.nodes.find((n) => n.state === 'next');
  assert.ok(next?.tech, 'the next stage is locked by research');
  assert.ok(JSON.stringify(v).includes('Depot II'), 'the lock names the research');
});
