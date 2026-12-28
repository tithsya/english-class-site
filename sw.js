/* Offline cache: pages try the network first (so your updates show), everything else is
   served from the phone's cache first. The dictionary (7 MB) is kept in its own cache, 'ec-dict',
   and is downloaded again only when site.js asks for a new dictionary version (?dv=…). */
var CACHE = 'ec-v203', DCACHE = 'ec-dict';
var DV = '186';   // the dictionary's version: keep the same as DICT_V in assets/site.js. A link to dictionary.html without ?dv= gets this version too.
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(['./', 'index.html', 'assets/site.js', 'assets/config.js', 'assets/site.css', 'assets/dictedit.js', 'assets/outline.js', 'assets/km.js', 'assets/community.js', 'wall.html', 'assets/fonts/siemreap-khmer-400-normal.woff2'].map(function (u) { return new Request(u, { cache: 'reload' }); })).catch(function () {});
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== DCACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var sameOrFont = u.origin === location.origin || /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  if (!sameOrFont) return;
  var isDict = /\/dictionary\.html$/.test(u.pathname);                // big page (2.5 MB): show the saved copy at once, refresh it in the background
  var isPage = !isDict && (r.mode === 'navigate' || /\.html$/.test(u.pathname)) || /\/assets\/(config|site|edit|fix|dictfix|dictedit|outline|km|community)\.(js|css)$/.test(u.pathname) || /\/dict-edits\.json$/.test(u.pathname);
  if (isDict) {
    var dv = (u.searchParams.get('dv') || DV).replace(/[^0-9a-z.-]/gi, '').slice(0, 12);
    var base = new Request(u.origin + u.pathname), key = dv ? new Request(u.origin + u.pathname + '?dv=' + dv) : base;
    e.respondWith(caches.open(DCACHE).then(function (c) {
      function fromNet(k) {                                              // download the dictionary, keep it as k (only one copy is kept)
        return fetch(base, { cache: 'no-cache' }).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            c.keys().then(function (ks) { return Promise.all(ks.map(function (x) { return x.url !== k.url ? c.delete(x) : null; })); })
              .then(function () { return c.put(k, copy); });
          }
          return res;
        });
      }
      return c.keys().then(function (ks) {
        var saved = ks.length ? ks[ks.length - 1] : null;
        if (dv) {                                                        // the pop-up asks for a version: use it if saved, else download it now
          if (saved && saved.url === key.url) return c.match(saved);
          return fromNet(key).catch(function () { return saved ? c.match(saved) : caches.match(base); });
        }
        if (saved) {                                                     // no version asked (an old link): show the saved copy
          if (saved.url === base.url) fromNet(base).catch(function () {});   // and refresh it in the background if it has no version yet
          return c.match(saved);
        }
        return fromNet(base).catch(function () { return caches.match(base); });
      });
    }));
    return;
  }
  if (isPage) {
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(function (res) {   // always ask the server first, so updates show at once
      var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); return res;
    }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match('index.html'); }); }));
  } else {
    e.respondWith(caches.match(r).then(function (m) {
      var net = fetch(r).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); }
        return res;
      }).catch(function () { return m; });
      return m || net;
    }));
  }
});
