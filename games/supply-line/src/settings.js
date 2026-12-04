// Settings window as data (QA 2026-12-03, Clean-Pass): one row per switch with its state, the save code apart.
import { CONFIG } from './config.js';

/** True when the address asks for the developer overlay (`?dev`). */
export function devAllowed(search) {
  return new URLSearchParams(search || '').has(CONFIG.settings.devParam);
}

/**
 * Rows of the settings window. toggles: switches with their state (`on`; own `choices` for the language);
 * the developer overlay only when allowed.
 * save: the two save-code buttons under their own head.
 */
export function settingsModel({ tipsOn, weatherOn = true, devAllowed: dev = false, devOn = false, lang = 'de' }) {
  const S = CONFIG.settings;
  // ART B/B3.4: „Wetter An | Aus“ – dust, fog banks, snowfall and storm (weatherview.js), surf and waves (coast), the
  // gas flame (chapter III); ice, drifts and the lighthouse stay (ground and buildings).
  const toggles = [{ id: 'tips', label: S.toggles.tips, on: !!tipsOn }, { id: 'weather', label: S.toggles.weather, on: !!weatherOn }];
  // CEO 2026-12-03 (App Store): language switch; before the release (CONFIG.i18n.released) only with ?dev.
  // Its choices name each language in its own words.
  if (CONFIG.i18n.released || dev) {
    toggles.unshift({ id: 'lang', label: CONFIG.i18n.label, on: lang,
      choices: Object.entries(CONFIG.i18n.names).map(([value, label]) => ({ value, label })) });
  }
  if (dev) toggles.push({ id: 'dev', label: S.toggles.dev, on: !!devOn });
  return {
    title: S.title,
    toggles,
    choices: [{ value: true, label: S.on }, { value: false, label: S.off }],
    tutorial: S.tutorial,
    save: { head: S.saveHead, buttons: [{ id: 'export', label: S.save.export }, { id: 'import', label: S.save.import }] },
    back: S.back,
  };
}
