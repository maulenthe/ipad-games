// Persistence: localStorage (guarded) + portable export/import codes.
// The pure serialise/deserialise functions live in src/sim/save-format.js
// so they can be unit-tested in Node.

import { serialize, deserialize } from '../sim/save-format.js';
import { persistentStorage } from './storage.js';

export function createSaver(slug, storage = persistentStorage) {
  const key = `${slug}:save`;
  const backupKey = `${slug}:save-backup`; // previous autosave (STANDARDS §2)
  const metaKey = `${slug}:meta`;
  // Never rotate a known-broken main save over the backup that recovered it.
  let mainIsBroken = false;

  function read(k) {
    const raw = storage.getItem(k);
    return raw ? deserialize(raw) : null;
  }

  return {
    /** Saves; the previous save moves to the backup slot first. */
    save(state) {
      try {
        const json = serialize(state);
        const prev = storage.getItem(key);
        if (prev && prev !== json && !mainIsBroken && !storage.setItem(backupKey, prev)) return false;
        const saved = storage.setItem(key, json);
        if (saved) mainIsBroken = false;
        return saved;
      } catch { return false; }
    },
    /** Main save, or the backup if the main one is missing or broken. */
    load() {
      try {
        const main = read(key);
        if (main) { mainIsBroken = false; return main; }
      } catch (e) {
        mainIsBroken = true;
        console.warn('Spielstand defekt, versuche Backup', e);
      }
      try { return read(backupKey); } catch { return null; }
    },
    clear() {
      try { storage.removeItem(key); storage.removeItem(backupKey); } catch { /* ignore */ }
    },
    /** Persistent meta-progression (survives "Neues Spiel"). */
    loadMeta(fallback) {
      try {
        const raw = storage.getItem(metaKey);
        return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
      } catch { return fallback; }
    },
    saveMeta(meta) {
      try { storage.setItem(metaKey, JSON.stringify(meta)); } catch { /* ignore */ }
    },
  };
}
