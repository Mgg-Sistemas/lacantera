/* ============================================================
   La Cantera · Delivery y Carga Pesada (Clone N Own de GT)

   Flujo operativo:
     1. Compras cotiza/aprueba y confirma el retiro de una OC de productos
        (o Almacén General marca existencias disponibles al revisar una SP).
     2. El repartidor (Delivery o Carga pesada) toma el pedido desde su
        teléfono (la base bloquea la doble toma por (orden_id, origen)),
        sube fotos de material / factura del proveedor, marca retorno y
        registra la entrega en el almacén destino (con fotos y nota).
     3. Al entregar una OC, Almacén General recibe la notificación para
        darle entrada en Inventario (Recepciones por recibir).
     4. Las fotos de factura cargadas por el repartidor quedan visibles en
        Compras («Facturas Delivery»).
   ============================================================ */
import { EMPRESA } from '@/lib/empresa';
import { MODALIDADES_ENTREGA, type ModalidadEntrega } from '@/shared/lib/types';

export type EstadoDelivery = 'por_tomar' | 'aceptado' | 'en_ruta' | 'entregado' | 'cancelado';

/** De dónde sale el pedido: OC de proveedor ('compra') o retiro en Almacén General ('almacen'). */
export type OrigenDelivery = 'compra' | 'almacen';

export const ALMACEN_RETIRO = 'Almacén General';

export interface FotoDelivery {
  path: string;
  filename: string;
}

export interface EventoDelivery {
  at: string;
  evento: string;
  actor?: string | null;
  motivo?: string | null;
}

export interface PedidoDelivery {
  evidencia_registrada_en?: string | null;
  orden_id: number;
  tipo?: 'oc' | 'retiro_almacen';
  flota?: CanalDelivery;
  oc_codigo: string | null;
  codigo: string;
  total: number;
  moneda: string;
  urgente: boolean;
  pagada_en: string | null;
  items: Array<{ nombre: string; cantidad: number; unidad?: string | null; comprar?: boolean }>;
  notas: string | null;
  motivo: string | null;
  finalidad: string | null;
  almacen_destino: string | null;
  almacen_entrega_id?: number | null;
  modalidad_entrega?: ModalidadEntrega | null;
  retiro_confirmado_en?: string | null;
  proveedor_id: number | null;
  proveedor_nombre: string | null;
  proveedor_telefono: string | null;
  proveedor_direccion: string | null;
  proveedor_contacto: string | null;
  analista_id?: string | null;
  analista_email: string | null;
  analista_nombre: string | null;
  analista_telefono: string | null;
  pedido_id: string | null;
  estado: EstadoDelivery;
  repartidor_id: string | null;
  repartidor_nombre: string | null;
  aceptado_en: string | null;
  en_ruta_en: string | null;
  entregado_en: string | null;
  cancelado_en: string | null;
  motivo_cancel: string | null;
  detalle_cancel: string | null;
  almacen_entrega: string | null;
  nota_entrega: string | null;
  fotos_recibo: FotoDelivery[];
  fotos_entrega: FotoDelivery[];
  fotos_factura: FotoDelivery[];
  historial: EventoDelivery[];
  es_mio: boolean;
  origen?: OrigenDelivery;
  unidad_solicitante?: string | null;
  solicitante_nombre?: string | null;
  solicitante_telefono?: string | null;
  revisada_en?: string | null;
  vehiculo_id?: string | null;
  vehiculo_etiqueta?: string | null;
  vehiculo_placa?: string | null;
  vehiculo_icono?: string | null;
  vehiculo_color?: string | null;
  tipo_vehiculo_nombre?: string | null;
  tipo_requerido_id?: string | null;
  tipo_requerido_nombre?: string | null;
}

export interface UbicacionDelivery {
  repartidor_id: string;
  repartidor_email: string | null;
  repartidor_nombre: string | null;
  flota?: CanalDelivery;
  lat: number;
  lng: number;
  precision_m: number | null;
  velocidad: number | null;
  rumbo: number | null;
  pedido_id: string | null;
  actualizado_en: string;
}

export const ESTADO_DELIVERY: Record<EstadoDelivery, { label: string; emoji: string; badge: string }> = {
  por_tomar: { label: 'Por tomar', emoji: '💰', badge: 'warning' },
  aceptado: { label: 'Aceptado', emoji: '🛵', badge: 'info' },
  en_ruta: { label: 'En camino', emoji: '🚚', badge: 'info' },
  entregado: { label: 'Entregado en almacén', emoji: '✅', badge: 'success' },
  cancelado: { label: 'Cancelado', emoji: '⛔', badge: 'danger' },
};

export const MOTIVOS_CANCELACION: string[] = [
  'Tomado por error / Desasignar',
  'El proveedor no tiene el pedido listo',
  'Proveedor cerrado o no atiende',
  'Dirección errada o zona inaccesible',
  'Avería del vehículo',
  'Condiciones climáticas / lluvia fuerte',
  'Falta de combustible',
  'Otro motivo',
];

export const MOTIVOS_NO_DISPONIBLE: string[] = [
  'Estoy en otra entrega',
  'Fuera de mi horario / zona',
  'Avería del vehículo',
  'Falta de combustible',
  'Condiciones climáticas / lluvia fuerte',
  'Otro motivo',
];

export function motivoNoDisponible(opcion: string, detalle?: string | null): string {
  const d = (detalle ?? '').trim();
  if (opcion === MOTIVOS_NO_DISPONIBLE[MOTIVOS_NO_DISPONIBLE.length - 1]) return d;
  return d ? `${opcion} · ${d}` : opcion;
}

/** Referencia geográfica por defecto (Cantera Naiguatá, Estado La Guaira) antes de fijar ubicaciones reales en BD. */
export const CENTRO_MAPA_DEFECTO: [number, number] = [10.618, -66.739];

export const UBICACION_VIEJA_MS = 10 * 60 * 1000;
export const MAX_FOTOS_DELIVERY = 6;

export function ocDe(p: Pick<PedidoDelivery, 'oc_codigo' | 'codigo'>): string {
  return p.oc_codigo || p.codigo;
}

export function esRetiroAlmacen(p: Pick<PedidoDelivery, 'origen'>): boolean {
  return p.origen === 'almacen';
}

export const ORIGEN_DELIVERY: Record<OrigenDelivery, { label: string; emoji: string; corto: string }> = {
  compra: { label: 'OC confirmada (proveedor)', emoji: '🏭', corto: 'Compras' },
  almacen: { label: `Retiro en ${ALMACEN_RETIRO}`, emoji: '📦', corto: 'Almacén' },
};

export function claveDelivery(p: Pick<PedidoDelivery, 'orden_id' | 'origen'>): string {
  return `${p.orden_id}:${p.origen ?? 'compra'}`;
}

export function origenTxt(p: Pick<PedidoDelivery, 'origen' | 'proveedor_nombre'>): string {
  return esRetiroAlmacen(p) ? `📦 Retiro en ${ALMACEN_RETIRO}` : (p.proveedor_nombre?.trim() || '—');
}

export function destinoRetiro(p: Pick<PedidoDelivery, 'unidad_solicitante' | 'solicitante_nombre'>): string {
  return [p.unidad_solicitante?.trim(), p.solicitante_nombre?.trim()].filter(Boolean).join(' · ');
}

export function destinoDe(p: Pick<PedidoDelivery, 'origen' | 'almacen_entrega' | 'almacen_destino' | 'unidad_solicitante' | 'solicitante_nombre'>): string {
  const d = esRetiroAlmacen(p) ? (p.almacen_entrega || destinoRetiro(p)) : (p.almacen_entrega || p.almacen_destino);
  return (d ?? '').trim() || '—';
}

export const MOTIVO_RECIBIDA_ALMACEN = 'Recibida por Almacén';

export function cerradoPorRecepcion(p: Pick<PedidoDelivery, 'estado' | 'motivo_cancel'>): boolean {
  return p.estado === 'cancelado' && p.motivo_cancel === MOTIVO_RECIBIDA_ALMACEN;
}

export function esRetornoPendiente(p: Pick<PedidoDelivery, 'estado' | 'fotos_recibo'>): boolean {
  return p.estado === 'aceptado' && (p.fotos_recibo?.length ?? 0) > 0;
}

export function etiquetaEstado(estado: EstadoDelivery, origen?: OrigenDelivery | null, motivoCancel?: string | null): string {
  if (estado === 'entregado' && origen === 'almacen') return 'Entregado';
  if (estado === 'cancelado' && motivoCancel === MOTIVO_RECIBIDA_ALMACEN) return MOTIVO_RECIBIDA_ALMACEN;
  return ESTADO_DELIVERY[estado]?.label ?? estado;
}

export function almacenRecepcion(p: Pick<PedidoDelivery, 'almacen_destino'>): string {
  return (p.almacen_destino ?? '').trim() || ALMACEN_RETIRO;
}

export function almacenVisible(a: string | null | undefined): string {
  const x = (a ?? '').trim();
  return x || ALMACEN_RETIRO;
}

export type TipoFotoDelivery = 'recibo' | 'entrega' | 'factura';

export function rotuloFotos(origen: OrigenDelivery | null | undefined, tipo: TipoFotoDelivery): string {
  if (tipo === 'factura') return 'Factura del proveedor';
  if (tipo === 'entrega') return origen === 'almacen' ? 'De la entrega' : 'De la entrega en el almacén';
  return origen === 'almacen' ? 'Al retirar en Almacén' : 'Fotos del producto (al recibir del proveedor)';
}

function lineaOrden(p: PedidoDelivery): string {
  return esRetiroAlmacen(p) ? `🔹 *Solicitud:* ${p.codigo}` : `🔹 *Orden:* ${ocDe(p)}`;
}

function lineaOrigen(p: PedidoDelivery): string {
  return esRetiroAlmacen(p) ? `📦 *Retirar en:* ${ALMACEN_RETIRO}` : `🏭 *Proveedor:* ${p.proveedor_nombre ?? '—'}`;
}

export function montoTxt(n: number, moneda: string): string {
  const v = (Number(n) || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (moneda || 'USD').toUpperCase() === 'BS' ? `Bs ${v}` : `$${v}`;
}

export function fechaHoraVE(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-VE', {
    timeZone: 'America/Caracas', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function minutosEntre(a: string | null | undefined, b: string | null | undefined): number | null {
  if (!a || !b) return null;
  const m = (new Date(b).getTime() - new Date(a).getTime()) / 60000;
  return Number.isFinite(m) && m >= 0 ? Math.round(m) : null;
}

function lineasItems(p: PedidoDelivery): string[] {
  return (p.items ?? []).filter((i) => i.comprar !== false)
    .map((i) => `• ${i.nombre} — ${(Number(i.cantidad) || 0).toLocaleString('es-VE', { maximumFractionDigits: 3 })}${i.unidad ? ` ${i.unidad}` : ''}`);
}

export const PIE_DELIVERY = `🏢 *${EMPRESA.razonSocial}* · Delivery`;

function pie(): string[] {
  return ['', PIE_DELIVERY];
}

export function etiquetaModalidadCorta(m: ModalidadEntrega | null | undefined): string {
  const f = MODALIDADES_ENTREGA.find((x) => x.key === (m ?? 'delivery'));
  return f ? `${f.icono} ${f.label}` : '🛵 Delivery';
}

export function mensajeAceptado(p: PedidoDelivery, repartidor: string, cuando?: string | null): string {
  const retiro = esRetiroAlmacen(p);
  const l = [
    retiro ? `🚚 *EN CAMINO · RETIRO EN ${ALMACEN_RETIRO.toUpperCase()}*` : '🚚 *EN CAMINO · PEDIDO ACEPTADO POR DELIVERY*',
    lineaOrden(p),
    p.urgente ? '🚨 *Requerimiento:* URGENTE' : '🟢 *Requerimiento:* Normal',
    `👤 *Delivery:* ${repartidor}`,
    lineaOrigen(p),
  ];
  if (!retiro && p.proveedor_direccion) l.push(`📍 *Dirección:* ${p.proveedor_direccion}`);
  if (retiro) {
    const destino = destinoRetiro(p);
    if (destino) l.push(`🏬 *Entregar a:* ${destino}`);
  } else if (p.almacen_destino) {
    l.push(`🏬 *Entregar en:* ${p.almacen_destino}`);
  }
  const items = lineasItems(p);
  if (items.length) l.push('', `📦 *Productos (${items.length}):*`, ...items);
  l.push('', `🕒 ${fechaHoraVE(cuando ?? new Date().toISOString())}`, ...pie());
  return l.join('\n');
}

export function mensajeNoDisponible(p: PedidoDelivery, repartidor: string, motivo: string, cuando?: string | null): string {
  const l = [
    '🛵 *DELIVERY NO DISPONIBLE*',
    lineaOrden(p),
    lineaOrigen(p),
    `👤 *Delivery:* ${repartidor}`,
    `📝 *Motivo:* ${motivo.trim()}`,
    '',
    '🔄 El pedido sigue disponible para otro repartidor.',
    `🕒 ${fechaHoraVE(cuando ?? new Date().toISOString())}`,
    ...pie(),
  ];
  return l.join('\n');
}

export interface RechazoDelivery {
  id: string;
  orden_id: number;
  origen: OrigenDelivery;
  repartidor_id: string;
  repartidor_email: string | null;
  repartidor_nombre: string | null;
  motivo: string;
  created_at: string;
}

export function rechazosDe(p: Pick<PedidoDelivery, 'orden_id' | 'origen'>, rechazos: RechazoDelivery[]): RechazoDelivery[] {
  const k = claveDelivery(p);
  return rechazos.filter((r) => claveDelivery(r) === k).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function mensajeCancelado(p: PedidoDelivery, repartidor: string, motivo: string, detalle?: string | null, cuando?: string | null): string {
  const retiro = esRetiroAlmacen(p);
  const l = [
    retiro ? '⛔ *RETIRO EN ALMACÉN CANCELADO POR DELIVERY*' : '⛔ *PEDIDO CANCELADO POR DELIVERY*',
    lineaOrden(p),
    `👤 *Delivery:* ${repartidor}`,
    lineaOrigen(p),
    '',
    `❌ *Motivo:* ${motivo}`,
  ];
  if (detalle?.trim()) l.push(`📝 *Detalle:* ${detalle.trim()}`);
  l.push('', retiro ? '🔄 El retiro queda disponible para otro delivery.' : '🔄 La orden queda disponible para otro delivery.',
    `🕒 ${fechaHoraVE(cuando ?? new Date().toISOString())}`, ...pie());
  return l.join('\n');
}

export function mensajeEnRuta(p: PedidoDelivery, repartidor: string, cuando?: string | null): string {
  const retiro = esRetiroAlmacen(p);
  const l = [
    '🚚 *DELIVERY EN CAMINO*',
    lineaOrden(p),
    `👤 *Delivery:* ${repartidor}`,
    lineaOrigen(p),
  ];
  if (p.fotos_recibo?.length) l.push(`📷 *Fotos ${retiro ? 'al retirar en Almacén' : 'al recibir'}:* ${p.fotos_recibo.length}`);
  if (retiro) {
    const destino = destinoRetiro(p);
    if (destino) l.push(`🏬 *Va hacia:* ${destino}`);
  } else if (p.almacen_destino) {
    l.push(`🏬 *Va hacia:* ${p.almacen_destino}`);
  }
  l.push(`🕒 ${fechaHoraVE(cuando ?? new Date().toISOString())}`, ...pie());
  return l.join('\n');
}

export function mensajeEntregado(p: PedidoDelivery, repartidor: string, almacen: string, nota?: string | null, cuando?: string | null): string {
  const retiro = esRetiroAlmacen(p);
  const l = [
    retiro ? '✅ *RETIRO DE ALMACÉN ENTREGADO*' : '✅ *PEDIDO ENTREGADO EN ALMACÉN*',
    lineaOrden(p),
    `👤 *Delivery:* ${repartidor}`,
    lineaOrigen(p),
    retiro ? `🏬 *Entregado a:* ${almacen}` : `🏬 *Almacén:* ${almacen}`,
  ];
  if (!retiro) l.push('📥 *Por recepcionar en almacén* (Almacén lo verifica y da entrada en Inventario)');
  const items = lineasItems(p);
  if (items.length) l.push('', `📦 *Productos (${items.length}):*`, ...items);
  if (p.fotos_entrega?.length) l.push(`📷 *Fotos de la entrega:* ${p.fotos_entrega.length}`);
  if (nota?.trim()) l.push(`📝 *Nota:* ${nota.trim()}`);
  const t = minutosEntre(p.aceptado_en, cuando ?? new Date().toISOString());
  if (t != null) l.push(`⏳ *Tiempo desde que lo tomó:* ${t} min`);
  l.push(`🕒 ${fechaHoraVE(cuando ?? new Date().toISOString())}`, ...pie());
  return l.join('\n');
}

export function resumenPorDelivery(pedidos: PedidoDelivery[]): Array<{
  repartidor: string; entregados: number; cancelados: number; enCurso: number; minutosPromedio: number | null;
}> {
  const acc = new Map<string, { entregados: number; cancelados: number; enCurso: number; minutos: number[] }>();
  for (const p of pedidos) {
    if (!p.repartidor_nombre || p.estado === 'por_tomar' || cerradoPorRecepcion(p)) continue;
    const a = acc.get(p.repartidor_nombre) ?? { entregados: 0, cancelados: 0, enCurso: 0, minutos: [] };
    if (p.estado === 'entregado') {
      a.entregados++;
      const m = minutosEntre(p.aceptado_en, p.entregado_en);
      if (m != null) a.minutos.push(m);
    } else if (p.estado === 'cancelado') {
      a.cancelados++;
    } else {
      a.enCurso++;
    }
    acc.set(p.repartidor_nombre, a);
  }
  return [...acc.entries()].map(([repartidor, a]) => ({
    repartidor,
    entregados: a.entregados,
    cancelados: a.cancelados,
    enCurso: a.enCurso,
    minutosPromedio: a.minutos.length ? Math.round(a.minutos.reduce((s, x) => s + x, 0) / a.minutos.length) : null,
  })).sort((x, y) => y.entregados - x.entregados || x.repartidor.localeCompare(y.repartidor, 'es'));
}

export type CanalDelivery = 'delivery' | 'carga_pesada';

export const CANALES_DELIVERY: Record<CanalDelivery, {
  titulo: string;
  icono: string;
  modulo: 'DELIVERY' | 'CARGA_PESADA';
  accionTelefono: 'DELIVERY.TELEFONO' | 'CARGA_PESADA.TELEFONO';
  ruta: string;
  rutaTelefono: string;
}> = {
  delivery: {
    titulo: 'Delivery',
    icono: '🛵',
    modulo: 'DELIVERY',
    accionTelefono: 'DELIVERY.TELEFONO',
    ruta: '/app/delivery',
    rutaTelefono: '/app/delivery/telefono',
  },
  carga_pesada: {
    titulo: 'Carga pesada',
    icono: '🚚',
    modulo: 'CARGA_PESADA',
    accionTelefono: 'CARGA_PESADA.TELEFONO',
    ruta: '/app/carga-pesada',
    rutaTelefono: '/app/carga-pesada/telefono',
  },
};

export function tituloPantallaCanal(canal: CanalDelivery): string {
  return canal === 'carga_pesada' ? 'CARGA PESADA' : CANALES_DELIVERY[canal].titulo;
}

export function esDelCanal(modalidad: string | null | undefined, canal: CanalDelivery): boolean {
  const m = modalidad === 'carga_pesada' || modalidad === 'proveedor' ? modalidad : 'delivery';
  return canal === 'carga_pesada' ? m === 'carga_pesada' : m !== 'carga_pesada';
}

export function rpcFotosParaEstado(estado?: string | null): 'delivery_fotos' | 'delivery_editar_fotos' {
  if (estado === 'aceptado' || estado === 'en_ruta') return 'delivery_fotos';
  return 'delivery_editar_fotos';
}
