import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useFacturasDeliveryOrden, type Orden } from '@/lib/api/pedidos'
import { urlFotoDelivery } from '@/modules/delivery/delivery.repository'
import { fechaHoraVE } from '@/lib/pedidos'
import { previewGaleria, type PreviewImagenItem } from '@/shared/lib/reportePreview'

export function FacturasDeliveryModal({
  orden,
  onClose,
}: {
  orden: Orden
  onClose: () => void
}) {
  const { data: tomas, isPending } = useFacturasDeliveryOrden(orden.id, true)
  const [urls, setUrls] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!tomas?.length) return
    let vivo = true
    const paths = tomas.flatMap((t) => (t.fotos ?? []).map((f) => f.path))
    void Promise.all(paths.map(async (p) => [p, await urlFotoDelivery(p).catch(() => '')] as const)).then((pares) => {
      if (vivo) setUrls(Object.fromEntries(pares))
    })
    return () => { vivo = false }
  }, [tomas])

  const galeria: PreviewImagenItem[] = (tomas ?? []).flatMap((t) =>
    (t.fotos ?? [])
      .filter((f) => !!urls[f.path])
      .map((f) => ({
        url: urls[f.path],
        filename: f.filename || 'factura.jpg',
        etiqueta: [orden.oc_codigo ?? orden.codigo, t.repartidor, t.entregado_en ? fechaHoraVE(t.entregado_en) : '']
          .filter(Boolean)
          .join(' · '),
      })),
  )

  return (
    <Modal
      abierto
      onCerrar={onClose}
      titulo={`📷 Facturas cargadas por Delivery · ${orden.oc_codigo ?? orden.codigo}`}
      ancho="lg"
      acciones={
        <>
          {galeria.length > 0 ? (
            <Button variant="ghost" onClick={() => previewGaleria(galeria, 0)}>
              🖼 Ver galería completa
            </Button>
          ) : null}
          <Button onClick={onClose}>Cerrar</Button>
        </>
      }
    >
      {isPending ? (
        <p className="text-ink/55 text-sm">Cargando fotos…</p>
      ) : !tomas?.length ? (
        <p className="text-ink/55 text-sm">Delivery no ha cargado fotos de factura para esta orden.</p>
      ) : (
        <div className="space-y-4">
          {tomas.map((t) => (
            <div key={t.pedido_id} className="border-hairline rounded-[8px] border p-3">
              <div className="text-ink/75 mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <strong>🛵 {t.repartidor || 'Repartidor'}</strong>
                {t.entregado_en ? <span className="text-ink/50">{fechaHoraVE(t.entregado_en)}</span> : null}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(t.fotos ?? []).map((f) => {
                  const u = urls[f.path]
                  return u ? (
                    <button
                      key={f.path}
                      type="button"
                      onClick={() => {
                        const idx = galeria.findIndex((g) => g.url === u)
                        previewGaleria(galeria, idx >= 0 ? idx : 0)
                      }}
                      className="border-hairline overflow-hidden rounded-[8px] border text-left transition-opacity hover:opacity-90"
                    >
                      <img src={u} alt={f.filename} className="h-36 w-full object-cover" />
                      <div className="text-ink/60 truncate px-2 py-1 text-[11px]">{f.filename}</div>
                    </button>
                  ) : (
                    <div key={f.path} className="border-hairline text-ink/45 grid h-36 place-items-center rounded-[8px] border border-dashed text-xs">
                      Cargando…
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}
