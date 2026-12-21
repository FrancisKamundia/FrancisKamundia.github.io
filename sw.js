/* Bora service worker — wallet shell offline support. */
const VERSION = "bora-v22";
const SHELL = [
  "./app.html",
  "./wallet.html",
  "./manifest.webmanifest?v=350",
  "./assets/css/fonts.css",
  "./assets/css/base.css",
  "./assets/css/wallet.css?v=8",
  "./assets/css/stk.css?v=3",
  "./assets/css/altpay.css?v=2",
  "./assets/css/scan.css?v=1",
  "./assets/css/app.css",
  "./assets/css/pwa.css",
  "./assets/fonts/Inter-400.woff2",
  "./assets/fonts/Inter-500.woff2",
  "./assets/fonts/Inter-600.woff2",
  "./assets/fonts/Inter-700.woff2",
  "./assets/fonts/SpaceGrotesk-500.woff2",
  "./assets/js/zs-icons.js",
  "./assets/js/zs-core.js",
  "./assets/js/zs-data.js",
  "./assets/js/zs-scan.js?v=2",
  "./assets/js/api.js",
  "./assets/js/wallet.js?v=10",
  "./assets/js/zs-stk.js?v=4",
  "./assets/js/zs-alt.js?v=3",
  "./assets/js/pwa.js",
  "./boralaw.html",
  "./assets/css/products.css?v=4",
  "./assets/css/boralaw.css?v=4",
  "./assets/js/zs-icons.js?v=2",
  "./assets/js/boralaw.js?v=3",
  "./cards.html",
  "./assets/css/products.css",
  "./assets/css/cards.css?v=3",
  "./assets/js/zs-cards.js?v=1",
  "./assets/js/cards-page.js?v=2",
  "./rotary.html",
  "./assets/css/rotary.css?v=2",
  "./assets/js/rotary.js?v=1",
  "./assets/img/rotary-logo.png",
  "./assets/img/rotary-icon.svg",
  "./sync.html",
  "./assets/css/sync.css",
  "./assets/js/zs-parse.js",
  "./assets/js/sync.js",
  "./about.html",
  "./assets/css/about.css?v=2",
  "./assets/img/icons/icon-192.png",
  "./assets/img/icons/icon-512.png",
  "./assets/img/icons/icon-maskable-512.png",
  "./assets/img/icons/apple-touch-icon.png",
  "./boralawerp.html",
  "./lawerp.html",
  "./lawerp-login.html",
  "./lawerp-signup.html",
  "./lawerp-portal.html",
  "./assets/css/auth-product.css",
  "./assets/css/lawerp.css",
  "./assets/css/lawerp-app.css",
  "./assets/css/lawerp-portal.css",
  "./assets/js/auth-product.js",
  "./assets/js/lawerp.js",
  "./assets/js/lawerp-app.js",
  "./assets/js/lawerp-portal.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // API responses are never cached: sessions, payments and balances must
  // always come from the database.
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(VERSION).then(cache => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match("./app.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(cache => cache.put(req, copy));
      return res;
    }))
  );
});
