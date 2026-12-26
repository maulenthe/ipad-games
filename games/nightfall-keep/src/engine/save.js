// Persistence: localStorage (guarded), with a backup of the save before.
// The pure serialise/deserialise functions live in src/sim/save-format.js
// so they can be unit-tested in Node.

import { serialize, deserialize } from '../sim/save-format.js';

export function createSaver(slug) {
  const key = `${slug}:save`;
  const backupKey = `${slug}:save-backup`;
  const metaKey = `${slug}:meta`;

  function storage() {
    try { return window.localStorage; } catch { return null; }
  }

  return {
    broken: false, // true after load() found saves but could read none of them: the game starts new
    /** Writes the state; the previous save moves to the backup slot first. */
    save(state) {
      try {
        const st = storage();
        if (!st) return false;
        const json = serialize(state);
        const prev = st.getItem(key);
        if (prev && prev !== json) st.setItem(backupKey, prev);
        st.setItem(key, json);
        return true;
      } catch { return false; }
    },
    /** Loads the main save; if it is missing or broken, falls back to the backup slot. */
    load() {
      let found = false;
      for (const k of [key, backupKey]) {
        try {
          const raw = storage()?.getItem(k);
          if (!raw) continue;
          found = true;
          return deserialize(raw);
        } catch { /* the backup is next */ }
      }
      // Nothing readable: drop the broken saves, so the next start is clean.
      if (found) { this.broken = true; this.clear(); }
      return null;
    },
    clear() {
      try { storage()?.removeItem(key); storage()?.removeItem(backupKey); } catch { /* ignore */ }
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
  };
}
