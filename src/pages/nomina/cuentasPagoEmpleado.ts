import { supabase } from '@/lib/supabase'
import { leerCuentas, type CuentaPago } from './datosBancarios'

export async function listCuentasPago(id: number): Promise<CuentaPago[]> {
  const { data, error } = await supabase.from('empleado_cuentas_pago')
    .select('cuentas').eq('empleado_id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return leerCuentas({ cuentas: data?.cuentas })
}

export async function guardarCuentasPago(id: number, cuentas: CuentaPago[], anterior: CuentaPago[]) {
  const { error } = await supabase.rpc('guardar_cuentas_pago_empleado', {
    p_empleado_id: id, p_cuentas: cuentas, p_anterior: anterior,
  })
  if (error) throw new Error(error.message)
}
