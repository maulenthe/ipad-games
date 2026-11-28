// Persistence: localStorage (guarded) + portable export/import codes.
// The pure serialise/deserialise functions live in src/sim/save-format.js
// so they can be unit-tested in Node.

import { serialize, deserialize } from '../sim/save-format.js';

export function createSaver(slug) {
  const key = `${slug}:save`;
  const metaKey = `${slug}:meta`;

  function storage() {
    try { return window.localStorage; } catch { return null; }
  }

  return {
    save(state) {
      try { storage()?.setItem(key, serialize(state)); return true; } catch { return false; }
    },
    load() {
      try {
        const raw = storage()?.getItem(key);
        return raw ? deserialize(raw) : null;
      } catch (e) {
        console.warn('Spielstand konnte nicht geladen werden', e);
        return null;
      }
    },
    clear() {
      try { storage()?.removeItem(key); } catch { /* ignore */ }
    },
    /** Persistent meta-progression (survives "Neues Spiel"). */
    loadMeta(fallback) {
      try {
        const raw = storage()?.getItem(metaKey);
        return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
      } catch { return fallback; }
    },
    saveMeta(meta) {
      try { storage()?.setItem(metaKey, JSON.stringify(meta)); } catch { /* ignore */ }
    },
    exportCode(state) {
      return toBase64(serialize(state));
    },
    importCode(code) {
      return deserialize(fromBase64(code.trim()));
    },
  };
}

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(code) {
  const bin = atob(code);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
