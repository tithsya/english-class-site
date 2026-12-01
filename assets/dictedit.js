/* Dictionary corrections for the teacher (admin check-in only; loaded by dictionary.html).
   Saves small changes to dict-edits.json in the GitHub repository, so the big dictionary page is never rewritten. */
(function () {
  'use strict';
  var S = window.SITE || {}, A = S.ADMIN || {}, API = window.ECDict, FILE = 'dict-edits.json';
  if (!API || !API.admin || !A.repo) return;
  var token = '';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function b64dec(b) { var bin = atob(String(b).replace(/\s/g, '')), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(u); }
  function b64enc(str) { var u = new TextEncoder().encode(str), bin = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) bin += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return btoa(bin); }
  function api(method, body) {
    var url = 'https://api.github.com/repos/' + A.repo + '/contents/' + FILE + (method === 'GET' ? '?ref=' + encodeURIComponent(A.branch || 'main') : '');
    return fetch(url, { method: method, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: {} }; }); });
  }
  function merge(base, patch) {                         // patch = { e: {word: {si: {km,d,ipa}}}, p: {phrase: {k}} }
    base = base && typeof base === 'object' ? base : {}; base.e = base.e || {}; base.p = base.p || {};
    Object.keys(patch.e || {}).forEach(function (w) { base.e[w] = base.e[w] || {}; Object.keys(patch.e[w]).forEach(function (si) { base.e[w][si] = Object.assign(base.e[w][si] || {}, patch.e[w][si]); }); });
    Object.keys(patch.p || {}).forEach(function (k) { base.p[k] = Object.assign(base.p[k] || {}, patch.p[k]); });
    return base;
  }
  function saveRemote(patch, say) {
    token = lsGet('ec_gh') || '';
    if (!token) return Promise.reject({ s: 401, m: 'no key' });
    return api('GET').then(function (g) {
      var cur = {}, sha;
      if (g.ok) { try { cur = JSON.parse(b64dec(g.j.content)); } catch (e) { cur = {}; } sha = g.j.sha; }
      else if (g.status !== 404) throw { s: g.status, m: g.j && g.j.message };
      var out = JSON.stringify(merge(cur, patch), null, 1);
      var body = { message: 'Dictionary correction (on-page editor)', content: b64enc(out), branch: A.branch || 'main' };
      if (sha) body.sha = sha;
      return api('PUT', body);
    }).then(function (p) { if (!p.ok) throw { s: p.status, m: p.j && p.j.message }; });
  }

  function dialog(title, fields, onSave) {
    var m = document.createElement('div'); m.id = 'edlg';
    m.innerHTML = '<form><h2>' + esc(title) + '</h2>' + fields.map(function (f, i) {
      return '<label for="ef' + i + '">' + esc(f.label) + '</label>' + (f.area ? '<textarea id="ef' + i + '">' + esc(f.value) + '</textarea>' : '<input id="ef' + i + '" value="' + esc(f.value) + '">');
    }).join('') + '<div class="m" id="edm"></div><div class="r"><button type="submit" id="eds">💾 Save · រក្សាទុក</button><button type="button" class="x" id="edx">Cancel · បោះបង់</button></div></form>';
    document.body.appendChild(m);
    var f = m.querySelector('form'), msg = m.querySelector('#edm'), btn = m.querySelector('#eds');
    function say(t, k) { msg.textContent = t || ''; msg.className = 'm' + (k ? ' ' + k : ''); }
    m.querySelector('#edx').onclick = function () { m.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var vals = fields.map(function (_, i) { return m.querySelector('#ef' + i).value.trim(); });
      if (!lsGet('ec_gh')) { var k = prompt('Paste your GitHub key once (github_pat_…). It stays only in this browser.'); if (!k || k.trim().length < 20) return; lsSet('ec_gh', k.trim()); }
      btn.disabled = true; say('Saving… · កំពុងរក្សាទុក');
      onSave(vals).then(function () {
        say('✓ Saved. Everyone sees it in about a minute. · បានរក្សាទុក', 'ok'); btn.disabled = false;
        setTimeout(function () { m.remove(); }, 1200);
      }).catch(function (er) {
        btn.disabled = false;
        if (er && (er.s === 401 || er.s === 403 || er.s === 404)) { lsDel('ec_gh'); say('GitHub did not accept the key (' + er.s + '). It was removed; tap Save to paste a new one.', 'err'); }
        else say('Could not save: ' + ((er && er.m) || 'no internet?'), 'err');
      });
    };
    setTimeout(function () { var i = m.querySelector('#ef0'); if (i) i.focus(); }, 50);
  }

  document.getElementById('list').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-edit]'), bp = ev.target.closest('[data-editp]');
    if (b) {
      ev.preventDefault(); ev.stopPropagation();
      var ij = b.getAttribute('data-edit').split(':'), e = API.D.E[+ij[0]], si = +ij[1], s = e.s[si];
      dialog('Edit: ' + e.w + (e.s.length > 1 ? '  (meaning ' + (si + 1) + ')' : ''), [
        { label: 'Khmer · ខ្មែរ', value: s.km }, { label: 'Meaning in English', value: s.d, area: true }, { label: 'Pronunciation (IPA, without / /)', value: s.ipa }
      ], function (v) {
        var f = { km: v[0], d: v[1], ipa: v[2] }, patch = { e: {} }; patch.e[e.w] = {}; patch.e[e.w][si] = f;
        return saveRemote(patch).then(function () { API.apply(patch); });
      });
    } else if (bp) {
      ev.preventDefault(); ev.stopPropagation();
      var p = API.D.P[+bp.getAttribute('data-editp')];
      dialog('Edit phrase: ' + p.e, [{ label: 'Khmer · ខ្មែរ', value: p.k }], function (v) {
        var patch = { p: {} }; patch.p[p.e] = { k: v[0] };
        return saveRemote(patch).then(function () { API.apply(patch); });
      });
    }
  }, true);
})();
