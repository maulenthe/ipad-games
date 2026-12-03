// Language of this page view (CEO 2026-12-03, App Store: German and English). German is the source text.
// Picked once at start, before any text is read: ?lang= in the address, else the stored choice (meta.lang),
// else – once English is released (CONFIG.i18n.released) – the device language. No CONFIG import (config.js uses this).

import { persistentStorage } from '../engine/storage.js';

export const LANGS = ['de', 'en'];

/** search: location.search, stored: meta.lang, device: navigator.language. Returns 'de' or 'en'. */
export function pickLang({ search = '', stored = null, device = '', released = false } = {}) {
  const q = new URLSearchParams(search || '').get('lang');
  if (LANGS.includes(q)) return q;
  if (LANGS.includes(stored)) return stored;
  if (!released || !device) return 'de'; // no device language (Node tests): the German source
  return /^de\b/i.test(device || '') ? 'de' : 'en';
}

/** Reads the inputs of pickLang in the browser; in Node (tests) everything is empty. */
export function langInputs(slug, storage = persistentStorage) {
  const out = { search: '', stored: null, device: '' };
  try { out.search = globalThis.location?.search ?? ''; } catch { /* ignore */ }
  // Node has navigator.language too (en-US): read the device only in a page, so the tests stay German.
  try { if (globalThis.document) out.device = globalThis.navigator?.language ?? ''; } catch { /* ignore */ }
  try {
    const raw = storage.getItem(`${slug}:meta`);
    if (raw) out.stored = JSON.parse(raw)?.lang ?? null;
  } catch { /* ignore */ }
  return out;
}
