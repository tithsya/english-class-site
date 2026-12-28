/* Shared by every page: student check-in, visit log, score sending, offline cache. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var me = document.currentScript;
  var soft = me && me.hasAttribute('data-soft');          // dictionary: no blocking pop-up
  var MINI = /[?&]mini=1/.test(location.search);          // the dictionary inside the small pop-up: no tracking, no bar
  var ROOT = new URL('../', me.src).href;                 // site root (this file lives in /assets/)
  var SV = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var ICON = {
    dict: SV('<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>'),
    ask: SV('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.8"/><path d="M12 17h.01"/>'),
    home: SV('<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>'),
    lesson: SV('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
    wall: SV('<path d="M4 5h16v11H10l-4 4v-4H4z"/>'),
    news: '<svg class="np" viewBox="0 0 32 32" aria-hidden="true"><rect x="8" y="4" width="20" height="23" rx="2" fill="#8e98a4"/><rect x="4" y="7" width="20" height="22" rx="2" fill="#eef1f4" stroke="#aab3bd"/><rect x="7" y="10" width="14" height="3.2" rx=".6" fill="#55616e"/><rect x="7" y="15" width="6" height="5.5" rx=".6" fill="#9aa4af"/><rect x="14.5" y="15.2" width="6.5" height="1.5" rx=".6" fill="#9aa4af"/><rect x="14.5" y="18.4" width="6.5" height="1.5" rx=".6" fill="#9aa4af"/><rect x="7" y="22.3" width="14" height="1.5" rx=".6" fill="#9aa4af"/><rect x="7" y="25.3" width="9" height="1.5" rx=".6" fill="#9aa4af"/></svg>'   // a small colour newspaper (the teacher's pick, 22 Dec 2026)
  };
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
    if (q.some(isAdminItem)) { q = q.filter(function (it) { return !isAdminItem(it); }); saveQueue(q); }   // drop test rows queued before this change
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
  function isAdminItem(o) {                                        // the teacher's test check-in (config.js ADMIN): never written to the Log tab
    var A = S.ADMIN;
    return !!(A && o && String(o.id) === String(A.id) && String(o.cls) === String(A.cls));
  }
  function send(type, extra) {
    if (!profile) return Promise.resolve('nobody');
    if (profile.guest) return Promise.resolve('guest');
    if (isAdminItem(profile)) return Promise.resolve('admin');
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
    send('visit').then(function (r) { if (r === 'sent' || r === 'demo' || r === 'queued' || r === 'admin') lsSet(k, '1'); setStatus(true, r); });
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
  // A− / A+ is for the screen only: it sits in @media screen, so every Print (A4) on the site prints at its own fixed size (Dec 25)
  var zst = document.createElement('style'); zst.id = 'ec-zoom-css'; document.head.appendChild(zst);
  function applyZoom() { document.documentElement.style.zoom = ''; zst.textContent = (zoom === 1 ? '' : '@media screen{html{zoom:' + zoom + '}}') + '@media print{html,body{zoom:1!important}}'; }
  window.ecZoomOff = function (on) { zst.disabled = !!on; };           // print code measures pages without the screen size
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
  /* ---------- home page: continue, review reminders (day 3 / 10 / 30) and what is in class now ---------- */
  var OFF = [3, 10, 30], MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function firstKey() { return 'ec_first_' + (profile && !profile.guest ? profile.id : 'guest'); }
  function firstMap() { try { return JSON.parse(lsGet(firstKey()) || '{}'); } catch (e) { return {}; } }
  function dayNum(t) { var p = String(t).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function recordFirst() {                                          // the day a student first opens a lesson starts the 3 / 10 / 30 day reminders
    if (!/^g\d+\/unit-\d+[a-z]+\.html$/.test(page)) return;
    var m = firstMap(); if (!m[page]) { m[page] = today(); lsSet(firstKey(), JSON.stringify(m)); }
  }
  var PG = ['a', 'ab', 'b', 'bc', 'c'], WK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDay(d) { var x = new Date(d * 864e5); return WK[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MON[x.getUTCMonth() + 1]; }
  // Khmer for the calendar and review lists: shown in place of the English while the top-bar ខ្មែរ switch is ON
  var KMON = ['', 'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'], KWK = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
  function kn(v) { return String(v).replace(/\d/g, function (c) { return '០១២៣៤៥៦៧៨៩'.charAt(+c); }); }
  function fmtDayKm(d) { var x = new Date(d * 864e5); return KWK[x.getUTCDay()] + ' ' + kn(x.getUTCDate()) + ' ' + KMON[x.getUTCMonth() + 1]; }
  function sw(en, km) { return km ? '<span class="eno">' + en + '</span><span class="kmo">' + km + '</span>' : en; }
  var CALKM = { 'Peace Day': 'ទិវាសន្តិភាព', 'New Year’s Day': 'ទិវាចូលឆ្នាំសកល', 'Victory over Genocide Day': 'ទិវាជ័យជម្នះលើរបបប្រល័យពូជសាសន៍',
    'International Women’s Day': 'ទិវានារីអន្តរជាតិ', 'Semester 1 marks are added up': 'បូកពិន្ទុឆមាសទី១', 'Short school break (Khmer New Year)': 'វិស្សមកាលខ្លី (ចូលឆ្នាំខ្មែរ)',
    'Khmer New Year (dates not final)': 'បុណ្យចូលឆ្នាំខ្មែរ (ថ្ងៃខែមិនទាន់ច្បាស់)', 'Labour Day': 'ទិវាពលកម្មអន្តរជាតិ', 'King’s Birthday': 'ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្មព្រះមហាក្សត្រ',
    'Queen Mother’s Birthday (date not final)': 'ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្មព្រះវររាជមាតា (ថ្ងៃខែមិនទាន់ច្បាស់)', 'Long school break': 'វិស្សមកាលធំ',
    'Pchum Ben (dates not final)': 'បុណ្យភ្ជុំបិណ្ឌ (ថ្ងៃខែមិនទាន់ច្បាស់)' };
  function calKm(t) {
    if (CALKM[t]) return CALKM[t];
    var m = t.match(/^Monthly test · Grade (.+) · Units (\d+) and (\d+)$/); if (m) return 'ប្រឡងប្រចាំខែ · ថ្នាក់ ' + m[1] + ' · មេរៀនទី ' + kn(m[2]) + ' និង ' + kn(m[3]);
    m = t.match(/^Semester (\d) exam \(Grade (\d+)\)$/); if (m) return 'ប្រឡងឆមាសទី' + kn(m[1]) + ' (ថ្នាក់ទី' + kn(m[2]) + ')';
    return '';
  }
  function inDaysKm(n) { return n === 0 ? 'ថ្ងៃនេះ' : n === 1 ? 'ថ្ងៃស្អែក' : 'ក្នុងរយៈ ' + kn(n) + ' ថ្ងៃទៀត'; }
  function unitAnchors(g) {                                         // the day each unit was finished in class: the lessons of a period are spread over the teacher's class days (Grade 7 Tue+Thu, Grade 9 Fri)
    var O = window.OUTLINE, a = {}, dw = (O && O.days && O.days[g]) || null;
    if (O && O[g]) O[g].forEach(function (P) {
      var s0 = dayNum(P.y + '-' + pad2(P.m) + '-' + (P.h === 1 ? '01' : '15')), e0 = P.h === 1 ? s0 + 13 : dayNum(P.y + '-' + pad2(P.m) + '-01') + new Date(P.y, P.m, 0).getDate() - 1;
      var cd = [], d, ls = [];
      if (dw) for (d = s0; d <= e0; d++) if (dw.indexOf(new Date(d * 864e5).getUTCDay()) >= 0) cd.push(d);
      P.i.forEach(function (x) { if (x.k === 'u') String(x.l).split('-').forEach(function () { ls.push(x.n); }); });
      ls.forEach(function (n, k) { var day = cd.length ? cd[Math.floor(k * cd.length / ls.length)] : s0; if (!(n in a) || day > a[n]) a[n] = day; });
    });
    var f = firstMap(); Object.keys(f).forEach(function (lp) {
      var m = lp.match(/^(g\d+)\/unit-(\d+)/); if (!m || m[1] !== g) return;
      var d = dayNum(f[lp]), n = +m[2]; if (!(n in a) || d < a[n]) a[n] = d;
    });
    return a;
  }
  function reviews(g) {                                             // Practice 1 / 2 / 3 of every unit on the site, due 3 / 10 / 30 days after the unit was taught
    var O = window.OUTLINE, have = (O && O.have && O.have[g]) || [], anc = unitAnchors(g), done = doneMap(), t = dayNum(today()), due = [], next = [];
    have.forEach(function (u) {
      if (!(u in anc)) return;
      var first = true;
      for (var n = 1; n <= 3; n++) {
        var dn = 0; PG.forEach(function (x) { if (done[g + '/practice' + n + '-unit' + u + x + '.html']) dn++; });
        if (dn === PG.length) continue;                              // this practice is finished
        var at = anc[u] + OFF[n - 1], it = { g: g, u: u, n: n, at: at, late: t - at, dn: dn, p: g + '/index.html#u' + u };
        if (it.late >= 0) { if (first) due.push(it); } else next.push(it);
        first = false;
      }
    });
    due.sort(function (a, b) { return a.at - b.at; }); next.sort(function (a, b) { return a.at - b.at; });
    return { due: due, next: next };                                // the home page shows one of each and folds the rest
  }
  function revLabel(it) { return 'Unit ' + it.u + ' · Practice ' + it.n; }
  function myGrades(last) {
    var g = null, pg = page.match(/^(g\d+)\/index\.html$/);
    if (pg) return [pg[1]];                                           // a grade page shows its own grade

    try { var cs = JSON.parse(lsGet('ec_classes') || '[]'); if (profile && profile.cls) cs.forEach(function (c) { if (c.cls === profile.cls && c.grade) g = 'g' + c.grade; }); } catch (e) {}
    if (!g && last && last.p) { var m = last.p.match(/^(g\d+)\//); if (m) g = m[1]; }
    return g ? [g] : ['g7', 'g9'];
  }
  var MONL = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function span(p) { var end = p.h === 1 ? 14 : new Date(p.y, p.m, 0).getDate(); return [p.h === 1 ? 1 : 15, end]; }
  function periodText(p) { var r = span(p); return r[0] + '–' + r[1] + ' ' + MONL[p.m]; }
  function outlineHtml(g) {
    var O = window.OUTLINE; if (!O || !O[g]) return '';
    var d = today().split('-'), y = +d[0], m = +d[1], h = +d[2] <= 14 ? 1 : 2, L = O[g], cur = null, nxt = null, i;
    for (i = 0; i < L.length; i++) if (L[i].y === y && L[i].m === m && L[i].h === h) { cur = L[i]; nxt = L[i + 1] || null; }
    if (!cur) return '';
    var have = (O.have && O.have[g]) || [], li = '';
    cur.i.forEach(function (x) {
      if (x.k === 'ch') li += '<li class="ch">Chapter ' + x.n + ' · ' + esc(x.t) + '</li>';
      else if (x.k === 'note') li += '<li class="nt">' + esc(x.t) + '</li>';
      else {                                                          // lessons by the site's own names: AB / BC (2 sessions a week) or A / B / C (3 sessions); the grade page's buttons switch them
        var l = String(x.l), on = have.indexOf(x.n) >= 0;
        var two = l === '1' ? ['ab'] : l === '2' ? ['bc'] : ['ab', 'bc'], three = l === '1' ? ['a', 'b'] : l === '2' ? ['c'] : ['a', 'b', 'c'];
        var chips = function (L, cl) {
          return '<span class="lk ' + cl + '">' + L.map(function (v) {
            var nm = x.n + v.toUpperCase();
            return on ? '<a class="lc" href="' + ROOT + g + '/unit-' + x.n + v + '.html">' + nm + '</a>' : '<b class="lc">' + nm + '</b>';
          }).join('') + '</span>';
        };
        li += '<li class="ul' + (on ? '' : ' soon') + '"><span class="ut">Unit ' + x.n + ' · ' + esc(x.t) + (on ? '' : ' <em>not on this site yet</em>') + '</span>' + chips(two, 's3hide') + chips(three, 's2hide') + '</li>';
      }
    });
    if (cur.t) li += '<li class="nt">📝 Review and monthly test in these two weeks</li>';
    else if (nxt && nxt.t) li += '<li class="nt">📝 Monthly test: ' + periodText(nxt) + '</li>';
    var dw = (O.days && O.days[g]) || [], cls = dw.length ? ' · ' + dw.map(function (x) { return WK[x]; }).join(' · ') : '';
    return '<section class="pn cls"><h3><span>📅 ' + sw('In class · ' + periodText(cur), 'ក្នុងថ្នាក់ · ' + kn(span(cur)[0]) + '–' + kn(span(cur)[1]) + ' ' + KMON[cur.m]) + '</span><small>' + sw('Grade ' + g.slice(1) + cls, 'ថ្នាក់ទី' + kn(g.slice(1)) + (dw.length ? ' · ' + dw.map(function (x) { return KWK[x]; }).join(' · ') : '')) + '</small></h3><div class="pb">' +
      '<p class="hint">Your teacher teaches these in class. Study ahead or review here.</p><ul>' + li + '</ul></div></section>';
  }
  function loadOutline(cb) {
    if (window.OUTLINE) return cb();
    var sc = document.createElement('script'); sc.src = ROOT + 'assets/outline.js'; sc.onload = cb; sc.onerror = cb; document.head.appendChild(sc);
  }
  var NEWS = {                                                       // newest issue first; add a line here for each new Teen News
    g7: [{ p: 'g7/news-2.html', n: 'Issue 2', img: 'assets/news/cover-2.svg', topic: 'Teens and Social Media', d: '22 Dec 2026', h: 'No social media under 16? Countries make new rules.' }, { p: 'g7/news-1.html', n: 'Issue 1', img: 'assets/news/cover-1.svg', topic: 'English and Jobs and Careers', d: '15 Dec 2026', h: '35,000 jobs at one big fair. What do employers want?' }],
    g9: [{ p: 'g9/news-2.html', n: 'Issue 2', img: 'assets/news/cover-2.svg', topic: 'Teens and Social Media', d: '22 Dec 2026', h: 'Under 16? No account. Do social media bans really work?' }, { p: 'g9/news-1.html', n: 'Issue 1', img: 'assets/news/cover-1.svg', topic: 'English and Jobs and Careers', d: '15 Dec 2026', h: '35,000 jobs, 47,000 people. What are employers really looking for?' }]
  };
  function ourClass(g) {
    var all = NEWS[g] || [], it = all[0]; if (!it) return '';
    var past = all.slice(1).map(function (x) {                       // every older issue, newest first (from the NEWS list above)
      return '<li><a href="' + esc(ROOT + x.p) + '"><b>Teen News ' + esc(x.n) + ' · ' + esc(x.topic) + '</b><span>' + (x.d ? esc(x.d) + ' · ' : '') + esc(x.h) + '</span></a></li>';
    }).join('');
    return '<section class="pn news mag"><a class="nw" href="' + esc(ROOT + it.p) + '"><span class="nwic" title="Teen News">' + ICON.news + '</span>' + (it.img ? '<img src="' + esc(ROOT + it.img) + '" alt="" loading="lazy">' : '') + '<span class="mb"><span class="kk">Interesting News · Teen News ' + esc(it.n) + '</span><b>' + esc(it.h) + '</b><span class="tx2">' + esc(it.topic) + ' · Read · 3 quick questions</span><span class="go2">Read the news ▸</span></span></a>' +
      (past ? '<details class="pastn"><summary>' + ICON.news + ' Past issues (' + (all.length - 1) + ')</summary><ul>' + past + '</ul></details>' : '') + '</section>';
  }
  var KI = { h: '🎉', s: '🏫', c: '📌' };
  function comingUp() {                                             // the next dates from the calendar (holidays, school, our class)
    var L = window.ECCAL; if (!L || !L.length) return '';
    var t = dayNum(today()), rows = [];
    var mine = profile && profile.cls ? 'g' + String(profile.cls).charAt(0) : '';                // a checked-in student sees their own grade's exams
    L.forEach(function (e) { if (e.g && mine && e.g !== mine) return; var a = dayNum(e.a), b = e.b ? dayNum(e.b) : a; if (b >= t) rows.push({ a: a, b: b, e: e }); });
    rows.sort(function (x, y) { return x.a - y.a; });
    if (!rows.length) return '';
    function row(r) {
      var e = r.e, when = r.a === r.b ? fmtDay(r.a) : fmtDay(r.a) + ' – ' + fmtDay(r.b), dd = r.a - t;
      var tag = (r.a <= t && t <= r.b) ? 'now' : dd === 1 ? 'tomorrow' : 'in ' + dd + ' days';
      var link = (e.news ? ' <a class="cn" href="' + esc(ROOT + e.news) + '">📰 Teen News · Grade 7</a>' : '') + (e.newsg9 ? ' <a class="cn" href="' + esc(ROOT + e.newsg9) + '">📰 Teen News · Grade 9</a>' : '');
      var whenK = r.a === r.b ? fmtDayKm(r.a) : fmtDayKm(r.a) + ' – ' + fmtDayKm(r.b), tagK = (r.a <= t && t <= r.b) ? 'ឥឡូវនេះ' : inDaysKm(dd);
      return '<li class="cl"><span class="ci">' + (KI[e.k] || '📌') + '</span><span class="tx"><b>' + sw(esc(e.t), esc(calKm(e.t))) + '</b><small>' + sw(esc(when) + ' · ' + tag, whenK + ' · ' + tagK) + '</small>' + link + '</span></li>';
    }
    var first = rows.slice(0, 3).map(row).join(''), more = rows.slice(3);
    return '<section class="pn cal"><h3><span>📅 ' + sw('Coming up', 'ថ្ងៃខាងមុខ') + '</span><small>' + sw('🎉 holiday · 🏫 school · 📌 our class', '🎉 ថ្ងៃឈប់សម្រាក · 🏫 សាលា · 📌 ថ្នាក់យើង') + '</small></h3><div class="pb"><ul>' + first + '</ul>' +
      (more.length ? '<details class="cm"><summary>' + sw('More dates (' + more.length + ')', 'ថ្ងៃផ្សេងទៀត (' + kn(more.length) + ')') + '</summary><ul>' + more.map(row).join('') + '</ul></details>' : '') + '</div></section>';
  }
  function homeCal() {                                               // the calendar strip lives on the home page
    var old = document.getElementById('ec-cont'); if (old) old.remove();
    var h = comingUp(); if (!h) return;
    var card = document.querySelector('.wrap > .card'); if (!card) return;
    card.insertAdjacentHTML('afterend', '<div id="ec-cont">' + h + '</div>');
  }
  function homeCard() {
    var old = document.getElementById('ec-cont'); if (old) old.remove();
    var last = null; try { last = JSON.parse(lsGet('ec_last') || 'null'); } catch (e) {}
    var g = (page.match(/^(g\d+)\/index\.html$/) || [])[1]; if (!g) return;   // only inside a grade
    var rv = reviews(g), html = '';
    if (last && last.p && last.p !== page && last.p.indexOf(g + '/') === 0)
      html += '<div class="grid"><a class="btn main" href="' + esc(ROOT + last.p) + '">▶ Continue where you left off<small>' + esc(last.t || last.p) + '</small></a></div>';
    html += ourClass(g);
    if (rv.due.length || rv.next.length) {                          // two columns on a big screen: review now | coming up; one item each, the rest folded
      var t0 = dayNum(today());
      var dueLi = function (it) {
        return '<li><a href="' + esc(ROOT + it.p) + '"><b class="dy">Day ' + OFF[it.n - 1] + '</b><span class="tx">' + esc(revLabel(it)) + '<small>' +
          sw((it.late === 0 ? 'due today' : it.late + ' day' + (it.late > 1 ? 's' : '') + ' late') + (it.dn ? ' · ' + it.dn + ' of ' + PG.length + ' done' : ''), (it.late === 0 ? 'ត្រូវធ្វើថ្ងៃនេះ' : 'យឺត ' + kn(it.late) + ' ថ្ងៃ') + (it.dn ? ' · ធ្វើរួច ' + kn(it.dn) + '/' + kn(PG.length) : '')) + '</small></span><span>▸</span></a></li>';
      };
      var nextLi = function (it) {
        var dd = it.at - t0;
        return '<li><a href="' + esc(ROOT + it.p) + '"><b class="dy">Day ' + OFF[it.n - 1] + '</b><span class="tx">' + esc(revLabel(it)) + '<small>' + sw(fmtDay(it.at) + ' · in ' + dd + ' day' + (dd > 1 ? 's' : ''), fmtDayKm(it.at) + ' · ' + inDaysKm(dd)) + '</small></span><span>▸</span></a></li>';
      };
      var col = function (title, list, li, empty) {
        var c = '<div class="rc"><div class="sub">' + title + '</div><ul>' + (list.length ? li(list[0]) : '<li class="nt">' + empty + '</li>') + '</ul>';
        if (list.length > 1) c += '<details class="rm"><summary><span class="o">+ ' + (list.length - 1) + ' more</span><span class="c">Show less</span></summary><ul>' + list.slice(1).map(li).join('') + '</ul></details>';
        return c + '</div>';
      };
      html += '<section class="pn rev"><h3><span>🔔 ' + sw('Review time', 'ពេលរំលឹកមេរៀន') + '</span><small>Practice 1 · 2 · 3 on Day 3 · 10 · 30</small></h3><div class="pb rv2' + (rv.next.length ? ' two' : '') + '">' +
        col(sw('Review now', 'ត្រូវរំលឹកឥឡូវនេះ'), rv.due, dueLi, '✅ Nothing to review today.') + (rv.next.length ? col(sw('Coming up', 'នឹងមកដល់'), rv.next, nextLi, '') : '') + '</div></section>';
    }
    var ol = outlineHtml(g);
    if (ol) html = ol + html;                                        // In class comes first, right under the test banner
    if (!html) return;
    var anchor = document.getElementById('test-banner') || document.querySelector('header.top'); if (!anchor) return;   // a test banner stays at the top
    anchor.insertAdjacentHTML('afterend', '<div id="ec-cont">' + html + '</div>');
  }
  function decorate() {
    var m = doneMap();
    [].forEach.call(document.querySelectorAll('a[href*="practice"], a[href*="homework"]'), function (a) {
      var d = m[keyOf(a.getAttribute('href'))];
      if (d && !a.querySelector('.ec-tick')) a.insertAdjacentHTML('beforeend', ' <span class="ec-tick" title="Best score">✓ ' + d.s + '/' + d.m + '</span>');
    });
    if (/^g\d+\/index\.html$/.test(page)) { homeCard(); if (!window.OUTLINE) loadOutline(homeCard); }   // grade pages only
    if (page === 'index.html') { homeCal(); if (!window.ECCAL) loadOutline(homeCal); }
    if (page === 'index.html' && !document.getElementById('ec-install') && !window.matchMedia('(display-mode: standalone)').matches) {
      var an = document.querySelector('.pts') || document.querySelector('footer'), ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      if (an) {
        an.insertAdjacentHTML('beforebegin', '<div class="card" id="ec-install"><b>📲 Add to home screen</b><div style="color:#46506a;font-size:15px;margin-top:4px" id="ec-ihint">' +
          (ios ? 'iPhone: tap the Share button, then “Add to Home Screen”.' : 'Android: open the ⋮ menu, then “Add to Home screen” (or “Install app”).') + '</div><div class="grid" id="ec-ibtn" style="display:none;margin-top:8px"><button type="button" class="btn main" id="ec-idoit">📲 Install the app</button></div></div>');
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
    recordFirst();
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
  var SHOW_SEM = false;                                               // semester score: hidden until the teacher decides how the semester exam counts
  function tokOk() { return !!(configured && profile && !profile.guest && profile.tok && !(profile.exp && profile.exp < Date.now())); }
  function savePts(r) {                                               // remember the website points for the top bar
    if (!r || !r.ok || !profile) return;
    var mx = r.targets && r.targets.totalMax;
    if (typeof r.rounded !== 'number' || !mx) return;
    lsSet('ec_pts', JSON.stringify({ id: profile.id, cls: profile.cls, v: r.rounded, mx: mx, at: Date.now() }));
    showPts(true);
  }
  var ptsBusy = false;
  function showPts(noFetch) {                                         // top bar: website points this month (only for the checked-in student)
    var el = document.getElementById('ec-wp');
    if (!el || !tracked()) return;
    var c = null; try { c = JSON.parse(lsGet('ec_pts') || 'null'); } catch (e) {}
    if (c && (String(c.id) !== String(profile.id) || String(c.cls) !== String(profile.cls))) c = null;
    el.textContent = c ? '⭐ ' + c.v + '/' + c.mx + ' pts' : '';
    if (noFetch || ptsBusy || !tokOk() || lsGet('ec_pts_off') === today()) return;
    if (c && Date.now() - (c.at || 0) < 30 * 60000) return;            // asks the sheet at most every 30 minutes
    ptsBusy = true;
    api('mypoints').then(function (r) {
      ptsBusy = false;
      if (r && r.ok) savePts(r);
      else if (r && r.error === 'unknown action') lsSet('ec_pts_off', today());   // the sheet's script is older: try again tomorrow
    }, function () { ptsBusy = false; });
  }
  function openPoints() {
    if (document.getElementById('ec-modal') || !tracked()) return;
    var m = document.createElement('div'); m.id = 'ec-modal';
    var pinHtml = '<label for="ec-pp">Your 4-digit PIN</label><input id="ec-pp" type="password" inputmode="numeric" maxlength="4" autocomplete="off">';
    m.innerHTML = '<form autocomplete="off"><h2>My points</h2><div id="ec-pb">' + pinHtml + '</div>' +
      '<div class="err" id="ec-pe"></div><div class="row"><button type="submit" id="ec-pg">Show</button><button type="button" class="x" id="ec-px">Close</button></div></form>';
    document.body.appendChild(m);
    var f = m.querySelector('form'), body = f.querySelector('#ec-pb'), err = f.querySelector('#ec-pe'), go = f.querySelector('#ec-pg');
    var mode = tokOk() ? 'tok' : 'pin';                                 // checked in on this phone: no PIN needed
    f.querySelector('#ec-px').onclick = function () { m.remove(); };
    function toPin(msg) {                                               // falls back to the PIN (older script, or the check-in ran out)
      mode = 'pin';
      body.innerHTML = pinHtml;
      go.disabled = false; go.textContent = 'Show';
      err.style.color = ''; err.textContent = msg || '';
      setTimeout(function () { var pin = body.querySelector('#ec-pp'); if (pin) pin.focus(); }, 50);
    }
    function render(r) {
      var t = r.targets || {};
      function row(ic, en, km, line, v, mx, bv, bm) { return '<div style="margin-top:10px"><div style="white-space:nowrap;font-size:15px"><b>' + ic + ' ' + en + '</b>' + (km ? ' · <span>' + km + '</span>' : '') + '</div><div style="display:flex;justify-content:space-between;gap:8px;white-space:nowrap;font-size:14px;color:#46506a"><span>' + line + '</span><span><b style="color:#1d2433">' + v + ' / ' + mx + '</b> points</span></div>' + bar_(bv, bm) + '</div>'; }
      var site = row('⏱', 'Study Duration', '', r.minutes + ' of ' + t.timeMin + ' min', r.timePts, t.timeMax, r.minutes, t.timeMin) +
        row('✍', 'Completed Practices', '', r.done + ' done · goal ' + t.practiceN, r.practicePts, t.practiceMax, r.credit, t.practiceN) +
        row('📅', 'Days Visited', '', r.days + ' of ' + t.habitDays + ' days', r.daysPts, t.habitMax, r.days, t.habitDays);
      function head_(big, mx, sub) {
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px">' +
          '<div style="min-width:0;line-height:1.35"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(r.name) + '</b><span style="color:#46506a;font-size:14px;white-space:nowrap">' + esc(profile.cls) + ' · ' + esc(r.month) + '</span></div>' +
          '<div style="flex:none;text-align:center;background:#EAF1FB;border:2px solid #1F4E8C;border-radius:14px;padding:6px 14px;line-height:1.1"><div style="font-size:34px;font-weight:700;color:#1F4E8C">' + big + '<span style="font-size:16px;color:#46506a"> / ' + mx + '</span></div><div style="font-size:12px;color:#46506a;white-space:nowrap">' + sub + '</div></div></div>';
      }
      function semester_() {                                            // average of this semester's finished months
        var se = r.semester;
        if (!se || !se.name) return '';
        var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        var list = (se.months || []).map(function (x) { var k = Number(String(x.m).split('-')[1]) - 1; return (MN[k] || esc(x.m)) + ' ' + x.t; }).join(' · ');
        var line = se.avg === null || se.avg === undefined
          ? '<span style="color:#46506a">Shows after your first month this semester is finished</span>'
          : '<span style="color:#46506a">' + list + '</span>';
        return '<div style="margin-top:14px;padding-top:10px;border-top:2px solid #e3e9f4"><div style="display:flex;justify-content:space-between;gap:8px;font-size:15px;white-space:nowrap"><b>🎓 ' + esc(se.name) + ' average</b>' +
          (se.avg === null || se.avg === undefined ? '' : '<span><b style="color:#1d2433">' + se.avg + ' / ' + (se.max || 50) + '</b></span>') + '</div>' +
          '<div style="font-size:13px;margin-top:2px">' + line + '</div></div>';
      }
      var mk = r.marks && r.marks.parts;
      if (!mk) {                                                        // the sheet sends website points only
        body.innerHTML = head_(r.rounded, t.totalMax, 'Total (' + r.total + ')') + site +
          '<p style="font-size:13px;color:#46506a;margin:10px 0 0;white-space:nowrap">Updates every hour</p>' + (SHOW_SEM ? semester_() : '');
      } else {                                                          // the whole monthly score: teacher marks + website points
        var P = {}; mk.forEach(function (x) { P[x.key] = x; });
        function part(ic, en, x) {
          if (!x) return '';
          var has = typeof x.v === 'number';
          return row(ic, en, '', has ? '' : 'Not marked yet', has ? x.v : '–', x.max, has ? x.v : 0, x.max);
        }
        var siteMax = r.marks.siteMax || t.totalMax, sum = Number(r.rounded) || 0, base = siteMax, missing = 0;
        ['hw', 'ws', 'test'].forEach(function (k) { if (!P[k]) return; base += P[k].max; if (typeof P[k].v === 'number') sum += P[k].v; else missing++; });
        var bon = P.bonus && typeof P.bonus.v === 'number' ? P.bonus.v : 0;
        sum = Math.round((sum + bon) * 10) / 10;
        body.innerHTML = head_(sum, base, missing ? 'Score so far' : 'Monthly score') +
          part('📝', 'Homework (on paper)', P.hw) +
          part('📓', 'Unit notes', P.ws) +
          part('🧪', 'Monthly test', P.test) +
          row('💻', 'Website', '', 'Updates every hour', r.rounded, siteMax, r.rounded, siteMax) +
          '<div style="margin:-4px 0 0 14px;padding-left:10px;border-left:3px solid #e3e9f4;font-size:13px">' + site + '</div>' +
          (P.bonus ? row('⭐', 'Good manners bonus', '', bon ? '' : 'Not given yet', '+' + bon, P.bonus.max, bon, P.bonus.max) : '') +
          (SHOW_SEM ? semester_() : '');
      }
      savePts(r);
    }
    function load() {
      err.textContent = '';
      var p = '';
      if (mode === 'pin') {
        var pin = body.querySelector('#ec-pp');
        p = pin ? pin.value.replace(/\s+/g, '') : '';
        if (!/^\d{4}$/.test(p)) { err.textContent = 'Type 4 digits'; return; }
      }
      go.disabled = true; go.textContent = '… ';
      err.style.color = '#46506a'; err.textContent = 'Loading…';
      function ask(tries) {
        var q = mode === 'tok' ? api('mypoints') : jsonp({ action: 'points', cls: profile.cls, id: profile.id, pin: p }, 20000);
        return q.catch(function (e) {
          if (tries > 0) return ask(tries - 1);                          // one automatic second try (the first call can be a slow "cold start")
          throw e;
        });
      }
      var was = mode;
      ask(was === 'tok' ? 0 : 1).then(function (r) {
        err.style.color = ''; err.textContent = '';
        go.disabled = false; go.textContent = 'Refresh';
        if (!r || !r.ok) {
          if (was === 'tok') {
            if (r && r.error === 'unknown action') lsSet('ec_pts_off', today());
            toPin(r && (r.error === 'login' || r.error === 'expired') ? 'Type your PIN to see your points' : '');
            return;
          }
          err.textContent = (r && r.error === 'locked') ? 'Wait 15 minutes'
            : (r && r.error === 'unknown action') ? 'Not ready yet' : 'Wrong PIN';
          go.textContent = 'Show';
          return;
        }
        render(r);
      }).catch(function () { go.disabled = false; go.textContent = 'Try again'; err.style.color = ''; err.textContent = 'Slow or offline'; });
    }
    f.onsubmit = function (e) { e.preventDefault(); load(); };
    if (mode === 'tok') { body.innerHTML = ''; load(); }
    else {
      if (configured) jsonp({ action: 'classes' }, 20000).catch(function () {});      // wakes the server while the student types the PIN
      setTimeout(function () { var pin = body.querySelector('#ec-pp'); if (pin) pin.focus(); }, 50);
    }
  }

  /* ---------- mini dictionary: a pop-up on lesson / practice / homework pages (the full dictionary is its own page) ---------- */
  var selWord = '';
  var DICT_V = 185;                                                     // raise this (and ECDict.ver in dictionary.html) when the dictionary changes: phones then download the new one at once
  function dictSrc(q) { return ROOT + 'dictionary.html?mini=1&dv=' + DICT_V + (q ? '&q=' + encodeURIComponent(q.slice(0, 200)) : ''); }
  var gramQ = '';
  window.ecOpenGrammar = function (q) {                                  // a grammar link in a lesson: the pop-up opens on the Grammar tab with that topic
    var m = document.getElementById('ec-mini'), fr = m && m.querySelector('iframe');
    if (fr) { try { fr.contentWindow.postMessage({ ecq: q, ecm: 'grammar' }, location.origin); } catch (e) {} return; }
    gramQ = q; openMini(); gramQ = '';
  };
  function sideOn(on) { document.documentElement.classList.toggle('ec-side', !!on); }
  function curSel() { var t = ''; try { t = String(window.getSelection ? window.getSelection() : '').replace(/\s+/g, ' ').trim(); } catch (e) {} return t && t.length <= 1500 ? t : ''; }
  function autoOn() { try { return localStorage.getItem('dict.auto') !== '0'; } catch (e) { return true; } }
  function ukVoice() {                                                // auto voice: a British female voice, like the dictionary's UK sound button
    var vs = []; try { vs = speechSynthesis.getVoices() || []; } catch (e) {}
    var best = null, bs = -1;
    vs.forEach(function (v) { var l = String(v.lang || '').replace('_', '-').toLowerCase(), n = String(v.name || '').toLowerCase(), sc = 0;
      if (l.indexOf('en') !== 0) return; if (l === 'en-gb') sc += 100; else return;
      if (/sonia|libby|maisie|hazel|susan|serena|kate|stephanie|martha|female|uk english female/.test(n)) sc += 40;
      if (/ryan|thomas|george|daniel|arthur|oliver|male\b/.test(n) && !/female/.test(n)) sc -= 30;
      if (/natural|neural|online|google|premium|enhanced/.test(n)) sc += 20;
      if (sc > bs) { bs = sc; best = v; } });
    return best;
  }
  var lastSaid = '';
  window.addEventListener('message', function (ev) { if (ev.origin === location.origin && ev.data && ev.data.ecreplay) autoSay(curSel() || lastSaid); });   // 🔊 turned back ON in the pop-up: read the highlighted words again
  function autoSay(t) {
    if (t) lastSaid = String(t);
    if (!autoOn() || !t || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance !== 'function') return;
    var v = ukVoice(); if (!v) { if (window.ECSpeak) window.ECSpeak.say(String(t).slice(0, 600)); return; }   // no British voice on this device: the usual voice
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(String(t).slice(0, 600)); u.voice = v; u.lang = v.lang; u.rate = .9;
      clearTimeout(autoSay.tm); autoSay.tm = setTimeout(function () { try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) {} }, 60); } catch (e) {}   // speaking in the same moment as cancel() can be dropped or stall in Chrome / Edge
  }   // auto voice: read aloud what the student selected (the switch is in the pop-up)
  function sizable(d) {                                                // drag the blue bar up or down to make the pop-up taller or shorter (not the side panel on wide screens)
    var mh = d.querySelector('.mh'), fr = d.querySelector('iframe'), side = function () { return window.innerWidth >= 1100; };
    var clamp = function (h) { return Math.max(150, Math.min(window.innerHeight - 50, h)); };
    try { var f = parseFloat(localStorage.getItem('ec_mini_h')); if (f > 0.15 && f < 1 && !side()) { d.style.height = clamp(f * window.innerHeight) + 'px'; d.style.maxHeight = 'none'; } } catch (e) {}
    var y0 = 0, h0 = 0, on = false;
    mh.addEventListener('pointerdown', function (e) {
      if (side() || e.target.closest('a,button')) return;
      on = true; y0 = e.clientY; h0 = d.getBoundingClientRect().height; fr.style.pointerEvents = 'none';
      try { mh.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
    });
    mh.addEventListener('pointermove', function (e) { if (!on) return; d.style.height = clamp(h0 + (y0 - e.clientY)) + 'px'; d.style.maxHeight = 'none'; });
    var end = function () { if (!on) return; on = false; fr.style.pointerEvents = '';
      try { localStorage.setItem('ec_mini_h', String(d.getBoundingClientRect().height / window.innerHeight)); } catch (x) {} };
    mh.addEventListener('pointerup', end); mh.addEventListener('pointercancel', end);
  }
  function openMini(auto) {
    if (document.getElementById('ec-mini')) return;
    var q = auto === true ? (function () { try { return sessionStorage.getItem('ec_dict_q') || ''; } catch (e) { return ''; } })() : (curSel() || selWord), qs = q ? '&q=' + encodeURIComponent(q.slice(0, 200)) : '';
    var d = document.createElement('div'); d.id = 'ec-mini';
    d.innerHTML = '<div class="mh"><span class="grip" aria-hidden="true"></span><b>📖 Dictionary</b><span><a href="' + ROOT + 'dictionary.html?dv=' + DICT_V + (q ? '&q=' + encodeURIComponent(q.slice(0, 200)) : '') + '">Full page ↗</a><button type="button" id="ec-mx" aria-label="Close">✕</button></span></div>' +
      '<iframe src="' + (gramQ ? dictSrc(gramQ) + '&m=grammar' : dictSrc(q)) + '" title="Dictionary"></iframe>';
    if (auto !== true && q && !gramQ) autoSay(q);
    document.body.appendChild(d); sideOn(true); sizable(d); try { sessionStorage.setItem('ec_dict_open', '1'); } catch (e) {}   // it stays open on the next page until the student closes it
                            // wide screens: a side panel, the page moves left (see #ec-mini css)
    var fb = document.getElementById('ec-dock'); if (fb) fb.style.display = 'none';
    var fr = d.querySelector('iframe'), shown = q, tm = null, acked = false, fixing = false;
    fr.addEventListener('load', function () {                          // an old saved dictionary (old offline helper): update the helper, then load the new one
      var v = 0; try { v = (fr.contentWindow.ECDict || {}).ver || 0; } catch (e) { return; }
      if (v >= DICT_V || fixing || !('serviceWorker' in navigator)) return;
      fixing = true;
      var again = function () { navigator.serviceWorker.removeEventListener('controllerchange', again); if (document.getElementById('ec-mini')) fr.src = dictSrc(shown); };
      navigator.serviceWorker.addEventListener('controllerchange', again);
      navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {});
      setTimeout(again, 9000);
    });
    if (q && q.length > 200) fr.addEventListener('load', function () { try { fr.contentWindow.postMessage({ ecq: q.slice(0, 60), ect: q.slice(0, 1500) }, location.origin); } catch (e) {} });
    fr.addEventListener('load', function () { if (shown && shown !== q) try { fr.contentWindow.postMessage({ ecq: shown.slice(0, 60), ect: shown.slice(0, 1500) }, location.origin); } catch (e) {} });   // a word picked while the dictionary was still loading
    function onAck(ev) { if (ev.origin === location.origin && ev.data && ev.data.ecack) acked = true; }
    window.addEventListener('message', onAck);
    function follow() {                                               // a text highlighted on the page -> the pop-up looks it up: one word in English ⇄ ខ្មែរ, two or more words in Phrases
      clearTimeout(tm);
      tm = setTimeout(function () {
        var t = curSel().replace(/^[\s"'“”‘’(\[.,;:!?]+|[\s"'“”‘’)\].,;:!?]+$/g, '');
        if (!t) return;                                                 // the same word again also counts: it brings the pop-up back to its tab
        shown = t; selWord = t;
        acked = false;
        autoSay(curSel() || t);
        try { fr.contentWindow.postMessage({ ecq: t.slice(0, 60), ect: (curSel() || t).slice(0, 1500) }, location.origin); } catch (e) {}
        setTimeout(function () {                                      // an older saved copy of the dictionary does not answer: open it on the new text instead
          var v = -1; try { v = fr.contentWindow.ECDict ? (fr.contentWindow.ECDict.ver || 0) : -1; } catch (e) {}
          if (!acked && document.getElementById('ec-mini') && shown === t && v >= 0 && v < DICT_V) fr.src = dictSrc(t);   // only a really old copy; a copy that is still loading is left alone (reloading it froze slow phones)
        }, 700);
      }, 450);
    }
    document.addEventListener('selectionchange', follow);
    d.querySelector('.mh a').addEventListener('click', function () {   // Full page: open on what the pop-up shows now (word, phrase or grammar topic)
      var st = null; try { st = fr.contentWindow.ECDict && fr.contentWindow.ECDict.state && fr.contentWindow.ECDict.state(); } catch (e) {}
      if (!st) return;
      this.href = ROOT + 'dictionary.html?dv=' + DICT_V + (st.q ? '&q=' + encodeURIComponent(String(st.q).slice(0, 200)) : '') + (st.m === 'grammar' ? '&m=grammar' : '') + (st.m && st.m !== 'dictionary' ? '#' + st.m : '');
    });
    d.querySelector('#ec-mx').onclick = function () { document.removeEventListener('selectionchange', follow); window.removeEventListener('message', onAck); clearTimeout(tm); d.remove(); sideOn(false); selWord = ''; try { sessionStorage.removeItem('ec_dict_open'); sessionStorage.removeItem('ec_dict_q'); } catch (e) {} if (fb) fb.style.display = ''; };
  }

  function dock() {                                                     // the bar at the bottom: Dictionary, Ask the teacher, Class Wall
    var d = document.getElementById('ec-dock');
    if (!d) { d = document.createElement('div'); d.id = 'ec-dock'; document.body.appendChild(d); document.body.classList.add('ec-has-dock'); }
    return d;
  }
  function undock() { var d = document.getElementById('ec-dock'); if (d && !d.children.length) { d.remove(); document.body.classList.remove('ec-has-dock'); } }
  function miniButton() {
    if (MINI || /^dictionary/.test(page) || document.getElementById('ec-dbtn')) return;   // on every page except the dictionary itself
    var b = document.createElement('button'); b.type = 'button'; b.id = 'ec-dbtn'; b.title = 'Dictionary'; b.innerHTML = ICON.dict + '<span>Dictionary</span>';
    b.onclick = openMini; dock().appendChild(b);
    document.addEventListener('selectionchange', function () { var t = curSel(); if (t) selWord = t; });
    try { if (sessionStorage.getItem('ec_dict_open') === '1') openMini(true); } catch (e) {}   // opened on an earlier page: open it again here
  }

  /* ---------- teacher edit mode (only for the admin check-in, see config.js ADMIN) ---------- */
  function loadEditor() {
    var A = S.ADMIN;
    if (!A || !profile || profile.guest || String(profile.id) !== String(A.id) || String(profile.cls) !== String(A.cls)) return;
    if (!/^(dictionary|wall)\.html$/.test(page) && !document.getElementById('ec-fxjs')) {   // "Fix words" on every page (assets/fix.js)
      var fx = document.createElement('script'); fx.id = 'ec-fxjs'; fx.src = ROOT + 'assets/fix.js'; fx.setAttribute('data-page', page);
      document.head.appendChild(fx);
    }
    if (!document.querySelector('[data-editable]') || document.getElementById('ec-edjs')) return;
    var sc = document.createElement('script'); sc.id = 'ec-edjs'; sc.src = ROOT + 'assets/edit.js'; sc.setAttribute('data-page', page);
    document.head.appendChild(sc);
  }

  /* ---------- Khmer help chips on lessons, practices and homework (assets/km.js) ---------- */
  function loadKm() {
    if (!document.querySelector('.lesson, #app')) return;
    var sc = document.createElement('script'); sc.src = ROOT + 'assets/km.js'; document.head.appendChild(sc);
  }

  /* ---------- look and feel ---------- */
  var FONT = ROOT + 'assets/fonts/siemreap-khmer-400-normal.woff2';
  var css = '@font-face{font-family:Siemreap;font-style:normal;font-weight:400;font-display:swap;src:url(' + FONT + ') format("woff2");unicode-range:U+1780-17FF,U+19E0-19FF,U+200C-200D,U+25CC}' +
    'html body,html body input,html body select,html body textarea,html body button,html body table,html body td,html body th{font-family:Helvetica,Arial,Siemreap,"Noto Sans Khmer","Khmer OS",sans-serif}' +
    '#ec-cont .pn{background:#fff;border:1px solid #d0d7e2;border-radius:12px;margin:12px 0;overflow:hidden}#ec-cont .pn h3{margin:0;padding:8px 14px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:0 10px;font-size:16px;line-height:1.3}#ec-cont .pn h3 small{font-weight:400;font-size:13px}#ec-cont .pn.rev h3{background:#fff4d6;color:#6f5200;border-bottom:1px solid #f0dc9a}#ec-cont .pn.cal h3{background:#fdf0e6;color:#8a4b12;border-bottom:1px solid #f1d2b3}#ec-cont li.cl{display:flex;gap:10px;align-items:flex-start;background:#fffaf5;border:1px solid #f1d9bf;border-radius:9px;padding:7px 10px}#ec-cont li.cl .ci{font-size:20px;line-height:1.2}#ec-cont li.cl b{font-size:15.5px}#ec-cont li.cl a.cn{display:inline-block;margin-top:3px;font-size:13.5px;font-weight:700;color:#1F4E8C;text-decoration:none}#ec-cont details.cm{margin-top:6px}#ec-cont details.cm summary{cursor:pointer;font-weight:700;color:#8a4b12;font-size:14px;margin-bottom:4px}#ec-cont .pn.news h3{background:#eaf1fb;color:#1F4E8C;border-bottom:1px solid #b7cdee}#ec-cont details.pastn{padding:2px 14px 8px;background:#fff;border-radius:0 0 16px 16px;margin-top:-6px;border-top:1px solid #e6ebf3}#ec-cont details.pastn summary{cursor:pointer;font-weight:700;color:#1F4E8C;font-size:14.5px;padding:6px 0;list-style-position:inside}#ec-cont details.pastn ul{margin:4px 0 0;padding:0;list-style:none}#ec-cont details.pastn li{margin:6px 0}#ec-cont details.pastn a{display:block;text-decoration:none;color:#1d2433;background:#f4f7fc;border:1px solid #d6e2f3;border-radius:10px;padding:8px 10px}#ec-cont details.pastn a b{display:block;font-size:15px;color:#1F4E8C}#ec-cont details.pastn li a span{display:block;font-size:13.5px;color:#46506a;font-weight:400;margin-top:2px}#ec-cont details.pastn[open]{padding-bottom:12px}#ec-cont .pn.mag a.nw{position:relative}#ec-cont .nwic{position:absolute;left:12px;top:12px;z-index:1;width:42px;height:42px;border-radius:12px;background:#fff;color:#1F4E8C;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.18)}#ec-cont .nwic svg.np{width:32px;height:32px}#ec-cont details.pastn summary svg.np{width:24px;height:24px;vertical-align:-6px;margin:0 3px}#ec-cont a.nw{display:block;text-decoration:none;color:#1d2433;background:#fffdf3;border:2px solid #e6c34a;border-radius:10px;padding:9px 12px}#ec-cont a.nw b{display:block;font-size:17px;line-height:1.35}#ec-cont a.nw .tx2{display:block;font-size:13px;color:#46506a;margin-top:2px}#ec-cont a.nw .go2{display:inline-block;margin-top:6px;font-weight:700;color:#1F4E8C;font-size:14.5px}#ec-cont .pn.cls h3{background:#e4f5ea;color:#1d6b35;border-bottom:1px solid #b8e0c4}#ec-cont .pb{padding:6px 12px 10px}#ec-cont .hint{margin:2px 0 4px;font-size:13px;color:#46506a}#ec-cont ul{margin:2px 0;padding:0;list-style:none}#ec-cont li{margin:4px 0}#ec-cont li.sub{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#6f5200;font-weight:700;margin-top:10px}' +
    '#ec-cont li a,#ec-cont li.soon{display:flex;align-items:center;justify-content:space-between;gap:8px;text-decoration:none;color:#1d2433;background:#f3f7fd;border:1px solid #cfdcf0;border-radius:9px;padding:7px 10px;font-size:15px}#ec-cont li a span:last-child{color:#1F4E8C;font-weight:700}#ec-cont li.soon{background:#f7f7f7;border-color:#e2e2e2;color:#6b7280}#ec-cont li.soon em{font-size:12px;white-space:nowrap}' +
    '#ec-cont li.ch{font-weight:700;color:#1F4E8C;margin-top:8px}#ec-cont li.nt{font-size:14px;color:#46506a}#ec-cont .tx{flex:1}#ec-cont .tx small{display:block;color:#46506a;font-size:13px}#ec-cont .dy{background:#fff3a0;color:#5a4a00;border-radius:8px;padding:1px 8px;font-size:13px;white-space:nowrap}' +
    '#ec-bar .z{border:1px solid #1F4E8C;border-radius:6px;padding:1px 8px;text-decoration:none!important;margin-left:4px;font-weight:700;font-size:13px}.ec-tick{display:inline-block;background:#e6f5ec;color:#1B7F4B;border-radius:8px;padding:0 6px;font-size:.8em;font-weight:700;white-space:nowrap}' +
    '#ec-bar{position:sticky;top:0;z-index:2147483000;font:13px/1.35 Helvetica,Arial,Siemreap,"Noto Sans Khmer","Khmer OS",sans-serif;background:#EAF1FB;color:#1d2433;border-bottom:1px solid #c5d3ea;padding:5px 10px}' +
    '#ec-bar .r1,#ec-bar .r2{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:3px 10px}#ec-bar .r2{margin-top:4px;color:#46506a}#ec-bar .nv{display:flex;flex-wrap:wrap;align-items:center;gap:3px 12px}#ec-bar .r2 .z{margin-left:6px}' +
    '@media(max-width:560px){#ec-bar .t{display:none}}' +
    '#ec-bar #ec-km .km{color:inherit!important;display:inline!important;font-size:1.05em!important;font-weight:700!important;line-height:1.6!important}#ec-bar #ec-km small{color:inherit!important}' +
    '@media(max-width:560px){#ec-bar{padding:4px 8px}#ec-bar .r1{flex-wrap:nowrap;gap:6px}#ec-bar .r1>span{display:flex;align-items:center;flex-wrap:nowrap;gap:4px;min-width:0}#ec-bar .r1>span>*{flex:none}' +
    '#ec-bar .r1 .z{margin-left:0;padding:2px 7px;min-height:30px;display:inline-flex;align-items:center;justify-content:center}#ec-bar #ec-km{padding:2px 7px 3px;min-height:30px}#ec-bar #ec-km small{display:none}' +
    '#ec-bar #ec-km[aria-pressed="false"]{opacity:.85}}@media(max-width:340px){#ec-bar .r1 .z{padding:2px 5px}}' +
    '@media(max-width:560px){#ec-bar .r2{flex-wrap:nowrap;gap:6px}#ec-bar .r2>span:last-child{flex:none;display:flex;gap:4px}#ec-bar .r2 .z{margin-left:0}' +
    '#ec-bar .who{display:flex;align-items:center;gap:5px;min-width:0;flex:1 1 auto;white-space:nowrap}#ec-bar .who .nm{min-width:2.5em;max-width:8em;overflow:hidden;text-overflow:ellipsis}#ec-bar .who .cl{flex:none}' +
    '#ec-bar .chip:not(:empty){flex:none;font-size:12px;background:rgba(31,78,140,.08);border-radius:10px;padding:1px 6px}' +
    '#ec-bar:has(#ec-wp:not(:empty)) #ec-pts{display:none}#ec-bar #ec-wp{cursor:pointer}' +
    '#ec-bar .r2 span #ec-change{padding:1px}}' +
    '#ec-bar .z.av{display:inline-flex;align-items:center;gap:5px;padding:1px 9px 1px 2px;border-radius:16px}#ec-bar .avi{width:24px;height:24px;flex:none;border-radius:50%;background:#1F4E8C;color:#fff;font-size:13px;font-weight:700;line-height:1;display:inline-flex;align-items:center;justify-content:center}#ec-bar .avi.g{background:#aab4c3}#ec-bar .avi.emo{font-size:15px;color:inherit}#ec-bar .avi.pic{box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}' +
    '#ec-bar a{color:#1F4E8C;text-decoration:none;font-weight:600}#ec-bar button{font:inherit;border:0;background:none;color:#1F4E8C;text-decoration:underline;cursor:pointer;padding:0}' +
    '#ec-bar .ok{color:#1B7F4B;font-weight:600}#ec-bar .warn{color:#8a5a00}' +
    '#ec-modal{position:fixed;inset:0;background:rgba(15,25,45,.62);z-index:2147483050;display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:Helvetica,Arial,Siemreap,"Noto Sans Khmer","Khmer OS",sans-serif}' +
    '#ec-modal form{margin:auto;flex-shrink:0;background:#fff;color:#1d2433;border-radius:14px;max-width:420px;width:100%;padding:20px 20px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3)}' +
    '#ec-modal h2{margin:0 0 4px;font-size:21px;color:#1F4E8C}#ec-modal p{margin:0 0 12px;font-size:15px;color:#46506a}' +
    '#ec-modal label{display:block;font-size:14px;font-weight:700;margin:10px 0 3px}#ec-modal select{width:100%;font-size:17px;padding:9px 10px;border:1px solid #b9c4d8;border-radius:8px;background:#fff}#ec-modal .who{margin-top:12px;padding:12px;border-radius:10px;background:#EAF1FB;font-size:15px;line-height:1.5}#ec-modal .who b{display:block;font-size:20px;color:#1F4E8C;margin:2px 0}#ec-modal .note{margin-top:12px;padding:10px;border-radius:10px;background:#f3f5f9;font-size:14px;color:#46506a}#ec-modal input{width:100%;font-size:17px;padding:9px 10px;border:1px solid #b9c4d8;border-radius:8px}' +
    '#ec-modal .row{display:flex;gap:10px;margin-top:16px;align-items:center}#ec-modal button{font-size:17px;padding:10px 20px;border-radius:8px;border:0;background:#1F4E8C;color:#fff;cursor:pointer}' +
    '#ec-modal .x{background:none;color:#46506a;text-decoration:underline;padding:10px 6px}#ec-modal .err{color:#B3261E;font-size:14px;min-height:18px;margin-top:6px}' +
    '#ec-pill{position:fixed;left:10px;right:10px;bottom:10px;z-index:9999;max-width:460px;margin:0 auto;background:#1F4E8C;color:#fff;border-radius:12px;padding:10px 14px;font:15px/1.4 Helvetica,Arial,Siemreap,"Noto Sans Khmer","Khmer OS",sans-serif;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 4px 18px rgba(0,0,0,.3)}' +
    '#ec-pill button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:7px 12px;background:#fff;color:#1F4E8C;cursor:pointer;white-space:nowrap}' +
    '#ec-sent{margin:8px 0;padding:8px 12px;border-radius:10px;background:#e6f5ec;color:#1B7F4B;font-weight:700;font-size:15px}' +
    '#ec-mini{position:fixed;left:0;right:0;bottom:0;height:70vh;max-height:640px;z-index:2147483100;background:#fff;border-radius:16px 16px 0 0;box-shadow:0 -6px 30px rgba(0,0,0,.4);display:flex;flex-direction:column;overflow:hidden}' +
    '#ec-mini .mh{position:relative;touch-action:none;cursor:ns-resize;user-select:none;display:flex;justify-content:space-between;align-items:center;padding:10px 10px 4px;background:#1F4E8C;color:#fff;font:15px/1.3 Helvetica,Arial,Siemreap,"Noto Sans Khmer","Khmer OS",sans-serif}#ec-mini .mh .grip{position:absolute;left:50%;top:4px;width:44px;height:4px;margin-left:-22px;border-radius:4px;background:rgba(255,255,255,.55)}#ec-mini .mh a{color:#fff;margin-right:14px}#ec-mini .mh button{border:0;background:rgba(255,255,255,.18);color:#fff;border-radius:8px;font-size:18px;padding:3px 11px;cursor:pointer}' +
    '#ec-mini iframe{flex:1;border:0;width:100%;background:#fff}@media(min-width:800px){#ec-mini{left:auto;right:16px;bottom:16px;width:430px;height:78vh;border-radius:16px}}' +
    '@media screen and (min-width:1100px){#ec-mini .mh{cursor:default;padding:4px 10px}#ec-mini .mh .grip{display:none}#ec-mini{top:0;right:0;bottom:0;width:420px;height:auto!important;max-height:none;border-radius:0;box-shadow:-4px 0 18px rgba(0,0,0,.18)}html.ec-side body{padding-right:420px}}' +
'html.ec-read body{font-size:17px}html.ec-read .wrap{max-width:860px}' +
    'html.ec-read .btn,html.ec-read .act,html.ec-read button.main,html.ec-read .go,html.ec-read .ghost{border-radius:12px}' +
    'html.ec-read select{min-height:40px}html.ec-read label.opt{display:inline-flex;align-items:center;min-height:42px;padding:0 4px}html.ec-read .pt label{display:flex;align-items:center;min-height:40px}html.ec-read input[type=radio],html.ec-read input[type=checkbox]{width:20px;height:20px;margin-right:6px;flex:none}' +
    '.kmc{position:relative}.kmc::after{content:"";position:absolute;inset:-12px -8px}' +
    '#ec-dock{position:fixed;left:0;right:0;bottom:0;z-index:9998;display:flex;justify-content:center;padding:0 6px env(safe-area-inset-bottom);background:rgba(255,255,255,.96);border-top:1px solid #e4e9f1;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}' +
    '#ec-dock>*{flex:1 1 0;max-width:200px;height:46px;position:relative;display:flex;align-items:center;justify-content:center;gap:6px;border:0;background:none;color:#1F4E8C;font:600 13px/1 Helvetica,Arial,sans-serif;text-decoration:none;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}' +
    '#ec-dock>*:active{background:#EAF1FB}#ec-dock svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#ec-dbtn{order:1}#ec-askf{order:2}#ec-wallf{order:3}' +
    '#ec-dock>*+*::before{content:"";position:absolute;left:0;top:14px;bottom:14px;width:1px;background:#e4e9f1}' +
    'body.ec-has-dock{padding-bottom:calc(60px + env(safe-area-inset-bottom))}body.ec-has-dock #ec-pill{bottom:calc(56px + env(safe-area-inset-bottom))}body.ec-has-dock #ec-toast{bottom:68px}body.ec-has-dock #ec-ed{bottom:calc(54px + env(safe-area-inset-bottom))}' +
    '#ec-askf i{background:#B3261E;color:#fff;font:700 11px/16px Helvetica,Arial,sans-serif;min-width:16px;height:16px;border-radius:8px;text-align:center;font-style:normal;padding:0 4px}' +
    '#ec-bar{background:#fff;border-bottom:1px solid #e6ebf3}#ec-bar a{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 4px;font-size:15px}#ec-bar svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#ec-bar .z{border:1px solid #c9d6ea;border-radius:8px;font-weight:600;background:#fff}' +
    '.card,#ec-cont .pn{border-color:#e6ebf3;border-radius:14px;box-shadow:0 1px 2px rgba(31,78,140,.05)}header.top{border-radius:14px;padding:14px 18px}header.top h1{font-size:22px}.card h2{font-size:18px}' +
    '#ec-cont .pn h3{background:none!important;border-bottom:0!important;padding:12px 14px 2px;font-size:15px}#ec-cont .pn.news h3,#ec-cont .pn.cls h3{color:#1F4E8C}' +
    '#ec-cont li a,#ec-cont li.soon,#ec-cont li.cl{background:none;border:0;border-radius:0;border-bottom:1px solid #eef1f6;padding:7px 2px}#ec-cont li:last-child>a,#ec-cont li.cl:last-child,#ec-cont li.soon:last-child{border-bottom:0}#ec-cont li.cl .ci{font-size:17px}' +
    '#ec-cont .pn.mag{border:0;background:none;box-shadow:0 2px 10px rgba(31,78,140,.14);border-radius:16px}#ec-cont .pn.mag a.nw{padding:0;border:0;border-radius:16px;overflow:hidden;background:#fff}#ec-cont .pn.mag img{display:block;width:100%;height:auto;aspect-ratio:800/340;object-fit:cover;background:#1F4E8C}#ec-cont .pn.mag .mb{display:block;padding:10px 14px 12px}#ec-cont .pn.mag .kk{display:block;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#B8860B}#ec-cont .pn.mag b{font-size:19px;margin-top:3px}' +
    '#ec-cont a.nw{border:0;border-left:4px solid #e6c34a;border-radius:8px;background:#fffdf3}.btn.main{padding:9px 14px}.btn.main small{font-size:13px}.btn{border-color:#d3def0}' +
    '#ec-cont .rv2{display:grid;grid-template-columns:1fr;gap:0 22px}@media(min-width:700px){#ec-cont .rv2.two{grid-template-columns:1fr 1fr}#ec-cont .rv2.two .rc+.rc{border-left:1px solid #eef1f6;padding-left:18px}}#ec-cont .rc .sub{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#6f5200;font-weight:700;margin-top:8px}' +
    '#ec-cont details.rm summary{list-style:none;cursor:pointer;font-size:14px;font-weight:700;color:#8a6a00;padding:4px 2px}#ec-cont details.rm summary::-webkit-details-marker{display:none}#ec-cont details.rm .c,#ec-cont details.rm[open] .o{display:none}#ec-cont details.rm[open] .c{display:inline}' +
    '#ec-cont .pn.cls{border:2px solid #1d6b35;box-shadow:0 3px 12px rgba(29,107,53,.18)}#ec-cont .pn.cls h3{background:#1d6b35!important;color:#fff!important;padding:11px 14px!important;font-size:18px}#ec-cont .pn.cls h3 small{color:#e4f5ea;font-size:14px}#ec-cont .pn.cls .hint{font-size:14px;color:#1d6b35;margin-top:6px}#ec-cont .pn.cls li a{font-size:16px}' +
    '#ec-cont li.ul{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;border-bottom:1px solid #eef1f6;padding:7px 2px;font-size:16px}#ec-cont li.ul:last-child{border-bottom:0}#ec-cont li.ul .ut{flex:1 1 220px}#ec-cont li.ul em{font-size:12px;color:#6b7280}#ec-cont li.soon.ul{background:none;border:0;border-bottom:1px solid #eef1f6;color:#6b7280}' +
    '#ec-cont .lk{display:flex;flex-wrap:wrap;gap:6px}#ec-cont .lk a.lc,#ec-cont .lk b.lc{display:inline-block;min-width:44px;text-align:center;padding:5px 10px;border-radius:8px;font-size:15px;font-weight:700;text-decoration:none;background:#e4f5ea;color:#1d6b35;border:1px solid #b8e0c4}#ec-cont .lk b.lc{background:#f3f4f6;color:#6b7280;border-color:#e2e2e2}#ec-cont .lk a.lc:hover{background:#1d6b35;color:#fff}' +
    'body.s2 #ec-cont .s2hide,body.s3 #ec-cont .s3hide,body:not(.s2):not(.s3) #ec-cont .s2hide{display:none}' +
    '@media print{#ec-dock,#ec-mini{display:none!important}}' +
    '#ec-toast{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:2147483200;background:#1F4E8C;color:#fff;border-radius:10px;padding:8px 14px;font:14px/1.3 Helvetica,Arial,Siemreap,"Noto Sans Khmer","Khmer OS",sans-serif;white-space:nowrap;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
    '@media print{#ec-bar,#ec-modal,#ec-pill,#ec-sent{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- dark mode for the whole site (same switch as the dictionary: localStorage dict.theme) ---------- */
  var TH = 'dict.theme', isDic = /^dictionary/.test(page);
  function siteDark() { var t = lsGet(TH); if (t === 'dark') return true; if (t === 'light') return false; try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } }
  function applyTheme() {
    var d = siteDark();
    if (isDic) { var t = document.documentElement.getAttribute('data-theme'); if (t) d = t === 'dark'; }
    document.documentElement.classList.toggle('ec-dark', d);
    document.documentElement.classList.toggle('ec-dic', isDic);
    if (typeof inlineDark === 'function') inlineDark();
    var b = document.getElementById('ec-th'); if (b) { b.textContent = d ? '☀' : '☾'; b.title = d ? 'Light mode' : 'Dark mode'; b.setAttribute('aria-label', b.title); }
  }
  function toggleTheme() { lsSet(TH, siteDark() ? 'light' : 'dark'); applyTheme(); }
  function thBtn() { return isDic ? '' : '<button type="button" class="z" id="ec-th" title="Dark mode" aria-label="Dark mode">☾</button>'; }
  window.addEventListener('storage', function (e) { if (e.key === TH) applyTheme(); });
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
  if (isDic && window.MutationObserver) new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  /* Dark colours are worked out from the page's own styles: every light background becomes a dark grey of the same hue,
     every dark text colour becomes a light one, so lesson pages, practices and pop-ups all follow without a hand-made list. */
  var DP = 'html.ec-dark:not(.ec-dic)';   // the dark rules built below sit inside @media screen, so printing is always light (Dec 25)
  function pc(t) { t = t.trim().toLowerCase(); var m;
    if (t === 'white') return [255, 255, 255, 1]; if (t === 'black') return [0, 0, 0, 1];
    if ((m = t.match(/^#([0-9a-f]{3,8})$/))) { var h = m[1]; if (h.length < 6) h = h.split('').map(function (x) { return x + x; }).join(''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16), h.length >= 8 ? parseInt(h.substr(6, 2), 16) / 255 : 1]; }
    if ((m = t.match(/^rgba?\(([^)]*)\)$/))) { var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    return null; }
  function toHsl(r, g, b) { r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
  function toRgb(h, s, l) { function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if (!s) return [l, l, l].map(function (x) { return Math.round(x * 255); }); var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(function (x) { return Math.round(x * 255); }); }
  function mapC(c, role) { var x = toHsl(c[0], c[1], c[2]), H = x[0], S = x[1], L = x[2], S2, L2;
    if (role === 'bg') { if (L >= .5) { L2 = .19 + (1 - L) * .45; S2 = Math.min(S, .6) * .15; if (S2 < .06) { H = .11; S2 = .03; } } else { L2 = Math.max(.26, Math.min(.36, L)); S2 = Math.min(S, .5); } }
    else if (role === 'fg') { if (L >= .62) return 'rgba(' + c.join(',') + ')'; if (S < .25) { S2 = S; L2 = .88 - L * .5; } else if (S > .5 && (H < .03 || H > .97)) { H = .025; S2 = .86; L2 = .68; } else if (H > .63 && H < .86) { H = .11; S2 = .05; L2 = .78; } else { S2 = Math.min(S, .75) * .9; L2 = .93 - L * .55; } }   // reds: a bright warm coral
    else { if (L >= .5) { L2 = .19 + (1 - L) * .85; S2 = Math.min(S, .4) * .25; if (S2 < .05) { H = .11; S2 = .03; } } else { L2 = .5; S2 = S * .5; } }
    var r = toRgb(H, S2, L2); return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + c[3] + ')'; }
  var CRX = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b/gi;
  function roleOf(p) { p = p.trim().toLowerCase(); if (p.indexOf('--') === 0) return null;
    if (p === 'color' || p === 'fill' || p === 'stroke' || p === 'caret-color' || p === 'text-decoration-color' || p === '-webkit-text-fill-color') return 'fg';
    if (p.indexOf('background') === 0) return 'bg'; if (p.indexOf('border') === 0 || p.indexOf('outline') === 0 || p === 'column-rule-color') return 'bd'; return null; }
  var RS = null;
  function rv(v) { if (!RS) RS = getComputedStyle(document.documentElement); var n = 0;
    while (/var\(/.test(v) && n++ < 5) v = v.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*(?:\([^()]*\))?[^()]*))?\)/g, function (m, k, fb) { var x = RS.getPropertyValue(k).trim(); return x || (fb || '').trim(); });
    return v; }
  function mapDecl(prop, val, pass) { var r = roleOf(prop); if (!r || !val) return null; var v = rv(val); if (!CRX.test(v)) return pass ? val : null; CRX.lastIndex = 0;
    return v.replace(CRX, function (t) { var c = pc(t); return c ? mapC(c, r) : t; }); }
  function prefix(sel) { var chrome = /#ec-|\.ec-/.test(sel), P = chrome ? 'html.ec-dark' : DP; sel = sel.trim();
    if (/^:root/.test(sel)) return P + sel.slice(5); if (/^html\b/.test(sel)) return sel.replace(/^html/, P); return P + ' ' + sel; }
  function twin(rule) {
    if (rule.type === 4) { if (/print/.test(rule.media.mediaText) && !/screen/.test(rule.media.mediaText)) return ''; var inner = ''; for (var i = 0; i < rule.cssRules.length; i++) inner += twin(rule.cssRules[i]); return inner ? '@media ' + rule.media.mediaText + '{' + inner + '}' : ''; }
    if (rule.type === 12) { var inn = ''; for (var j = 0; j < rule.cssRules.length; j++) inn += twin(rule.cssRules[j]); return inn ? '@supports ' + rule.conditionText + '{' + inn + '}' : ''; }
    if (rule.type !== 1 || !rule.selectorText) return '';
    var out = [], parts = rule.style.cssText.split(/;(?![^(]*\))/);
    parts.forEach(function (d) { var k = d.indexOf(':'); if (k < 0) return; var prop = d.slice(0, k), val = d.slice(k + 1).trim(), imp = /!\s*important\s*$/i.test(val); if (imp) val = val.replace(/!\s*important\s*$/i, '').trim();
      var m = mapDecl(prop, val, true); if (m) out.push(prop.trim() + ':' + m + (imp ? '!important' : '')); });
    if (!out.length) return ''; var sels = rule.selectorText.split(/,(?![^(]*\))/).map(prefix).join(','); return sels + '{' + out.join(';') + '}'; }
  var dst = document.createElement('style'); dst.id = 'ec-dark-css'; var lastN = -1;
  function buildDark() { RS = null; var css = DP + '{color-scheme:dark}' + DP + ' img{filter:brightness(.92)}';
    for (var i = 0; i < document.styleSheets.length; i++) { var sh = document.styleSheets[i]; if (sh.ownerNode === dst) continue; var rs; try { rs = sh.cssRules; } catch (e) { continue; } if (!rs) continue;
      for (var j = 0; j < rs.length; j++) { try { css += twin(rs[j]); } catch (e) {} } }
    css += DP + ' body{background:#262624!important}' + DP + ' .lesson h2{border-left:3px solid #8ab4f8!important;padding-left:8px}' + DP + ' .lesson h1 span,' + DP + ' .lesson .kicker span{text-decoration-color:#8ab4f8!important}'; dst.textContent = '@media screen{' + css + '}'; if (!dst.parentNode) document.head.appendChild(dst); lastN = document.styleSheets.length; }
  /* colours written straight into the lesson pages (style="color:#333399") */
  function inlineDark(root) { var on = document.documentElement.classList.contains('ec-dark') && !isDic;
    var els = (root || document).querySelectorAll ? (root || document).querySelectorAll('[style]') : []; if (root && root.getAttribute && root.getAttribute('style') !== null) els = [root].concat([].slice.call(els));
    [].forEach.call(els, function (el) { if (el.closest && el.closest('#ec-mini')) return;
      if (on) { if (el.hasAttribute('data-ecl')) return; var st = el.getAttribute('style') || '', out = st, ch = false;
        out = st.replace(/(^|;)\s*([a-z-]+)\s*:\s*([^;]*)/gi, function (m, a, prop, val) { var imp = /!important/i.test(val), v = val.replace(/!important/i, '').trim(), hd = el.closest('h1,h2,h3,h4,.kicker'), mm = /^background/i.test(prop) && hd ? 'transparent' : /^color$/i.test(prop.trim()) && hd && el.closest('.lesson') ? (el.closest('.kicker') ? 'rgba(178,175,168,1)' : '#8ab4f8') : mapDecl(prop, v); if (!mm) return m; ch = true; return a + prop + ':' + mm + (imp ? '!important' : ''); });
        if (ch) { el.setAttribute('data-ecl', st); el.setAttribute('style', out); } }
      else if (el.hasAttribute('data-ecl')) { el.setAttribute('style', el.getAttribute('data-ecl')); el.removeAttribute('data-ecl'); } }); }
  var reb = null; function soon() { clearTimeout(reb); reb = setTimeout(function () { if (document.styleSheets.length !== lastN) buildDark(); inlineDark(); }, 250); }
  buildDark();
  if (window.MutationObserver) new MutationObserver(function (ms) { var on = document.documentElement.classList.contains('ec-dark'); ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'STYLE' || n.tagName === 'LINK') soon(); else if (on) inlineDark(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('load', function () { buildDark(); inlineDark(); });
  setTimeout(soon, 1500);
  applyTheme();
  if (/^g\d+\/(unit-|practice|homework|news)|^wall\.html$/.test(page)) document.documentElement.classList.add('ec-read');   // one reading size, width and button shape on these pages

  /* ---------- Back button (an installed app has no browser Back) ---------- */
  function backUrl() { var m = page.match(/^(g\d+)\//); return ROOT + (m ? m[1] + '/' : '') + 'index.html'; }
  function goBack() {
    var same = document.referrer && document.referrer.indexOf(ROOT) === 0, app = false;
    try { app = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) {}
    try { sessionStorage.setItem('ec_goback', String(Date.now())); } catch (e) {}   // the grade page then opens where the student left it
    if (history.length > 1 && (same || app)) history.back(); else location.href = backUrl();
  }
  function lessonUrl() {                                              // practice / homework page -> its lesson page
    var m = page.match(/^(g\d+)\/(?:practice\d+-|homework-)unit(\d+)([a-c]{1,2})\.html$/);
    return m ? ROOT + m[1] + '/unit-' + m[2] + m[3] + '.html' : '';
  }
  function navLinks() {
    var h = page === 'index.html' ? '' : '<button type="button" class="z" id="ec-back" title="Back">←<span class="t"> Back</span></button> ';
    h += '<a href="' + ROOT + 'index.html" title="Home">' + ICON.home + '<span class="t"> Home</span></a>';
    var l = lessonUrl(); if (l) h += '<a href="' + l + '" title="Lesson">' + ICON.lesson + ' Lesson</a>';
    return h;                                                       // the Dictionary lives in the bottom bar now
  }
  function wireBack() {
    var b = document.getElementById('ec-back'); if (b) b.onclick = goBack;
    var d = document.getElementById('ec-dic');                        // on lesson / practice / homework pages the dictionary opens as a small pop-up
    if (d && !/^dictionary/.test(page)) d.onclick = function (e) { e.preventDefault(); openMini(); };
  }

  var bar = null, pill = null;
  function zoomBtns() { wireBack(); var th = document.getElementById('ec-th'); if (th) th.onclick = toggleTheme; applyTheme(); var a = document.getElementById('ec-zm'), b = document.getElementById('ec-zp'); if (a) a.onclick = function () { bumpZoom(-0.1); }; if (b) b.onclick = function () { bumpZoom(0.1); }; }
  function who() { return profile.name ? profile.name : 'ID ' + profile.id; }
  function given() { var w = String(who()).trim().split(/\s+/); return w[w.length - 1] || who(); }   // Khmer names put the family name first: keep the last word
  // the round picture in the top bar: the avatar the student chose on the Class Wall (animal, or the photo the teacher accepted); first letter if none is saved on this phone yet
  var AV_AN = ['🐶','🐱','🐰','🐼','🦊','🐯','🐨','🐸','🐵','🦁','🐮','🐷','🐥','🦄','🐙','🐢','🐬','🦋','🐝','🐞','🦉','🐘','🦒','🐳'];
  var AV_CO = ['#FFD0CC','#FFDDB8','#FFF0A8','#DDF0A8','#BFEBC6','#B3EADF','#BFE3F8','#BFD0F8','#D6C4F3','#F8C6E2','#E3CDB8','#D5DAE4'];
  function topAv() {
    var W = null; try { W = JSON.parse(lsGet('ec_wallc_' + (profile && profile.id || '')) || 'null'); } catch (e) {}
    var k = W && String(W.av || ''), m = k && k.match(/^a(\d+)c(\d+)$/), pm = k && k.match(/^p(\d+)$/);
    if (pm && W.nick) { var d = lsGet('ec_ph_' + (profile.cls || '') + '_' + W.nick + '_' + pm[1]); if (d) return '<span class="avi pic" style="background:#e8eef8 url(data:image/jpeg;base64,' + d + ') center/cover"></span>'; }
    if (m && AV_AN[+m[1] - 1]) return '<span class="avi emo" style="background:' + (AV_CO[+m[2] - 1] || AV_CO[0]) + '">' + AV_AN[+m[1] - 1] + '</span>';
    return '<span class="avi">' + esc((Array.from(String(given()).trim())[0] || '?').toUpperCase()) + '</span>';
  }
  window.ECTopAv = function () { if (!profile || profile.guest) return; ['#ec-change .avi', '#ec-who .avi'].forEach(function (q) { var a = document.querySelector(q); if (a) { var t = document.createElement('span'); t.innerHTML = topAv(); a.parentNode.replaceChild(t.firstChild, a); } }); };
  function setStatus(ok, state) {
    var html;
    if (!profile) return;
    if (profile.guest) {
      if (!bar) { bar = document.createElement('div'); bar.id = 'ec-bar'; document.body.insertBefore(bar, document.body.firstChild); }
      bar.innerHTML = '<div class="r1"><span class="nv">' + navLinks() + '</span><span>' + thBtn() + '<button type="button" class="z" id="ec-zm" title="Smaller text">A−</button><button type="button" class="z" id="ec-zp" title="Bigger text">A+</button></span></div>' +
        '<div class="r2"><span>Guest<span class="warn">· not recorded</span></span><button type="button" class="z av" id="ec-change" title="Check in"><span class="avi g"><svg viewBox="0 0 24 24" width="16" height="16" fill="#fff" aria-hidden="true"><circle cx="12" cy="9" r="4.2"/><path d="M4 20.5c.8-4 4-6.2 8-6.2s7.2 2.2 8 6.2z"/></svg></span>Check in</button></div>';
      document.getElementById('ec-change').onclick = function () { openModal(true); };
      zoomBtns();
      return;
    }
    var note = !configured ? '<span class="warn">Demo</span>'
      : isAdminItem(profile) ? '<span class="warn" title="Teacher test check-in: nothing is written to the Log tab">Test<span class="t"> · not logged</span></span>'
      : (state === 'queued' ? '<span class="warn" title="Saved on your phone; it will be sent when you are online">⏳<span class="t"> Will send</span></span>' : '<span class="ok" title="Visit recorded today">✓<span class="t"> Recorded</span></span>');
    if (!bar) { bar = document.createElement('div'); bar.id = 'ec-bar'; document.body.insertBefore(bar, document.body.firstChild); }
    html = '<div class="r1"><span class="nv">' + navLinks() + '</span><span>' + thBtn() + '<button type="button" class="z" id="ec-zm" title="Smaller text">A−</button><button type="button" class="z" id="ec-zp" title="Bigger text">A+</button></span></div>' +
      '<div class="r2"><span class="who" title="' + esc(who()) + ' · ID ' + esc(profile.id) + '"><b class="nm">' + esc(given()) + '</b><span class="cl"> · ' + esc(profile.cls) + '</span> &nbsp;' + note + ' &nbsp;<span id="ec-time" class="chip" title="Study time today"></span> <span id="ec-wp" class="chip" title="Website points this month" style="white-space:nowrap;font-weight:600;color:#1F4E8C"></span></span>' +
      '<span><button type="button" class="z" id="ec-pts">My points<span class="t"></span></button><button type="button" class="z av" id="ec-change" title="Change who is checked in">' + topAv() + '<span class="t">Change</span></button></span></div>';
    bar.innerHTML = html; showTime(); showPts();
    (function () { var w = document.getElementById('ec-wp'), b = document.getElementById('ec-pts'); if (w && b) w.onclick = function () { b.click(); }; })();
    document.getElementById('ec-change').onclick = function () { openModal(true); };
    document.getElementById('ec-pts').onclick = openPoints;
    zoomBtns();
  }

  /* ---------- check-in: class + school ID. The name comes from the teacher's class list. ---------- */
  function openModal(allowCancel) {
    if (document.getElementById('ec-modal')) return;
    var m = document.createElement('div'); m.id = 'ec-modal';
    var p = (profile && !profile.guest) ? profile : { id: '', cls: '' };
    m.innerHTML = '<form autocomplete="off"><h2>Check in</h2>' +
      '<p id="ec-intro">Choose your class and type your school ID. You earn your online points when you study here.</p>' +
      '<label for="ec-cl">Class</label><select id="ec-cl"></select>' +
      '<div id="ec-idbox"><label for="ec-id">School ID</label><input id="ec-id" inputmode="numeric" maxlength="20" value="' + esc(p.id) + '">' +
      '<label for="ec-pin">PIN (4 digits from your teacher)</label><input id="ec-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></div>' +
      '<div id="ec-who" style="display:none"></div>' +
      '<div class="err" id="ec-err"></div>' +
      '<div class="row"><button type="submit" id="ec-go">Next</button><button type="button" class="x" id="ec-off" style="display:none"></button>' +
      (allowCancel ? '<button type="button" class="x" id="ec-cancel">Cancel</button>' : '') + '</div></form>';
    document.body.appendChild(m);
    var f = m.querySelector('form'), sel = f.querySelector('#ec-cl'), idb = f.querySelector('#ec-idbox'), err = f.querySelector('#ec-err'),
        go = f.querySelector('#ec-go'), off = f.querySelector('#ec-off'), who_ = f.querySelector('#ec-who'), idIn = f.querySelector('#ec-id'), pinIn = f.querySelector('#ec-pin');
    var pending = null, GUEST = '__guest';
    function fillClasses(list) {
      var cur = sel.value || p.cls;
      sel.innerHTML = '<option value="">— Choose —</option>' + list.map(function (c) { return '<option value="' + esc(c.cls) + '">' + esc(c.cls) + '</option>'; }).join('') +
        '<option value="' + GUEST + '">Other class / guest</option>';
      sel.value = cur || '';
    }
    fillClasses(classList());
    if (configured) jsonp({ action: 'classes' }, 7000).then(function (r) {
      if (r && r.ok && r.classes && r.classes.length) { lsSet('ec_classes', JSON.stringify(r.classes)); fillClasses(r.classes); }
    }).catch(function () {});
    function reset() { pending = null; who_.style.display = 'none'; idb.style.display = ''; sel.disabled = false; off.style.display = 'none'; go.disabled = false; go.textContent = 'Next'; }
    function sync() {
      err.textContent = '';
      reset();
      if (sel.value === GUEST) { idb.style.display = 'none'; go.textContent = 'Continue as guest'; who_.style.display = ''; who_.className = 'note'; who_.textContent = 'You can use all the lessons, practices and the dictionary. Your activity is not recorded and gives no points.'; }
      else who_.style.display = 'none';
    }
    sel.onchange = sync;
    function finish(pr) { profile = pr; lsSet('ec_profile', JSON.stringify(pr)); m.remove(); prefill(); logVisit(); setStatus(true); recordFirst(); decorate(); loadEditor(); askButton(); try { window.dispatchEvent(new Event('ec-checkin')); } catch (e) {} }
    if (allowCancel) m.querySelector('#ec-cancel').onclick = function () { m.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      err.textContent = '';
      if (pending && pending.name) { finish({ id: pending.id, cls: pending.cls, name: pending.name, no: pending.no, v: 2, tok: pending.tok || '', exp: Date.now() + 13 * 864e5, wall: !!pending.wall, ask: !!pending.ask }); return; }   // "Yes, that's me"
      var cl = sel.value, id = idIn.value.replace(/\s+/g, ''), pin = pinIn.value.replace(/\s+/g, '');
      if (!cl) { err.textContent = 'Please choose your class.'; return; }
      if (cl === GUEST) { profile = { guest: true, v: 2 }; lsSet('ec_profile', JSON.stringify(profile)); m.remove(); prefill(); setStatus(true); return; }
      if (!/^[A-Za-z0-9\-]{2,20}$/.test(id)) { err.textContent = 'Please type your school ID (numbers).'; return; }
      if (!/^\d{4}$/.test(pin)) { err.textContent = 'Please type your 4-digit PIN.'; return; }
      if (!configured) { finish({ id: id, cls: cl, name: '', v: 2 }); return; }               // demo mode
      go.disabled = true; go.textContent = 'Checking…';
      jsonp({ action: 'lookup', cls: cl, id: id, pin: pin }, 9000).then(function (r) {
        go.disabled = false;
        if (r && r.ok) {
          pending = { id: id, cls: cl, name: r.name, no: r.no, tok: r.tok || '', wall: !!r.wall, ask: !!r.ask };
          idb.style.display = 'none'; sel.disabled = true;
          who_.style.display = ''; who_.className = 'who';
          who_.innerHTML = '<div>Is this you?</div><b>' + esc(r.name) + '</b><div>' + esc(cl) + ' · No. ' + esc(r.no) + ' · ID ' + esc(id) + '</div>';
          go.textContent = "Yes, that's me";
          off.style.display = ''; off.textContent = 'Not me'; off.onclick = function () { sync(); pinIn.value = ''; idIn.focus(); idIn.select(); };
        } else {
          go.textContent = 'Next';
          err.textContent = (r && r.error === 'locked')
            ? 'Too many wrong tries. Wait 15 minutes, or ask your teacher.'
            : 'Class, ID or PIN is not correct. Check them again.';
        }
      }).catch(function () {
        go.disabled = false; go.textContent = 'Try again';
        err.textContent = 'Cannot reach the server. Connect to the internet and try again.';
      });
    };
    setTimeout(function () { sel.focus(); }, 50);
  }

  /* ---------- practice pages: fill the name boxes, send the score ---------- */
  function prefill() {
    if (!profile || profile.guest) return;
    var n = document.getElementById('name'), c = document.getElementById('cls');
    if (n && c) { n.value = profile.name || ('ID ' + profile.id); c.value = profile.cls; n.readOnly = c.readOnly = true;
      n.classList.add('ec-hidefld'); c.classList.add('ec-hidefld');        // filled in already: one small line instead of two grey boxes (still sent, still printed)
      if (!document.getElementById('ec-who')) {
        var w = document.createElement('span'); w.id = 'ec-who'; w.innerHTML = (typeof topAv === 'function' ? topAv() : '') + '<span>Signed in as ' + esc(n.value) + ', ' + esc(c.value) + '</span>';
        n.parentNode.insertBefore(w, n);
        var st = document.createElement('style'); st.textContent = '@media screen{.ec-hidefld{display:none!important}}#ec-who{align-self:center;display:inline-flex;align-items:center;gap:6px;font-size:14px;color:#5b6478;margin-right:8px;white-space:nowrap}#ec-who .avi{width:24px;height:24px;flex:none;border-radius:50%;background:#1F4E8C;color:#fff;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}#ec-who .avi.emo{font-size:15px}@media print{#ec-who{display:none}}';
        document.head.appendChild(st);
      }
    }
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
          box.textContent = r === 'sent' ? '✓ Score sent to your teacher'
            : r === 'queued' ? 'Score saved on your phone. It will be sent when you are online.'
            : r === 'demo' ? 'Demo mode: score not saved (teacher has not finished setup).'
            : r === 'admin' ? 'Teacher test check-in: score not sent to the sheet.'
            : r === 'guest' ? 'Guest: your score is not sent to a teacher. Check in (top of the page) to earn points.' : 'Please check in first.';
        });
      }, 0);
    });
  }

  /* ---------- reading aloud: best free voice on the device, word-by-word highlight, English + Khmer ---------- */
  var VOICES = null, voiceMemo = {}, runId = 0;
  function loadVoices() { try { VOICES = speechSynthesis.getVoices() || []; voiceMemo = {}; } catch (e) { VOICES = []; } }
  if ('speechSynthesis' in window) { loadVoices(); try { speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) {} }
  function pickVoice(kh) {                                          // best free voice on this device (natural / Google / Apple first, robot voices last)
    var key = kh ? 'km' : 'en'; if (voiceMemo[key] !== undefined) return voiceMemo[key];
    var best = null, bs = -1e9;
    (VOICES || []).forEach(function (v) {
      var n = String(v.name || '').toLowerCase(), l = String(v.lang || '').replace('_', '-').toLowerCase(), s = 0;
      if (kh) { if (l.indexOf('km') !== 0) return; }
      else { if (l.indexOf('en') !== 0) return; s += l === 'en-gb' ? 12 : l === 'en-us' ? 9 : l === 'en-au' ? 6 : l === 'en-in' ? 3 : 2; }
      if (/natural|neural/.test(n)) s += 60;
      if (/google/.test(n)) s += 35;
      if (/premium|enhanced|siri/.test(n)) s += 25;
      if (/online/.test(n)) s += 15;
      if (/sonia|libby|ryan|daniel|serena|kate|jenny|aria|samantha|sreymom|piseth/.test(n)) s += 10;
      if (/espeak|festival|compact/.test(n)) s -= 40;
      if (s > bs) { bs = s; best = v; }
    });
    voiceMemo[key] = best; return best;
  }
  function isKh(t) { var k = (t.match(/[ក-៿]/g) || []).length, e = (t.match(/[A-Za-z]/g) || []).length; return k > e; }
  function chunksOf(text) {                                         // sentences, joined up to about 180 letters (long speech stops early on some voices)
    var out = [], re = /[^.!?។៕\n;]+[.!?។៕;]*\s*/g, m, cur = null;
    while ((m = re.exec(text))) {
      var a = m.index, b = a + m[0].length;
      if (cur && b - cur.a <= 180 && isKh(text.slice(cur.a, b)) === cur.kh) cur.b = b;
      else { if (cur) out.push(cur); cur = { a: a, b: b, kh: isKh(m[0]) }; }
    }
    if (cur) out.push(cur);
    return out.filter(function (c) { return /\S/.test(text.slice(c.a, c.b)); });
  }
  function toast(msg) {
    var t = document.getElementById('ec-toast'); if (!t) { t = document.createElement('div'); t.id = 'ec-toast'; document.body.appendChild(t); }
    t.textContent = msg; clearTimeout(toast.t); toast.t = setTimeout(function () { if (t.parentNode) t.remove(); }, 3500);
  }
  function wpsGet(kh) { try { var v = parseFloat(localStorage.getItem('ec_wps_' + (kh ? 'kh' : 'en'))); if (v > 2 && v < 80) return v; } catch (e) {} return kh ? 10 : 14; }   // reading speed (letters per second), learned from this device's voice
  function wpsSet(kh, v) { try { localStorage.setItem('ec_wps_' + (kh ? 'kh' : 'en'), String(Math.round((wpsGet(kh) + v) / 2 * 10) / 10)); } catch (e) {} }
  function wordsOf(text, c) {
    var out = [], re = /\S+/g, m, seg = text.slice(c.a, c.b), tot = 0;
    while ((m = re.exec(seg))) { var w = m[0].length + 1 + (/[.!?។៕]$/.test(m[0]) ? 5 : /[,;:]$/.test(m[0]) ? 3 : 0); out.push({ a: c.a + m.index, b: c.a + m.index + m[0].length, w: w, from: tot }); tot += w; }
    out.total = tot; return out;
  }
  function stopRun() { runId++; try { speechSynthesis.cancel(); } catch (e) {} }
  function run(text, cb, rate) {                                          // cb: chunk(a,b) word(a,b) done()
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance !== 'function') { cb.done && cb.done(); return; }
    var id = ++runId, cs = chunksOf(text), warned = false;
    try { speechSynthesis.cancel(); } catch (e) {}
    function next(i) {
      if (id !== runId) return;
      if (i >= cs.length) { cb.done && cb.done(); return; }
      var c = cs[i], v = pickVoice(c.kh);
      if (c.kh && !v) { if (!warned) { warned = true; toast('No Khmer voice here'); } next(i + 1); return; }
      var u = new SpeechSynthesisUtterance(text.slice(c.a, c.b));
      u.lang = c.kh ? 'km-KH' : 'en-GB'; u.rate = (c.kh ? 0.95 : 0.9) * (rate || 1); if (v) { u.voice = v; u.lang = v.lang || u.lang; }
      var real = false, t0 = 0, iv = null, ws = wordsOf(text, c), last = -1;
      function endEst() { clearInterval(iv); iv = null; }
      u.onstart = function () {
        if (id !== runId) return;
        if (cb.chunk) cb.chunk(c.a, c.b);
        t0 = Date.now();
        if (cb.word && ws.length) setTimeout(function () {                 // voices that do not report word positions (Google online voices): follow the words by timing
          if (id !== runId || real || !t0) return;
          var wps = wpsGet(c.kh) * u.rate;
          iv = setInterval(function () {
            if (id !== runId || real) { endEst(); return; }
            var el = (Date.now() - t0) / 1000 * wps, k = 0;
            while (k + 1 < ws.length && ws[k + 1].from <= el) k++;
            if (k !== last) { last = k; cb.word(ws[k].a, ws[k].b); }
          }, 50);
        }, 400);
      };
      u.onboundary = function (ev) {
        real = true; endEst();
        if (id !== runId || !cb.word || (ev.name && ev.name !== 'word')) return;
        var ci = c.a + (ev.charIndex || 0), len = ev.charLength;
        if (!len) { var m = /^\S+/.exec(text.slice(ci)); len = m ? m[0].length : 1; }
        cb.word(ci, Math.min(ci + len, c.b));
      };
      u.onend = function () { endEst(); if (!real && t0 && ws.length) { var d = (Date.now() - t0) / 1000; if (d > 0.8) wpsSet(c.kh, ws.total / d / u.rate); } next(i + 1); };
      u.onerror = function (ev) { endEst(); if (id !== runId) return; if (ev && (ev.error === 'canceled' || ev.error === 'interrupted')) return; next(i + 1); };
      try { speechSynthesis.speak(u); } catch (e) { next(i + 1); }
    }
    next(0);
  }
  window.ECSpeak = { say: function (t) { run(String(t || ''), {}); }, run: run, stop: stopRun, voice: function (kh) { var v = pickVoice(kh); return v ? v.name : ''; } };


  /* ---------- Class Wall, Ask the teacher and the missing-words log: the shared connection ---------- */
  function apiOnce(p) {
    var q = ['key=' + encodeURIComponent(S.KEY || '')], k;
    for (k in p) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(p[k]));
    var url = S.SCRIPT_URL + (S.SCRIPT_URL.indexOf('?') < 0 ? '?' : '&') + q.join('&');
    if (url.length <= 1900) return jsonp(p, 20000);                     // short messages: the same safe way as check-in
    return fetch(S.SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ key: S.KEY }, p)) }).then(function (r) { return r.json(); });
  }
  function api(action, params) {
    if (!configured) return Promise.resolve({ ok: false, error: 'demo' });
    if (!profile || profile.guest) return Promise.resolve({ ok: false, error: 'guest' });
    if (!profile.tok || (profile.exp && profile.exp < Date.now())) return Promise.resolve({ ok: false, error: 'expired' });
    var p = { action: action, tok: profile.tok }, k, tries = 0;
    for (k in (params || {})) p[k] = params[k];
    function go() {
      tries++;
      return apiOnce(p).then(function (r) {
        if (r && r.ok === false && r.error === 'busy' && tries < 3) return new Promise(function (res) { setTimeout(res, 700 + Math.random() * 1800); }).then(go);
        if (r && r.ok === false && (r.error === 'login' || r.error === 'expired')) { profile.tok = ''; lsSet('ec_profile', JSON.stringify(profile)); }
        return r;
      }, function (err) {
        if (tries < 3) return new Promise(function (res) { setTimeout(res, 800 + Math.random() * 1500); }).then(go);
        throw err;
      });
    }
    return go();
  }
  var commP = null;
  function loadCommunity() {
    if (window.ECCommunity) return Promise.resolve(window.ECCommunity);
    if (commP) return commP;
    commP = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = ROOT + 'assets/community.js';
      sc.onload = function () { res(window.ECCommunity); }; sc.onerror = function () { commP = null; rej(new Error('load')); };
      document.head.appendChild(sc);
    });
    return commP;
  }
  function canAsk() { return tracked() && profile.ask === true && !!profile.tok; }
  function askDot(n) {
    var b = document.getElementById('ec-askf'); lsSet('ec_askn', String(n || 0));
    document.querySelectorAll('[data-ec-askn]').forEach(function (el) { el.textContent = n > 0 ? n + ' new answer' + (n > 1 ? 's' : '') : 'Questions about this unit'; });
    if (!b) return; var i = b.querySelector('i');
    if (n > 0) { if (!i) { i = document.createElement('i'); b.appendChild(i); } i.textContent = String(n); } else if (i) i.remove();
  }
  function wallButton() {                                               // the purple 💬 button: Class Wall, above 🙋
    var old = document.getElementById('ec-wallf');
    var ok = !MINI && !/^dictionary|^wall\.html/.test(page) && tracked() && profile.wall === true && !!profile.tok;
    if (!ok) { if (old) { old.remove(); undock(); } return; }
    if (old) return;
    var a = document.createElement('a'); a.id = 'ec-wallf'; a.href = ROOT + 'wall.html'; a.title = 'Class Wall'; a.setAttribute('aria-label', 'Class Wall'); a.innerHTML = ICON.wall + '<span>Class Wall</span>';
    dock().appendChild(a);
  }
  function askButton() {
    wallButton();                                                // the green 🙋 button above the 📖 button
    var old = document.getElementById('ec-askf');
    if (MINI || /^dictionary/.test(page) || !canAsk()) { if (old) { old.remove(); undock(); } return; }
    if (!old) {
      var b = document.createElement('button'); b.type = 'button'; b.id = 'ec-askf'; b.title = 'Ask the teacher'; b.setAttribute('aria-label', 'Ask the teacher'); b.innerHTML = ICON.ask + '<span>Ask teacher</span>';
      b.onclick = function () { askOpen({}); };
      dock().appendChild(b);
    }
    var n = parseInt(lsGet('ec_askn') || '0', 10) || 0; askDot(n);
    var last = parseInt(lsGet('ec_askchk') || '0', 10) || 0;
    if (Date.now() - last > 20 * 60000) setTimeout(function () {          // quietly, a few seconds after the page is ready, at most every 20 minutes
      lsSet('ec_askchk', String(Date.now()));
      api('ask_list', {}).then(function (r) {
        if (!r || !r.ok) return;
        var seen = []; try { seen = JSON.parse(lsGet('ec_askseen') || '[]'); } catch (e) {}
        askDot((r.mine || []).filter(function (q) { return q.a && seen.indexOf(q.id) < 0; }).length);
      }).catch(function () {});
    }, 4000);
  }
  function askOpen(o) {
    if (MINI && window.parent && window.parent !== window && window.parent.EC && window.parent.EC.ask) return window.parent.EC.ask(o);
    return loadCommunity().then(function (c) { c.openAsk(o || {}); }).catch(function () { toast('Cannot load. Check your internet.'); });
  }
  function missWord(w) {                                                // a checked-in student searched a word the dictionary does not have
    if (!tracked() || !profile.tok || !configured || (profile.exp && profile.exp < Date.now())) return;
    w = String(w || '').trim().toLowerCase();
    if (w.length < 2 || w.length > 40 || /[0-9]/.test(w)) return;
    var k = 'ec_miss|' + today() + '|' + w; if (lsGet(k)) return; lsSet(k, '1');
    api('miss', { w: w }).catch(function () {});
  }
  function refreshFeat() {                                              // once a day: which tools your class has open (so a class you switch on later works without a new check-in)
    if (!tracked() || !configured) return;
    if (lsGet('ec_feat_d') === today() && profile.ask !== undefined) return;
    jsonp({ action: 'classes' }, 9000).then(function (r) {
      if (!r || !r.ok) return;
      (r.classes || []).forEach(function (c) { if (c.cls === profile.cls) { profile.wall = !!c.wall; profile.ask = !!c.ask; } });
      lsSet('ec_profile', JSON.stringify(profile)); lsSet('ec_feat_d', today()); askButton();
    }).catch(function () {});
  }
  window.EC = { page: page, ROOT: ROOT, configured: configured, esc: esc, lsGet: lsGet, lsSet: lsSet, today: today, sel: curSel, toast: function (m) { toast(m); },
    profile: function () { return profile; }, tracked: tracked, canAsk: canAsk, checkIn: function () { openModal(true); }, api: api, miss: missWord, ask: askOpen, askDot: askDot, load: loadCommunity };

  /* ---------- start ---------- */
  function start() {
    loadKm();
    if (MINI) { addHead(); return; }
    addHead(); prefill(); hookPractice(); flush(); recordLast(); decorate(); loadEditor();
    miniButton(); askButton(); setTimeout(refreshFeat, 3000);
    [].forEach.call(document.querySelectorAll('[data-ec-ask]'), function (el) { el.addEventListener('click', function (e) { e.preventDefault(); askOpen({}); }); });
    if (profile) { logVisit(); setStatus(true); flushTime(); }   // guests: only the small top bar
    else if (soft) {
      if (!bar) { bar = document.createElement('div'); bar.id = 'ec-bar'; document.body.insertBefore(bar, document.body.firstChild); }
      bar.innerHTML = '<div class="r1"><span class="nv">' + navLinks() + '</span><span>' + thBtn() + '<button type="button" class="z" id="ec-zm" title="Smaller text">A−</button><button type="button" class="z" id="ec-zp" title="Bigger text">A+</button></span></div>';
      zoomBtns();
      pill = document.createElement('div'); pill.id = 'ec-pill';
      pill.innerHTML = '<span>Check in to earn your access points</span><button type="button">Check in</button>';
      document.body.appendChild(pill);
      pill.querySelector('button').onclick = function () { pill.remove(); pill = null; openModal(true); };
    } else openModal(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register(ROOT + 'sw.js').catch(function () {});
  }
})();

/* Khmer hide / show: one ខ្មែរ switch in the top bar (like the dictionary). It shows or hides the Khmer on
   the Words and Phrases cards and every small ខ្មែរ chip on the page; a tap on one card still shows just that one. */
(function () {
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var st = document.createElement('style');
  st.textContent = '#ec-bar #ec-km{display:inline-flex;align-items:center;justify-content:center;gap:0;box-sizing:border-box;min-height:28px;height:auto;padding:3px 9px 4px;line-height:1.6;overflow:visible;vertical-align:middle}#ec-km{font-weight:700;white-space:nowrap}#ec-km .km{font-size:1.05em;line-height:1.6;display:inline-block;padding-top:1px}#ec-km small{font-size:.66em;font-weight:700;margin-left:5px;font-family:Helvetica,Arial,sans-serif}' +
    '#ec-km[aria-pressed="true"]{background:#1F4E8C!important;color:#fff!important;border-color:#1F4E8C!important}html.ec-dark #ec-km[aria-pressed="true"]{background:#9db8de!important;color:#1f1e1d!important;border-color:#9db8de!important}';
  document.head.appendChild(st);
  // the choice lasts for this visit only: a new visit (the app closed and opened again) starts with Khmer OFF
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  try { localStorage.removeItem('ec_km'); } catch (e) {}
  var cards = [], box = null, mode = ssGet('ec_km') === 'show' ? 'show' : 'hide';
  function apply(m, save) {
    mode = m; if (save) ssSet('ec_km', m);
    if (window.ecKmSync) window.ecKmSync(m);
    cards.forEach(function (c) { c.classList.toggle('kx', m === 'hide'); });
    [].forEach.call(document.querySelectorAll('.kmh .kbtn'), function (k) { k.closest('.kmh').classList.toggle('show', m === 'show'); });   // Unit Notes sections
    var hx = document.querySelector('.pts #kmx'); if (hx) hx.hidden = m !== 'show';                       // home page points box
    document.documentElement.classList.toggle('ec-kmon', m === 'show'); try { var fr = document.querySelector('#ec-mini iframe'); if (fr && fr.contentWindow) fr.contentWindow.postMessage({ eckm: m === 'show' }, location.origin); } catch (e) {}   // the dictionary pop-up follows the switch [].forEach.call(document.querySelectorAll('.kh.on, .khc.on, .kmo.on'), function (e) { e.classList.remove('on'); });                               // buttons and banners: English when OFF, Khmer when ON
    [].forEach.call(document.querySelectorAll('[data-km]:not(.gbox)'), function (e) { if (!e.hasAttribute('data-en')) e.setAttribute('data-en', e.textContent); e.textContent = m === 'show' ? e.getAttribute('data-km') : e.getAttribute('data-en'); });
    var b = document.getElementById('ec-km');
    if (b) { b.setAttribute('aria-pressed', m === 'show' ? 'true' : 'false'); b.querySelector('small').textContent = m === 'show' ? 'ON' : 'OFF'; }
  }
  function wanted() { return !/[?&]mini=1/.test(location.search); }   // the switch is on every page (Dec 24), the full dictionary too (Dec 25); not inside the pop-up
  function place() {
    if (document.getElementById('ec-km') || !wanted()) return;
    var th = document.getElementById('ec-th') || document.getElementById('ec-zm'); if (!th) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'z'; b.id = 'ec-km';
    b.setAttribute('aria-label', 'Show or hide Khmer'); b.innerHTML = '<span class="km">ខ្មែរ</span><small>OFF</small>';
    b.onclick = function () { apply(mode === 'show' ? 'hide' : 'show', true); };
    th.parentNode.insertBefore(b, th); apply(mode, false);
  }
  function init() {
    box = document.querySelector('.lesson[data-editable]') || document.querySelector('.lesson');
    if (box) {
      cards = [].slice.call(box.querySelectorAll('table:has(col:nth-child(5)) tr, .cards.ph .c, .cards.se .c, .cards.se .gh2'));
      cards.forEach(function (c) { c.classList.add('kc'); if (c.tagName === 'TR') c.classList.add('k0'); });
      box.addEventListener('click', function (e) {
        if (box.classList.contains('ec-editing')) return;
        var c = e.target.closest('.kc'); if (!c || !box.contains(c)) return;
        var s = window.getSelection && String(window.getSelection()); if (s) return;
        c.classList.toggle('kx');
      });
      cards.forEach(function (c) { c.classList.toggle('kx', mode === 'hide'); });
    }
    document.addEventListener('click', function (e) {                    // Unit Notes: tap a section bar to show or hide its Khmer
      var bar = e.target.closest && e.target.closest('.kmh > .bar'); if (!bar || !bar.querySelector('.kbtn') || e.target.closest('a,button')) return;
      bar.parentNode.classList.toggle('show');
    });
    place(); setInterval(place, 1000);                                   // the top bar can be drawn again later
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Grammar links: a grammar point named in a lesson's Grammar heading links to that topic in the dictionary's Grammar tab */
(function () {
  var R = [
    [/present simple (?:or|and) present continuous/i, 'Present Simple or Present Continuous?'],
    [/present continuous|what is he doing\?/i, 'Present Continuous (Actions Happening Now)'],
    [/present simple|I go · I study/i, 'Present Simple (Routines, Facts & Auxiliaries)'],
    [/verb be|This is · He is|I am \/ I’m/i, 'be: am / is / are (Present Simple of Be)'],
    [/There is (?:a )?\/ There are/i, 'There is / There are'],
    [/a \/ an \/ some \/ any|some and any/i, 'a / an / some / any'],
    [/have \/ has/i, 'have got / has got (and have / has)'],
    [/ordinal numbers|quarter past|It’s \+ time/i, 'Telling the Time and Ordinal Numbers'],
    [/on \/ at|times with at/i, 'Prepositions of Time (in / on / at)'],
    [/How often\?|never \/ sometimes \/ always/i, 'Adverbs of Frequency'],
    [/may I|Can I|Can we|May we/i, 'Permission and Requests: Can I / May I / Could you'],
    [/Then \/ After that/i, 'Sequence and Linking Words (First, Then, Because, But, So)'],
    [/\bcan and will|ability (?:and|or) promise/i, 'can / can\'t (Ability)'],
    [/\bcan and will|promises?\b/i, 'Future: will / be going to / Present Continuous'],
    [/his, her, its, their/i, 'Possessives: my, your, his … / \'s / mine'],
    [/have to|\bmust\b/i, 'have to / must / mustn\'t (Obligation & Prohibition)'],
    [/be able to/i, 'could and was able to (Past Ability)'],
    [/should/i, 'should / shouldn\'t (Advice & Recommendations)'],
    [/might, may and could/i, 'might / could / may (Possibility)'],
    [/past simple|did and didn’t/i, 'Past Simple (Regular & Irregular Verbs)'],
    [/too much, too many/i, 'too & enough (Excess & Sufficiency)'],
    [/too much, too many|healthy diet/i, 'much, many, a lot of, a few, a little, plenty of'],
    [/What’s this\?|What are these\?/i, 'this / that / these / those (Demonstratives)'],
    [/When do you|What time do you/i, 'Wh- Questions (What, Where, When, Why, Who, How)']
  ];
  var st = document.createElement('style');
  st.textContent = 'a.ec-gl{color:inherit;text-decoration:underline dotted;text-underline-offset:3px;cursor:pointer}a.ec-gl::before{content:"👉";display:inline-block;margin-right:3px;font-size:.9em;text-decoration:none}a.ec-gl:hover{text-decoration-style:solid}' +
    '.ec-editing a.ec-gl::before{display:none}@media print{a.ec-gl::before{display:none}a.ec-gl{text-decoration:none}}';
  document.head.appendChild(st);
  function link(h) {
    if (h.querySelector('a.ec-gl')) return;
    var txt = h.textContent; if (!/Grammar/.test(txt)) return;
    var done = {}, n = 0;
    R.forEach(function (r) {
      if (n >= 3 || done[r[1]]) return;
      var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, null), t;
      while ((t = walker.nextNode())) {
        if (t.parentNode.closest('.kmc,.kmt,a')) continue;
        var m = r[0].exec(t.nodeValue); if (!m) continue;
        var a = document.createElement('a'); a.className = 'ec-gl'; a.href = (window.EC_ROOT || '../') + 'dictionary.html?m=grammar&q=' + encodeURIComponent(r[1]);
        a.title = 'Open in the dictionary: ' + r[1]; a.setAttribute('contenteditable', 'false');
        var after = t.splitText(m.index); after.splitText(m[0].length);
        after.parentNode.insertBefore(a, after); a.appendChild(after);
        a.addEventListener('click', function (e) { if (window.ecOpenGrammar) { e.preventDefault(); window.ecOpenGrammar(r[1]); } });
        done[r[1]] = 1; n++; break;
      }
    });
  }
  function mk(q) {
    var a = document.createElement('a'); a.className = 'ec-gl'; a.href = (window.EC_ROOT || '../') + 'dictionary.html?m=grammar&q=' + encodeURIComponent(q);
    a.title = 'Open in the dictionary: ' + q; a.setAttribute('contenteditable', 'false');
    a.addEventListener('click', function (e) { if (window.ecOpenGrammar) { e.preventDefault(); window.ecOpenGrammar(q); } });
    return a;
  }
  function noteLink(g) {                                                // Unit Notes: the grammar title is the dictionary topic's own name
    if (g.querySelector('a.ec-gl')) return;
    var t = g.firstChild; if (!t || t.nodeType !== 3 || !t.nodeValue.trim()) return;
    var a = mk(t.nodeValue.trim()); g.insertBefore(a, t); a.appendChild(t);
  }
  function init() {
    var box = document.querySelector('.lesson');
    if (box) [].forEach.call(box.querySelectorAll('h3'), function (h) {
      link(h);
      if (!h.querySelector('a.ec-gl') && /^\s*[a-z]\.\s*Grammar\s*$/i.test(h.textContent)) {   // a heading that only says Grammar: take the point from its first rule box
        var c = h.nextElementSibling, t = ''; while (c && !/^H[1-3]$/.test(c.tagName) && t.length < 3000) { t += ' ' + c.textContent; c = c.nextElementSibling; }
        for (var i = 0; i < R.length; i++) if (R[i][0].test(t)) { var a = mk(R[i][1]); a.textContent = R[i][1].replace(/\s*\(.*$/, ''); var sp = document.createElement('span'); sp.textContent = ' · '; h.appendChild(sp); h.appendChild(a); break; }
      }
    });
    [].forEach.call(document.querySelectorAll('.un .gn, .gn'), noteLink);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Drop-down lists: the site's own small menu in place of the phone's big picker. The real <select> stays (hidden)
   and keeps its value and change event, so every page works as before. */
(function () {
  if (window.ecSelInit) return; window.ecSelInit = true;
  var st = document.createElement('style');
  st.textContent =
    'select.ecsel-n{display:none!important}' +
    '.ecsel{display:inline-flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;max-width:100%;padding:6px 10px;border:1.5px solid var(--line,#c9d4e5);border-radius:10px;background:var(--surface,#fff);color:var(--ink,#1d2433);font:inherit;font-size:.95em;line-height:1.3;cursor:pointer;text-align:left;vertical-align:middle}' +
    '.ecsel>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.ecsel>i{font-style:normal;font-size:.8em;opacity:.7;flex:none}' +
    '.ecsel[hidden]{display:none!important}.ecsel:focus-visible{outline:2px solid #1F4E8C;outline-offset:1px}' +
    '.ecsel-m{position:absolute;z-index:2147483600;min-width:140px;max-width:92vw;max-height:52vh;overflow:auto;padding:4px;background:var(--surface,#fff);color:var(--ink,#1d2433);border:1px solid var(--line,#c9d4e5);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);font:inherit;font-size:.95em}' +
    '.ecsel-m button{display:block;width:100%;text-align:left;border:0;background:none;color:inherit;font:inherit;padding:8px 12px;border-radius:7px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ecsel-m button:hover,.ecsel-m button:focus-visible{background:rgba(31,78,140,.10);outline:0}.ecsel-m button.on{background:#1F4E8C;color:#fff;font-weight:700}' +
    '.ecsel-m .og{padding:6px 12px 2px;font-size:.8em;font-weight:700;opacity:.7}' +
    'html[data-theme="dark"] .ecsel-m button.on{background:var(--navy,#9db8de);color:var(--navy-ink,#1f1e1d)}';
  document.head.appendChild(st);
  var open = null;
  function close() { if (open) { open.m.remove(); open.b.setAttribute('aria-expanded', 'false'); open = null; } }
  function label(s) { var o = s.options[s.selectedIndex]; return o ? o.textContent : ''; }
  function sync(s) { var b = s._ecb; if (!b) return; b.querySelector('span').textContent = label(s); b.hidden = s.hidden || s.style.display === 'none'; b.disabled = s.disabled; }
  function show(s) {
    close(); var b = s._ecb, m = document.createElement('div'); m.className = 'ecsel-m'; m.setAttribute('role', 'listbox');
    [].forEach.call(s.children, function (n) {
      var add = function (o) { if (o.hidden) return; var x = document.createElement('button'); x.type = 'button'; x.textContent = o.textContent; x.setAttribute('role', 'option');
        if (o.selected) { x.className = 'on'; x.setAttribute('aria-selected', 'true'); } x.disabled = o.disabled;
        x.onclick = function () { close(); if (s.value !== o.value || s.selectedIndex !== o.index) { s.selectedIndex = o.index; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); } sync(s); b.focus(); };
        m.appendChild(x); };
      if (n.tagName === 'OPTGROUP') { var g = document.createElement('div'); g.className = 'og'; g.textContent = n.label; m.appendChild(g); [].forEach.call(n.children, add); } else add(n);
    });
    document.body.appendChild(m);
    var r = b.getBoundingClientRect(), mh = m.offsetHeight, below = innerHeight - r.bottom;
    m.style.minWidth = Math.max(140, r.width) + 'px';
    var left = Math.min(r.left, innerWidth - m.offsetWidth - 6); m.style.left = Math.max(6, left) + scrollX + 'px';
    m.style.top = (below < mh + 8 && r.top > below ? r.top - mh - 4 : r.bottom + 4) + scrollY + 'px';
    b.setAttribute('aria-expanded', 'true'); open = { m: m, b: b };
    var on = m.querySelector('.on'); if (on) { try { on.scrollIntoView({ block: 'nearest' }); } catch (e) {} on.focus(); }
  }
  function enhance(s) {
    if (s._ecb || s.multiple || s.size > 1 || s.closest('[id^="ed-"],.ed-bar,#de-panel,.ecsel-skip') || /^(ed-|de-)/.test(s.id || '')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ecsel'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false');
    if (s.getAttribute('aria-label')) b.setAttribute('aria-label', s.getAttribute('aria-label'));
    b.innerHTML = '<span></span><i aria-hidden="true">▾</i>';
    b.onclick = function (e) { e.stopPropagation(); if (open && open.b === b) close(); else show(s); };
    b.onkeydown = function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(s); } };
    s._ecb = b; s.classList.add('ecsel-n'); s.parentNode.insertBefore(b, s.nextSibling);
    s.addEventListener('change', function () { sync(s); });
    try { new MutationObserver(function () { sync(s); }).observe(s, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'disabled'] }); } catch (e) {}
    var lab = s.id && document.querySelector('label[for="' + s.id + '"]'); if (lab) lab.addEventListener('click', function (e) { e.preventDefault(); b.focus(); });
    sync(s);
  }
  function scan(root) { [].forEach.call((root || document).querySelectorAll ? (root || document).querySelectorAll('select') : [], enhance); }
  document.addEventListener('click', function (e) { if (open && !open.m.contains(e.target)) close(); });
  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { var b = open.b; close(); b.focus(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var bs = [].slice.call(open.m.querySelectorAll('button:not([disabled])')), i = bs.indexOf(document.activeElement); i = e.key === 'ArrowDown' ? Math.min(bs.length - 1, i + 1) : Math.max(0, i - 1); if (bs[i]) bs[i].focus(); }
  });
  window.addEventListener('resize', close); window.addEventListener('scroll', function (e) { if (open && !open.m.contains(e.target)) close(); }, true);
  setInterval(function () { [].forEach.call(document.querySelectorAll('select.ecsel-n'), sync); }, 700);   // a page that sets a value in code: keep the label right
  function init() { scan(); try { new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'SELECT') enhance(n); else if (n.querySelector) scan(n); }); }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Practice and homework pages: a short header. "Practice 1 · Unit 7AB" in bold, the chapter in one small grey line.
   The unit's long name, the day to do it and the skills line are left out (the page itself shows them). */
(function () {
  if (!/\/g\d+\/(practice\d+|homework)-unit[^/]*\.html/.test(location.pathname)) return;
  function run() {
    var h = document.querySelector('header > h1'), p = h && h.nextElementSibling;
    if (!h || h.getAttribute('data-short')) return;
    var full = h.textContent, i = full.indexOf(':');
    if (i > 0) { h.setAttribute('title', full); h.textContent = full.slice(0, i).trim(); }
    h.setAttribute('data-short', '1');
    if (p && p.tagName === 'P') { var m = p.textContent.match(/Chapter\s*\d+\s*:[^·]*/), when = p.textContent.match(/·\s*(do this [^·]*)/i);
      if (m) { p.textContent = m[0].trim() + (when ? ' · ' + when[1].trim() : ''); p.className = (p.className + ' ec-chap').trim(); } }
    var hd = h.parentNode, rem = document.querySelector('.rem'), ins = document.querySelector('p.noprint'), bar = document.querySelector('.bar');   // header, then Remember, then the instruction, then the name boxes
    if (hd && rem) hd.parentNode.insertBefore(rem, hd.nextSibling);
    var after = rem || hd;
    if (ins && after) { ins.classList.add('ec-inst'); after.parentNode.insertBefore(ins, after.nextSibling); after = ins; }
    if (bar && after) after.parentNode.insertBefore(bar, after.nextSibling);
    var st = document.createElement('style');
    st.textContent = 'header > h1[data-short]{margin-bottom:0}header > p.ec-chap{font-size:14px;color:#6b7488;font-weight:700;margin:2px 0 0}html:not(.ec-dark) header > p.ec-chap{color:#d3e0f2;opacity:1}' +
      'p.noprint.ec-inst{display:block;position:relative;padding-left:40px!important;background:#FFF7DC;border:1.5px solid #e6a23c;border-radius:10px;padding:8px 12px;margin:8px 0 10px!important;font-size:15px!important;color:#1d2433;font-weight:600}p.noprint.ec-inst::before{content:"✍️";position:absolute;left:12px;top:8px;font-size:18px;line-height:1.2}p.noprint.ec-inst .kmt{margin:4px 0 0!important}';
    document.head.appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* TRY (Dec 24): practice and homework exercises look like a tidy online test. Each question is a numbered card,
   gaps are tighter, choices are bigger to tap, and a small line shows "3 of 10 answered".
   To roll back, delete this whole block. Marking, scores and printing are not touched. */
(function () {
  if (!/\/g\d+\/(practice\d+|homework)-unit[^/]*\.html/.test(location.pathname)) return;
  var css = '@media screen{' +
    '#app section{padding:12px 12px 6px;margin:10px 0}#app h2{margin:0 0 6px}#app .box{margin:2px 0 8px}#app .text{margin-bottom:8px}' +
    '#app .it{position:relative;margin:0 0 8px;padding:10px 12px 10px 46px;background:#fafcff;border:1px solid #dde5f0;border-radius:10px}' +
    '#app .it.ok{background:#e6f5ec;border-color:#9fd3b4}#app .it.bad{background:#fdecea;border-color:#f0b4ae}' +
    '#app .it .ec-no{position:absolute;left:10px;top:9px;width:26px;height:26px;border-radius:50%;background:#1F4E8C;color:#fff;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center}' +
    '#app .it .q{margin-right:0;line-height:1.9}' +
    '#app .it .ecsel,#app .it input[type=text]{min-height:40px;font-size:16px;vertical-align:middle}' +
    '#app .it label.opt{display:inline-flex;align-items:center;gap:6px;margin:6px 8px 0 0;padding:7px 14px;border:1.5px solid #c9d4e5;border-radius:20px;background:#fff;cursor:pointer;min-height:40px}' +
    '#app .it label.opt:has(input:checked){border-color:#1F4E8C;background:#EAF1FB;font-weight:700}' +
    '#app .it .tok{padding:7px 12px;min-height:38px}#app .it .fb{margin-top:4px}' +
    '#ec-prog{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));width:min(420px,calc(100% - 20px));z-index:9997;display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #c9d4e5;border-radius:20px;padding:5px 14px;font-size:13px;font-weight:700;color:#1F4E8C;box-shadow:0 2px 10px rgba(0,0,0,.12)}' +
    'body.ec-has-dock #ec-prog{bottom:calc(54px + env(safe-area-inset-bottom))}body{padding-bottom:60px}body.ec-has-dock{padding-bottom:calc(112px + env(safe-area-inset-bottom))!important}' +
    '#ec-prog .tr{flex:1;height:6px;border-radius:3px;background:#e3e9f2;overflow:hidden}#ec-prog .tr i{display:block;height:100%;width:0;background:#1F4E8C;transition:width .2s}' +
    '@media (max-width:560px){#app section{padding:10px 8px 4px}#app .it{padding:9px 10px 9px 42px}#app .it .ec-no{left:8px}}' +
    '}@media print{#ec-prog{display:none}}';
  function run() {
    var app = document.getElementById('app'); if (!app || app.getAttribute('data-try')) return;
    var its = app.querySelectorAll('.it'); if (!its.length) return setTimeout(run, 200);
    app.setAttribute('data-try', '1');
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    [].forEach.call(its, function (d) {                                  // the "(1)" at the start becomes a round number badge
      var q = d.querySelector('.q'), no = '', t = q && q.firstChild;
      if (t && t.nodeType === 3) { var m = t.nodeValue.match(/^\((\d+)\)\s*/); if (m) { no = m[1]; t.nodeValue = t.nodeValue.slice(m[0].length); } }
      if (!no) { var sib = [].filter.call(d.parentNode.children, function (x) { return x.classList.contains('it'); }); no = String(sib.indexOf(d) + 1); }
      var b = document.createElement('span'); b.className = 'ec-no'; b.textContent = no; d.insertBefore(b, d.firstChild);
    });
    var pg = document.createElement('div'); pg.id = 'ec-prog'; pg.innerHTML = '<span class="t"></span><span class="tr"><i></i></span>';
    app.parentNode.insertBefore(pg, app);
    function done(d) {                                                   // answered? (questions the page marks by itself)
      var s = d.querySelector('select'); if (s) return !!s.value;
      var r = d.querySelectorAll('input[type=radio]'); if (r.length) return !!d.querySelector('input[type=radio]:checked');
      var b = d.querySelector('.built'); if (b) return !!b.textContent.trim();
      var x = d.querySelector('input[type=text]'); if (x) return !!x.value.trim();
      return null;
    }
    function upd() {
      var n = 0, a = 0; [].forEach.call(app.querySelectorAll('.it'), function (d) { var v = done(d); if (v === null) return; n++; if (v) a++; });
      pg.querySelector('.t').textContent = a + ' of ' + n + ' answered';
      pg.querySelector('.tr i').style.width = (n ? Math.round(a * 100 / n) : 0) + '%';
    }
    ['change', 'input', 'click'].forEach(function (e) { document.addEventListener(e, function () { setTimeout(upd, 30); }, true); });
    setInterval(upd, 1000); upd();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* Khmer on grade pages, the Class Wall and Teen News: hidden while the switch is OFF; tap the line, row or banner to show it */
(function () {
  document.addEventListener('click', function (e) {
    if (document.documentElement.classList.contains('ec-kmon') || !e.target.closest || e.target.closest('a,button,input,select,textarea,label')) return;
    if (String(window.getSelection && window.getSelection())) return;
    var tr = e.target.closest('tr'); if (tr && tr.querySelector('td.khc')) { [].forEach.call(tr.querySelectorAll('td.khc'), function (c) { c.classList.toggle('on'); }); return; }
    var b = e.target.closest('#test-banner'); if (b) { [].forEach.call(b.querySelectorAll('.kmo'), function (c) { c.classList.toggle('on'); }); return; }
    var el = e.target.closest('.kh') || e.target; for (var i = 0; i < 4 && el && el !== document.body; i++, el = el.parentNode) {
      var ks = [].filter.call(el.children || [], function (c) { return c.classList && (c.classList.contains('kh') || c.classList.contains('kmi')); });
      if (el.classList && el.classList.contains('kh')) ks = [el];
      if (ks.length) { ks.forEach(function (c) { c.classList.toggle('on'); }); return; }
    }
  });
})();

/* Khmer for instruction lines on grade pages, the home page and Teen News (Dec 24: "any instruction should be translated into Khmer").
   Hidden while the ខ្មែរ switch is OFF (tap the line to see it), shown under the English when ON. */
(function () {
  var M = {
    'Your teacher teaches these in class. Study ahead or review here.': 'គ្រូបង្រៀនមេរៀនទាំងនេះនៅក្នុងថ្នាក់។ អ្នកអាចរៀនទុកមុន ឬរំលឹកមេរៀនឡើងវិញនៅទីនេះ។',
    '📝 Review and monthly test in these two weeks': 'រំលឹកមេរៀន និងប្រឡងប្រចាំខែក្នុងពីរសប្តាហ៍នេះ',
    'Opening the class, getting to know students (names and English backgrounds), and presenting the class requirements': 'បើកថ្នាក់ ស្គាល់សិស្ស (ឈ្មោះ និងកម្រិតភាសាអង់គ្លេស) និងណែនាំតម្រូវការរបស់ថ្នាក់',
    'Small vacation · Khmer New Year (6–19 April)': 'វិស្សមកាលខ្លី · បុណ្យចូលឆ្នាំខ្មែរ (៦–១៩ មេសា)',
    'Practice 1 · 2 · 3 on Day 3 · 10 · 30': 'ធ្វើលំហាត់ ១ · ២ · ៣ នៅថ្ងៃទី ៣ · ១០ · ៣០ ក្រោយមេរៀន',
    '✅ Nothing to review today.': 'ថ្ងៃនេះមិនមានអ្វីត្រូវរំលឹកទេ។',
    'Read the news ▸': 'អានព័ត៌មាន',
    '1 · Read': 'អាន', '2 · Key words and verbs': 'ពាក្យគន្លឹះ និងកិរិយាសព្ទ', '3 · Questions': 'សំណួរ', '4 · Your opinion': 'មតិរបស់អ្នក', 'Sources': 'ប្រភព',
    'Where English helps you': 'កន្លែងដែលភាសាអង់គ្លេសជួយអ្នក', 'Use your phone smart': 'ប្រើទូរស័ព្ទឱ្យឆ្លាតវៃ',
    'Choose or type. Then press “Check answers”.': 'ជ្រើសរើស ឬវាយបញ្ចូលចម្លើយ។ បន្ទាប់មកចុច “Check answers”។',
    'Write one sentence.': 'សរសេរមួយប្រយោគ។',
    'Khmer: written by AI, your teacher will check it.': 'ភាសាខ្មែរ៖ សរសេរដោយ AI គ្រូនឹងពិនិត្យមើល។',
    'Check in to write your answer and read your classmates’ answers.': 'ចុះឈ្មោះចូល (Check in) ដើម្បីសរសេរចម្លើយ និងអានចម្លើយរបស់មិត្តរួមថ្នាក់។',
    'The English is simplified for classroom use. Numbers are as reported by these sources.': 'ភាសាអង់គ្លេសត្រូវបានសម្រួលសម្រាប់ប្រើក្នុងថ្នាក់។ តួលេខយកតាមប្រភពទាំងនេះ។',
    'Do you think English can help you get a job? Write about your future job.': 'តើអ្នកគិតថាភាសាអង់គ្លេសអាចជួយអ្នកឱ្យរកការងារបានទេ? សរសេរអំពីការងារនាពេលអនាគតរបស់អ្នក។',
    'More grades and units will be added during the year.': 'ថ្នាក់ និងមេរៀនផ្សេងទៀតនឹងត្រូវបន្ថែមក្នុងឆ្នាំសិក្សានេះ។',
    'How many English lessons do you have each week?': 'តើអ្នករៀនភាសាអង់គ្លេសប៉ុន្មានដងក្នុងមួយសប្តាហ៍?',
    'How many hours a day do you use your phone? Is it too much?': 'តើអ្នកប្រើទូរស័ព្ទប៉ុន្មានម៉ោងក្នុងមួយថ្ងៃ? តើវាច្រើនពេកទេ?',
    'How many hours a day do you use your phone? Is it too much? Should Cambodia have an age limit for social media?': 'តើអ្នកប្រើទូរស័ព្ទប៉ុន្មានម៉ោងក្នុងមួយថ្ងៃ? តើវាច្រើនពេកទេ? តើកម្ពុជាគួរកំណត់អាយុសម្រាប់ប្រើបណ្ដាញសង្គមទេ?'
  };
  var R = [
    [/^📝 Monthly test: (.+)$/, 'ប្រឡងប្រចាំខែ៖ $1'],
    [/^(\d+) words\. Simplified for Grade (\d+) students\.$/, '$1 ពាក្យ។ សម្រួលសម្រាប់សិស្សថ្នាក់ទី $2។'],
    [/^.+ · Read · 3 quick questions$/, 'អានព័ត៌មាន ហើយឆ្លើយសំណួរខ្លីៗ ៣']
  ];
  function km(t) { if (M[t]) return M[t]; for (var i = 0; i < R.length; i++) if (R[i][0].test(t)) return t.replace(R[i][0], R[i][1]); return ''; }
  function own(el) { var t = ''; [].forEach.call(el.childNodes, function (n) { if (n.nodeType === 3) t += n.nodeValue; }); return t.replace(/\s+/g, ' ').trim(); }
  var SEL = '#ec-cont p.hint, #ec-cont li.nt, #ec-cont .sub, #ec-cont h3 small, #ec-cont .tx2, #ec-cont .go2, h2, h2 small, p.note, div.note, section > p, .wrap p, .wrap b';
  // short headings, buttons and labels: the Khmer takes the place of the English while the switch is ON
  var KD = '០១២៣៤៥៦៧៨៩'; function kn(v) { return String(v).replace(/\d/g, function (c) { return KD.charAt(+c); }); }
  // key English words (Grade, Chapter, Unit, Lesson, Practice, Homework, Unit Notes) stay English; only instructions and descriptions get Khmer (Dec 24)
  var SWM = { 'Choose your grade': 'ជ្រើសរើសថ្នាក់របស់អ្នក',
    '3 sessions a week': '៣ ដងក្នុងមួយសប្តាហ៍', '2 sessions a week': '២ ដងក្នុងមួយសប្តាហ៍', 'Units A · B · C': 'មេរៀន A · B · C', 'Units AB · BC': 'មេរៀន AB · BC',
};
  var SWR = [[/^Day (\d+)$/, function (m) { return 'ថ្ងៃទី ' + kn(m[1]); }]];
  function swKm(t) { if (SWM[t]) return SWM[t]; for (var i = 0; i < SWR.length; i++) { var m = t.match(SWR[i][0]); if (m) return SWR[i][1](m); } return ''; }
  function swapPass() {
    if (/(^|\/)dictionary\.html$/.test(location.pathname)) return;
    var w = document.createTreeWalker(document.body, 4), n, L = [];
    while ((n = w.nextNode())) { var t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t || t.length > 60) continue; var p = n.parentNode;
      if (!p || p.closest('#ec-bar, #ec-mini, .lesson, #app, .eno, .kmo, script, style, textarea, #ec-modal, #test-banner')) continue; var k = swKm(t); if (k) L.push([n, k]); }
    L.forEach(function (x) { var n = x[0], f = document.createDocumentFragment(), a = document.createElement('span'), b = document.createElement('span');
      a.className = 'eno'; a.textContent = n.nodeValue; b.className = 'kmo'; b.textContent = x[1]; f.appendChild(a); f.appendChild(b); n.parentNode.replaceChild(f, n); });
  }
  function run() {
    swapPass();
    [].forEach.call(document.querySelectorAll(SEL), function (el) {
      if (el.getAttribute('data-kmd') || el.closest('#ec-bar, #ec-mini, .lesson, #app')) return;
      var t = own(el), k = t && km(t); if (!k) return;
      el.setAttribute('data-kmd', '1');
      var inl = /^(H2|SMALL|SPAN)$/.test(el.tagName) || el.classList.contains('go2') || el.classList.contains('sub');
      var sp = document.createElement('span'); sp.className = 'kmo kmi' + (inl ? ' inl' : ''); sp.textContent = (inl ? '· ' : '') + k;
      var first = null; [].forEach.call(el.childNodes, function (n) { if (!first && n.nodeType === 3 && n.nodeValue.trim()) first = n; });
      if (el.tagName === 'H2' && first) el.insertBefore(sp, first.nextSibling); else el.appendChild(sp);
    });
  }
  var st = document.createElement('style');
  st.textContent = '.kmi{display:block;color:#1F4E8C;font-weight:400;font-size:.95em;margin-top:2px;font-style:normal}.kmi.inl{display:inline;margin:0 0 0 6px}html.ec-dark .kmi{color:#99b9e3}';
  document.head.appendChild(st);
  var tm = null; function soon() { clearTimeout(tm); tm = setTimeout(run, 150); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  if (window.MutationObserver) new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true });
})();

/* Unit Notes: 🖨 Print (A4) button (Dec 25). Prints the notes exactly as they look on the page (light colours, white paper),
   shrunk to fit one A4 page. It prints what the page shows: with ខ្មែរ ON the Khmer of Sentences and Grammar is printed too.
   Works on every page that has a Unit Notes box (.un), so new units get it with no change.
   Teacher check: add ?fit=1 to a Unit Notes page, or to the Unit Notes list page (all units), to see how much each one is shrunk. */
(function () {
  var root = document.documentElement, W = 718, H = 1046;                 // A4 (210 x 297 mm) minus 10 mm margins, in CSS pixels
  var box = document.querySelector('.wrap div.un > .meta'), isList = /(^|\/)unit-notes\.html$/.test(location.pathname);
  box = box && box.parentNode;                                            // the Unit Notes box itself (a span.un elsewhere, like the test banner's units line, is not one)
  if (!box && !(isList && /[?&]fit=1/.test(location.search))) return;
  var css = '@page{size:A4 portrait;margin:10mm}' +
    '.ec-prb{font:inherit;font-weight:700;cursor:pointer}' +
    '.wrap.ec-pm{position:absolute!important;left:-99999px!important;top:0!important;max-width:none!important;margin:0!important;padding:0!important;visibility:hidden!important;zoom:1!important;font-size:17px!important;line-height:1.45!important}.wrap.ec-pm .next{display:none!important}' +
    '#ec-fitx{position:fixed;left:8px;right:8px;bottom:70px;z-index:2147483000;background:#FFF7DC;border:1.5px solid #e6a23c;border-radius:10px;padding:8px 12px;font-size:15px;color:#1d2433;box-shadow:0 3px 10px rgba(0,0,0,.2);max-height:60vh;overflow:auto}' +
    // tighter lines on paper (their choice Dec 25): same colours and layout, less space between lines; the screen keeps its spacing
    '.wrap.ec-pm.ec-tight .un .ln{padding:3px 2px 1px;min-height:0}.wrap.ec-pm.ec-tight .un .bar{margin:9px 0 3px}.wrap.ec-pm.ec-tight .un .pt{margin-top:6px}.wrap.ec-pm.ec-tight .un .gn{margin-top:6px}' +
    '@media print{html.ec-unp .un .ln{padding:3px 2px 1px!important;min-height:0!important}html.ec-unp .un .bar{margin:9px 0 3px!important}html.ec-unp .un .pt{margin-top:6px!important}html.ec-unp .un .gn{margin-top:6px!important}}' +
    '@media print{html.ec-unp,html.ec-unp body{background:#fff!important;zoom:1!important;margin:0!important;padding:0!important;min-height:0!important}' +
    'html.ec-unp body>*:not(.wrap){display:none!important}' +
    'html.ec-unp .wrap{max-width:none!important;margin:0!important;padding:0!important;font-size:17px!important;line-height:1.45!important;zoom:var(--ecfit,1)}' +
    'html.ec-unp .wrap .next,html.ec-unp .ec-prb,html.ec-unp #ec-fitx{display:none!important}' +
    'html.ec-unp .wrap>h1{color:#C00000!important}html.ec-unp .wrap>p.km{color:#46506a!important}html.ec-unp .wrap>p{color:#1d2433!important}html.ec-unp .kmi{color:#1F4E8C!important}' +
    'html.ec-unp .un{box-shadow:none!important;break-inside:auto}html.ec-unp .un .bar{break-after:avoid}' +
    'html.ec-unp *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';
  var st = document.createElement('style'); st.id = 'ec-print-css'; st.textContent = css; document.head.appendChild(st);

  // how tall the notes are on A4 and how much they must shrink to fit one page, measured on a hidden copy
  function measure(src, kmMode, tight) {
    var z0 = root.style.zoom; root.style.zoom = ''; if (window.ecZoomOff) window.ecZoomOff(true);   // the A− / A+ size is not printed
    var c = src.cloneNode(true); c.classList.add('ec-pm'); if (tight) c.classList.add('ec-tight'); c.removeAttribute('id');
    if (kmMode) [].forEach.call(c.querySelectorAll('.kmh'), function (k) { k.classList.toggle('show', kmMode === 'show'); });
    document.body.appendChild(c);
    function h(w) { c.style.width = w + 'px'; return c.offsetHeight; }
    var out = { natural: h(W) / H }, lo = 0.3, hi = 1;
    if (h(W) <= H * 0.98) lo = 1;
    else for (var i = 0; i < 9; i++) { var z = (lo + hi) / 2; if (h(W / z) * z <= H * 0.98) lo = z; else hi = z; }
    out.scale = Math.floor(lo * 100) / 100;
    c.parentNode.removeChild(c); root.style.zoom = z0; if (window.ecZoomOff) window.ecZoomOff(false);
    return out;
  }
  function t(r) { return Math.round(r.natural * 100) + '% of a page → prints at ' + Math.round(r.scale * 100) + '% (text ' + (Math.round(17 * r.scale * 0.75 * 2) / 2) + ' pt)'; }
  function report(src) { return 'Khmer OFF: ' + t(measure(src, 'hide', 1)) + ' | Khmer ON: ' + t(measure(src, 'show', 1)); }   // as printed (tighter lines)
  function panel(lines) { var d = document.getElementById('ec-fitx') || document.createElement('div'); d.id = 'ec-fitx'; d.innerHTML = '';
    lines.forEach(function (l) { var p = document.createElement('div'); p.textContent = l; d.appendChild(p); }); if (!d.parentNode) document.body.appendChild(d); }
  function later(fn) { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(fn, 600); }); else setTimeout(fn, 1500); }

  if (!box) {                                                              // the Unit Notes list with ?fit=1: check every unit of this grade
    later(function () {
      var links = [].slice.call(document.querySelectorAll('a[href^="unit-notes-"]')), lines = ['A4 check (each unit):'], ust = document.createElement('style'); document.head.appendChild(ust);
      (function next(i) {
        if (i >= links.length) { ust.remove(); panel(lines); return; }
        fetch(links[i].getAttribute('href'), { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (html) {
          var d = new DOMParser().parseFromString(html, 'text/html'), s = d.querySelector('head style'), w = d.querySelector('.wrap');
          ust.textContent = s ? s.textContent : ''; var imp = document.importNode(w, true);
          lines.push(links[i].textContent.trim() + ' · ' + report(imp)); panel(lines); next(i + 1);
        }).catch(function () { lines.push(links[i].textContent.trim() + ' · could not load'); next(i + 1); });
      })(0);
    });
    return;
  }
  var wrap = box.closest('.wrap');
  root.classList.add('ec-unp');

  /* Date styles (Dec 25): hover over (or tap) "Date:" in the Unit / Title / Pages / Date row to see today's date written the
     British and the American way, so students choose one style. Nothing shows until then; the Date line stays blank; never printed. */
  (function () {
    var cell = null; [].forEach.call(box.querySelectorAll('.meta .ln'), function (l) { var b = l.querySelector('b.l'); if (!cell && b && /^Date:?$/.test(b.textContent.trim())) cell = l; });
    if (!cell || cell.querySelector('.ec-dt')) return;
    var d = new Date(), D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()],
      M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()],
      dd = d.getDate(), mm = d.getMonth() + 1, y = d.getFullYear(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var x = document.createElement('div'); x.className = 'ec-dt'; x.setAttribute('role', 'tooltip');
    x.innerHTML = '<div class="dh">Write the date in one style <span class="kmo kmi">សរសេរកាលបរិច្ឆេទតាមរបៀបមួយ</span></div>' +
      '<div class="dl"><b class="l">BrE:</b> ' + D + ', ' + dd + ' ' + M + ' ' + y + '</div><div class="dl"><b class="l">BrE:</b> ' + p2(dd) + '/' + p2(mm) + '/' + y + '</div>' +
      '<div class="dl"><b class="l">AmE:</b> ' + D + ', ' + M + ' ' + dd + ', ' + y + '</div><div class="dl"><b class="l">AmE:</b> ' + p2(mm) + '/' + p2(dd) + '/' + y + '</div>';
    x.querySelector('.kmi').setAttribute('data-kmd', '1');
    cell.classList.add('ec-dcell'); cell.appendChild(x);
    cell.addEventListener('click', function (e) { if (e.target.closest('.ec-dt')) return; cell.classList.toggle('open'); });
    document.addEventListener('click', function (e) { if (!cell.contains(e.target)) cell.classList.remove('open'); });
    var s2 = document.createElement('style');
    s2.textContent = '.un .ec-dcell{position:relative;cursor:pointer}' +
      '.un .ec-dt{display:none;position:absolute;right:0;top:100%;z-index:50;margin-top:4px;min-width:260px;max-width:92vw;background:#fff;border:1.5px solid #C00000;border-radius:10px;padding:8px 12px;box-shadow:0 4px 14px rgba(0,0,0,.18);color:#1F4E8C;font-size:15px;line-height:1.5;white-space:nowrap;cursor:auto}' +
      '.un .ec-dcell.open .ec-dt{display:block}@media(hover:hover){.un .ec-dcell:hover .ec-dt{display:block}}' +
      '.un .ec-dt .dh{font-size:14px;color:#46506a;margin-bottom:2px;white-space:normal}.un .ec-dt .kmi{margin-top:0}' +
      '@media print{.un .ec-dt{display:none!important}}';
    document.head.appendChild(s2);
  })();
  function fit() { var r = measure(wrap, '', 1); root.style.setProperty('--ecfit', String(r.scale)); return r; }
  window.addEventListener('beforeprint', fit);                           // also when the browser menu or Ctrl+P is used

  var nx = wrap.querySelector('.next');
  if (nx) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn main ec-prb';
    b.setAttribute('data-en', '🖨 Print (A4)'); b.setAttribute('data-km', '🖨 បោះពុម្ព (A4)');
    b.textContent = root.classList.contains('ec-kmon') ? '🖨 បោះពុម្ព (A4)' : '🖨 Print (A4)';
    b.onclick = function () { fit(); window.print(); };
    nx.appendChild(b);
  }
  if (/[?&]fit=1/.test(location.search)) later(function () { panel(['A4 check · ' + report(wrap)]); });
})();

/* Back to the same place (Dec 25): a student opens a tile on a grade page (Lesson, Practice, Homework, Unit Notes, Extra · Say and copy…),
   then presses Back (the site's or the browser's): the grade page comes back on the same sessions tab, with the same unit open,
   scrolled to that tile, which glows for a moment. Works on every page with units, new ones too. */
(function () {
  if (!document.querySelector('.unit > .uh')) return;
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  var KEY = 'ec_ret:' + location.pathname.replace(/index\.html$/, '');
  var st = document.createElement('style');
  st.textContent = '@keyframes ecRet{0%,60%{box-shadow:0 0 0 4px rgba(230,162,60,.9)}100%{box-shadow:0 0 0 4px rgba(230,162,60,0)}}.ec-ret{animation:ecRet 2.6s ease-out;position:relative;z-index:1}';
  document.head.appendChild(st);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin) return;
    var h = a.getAttribute('href'); if (!h || h.charAt(0) === '#') return;
    var u = a.closest('.unit'), b = document.body.className;
    ssSet(KEY, JSON.stringify({ h: h, u: u && u.id || '', s: /\bs3\b/.test(b) ? '3' : /\bs2\b/.test(b) ? '2' : '', t: Date.now() }));
    try { history.scrollRestoration = 'manual'; } catch (e2) {}
  }, true);
  function cameBack(rec) {
    var g = +ssGet('ec_goback') || 0; try { sessionStorage.removeItem('ec_goback'); } catch (e) {}
    if (g && Date.now() - g < 20000) return true;
    var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') return true;
    try { var r = new URL(document.referrer); return r.origin === location.origin && new URL(rec.h, location.href).pathname === r.pathname; } catch (e) { return false; }
  }
  function go(persisted) {
    var rec = null; try { rec = JSON.parse(ssGet(KEY) || 'null'); } catch (e) {}
    if (!rec || Date.now() - rec.t > 6 * 3600 * 1000 || !(persisted || cameBack(rec))) return;
    if (rec.s && !document.body.classList.contains('s' + rec.s)) { var tb = document.getElementById('b' + rec.s); if (tb) tb.click(); }
    var u = rec.u && document.getElementById(rec.u);
    if (u && !u.classList.contains('open')) { var uh = u.querySelector('.uh'); if (uh) uh.click(); }
    setTimeout(function () {
      var c = [].filter.call((u || document).querySelectorAll('a[href]'), function (a) { return a.getAttribute('href') === rec.h && a.offsetParent; })[0];
      if (!c) { if (u) u.scrollIntoView({ block: 'start' }); return; }
      c.scrollIntoView({ block: 'center' });
      c.classList.remove('ec-ret'); void c.offsetWidth; c.classList.add('ec-ret');
      setTimeout(function () { c.classList.remove('ec-ret'); }, 2800);
    }, 350);
  }
  if (document.readyState === 'complete') setTimeout(function () { go(false); }, 0); else window.addEventListener('load', function () { setTimeout(function () { go(false); }, 0); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) go(true); });
})();
