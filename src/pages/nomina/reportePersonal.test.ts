import { describe, expect, it } from 'vitest'
import { textoDelimitado } from './reportePersonal'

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
