/* Shared by every page: student check-in, visit log, score sending, offline cache. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var me = document.currentScript;
  var soft = me && me.hasAttribute('data-soft');          // dictionary: no blocking pop-up
  var ROOT = new URL('../', me.src).href;                 // site root (this file lives in /assets/)
  var page = (location.pathname.replace(/^.*\//, '') || 'index.html');

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function today() {
    try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Phnom_Penh' }); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  var profile = null;
  try { profile = JSON.parse(lsGet('ec_profile') || 'null'); } catch (e) {}
  var configured = !!(S.SCRIPT_URL && /^https?:/.test(S.SCRIPT_URL));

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
    if (!profile) return;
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
    if (el) el.textContent = '⏱ ' + Math.floor(todaySecs() / 60) + ' min today · ថ្ងៃនេះ';
  }
  function flushTime() {
    if (!profile || acc < 10) return;
    var s = acc; acc = 0; lsSet('ec_acc', '0');
    send('time', { secs: s });
  }
  setInterval(function () {
    if (!profile || document.visibilityState !== 'visible' || Date.now() - lastAct > IDLE_MS) return;
    acc += TICK; lsSet('ec_acc', String(acc));
    lsSet(todayKey(), String(todaySecs() + TICK));
    showTime();
    if (acc >= 120) flushTime();
  }, TICK * 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushTime(); });
  window.addEventListener('pagehide', flushTime);

  /* ---------- look and feel ---------- */
  var css = '#ec-bar{font:14px/1.4 Helvetica,Arial,sans-serif;background:#EAF1FB;color:#1d2433;border-bottom:1px solid #c5d3ea;padding:6px 12px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between}' +
    '#ec-bar a{color:#1F4E8C;text-decoration:none;font-weight:600}#ec-bar button{font:inherit;border:0;background:none;color:#1F4E8C;text-decoration:underline;cursor:pointer;padding:0}' +
    '#ec-bar .ok{color:#1B7F4B;font-weight:600}#ec-bar .warn{color:#8a5a00}' +
    '#ec-modal{position:fixed;inset:0;background:rgba(15,25,45,.62);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;font-family:Helvetica,Arial,sans-serif}' +
    '#ec-modal form{background:#fff;color:#1d2433;border-radius:14px;max-width:420px;width:100%;padding:20px 20px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3)}' +
    '#ec-modal h2{margin:0 0 4px;font-size:21px;color:#1F4E8C}#ec-modal p{margin:0 0 12px;font-size:15px;color:#46506a}' +
    '#ec-modal label{display:block;font-size:14px;font-weight:700;margin:10px 0 3px}#ec-modal input{width:100%;font-size:17px;padding:9px 10px;border:1px solid #b9c4d8;border-radius:8px}' +
    '#ec-modal .row{display:flex;gap:10px;margin-top:16px;align-items:center}#ec-modal button{font-size:17px;padding:10px 20px;border-radius:8px;border:0;background:#1F4E8C;color:#fff;cursor:pointer}' +
    '#ec-modal .x{background:none;color:#46506a;text-decoration:underline;padding:10px 6px}#ec-modal .err{color:#B3261E;font-size:14px;min-height:18px;margin-top:6px}' +
    '#ec-pill{position:fixed;left:10px;right:10px;bottom:10px;z-index:9999;max-width:460px;margin:0 auto;background:#1b3a8c;color:#fff;border-radius:12px;padding:10px 14px;font:15px/1.4 Helvetica,Arial,sans-serif;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 4px 18px rgba(0,0,0,.3)}' +
    '#ec-pill button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:7px 12px;background:#fff;color:#1b3a8c;cursor:pointer;white-space:nowrap}' +
    '#ec-sent{margin:8px 0;padding:8px 12px;border-radius:10px;background:#e6f5ec;color:#1B7F4B;font-weight:700;font-size:15px}' +
    '@media print{#ec-bar,#ec-modal,#ec-pill,#ec-sent{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var bar = null, pill = null;
  function setStatus(ok, state) {
    var html;
    if (!profile) return;
    var note = !configured ? '<span class="warn">Demo mode · not saved yet</span>'
      : (state === 'queued' ? '<span class="warn">Saved on your phone · will send when online</span>' : '<span class="ok">✓ Visit recorded today · ការចូលប្រើបានកត់ត្រា</span>');
    if (soft) {
      if (!pill) { pill = document.createElement('div'); pill.id = 'ec-pill'; document.body.appendChild(pill); }
      pill.innerHTML = '<span>' + note + '</span>';
      setTimeout(function () { if (pill && pill.parentNode) pill.parentNode.removeChild(pill); pill = null; }, 5000);
      return;
    }
    if (!bar) { bar = document.createElement('div'); bar.id = 'ec-bar'; document.body.insertBefore(bar, document.body.firstChild); }
    html = '<span><a href="' + ROOT + 'index.html">🏠 Home</a> &nbsp;·&nbsp; <a href="' + ROOT + 'dictionary.html">📖 Dictionary</a></span>' +
      '<span>' + esc(profile.name) + ' · ' + esc(profile.cls) + ' · ID ' + esc(profile.id) + ' &nbsp; ' + note + ' &nbsp; <b id="ec-time"></b> &nbsp; <button type="button" id="ec-change">Change · ប្តូរ</button></span>';
    bar.innerHTML = html; showTime();
    document.getElementById('ec-change').onclick = function () { openModal(true); };
  }

  function openModal(allowCancel) {
    if (document.getElementById('ec-modal')) return;
    var m = document.createElement('div'); m.id = 'ec-modal';
    var p = profile || { id: '', name: '', cls: '' };
    m.innerHTML = '<form autocomplete="off"><h2>Check in · ចូលប្រើ</h2><p>Type this once. You earn your access points when you visit.</p>' +
      '<label for="ec-id">Student ID · អត្តលេខ</label><input id="ec-id" inputmode="text" maxlength="20" value="' + esc(p.id) + '">' +
      '<label for="ec-nm">Your name · ឈ្មោះរបស់អ្នក</label><input id="ec-nm" maxlength="60" value="' + esc(p.name) + '">' +
      '<label for="ec-cl">Class · ថ្នាក់</label><input id="ec-cl" maxlength="20" placeholder="7A" value="' + esc(p.cls) + '">' +
      '<div class="err" id="ec-err"></div><div class="row"><button type="submit">Start · ចាប់ផ្តើម</button>' + (allowCancel ? '<button type="button" class="x" id="ec-cancel">Cancel</button>' : '') + '</div></form>';
    document.body.appendChild(m);
    var f = m.querySelector('form');
    if (allowCancel) m.querySelector('#ec-cancel').onclick = function () { m.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var id = f.querySelector('#ec-id').value.trim(), nm = f.querySelector('#ec-nm').value.trim().replace(/\s+/g, ' '), cl = f.querySelector('#ec-cl').value.trim();
      if (!id || !nm || !cl) { f.querySelector('#ec-err').textContent = 'Please fill in all three boxes. · សូមបំពេញទាំងបីប្រអប់។'; return; }
      profile = { id: id, name: nm, cls: cl };
      lsSet('ec_profile', JSON.stringify(profile));
      m.remove();
      prefill(); logVisit(); setStatus(true);
    };
    setTimeout(function () { f.querySelector('#ec-id').focus(); }, 50);
  }

  /* ---------- practice pages: fill the name boxes, send the score ---------- */
  function prefill() {
    if (!profile) return;
    var n = document.getElementById('name'), c = document.getElementById('cls');
    if (n && c) { n.value = profile.name; c.value = profile.cls; n.readOnly = c.readOnly = true; }
  }
  function hookPractice() {
    var btn = document.getElementById('check');
    if (!btn || !document.getElementById('score')) return;
    btn.addEventListener('click', function () {
      setTimeout(function () {
        var s = document.getElementById('score').textContent || '';
        var m = s.match(/(\d+)\s*\/\s*(\d+)\s*$/);
        if (!m) return;
        var d = (document.getElementById('scd') || {}).textContent || '';
        var box = document.getElementById('ec-sent');
        if (!box) { box = document.createElement('div'); box.id = 'ec-sent'; document.getElementById('scd').parentNode.appendChild(box); }
        box.textContent = '…';
        send('score', { score: +m[1], max: +m[2], detail: d }).then(function (r) {
          box.textContent = r === 'sent' ? '✓ Score sent to your teacher · ពិន្ទុបានផ្ញើទៅគ្រូ'
            : r === 'queued' ? 'Score saved on your phone. It will be sent when you are online.'
            : r === 'demo' ? 'Demo mode: score not saved (teacher has not finished setup).' : 'Please check in first.';
        });
      }, 0);
    });
  }

  /* ---------- start ---------- */
  function start() {
    prefill(); hookPractice(); flush();
    if (profile) { logVisit(); setStatus(true); flushTime(); }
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
