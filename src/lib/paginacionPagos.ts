/**
 * Utilidades puras de paginación (10 en 10) y pins dinámicos para Conciliación de Pagos.
 */

export const PAGOS_POR_PAGINA = 10

export interface ResultadoPaginado<T> {
  items: T[]
  paginaActual: number
  totalPaginas: number
  totalItems: number
  desdeItem: number
  hastaItem: number
}

/**
 * Pagina una lista de elementos de `porPagina` en `porPagina` (por defecto 10),
 * acotando la página actual al rango válido `[1, totalPaginas]`.
 */
export function paginarLista<T>(
  lista: readonly T[],
  paginaSolicitada: number,
  porPagina = PAGOS_POR_PAGINA,
): ResultadoPaginado<T> {
  const totalItems = lista.length
  const totalPaginas = Math.max(1, Math.ceil(totalItems / porPagina))
  const paginaActual = Math.min(Math.max(1, Math.floor(paginaSolicitada) || 1), totalPaginas)
  const inicio = (paginaActual - 1) * porPagina
  const items = lista.slice(inicio, inicio + porPagina)
  const desdeItem = totalItems === 0 ? 0 : inicio + 1
  const hastaItem = inicio + items.length

  return {
    items,
    paginaActual,
    totalPaginas,
    totalItems,
    desdeItem,
    hastaItem,
  }
}

/**
 * Alterna el filtro de estado al pulsar un pin: si ya estaba seleccionado,
 * vuelve a '' (todos); si es otro, lo selecciona.
 */
export function alternarPinEstado(estadoActual: string, estadoPin: string): string {
  if (!estadoPin) return ''
  return estadoActual === estadoPin ? '' : estadoPin
}
