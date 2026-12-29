import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import {
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  encajar,
  fechaLarga,
  type EmpresaPapel,
} from '@/lib/ficha/papel'
import {
  AZUL_INV,
  FONDO_TOTAL,
  FONDO_ZEBRA,
  NARANJA_INV,
  VERDE_INV,
  bandaResumenCompacto,
  cabeceraEjecutivaInventario,
  encabezadoSeccionInventario,
  filaTarjetasKpi,
  geometriaDe,
  pieEjecutivoInventario,
  resumenUnidadesTexto,
  tituloBloqueInventario,
  type TarjetaKpiInventario,
} from '@/lib/ficha/inventarioPdfEjecutivo'

/*
  LOS PAPELES EJECUTIVOS DE LA PANTALLA PRINCIPAL DE INVENTARIO

  Todos comparten la plantilla ejecutiva unificada (`inventarioPdfEjecutivo.ts`)
  sobre jsPDF + jspdf-autotable:
  - Trazabilidad de producto (`armarTrazabilidadPdf`)
  - Resumen de inventario por período (`armarResumenInventarioPdf`)
  - Inventario general exportado (`armarInventarioExportadoPdf`)
  - Reporte dinámico general de inventario y movimientos (`armarReporteDinamicoInventarioPdf`)
*/

type Doc = import('jspdf').jsPDF

const decimal2 = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dinero = (v: number | null | undefined) => (v == null ? '—' : `$ ${decimal2.format(v)}`)
const cantidad = (v: number) =>
  Number.isInteger(v) ? v.toLocaleString('es-VE') : v.toLocaleString('es-VE', { maximumFractionDigits: 2 })
const sufijo = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const lastY = (doc: Doc, fallback: number) =>
  (doc as Doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? fallback

/* ──────────────────────────────────────── trazabilidad */

export interface StockDeTrazabilidad {
  almacen: string
  dueno: string | null
  stock: number
  costo: number | null
  valor: number | null
}

export interface MovimientoDeTrazabilidad {
  fecha: string
  tipo: string
  almacen: string
  delta: number
  saldo: number
  costo: number | null
  pmp: number | null
  referencia: string
  detalle: string
}

export async function armarTrazabilidadPdf(d: {
  empresa: EmpresaPapel
  sku: string
  nombre: string
  categoria: string
  unidad: string
  minimo: number
  stock: StockDeTrazabilidad[]
  movimientos: MovimientoDeTrazabilidad[]
  /** Cuando el kardex vino recortado o filtrado, lo que no está. */
  nota?: string | null
  emitidoPor: string
  momento: Date
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const geo = geometriaDe(false)
  const conValor = d.stock.some((s) => s.valor !== null) || d.movimientos.some((m) => m.costo !== null)

  const total = d.stock.reduce((s, r) => s + r.stock, 0)
  const valor = d.stock.reduce((s, r) => s + (r.valor ?? 0), 0)

  let y = cabeceraEjecutivaInventario(doc, logo, {
    empresa: d.empresa,
    etiquetaTarjeta: 'TRAZABILIDAD / KARDEX',
    filasTarjeta: [
      { etiqueta: 'SKU', valor: d.sku, destacado: true },
      { etiqueta: 'GENERADO', valor: fechaLarga(d.momento), sep: 'solid' },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
    ],
    geo,
  })

  y = tituloBloqueInventario(doc, y, geo, {
    titulo: d.nombre,
    badge: d.categoria,
    subtitulo: `Código: ${d.sku} · Unidad de medida: ${d.unidad} · Mínimo: ${d.minimo > 0 ? `${cantidad(d.minimo)} ${d.unidad}` : 'Sin mínimo definido'}`,
  })

  const tarjetas: TarjetaKpiInventario[] = [
    {
      color: MARCA,
      etiqueta: 'Stock total',
      valor: `${cantidad(total)} ${d.unidad}`,
      sub: `${d.stock.length} ${d.stock.length === 1 ? 'almacén' : 'almacenes'}`,
    },
    {
      color: NARANJA_INV,
      etiqueta: 'Movimientos',
      valor: d.movimientos.length.toLocaleString('es-VE'),
      sub: 'Registros en kardex',
    },
    conValor
      ? {
          color: VERDE_INV,
          etiqueta: 'Valor en inventario',
          valor: dinero(valor),
          sub: 'Valoración consolidada',
        }
      : {
          color: AZUL_INV,
          etiqueta: 'Control de stock',
          valor: 'Solo cantidades',
          sub: 'Sin valoración económica',
        },
  ]
  y = filaTarjetasKpi(doc, y, geo, tarjetas)

  y = encabezadoSeccionInventario(doc, y, geo, 'Stock por almacén', `${cantidad(total)} ${d.unidad}`)
  autoTable(doc, {
    startY: y,
    margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
    head: [conValor ? ['ALMACÉN', 'DUEÑO', 'STOCK', 'COSTO PROM.', 'VALOR'] : ['ALMACÉN', 'DUEÑO', 'STOCK']],
    body: d.stock.map((s) => [
      s.almacen,
      s.dueno ?? '—',
      `${cantidad(s.stock)} ${d.unidad}`,
      ...(conValor ? [dinero(s.costo), dinero(s.valor)] : []),
    ]),
    foot: conValor ? [['TOTAL', '', `${cantidad(total)} ${d.unidad}`, '', dinero(valor)]] : undefined,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: { top: 1.8, right: 2, bottom: 1.8, left: 2 },
      textColor: TINTA,
      lineColor: HAIRLINE,
      lineWidth: 0.2,
    },
    headStyles: { fillColor: MARCA, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 7.2 },
    alternateRowStyles: { fillColor: FONDO_ZEBRA },
    footStyles: { fillColor: FONDO_TOTAL, textColor: MARCA, fontStyle: 'bold', fontSize: 7.5 },
    columnStyles: conValor
      ? {
          0: { cellWidth: 60, fontStyle: 'bold' },
          1: { cellWidth: 38, textColor: GRIS },
          2: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
          3: { cellWidth: 26, halign: 'right' },
          4: { cellWidth: 30, halign: 'right', fontStyle: 'bold', textColor: MARCA },
        }
      : {
          0: { cellWidth: 88, fontStyle: 'bold' },
          1: { cellWidth: 54, textColor: GRIS },
          2: { cellWidth: 40, halign: 'right', fontStyle: 'bold', textColor: MARCA },
        },
    didParseCell: (data) => {
      if ((data.section === 'head' || data.section === 'foot') && data.column.index >= 2) {
        data.cell.styles.halign = 'right'
      }
    },
  })
  y = lastY(doc, y) + 6

  if (y > geo.altoHoja - 44) {
    doc.addPage()
    y = 16
  }
  y = encabezadoSeccionInventario(doc, y, geo, `Movimientos (${d.movimientos.length})`)
  autoTable(doc, {
    startY: y,
    margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
    head: [
      conValor
        ? ['FECHA', 'TIPO', 'ALMACÉN', 'Δ', 'SALDO', 'COSTO', 'PMP', 'REF.', 'DETALLE']
        : ['FECHA', 'TIPO', 'ALMACÉN', 'Δ', 'SALDO', 'REF.', 'DETALLE'],
    ],
    body: d.movimientos.map((m) => [
      m.fecha,
      m.tipo,
      m.almacen,
      `${m.delta > 0 ? '+' : m.delta < 0 ? '−' : ''}${cantidad(Math.abs(m.delta))}`,
      cantidad(m.saldo),
      ...(conValor ? [dinero(m.costo), dinero(m.pmp)] : []),
      m.referencia,
      m.detalle,
    ]),
    showHead: 'everyPage',
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.9,
      cellPadding: { top: 1.6, right: 1.6, bottom: 1.6, left: 1.6 },
      textColor: TINTA,
      lineColor: HAIRLINE,
      lineWidth: 0.2,
    },
    headStyles: { fillColor: ROTULO, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 6.8 },
    alternateRowStyles: { fillColor: FONDO_ZEBRA },
    columnStyles: conValor
      ? {
          0: { cellWidth: 16 },
          1: { cellWidth: 23, fontStyle: 'bold' },
          2: { cellWidth: 24 },
          3: { cellWidth: 13, halign: 'right', fontStyle: 'bold' },
          4: { cellWidth: 15, halign: 'right' },
          5: { cellWidth: 16, halign: 'right' },
          6: { cellWidth: 16, halign: 'right' },
          7: { cellWidth: 21 },
          8: { cellWidth: 38, textColor: GRIS },
        }
      : {
          0: { cellWidth: 18 },
          1: { cellWidth: 28, fontStyle: 'bold' },
          2: { cellWidth: 28 },
          3: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
          4: { cellWidth: 17, halign: 'right' },
          5: { cellWidth: 24 },
          6: { cellWidth: 51, textColor: GRIS },
        },
    didParseCell: (data) => {
      if (data.section === 'head') {
        const rightCols = conValor ? [3, 4, 5, 6] : [3, 4]
        if (rightCols.includes(data.column.index)) data.cell.styles.halign = 'right'
      }
    },
  })
  y = lastY(doc, y) + 4

  const notaTexto =
    d.nota ??
    'El saldo refleja la existencia restante en ese almacén tras cada movimiento. Las correcciones de costo salen y reingresan la misma cantidad sin alterar el stock.'
  if (y + 10 > geo.altoHoja - 16) {
    doc.addPage()
    y = 16
  }
  doc.setFont('helvetica', 'italic').setFontSize(7.1).setTextColor(GRIS)
  doc.text(doc.splitTextToSize(notaTexto, geo.anchoUtil) as string[], geo.margen, y + 2, { lineHeightFactor: 1.3 })

  pieEjecutivoInventario(doc, geo, {
    empresa: d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: `Trazabilidad · ${d.sku}`,
    emitidoPor: d.emitidoPor,
    momento: d.momento,
  })
  doc.setProperties({ title: `Trazabilidad — ${d.sku} ${d.nombre}` })
  return { blob: doc.output('blob'), nombre: `trazabilidad-${sufijo(d.sku)}.pdf` }
}

/* ──────────────────────────────────────── resumen */

export interface GrupoDelResumen {
  titulo: string
  filas: { fecha: string; sku: string; producto: string; cantidad: string; almacen: string; destino: string; valor: number | null }[]
  valor: number | null
}

export async function armarResumenInventarioPdf(d: {
  empresa: EmpresaPapel
  desde: string
  hasta: string
  valorTotal: number | null
  almacenes: { nombre: string; productos: number; unidades: number; valor: number | null }[]
  grupos: GrupoDelResumen[]
  emitidoPor: string
  momento: Date
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const geo = geometriaDe(false)
  const conValor = d.valorTotal !== null

  const totalProductos = d.almacenes.reduce((s, a) => s + a.productos, 0)
  const totalUnidades = d.almacenes.reduce((s, a) => s + a.unidades, 0)
  const totalMovs = d.grupos.reduce((s, g) => s + g.filas.length, 0)

  let y = cabeceraEjecutivaInventario(doc, logo, {
    empresa: d.empresa,
    etiquetaTarjeta: 'RESUMEN DE INVENTARIO',
    filasTarjeta: [
      { etiqueta: 'PERÍODO', valor: `${d.desde} → ${d.hasta}`, destacado: true },
      { etiqueta: 'GENERADO', valor: fechaLarga(d.momento), sep: 'solid' },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
    ],
    geo,
  })

  y = tituloBloqueInventario(doc, y, geo, {
    titulo: 'Resumen Ejecutivo de Inventario',
    badge: `${d.almacenes.length} ALMACENES`,
    subtitulo: `Estado de existencias y actividad operativa del período ${d.desde} al ${d.hasta}.`,
  })

  y = filaTarjetasKpi(doc, y, geo, [
    {
      color: MARCA,
      etiqueta: 'Almacenes',
      valor: String(d.almacenes.length),
      sub: `${totalProductos.toLocaleString('es-VE')} productos registrados`,
    },
    {
      color: NARANJA_INV,
      etiqueta: 'Unidades totales',
      valor: cantidad(totalUnidades),
      sub: 'Existencia consolidada',
    },
    {
      color: ROTULO,
      etiqueta: 'Actividad del período',
      valor: totalMovs.toLocaleString('es-VE'),
      sub: d.grupos.map((g) => `${g.titulo}: ${g.filas.length}`).join(' · '),
    },
    conValor
      ? {
          color: VERDE_INV,
          etiqueta: 'Valor total',
          valor: dinero(d.valorTotal),
          sub: 'Valoración consolidada',
        }
      : {
          color: AZUL_INV,
          etiqueta: 'Control de stock',
          valor: 'Solo cantidades',
          sub: 'Sin valoración económica',
        },
  ])

  y = encabezadoSeccionInventario(doc, y, geo, 'Total por almacén')
  autoTable(doc, {
    startY: y,
    margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
    head: [conValor ? ['ALMACÉN', 'PRODUCTOS', 'UNIDADES', 'VALOR'] : ['ALMACÉN', 'PRODUCTOS', 'UNIDADES']],
    body: d.almacenes.map((a) => [
      a.nombre,
      a.productos.toLocaleString('es-VE'),
      cantidad(a.unidades),
      ...(conValor ? [dinero(a.valor)] : []),
    ]),
    foot: [
      conValor
        ? ['TOTAL GENERAL', totalProductos.toLocaleString('es-VE'), cantidad(totalUnidades), dinero(d.valorTotal)]
        : ['TOTAL GENERAL', totalProductos.toLocaleString('es-VE'), cantidad(totalUnidades)],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
      textColor: TINTA,
      lineColor: HAIRLINE,
      lineWidth: 0.2,
    },
    headStyles: { fillColor: MARCA, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 7.3 },
    alternateRowStyles: { fillColor: FONDO_ZEBRA },
    footStyles: { fillColor: FONDO_TOTAL, textColor: MARCA, fontStyle: 'bold', fontSize: 7.6 },
    columnStyles: conValor
      ? {
          0: { cellWidth: 92, fontStyle: 'bold' },
          1: { cellWidth: 26, halign: 'right' },
          2: { cellWidth: 30, halign: 'right', fontStyle: 'bold' },
          3: { cellWidth: 34, halign: 'right', fontStyle: 'bold', textColor: MARCA },
        }
      : {
          0: { cellWidth: 114, fontStyle: 'bold' },
          1: { cellWidth: 32, halign: 'right' },
          2: { cellWidth: 36, halign: 'right', fontStyle: 'bold', textColor: MARCA },
        },
    didParseCell: (data) => {
      if ((data.section === 'head' || data.section === 'foot') && data.column.index >= 1) {
        data.cell.styles.halign = 'right'
      }
    },
  })
  y = lastY(doc, y) + 6

  for (const g of d.grupos) {
    if (y > geo.altoHoja - 42) {
      doc.addPage()
      y = 16
    }
    const badgeDer = conValor && g.valor !== null ? `${g.filas.length} mov. · ${dinero(g.valor)}` : `${g.filas.length} mov.`
    y = encabezadoSeccionInventario(doc, y, geo, g.titulo, badgeDer)
    if (g.filas.length === 0) {
      doc.setFont('helvetica', 'italic').setFontSize(7.8).setTextColor(GRIS)
      doc.text('Sin movimientos registrados en el período.', geo.margen + 4, y + 3)
      y += 9
      continue
    }
    autoTable(doc, {
      startY: y,
      margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
      head: [
        conValor
          ? ['FECHA', 'SKU', 'PRODUCTO', 'CANT.', 'ALMACÉN', 'DESTINO', 'VALOR']
          : ['FECHA', 'SKU', 'PRODUCTO', 'CANT.', 'ALMACÉN', 'DESTINO'],
      ],
      body: g.filas.map((f) => [
        f.fecha,
        f.sku,
        f.producto,
        f.cantidad,
        f.almacen,
        f.destino || '—',
        ...(conValor ? [dinero(f.valor)] : []),
      ]),
      showHead: 'everyPage',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.2,
        cellPadding: { top: 1.7, right: 1.8, bottom: 1.7, left: 1.8 },
        textColor: TINTA,
        lineColor: HAIRLINE,
        lineWidth: 0.2,
      },
      headStyles: { fillColor: ROTULO, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 7.1 },
      alternateRowStyles: { fillColor: FONDO_ZEBRA },
      columnStyles: conValor
        ? {
            0: { cellWidth: 18 },
            1: { cellWidth: 20, fontStyle: 'bold', textColor: ROTULO },
            2: { cellWidth: 52 },
            3: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
            4: { cellWidth: 24 },
            5: { cellWidth: 24, textColor: GRIS },
            6: { cellWidth: 24, halign: 'right', fontStyle: 'bold', textColor: MARCA },
          }
        : {
            0: { cellWidth: 20 },
            1: { cellWidth: 22, fontStyle: 'bold', textColor: ROTULO },
            2: { cellWidth: 64 },
            3: { cellWidth: 22, halign: 'right', fontStyle: 'bold', textColor: MARCA },
            4: { cellWidth: 27 },
            5: { cellWidth: 27, textColor: GRIS },
          },
      didParseCell: (data) => {
        if (data.section === 'head' && (data.column.index === 3 || (conValor && data.column.index === 6))) {
          data.cell.styles.halign = 'right'
        }
      },
    })
    y = lastY(doc, y) + 6
  }

  pieEjecutivoInventario(doc, geo, {
    empresa: d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: `Resumen de inventario · ${d.desde} → ${d.hasta}`,
    emitidoPor: d.emitidoPor,
    momento: d.momento,
  })
  doc.setProperties({ title: `Resumen de inventario ${d.desde} a ${d.hasta}` })
  return { blob: doc.output('blob'), nombre: `resumen-inventario-${d.desde}-${d.hasta}.pdf` }
}

/* ──────────────────────────────────────── exportar */

export interface RenglonExportado {
  almacen: string
  sku: string
  producto: string
  categoria: string
  unidad: string
  stock: number
  costo: number | null
  valor: number | null
}

export async function armarInventarioExportadoPdf(d: {
  empresa: EmpresaPapel
  filtro: string | null
  renglones: RenglonExportado[]
  emitidoPor: string
  momento: Date
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const geo = geometriaDe(false)
  const conValor = d.renglones.some((r) => r.valor !== null)
  const total = d.renglones.reduce((s, r) => s + (r.valor ?? 0), 0)
  const skusUnicos = new Set(d.renglones.map((r) => r.sku)).size
  const almacenes = [...new Set(d.renglones.map((r) => r.almacen))]
  const unidadesRes = resumenUnidadesTexto(d.renglones, cantidad)

  let y = cabeceraEjecutivaInventario(doc, logo, {
    empresa: d.empresa,
    etiquetaTarjeta: 'INFORME DE INVENTARIO',
    filasTarjeta: [
      { etiqueta: 'PRODUCTOS', valor: skusUnicos.toLocaleString('es-VE'), destacado: true },
      { etiqueta: 'GENERADO', valor: fechaLarga(d.momento), sep: 'solid' },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
    ],
    geo,
  })

  y = tituloBloqueInventario(doc, y, geo, {
    titulo: 'Inventario General de Existencias',
    badge: `${almacenes.length} ${almacenes.length === 1 ? 'ALMACÉN' : 'ALMACENES'}`,
    subtitulo: 'Listado detallado de artículos con existencia agrupados por almacén.',
    filtro: d.filtro,
  })

  y = filaTarjetasKpi(doc, y, geo, [
    {
      color: MARCA,
      etiqueta: 'Productos (SKUs)',
      valor: skusUnicos.toLocaleString('es-VE'),
      sub: `${d.renglones.length.toLocaleString('es-VE')} líneas totales`,
    },
    {
      color: ROTULO,
      etiqueta: 'Almacenes',
      valor: String(almacenes.length),
      sub: 'Sitios con existencias',
    },
    {
      color: NARANJA_INV,
      etiqueta: 'Existencia total',
      valor: unidadesRes.valorPrincipal,
      sub: unidadesRes.sub,
    },
    conValor
      ? {
          color: VERDE_INV,
          etiqueta: 'Valor total',
          valor: dinero(total),
          sub: 'Valoración consolidada',
        }
      : {
          color: AZUL_INV,
          etiqueta: 'Control de stock',
          valor: 'Solo cantidades',
          sub: 'Sin valoración económica',
        },
  ])

  for (const alm of almacenes) {
    const filas = d.renglones.filter((r) => r.almacen === alm)
    const sub = filas.reduce((s, r) => s + (r.valor ?? 0), 0)
    const uAlm = resumenUnidadesTexto(filas, cantidad)
    if (y > geo.altoHoja - 42) {
      doc.addPage()
      y = 16
    }
    y = encabezadoSeccionInventario(
      doc,
      y,
      geo,
      alm,
      conValor ? `${filas.length} SKUs · ${dinero(sub)}` : `${filas.length} SKUs · ${uAlm.valorPrincipal}`,
    )

    autoTable(doc, {
      startY: y,
      margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
      head: [
        conValor
          ? ['#', 'SKU', 'PRODUCTO', 'CATEGORÍA', 'UND', 'STOCK', 'COSTO UNIT.', 'VALOR']
          : ['#', 'SKU', 'PRODUCTO', 'CATEGORÍA', 'UNIDAD', 'STOCK'],
      ],
      body: filas.map((r, idx) => [
        String(idx + 1),
        r.sku,
        r.producto,
        r.categoria,
        r.unidad,
        cantidad(r.stock),
        ...(conValor ? [dinero(r.costo), dinero(r.valor)] : []),
      ]),
      foot: [
        conValor
          ? ['', 'SUBTOTAL', `${filas.length} producto(s)`, '', uAlm.unidadUnica ?? '', cantidad(filas.reduce((s, r) => s + r.stock, 0)), '', dinero(sub)]
          : ['', 'SUBTOTAL', `${filas.length} producto(s)`, '', uAlm.unidadUnica ?? '', cantidad(filas.reduce((s, r) => s + r.stock, 0))],
      ],
      showHead: 'everyPage',
      showFoot: 'lastPage',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.4,
        cellPadding: { top: 1.75, right: 2, bottom: 1.75, left: 2 },
        textColor: TINTA,
        lineColor: HAIRLINE,
        lineWidth: 0.2,
      },
      headStyles: { fillColor: MARCA, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 7.2 },
      alternateRowStyles: { fillColor: FONDO_ZEBRA },
      footStyles: { fillColor: FONDO_TOTAL, textColor: MARCA, fontStyle: 'bold', fontSize: 7.5 },
      columnStyles: conValor
        ? {
            0: { cellWidth: 9, halign: 'center', textColor: GRIS },
            1: { cellWidth: 21, fontStyle: 'bold', textColor: ROTULO },
            2: { cellWidth: 66 },
            3: { cellWidth: 21, textColor: GRIS },
            4: { cellWidth: 13, halign: 'center', textColor: GRIS },
            5: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
            6: { cellWidth: 17, halign: 'right' },
            7: { cellWidth: 19, halign: 'right', fontStyle: 'bold', textColor: MARCA },
          }
        : {
            0: { cellWidth: 10, halign: 'center', textColor: GRIS },
            1: { cellWidth: 23, fontStyle: 'bold', textColor: ROTULO },
            2: { cellWidth: 89 },
            3: { cellWidth: 25, textColor: GRIS },
            4: { cellWidth: 16, halign: 'center', textColor: GRIS },
            5: { cellWidth: 19, halign: 'right', fontStyle: 'bold', textColor: MARCA },
          },
      didParseCell: (data) => {
        if (data.section === 'head' || data.section === 'foot') {
          if (data.column.index === 0 || data.column.index === 4) data.cell.styles.halign = 'center'
          if (data.column.index >= 5) data.cell.styles.halign = 'right'
        }
      },
    })
    y = lastY(doc, y) + 6
  }

  pieEjecutivoInventario(doc, geo, {
    empresa: d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: 'Inventario General',
    emitidoPor: d.emitidoPor,
    momento: d.momento,
  })
  doc.setProperties({ title: 'Inventario' })
  return { blob: doc.output('blob'), nombre: `inventario-${d.momento.toISOString().slice(0, 10)}.pdf` }
}

/* ──────────────────────────────────────── reporte dinámico general */

export interface FichaPdfInventario {
  titulo: string
  subtitulo: string
  badge: string
  metricas: Array<{ etiqueta: string; valor: string; sub?: string }>
}

export async function armarReporteDinamicoInventarioPdf(d: {
  titulo: string
  alcanceLabel: string
  dimensionLabel: string
  criterio?: string
  resumenPares: Array<[string, string]>
  columnas: Array<{ titulo: string; ancho: number; alDerecha?: boolean }>
  filas: string[][]
  totales?: string[]
  formatoPresentacion?: 'tabla' | 'fichas'
  fichas?: FichaPdfInventario[]
  apaisado?: boolean
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
  nombreArchivo: string
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const apaisado = Boolean(d.apaisado)
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: apaisado ? 'landscape' : 'portrait',
    compress: true,
  })
  const geo = geometriaDe(apaisado)
  const esTerceros = d.alcanceLabel.toLowerCase().includes('gobern') || d.alcanceLabel.toLowerCase().includes('tercero')

  let y = cabeceraEjecutivaInventario(doc, logo, {
    empresa: d.empresa,
    etiquetaTarjeta: 'REPORTE DE INVENTARIO',
    filasTarjeta: [
      { etiqueta: 'AGRUPACIÓN', valor: d.dimensionLabel, destacado: true },
      { etiqueta: 'ALCANCE', valor: d.alcanceLabel, sep: 'solid' },
      { etiqueta: 'GENERADO', valor: fechaLarga(d.momento), sep: 'dashed' },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
    ],
    geo,
  })

  y = tituloBloqueInventario(doc, y, geo, {
    titulo: d.titulo,
    badge: d.alcanceLabel,
    badgeTono: esTerceros ? 'gob' : 'marca',
    filtro: d.criterio,
  })

  // Convertir hasta 4 pares del resumen en tarjetas KPI ejecutivas; los extras van a banda compacta
  if (d.resumenPares.length > 0) {
    const colores = [MARCA, NARANJA_INV, VERDE_INV, ROTULO]
    const kpis: TarjetaKpiInventario[] = d.resumenPares.slice(0, 4).map(([k, v], idx) => ({
      color: colores[idx % colores.length],
      etiqueta: k,
      valor: v,
      sub: idx === 0 ? d.dimensionLabel : d.alcanceLabel,
    }))
    y = filaTarjetasKpi(doc, y, geo, kpis)

    if (d.resumenPares.length > 4) {
      const extras = d.resumenPares
        .slice(4)
        .map(([k, v]) => `${k}: ${v}`)
        .join('  ·  ')
      y = bandaResumenCompacto(doc, y, geo, 'Resumen adicional', extras)
    }
  }

  if (d.formatoPresentacion === 'fichas' && d.fichas && d.fichas.length > 0) {
    y = encabezadoSeccionInventario(doc, y, geo, `Fichas ejecutivas (${d.fichas.length})`)
    const gap = 4
    const cardW = (geo.anchoUtil - gap) / 2
    const cardH = 34
    const abajo = geo.altoHoja - 18
    let colIdx = 0
    let filaY = y

    for (const ficha of d.fichas) {
      if (colIdx === 0 && filaY + cardH > abajo) {
        doc.addPage()
        filaY = 16
      }
      const cx = geo.margen + colIdx * (cardW + gap)
      const cy = filaY

      doc.setFillColor('#FFFFFF').setDrawColor(HAIRLINE).setLineWidth(0.32)
      doc.roundedRect(cx, cy, cardW, cardH, 1.8, 1.8, 'FD')
      doc.setFillColor(MARCA)
      doc.roundedRect(cx, cy, 2.2, cardH, 0.8, 0.8, 'F')

      doc.setFont('helvetica', 'bold').setFontSize(6.6)
      const bw = Math.min(cardW * 0.36, doc.getTextWidth(ficha.badge) + 5.5)
      doc.setFillColor(FILA_ALTERNA)
      doc.roundedRect(cx + cardW - bw - 3, cy + 2.5, bw, 5, 1, 1, 'F')
      doc.setTextColor(MARCA)
      doc.text(encajar(doc, ficha.badge, bw - 2, 6.6, 'bold').lineas[0] ?? '', cx + cardW - bw / 2 - 3, cy + 5.9, {
        align: 'center',
      })

      const maxTitW = cardW - bw - 10
      const titEnc = encajar(doc, ficha.titulo, Math.max(20, maxTitW), 8.6, 'bold')
      doc.setFont('helvetica', 'bold').setFontSize(titEnc.talla).setTextColor(TINTA)
      doc.text(titEnc.lineas[0] ?? ficha.titulo, cx + 4.5, cy + 6.5)

      const subEnc = encajar(doc, ficha.subtitulo, cardW - 9, 6.6, 'normal')
      doc.setFont('helvetica', 'normal').setFontSize(subEnc.talla).setTextColor(GRIS)
      doc.text(subEnc.lineas[0] ?? '', cx + 4.5, cy + 11.1)

      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(cx + 4, cy + 13.4, cx + cardW - 3.5, cy + 13.4)

      const metricas = ficha.metricas.slice(0, 4)
      const mCols = Math.min(2, Math.max(1, metricas.length))
      const mW = (cardW - 8.5) / mCols
      metricas.forEach((m, mi) => {
        const mx = cx + 4.5 + (mi % mCols) * mW
        const my = cy + 17.8 + Math.floor(mi / mCols) * 8.4
        doc.setFont('helvetica', 'bold').setFontSize(5.5).setTextColor(GRIS)
        doc.text(m.etiqueta, mx, my)
        const vEnc = encajar(doc, m.valor, mW - 3, 7.6, 'bold')
        doc.setFont('helvetica', 'bold').setFontSize(vEnc.talla).setTextColor(ROTULO)
        doc.text(vEnc.lineas[0] ?? m.valor, mx, my + 3.4)
        if (m.sub) {
          const sEnc = encajar(doc, m.sub, mW - 3, 5.4, 'normal')
          doc.setFont('helvetica', 'normal').setFontSize(5.4).setTextColor(GRIS)
          doc.text(sEnc.lineas[0] ?? m.sub, mx, my + 6.1)
        }
      })

      if (colIdx === 1) {
        colIdx = 0
        filaY += cardH + gap
      } else {
        colIdx = 1
      }
    }
  } else {
    const cols = d.columnas.length > 0 ? d.columnas : [{ titulo: 'Elemento', ancho: 1 }]
    const peso = cols.reduce((acc, c) => acc + c.ancho, 0) || 1
    const anchos = cols.map((c) => (c.ancho / peso) * geo.anchoUtil)
    const columnStyles: Record<number, Record<string, unknown>> = {}
    cols.forEach((c, j) => {
      columnStyles[j] = {
        cellWidth: anchos[j],
        halign: c.alDerecha ? 'right' : 'left',
        ...(j === 0 ? { fontStyle: 'bold', textColor: ROTULO } : {}),
      }
    })

    y = encabezadoSeccionInventario(
      doc,
      y,
      geo,
      'Detalle del reporte',
      `${d.filas.length.toLocaleString('es-VE')} ${d.filas.length === 1 ? 'registro' : 'registros'}`,
    )

    autoTable(doc, {
      startY: y,
      margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
      head: [cols.map((c) => c.titulo.toUpperCase())],
      body: d.filas,
      foot: d.totales && d.filas.length > 0 ? [d.totales] : undefined,
      showHead: 'everyPage',
      showFoot: 'lastPage',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: apaisado ? 7.2 : 7.4,
        cellPadding: { top: 1.75, right: 2, bottom: 1.75, left: 2 },
        textColor: TINTA,
        lineColor: HAIRLINE,
        lineWidth: 0.2,
        valign: 'middle',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: MARCA,
        textColor: '#FFFFFF',
        fontStyle: 'bold',
        fontSize: 7.1,
        cellPadding: { top: 2.2, right: 2, bottom: 2.2, left: 2 },
      },
      alternateRowStyles: { fillColor: FONDO_ZEBRA },
      footStyles: {
        fillColor: FONDO_TOTAL,
        textColor: MARCA,
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      columnStyles,
      didParseCell: (data) => {
        if (data.section === 'head' || data.section === 'foot') {
          if (cols[data.column.index]?.alDerecha) data.cell.styles.halign = 'right'
        }
      },
    })
  }

  pieEjecutivoInventario(doc, geo, {
    empresa: d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: d.titulo,
    emitidoPor: d.emitidoPor,
    momento: d.momento,
  })
  doc.setProperties({ title: d.titulo })

  return {
    blob: doc.output('blob'),
    nombre: d.nombreArchivo,
  }
}
