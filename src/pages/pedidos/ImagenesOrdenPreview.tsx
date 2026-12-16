import { useEffect, useMemo, useState } from 'react'
import {
  BUCKET_OFERTAS,
  BUCKET_PEDIDOS,
  urlAdjuntoOferta,
  urlImagen,
  type Imagen,
  type Orden,
} from '@/lib/api/pedidos'
import { abrirDeAlmacen } from '@/lib/abrirArchivo'
import { previewArchivo, previewGaleria } from '@/shared/lib/reportePreview'

const IMG_EXT_RE = /\.(png|jpe?g|webp|gif|avif|bmp|heic|heif)$/i

export function esArchivoImagen(a: Pick<Imagen, 'path' | 'filename'>): boolean {
  return IMG_EXT_RE.test(a.filename || '') || IMG_EXT_RE.test(a.path || '')
}

/**
 * Reúne las imágenes de una orden y, si es sub-orden / OC hija (`parent_orden_id`),
 * hereda sin duplicados las imágenes cargadas en su Solicitud de Pedido madre.
 */
export function imagenesDeOrdenYMadre(
  orden?: Pick<Orden, 'id' | 'parent_orden_id' | 'imagenes'> | null,
  madre?: Pick<Orden, 'id' | 'imagenes'> | null,
): Imagen[] {
  const vistas = new Set<string>()
  const salida: Imagen[] = []
  const agregar = (lista?: Imagen[] | null) => {
    for (const img of lista ?? []) {
      if (!img?.path || vistas.has(img.path)) continue
      vistas.add(img.path)
      salida.push(img)
    }
  }
  agregar(orden?.imagenes)
  if (orden?.parent_orden_id && madre && madre.id !== orden.id) {
    agregar(madre.imagenes)
  }
  return salida
}

export function ImagenesOrdenPreview({
  imagenes,
  bucket = BUCKET_PEDIDOS,
  titulo,
  compacto = false,
}: {
  imagenes: Imagen[]
  bucket?: typeof BUCKET_PEDIDOS | typeof BUCKET_OFERTAS
  titulo?: string
  compacto?: boolean
}) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const clave = useMemo(() => imagenes.map((i) => i.path).join('|'), [imagenes])

  useEffect(() => {
    if (!imagenes.length) {
      setUrls({})
      return
    }
    let vivo = true
    const resolver = bucket === BUCKET_OFERTAS ? urlAdjuntoOferta : urlImagen
    void Promise.all(
      imagenes.map(async (img) => {
        try {
          const url = await resolver(img.path)
          return [img.path, url] as const
        } catch {
          return [img.path, ''] as const
        }
      }),
    ).then((pares) => {
      if (!vivo) return
      const mapa: Record<string, string> = {}
      for (const [p, u] of pares) {
        if (u) mapa[p] = u
      }
      setUrls(mapa)
    })
    return () => {
      vivo = false
    }
  }, [clave, bucket, imagenes])

  if (!imagenes.length) return null

  const galeria = imagenes
    .filter((img) => esArchivoImagen(img) && urls[img.path])
    .map((img, i) => ({
      url: urls[img.path],
      filename: img.filename || `Imagen ${i + 1}`,
    }))

  async function abrir(img: Imagen) {
    const url = urls[img.path]
    if (url && esArchivoImagen(img)) {
      const idx = galeria.findIndex((g) => g.url === url)
      previewGaleria(galeria, Math.max(0, idx))
      return
    }
    if (url) {
      previewArchivo(url, img.filename || 'adjunto')
      return
    }
    await abrirDeAlmacen(bucket, img.path, img.filename, titulo ?? 'Adjunto')
  }

  const sizeClass = compacto ? 'h-14 w-14' : 'h-20 w-20'

  return (
    <div className="space-y-1.5">
      {titulo ? <div className="text-ink/70 text-xs font-medium">{titulo}</div> : null}
      <div className="flex flex-wrap gap-2">
        {imagenes.map((img, i) => {
          const esImg = esArchivoImagen(img)
          const url = urls[img.path]
          const etiqueta = img.filename?.trim() || (esImg ? `Imagen ${i + 1}` : `Archivo ${i + 1}`)
          return (
            <button
              key={img.path}
              type="button"
              onClick={() => void abrir(img)}
              title={`Vista previa: ${etiqueta}`}
              className="group border-hairline bg-canvas hover:border-royal-500 flex flex-col items-center overflow-hidden rounded-[8px] border p-1 text-left transition"
            >
              <div className={`${sizeClass} bg-ink/5 flex items-center justify-center overflow-hidden rounded-[6px]`}>
                {esImg && url ? (
                  <img
                    src={url}
                    alt={etiqueta}
                    loading="lazy"
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                ) : (
                  <span className="text-ink/60 px-1 text-center text-xs font-medium">
                    {esImg ? '📷' : '📄 PDF'}
                  </span>
                )}
              </div>
              <span className="text-ink/75 mt-1 max-w-[84px] truncate text-[11px]">{etiqueta}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
