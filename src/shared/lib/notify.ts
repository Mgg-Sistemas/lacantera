import { toast, type ToastKind } from '@/shared/ui/Toast';
import { emitirWebPush, type ModuloNotifKey } from '@/shared/lib/webpush';

export interface NotifyOptions {
  persist?: boolean;
  detail?: string;
  link?: string;
  dedup_key?: string;
  destino?: string;
  push?: boolean;
  modulo?: ModuloNotifKey | string;
}

/** Suscriptores que se refrescan cuando se notifica. */
const refreshListeners = new Set<() => void>();
const localPushEmitidos = new Map<string, number>();

export function registrarPushLocalEmitido(dedupKey?: string): void {
  if (!dedupKey) return;
  localPushEmitidos.set(dedupKey, Date.now());
  if (localPushEmitidos.size > 200) {
    const oldest = localPushEmitidos.keys().next().value;
    if (oldest) localPushEmitidos.delete(oldest);
  }
}

export function fuePushEmitidoLocalmente(dedupKey?: string, ventanaMs = 120_000): boolean {
  if (!dedupKey) return false;
  const ts = localPushEmitidos.get(dedupKey);
  if (!ts) return false;
  return Date.now() - ts <= ventanaMs;
}

export function onNotifRefresh(cb: () => void): () => void {
  refreshListeners.add(cb);
  return () => refreshListeners.delete(cb);
}

export function emitNotifRefresh(): void {
  refreshListeners.forEach((fn) => {
    try { fn(); } catch { /* ignore */ }
  });
}

/**
 * Notificación unificada en pantalla (y Push nativo opcional) para La Cantera.
 */
export function notify(
  message: string,
  kind: ToastKind = 'info',
  options: NotifyOptions = {},
): void {
  toast(message, kind);
  emitNotifRefresh();

  if (options.push) {
    const key = options.dedup_key;
    if (!key || !fuePushEmitidoLocalmente(key)) {
      registrarPushLocalEmitido(key);
      void emitirWebPush({
        titulo: message,
        cuerpo: options.detail || 'Revisa el sistema La Cantera.',
        url: options.link || '/app',
        modulo: options.modulo as ModuloNotifKey | undefined,
        tag: key || undefined,
        vibrar: true,
      });
    }
  }
}
