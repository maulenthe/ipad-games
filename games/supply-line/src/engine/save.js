// Persistence: localStorage (guarded) + portable export/import codes.
// The pure serialise/deserialise functions live in src/sim/save-format.js
// so they can be unit-tested in Node.

import { serialize, deserialize } from '../sim/save-format.js';

export function createSaver(slug) {
  const key = `${slug}:save`;
  const backupKey = `${slug}:save-backup`; // previous autosave (STANDARDS §2)
  const metaKey = `${slug}:meta`;

  function read(k) {
    const raw = storage()?.getItem(k);
    return raw ? deserialize(raw) : null;
  }

  const checkpointKey = `${slug}:checkpoint`;

  function storage() {
    try { return window.localStorage; } catch { return null; }
  }

  return {
    /** Saves; the previous save moves to the backup slot first. */
    save(state) {
      try {
        const json = serialize(state);
        const s = storage();
        if (!s) return false;
        const prev = s.getItem(key);
        if (prev && prev !== json) s.setItem(backupKey, prev);
        s.setItem(key, json);
        return true;
      } catch { return false; }
    },
    /** Main save, or the backup if the main one is missing or broken. */
    load() {
      try {
        const main = read(key);
        if (main) return main;
      } catch (e) {
        console.warn('Spielstand defekt, versuche Backup', e);
      }
      try { return read(backupKey); } catch { return null; }
    },
    hasCheckpoint() {
      try { return Boolean(storage()?.getItem(checkpointKey)); } catch { return false; }
    },
    markCheckpoint(state, step = null) {
      try {
        const target = storage();
        if (!target) return false;
        target.setItem(checkpointKey, JSON.stringify({ game: serialize(state), step }));
        return true;
      } catch { return false; }
    },
    readCheckpoint() {
      try {
        const snapshot = JSON.parse(storage()?.getItem(checkpointKey));
        return { state: deserialize(snapshot.game), step: snapshot.step };
      } catch { return null; }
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
