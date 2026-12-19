import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Moneda } from '@/lib/api/tasas'
import { resolverDiaValorBcv } from '@/lib/calendarioBancario'

/**
 * La tasa que publica hoy la fuente de cada moneda.
 *
 * IMPORTANTE — esto es solo para MOSTRAR. La tasa con la que se valora un
 * documento se resuelve en el servidor contra `tasas_cambio` y queda congelada
 * en la fila. Si cada navegador consultara su propia tasa al emitir, dos
 * personas emitiendo a la misma hora podrían valorar distinto.
 *
 * DE DÓNDE SALE CADA UNA, Y POR QUÉ NO TODAS DEL MISMO SITIO
 *
 * El dólar y el euro se piden a un agregador público en vez de a bcv.org.ve:
 * el sitio del BCV publica la tasa dentro del HTML de la portada, sin API, y su
 * certificado da problemas con frecuencia. Raspar una portada desde el
 * navegador del usuario no es viable ni fiable.
 *
 * El USDT no lo publica ningún organismo. Su precio sale del libro P2P de
 * Binance, y esa consulta **no se puede hacer desde el navegador**: comprobado
 * el 20/08/2026, `p2p.binance.com` no manda `Access-Control-Allow-Origin` y el
 * navegador la bloquea. Por eso va por la función `tasa-usdt`, que la pide
 * desde el servidor y devuelve la mediana. Dolarapi sí manda `*`, así que el
 * dólar y el euro se quedan donde estaban.
 */
const DOLARAPI: Record<string, string> = {
  USD: 'https://ve.dolarapi.com/v1/dolares/oficial',
  EUR: 'https://ve.dolarapi.com/v1/euros/oficial',
}

interface RespuestaApi {
  promedio: number | null
  compra: number | null
  venta: number | null
  fechaActualizacion: string
}

export interface TasaEnVivo {
  valor: number
  /** Fecha de publicación que reporta la fuente. */
  fecha: Date
  /** `false` si la tasa no es de hoy: hay que avisar antes de registrar nada. */
  vigente: boolean
  /** Quién la publica, para poder decirlo en pantalla. */
  fuente: string
  /** Si hoy es feriado bancario SUDEBAN (sin incluir fines de semana). */
  esFeriado?: boolean
  motivoFeriado?: string | null
  esBancario?: boolean
  esFinDeSemana?: boolean
  motivoBancario?: string | null
  diaValorNombre?: string
  fechaValor?: string
}

/** Compatibilidad con el nombre viejo. */
export type TasaBcv = TasaEnVivo

/** Fecha en formato AAAA-MM-DD según el huso de Venezuela. */
function fechaEnCaracas(momento: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(momento)
}

interface CandidatoLive {
  valor: number
  fecha: Date
  fechaIso: string
  fuente: string
}

async function desdeEdgeBcv(codigo: string): Promise<CandidatoLive | null> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      ok?: boolean
      usd?: number
      eur?: number | null
      fecha?: string
    }>('tasa-bcv', { body: {} })
    if (error || !data?.ok) return null
    const val = codigo === 'EUR' ? Number(data.eur) : Number(data.usd)
    if (!Number.isFinite(val) || val <= 0) return null
    const fechaIso = (data.fecha ?? fechaEnCaracas(new Date())).slice(0, 10)
    return {
      valor: val,
      fecha: new Date(`${fechaIso}T12:00:00-04:00`),
      fechaIso,
      fuente: 'BCV',
    }
  } catch {
    return null
  }
}

async function desdeDolarapiDirecto(codigo: string): Promise<CandidatoLive | null> {
  try {
    const respuesta = await fetch(DOLARAPI[codigo], {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    })
    if (!respuesta.ok) return null
    const datos = (await respuesta.json()) as RespuestaApi
    const valor = datos.promedio ?? datos.venta ?? datos.compra
    if (valor === null || !Number.isFinite(valor) || valor <= 0) return null
    const fecha = new Date(datos.fechaActualizacion)
    return {
      valor,
      fecha,
      fechaIso: fechaEnCaracas(fecha),
      fuente: 'BCV',
    }
  } catch {
    return null
  }
}

async function desdeDolarapi(codigo: string): Promise<TasaEnVivo> {
  const hoyCaracas = fechaEnCaracas(new Date())
  const info = resolverDiaValorBcv(hoyCaracas)
  const esNoHabil = info.esBancario || info.esFinDeSemana

  // En fines de semana/feriados, ve.dolarapi.com suele quedarse con la tasa del viernes;
  // consultamos también la Edge Function tasa-bcv (que lee el portal oficial del BCV con Fecha Valor lunes)
  // y las tasas ya registradas en BD para ese período hábil, eligiendo la más reciente / mayor en fin de semana.
  const [edgeRes, apiRes, dbRes] = await Promise.all([
    desdeEdgeBcv(codigo),
    desdeDolarapiDirecto(codigo),
    Promise.resolve(
      supabase
        .from('tasas_cambio')
        .select('tasa, fecha, automatica')
        .eq('moneda_origen', codigo)
        .eq('moneda_destino', 'VES')
        .eq('fuente', 'BCV')
        .lte('fecha', info.fechaValor > hoyCaracas ? info.fechaValor : hoyCaracas)
        .order('fecha', { ascending: false })
        .order('id', { ascending: false })
        .limit(6),
    ).catch(() => ({ data: null })),
  ])

  const candidatos: CandidatoLive[] = []
  if (edgeRes) candidatos.push(edgeRes)
  if (apiRes) candidatos.push(apiRes)

  const filasDb = (dbRes?.data ?? []) as Array<{ tasa: number | string; fecha: string; automatica?: boolean }>
  for (const r of filasDb) {
    const val = Number(r.tasa)
    if (!Number.isFinite(val) || val <= 0) continue
    if (r.fecha >= hoyCaracas && (r.automatica === false || r.fecha === info.fechaValor)) {
      candidatos.push({
        valor: val,
        fecha: new Date(`${r.fecha}T12:00:00-04:00`),
        fechaIso: r.fecha,
        fuente: r.automatica === false ? 'Manual' : 'BCV',
      })
    }
  }

  if (candidatos.length === 0) {
    throw new Error('No se pudo obtener la tasa oficial del BCV')
  }

  candidatos.sort((a, b) => {
    if (a.fechaIso !== b.fechaIso) return b.fechaIso.localeCompare(a.fechaIso)
    if (esNoHabil && b.valor !== a.valor) return b.valor - a.valor
    return b.valor - a.valor
  })

  const ganador = candidatos[0]
  const fechaCaracas = ganador.fechaIso

  const vigente =
    fechaCaracas === hoyCaracas ||
    (esNoHabil && (fechaCaracas === hoyCaracas || fechaCaracas >= info.fechaHoy || fechaCaracas === info.fechaValor))

  return {
    valor: ganador.valor,
    fecha: ganador.fecha,
    vigente,
    fuente: ganador.fuente,
    esFeriado: info.esBancario,
    motivoFeriado: info.infoFeriado?.motivo ?? null,
    esBancario: info.esBancario,
    esFinDeSemana: info.esFinDeSemana,
    motivoBancario: info.infoFeriado?.motivo ?? (info.esFinDeSemana ? 'Fin de semana' : null),
    diaValorNombre: info.diaValorNombre,
    fechaValor: info.fechaValor,
  }
}

async function desdeBinance(): Promise<TasaEnVivo> {
  const { data, error } = await supabase.functions.invoke<{
    valor: number
    consultado_en: string
  }>('tasa-usdt', { body: { filas: 10 } })

  if (error) throw error
  if (!data || !Number.isFinite(data.valor)) {
    throw new Error('Binance no devolvió una tasa utilizable')
  }

  // El P2P cotiza a cada momento, así que lo que devuelve es siempre de ahora:
  // no hay «tasa de ayer» que avisar como en el BCV.
  return {
    valor: data.valor,
    fecha: new Date(data.consultado_en),
    vigente: true,
    fuente: 'BINANCE_P2P',
  }
}

/**
 * La tasa en vivo de una moneda, si tiene fuente consultable.
 *
 * Se decide por el símbolo y no por el código a propósito: el Tether entró
 * como `UST` porque `monedas.codigo` medía tres, y pasa a `USDT` cuando se
 * ensancha. El símbolo dice `USDT` en los dos casos.
 */
export function useTasaEnVivo(moneda: Moneda | undefined) {
  const codigo = moneda?.codigo ?? ''
  const simbolo = moneda?.simbolo ?? ''
  const porDolarapi = Boolean(DOLARAPI[codigo])
  const porBinance = simbolo === 'USDT'

  return useQuery({
    queryKey: ['tasa-en-vivo', codigo],
    enabled: porDolarapi || porBinance,
    queryFn: () => (porBinance ? desdeBinance() : desdeDolarapi(codigo)),
    // El BCV publica una vez al día; el P2P se mueve todo el rato, pero media
    // hora es suficiente para una cifra que alguien va a mirar antes de
    // registrarla.
    staleTime: 30 * 60_000,
    refetchInterval: 30 * 60_000,
    retry: 2,
  })
}

/** El dólar, que es lo que enseña la barra. */
export function useTasaBcv() {
  return useQuery({
    queryKey: ['tasa-en-vivo', 'USD'],
    queryFn: () => desdeDolarapi('USD'),
    staleTime: 30 * 60_000,
    refetchInterval: 30 * 60_000,
    retry: 2,
  })
}

/** El euro oficial BCV en vivo (respaldo cuando aún no se ha registrado EUR hoy en `tasas_cambio`). */
export function useTasaEurBcv(enabled = true) {
  return useQuery({
    queryKey: ['tasa-en-vivo', 'EUR'],
    enabled,
    queryFn: () => desdeDolarapi('EUR'),
    staleTime: 30 * 60_000,
    refetchInterval: 30 * 60_000,
    retry: 2,
  })
}

/** Tasa P2P USDT en vivo (opcional, bajo demanda). */
export function useTasaUsdtVivo(enabled = false) {
  return useQuery({
    queryKey: ['tasa-en-vivo', 'USDT'],
    enabled,
    queryFn: () => desdeBinance(),
    staleTime: 30 * 60_000,
    retry: 1,
  })
}
