/*
 * Service worker de __TITRE__ : réseau d'abord, cache en secours hors ligne.
 * Tout fichier chargé par la page doit figurer dans SHELL. Le numéro se change par l'outil commun
 * (node outils/salle.mjs version __DEPOT__ correctif).
 */
const VERSION = 'v0.1.0';
const CACHE = `__DEPOT__-${VERSION}`;
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/intro.js', 'js/socle.js', 'js/tactile.js', 'js/donnees.js', 'js/jeu.js',
  'js/extras.js', 'manifest.webmanifest', 'icons/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(request, copy)); }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
