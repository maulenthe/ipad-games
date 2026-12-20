// Persistence in localStorage (guarded: private mode and full storage must never break the game).
// The pure serialise/deserialise functions live in src/sim/save-format.js so they can be unit-tested in Node.
import { serialize, deserialize } from '../sim/save-format.js';
import { readMeta } from '../sim/meta.js';

export function createSaver(slug) {
  const key = `${slug}:save`, backupKey = `${slug}:save-backup`, metaKey = `${slug}:meta`;
  const storage = () => { try { return window.localStorage; } catch { return null; } };
  return {
    /** Writes the state; the previous save moves to the backup slot first. */
    save(state) {
      try {
        const st = storage();
        if (!st) return false;
        const json = serialize(state), prev = st.getItem(key);
        if (prev && prev !== json) st.setItem(backupKey, prev);
        st.setItem(key, json);
        return true;
      } catch { return false; }
    },
    /** Loads the main save; if it is missing or broken, falls back to the backup slot. */
    load() {
      for (const k of [key, backupKey]) {
        try {
          const raw = storage()?.getItem(k);
          if (raw) return deserialize(raw);
        } catch (e) { console.warn(`Spielstand (${k}) konnte nicht geladen werden`, e); }
      }
      return null;
    },
    /** Lasting progress (archive, open cores, records). Broken or missing data gives a fresh archive. */
    loadMeta() {
      try { return readMeta(JSON.parse(storage()?.getItem(metaKey) ?? 'null')); } catch { return readMeta(null); }
    },
    saveMeta(meta) {
      try { storage()?.setItem(metaKey, JSON.stringify(meta)); return true; } catch { return false; }
    },
    clear() { try { storage()?.removeItem(key); storage()?.removeItem(backupKey); } catch { /* ignore */ } },
  };
}
