import { supabase } from '@/lib/supabase'
import { leerCuentas, type CuentaPago } from './datosBancarios'

export async function listCuentasPago(id: number): Promise<CuentaPago[]> {
  const { data, error } = await supabase.from('empleado_cuentas_pago')
    .select('cuentas').eq('empleado_id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return leerCuentas({ cuentas: data?.cuentas })
}

export async function listarCuentasPagoEmpleados(ids: readonly number[]): Promise<Map<number, CuentaPago[]>> {
  const mapa = new Map<number, CuentaPago[]>()
  for (let desde = 0; desde < ids.length; desde += 100) {
    const { data, error } = await supabase.from('empleado_cuentas_pago').select('empleado_id,cuentas')
      .in('empleado_id', ids.slice(desde, desde + 100))
    if (error) throw new Error(error.message)
    for (const empleado of data ?? []) mapa.set(empleado.empleado_id, leerCuentas({ cuentas: empleado.cuentas }))
  }
  return mapa
}

export async function guardarCuentasPago(id: number, cuentas: CuentaPago[], anterior: CuentaPago[]) {
  const { error } = await supabase.rpc('guardar_cuentas_pago_empleado', {
    p_empleado_id: id, p_cuentas: cuentas, p_anterior: anterior,
  })
  if (error) throw new Error(error.message)
}
