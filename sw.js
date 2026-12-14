const CACHE = 'freekaam-v58';
const CORE_FILES = ['./', './index.html', './date-utils.js', './styles.css', './app.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './costing.js', './accounting.js', './einvoice.js', './company-manager.js', './india-locations.js', './vendor/qrcode.min.js', './vendor/sjcl.js', './vault-crypto.js', './vault.js', './vendor/SJCL-LICENSE.txt', './security.html', './csv-export.js', './csv-decrypt.html', './csv-decrypt.js', './download.html', './app-install.js', './analytics.js', './release.json'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('freekaam-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isCoreAsset = request.mode === 'navigate' ||
    CORE_FILES.some(file => url.pathname.endsWith(file.replace('./', '/')));

  if (isCoreAsset) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || (request.mode === 'navigate' ? caches.match('./index.html') : Response.error());
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(hit => hit || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
