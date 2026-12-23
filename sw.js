// Service worker minimal : permet d'installer le site comme une application.
// Les fichiers sont toujours demandés au serveur en priorité (pas de vieille version en cache).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request));
});
