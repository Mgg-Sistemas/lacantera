/**
 * Utilidades para cargar y decodificar fotos de empleados de forma compatible
 * con todos los navegadores (Chrome, Safari/iOS, Firefox, Edge, WebViews).
 *
 * En algunos navegadores, un Blob descargado desde Supabase Storage puede llegar
 * con `type` vacío o `application/octet-stream`, o fallar al dibujarse desde
 * `blob:` en CSS `background-image` / `<canvas>` tras `revokeObjectURL` o `img.decode()`.
 * Normalizar el MIME y convertir a `data:` URL evita esos fallos.
 */

const MIME_POR_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  bmp: 'image/bmp',
}

/**
 * Determina el MIME de imagen correcto a partir de `mimeActual` y la extensión de `path`.
 */
export function mimeDesdeRuta(path: string, mimeActual?: string | null): string {
  const limpio = (mimeActual ?? '').trim().toLowerCase()
  if (limpio.startsWith('image/') && limpio !== 'image/*') {
    return limpio
  }
  const sinQuery = path.split('?')[0] ?? ''
  const ext = sinQuery.split('.').pop()?.trim().toLowerCase() ?? ''
  return MIME_POR_EXTENSION[ext] ?? 'image/jpeg'
}

/**
 * Asegura que el Blob tenga un tipo MIME `image/*` válido para que Safari/WebKit
 * y navegadores móviles estrictos lo decodifiquen correctamente.
 */
export function normalizarBlobImagen(blob: Blob, path: string): Blob {
  const mime = mimeDesdeRuta(path, blob.type)
  if (blob.type === mime) return blob
  return blob.slice(0, blob.size, mime)
}

/**
 * Convierte un Blob de imagen a `data:image/...;base64,...` estable en memoria.
 */
export function blobADataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        resolve(reader.result)
      } else {
        reject(new Error('No se pudo leer la imagen'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('Error leyendo la imagen'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Carga una imagen esperando `onload`/`onerror` clásico (evita fallos de
 * `img.decode()` en Safari antiguo, WebViews Android y ciertos JPEGs).
 */
export function decodificarImagen(
  src: string,
  crossOrigin?: string,
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    if (crossOrigin) img.crossOrigin = crossOrigin

    let resuelta = false
    const terminar = (resultado: HTMLImageElement | null) => {
      if (resuelta) return
      resuelta = true
      img.onload = null
      img.onerror = null
      resolve(resultado)
    }

    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        terminar(img)
      } else {
        terminar(null)
      }
    }
    img.onerror = () => terminar(null)
    img.src = src

    // Si ya estaba en caché de forma síncrona
    if (img.complete && img.naturalWidth > 0) {
      terminar(img)
    }
  })
}
