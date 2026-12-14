/* ============================================================
   La Cantera · Retenciones · Monto pagado de una orden de compra

   Solo lectura: consulta `compras_ordenes` (`pago_monto`, `pago_moneda`) para
   mostrar «Pagada: Bs X» / «Pagada: USD X» en el estado y en el WhatsApp.
   En La Cantera los pagos de OC no viven en `movimientos_caja` sino en
   `compras_ordenes` (sincronizado desde Tesorería).
   ============================================================ */
import { supabase } from '@/shared/lib/supabase';

const ORDENES = 'compras_ordenes';

export interface MontoPagado { monto: number; moneda: string }

/** Una fila de egreso que nos interesa (compatibilidad con helpers/tests). */
export interface EgresoOc { monto: number | null; moneda: string | null; categoria?: string | null; tipo?: string | null }

const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * El neto pagado de una OC a partir de egresos: suma los 'pago_oc' por moneda.
 * Si hay una sola moneda con monto, la devuelve; si hay varias o ninguna, null.
 */
export function netoPagadoOc(egresos: readonly EgresoOc[]): MontoPagado | null {
  const porMoneda = new Map<string, number>();
  for (const e of egresos) {
    if ((e.categoria ?? 'pago_oc') !== 'pago_oc') continue;
    const mon = String(e.moneda ?? '').trim();
    if (!mon) continue;
    porMoneda.set(mon, (porMoneda.get(mon) ?? 0) + (Number(e.monto) || 0));
  }
  const conMonto = [...porMoneda.entries()].filter(([, v]) => Math.abs(v) > 0.005);
  if (conMonto.length !== 1) return null;
  const [moneda, monto] = conMonto[0];
  return { monto: r2(monto), moneda };
}

function aMontoPagadoOrden(row: { pago_monto?: unknown; pago_moneda?: unknown }): MontoPagado | null {
  const monto = Number(row.pago_monto);
  const moneda = String(row.pago_moneda ?? '').trim();
  if (!moneda || !Number.isFinite(monto) || Math.abs(monto) <= 0.005) return null;
  return { monto: r2(monto), moneda };
}

/** El monto pagado de una OC desde `compras_ordenes` (solo lectura). */
export async function montoPagadoDeOrden(ordenId: string): Promise<MontoPagado | null> {
  const idNum = Number(ordenId);
  if (!Number.isInteger(idNum) || idNum <= 0) return null;
  const { data, error } = await supabase.from(ORDENES)
    .select('pago_monto, pago_moneda')
    .eq('id', idNum)
    .maybeSingle();
  if (error || !data) return null;
  return aMontoPagadoOrden(data as { pago_monto?: unknown; pago_moneda?: unknown });
}

/**
 * El monto pagado de varias OC en una sola consulta (para listas). Devuelve solo
 * las que tienen un monto fiable en `compras_ordenes`.
 */
export async function montosPagadosDeOrdenes(ordenIds: readonly string[]): Promise<Map<string, MontoPagado>> {
  const out = new Map<string, MontoPagado>();
  const ids = [...new Set(ordenIds)].map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0);
  if (!ids.length) return out;
  const { data, error } = await supabase.from(ORDENES)
    .select('id, pago_monto, pago_moneda')
    .in('id', ids);
  if (error || !data) return out;
  for (const row of data as { id: number | string; pago_monto?: unknown; pago_moneda?: unknown }[]) {
    const id = String(row.id ?? '');
    if (!id) continue;
    const pagado = aMontoPagadoOrden(row);
    if (pagado) out.set(id, pagado);
  }
  return out;
}
