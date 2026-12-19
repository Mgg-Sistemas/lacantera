/* ============================================================
   La Cantera · Administración · tasa Bs/USD y Bs/EUR del BCV
   Lee directamente `public.tasas_cambio` (moneda_destino = 'VES'),
   con respaldo en `public.config` (`tesoreria.tasa_hoy`). Si aún no hay
   sesión o tasa cargada (p. ej. demo local), cae a TASA_FALLBACK (40 Bs/$).
   ============================================================ */
import { supabase } from '@/lib/supabase';
import { resolverDiaValorBcv } from '@/lib/calendarioBancario';
import { elegirFilaTasaVigente } from '@/lib/tasasParse';

export const TASA_FALLBACK = 40;

export interface TasasBcvHoy {
  usd: number;
  eur: number;
  fecha: string | null;
}

interface FilaTasaCambio {
  moneda_origen: string;
  tasa: number | string;
  fecha: string;
  fuente?: string | null;
  automatica?: boolean | null;
}

function elegirMejorTasa(filas: FilaTasaCambio[], moneda: 'USD' | 'EUR'): { valor: number; fecha: string } | null {
  const hoy = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const info = resolverDiaValorBcv(hoy);
  const deMoneda = filas
    .filter((r) => r.moneda_origen === moneda && Number(r.tasa) > 0)
    .map((r) => ({
      tasa: r.tasa,
      fecha: r.fecha,
      fuente: r.fuente ?? 'BCV',
      automatica: r.automatica,
    }));
  const elegida = elegirFilaTasaVigente(deMoneda, {
    hoy,
    fechaValor: info.fechaValor,
    esNoHabil: info.esBancario || info.esFinDeSemana,
  });
  return elegida ? { valor: elegida.valor, fecha: elegida.fecha } : null;
}

export async function cargarTasasBcvHoy(): Promise<TasasBcvHoy> {
  try {
    const { data, error } = await supabase
      .from('tasas_cambio')
      .select('moneda_origen, tasa, fecha, automatica')
      .in('moneda_origen', ['USD', 'EUR'])
      .eq('moneda_destino', 'VES')
      .order('fecha', { ascending: false })
      .order('id', { ascending: false })
      .limit(20);

    if (!error && Array.isArray(data) && data.length > 0) {
      const filas = data as FilaTasaCambio[];
      const usd = elegirMejorTasa(filas, 'USD');
      const eur = elegirMejorTasa(filas, 'EUR');
      if (usd || eur) {
        return {
          usd: usd?.valor ?? 0,
          eur: eur?.valor ?? 0,
          fecha: usd?.fecha ?? eur?.fecha ?? null,
        };
      }
    }
  } catch {
    /* intenta respaldo en config */
  }

  try {
    const { data: cfg } = await supabase
      .from('config')
      .select('value')
      .eq('key', 'tesoreria.tasa_hoy')
      .maybeSingle();
    const val = (cfg as { value?: { usd?: unknown; eur?: unknown; fecha?: string | null } } | null)?.value;
    const usd = Number(val?.usd);
    const eur = Number(val?.eur);
    if ((Number.isFinite(usd) && usd > 0) || (Number.isFinite(eur) && eur > 0)) {
      return {
        usd: Number.isFinite(usd) && usd > 0 ? usd : 0,
        eur: Number.isFinite(eur) && eur > 0 ? eur : 0,
        fecha: val?.fecha ?? null,
      };
    }
  } catch {
    /* fallback */
  }

  return { usd: 0, eur: 0, fecha: null };
}

export async function cargarTasaBcv(): Promise<{ tasa: number; fecha: string | null }> {
  const t = await cargarTasasBcvHoy();
  return {
    tasa: Number.isFinite(t.usd) && t.usd > 0 ? t.usd : TASA_FALLBACK,
    fecha: t.fecha,
  };
}
