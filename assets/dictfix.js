/* Teacher "✏ Fix words" inside the dictionary (full page, pop-up and side panel). Loaded by dictionary.html only for the
   admin check-in (config.js ADMIN). Tap any words (English, Khmer, examples, phrases, grammar, Guide), change them, Save.
   The fix is saved in dict-edits.json "f" (small file, GitHub, the teacher's token in localStorage "ec_gh"), never in the big
   dictionary page, so it stays when the dictionary is made again. Words from the dictionary's data are changed in the data
   (search finds the new words too); words that the program writes (Guide notes, labels) are changed on the screen. */
(function () {
  'use strict';
  var API = window.ECDict, S = window.SITE || {}, A = S.ADMIN || {}, FILE = 'dict-edits.json';
  if (!API || !API.admin || !A.repo || window.ecDictFix) return;
  var D = API.D, FXA = API.FXA || {};

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  var css = '#ec-dfx{font:600 14px/1 Helvetica,Arial,sans-serif;white-space:nowrap;padding:0 12px;min-height:40px;border:1px solid var(--navy,#1F4E8C);background:var(--surface,#fff);color:var(--navy,#1F4E8C);border-radius:10px;cursor:pointer;flex:none}' +
    '#ec-fxt{position:fixed;left:8px;right:8px;top:8px;z-index:2147483300;max-width:620px;margin:0 auto;background:#1F4E8C;color:#fff;border-radius:12px;padding:9px 12px;display:flex;gap:10px;align-items:center;font:15px/1.35 Helvetica,Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3)}' +
    '#ec-fxt span{flex:1}#ec-fxt button{font:inherit;padding:6px 12px;border:0;border-radius:8px;background:#fff;color:#1F4E8C;cursor:pointer}' +
    'html.ec-fixing *{cursor:crosshair!important}.ec-fxh{outline:2px dashed #E36C09!important;outline-offset:2px;background-color:rgba(255,236,200,.55)!important}' +
    '#ec-fxm{position:fixed;inset:0;z-index:2147483400;background:rgba(15,25,45,.6);display:flex;align-items:center;justify-content:center;padding:10px;font:15px/1.4 Helvetica,Arial,Siemreap,sans-serif}' +
    '#ec-fxm form{background:#fff;color:#1d2433;border-radius:14px;max-width:620px;width:100%;padding:16px;max-height:92vh;overflow:auto;box-sizing:border-box}' +
    '#ec-fxm h2{margin:0 0 4px;color:#1F4E8C;font-size:19px}#ec-fxm p{margin:4px 0;color:#46506a;font-size:14px}' +
    '#ec-fxm textarea{width:100%;box-sizing:border-box;min-height:110px;font:17px/1.6 Helvetica,Arial,Siemreap,sans-serif;padding:9px;border:1px solid #b9c4d8;border-radius:8px;color:#1d2433;background:#fff}' +
    '#ec-fxm .r{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}#ec-fxm button{font:inherit;font-size:16px;padding:8px 14px;border-radius:8px;border:1px solid #1F4E8C;background:#fff;color:#1F4E8C;cursor:pointer}' +
    '#ec-fxm button.g{background:#1B7F4B;border-color:#1B7F4B;color:#fff}#ec-fxm .m{min-height:20px;margin-top:8px;font-size:14px;color:#46506a}#ec-fxm .m.err{color:#B3261E}#ec-fxm .m.ok{color:#1B7F4B;font-weight:700}' +
    '#ec-fxm .ec-ch{margin-top:10px;border-top:1px solid #d0d7e2;padding-top:6px}#ec-fxm .ec-cr{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;border-bottom:1px solid #eef1f6;font-size:15px;cursor:pointer}#ec-fxm .ec-cr input{margin-top:4px;width:18px;height:18px;flex:none}#ec-fxm mark{background:#FFF3A0;color:#1d2433;padding:0 2px;border-radius:3px}' +
    '@media print{#ec-dfx,#ec-fxt,#ec-fxm{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- the button: in the search bar, so it is there in the full page, the pop-up and the side panel ---------- */
  function addButton() {
    if (document.getElementById('ec-dfx')) return;
    var row = document.querySelector('#bar .search'); if (!row) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'ec-dfx';
    b.textContent = API.mini ? '✏ Fix' : '✏ Fix words'; b.title = 'Fix words (teacher)'; b.setAttribute('aria-label', 'Fix words');
    b.onclick = start; row.appendChild(b);
  }

  /* ---------- pick mode ---------- */
  var picking = false, top = null, hov = null;
  function ours(n) { return n && n.closest && n.closest('#ec-fxt,#ec-fxm,#ec-dfx'); }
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
  function inl(n) { try { return getComputedStyle(n).display === 'inline'; } catch (e) { return false; } }
  function pickEl(t) {
    if (t && t.nodeType === 3) t = t.parentNode;
    if (!t || !t.closest) return null;
    var el = t;
    while (el && el !== document.body && !textOf(el)) el = el.parentNode;
    while (el && el.parentNode && el.parentNode !== document.body && inl(el)) el = el.parentNode;   // a marked word: take its whole line
    return el && el !== document.body && el !== document.documentElement ? el : null;
  }
  function onHover(e) { if (!picking || ours(e.target)) return; light(pickEl(e.target)); }
  function onTap(e) {
    if (!picking || ours(e.target)) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var el = pickEl(e.target); if (!el) return;
    stop(); openBox(el);
  }
  function textOf(el) {
    var c = el.cloneNode(true);
    [].forEach.call(c.querySelectorAll('script,style,select,option,input,textarea,button,svg,[hidden]'), function (n) { n.remove(); });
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
      if (!neu) { say('The box is empty. To remove a whole part, use ✎ (full page) or ask Claude.', 'err'); return; }
      var btn = M.querySelector('.g'); btn.disabled = true;
      var box = M; fix(el, old, neu, say).then(function (ok) { btn.disabled = false; if (ok) setTimeout(function () { if (M && M === box) { M.remove(); M = null; } }, 2200); });
    };
    setTimeout(function () { ta.focus(); }, 60);
  }

  /* ---------- the dictionary's texts, as the reader sees them ---------- */
  var SKIP = { E: { pos: 1, lv: 1, pp: 1, r: 1, hide: 1, n: 1, l: 1, i: 1, fs: 1, txt: 1, kt: 1, aln: 1, php: 1, ppr: 1, hidden: 1, custom: 1, usr: 1, k: 1, c: 1, tr: 1, ir: 1, gr: 1 },
    P: { r: 1, d: 1, lv: 1, n: 1, wb: 1, l: 1, g: 1, i: 1, ex: 1 }, L: { g: 1, k: 1, c: 1 }, G: { l: 1, t: 1, n: 1 },
    T: { gid: 1, lv: 1, xt: 1, s: 1, nn: 1, cn: 1, gs: 1, nb: 1, a: 1 }, GK: {}, X: {} };
  function leaves() {
    var out = [];
    function walk(o, path, sk) {
      if (typeof o === 'string') { if (o.length) out.push({ p: path, v: o }); return; }
      if (!o || typeof o !== 'object' || o instanceof Set || o instanceof Map) return;
      if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) walk(o[i], path.concat(i), sk); return; }
      Object.keys(o).forEach(function (k) { if (!sk[k]) walk(o[k], path.concat(k), sk); });
    }
    Object.keys(SKIP).forEach(function (top) {
      var v = D[top]; if (!v) return;
      if (Array.isArray(v)) v.forEach(function (x, i) {
        if (!x || (top === 'P' && x.ex) || x.hidden) return;                     // phrases made from entries are fixed in their entry
        if (top === 'T') { (x.f || []).forEach(function (r, j) { [1, 2, 3].forEach(function (c) { if (typeof r[c] === 'string') out.push({ p: ['T', i, 'f', j, c], v: r[c] }); }); }); }
        var sk = SKIP[top]; if (top === 'T') { sk = Object.assign({ f: 1 }, sk); }
        walk(x, [top, i], sk);
      });
      else walk(v, [top], SKIP[top]);
    });
    return out;
  }
  var DEC = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201c', rdquo: '\u201d', ndash: '\u2013', mdash: '\u2014', hellip: '\u2026' };
  /* the text the reader sees (no [[ ]], no tags, entities read), with where each letter sits in the stored text */
  function vis(raw) {
    var v = '', st = [], en = [], i = 0, n = raw.length, m;
    while (i < n) {
      if (raw[i] === '[' && raw[i + 1] === '[' || raw[i] === ']' && raw[i + 1] === ']') { i += 2; continue; }
      if (raw[i] === '<' && (m = /^<\/?[a-zA-Z][^>]*>/.exec(raw.slice(i, i + 200)))) { i += m[0].length; continue; }
      if (raw[i] === '&' && (m = /^&(#\d+|#x[0-9a-f]+|[a-z]+);/i.exec(raw.slice(i, i + 12)))) {
        var c = m[1][0] === '#' ? String.fromCharCode(m[1][1] === 'x' || m[1][1] === 'X' ? parseInt(m[1].slice(2), 16) : +m[1].slice(1)) : DEC[m[1].toLowerCase()];
        if (c != null) { v += c; st.push(i); en.push(i + m[0].length); i += m[0].length; continue; }
      }
      v += raw[i]; st.push(i); en.push(i + 1); i++;
    }
    return { v: v, st: st, en: en };
  }
  function isHtml(raw) { return /<\/?[a-z][^>]*>|&[a-z#0-9]+;/i.test(raw); }

  /* ---------- finding the words (same way as the page Fix words tool) ---------- */
  function rxChar(c) { if (/\s/.test(c)) return '\\s+'; return c.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  function rxText(s) { var o = '', i = 0; while (i < s.length) { if (/\s/.test(s[i])) { while (i < s.length && /\s/.test(s[i])) i++; o += '\\s+'; } else { o += rxChar(s[i]); i++; } } return o; }
  var WC = '\\u1780-\\u17FF\\u19E0-\\u19FFA-Za-z0-9';
  function isW(c) { return !!c && /[\u1780-\u17FF\u19E0-\u19FFA-Za-z0-9]/.test(c); }
  function rxFor(old, L, a, b, R, whole) {
    var needL = whole && isW(old[L]) && !isW(old[L - 1]), needR = whole && isW(old[R - 1]) && !isW(old[R]);
    return new RegExp((needL ? '(^|[^' + WC + '])' : '()') + '(' + rxText(old.slice(L, a)) + ')(' + rxText(old.slice(a, b)) + ')(' + rxText(old.slice(b, R)) + ')' + (needR ? '(?![' + WC + '])' : ''), 'g');
  }
  function all(src, rx) {
    rx.lastIndex = 0; var out = [], m;
    while ((m = rx.exec(src))) { var s0 = m.index + m[1].length; out.push({ s: s0, e: s0 + m[2].length + m[3].length + m[4].length, g1: m[2], g3: m[4] }); if (!m[0].length) rx.lastIndex++; }
    return out;
  }
  function bare(t) { return t.replace(/[\s\u0001]+/g, ''); }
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
  /* old -> neu in the dictionary's data: returns {list, best, add, whole, src} or null */
  function locate(old, neu, ctx) {
    var p = 0; while (p < old.length && p < neu.length && old[p] === neu[p]) p++;
    var s = 0; while (s < old.length - p && s < neu.length - p && old[old.length - 1 - s] === neu[neu.length - 1 - s]) s++;
    var a = p, b = old.length - s;
    var L0 = a, R0 = b; while (L0 > 0 && isW(old[L0 - 1])) L0--; while (R0 < old.length && isW(old[R0])) R0++;
    if (L0 === R0) { if (L0 > 0) L0--; else R0++; }
    var key = old.slice(L0, R0).split(/\s+/).sort(function (x, y) { return y.length - x.length; })[0] || old.slice(L0, R0);
    // only the texts that hold the changed word: a small search text, one text per piece, kept apart by \u0001
    var all0 = [], cand = [], src = '', starts = [];
    leaves().forEach(function (lf) {
      if (lf.v.indexOf(key) < 0 && (!isHtml(lf.v) && lf.v.indexOf('[[') < 0)) return;
      var vv = vis(lf.v); if (vv.v.indexOf(key) < 0) return;
      lf.vis = vv; all0.push(lf);
    });
    if (!all0.length) return null;
    function build(list) { cand = list; src = ''; starts = []; list.forEach(function (lf) { starts.push(src.length); src += lf.vis.v + '\u0001'; }); }
    function leafAt(pos) { var lo = 0, hi = starts.length - 1; while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo; }
    function count(rx) { return all(src, rx).length; }
    function find(whole) {
      build(all0);
      var L = a, R = b;
      if (whole) { while (L > 0 && isW(old[L - 1]) && (isW(old[L]) || L === a && a === b)) L--; while (R < old.length && isW(old[R]) && (isW(old[R - 1]) || R === b && a === b)) R++; }
      if (L === R) { if (L > 0) L--; else if (R < old.length) R++; }
      var first = all(src, rxFor(old, L, a, b, R, whole)), n = first.length;
      if (!n) return null;
      if (n > 1) { var keep = [], seen = new Set(); first.forEach(function (m) { var i = leafAt(m.s); if (!seen.has(i)) { seen.add(i); keep.push(cand[i]); } }); build(keep); }   // a longer piece is only in these texts
      var canL = true, canR = true;
      while (n > 1 && (canL || canR)) {
        if (canL) { if (L > 0) { var c1 = count(rxFor(old, L - 1, a, b, R, whole)); if (c1) { L--; n = c1; } else canL = false; } else canL = false; }
        if (n > 1 && canR) { if (R < old.length) { var c2 = count(rxFor(old, L, a, b, R + 1, whole)); if (c2) { R++; n = c2; } else canR = false; } else canR = false; }
      }
      return { list: all(src, rxFor(old, L, a, b, R, whole)), L: L, R: R };
    }
    var f = find(true), whole = true;
    if (!f) { f = find(false); whole = false; }
    if (!f) return null;
    var refL = bare((ctx && ctx.l || '') + old.slice(0, f.L)), refR = bare(old.slice(f.R) + (ctx && ctx.r || ''));
    f.list.forEach(function (m) {
      // which text is it?
      var lo = leafAt(m.s); m.leaf = cand[lo]; m.off = starts[lo];
      var bl = bare(src.slice(Math.max(m.off, m.s - 300), m.s)), br = bare(src.slice(m.e, src.indexOf('\u0001', m.e))), sc = 0, i;
      for (i = 1; i <= Math.min(bl.length, refL.length) && bl[bl.length - i] === refL[refL.length - i]; i++) sc++;
      for (i = 0; i < Math.min(br.length, refR.length) && br[i] === refR[i]; i++) sc++;
      m.score = sc;
      m.before = src.slice(Math.max(m.off, m.s - 200), m.s).replace(/\s+/g, ' ').trim().slice(-28);
      m.after = src.slice(m.e, src.indexOf('\u0001', m.e)).replace(/\s+/g, ' ').trim().slice(0, 28);
      m.word = src.slice(m.s, m.e).trim();
      m.where = whereOf(m.leaf.p);
    });
    // keep only texts that really are what was tapped: the same words around the change (not the same few words in another entry)
    var blockLen = bare(old).length;
    f.list = f.list.filter(function (m) { var need = Math.min(30, bare(m.leaf.vis.v).length, blockLen); return m.score + bare(m.word).length >= need; });
    if (!f.list.length) return null;
    var best = 0; f.list.forEach(function (m, k) { if (m.score > f.list[best].score) best = k; });
    return { list: f.list, best: best, add: neu.slice(a, neu.length - s), whole: whole };
  }
  function whereOf(p) {
    var t = p[0], x = Array.isArray(D[t]) ? D[t][p[1]] : null;
    if (t === 'E' && x) return x.w; if (t === 'T' && x) return 'Grammar: ' + x.n; if (t === 'P' && x) return 'Phrase';
    if (t === 'L' && x) return 'Unit ' + x.k; if (t === 'G' && x) return 'Grammar note, Unit ' + ((D.L[x.l] || {}).k || ''); if (t === 'GK') return 'Guide'; if (t === 'X') return 'Verb examples'; return '';
  }
  /* the new stored text for the chosen places of one text */
  function newRaw(lf, places, add) {
    var raw = lf.v, vv = lf.vis, html = isHtml(raw);
    var ins = html ? add.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : add;
    places.slice().sort(function (x, y) { return y.from - x.from; }).forEach(function (pl) {
      var rf, rt;
      if (pl.from === pl.to) { rf = rt = pl.from > 0 ? vv.en[pl.from - 1] : (vv.st.length ? vv.st[0] : 0); }
      else { rf = vv.st[pl.from]; rt = vv.en[pl.to - 1]; }
      raw = raw.slice(0, rf) + ins + raw.slice(rt);
    });
    return raw;
  }
  function anchor(p) { var t = p[0], f = FXA[t]; return f && Array.isArray(D[t]) && D[t][p[1]] ? f(D[t][p[1]]) : undefined; }

  /* ---------- screen fix: words the program writes (not in the data) ---------- */
  function screenFix(el, old, neu) {
    var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = tw.nextNode())) { if (!n.parentNode.closest('script,style,button,select,[hidden]')) nodes.push(n); }
    var vals = nodes.map(function (x) { return x.nodeValue.replace(/\s+/g, ' '); }), full = vals.join('');
    var lead = full.length - full.replace(/^\s+/, '').length;
    if (full.slice(lead).replace(/\s+$/, '') !== old) return null;
    var p = 0; while (p < old.length && old[p] === neu[p]) p++;
    var s = 0; while (s < old.length - p && s < neu.length - p && old[old.length - 1 - s] === neu[neu.length - 1 - s]) s++;
    var a = lead + p, b = lead + old.length - s, pos = 0;
    for (var i = 0; i < nodes.length; i++) {
      var v = vals[i], st0 = pos, en0 = pos + v.length; pos = en0;
      if (a >= st0 && b <= en0 && (a < en0 || a === b)) {
        var x = a - st0, y = b - st0, add = neu.slice(p, neu.length - s), L = x, R = y;
        if (v.length <= 160) { L = 0; R = v.length; }
        else { L = Math.max(0, x - 25); R = Math.min(v.length, y + 25); while (L > 0 && isW(v[L - 1])) L--; while (R < v.length && isW(v[R])) R++; }
        var o = v.slice(L, R), nn = v.slice(L, x) + add + v.slice(y, R);
        if (!o.trim()) return null;
        return { d: 1, o: o, n: nn };
      }
    }
    return null;
  }

  /* ---------- GitHub (dict-edits.json) ---------- */
  var token = '';
  function b64dec(b) { var bin = atob(String(b).replace(/\s/g, '')), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(u); }
  function b64enc(str) { var u = new TextEncoder().encode(str), bin = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) bin += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return btoa(bin); }
  function api(method, body) {
    var url = 'https://api.github.com/repos/' + A.repo + '/contents/' + FILE + (method === 'GET' ? '?ref=' + encodeURIComponent(A.branch || 'main') + '&t=' + Date.now() : '');
    return fetch(url, { method: method, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: {} }; }); });
  }
  function same(x, y) { return JSON.stringify(x.p) === JSON.stringify(y.p) && x.a === y.a; }
  function mergeFixes(list, fixes) {
    list = Array.isArray(list) ? list : [];
    fixes.forEach(function (fx) {
      var i, ex = -1;
      for (i = 0; i < list.length; i++) {
        var e = list[i]; if (!e) continue;
        if (fx.d ? (e.d && (e.n === fx.o || e.o === fx.o)) : (!e.d && same(e, fx) && e.n === fx.o)) { ex = i; break; }
      }
      if (ex < 0) list.push(fx);
      else { list[ex].n = fx.n; if (list[ex].o === list[ex].n) list.splice(ex, 1); }   // a fix of a fix: keep the first old words
    });
    return list;
  }
  function saveRemote(fixes) {
    token = lsGet('ec_gh') || '';
    var ready = token ? Promise.resolve() : askToken();
    return ready.then(function () { return api('GET'); }).then(function (g) {
      var cur = {}, sha;
      if (g.ok) { try { cur = JSON.parse(b64dec(g.j.content)); } catch (e) { cur = {}; } sha = g.j.sha; }
      else if (g.status !== 404) throw { s: g.status, m: g.j && g.j.message };
      cur.e = cur.e || {}; cur.p = cur.p || {}; cur.n = cur.n || {};
      cur.f = mergeFixes(cur.f, fixes);
      var body = { message: 'Fix words in the dictionary: ' + fixes.map(function (f) { return f.n; }).join(' | ').replace(/\[\[|\]\]|<[^>]*>/g, '').slice(0, 60) + ' (on-page fix tool)', content: b64enc(JSON.stringify(cur, null, 1)), branch: A.branch || 'main' };
      if (sha) body.sha = sha;
      return api('PUT', body);
    }).then(function (p) { if (!p.ok) throw { s: p.status, m: p.j && p.j.message }; });
  }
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
    say('Looking for the words…');
    return new Promise(function (r) { setTimeout(r, 30); }).then(function () {
      var f = locate(old, neu, ctxOf(el));
      if (!f) {
        var sf = screenFix(el, old, neu);
        if (!sf) throw { s: 0, m: 'I could not find these words as one piece. Tap a smaller part, or ask Claude to change them.' };
        return { fixes: [sf], places: 1 };
      }
      return choose(f, say).then(function (pick) {
        var by = new Map();
        pick.forEach(function (k) {
          var m = f.list[k], from = m.s + m.g1.length - m.off, to = m.e - m.g3.length - m.off;
          if (!by.has(m.leaf)) by.set(m.leaf, []);
          by.get(m.leaf).push({ from: from, to: to });
        });
        var fixes = [];
        by.forEach(function (pls, lf) { var nr = newRaw(lf, pls, f.add); if (nr !== lf.v) fixes.push({ p: lf.p, a: anchor(lf.p), o: lf.v, n: nr }); });
        return { fixes: fixes, places: pick.length };
      });
    }).then(function (res) {
      if (!res.fixes.length) throw { s: 0, m: 'Nothing to change.' };
      say('Saving…');
      return saveRemote(res.fixes).then(function () { return res; });
    }).then(function (res) {
      try { API.fixes(res.fixes); } catch (e) {}
      say('✓ Saved' + (res.places > 1 ? ' in ' + res.places + ' places' : '') + '. Everyone sees it in the dictionary in about a minute.', 'ok');
      return true;
    }).catch(function (e) {
      if (e && e.s === -1) { say(''); return false; }
      if (e && (e.s === 401 || e.s === 403)) { lsDel('ec_gh'); say('GitHub did not accept the key (' + e.s + '). It was removed; tap Save to paste a new one.', 'err'); return false; }
      if (e && e.s === 409) { say('The file changed at the same moment. Tap Save again.', 'err'); return false; }
      say('Could not save: ' + ((e && e.m) || 'no internet?'), 'err'); return false;
    });
  }
  function choose(f, say) {
    if (f.list.length === 1) return Promise.resolve([0]);
    if (!f.whole) return Promise.resolve([f.best]);
    return new Promise(function (ok, no) {
      var form = M && M.querySelector('form'); if (!form) { ok([f.best]); return; }
      var o = form.querySelector('.ec-ch'); if (o) o.remove();
      var box = document.createElement('div'); box.className = 'ec-ch';
      var shown = f.list.slice(0, 60);
      box.innerHTML = '<p><b>These words are in ' + f.list.length + ' places in the dictionary.</b> Only the place you tapped is ticked. Tick other places to change them too.</p>' +
        shown.map(function (m, k) {
          return '<label class="ec-cr"><input type="checkbox" value="' + k + '"' + (k === f.best ? ' checked' : '') + '><span>' + (m.where ? '<b>' + esc(m.where) + ':</b> ' : '') + '…' + esc(m.before) + ' <mark>' + esc(m.word) + '</mark> ' + esc(m.after) + '…' + (k === f.best ? ' <b>(you tapped this)</b>' : '') + '</span></label>';
        }).join('') + (f.list.length > shown.length ? '<p>…and ' + (f.list.length - shown.length) + ' more (Tick all changes them too).</p>' : '') +
        '<div class="r"><button type="button" class="g" data-a="ok">💾 Save ticked</button><button type="button" data-a="all">Tick all</button><button type="button" data-a="no">Back</button></div>';
      form.querySelector('.r').style.display = 'none';
      form.insertBefore(box, form.querySelector('.m'));
      say('');
      var allOn = false;
      function close() { box.remove(); form.querySelector('.r').style.display = ''; }
      box.querySelector('[data-a="all"]').onclick = function () { allOn = true; [].forEach.call(box.querySelectorAll('input'), function (c) { c.checked = true; }); };
      box.querySelector('[data-a="no"]').onclick = function () { close(); no({ s: -1 }); };
      box.querySelector('[data-a="ok"]').onclick = function () {
        var pick = [].filter.call(box.querySelectorAll('input'), function (c) { return c.checked; }).map(function (c) { return +c.value; });
        if (allOn && pick.length === shown.length) pick = f.list.map(function (_, k) { return k; });
        if (!pick.length) { say('Tick at least one place.', 'err'); return; }
        close(); ok(pick);
      };
    });
  }

  window.ecDictFix = { start: start, _locate: locate, _leaves: leaves, _screenFix: screenFix, _merge: mergeFixes, _newRaw: newRaw, _anchor: anchor };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
})();
