/* Stillwater service worker.
   Bump CACHE (v1 -> v2 ...) whenever you upload a new index.html,
   so installed copies pick up the update. */
var CACHE = 'stillwater-v11';
var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* Cache first for instant, offline-safe loads; refresh the cache in the
   background whenever the network is reachable. */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var isAudio = url.pathname.indexOf('/audio/') !== -1;
  function isHtml(r) {
    return !!r && /text\/html/i.test(r.headers.get('content-type') || '');
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (isAudio && isHtml(hit)) hit = undefined;
      var net = fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok && !(isAudio && isHtml(res))) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
      if (hit) {
        net.catch(function () {});
        return hit;
      }
      return net.catch(function () { return caches.match('./index.html'); });
    })
  );
});
