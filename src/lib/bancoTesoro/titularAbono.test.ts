import { expect, it } from 'vitest'
import type { Recibo } from '@/lib/api/nomina'
import type { CuentaPago } from '@/pages/nomina/datosBancarios'
import { textoAbonosNomina } from '@/pages/nomina/archivoAbonosNomina'
import { construirFilasPagoMasivo } from './formatos'

const cuenta = '01630000000000000001'
const recibo = {
  id: 1, empleado_id: 10, neto: 5000000,
  empleado: {
    activo: true, ficha: '100', nombres: 'Persona', apellidos: 'Trabajadora', cedula: 'V-87654321',
    forma_pago: 'TRANSFERENCIA', banco: '0163', numero_cuenta: cuenta, tipo_cuenta: 'CORRIENTE',
  },
} as Recibo
const transferencia: CuentaPago = {
  id: 'cuenta', tipo: 'transferencia', cuenta, titular: 'Titular de Prueba', cedula: 'V-01234567',
}

it('usa en el CSV la cédula y el nombre del titular registrados, con el neto del trabajador', () => {
  const [fila] = construirFilasPagoMasivo([recibo], 1, true, new Map([[10, [transferencia]]]), true)
  expect(fila.errores).toEqual([])
  expect(fila.abono).toMatchObject({ numeroDocumento: '01234567', beneficiario: 'Titular de Prueba' })
  expect(textoAbonosNomina([fila.abono!])).toContain('V;01234567;01630000000000000001;TITULAR DE PRUEBA;5.000.000,00')
})

it('deja el pago con observación si falta la cédula del titular', () => {
  const [fila] = construirFilasPagoMasivo([recibo], 1, true, new Map([[10, [{ ...transferencia, cedula: null }]]]), true)
  expect(fila.abono).toBeNull()
  expect(fila.errores.join(' ')).toContain('titular')
})

it('prioriza Transferencia en Bs sobre el número anterior del empleado y conserva el neto', () => {
  const tarjeta = { ...transferencia, cuenta: '01020000000000000002' }
  const [fila] = construirFilasPagoMasivo([recibo], 1, false, new Map([[10, [tarjeta]]]), true)
  expect(fila.abono).toEqual({ cuenta: tarjeta.cuenta, beneficiario: tarjeta.titular, tipoDocumento: 'V', numeroDocumento: '01234567', montoBs: recibo.neto })
})

it.each([true, false])('omite inactivos también al cambiar de formato bancario (modelo %s)', (modelo) => {
  const baja = { ...recibo, id: 2, empleado: { ...recibo.empleado!, activo: false } }
  const filas = construirFilasPagoMasivo([baja, recibo], 1, false, new Map([[10, [transferencia]]]), modelo)
  expect(filas.map(f => f.reciboId)).toEqual([1])
})
