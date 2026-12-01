/* Shared by every page: student check-in, visit log, score sending, offline cache. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var me = document.currentScript;
  var soft = me && me.hasAttribute('data-soft');          // dictionary: no blocking pop-up
  var MINI = /[?&]mini=1/.test(location.search);          // the dictionary inside the small pop-up: no tracking, no bar
  var ROOT = new URL('../', me.src).href;                 // site root (this file lives in /assets/)
  var page = location.href.slice(ROOT.length).split(/[?#]/)[0];    // e.g. g9/practice1-unit1a.html (folder included, so grades never clash)
  if (!page || /\/$/.test(page)) page += 'index.html';

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function today() {
    try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Phnom_Penh' }); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  var profile = null;
  try { profile = JSON.parse(lsGet('ec_profile') || 'null'); } catch (e) {}
  if (profile && !profile.guest && profile.v !== 2) profile = null;      // older check-in: ask again (class + school ID)
  var configured = !!(S.SCRIPT_URL && /^https?:/.test(S.SCRIPT_URL));
  function tracked() { return !!(profile && !profile.guest); }

  /* ---------- asking the teacher's sheet (JSONP: works from any website) ---------- */
  function jsonp(params, ms) {
    return new Promise(function (resolve, reject) {
      var cb = 'ec_cb_' + Math.random().toString(36).slice(2), done = false, el = document.createElement('script'), t;
      function fin(v, err) {
        if (done) return; done = true; clearTimeout(t);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (el.parentNode) el.parentNode.removeChild(el);
        if (err) reject(err); else resolve(v);
      }
      window[cb] = function (v) { fin(v); };
      el.onerror = function () { fin(null, new Error('network')); };
      var q = ['key=' + encodeURIComponent(S.KEY || '')];
      for (var k in params) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
      el.src = S.SCRIPT_URL + (S.SCRIPT_URL.indexOf('?') < 0 ? '?' : '&') + q.join('&') + '&callback=' + cb;
      t = setTimeout(function () { fin(null, new Error('timeout')); }, ms || 9000);
      document.head.appendChild(el);
    });
  }
  function classList() {
    var c = []; try { c = JSON.parse(lsGet('ec_classes') || '[]'); } catch (e) {}
    if (!c.length) c = (S.CLASSES || []).map(function (x) { return { cls: x }; });
    return c;
  }

  /* ---------- sending (with a small offline queue) ---------- */
  var flushing = false;
  function queue() { try { return JSON.parse(lsGet('ec_q') || '[]'); } catch (e) { return []; } }
  function saveQueue(q) { lsSet('ec_q', JSON.stringify(q.slice(-200))); }
  function post(item) {
    return fetch(S.SCRIPT_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(item) });
  }
  function flush() {
    if (!configured || flushing) return Promise.resolve();
    var q = queue();
    if (!q.length) return Promise.resolve();
    flushing = true;
    var chain = Promise.resolve();
    q.forEach(function () {
      chain = chain.then(function () {
        var cur = queue();
        if (!cur.length) return;
        return post(cur[0]).then(function () { var c2 = queue(); c2.shift(); saveQueue(c2); });
      });
    });
    return chain.catch(function () {}).then(function () { flushing = false; });
  }
  function send(type, extra) {
    if (!profile) return Promise.resolve('nobody');
    if (profile.guest) return Promise.resolve('guest');
    var item = { key: S.KEY, id: profile.id, name: profile.name, cls: profile.cls, type: type, page: page,
                 rid: Math.random().toString(36).slice(2, 10) + Date.now().toString(36) };
    for (var k in (extra || {})) item[k] = extra[k];
    if (!configured) { try { console.log('[demo mode, not saved]', item); } catch (e) {} return Promise.resolve('demo'); }
    var q = queue(); q.push(item); saveQueue(q);
    return flush().then(function () { return queue().length ? 'queued' : 'sent'; });
  }
  window.addEventListener('online', flush);

  /* ---------- visit log: once per page per day ---------- */
  function logVisit() {
    if (!tracked()) return;
    var k = 'ec_v|' + page + '|' + today();
    if (lsGet(k)) { setStatus(true); return; }
    send('visit').then(function (r) { if (r === 'sent' || r === 'demo' || r === 'queued') lsSet(k, '1'); setStatus(true, r); });
  }

  /* ---------- study time: counts only while the page is visible AND the student is touching / typing / scrolling ---------- */
  var acc = parseInt(lsGet('ec_acc') || '0', 10) || 0;      // seconds not yet sent (kept if the page closes)
  var lastAct = Date.now(), IDLE_MS = 45000, TICK = 5;
  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'touchmove', 'scroll', 'input', 'click', 'wheel'].forEach(function (ev) {
    window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true, capture: true });
  });
  function todayKey() { return 'ec_t|' + today(); }
  function todaySecs() { return parseInt(lsGet(todayKey()) || '0', 10) || 0; }
  function showTime() {
    var el = document.getElementById('ec-time');
    if (el) el.textContent = '⏱ ' + Math.floor(todaySecs() / 60) + ' min';
  }
  function flushTime() {
    if (!tracked() || acc < 10) return;
    var s = acc; acc = 0; lsSet('ec_acc', '0');
    send('time', { secs: s });
  }
  setInterval(function () {
    if (!tracked() || document.visibilityState !== 'visible' || Date.now() - lastAct > IDLE_MS) return;
    acc += TICK; lsSet('ec_acc', String(acc));
    lsSet(todayKey(), String(todaySecs() + TICK));
    showTime();
    if (acc >= 120) flushTime();
  }, TICK * 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushTime(); });
  window.addEventListener('pagehide', flushTime);

  /* ---------- small conveniences: text size, finished practices, "continue", install ---------- */
  var zoom = parseFloat(lsGet('ec_zoom') || '1') || 1;
  function applyZoom() { document.documentElement.style.zoom = zoom === 1 ? '' : String(zoom); }
  function bumpZoom(d) { zoom = Math.max(0.9, Math.min(1.6, Math.round((zoom + d) * 10) / 10)); lsSet('ec_zoom', String(zoom)); applyZoom(); }
  applyZoom();
  function doneKey() { return 'ec_done_' + (profile && !profile.guest ? profile.id : 'guest'); }
  function doneMap() { try { return JSON.parse(lsGet(doneKey()) || '{}'); } catch (e) { return {}; } }
  function recordDone(sc, mx) {
    var m = doneMap(), f = mx > 0 ? sc / mx : 0;
    if (!m[page] || f > m[page].f) m[page] = { s: sc, m: mx, f: f, d: today() };
    lsSet(doneKey(), JSON.stringify(m));
  }
  function keyOf(href) { try { return new URL(href, location.href).href.slice(ROOT.length).split(/[?#]/)[0]; } catch (e) { return ''; } }
  function decorate() {
    var m = doneMap();
    [].forEach.call(document.querySelectorAll('a[href*="practice"]'), function (a) {
      var d = m[keyOf(a.getAttribute('href'))];
      if (d && !a.querySelector('.ec-tick')) a.insertAdjacentHTML('beforeend', ' <span class="ec-tick" title="Best score · ពិន្ទុល្អបំផុត">✓ ' + d.s + '/' + d.m + '</span>');
    });
    if (/(^|\/)index\.html$/.test(page) && !document.getElementById('ec-cont')) {
      var last = null; try { last = JSON.parse(lsGet('ec_last') || 'null'); } catch (e) {}
      var anchor = document.querySelector('.pts');
      if (last && last.p && last.p !== page && anchor) {
        anchor.insertAdjacentHTML('afterend', '<div class="card" id="ec-cont"><div class="grid"><a class="btn main" href="' + esc(ROOT + last.p) + '">▶ Continue where you left off · បន្តរៀន<small>' + esc(last.t || last.p) + '</small></a></div></div>');
      }
    }
    if (page === 'index.html' && !document.getElementById('ec-install') && !window.matchMedia('(display-mode: standalone)').matches) {
      var an = document.querySelector('.pts'), ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      if (an) {
        an.insertAdjacentHTML('afterend', '<div class="card" id="ec-install"><b>📲 Add to home screen · ដាក់លើអេក្រង់ដើម</b><div style="color:#46506a;font-size:15px;margin-top:4px" id="ec-ihint">' +
          (ios ? 'iPhone: tap the Share button, then “Add to Home Screen”.' : 'Android: open the ⋮ menu, then “Add to Home screen” (or “Install app”).') + '</div><div class="grid" id="ec-ibtn" style="display:none;margin-top:8px"><button type="button" class="btn main" id="ec-idoit">📲 Install the app<small>ដំឡើងកម្មវិធី</small></button></div></div>');
        if (window.__ecInstall) showInstall();
      }
    }
  }
  function showInstall() {
    var b = document.getElementById('ec-ibtn'), h = document.getElementById('ec-ihint');
    if (!b || !window.__ecInstall) return;
    b.style.display = ''; if (h) h.style.display = 'none';
    document.getElementById('ec-idoit').onclick = function () { var e = window.__ecInstall; window.__ecInstall = null; e.prompt(); b.style.display = 'none'; };
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__ecInstall = e; showInstall(); });
  function recordLast() {
    if (/^g\d+\/(unit|homework|practice)/.test(page)) lsSet('ec_last', JSON.stringify({ p: page, t: (document.title || '').slice(0, 90) }));
  }
  function addHead() {
    var h = document.head;
    function add(tag, attrs) { var el = document.createElement(tag); for (var k in attrs) el.setAttribute(k, attrs[k]); h.appendChild(el); }
    if (!document.querySelector('link[rel="manifest"]')) add('link', { rel: 'manifest', href: ROOT + 'manifest.webmanifest' });
    if (!document.querySelector('link[rel="apple-touch-icon"]')) add('link', { rel: 'apple-touch-icon', href: ROOT + 'assets/icon-192.png' });
    if (!document.querySelector('meta[name="theme-color"]')) add('meta', { name: 'theme-color', content: '#1F4E8C' });
  }

  /* ---------- "My points": the student sees their own online points this month (PIN asked again, never stored) ---------- */
  function bar_(v, mx) { var p = mx > 0 ? Math.max(0, Math.min(100, Math.round(v / mx * 100))) : 0; return '<div style="height:8px;background:#e3e9f4;border-radius:6px;margin:3px 0 8px"><div style="height:8px;width:' + p + '%;background:#1F4E8C;border-radius:6px"></div></div>'; }
  function openPoints() {
    if (document.getElementById('ec-modal') || !tracked()) return;
    var m = document.createElement('div'); m.id = 'ec-modal';
    m.innerHTML = '<form autocomplete="off"><h2>My points · ពិន្ទុរបស់ខ្ញុំ</h2><div id="ec-pb">'+
      '<label for="ec-pp">Your 4-digit PIN · លេខសម្ងាត់ ៤ខ្ទង់</label><input id="ec-pp" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></div>' +
      '<div class="err" id="ec-pe"></div><div class="row"><button type="submit" id="ec-pg">Show · បង្ហាញ</button><button type="button" class="x" id="ec-px">Close · បិទ</button></div></form>';
    document.body.appendChild(m);
    var f = m.querySelector('form'), pin = f.querySelector('#ec-pp'), body = f.querySelector('#ec-pb'), err = f.querySelector('#ec-pe'), go = f.querySelector('#ec-pg');
    f.querySelector('#ec-px').onclick = function () { m.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault(); err.textContent = '';
      var p = pin.value.replace(/\s+/g, '');
      if (!/^\d{4}$/.test(p)) { err.textContent = 'Type 4 digits · វាយលេខ ៤ខ្ទង់'; return; }
      go.disabled = true; go.textContent = '… ';
      err.style.color = '#46506a'; err.textContent = 'Loading… · កំពុងផ្ទុក…';
      function ask(tries) {
        return jsonp({ action: 'points', cls: profile.cls, id: profile.id, pin: p }, 20000).catch(function (e) {
          if (tries > 0) return ask(tries - 1);                          // one automatic second try (the first call can be a slow "cold start")
          throw e;
        });
      }
      ask(1).then(function (r) {
        err.style.color = ''; err.textContent = '';
        go.disabled = false; go.textContent = 'Refresh · ផ្ទុកថ្មី';
        if (!r || !r.ok) {
          err.textContent = (r && r.error === 'locked') ? 'Wait 15 minutes · សូមរង់ចាំ ១៥នាទី'
            : (r && r.error === 'unknown action') ? 'Not ready yet · មិនទាន់ដំណើរការ' : 'Wrong PIN · លេខសម្ងាត់ខុស';
          return;
        }
        var t = r.targets || {};
        function row(ic, en, km, line, v, mx, bv, bm) { return '<div style="margin-top:10px"><div style="white-space:nowrap;font-size:15px"><b>' + ic + ' ' + en + '</b> · <span>' + km + '</span></div><div style="display:flex;justify-content:space-between;gap:8px;white-space:nowrap;font-size:14px;color:#46506a"><span>' + line + '</span><span><b style="color:#1d2433">' + v + ' / ' + mx + '</b> points</span></div>' + bar_(bv, bm) + '</div>'; }
        body.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px">' +
            '<div style="min-width:0;line-height:1.35"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(r.name) + '</b><span style="color:#46506a;font-size:14px;white-space:nowrap">' + esc(profile.cls) + ' · ' + esc(r.month) + '</span></div>' +
            '<div style="flex:none;text-align:center;background:#EAF1FB;border:2px solid #1F4E8C;border-radius:14px;padding:6px 14px;line-height:1.1"><div style="font-size:34px;font-weight:700;color:#1F4E8C">' + r.rounded + '<span style="font-size:16px;color:#46506a"> / ' + t.totalMax + '</span></div><div style="font-size:12px;color:#46506a;white-space:nowrap">Total · សរុប (' + r.total + ')</div></div></div>' +
          row('⏱', 'Study Duration', 'រយៈពេលរៀន', r.minutes + ' of ' + t.timeMin + ' min', r.timePts, t.timeMax, r.minutes, t.timeMin) +
          row('✍', 'Completed Practices', 'បានធ្វើលំហាត់', r.done + ' done · goal ' + t.practiceN, r.practicePts, t.practiceMax, r.credit, t.practiceN) +
          row('📅', 'Days Visited', 'ចំនួនថ្ងៃប្រើ/ខែ', r.days + ' of ' + t.habitDays + ' days', r.daysPts, t.habitMax, r.days, t.habitDays) +
          '<p style="font-size:13px;color:#46506a;margin:10px 0 0;white-space:nowrap">Updates every hour · ធ្វើបច្ចុប្បន្នភាពរាល់ម៉ោង</p>';
      }).catch(function () { go.disabled = false; go.textContent = 'Try again · ម្ដងទៀត'; err.style.color = ''; err.textContent = 'Slow or offline · សូមព្យាយាមម្ដងទៀត'; });
    };
    if (configured) jsonp({ action: 'classes' }, 20000).catch(function () {});      // wakes the server while the student types the PIN
    setTimeout(function () { pin.focus(); }, 50);
  }

  /* ---------- mini dictionary: a pop-up on lesson / practice / homework pages (the full dictionary is its own page) ---------- */
  var selWord = '';
  function curSel() { var t = ''; try { t = String(window.getSelection ? window.getSelection() : '').replace(/\s+/g, ' ').trim(); } catch (e) {} return t && t.length <= 40 ? t : ''; }
  function openMini() {
    if (document.getElementById('ec-mini')) return;
    var q = curSel() || selWord, qs = q ? '&q=' + encodeURIComponent(q) : '';
    var d = document.createElement('div'); d.id = 'ec-mini';
    d.innerHTML = '<div class="mh"><b>📖 Dictionary · វចនានុក្រម</b><span><a href="' + ROOT + 'dictionary.html' + (q ? '?q=' + encodeURIComponent(q) : '') + '">Full page ↗</a><button type="button" id="ec-mx" aria-label="Close">✕</button></span></div>' +
      '<iframe src="' + ROOT + 'dictionary.html?mini=1' + qs + '" title="Dictionary"></iframe>';
    document.body.appendChild(d);
    var fb = document.getElementById('ec-dbtn'); if (fb) fb.style.display = 'none';
    var fr = d.querySelector('iframe'), shown = q, tm = null, acked = false;
    function onAck(ev) { if (ev.origin === location.origin && ev.data && ev.data.ecack) acked = true; }
    window.addEventListener('message', onAck);
    function follow() {                                               // a new word highlighted on the page -> the dictionary looks it up
      clearTimeout(tm);
      tm = setTimeout(function () {
        var t = curSel().replace(/^[\s"'“”‘’(\[.,;:!?]+|[\s"'“”‘’)\].,;:!?]+$/g, '');
        if (!t || t === shown) return;
        shown = t; selWord = t;
        acked = false;
        try { fr.contentWindow.postMessage({ ecq: t }, location.origin); } catch (e) {}
        setTimeout(function () {                                      // an older saved copy of the dictionary does not answer: open it on the new word instead
          if (!acked && document.getElementById('ec-mini') && shown === t) fr.src = ROOT + 'dictionary.html?mini=1&q=' + encodeURIComponent(t);
        }, 700);
      }, 450);
    }
    document.addEventListener('selectionchange', follow);
    d.querySelector('#ec-mx').onclick = function () { document.removeEventListener('selectionchange', follow); window.removeEventListener('message', onAck); clearTimeout(tm); d.remove(); selWord = ''; if (fb) fb.style.display = ''; };
  }
  function miniButton() {
    if (MINI || !/^g\d+\/(unit|homework|practice)/.test(page) || document.getElementById('ec-dbtn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'ec-dbtn'; b.title = 'Dictionary · វចនានុក្រម'; b.innerHTML = '📖';
    b.onclick = openMini; document.body.appendChild(b);
    document.addEventListener('selectionchange', function () { var t = curSel(); if (t) selWord = t; });
  }

  /* ---------- teacher edit mode (only for the admin check-in, see config.js ADMIN) ---------- */
  function loadEditor() {
    var A = S.ADMIN;
    if (!A || !profile || profile.guest || String(profile.id) !== String(A.id) || String(profile.cls) !== String(A.cls)) return;
    if (!document.querySelector('[data-editable]')) return;
    var sc = document.createElement('script'); sc.src = ROOT + 'assets/edit.js'; sc.setAttribute('data-page', page);
    document.head.appendChild(sc);
  }

  /* ---------- look and feel ---------- */
  var FONT = ROOT + 'assets/fonts/siemreap-khmer-400-normal.woff2';
  var css = '@font-face{font-family:Siemreap;font-style:normal;font-weight:400;font-display:swap;src:url(' + FONT + ') format("woff2");unicode-range:U+1780-17FF,U+19E0-19FF,U+200C-200D,U+25CC}' +
    'html body,html body input,html body select,html body textarea,html body button,html body table,html body td,html body th{font-family:Helvetica,Arial,Siemreap,"Noto Sans Khmer","Khmer OS",sans-serif}' +
    '#ec-bar .z{border:1px solid #1F4E8C;border-radius:6px;padding:1px 8px;text-decoration:none!important;margin-left:4px;font-weight:700;font-size:13px}.ec-tick{display:inline-block;background:#e6f5ec;color:#1B7F4B;border-radius:8px;padding:0 6px;font-size:.8em;font-weight:700;white-space:nowrap}' +
    '#ec-bar{position:sticky;top:0;z-index:2147483000;font:13px/1.35 Helvetica,Arial,sans-serif;background:#EAF1FB;color:#1d2433;border-bottom:1px solid #c5d3ea;padding:5px 10px}' +
    '#ec-bar .r1,#ec-bar .r2{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:3px 10px}#ec-bar .r2{margin-top:4px;color:#46506a}#ec-bar .nv{display:flex;flex-wrap:wrap;align-items:center;gap:3px 12px}#ec-bar .r2 .z{margin-left:6px}' +
    '@media(max-width:560px){#ec-bar .t{display:none}}' +
    '#ec-bar a{color:#1F4E8C;text-decoration:none;font-weight:600}#ec-bar button{font:inherit;border:0;background:none;color:#1F4E8C;text-decoration:underline;cursor:pointer;padding:0}' +
    '#ec-bar .ok{color:#1B7F4B;font-weight:600}#ec-bar .warn{color:#8a5a00}' +
    '#ec-modal{position:fixed;inset:0;background:rgba(15,25,45,.62);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;font-family:Helvetica,Arial,sans-serif}' +
    '#ec-modal form{background:#fff;color:#1d2433;border-radius:14px;max-width:420px;width:100%;padding:20px 20px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3)}' +
    '#ec-modal h2{margin:0 0 4px;font-size:21px;color:#1F4E8C}#ec-modal p{margin:0 0 12px;font-size:15px;color:#46506a}' +
    '#ec-modal label{display:block;font-size:14px;font-weight:700;margin:10px 0 3px}#ec-modal select{width:100%;font-size:17px;padding:9px 10px;border:1px solid #b9c4d8;border-radius:8px;background:#fff}#ec-modal .who{margin-top:12px;padding:12px;border-radius:10px;background:#EAF1FB;font-size:15px;line-height:1.5}#ec-modal .who b{display:block;font-size:20px;color:#1F4E8C;margin:2px 0}#ec-modal .note{margin-top:12px;padding:10px;border-radius:10px;background:#f3f5f9;font-size:14px;color:#46506a}#ec-modal input{width:100%;font-size:17px;padding:9px 10px;border:1px solid #b9c4d8;border-radius:8px}' +
    '#ec-modal .row{display:flex;gap:10px;margin-top:16px;align-items:center}#ec-modal button{font-size:17px;padding:10px 20px;border-radius:8px;border:0;background:#1F4E8C;color:#fff;cursor:pointer}' +
    '#ec-modal .x{background:none;color:#46506a;text-decoration:underline;padding:10px 6px}#ec-modal .err{color:#B3261E;font-size:14px;min-height:18px;margin-top:6px}' +
    '#ec-pill{position:fixed;left:10px;right:10px;bottom:10px;z-index:9999;max-width:460px;margin:0 auto;background:#1b3a8c;color:#fff;border-radius:12px;padding:10px 14px;font:15px/1.4 Helvetica,Arial,sans-serif;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 4px 18px rgba(0,0,0,.3)}' +
    '#ec-pill button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:7px 12px;background:#fff;color:#1b3a8c;cursor:pointer;white-space:nowrap}' +
    '#ec-sent{margin:8px 0;padding:8px 12px;border-radius:10px;background:#e6f5ec;color:#1B7F4B;font-weight:700;font-size:15px}' +
    '#ec-dbtn{position:fixed;right:12px;bottom:76px;z-index:9998;width:52px;height:52px;border-radius:50%;border:0;background:#1F4E8C;color:#fff;font-size:26px;line-height:1;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer;padding:0}' +
    '#ec-mini{position:fixed;left:0;right:0;bottom:0;height:70vh;max-height:640px;z-index:2147483100;background:#fff;border-radius:16px 16px 0 0;box-shadow:0 -6px 30px rgba(0,0,0,.4);display:flex;flex-direction:column;overflow:hidden}' +
    '#ec-mini .mh{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#1b3a8c;color:#fff;font:15px/1.3 Helvetica,Arial,sans-serif}#ec-mini .mh a{color:#fff;margin-right:14px}#ec-mini .mh button{border:0;background:rgba(255,255,255,.18);color:#fff;border-radius:8px;font-size:18px;padding:3px 11px;cursor:pointer}' +
    '#ec-mini iframe{flex:1;border:0;width:100%;background:#fff}@media(min-width:800px){#ec-mini{left:auto;right:16px;bottom:16px;width:430px;height:78vh;border-radius:16px}}' +
    '@media print{#ec-dbtn,#ec-mini{display:none!important}}' +
    '#ec-sel{position:fixed;z-index:2147483050;display:flex;gap:4px;padding:5px 6px;background:#1b3a8c;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.35)}#ec-sel button{border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:9px;font-size:20px;line-height:1;padding:7px 12px;cursor:pointer}' +
    '@media print{#ec-sel{display:none!important}}' +
    '@media print{#ec-bar,#ec-modal,#ec-pill,#ec-sent{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- Back button (an installed app has no browser Back) ---------- */
  function backUrl() { var m = page.match(/^(g\d+)\//); return ROOT + (m ? m[1] + '/' : '') + 'index.html'; }
  function goBack() {
    var same = document.referrer && document.referrer.indexOf(ROOT) === 0, app = false;
    try { app = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) {}
    if (history.length > 1 && (same || app)) history.back(); else location.href = backUrl();
  }
  function lessonUrl() {                                              // practice / homework page -> its lesson page
    var m = page.match(/^(g\d+)\/(?:practice\d+-|homework-)unit(\d+)([a-c]{1,2})\.html$/);
    return m ? ROOT + m[1] + '/unit-' + m[2] + m[3] + '.html' : '';
  }
  function navLinks() {
    var h = page === 'index.html' ? '' : '<button type="button" class="z" id="ec-back" title="Back · ត្រឡប់ក្រោយ">← Back</button> ';
    h += '<a href="' + ROOT + 'index.html" title="Home · ទំព័រដើម">🏠<span class="t"> Home</span></a>';
    var l = lessonUrl(); if (l) h += '<a href="' + l + '" title="Lesson · មេរៀន">📘 Lesson</a>';
    return h + '<a href="' + ROOT + 'dictionary.html" title="Dictionary · វចនានុក្រម">📖<span class="t"> Dictionary</span></a>';
  }
  function wireBack() { var b = document.getElementById('ec-back'); if (b) b.onclick = goBack; }

  var bar = null, pill = null;
  function zoomBtns() { wireBack(); var a = document.getElementById('ec-zm'), b = document.getElementById('ec-zp'); if (a) a.onclick = function () { bumpZoom(-0.1); }; if (b) b.onclick = function () { bumpZoom(0.1); }; }
  function who() { return profile.name ? profile.name : 'ID ' + profile.id; }
  function setStatus(ok, state) {
    var html;
    if (!profile) return;
    if (profile.guest) {
      if (soft) return;                                              // the dictionary stays quiet for guests
      if (!bar) { bar = document.createElement('div'); bar.id = 'ec-bar'; document.body.insertBefore(bar, document.body.firstChild); }
      bar.innerHTML = '<div class="r1"><span class="nv">' + navLinks() + '</span><span><button type="button" class="z" id="ec-zm" title="Smaller text">A−</button><button type="button" class="z" id="ec-zp" title="Bigger text">A+</button></span></div>' +
        '<div class="r2"><span>Guest · ភ្ញៀវ <span class="warn">· not recorded</span></span><button type="button" class="z" id="ec-change">Check in · ចូលប្រើ</button></div>';
      document.getElementById('ec-change').onclick = function () { openModal(true); };
      zoomBtns();
      return;
    }
    var note = !configured ? '<span class="warn">Demo</span>'
      : (state === 'queued' ? '<span class="warn" title="Saved on your phone; it will be sent when you are online">⏳<span class="t"> Will send</span></span>' : '<span class="ok" title="Visit recorded today · ការចូលប្រើបានកត់ត្រា">✓<span class="t"> Recorded</span></span>');
    if (soft) {
      if (!pill) { pill = document.createElement('div'); pill.id = 'ec-pill'; document.body.appendChild(pill); }
      pill.innerHTML = '<span>' + note + '</span>';
      setTimeout(function () { if (pill && pill.parentNode) pill.parentNode.removeChild(pill); pill = null; }, 5000);
      return;
    }
    if (!bar) { bar = document.createElement('div'); bar.id = 'ec-bar'; document.body.insertBefore(bar, document.body.firstChild); }
    html = '<div class="r1"><span class="nv">' + navLinks() + '</span><span><button type="button" class="z" id="ec-zm" title="Smaller text">A−</button><button type="button" class="z" id="ec-zp" title="Bigger text">A+</button></span></div>' +
      '<div class="r2"><span title="ID ' + esc(profile.id) + '"><b>' + esc(who()) + '</b> · ' + esc(profile.cls) + ' &nbsp;' + note + ' &nbsp;<span id="ec-time" title="Study time today · ពេលរៀនថ្ងៃនេះ"></span></span>' +
      '<span><button type="button" class="z" id="ec-pts">My points<span class="t"> · ពិន្ទុ</span></button><button type="button" class="z" id="ec-change">Change<span class="t"> · ប្តូរ</span></button></span></div>';
    bar.innerHTML = html; showTime();
    document.getElementById('ec-change').onclick = function () { openModal(true); };
    document.getElementById('ec-pts').onclick = openPoints;
    zoomBtns();
  }

  /* ---------- check-in: class + school ID. The name comes from the teacher's class list. ---------- */
  function openModal(allowCancel) {
    if (document.getElementById('ec-modal')) return;
    var m = document.createElement('div'); m.id = 'ec-modal';
    var p = (profile && !profile.guest) ? profile : { id: '', cls: '' };
    m.innerHTML = '<form autocomplete="off"><h2>Check in · ចូលប្រើ</h2>' +
      '<p id="ec-intro">Choose your class and type your school ID. You earn your online points when you study here. · ជ្រើសរើសថ្នាក់ និងវាយអត្តលេខរបស់អ្នក។</p>' +
      '<label for="ec-cl">Class · ថ្នាក់</label><select id="ec-cl"></select>' +
      '<div id="ec-idbox"><label for="ec-id">School ID · អត្តលេខ</label><input id="ec-id" inputmode="numeric" maxlength="20" value="' + esc(p.id) + '">' +
      '<label for="ec-pin">PIN (4 digits from your teacher) · លេខសម្ងាត់ ៤ខ្ទង់</label><input id="ec-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></div>' +
      '<div id="ec-who" style="display:none"></div>' +
      '<div class="err" id="ec-err"></div>' +
      '<div class="row"><button type="submit" id="ec-go">Next · បន្ទាប់</button><button type="button" class="x" id="ec-off" style="display:none"></button>' +
      (allowCancel ? '<button type="button" class="x" id="ec-cancel">Cancel</button>' : '') + '</div></form>';
    document.body.appendChild(m);
    var f = m.querySelector('form'), sel = f.querySelector('#ec-cl'), idb = f.querySelector('#ec-idbox'), err = f.querySelector('#ec-err'),
        go = f.querySelector('#ec-go'), off = f.querySelector('#ec-off'), who_ = f.querySelector('#ec-who'), idIn = f.querySelector('#ec-id'), pinIn = f.querySelector('#ec-pin');
    var pending = null, GUEST = '__guest';
    function fillClasses(list) {
      var cur = sel.value || p.cls;
      sel.innerHTML = '<option value="">— Choose · ជ្រើសរើស —</option>' + list.map(function (c) { return '<option value="' + esc(c.cls) + '">' + esc(c.cls) + '</option>'; }).join('') +
        '<option value="' + GUEST + '">Other class / guest · ថ្នាក់ផ្សេង / ភ្ញៀវ</option>';
      sel.value = cur || '';
    }
    fillClasses(classList());
    if (configured) jsonp({ action: 'classes' }, 7000).then(function (r) {
      if (r && r.ok && r.classes && r.classes.length) { lsSet('ec_classes', JSON.stringify(r.classes)); fillClasses(r.classes); }
    }).catch(function () {});
    function reset() { pending = null; who_.style.display = 'none'; idb.style.display = ''; sel.disabled = false; off.style.display = 'none'; go.disabled = false; go.textContent = 'Next · បន្ទាប់'; }
    function sync() {
      err.textContent = '';
      reset();
      if (sel.value === GUEST) { idb.style.display = 'none'; go.textContent = 'Continue as guest · បន្តជាភ្ញៀវ'; who_.style.display = ''; who_.className = 'note'; who_.textContent = 'You can use all the lessons, practices and the dictionary. Your activity is not recorded and gives no points. · សកម្មភាពរបស់អ្នកមិនត្រូវបានកត់ត្រាទេ។'; }
      else who_.style.display = 'none';
    }
    sel.onchange = sync;
    function finish(pr) { profile = pr; lsSet('ec_profile', JSON.stringify(pr)); m.remove(); prefill(); logVisit(); setStatus(true); decorate(); loadEditor(); }
    if (allowCancel) m.querySelector('#ec-cancel').onclick = function () { m.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      err.textContent = '';
      if (pending && pending.name) { finish({ id: pending.id, cls: pending.cls, name: pending.name, no: pending.no, v: 2 }); return; }   // "Yes, that's me"
      var cl = sel.value, id = idIn.value.replace(/\s+/g, ''), pin = pinIn.value.replace(/\s+/g, '');
      if (!cl) { err.textContent = 'Please choose your class. · សូមជ្រើសរើសថ្នាក់។'; return; }
      if (cl === GUEST) { profile = { guest: true, v: 2 }; lsSet('ec_profile', JSON.stringify(profile)); m.remove(); prefill(); setStatus(true); return; }
      if (!/^[A-Za-z0-9\-]{2,20}$/.test(id)) { err.textContent = 'Please type your school ID (numbers). · សូមវាយអត្តលេខរបស់អ្នក។'; return; }
      if (!/^\d{4}$/.test(pin)) { err.textContent = 'Please type your 4-digit PIN. · សូមវាយលេខសម្ងាត់ ៤ខ្ទង់។'; return; }
      if (!configured) { finish({ id: id, cls: cl, name: '', v: 2 }); return; }               // demo mode
      go.disabled = true; go.textContent = 'Checking… · កំពុងពិនិត្យ';
      jsonp({ action: 'lookup', cls: cl, id: id, pin: pin }, 9000).then(function (r) {
        go.disabled = false;
        if (r && r.ok) {
          pending = { id: id, cls: cl, name: r.name, no: r.no };
          idb.style.display = 'none'; sel.disabled = true;
          who_.style.display = ''; who_.className = 'who';
          who_.innerHTML = '<div>Is this you? · តើនេះជាអ្នកមែនទេ?</div><b>' + esc(r.name) + '</b><div>' + esc(cl) + ' · No. ' + esc(r.no) + ' · ID ' + esc(id) + '</div>';
          go.textContent = "Yes, that's me · ត្រឹមត្រូវ";
          off.style.display = ''; off.textContent = 'Not me · មិនមែនខ្ញុំ'; off.onclick = function () { sync(); pinIn.value = ''; idIn.focus(); idIn.select(); };
        } else {
          go.textContent = 'Next · បន្ទាប់';
          err.textContent = (r && r.error === 'locked')
            ? 'Too many wrong tries. Wait 15 minutes, or ask your teacher. · ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំ ១៥នាទី ឬសួរគ្រូ។'
            : 'Class, ID or PIN is not correct. Check them again. · ថ្នាក់ អត្តលេខ ឬលេខសម្ងាត់មិនត្រឹមត្រូវ។';
        }
      }).catch(function () {
        go.disabled = false; go.textContent = 'Try again · ព្យាយាមម្តងទៀត';
        err.textContent = 'Cannot reach the server. Connect to the internet and try again. · មិនអាចភ្ជាប់បានទេ។ សូមភ្ជាប់អ៊ីនធឺណិត រួចព្យាយាមម្តងទៀត។';
      });
    };
    setTimeout(function () { sel.focus(); }, 50);
  }

  /* ---------- practice pages: fill the name boxes, send the score ---------- */
  function prefill() {
    if (!profile || profile.guest) return;
    var n = document.getElementById('name'), c = document.getElementById('cls');
    if (n && c) { n.value = profile.name || ('ID ' + profile.id); c.value = profile.cls; n.readOnly = c.readOnly = true; }
  }
  function hookPractice() {
    var btn = document.getElementById('check');
    if (!btn || !document.getElementById('score')) return;
    btn.addEventListener('click', function () {
      setTimeout(function () {
        var s = document.getElementById('score').textContent || '';
        var m = s.match(/(\d+)\s*\/\s*(\d+)\s*$/);
        if (!m) return;
        recordDone(+m[1], +m[2]);
        var d = (document.getElementById('scd') || {}).textContent || '';
        var box = document.getElementById('ec-sent');
        if (!box) { box = document.createElement('div'); box.id = 'ec-sent'; document.getElementById('scd').parentNode.appendChild(box); }
        box.textContent = '…';
        send('score', { score: +m[1], max: +m[2], detail: d }).then(function (r) {
          box.textContent = r === 'sent' ? '✓ Score sent to your teacher · ពិន្ទុបានផ្ញើទៅគ្រូ'
            : r === 'queued' ? 'Score saved on your phone. It will be sent when you are online.'
            : r === 'demo' ? 'Demo mode: score not saved (teacher has not finished setup).'
            : r === 'guest' ? 'Guest: your score is not sent to a teacher. Check in (top of the page) to earn points.' : 'Please check in first.';
        });
      }, 0);
    });
  }

  /* ---------- select any text: a small bar appears with 🔊 (read it aloud) and 📖 (look it up) ---------- */
  function selTool() {
    var box = null, speaking = false, tm = null, canSay = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
    function selInfo() {
      var sel = window.getSelection ? window.getSelection() : null;
      if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
      var t = String(sel).replace(/\s+/g, ' ').trim();
      if (t.length < 2 || t.length > 500) return null;
      var n = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (n && n.closest && n.closest('input,textarea,select,[contenteditable="true"],#ec-mini,#ec-modal,#ec-sel,#ec-ed,#edlg')) return null;
      var r = sel.getRangeAt(0).getBoundingClientRect();
      if (!r || (!r.width && !r.height)) return null;
      if (r.bottom < 0 || r.top > window.innerHeight) return null;           // the text is scrolled out of view
      return { t: t, r: r };
    }
    function voice(lang) {
      var vs = []; try { vs = speechSynthesis.getVoices() || []; } catch (e) {}
      var pre = lang.slice(0, 2), best = null;
      vs.forEach(function (v) { if (v.lang && v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase()) best = best || v; });
      if (!best) vs.forEach(function (v) { if (v.lang && v.lang.toLowerCase().indexOf(pre) === 0) best = best || v; });
      return best;
    }
    function speak(t) {
      if (!canSay) return;
      try {
        speechSynthesis.cancel();
        var kh = /[ក-៿]/.test(t), lang = kh ? 'km-KH' : 'en-GB';
        var u = new SpeechSynthesisUtterance(t); u.lang = lang; u.rate = kh ? 1 : 0.9;
        var v = voice(lang); if (v) u.voice = v;
        u.onend = u.onerror = function () { speaking = false; paint(); };
        speaking = true; paint(); speechSynthesis.speak(u);
      } catch (e) { speaking = false; }
    }
    function stop() { try { speechSynthesis.cancel(); } catch (e) {} speaking = false; paint(); }
    function paint() { var b = box && box.querySelector('[data-a="say"]'); if (b) b.textContent = speaking ? '⏹' : '🔊'; }
    function hide() { if (box) { box.remove(); box = null; } }
    function show() {
      var i = selInfo(); if (!i) { hide(); return; }
      if (!box) {
        box = document.createElement('div'); box.id = 'ec-sel';
        box.innerHTML = (canSay ? '<button type="button" data-a="say" title="Listen · ស្តាប់" aria-label="Listen">🔊</button>' : '') +
          (!soft && typeof openMini === 'function' ? '<button type="button" data-a="dict" title="Dictionary · វចនានុក្រម" aria-label="Dictionary">📖</button>' : '');
        if (!box.firstChild) { box = null; return; }
        ['mousedown', 'touchstart', 'pointerdown'].forEach(function (ev) { box.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false }); });
        box.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return;
          var cur = selInfo(), t = cur ? cur.t : '';
          if (b.getAttribute('data-a') === 'say') { if (speaking) stop(); else if (t) speak(t); }
          else if (b.getAttribute('data-a') === 'dict') { if (t) selWord = t.slice(0, 40); openMini(); }
        });
        document.body.appendChild(box); paint();
      }
      var db = box.querySelector('[data-a="dict"]'); if (db) db.style.display = i.t.split(' ').length <= 3 ? '' : 'none';      // look-up is for words and short phrases; a sentence is for listening
      var w = box.offsetWidth || 90, h = box.offsetHeight || 40, vw = window.innerWidth, vh = window.innerHeight;
      var left = Math.max(6, Math.min(vw - w - 6, i.r.left + i.r.width / 2 - w / 2));
      var top = i.r.bottom + 10;                                       // below the text: the phone's own Copy menu appears above it
      if (top + h > vh - 6) top = Math.max(6, i.r.top - h - 10);
      box.style.left = left + 'px'; box.style.top = top + 'px';
    }
    function later() { clearTimeout(tm); tm = setTimeout(show, 180); }
    document.addEventListener('selectionchange', later);
    window.addEventListener('scroll', function () { if (box) later(); }, { passive: true });
    window.addEventListener('resize', later);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { stop(); hide(); } });
  }

  /* ---------- start ---------- */
  function start() {
    selTool();
    if (MINI) { addHead(); return; }
    miniButton();
    addHead(); prefill(); hookPractice(); flush(); recordLast(); decorate(); loadEditor();
    if (profile) { logVisit(); setStatus(true); flushTime(); }   // guests: only the small top bar
    else if (soft) {
      pill = document.createElement('div'); pill.id = 'ec-pill';
      pill.innerHTML = '<span>Check in to earn your access points · ចូលប្រើ</span><button type="button">Check in</button>';
      document.body.appendChild(pill);
      pill.querySelector('button').onclick = function () { pill.remove(); pill = null; openModal(true); };
    } else openModal(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register(ROOT + 'sw.js').catch(function () {});
  }
})();
