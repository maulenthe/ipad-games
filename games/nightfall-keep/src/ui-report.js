// Morning report: income, keep, walls, damaged buildings, and the keep's last nights as bars.
import { CONFIG } from './config.js';
import { damageLabel } from './sim/night-report.js';

function castleHistoryChart({ el, fmt }, history) {
  if (!history?.length) return null;
  const bars = history.map(({ night, hp, maxHp }) => {
    const damage = Math.ceil(maxHp - hp);
    return el('li', { 'aria-label': `Nacht ${night}, ${fmt(Math.ceil(hp))} von ${fmt(maxHp)} Burg-LP` },
      el('span', { class: damage ? 'history-damage' : 'history-intact', 'aria-hidden': 'true' }, damage ? '−' + fmt(damage) : '✓'),
      el('span', { class: 'history-track', 'aria-hidden': 'true' },
        el('span', { style: `height:${100 * hp / maxHp}%` })),
      el('span', { 'aria-hidden': 'true' }, fmt(night)));
  });
  return el('section', { class: 'report-history' },
    el('h3', {}, 'Burg-LP der letzten Nächte'),
    el('ol', { 'aria-label': 'Nächte und Burg-LP vor Reparatur' }, ...bars));
}

function reportIncome({ el, fmt }, report) {
  if (!report.income) return null;
  const names = { keep: 'Burg', houses: 'Häuser', workplaces: 'Weitere Gebäude', council: 'Kronrat' };
  const sources = Object.entries(report.incomeSources ?? {}).filter(([, amount]) => amount > 0);
  return el('section', { class: 'report-income', 'aria-label': 'Einkommen am Morgen' },
    el('strong', {}, '🪙 ' + fmt(report.income) + ' Gold erhalten' + (report.plunder ? ' · −' + fmt(report.plunder.gold) + ' geplündert' : '')),
    ...(sources.length ? [
      el('div', { class: 'report-income-bar', 'aria-hidden': 'true' }, ...sources.map(([source, amount]) =>
        el('span', { class: 'income-' + source, style: 'flex-grow:' + amount }))),
      el('ul', { class: 'report-income-key' }, ...sources.map(([source, amount]) =>
        el('li', {}, el('span', { class: 'income-' + source, 'aria-hidden': 'true' }),
          names[source] + ' +' + fmt(amount)))),
    ] : []));
}

function reportDamage(ui, report, state) {
  const { el, fmt, closeModal, onShowSlot } = ui;
  const buildings = report.damagedBuildings;
  if (!buildings?.length) {
    return el('p', {}, report.strongest ? 'Meiste Schäden aus ' + report.strongest + ' · ' + fmt(report.damage) + ' LP'
      : report.seconds === undefined ? 'Die frühere Bilanz enthält Einkommen und Ruinen.'
        : report.troopsLost ? 'Burg und Gebäude blieben unbeschädigt.' : 'Keine Verluste.');
  }
  const rows = buildings.map((row) => {
    const parts = [el('span', {}, CONFIG.buildings[row.type].icon + ' ' + damageLabel(row)),
      el('b', {}, row.ruined ? 'Zerstört' : '−' + fmt(Math.ceil(row.damage)) + ' LP')];
    // By day a tap closes the report and shows the building on the map.
    const shown = state?.phase === 'day' && state.slots[row.slot]?.building?.type === row.type;
    return el('li', {}, ...(shown
      ? [el('button', { class: 'report-row', onclick: () => { closeModal(); onShowSlot(row.slot); } }, ...parts)]
      : parts));
  });
  const extra = rows.slice(2);
  return el('section', { class: 'report-damage' },
    el('h3', {}, report.buildingHitsPartial ? 'Gebäudeschäden seit dem Laden' : 'Gebäudeschäden'),
    el('ul', {}, ...rows.slice(0, 2)),
    ...(extra.length ? [el('details', {},
      el('summary', {}, `+ ${fmt(extra.length)} weitere Gebäudeschäden`),
      el('ul', {}, ...extra))] : []));
}

const LOOTED = { house: ['Haus', 'Häuser'], farm: ['Hof', 'Höfe'], mine: ['Mine', 'Minen'] };

/** "2 Häuser", "1 Hof", "3 Gebäude" (mixed kinds). */
function lootedWhat(fmt, { buildings, type }) {
  const [one, many] = LOOTED[type] ?? ['Gebäude', 'Gebäude'];
  return fmt(buildings) + ' ' + (buildings === 1 ? one : many);
}

/** QA 09.12.: what the vanguard did on its road (the first attack over a road, NK-097), and the full force tomorrow – with a tap to that road. */
function vanguardLine({ el, fmt, closeModal, onSecureRoad }, v, state, report) {
  // QA 10.12.: about the vanguard only – the keep may still lose HP to the main attack on another road.
  const hits = [v.keep ? 'traf die Burg: −' + fmt(v.keep) + ' LP' : 'erreichte die Burg nicht', ...(v.buildings ? ['Gebäude −' + fmt(v.buildings) + ' LP'] : []),
    ...(v.fled ? ['zog bei halber Burg ab'] : [])];
  const loot = report.plunder;
  return el('section', { class: 'report-vanguard' },
    el('b', {}, '⚔ Vorhut über ' + v.name + ': ' + fmt(v.enemies) + ' Gegner · ' + hits.join(' · ')),
    // QA 10.12.: the vanguard plunders houses, farms and mines near its road.
    ...(loot ? [el('p', { class: 'report-loot' }, '💰 Die Vorhut plünderte ' + lootedWhat(fmt, loot) + ': −' + fmt(loot.taken ?? loot.gold) + ' Gold'
      + (loot.recovered ? ' · ' + fmt(loot.recovered) + ' Gold zurückgeholt (Plünderer gefallen)' : ''))] : []),
    el('p', {}, v.tomorrow ? 'Morgen kommt die volle Stärke: ' + fmt(v.tomorrow) + ' Gegner. Sichere ' + v.name + ' mit Mauer und Turm.'
      : 'Morgen bleibt ' + v.name + ' ruhig. Danach kommt hier die volle Stärke.'),
    ...(state?.phase === 'day' ? [el('button', { class: 'btn wide', onclick: () => { closeModal(); onSecureRoad(v.pathId); } }, v.name + ' zeigen ›')] : []));
}

/** The morning (or night) report as a dialog panel. `ui` = { el, fmt, menuButton, closeModal, onShowSlot, onSecureRoad, onShowTrail }. */
export function nightReportPanel(ui, report, { advice = '', back = null, state = null } = {}) {
  const { el, fmt, menuButton, closeModal } = ui;
  const rows = [
    ['Besiegte Gegner', report.kills],
    ['Verlorene Gebäude', report.buildingsLost],
    ['Verlorene Truppen', report.troopsLost],
    ['Ruinen im Dorf', report.ruins],
    ['Um deine Mauern herumgelaufen', report.walkedAround],
    ['🏹 Pfeile der Wachen (Festung)', report.guardShots],
    ['Feuerfallen ausgelöst', report.trapTriggers],
    ['Treffer durch Feuerfallen', report.trapHits],
    ['Durch Feuerfallen besiegt', report.trapKills],
  ].filter(([, value]) => value > 0);
  const walls = (report.wallsHeld ?? 0) + (report.wallsLost ?? 0);
  const castleIntact = report.castleDamage === 0;
  const castleLoss = report.castleDamage ? ' · −' + fmt(report.castleDamage) + ' LP' : '';
  const castlePoints = fmt(Math.ceil(report.castleHp)) + ' / ' + fmt(report.castleMaxHp);
  const income = reportIncome(ui, report);
  const history = castleHistoryChart(ui, state?.castleHistory);
  const title = (report.castleHp === 0 ? 'Nachtbilanz · Nacht ' : 'Morgenbilanz · Nacht ') + report.night;
  const body = el('div', { class: 'report-body' },
    ...(report.vanguard ? [vanguardLine(ui, report.vanguard, state, report)] : []),
    ...(income ? [income] : []),
    ...(report.castleMaxHp ? [el('div', { class: 'report-castle' },
      castleIntact ? el('b', { class: 'report-safe' }, '✓ Burg unversehrt · ' + castlePoints + ' LP')
        : el('b', {}, '🏰 ' + castlePoints + ' Burg-LP vor Reparatur' + castleLoss),
      el('meter', { min: 0, max: report.castleMaxHp, value: report.castleHp, 'aria-label': 'Burg-LP vor Reparatur' }))] : []),
    ...(history ? [history] : []),
    ...(walls ? [el('div', { class: 'report-castle' },
      el('b', {}, '🛡 ' + fmt(report.wallsHeld) + ' / ' + fmt(walls) + ' Straßensperren intakt'),
      el('meter', { class: 'report-walls', min: 0, max: walls, value: report.wallsHeld,
        'aria-label': 'Intakte Straßensperren am Ende der Nacht' }))] : []),
    ...(rows.length ? [el('dl', { class: 'night-report' },
      ...rows.flatMap(([label, value]) => [el('dt', {}, label), el('dd', {}, fmt(value))]))] : []),
    reportDamage(ui, report, state),
    ...(report.rebuilt?.count ? [el('p', { class: 'report-safe' }, '🔨 Die Bauhütte hat ' + (report.rebuilt.count === 1 ? 'eine Ruine' : fmt(report.rebuilt.count) + ' Ruinen')
      + ' wieder aufgebaut · ' + fmt(report.rebuilt.gold) + ' Gold.')] : []),
    ...(report.trapsPrepared && !report.trapTriggers ? [el('p', { class: 'muted' }, 'Keine Feuerfalle ausgelöst.')] : []),
    ...(report.walkedAround ? [el('p', { class: 'muted' },
      '↷ Gegner fanden einen Weg um deine Mauern. Die niedergetretene Spur im Gras zeigt ihn. Ziehe sie bis an Wald, Felsen oder Bach. Oder schließe den Ring: Ziehe eine Mauer ohne Straße vom Mauerende weg. Auch Gebäude an den Enden versperren den Weg.')] : []),
    // QA 12.12.: one tap shows the lesson of the night – the camera goes to the trail and it shows stronger.
    ...(report.walkedAround && report.detourAt && state?.phase === 'day' ? [el('button', { class: 'btn wide',
      onclick: () => { closeModal(); ui.onShowTrail(report.detourAt); } }, '↷ Spur bei ' + report.detourAt.name + ' zeigen ›')] : []),
    ...(advice ? [el('p', { class: 'muted' }, advice)] : []),
  );
  return el('div', {
    class: 'panel report-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'night-report-title',
  },
    el('header', { class: 'report-header' }, el('h2', { id: 'night-report-title' }, title)),
    body,
    el('footer', { class: 'report-actions' }, menuButton(back ? 'Zum Ergebnis' : 'Weiterbauen', back ?? closeModal, true)));
}
