/*
  Prueba de paginación (10 en 10) y alternancia de pins dinámicos en Conciliación de Pagos.
  Lógica pura, sin red:

      node scripts/test-paginacion-pagos.mjs
*/
import assert from 'node:assert/strict'
import { alternarPinEstado, PAGOS_POR_PAGINA, paginarLista } from '../src/lib/paginacionPagos.ts'

assert.equal(PAGOS_POR_PAGINA, 10)

const pagos = Array.from({ length: 23 }, (_, i) => ({ id: i + 1 }))

// 1. Página 1: 10 elementos (1..10)
const p1 = paginarLista(pagos, 1)
assert.equal(p1.totalPaginas, 3)
assert.equal(p1.paginaActual, 1)
assert.equal(p1.items.length, 10)
assert.equal(p1.items[0].id, 1)
assert.equal(p1.items[9].id, 10)
assert.equal(p1.desdeItem, 1)
assert.equal(p1.hastaItem, 10)

// 2. Página 3: últimos 3 elementos (21..23)
const p3 = paginarLista(pagos, 3)
assert.equal(p3.paginaActual, 3)
assert.equal(p3.items.length, 3)
assert.equal(p3.desdeItem, 21)
assert.equal(p3.hastaItem, 23)

// 3. Página fuera de rango se acota a la última válida
const p99 = paginarLista(pagos, 99)
assert.equal(p99.paginaActual, 3)
assert.equal(p99.items.length, 3)

// 4. Lista vacía
const vacio = paginarLista([], 1)
assert.equal(vacio.totalPaginas, 1)
assert.equal(vacio.desdeItem, 0)
assert.equal(vacio.hastaItem, 0)

// 5. Alternancia de pins dinámicos
assert.equal(alternarPinEstado('', 'DIFERENCIA'), 'DIFERENCIA')
assert.equal(alternarPinEstado('DIFERENCIA', 'DIFERENCIA'), '')
assert.equal(alternarPinEstado('DIFERENCIA', 'CUADRA'), 'CUADRA')
assert.equal(alternarPinEstado('CUADRA', ''), '')

console.log('✓ Todas las pruebas de paginación y pins de pagos pasaron limpias.')
