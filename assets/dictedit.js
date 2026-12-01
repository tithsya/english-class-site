/* Dictionary editor for the teacher (admin check-in only; loaded by dictionary.html).
   Edits every part of an entry (part of speech, Khmer, meaning, sound, examples, dictionary example, phrases, other forms, notes), adds new words and removes added words.
   Everything is saved as small changes in dict-edits.json in the GitHub repository, so the big dictionary page is never rewritten.
   dict-edits.json = { e: {word: {meaningNo | '*': {...}}}, p: {phrase: {k}}, n: {newWord: {s:[...], al, note, gr}} } */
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
  function merge(base, patch) {
    base = base && typeof base === 'object' ? base : {}; base.e = base.e || {}; base.p = base.p || {}; base.n = base.n || {};
    Object.keys(patch.e || {}).forEach(function (w) { base.e[w] = base.e[w] || {}; Object.keys(patch.e[w]).forEach(function (si) { base.e[w][si] = Object.assign(base.e[w][si] || {}, patch.e[w][si]); }); });
    Object.keys(patch.p || {}).forEach(function (k) { base.p[k] = Object.assign(base.p[k] || {}, patch.p[k]); });
    Object.keys(patch.n || {}).forEach(function (w) { if (patch.n[w] === null) delete base.n[w]; else base.n[w] = patch.n[w]; });
    return base;
  }
  function saveRemote(patch) {
    token = lsGet('ec_gh') || '';
    if (!token) return Promise.reject({ s: 401, m: 'no key' });
    return api('GET').then(function (g) {
      var cur = {}, sha;
      if (g.ok) { try { cur = JSON.parse(b64dec(g.j.content)); } catch (e) { cur = {}; } sha = g.j.sha; }
      else if (g.status !== 404) throw { s: g.status, m: g.j && g.j.message };
      var out = JSON.stringify(merge(cur, patch), null, 1);
      var body = { message: 'Dictionary edit (on-page editor)', content: b64enc(out), branch: A.branch || 'main' };
      if (sha) body.sha = sha;
      return api('PUT', body);
    }).then(function (p) { if (!p.ok) throw { s: p.status, m: p.j && p.j.message }; });
  }

  /* ---------- helpers ---------- */
  function lines(t) { return String(t || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function mark(text, word) {                              // [[word]] makes the word bold in the dictionary; add it automatically when the teacher did not
    if (/\[\[/.test(text) || !word) return text;
    var re = new RegExp('(^|[^A-Za-z])(' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*)', 'i');
    return re.test(text) ? text.replace(re, '$1[[$2]]') : text;
  }
  function pairs(t, word) {                                // "English | Khmer" per line
    return lines(t).map(function (l) { var i = l.indexOf('|'); return i < 0 ? [mark(l, word), ''] : [mark(l.slice(0, i).trim(), word), l.slice(i + 1).trim()]; });
  }
  function senseFields(s, word) {
    s = s || {};
    return [
      { label: 'Part of speech', value: s.pos || '', list: ['n', 'v', 'adj', 'adv', 'prep', 'pron', 'conj', 'det', 'int', 'phr v', 'modal v', 'n phr', 'v phr', 'phr'], group: 1 },
      { label: 'Pronunciation (IPA, without / /)', value: s.ipa || '', group: 1 },
      { label: 'Khmer · ខ្មែរ', value: s.km || '' },
      { label: 'Meaning in English', value: s.d || '', area: 2 },
      { label: 'Examples (one per line)', value: (s.ex || []).join('\n'), area: 4, hint: 'Put [[ ]] round the word to make it bold, e.g. There is a [[bathroom]]. If you leave them out, the word is made bold for you.' },
      { label: 'Dictionary example (your own sentence)', value: s.dx || '', area: 2 },
      { label: 'Phrases (one per line: English | Khmer)', value: (s.ph || []).map(function (p) { return p[0] + (p[1] ? ' | ' + p[1] : ''); }).join('\n'), area: 3, hint: 'Example: a [[bathroom]] | បន្ទប់ទឹកមួយ' }
    ];
  }
  function senseFromVals(v, word) {
    return { pos: v[0], ipa: v[1], km: v[2], d: v[3], ex: lines(v[4]).map(function (x) { return mark(x, word); }), dx: v[5] ? mark(v[5], word) : '', ph: pairs(v[6], word) };
  }
  function clone(e) {                                      // a word added by the teacher is saved whole
    return { s: e.s.map(function (s) { return { pos: s.pos || '', ipa: s.ipa || '', km: s.km || '', d: s.d || '', ex: (s.ex || []).slice(), dx: s.dx || '', ph: (s.ph || []).map(function (p) { return p.slice(); }) }; }), al: (e.al || []).slice(), note: (e.note || []).slice(), gr: (e.gr || []).slice() };
  }
  function patchFor(e, si, f) {                            // si = meaning number, or '*' for the word's own other forms / notes
    var patch;
    if (e.custom) {
      var o = clone(e);
      if (si === '*') { o.al = f.al; o.note = f.note; } else { o.s[si] = Object.assign(o.s[si] || {}, f); }
      patch = { n: {} }; patch.n[e.w] = o;
    } else { patch = { e: {} }; patch.e[e.w] = {}; patch.e[e.w][si] = f; }
    return patch;
  }
  function commit(patch) { return saveRemote(patch).then(function () { API.apply(patch); }); }

  /* ---------- the form window ---------- */
  function dialog(title, fields, onSave, sub) {
    var m = document.createElement('div'); m.id = 'edlg';
    var html = '', i = 0;
    while (i < fields.length) {
      var f = fields[i];
      function one(f, i) {
        var id = 'ef' + i, h = '<div><label for="' + id + '">' + esc(f.label) + '</label>';
        if (f.options) h += '<select id="' + id + '">' + f.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(f.value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
        else if (f.area) h += '<textarea id="' + id + '" rows="' + f.area + '">' + esc(f.value) + '</textarea>';
        else h += '<input id="' + id + '" value="' + esc(f.value) + '"' + (f.list ? ' list="' + id + 'l"' : '') + '>' + (f.list ? '<datalist id="' + id + 'l">' + f.list.map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>' : '');
        return h + (f.hint ? '<p class="h">' + esc(f.hint) + '</p>' : '') + '</div>';
      }
      if (f.group && fields[i + 1] && fields[i + 1].group === f.group) { html += '<div class="two">' + one(f, i) + one(fields[i + 1], i + 1) + '</div>'; i += 2; }
      else { html += one(f, i); i++; }
    }
    m.innerHTML = '<form><h2>' + esc(title) + '</h2>' + (sub ? '<p class="h">' + esc(sub) + '</p>' : '') + html + '<div class="m" id="edm"></div><div class="r"><button type="submit" id="eds">💾 Save · រក្សាទុក</button><button type="button" class="x" id="edx">Cancel · បោះបង់</button></div></form>';
    document.body.appendChild(m);
    var f = m.querySelector('form'), msg = m.querySelector('#edm'), btn = m.querySelector('#eds');
    function say(t, k) { msg.textContent = t || ''; msg.className = 'm' + (k ? ' ' + k : ''); }
    m.querySelector('#edx').onclick = function () { m.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var vals = fields.map(function (_, i) { return m.querySelector('#ef' + i).value.trim(); });
      var chk; try { chk = onSave.check && onSave.check(vals); } catch (er) { chk = er; }
      if (chk) { say(chk, 'err'); return; }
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

  /* ---------- buttons inside entries ---------- */
  document.getElementById('list').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-edit]'), bp = ev.target.closest('[data-editp]'), be = ev.target.closest('[data-editentry]'), ba = ev.target.closest('[data-addsense]'), bd = ev.target.closest('[data-delentry]');
    if (!(b || bp || be || ba || bd)) return;
    ev.preventDefault(); ev.stopPropagation();
    var save;
    if (b) {
      var ij = b.getAttribute('data-edit').split(':'), e = API.D.E[+ij[0]], si = +ij[1], s = e.s[si];
      save = function (v) { return commit(patchFor(e, si, senseFromVals(v, e.w))); };
      dialog('Edit: ' + e.w + (e.s.length > 1 ? '  (meaning ' + (si + 1) + ')' : ''), senseFields(s, e.w), save);
    } else if (ba) {
      var e2 = API.D.E[+ba.getAttribute('data-addsense')];
      save = function (v) { return commit(patchFor(e2, e2.s.length, senseFromVals(v, e2.w))); };
      save.check = function (v) { return !v[2] && !v[3] ? 'Please type the Khmer or the English meaning.' : ''; };
      dialog('Add a meaning to: ' + e2.w, senseFields({}, e2.w), save, 'Use this when the word has a second meaning, for example "bank" (money) and "bank" (river).');
    } else if (be) {
      var e3 = API.D.E[+be.getAttribute('data-editentry')];
      save = function (v) { return commit(patchFor(e3, '*', { al: lines(v[0]), note: lines(v[1]) })); };
      dialog('Notes & other forms: ' + e3.w, [
        { label: 'Other spellings or forms (one per line)', value: (e3.al || []).join('\n'), area: 2, hint: 'Searching for any of these also finds this word, e.g. colour / color.' },
        { label: 'Notes (one per line)', value: (e3.note || []).join('\n'), area: 3 }
      ], save);
    } else if (bd) {
      var e4 = API.D.E[+bd.getAttribute('data-delentry')];
      if (!confirm('Remove "' + e4.w + '" from the dictionary? (Only words you added can be removed.)')) return;
      var patch = { n: {} }; patch.n[e4.w] = null;
      commit(patch).catch(function (er) { alert('Could not remove: ' + ((er && er.m) || er && er.s || 'no key or no internet')); });
    } else if (bp) {
      var p = API.D.P[+bp.getAttribute('data-editp')];
      save = function (v) { var patch = { p: {} }; patch.p[p.e] = { k: v[0] }; return commit(patch); };
      dialog('Edit phrase: ' + p.e, [{ label: 'Khmer · ខ្មែរ', value: p.k }], save);
    }
  }, true);

  /* ---------- add a new word ---------- */
  var cnt = document.getElementById('count');
  if (cnt) {
    var nb = document.createElement('button'); nb.type = 'button'; nb.id = 'ednew'; nb.className = 'ed'; nb.textContent = '＋ Add a new word';
    cnt.parentNode.insertBefore(nb, cnt);
    nb.onclick = function () {
      var q = (document.getElementById('q') || {}).value || '';
      var fields = [{ label: 'Word or phrase (English)', value: /^[A-Za-z' -]+$/.test(q.trim()) ? q.trim() : '' }].concat(senseFields({}, ''));
      fields.push({ label: 'Other spellings or forms (one per line)', value: '', area: 2 });
      fields.push({ label: 'Grade it belongs to', value: '', options: [['', 'Not linked to a grade'], ['7', 'Grade 7'], ['8', 'Grade 8'], ['9', 'Grade 9'], ['10', 'Grade 10'], ['11', 'Grade 11'], ['12', 'Grade 12']], hint: 'Pick a grade so the word shows when students filter by that grade.' });
      // field order: 0 word, 1 pos, 2 ipa, 3 km, 4 meaning, 5 examples, 6 dictionary example, 7 phrases, 8 other forms, 9 grade
      var save = function (v) {
        var w = v[0], f = senseFromVals(v.slice(1, 8), w), patch = { n: {} };
        patch.n[w] = { s: [f], al: lines(v[8]), note: [], gr: v[9] ? [Number(v[9])] : [] };
        return commit(patch).then(function () { API.find(w); });
      };
      save.check = function (v) {
        if (!v[0]) return 'Please type the word.';
        if (!v[3] && !v[4]) return 'Please type the Khmer or the English meaning.';
        if (API.D.E.some(function (e) { return !e.hidden && e.w.toLowerCase() === v[0].toLowerCase(); })) return '"' + v[0] + '" is already in the dictionary. Search it and use ✎ Edit, or ＋ Add a meaning.';
        return '';
      };
      dialog('Add a new word', fields, save, 'It appears for everyone about a minute after you save. You can edit or remove it later.');
    };
  }
})();
