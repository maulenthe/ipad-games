// Banner texts under the HUD: warnings (always) and one-time context tips (STANDARDS §7).
// Pure: reads the state, never changes it. main.js tracks which tips the player has seen.
import { CONFIG } from './config.js';
import { t, low, int } from './i18n.js';
import { def, centerOf } from './sim/network.js';
import { findTarget } from './sim/combat.js';
import { towerStats, towerRange, tiersOf } from './sim/towers.js';
import { hasTech, techAllowed, towerAccess } from './sim/tech.js';
import { counterTip, counterShort } from './sim/stats.js';
import { learnBlock, learnStages } from './sim/learn.js';
import { chainAdvice, dryStep, deliveryStuck, ACT_NET } from './netplan.js';

// [tower, head (n towers), fallback step] – German source texts, English through t() (lang/en.js).
const DRY = [
  ['crossbow', (n) => (n === 1 ? t('Eine Armbrust hat keine Bolzen') : t('{n} Armbrüste haben keine Bolzen', { n })),
    t('Baue mehr Sägewerke und Bolzenwerkstätten.')],
  ['mortar', (n) => (n === 1 ? t('Ein Dampfmörser hat keine Granaten') : t('{n} Dampfmörser haben keine Granaten', { n })),
    t('Baue mehr Minen, Zechen, Schmelzen und Gießereien.')],
  ['tesla', (n) => (n === 1 ? t('Eine Tesla-Spule hat keine Spulen') : t('{n} Tesla-Spulen haben keine Spulen', { n })),
    t('Baue mehr Kupferminen und Wickeleien.')],
  ['flamer', (n) => (n === 1 ? t('Ein Flammenwerfer hat kein Brandöl') : t('{n} Flammenwerfer haben kein Brandöl', { n })),
    t('Baue mehr Ölpumpen und Raffinerien.')],
];
const dryHead = (d, n) => `⚠ ${d[1](n)}`;

// SL-041: deliveryStuck moved to netplan.js (one step for banner, warning and report); kept here for old imports.
export { deliveryStuck };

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
  return !!findTarget(state, c.x, c.y, towerRange(state, b, t), 'first', t.minRange, t.ground, t.air);
}

/**
 * Art 2026-11-30: the map shows a warning as one short line (bottom left), never over the path.
 * „2 Armbrüste ohne Bolzen“ – the full advice stands in the tower panel.
 */
export function shortDry(type, n, net = false) {
  const d = def(type);
  const name = n === 1 ? (CONFIG.dryWarning.one[type] ?? `Ein ${d.name}`) : `${n} ${CONFIG.breach.plural[type] ?? d.name}`;
  // The ammo is there, the network is slow: „Netz zu langsam: 2 Armbrüste leer“.
  if (net) return t('Netz zu langsam: {what} leer', { what: n === 1 ? `1 ${name.split(' ').slice(1).join(' ')}` : name });
  return t('{name} ohne {good}', { name, good: low(CONFIG.goods[d.tower.ammo].name) });
}

// QA 2026-12-01: second line of the warning on the map – what to build, at most 32 characters.
/**
 * Second line of the warning: the measured step of the ammo chain (QA 2026-12-02: same step as the wave report and
 * the wave preview, `chainAdvice` in netplan.js). „Baue mehr Fabriken für Bolzen“ stays only as the last fallback.
 */
export function actDry(type, state = null) {
  const chain = state ? chainAdvice(state, def(type).tower.ammo) : null;
  return chain?.act ?? t('Baue mehr Fabriken für {good}', { good: low(CONFIG.goods[def(type).tower.ammo].name) });
}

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
    // SL-041 (QA Eisenkessel W8): the banner names the same cause and step as the wave report (dryStep).
    const step = dryStep(state, front.type, front.towers ?? [], front.offline);
    const advice = step ? step.text : dry ? dry[2] : '';
    // QA 07.12. (Frostsee W15): a second row reaches every slipping enemy – no life is at stake, so yellow, not red.
    // „Flak leer – 9 Gegner an der ersten Reihe vorbei“; the second line keeps the step for the empty towers.
    if (front.held) {
      const k = front.towers?.length ?? 1;
      const name = k > 1 ? `${k}× ${def(front.type).name}` : def(front.type).name;
      const short = front.enemies === 1 ? t('{tower} leer – 1 Gegner an der ersten Reihe vorbei', { tower: name }) // POLISH (QA 10.12.): „1 enemy“
        : t('{tower} leer – {n} Gegner an der ersten Reihe vorbei', { tower: name, n: front.enemies });
      return { kind: 'caution', id: `held:${front.type}`, text: `${short}. ${t('Die zweite Reihe hält noch.')} ${advice}`.trim(),
        short, act: step?.act ?? actDry(front.type, state), focus: front.towers?.[0] ?? null };
    }
    const who = front.enemies === 1 ? t('Ein Gegner zieht') : t('{n} Gegner ziehen', { n: front.enemies });
    // QA 2026-12-01: the short line fits the banner whole („Front bricht: 4 durch“), the second line says what to build.
    return { kind: 'danger', id: `front:${front.type}`, text: `${t('⚠ Front bricht: {who} an leeren {plural} vorbei.', { who, plural })} ${advice}`.trim(),
      short: t('Front bricht: {n} durch', { n: front.enemies }), act: step?.act ?? actDry(front.type), focus: step?.maker ?? front.towers?.[0] ?? null };
  }
  for (const d of DRY) {
    const type = d[0];
    const ids = [];
    for (const b of state.buildings) if (b.type === type && dryMatters(state, b)) ids.push(b.id);
    const n = ids.length;
    if (!n) continue;
    const step = dryStep(state, type, ids);
    const head = dryHead(d, n);
    const net = step && step.kind !== 'chain' && step.kind !== 'steer'; // ★: the goods are short, not the way
    return { kind: 'warn', id: `dry:${type}${net ? ':net' : ''}`, text: `${head}. ${step ? step.text : d[2]}`,
      short: shortDry(type, n, net), act: step?.act ?? actDry(type), focus: step?.maker ?? ids[0] }; // ★: tap opens the works
  }
  return null;
}

/**
 * Spielgefühl 2026-12-01 (own play test, Kohlental Welle 8): the tip for a new enemy names what it does and a
 * counter this map offers (counterTip). Before, the Panzerkäfer asked for Dampfmörser on a map without them.
 */
export function newEnemyText(state, type, wave) {
  const e = CONFIG.enemies[type];
  return t('Neu in Welle {wave}: {name}. {hint} {counter}', { wave, name: e.name, hint: e.hint, counter: counterTip(state, type) });
}

/**
 * Clean-Pass 2026-12-03 (QA Messingküste W15): a new enemy type is told once – one line under its row in the
 * wave preview („Panzerung 4 · kostet 5 ♥ · baue „Durchschlag“ oder „Großkaliber““). No own tip card any more.
 */
export function enemyTraits(type) {
  const e = CONFIG.enemies[type];
  const T = CONFIG.preview.trait;
  const n = (text, v) => text.replace('{n}', String(v));
  const out = [];
  if (e.air) out.push(T.air);
  if (e.speed >= T.fastSpeed) out.push(T.fast);
  if (e.armor) out.push(n(T.armor, e.armor));
  if (e.shield) out.push(n(T.shield, e.shield));
  if (e.heal) out.push(T.heal);
  if (e.saboteur) out.push(T.cut); // SL-052
  if (e.sapper) out.push(T.jam); // SL-052 Sappeur
  if (e.jammer) out.push(T.slow); // SL-052 Störsender
  if (e.convoy) out.push(T.convoy); // Probe Tross
  if (e.leak > 1) out.push(n(T.leak, e.leak));
  return out;
}

/**
 * QA 2026-12-03 (Kohlental, tutorial step 7): the counter is advice – it stands only when the forecast shows a loss
 * and never in the tutorial (advise = false), so the preview never contradicts the step next to it.
 * Without advice and without traits the line says „Standardgegner“.
 */
/**
 * SL-042 (QA 2026-12-03): does the line of a new enemy type name its counter? Only with a forecast loss, never in the
 * tutorial, and not when the preview already names a proven fire step (fireFirst) – one advice, the same one.
 */
export function enemyAdvise(tutorial, loss, fire, locked = false, dry = false) {
  // Erstspieler-Pass 2026-12-03: locked = tower upgrades are not open yet (learning stage) – the counter of a new
  // enemy is an upgrade path („Kadenz“), so the line names no step the player cannot take.
  // QA 04.12. (Ausgeschöpft W8): dry = the forecast says the ammo runs short – a new tower would stand empty, so the
  // line names no tower; the supply line of the preview names the cause.
  return !tutorial && !!loss && !fire && !locked && !dry;
}

export function enemyLine(state, type, advise = true) {
  const parts = [...enemyTraits(type), ...(advise ? [counterShort(state, type)] : [])];
  return parts.length ? parts.join(' · ') : CONFIG.preview.trait.plain;
}

/**
 * Ernte 08.12. („Keine Welle ohne Wahl“): the line of a new or surging type in the preview – its danger in words first
 * (CONFIG.preview.danger), then its traits and, with advice, the counter. Types without a danger text keep enemyLine.
 */
export function threatLine(state, type, advise = true, surge = false) {
  const P = CONFIG.preview;
  const danger = P.dangerAir?.[type] ? airDanger(state, type) : (surge && P.surgeDanger[type]) || P.danger[type];
  if (!danger) return enemyLine(state, type, advise);
  // The danger already says „fliegt“ and „schnell“ in other words – the line keeps the numbers.
  // QA 07.12. (Frostsee W8: „baue Flak“ led into a defeat): the line names the danger only, never a build – the
  // answer is the player's choice (the forecast and its pop tell whether it works).
  const T = CONFIG.preview.trait;
  const traits = enemyTraits(type).filter((x) => x !== T.air && x !== T.fast);
  return [danger, ...traits].join(' · ');
}

/**
 * QA 07.12. (Frostsee W8): the towers of this map that hit an air type, as danger („nur Armbrust und Flak treffen
 * sie“). null for ground types, and when every tower of the map hits flyers (then nothing is special about them).
 */
export function airDanger(state, type) {
  const text = CONFIG.preview.dangerAir?.[type];
  if (!text || !CONFIG.enemies[type]?.air) return null;
  const have = Object.keys(CONFIG.buildings).filter((x) => CONFIG.buildings[x].tower && towerAccess(state, x) !== 'none');
  const hit = have.filter((x) => !CONFIG.buildings[x].tower.ground);
  if (!hit.length || hit.length === have.length) return null;
  const names = hit.map((x) => low(CONFIG.breach.plural[x] ?? CONFIG.buildings[x].short ?? CONFIG.buildings[x].name)); // POLISH 15.12.: „crossbows and flak“
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')}${t(' und ')}${names.at(-1)}` : names[0];
  return text.replace('{list}', list);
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

/** POLISH 1 (QA 04.12.): how forest looks on this map („die Felder mit verschneiten Kiefern“ in winter). */
export function forestLook(state) {
  const L = CONFIG.tips.forestLook;
  return L[CONFIG.maps[state.mapId]?.biome] ?? L.default;
}

/** guided: false, or 'towers' | 'supply' in the guided first match ('supply': the forecast says the ammo runs short). */
export function tipCandidates(state, tool = null, guided = false) {
  const out = [];
  const map = CONFIG.maps[state.mapId] ?? CONFIG.maps[CONFIG.defaultMap];
  const where = map.where;
  // Tips that name places exist once per map (Kohlental keeps its old ids).
  const local = (id) => (state.mapId === CONFIG.defaultMap ? id : `${id}:${state.mapId}`);
  if (map.branches?.length && state.wave <= 1 && state.phase === 'build') {
    out.push({ id: local('routes'), text: t('Hier kommen Gegner über {n} Pfade. Wo sich die Pfade vereinen, treffen deine Türme alle Gegner.', { n: map.branches.length + 1 }) });
  }
  const has = (type) => state.buildings.some((b) => b.type === type);
  const build = state.phase === 'build';
  // Erstspieler-Pass 2026-12-03: the guided first match names unused gold, once per build phase (id with the wave).
  const G = CONFIG.tutorial.guided;
  if (guided && build && !tool && state.wave >= G.spendFrom && state.gold >= G.spendGold) {
    // More crossbows would only spread short ammo thinner – then the tip sends the player to the preview (a build, or „rufe, wenn die Türme voll sind“).
    const text = guided === 'supply'
      ? t('Du hast {gold} Gold übrig. Deinen Türmen fehlt Munition: Tippe auf die Vorschau unten rechts, sie sagt, was hilft.', { gold: int(state.gold) })
      // Own play test: 11 plain crossbows lose wave 10 – once the upgrades are open the tip names them too.
      : learnBlock(state, 'upgrade') ? t('Du hast {gold} Gold übrig. Baue mehr Armbrüste am Pfad, denn jede Welle wird stärker.', { gold: int(state.gold) })
        : t('Du hast {gold} Gold übrig. Baue mehr Armbrüste, oder tippe auf einen Turm und baue ihn aus.', { gold: int(state.gold) });
    out.push({ id: `spend:${state.wave}`, text });
  }
  // Clean-Pass 2026-12-03 (QA): a new enemy type is no tip any more – its line stands in the wave preview (enemyLine).
  if (build && !tool) {
    // Clean-Pass 2026-12-03 (QA): a map whose learning card opens the lab already says this – no second tip.
    const labCard = learnStages(state).some((st) => st.opens.includes('lab'));
    if (state.wave >= 3 && state.wave <= 6 && !has('lab') && !labCard) {
      out.push({ id: 'lab', text: t('Baue ein Labor. Es macht aus Bolzen Forschungspunkte für stärkere Depots und Türme.') });
    }
    if (!hasTech(state, 'chainB') && techAllowed(state, 'chainB') && has('lab') && state.fp >= CONFIG.tech.nodes.chainB.cost) {
      out.push({ id: 'researchB', text: t('Erforsche „Kette B“. Dann baust du Dampfmörser gegen Panzerkäfer.') });
    }
    // SL-032: research brought along from earlier maps (campaign.startTech) gets no tip – only the
    // newest chain of the map does, once its learning stage is open.
    const brought = state.rules === 'campaign' ? CONFIG.maps[state.mapId]?.campaign?.startTech ?? [] : [];
    const tipFor = (chain, tower) => hasTech(state, chain) && !has(tower) && !learnBlock(state, tower)
      && (!brought.includes(chain) || brought[brought.length - 1] === chain);
    if (tipFor('chainB', 'mortar')) out.push({ id: local('chainB'), text: t('Kette B ist frei. {where}', { where: where.chainB }) });
    if (tipFor('chainD', 'tesla')) out.push({ id: local('chainD'), text: t('Kette D ist frei. {where}', { where: where.chainD }) });
    if (tipFor('chainC', 'flamer')) out.push({ id: local('chainC'), text: t('Kette C ist frei. {where}', { where: where.chainC }) });
    if (state.wave >= 4 && state.wave <= 9) {
      const towers = state.buildings.filter((b) => def(b.type).tower);
      if (towers.length && !towers.some((b) => tiersOf(b)[0] + tiersOf(b)[1] > 0)) {
        out.push({ id: 'upgrade', text: t('Tippe auf einen Turm und baue ihn aus. Jeder Turm hat 2 Ausbaulinien.') });
      }
    }
  }
  // SL-014: Wartungshalle – once researched, and on the first build (mode choice + iron).
  if (has('servicehall')) {
    const M = CONFIG.buildings.servicehall.service.modes;
    out.push({ id: 'service', text: t('Die Wartungshalle braucht Eisen. Tippe auf sie und wähle {rapid} (+{rate} % Feuerrate) oder {save} (−{ammo} % Munition).',
      { rapid: M.rapid.name, rate: Math.round((M.rapid.rate - 1) * 100), save: M.save.name, ammo: Math.round((1 - M.save.ammo) * 100) }) });
  } else if (build && !tool && hasTech(state, 'service')) {
    out.push({ id: 'serviceFree', text: t('Wartung ist frei. Baue eine Wartungshalle zwischen mehrere Türme, denn sie wirkt auf alle Türme im Umkreis.') });
  }
  // First steps (for players who skipped the tutorial).
  if (state.wave <= 2) {
    if (!has('sawmill')) out.push({ id: local('sawmill'), text: t('Baue ein Sägewerk auf Wald. Wald sind {look}: {where}.', { look: forestLook(state), where: where.forest }) });
    else if (!has('boltshop')) out.push({ id: 'boltshop', text: t('Baue eine Werkstatt (Bolzenwerkstatt). Sie macht aus 1 Holz 3 Bolzen.') });
    else if (!has('crossbow')) out.push({ id: 'crossbow', text: t('Baue Armbrüste am Pfad. Das Netz liefert ihnen die Bolzen.') });
    else if (build && state.wave < 2 && !tool) out.push({ id: 'call', text: t('Rufe die Welle früher, dann bekommst du Rufbonus. Deine Fabriken haben dann weniger Zeit für Bolzen.') });
  }
  return out;
}

/** Tips that wait while the forecast of the next wave costs lives (the preview gives the step then). */
export const LOSS_QUIET = ['upgrade'];

/**
 * POLISH (QA 17.12., Kohlental and Messingküste new match: „Tipp: Baue ein Sägewerk auf Wald“ beside „Kette + Armbrust ›“ –
 * two first steps at once): the first-step tips wait while the wave preview shows its button that pins the first tower.
 */
export const PIN_QUIET = ['sawmill', 'boltshop', 'crossbow', 'call'];

/**
 * The banner content: a warning, else the first unseen tip, else null.
 * opts: { tool, tipsOn, seen: { [id]: true }, quiet, front, loss } – quiet hides tips (tutorial running), front: see warning(),
 * loss: the forecast of the next wave costs lives, pin: the preview shows „Armbrust ›“ / „Kette + Armbrust ›“ (PIN_QUIET).
 */
export function bannerFor(state, { tool = null, tipsOn = true, seen = {}, quiet = false, front = null, loss = false, pin = false, guided = false } = {}) {
  const warn = warning(state, front);
  if (warn) return warn;
  if (!tipsOn || quiet) return null;
  // Clean-Pass 2026-12-03 (CEO, Eisenkessel W10): with a forecast loss the wave preview names the one step –
  // the general tip „Tippe auf einen Turm und baue ihn aus“ waits (LOSS_QUIET), so one advice stands, not two.
  const tip = tipCandidates(state, tool, guided).find((t) => !seen[t.id] && !(loss && LOSS_QUIET.includes(t.id))
    && !(pin && PIN_QUIET.includes(t.id.split(':')[0])));
  if (!tip) return null;
  return { kind: 'tip', id: tip.id, text: tip.id.startsWith('enemy:') ? tip.text : t('Tipp: {text}', { text: tip.text }) };
}

/**
 * UX-Pass U3 (one diagnosis, one place): what the map line shows of a banner model. Empty towers (kind 'warn') get no
 * line – their marks stand on the map, the wave preview names the cause. A breaking front costs lives now: it stays
 * with its state only („Front bricht: 4 durch“, no step). A held front (kind 'caution', QA 07.12.) keeps its step. Tips pass unchanged.
 */
export function mapAlert(model) {
  if (!model || model.kind === 'warn') return null;
  return model.kind === 'danger' ? { ...model, act: null } : model;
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
