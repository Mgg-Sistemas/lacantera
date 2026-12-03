import { describe, expect, it, vi } from 'vitest'
import { construirResumenOcPdf, resumenOc } from './resumenOcPdf'
import type { FilaReporteCompras } from '@/lib/reportesCompras'

vi.mock('@/lib/ficha/logo', () => ({ logoComoImagen: async () => '' }))

const oc: FilaReporteCompras = {
  grupo: 'por_pagar', tipo: 'OC', origen: 'orden', id: 1, codigo: 'OC-2026-0001',
  motivo: 'Compra de prueba', proveedor: 'Proveedor de prueba', monto: 200,
  moneda: 'USD', abonado: 0, saldo: 200, fecha: null,
}
const servicio: FilaReporteCompras = {
  ...oc, origen: 'servicio_directo', tipo: 'Servicio directo', codigo: 'SD-2026-0001',
  moneda: 'Bs', monto: 1000, abonado: 250, saldo: 750, grupo: 'cuenta_abierta',
}

describe('resumen de OC y servicios', () => {
  it('mantiene operaciones de distinto origen y excluye las no listas para pagar', () => {
    expect(resumenOc([oc, oc, servicio, { ...oc, id: 4, grupo: 'indicar_metodo' }]))
      .toEqual([oc, servicio])
  })

  it('separa las monedas y muestra el saldo del crédito', async () => {
    const doc = await construirResumenOcPdf([oc, servicio], 'Pendientes de prueba', {
      razonSocial: 'La Cantera', rif: 'J-00000000-0',
    })
    const pdf = doc.output()
    expect(doc.getNumberOfPages()).toBe(2)
    expect(pdf).toContain('TOTAL CONSOLIDADO')
    expect(pdf).toContain('750,00')
    expect(pdf).toContain('200,00')
  })

  it('pagina una nota larga', async () => {
    const doc = await construirResumenOcPdf([{ ...oc, motivo: 'Nota de prueba. '.repeat(1000) }], 'Pendientes', {
      razonSocial: 'La Cantera', rif: 'J-00000000-0',
    })
    expect(doc.getNumberOfPages()).toBeGreaterThan(1)
  })
})
