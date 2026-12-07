/* ============================================================
   La Cantera · Delivery · Lógica de la vista móvil
   ============================================================ */
import {
  claveDelivery, esRetiroAlmacen, mensajeAceptado, mensajeCancelado, mensajeEntregado,
  type PedidoDelivery, type RechazoDelivery,
} from './delivery';

export interface PuntoGps {
  lat: number;
  lng: number;
}
export interface EnvioGps extends PuntoGps {
  t: number;
}

export const UBICACION_CADA_MS = 30_000;
export const UBICACION_METROS = 50;
export const UBICACION_MIN_MS = 5_000;

export function distanciaMetros(a: PuntoGps, b: PuntoGps): number {
  const R = 6_371_000;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function debeEnviarUbicacion(ultimo: EnvioGps | null, ahora: EnvioGps): boolean {
  if (!ultimo) return true;
  const dt = ahora.t - ultimo.t;
  if (dt < UBICACION_MIN_MS) return false;
  if (dt >= UBICACION_CADA_MS) return true;
  return distanciaMetros(ultimo, ahora) > UBICACION_METROS;
}

export function errorUbicacion(code: number | null | undefined): string {
  if (code === 1) {
    return 'El teléfono no tiene permiso de ubicación para esta página. Activa «Ubicación» › «Permitir» en los permisos del navegador y recarga.';
  }
  if (code === 2) return 'No hay señal de GPS. Enciende la ubicación del teléfono o sal a un área despejada.';
  if (code === 3) return 'El GPS está tardando en responder. Seguimos intentando…';
  return 'No se pudo leer la ubicación del dispositivo.';
}

export function telHref(telefono: string | null | undefined): string | null {
  const t = String(telefono ?? '').trim();
  const limpio = t.replace(/(?!^\+)[^\d]/g, '');
  return limpio.replace(/\D/g, '').length >= 7 ? `tel:${limpio}` : null;
}

export function mapaHref(direccion: string | null | undefined): string | null {
  const d = String(direccion ?? '').trim();
  return d ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d)}` : null;
}

export type ChipDelivery = 'todos' | 'por_tomar' | 'en_ruta' | 'entregados';

export interface PedidoFeed {
  p: PedidoDelivery;
  disponible: boolean;
}

export const MAX_ENTREGADOS_TELEFONO = 30;
const ts = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() || 0 : 0);

export function rechazadosPor(
  rechazos: Pick<RechazoDelivery, 'orden_id' | 'origen' | 'repartidor_id'>[],
  uid: string | null | undefined,
): Set<string> {
  return new Set(uid ? rechazos.filter((r) => r.repartidor_id === uid).map((r) => claveDelivery(r)) : []);
}

export function armarFeed(
  activos: PedidoDelivery[],
  conCerrados: PedidoDelivery[],
  rechazadosPorMi: Set<string> = new Set(),
): PedidoFeed[] {
  const vistos = new Set<string>();
  const mios: PedidoFeed[] = [];
  const libres: PedidoFeed[] = [];
  for (const p of activos) {
    const k = claveDelivery(p);
    vistos.add(k);
    if (p.estado === 'por_tomar' || p.estado === 'cancelado') {
      if (!rechazadosPorMi.has(k)) libres.push({ p, disponible: true });
    } else if (p.es_mio) {
      mios.push({ p, disponible: false });
    }
  }
  mios.sort((a, b) => (a.p.estado === 'en_ruta' ? 0 : 1) - (b.p.estado === 'en_ruta' ? 0 : 1));
  const entregados = conCerrados
    .filter((p) => !vistos.has(claveDelivery(p)) && p.estado === 'entregado' && p.es_mio)
    .sort((a, b) => ts(b.entregado_en) - ts(a.entregado_en))
    .slice(0, MAX_ENTREGADOS_TELEFONO)
    .map((p) => ({ p, disponible: false }));
  return [...mios, ...libres, ...entregados];
}

export function enChip(f: PedidoFeed, chip: ChipDelivery): boolean {
  if (chip === 'todos') return true;
  if (chip === 'por_tomar') return f.disponible;
  if (chip === 'en_ruta') return !f.disponible && (f.p.estado === 'aceptado' || f.p.estado === 'en_ruta');
  return f.p.estado === 'entregado';
}

export type EstadoTarjeta = 'por_tomar' | 'en_camino' | 'entregado' | 'cancelado';
export function estadoTarjeta(f: PedidoFeed): EstadoTarjeta {
  if (f.disponible) return 'por_tomar';
  if (f.p.estado === 'aceptado' || f.p.estado === 'en_ruta') return 'en_camino';
  return f.p.estado === 'entregado' ? 'entregado' : 'cancelado';
}

export function tramoEnCurso(p: Pick<PedidoDelivery, 'fotos_recibo'>): 1 | 2 {
  return (p.fotos_recibo?.length ?? 0) > 0 ? 2 : 1;
}

export function fueCanceladoPreviamente(p: Pick<PedidoDelivery, 'estado' | 'motivo_cancel'>): boolean {
  return p.estado === 'cancelado' || !!p.motivo_cancel;
}

export function trabajoEnCurso(feed: PedidoFeed[]): PedidoDelivery | null {
  const mios = feed.filter((f) => !f.disponible && f.p.es_mio && (f.p.estado === 'aceptado' || f.p.estado === 'en_ruta'));
  return (mios.find((f) => f.p.estado === 'en_ruta') ?? mios[0])?.p ?? null;
}

export function productosTxt(n: number): string {
  const k = Math.max(0, Math.trunc(Number(n) || 0));
  return `📦 ${k} ${k === 1 ? 'producto' : 'productos'}`;
}

export function mensajeDeEstado(
  p: PedidoDelivery,
  nombre: string,
  verAlmacen: (a: string) => string = (a) => a,
): { titulo: string; texto: string } | null {
  const quien = p.repartidor_nombre?.trim() || nombre;
  const retiro = esRetiroAlmacen(p);
  switch (p.estado) {
    case 'aceptado':
      return { titulo: retiro ? 'Retiro aceptado' : 'Pedido aceptado', texto: mensajeAceptado(p, quien, p.aceptado_en) };
    case 'en_ruta':
      return { titulo: 'En camino', texto: mensajeAceptado(p, quien, p.en_ruta_en ?? p.aceptado_en) };
    case 'entregado':
      return retiro
        ? {
            titulo: 'Retiro entregado',
            texto: mensajeEntregado(p, quien, (p.almacen_entrega ?? '').trim() || '—', p.nota_entrega, p.entregado_en),
          }
        : {
            titulo: 'Entregado en almacén',
            texto: mensajeEntregado(p, quien, verAlmacen(p.almacen_entrega ?? p.almacen_destino ?? '—'), p.nota_entrega, p.entregado_en),
          };
    case 'cancelado':
      return {
        titulo: retiro ? 'Retiro cancelado' : 'Pedido cancelado',
        texto: mensajeCancelado(p, quien, p.motivo_cancel ?? '—', p.detalle_cancel, p.cancelado_en),
      };
    default:
      return null;
  }
}
