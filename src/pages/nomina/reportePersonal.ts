export type ValorReporte = string | number
export interface ColumnaReporte { clave: string; titulo: string; sensible?: boolean }
export interface FilaReporte { grupo: string; valores: Record<string, ValorReporte> }

export function textoDelimitado(columnas: ColumnaReporte[], filas: FilaReporte[], separador: string) {
  const campo = (valor: ValorReporte = '') => {
    const texto = String(valor)
    const seguro = typeof valor === 'string' && /^[\s\u0000-\u001f]*[=+@-]/.test(texto) ? "'" + texto : texto
    return '"' + seguro.replaceAll('"', '""') + '"'
  }
  return [
    columnas.map((c) => campo(c.titulo)),
    ...filas.map((f) => columnas.map((c) => campo(f.valores[c.clave]))),
  ].map((fila) => fila.join(separador)).join('\r\n')
}

export async function exportarReportePersonal({
  columnas, filas, titulo, empresa, formato, horizontal, fichas,
}: {
  columnas: ColumnaReporte[]; filas: FilaReporte[]; titulo: string; empresa: string
  formato: 'pdf' | 'xlsx' | 'csv' | 'txt'; horizontal: boolean; fichas: boolean
}): Promise<Blob> {
  const agrupado = filas.some((f) => f.grupo)
  const campos = agrupado ? [{ clave: '__grupo', titulo: 'Grupo' }, ...columnas] : columnas
  const datos: FilaReporte[] = agrupado ? filas.map((f) => ({ ...f, valores: { ...f.valores, __grupo: f.grupo } })) : filas
  if (formato === 'csv' || formato === 'txt') {
    return new Blob(['\uFEFF', textoDelimitado(campos, datos, formato === 'csv' ? ';' : '\t')], { type: 'text/plain;charset=utf-8' })
  }
  if (formato === 'xlsx') {
    const { default: ExcelJS } = await import('exceljs')
    const libro = new ExcelJS.Workbook()
    const hoja = libro.addWorksheet('Personal', { views: [{ state: 'frozen', ySplit: 1 }] })
    hoja.columns = campos.map((c) => ({ key: c.clave, header: c.titulo, width: Math.max(18, c.titulo.length + 3) }))
    hoja.getRow(1).font = { bold: true }
    for (const fila of datos) hoja.addRow(fila.valores)
    return new Blob([await libro.xlsx.writeBuffer() as ArrayBuffer],
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  }

  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ format: 'a4', orientation: horizontal ? 'landscape' : 'portrait', compress: true })
  const ancho = pdf.internal.pageSize.getWidth()
  const alto = pdf.internal.pageSize.getHeight()
  const anchoUtil = ancho - 24
  let y = 29
  const encabezado = () => {
    pdf.setFontSize(13)
    pdf.text(titulo, 12, 13)
    pdf.setFontSize(9)
    pdf.text(empresa, 12, 20)
    y = 29
  }
  const avanzar = (altoFila: number) => {
    if (y + altoFila > alto - 12) { pdf.addPage(); encabezado() }
  }
  encabezado()
  if (fichas) {
    for (const f of datos) {
      for (const c of campos) {
        const lineas: string[] = pdf.splitTextToSize(c.titulo + ': ' + String(f.valores[c.clave] ?? '—'), anchoUtil)
        for (const linea of lineas) {
          avanzar(4)
          pdf.text(linea, 12, y)
          y += 4
        }
      }
      y += 5
    }
  } else {
    // Una selección ancha se divide en grupos de columnas para que el texto siga legible.
    const maximo = horizontal ? 9 : 6
    const identidad = campos.find((c) => c.clave === 'persona')
    const restantes = campos.filter((c) => c !== identidad)
    const porBloque = maximo - Number(Boolean(identidad))
    for (let i = 0; i < Math.max(1, restantes.length); i += porBloque) {
      if (i > 0) { pdf.addPage(); encabezado() }
      const bloque = [...(identidad ? [identidad] : []), ...restantes.slice(i, i + porBloque)]
      const w = anchoUtil / bloque.length
      const linea = (valores: ValorReporte[]) => {
        const celdas: string[][] = valores.map((v) => pdf.splitTextToSize(String(v), w - 4))
        for (let n = 0; n < Math.max(1, ...celdas.map((c) => c.length)); n++) {
          avanzar(4)
          celdas.forEach((c, j) => pdf.text(c[n] ?? '', 12 + j * w, y))
          y += 4
        }
        pdf.setDrawColor(210)
        pdf.line(12, y - 2, ancho - 12, y - 2)
        y += 1
      }
      linea(bloque.map((c) => c.titulo))
      for (const f of datos) linea(bloque.map((c) => f.valores[c.clave] ?? '—'))
    }
  }
  return pdf.output('blob')
}
