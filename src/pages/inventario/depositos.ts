import type { Almacen } from '@/lib/api/inventario'
import { esContainer } from '@/lib/api/inventario'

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

/** Normaliza un texto a slug comparable (sin acentos ni símbolos). */
export function normalizarSlug(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Ícono representativo del depósito/container (criterio GT + Container). */
export function iconoDeposito(nombreOrSlug: string, tipo?: string | null): string {
  if (esContainer(tipo)) return '🚢'
  const s = normalizarSlug(nombreOrSlug)
  if (s.includes('container') || s.includes('contenedor')) return '🚢'
  if (s.includes('reutilizable')) return '♻️'
  if (s.includes('danado') || s.includes('averia')) return '⚠️'
  if (tipo === 'TALLER' || s.includes('herramienta') || s.includes('taller')) return '🛠️'
  if (tipo === 'PATIO' || s.includes('mina') || s.includes('patio')) return '⛏'
  return '📦'
}

/** Ruta a la vista de teléfono preseleccionada en ese depósito o container. */
export function rutaTelefonoDeposito(id?: number | null): string {
  return id ? `/app/inventario/almacen?almacen=${id}` : '/app/inventario/almacen'
}

/** Separa los sitios visibles en depósitos generales y containers. */
export function separarDepositosYContainers(almacenes: Almacen[]): {
  depositos: Almacen[]
  containers: Almacen[]
} {
  const depositos: Almacen[] = []
  const containers: Almacen[] = []
  for (const a of almacenes) {
    if (esContainer(a.tipo)) containers.push(a)
    else depositos.push(a)
  }
  const ordenar = (x: Almacen, y: Almacen) => x.nombre.localeCompare(y.nombre, 'es')
  depositos.sort(ordenar)
  containers.sort(ordenar)
  return { depositos, containers }
}
