// Ernte (CEO 06.12.): English gaps = 0. Own file = own process, CONFIG loads in English here. A sweep over every
// CONFIG text: no German word may be left (found 06.12.: the map ideas of chapter I on the end screen „Next“).
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { CONFIG } = await import('../src/config.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|ein|eine|nicht|ohne|für|auf|Neu|Kette|Welle|Wellen|Sterne|Fluss|Brücken|Zwei|Drei|Holz|Bolzen|Armbrust|Gold am|sofort|Punkte|Karte|jede|alle|wird|ist|zum|zur|bei)\b/;

test('every CONFIG text is English with ?lang=en (no German word left)', () => {
  const bad = [];
  const walk = (o, p) => {
    if (typeof o === 'string') { if (GERMAN.test(o)) bad.push(`${p}: ${o}`); return; }
    if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${p}[${i}]`));
    else if (o && typeof o === 'object') for (const k in o) walk(o[k], `${p}.${k}`);
  };
  walk(CONFIG, 'CONFIG');
  assert.deepEqual(bad, []);
});

test('every campaign map has an English idea for the end screen „Next“', () => {
  for (const id of CONFIG.campaign.order) {
    const idea = CONFIG.maps[id].idea ?? '';
    assert.doesNotMatch(idea, GERMAN, id);
  }
  assert.equal(CONFIG.maps.messingkueste.idea, 'New: 2 jetties, mortar and flamethrower');
});
