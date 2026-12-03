/* ============================================================
   La Cantera · Service Worker de Notificaciones (Web Push & PWA)
   Solo PUSH y ciclo de vida PWA: sin caché ni interceptor `fetch`
   para no interferir con los chunks con hash ni con `src/lib/version.ts`.
   Usa rutas BrowserRouter (`/app`, `/app/administracion`, etc.).
   ============================================================ */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function normalizarDestino(url) {
  const raw = String(url || '').trim();
  if (!raw || raw === '/') return '/app';
  if (/^[a-z][a-z\d+.-]*:/i.test(raw) || raw.startsWith('//') || raw.includes('\\')) return '/app';
  const sinHash = raw.replace(/^\/?#/, '');
  const path = sinHash.startsWith('/') ? sinHash : '/' + sinHash;
  if (/^\/(?:app|v)(?:[/?#]|$)/.test(path) || /^\/entrar(?:[?#]|$)/.test(path)) return path;
  return '/app' + path;
}

self.addEventListener('push', (event) => {
  let data = {};
  try {
    const payload = event.data ? event.data.json() : {};
    data = payload && typeof payload === 'object' ? payload : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'Minería Internacional TS · La Cantera';
  const options = {
    body: data.body || data.message || '',
    icon: data.icon || '/favicon-192.png',
    badge: '/favicon-32.png',
    tag: data.tag || undefined,
    renotify: Boolean(data.tag),
    data: { url: normalizarDestino(data.url || data.link || '/app') },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = normalizarDestino(event.notification.data && event.notification.data.url);
  event.waitUntil((async () => {
    const clientes = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const cliente of clientes) {
      if ('focus' in cliente) {
        try {
          await cliente.focus();
          if (url && 'navigate' in cliente) await cliente.navigate(url);
          return;
        } catch {
          /* si el navegador no permite navegar, al menos enfoca la ventana */
        }
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
});
