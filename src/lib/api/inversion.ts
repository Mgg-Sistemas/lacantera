import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { desenvolver, rpc } from './rpc'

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
