import { describe, expect, it } from 'vitest'
import type { Almacen } from '@/lib/api/inventario'
import { valorContainersDeAlmacenes, valorGeneralDeAlmacenes } from '@/lib/api/almacenesValor'
import {
  almacenesDeInventario,
  enlaceInventarioActivo,
  iconoDeposito,
  rutaDeAlmacen,
  separarDepositosYContainers,
} from './depositos'

describe('enlaces por almacén del inventario', () => {
  const a = (id: number, tipo: string, nombre = tipo, activo = true): Almacen => ({
    id,
    tipo,
    activo,
    nombre,
    codigo: String(id),
    recibe_compras: false,
    ubicacion: null,
  })

  it('muestra solamente los almacenes y containers de material activos', () => {
    expect(
      almacenesDeInventario([
        a(9, 'ALMACEN'),
        a(15, 'PATIO'),
        a(21, 'CONTAINER', 'Container 1'),
        a(29, 'COMBUSTIBLE'),
        a(52, 'TRANSITO'),
        a(99, 'ALMACEN', 'Inactivo', false),
      ]).map((almacen) => almacen.id),
    ).toEqual([9, 15, 21])
  })

  it('conserva el destino activo con otros filtros en la URL', () => {
    expect(enlaceInventarioActivo('?stock=critico&almacen=9')).toBe(rutaDeAlmacen(9))
    expect(enlaceInventarioActivo('?almacen=invalido')).toBe('/app/inventario')
  })

  it('separa depósitos generales de containers y excluye containers del valor $ general', () => {
    const lista = [
      a(1, 'ALMACEN', 'Almacén General'),
      a(2, 'PATIO', 'Patio Principal'),
      a(3, 'CONTAINER', 'Container 1'),
      a(4, 'CONTAINER', 'Container 2'),
    ]
    const { depositos, containers } = separarDepositosYContainers(lista)
    expect(depositos.map((x) => x.id)).toEqual([1, 2])
    expect(containers.map((x) => x.id)).toEqual([3, 4])
    expect(iconoDeposito('Container 1', 'CONTAINER')).toBe('🚢')

    const valores = new Map([
      [1, { valor: 1000, items: 5, unidades: 10 }],
      [2, { valor: 500, items: 2, unidades: 4 }],
      [3, { valor: 8000, items: 8, unidades: 20 }],
      [4, { valor: 2500, items: 3, unidades: 6 }],
    ])
    expect(valorGeneralDeAlmacenes(lista, valores)).toBe(1500)
    expect(valorContainersDeAlmacenes(lista, valores)).toBe(10500)
  })
})
