// Persistence: localStorage (guarded).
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
    /** Save; the previous save moves to the backup slot first. */
    save(state) {
      try {
        const s = storage();
        if (!s) return false;
        const prev = s.getItem(key);
        if (prev) s.setItem(backupKey, prev);
        s.setItem(key, serialize(state));
        return true;
      } catch { return false; }
    },
    /** Load the main save; if it is broken, fall back to the backup. */
    load() {
      for (const k of [key, backupKey]) {
        try {
          const raw = storage()?.getItem(k);
          if (raw) return deserialize(raw);
        } catch (e) {
          console.info(`save ${k} cannot be read`, e.message);
        }
      }
      return null;
    },
    /** How often the game broke in the running level; with a number: set it. */
    crashes(n) {
      try {
        if (n === undefined) return Number(storage()?.getItem(`${slug}:crashes`)) || 0;
        storage()?.setItem(`${slug}:crashes`, String(n));
      } catch { /* ignore */ }
      return n ?? 0;
    },
    /**
     * The running level at the start of the app. A level that broke the game twice in a row is dropped first,
     * so nobody hangs in an error: { state, dropped }.
     */
    begin() {
      const dropped = this.crashes() >= 2;
      if (dropped) { this.clear(); this.crashes(0); }
      return { state: this.load(), dropped };
    },
    clear() {
      try { storage()?.removeItem(key); storage()?.removeItem(backupKey); } catch { /* ignore */ }
    },
    /** Persistent meta-progression (stars, survives every level). */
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
