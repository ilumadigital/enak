'use strict';
// Deliberately cache only public visual assets. No navigations, account data or POST requests.
const root = self.registration.scope;
const prefix = 'enak-' + new URL(root).pathname;
const version = prefix + '00e7f71c4f501f99';
const assets = ['app.css', 'app.js', 'icon-192.png', 'icon-512.png', 'app.webmanifest'].map(
  (path) => new URL(path, root).href,
);
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(assets))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(prefix) && k !== version).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(root)) return;
  if (assets.includes(request.url)) {
    event.respondWith(fetch(request).catch(() => caches.open(version).then((cache) => cache.match(request))));
  } else if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            '<!doctype html><html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="' +
              root +
              'app.css"><title>ΕΝΑΚ</title><body class="gate"><main class="locked"><div class="over">ΕΝΑΚ</div><h1>Είσαι εκτός σύνδεσης.</h1><p>Συνδέσου στο διαδίκτυο για να δεις τα στοιχεία σου.</p><a class="button" href="' +
              root +
              '">Δοκιμή ξανά</a></main></body></html>',
            {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
            },
          ),
      ),
    );
  }
});
