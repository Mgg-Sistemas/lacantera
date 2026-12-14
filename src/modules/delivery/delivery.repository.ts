/* ============================================================
   La Cantera · Delivery · Acceso a datos (Supabase)
   ============================================================ */
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRealtime } from '@/shared/lib/useRealtime';
import { BUCKET_PAGOS } from '@/lib/api/pedidos';
import { labelMetodoPago } from '@/lib/pagos';
import { prepararFotoDelivery } from './fotoDelivery';
import {
  esDelCanal, MAX_FOTOS_DELIVERY, rpcFotosParaEstado,
  type CanalDelivery, type FotoDelivery, type OrigenDelivery,
  type PedidoDelivery, type RechazoDelivery, type TipoFotoDelivery, type UbicacionDelivery,
} from './delivery';
import { puntoValido, type LugarDelivery, type PuntoMapa, type UbicacionesProveedores } from './deliveryRutas';
import { listVehiculosDePedidos } from './vehiculos.repository';

const BUCKET = 'delivery-fotos';
const CONFIG_KEY_DELIVERY = 'compras.delivery';

function err(e: { message?: string } | null | unknown, porDefecto: string): Error {
  const m = String((e as { message?: string } | null)?.message ?? '').trim();
  if (/permission denied|row-level security/i.test(m)) return new Error('No tienes permiso en Delivery.');
  return new Error(m || porDefecto);
}

function normalizar(r: Record<string, unknown>): PedidoDelivery {
  const p = r as unknown as PedidoDelivery;
  return {
    ...p,
    orden_id: Number(p.orden_id),
    proveedor_id: p.proveedor_id == null ? null : Number(p.proveedor_id),
    almacen_entrega_id: p.almacen_entrega_id == null ? null : Number(p.almacen_entrega_id),
    origen: p.origen === 'almacen' ? 'almacen' : 'compra',
    total: Number(p.total) || 0,
    items: Array.isArray(r.items) ? (r.items as PedidoDelivery['items']) : [],
    fotos_recibo: Array.isArray(r.fotos_recibo) ? (r.fotos_recibo as FotoDelivery[]) : [],
    fotos_entrega: Array.isArray(r.fotos_entrega) ? (r.fotos_entrega as FotoDelivery[]) : [],
    fotos_factura: Array.isArray(r.fotos_factura) ? (r.fotos_factura as FotoDelivery[]) : [],
    historial: Array.isArray(r.historial) ? (r.historial as PedidoDelivery['historial']) : [],
  };
}

export async function deliveryConectado(): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('config')
      .select('value')
      .eq('key', CONFIG_KEY_DELIVERY)
      .maybeSingle();
    if (error || !data) return false;
    const val = (data as { value?: { activo?: unknown } | null }).value;
    return val?.activo === true;
  } catch {
    return false;
  }
}

export async function toggleDeliveryConectado(activo: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc('delivery_toggle', { p_activo: activo });
  if (error) throw err(error, 'No se pudo cambiar el estado de conexión de Delivery.');
  return (data as { activo?: unknown } | null)?.activo === true;
}

export function useDeliveryConectado(): boolean | null {
  const [v, setV] = useState<boolean | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let vivo = true;
    void deliveryConectado().then((x) => { if (vivo) setV(x); });
    return () => { vivo = false; };
  }, [n]);
  useRealtime(['config'], () => setN((x) => x + 1));
  return v;
}

export async function listProveedoresMapa(): Promise<Map<number, string>> {
  const { data, error } = await supabase.rpc('delivery_proveedores_mapa');
  if (error) return new Map();
  return new Map(((data ?? []) as Array<{ id: number; nombre: string }>).map((p) => [Number(p.id), p.nombre]));
}

export interface AlmacenEntrega {
  id: number;
  codigo: string;
  nombre: string;
  tipo: string;
}

export async function listAlmacenesEntrega(): Promise<AlmacenEntrega[]> {
  const { data, error } = await supabase
    .from('almacenes')
    .select('id, codigo, nombre, tipo')
    .eq('activo', true)
    .in('tipo', ['ALMACEN', 'TALLER', 'PATIO'])
    .order('nombre');
  if (error) return [];
  return (data ?? []) as AlmacenEntrega[];
}

export async function listPedidosDelivery(incluirCerrados = false, canal: CanalDelivery = 'delivery'): Promise<PedidoDelivery[]> {
  const { data, error } = await supabase.rpc('delivery_listado_canal', { p_incluir_cerrados: incluirCerrados, p_canal: canal });
  if (error) throw err(error, 'No se pudieron leer los pedidos.');
  const pedidos = ((data ?? []) as Record<string, unknown>[]).map(normalizar);

  const conPedido = Array.from(new Set(pedidos.map((p) => p.pedido_id).filter((x): x is string => !!x)));
  if (conPedido.length) {
    try {
      const { data: protecciones, error: protErr } = await supabase
        .from('delivery_pedidos')
        .select('id, evidencia_registrada_en')
        .in('id', conPedido);
      if (!protErr && protecciones) {
        for (const p of pedidos) {
          p.evidencia_registrada_en = protecciones.find((x) => x.id === p.pedido_id)?.evidencia_registrada_en ?? null;
        }
      }
    } catch { /* migración de evidencia aún no aplicada */ }

    try {
      const vehiculos = await listVehiculosDePedidos(conPedido);
      for (const p of pedidos) {
        const v = p.pedido_id ? vehiculos.get(p.pedido_id) : null;
        if (!v) continue;
        p.vehiculo_id = v.vehiculo_id;
        p.vehiculo_etiqueta = v.vehiculo_etiqueta;
        p.vehiculo_placa = v.vehiculo_placa;
        p.vehiculo_icono = v.vehiculo_icono;
        p.vehiculo_color = v.vehiculo_color;
        p.tipo_vehiculo_nombre = v.tipo_vehiculo_nombre;
        p.tipo_requerido_id = v.tipo_requerido_id;
        p.tipo_requerido_nombre = v.tipo_requerido_nombre;
      }
    } catch { /* catálogo de vehículos aún no aplicado */ }
  }

  return pedidos;
}

export async function tomarPedido(ordenId: number, origen: OrigenDelivery = 'compra'): Promise<void> {
  const { error } = await supabase.rpc('delivery_tomar_origen', { p_orden_id: ordenId, p_origen: origen });
  if (error) throw err(error, 'No se pudo aceptar el pedido.');
}

export async function tomarRecorrido(pedidos: PedidoDelivery[]): Promise<void> {
  const payload = pedidos.map((p) => ({
    orden_id: p.orden_id,
    pedido_id: p.pedido_id,
    origen: p.origen === 'almacen' ? 'almacen' : 'compra',
    tipo: p.origen === 'almacen' ? 'retiro_almacen' : 'oc',
  }));
  const { error } = await supabase.rpc('delivery_tomar_recorrido', { p_pedidos: payload });
  if (!error) return;
  if (error.code === 'PGRST202' || error.code === '42883' || /delivery_tomar_recorrido/i.test(error.message ?? '')) {
    for (const p of pedidos.filter((x) => !x.pedido_id || x.estado === 'por_tomar' || x.estado === 'cancelado')) {
      await tomarPedido(p.orden_id, p.origen ?? 'compra');
    }
    return;
  }
  throw err(error, 'No se pudo confirmar el recorrido.');
}

export async function liberarPedidoAdmin(pedidoId: string, motivo: string): Promise<void> {
  const { error } = await supabase.rpc('delivery_liberar_admin', { p_pedido_id: pedidoId, p_motivo: motivo });
  if (error) throw err(error, 'No se pudo liberar el pedido.');
}

export async function rechazarPedido(ordenId: number, origen: OrigenDelivery, motivo: string): Promise<void> {
  const { error } = await supabase.rpc('delivery_rechazar', { p_orden_id: ordenId, p_origen: origen, p_motivo: motivo });
  if (error) throw err(error, 'No se pudo guardar el reporte de no disponible.');
}

export async function listRechazosDelivery(ordenIds: number[]): Promise<RechazoDelivery[]> {
  const ids = [...new Set(ordenIds)].filter((x) => Number.isFinite(x));
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from('delivery_rechazos')
    .select('id, orden_id, origen, repartidor_id, repartidor_email, repartidor_nombre, motivo, created_at')
    .in('orden_id', ids)
    .order('created_at', { ascending: false });
  if (error) throw err(error, 'No se pudieron leer los rechazos.');
  return ((data ?? []) as RechazoDelivery[]).map((r) => ({
    ...r,
    orden_id: Number(r.orden_id),
    origen: r.origen === 'almacen' ? 'almacen' : 'compra',
  }));
}

export async function marcarEnRuta(pedidoId: string): Promise<void> {
  const { error } = await supabase.rpc('delivery_avanzar', { p_pedido_id: pedidoId, p_estado: 'en_ruta' });
  if (error) throw err(error, 'No se pudo marcar en ruta.');
}

export async function marcarEntregado(pedidoId: string, almacen: string, nota?: string | null): Promise<void> {
  const { error } = await supabase.rpc('delivery_avanzar', {
    p_pedido_id: pedidoId,
    p_estado: 'entregado',
    p_almacen: almacen,
    p_nota: nota ?? null,
  });
  if (error) throw err(error, 'No se pudo marcar la entrega.');
}

export async function cancelarPedido(pedidoId: string, motivo: string, detalle?: string | null): Promise<void> {
  const { error } = await supabase.rpc('delivery_avanzar', {
    p_pedido_id: pedidoId,
    p_estado: 'cancelado',
    p_motivo: motivo,
    p_detalle: detalle ?? null,
  });
  if (error) throw err(error, 'No se pudo cancelar el pedido.');
}

const seguro = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_').slice(-80);

export async function editarFotosDelivery(
  pedidoId: string,
  tipo: TipoFotoDelivery,
  quedan: FotoDelivery[],
  nuevos: File[],
  quitadas: FotoDelivery[],
  estado?: string | null,
): Promise<{ fotos: FotoDelivery[]; sinBorrar: number }> {
  if (quedan.length + nuevos.length > MAX_FOTOS_DELIVERY) {
    throw new Error(`Se pueden adjuntar hasta ${MAX_FOTOS_DELIVERY} fotos.`);
  }
  const subidas = await Promise.all(nuevos.map(async (original) => {
    const f = await prepararFotoDelivery(original);
    const path = `${pedidoId}/${tipo}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${seguro(f.name)}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, f, { upsert: false, contentType: f.type || 'image/jpeg' });
    if (error) throw new Error(`No se pudo subir «${original.name}»: ${error.message}`);
    return { path, filename: original.name };
  }));

  const fotos = [...quedan, ...subidas];
  const rpcPrimaria = rpcFotosParaEstado(estado);
  const args = { p_pedido_id: pedidoId, p_tipo: tipo, p_fotos: fotos };
  let { error } = await supabase.rpc(rpcPrimaria, args);
  let usoEditarEntregado = rpcPrimaria === 'delivery_editar_fotos';

  if (error) {
    const msg = String((error as { message?: string }).message ?? '');
    if (rpcPrimaria === 'delivery_editar_fotos' && /pedido entregado/i.test(msg)) {
      const retry = await supabase.rpc('delivery_fotos', args);
      error = retry.error;
      usoEditarEntregado = false;
    } else if (rpcPrimaria === 'delivery_fotos' && /entregado|solo el repartidor/i.test(msg)) {
      const retry = await supabase.rpc('delivery_editar_fotos', args);
      if (!retry.error) {
        error = null;
        usoEditarEntregado = true;
      }
    }
  }

  if (error) {
    if (subidas.length) await supabase.storage.from(BUCKET).remove(subidas.map((s) => s.path)).catch(() => {});
    throw err(error, 'No se pudieron guardar las fotos.');
  }

  let sinBorrar = 0;
  if (quitadas.length) {
    const { data, error: e2 } = await supabase.storage.from(BUCKET).remove(quitadas.map((q) => q.path));
    if (usoEditarEntregado) {
      sinBorrar = e2 ? quitadas.length : Math.max(0, quitadas.length - (data?.length ?? 0));
    }
  }
  return { fotos, sinBorrar };
}

export async function urlFotoDelivery(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 10);
  if (error) throw new Error('No se pudo abrir la foto.');
  return data.signedUrl;
}

export async function compartirUbicacion(
  pos: { lat: number; lng: number; precision?: number | null; velocidad?: number | null; rumbo?: number | null },
  pedidoId?: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('delivery_ubicar', {
    p_lat: pos.lat,
    p_lng: pos.lng,
    p_precision: pos.precision ?? null,
    p_velocidad: pos.velocidad ?? null,
    p_rumbo: pos.rumbo ?? null,
    p_pedido_id: pedidoId ?? null,
  });
  if (error) throw err(error, 'No se pudo compartir la ubicación.');
}

export async function listUbicaciones(canal: CanalDelivery = 'delivery'): Promise<UbicacionDelivery[]> {
  const { data, error } = await supabase
    .from('delivery_ubicaciones')
    .select('*')
    .eq('flota', canal)
    .order('actualizado_en', { ascending: false });
  if (error) throw err(error, 'No se pudieron leer las ubicaciones.');
  return ((data ?? []) as UbicacionDelivery[]).map((u) => ({ ...u, lat: Number(u.lat), lng: Number(u.lng) }));
}

export async function listUbicacionesProveedores(ids: (number | null | undefined)[]): Promise<UbicacionesProveedores> {
  const unicos = new Set(ids.filter((x): x is number => x != null && Number.isFinite(x)));
  const out: UbicacionesProveedores = new Map();
  if (!unicos.size) return out;
  const { data, error } = await supabase.rpc('delivery_proveedores_mapa');
  if (error) throw err(error, 'No se pudieron leer las ubicaciones de los proveedores.');
  for (const r of (data ?? []) as Array<{ id: number; lat: unknown; lng: unknown }>) {
    const id = Number(r.id);
    if (!unicos.has(id)) continue;
    const p = puntoValido(r.lat, r.lng);
    if (p) out.set(id, p);
  }
  return out;
}

export async function ubicarProveedorDesdeDelivery(proveedorId: number, punto: PuntoMapa): Promise<void> {
  const { error } = await supabase.rpc('delivery_ubicar_proveedor', {
    p_proveedor_id: proveedorId,
    p_lat: punto.lat,
    p_lng: punto.lng,
  });
  if (error) throw err(error, 'No se pudo guardar la ubicación del proveedor.');
}

export async function listLugaresDelivery(): Promise<LugarDelivery[]> {
  const { data, error } = await supabase
    .from('delivery_lugares')
    .select('clave, nombre, almacen_id, lat, lng, actualizado_en, actualizado_por');
  if (error) throw err(error, 'No se pudieron leer los lugares de Delivery.');
  return ((data ?? []) as LugarDelivery[]).map((l) => ({
    ...l,
    almacen_id: l.almacen_id == null ? null : Number(l.almacen_id),
    lat: l.lat == null ? null : Number(l.lat),
    lng: l.lng == null ? null : Number(l.lng),
  }));
}

export async function fijarLugarDelivery(clave: string, punto: PuntoMapa): Promise<void> {
  const { error } = await supabase.rpc('delivery_fijar_lugar', {
    p_clave: clave,
    p_lat: punto.lat,
    p_lng: punto.lng,
  });
  if (error) throw err(error, 'No se pudo guardar el lugar.');
}

export function useUbicacionesRuta(proveedorIds: (number | null | undefined)[]): {
  provs: UbicacionesProveedores;
  lugares: LugarDelivery[];
  recargar: () => void;
} {
  const clave = [...new Set(proveedorIds.filter((x): x is number => x != null && Number.isFinite(x)))].sort((a, b) => a - b).join(',');
  const [provs, setProvs] = useState<UbicacionesProveedores>(() => new Map());
  const [lugares, setLugares] = useState<LugarDelivery[]>([]);
  const [n, setN] = useState(0);

  useEffect(() => {
    let vivo = true;
    const ids = clave ? clave.split(',').map((s) => Number(s)) : [];
    void listUbicacionesProveedores(ids).then((m) => { if (vivo) setProvs(m); }).catch(() => {});
    return () => { vivo = false; };
  }, [clave, n]);

  useEffect(() => {
    let vivo = true;
    void listLugaresDelivery().then((l) => { if (vivo) setLugares(l); }).catch(() => {});
    return () => { vivo = false; };
  }, [n]);

  useRealtime(['proveedores', 'delivery_lugares'], () => setN((x) => x + 1));
  return { provs, lugares, recargar: () => setN((x) => x + 1) };
}

export interface PuntoRastro {
  pedido_id: string;
  lat: number;
  lng: number;
  en: string;
}

export async function listRastroDelivery(pedidoIds: (string | null | undefined)[]): Promise<Map<string, PuntoRastro[]>> {
  const ids = [...new Set(pedidoIds.filter((x): x is string => !!x))];
  const out = new Map<string, PuntoRastro[]>();
  if (!ids.length) return out;
  const { data, error } = await supabase
    .from('delivery_rastro')
    .select('pedido_id, lat, lng, en')
    .in('pedido_id', ids)
    .order('en', { ascending: true })
    .limit(2000);
  if (error) throw err(error, 'No se pudo leer el recorrido.');
  for (const r of (data ?? []) as PuntoRastro[]) {
    const lista = out.get(r.pedido_id) ?? [];
    lista.push({ ...r, lat: Number(r.lat), lng: Number(r.lng) });
    out.set(r.pedido_id, lista);
  }
  return out;
}

export interface FilaHistorialCruda {
  repartidor_id?: string | null;
  id: string;
  orden_id: number;
  estado: string;
  repartidor_nombre: string | null;
  repartidor_email: string | null;
  aceptado_en: string;
  en_ruta_en: string | null;
  entregado_en: string | null;
  cancelado_en: string | null;
  motivo_cancel: string | null;
  almacen_entrega: string | null;
  nota_entrega?: string | null;
  fotos_recibo?: unknown;
  fotos_entrega?: unknown;
  fotos_factura?: unknown;
  origen?: string | null;
  orden: {
    oc_codigo: string | null;
    codigo: string;
    total: number;
    moneda: string | null;
    proveedor_id: number | null;
    unidad_solicitante?: string | null;
    solicitante_nombre?: string | null;
    recibida_en?: string | null;
    modalidad_entrega?: string | null;
    items?: Array<{ nombre?: string }> | null;
  } | null;
}

export async function listHistorialDelivery(desde: string, hasta: string, canal: CanalDelivery = 'delivery'): Promise<FilaHistorialCruda[]> {
  const { data, error } = await supabase.rpc('delivery_historial_canal', {
    p_desde: desde,
    p_hasta: hasta,
    p_canal: canal,
  });
  if (error) throw err(error, 'No se pudo leer el histórico.');
  const rows = ((data ?? []) as unknown as FilaHistorialCruda[])
    .filter((f) => (f.origen === 'almacen' ? canal === 'delivery' : esDelCanal(f.orden?.modalidad_entrega, canal)));

  const ids = Array.from(new Set(rows.map((r) => r.id).filter(Boolean)));
  if (ids.length) {
    try {
      const { data: reps } = await supabase.from('delivery_pedidos').select('id, repartidor_id').in('id', ids);
      if (reps) {
        const mapa = new Map((reps as Array<{ id: string; repartidor_id: string | null }>).map((x) => [x.id, x.repartidor_id]));
        for (const r of rows) {
          if (mapa.has(r.id)) r.repartidor_id = mapa.get(r.id) ?? null;
        }
      }
    } catch { /* sin enriquecimiento de id */ }
  }
  return rows;
}

export interface ArchivoComprobanteDelivery {
  url: string;
  nombre: string;
  etiqueta: string;
  esPdf: boolean;
}

export interface ComprobantePagoDelivery {
  archivos: ArchivoComprobanteDelivery[];
  pagadaEn: string | null;
  pagos: Array<{ monto: number; moneda: string; metodo: string; referencia?: string | null }>;
  total: number;
  moneda: string;
  aplica: boolean;
  mensaje: string | null;
  nota?: string | null;
}

export async function comprobantePagoDelivery(ordenId: number): Promise<ComprobantePagoDelivery> {
  const { data, error } = await supabase.rpc('delivery_comprobante_pago', { p_orden_id: ordenId });
  if (error) throw err(error, 'No se pudo leer el comprobante de pago.');
  const o = (data ?? {}) as {
    aplica?: boolean;
    mensaje?: string | null;
    nota?: string | null;
    pagada_en?: string | null;
    total?: number | null;
    moneda?: string | null;
    pagos?: Array<{ monto?: number; moneda?: string; metodo?: string; referencia?: string | null }> | null;
    archivos?: Array<{ path?: string; nombre?: string; etiqueta?: string }> | null;
  };
  if (o.aplica === false) {
    return { archivos: [], pagadaEn: null, pagos: [], total: 0, moneda: o.moneda || 'USD', aplica: false, mensaje: o.mensaje ?? null };
  }
  const refs = Array.isArray(o.archivos) ? o.archivos.filter((a) => !!a.path) : [];
  const archivos = await Promise.all(refs.map(async (r) => {
    const path = r.path!;
    const { data: signed } = await supabase.storage.from(BUCKET_PAGOS).createSignedUrl(path, 60 * 10);
    return {
      url: signed?.signedUrl ?? '',
      nombre: r.nombre || path.split('/').pop() || 'comprobante',
      etiqueta: r.etiqueta || 'Comprobante',
      esPdf: /\.pdf$/i.test(path),
    };
  }));
  const pagos = (Array.isArray(o.pagos) ? o.pagos : []).map((p) => ({
    monto: Number(p?.monto) || 0,
    moneda: p?.moneda ?? 'USD',
    metodo: labelMetodoPago(p?.metodo),
    referencia: p?.referencia ?? null,
  }));
  return {
    archivos: archivos.filter((a) => a.url),
    pagadaEn: o.pagada_en ?? null,
    pagos,
    total: Number(o.total) || 0,
    moneda: o.moneda || 'USD',
    aplica: true,
    mensaje: null,
    nota: o.nota ?? null,
  };
}
