import type { MensajeOrdenDelivery } from './ordenChatDelivery';
import { puntoValido, type PuntoMapa } from './deliveryRutas';

export const ATENCION_EVENTOS = [
  'delivery_atencion',
  'delivery_atencion_vista',
  'delivery_atencion_retirada',
  'delivery_atencion_editada',
];

export const DURACIONES_ATENCION = [
  { segundos: 15, texto: '15 segundos', label: '15 s' },
  { segundos: 300, texto: '5 minutos', label: '5 min' },
  { segundos: 900, texto: '15 minutos', label: '15 min' },
  { segundos: 3600, texto: '1 hora', label: '1 h' },
  { segundos: 14400, texto: '4 horas', label: '4 h' },
  { segundos: 86400, texto: '1 día', label: '1 día' },
];

export interface AtencionDelivery {
  id: number;
  ordenId: number;
  punto: PuntoMapa;
  nota: string;
  vence: string;
  autor: string;
  vistos: Array<{ actor: string; nombre: string }>;
}

/** Proyección de los eventos del chat. Nunca modifica ni borra el historial. */
export function atencionesVigentes(mensajes: MensajeOrdenDelivery[], ahora = Date.now()): AtencionDelivery[] {
  const lista = new Map<number, AtencionDelivery>();
  const ordenados = [...mensajes].sort((a, b) => a.creado_en.localeCompare(b.creado_en) || a.id - b.id);

  for (const m of ordenados) {
    const meta = m.meta;
    if (m.evento !== 'delivery_atencion' || !meta || meta.version !== 1) continue;
    const punto = puntoValido(meta.lat, meta.lng);
    const vence = typeof meta.vence === 'string' ? Date.parse(meta.vence) : NaN;
    const inicio = Date.parse(m.creado_en);
    const nota = typeof meta.nota === 'string' ? meta.nota.trim() : '';
    if (
      !punto
      || nota.length > 300
      || !Number.isFinite(inicio)
      || !Number.isFinite(vence)
      || vence <= inicio
      || vence - inicio > 24 * 3600_000 + 60_000
    ) {
      continue;
    }
    lista.set(m.id, {
      id: m.id,
      ordenId: m.orden_id,
      punto,
      nota,
      vence: meta.vence as string,
      autor: m.autor_nombre || m.autor || 'Control',
      vistos: [],
    });
  }

  for (const m of ordenados) {
    const idRaw = m.meta?.atencion_id;
    const id = typeof idRaw === 'number' ? idRaw : typeof idRaw === 'string' && /^\d+$/.test(idRaw) ? Number(idRaw) : NaN;
    if (!Number.isFinite(id)) continue;
    const a = lista.get(id);
    if (!a || a.ordenId !== m.orden_id) continue;

    if (m.evento === 'delivery_atencion_editada') {
      const vence = typeof m.meta?.vence === 'string' ? Date.parse(m.meta.vence) : NaN;
      const inicio = Date.parse(m.creado_en);
      const nota = typeof m.meta?.nota === 'string' ? m.meta.nota.trim() : null;
      if (
        nota !== null
        && nota.length <= 300
        && Number.isFinite(inicio)
        && Number.isFinite(vence)
        && vence > inicio
        && vence - inicio <= 24 * 3600_000 + 60_000
      ) {
        a.nota = nota;
        a.vence = m.meta!.vence as string;
        a.vistos = [];
      }
    }
    if (m.evento === 'delivery_atencion_retirada') lista.delete(id);
    if (m.evento === 'delivery_atencion_vista') {
      const actor = (m.autor || m.autor_nombre || '').toLowerCase();
      if (actor && !a.vistos.some((v) => v.actor === actor)) {
        a.vistos.push({ actor, nombre: m.autor_nombre || actor });
      }
    }
  }

  return [...lista.values()].filter((a) => Date.parse(a.vence) > ahora);
}

export const yaVista = (a: AtencionDelivery, actor?: string | null) =>
  !!actor && a.vistos.some((v) => v.actor === actor.toLowerCase());

export const duracionRestante = (vence: string, ahora = Date.now()) => {
  const s = Math.max(0, Math.ceil((Date.parse(vence) - ahora) / 1000));
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};
