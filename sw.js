const key = "bowl-lab-v1",
  files = [
    "./",
    "index.html",
    "app.js",
    "style.css",
    "recipes.js",
    "data.js",
    "manifest.webmanifest",
    "icon.png",
    "small.png",
    ...Array.from({ length: 9 }, (_, i) => "bowl" + i + ".webp"),
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("bowl-lab-") && k !== key)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  );
self.onfetch = (e) => {
  if (e.request.url.startsWith(self.registration.scope))
    e.respondWith(
      caches
        .open(key)
        .then((c) => c.match(e.request))
        .then((r) => r || fetch(e.request)),
    );
};
