// Settings window as data (QA 2026-12-03, Clean-Pass): one row per switch with its state, the save code apart.
import { CONFIG } from './config.js';

/** True when the address asks for the developer overlay (`?dev`). */
export function devAllowed(search) {
  return new URLSearchParams(search || '').has(CONFIG.settings.devParam);
}

/**
 * Rows of the settings window. toggles: switches with their state (`on`); the developer overlay only when allowed.
 * save: the two save-code buttons under their own head.
 */
export function settingsModel({ tipsOn, devAllowed: dev = false, devOn = false }) {
  const S = CONFIG.settings;
  const toggles = [{ id: 'tips', label: S.toggles.tips, on: !!tipsOn }];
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
