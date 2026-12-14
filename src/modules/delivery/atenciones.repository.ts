import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRealtime } from '@/shared/lib/useRealtime';
import type { MensajeOrdenDelivery } from './ordenChatDelivery';
import { ATENCION_EVENTOS, atencionesVigentes, type AtencionDelivery } from './atenciones';
import { puntoValido, type PuntoMapa } from './deliveryRutas';

async function evento(ordenId: number, nombre: string, texto: string, meta: Record<string, unknown>) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user?.id) throw new Error('La sesión no está disponible. Vuelve a ingresar.');
  const { data: perfil } = await supabase.from('perfiles').select('nombre, usuario').eq('id', auth.user.id).maybeSingle();
  const autorNombre = perfil?.nombre || auth.user.user_metadata?.nombre || auth.user.email || perfil?.usuario || 'Delivery';
  const { error } = await supabase.from('compras_mensajes').insert({
    orden_id: ordenId,
    tipo: 'evento',
    evento: nombre,
    texto,
    meta,
    autor: auth.user.id,
    autor_nombre: autorNombre,
    leido_por: [auth.user.id],
  }).select('id').single();
  if (error) throw new Error(`No se guardó la indicación: ${error.message}`);
}

function validarContenido(nota: string, segundos: number) {
  const texto = nota.trim();
  if (texto.length > 300 || !Number.isInteger(segundos) || segundos < 5 || segundos > 86400) {
    throw new Error('Usa una descripción de hasta 300 caracteres y una duración entre 5 segundos y 1 día.');
  }
  return { texto, vence: new Date(Date.now() + segundos * 1000).toISOString() };
}

export async function crearAtencion(ordenId: number, punto: PuntoMapa, nota = '', segundos = 15) {
  const { texto, vence } = validarContenido(nota, segundos);
  if (!Number.isFinite(ordenId) || !puntoValido(punto.lat, punto.lng)) throw new Error('Indica un punto válido.');
  await evento(
    ordenId,
    'delivery_atencion',
    `⚠ Atención en el mapa${texto ? `: ${texto}` : ''}\nPunto: ${punto.lat.toFixed(6)}, ${punto.lng.toFixed(6)} · Vigencia: ${segundos < 60 ? `${segundos} s` : `${segundos / 60} min`}.`,
    { version: 1, lat: punto.lat, lng: punto.lng, nota: texto, vence },
  );
}

export async function editarAtencion(a: AtencionDelivery, nota: string, segundos: number) {
  const { texto, vence } = validarContenido(nota, segundos);
  await evento(a.ordenId, 'delivery_atencion_editada', `⚠ Atención actualizada${texto ? `: ${texto}` : ''}`, {
    version: 1,
    atencion_id: a.id,
    nota: texto,
    vence,
  });
}

export async function responderAtencion(a: AtencionDelivery, accion: 'vista' | 'retirada') {
  await evento(
    a.ordenId,
    `delivery_atencion_${accion}`,
    `${accion === 'vista' ? '✓ Indicación vista' : 'Indicación retirada'}: ${a.nota}`,
    { version: 1, atencion_id: a.id },
  );
}

/** Realtime del chat y refresco al volver a la app; la expiración es local, sin borrar datos. */
export function useAtencionesDelivery(ordenIds: number[]) {
  const unicos = useMemo(() => [...new Set(ordenIds)].filter((x) => Number.isFinite(x)).sort((a, b) => a - b), [ordenIds]);
  const clave = unicos.join(',');
  const [mensajes, setMensajes] = useState<MensajeOrdenDelivery[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ahora, setAhora] = useState(Date.now);
  const solicitud = useRef(0);

  const recargar = useCallback(async () => {
    const n = ++solicitud.current;
    if (!clave) { setMensajes([]); setError(null); return; }
    const { data, error: e } = await supabase
      .from('compras_mensajes')
      .select('id, orden_id, texto, autor, autor_nombre, leido_por, creado_en, tipo, evento, meta')
      .in('orden_id', clave.split(',').map(Number))
      .in('evento', ATENCION_EVENTOS)
      .order('creado_en', { ascending: true });
    if (n !== solicitud.current) return;
    if (e) { setError('No se pudieron actualizar las indicaciones del mapa.'); return; }
    setMensajes((data || []) as MensajeOrdenDelivery[]);
    setError(null);
    setAhora(Date.now());
  }, [clave]);

  useEffect(() => {
    setMensajes([]);
    void recargar();
    return () => { solicitud.current++; };
  }, [recargar]);

  useRealtime(['compras_mensajes'], () => { void recargar(); });

  useEffect(() => {
    const volver = () => { if (document.visibilityState === 'visible') void recargar(); };
    document.addEventListener('visibilitychange', volver);
    return () => { document.removeEventListener('visibilitychange', volver); };
  }, [recargar]);

  const idSet = useMemo(() => new Set(unicos), [unicos]);
  const atenciones = useMemo(
    () => atencionesVigentes(mensajes, ahora).filter((a) => idSet.has(a.ordenId)),
    [mensajes, ahora, idSet],
  );

  useEffect(() => {
    if (!atenciones.length) return;
    const vence = Math.min(...atenciones.map((a) => Date.parse(a.vence)));
    const tick = setTimeout(() => setAhora(Date.now()), Math.max(0, vence - Date.now()) + 10);
    return () => clearTimeout(tick);
  }, [atenciones]);

  return { atenciones, error, recargar };
}
