/* ============================================================
   La Cantera · Delivery · Compresión y normalización de fotos (<= 10 MB)
   ============================================================ */
import { cargarImagenDesdeBlob, comprimirImagen, nombreJpg } from '@/shared/lib/comprimirImagen';

export const MIME_FOTOS_DELIVERY = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'] as const;
export type MimeFotoDelivery = typeof MIME_FOTOS_DELIVERY[number];
export const BYTES_MAXIMOS_FOTO_DELIVERY = 10 * 1024 * 1024;

const mimeLimpio = (tipo?: string | null): string => String(tipo ?? '').toLowerCase().split(';')[0].trim();

export function mimeFotoDelivery(tipo?: string | null): MimeFotoDelivery {
  const t = mimeLimpio(tipo);
  return (MIME_FOTOS_DELIVERY as readonly string[]).includes(t) ? t as MimeFotoDelivery : 'image/jpeg';
}

export function necesitaConversionFotoDelivery(foto: Pick<File, 'type'>): boolean {
  return mimeFotoDelivery(foto.type) !== mimeLimpio(foto.type);
}

export function superaLimiteFotoDelivery(bytes: number): boolean {
  return bytes > BYTES_MAXIMOS_FOTO_DELIVERY;
}

async function aJpeg(foto: File, lado: number, calidad: number): Promise<File | null> {
  if (typeof document === 'undefined') return null;
  try {
    const img = await cargarImagenDesdeBlob(foto);
    const escala = Math.min(1, lado / Math.max(img.width, img.height, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * escala));
    canvas.height = Math.max(1, Math.round(img.height * escala));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if ('close' in img && typeof img.close === 'function') img.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', calidad));
    if (!blob?.size) return null;
    return new File([blob], nombreJpg(foto.name), { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    return null;
  }
}

export async function prepararFotoDelivery(original: File): Promise<File> {
  let foto = await comprimirImagen(original).catch(() => original);

  if (necesitaConversionFotoDelivery(foto)) {
    const jpeg = await aJpeg(foto, 1600, 0.82);
    if (!jpeg) {
      throw new Error(`La foto «${original.name}» no se pudo convertir a JPEG. Prueba con otra foto.`);
    }
    foto = jpeg;
  }

  if (superaLimiteFotoDelivery(foto.size)) {
    for (const [lado, calidad] of [[1280, 0.75], [900, 0.6]] as const) {
      if (!superaLimiteFotoDelivery(foto.size)) break;
      const jpeg = await aJpeg(foto, lado, calidad);
      if (jpeg) foto = jpeg;
    }
  }
  if (superaLimiteFotoDelivery(foto.size)) {
    const mb = (foto.size / 1024 / 1024).toFixed(1);
    throw new Error(`La foto «${original.name}» pesa ${mb} MB y supera el límite de 10 MB. Prueba con otra foto.`);
  }
  return foto;
}
