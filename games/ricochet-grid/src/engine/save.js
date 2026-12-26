// Persistence in localStorage (guarded: private mode and full storage must never break the game).
// The pure serialise/deserialise functions live in src/sim/save-format.js so they can be unit-tested in Node.
import { serialize, deserialize } from '../sim/save-format.js';
import { readMeta } from '../sim/meta.js';

/** `store` = () => a Storage or null (tests pass their own). */
export function createSaver(slug, store = () => { try { return window.localStorage; } catch { return null; } }) {
  const key = `${slug}:save`, backupKey = `${slug}:save-backup`, metaKey = `${slug}:meta`, crashKey = `${slug}:crash`;
  const storage = () => { try { return store(); } catch { return null; } };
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
    /** Loads the main save; if it is missing or broken, falls back to the backup slot. Both broken: null – a new run. */
    load() {
      for (const k of [key, backupKey]) {
        try {
          const raw = storage()?.getItem(k);
          if (raw) { const state = deserialize(raw); if (state) return state; }
        } catch { /* a broken slot: try the next one */ }
      }
      return null;
    },
    /** Lasting progress (open cores, records, what was explained). Broken or missing data gives fresh progress. */
    loadMeta() {
      try { return readMeta(JSON.parse(storage()?.getItem(metaKey) ?? 'null')); } catch { return readMeta(null); }
    },
    saveMeta(meta) {
      try { storage()?.setItem(metaKey, JSON.stringify(meta)); return true; } catch { return false; }
    },
    clear() { try { storage()?.removeItem(key); storage()?.removeItem(backupKey); } catch { /* ignore */ } },
    /**
     * The game broke. The first time the save stays (the player may go on from it); when it breaks again before a
     * wave was finished, the run is dropped, so nobody is stuck in the error screen. Returns true when it was dropped.
     */
    crashed() {
      try {
        const st = storage();
        if (!st) return false;
        if (st.getItem(crashKey)) { st.removeItem(key); st.removeItem(backupKey); st.removeItem(crashKey); return true; }
        st.setItem(crashKey, '1');
      } catch { /* ignore */ }
      return false;
    },
    /** All is well again (a wave was finished). */
    healthy() { try { storage()?.removeItem(crashKey); } catch { /* ignore */ } },
  };
}
