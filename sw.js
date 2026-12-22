/* Offline cache: pages try the network first (so your updates show), everything else is
   served from the phone's cache first. The dictionary is downloaded only once. */
var CACHE = 'ec-v87';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(['./', 'index.html', 'dictionary.html', 'assets/site.js', 'assets/config.js', 'assets/site.css', 'assets/dictedit.js', 'assets/outline.js', 'assets/km.js', 'assets/community.js', 'wall.html', 'assets/fonts/siemreap-khmer-400-normal.woff2'].map(function (u) { return new Request(u, { cache: 'reload' }); })).catch(function () {});
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var sameOrFont = u.origin === location.origin || /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  if (!sameOrFont) return;
  var isDict = /\/dictionary\.html$/.test(u.pathname);                // big page (2.5 MB): show the saved copy at once, refresh it in the background
  var isPage = !isDict && (r.mode === 'navigate' || /\.html$/.test(u.pathname)) || /\/assets\/(config|site|edit|dictedit|outline|km|community)\.(js|css)$/.test(u.pathname) || /\/dict-edits\.json$/.test(u.pathname);
  if (isDict) {
    var key = new Request(u.origin + u.pathname);                      // one saved copy, whatever the ?q= / ?mini= part is
    e.respondWith(caches.match(key).then(function (m) {
      var net = fetch(key, { cache: 'no-cache' }).then(function (res) { if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); } return res; }).catch(function () { return m; });
      return m || net;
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
