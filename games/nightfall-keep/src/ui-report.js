// Morning report: income, keep, walls, damaged buildings, and the keep's last nights as bars.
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
  const names = { keep: 'Burg', houses: 'Häuser', council: 'Kronrat' };
  const sources = Object.entries(report.incomeSources ?? {}).filter(([, amount]) => amount > 0);
  return el('section', { class: 'report-income', 'aria-label': 'Einkommen am Morgen' },
    el('strong', {}, 'Woher das Gold kommt'),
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
      : report.troopsLost ? 'Burg und Gebäude blieben unbeschädigt.' : 'Keine Verluste.');
  }
  const rows = buildings.map((row) => {
    const parts = [el('span', {}, damageLabel(row)),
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

/** The morning (or night) report: three numbers, everything else behind one tap. `ui` = { el, fmt, menuButton, closeModal, onShowSlot, onShowTrail }. */
export function nightReportPanel(ui, report, { advice = '', back = null, state = null } = {}) {
  const { el, fmt, menuButton, closeModal } = ui;
  const rows = [
    ['Besiegte Gegner', report.kills],
    ['Verlorene Soldaten', report.troopsLost],
    ['Um deine Mauern herumgelaufen', report.walkedAround],
    ['Pfeile der Wachen', report.guardShots],
  ].filter(([, value]) => value > 0);
  const number = (label, value, mood = '') => el('div', {}, el('dd', { class: mood }, value), el('dt', {}, label));
  const lost = report.buildingsLost ?? 0;
  const history = castleHistoryChart(ui, state?.castleHistory);
  const income = reportIncome(ui, report);
  const body = el('div', { class: 'report-body' },
    el('dl', { class: 'report-numbers' },
      ...(report.income ? [number('Gold', '+' + fmt(report.income), 'good')] : []),
      ...(report.castleMaxHp ? [number('Burg-Leben', Math.round(100 * report.castleHp / report.castleMaxHp) + ' %', report.castleDamage ? 'bad' : 'good')] : []),
      number('Gebäude zerstört', fmt(lost), lost ? 'bad' : 'good')),
    ...(advice ? [el('p', {}, advice)] : []),
    ...(report.walkedAround && report.detourAt && state?.phase === 'day' ? [el('button', { class: 'btn wide',
      onclick: () => { closeModal(); ui.onShowTrail(report.detourAt); } }, 'Zeig mir, wo sie um die Mauer liefen')] : []),
    el('details', { class: 'report-more' }, el('summary', {}, 'Mehr zur Nacht'),
      ...(income ? [income] : []), ...(history ? [history] : []),
      ...(rows.length ? [el('dl', { class: 'night-report' }, ...rows.flatMap(([label, value]) => [el('dt', {}, label), el('dd', {}, fmt(value))]))] : []),
      reportDamage(ui, report, state),
      ...(report.rebuilt?.count ? [el('p', { class: 'report-safe' }, 'Die Bauhütte baute ' + (report.rebuilt.count === 1 ? 'eine Ruine' : fmt(report.rebuilt.count) + ' Ruinen')
        + ' wieder auf (' + fmt(report.rebuilt.gold) + ' Gold).')] : [])));
  const title = report.castleHp === 0 ? 'Nacht ' + report.night : 'Nacht ' + report.night + ' überstanden';
  return el('div', {
    class: 'panel report-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'night-report-title',
  },
    el('header', { class: 'report-header' }, el('h2', { id: 'night-report-title' }, title)),
    body,
    el('footer', { class: 'report-actions' }, menuButton(back ? 'Zum Ergebnis' : 'Weiterbauen', back ?? closeModal, true)));
}
