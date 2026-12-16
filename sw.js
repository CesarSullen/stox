const CACHE_NAME = "stox-v4.8.0";
const STATIC_ASSETS = [
  // Page
  "./",
  "./index.html",
  "./css/style.css",
  "./js/main.js",
  "./js/sw-update.js",
  "./js/auth.js",
  "./js/push.js",
  "./js/pdf.js",
  "./js/jspdf.umd.min.js",
  "./js/jspdf.plugin.autotable.min.js",
  "./manifest.json",
  "./assets/opengraph/icon-192.png",
  "./assets/opengraph/icon-512.png",
  "./assets/opengraph/icon-512-maskable.png",

  // App Icons
  "./assets/opengraph/logo.png",
  "./assets/opengraph/stox-logo-text.svg",

  // UI Icons
  "./assets/icons/arrow-circle-down.svg",
  "./assets/icons/arrow-circle-up.svg",
  "./assets/icons/arrow-counter-clockwise.svg",
  "./assets/icons/calendar-check-duotone.svg",
  "./assets/icons/call-bell.svg",
  "./assets/icons/chart-line-up-duotone.svg",
  "./assets/icons/chart-pie-slice.svg",
  "./assets/icons/check-circle-fill.svg",
  "./assets/icons/copy-simple-bold.svg",
  "./assets/icons/file-arrow-down.svg",
  "./assets/icons/file-arrow-up.svg",
  "./assets/icons/google-logo.svg",
  "./assets/icons/gear-six.svg",
  "./assets/icons/handbag-simple.svg",
  "./assets/icons/house.svg",
  "./assets/icons/magnifying-glass.svg",
  "./assets/icons/money-wavy-duotone.svg",
  "./assets/icons/package-duotone.svg",
  "./assets/icons/package.svg",
  "./assets/icons/plus-circle.svg",
  "./assets/icons/plus.svg",
  "./assets/icons/receipt.svg",
  "./assets/icons/shopping-cart-simple-duotone.svg",
  "./assets/icons/telegram.svg",
  "./assets/icons/x-circle-fill.svg",
  "./assets/icons/x-circle.svg",
  "./assets/opengraph/synthocean-logo.svg",

  // Typography
  "./typography/Outfit-Regular.woff2",
  "./typography/Outfit-Bold.woff2",
  "./typography/Outfit-SemiBold.woff2",
];

// Core files needed to render the app: if these fail, the install fails
const CORE_ASSETS = STATIC_ASSETS.slice(0, 11);

// Install
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Skip the HTTP cache so a new version never stores old files
      const fresh = (url) => new Request(url, { cache: "reload" });
      await cache.addAll(CORE_ASSETS.map(fresh));

      // The rest is best effort, one missing file must not block the update
      await Promise.allSettled(
        STATIC_ASSETS.slice(CORE_ASSETS.length).map((url) =>
          cache.add(fresh(url)),
        ),
      );
    })(),
  );
});

// The page asks the waiting version to take over
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

// Activate
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        return Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        );
      })
      .then(() => self.clients.claim()),
  );
});

// Fetch (cache-first)
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (
    event.request.method !== "GET" ||
    url.hostname.includes("onrender.com") ||
    !url.origin.includes(self.location.origin)
  ) {
    return;
  }

  // Read only from this version's cache, never from an older one
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const response = await cache.match(event.request);
      return response || fetch(event.request);
    }),
  );
});

// Push (the server sends the premium ending notice)
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = {};
  }

  event.waitUntil(
    self.registration.showNotification(data.title || "STOX", {
      body: data.body,
      tag: data.tag,
      renotify: Boolean(data.tag),
      icon: "./assets/opengraph/icon-192.png",
      badge: "./assets/opengraph/icon-192.png",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    (async () => {
      const windows = await clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      if (windows.length > 0) await windows[0].focus();
      else await clients.openWindow(self.registration.scope);
    })(),
  );
});
