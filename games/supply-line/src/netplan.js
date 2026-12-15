// Network planning (SL-023): what a new depot adds, where a depot pays off, and where a tower's ammo comes from.
// Pure view data (no DOM, no state change). main.js feeds it to render.js and ui.js.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { getMap, TERRAIN, TERRAIN_NAMES, supplyClear } from './sim/map.js';
import { def, centerOf, getNetwork, networkWith, netRadius, radiusAdd } from './sim/network.js';
import { buildCost } from './sim/talents.js';
import { buildLimit } from './sim/challenge.js';
import { checkPlacement, isAvailable, buildingAt } from './sim/buildings.js';
import { depotLoadLevel, depotCap } from './sim/logistics.js';
import { learnBlock } from './sim/learn.js';
import { terrainUnused, checkDepotUpgrade, capOf } from './sim/tech.js';
import { ammoBalance, fixAdvice, missingLink, linkAdvice } from './sim/supply.js';
import { steerStarve, steerWords, lackTitle } from './sim/breach.js';

const P = CONFIG.netplan;
const tiles = (n) => (n === 1 ? t('+1 Feld') : t('+{n} Felder', { n })); // POLISH (QA 09.12.): „+1 Feld“, not „+1 Felder“

/** Resource terrain -> the building that works it (first matching type in CONFIG.buildings). */
const EXTRACTOR = {};
for (const [type, d] of Object.entries(CONFIG.buildings)) if (d.terrain && !EXTRACTOR[d.terrain]) EXTRACTOR[d.terrain] = type;

/** Per map: 1 = buildable ground within P.pathNear tiles of the path (a tower spot). Unused resource fields count as ground. */
const pathNearCache = new Map();
function pathNearGrid(state, map) {
  const unused = TERRAIN_NAMES.map((name) => terrainUnused(state, name));
  const key = `${map.id}|${unused.map(Number).join('')}`;
  let g = pathNearCache.get(key);
  if (g) return g;
  g = new Uint8Array(map.cols * map.rows);
  const n = P.pathNear;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const t = map.terrainAt(c, r);
      if (t !== TERRAIN.ground && !unused[t]) continue;
      search: for (let dr = -n; dr <= n; dr++) {
        for (let dc = -n; dc <= n; dc++) {
          if (map.terrainAt(c + dc, r + dr) === TERRAIN.path) { g[r * map.cols + c] = 1; break search; }
        }
      }
    }
  }
  pathNearCache.set(key, g);
  return g;
}

/** Usable resource name of a tile (its extractor is offered on this map), or null. */
function resourceOf(state, t) {
  const name = TERRAIN_NAMES[t];
  const ex = EXTRACTOR[name];
  return ex && isAvailable(state, ex) && !learnBlock(state, ex) ? name : null;
}

/** Resource kinds the network covers now: Set of terrain names. */
function coveredResources(state, map, net) {
  const set = new Set();
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const res = resourceOf(state, map.terrainAt(c, r));
      if (res && !set.has(res) && net.covered(c, r)) set.add(res);
    }
  }
  return set;
}

/**
 * What a depot of `type` at (col, row) adds (SL-023):
 * { connected, tiles: [[c, r]], count, pathSpots, resources: { name: n }, newResources: [name], online: [{ id, type, x, y, tower }] }
 */
export function depotGain(state, type, col, row) {
  const after = networkWith(state, { id: -1, type, col, row, level: 1 });
  return gainBetween(state, getNetwork(state), after, after.depotById.has(-1));
}

/**
 * QA-Spaß 09.12. (Probe „HQ mit Weiche“): what the next stage of way `branch` adds to depot/HQ b, same shape as depotGain.
 * The Leitstelle then names its new land („+14 Felder · 2 Erz neu“) instead of only „Netz 4 → 5“.
 */
export function stageGain(state, b, branch) {
  return gainBetween(state, getNetwork(state), networkWith(state, { ...b, level: (b.level ?? 1) + 1, branch }), true);
}

/** QA-Spaß 09.12.: online towers a Zeughaus bonus reaches (every type except `skip`): [{ id, type, x, y }]. */
export function armsTowers(state, skip = []) {
  const net = getNetwork(state);
  return state.buildings.filter((b) => def(b.type).tower && !skip.includes(b.type) && net.online(b))
    .map((b) => ({ id: b.id, type: b.type, ...centerOf(b) }));
}

/**
 * QA-Spaß 09.12. (Probe „HQ mit Weiche“, „die Leitstelle wirkt erst auf neuem Land, aber das Fenster sagt nicht, welches“):
 * what way i of depot/HQ b brings in this match, for its card and the map.
 * { kind: 'land' | 'arms' | null, text, tiles, online, arms } – land: the tiles and towers the next stage adds (green),
 * arms: the towers the Zeughaus bonus reaches (gold ring); store: the Arsenal in a build phase (trial: infomodel.js plays
 * one build phase and replaces the text, storeFillText); null when the way does none of these.
 */
export function wayGain(state, b, i) {
  const w = def(b.type).branches[i];
  const tier = w.tiers[0]; // the cards stand only before the first stage of a way
  if (tier.arms) {
    const arms = armsTowers(state, w.skip);
    const names = [...new Set(arms.map((a) => CONFIG.buildings[a.type].short))].join(', ');
    const text = !arms.length ? t('Noch kein Turm betroffen')
      : arms.length === 1 ? t('Trifft härter: 1 Turm ({names})', { names }) : t('Trifft härter: {n} Türme ({names})', { n: arms.length, names });
    return { kind: 'arms', text, tiles: [], online: [], arms, spots: [], ring: null };
  }
  // QA-Spaß 09.12. (Kupferschlucht): the Arsenal names what its store would hold after one build phase here –
  // infomodel.js plays it (sim/storetrial.js) and fills the text via storeFillText; until then it is measured.
  const keep = tier.radius <= netRadius(state, b) - radiusAdd(state, b);
  if (keep && tier.store > depotCap(b) && state.phase === 'build') return { kind: 'store', text: t('Füllung wird gemessen …'), trial: true, tiles: [], online: [], arms: [], spots: [], ring: null };
  if (keep) return { kind: null, text: '', tiles: [], online: [], arms: [], spots: [], ring: null };
  const g = stageGain(state, b, i);
  // ART S3: the map draws the new land as a soft shape with a brass edge on the new radius and a dot per tower spot.
  const ring = { ...centerOf(b), r: tier.radius + radiusAdd(state, b) };
  return { kind: 'land', text: g.count ? t('Neues Land: {gain}', { gain: gainLabel(g) }) : t('Kein neues Land in Reichweite'), tiles: g.tiles, online: g.online, arms: [], spots: g.spots, ring };
}

/** „In einer Bauphase: Bolzen 48/48 ✓ · Spulen 16/48“ for a storeTrialResult; a depot without towers says so. */
export function storeFillText(goods) {
  if (!goods.length) return t('Noch kein Turm an diesem Depot');
  const one = (x) => `${CONFIG.goods[x.good].name} ${x.have}/${x.cap}${x.have >= x.cap ? ' ✓' : ''}`;
  return t('In einer Bauphase: {goods}', { goods: goods.map(one).join(' · ') });
}

/**
 * QA-Spaß 09.12. (Weiche 7/10): the tower spots a land stage opened (kept = { spots, wave } at the purchase) that are
 * still free, for CONFIG.landSpotWaves waves. [] when none is left.
 */
export function freshSpots(state, kept) {
  if (!kept || state.wave - kept.wave >= CONFIG.landSpotWaves) return [];
  return kept.spots.filter(([c, r]) => !buildingAt(state, c, r));
}

/** Chip text for n fresh tower spots („7 neue Turmplätze ›“). */
export function spotsLabel(n) {
  return n === 1 ? t('1 neuer Turmplatz ›') : t('{n} neue Turmplätze ›', { n });
}

function gainBetween(state, before, after, connected) {
  const map = getMap(state.mapId);
  const near = pathNearGrid(state, map);
  const had = coveredResources(state, map, before);
  const gain = { connected, tiles: [], count: 0, pathSpots: 0, spots: [], resources: {}, newResources: [], online: [] };
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const t = map.terrainAt(c, r);
      if (t === TERRAIN.path || t === TERRAIN.water || t === TERRAIN.bridge) continue;
      if (before.covered(c, r) || !after.covered(c, r)) continue;
      gain.tiles.push([c, r]);
      if (near[r * map.cols + c]) { gain.pathSpots++; gain.spots.push([c, r]); }
      const res = resourceOf(state, t);
      if (res) gain.resources[res] = (gain.resources[res] ?? 0) + 1;
    }
  }
  gain.count = gain.tiles.length;
  gain.newResources = Object.keys(gain.resources).filter((n) => !had.has(n));
  for (const b of state.buildings) {
    if (b.type === 'hq' || before.online(b) || !after.online(b)) continue;
    const c = centerOf(b);
    gain.online.push({ id: b.id, type: b.type, x: c.x, y: c.y, tower: !!def(b.type).tower });
  }
  return gain;
}

/** Short text for the placement label: "+14 Felder · 3 am Pfad · Erz neu". */
export function gainLabel(gain) {
  if (!gain.connected) return t('Kein Weg zum HQ'); // Netz verständlich: one word for „not connected“
  const parts = [tiles(gain.count)];
  if (gain.pathSpots) parts.push(t('{n} Turmplätze', { n: gain.pathSpots }));
  // CEO 2026-11-30: name every resource field the depot adds ("2 Wald"), new kinds with "neu".
  for (const [n, k] of Object.entries(gain.resources)) parts.push(`${k} ${resLabel(n)}${gain.newResources.includes(n) ? ` ${t('neu')}` : ''}`);
  const towers = gain.online.filter((o) => o.tower).length;
  if (towers) parts.push(towers === 1 ? t('1 Turm versorgt') : t('{n} Türme versorgt', { n: towers }));
  return parts.join(' · ');
}

const RES_LABEL = { forest: t('Wald'), ore: t('Erz'), coal: t('Kohle'), oil: t('Öl'), copper: t('Kupfer') };
const resLabel = (n) => RES_LABEL[n] ?? n;

/**
 * Up to P.suggestions good spots for a new depot (SL-023), best first:
 * [{ col, row, score, reason: 'resource'|'path'|'room'|'online', res: name|null, tiles, spots, online }].
 * Fast estimate: scores the tiles in the new radius that the network does not cover yet.
 */
export function depotSuggestions(state, type = 'depot') {
  const d = def(type);
  if (!d?.depot) return [];
  const map = getMap(state.mapId);
  const net = getNetwork(state);
  const near = pathNearGrid(state, map);
  const had = coveredResources(state, map, net);
  const cols = map.cols;
  const covered = new Uint8Array(cols * map.rows);
  for (let r = 0; r < map.rows; r++) for (let c = 0; c < cols; c++) covered[r * cols + c] = net.covered(c, r) ? 1 : 0;
  const offline = state.buildings.filter((b) => b.type !== 'hq' && !net.online(b)).map(centerOf);
  const rad = netRadius(state, { type: 'depot' });
  const R = Math.ceil(rad);
  const W = P.weight;
  const cand = [];
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!checkPlacement(state, type, col, row).ok) continue;
      const cx = col + 0.5;
      const cy = row + 0.5;
      let score = 0;
      let path = 0;
      let tiles = 0;
      let spots = 0;
      let resScore = 0;
      let best = null;
      let resTiles = null; // { name: tiles } – shown next to the tower spots
      for (let r = row - R; r <= row + R; r++) {
        for (let c = col - R; c <= col + R; c++) {
          if (c < 0 || r < 0 || c >= cols || r >= map.rows || covered[r * cols + c]) continue;
          if (Math.hypot(c + 0.5 - cx, r + 0.5 - cy) > rad + 1e-9) continue;
          const t = map.terrainAt(c, r);
          if (t === TERRAIN.path || t === TERRAIN.water || t === TERRAIN.bridge) continue;
          if (!supplyClear(map, cx, cy, c + 0.5, r + 0.5, state)) continue; // SL-032: not over the river
          tiles++;
          const res = resourceOf(state, t);
          if (res) {
            resTiles ??= {};
            resTiles[res] = (resTiles[res] ?? 0) + 1;
            const w = had.has(res) ? W.resource : W.newResource;
            score += w; resScore += w;
            if (!best || (!had.has(res) && had.has(best))) best = res;
          } else if (near[r * cols + c]) { score += W.pathSpot; path += W.pathSpot; spots++; }
          else score += W.ground;
        }
      }
      let on = 0;
      for (const o of offline) if (Math.hypot(o.x - cx, o.y - cy) <= rad + 1e-9 && supplyClear(map, cx, cy, o.x, o.y, state)) on++;
      score += on * W.offline;
      if (score < P.minScore) continue;
      const reason = on ? 'online' : resScore >= path && best ? 'resource' : path ? 'path' : 'room';
      cand.push({ col, row, score, reason, res: reason === 'resource' ? best : null, tiles, spots, online: on, resTiles });
    }
  }
  cand.sort((a, b) => b.score - a.score || a.row - b.row || a.col - b.col);
  const out = [];
  for (const c of cand) {
    if (out.length >= P.suggestions) break;
    if (out.some((o) => Math.hypot(o.col - c.col, o.row - c.row) <= rad)) continue; // distinct areas only
    out.push(c);
  }
  return out;
}

/** Text for a suggestion marker. */
export function suggestionText(s) {
  if (s.reason === 'online') return t('Verbindet {n} Gebäude', { n: s.online });
  if (s.reason === 'resource') return `${resLabel(s.res)} · ${tiles(s.tiles)}`;
  // CEO 2026-11-30: resource fields next to the tower spots show why one suggestion beats another.
  if (s.reason === 'path') return [t('{n} Turmplätze', { n: s.spots }), ...Object.entries(s.resTiles ?? {}).map(([n, k]) => `${k} ${resLabel(n)}`)].join(' · ');
  return tiles(s.tiles);
}

const LOAD_RANK = { ok: 0, busy: 1, full: 2 };

/** Short name of a network node in the tower panel: the HQ is "HQ", never "Depot" (QA 2026-11-30). */
function nodeName(b) {
  if (b.outpost) return def('hq').outpost.name; // SL-056 map 9
  return b.type === 'hq' ? 'HQ' : (def(b.type).short ?? def(b.type).name);
}

/**
 * Texts for the tower panel rows "Nachschub" and "Engpass" (QA 2026-11-30).
 * The HQ is not counted as a depot: "Hauptquartier · direkt", "Werkstatt · über das HQ", "Werkstatt · 2 Depots + HQ".
 * The bottleneck names the building to upgrade: "HQ ausgelastet · HQ ausbauen".
 * QA 2026-12-01: a full node is "überlastet" (not "voll", which reads like a good stock), shown red.
 * Returns { source, bottleneck (string|null), level ('busy'|'full'|null) } or null without a source.
 */
export function supplyText(sr) {
  if (!sr || !sr.src) return null;
  const n = sr.depots.filter((d) => d.type !== 'hq').length;
  const viaHq = sr.depots.some((d) => d.type === 'hq');
  const word = n === 1 ? 'Depot' : 'Depots';
  let way;
  if (n) way = `${n} ${word}${viaHq && sr.src.type !== 'hq' ? ' + HQ' : ''}`;
  else way = viaHq && sr.src.type !== 'hq' ? t('über das HQ') : t('direkt');
  const source = `${def(sr.src.type).short ?? def(sr.src.type).name} · ${way}`;
  let bottleneck = null;
  let short = null;
  let level = null;
  let state = null;
  if (sr.bottleneck) {
    const name = nodeName(sr.bottleneck);
    level = sr.level === 'full' ? 'full' : 'busy';
    state = level === 'full' ? t('{name} überlastet', { name }) : t('{name} ausgelastet', { name });
    bottleneck = `${state} · ${t('{name} ausbauen', { name })}`;
    // QA 2026-12-02 (panel height): the step alone – the tower panel row „Engpass“ (red/orange) names the problem.
    short = t('{name} ausbauen', { name });
  }
  // UX-Pass U3: state – the own state of the route for the tower panel („HQ ausgelastet“); the step stands in the preview.
  return { source, bottleneck, short, state, level };
}

const chainMemo = new WeakMap();

/**
 * QA 2026-12-02: the one measured step for the ammo chain of good `good`, shared by the warning on the map,
 * the wave report and the wave preview (same step, same name as in the build bar):
 * 1. a link of the chain is missing („Baue ein Sägewerk für Holz“), 2. the chain makes less ammo than the
 * towers use in a fight („Zu wenig Bolzen: baue ein Sägewerk“). Returns { act (≤ 32 characters, the warning line),
 * hint (wave preview), text (full sentence, report) } or null when the chain is complete and large enough.
 */
export function chainAdvice(state, good) {
  const ups = state.buildings.reduce((n, b) => n + (b.ups ? b.ups[0] + b.ups[1] : 0), 0);
  const key = `${good}|${state.netRev}|${state.buildings.length}|${ups}|${Object.keys(state.tech ?? {}).length}`;
  let memo = chainMemo.get(state);
  if (!memo) chainMemo.set(state, (memo = new Map()));
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 8) memo.clear();
  const res = measureChain(state, good);
  memo.set(key, res);
  return res;
}

function measureChain(state, good) {
  const link = linkAdvice(missingLink(state, good));
  if (link) return { act: link.act, hint: link.act, text: link.text };
  const tower = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].tower?.ammo === good);
  const bal = tower ? ammoBalance(state, tower) : null;
  if (!bal || bal.need <= bal.made) return null;
  return fixAdvice(state, good, bal.made, bal.need);
}

/**
 * QA 2026-12-01: the one best step after a wave with empty towers (check from supplyCheck), measured in this order:
 * 1. a link of the chain is missing („Baue ein Sägewerk für Holz“), 2. the chain makes less ammo than the towers
 * use („Zu wenig Bolzen: baue eine Werkstatt“), 3. a node on the way of the emptiest tower is busy („HQ überlastet ·
 * HQ ausbauen“), 4. else the way is too long („Baue ein Depot nahe den leeren Türmen“) or, for a short gap, new towers
 * were still filling up („Kurz leer: rufe, wenn die Türme voll sind“). null without a shortage.
 */
export function supplyAdvice(state, check) {
  return supplyStep(state, check)?.text ?? null;
}

/**
 * QA 2026-12-02 (Rostfluss W5): the depot step with price and the rest of the challenge limit, so the player
 * sees the cost and whether the challenge still allows a depot: „+1 Depot nahe den Türmen · 40 Gold · noch 4 von 4
 * frei“, „… · 40 Gold, fehlen 12“, at the limit „Depots 4 von 4 · versetze ein Depot nahe den Türmen“.
 */
export function depotAdvice(state) {
  const lim = buildLimit(state, 'depot');
  if (lim?.full) return t('Depots {v} von {n} · versetze ein Depot nahe den Türmen', { v: lim.value, n: lim.n });
  const cost = buildCost(state, 'depot');
  const lack = cost - Math.floor(state.gold ?? 0);
  const parts = [t('+1 Depot nahe den Türmen'), lack > 0 ? t('{cost} Gold, fehlen {lack}', { cost, lack }) : t('{cost} Gold', { cost })];
  if (lim) parts.push(t('noch {free} von {n} frei', { free: lim.n - lim.value, n: lim.n }));
  return parts.join(' · ');
}

/**
 * QA 2026-12-02 (Rostfluss W5): the free tile for a new depot closest to the dry towers (ids), for „Zeigen ›“.
 * Sum of the distances from the depot centre to the tower centres, ties: upper row, left column. { col, row } or null.
 */
export function depotSpotFor(state, ids) {
  const towers = ids.map((id) => state.buildings.find((b) => b.id === id)).filter(Boolean).map(centerOf);
  if (!towers.length) return null;
  const { cols, rows } = state.world;
  const half = def('depot').size / 2;
  let best = null;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!checkPlacement(state, 'depot', col, row).ok) continue;
      let d = 0;
      for (const t of towers) d += Math.hypot(col + half - t.x, row + half - t.y);
      if (!best || d < best.d - 1e-9) best = { col, row, d };
    }
  }
  return best ? { col: best.col, row: best.row } : null;
}

/**
 * Erstspieler-Pass 2026-12-03 (own play test, Kohlental W9–W12): the preview said „HQ ausbauen“, but the upgrade was
 * locked behind research the player did not have – and never said so. An upgrade step now names what it still needs:
 * „… · baue zuerst ein Labor und erforsche „Depot II““ or, with a lab, „… · erforsche zuerst „Depot II““.
 */
export function withResearch(state, node, text) {
  const c = node ? checkDepotUpgrade(state, node) : null;
  if (!c || c.ok || c.rule !== 'tech') return text;
  const name = CONFIG.tech.nodes[c.tech].name;
  const lab = state.buildings.some((b) => b.type === 'lab');
  return `${text} · ${lab ? t('erforsche zuerst „{name}“', { name }) : t('baue zuerst ein Labor und erforsche „{name}“', { name })}`;
}

/**
 * Erstspieler-Pass (CEO 2026-12-03): what the node upgrade still needs – { tech, lab } (lab: a lab stands) or null
 * when the upgrade is not locked by research.
 */
export function researchNeed(state, node) {
  const c = node ? checkDepotUpgrade(state, node) : null;
  if (!c || c.ok || c.rule !== 'tech') return null;
  return { tech: c.tech, lab: state.buildings.some((b) => b.type === 'lab') };
}

/**
 * Erstspieler-Pass (CEO 2026-12-03, Kohlental W11–W13): „Kurz leer“ said „rufe, wenn die Türme voll sind“ without
 * showing when. Fill of the towers `ids` ([id]) as a share 0..1 of their ammo store (null without towers).
 */
export function towerFill(state, ids) {
  let have = 0;
  let cap = 0;
  for (const id of ids) {
    const b = state.buildings.find((x) => x.id === id);
    const tw = b && def(b.type).tower;
    if (!tw) continue;
    const c = capOf(state, b, tw.ammo);
    have += Math.min(c, b.input?.[tw.ammo] ?? 0);
    cap += c;
  }
  return cap > 0 ? have / cap : null;
}

/** The text of the „fair“ step with the fill of the dry towers: „… zu 64 % voll · rufe bei 100 %“. */
export function fairText(share) {
  if (share == null) return t('Kurz leer: rufe, wenn die Türme voll sind');
  const p = Math.floor(100 * share + 1e-9);
  return p >= 100 ? t('Türme voll · rufe jetzt die Welle') : t('Kurz leer: Türme zu {p} % voll · rufe bei 100 %', { p });
}

/**
 * Erstspieler-Pass (CEO 2026-12-03): where a tap on the advice of the preview leads. { kind, label, id?, tech? }:
 * 'lab' (no lab yet: pick the lab to build), 'tech' (open research at the node), 'node' (select the HQ/depot – its
 * panel shows the upgrade), else 'towers' (mark the dry towers, as before).
 */
export function stepTarget(state, step) {
  if (step?.kind === 'node' && step.node) {
    const need = researchNeed(state, step.node);
    if (need && !need.lab) return { kind: 'lab', label: t('Labor ›'), tech: need.tech };
    if (need) return { kind: 'tech', label: t('Forschung ›'), tech: need.tech };
    return { kind: 'node', label: t('{name} ›', { name: nodeName(step.node) }), id: step.node.id };
  }
  return { kind: 'towers', label: t('Zeigen ›') };
}

/** supplyAdvice with its kind: { kind: 'link'|'chain'|'node'|'fair'|'depot', text, node? } or null. */
export function supplyStep(state, check, { chain = true } = {}) {
  if (!check || check.ok) return null;
  // QA 2026-12-02: the forecast measured the wave's demand with full supply – more than the chain makes means more
  // production, sized from that one number (Rostfluss W12: the estimate of chainAdvice may differ).
  // QA 07.12. (Kohlental W14): chain false skips the production step – the trial showed that more ammo saves no life.
  const dem = check.demand;
  if (!chain) {
    const link = dem ? linkAdvice(missingLink(state, dem.good)) : null;
    if (link) return { kind: 'link', text: link.act };
  } else if (dem) {
    const link = linkAdvice(missingLink(state, dem.good));
    if (link) return { kind: 'link', text: link.act };
    if (dem.need > dem.made) {
      const fix = fixAdvice(state, dem.good, dem.made, dem.need);
      if (fix) return { kind: 'chain', text: fix.hint, gain: fix.gain, fix }; // SL-042: fix = the builds the trial tries
    }
  } else {
    const adv = check.ammo ? chainAdvice(state, check.ammo) : null;
    if (adv) return { kind: 'chain', text: adv.hint };
  }
  const b = check.id != null ? state.buildings.find((x) => x.id === check.id) : null;
  const sr = b ? supplyRoute(state, b) : null;
  const st = sr ? supplyText(sr) : null;
  if (st?.bottleneck) return { kind: 'node', node: sr.bottleneck, text: withResearch(state, sr.bottleneck, st.bottleneck) };
  // Nothing measured: a short gap is mostly new towers still filling up; a long one is a long way.
  // Erstspieler-Pass: the text shows how full the dry towers are now („zu 64 % voll · rufe bei 100 %“).
  if (check.level === 'fair') return { kind: 'fair', text: fairText(check.list?.length ? towerFill(state, check.list.map((x) => x.id)) : null) };
  // SL-041: a tower next to its node has no long way – a depot there changes nothing, a larger node does.
  const home = b ? homeNode(state, b) : null;
  if (home) return { kind: 'node', node: home, text: withResearch(state, home, t('{name} liefert zu langsam · {name} ausbauen', { name: nodeName(home) })) };
  return { kind: 'depot', text: depotAdvice(state) };
}

/**
 * QA 2026-11-30: is the ammo of a dry tower type made, but not delivered? True when the HQ holds a stock
 * of it or a maker of it stands with a full store.
 */
export function deliveryStuck(state, type) {
  const g = def(type).tower?.ammo;
  if (!g) return false;
  for (const b of state.buildings) {
    if (b.type === 'hq' && (b.store?.[g] ?? 0) >= CONFIG.dryWarning.hqStock) return true;
    if (b.status === 'outputFull' && def(b.type).recipe?.out?.[g]) return true;
  }
  return false;
}

/**
 * SL-041: the node (HQ or depot) that serves tower b when the tower stands close to it (within
 * CONFIG.dryWarning.nearShare of its radius) and the node can still grow, else null. For such a tower
 * a new depot is no help: the node itself must deliver faster.
 */
export function homeNode(state, b) {
  const net = getNetwork(state);
  const id = net.homeOf.get(b.id);
  const home = id != null ? net.depotById.get(id) : null;
  if (!home || home === b) return null;
  const c = centerOf(b);
  const h = centerOf(home);
  if (Math.hypot(c.x - h.x, c.y - h.y) > netRadius(state, home) * CONFIG.dryWarning.nearShare) return null;
  return checkDepotUpgrade(state, home).rule === 'max' ? null : home;
}

const OFF_NET_TEXT = t('Diese Türme liegen außerhalb des Netzes. Baue ein Depot in ihrer Nähe.');
const SLOW_NET_TEXT = t('Der Vorrat ist da, aber das Netz liefert zu langsam. Baue ein Depot nahe den Türmen oder baue ein Depot aus.');
export const ACT_NET = t('Baue ein Depot nahe den Türmen');

/** „das HQ“ / „das Depot“ for the step texts. */
function nodeArticle(b) {
  return b.type === 'hq' ? t('das HQ') : t('das Depot');
}

/**
 * The step for a node (HQ, depot, Vorposten) that delivers too slowly: { kind: 'node', act, text, node }.
 * Shared by dryStep (towers) and feedCause (factories, lab, hall), so both name the node in the same words.
 */
export function nodeStep(node) {
  // SL-056 map 9: the Vorposten needs its own cases (den / der).
  if (node.outpost) return { kind: 'node', act: t('Baue den Vorposten aus'), text: t('Der Vorrat ist da, aber der Vorposten liefert zu langsam. Baue den Vorposten aus.'), node: node.id };
  const who = nodeArticle(node);
  return { kind: 'node', act: t('Baue {who} aus', { who }), text: t('Der Vorrat ist da, aber {who} liefert zu langsam. Baue {who} aus.', { who }), node: node.id };
}

/**
 * SL-041 (QA Eisenkessel W8): the one step for towers of `type` that stand without ammo, shared by the banner
 * „Front bricht“, the warning on the map and the tower panel – in the same order as supplyAdvice (report, preview):
 * 1. out of the network → a depot, 2. a link is missing or the chain makes too little → that fix (chainAdvice),
 * 3. a node on the way of a dry tower is busy, or the ammo waits and the tower stands close to its node → grow
 * that node („Baue das HQ aus“), 4. the ammo waits and the way is long → a depot near the towers.
 * ids: the dry towers (first = the one the warning means). Returns { kind: 'net'|'chain'|'node', act (≤ 32
 * characters), text (sentence for the panel) } or null (no measured step: the fallback text of the tower type).
 */
export function dryStep(state, type, ids = [], offline = false) {
  if (offline) return { kind: 'net', act: ACT_NET, text: OFF_NET_TEXT };
  const good = def(type).tower?.ammo;
  // QA 14.12. (Frostsee W18): the chain stands, but its works waits behind a ★ – the ★ is the step, not more works.
  const st = good && !missingLink(state, good) ? steerStarve(state, good) : null;
  if (st) {
    const w = steerWords(st, !!def(type).tower.air, true);
    return { kind: 'steer', act: w.short, text: `${w.why} ${w.act}`, maker: state.buildings.find((b) => b.type === st.maker)?.id ?? null };
  }
  const chain = good ? chainAdvice(state, good) : null;
  if (chain) return { kind: 'chain', act: chain.act, text: chain.text };
  const towers = ids.map((id) => state.buildings.find((x) => x.id === id)).filter(Boolean);
  let node = null;
  let rank = 0;
  for (const b of towers) {
    const sr = supplyRoute(state, b);
    if (sr?.bottleneck && LOAD_RANK[sr.level] > rank) { rank = LOAD_RANK[sr.level]; node = sr.bottleneck; }
  }
  if (!node && deliveryStuck(state, type)) node = towers.length ? homeNode(state, towers[0]) : null;
  if (node && checkDepotUpgrade(state, node).rule === 'max') node = null;
  if (node) return nodeStep(node);
  if (deliveryStuck(state, type)) return { kind: 'net', act: ACT_NET, text: SLOW_NET_TEXT };
  return null;
}

/**
 * QA 2026-12-03 (Kohlental W12): one problem, one step – in the wave and after the defeat. A defeat by empty towers
 * whose chain made enough („Nachschub kam zu langsam“) takes the step of the warning (dryStep): „Baue das HQ aus“
 * and the node to mark on the map (`node`), or a depot near the towers. Other reports stay as they are.
 */
export function breachStep(state, report) {
  if (!report?.slow?.tower) return report;
  const step = dryStep(state, report.slow.tower, report.empty);
  if (!step || step.kind === 'net') return report;
  const node = step.node != null ? state.buildings.find((b) => b.id === step.node) : null;
  return {
    ...report,
    icon: node ? node.type : report.icon,
    text: `${report.slow.head} ${step.text}`,
    node: node ? node.id : null,
  };
}

/**
 * QA 07.12. (Kohlental W14 Boss): the preview of the lost wave tried more factories, saw that they save no life and
 * named the slow step instead (supplyStep with chain false: „Das HQ liefert zu langsam · HQ ausbauen“). The defeat
 * window names the same step, not the factories again. step: { kind, node (building), text } of the preview. Pure.
 */
export function breachSlow(state, report, step) {
  if (!report || report.reason !== 'ammo' || !step || step.kind === 'power' || !(report.fix || report.slow)) return report;
  const head = report.head ?? report.slow?.head;
  if (!head) return report;
  const node = step.kind === 'node' && step.node ? state.buildings.find((b) => b.id === step.node.id) : null;
  const { fix, ...rest } = report;
  if (node) {
    return { ...rest, title: lackTitle(report.good), icon: node.type, text: `${head} ${nodeStep(node).text}`, node: node.id, slowNote: true };
  }
  return { ...rest, title: lackTitle(report.good), text: `${head} ${step.text}.`, slowNote: true };
}

/**
 * SL-042 (QA 2026-12-03, Kupferschlucht W8–9): before the lost wave the preview named a fire step that saves more
 * lives than more ammo (fireFirst in wavebar.js). The defeat window names the same step instead of the ammo fix.
 * report: breachReport with reason 'ammo' and fix; fire: { text, type } of that wave or null. Pure.
 */
export function breachFire(report, fire) {
  if (!report || report.reason !== 'ammo' || !report.fix || !report.head || !fire?.text) return report;
  return { ...report, icon: fire.type ?? report.icon, text: `${report.head} ${fire.text}.`, fire: true };
}

/**
 * POLISH 1.1 (QA 03.12.: „Vorschau und Niederlage nennen verschiedene Ursachen“): the preview of the lost wave said
 * „Dein Gold hält die Welle“ and the gold was still there. The defeat window names the same step with the same numbers.
 * gold: { note } of the preview (wavebar.js goldPlanView) or null.
 */
export function breachGold(report, gold) {
  if (!report || !gold?.note || !['ammo', 'power', 'air'].includes(report.reason)) return report;
  const lead = report.reason === 'ammo' ? report.head : report.cause;
  if (!lead) return report;
  // QA-SOFORT 15.12. (Vorposten W22: „Bolzen fehlen“, then a tower plan – cause and advice seemed to disagree): the
  // gold plan runs on the same supply, so after a lack of ammo it says that the upgrades hold with this ammo.
  const say = report.reason === 'ammo' ? t('Mit deinem Gold hätten stärkere Türme die Welle auch mit dieser Munition gehalten: {note}.', { note: gold.note })
    : t('Dein Gold hätte die Welle gehalten: {note}.', { note: gold.note });
  return { ...report, text: `${lead} ${say}`, gold: true };
}

/**
 * Supply route of a tower (SL-023): where its ammo comes from and which depot slows it down.
 * Netz verständlich Teil 2: also for factories, the lab and the service hall – `good` names the input to follow
 * (default: the first input; feedcause.js picks the one that is missing).
 * Returns null for buildings without inputs, else
 * { good, online, src (building|null), pts: [x, y, ...] (tiles), depots: [building], bottleneck (depot|null), level }.
 */
export function supplyRoute(state, b, want = null) {
  const d = def(b.type);
  const goods = d.inCap ? Object.keys(d.inCap) : [];
  if (!goods.length) return null;
  const good = want && goods.includes(want) ? want : goods[0];
  const net = getNetwork(state);
  const res = { good, online: net.online(b), src: null, pts: [], depots: [], bottleneck: null, level: 'ok' };
  if (!res.online) return res;
  const home = net.homeOf.get(b.id);
  const bc = centerOf(b);
  let best = null;
  let bestCost = Infinity;
  let bestRoute = null;
  for (const s of state.buildings) {
    if (s === b || !net.online(s)) continue;
    const sd = def(s.type);
    const makes = s.type === 'hq' ? (s.store?.[good] ?? 0) >= 1 : !!sd.recipe?.out?.[good];
    if (!makes) continue;
    const route = net.route(net.homeOf.get(s.id), home);
    if (!route) continue;
    const c = centerOf(s);
    const stock = s.type === 'hq' ? s.store[good] : (s.output?.[good] ?? 0);
    // Same order as the dispatcher (fewest depots, then distance); empty sources rank behind.
    const cost = route.length * 100 + Math.hypot(c.x - bc.x, c.y - bc.y) + (stock >= 1 ? 0 : 1000);
    if (cost < bestCost) { bestCost = cost; best = s; bestRoute = route; }
  }
  if (!best) return res;
  res.src = best;
  res.depots = bestRoute.map((id) => net.depotById.get(id));
  const push = (p) => {
    const n = res.pts.length;
    if (n && Math.abs(res.pts[n - 2] - p.x) < 1e-6 && Math.abs(res.pts[n - 1] - p.y) < 1e-6) return;
    res.pts.push(p.x, p.y);
  };
  push(centerOf(best));
  for (const dep of res.depots) push(centerOf(dep));
  push(bc);
  if (!starving(state, b)) return res;
  for (const dep of res.depots) {
    const lvl = depotLoadLevel(dep);
    if (LOAD_RANK[lvl] > LOAD_RANK[res.level]) { res.level = lvl; res.bottleneck = dep; }
  }
  return res;
}

/**
 * Spielgefühl 2026-12-01: a busy depot is only a bottleneck if the tower really lacks ammo. Before, a new
 * tower in the first build phase said „HQ ausgelastet · HQ ausbauen“ while the HQ simply filled it.
 * Wave: the tower is low or empty now, or stood empty for `stats.drySeconds` in this wave (stays, no flicker).
 * Build phase: the tower is the one the last wave report names („Engpass … Zeigen ›“ leads to its panel).
 */
export function starving(state, b) {
  // Netz verständlich Teil 2: a factory, the lab or the hall starves while it waits for an input.
  if (!def(b.type).tower) return b.status === 'noInput';
  if (state.phase === 'wave') {
    if (b.status === 'noAmmo' || b.status === 'lowAmmo') return true;
    return (state.stats?.waveDry?.[b.id] ?? 0) >= CONFIG.stats.drySeconds;
  }
  return state.stats?.history?.at(-1)?.dry?.id === b.id;
}
