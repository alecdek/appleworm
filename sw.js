/* Hors ligne : appli + carte de New York entière (carte/nyc.pmtiles) gardées sur l'appareil. */
const V = "appleworm-47", MAP = "appleworm-carte-1";
const SHELL = ["./", "index.html", "app.css", "app.js", "prep.js", "touf.js", "config.js", "manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png", "icons/icon-512.png", 
  "touf/cone.webp", "touf/dream.webp", "touf/hero.webp", "touf/kid.webp", "touf/long.webp", "touf/lounge.webp", "touf/nap.webp", "touf/paws.webp", "touf/proud.webp", "touf/roar.webp", "touf/sink.webp", "touf/sit.webp", "touf/sofa.webp", "touf/stare.webp", "touf/throne.webp", "touf/tilt.webp", "touf/window.webp",
  "vendor/maplibre-gl.js", "vendor/maplibre-gl.css", "vendor/pmtiles.js"];
const FONTS = ["Noto Sans Regular", "Noto Sans Medium", "Noto Sans Italic"].flatMap(f => ["0-255", "256-511", "8192-8447"].map(r => `carte/fonts/${f}/${r}.pbf`));
self.addEventListener("install", e => {
  e.waitUntil(Promise.all([
    caches.open(V).then(c => c.addAll(SHELL.map(x => new Request(x, {cache: "reload"})))),
    caches.open(MAP).then(c => c.addAll(["carte/nyc.pmtiles", ...FONTS]))   // ~42 Mo ; les petites rues (82 Mo) viennent au premier zoom rapproché
  ]).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== MAP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;   // Google, géocodage, taux : réseau direct
  if (/\/(carte|vendor)\//.test(u.pathname)) {   // carte, polices, moteur : cache d'abord (gros fichiers qui ne changent pas)
    e.respondWith(caches.match(e.request, {ignoreVary: true}).then(r => r || fetch(e.request).then(r => {
      if (r.ok && r.status === 200) { const cl = r.clone(); caches.open(/\/carte\//.test(u.pathname) ? MAP : V).then(c => c.put(e.request, cl)); }
      return r;
    })));
    return;
  }
  // appli : réseau d'abord (mises à jour), cache si hors ligne
  // (réseau lent : au bout de 1,5 s on ouvre la version gardée, la nouvelle sera là au prochain lancement)
  // « no-cache » : on demande toujours au site si le fichier a changé (GitHub le ferait garder 10 min)
  const net = fetch(u.href, {cache: "no-cache"}).then(r => { if (r.ok) { const cl = r.clone(); caches.open(V).then(c => c.put(e.request, cl)); } return r; });
  const cached = () => caches.match(e.request).then(r => r || caches.match("index.html"));
  e.respondWith(Promise.race([net.catch(cached), new Promise(ok => setTimeout(ok, 1500)).then(() => caches.match(e.request).then(r => r || net))])
    .catch(cached));
});
