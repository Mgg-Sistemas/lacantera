/* ============================================================
   La Cantera · Delivery · Cálculos del Centro de Control (PC)
   ============================================================ */
import type { FilaHistorialCruda } from './delivery.repository';
import {
  ALMACEN_RETIRO, MOTIVO_RECIBIDA_ALMACEN, UBICACION_VIEJA_MS, destinoDe, esRetiroAlmacen,
  mensajeAceptado, mensajeCancelado, mensajeEnRuta, mensajeEntregado, minutosEntre,
  resumenPorDelivery, type EstadoDelivery, type FotoDelivery, type OrigenDelivery, type PedidoDelivery,
} from './delivery';

export type RangoDelivery = 'hoy' | 'semana' | 'mes';

export const RANGOS_DELIVERY: { valor: RangoDelivery; label: string }[] = [
  { valor: 'hoy', label: 'Hoy' },
  { valor: 'semana', label: 'Esta semana' },
  { valor: 'mes', label: 'Este mes' },
];

const isoDia = (d: Date) => d.toISOString().slice(0, 10);

export function rangoDelivery(r: RangoDelivery, hoy: string): { desde: string; hasta: string } {
  const [y, m, d] = hoy.split('-').map(Number);
  if (r === 'hoy') return { desde: hoy, hasta: hoy };
  if (r === 'mes') return { desde: isoDia(new Date(Date.UTC(y, m - 1, 1))), hasta: hoy };
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const desdeLunes = (dow + 6) % 7;
  return { desde: isoDia(new Date(Date.UTC(y, m - 1, d - desdeLunes))), hasta: hoy };
}

export function rangoDeliveryActivo(desde: string, hasta: string, hoy: string): RangoDelivery | null {
  for (const r of RANGOS_DELIVERY) {
    const x = rangoDelivery(r.valor, hoy);
    if (x.desde === desde && x.hasta === hasta) return r.valor;
  }
  return null;
}

export function conteoPorEstado(pedidos: Pick<PedidoDelivery, 'estado'>[]): Record<EstadoDelivery, number> {
  const c: Record<EstadoDelivery, number> = { por_tomar: 0, aceptado: 0, en_ruta: 0, entregado: 0, cancelado: 0 };
  for (const p of pedidos) if (p.estado in c) c[p.estado]++;
  return c;
}

export function sePuedeCancelar(p: Pick<PedidoDelivery, 'estado' | 'pedido_id'>): boolean {
  return !!p.pedido_id && (p.estado === 'aceptado' || p.estado === 'en_ruta');
}

export function mensajeDelPedido(p: PedidoDelivery): { titulo: string; texto: string } | null {
  const rep = p.repartidor_nombre || 'Delivery';
  const que = esRetiroAlmacen(p) ? 'Retiro' : 'Pedido';
  switch (p.estado) {
    case 'aceptado':
      return { titulo: `${que} aceptado`, texto: mensajeAceptado(p, rep, p.aceptado_en) };
    case 'en_ruta':
      return { titulo: 'Delivery en camino', texto: mensajeEnRuta(p, rep, p.en_ruta_en) };
    case 'entregado':
      return { titulo: `${que} entregado`, texto: mensajeEntregado(p, rep, destinoDe(p), p.nota_entrega, p.entregado_en) };
    case 'cancelado':
      return { titulo: `${que} cancelado`, texto: mensajeCancelado(p, rep, p.motivo_cancel || 'Sin motivo', p.detalle_cancel, p.cancelado_en) };
    default:
      return null;
  }
}

export function duracionTxt(min: number | null | undefined): string {
  if (min == null || !Number.isFinite(min)) return '—';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return `${h} h ${String(min % 60).padStart(2, '0')} min`;
}

export function ubicacionVieja(actualizadoEn: string | null | undefined, ahora: number = Date.now()): boolean {
  const t = actualizadoEn ? new Date(actualizadoEn).getTime() : NaN;
  return !Number.isFinite(t) || ahora - t > UBICACION_VIEJA_MS;
}

export function escaparHtml(s: string | null | undefined): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export interface FilaHistorialDelivery {
  repartidor_id?: string | null;
  evidencias?: { recibo: FotoDelivery[]; factura: FotoDelivery[]; entrega: FotoDelivery[] };
  id: string;
  orden_id: number;
  origen: OrigenDelivery;
  fecha: string;
  oc: string;
  proveedor: string;
  repartidor: string;
  estado: EstadoDelivery;
  en_ruta_en: string | null;
  entregado_en: string | null;
  cancelado_en: string | null;
  motivo_cancel: string | null;
  almacen_entrega: string | null;
  nota_entrega: string | null;
  fotos: number;
  total: number;
  moneda: string;
  minutos: number | null;
  productos?: string;
}

export function armarFilasHistorial(rows: FilaHistorialCruda[], proveedores: Map<number, string>): FilaHistorialDelivery[] {
  return rows.map((r) => {
    const o = r.orden;
    const retiro = r.origen === 'almacen';
    const recibidaPorAlmacen = !retiro && (r.estado === 'aceptado' || r.estado === 'en_ruta') && !!o?.recibida_en;
    const estado = (recibidaPorAlmacen ? 'cancelado' : r.estado) as EstadoDelivery;
    const recibo = Array.isArray(r.fotos_recibo) ? (r.fotos_recibo as FotoDelivery[]) : [];
    const factura = Array.isArray(r.fotos_factura) ? (r.fotos_factura as FotoDelivery[]) : [];
    const entrega = Array.isArray(r.fotos_entrega) ? (r.fotos_entrega as FotoDelivery[]) : [];
    const productos = (o?.items ?? [])
      .map((x) => (x?.nombre ?? '').trim())
      .filter(Boolean)
      .join(', ');
    return {
      id: r.id,
      orden_id: r.orden_id,
      origen: retiro ? 'almacen' : 'compra',
      fecha: r.aceptado_en,
      oc: o ? (retiro ? o.codigo : (o.oc_codigo || o.codigo)) : '—',
      proveedor: retiro ? ALMACEN_RETIRO : ((o?.proveedor_id != null && proveedores.get(o.proveedor_id)) || '—'),
      repartidor: r.repartidor_nombre || r.repartidor_email || '—',
      repartidor_id: r.repartidor_id ?? null,
      evidencias: { recibo, factura, entrega },
      estado,
      en_ruta_en: r.en_ruta_en,
      entregado_en: r.entregado_en,
      cancelado_en: recibidaPorAlmacen ? (o?.recibida_en ?? null) : r.cancelado_en,
      motivo_cancel: recibidaPorAlmacen ? MOTIVO_RECIBIDA_ALMACEN : r.motivo_cancel,
      almacen_entrega: r.almacen_entrega,
      nota_entrega: r.nota_entrega ?? null,
      fotos: recibo.length + entrega.length + factura.length,
      total: retiro ? 0 : (Number(o?.total) || 0),
      moneda: o?.moneda || 'USD',
      minutos: estado === 'entregado' ? minutosEntre(r.aceptado_en, r.entregado_en) : null,
      ...(productos ? { productos } : {}),
    };
  });
}

export function repartidoresDe(filas: Pick<FilaHistorialDelivery, 'repartidor'>[]): string[] {
  return [...new Set(filas.map((f) => f.repartidor).filter((x) => x && x !== '—'))].sort((a, b) => a.localeCompare(b, 'es'));
}

export function filtrarPorOrigen<T extends Pick<FilaHistorialDelivery, 'origen'>>(filas: T[], origen: OrigenDelivery | '' | null | undefined): T[] {
  return origen ? filas.filter((f) => f.origen === origen) : filas;
}

export function filtrarPorRepartidor<T extends Pick<FilaHistorialDelivery, 'repartidor'>>(filas: T[], repartidor: string): T[] {
  return repartidor ? filas.filter((f) => f.repartidor === repartidor) : filas;
}

export type ResumenDelivery = ReturnType<typeof resumenPorDelivery>[number];

export function resumenHistorial(filas: FilaHistorialDelivery[]): ResumenDelivery[] {
  const comoPedidos = filas.map((f) => ({
    estado: f.estado,
    motivo_cancel: f.motivo_cancel,
    repartidor_nombre: f.repartidor === '—' ? null : f.repartidor,
    aceptado_en: f.fecha,
    entregado_en: f.entregado_en,
  })) as unknown as PedidoDelivery[];
  return resumenPorDelivery(comoPedidos);
}

export function totalesResumen(r: ResumenDelivery[]): {
  entregados: number;
  cancelados: number;
  enCurso: number;
  minutosPromedio: number | null;
} {
  let entregados = 0;
  let cancelados = 0;
  let enCurso = 0;
  let suma = 0;
  let n = 0;
  for (const x of r) {
    entregados += x.entregados;
    cancelados += x.cancelados;
    enCurso += x.enCurso;
    if (x.minutosPromedio != null && x.entregados > 0) {
      suma += x.minutosPromedio * x.entregados;
      n += x.entregados;
    }
  }
  return { entregados, cancelados, enCurso, minutosPromedio: n ? Math.round(suma / n) : null };
}

export function minutosPromedio(filas: Pick<FilaHistorialDelivery, 'estado' | 'minutos'>[]): number | null {
  const ms = filas
    .filter((f) => f.estado === 'entregado' && f.minutos != null && Number.isFinite(f.minutos) && f.minutos >= 0)
    .map((f) => f.minutos as number);
  return ms.length ? Math.round(ms.reduce((s, x) => s + x, 0) / ms.length) : null;
}

export function minutosTxt(m: number | null): string {
  return m == null ? '—' : duracionTxt(m);
}
