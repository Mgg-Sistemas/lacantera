/* ============================================================
   La Cantera · Inventario · Depósitos y Containers (modelo GT)

   Trae el modelo de depósitos independientes de Golden Touch:
   - Inventario General: consolida los depósitos operativos (almacenes,
     patios y talleres).
   - Depósitos individuales: cada almacén/patio/taller se puede abrir
     directamente desde la cabecera de Inventario y desde la vista móvil.
   - CONTAINER (propio de La Cantera): depósitos independientes con su
     propio stock, entradas, salidas, conteos y traslados, que NO suman
     al valor en dólares ($) del Inventario General.
   ============================================================ */

import type { Almacen } from '@/lib/api/inventario'
import { esContainer } from '@/lib/api/inventario'

/** Normaliza un texto a slug comparable (sin acentos ni símbolos). */
export function normalizarSlug(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Ícono representativo del depósito/container (mismo criterio que GT + Container). */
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

/** Ruta directa a la pantalla de un depósito o container (estilo GT). */
export function rutaDeposito(id: number): string {
  return `/app/inventario/deposito/${id}`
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
