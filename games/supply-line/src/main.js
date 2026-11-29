// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { CONFIG, GAME } from './config.js';
import { createState, step, isOver } from './sim/state.js';
import { applyAction, refundFor } from './sim/actions.js';
import { checkPlacement, buildingAt, kindOf, isUnlocked } from './sim/buildings.js';
import { getNetwork, def, depotStats } from './sim/network.js';
import { capOf, hqCap, checkResearch, checkDepotUpgrade, nextDepotStage, recipeTime, hasTech, ammoUse } from './sim/tech.js';
import { waveCount, earlyBonus, wavePreview } from './sim/waves.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, screenToWorld, worldToScreen, panBy, zoomAt } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, formatTime, fmt } from './ui.js';
import { applyTheme } from './theme.js';
import { createFlowSampler } from './flow.js';
import { towerStats, tiersOf, nextTier, checkTowerUpgrade, signalFactor } from './sim/towers.js';
import { depotLoadLevel } from './sim/logistics.js';

import { guideStep, matches, holdClock, newTip } from './tutorial.js';

applyTheme(document.documentElement);
const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
const loaded = saver.load();
let state = loaded ?? createState();
const meta = saver.loadMeta({ step: loaded ? CONFIG.tutorial.length : 0, tips: true, seen: [] });
function progress() {
  meta.step++;
  tool = null;
  saver.save(state);
  saver.saveMeta(meta);
}
function finishGuide() {
  meta.step = CONFIG.tutorial.length;
  saver.saveMeta(meta);
}

let speed = 1;
let speedBeforeModal = 1;

// UI-only state (not saved)
let tool = null; // building type being placed
let selectedId = null;
let validGrid = null;
let validKey = '';
let prevPhase = state.phase;
let endShown = false;
let netOverlay = false;
let devOn = false; // developer overlay (menu)
const perf = { simMs: 0, renderMs: 0, frameMs: 0, fps: 60, lastFrame: 0, lastText: 0 };
let crashed = false; // after an unexpected error: autosave paused until the player decides
const flow = createFlowSampler();

const T = CONFIG.world.tile;
const cam = createCamera({
  x: (CONFIG.camera.start.col + 0.5) * T,
  y: (CONFIG.camera.start.row + 0.5) * T,
  zoom: CONFIG.camera.startZoom,
  minZoom: CONFIG.camera.minZoom,
  maxZoom: CONFIG.camera.maxZoom,
  bounds: { minX: 0, minY: 0, maxX: state.world.cols * T, maxY: state.world.rows * T },
});

let boot = document.getElementById('boot');
const renderer = createRenderer(canvas);
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.resize(w, h);
  setViewport(cam, w, h);
}
window.addEventListener('resize', resize);
resize();

function dispatch(action) {
  const guide = guideStep(meta);
  if (guide && !matches(guide, action)) {
    ui.showToast(guide.text);
    return { ok: false };
  }
  const result = applyAction(state, action);
  if (result.ok && guide) progress();
  if (!result.ok && result.reason) ui.showToast(result.reason);
  return result;
}

function newGame() {
  ui.resetMessages();
  if (guideStep(meta)) { meta.step = 0; saver.saveMeta(meta); }
  state = createState();
  cam.x = (CONFIG.camera.start.col + 0.5) * T;
  cam.y = (CONFIG.camera.start.row + 0.5) * T;
  cam.zoom = CONFIG.camera.startZoom;
  netOverlay = false;
  flow.reset();
  tool = null;
  selectedId = null;
  endShown = false;
  prevPhase = state.phase;
  saver.save(state);
}

const ui = createUI(document.getElementById('ui'), {
  onSpeed(s) { speed = s; ui.setSpeed(speed); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; }
    ui.setSpeed(speed);
  },
  hasCheckpoint: () => saver.hasCheckpoint(),
  onMark: () => saver.markCheckpoint(state, meta.step),
  onRestore() {
    const point = saver.readCheckpoint();
    if (!point || !saver.save(point.state)) return false;
    meta.step = Number.isInteger(point.step) ? point.step : CONFIG.tutorial.length;
    saver.saveMeta(meta);
    ui.resetMessages();
    state = point.state;
    tool = null;
    selectedId = null;
    flow.reset();
    endShown = false;
    prevPhase = state.phase;
    return true;
  },
  onNewGame: newGame,
  onRestart() { meta.step = 0; newGame(); speed = 1; ui.setSpeed(speed); },
  onSkip: finishGuide,
  tipsEnabled: () => meta.tips,
  toggleTips() { meta.tips = !meta.tips; saver.saveMeta(meta); },
  getExportCode: () => saver.exportCode(state),
  onImport(code) {
    try { state = saver.importCode(code); finishGuide(); tool = null; selectedId = null; saver.save(state); flow.reset(); endShown = false; prevPhase = state.phase; return null; }
    catch (e) { return e.message || 'Code ungültig'; }
  },
  onTool(type) {
    if (guideStep(meta) && guideStep(meta).building !== type) { ui.showToast(guideStep(meta).text); return; }
    if (!isUnlocked(state, type)) {
      ui.showToast(`Erforsche zuerst „${CONFIG.tech.nodes[def(type).tech].name}“ (Knopf Forschung)`, 2600);
      return;
    }
    tool = tool === type ? null : type;
    selectedId = null;
  },
  onDeselect() { selectedId = null; },
  onDemolish(id) {
    const r = dispatch({ type: 'demolish', id });
    if (r.ok) { ui.showToast(`Abgerissen: +${fmt(r.refund)} Gold`); selectedId = null; }
  },
  onTarget(id, mode) { dispatch({ type: 'setTarget', id, mode }); },
  onPriority(id, high) {
    const r = dispatch({ type: 'setPriority', id, high });
    if (r.ok) ui.showToast(high ? 'Dieser Turm bekommt jetzt zuerst Nachschub' : 'Vorrang aufgehoben');
  },
  onToggleNet() { netOverlay = !netOverlay; },
  onToggleDev() { devOn = !devOn; if (!devOn) ui.setDev(null); },
  getTechModel: techModel,
  getReports: () => state.reports,
  onResearch(node) {
    const r = dispatch({ type: 'research', node });
    if (!r.ok) return r.reason;
    ui.showToast(`Erforscht: ${CONFIG.tech.nodes[node].name}`);
    return null;
  },
  onTowerUpgrade(id, path) {
    const r = dispatch({ type: 'upgradeTower', id, path });
    if (r.ok) ui.showToast(`Ausgebaut: ${r.name} (Stufe ${r.tier})`);
  },
  onUpgrade(id) {
    const r = dispatch({ type: 'upgradeDepot', id });
    if (r.ok) ui.showToast(`Auf Stufe ${ROMAN[r.level]} ausgebaut`);
  },
  onStartWave() {
    const r = dispatch({ type: 'startWave' });
    if (r.ok && r.bonus) ui.showToast(`Rufbonus: +${fmt(r.bonus)} Gold`);
  },
});
ui.setSpeed(speed);

function tileAt(x, y) {
  const w = screenToWorld(cam, x, y);
  return { col: Math.floor(w.x / T), row: Math.floor(w.y / T) };
}

function select(x, y) {
  const { col, row } = tileAt(x, y);
  const b = buildingAt(state, col, row);
  if (guideStep(meta)?.action === 'inspectHQ' && b?.type === 'hq') progress();
  selectedId = b && b.id !== selectedId ? b.id : null;
}

attachInput(canvas, {
  onTap(x, y) {
    if (tool) {
      const { col, row } = tileAt(x, y);
      const r = dispatch({ type: 'build', building: tool, col, row });
      if (r.ok && tool && state.gold < def(tool).cost) tool = null; // out of money -> leave build mode
      return;
    }
    select(x, y);
  },
  onLongPress(x, y) { if (!tool) select(x, y); },
  onPan: (dx, dy) => panBy(cam, dx, dy),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

// --- Derived view data -------------------------------------------------------

function updateValidGrid() {
  const key = tool ? `${tool}|${state.netRev}|${state.buildings.length}` : '';
  if (key === validKey) return;
  validKey = key;
  if (!tool) { validGrid = null; return; }
  const { cols, rows } = state.world;
  validGrid = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) validGrid[r * cols + c] = checkPlacement(state, tool, c, r).ok ? 1 : 0;
  }
}

const STATUS_TEXT = {
  tower: { ok: ['Feuerbereit', 'good'], lowAmmo: ['Munition knapp', 'warn'], noAmmo: ['Keine {ammo}. Prüfe den Nachschub!', 'bad'], offline: ['Außerhalb des Netzes', 'bad'] },
  producer: { working: ['Produziert', 'good'], outputFull: ['Lager voll – wartet auf Abholung', 'warn'], offline: ['Außerhalb des Netzes', 'bad'] },
  lab: { working: ['Forscht', 'good'], noInput: ['Wartet auf Nachschub (Türme haben Vorrang)', 'warn'], offline: ['Außerhalb des Netzes', 'bad'] },
  processor: { working: ['Produziert', 'good'], outputFull: ['Lager voll – wartet auf Abholung', 'warn'], noInput: ['Wartet auf {missing}', 'warn'], offline: ['Außerhalb des Netzes', 'bad'] },
};

function goodName(g) { return CONFIG.goods[g].name; }

/** Names of the recipe inputs a processor is short of, e.g. "Erz + Kohle". */
function missingInputs(b) {
  const r = def(b.type).recipe;
  return Object.keys(r.in).filter((g) => (b.input[g] ?? 0) < r.in[g]).map(goodName).join(' + ') || 'Nachschub';
}

/** Decimal number in German format with up to 2 decimals (3,2). */
function fmtNum(n) {
  return (+n.toFixed(2)).toLocaleString('de-DE');
}

/** Measured rate per minute; while the first seconds are measured, the nominal rate (≈). */
function rate(b, which, g, nominal) {
  const r = flow.perMinute(state, b, which, g);
  return r === null ? `≈ ${fmtNum(Math.round(nominal))}/min` : `${fmtNum(Math.round(r))}/min`;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV'];

function techModel() {
  const T = CONFIG.tech;
  return {
    fp: Math.floor(state.fp),
    branches: T.branches.map((br) => ({
      name: br.name,
      nodes: Object.entries(T.nodes).filter(([, n]) => n.branch === br.id).map(([id, n]) => {
        const c = checkResearch(state, id);
        let st = 'ok';
        if (hasTech(state, id)) st = 'done';
        else if (n.soon) st = 'soon';
        else if (!c.ok && n.requires.some((r) => !hasTech(state, r))) st = 'locked';
        else if (!c.ok) st = 'poor';
        return { id, name: n.name, desc: n.desc, cost: n.cost, state: st, reason: st === 'locked' ? `Erst: ${n.requires.map((r) => T.nodes[r].name).join(', ')}` : '' };
      }),
    })),
  };
}

function anyResearchable() {
  return Object.keys(CONFIG.tech.nodes).some((id) => checkResearch(state, id).ok);
}

function upgradeModel(b) {
  const next = nextDepotStage(b);
  if (!next) return null;
  const check = checkDepotUpgrade(state, b);
  const needsTech = !hasTech(state, next.tech);
  return {
    label: `Ausbau auf Stufe ${ROMAN[next.level]} (${next.cost} Gold)`,
    enabled: check.ok,
    note: needsTech
      ? `Erforsche zuerst „${CONFIG.tech.nodes[next.tech].name}“.`
      : `Danach: Netzradius ${next.radius} Felder, Durchsatz ${next.throughput} Güter/s`,
  };
}

/** Upgrade paths of a tower for the info panel (VISION §6). */
function pathModel(b) {
  const d = def(b.type);
  if (!d.paths) return null;
  const ups = tiersOf(b);
  const U = CONFIG.upgrades;
  return d.paths.map((p, i) => {
    const level = ups[i];
    const otherHigh = ups[1 - i] > U.otherMax;
    const cap = otherHigh ? U.otherMax : U.maxTier;
    const next = nextTier(b, i);
    if (!next) return { name: p.name, level, cap, next: null, state: 'max', note: 'Höchste Stufe erreicht' };
    if (next.tier > cap) return { name: p.name, level, cap, next: null, state: 'other', note: 'Gesperrt: Nur eine Ausbaulinie darf auf Stufe 3.' };
    const check = checkTowerUpgrade(state, b, i);
    const st = check.ok ? 'ok' : check.rule;
    const note = st === 'tech' ? `${next.desc} Erforsche zuerst „${CONFIG.tech.nodes[U.tier3Tech].name}“.` : '';
    return { name: p.name, level, cap, next: { name: next.name, cost: next.cost, desc: next.desc }, state: st, note };
  });
}

// HQ store lines: [good, good, research needed].
const HQ_PAIRS = [['wood', 'bolts', null], ['ore', 'coal', 'chainB'], ['iron', 'grenades', 'chainB'], ['oil', 'fireoil', 'chainC'], ['copper', 'coils', 'chainD']];

const LOAD_TEXT = { ok: ['frei', 'good'], busy: ['gut ausgelastet', 'warn'], full: ['stark ausgelastet', 'warn'] };

function infoModel() {
  if (selectedId === null) return null;
  const b = state.buildings.find((x) => x.id === selectedId);
  if (!b) { selectedId = null; return null; }
  const d = def(b.type);
  const kind = kindOf(b.type);
  const online = getNetwork(state).online(b);
  let status = ['', 'good'];
  const lines = [];
  let tower = null;
  let upgrade = null;
  let paths = null;
  const loadLine = () => {
    const lvl = depotLoadLevel(b);
    lines.push(['Auslastung', `${Math.round(Math.min(1, b.load) * 100)} % · ${LOAD_TEXT[lvl][0]}`]);
  };
  if (kind === 'hq') {
    loadLine();
    status = b.blocked > 0 ? ['Engpass · Lieferung wartet', 'bad'] : ['Lager und Mitte des Netzes', 'good'];
    // Goods in pairs per chain (only chains the player has), so the panel stays short.
    lines.push(['Lager je Gut', `max. ${fmt(hqCap(state))}`]);
    for (const [a, z, tech] of HQ_PAIRS) {
      if (tech && !hasTech(state, tech)) continue;
      lines.push([`${goodName(a)} · ${goodName(z)}`, `${fmt(b.store[a] ?? 0)} · ${fmt(b.store[z] ?? 0)}`]);
    }
    lines.push(['Feld', (b.col + 1) + ' / ' + (b.row + 1)]);
    lines.push(['Stufe', ROMAN[b.level ?? 1]], ['Netzradius', `${depotStats(b).radius} Felder`], ['Durchsatz', `${depotStats(b).throughput} Güter/s`]);
    upgrade = upgradeModel(b);
  } else if (kind === 'support') {
    status = online ? ['Sendet', 'good'] : ['Außerhalb des Netzes', 'bad'];
    const n = state.buildings.filter((t) => def(t.type).tower && signalFactor(state, t) > 1).length;
    lines.push(['Wirkung', `+${Math.round(d.support.rangeBonus * 100)} % Reichweite`], ['Umkreis', `${d.support.radius} Felder`], ['Verstärkte Türme', String(n)]);
  } else if (kind === 'depot') {
    if (!online) status = ['Nicht mit dem Netz verbunden', 'bad'];
    else {
      loadLine();
      status = b.blocked > 0 ? ['Engpass · Lieferung wartet', 'bad'] : ['Verbunden', 'good'];
    }
    lines.push(['Feld', (b.col + 1) + ' / ' + (b.row + 1)]);
    lines.push(['Stufe', ROMAN[b.level ?? 1]], ['Netzradius', `${depotStats(b).radius} Felder`], ['Durchsatz', `${depotStats(b).throughput} Güter/s`]);
    upgrade = upgradeModel(b);
  } else if (kind === 'lab') {
    status = STATUS_TEXT.lab[b.status] ?? ['', 'good'];
    // One line per good: stock in the input and research points per unit (best first).
    for (const g of Object.keys(d.lab.fp)) {
      lines.push([goodName(g), `${b.input[g] ?? 0} / ${capOf(state, b, g)} · ${d.lab.fp[g]} FP je Stück`]);
    }
    const cycle = recipeTime(state, b);
    lines.push(['Forschung', rate(b, 'made', 'fp', 60 / cycle).replace('/min', ' FP/min')]);
    lines.push(['Takt', `1 Gut pro ${fmtNum(cycle)} s`]);
  } else {
    status = STATUS_TEXT[kind]?.[b.status] ?? ['', 'good'];
    if (kind === 'tower') status = [status[0].replace('{ammo}', goodName(d.tower.ammo)), status[1]];
    if (b.status === 'noInput' && kind === 'processor') status = [status[0].replace('{missing}', missingInputs(b)), status[1]];
    if (kind === 'tower') {
      const t = towerStats(b);
      const one = CONFIG.goods[t.ammo].one;
      lines.push(['Munition', `${b.input[t.ammo]} / ${capOf(state, b, t.ammo)} ${goodName(t.ammo)}`]);
      const perShot = ammoUse(state, t.ammoPerShot);
      lines.push(['Verbrauch', `${fmtNum(perShot)}/Schuss · ${rate(b, 'used', t.ammo, (60 / t.interval) * perShot)}`]);
      if (t.cone) lines.push(['Schaden', `${fmtNum(t.damage)} pro Stoß`], ['Brand', `${fmtNum(t.burnDps)} / s für ${fmtNum(t.burnTime)} s`]);
      else if (t.chain) lines.push(['Schaden', `${fmtNum(t.damage)} pro Blitz · ${t.chain} Sprünge`], ['Schild', `${t.shieldMul}× Schaden am Schild`]);
      else lines.push(['Schaden', `${fmtNum(t.damage)} pro ${t.ammoPerShot > 1 ? `${t.ammoPerShot} ${goodName(t.ammo)}` : one}`]);
      lines.push(['Feuerrate', `${Math.round(60 / t.interval)} Schuss / min`]);
      if (t.pierce || t.multi > 1) lines.push(['Extra', [t.pierce ? `Durchschlag ${t.pierce}` : '', t.multi > 1 ? `${t.multi} Ziele pro Schuss` : ''].filter(Boolean).join(' · ')]);
      if (t.splash) lines.push(['Trefferfläche', `${fmtNum(t.splash)} Felder Radius`]);
      const sig = signalFactor(state, b);
      const reach = t.range * sig;
      lines.push(['Reichweite', `${t.minRange ? `${fmtNum(t.minRange)} bis ` : ''}${fmtNum(reach)} Felder${sig > 1 ? ' (Signal)' : ''}`]);
      tower = { target: b.target, prio: b.prio };
      paths = pathModel(b);
    } else {
      const r = d.recipe;
      for (const g in d.inCap ?? {}) {
        lines.push([`Eingang ${goodName(g)}`, `${b.input[g]} / ${d.inCap[g]}`]);
        lines.push([`Verbrauch ${goodName(g)}`, rate(b, 'used', g, (r.in[g] * 60) / recipeTime(state, b))]);
      }
      for (const g in b.output) {
        lines.push([`Lager ${goodName(g)}`, `${b.output[g]} / ${d.outCap}`]);
        lines.push([`Ausstoß ${goodName(g)}`, rate(b, 'made', g, (r.out[g] * 60) / recipeTime(state, b))]);
      }
      const ins = Object.entries(r.in).map(([g, n]) => `${n} ${goodName(g)}`).join(' + ');
      const outs = Object.entries(r.out).map(([g, n]) => `${n} ${goodName(g)}`).join(' + ');
      lines.push(['Rezept', `${ins ? `${ins} → ` : ''}${outs} / ${fmtNum(recipeTime(state, b))} s`]);
    }
  }
  return {
    id: b.id, type: b.type, name: d.name, status: status[0], statusClass: status[1], lines, tower, upgrade, paths,
    refund: d.fixed ? null : refundFor(b),
  };
}

function ammoWarning() {
  if (state.phase === 'wave') {
    const dry = (type) => state.buildings.filter((b) => b.type === type && b.status === 'noAmmo').length;
    const xb = dry('crossbow');
    if (xb) return `⚠ ${xb === 1 ? 'Eine Armbrust hat' : `${xb} Armbrüste haben`} keine Bolzen.`;
    const mo = dry('mortar');
    if (mo) return `⚠ ${mo === 1 ? 'Ein Dampfmörser hat' : `${mo} Dampfmörser haben`} keine Granaten.`;
    const te = dry('tesla');
    if (te) return `⚠ ${te === 1 ? 'Eine Tesla-Spule hat' : `${te} Tesla-Spulen haben`} keine Spulen.`;
    const fl = dry('flamer');
    if (fl) return `⚠ ${fl === 1 ? 'Ein Flammenwerfer hat' : `${fl} Flammenwerfer haben`} kein Brandöl.`;
  }
  return null;
}

function hintText() {
  const has = (type) => state.buildings.some((b) => b.type === type);
  if (state.phase === 'build') {
    const next = state.wave + 1;
    const seen = new Set();
    for (let n = 1; n < next; n++) for (const p of wavePreview(n)) seen.add(p.type);
    const fresh = wavePreview(next).find((p) => !seen.has(p.type));
    if (fresh && state.wave > 0) return `Neu in Welle ${next}: ${CONFIG.enemies[fresh.type].name}. ${CONFIG.enemies[fresh.type].hint}`;
  }
  if (state.phase === 'build' && state.wave >= 3 && state.wave <= 6 && !has('lab') && !tool) {
    return 'Tipp: Baue ein Labor. Es macht aus Bolzen Forschungspunkte für stärkere Depots und Türme.';
  }
  if (state.phase === 'build' && !tool) {
    if (!hasTech(state, 'chainB') && has('lab') && state.fp >= CONFIG.tech.nodes.chainB.cost) {
      return 'Tipp: Erforsche „Kette B“. Dann baust du Dampfmörser gegen Panzerkäfer.';
    }
    if (hasTech(state, 'chainB') && !has('mortar')) {
      return 'Tipp: Kette B ist frei. Baue Depots bis zu Erz und Kohle in der Kartenmitte.';
    }
    if (hasTech(state, 'chainD') && !has('tesla')) {
      return 'Tipp: Kette D ist frei. Die Kupferader liegt links unten. Die Wickelei braucht auch Kohle.';
    }
    if (hasTech(state, 'chainC') && !has('flamer')) {
      return 'Tipp: Kette C ist frei. Die Ölquelle liegt am rechten Kartenrand. Baue Depots bis dorthin.';
    }
  }
  if (state.phase === 'build' && !tool && state.wave >= 4 && state.wave <= 9) {
    const towers = state.buildings.filter((b) => def(b.type).tower);
    if (towers.length && !towers.some((b) => tiersOf(b)[0] + tiersOf(b)[1] > 0)) {
      return 'Tipp: Tippe auf einen Turm und baue ihn aus. Jeder Turm hat 2 Ausbaulinien.';
    }
  }
  if (state.wave > 2) return null;
  if (!has('sawmill')) return 'Tipp: Baue ein Sägewerk auf Wald. Wald sind die dunkelgrünen Felder rechts vom HQ.';
  if (!has('boltshop')) return 'Tipp: Baue eine Bolzenwerkstatt. Sie macht aus 1 Holz 3 Bolzen.';
  if (!has('crossbow')) return 'Tipp: Baue Armbrüste am Pfad. Das Netz liefert ihnen die Bolzen.';
  if (state.phase === 'build' && state.wave < 2 && !tool) return 'Tipp: Rufe die Welle früher, dann bekommst du Rufbonus. Deine Fabriken haben dann weniger Zeit für Bolzen.';
  return null;
}

let unlockedCache = null;
let unlockedKey = '';
function unlockedSet() {
  const key = Object.keys(state.tech).join();
  if (key !== unlockedKey || !unlockedCache) {
    unlockedKey = key;
    unlockedCache = new Set(Object.keys(CONFIG.buildings).filter((t) => !def(t).fixed && isUnlocked(state, t)));
  }
  return unlockedCache;
}

function updateUI() {
  flow.sample(state);
  ui.setNetOverlay(netOverlay);
  ui.setFp(Math.floor(state.fp), anyResearchable());
  ui.setResources([
    ['gold', '', state.gold],
    ['lives', '', state.lives],
    ['wave', 'Welle', `${state.wave}/${waveCount()}`],
    ['fp', '', `${Math.floor(state.fp)} FP`],
  ]);
  ui.setTool(tool, state.gold, unlockedSet());
  ui.setInfo(infoModel());
  const boss = state.enemies.find((e) => e.hp > 0 && CONFIG.enemies[e.type].boss);
  ui.setBoss(boss ? CONFIG.enemies[boss.type].name : null, boss ? boss.hp / boss.maxHp : 0);
  const guide = guideStep(meta);
  const hq = state.buildings[0];
  let point = null;
  if (guide?.action === 'inspectHQ') point = worldToScreen(cam, (hq.col + 1) * T, (hq.row + 1) * T);
  if (guide?.building && tool === guide.building) point = worldToScreen(cam, (guide.col + 0.5) * T, (guide.row + 0.5) * T);
  ui.setGuide(guide, meta.step, point, state.phase);
  const warning = !boss && !guide && ammoWarning();
  ui.setHint(warning || null);
  if (!boss && !guide && !warning && meta.tips && !ui.isModalOpen() && !ui.toastVisible()) {
    const tip = hintText();
    if (newTip(meta, tip)) { ui.showToast(tip, 6500); saver.saveMeta(meta); }
  }

  if (state.phase === 'build') {
    const bonus = earlyBonus(state);
    ui.setWave(`Welle ${state.wave + 1} rufen`, `+${fmt(bonus)} Gold · sonst in ${formatTime(state.countdown)}`, true, state.countdown < 10);
    ui.setPreview(`Welle ${state.wave + 1}`, wavePreview(state.wave + 1));
  } else if (state.phase === 'wave') {
    const left = state.enemies.filter((e) => e.hp > 0).length + state.spawnQueue.length;
    ui.setWave(`Welle ${state.wave} läuft`, `${left} Gegner übrig`, false, false);
    ui.setPreview(null, null);
  } else {
    ui.setWave(state.phase === 'won' ? 'Sieg' : 'Niederlage', '', false, false);
    ui.setPreview(null, null);
  }

  if (state.phase !== prevPhase) {
    if (state.phase === 'wave') {
      const names = wavePreview(state.wave).map((p) => CONFIG.enemies[p.type].name).join(' · ');
      ui.showBanner(`Welle ${state.wave}`, names, CONFIG.anim.bannerSeconds * 1000);
    }
    if (state.phase === 'build' && prevPhase === 'wave') ui.showToast(`Welle ${state.wave} geschafft · +${state.lastBonus} Gold`, 2600);
    prevPhase = state.phase;
  }
  if (isOver(state) && !endShown && !ui.isModalOpen()) {
    endShown = true;
    saver.save(state);
    ui.openEnd(state.phase === 'won', [
      ['Wellen', `${state.wave} / ${waveCount()}`],
      ['Besiegte Gegner', fmt(state.stats.kills)],
      ['Durchgelassen', String(state.stats.leaked)],
      ['Versandte Güter', fmt(state.stats.delivered)],
      ['Schüsse', fmt(state.stats.shots)],
      ['Leben übrig', fmt(state.lives)],
      ['Rufbonus', `${fmt(state.stats.earlyGold ?? 0)} Gold`],
      ['Spielzeit', formatTime(state.time)],
    ]);
  }
}

const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => speed,
  update: (dt) => {
    const t0 = devOn ? performance.now() : 0;
    if (!holdClock(meta, state, dt)) step(state, dt);
    if (devOn) perf.simMs += performance.now() - t0;
  },
  onError: (e) => handleCrash(e),
  render: () => {
    const t0 = performance.now();
    if (devOn) devFrame(t0);
    updateValidGrid();
    updateUI();
    renderer.draw(state, cam, { valid: validGrid, showNet: !!tool || netOverlay, selectedId, time: state.time, now: performance.now() / 1000 });
    if (boot) { boot.remove(); boot = null; }
    if (devOn) perf.renderMs = perf.renderMs * 0.9 + (performance.now() - t0) * 0.1;
  },
});
loop.start();

/** Developer overlay: smoothed FPS / frame time, simulation and render cost, entity counts. */
function devFrame(now) {
  if (perf.lastFrame) {
    const ms = now - perf.lastFrame;
    perf.frameMs = perf.frameMs * 0.9 + ms * 0.1;
    perf.fps = 1000 / Math.max(1, perf.frameMs);
  }
  perf.lastFrame = now;
  const sim = perf.simMs;
  perf.simMs = 0;
  perf.simAvg = (perf.simAvg ?? 0) * 0.9 + sim * 0.1;
  if (now - perf.lastText < 500) return;
  perf.lastText = now;
  const f = (n) => n.toFixed(1).replace('.', ',');
  ui.setDev(`FPS ${Math.round(perf.fps)} · Frame ${f(perf.frameMs)} ms\nSimulation ${f(perf.simAvg)} ms · Zeichnen ${f(perf.renderMs)} ms\n`
    + `Gegner ${state.enemies.length} · Lieferungen ${state.carriers.length} · Effekte ${state.fx.length}\n`
    + `Granaten ${state.shells.length} · Minen ${state.mines.length} · Pfützen ${state.puddles.length} · Gebäude ${state.buildings.length}`);
}

// Autosave (with backup slot) + save and pause when the app goes to the background (iPad).
function autosave() {
  if (!crashed) saver.save(state);
}
setInterval(autosave, CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  autosave();
  if (speed !== 0 && !ui.isModalOpen()) { speed = 0; ui.setSpeed(speed); ui.showToast('Pausiert – tippe auf 1×, um weiterzuspielen', 3500); }
});

// --- Global error handling (STANDARDS §2) -----------------------------------------
function handleCrash(err) {
  console.warn('Unerwarteter Fehler', err);
  if (crashed) return;
  crashed = true;
  speed = 0;
  ui.setSpeed(speed);
  ui.openError(
    () => { crashed = false; speed = 1; ui.setSpeed(speed); },
    () => {
      crashed = false;
      const saved = saver.load();
      if (saved) { state = saved; flow.reset(); endShown = false; prevPhase = state.phase; selectedId = null; tool = null; ui.showToast('Letzter Stand geladen'); }
      else ui.showToast('Kein gespeicherter Stand gefunden');
      speed = 1;
      ui.setSpeed(speed);
    },
  );
}
window.addEventListener('error', (e) => handleCrash(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => handleCrash(e.reason));

// Debug/smoke hook (used by scripts/smoke.mjs). Keep side-effect free for players.
window.__game = { get state() { return state; }, dispatch, cam };
// Scripted smoke run: a small working defence, then fast-forward into wave 1.
window.__smoke = () => {
  if (state.buildings.length === 1 && state.wave === 0) {
    finishGuide();
    for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6]]) {
      dispatch({ type: 'build', building, col, row });
    }
    dispatch({ type: 'startWave' });
    const dt = 1 / CONFIG.sim.tickRate;
    for (let i = 0; i < 22 * CONFIG.sim.tickRate; i++) step(state, dt);
    selectedId = state.buildings.find((b) => b.type === 'crossbow')?.id ?? null;
  }
};
