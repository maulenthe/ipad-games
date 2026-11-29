// Simple password gate for the public GitHub Pages site.
// NOTE: client-side only – a visual barrier, not real security (the repo is public).
(function () {
  if (!/github\.io$/.test(location.hostname)) return; // never block local tests
  var KEY = 'studio-gate', HASH = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
  try { if (localStorage.getItem(KEY) === HASH) return; } catch (e) {}
  var css = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#0e1116;' +
    'font:16px -apple-system,system-ui,sans-serif;color:#e8ebf0';
  var box = document.createElement('div');
  box.setAttribute('style', css);
  box.innerHTML = '<form style="display:grid;gap:12px;width:min(320px,80vw);text-align:center">' +
    '<div style="font-size:22px;font-weight:700">Spielestudio</div>' +
    '<input type="password" autocomplete="current-password" placeholder="Passwort" ' +
    'style="font-size:18px;padding:12px 14px;border-radius:12px;border:1px solid #2a313c;background:#171b22;color:#e8ebf0">' +
    '<button style="font-size:17px;font-weight:600;padding:12px;border-radius:12px;border:0;background:#d4a24c;color:#111">Öffnen</button>' +
    '<div class="err" style="color:#e5604f;min-height:20px"></div></form>';
  function mount() { document.body.appendChild(box); box.querySelector('input').focus(); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  box.querySelector('form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var v = box.querySelector('input').value;
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
    var hex = Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    if (hex === HASH) { try { localStorage.setItem(KEY, HASH); } catch (e) {} box.remove(); }
    else box.querySelector('.err').textContent = 'Falsches Passwort';
  });
})();
