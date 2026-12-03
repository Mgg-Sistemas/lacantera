/** Adapta enlaces de GT y de La Cantera a BrowserRouter y mantiene el mismo origen. */
export function normalizarRutaPush(ruta?: string | null): string {
  const raw = (ruta ?? '').trim();
  if (!raw || raw === '/') return '/app';
  if (/^[a-z][a-z\d+.-]*:/i.test(raw) || raw.startsWith('//') || raw.includes('\\')) return '/app';
  const sinHash = raw.replace(/^\/?#/, '');
  const path = sinHash.startsWith('/') ? sinHash : `/${sinHash}`;
  if (/^\/(?:app|v)(?:[/?#]|$)/.test(path) || /^\/entrar(?:[?#]|$)/.test(path)) return path;
  return `/app${path}`;
}
