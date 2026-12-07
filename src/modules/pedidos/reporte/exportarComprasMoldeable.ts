/* ============================================================
   La Cantera · Compras · Exportación del Reporte Moldeable (Excel / PDF / CSV)
   Clonado y adaptado desde MGG (exportarComprasMoldeable.ts)

   Formatos:
   - resumen   → solo la página de resumen + analítica.
   - detallado → DETALLADO + COTIZACIONES (2 tarjetas KPI + fichas estilo WhatsApp).
   - hibrido   → CONSOLIDADO (resumen + analítica completos + pendientes + trazabilidad).
   ============================================================ */

import type { jsPDF } from 'jspdf'
import { EMPRESA } from '@/lib/empresa'
import { logoComoImagen } from '@/lib/ficha/logo'
import { pdfSafe } from '@/shared/lib/pdfSafe'
import { previewExcelArchivo, previewPdf } from '@/shared/lib/reportePreview'
import {
  CAMPOS_REPORTE_COMPRAS,
  ETIQUETA_TIPO_COMPRA,
  type AmbitoCompras,
  type CampoColumnaCompras,
  type FilaReporteCompras,
  type ModoAgrupacionCompras,
  type ResumenReporteCompras,
} from './comprasMoldeable'
import { agregarFichasComprasPdf, cargarFichasCompras, type FichaCompraReporte } from './fichasComprasReporte'

const MARCA_RGB: [number, number, number] = [140, 47, 31]
const AVISO_RANKING = 'No incluye las compras directas, que se agrupan por destino/categoría.'

const fmtNum = (v: number | null | undefined, dec = 2) =>
  v == null ? '-' : Number(v).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: dec })
const fmtUsd = (v: number | null | undefined) =>
  v == null ? '-' : `$ ${Number(v).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtBs = (v: number | null | undefined) =>
  v == null ? '-' : `Bs ${Number(v).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtPct = (v: number | null | undefined) => (v == null ? '-' : `${Number(v).toFixed(1)} %`)
const fmtFecha = (f: string) => {
  const [y, m, d] = (f || '').split('-')
  return y && m && d ? `${d}/${m}/${y}` : f || '-'
}
const hoyStr = () => new Date().toISOString().slice(0, 10)
const TITULO = 'Reporte de Compras'

export interface MetadatosExportacionCompras {
  desde: string
  hasta: string
  ambito: AmbitoCompras
  agrupacion: ModoAgrupacionCompras
  formato: 'resumen' | 'detallado' | 'hibrido'
  subtituloFiltros?: string
  mostrarUsd: boolean
  mostrarBs: boolean
  tasaBcv: number
  orientacion?: 'auto' | 'portrait' | 'landscape'
  incluirCreditos?: boolean
  empresaNombre?: string
  empresaRif?: string
  empresaActividad?: string | null
  empresaDomicilio?: string | null
}

const incluyeResumen = (m: MetadatosExportacionCompras) => m.formato === 'resumen' || m.formato === 'hibrido'
const incluyeDetalle = (m: MetadatosExportacionCompras) => m.formato === 'detallado' || m.formato === 'hibrido'

function rawDeColumna(f: FilaReporteCompras, clave: string): unknown {
  switch (clave) {
    case 'tipo_compra':
      return ETIQUETA_TIPO_COMPRA[f.tipo_compra]
    case 'pct_total':
      return f.pct_del_total
    default:
      return (f as unknown as Record<string, unknown>)[clave]
  }
}

function numeroDeColumna(f: FilaReporteCompras, clave: string): number | null {
  switch (clave) {
    case 'cantidad':
      return f.cantidad
    case 'monto_usd':
      return f.monto_usd
    case 'monto_bs':
      return f.monto_bs
    case 'pagado_usd':
      return f.pagado_usd
    case 'pct_total':
      return f.pct_del_total ?? null
    default:
      return null
  }
}

export function textoCelda(f: FilaReporteCompras, col: CampoColumnaCompras): string {
  const val = rawDeColumna(f, col.clave)
  if (val == null || val === '') return '-'
  switch (col.formato) {
    case 'moneda':
      return col.clave === 'monto_bs' ? fmtBs(Number(val)) : fmtUsd(Number(val))
    case 'numero':
      return fmtNum(Number(val), 2)
    case 'porcentaje':
      return fmtPct(Number(val))
    default:
      if (col.clave === 'fecha') return fmtFecha(String(val))
      return String(val)
  }
}

function columnasVisibles(columnasClaves: readonly string[], meta: MetadatosExportacionCompras): CampoColumnaCompras[] {
  return columnasClaves
    .map((c) => CAMPOS_REPORTE_COMPRAS.find((col) => col.clave === c))
    .filter((c): c is CampoColumnaCompras => {
      if (!c) return false
      if (c.ambito && c.ambito !== 'ambos' && c.ambito !== meta.ambito) return false
      if (!meta.mostrarUsd && (c.clave === 'monto_usd' || c.clave === 'pagado_usd')) return false
      if (!meta.mostrarBs && c.clave === 'monto_bs') return false
      return true
    })
}

function kpisDeResumen(r: ResumenReporteCompras, meta: MetadatosExportacionCompras): Array<{ label: string; val: string; sub?: string }> {
  const dinero = (usd: number, bs: number) =>
    meta.mostrarUsd && meta.mostrarBs ? `${fmtUsd(usd)} · ${fmtBs(bs)}` : meta.mostrarUsd ? fmtUsd(usd) : fmtBs(bs)
  return [
    { label: 'TOTAL DE COMPRAS', val: `${r.totalCompras}`, sub: dinero(r.totalUsd, r.totalBs) },
    { label: 'FINALIZADAS', val: `${r.finalizadasCount}`, sub: dinero(r.finalizadasUsd, r.finalizadasBs) },
    { label: 'PENDIENTES', val: `${r.pendientesCount}`, sub: dinero(r.pendientesUsd, r.pendientesBs) },
    { label: 'PAGADO / ABONADO', val: dinero(r.pagadoUsd, r.pagadoBs), sub: r.deptoQueMasGasto ? `Más gastó: ${r.deptoQueMasGasto}` : 'del rango' },
  ]
}

function argb(rgb: [number, number, number]): string {
  return 'FF' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()
}

/* ============================================================
   1. EXCEL (ExcelJS)
   ============================================================ */
export async function construirComprasExcel(
  filas: readonly FilaReporteCompras[],
  resumen: ResumenReporteCompras,
  columnasClaves: readonly string[],
  meta: MetadatosExportacionCompras,
): Promise<ArrayBuffer> {
  const { default: ExcelJS } = await import('exceljs')
  const empNombre = meta.empresaNombre || EMPRESA.razonSocial
  const wb = new ExcelJS.Workbook()
  wb.creator = empNombre
  wb.created = new Date()

  const columnas = columnasVisibles(columnasClaves, meta)
  const MARCA = argb(MARCA_RGB)

  if (incluyeResumen(meta) && meta.ambito !== 'creditos') {
    const ws = wb.addWorksheet('Resumen', { views: [{ showGridLines: true }] })
    ws.columns = [{ width: 5 }, { width: 32 }, { width: 22 }, { width: 22 }, { width: 16 }]

    ws.mergeCells('B2:E2')
    const r2 = ws.getCell('B2')
    r2.value = `${empNombre} · ${TITULO.toUpperCase()}`
    r2.font = { name: 'Arial', size: 14, bold: true, color: { argb: MARCA } }

    ws.mergeCells('B3:E3')
    const r3 = ws.getCell('B3')
    r3.value = `Período: ${fmtFecha(meta.desde)} al ${fmtFecha(meta.hasta)} | Tasa BCV: Bs ${fmtNum(meta.tasaBcv)} / $ | Emitido: ${new Date().toLocaleString('es-VE')}`
    r3.font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF64748B' } }

    const kpis = kpisDeResumen(resumen, meta)
    kpis.forEach((k, i) => {
      const col = String.fromCharCode(66 + i)
      const label = ws.getCell(`${col}5`)
      label.value = k.label
      label.font = { name: 'Arial', size: 8, bold: true, color: { argb: 'FF475569' } }
      label.alignment = { horizontal: 'center' }
      label.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
      const val = ws.getCell(`${col}6`)
      val.value = `${k.val}${k.sub ? `\n${k.sub}` : ''}`
      val.font = { name: 'Arial', size: 11, bold: true, color: { argb: MARCA } }
      val.alignment = { horizontal: 'center', wrapText: true }
    })

    let row = 8
    const bloque = (titulo: string, cols: string[], datos: (string | number)[][]) => {
      ws.getCell(`B${row}`).value = titulo
      ws.getCell(`B${row}`).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF1E293B' } }
      row += 1
      const head = ws.getRow(row)
      cols.forEach((c, i) => {
        const cell = head.getCell(2 + i)
        cell.value = c
        cell.font = { name: 'Arial', size: 8.5, bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MARCA } }
        cell.alignment = { horizontal: i === 0 ? 'left' : 'right' }
      })
      row += 1
      for (const fila of datos) {
        const r = ws.getRow(row)
        fila.forEach((v, i) => {
          const cell = r.getCell(2 + i)
          cell.value = v
          cell.font = { name: 'Arial', size: 8.5, color: { argb: 'FF334155' } }
          cell.alignment = { horizontal: i === 0 ? 'left' : 'right' }
        })
        row += 1
      }
      row += 1
    }

    bloque(
      `RANKING DE DEPARTAMENTOS POR GASTO (${AVISO_RANKING})`,
      ['Departamento', 'Gasto ($)', 'Gasto (Bs)', '% del Total'],
      resumen.rankingDeptoGasto.map((d) => [d.departamento, d.usd, d.bs, `${d.pct.toFixed(1)}%`]),
    )
    if (resumen.comprasDirectasPorCategoriaGasto.length) {
      bloque(
        `COMPRAS DIRECTAS POR DESTINO/CATEGORÍA (total: ${fmtUsd(resumen.totalDirectasUsd)} · ${fmtBs(resumen.totalDirectasBs)})`,
        ['Categoría / Destino', 'Gasto ($)', 'Gasto (Bs)'],
        resumen.comprasDirectasPorCategoriaGasto.map((c) => [c.categoria, c.usd, c.bs]),
      )
    }
    if (resumen.rankingDeptoCotizaciones.length) {
      bloque(
        'DEPARTAMENTOS POR COTIZACIONES MOVIDAS',
        ['Departamento', 'Cotizaciones'],
        resumen.rankingDeptoCotizaciones.map((d) => [d.departamento, d.cotizaciones]),
      )
    }
    bloque(
      'TOP CATEGORÍAS DE INVENTARIO (POR MONTO)',
      ['Categoría', 'Monto ($)'],
      resumen.topCategorias.map((t) => [t.nombre, t.usd]),
    )
    bloque(
      'TOP ÍTEMS (POR MONTO)',
      ['Ítem', 'Monto ($)', 'Cantidad'],
      resumen.topItems.map((t) => [t.nombre, t.usd, t.cantidad ?? 0]),
    )
    if (meta.incluirCreditos !== false && (resumen.cuentasCredito?.length ?? 0) > 0) {
      bloque(
        `CUENTAS A CRÉDITO COMPRAS · OC Y OS (${resumen.creditosCount} · OC: ${resumen.creditosOcCount}, OS: ${resumen.creditosOsCount})`,
        ['Código / Tipo', 'Saldo Pendiente ($)', 'Saldo Pendiente (Bs)'],
        resumen.cuentasCredito.map((c) => [`[${c.tipo}] ${c.codigo} · ${c.proveedor}`, c.saldo_usd, c.saldo_bs]),
      )
    }
  }

  if (meta.incluirCreditos !== false && (resumen.cuentasCredito?.length ?? 0) > 0) {
    const wc = wb.addWorksheet('Cuentas a Crédito', {
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
      views: [{ state: 'frozen', ySplit: 5 }],
    })
    const colsCred = [
      { label: 'Tipo', width: 10, align: 'center' as const },
      { label: 'Código', width: 18, align: 'left' as const },
      { label: 'Fecha', width: 13, align: 'center' as const },
      { label: 'Departamento', width: 22, align: 'left' as const },
      { label: 'Proveedor', width: 28, align: 'left' as const },
      { label: 'Analista', width: 20, align: 'left' as const },
      { label: 'Total ($)', width: 16, align: 'right' as const },
      { label: 'Abonado ($)', width: 16, align: 'right' as const },
      { label: 'Saldo Pendiente ($)', width: 18, align: 'right' as const },
      { label: 'Saldo Pendiente (Bs)', width: 20, align: 'right' as const },
    ]
    wc.columns = [{ width: 4 }, ...colsCred.map((c) => ({ width: c.width }))]
    wc.mergeCells(2, 2, 2, colsCred.length + 1)
    wc.getCell(2, 2).value = `${empNombre} · CUENTAS A CRÉDITO DESDE COMPRAS (OC Y OS)`
    wc.getCell(2, 2).font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFB91C1C' } }

    wc.mergeCells(3, 2, 3, colsCred.length + 1)
    wc.getCell(3, 2).value = `Cuentas abiertas: ${resumen.creditosCount} (OC: ${resumen.creditosOcCount} · OS: ${resumen.creditosOsCount}) | Saldo total: $${resumen.creditosSaldoUsd.toFixed(2)} | Tasa BCV: Bs ${fmtNum(meta.tasaBcv)}/$`
    wc.getCell(3, 2).font = { name: 'Arial', size: 8.5, italic: true, color: { argb: 'FF64748B' } }

    const hr = wc.getRow(5)
    hr.height = 24
    colsCred.forEach((c, idx) => {
      const cell = hr.getCell(idx + 2)
      cell.value = c.label
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB91C1C' } }
      cell.alignment = { horizontal: c.align, vertical: 'middle', wrapText: true }
    })

    resumen.cuentasCredito.forEach((c, idx) => {
      const r = wc.getRow(6 + idx)
      r.height = 18
      const vals = [c.tipo, c.codigo, fmtFecha(c.fecha), c.departamento, c.proveedor, c.analista || '-', c.total_usd, c.abonado_usd, c.saldo_usd, c.saldo_bs]
      vals.forEach((v, ci) => {
        const cell = r.getCell(ci + 2)
        cell.value = v
        if (ci >= 6 && ci <= 8) cell.numFmt = '"$"#,##0.00'
        else if (ci === 9) cell.numFmt = '"Bs "#,##0.00'
        cell.font = { name: 'Arial', size: 8.5, bold: ci === 0 || ci === 8, color: { argb: 'FF1E293B' } }
        cell.alignment = { horizontal: colsCred[ci].align, vertical: 'middle' }
        if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } }
      })
    })

    const tr = wc.getRow(6 + resumen.cuentasCredito.length)
    tr.height = 22
    colsCred.forEach((c, ci) => {
      const cell = tr.getCell(ci + 2)
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF991B1B' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
      cell.alignment = { horizontal: c.align, vertical: 'middle' }
      if (ci === 0) cell.value = 'TOTAL'
      else if (ci === 1) cell.value = `OC: ${resumen.creditosOcCount} · OS: ${resumen.creditosOsCount}`
      else if (ci === 6) { cell.value = resumen.creditosTotalUsd; cell.numFmt = '"$"#,##0.00' }
      else if (ci === 7) { cell.value = resumen.creditosAbonadoUsd; cell.numFmt = '"$"#,##0.00' }
      else if (ci === 8) { cell.value = resumen.creditosSaldoUsd; cell.numFmt = '"$"#,##0.00' }
      else if (ci === 9) { cell.value = resumen.creditosSaldoBs; cell.numFmt = '"Bs "#,##0.00' }
    })
  }

  if (incluyeDetalle(meta) && columnas.length) {
    const orient =
      meta.orientacion === 'portrait'
        ? 'portrait'
        : meta.orientacion === 'landscape'
          ? 'landscape'
          : columnas.length > 7
            ? 'landscape'
            : 'portrait'
    const ws = wb.addWorksheet('Compras', {
      pageSetup: { orientation: orient, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
      views: [{ state: 'frozen', ySplit: 5 }],
    })
    ws.columns = [{ width: 4 }, ...columnas.map((c) => ({ width: Math.max(c.anchoExcel, c.etiqueta.length + 4) }))]

    ws.mergeCells(2, 2, 2, columnas.length + 1)
    ws.getCell(2, 2).value = `${empNombre} · ${TITULO.toUpperCase()}`
    ws.getCell(2, 2).font = { name: 'Arial', size: 13, bold: true, color: { argb: MARCA } }

    ws.mergeCells(3, 2, 3, columnas.length + 1)
    ws.getCell(3, 2).value = `Período: ${fmtFecha(meta.desde)} al ${fmtFecha(meta.hasta)} | Agrupación: ${meta.agrupacion.toUpperCase()}${meta.subtituloFiltros ? ` | ${meta.subtituloFiltros}` : ''}`
    ws.getCell(3, 2).font = { name: 'Arial', size: 8.5, italic: true, color: { argb: 'FF64748B' } }

    const headerRow = ws.getRow(5)
    headerRow.height = 24
    columnas.forEach((col, idx) => {
      const cell = headerRow.getCell(idx + 2)
      cell.value = col.etiqueta
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MARCA } }
      cell.alignment = { horizontal: col.alineacion, vertical: 'middle', wrapText: true }
    })

    filas.forEach((f, fIdx) => {
      const r = ws.getRow(6 + fIdx)
      r.height = 18
      const esPar = fIdx % 2 === 1
      columnas.forEach((col, cIdx) => {
        const cell = r.getCell(cIdx + 2)
        if (col.formato === 'moneda' || col.formato === 'numero') {
          const n = numeroDeColumna(f, col.clave)
          cell.value = n ?? 0
          cell.numFmt = col.formato === 'moneda' ? (col.clave === 'monto_bs' ? '"Bs "#,##0.00' : '"$"#,##0.00') : '#,##0.00'
        } else if (col.formato === 'porcentaje') {
          const n = numeroDeColumna(f, col.clave)
          cell.value = n != null ? n / 100 : 0
          cell.numFmt = '0.0%'
        } else {
          const raw = rawDeColumna(f, col.clave)
          cell.value = col.clave === 'fecha' ? fmtFecha(String(raw ?? '')) : raw != null && raw !== '' ? String(raw) : '-'
        }
        cell.font = { name: 'Arial', size: 8.5, color: { argb: 'FF1E293B' } }
        cell.alignment = { horizontal: col.alineacion, vertical: 'middle' }
        if (esPar) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF6F0' } }
      })
    })

    const totUsd = filas.reduce((a, f) => a + (f.monto_usd || 0), 0)
    const totBs = filas.reduce((a, f) => a + (f.monto_bs || 0), 0)
    const totCant = filas.reduce((a, f) => a + (f.cantidad ?? 0), 0)
    const totRow = ws.getRow(6 + filas.length)
    totRow.height = 22
    columnas.forEach((col, cIdx) => {
      const cell = totRow.getCell(cIdx + 2)
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF1E293B' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
      cell.alignment = { horizontal: col.alineacion, vertical: 'middle' }
      if (cIdx === 0) cell.value = 'TOTALES'
      else if (col.clave === 'monto_usd') { cell.value = totUsd; cell.numFmt = '"$"#,##0.00' }
      else if (col.clave === 'monto_bs') { cell.value = totBs; cell.numFmt = '"Bs "#,##0.00' }
      else if (col.clave === 'cantidad') { cell.value = totCant; cell.numFmt = '#,##0.00' }
    })
  }

  return (await wb.xlsx.writeBuffer()) as ArrayBuffer
}

export async function descargarComprasExcel(
  filas: readonly FilaReporteCompras[],
  resumen: ResumenReporteCompras,
  columnasClaves: readonly string[],
  meta: MetadatosExportacionCompras,
): Promise<void> {
  const bytes = await construirComprasExcel(filas, resumen, columnasClaves, meta)
  await previewExcelArchivo(bytes, `compras-${meta.ambito}-${hoyStr()}.xlsx`)
}

/* ============================================================
   2. PDF (jsPDF + autotable)
   ============================================================ */

function dibujarHeaderSeccion(
  doc: jsPDF,
  titulo: string,
  subtitulo: string | null,
  M: number,
  y: number,
  MARCA: [number, number, number],
  TINTA: [number, number, number],
  GRIS_TEXTO: [number, number, number],
): number {
  const maxW = doc.internal.pageSize.getWidth() - M * 2
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.8)
  const titleW = doc.getTextWidth(pdfSafe(titulo))

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.6)
  const subW = subtitulo ? doc.getTextWidth(pdfSafe(subtitulo)) : 0

  if (!subtitulo || M + 7 + titleW + 8 + subW <= doc.internal.pageSize.getWidth() - M) {
    doc.setFillColor(...MARCA)
    doc.rect(M, y, 3.5, 12, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.8)
    doc.setTextColor(...TINTA)
    doc.text(pdfSafe(titulo), M + 7, y + 8.5)

    if (subtitulo) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.6)
      doc.setTextColor(...GRIS_TEXTO)
      doc.text(pdfSafe(subtitulo), M + 7 + titleW + 8, y + 8.5)
    }
    return y + 16
  }

  doc.setFillColor(...MARCA)
  doc.rect(M, y, 3.5, 21, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.8)
  doc.setTextColor(...TINTA)
  doc.text(pdfSafe(titulo), M + 7, y + 8.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...GRIS_TEXTO)
  let subTxt = pdfSafe(subtitulo)
  if (doc.getTextWidth(subTxt) > maxW - 10) {
    while (subTxt.length > 3 && doc.getTextWidth(subTxt + '…') > maxW - 10) subTxt = subTxt.slice(0, -1)
    subTxt += '…'
  }
  doc.text(subTxt, M + 7, y + 18.0)
  return y + 26
}

export async function construirComprasPdf(
  filas: readonly FilaReporteCompras[],
  resumen: ResumenReporteCompras,
  columnasClaves: readonly string[],
  meta: MetadatosExportacionCompras,
  fichas: FichaCompraReporte[] = [],
): Promise<jsPDF> {
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    logoComoImagen(256, false).catch(() => ''),
  ])

  const empNombre = meta.empresaNombre || EMPRESA.razonSocial
  const empRif = meta.empresaRif || EMPRESA.rif
  const empActividad = meta.empresaActividad || EMPRESA.actividad
  const empDomicilio = meta.empresaDomicilio || 'ESTADO BOLÍVAR · VENEZUELA'

  const columnas = columnasVisibles(columnasClaves, meta)
  const orient =
    meta.orientacion === 'portrait'
      ? 'portrait'
      : meta.orientacion === 'landscape'
        ? 'landscape'
        : columnas.length > 6
          ? 'landscape'
          : 'portrait'

  const esLandscape = orient === 'landscape'
  const doc = new jsPDF({ unit: 'pt', format: 'letter', orientation: orient })
  const PAGE_W = doc.internal.pageSize.getWidth()
  const PAGE_H = doc.internal.pageSize.getHeight()
  const MARGIN = esLandscape ? 32 : 28
  const UW = PAGE_W - MARGIN * 2
  let y = MARGIN

  const MARCA: [number, number, number] = MARCA_RGB
  const VERDE: [number, number, number] = [22, 101, 52]
  const AZUL: [number, number, number] = [2, 132, 199]
  const AMBAR: [number, number, number] = [217, 119, 6]
  const TINTA: [number, number, number] = [30, 41, 59]
  const GRIS_TEXTO: [number, number, number] = [100, 116, 139]
  const GRIS_CLARO: [number, number, number] = [148, 163, 184]
  const BORDE: [number, number, number] = [226, 232, 240]
  const FONDO_SUAVE: [number, number, number] = [250, 247, 245]
  const FONDO_ALT: [number, number, number] = [254, 252, 248]

  const colores = {
    NARANJA: MARCA,
    VERDE,
    AZUL,
    AMBAR,
    TINTA,
    GRIS_TEXTO,
    GRIS_CLARO,
    BORDE,
    FONDO_SUAVE,
    FONDO_ALT,
  }

  const ahoraDate = new Date()
  const meses = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.']
  let h = ahoraDate.getHours()
  const mMin = String(ahoraDate.getMinutes()).padStart(2, '0')
  const ampm = h >= 12 ? 'p. m.' : 'a. m.'
  h = h % 12 || 12
  const fechaHoraEmision = `${ahoraDate.getDate()} ${meses[ahoraDate.getMonth()]} ${ahoraDate.getFullYear()}, ${h}:${mMin} ${ampm}`

  // 1. Membrete institucional
  const cajaLogo = esLandscape ? 42 : 40
  if (logo) doc.addImage(logo, 'PNG', MARGIN, y, cajaLogo, cajaLogo)
  const tx = logo ? MARGIN + cajaLogo + 12 : MARGIN

  doc.setFont('helvetica', 'bold').setFontSize(esLandscape ? 12.5 : 12.0).setTextColor(...TINTA)
  doc.text(pdfSafe(empNombre), tx, y + 11.5)
  doc.setFont('helvetica', 'bold').setFontSize(8.3).setTextColor(...GRIS_TEXTO)
  doc.text(pdfSafe(empActividad.toUpperCase()), tx, y + 22.5)
  doc.setFont('helvetica', 'normal').setFontSize(8.0).setTextColor(...GRIS_TEXTO)
  doc.text(pdfSafe(`RIF: ${empRif}`), tx, y + 32.5)
  doc.setFontSize(7.8).setTextColor(...GRIS_CLARO)
  doc.text(pdfSafe(empDomicilio.toUpperCase()), tx, y + 41.5)

  const boxW = Math.min(255, Math.max(215, UW * 0.38))
  const boxH = 50
  const bx = PAGE_W - MARGIN - boxW
  doc.setFillColor(255, 255, 255).setDrawColor(...BORDE).setLineWidth(0.6).roundedRect(bx, y, boxW, boxH, 3, 3, 'FD')
  const barH = 15
  doc.setFillColor(...MARCA).roundedRect(bx, y, boxW, barH, 3, 3, 'F')
  doc.rect(bx, y + barH - 3, boxW, 3, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(8.3).setTextColor(255, 255, 255)
  doc.text(meta.ambito === 'creditos' ? 'CUENTAS A CRÉDITO (OC / OS)' : 'REPORTE DE COMPRAS', bx + boxW / 2, y + 10.5, { align: 'center' })

  doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(...GRIS_TEXTO)
  doc.text('EMITIDO:', bx + 8, y + 24.0)
  doc.setFont('helvetica', 'normal').setTextColor(...TINTA)
  doc.text(fechaHoraEmision, bx + 55, y + 24.0)

  doc.setFont('helvetica', 'bold').setTextColor(...GRIS_TEXTO)
  doc.text('PERÍODO:', bx + 8, y + 34.0)
  doc.setFont('helvetica', 'normal').setTextColor(...TINTA)
  let perTxt = pdfSafe(`${fmtFecha(meta.desde)} al ${fmtFecha(meta.hasta)}`)
  if (doc.getTextWidth(perTxt) > boxW - 62) {
    while (perTxt.length > 3 && doc.getTextWidth(perTxt + '…') > boxW - 62) perTxt = perTxt.slice(0, -1)
    perTxt += '…'
  }
  doc.text(perTxt, bx + 55, y + 34.0)

  doc.setFont('helvetica', 'bold').setTextColor(...GRIS_TEXTO)
  doc.text('REGISTROS:', bx + 8, y + 44.0)
  doc.setFont('helvetica', 'normal').setTextColor(...TINTA)
  doc.text(
    meta.ambito === 'creditos'
      ? `${resumen.creditosCount} cuentas (OC: ${resumen.creditosOcCount} · OS: ${resumen.creditosOsCount})`
      : `${resumen.totalCompras} compras (${filas.length} en listado)`,
    bx + 55,
    y + 44.0,
  )

  y = Math.max(y + cajaLogo + 8, y + boxH + 10)

  // 2. Cintillo alcance del reporte (autoajuste en vertical)
  const alcFontSize = esLandscape ? 8.0 : 7.4
  doc.setFont('helvetica', 'bold').setFontSize(alcFontSize)
  const alcW = doc.getTextWidth('ALCANCE DEL REPORTE:')
  const descFiltros = meta.subtituloFiltros ? ` · ${meta.subtituloFiltros}` : ''
  const ambitoLabel = meta.ambito === 'creditos' ? 'CUENTAS A CRÉDITO (OC Y OS)' : meta.ambito === 'ordenes' ? 'ÓRDENES DE COMPRA' : 'ÍTEMS'
  const formatoLabel = meta.formato === 'hibrido' ? 'CONSOLIDADO' : meta.formato === 'detallado' ? 'DETALLADO + COTIZACIONES' : meta.formato.toUpperCase()
  const textoAlcance = pdfSafe(
    `Ámbito: ${ambitoLabel} · Agrupación: ${meta.agrupacion.toUpperCase()} · Formato: ${formatoLabel} · Tasa BCV: Bs ${fmtNum(meta.tasaBcv)}/$${descFiltros}`,
  )
  doc.setFont('helvetica', 'normal').setFontSize(alcFontSize)
  const maxAlcW = Math.max(120, UW - (8 + alcW + 5) - 8)
  const lineasAlc = doc.splitTextToSize(textoAlcance, maxAlcW) as string[]
  const alcLineH = esLandscape ? 10 : 9.5
  const stripH = Math.max(19, 8 + lineasAlc.length * alcLineH)

  doc.setFillColor(...FONDO_SUAVE).setDrawColor(...BORDE).setLineWidth(0.5)
  doc.roundedRect(MARGIN, y, UW, stripH, 2.5, 2.5, 'FD')
  doc.setFillColor(...MARCA).roundedRect(MARGIN, y, 3.5, stripH, 2.5, 2.5, 'F')
  doc.rect(MARGIN + 2, y, 1.5, stripH, 'F')

  doc.setFont('helvetica', 'bold').setFontSize(alcFontSize).setTextColor(...MARCA)
  const yTextAlc = lineasAlc.length === 1 ? y + 12.5 : y + 11.5
  doc.text('ALCANCE DEL REPORTE:', MARGIN + 8, yTextAlc)
  doc.setFont('helvetica', 'normal').setFontSize(alcFontSize).setTextColor(...TINTA)
  lineasAlc.forEach((ln, idx) => doc.text(ln, MARGIN + 8 + alcW + 5, yTextAlc + idx * alcLineH))
  y += stripH + 9

  // 3. Tarjetas KPI superiores (2 en DETALLADO + COTIZACIONES; 4 en los demás)
  const cardGap = 6
  const cardH = esLandscape ? 44 : 45
  const ocDetCount = filas.filter((f) => f.tipo_compra !== 'servicio').length
  const svDetCount = filas.filter((f) => f.tipo_compra === 'servicio').length

  const kpis =
    meta.formato === 'detallado'
      ? [
          {
            titulo: svDetCount === 0 ? 'TOTAL DE OC' : ocDetCount === 0 ? 'TOTAL DE SV' : 'TOTAL DE OC / SV',
            valor: `${fmtNum(resumen.totalCompras, 0)}`,
            sub:
              ocDetCount > 0 && svDetCount > 0
                ? `OC: ${ocDetCount} · SV: ${svDetCount}`
                : svDetCount === 0
                  ? 'Órdenes de compra pendientes'
                  : 'Órdenes de servicio pendientes',
            colorTab: MARCA,
          },
          {
            titulo: 'TOTAL EN $',
            valor: fmtUsd(resumen.totalUsd),
            sub: meta.mostrarBs && meta.tasaBcv > 0 ? fmtBs(resumen.totalBs) : 'Monto total en dólares',
            colorTab: VERDE,
          },
        ]
      : meta.ambito === 'creditos'
        ? [
            {
              titulo: 'CUENTAS A CRÉDITO (OC / OS)',
              valor: `${fmtNum(resumen.creditosCount, 0)}`,
              sub: `OC: ${resumen.creditosOcCount} · OS: ${resumen.creditosOsCount}`,
              colorTab: MARCA,
            },
            {
              titulo: 'MONTO ORIGINAL',
              valor: fmtUsd(resumen.creditosTotalUsd),
              sub: fmtBs(resumen.creditosTotalBs),
              colorTab: AZUL,
            },
            {
              titulo: 'TOTAL ABONADO',
              valor: fmtUsd(resumen.creditosAbonadoUsd),
              sub: fmtBs(resumen.creditosAbonadoBs),
              colorTab: VERDE,
            },
            {
              titulo: 'SALDO PENDIENTE',
              valor: fmtUsd(resumen.creditosSaldoUsd),
              sub: fmtBs(resumen.creditosSaldoBs),
              colorTab: [185, 28, 28] as [number, number, number],
            },
          ]
        : [
            {
              titulo: 'TOTAL DE COMPRAS',
              valor: `${fmtNum(resumen.totalCompras, 0)}`,
              sub: `${fmtUsd(resumen.totalUsd)} · ${fmtBs(resumen.totalBs)}`,
              colorTab: MARCA,
            },
            {
              titulo: 'COMPRAS FINALIZADAS',
              valor: `${fmtNum(resumen.finalizadasCount, 0)}`,
              sub: `${fmtUsd(resumen.finalizadasUsd)} · ${fmtBs(resumen.finalizadasBs)}`,
              colorTab: VERDE,
            },
            {
              titulo: 'COMPRAS PENDIENTES',
              valor: `${fmtNum(resumen.pendientesCount, 0)}`,
              sub: `${fmtUsd(resumen.pendientesUsd)} · ${fmtBs(resumen.pendientesBs)}`,
              colorTab: AMBAR,
            },
            {
              titulo: 'TOTAL PAGADO / ABONADO',
              valor: fmtUsd(resumen.pagadoUsd),
              sub: `${fmtBs(resumen.pagadoBs)}${resumen.deptoQueMasGasto ? ` · Mayor: ${resumen.deptoQueMasGasto}` : ''}`,
              colorTab: AZUL,
            },
          ]

  const cardW = (UW - cardGap * Math.max(0, kpis.length - 1)) / Math.max(1, kpis.length)
  kpis.forEach((kpi, idx) => {
    const kx = MARGIN + idx * (cardW + cardGap)
    doc.setFillColor(255, 255, 255).setDrawColor(...BORDE).setLineWidth(0.6).roundedRect(kx, y, cardW, cardH, 2.5, 2.5, 'FD')
    doc.setFillColor(...kpi.colorTab).roundedRect(kx, y, cardW, 2.5, 1, 1, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(7.1).setTextColor(...GRIS_TEXTO)
    doc.text(pdfSafe(kpi.titulo), kx + 6, y + 10.5)
    doc.setFont('helvetica', 'bold').setFontSize(esLandscape ? 12.0 : 11.0).setTextColor(...TINTA)
    doc.text(pdfSafe(kpi.valor), kx + 6, y + (esLandscape ? 23.0 : 22.5))
    doc.setFont('helvetica', 'normal').setFontSize(esLandscape ? 6.7 : 6.2).setTextColor(...GRIS_CLARO)
    let subTxt = pdfSafe(kpi.sub)
    if (doc.getTextWidth(subTxt) > cardW - 12) {
      while (subTxt.length > 3 && doc.getTextWidth(subTxt + '…') > cardW - 12) subTxt = subTxt.slice(0, -1)
      subTxt += '…'
    }
    doc.text(subTxt, kx + 6, y + (esLandscape ? 33.5 : 33.0))
  })
  y += cardH + 13

  let seccionNum = 1

  // 4. Analítica (Resumen y Consolidado)
  if (incluyeResumen(meta) && meta.ambito !== 'creditos') {
    const resBloque = bloqueResumenPdf(doc, autoTable, resumen, MARGIN, UW, PAGE_H, y, esLandscape, colores, seccionNum)
    y = resBloque.y
    seccionNum = resBloque.siguienteSeccion
  }

  // 4b. Cuentas a crédito OC y OS
  const cuentasCreditoPdf = meta.incluirCreditos !== false && meta.formato !== 'detallado' ? (resumen.cuentasCredito ?? []) : []
  if (cuentasCreditoPdf.length > 0) {
    if (y + 65 > PAGE_H - MARGIN) {
      doc.addPage()
      y = MARGIN
    }
    const ROJO_CRED: [number, number, number] = [185, 28, 28]
    const partesSaldo: string[] = []
    if (meta.mostrarUsd) partesSaldo.push(fmtUsd(resumen.creditosSaldoUsd))
    if (meta.mostrarBs) partesSaldo.push(fmtBs(resumen.creditosSaldoBs))

    y = dibujarHeaderSeccion(
      doc,
      `${seccionNum++}. Cuentas a Crédito desde Compras · OC y OS (${cuentasCreditoPdf.length} cuentas)`,
      `OC: ${resumen.creditosOcCount} · OS: ${resumen.creditosOsCount} · Se saldan por abonos · Saldo pendiente: ${partesSaldo.join(' · ')}`,
      MARGIN,
      y,
      ROJO_CRED,
      TINTA,
      GRIS_TEXTO,
    )

    const headCred: string[] = ['#', 'Tipo', 'Código', 'Fecha', 'Departamento', 'Proveedor']
    if (meta.mostrarUsd) headCred.push('Total ($)', 'Abonado ($)', 'Saldo ($)')
    else if (meta.mostrarBs) headCred.push('Total (Bs)', 'Abonado (Bs)')
    if (meta.mostrarBs) headCred.push('Saldo (Bs)')

    const bodyCred = cuentasCreditoPdf.map((c, idx) => {
      const row: string[] = [String(idx + 1), c.tipo, pdfSafe(c.codigo), fmtFecha(c.fecha), pdfSafe(c.departamento), pdfSafe(c.proveedor)]
      if (meta.mostrarUsd) row.push(fmtUsd(c.total_usd), fmtUsd(c.abonado_usd), fmtUsd(c.saldo_usd))
      else if (meta.mostrarBs) row.push(fmtBs(c.total_bs), fmtBs(c.abonado_bs))
      if (meta.mostrarBs) row.push(fmtBs(c.saldo_bs))
      return row
    })

    const footCred: Array<string | { content: string; colSpan?: number; styles?: Record<string, unknown> }> = [
      { content: `TOTAL CUENTAS A CRÉDITO (OC: ${resumen.creditosOcCount} · OS: ${resumen.creditosOsCount})`, colSpan: 6, styles: { halign: 'left', fontStyle: 'bold' } },
    ]
    if (meta.mostrarUsd) {
      footCred.push(
        { content: fmtUsd(resumen.creditosTotalUsd), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: fmtUsd(resumen.creditosAbonadoUsd), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: fmtUsd(resumen.creditosSaldoUsd), styles: { halign: 'right', fontStyle: 'bold' } },
      )
    } else if (meta.mostrarBs) {
      footCred.push(
        { content: fmtBs(resumen.creditosTotalBs), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: fmtBs(resumen.creditosAbonadoBs), styles: { halign: 'right', fontStyle: 'bold' } },
      )
    }
    if (meta.mostrarBs) {
      footCred.push({ content: fmtBs(resumen.creditosSaldoBs), styles: { halign: 'right', fontStyle: 'bold' } })
    }

    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN, bottom: 24 },
      head: [headCred],
      body: bodyCred,
      foot: [footCred as unknown as string[]],
      theme: 'grid',
      styles: { fontSize: esLandscape ? 8.1 : 7.3, cellPadding: { top: 2.2, bottom: 2.8, left: 2.5, right: 2.5 }, lineColor: BORDE, lineWidth: 0.3, textColor: TINTA, overflow: 'linebreak', valign: 'middle' },
      headStyles: { fillColor: ROJO_CRED, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
      footStyles: { fillColor: [254, 226, 226], textColor: [153, 27, 27], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [254, 242, 242] },
    })
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 14
  } else if (meta.ambito === 'creditos' && meta.formato !== 'detallado') {
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...VERDE)
    doc.text('✓ No hay órdenes de compra (OC) ni órdenes de servicio (OS) con cuenta a crédito abierta.', MARGIN + 4, y + 10)
    y += 24
  }

  // 5. Consolidado: Pendientes + Trazabilidad integral
  if (incluyeDetalle(meta) && meta.formato !== 'detallado' && meta.ambito !== 'creditos') {
    if (y + 60 > PAGE_H - MARGIN) {
      doc.addPage()
      y = MARGIN
    }
    const comprasPendientes = filas.filter((f) => f.clase_estado === 'pendiente')
    y = dibujarHeaderSeccion(
      doc,
      `${seccionNum++}. Listado de Compras Pendientes (${comprasPendientes.length} órdenes)`,
      `Órdenes y servicios pendientes · Total pendiente: ${fmtUsd(resumen.pendientesUsd)} · ${fmtBs(resumen.pendientesBs)}`,
      MARGIN,
      y,
      MARCA,
      TINTA,
      GRIS_TEXTO,
    )

    if (comprasPendientes.length > 0) {
      const headPend = ['#', 'Código', 'Fecha', 'Departamento', 'Proveedor', 'Analista', 'Estado', 'Monto ($)', 'Monto (Bs)']
      const bodyPend = comprasPendientes.map((p, idx) => [
        String(idx + 1),
        pdfSafe(p.codigo),
        fmtFecha(p.fecha),
        pdfSafe(p.departamento),
        pdfSafe(p.proveedor),
        pdfSafe(p.analista || '—'),
        pdfSafe(p.estado_rotulo || p.estado),
        fmtUsd(p.monto_usd),
        fmtBs(p.monto_bs),
      ])
      const totPendUsd = comprasPendientes.reduce((acc, p) => acc + (p.monto_usd || 0), 0)
      const totPendBs = comprasPendientes.reduce((acc, p) => acc + (p.monto_bs || 0), 0)
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN, right: MARGIN, bottom: 24 },
        head: [headPend],
        body: bodyPend,
        foot: [[
          { content: 'TOTAL PENDIENTES', colSpan: 5, styles: { halign: 'left', fontStyle: 'bold' } },
          { content: `${comprasPendientes.length} compras`, styles: { halign: 'center', fontStyle: 'bold' } },
          '',
          { content: fmtUsd(totPendUsd), styles: { halign: 'right', fontStyle: 'bold' } },
          { content: fmtBs(totPendBs), styles: { halign: 'right', fontStyle: 'bold' } },
        ] as unknown as string[]],
        theme: 'grid',
        styles: { fontSize: esLandscape ? 8.1 : 7.3, cellPadding: 2.5, lineColor: BORDE, lineWidth: 0.3, textColor: TINTA, overflow: 'linebreak', valign: 'middle' },
        headStyles: { fillColor: MARCA, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
        footStyles: { fillColor: [241, 245, 249], textColor: TINTA, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: FONDO_ALT },
      })
      y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 14
    } else {
      doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...VERDE)
      doc.text(pdfSafe(`✓ No se registran compras pendientes en el período. (${resumen.totalCompras} compras registradas)`), MARGIN + 4, y + 6)
      y += 20
    }

    if (!esLandscape) {
      doc.addPage('letter', 'landscape')
      y = 32
    } else if (y + 80 > PAGE_H - MARGIN) {
      doc.addPage()
      y = MARGIN
    }
    const mLand = 32
    y = dibujarHeaderSeccion(
      doc,
      `${seccionNum++}. Trazabilidad Consolidada de Todas las Compras (Ítems y Notas)`,
      `Auditoría exhaustiva de compras del período · Total registros: ${filas.length}`,
      mLand,
      y,
      MARCA,
      TINTA,
      GRIS_TEXTO,
    )

    const headAll = ['#', 'Código', 'Fecha', 'Departamento', 'Proveedor', 'Analista', 'Estado', 'Ítems Comprados', 'Nota / Observación', 'Monto ($)', 'Monto (Bs)']
    const bodyAll = filas.map((p, idx) => {
      let itemsTxt = '—'
      if (p.items_lista && p.items_lista.length > 0) {
        itemsTxt = p.items_lista
          .map((it) => {
            const cant = it.cantidad > 0 ? `${fmtNum(it.cantidad, it.cantidad % 1 === 0 ? 0 : 2)} ${it.unidad || 'u.'}` : ''
            const pUnit = it.precio_unitario && it.precio_unitario > 0 ? ` (${fmtUsd(it.precio_unitario)})` : ''
            return `• ${cant ? `${cant} ` : ''}${it.nombre}${pUnit}`
          })
          .join('\n')
      } else if (p.nombre_item) {
        itemsTxt = `• ${p.cantidad ? `${p.cantidad} u. ` : ''}${p.nombre_item}`
      }
      return [
        String(idx + 1),
        pdfSafe(p.codigo),
        fmtFecha(p.fecha),
        pdfSafe(p.departamento),
        pdfSafe(p.proveedor),
        pdfSafe(p.analista || '—'),
        pdfSafe(p.estado_rotulo || p.estado),
        pdfSafe(itemsTxt),
        pdfSafe(p.notas || '—'),
        fmtUsd(p.monto_usd),
        fmtBs(p.monto_bs),
      ]
    })
    const totGenUsd = filas.reduce((acc, f) => acc + (f.monto_usd || 0), 0)
    const totGenBs = filas.reduce((acc, f) => acc + (f.monto_bs || 0), 0)
    autoTable(doc, {
      startY: y,
      margin: { left: mLand, right: mLand, bottom: 24 },
      head: [headAll],
      body: bodyAll,
      foot: [[
        { content: 'TOTAL GENERAL DE COMPRAS', colSpan: 5, styles: { halign: 'left', fontStyle: 'bold' } },
        { content: `${filas.length} compras`, styles: { halign: 'center', fontStyle: 'bold' } },
        '',
        '',
        '',
        { content: fmtUsd(totGenUsd), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: fmtBs(totGenBs), styles: { halign: 'right', fontStyle: 'bold' } },
      ] as unknown as string[]],
      theme: 'grid',
      styles: { fontSize: 7.6, cellPadding: 2.2, lineColor: BORDE, lineWidth: 0.3, textColor: TINTA, overflow: 'linebreak', valign: 'middle' },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
      footStyles: { fillColor: [241, 245, 249], textColor: TINTA, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: FONDO_ALT },
    })
  }

  // 6. Fichas estilo WhatsApp + cotizaciones (DETALLADO + COTIZACIONES)
  if (meta.formato === 'detallado') {
    agregarFichasComprasPdf(
      doc,
      autoTable,
      fichas,
      MARGIN,
      { nombre: empNombre, rif: empRif },
      { NARANJA: MARCA, VERDE, TINTA, BORDE },
      logo ? { ancho: 34, dibujar: (lx, ly) => doc.addImage(logo, 'PNG', lx, ly, 34, 34) } : undefined,
      y,
    )
  }

  // 7. Pie de página multipágina
  const numPaginas = doc.getNumberOfPages()
  for (let i = 1; i <= numPaginas; i++) {
    doc.setPage(i)
    const pW = doc.internal.pageSize.getWidth()
    const pH = doc.internal.pageSize.getHeight()
    const isLand = pW > pH
    const m = isLand ? 32 : 28
    doc.setDrawColor(...BORDE).setLineWidth(0.4).line(m, pH - (isLand ? 20 : 18), pW - m, pH - (isLand ? 20 : 18))
    doc.setFont('helvetica', 'normal').setFontSize(isLand ? 8.0 : 7.5).setTextColor(...GRIS_TEXTO)
    doc.text(pdfSafe(`Documento generado por el sistema · Reporte de Compras · ${empNombre} · RIF ${empRif}`), m, pH - (isLand ? 10 : 9))
    doc.text(`Página ${i} de ${numPaginas}`, pW - m, pH - (isLand ? 10 : 9), { align: 'right' })
  }

  return doc
}

function bloqueResumenPdf(
  doc: jsPDF,
  autoTable: typeof import('jspdf-autotable').default,
  r: ResumenReporteCompras,
  M: number,
  UW: number,
  PAGE_H: number,
  y0: number,
  esLandscape: boolean,
  colores: {
    NARANJA: [number, number, number]
    VERDE: [number, number, number]
    AZUL: [number, number, number]
    AMBAR: [number, number, number]
    TINTA: [number, number, number]
    GRIS_TEXTO: [number, number, number]
    GRIS_CLARO: [number, number, number]
    BORDE: [number, number, number]
    FONDO_ALT: [number, number, number]
    FONDO_SUAVE: [number, number, number]
  },
  seccionInicial = 1,
): { y: number; siguienteSeccion: number } {
  let y = y0
  let seccionNum = seccionInicial

  const topDeptos = r.rankingDeptoGasto.slice(0, 6)
  if (topDeptos.length > 0) {
    if (y + 55 > PAGE_H - M) {
      doc.addPage()
      y = M
    }
    y = dibujarHeaderSeccion(
      doc,
      'DISTRIBUCIÓN PUNTUAL POR DEPARTAMENTO · TOP GASTO',
      'Unidades solicitantes con mayor volumen presupuestario en el período',
      M,
      y,
      colores.NARANJA,
      colores.TINTA,
      colores.GRIS_TEXTO,
    )

    const colsFichas = esLandscape ? (topDeptos.length <= 3 ? topDeptos.length : 3) : topDeptos.length <= 2 ? topDeptos.length : 2
    const cardGap = 6
    const cardW = (UW - (colsFichas - 1) * cardGap) / colsFichas
    const cardH = esLandscape ? 44 : 45

    topDeptos.forEach((d, idx) => {
      const col = idx % colsFichas
      const row = Math.floor(idx / colsFichas)
      const cardX = M + col * (cardW + cardGap)
      const cardY = y + row * (cardH + cardGap)

      doc.setFillColor(255, 255, 255).setDrawColor(...colores.BORDE).setLineWidth(0.6).roundedRect(cardX, cardY, cardW, cardH, 2.5, 2.5, 'FD')
      doc.setFillColor(...colores.NARANJA).rect(cardX, cardY, 2.5, cardH, 'F')

      doc.setFont('helvetica', 'bold').setFontSize(esLandscape ? 8.3 : 7.8).setTextColor(15, 23, 42)
      const maxLen = esLandscape ? 22 : 18
      const nombreTruncado = d.departamento.length > maxLen ? d.departamento.slice(0, maxLen - 2) + '…' : d.departamento
      doc.text(pdfSafe(nombreTruncado.toUpperCase()), cardX + 7, cardY + 10.0)

      doc.setFont('helvetica', 'bold').setFontSize(6.9).setTextColor(...colores.GRIS_TEXTO)
      doc.text(`${d.pct.toFixed(1)}%`, cardX + cardW - 6, cardY + 10.0, { align: 'right' })

      doc.setFont('helvetica', 'bold').setFontSize(esLandscape ? 12.0 : 11.5).setTextColor(...colores.NARANJA)
      doc.text(fmtUsd(d.usd), cardX + 7, cardY + (esLandscape ? 23.0 : 22.5))

      doc.setFont('helvetica', 'bold').setFontSize(esLandscape ? 8.0 : 7.4).setTextColor(...colores.VERDE)
      doc.text(fmtBs(d.bs), cardX + cardW - 6, cardY + (esLandscape ? 22.5 : 22.0), { align: 'right' })

      doc.setFont('helvetica', 'normal').setFontSize(esLandscape ? 6.7 : 6.2).setTextColor(...colores.GRIS_TEXTO)
      doc.text('Gasto operativo consolidado', cardX + 7, cardY + (esLandscape ? 33.5 : 33.0))
      doc.text(`Participación: ${d.pct.toFixed(1)}%`, cardX + cardW - 6, cardY + (esLandscape ? 33.5 : 33.0), { align: 'right' })

      const barY = cardY + cardH - 3
      const barMaxW = cardW - 14
      doc.setFillColor(241, 245, 249).rect(cardX + 7, barY, barMaxW, 1.8, 'F')
      const barFillW = Math.max(1, Math.min(barMaxW, (d.pct / 100) * barMaxW))
      doc.setFillColor(...colores.NARANJA).rect(cardX + 7, barY, barFillW, 1.8, 'F')
    })

    y += Math.ceil(topDeptos.length / colsFichas) * (cardH + cardGap) + 12
  }

  if (y + 60 > PAGE_H - M) {
    doc.addPage()
    y = M
  }
  y = dibujarHeaderSeccion(
    doc,
    `${seccionNum++}. Ranking de Departamentos por Gasto y Cotizaciones Movidas`,
    'Distribución presupuestaria y actividad operativa por unidad solicitante',
    M,
    y,
    colores.NARANJA,
    colores.TINTA,
    colores.GRIS_TEXTO,
  )

  const cotizMap = new Map<string, number>()
  let totCotizaciones = 0
  for (const c of r.rankingDeptoCotizaciones) {
    cotizMap.set(c.departamento, c.cotizaciones)
    totCotizaciones += c.cotizaciones
  }

  const deptosUnificados: Array<{ departamento: string; cotizaciones: number; usd: number; bs: number; pct: number }> = []
  const deptosProcesados = new Set<string>()
  for (const d of r.rankingDeptoGasto) {
    deptosProcesados.add(d.departamento)
    deptosUnificados.push({ departamento: d.departamento, cotizaciones: cotizMap.get(d.departamento) || 0, usd: d.usd, bs: d.bs, pct: d.pct })
  }
  for (const c of r.rankingDeptoCotizaciones) {
    if (!deptosProcesados.has(c.departamento)) {
      deptosProcesados.add(c.departamento)
      deptosUnificados.push({ departamento: c.departamento, cotizaciones: c.cotizaciones, usd: 0, bs: 0, pct: 0 })
    }
  }

  const totDeptoUsd = r.rankingDeptoGasto.reduce((acc, d) => acc + (d.usd || 0), 0)
  const totDeptoBs = r.rankingDeptoGasto.reduce((acc, d) => acc + (d.bs || 0), 0)
  const bodyRanking = deptosUnificados.map((d, idx) => [
    String(idx + 1),
    pdfSafe(d.departamento),
    d.cotizaciones > 0 ? `${fmtNum(d.cotizaciones, 0)} cotiz.` : '0 cotiz.',
    fmtUsd(d.usd),
    fmtBs(d.bs),
    `${d.pct.toFixed(1)} %`,
  ])
  if (!bodyRanking.length) bodyRanking.push(['—', 'Sin datos en el rango seleccionado', '—', '—', '—', '—'])

  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M, bottom: 24 },
    head: [['#', 'Departamento', 'Cotizaciones', 'Total USD ($)', 'Total Bs (BCV)', '% del Gasto']],
    body: bodyRanking,
    foot: deptosUnificados.length
      ? [[
          { content: 'TOTAL DEPARTAMENTOS', colSpan: 2, styles: { halign: 'left', fontStyle: 'bold' } },
          `${fmtNum(totCotizaciones, 0)} cotizaciones`,
          fmtUsd(totDeptoUsd),
          fmtBs(totDeptoBs),
          '100.0 %',
        ] as unknown as string[]]
      : undefined,
    theme: 'grid',
    styles: { fontSize: esLandscape ? 8.1 : 7.4, cellPadding: 2.5, lineColor: colores.BORDE, lineWidth: 0.3, textColor: colores.TINTA, valign: 'middle' },
    headStyles: { fillColor: colores.NARANJA, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [241, 245, 249], textColor: colores.TINTA, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: colores.FONDO_ALT },
  })
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 12

  if (r.comprasDirectasPorCategoriaGasto.length > 0) {
    if (y + 55 > PAGE_H - M) {
      doc.addPage()
      y = M
    }
    y = dibujarHeaderSeccion(
      doc,
      `${seccionNum++}. Compras Directas por Destino / Categoría`,
      `Total compras directas: ${fmtUsd(r.totalDirectasUsd)} · ${fmtBs(r.totalDirectasBs)}`,
      M,
      y,
      colores.NARANJA,
      colores.TINTA,
      colores.GRIS_TEXTO,
    )
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M, bottom: 24 },
      head: [['#', 'Destino / Categoría', 'Total USD ($)', 'Total Bs (BCV)']],
      body: r.comprasDirectasPorCategoriaGasto.map((c, idx) => [String(idx + 1), pdfSafe(c.categoria), fmtUsd(c.usd), fmtBs(c.bs)]),
      theme: 'grid',
      styles: { fontSize: esLandscape ? 8.1 : 7.4, cellPadding: 2.5, lineColor: colores.BORDE, lineWidth: 0.3, textColor: colores.TINTA },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
      alternateRowStyles: { fillColor: colores.FONDO_ALT },
    })
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 12
  }

  if (r.topCategorias.length > 0 || r.topItems.length > 0) {
    if (y + 65 > PAGE_H - M) {
      doc.addPage()
      y = M
    }
    y = dibujarHeaderSeccion(
      doc,
      `${seccionNum++}. Categorías de Inventario y Top Ítems Adquiridos`,
      'Desglose por volumen de compra en catálogo e ítems recurrentes',
      M,
      y,
      colores.NARANJA,
      colores.TINTA,
      colores.GRIS_TEXTO,
    )
    if (r.topCategorias.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M, bottom: 24 },
        head: [['#', 'Categoría de Inventario', 'Total Invertido USD ($)']],
        body: r.topCategorias.map((t, idx) => [String(idx + 1), pdfSafe(t.nombre), fmtUsd(t.usd)]),
        theme: 'grid',
        styles: { fontSize: esLandscape ? 8.1 : 7.4, cellPadding: 2.5, lineColor: colores.BORDE, lineWidth: 0.3, textColor: colores.TINTA },
        headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
        alternateRowStyles: { fillColor: colores.FONDO_ALT },
      })
      y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 12
    }
    if (r.topItems.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: M, right: M, bottom: 24 },
        head: [['#', 'Top Ítems Registrados', 'Cantidad', 'Total Invertido USD ($)']],
        body: r.topItems.map((t, idx) => [String(idx + 1), pdfSafe(t.nombre), t.cantidad != null ? `${fmtNum(t.cantidad, t.cantidad % 1 === 0 ? 0 : 2)} u.` : '—', fmtUsd(t.usd)]),
        theme: 'grid',
        styles: { fontSize: esLandscape ? 8.1 : 7.4, cellPadding: 2.5, lineColor: colores.BORDE, lineWidth: 0.3, textColor: colores.TINTA },
        headStyles: { fillColor: [71, 85, 105], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
        alternateRowStyles: { fillColor: colores.FONDO_ALT },
      })
      y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 14
    }
  }

  return { y, siguienteSeccion: seccionNum }
}

export async function descargarComprasPdf(
  filas: readonly FilaReporteCompras[],
  resumen: ResumenReporteCompras,
  columnasClaves: readonly string[],
  meta: MetadatosExportacionCompras,
): Promise<void> {
  const fichas =
    meta.formato === 'detallado'
      ? await cargarFichasCompras(
          filas.map((f) => f.id),
          meta.incluirCreditos !== false ? resumen.cuentasCredito ?? [] : [],
          { tasaBcv: meta.tasaBcv },
        )
      : []
  const doc = await construirComprasPdf(filas, resumen, columnasClaves, meta, fichas)
  previewPdf(doc, `compras-${meta.ambito}-${hoyStr()}.pdf`)
}

/* ============================================================
   3. CSV
   ============================================================ */
export function construirComprasCsv(
  filas: readonly FilaReporteCompras[],
  columnasClaves: readonly string[],
  meta: MetadatosExportacionCompras,
): string {
  const columnas = columnasVisibles(columnasClaves, meta)
  const escapar = (val: unknown) => {
    let s = String(val ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return s.includes(';') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s
  }

  const lineas: string[] = []
  lineas.push(columnas.map((c) => escapar(c.etiqueta)).join(';'))
  for (const f of filas) {
    const vals = columnas.map((c) => {
      if (c.formato === 'moneda' || c.formato === 'numero' || c.formato === 'porcentaje') {
        const n = numeroDeColumna(f, c.clave)
        return n == null ? '' : String(n).replace('.', ',')
      }
      const raw = rawDeColumna(f, c.clave)
      if (raw == null) return ''
      return escapar(c.clave === 'fecha' ? fmtFecha(String(raw)) : raw)
    })
    lineas.push(vals.join(';'))
  }
  return '\uFEFF' + lineas.join('\r\n')
}

export function descargarComprasCsv(
  filas: readonly FilaReporteCompras[],
  columnasClaves: readonly string[],
  meta: MetadatosExportacionCompras,
): void {
  const csv = construirComprasCsv(filas, columnasClaves, meta)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `compras-${meta.ambito}-${hoyStr()}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
