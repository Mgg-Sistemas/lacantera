import { useEffect, useState } from 'react'
import { type EntregaDeliveryPorRecepcionar } from '@/lib/api/pedidos'
import { fechaHoraVE } from '@/lib/pedidos'
import { urlFotoDelivery } from '@/modules/delivery/delivery.repository'
import { previewGaleria, type PreviewImagenItem } from '@/shared/lib/reportePreview'

export function EntregaDeliveryBanner({
  entrega,
  codigoOrden,
}: {
  entrega: EntregaDeliveryPorRecepcionar
  codigoOrden: string
}) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const fotos = [
    ...(entrega.fotos_entrega ?? []).map((f) => ({ ...f, etiqueta: 'Entrega en almacén' })),
    ...(entrega.fotos_factura ?? []).map((f) => ({ ...f, etiqueta: 'Factura proveedor' })),
    ...(entrega.fotos_recibo ?? []).map((f) => ({ ...f, etiqueta: 'Al recibir del proveedor' })),
  ]

  useEffect(() => {
    if (!fotos.length) return
    let vivo = true
    void Promise.all(fotos.map(async (f) => [f.path, await urlFotoDelivery(f.path).catch(() => '')] as const)).then((pares) => {
      if (vivo) setUrls(Object.fromEntries(pares))
    })
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entrega.orden_id, entrega.entregado_en])

  const galeria: PreviewImagenItem[] = fotos
    .filter((f) => !!urls[f.path])
    .map((f) => ({
      url: urls[f.path],
      filename: f.filename || 'foto.jpg',
      etiqueta: `${codigoOrden} · ${f.etiqueta}`,
    }))

  const esCargaPesada = entrega.flota === 'carga_pesada'

  return (
    <div className="border-info bg-info/8 rounded-[8px] border px-3 py-2.5 text-sm">
      <div className="font-semibold">
        {esCargaPesada ? '🚛 Entregado por Carga pesada' : '🛵 Entregado por Delivery'} ·{' '}
        {entrega.repartidor_nombre || 'Repartidor'}
      </div>
      <div className="text-ink/65 mt-0.5 text-xs">
        {entrega.entregado_en ? `En almacén el ${fechaHoraVE(entrega.entregado_en)}` : 'Entrega registrada'}
        {entrega.almacen_entrega ? ` · ${entrega.almacen_entrega}` : ''}
      </div>
      {entrega.nota_entrega?.trim() ? (
        <div className="text-ink/80 mt-1 text-xs">📝 {entrega.nota_entrega}</div>
      ) : null}
      {fotos.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {fotos.map((f) => {
            const u = urls[f.path]
            return u ? (
              <button
                key={f.path}
                type="button"
                onClick={() => {
                  const idx = galeria.findIndex((g) => g.url === u)
                  previewGaleria(galeria, idx >= 0 ? idx : 0)
                }}
                className="border-hairline overflow-hidden rounded-[6px] border transition-opacity hover:opacity-90"
                title={`${f.etiqueta} · ${f.filename}`}
              >
                <img src={u} alt={f.filename} className="h-14 w-14 object-cover" />
              </button>
            ) : null
          })}
        </div>
      ) : null}
    </div>
  )
}
