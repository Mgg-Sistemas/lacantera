import { Cargando } from '@/components/ui/Cargando'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useCuentasProveedor, usePermisosPedidos } from '@/lib/api/pedidos'
import { supabase } from '@/lib/supabase'
import { METODOS_CON_DATOS, labelMetodoPago, resumenDatosPago, validarDatosPago, type DatosPago } from '@/lib/pagos'
import { CamposDatosPago } from '@/pages/pedidos/MetodoPagoModal'

export function DatosBancariosProveedor({ proveedorId }: { proveedorId: number }) {
  const cuentas = useCuentasProveedor(proveedorId)
  const { data: permisos } = usePermisosPedidos()
  const [metodo, setMetodo] = useState<string>('pago_movil')
  const [datos, setDatos] = useState<DatosPago>({})
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  async function guardar() {
    const invalido = validarDatosPago(metodo, datos)
    if (invalido) {
      setMensaje(invalido)
      return
    }
    setGuardando(true)
    setMensaje('')
    try {
      const { error } = await supabase.rpc('compras_guardar_datos_pago', {
        p_proveedor_id: proveedorId, p_metodo: metodo, p_datos: datos,
      })
      if (error) {
        setMensaje(error.message)
        return
      }
      await cuentas.refetch()
      setDatos({})
      setMensaje('Datos guardados para la próxima compra.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card>
      <h2 className="mb-3 font-semibold">Datos bancarios</h2>
      {cuentas.isPending && <Cargando compacto texto="Cargando datos de pago…" />}
      {cuentas.isError && <p role="alert">No se pudieron cargar los datos de pago.</p>}
      {cuentas.data?.length === 0 && <p>Este proveedor aún no tiene datos de pago registrados.</p>}
      <ul className="space-y-1">
        {cuentas.data?.map((cuenta) => (
          <li key={cuenta.id}><strong>{labelMetodoPago(cuenta.metodo)}</strong> · {resumenDatosPago(cuenta.metodo, cuenta.datos)}</li>
        ))}
      </ul>
      {(permisos?.gestiona || permisos?.aprueba_oc) && (
        <fieldset disabled={guardando} className="mt-4 space-y-3">
          <label className="block">
            Método de pago
            <select className="border-hairline bg-surface ml-2 rounded border p-2" value={metodo} onChange={(e) => {
              setMetodo(e.target.value)
              setDatos({})
              setMensaje('')
            }}>
              {METODOS_CON_DATOS.map((opcion) => <option key={opcion} value={opcion}>{labelMetodoPago(opcion)}</option>)}
            </select>
          </label>
          <CamposDatosPago metodo={metodo} value={datos} onChange={setDatos} />
          <Button onClick={() => void guardar()} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar datos de pago'}</Button>
          {mensaje && <p role="status">{mensaje}</p>}
        </fieldset>
      )}
    </Card>
  )
}
