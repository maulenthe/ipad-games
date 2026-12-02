// Banner texts under the HUD: warnings (always) and one-time context tips (STANDARDS §7).
// Pure: reads the state, never changes it. main.js tracks which tips the player has seen.
import { CONFIG } from './config.js';
import { def, centerOf } from './sim/network.js';
import { findTarget } from './sim/combat.js';
import { towerStats, signalFactor, tiersOf } from './sim/towers.js';
import { hasTech, techAllowed } from './sim/tech.js';
import { newEnemyTypes } from './sim/waves.js';
import { counterTip } from './sim/stats.js';
import { learnBlock } from './sim/learn.js';
import { chainAdvice } from './netplan.js';

const DRY = [
  ['crossbow', (n) => `⚠ ${n === 1 ? 'Eine Armbrust hat' : `${n} Armbrüste haben`} keine Bolzen. Baue mehr Sägewerke und Bolzenwerkstätten.`],
  ['mortar', (n) => `⚠ ${n === 1 ? 'Ein Dampfmörser hat' : `${n} Dampfmörser haben`} keine Granaten. Baue mehr Minen, Zechen, Schmelzen und Gießereien.`],
  ['tesla', (n) => `⚠ ${n === 1 ? 'Eine Tesla-Spule hat' : `${n} Tesla-Spulen haben`} keine Spulen. Baue mehr Kupferminen und Wickeleien.`],
  ['flamer', (n) => `⚠ ${n === 1 ? 'Ein Flammenwerfer hat' : `${n} Flammenwerfer haben`} kein Brandöl. Baue mehr Ölpumpen und Raffinerien.`],
];

/**
 * QA: is the ammo of a dry tower type made, but not delivered? True when the HQ holds a stock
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
 * QA 2026-12-01: does dry tower b really fire without ammo? Not in the first moment of a wave, when the
 * ammo is only on the way. True when an enemy is in its range (no ammo on the way), or the tower stands dry
 * for CONFIG.dryWarning.minDry s of this wave (slowDry s with ammo on the way). Dry time of the build phase
 * does not count.
 */
export function dryMatters(state, b) {
  if (b.status !== 'noAmmo') return false;
  const W = CONFIG.dryWarning;
  const t = towerStats(b);
  const dry = Math.min(b.dry ?? 0, state.waveTime ?? 0);
  if ((b.incoming?.[t.ammo] ?? 0) > 0) return dry >= W.slowDry;
  if (dry >= W.minDry) return true;
  const c = centerOf(b);
  return !!findTarget(state, c.x, c.y, t.range * signalFactor(state, b), 'first', t.minRange, t.ground);
}

/**
 * Art 2026-11-30: the map shows a warning as one short line (bottom left), never over the path.
 * „2 Armbrüste ohne Bolzen“ – the full advice stands in the tower panel.
 */
export function shortDry(type, n, net = false) {
  const d = def(type);
  const name = n === 1 ? (CONFIG.dryWarning.one[type] ?? `Ein ${d.name}`) : `${n} ${CONFIG.breach.plural[type] ?? d.name}`;
  // The ammo is there, the network is slow: „Netz zu langsam: 2 Armbrüste leer“.
  if (net) return `Netz zu langsam: ${n === 1 ? `1 ${name.split(' ').slice(1).join(' ')}` : name} leer`;
  return `${name} ohne ${CONFIG.goods[d.tower.ammo].name}`;
}

// QA 2026-12-01: second line of the warning on the map – what to build, at most 32 characters.
const ACT_NET = 'Baue ein Depot nahe den Türmen';
/**
 * Second line of the warning: the measured step of the ammo chain (QA 2026-12-02: same step as the wave report and
 * the wave preview, `chainAdvice` in netplan.js). „Baue mehr Fabriken für Bolzen“ stays only as the last fallback.
 */
export function actDry(type, state = null) {
  const chain = state ? chainAdvice(state, def(type).tower.ammo) : null;
  return chain?.act ?? `Baue mehr Fabriken für ${CONFIG.goods[def(type).tower.ammo].name}`;
}

/** QA 2026-12-01: full advice for dry towers of a type – the missing link or the short chain if measured. */
function dryAdvice(state, type, text, n) {
  const chain = chainAdvice(state, def(type).tower.ammo);
  return chain ? `${text(n).split('. ')[0]}. ${chain.text}` : text(n);
}

const OFF_NET = 'Diese Türme liegen außerhalb des Netzes. Baue ein Depot in ihrer Nähe.';
const SLOW_NET = 'Der Vorrat ist da, aber das Netz liefert zu langsam. Baue ein Depot nahe den Türmen oder baue ein Depot aus.';

/**
 * Warning for the map, or null. Warnings are not tips: they always show.
 * { kind, id, text (full advice for the tower panel), short (one line on the map), focus (id of a tower it means) }
 * front: the held result of frontBreak() (main.js) – then the banner says the front breaks (kind 'danger').
 */
export function warning(state, front = null) {
  if (state.phase !== 'wave') return null;
  if (front) {
    const plural = CONFIG.front.dative[front.type] ?? def(front.type).name;
    const dry = DRY.find(([t]) => t === front.type);
    const advice = front.offline ? OFF_NET : deliveryStuck(state, front.type) ? SLOW_NET : (dry ? dryAdvice(state, front.type, dry[1], 2).split('. ').slice(1).join('. ') : '');
    const who = front.enemies === 1 ? 'Ein Gegner zieht' : `${front.enemies} Gegner ziehen`;
    const net = front.offline || deliveryStuck(state, front.type);
    // QA 2026-12-01: the short line fits the banner whole („Front bricht: 4 durch“), the second line says what to build.
    return { kind: 'danger', id: `front:${front.type}`, text: `⚠ Front bricht: ${who} an leeren ${plural} vorbei. ${advice}`.trim(),
      short: `Front bricht: ${front.enemies} durch`, act: net ? ACT_NET : actDry(front.type, state), focus: front.towers?.[0] ?? null };
  }
  for (const [type, text] of DRY) {
    let n = 0;
    let focus = null;
    for (const b of state.buildings) if (b.type === type && dryMatters(state, b)) { n++; focus ??= b.id; }
    if (!n) continue;
    if (deliveryStuck(state, type)) {
      // Keep the first sentence (which towers are dry), replace the advice.
      const head = text(n).split('. ')[0];
      return { kind: 'warn', id: `dry:${type}:net`, text: `${head}. ${SLOW_NET}`, short: shortDry(type, n, true), act: ACT_NET, focus };
    }
    return { kind: 'warn', id: `dry:${type}`, text: dryAdvice(state, type, text, n), short: shortDry(type, n), act: actDry(type, state), focus };
  }
  return null;
}

/**
 * Spielgefühl 2026-12-01 (own play test, Kohlental Welle 8): the tip for a new enemy names what it does and a
 * counter this map offers (counterTip). Before, the Panzerkäfer asked for Dampfmörser on a map without them.
 */
export function newEnemyText(state, type, wave) {
  const e = CONFIG.enemies[type];
  return `Neu in Welle ${wave}: ${e.name}. ${e.hint} ${counterTip(state, type)}`;
}

/** All context tips that fit the moment, most important first: [{ id, text }]. */
/**
 * Art 2026-11-30: does warning w mean tower b? The tower panel shows a warning only for its own tower;
 * a warning about another tower stays a line on the map („Zeigen“ selects that tower).
 */
export function warnMeans(w, b, front = null) {
  if (!w || !b) return false;
  const [what, type] = String(w.id ?? '').split(':');
  if (what === 'front') return !!front?.towers?.includes(b.id);
  if (what === 'dry') return b.type === type && b.status === 'noAmmo';
  return false;
}

export function tipCandidates(state, tool = null) {
  const out = [];
  const map = CONFIG.maps[state.mapId] ?? CONFIG.maps[CONFIG.defaultMap];
  const where = map.where;
  // Tips that name places exist once per map (Kohlental keeps its old ids).
  const local = (id) => (state.mapId === CONFIG.defaultMap ? id : `${id}:${state.mapId}`);
  if (map.branches?.length && state.wave <= 1 && state.phase === 'build') {
    out.push({ id: local('routes'), text: `Hier kommen Gegner über ${map.branches.length + 1} Pfade. Wo sich die Pfade vereinen, treffen deine Türme alle Gegner.` });
  }
  const has = (type) => state.buildings.some((b) => b.type === type);
  const build = state.phase === 'build';
  if (build && state.wave > 0) {
    const next = state.wave + 1;
    const fresh = newEnemyTypes(next, state)[0];
    if (fresh) out.push({ id: `enemy:${fresh}`, text: newEnemyText(state, fresh, next) });
  }
  if (build && !tool) {
    if (state.wave >= 3 && state.wave <= 6 && !has('lab')) {
      out.push({ id: 'lab', text: 'Baue ein Labor. Es macht aus Bolzen Forschungspunkte für stärkere Depots und Türme.' });
    }
    if (!hasTech(state, 'chainB') && techAllowed(state, 'chainB') && has('lab') && state.fp >= CONFIG.tech.nodes.chainB.cost) {
      out.push({ id: 'researchB', text: 'Erforsche „Kette B“. Dann baust du Dampfmörser gegen Panzerkäfer.' });
    }
    // SL-032: research brought along from earlier maps (campaign.startTech) gets no tip – only the
    // newest chain of the map does, once its learning stage is open.
    const brought = state.rules === 'campaign' ? CONFIG.maps[state.mapId]?.campaign?.startTech ?? [] : [];
    const tipFor = (chain, tower) => hasTech(state, chain) && !has(tower) && !learnBlock(state, tower)
      && (!brought.includes(chain) || brought[brought.length - 1] === chain);
    if (tipFor('chainB', 'mortar')) out.push({ id: local('chainB'), text: `Kette B ist frei. ${where.chainB}` });
    if (tipFor('chainD', 'tesla')) out.push({ id: local('chainD'), text: `Kette D ist frei. ${where.chainD}` });
    if (tipFor('chainC', 'flamer')) out.push({ id: local('chainC'), text: `Kette C ist frei. ${where.chainC}` });
    if (state.wave >= 4 && state.wave <= 9) {
      const towers = state.buildings.filter((b) => def(b.type).tower);
      if (towers.length && !towers.some((b) => tiersOf(b)[0] + tiersOf(b)[1] > 0)) {
        out.push({ id: 'upgrade', text: 'Tippe auf einen Turm und baue ihn aus. Jeder Turm hat 2 Ausbaulinien.' });
      }
    }
  }
  // SL-014: Wartungshalle – once researched, and on the first build (mode choice + iron).
  if (has('servicehall')) {
    const M = CONFIG.buildings.servicehall.service.modes;
    out.push({ id: 'service', text: `Die Wartungshalle braucht Eisen. Tippe auf sie und wähle ${M.rapid.name} (+${Math.round((M.rapid.rate - 1) * 100)} % Feuerrate) oder ${M.save.name} (−${Math.round((1 - M.save.ammo) * 100)} % Munition).` });
  } else if (build && !tool && hasTech(state, 'service')) {
    out.push({ id: 'serviceFree', text: 'Wartung ist frei. Baue eine Wartungshalle zwischen mehrere Türme, denn sie wirkt auf alle Türme im Umkreis.' });
  }
  // First steps (for players who skipped the tutorial).
  if (state.wave <= 2) {
    if (!has('sawmill')) out.push({ id: local('sawmill'), text: `Baue ein Sägewerk auf Wald. Wald sind die dunkelgrünen Felder ${where.forest}.` });
    else if (!has('boltshop')) out.push({ id: 'boltshop', text: 'Baue eine Werkstatt (Bolzenwerkstatt). Sie macht aus 1 Holz 3 Bolzen.' });
    else if (!has('crossbow')) out.push({ id: 'crossbow', text: 'Baue Armbrüste am Pfad. Das Netz liefert ihnen die Bolzen.' });
    else if (build && state.wave < 2 && !tool) out.push({ id: 'call', text: 'Rufe die Welle früher, dann bekommst du Rufbonus. Deine Fabriken haben dann weniger Zeit für Bolzen.' });
  }
  return out;
}

/**
 * The banner content: a warning, else the first unseen tip, else null.
 * opts: { tool, tipsOn, seen: { [id]: true }, quiet, front } – quiet hides tips (tutorial running), front: see warning().
 */
export function bannerFor(state, { tool = null, tipsOn = true, seen = {}, quiet = false, front = null } = {}) {
  const warn = warning(state, front);
  if (warn) return warn;
  if (!tipsOn || quiet) return null;
  const tip = tipCandidates(state, tool).find((t) => !seen[t.id]);
  if (!tip) return null;
  return { kind: 'tip', id: tip.id, text: tip.id.startsWith('enemy:') ? tip.text : `Tipp: ${tip.text}` };
}

/**
 * QA 2026-11-30: the „−N ♥“ label at the gate. Sums the lives lost in a row (a: the alarm record
 * of main.js, never the game state) and shows them CONFIG.alarm.showSeconds after the last loss.
 * The wave end clears it: the wave report names the loss, the label must not cover the preview.
 * Returns true when lives were lost just now (main.js flashes the screen edge).
 */
export function trackLoss(a, lives, phase, now) {
  const hurt = lives < a.lives;
  if (hurt) {
    a.lost += a.lives - lives;
    a.until = now + CONFIG.alarm.showSeconds;
  }
  a.lives = lives;
  if (now > a.until || phase !== 'wave') a.lost = 0;
  return hurt;
}

/** The label fades out during the last CONFIG.alarm.fadeSeconds. */
export function lossFading(a, now) {
  return a.lost > 0 && a.until - now < CONFIG.alarm.fadeSeconds;
}
