import { supabase } from '@/shared/lib/supabase';
import type { ReintegroItemFila } from './ReintegrosPendientesView';
import { todasLasFilas } from '@/shared/lib/todasLasFilas';

/** Resumen del reporte diario, leído de la misma fuente persistente que esta vista. */
export interface ReintegroPendienteResumen {
  empresaId: string;
  montoBs: number;
  montoUsd: number;
}

export async function cargarResumenReintegrosPendientes(): Promise<ReintegroPendienteResumen[]> {
  const data = await todasLasFilas((desde, hasta) => supabase.from('retencion_reintegros')
    .select('id, datos, monto_bs').is('cancelado_en', null).is('fecha_reintegro', null).order('id').range(desde, hasta));
  return (data ?? []).map((r) => {
    const datos = r.datos as Partial<ReintegroItemFila> | null;
    return {
      empresaId: datos?.empresaId || 'empresa-mits',
      montoBs: Number(r.monto_bs) || 0,
      montoUsd: Number(datos?.montoUsd) || 0,
    };
  });
}
