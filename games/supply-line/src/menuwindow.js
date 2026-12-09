// In-game menu (☰), settings and the guide („So spielst du“) as modal windows.
// Code-Umbau (CEO 08.12., Code-Atlas): moved out of ui.js like techwindow.js and campaignwindow.js.
import { GAME, CONFIG } from './config.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { chainStages } from './sim/supply.js';
import { iconCanvas, goodIcon } from './ui.js';

/** host = { handlers, openModal, closeModal, panelClass }. Returns { openMenu, openSettings, openHelp }. */
export function createMenuWindows(host) {
  const { handlers, openModal, closeModal, panelClass } = host;
  /** In-game menu (☰): the match stays paused behind it. */
  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide primary', onclick: closeModal }, t('Weiterspielen')),
      el('button', { class: 'btn wide', onclick: () => openHelp(openMenu) }, t('Anleitung zeigen')),
      el('button', { class: 'btn wide', onclick: () => openSettings(openMenu) }, t('Einstellungen')),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); handlers.onMainMenu(); } }, t('Zum Hauptmenü')),
      el('p', { class: 'muted' }, t('Version {v} · Autosave aktiv', { v: GAME.version })),
    );
  }

  /**
   * Settings (SL-020, Clean-Pass QA 2026-12-03): switches with their state (Tipps An | Aus), tutorial, the save code
   * under its own head. The developer overlay only with ?dev in the address. back() reopens the screen before.
   */
  function openSettings(back) {
    const m = handlers.settingsModel();
    const set = { tips: handlers.onToggleTips, dev: handlers.onToggleDev, lang: handlers.onLang };
    // CEO 2026-12-03: the language row has its own choices (Deutsch | English) and loads the page again.
    const toggle = (row) => el('div', { class: 'set-row' },
      el('span', { class: 'ctl-label' }, row.label),
      el('div', { class: 'seg two' }, ...(row.choices ?? m.choices).map((c) => el('button', {
        class: `seg-btn${c.value === row.on ? ' active' : ''}`,
        'aria-pressed': String(c.value === row.on),
        onclick: () => { if (c.value === row.on) return; set[row.id](c.value); if (row.id !== 'lang') openSettings(back); },
      }, c.label))));
    openModal(
      el('h2', {}, m.title),
      ...m.toggles.map(toggle),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, t('Tutorial neu starten?')),
        el('p', {}, t('Das Tutorial beginnt mit einer neuen Partie. Dein aktueller Spielstand geht verloren.')),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onRestartTutorial(); } }, t('Neue Partie mit Tutorial')),
        el('button', { class: 'btn wide', onclick: () => openSettings(back) }, t('Abbrechen')),
      ) }, m.tutorial),
      el('button', { class: 'btn wide', onclick: () => openHelp(() => openSettings(back)) }, t('Anleitung zeigen')),
      el('button', { class: 'btn wide set-back', onclick: back }, m.back),
    );
  }

  /**
   * QA 2026-12-01: the guide shows each supply chain as an icon row (Design-Grundsatz 9) and short points
   * with icons. The ✕ stays visible at the top right while the panel scrolls.
   */
  function chainRow(tower) {
    const B = CONFIG.buildings;
    const stages = chainStages(tower);
    stages.splice(stages.length - 1, 0, { b: ['hq'], label: t('HQ · Depot') }); // goods travel over the network
    const parts = [];
    stages.forEach((st, i) => {
      if (i) parts.push(el('span', { class: 'chain-arrow', 'aria-hidden': 'true' }, '›'));
      const goods = !!st.g;
      const ids = st.b ?? st.g;
      const label = st.label ?? ids.map((id) => (goods ? CONFIG.goods[id].name : B[id].short ?? B[id].name)).join(' + ');
      parts.push(el('span', { class: `chain-step${goods ? ' good' : ''}` },
        el('span', { class: 'chain-icons' }, ...ids.map((id) => (goods ? goodIcon(id, 22) : iconCanvas(id, 30)))),
        el('small', {}, label)));
    });
    const tech = B[tower].tech;
    const name = t('Kette {id}', { id: tech ? tech.slice(-1).toUpperCase() : 'A' });
    return el('div', { class: 'chain-row' },
      el('div', { class: 'chain-name' }, el('b', {}, name), el('small', {}, tech ? t('Forschung') : t('ab Start'))),
      el('div', { class: 'chain-flow' }, ...parts));
  }
  function openHelp(back) {
    const point = (icon, text) => el('li', {}, iconCanvas(icon, 26), el('span', {}, text));
    const towers = Object.keys(CONFIG.buildings).filter((t) => CONFIG.buildings[t].tower?.ammo);
    openModal(
      el('button', { class: 'btn close help-x', 'aria-label': t('Anleitung schließen'), onclick: back }, '✕'),
      el('h2', {}, t('So spielst du')),
      el('p', {}, t('Halte die Gegner auf, bevor sie das Tor am Ende des Pfads erreichen. Türme schießen nur mit Munition aus deinen Ketten.')),
      el('h3', { class: 'help-h' }, t('Die Ketten')),
      ...towers.map(chainRow),
      el('h3', { class: 'help-h' }, t('Das Wichtigste')),
      el('ul', { class: 'help-points' },
        point('depot', t('Baue nur im Netz. Ein Depot macht das Netz größer.')),
        point('boltshop', t('Jeder farbige Punkt ist eine Lieferung. Zu viele Lieferungen machen einen Engpass.')),
        point('crossbow', t('Tippe ein Feld an, dann baue mit ✓. Der Bau-Hinweis zeigt Herstellung und Bedarf an Munition.')),
        point('mortar', t('Tippe auf einen Turm, dann baust du ihn aus: 2 Ausbaulinien bis Stufe 2. In Klassisch geht eine bis Stufe 3.')),
        point('lab', t('Das Labor macht aus Munition Forschung. Pausiere es, wenn deine Türme die Munition brauchen.')),
        point('servicehall', t('Die Wartungshalle braucht Eisen. Sie gibt Schnellfeuer oder Sparbetrieb.')),
        point('hq', t('Halte alle Wellen, die letzte bringt einen Boss. Abriss gibt {pct} % zurück.', { pct: Math.round(CONFIG.economy.refundRate * 100) })),
      ),
      el('p', { class: 'help-stars' }, t('★ Kampagne: Jede Karte hat 3 Sterne: Sieg, Sieg mit mindestens {pct} % deiner Leben und die Herausforderung der Karte.', { pct: Math.round(CONFIG.campaign.stars.lives * 100) })),
      el('button', { class: 'btn wide', onclick: back }, t('Zurück')),
    );
    panelClass('help');
  }
  return { openMenu, openSettings, openHelp };
}
