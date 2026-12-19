// La Cantera · Edge Function: tasa-bcv
// Consulta la tasa oficial del BCV (USD y EUR) priorizando la portada oficial del BCV
// (que los fines de semana/feriados ya publica la tasa del próximo día hábil / lunes)
// y ve.dolarapi.com en paralelo. Sincroniza con `public.tasas_cambio` respetando
// siempre cualquier tasa manual (`automatica = false`).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function positivo(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function fechaHoyVE(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function sumarDiasYmd(ymd: string, dias: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + dias, 12, 0, 0));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function proximoHabilSiFinDeSemana(hoy: string): { esFinSemana: boolean; fechaValor: string } {
  const [y, m, d] = hoy.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
  if (dow === 6) return { esFinSemana: true, fechaValor: sumarDiasYmd(hoy, 2) };
  if (dow === 0) return { esFinSemana: true, fechaValor: sumarDiasYmd(hoy, 1) };
  return { esFinSemana: false, fechaValor: hoy };
}

function parsearNumeroBcv(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const limpio = raw.trim().replace(/\./g, '').replace(',', '.');
  return positivo(limpio);
}

function parsearHtmlBcv(html: string): { usd: number | null; eur: number | null; fechaValor: string | null } | null {
  const mUsd = html.match(/id=["']dolar["'][\s\S]{0,900}?<strong[^>]*>\s*([\d.,]+)\s*<\/strong>/i);
  const mEur = html.match(/id=["']euro["'][\s\S]{0,900}?<strong[^>]*>\s*([\d.,]+)\s*<\/strong>/i);
  const mFecha = html.match(/Fecha\s*Valor\s*:[\s\S]{0,220}?content=["'](\d{4}-\d{2}-\d{2})/i);
  const usd = parsearNumeroBcv(mUsd?.[1]);
  const eur = parsearNumeroBcv(mEur?.[1]);
  const fechaValor = mFecha?.[1] ?? null;
  if (usd == null && eur == null) return null;
  return { usd, eur, fechaValor };
}

function precioApi(monitor: unknown): number | null {
  if (!monitor || typeof monitor !== 'object') return positivo(monitor);
  const m = monitor as Record<string, unknown>;
  return positivo(m.promedio ?? m.venta ?? m.compra ?? m.price ?? m.value ?? m.tasa);
}

interface Candidato {
  usd: number;
  eur: number | null;
  fecha: string | null;
  origen: 'bcv-web' | 'dolarapi';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!url || !serviceKey) return json({ error: 'Supabase env no configurado' }, 500);
  const supabase = createClient(url, serviceKey);

  const fechaHoy = fechaHoyVE();
  const { esFinSemana, fechaValor: fechaFinSem } = proximoHabilSiFinDeSemana(fechaHoy);

  const bcvWebUrl = Deno.env.get('BCV_WEB_URL') ?? 'https://www.bcv.org.ve/';
  const usdUrl = Deno.env.get('BCV_USD_URL') ?? 'https://ve.dolarapi.com/v1/dolares/oficial';
  const eurUrl = Deno.env.get('BCV_EUR_URL') ?? 'https://ve.dolarapi.com/v1/euros/oficial';

  const [webRes, apiRes] = await Promise.allSettled([
    (async (): Promise<Candidato | null> => {
      const res = await fetch(bcvWebUrl, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; LaCanteraBot/1.0)', accept: 'text/html' },
        signal: AbortSignal.timeout(6500),
      });
      if (!res.ok) return null;
      const parsed = parsearHtmlBcv(await res.text());
      if (!parsed?.usd) return null;
      return { usd: parsed.usd, eur: parsed.eur, fecha: parsed.fechaValor, origen: 'bcv-web' };
    })(),
    (async (): Promise<Candidato | null> => {
      const [ru, re] = await Promise.all([
        fetch(usdUrl, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(6500) }),
        fetch(eurUrl, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(6500) }).catch(() => null),
      ]);
      if (!ru.ok) return null;
      const uJson = await ru.json().catch(() => null) as Record<string, unknown> | null;
      const uVal = precioApi(uJson);
      if (uVal == null) return null;
      const eVal = re && re.ok ? precioApi(await re.json().catch(() => null)) : null;
      const fApi = typeof uJson?.fechaActualizacion === 'string' ? uJson.fechaActualizacion.slice(0, 10) : null;
      return { usd: uVal, eur: eVal, fecha: fApi, origen: 'dolarapi' };
    })(),
  ]);

  const candidatos: Candidato[] = [];
  if (webRes.status === 'fulfilled' && webRes.value) candidatos.push(webRes.value);
  if (apiRes.status === 'fulfilled' && apiRes.value) candidatos.push(apiRes.value);
  if (candidatos.length === 0) return json({ error: 'No se pudo consultar el BCV' }, 502);

  candidatos.sort((a, b) => {
    if (a.fecha && b.fecha && a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
    if (esFinSemana && b.usd !== a.usd) return b.usd - a.usd;
    if (a.origen !== b.origen) return a.origen === 'bcv-web' ? -1 : 1;
    return b.usd - a.usd;
  });

  const ganador = candidatos[0];
  const usd = round4(ganador.usd);
  const eurRaw = ganador.eur ?? candidatos.find((c) => c.eur != null)?.eur ?? null;
  const eur = eurRaw != null ? round4(eurRaw) : null;
  const fechaGuardar = ganador.fecha && ganador.fecha > fechaHoy ? ganador.fecha : fechaFinSem;

  // Guardar solo si no existe una tasa manual previa en esa fecha
  const pairs: Array<{ moneda: 'USD' | 'EUR'; valor: number }> = [{ moneda: 'USD', valor: usd }];
  if (eur != null) pairs.push({ moneda: 'EUR', valor: eur });

  for (const item of pairs) {
    const { data: ex } = await supabase
      .from('tasas_cambio')
      .select('id, tasa, automatica')
      .eq('moneda_origen', item.moneda)
      .eq('moneda_destino', 'VES')
      .eq('fecha', fechaGuardar)
      .eq('fuente', 'BCV')
      .maybeSingle();

    if (!ex) {
      await supabase.from('tasas_cambio').insert({
        moneda_origen: item.moneda,
        moneda_destino: 'VES',
        fecha: fechaGuardar,
        tasa: item.valor,
        fuente: 'BCV',
        automatica: true,
      });
    } else if (ex.automatica && esFinSemana && item.valor > Number(ex.tasa)) {
      await supabase
        .from('tasas_cambio')
        .update({ tasa: item.valor, automatica: false }) // no re-escribe manuales
        .eq('id', ex.id);
    }
  }

  return json({ ok: true, usd, eur, fecha: fechaGuardar, cached: false });
});
