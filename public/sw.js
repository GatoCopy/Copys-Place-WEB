/* Copy's Place — service worker
   Hace la página instalable y le deja abrir sin conexión.
   - Archivos propios (HTML, CSS, JS, datos): primero la red (así siempre ves lo último) y,
     si no hay conexión, la copia guardada.
   - Fuentes e imágenes: primero la copia guardada.
   - Nunca toca /api/ (salvo /api/contenido), PDFs ni peticiones que no sean GET. */
const VERSION = "cp-v14";
/* Solo lo imprescindible. La versión clásica, las temporadas, el juego y el perro se guardan
   la primera vez que se usan (así instalar la app en el móvil descarga menos). */
const SHELL = [
  "/", "/css/theme.css", "/css/style.css", "/css/pet.css", "/css/hero.css", "/css/dock.css", "/css/panel.css", "/css/sky.css", "/css/original.css", "/css/cartoon.css",
  "/data/calendar.js", "/data/content.js", "/api/contenido",
  "/js/core.js", "/js/carousel.js", "/js/sections.js", "/js/library.js", "/js/ruta.js", "/js/boot.js", "/js/hero.js", "/js/dock.js", "/js/panel.js",
  "/js/guestbook.js", "/js/tema.js", "/js/seasons.js", "/js/pet.js", "/js/extras2.js", "/js/extras.js", "/js/v37.js", "/js/nav.js", "/js/onboard.js", "/js/sky.js", "/js/aviso.js", "/js/presenta.js",
  "/assets/favicon.svg", "/404.html", "/novedades.html"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  /* /api/contenido es el contenido del sitio (novedades desde Cloudflare): red primero y copia si no hay conexión */
  if ((url.pathname.startsWith("/api/") && url.pathname !== "/api/contenido") || url.pathname.endsWith(".pdf") || req.headers.has("range")) return;

  const staticAsset = /\.(woff2?|png|jpe?g|webp|avif|gif|svg|ico)$/i.test(url.pathname);
  if (staticAsset) {                                    // copia guardada primero
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }
  e.respondWith(                                        // red primero, copia como respaldo
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});
