// Sin conexión: red primero y, si falla, lo último guardado.
// Las cachés se comparten con las demás apps de la misma web: aquí solo se tocan las que empiezan por "brain-".
const CACHE = "brain-v2";
const ARCHIVOS = ["./", "css/app.css", "js/app.js", "js/ui.js", "js/inicio.js", "js/diario.js", "js/ajustes.js", "js/tareas.js", "js/marco.js",
  "js/datos.js", "js/fechas.js", "js/catalogo.js", "js/entreno.js", "js/sinc.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("brain-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Otra app de la misma web puede borrar esta caché al actualizarse: la página pide revisarla y aquí se repone.
self.addEventListener("message", (e) => {
  if (e.data !== "revisar-cache") return;
  e.waitUntil(caches.open(CACHE).then(async (c) => { if ((await c.keys()).length < ARCHIVOS.length) await c.addAll(ARCHIVOS); }).catch(() => {}));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request, { cache: "no-cache" });
      if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia))); }
      return r;
    } catch {
      return (await caches.match(e.request)) || (e.request.mode === "navigate" && (await caches.match("./"))) || Response.error();
    }
  })());
});
