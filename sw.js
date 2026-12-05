/* Glucides de l'assiette : fonctionnement hors ligne.
   Changez VERSION à chaque mise à jour de index.html pour que les téléphones prennent la nouvelle version. */
const VERSION = "glucides-2026-12-05";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  // Page : le réseau si il répond vite (pour avoir la dernière version), sinon la copie gardée.
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const cached = await cache.match("index.html");
      const net = fetch(req).then(res => { if (res.ok) cache.put("index.html", res.clone()); return res; });
      if (!cached) return net.catch(() => new Response("Hors ligne", { status: 503 }));
      const timeout = new Promise(r => setTimeout(() => r(cached), 2500));
      return Promise.race([net.catch(() => cached), timeout]);
    })());
    return;
  }
  // Fichiers et polices : la copie gardée d'abord, mise à jour en arrière-plan.
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req);
    const net = fetch(req).then(res => {
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  })());
});
