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
    '#ec-fxm .ec-ch{margin-top:10px;border-top:1px solid #d0d7e2;padding-top:6px}#ec-fxm .ec-cr{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;border-bottom:1px solid #eef1f6;font-size:15px;cursor:pointer}#ec-fxm .ec-cr input{margin-top:4px;width:18px;height:18px;flex:none}#ec-fxm mark{background:#FFF3A0;color:#1d2433;padding:0 2px;border-radius:3px}' +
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
  var WC = '\\u1780-\\u17FF\\u19E0-\\u19FFA-Za-z0-9';               // word letters: Khmer and Latin
  function isW(c) { return !!c && /[\u1780-\u17FF\u19E0-\u19FFA-Za-z0-9]/.test(c); }
  /* The regex for old[L..R) with the changed part [a..b) as group 3. With whole = true, an edge that sits at the start or end of a word
     must also be a word edge in the file, so a single letter never matches inside another word (ធ inside ធ្វើ). */
  function rxFor(old, L, a, b, R, whole) {
    var needL = whole && isW(old[L]) && !isW(old[L - 1]), needR = whole && isW(old[R - 1]) && !isW(old[R]);
    return new RegExp((needL ? '(^|[^' + WC + '])' : '()') + '(' + rxText(old.slice(L, a)) + ')(' + rxText(old.slice(a, b)) + ')(' + rxText(old.slice(b, R)) + ')' + (needR ? '(?![' + WC + '])' : ''), 'g');
  }
  function all(src, rx) {
    rx.lastIndex = 0; var out = [], m;
    while ((m = rx.exec(src))) { var st = m.index + m[1].length; out.push({ s: st, e: st + m[2].length + m[3].length + m[4].length, g1: m[2], g3: m[4] }); if (!m[0].length) rx.lastIndex++; }
    return out;
  }
  function count(src, rx) { return all(src, rx).length; }
  function inScript(src, i, file) {
    if (/\.js$/.test(file)) return true;
    var a = src.lastIndexOf('<script', i), z = src.lastIndexOf('</script', i);
    return a > z;
  }
  function enc(s, js) {
    return js ? s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
      : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  // the words around a place in the file, as a reader sees them (no tags, no spaces)
  var DEC = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&rsquo;': '\u2019', '&lsquo;': '\u2018', '&nbsp;': ' ', '&ndash;': '\u2013', '&mdash;': '\u2014' };
  function plain(h) { return h.replace(/<[^>]*>/g, ' ').replace(/^[^<]*>/, ' ').replace(/<[^>]*$/, ' ').replace(/&[a-z#0-9]+;/gi, function (x) { return DEC[x] || ' '; }).replace(/\\"/g, '"').replace(/\s+/g, ' '); }
  function bare(t) { return t.replace(/\s+/g, ''); }
  /* Where is old -> neu in this file? ctx = {l, r}: the words just before and after the tapped part on the screen.
     Returns {list: places, best: the tapped place, add, whole} or null when the words are not in the file as one piece. */
  function locate(src, old, neu, ctx) {
    var p = 0; while (p < old.length && p < neu.length && old[p] === neu[p]) p++;
    var s = 0; while (s < old.length - p && s < neu.length - p && old[old.length - 1 - s] === neu[neu.length - 1 - s]) s++;
    var a = p, b = old.length - s;
    function find(whole) {
      var L = a, R = b;
      if (whole) { while (L > 0 && isW(old[L - 1]) && (isW(old[L]) || L === a && a === b)) L--; while (R < old.length && isW(old[R]) && (isW(old[R - 1]) || R === b && a === b)) R++; }
      if (L === R) { if (L > 0) L--; else if (R < old.length) R++; }
      var n = count(src, rxFor(old, L, a, b, R, whole));
      if (!n) return null;
      var canL = true, canR = true;
      while (n > 1 && (canL || canR)) {
        if (canL) { if (L > 0) { var c1 = count(src, rxFor(old, L - 1, a, b, R, whole)); if (c1) { L--; n = c1; } else canL = false; } else canL = false; }
        if (n > 1 && canR) { if (R < old.length) { var c2 = count(src, rxFor(old, L, a, b, R + 1, whole)); if (c2) { R++; n = c2; } else canR = false; } else canR = false; }
      }
      return { list: all(src, rxFor(old, L, a, b, R, whole)), L: L, R: R };
    }
    var f = find(true), whole = true;
    if (!f) { f = find(false); whole = false; }                      // the words are split by formatting at a word edge: only the tapped place will change
    if (!f) return null;
    // which place did the teacher tap? the one whose words around it match the screen best
    var refL = bare((ctx && ctx.l || '') + old.slice(0, f.L)), refR = bare(old.slice(f.R) + (ctx && ctx.r || ''));
    f.list.forEach(function (m) {
      var bl = bare(plain(src.slice(Math.max(0, m.s - 400), m.s))), br = bare(plain(src.slice(m.e, m.e + 400))), sc = 0, i;
      for (i = 1; i <= Math.min(bl.length, refL.length) && bl[bl.length - i] === refL[refL.length - i]; i++) sc++;
      for (i = 0; i < Math.min(br.length, refR.length) && br[i] === refR[i]; i++) sc++;
      m.score = sc;
      m.before = plain(src.slice(Math.max(0, m.s - 300), m.s)).replace(/^\s+|\s+$/g, '').slice(-28);
      m.after = plain(src.slice(m.e, m.e + 300)).replace(/^\s+|\s+$/g, '').slice(0, 28);
      m.word = plain(m.g1 + src.slice(m.s + m.g1.length, m.e - m.g3.length) + m.g3).trim();
    });
    var best = 0; f.list.forEach(function (m, k) { if (m.score > f.list[best].score) best = k; });
    return { list: f.list, best: best, add: neu.slice(a, neu.length - s), whole: whole };
  }
  // change the chosen places (indexes into f.list)
  function apply(src, f, file, pick) {
    var out = src;
    pick.slice().sort(function (x, y) { return y - x; }).forEach(function (k) {
      var m = f.list[k], from = m.s + m.g1.length, to = m.e - m.g3.length;
      out = out.slice(0, from) + enc(f.add, inScript(src, m.s, file)) + out.slice(to);
    });
    return out;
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
    var done = '', places = 1;
    return ready.then(function () {
      say('Looking for the words…');
      return getFile(page);
    }).then(function (pf) {
      var ctx = ctxOf(el), f = locate(pf.text, old, neu, ctx);
      if (f) return { file: page, src: pf, f: f };
      if (page === KM) return null;
      return getFile(KM).then(function (kf) { var g = locate(kf.text, old, neu, ctx); return g ? { file: KM, src: kf, f: g } : null; });
    }).then(function (hit) {
      if (!hit) throw { s: 0, m: 'I could not find these words in this page\'s file. They may be in a picture, or made by the site\'s program. Ask Claude to change them.' };
      return choose(hit, say).then(function (pick) {
        if (hit.file === KM && !confirm('This line is in the Khmer help list. Pages with the same English line will show your new Khmer too. Save?')) throw { s: -1 };
        say('Saving…');
        var out = apply(hit.src.text, hit.f, hit.file, pick);
        done = hit.file;
        return putFile(hit.file, hit.src, out, neu).then(function () { hit.pick = pick; places = pick.length; return hit; });
      });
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
      say('✓ Saved' + (places > 1 ? ' in ' + places + ' places' : '') + '. Everyone sees it on the live site in about a minute.', 'ok');
      return true;
    }).catch(function (e) {
      if (e && e.s === -1) { say(''); return false; }
      if (e && (e.s === 401 || e.s === 403)) { lsDel('ec_gh'); say('GitHub did not accept the key (' + e.s + '). It was removed; tap Save to paste a new one.', 'err'); return false; }
      if (e && e.s === 409) { say('The file changed at the same moment. Tap Save again.', 'err'); return false; }
      say((done ? 'Saved part of it, then stopped: ' : 'Could not save: ') + ((e && e.m) || 'no internet?'), 'err'); return false;
    });
  }
  /* the words just before and after the tapped part, inside its paragraph or box */
  function ctxOf(el) {
    var anc = el.parentNode, i = 0;
    while (anc && anc.parentNode && anc !== document.body && i < 4 && (anc.textContent || '').length < (el.textContent || '').length + 40) { anc = anc.parentNode; i++; }
    if (!anc || anc === document.body || anc === document.documentElement) return { l: '', r: '' };
    try {
      var r1 = document.createRange(); r1.setStart(anc, 0); r1.setEndBefore(el);
      var r2 = document.createRange(); r2.setStartAfter(el); r2.setEnd(anc, anc.childNodes.length);
      return { l: String(r1.toString()).slice(-120), r: String(r2.toString()).slice(0, 120) };
    } catch (e) { return { l: '', r: '' }; }
  }
  /* one place: change it. Several places: show each with its words around it; only the tapped place is ticked */
  function choose(hit, say) {
    var f = hit.f;
    if (f.list.length === 1) return Promise.resolve([0]);
    if (!f.whole) return Promise.resolve([f.best]);                 // found only by part of a word: never change other places
    return new Promise(function (ok, no) {
      var form = M && M.querySelector('form'); if (!form) { ok([f.best]); return; }
      var old = form.querySelector('.ec-ch'); if (old) old.remove();
      var box = document.createElement('div'); box.className = 'ec-ch';
      var where = hit.file === KM ? 'the Khmer help list (used by many pages)' : 'this page';
      box.innerHTML = '<p><b>These words are in ' + f.list.length + ' places on ' + where + '.</b> Only the place you tapped is ticked. Tick other places to change them too.</p>' +
        f.list.map(function (m, k) {
          return '<label class="ec-cr"><input type="checkbox" value="' + k + '"' + (k === f.best ? ' checked' : '') + '><span>…' + esc(m.before) + ' <mark>' + esc(m.word) + '</mark> ' + esc(m.after) + '…' + (k === f.best ? ' <b>(you tapped this)</b>' : '') + '</span></label>';
        }).join('') +
        '<div class="r"><button type="button" class="g" data-a="ok">💾 Save ticked</button><button type="button" data-a="all">Tick all</button><button type="button" data-a="no">Back</button></div>';
      form.querySelector('.r').style.display = 'none';
      form.insertBefore(box, form.querySelector('.m'));
      say('');
      function close() { box.remove(); form.querySelector('.r').style.display = ''; }
      box.querySelector('[data-a="all"]').onclick = function () { [].forEach.call(box.querySelectorAll('input'), function (c) { c.checked = true; }); };
      box.querySelector('[data-a="no"]').onclick = function () { close(); no({ s: -1 }); };
      box.querySelector('[data-a="ok"]').onclick = function () {
        var pick = [].filter.call(box.querySelectorAll('input'), function (c) { return c.checked; }).map(function (c) { return +c.value; });
        if (!pick.length) { say('Tick at least one place.', 'err'); return; }
        close(); ok(pick);
      };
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
