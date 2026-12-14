/* ============================================================
   La Cantera · Delivery · catálogo de vehículos (Supabase)
   ============================================================ */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRealtime } from '@/shared/lib/useRealtime';
import type { CanalDelivery } from './delivery';
import type {
  EstadoVehiculo, GrupoVehiculo, RegistroVehiculo, TipoVehiculo, VehiculoDePedido, VehiculoDelivery,
} from './vehiculos';

const err = (e: unknown, def: string) =>
  new Error(e instanceof Error ? e.message : (e as { message?: string } | null)?.message || def);
const n = (v: unknown) => (v == null || v === '' ? null : Number(v));

export interface VehiculoGeneralRef {
  id: number;
  placa: string;
  tipo: string;
  descripcion: string | null;
  capacidad_m3: string | null;
}

export interface MaquinariaEquipoRef {
  id: number;
  codigo: string;
  nombre: string;
  tipo: string | null;
  marca: string | null;
  modelo: string | null;
  placa: string | null;
}

export async function listTiposVehiculo(): Promise<TipoVehiculo[]> {
  const { data, error } = await supabase.rpc('delivery_tipos_vehiculo_listado');
  if (error) throw err(error, 'No se pudieron leer los tipos de vehículo.');
  return ((data ?? []) as TipoVehiculo[]).map((t) => ({ ...t, orden: Number(t.orden) || 0, activo: t.activo !== false }));
}

export async function listGruposVehiculo(): Promise<GrupoVehiculo[]> {
  const { data, error } = await supabase.rpc('delivery_grupos_listado');
  if (error) throw err(error, 'No se pudieron leer los grupos.');
  return (data ?? []) as GrupoVehiculo[];
}

export async function listVehiculos(flota?: CanalDelivery): Promise<VehiculoDelivery[]> {
  const { data, error } = await supabase.rpc('delivery_vehiculos_listado', { p_flota: flota ?? null });
  if (error) throw err(error, 'No se pudo leer el catálogo de vehículos.');
  return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
    ...(r as unknown as VehiculoDelivery),
    flota: r.flota === 'carga_pesada' ? 'carga_pesada' : 'delivery',
    estado: (r.estado as EstadoVehiculo) || 'disponible',
    origen: r.origen === 'maquinaria' ? 'maquinaria' : r.origen === 'vehiculos' ? 'vehiculos' : 'delivery',
    vehiculo_general_id: n(r.vehiculo_general_id),
    maquinaria_equipo_id: n(r.maquinaria_equipo_id),
    activo: r.activo !== false,
    en_viaje: r.en_viaje === true,
  }));
}

export async function listVehiculosDePedidos(pedidoIds: (string | null | undefined)[]): Promise<Map<string, VehiculoDePedido>> {
  const ids = [...new Set(pedidoIds.filter((x): x is string => !!x))];
  const out = new Map<string, VehiculoDePedido>();
  if (!ids.length) return out;
  const { data, error } = await supabase.rpc('delivery_vehiculo_de_pedidos', { p_pedido_ids: ids });
  if (error) return out;
  for (const r of (data ?? []) as VehiculoDePedido[]) out.set(r.pedido_id, r);
  return out;
}

export async function listVehiculosGenerales(): Promise<VehiculoGeneralRef[]> {
  const { data, error } = await supabase
    .from('v_vehiculos')
    .select('id, placa, tipo, descripcion, capacidad_m3, activo')
    .eq('activo', true)
    .order('placa');
  if (error) return [];
  return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
    id: Number(r.id),
    placa: String(r.placa ?? ''),
    tipo: String(r.tipo ?? ''),
    descripcion: (r.descripcion as string | null) ?? null,
    capacidad_m3: r.capacidad_m3 == null ? null : String(r.capacidad_m3),
  }));
}

export async function listMaquinariaDelivery(): Promise<MaquinariaEquipoRef[]> {
  const { data, error } = await supabase
    .from('v_maquinaria')
    .select('id, codigo, nombre, tipo, marca, modelo, placa')
    .order('codigo');
  if (error) return [];
  return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
    id: Number(r.id),
    codigo: String(r.codigo ?? ''),
    nombre: String(r.nombre ?? r.codigo ?? 'Equipo'),
    tipo: (r.tipo as string | null) ?? null,
    marca: (r.marca as string | null) ?? null,
    modelo: (r.modelo as string | null) ?? null,
    placa: (r.placa as string | null) ?? null,
  }));
}

export async function cambiarVehiculoPedido(pedidoId: string, vehiculoId: string): Promise<void> {
  const { error } = await supabase.rpc('delivery_cambiar_vehiculo', { p_pedido_id: pedidoId, p_vehiculo_id: vehiculoId });
  if (error) throw err(error, 'No se pudo cambiar el vehículo.');
}

export async function cambiarTipoRequeridoPedido(pedidoId: string, tipoId: string | null): Promise<void> {
  const { error } = await supabase.rpc('delivery_pedido_tipo_vehiculo', { p_pedido_id: pedidoId, p_tipo_id: tipoId });
  if (error) throw err(error, 'No se pudo guardar el tipo requerido.');
}

/** Anota un hito operativo en el chat interno del pedido. Falla en silencio si no se aplica aún la migración. */
export async function registrarEventoChatDelivery(
  ordenId: number,
  evento: string,
  texto: string,
  meta: Record<string, unknown> = {},
): Promise<void> {
  try {
    await supabase.rpc('delivery_evento_chat', { p_orden_id: ordenId, p_evento: evento, p_texto: texto, p_meta: meta });
  } catch { /* trazabilidad opcional */ }
}

export async function guardarTipoVehiculo(input: Partial<TipoVehiculo>): Promise<string> {
  const { data, error } = await supabase.rpc('delivery_tipo_vehiculo_guardar', {
    p_id: input.id ?? null,
    p_nombre: input.nombre ?? '',
    p_icono: input.icono ?? '🚚',
    p_orden: input.orden ?? 0,
    p_activo: input.activo ?? true,
  });
  if (error) throw err(error, 'No se pudo guardar el tipo.');
  return String(data);
}

export async function eliminarTipoVehiculo(id: string): Promise<void> {
  const { error } = await supabase.rpc('delivery_tipo_vehiculo_eliminar', { p_id: id });
  if (error) throw err(error, 'No se pudo eliminar el tipo.');
}

export async function guardarGrupoVehiculo(input: Partial<GrupoVehiculo>): Promise<string> {
  const { data, error } = await supabase.rpc('delivery_grupo_guardar', {
    p_id: input.id ?? null,
    p_nombre: input.nombre ?? '',
    p_color: input.color ?? '#38bdf8',
    p_descripcion: input.descripcion ?? null,
  });
  if (error) throw err(error, 'No se pudo guardar el grupo.');
  return String(data);
}

export async function eliminarGrupoVehiculo(id: string): Promise<void> {
  const { error } = await supabase.rpc('delivery_grupo_eliminar', { p_id: id });
  if (error) throw err(error, 'No se pudo eliminar el grupo.');
}

export async function guardarVehiculo(input: Partial<VehiculoDelivery>): Promise<string> {
  const { data, error } = await supabase.rpc('delivery_vehiculo_guardar', {
    p_id: input.id ?? null,
    p_flota: input.flota ?? 'delivery',
    p_tipo_id: input.tipo_id ?? null,
    p_grupo_id: input.grupo_id ?? null,
    p_placa: input.placa ?? null,
    p_marca: input.marca ?? null,
    p_modelo: input.modelo ?? null,
    p_capacidad: input.capacidad ?? null,
    p_icono: input.icono ?? null,
    p_color: input.color ?? null,
    p_etiqueta_mapa: input.etiqueta_mapa ?? null,
    p_conductor_habitual_email: input.conductor_habitual_email ?? null,
    p_estado: input.estado ?? 'disponible',
    p_notas: input.notas ?? null,
    p_origen: input.origen ?? 'delivery',
    p_vehiculo_general_id: input.vehiculo_general_id ?? null,
    p_maquinaria_equipo_id: input.maquinaria_equipo_id ?? null,
    p_activo: input.activo ?? true,
  });
  if (error) throw err(error, 'No se pudo guardar el vehículo.');
  return String(data);
}

export async function eliminarVehiculo(id: string): Promise<void> {
  const { error } = await supabase.rpc('delivery_vehiculo_eliminar', { p_id: id });
  if (error) throw err(error, 'No se pudo eliminar el vehículo.');
}

export async function registrarVehiculo(input: {
  vehiculoId: string;
  pedidoId?: string | null;
  odometro?: number | null;
  litros?: number | null;
  monto?: number | null;
  moneda?: string;
  nota?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc('delivery_registrar_vehiculo_registro', {
    p_vehiculo_id: input.vehiculoId,
    p_pedido_id: input.pedidoId ?? null,
    p_odometro: input.odometro ?? null,
    p_litros: input.litros ?? null,
    p_monto: input.monto ?? null,
    p_moneda: input.moneda ?? 'USD',
    p_nota: input.nota ?? null,
  });
  if (error) throw err(error, 'No se pudo guardar el registro.');
  return String(data);
}

export async function listRegistrosVehiculo(vehiculoId: string): Promise<RegistroVehiculo[]> {
  const { data, error } = await supabase.rpc('delivery_registros_vehiculo', {
    p_vehiculo_id: vehiculoId,
    p_desde: null,
    p_hasta: null,
  });
  if (error) throw err(error, 'No se pudieron leer los registros.');
  return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    vehiculo_id: String(r.vehiculo_id),
    pedido_id: (r.pedido_id as string | null) ?? null,
    odometro: n(r.odometro),
    litros: n(r.litros),
    monto: n(r.monto),
    moneda: String(r.moneda ?? 'USD'),
    nota: (r.nota as string | null) ?? null,
    registrado_por_email: (r.registrado_por_email as string | null) ?? null,
    created_at: String(r.created_at),
  }));
}

/** Catálogo completo para el panel y el selector, en vivo. */
export function useVehiculosDelivery(flota?: CanalDelivery) {
  const [vehiculos, setVehiculos] = useState<VehiculoDelivery[]>([]);
  const [tipos, setTipos] = useState<TipoVehiculo[]>([]);
  const [grupos, setGrupos] = useState<GrupoVehiculo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const recargar = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let vivo = true;
    setCargando(true);
    Promise.all([listVehiculos(flota), listTiposVehiculo(), listGruposVehiculo()])
      .then(([v, t, g]) => {
        if (!vivo) return;
        setVehiculos(v);
        setTipos(t);
        setGrupos(g);
        setError(null);
      })
      .catch((e: unknown) => {
        if (vivo) setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo.');
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });
    return () => {
      vivo = false;
    };
  }, [flota, tick]);

  useRealtime(['delivery_vehiculos', 'delivery_tipos_vehiculo', 'delivery_grupos', 'delivery_pedidos'], recargar);

  return { vehiculos, tipos, grupos, cargando, error, recargar };
}
