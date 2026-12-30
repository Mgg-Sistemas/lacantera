import { describe, expect, it } from 'vitest'
import { textoDelimitado } from './reportePersonal'
import { cuentasReporteEmpleado } from './cuentasReporteEmpleado'
import { columnasDeCuentas, filtrarCuentasReporte } from './reporteCuentasBancarias'

describe('exportación delimitada de RRHH', () => {
  it('respeta las columnas elegidas y escapa fórmulas y comillas', () => {
    expect(textoDelimitado([{ clave: 'a', titulo: 'Dato' }], [
      { grupo: '', valores: { a: ' =HYPERLINK("x")', b: 'privado' } },
    ], ';')).toBe('"Dato"\r\n"\' =HYPERLINK(""x"")"')
  })

  it('preserva números y ceros a la izquierda', () => {
    expect(textoDelimitado([{ clave: 'a', titulo: 'Ficha' }, { clave: 'b', titulo: 'Monto' }],
      [{ grupo: '', valores: { a: '0012', b: -20 } }], '\t')).toBe('"Ficha"\t"Monto"\r\n"0012"\t"-20"')
  })
})

it('genera PDF y Excel con los datos del reporte', async () => {
  const { exportarReportePersonal } = await import('./reportePersonal')
  const opciones = {
    columnas: [{ clave: 'persona', titulo: 'Trabajador' }],
    filas: [{ grupo: 'Operaciones', valores: { persona: 'Persona de prueba', otro: 'Dato excluido' } }],
    titulo: 'Directorio', empresa: 'La Cantera', horizontal: true, fichas: false,
  }
  const pdf = await exportarReportePersonal({ ...opciones, formato: 'pdf' })
  expect((await pdf.text()).startsWith('%PDF-')).toBe(true)
  const archivo = await exportarReportePersonal({ ...opciones, formato: 'xlsx' })
  const { default: ExcelJS } = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  await libro.xlsx.load(await archivo.arrayBuffer())
  const hoja = libro.getWorksheet('Personal')!
  expect(hoja.getCell('B2').value).toBe('Persona de prueba')
  expect(hoja.getCell('C2').value).toBeNull()
})

it('combina las cuentas de la ficha y las adicionales y conserva sus números al exportar', () => {
  const { cuentas } = cuentasReporteEmpleado({
    banco: '0163', numero_cuenta: '0163-0000-0000-00000001', tipo_cuenta: 'CORRIENTE', telefono_pago: null,
  }, [
    { id: 'registro', tipo: 'transferencia', banco: '0163', cuenta: '01630000000000000001', titular: 'Persona de prueba' },
    { id: 'otra', tipo: 'transferencia', banco: '0105', cuenta: '01050000000000000002', tipo_cuenta: 'ahorro' },
  ])
  expect(filtrarCuentasReporte(cuentas, { banco_cuenta: 'tesoro', titular_cuenta: 'persona de prueba' })).toHaveLength(1)
  expect(filtrarCuentasReporte(cuentas, { banco_cuenta: 'tesoro', tipo_cuenta: 'ahorro' })).toHaveLength(0)
  const valores = columnasDeCuentas(cuentas)
  expect(textoDelimitado([{ clave: 'numero_cuenta', titulo: 'Número de cuenta' }], [{ valores, grupo: '' }], ';'))
    .toContain('"01630000000000000001 / 01050000000000000002"')
})
