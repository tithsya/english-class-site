/* Teacher edit mode. Loaded by site.js only for the admin check-in (config.js ADMIN) on pages that have a [data-editable] area.
   Saving writes the page back to GitHub with a personal access token that lives only in this browser (localStorage "ec_gh"). */
(function () {
  'use strict';
  var S = window.SITE || {}, A = S.ADMIN || {};
  var me = document.currentScript, page = me && me.getAttribute('data-page');
  var box = document.querySelector('[data-editable]');
  if (!box || !A.repo || !page || document.getElementById('ec-ed')) return;
  var dirty = false, editing = false, token = '';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  var css = '#ec-ed{position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483100;max-width:760px;margin:0 auto;background:#fff;border:2px solid #1F4E8C;border-radius:12px;padding:8px 10px;box-shadow:0 6px 24px rgba(0,0,0,.28);font:15px/1.3 Helvetica,Arial,sans-serif;color:#1d2433}' +
    '#ec-ed .r{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:3px 0}#ec-ed button,#ec-ed select{font:inherit;padding:6px 10px;border:1px solid #1F4E8C;background:#fff;color:#1F4E8C;border-radius:8px;cursor:pointer}' +
    '#ec-ed button.p{background:#1F4E8C;color:#fff}#ec-ed button.g{background:#1B7F4B;color:#fff;border-color:#1B7F4B}#ec-ed .sw{width:28px;height:28px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #8a96ad}' +
    '#ec-ed input[type=color]{width:34px;height:30px;padding:0;border:1px solid #8a96ad;border-radius:6px;background:#fff}#ec-ed .m{font-size:14px;color:#46506a;min-height:18px}#ec-ed .m.err{color:#B3261E}#ec-ed .m.ok{color:#1B7F4B;font-weight:700}' +
    '[data-editable].ec-editing{outline:3px dashed #1F4E8C;outline-offset:4px;background:#fffef5;padding-bottom:140px}' +
    '@media print{#ec-ed{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var bar = document.createElement('div'); bar.id = 'ec-ed'; document.body.appendChild(bar);
  var msg;
  function say(t, kind) { if (msg) { msg.textContent = t || ''; msg.className = 'm' + (kind ? ' ' + kind : ''); } }
  function cmd(c, v) { try { document.execCommand('styleWithCSS', false, true); } catch (e) {} document.execCommand(c, false, v || null); dirty = true; }

  function idle() {
    editing = false; box.removeAttribute('contenteditable'); box.classList.remove('ec-editing');
    bar.innerHTML = '<div class="r"><button type="button" class="p" id="ed-go">✎ Edit this page</button><span class="m" id="ed-m"></span></div>';
    msg = bar.querySelector('#ed-m');
    bar.querySelector('#ed-go').onclick = start;
  }
  function start() {
    editing = true; box.setAttribute('contenteditable', 'true'); box.setAttribute('spellcheck', 'false'); box.classList.add('ec-editing');
    var cols = ['#000000', '#C00000', '#1F4E8C', '#1B7F4B', '#E36C09', '#7030A0', '#7F7F7F'];
    bar.innerHTML =
      '<div class="r"><button data-c="bold"><b>B</b></button><button data-c="italic"><i>I</i></button><button data-c="underline"><u>U</u></button>' +
      '<span>Text</span>' + cols.map(function (c) { return '<button type="button" class="sw" data-fc="' + c + '" style="background:' + c + '" title="' + c + '"></button>'; }).join('') + '<input type="color" id="ed-col" value="#C00000" title="Other colour">' +
      '<span>Mark</span><button type="button" class="sw" data-hc="#FFF3A0" style="background:#FFF3A0" title="Yellow"></button><button type="button" class="sw" data-hc="#C6EFCE" style="background:#C6EFCE" title="Green"></button><button type="button" data-hc="transparent" title="No highlight">✕</button></div>' +
      '<div class="r"><select id="ed-sz" title="Size"><option value="">Size…</option><option value="2">Small</option><option value="3">Normal</option><option value="5">Large</option><option value="6">Extra large</option></select>' +
      '<button type="button" data-c="undo">↶</button><button type="button" data-c="redo">↷</button><button type="button" data-c="removeFormat" title="Clear formatting">⌫ Format</button>' +
      '<button type="button" class="g" id="ed-save">💾 Save</button><button type="button" id="ed-cancel">Cancel</button></div><div class="m" id="ed-m">Click in the text and type. Khmer keyboard works. Select text to change colour.</div>';
    msg = bar.querySelector('#ed-m');
    [].forEach.call(bar.querySelectorAll('button'), function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('touchstart', function () {}, { passive: true }); });
    [].forEach.call(bar.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { box.focus(); cmd(b.getAttribute('data-c')); }; });
    [].forEach.call(bar.querySelectorAll('[data-fc]'), function (b) { b.onclick = function () { box.focus(); cmd('foreColor', b.getAttribute('data-fc')); }; });
    [].forEach.call(bar.querySelectorAll('[data-hc]'), function (b) { b.onclick = function () { box.focus(); cmd('hiliteColor', b.getAttribute('data-hc')); }; });
    var col = bar.querySelector('#ed-col'); col.onchange = col.oninput = function () { box.focus(); cmd('foreColor', col.value); };
    var sz = bar.querySelector('#ed-sz'); sz.onchange = function () { if (sz.value) { box.focus(); cmd('fontSize', sz.value); } sz.value = ''; };
    box.addEventListener('input', function () { dirty = true; });
    bar.querySelector('#ed-cancel').onclick = function () { if (!dirty || confirm('Throw away your changes?')) { dirty = false; location.reload(); } };
    bar.querySelector('#ed-save').onclick = save;
  }

  /* ---------- GitHub ---------- */
  function b64dec(b) { var bin = atob(String(b).replace(/\s/g, '')), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(u); }
  function b64enc(str) { var u = new TextEncoder().encode(str), bin = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) bin += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return btoa(bin); }
  function api(method, body) {
    var url = 'https://api.github.com/repos/' + A.repo + '/contents/' + page.split('/').map(encodeURIComponent).join('/') + (method === 'GET' ? '?ref=' + encodeURIComponent(A.branch || 'main') : '');
    return fetch(url, { method: method, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: {} }; }); });
  }
  function askToken(cb) {
    var m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(15,25,45,.62);z-index:2147483200;display:flex;align-items:center;justify-content:center;padding:14px;font:15px/1.4 Helvetica,Arial,sans-serif';
    m.innerHTML = '<form style="background:#fff;color:#1d2433;border-radius:14px;max-width:460px;width:100%;padding:18px"><h2 style="margin:0 0 6px;color:#1F4E8C;font-size:20px">GitHub key needed once</h2>' +
      '<p style="margin:0 0 8px;color:#46506a">To save changes to the live site, paste your GitHub access token (it is kept only in this browser). Create it at <b>github.com → Settings → Developer settings → Fine-grained tokens</b>: only the repository <b>' + esc(A.repo) + '</b>, permission <b>Contents: Read and write</b>.</p>' +
      '<input id="ed-tk" type="password" autocomplete="off" style="width:100%;font-size:16px;padding:9px;border:1px solid #b9c4d8;border-radius:8px" placeholder="github_pat_…"><div style="display:flex;gap:10px;margin-top:12px"><button type="submit" style="font-size:16px;padding:9px 18px;border:0;border-radius:8px;background:#1F4E8C;color:#fff">Use this key</button><button type="button" id="ed-tx" style="font-size:16px;padding:9px 12px;border:0;background:none;color:#46506a;text-decoration:underline">Cancel</button></div></form>';
    document.body.appendChild(m);
    m.querySelector('#ed-tx').onclick = function () { m.remove(); };
    m.querySelector('form').onsubmit = function (e) { e.preventDefault(); var v = m.querySelector('#ed-tk').value.trim(); if (v.length < 20) return; lsSet('ec_gh', v); token = v; m.remove(); cb(); };
    setTimeout(function () { m.querySelector('#ed-tk').focus(); }, 50);
  }
  function cleanHTML() {
    var c = box.cloneNode(true);
    c.removeAttribute('contenteditable'); c.removeAttribute('spellcheck'); c.classList.remove('ec-editing');
    [].forEach.call(c.querySelectorAll('.kmbar'), function (n) { n.remove(); });
    [].forEach.call(c.querySelectorAll('.kc,.kx,.k0'), function (n) { n.classList.remove('kc'); n.classList.remove('kx'); n.classList.remove('k0'); if (!n.getAttribute('class')) n.removeAttribute('class'); });
    if (!c.getAttribute('class')) c.removeAttribute('class');
    return c.outerHTML;
  }
  function save() {
    token = lsGet('ec_gh') || '';
    if (!token) { askToken(save); return; }
    var btn = bar.querySelector('#ed-save'); btn.disabled = true; say('Saving…');
    var html = cleanHTML();
    api('GET').then(function (g) {
      if (!g.ok) throw { s: g.status, m: g.j && g.j.message };
      var text = b64dec(g.j.content), a = '<!--EDIT:START-->', z = '<!--EDIT:END-->', i = text.indexOf(a), j = text.indexOf(z);
      if (i < 0 || j < i) throw { s: 0, m: 'This page has no editable area.' };
      var out = text.slice(0, i + a.length) + html + text.slice(j);
      if (out.indexOf('<!--EDITED-->') < 0) out = out.replace(/^(<!DOCTYPE html>)/i, '$1\n<!--EDITED-->');
      return api('PUT', { message: 'Edit ' + page + ' (on-page editor)', content: b64enc(out), sha: g.j.sha, branch: A.branch || 'main' });
    }).then(function (p) {
      if (!p.ok) throw { s: p.status, m: p.j && p.j.message };
      dirty = false; btn.disabled = false;
      say('✓ Saved. The live site updates in about a minute.', 'ok');
    }).catch(function (e) {
      btn.disabled = false;
      if (e && (e.s === 401 || e.s === 403 || e.s === 404)) { lsDel('ec_gh'); say('GitHub did not accept the key (' + e.s + '). It was removed; tap Save to paste a new one.', 'err'); }
      else say('Could not save: ' + ((e && e.m) || 'no internet?'), 'err');
    });
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  idle();
})();
