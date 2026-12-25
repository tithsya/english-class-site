/* Teacher "Fix words": change any words on any page (lessons, Unit Notes, practices, homework, news, extra, home pages).
   Loaded by site.js only for the admin check-in (config.js ADMIN). Tap the words, change them in the box, Save.
   The words are found in the page's own file (or, for Khmer help lines, in assets/km.js) and saved to GitHub with the
   teacher's token, which lives only in this browser (localStorage "ec_gh", the same key as the lesson editor). */
(function () {
  'use strict';
  if (window.ecFix) return;
  var S = window.SITE || {}, A = S.ADMIN || {};
  var me = document.currentScript, page = (me && me.getAttribute('data-page')) || '';
  if (!page || /\/$/.test(page)) page += 'index.html';
  if (!A.repo) return;
  var KM = 'assets/km.js';

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  var css = '#ec-fxb{font:15px/1.2 Helvetica,Arial,sans-serif;padding:7px 12px;margin:5px 4px;border:1px solid #1F4E8C;background:#fff;color:#1F4E8C;border-radius:18px;cursor:pointer;order:9}' +
    '#ec-fxb.fl{position:fixed;left:8px;bottom:8px;z-index:2147483000;box-shadow:0 3px 12px rgba(0,0,0,.2)}' +
    '#ec-fxt{position:fixed;left:8px;right:8px;top:8px;z-index:2147483300;max-width:620px;margin:0 auto;background:#1F4E8C;color:#fff;border-radius:12px;padding:9px 12px;display:flex;gap:10px;align-items:center;font:15px/1.35 Helvetica,Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3)}' +
    '#ec-fxt span{flex:1}#ec-fxt button{font:inherit;padding:6px 12px;border:0;border-radius:8px;background:#fff;color:#1F4E8C;cursor:pointer}' +
    'html.ec-fixing *{cursor:crosshair!important}.ec-fxh{outline:2px dashed #E36C09!important;outline-offset:2px;background-color:rgba(255,236,200,.55)!important}' +
    '#ec-fxm{position:fixed;inset:0;z-index:2147483400;background:rgba(15,25,45,.6);display:flex;align-items:center;justify-content:center;padding:12px;font:15px/1.4 Helvetica,Arial,Siemreap,sans-serif}' +
    '#ec-fxm form{background:#fff;color:#1d2433;border-radius:14px;max-width:620px;width:100%;padding:16px;max-height:92vh;overflow:auto}' +
    '#ec-fxm h2{margin:0 0 4px;color:#1F4E8C;font-size:19px}#ec-fxm p{margin:4px 0;color:#46506a;font-size:14px}' +
    '#ec-fxm textarea{width:100%;box-sizing:border-box;min-height:120px;font:17px/1.6 Helvetica,Arial,Siemreap,sans-serif;padding:9px;border:1px solid #b9c4d8;border-radius:8px;color:#1d2433;background:#fff}' +
    '#ec-fxm .r{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}#ec-fxm button{font:inherit;font-size:16px;padding:8px 14px;border-radius:8px;border:1px solid #1F4E8C;background:#fff;color:#1F4E8C;cursor:pointer}' +
    '#ec-fxm button.g{background:#1B7F4B;border-color:#1B7F4B;color:#fff}#ec-fxm .m{min-height:20px;margin-top:8px;font-size:14px;color:#46506a}#ec-fxm .m.err{color:#B3261E}#ec-fxm .m.ok{color:#1B7F4B;font-weight:700}' +
    '@media print{#ec-fxb,#ec-fxt,#ec-fxm{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- the button ---------- */
  function addButton() {
    if (document.querySelector('[data-editable]')) return;            // lesson pages: the button sits in the lesson editor's bar
    if (document.getElementById('ec-fxb')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'ec-fxb'; b.textContent = '✏ Fix words'; b.onclick = start;
    var d = document.getElementById('ec-dock');
    if (d) d.appendChild(b); else { b.className = 'fl'; document.body.appendChild(b); }
  }

  /* ---------- pick mode: tap the words ---------- */
  var picking = false, top = null, hov = null;
  function ours(n) { return n && n.closest && n.closest('#ec-fxt,#ec-fxm,#ec-fxb,#ec-ed,#ec-dock'); }
  function start() {
    if (picking) return;
    picking = true; document.documentElement.classList.add('ec-fixing');
    top = document.createElement('div'); top.id = 'ec-fxt';
    top.innerHTML = '<span>Tap the words you want to fix.</span><button type="button">Cancel</button>';
    top.querySelector('button').onclick = stop;
    document.body.appendChild(top);
    window.addEventListener('click', onTap, true);
    window.addEventListener('mouseover', onHover, true);
  }
  function stop() {
    picking = false; document.documentElement.classList.remove('ec-fixing');
    if (top) top.remove(); top = null; light(null);
    window.removeEventListener('click', onTap, true);
    window.removeEventListener('mouseover', onHover, true);
  }
  function light(el) { if (hov) hov.classList.remove('ec-fxh'); hov = el; if (el) el.classList.add('ec-fxh'); }
  function pickEl(t) {
    if (t && t.nodeType === 3) t = t.parentNode;
    if (!t || !t.closest) return null;
    var k = t.closest('.kmt'); if (k) return k;                        // a Khmer help line: fix that line
    var el = t;
    while (el && el !== document.body && !textOf(el)) el = el.parentNode;  // a picture or an empty box: go up to something with words
    function inl(n) { try { return getComputedStyle(n).display === 'inline'; } catch (e) { return false; } }
    while (el && el.parentNode && el.parentNode !== document.body && inl(el) && !el.parentNode.closest('#app button')) el = el.parentNode;   // a bold word: take its whole line
    return el && el !== document.body && el !== document.documentElement ? el : null;
  }
  function onHover(e) { if (!picking || ours(e.target)) return; light(pickEl(e.target)); }
  function onTap(e) {
    if (!picking || ours(e.target)) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var el = pickEl(e.target); if (!el) return;
    stop(); openBox(el);
  }

  /* the words of an element as the student sees them (no Khmer chips, menus or typing boxes) */
  function textOf(el) {
    var c = el.cloneNode(true);
    if (!(el.classList && el.classList.contains('kmt'))) [].forEach.call(c.querySelectorAll('.kmc,.kmt'), function (n) { n.remove(); });
    [].forEach.call(c.querySelectorAll('script,style,select,option,input,textarea,button,svg,.ec-prb,.ec-dt'), function (n) { n.remove(); });
    return String(c.textContent || '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- the box ---------- */
  var M = null;
  function openBox(el) {
    var old = textOf(el);
    if (!old) return;
    if (M) M.remove();
    M = document.createElement('div'); M.id = 'ec-fxm';
    M.innerHTML = '<form><h2>Fix words</h2><p>Change only what is wrong, then Save. Khmer keyboard works.</p>' +
      '<textarea spellcheck="false"></textarea>' +
      '<div class="r"><button type="submit" class="g">💾 Save</button><button type="button" data-a="up">⤢ Bigger part</button><button type="button" data-a="x">Cancel</button></div>' +
      '<div class="m"></div></form>';
    document.body.appendChild(M);
    var ta = M.querySelector('textarea'), msg = M.querySelector('.m'), up = M.querySelector('[data-a="up"]');
    ta.value = old;
    function say(t, k) { msg.textContent = t || ''; msg.className = 'm' + (k ? ' ' + k : ''); }
    var par = el.parentNode; while (par && par !== document.body && textOf(par) === old) par = par.parentNode;
    if (!par || par === document.body || par === document.documentElement || textOf(par).length > 1500) up.style.display = 'none';
    up.onclick = function () { if (ta.value !== old && !confirm('Forget what you typed and show the bigger part?')) return; openBox(par); };
    M.querySelector('[data-a="x"]').onclick = function () { M.remove(); M = null; };
    M.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var neu = ta.value.replace(/\s+/g, ' ').trim();
      if (neu === old) { say('Nothing changed yet.', 'err'); return; }
      if (!neu) { say('The box is empty. To remove a whole part, use ✎ Edit this page (lessons) or ask Claude.', 'err'); return; }
      var btn = M.querySelector('.g'); btn.disabled = true;
      fix(el, old, neu, say).then(function (ok) { btn.disabled = false; if (ok) setTimeout(function () { if (M) { M.remove(); M = null; } }, 2500); });
    };
    setTimeout(function () { ta.focus(); }, 60);
  }

  /* ---------- finding the words in the file ---------- */
  var ENT = { '&': '&amp;|&#38;', '<': '&lt;', '>': '&gt;', '"': '&quot;|&#34;|\\\\"', "'": '&#39;|&apos;|\\\\\'', '\u2019': '&rsquo;|&#8217;', '\u2018': '&lsquo;|&#8216;',
    '\u201c': '&ldquo;|&#8220;', '\u201d': '&rdquo;|&#8221;', '\u2013': '&ndash;|&#8211;', '\u2014': '&mdash;|&#8212;', '\u00a0': '&nbsp;|&#160;', '\u2026': '&hellip;|&#8230;', '\\': '\\\\\\\\' };
  function rxChar(c) {
    if (/\s/.test(c)) return '(?:\\s|&nbsp;|&#160;)+';
    var lit = c.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
    return ENT[c] ? '(?:' + lit + '|' + ENT[c] + ')' : lit;
  }
  function rxText(s) { var o = '', i = 0; while (i < s.length) { if (/\s/.test(s[i])) { while (i < s.length && /\s/.test(s[i])) i++; o += rxChar(' '); } else { o += rxChar(s[i]); i++; } } return o; }
  // the regex for old[L..R) with the changed part [a..b) as group 2
  function rxFor(old, L, a, b, R) { return new RegExp('(' + rxText(old.slice(L, a)) + ')(' + rxText(old.slice(a, b)) + ')(' + rxText(old.slice(b, R)) + ')', 'g'); }
  function count(src, rx) { rx.lastIndex = 0; var n = 0, m; while ((m = rx.exec(src))) { n++; if (!m[0].length) rx.lastIndex++; } return n; }
  function inScript(src, i, file) {
    if (/\.js$/.test(file)) return true;
    var a = src.lastIndexOf('<script', i), z = src.lastIndexOf('</script', i);
    return a > z;
  }
  function enc(s, js) {
    return js ? s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
      : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* Where is old -> neu in this file? Returns {n: places, rx} or null when the words are not in the file as one piece. */
  function locate(src, old, neu) {
    var p = 0; while (p < old.length && p < neu.length && old[p] === neu[p]) p++;
    var s = 0; while (s < old.length - p && s < neu.length - p && old[old.length - 1 - s] === neu[neu.length - 1 - s]) s++;
    var a = p, b = old.length - s, L = a, R = b;
    // start from whole words (Latin letters) so "go" -> "goes" does not match inside "going"
    while (L > 0 && /[A-Za-z0-9]/.test(old[L - 1]) && /[A-Za-z0-9]/.test(old[L] || '')) L--;
    while (R < old.length && /[A-Za-z0-9]/.test(old[R]) && /[A-Za-z0-9]/.test(old[R - 1] || '')) R++;
    if (L === R) { if (L > 0) L--; else if (R < old.length) R++; }
    var n = count(src, rxFor(old, L, a, b, R));
    if (!n) return null;
    var canL = true, canR = true;
    while (n > 1 && (canL || canR)) {
      if (canL) { if (L > 0) { var c1 = count(src, rxFor(old, L - 1, a, b, R)); if (c1) { L--; n = c1; } else canL = false; } else canL = false; }
      if (n > 1 && canR) { if (R < old.length) { var c2 = count(src, rxFor(old, L, a, b, R + 1)); if (c2) { R++; n = c2; } else canR = false; } else canR = false; }
    }
    return { n: n, rx: rxFor(old, L, a, b, R), add: neu.slice(a, neu.length - s) };
  }
  function apply(src, f, file) {
    f.rx.lastIndex = 0;
    return src.replace(f.rx, function (m, g1, g2, g3, off) { return g1 + enc(f.add, inScript(src, off, file)) + g3; });
  }

  /* ---------- GitHub ---------- */
  var token = '';
  function b64dec(b) { var bin = atob(String(b).replace(/\s/g, '')), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(u); }
  function b64enc(str) { var u = new TextEncoder().encode(str), bin = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) bin += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return btoa(bin); }
  function api(file, method, body) {
    var url = 'https://api.github.com/repos/' + A.repo + '/contents/' + file.split('/').map(encodeURIComponent).join('/') + (method === 'GET' ? '?ref=' + encodeURIComponent(A.branch || 'main') + '&t=' + Date.now() : '');
    return fetch(url, { method: method, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: {} }; }); })
      .then(function (r) { if (!r.ok) throw { s: r.status, m: r.j && r.j.message }; return r.j; });
  }
  function getFile(file) { return api(file, 'GET').then(function (j) { if (!j.content) throw { s: 0, m: 'This file is too big for the fix tool.' }; return { text: b64dec(j.content), sha: j.sha }; }); }
  function putFile(file, f, text, what) { return api(file, 'PUT', { message: 'Fix words on ' + page + ': ' + what.slice(0, 60) + ' (on-page fix tool)', content: b64enc(text), sha: f.sha, branch: A.branch || 'main' }); }
  function askToken() {
    return new Promise(function (ok, no) {
      var m = document.createElement('div');
      m.style.cssText = 'position:fixed;inset:0;background:rgba(15,25,45,.62);z-index:2147483500;display:flex;align-items:center;justify-content:center;padding:14px;font:15px/1.4 Helvetica,Arial,sans-serif';
      m.innerHTML = '<form style="background:#fff;color:#1d2433;border-radius:14px;max-width:460px;width:100%;padding:18px"><h2 style="margin:0 0 6px;color:#1F4E8C;font-size:20px">GitHub key needed once</h2>' +
        '<p style="margin:0 0 8px;color:#46506a">To save changes to the live site, paste your GitHub access token (it is kept only in this browser). Create it at <b>github.com → Settings → Developer settings → Fine-grained tokens</b>: only the repository <b>' + esc(A.repo) + '</b>, permission <b>Contents: Read and write</b>.</p>' +
        '<input type="password" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:16px;padding:9px;border:1px solid #b9c4d8;border-radius:8px" placeholder="github_pat_…"><div style="display:flex;gap:10px;margin-top:12px"><button type="submit" style="font-size:16px;padding:9px 18px;border:0;border-radius:8px;background:#1F4E8C;color:#fff">Use this key</button><button type="button" style="font-size:16px;padding:9px 12px;border:0;background:none;color:#46506a;text-decoration:underline">Cancel</button></div></form>';
      document.body.appendChild(m);
      m.querySelector('button[type=button]').onclick = function () { m.remove(); no({ s: -1 }); };
      m.querySelector('form').onsubmit = function (e) { e.preventDefault(); var v = m.querySelector('input').value.trim(); if (v.length < 20) return; lsSet('ec_gh', v); token = v; m.remove(); ok(); };
      setTimeout(function () { m.querySelector('input').focus(); }, 50);
    });
  }

  /* ---------- save ---------- */
  function fix(el, old, neu, say) {
    token = lsGet('ec_gh') || '';
    var ready = token ? Promise.resolve() : askToken();
    var done = '';
    return ready.then(function () {
      say('Looking for the words…');
      return getFile(page);
    }).then(function (pf) {
      var f = locate(pf.text, old, neu);
      if (f) return { file: page, src: pf, f: f };
      if (page === KM) return null;
      return getFile(KM).then(function (kf) { var g = locate(kf.text, old, neu); return g ? { file: KM, src: kf, f: g } : null; });
    }).then(function (hit) {
      if (!hit) throw { s: 0, m: 'I could not find these words in this page\'s file. They may be in a picture, or made by the site\'s program. Ask Claude to change them.' };
      if (hit.f.n > 1 && !confirm('These words are in ' + hit.f.n + ' places on ' + (hit.file === KM ? 'the Khmer help list (used by many pages)' : 'this page') + '. Change all ' + hit.f.n + '?')) throw { s: -1 };
      if (hit.file === KM && hit.f.n === 1 && !confirm('This line is in the Khmer help list. Pages with the same English line will show your new Khmer too. Save?')) throw { s: -1 };
      say('Saving…');
      var out = apply(hit.src.text, hit.f, hit.file);
      done = hit.file;
      return putFile(hit.file, hit.src, out, neu).then(function () { return hit; });
    }).then(function (hit) {
      // the Khmer help line is looked up by its English words: when an English line changes, give its Khmer to the new words too
      if (hit.file === KM || el.classList.contains('kmt')) return;
      var p = 0; while (p < old.length && old[p] === neu[p]) p++;
      var q = 0; while (q < old.length - p && q < neu.length - p && old[old.length - 1 - q] === neu[neu.length - 1 - q]) q++;
      var cands = [], seen = {};
      [el].concat([].slice.call(el.querySelectorAll('*'))).forEach(function (e) {
        var t = textOf(e), k = old.indexOf(t);
        if (!t || seen[t] || k < 0 || k > p || k + t.length < old.length - q) return;
        seen[t] = 1; cands.push([t, neu.slice(k, k + t.length + neu.length - old.length).trim()]);
      });
      if (!cands.length) return;
      return getFile(KM).then(function (kf) {
        for (var c = 0; c < cands.length; c++) {
          var key = '"' + enc(cands[c][0], true) + '":', i = kf.text.indexOf(key);
          if (i < 0 || kf.text.indexOf(key, i + 1) >= 0 || !cands[c][1]) continue;
          var nk = '"' + enc(cands[c][1], true) + '":';
          if (kf.text.indexOf(nk) >= 0) return;
          var vm = kf.text.slice(i + key.length).match(/^\s*("(?:[^"\\]|\\.)*")/); if (!vm) return;
          var out = kf.text.slice(0, i) + nk + ' ' + vm[1] + ', ' + kf.text.slice(i);   // other pages may still use the old words: keep both
          return putFile(KM, kf, out, 'Khmer help key for ' + cands[c][1]);
        }
      }).catch(function () {});
    }).then(function () {
      showNow(el, old, neu);
      say('✓ Saved. Everyone sees it on the live site in about a minute.', 'ok');
      return true;
    }).catch(function (e) {
      if (e && e.s === -1) { say(''); return false; }
      if (e && (e.s === 401 || e.s === 403)) { lsDel('ec_gh'); say('GitHub did not accept the key (' + e.s + '). It was removed; tap Save to paste a new one.', 'err'); return false; }
      if (e && e.s === 409) { say('The file changed at the same moment. Tap Save again.', 'err'); return false; }
      say((done ? 'Saved part of it, then stopped: ' : 'Could not save: ') + ((e && e.m) || 'no internet?'), 'err'); return false;
    });
  }
  /* show the change on this screen at once (the live file updates in about a minute) */
  function showNow(el, old, neu) {
    var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = tw.nextNode())) { if (!n.parentNode.closest('.kmc,script,style') && (el.classList.contains('kmt') || !n.parentNode.closest('.kmt'))) nodes.push(n); }
    if (!nodes.length) return;
    var vals = nodes.map(function (x) { return x.nodeValue.replace(/\s+/g, ' '); }), full = vals.join('');
    var lead = full.length - full.replace(/^\s+/, '').length, txt = full.slice(lead).replace(/\s+$/, '');
    if (txt.replace(/\s+/g, ' ') !== old) return;                    // the screen text is not simple: the reload will show it
    var p = 0; while (p < old.length && old[p] === neu[p]) p++;
    var s = 0; while (s < old.length - p && s < neu.length - p && old[old.length - 1 - s] === neu[neu.length - 1 - s]) s++;
    var a = lead + p, b = lead + old.length - s, add = neu.slice(p, neu.length - s), pos = 0;
    for (var i = 0; i < nodes.length; i++) {
      var v = vals[i], st = pos, en = pos + v.length; pos = en;
      if (en < a || st > b) continue;
      var x = Math.max(a, st) - st, y = Math.min(b, en) - st;
      if (add !== null && (a < en || (a === en && i === nodes.length - 1) || a === st)) { nodes[i].nodeValue = v.slice(0, x) + add + v.slice(y); add = null; }
      else if (add === null) nodes[i].nodeValue = v.slice(0, x) + v.slice(y);
    }
  }

  window.ecFix = { start: start };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
  setTimeout(addButton, 1200);                                       // the bottom bar may be made a little later
})();
