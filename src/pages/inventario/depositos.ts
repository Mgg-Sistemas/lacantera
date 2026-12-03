import type { Almacen } from '@/lib/api/inventario'

export const RUTA_INVENTARIO = '/app/inventario'

export function almacenesDeInventario(almacenes: Almacen[]) {
  return almacenes.filter((a) => a.activo && a.tipo !== 'COMBUSTIBLE' && a.tipo !== 'TRANSITO')
}

export function rutaDeAlmacen(id: number) {
  return `${RUTA_INVENTARIO}?almacen=${id}`
}

export function enlaceInventarioActivo(busqueda: string) {
  const almacen = new URLSearchParams(busqueda).get('almacen')
  return almacen && /^[1-9]\d*$/.test(almacen) ? rutaDeAlmacen(Number(almacen)) : RUTA_INVENTARIO
}
