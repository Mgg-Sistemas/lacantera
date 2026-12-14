/* ============================================================
   La Cantera · Delivery · Chat interno sobre `compras_mensajes`
   ============================================================ */
import { supabase } from '@/lib/supabase';
import { validarTextoDelivery } from './chatDeliveryScope';
import { cargarParticipantesCompras, cargarReferenciasDelivery, verificarEmisorDelivery } from './chatDeliveryScope.repository';

export interface MensajeOrdenDelivery {
  id: number;
  orden_id: number;
  autor: string | null;
  autor_nombre: string | null;
  texto: string;
  leido_por: string[];
  creado_en: string;
  tipo?: 'mensaje' | 'evento' | null;
  evento?: string | null;
  meta?: Record<string, unknown> | null;
}

export async function listMensajesDelivery(ordenId: number): Promise<MensajeOrdenDelivery[]> {
  const { data, error } = await supabase
    .from('compras_mensajes')
    .select('id, orden_id, texto, autor, autor_nombre, leido_por, creado_en, tipo, evento, meta')
    .eq('orden_id', ordenId)
    .order('creado_en', { ascending: true });
  if (error) throw new Error(error.message || 'No se pudieron leer los mensajes.');
  return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
    id: Number(r.id),
    orden_id: Number(r.orden_id),
    autor: (r.autor as string | null) ?? null,
    autor_nombre: (r.autor_nombre as string | null) ?? null,
    texto: String(r.texto ?? ''),
    leido_por: Array.isArray(r.leido_por) ? (r.leido_por as string[]) : [],
    creado_en: String(r.creado_en),
    tipo: (r.tipo as 'mensaje' | 'evento' | null) ?? 'mensaje',
    evento: (r.evento as string | null) ?? null,
    meta: (r.meta as Record<string, unknown> | null) ?? null,
  }));
}

export async function noLeidosDeliveryPorOrden(ordenIds: number[], usuarioId: string): Promise<Map<number, number>> {
  const out = new Map<number, number>();
  const ids = [...new Set(ordenIds)].filter((x) => Number.isFinite(x));
  if (!ids.length || !usuarioId) return out;
  try {
    const { data, error } = await supabase
      .from('compras_mensajes')
      .select('orden_id, autor, leido_por, tipo')
      .in('orden_id', ids);
    if (error || !data) return out;
    for (const m of data as Array<{ orden_id: number; autor?: string | null; leido_por?: unknown; tipo?: string | null }>) {
      if (m.tipo === 'evento') continue;
      if (m.autor === usuarioId) continue;
      const leidos = Array.isArray(m.leido_por) ? (m.leido_por as string[]) : [];
      if (!leidos.includes(usuarioId)) {
        const oid = Number(m.orden_id);
        out.set(oid, (out.get(oid) ?? 0) + 1);
      }
    }
  } catch { /* sin badge si falla */ }
  return out;
}

export async function marcarLeidoDelivery(ordenId: number): Promise<void> {
  try {
    await supabase.rpc('compras_marcar_mensajes_leidos', { p_orden_id: ordenId });
  } catch { /* conductor sin acceso directo a Compras no falla */ }
}

export async function enviarMensajeDelivery(input: {
  ordenId: number;
  ordenLabel?: string;
  mensaje: string;
}): Promise<MensajeOrdenDelivery> {
  const texto = input.mensaje.trim();
  if (!texto) throw new Error('Escribe un mensaje.');

  const [participantes, refs] = await Promise.all([
    cargarParticipantesCompras(input.ordenId),
    cargarReferenciasDelivery(input.ordenId),
  ]);
  validarTextoDelivery(texto, participantes, refs);
  if (!participantes.length) {
    throw new Error('No hay participantes de Compras verificables. Reintenta cuando se puedan cargar sus permisos.');
  }
  const emisor = await verificarEmisorDelivery();

  const { data, error } = await supabase
    .from('compras_mensajes')
    .insert({
      orden_id: input.ordenId,
      autor: emisor.uid,
      autor_nombre: emisor.nombre,
      texto,
      leido_por: [emisor.uid],
      tipo: 'mensaje',
    })
    .select('id, orden_id, texto, autor, autor_nombre, leido_por, creado_en, tipo, evento, meta')
    .single();
  if (error || !data) throw new Error(error?.message || 'No se pudo enviar el mensaje.');

  const r = data as Record<string, unknown>;
  return {
    id: Number(r.id),
    orden_id: Number(r.orden_id),
    autor: (r.autor as string | null) ?? null,
    autor_nombre: (r.autor_nombre as string | null) ?? null,
    texto: String(r.texto ?? texto),
    leido_por: Array.isArray(r.leido_por) ? (r.leido_por as string[]) : [emisor.uid],
    creado_en: String(r.creado_en ?? new Date().toISOString()),
    tipo: (r.tipo as 'mensaje' | 'evento' | null) ?? 'mensaje',
    evento: (r.evento as string | null) ?? null,
    meta: (r.meta as Record<string, unknown> | null) ?? null,
  };
}
