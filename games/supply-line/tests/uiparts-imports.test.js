// Code-Umbau Scheibe 11 (v0.293.12): the helpers moved from ui.js to uiparts.js. Two of them (jumpBadge, keepBar) were used
// in ui.js with a spread (`...jumpBadge(x)`) and were neither exported nor imported – the wave preview crashed (v0.293.13 fix).
// This test: every top-level name of a moved module that a user file references is exported there and imported by that user.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const MOVED = { 'uiparts.js': ['ui.js', 'coachview.js', 'reportview.js', 'mapsigns.js'] };

for (const [mod, users] of Object.entries(MOVED)) {
  const src = read(mod);
  const names = [...src.matchAll(/^(export )?(?:function|const|let) (\w+)/gm)].map((m) => ({ name: m[2], exported: !!m[1] }));
  for (const user of users) {
    test(`${user}: every name it uses from ${mod} is exported and imported`, () => {
      const code = read(user);
      const imp = code.match(new RegExp(`import \\{([^}]+)\\} from '\\./${mod.replace('.', '\\.')}'`));
      const imported = new Set((imp?.[1] ?? '').split(',').map((s) => s.trim()));
      const body = code.replace(/^import .*$/gm, '');
      for (const { name, exported } of names) {
        if (!new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(body)) continue;
        if (new RegExp(`^\\s*(?:function|const|let) ${name}\\b`, 'm').test(body)) continue; // own name in the user file
        assert.ok(exported, `${name} is used in ${user} but not exported from ${mod}`);
        assert.ok(imported.has(name), `${name} is used in ${user} but not imported from ${mod}`);
      }
    });
  }
}
