import { supabase } from '@/lib/supabase';
import { cargarTasaBcv } from '@/modules/administracion/administracionTasa';

export interface ServicioDirectoItem {
  categoria?: string | null;
  servicio_categoria?: string | null;
  descripcion: string;
  equipo_id?: string | number | null;
  equipo_nombre?: string | null;
  cantidad: number;
  unidad?: string | null;
  gasto?: number | null;
}

export interface ServicioDirecto {
  id: string;
  codigo?: string | null;
  estado?: string;
  moneda?: string;
  proveedor_id?: string | number | null;
  items?: ServicioDirectoItem[];
}

export interface CrearServicioDirectoInput {
  lineas: ServicioDirectoItem[];
  proveedorId?: string | number | null;
  proveedorNombre?: string | null;
  nota?: string | null;
  moneda?: string;
  tasaRef?: number | null;
  observacion?: string | null;
  unidadSolicitante?: string | null;
  actor?: string | null;
  actorName?: string | null;
}

const BUCKET_SERVICIOS_DIRECTOS = 'compras-servicios-directos';

function parseProveedorId(raw?: string | number | null): number | null {
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function crearServicioDirecto(input: CrearServicioDirectoInput): Promise<ServicioDirecto> {
  const lineas = (input.lineas ?? []).map((l) => ({
    servicio_categoria: (l.servicio_categoria || l.categoria || 'ADMINISTRACIÓN').trim(),
    servicio_tipo: null,
    equipo_id: l.equipo_id != null && l.equipo_id !== '' ? Number(l.equipo_id) : null,
    equipo_nombre: l.equipo_nombre ?? null,
    descripcion: l.descripcion,
    cantidad: Number(l.cantidad) > 0 ? Number(l.cantidad) : 1,
    bombonas: null,
    kg_recarga: null,
    detalle_items: null,
  }));

  const { data, error } = await supabase.rpc('compras_crear_servicio_directo', {
    p_datos: {
      lineas,
      proveedor_id: parseProveedorId(input.proveedorId),
      proveedor_nuevo: null,
      unidad_solicitante: input.unidadSolicitante || 'ADMINISTRACIÓN',
      solicitante_nombre: input.actorName || input.actor || null,
    },
  });
  if (error) throw error;

  const res = (data ?? {}) as { id: number | string; codigo?: string; estado?: string };
  return {
    id: String(res.id),
    codigo: res.codigo ?? null,
    estado: res.estado ?? 'en_proceso',
    moneda: 'USD',
    proveedor_id: parseProveedorId(input.proveedorId),
    items: input.lineas,
  };
}

export async function enviarServicioAPagar(input: {
  servicio: ServicioDirecto;
  items: { descripcion: string; cantidad: number; gasto: number }[];
  moneda?: string;
  tasaRef?: number | null;
  nota?: string | null;
  actor?: string | null;
  actorName?: string | null;
}): Promise<void> {
  const idNum = Number(input.servicio.id);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new Error('Identificador de servicio directo inválido para La Cantera.');
  }

  let tasaUsada = input.tasaRef && input.tasaRef > 0 ? input.tasaRef : null;
  const esBs = input.moneda === 'Bs';
  if (esBs && !tasaUsada) {
    try {
      const t = await cargarTasaBcv();
      if (t.tasa > 0) tasaUsada = t.tasa;
    } catch {
      /* continúa sin tasa si no está disponible */
    }
  }

  const gastos = input.items.map((it) => {
    const raw = Math.max(0, Number(it.gasto) || 0);
    if (esBs) {
      if (!tasaUsada || tasaUsada <= 0) {
        throw new Error('No hay tasa BCV disponible para convertir este gasto fijo de Bs a USD al enviarlo a Compras / Tesorería.');
      }
      return Math.round((raw / tasaUsada) * 100) / 100;
    }
    return Math.round(raw * 100) / 100;
  });

  const totalBs = esBs ? input.items.reduce((s, it) => s + (Number(it.gasto) || 0), 0) : null;
  const notaBase = input.nota?.trim() || null;
  const detalleBs = esBs && totalBs != null && tasaUsada
    ? `Monto original: Bs ${totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (tasa ref. ${tasaUsada})`
    : null;
  const notaFinal = [notaBase, detalleBs].filter(Boolean).join(' · ') || null;

  const { error } = await supabase.rpc('compras_montar_servicio_directo', {
    p_id: idNum,
    p_datos: {
      gastos,
      nota: notaFinal,
      pago_externo: false,
      pago_externo_datos: null,
      facturas: [],
    },
  });
  if (error) throw error;
}

export async function urlAdjuntoServicio(path: string): Promise<string> {
  try {
    const { data } = await supabase.storage.from(BUCKET_SERVICIOS_DIRECTOS).createSignedUrl(path, 3600);
    return data?.signedUrl || '';
  } catch {
    return '';
  }
}

export async function eliminarServicioDirecto(servicio: ServicioDirecto): Promise<void> {
  const idNum = Number(servicio.id);
  if (!Number.isInteger(idNum) || idNum <= 0) return;

  const { data: paths, error } = await supabase.rpc('compras_eliminar_servicio_directo', {
    p_id: idNum,
  });
  if (error) throw error;

  if (Array.isArray(paths) && paths.length > 0) {
    await supabase.storage.from(BUCKET_SERVICIOS_DIRECTOS).remove(paths as string[]).catch(() => {
      /* archivo huérfano se limpia después */
    });
  }
}
