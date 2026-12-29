import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { enCastellano } from '@/lib/castellano'
import { desenvolver, rpc } from './rpc'
import { renglonesDeNotas } from './ventas'
import {
  resumirOperacionInversion,
  type DespachoCombustibleMinimo,
  type InventarioDuenoMinimo,
  type MantenimientoMinimo,
  type NotaDespachoMinima,
  type ProduccionTurnoMinimo,
  type RenglonNotaMinimo,
  type ResumenOperacionInversion,
} from '@/lib/inversionBalance'

export type TipoAporteInversion =
  | 'APORTE_CAPITAL'
  | 'TRANSFERENCIA_GRUPO'
  | 'PAGO_DIRECTO_EXTERNO'
  | 'PRESTAMO_SOCIO'

export const ETIQUETA_TIPO_APORTE: Record<TipoAporteInversion, string> = {
  APORTE_CAPITAL: 'Aporte de capital',
  TRANSFERENCIA_GRUPO: 'Transferencia entre empresas del grupo',
  PAGO_DIRECTO_EXTERNO: 'Pago directo por fuera de caja',
  PRESTAMO_SOCIO: 'Préstamo de socio',
}

export const OPCIONES_TIPO_APORTE: Array<{ valor: TipoAporteInversion; etiqueta: string }> = [
  { valor: 'APORTE_CAPITAL', etiqueta: ETIQUETA_TIPO_APORTE.APORTE_CAPITAL },
  { valor: 'TRANSFERENCIA_GRUPO', etiqueta: ETIQUETA_TIPO_APORTE.TRANSFERENCIA_GRUPO },
  { valor: 'PAGO_DIRECTO_EXTERNO', etiqueta: ETIQUETA_TIPO_APORTE.PAGO_DIRECTO_EXTERNO },
  { valor: 'PRESTAMO_SOCIO', etiqueta: ETIQUETA_TIPO_APORTE.PRESTAMO_SOCIO },
]

export interface AporteInversion {
  id: number
  numero: string
  fecha: string
  origen: string
  tipo: TipoAporteInversion
  concepto: string
  referencia: string | null
  moneda: string
  monto: string
  tasa_usd: string
  monto_usd: string
  entro_a_caja: boolean
  cuenta_tesoreria_id: number | null
  cuenta_tesoreria: string | null
  tesoreria_movimiento_id: number | null
  observacion: string | null
  registrado_por: string
  registrado_por_nombre: string | null
  registrado_en: string
  anulado_en: string | null
  anulado_por: string | null
  anulado_por_nombre: string | null
  motivo_anulacion: string | null
}

export interface NuevoAporteInversion {
  fecha: string
  origen: string
  tipo: TipoAporteInversion
  concepto: string
  referencia?: string | null
  moneda: string
  monto: number
  tasa_usd?: number | null
  entro_a_caja?: boolean
  cuenta_tesoreria_id?: number | null
  tesoreria_movimiento_id?: number | null
  observacion?: string | null
}

export function useAportesInversion(desde: string, hasta: string, activo = true) {
  return useQuery({
    queryKey: ['inversion', 'aportes', desde, hasta],
    enabled: activo && Boolean(desde && hasta && desde <= hasta),
    queryFn: async () =>
      desenvolver<AporteInversion[]>(
        await supabase
          .from('v_aportes_inversion')
          .select('*')
          .gte('fecha', desde)
          .lte('fecha', hasta)
          .order('fecha', { ascending: false })
          .order('id', { ascending: false }),
      ),
  })
}

export function useRegistrarAporteInversion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: NuevoAporteInversion) =>
      rpc<string>('registrar_aporte_inversion', {
        p_fecha: d.fecha,
        p_origen: d.origen,
        p_concepto: d.concepto,
        p_moneda: d.moneda,
        p_monto: d.monto,
        p_tasa_usd: d.tasa_usd ?? null,
        p_tipo: d.tipo,
        p_referencia: d.referencia || null,
        p_entro_a_caja: d.entro_a_caja ?? false,
        p_cuenta_tesoreria_id: d.cuenta_tesoreria_id ?? null,
        p_tesoreria_movimiento_id: d.tesoreria_movimiento_id ?? null,
        p_observacion: d.observacion || null,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['inversion', 'aportes'] }),
  })
}

export function useAnularAporteInversion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: { id: number; motivo: string }) =>
      rpc<void>('anular_aporte_inversion', { p_id: a.id, p_motivo: a.motivo }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['inversion', 'aportes'] }),
  })
}

async function leerPaginado<T>(
  pedir: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const TAM = 1000
  const salida: T[] = []
  let inicio = 0
  while (true) {
    const { data, error } = await pedir(inicio, inicio + TAM - 1)
    if (error) throw error
    const lote = data ?? []
    salida.push(...lote)
    if (lote.length < TAM) break
    inicio += TAM
  }
  return salida
}

export interface ResultadoOperacionInversion {
  resumen: ResumenOperacionInversion
  avisos: string[]
}

/**
 * Carga en paralelo los pilares operativos para cruzar en Inversión:
 * - Inventario por dueño (patrimonio propio vs. terceros)
 * - Producción por turno (toneladas y horas)
 * - Notas de despacho y sus volúmenes por unidad
 * - Consumo de combustible y mantenimientos de flota / camiones (informativo)
 *
 * Si algún módulo no está permitido para el usuario actual, los demás igual
 * cargan y se devuelve un aviso visible con qué bloque quedó excluido.
 */
export async function leerOperacionInversion(
  desde: string,
  hasta: string,
): Promise<ResultadoOperacionInversion> {
  const [invRes, prodRes, notasRes, combRes, mantRes] = await Promise.allSettled([
    supabase
      .from('v_inventario_por_dueno')
      .select('propietario, nombre, es_la_casa, articulos, valor_usd')
      .order('orden')
      .then((r) => {
        if (r.error) throw r.error
        return (r.data ?? []) as InventarioDuenoMinimo[]
      }),
    leerPaginado<ProduccionTurnoMinimo>((a, b) =>
      supabase
        .from('v_produccion_turnos')
        .select('id, fecha, toneladas, horas_operativas, horas_paro, estado')
        .neq('estado', 'ANULADA')
        .gte('fecha', desde)
        .lte('fecha', hasta)
        .order('id', { ascending: true })
        .range(a, b),
    ),
    leerPaginado<NotaDespachoMinima>((a, b) =>
      supabase
        .from('v_notas_entrega')
        .select('id, facturable, estado')
        .neq('estado', 'ANULADA')
        .gte('fecha', desde)
        .lte('fecha', hasta)
        .order('id', { ascending: true })
        .range(a, b),
    ),
    leerPaginado<DespachoCombustibleMinimo>((a, b) =>
      supabase
        .from('v_despachos_combustible')
        .select('id, cantidad, costo_usd, maquina_tipo, destino, anulado_en')
        .is('anulado_en', null)
        .gte('fecha', desde)
        .lte('fecha', hasta)
        .order('id', { ascending: true })
        .range(a, b),
    ),
    leerPaginado<MantenimientoMinimo>((a, b) =>
      supabase
        .from('v_mantenimientos')
        .select('id, maquina, maquina_tipo, costo_total_usd, estado')
        .neq('estado', 'ANULADA')
        .gte('fecha', desde)
        .lte('fecha', hasta)
        .order('id', { ascending: true })
        .range(a, b),
    ),
  ])

  const avisos: string[] = []
  const inventarios = invRes.status === 'fulfilled' ? invRes.value : []
  if (invRes.status === 'rejected') {
    avisos.push(`Inventario por dueño no disponible: ${enCastellano(invRes.reason)}`)
  }

  const produccion = prodRes.status === 'fulfilled' ? prodRes.value : []
  if (prodRes.status === 'rejected') {
    avisos.push(`Producción de cantera no disponible: ${enCastellano(prodRes.reason)}`)
  }

  const notas = notasRes.status === 'fulfilled' ? notasRes.value : []
  if (notasRes.status === 'rejected') {
    avisos.push(`Notas de despacho no disponibles: ${enCastellano(notasRes.reason)}`)
  }

  const combustibles = combRes.status === 'fulfilled' ? combRes.value : []
  if (combRes.status === 'rejected') {
    avisos.push(`Consumo de combustible no disponible: ${enCastellano(combRes.reason)}`)
  }

  const mantenimientos = mantRes.status === 'fulfilled' ? mantRes.value : []
  if (mantRes.status === 'rejected') {
    avisos.push(`Mantenimientos de flota no disponibles: ${enCastellano(mantRes.reason)}`)
  }

  const renglonesNotas: RenglonNotaMinimo[] = []
  if (notas.length > 0) {
    try {
      const ids = notas.map((n) => n.id)
      const CHUNK = 200
      for (let i = 0; i < ids.length; i += CHUNK) {
        const lote = await renglonesDeNotas(ids.slice(i, i + CHUNK))
        for (const r of lote) {
          renglonesNotas.push({ unidad: r.unidad, cantidad: r.cantidad })
        }
      }
    } catch (e) {
      avisos.push(`Volúmenes despachados no disponibles: ${enCastellano(e)}`)
    }
  }

  return {
    resumen: resumirOperacionInversion({
      inventarios,
      produccion,
      notas,
      renglonesNotas,
      combustibles,
      mantenimientos,
    }),
    avisos,
  }
}

export function useOperacionInversion(desde: string, hasta: string, activo = true) {
  return useQuery({
    queryKey: ['inversion', 'operacion', desde, hasta],
    enabled: activo && Boolean(desde && hasta && desde <= hasta),
    staleTime: 60_000,
    queryFn: () => leerOperacionInversion(desde, hasta),
  })
}
