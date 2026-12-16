import { describe, expect, it } from 'vitest'
import { esArchivoImagen, imagenesDeOrdenYMadre } from './ImagenesOrdenPreview'

describe('imagenesDeOrdenYMadre', () => {
  it('hereda imágenes de la SP madre en una sub-orden/OC hija (ej. SP-2026-0008-1) sin duplicar', () => {
    const madre = {
      id: 8,
      imagenes: [
        { path: '8/foto1.jpg', filename: 'foto1.jpg' },
        { path: '8/foto2.png', filename: 'foto2.png' },
      ],
    }
    const hija = {
      id: 19,
      parent_orden_id: 8,
      imagenes: [{ path: '8/foto2.png', filename: 'foto2.png' }],
    }
    const res = imagenesDeOrdenYMadre(hija, madre)
    expect(res).toEqual([
      { path: '8/foto2.png', filename: 'foto2.png' },
      { path: '8/foto1.jpg', filename: 'foto1.jpg' },
    ])
  })

  it('devuelve solo las imágenes propias cuando no tiene orden madre', () => {
    const sp = {
      id: 8,
      parent_orden_id: null,
      imagenes: [{ path: '8/foto1.jpg', filename: 'foto1.jpg' }],
    }
    expect(imagenesDeOrdenYMadre(sp, sp)).toEqual([{ path: '8/foto1.jpg', filename: 'foto1.jpg' }])
  })

  it('identifica correctamente archivos de imagen vs PDF', () => {
    expect(esArchivoImagen({ path: '8/a.jpeg', filename: 'cotizacion.jpeg' })).toBe(true)
    expect(esArchivoImagen({ path: '8/b.pdf', filename: 'ficha.pdf' })).toBe(false)
  })
})
