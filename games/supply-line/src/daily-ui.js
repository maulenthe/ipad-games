// Daily order panel: uses the same modal elements and buttons as the other menu screens.
import { t } from './i18n.js';
import { CONFIG } from './config.js';
import { encodeResult } from './sim/daily.js';

export function dailyPanel(el, model, onStart, onBack, onCopy) {
  const { order, remaining, streak, result, running } = model;
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const detail = `${CONFIG.maps[order.mapId].name} · ${CONFIG.difficulty.levels[order.difficulty].name} · ${order.modifiers.map(id => CONFIG.modifiers[id].name).join(', ')}`;
  const info = result ? t('Letztes Ergebnis: Welle {wave} · {points} Punkte · {stars} Sterne', result) : t('Noch kein Tagesergebnis');
  const nodes = [
    el('h2', {}, t('Tagesbefehl')),
    el('p', {}, detail),
    el('p', { 'data-daily-clock': '' }, t('Neuer Befehl in {h} Std. {m} Min. · Serie: {n} Tage', { h: hours, m: minutes, n: streak })),
    el('p', {}, info),
    el('button', { class: 'btn wide', onclick: onStart }, t('Tagesbefehl starten')),
  ];
  if (running) nodes.splice(4, 0, el('p', {}, t('Dein laufender Spielstand wird ersetzt.')));
  if (result) nodes.push(el('button', { class: 'btn wide', onclick: () => onCopy(result, encodeResult(result)) }, t('Ergebnis kopieren')));
  nodes.push(el('button', { class: 'btn wide', onclick: onBack }, t('Zurück')));
  return nodes;
}
