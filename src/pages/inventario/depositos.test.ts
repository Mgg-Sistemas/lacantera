import { describe, expect, it } from 'vitest'
import type { Almacen } from '@/lib/api/inventario'
import { almacenesDeInventario, enlaceInventarioActivo, rutaDeAlmacen } from './depositos'

describe('enlaces por almacén del inventario', () => {
  it('muestra solamente los almacenes de material activos', () => {
    const a = (id: number, tipo: string, activo = true): Almacen => ({
      id, tipo, activo, nombre: tipo, codigo: String(id), recibe_compras: false, ubicacion: null,
    })
    expect(almacenesDeInventario([a(9, 'ALMACEN'), a(15, 'PATIO'), a(29, 'COMBUSTIBLE'), a(52, 'TRANSITO'), a(99, 'ALMACEN', false)])
      .map((almacen) => almacen.id)).toEqual([9, 15])
  })

  it('conserva el destino activo con otros filtros en la URL', () => {
    expect(enlaceInventarioActivo('?stock=critico&almacen=9')).toBe(rutaDeAlmacen(9))
    expect(enlaceInventarioActivo('?almacen=invalido')).toBe('/app/inventario')
  })
})
