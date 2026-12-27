const CACHE = 'jmp-static-v3';

const STATIC = [
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(STATIC))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith('jmp-static-') &&
              key !== CACHE
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  const assets = STATIC.map(path =>
    new URL(path, self.registration.scope).href
  );

  // Cache only the explicitly listed static assets.
  if (assets.includes(url.href)) {
    event.respondWith(
      caches.match(request)
        .then(hit => hit || fetch(request))
    );
    return;
  }

  // Never cache customer pages or backend responses.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          `<!doctype html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport"
              content="width=device-width,initial-scale=1">
            <title>JMP Car Wash</title>
          </head>
          <body style="
            font-family:Arial,sans-serif;
            background:#101820;
            color:white;
            text-align:center;
            padding:40px 20px;
          ">
            <h1>JMP Car Wash</h1>
            <p>You are currently offline.</p>
            <p>Please reconnect to the internet to access your loyalty card, rewards and bookings.</p>
            <button onclick="location.reload()"
              style="
                background:#166534;
                color:white;
                border:none;
                padding:12px 24px;
                border-radius:8px;
                cursor:pointer;
              ">
              Try Again
            </button>
          </body>
          </html>`,
          {
            headers: {
              'Content-Type':
                'text/html; charset=utf-8',
              'Cache-Control': 'no-store'
            }
          }
        )
      )
    );
  }
});