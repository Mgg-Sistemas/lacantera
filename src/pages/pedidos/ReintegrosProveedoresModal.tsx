import { useEffect, useState } from 'react'
import type { Orden } from '@/lib/api/pedidos'
import { supabase } from '@/shared/lib/supabase'
import { todasLasFilas } from '@/shared/lib/todasLasFilas'
import { Modal } from '@/shared/ui/Modal'
import { Cargando } from '@/components/ui/Estado'
import { Button } from '@/components/ui/Button'
import { DescartarFaltanteModal, type FaltanteDescartado } from '@/modules/pedidos/DescartarFaltanteModal'
import { ReintegrosPendientesView } from '@/modules/retenciones/ReintegrosPendientesView'

export function ReintegrosProveedoresModal({ ordenes, canWrite, onClose }: {
  ordenes: Orden[]
  canWrite: boolean
  onClose: () => void
}) {
  const [vista, setVista] = useState<'faltantes' | 'retenciones' | 'reporte'>('retenciones')
  const [descartes, setDescartes] = useState<Record<string, FaltanteDescartado> | null>(null)
  const [error, setError] = useState('')
  const [descartados, setDescartados] = useState(false)
  const [seleccion, setSeleccion] = useState<Orden | null>(null)

  useEffect(() => {
    if (vista !== 'faltantes' || descartes) return
    let activo = true
    void todasLasFilas<FaltanteDescartado>((inicio, fin) =>
      supabase.from('compras_faltantes_descartados').select('orden_id,motivo,descartado_en')
        .order('orden_id').range(inicio, fin)).then((listado) => {
      if (activo) setDescartes(Object.fromEntries(listado.map((x) => [x.orden_id, x])))
    }).catch(() => { if (activo) setError('No se pudieron cargar los faltantes descartados.') })
    return () => { activo = false }
  }, [vista, descartes])

  const faltantes = descartes ? ordenes.filter((orden) => {
    if (orden.clase !== 'producto' || !orden.recibida_en || orden.anulada_en) return false
    if (descartados) return !!descartes[orden.id]
    return !descartes[orden.id] && orden.items.some((item) =>
      item.cantidad_recibida != null && Number(item.cantidad_recibida) < Number(item.cantidad))
  }) : []

  return <Modal title="Reintegros de proveedores" size="xl" onClose={onClose}>
    <nav className="mb-4 flex flex-wrap gap-2" aria-label="Secciones de reintegros">
      {(['retenciones', 'faltantes', 'reporte'] as const).map((id) =>
        <Button key={id} variant={vista === id ? 'primary' : 'outline'} aria-pressed={vista === id}
          onClick={() => setVista(id)}>
          {{ retenciones: 'Retenciones', faltantes: 'Faltantes', reporte: 'Reporte PDF, Excel y CSV' }[id]}
        </Button>,
      )}
    </nav>
    {vista !== 'faltantes' ? (
      <ReintegrosPendientesView key={vista} desdeCompras canWrite={canWrite} modoReporte={vista === 'reporte'} />
    ) : <>
      <Button variant="outline" onClick={() => setDescartados((actual) => !actual)}>
        {descartados ? 'Ver activos' : 'Ver descartados'}
      </Button>
      {error ? <p role="alert">{error}</p> : !descartes ? <Cargando /> : null}
      {descartes && !faltantes.length && <p className="muted mt-3">No hay faltantes {descartados ? 'descartados' : 'activos'}.</p>}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {faltantes.map((orden) => <article className="card" key={orden.id}>
          <a href={`#/app/pedidos?detalle=${orden.id}`} target="_blank" rel="noopener noreferrer">
            <strong>{orden.oc_codigo || orden.codigo}</strong>
          </a>
          <ul>{orden.items.filter((item) => item.cantidad_recibida != null && Number(item.cantidad_recibida) < Number(item.cantidad)).map((item, indice) =>
            <li key={indice}>{item.nombre} · faltan {Number(item.cantidad) - Number(item.cantidad_recibida)}</li>,
          )}</ul>
          {descartes?.[orden.id] && <p><strong>Motivo:</strong> {descartes[orden.id].motivo}</p>}
          {canWrite && !descartados && <Button variant="outline" onClick={() => setSeleccion(orden)}>Descartar faltante</Button>}
        </article>)}
      </div>
    </>}
    {seleccion && <DescartarFaltanteModal ordenId={String(seleccion.id)} codigo={seleccion.oc_codigo || seleccion.codigo}
      onClose={() => setSeleccion(null)} onSaved={(registro) => {
        setDescartes((actual) => ({ ...actual, [registro.orden_id]: registro }))
        setSeleccion(null)
      }} />}
  </Modal>
}
