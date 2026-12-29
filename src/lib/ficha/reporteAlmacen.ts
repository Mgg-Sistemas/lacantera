import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { fechaLarga, GRIS, HAIRLINE, MARCA, ROTULO, TINTA } from '@/lib/ficha/papel'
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
  resumenCategorias,
  resumenUnidadesTexto,
  tituloBloqueInventario,
  type TarjetaKpiInventario,
} from '@/lib/ficha/inventarioPdfEjecutivo'
import type { HojaXlsx } from '@/lib/xlsx'

/*
  📄 REPORTE EJECUTIVO · {ALMACÉN}, REPORTE POR ALMACENES Y CONSUMO

  Plantilla ejecutiva unificada (misma línea visual que Notas de Despacho y el
  Informe de Flota) sobre jsPDF + jspdf-autotable:
  - Membrete corporativo con logo nítido + tarjeta de control a la derecha.
  - Título del sitio con etiqueta de custodia (propio vs independiente/tercero).
  - Tarjetas KPI (SKUs, existencia total en unidades, valoración/control y custodia).
  - Tabla de existencias con ancho útil ampliado (182 mm), filas alternas,
    cabecera repetida por página, fila de totales y pie de página sin recortes.

  El precio solo sale si quien emite puede verlo: sin `INVENTARIO.VER_VALORACION`
  la vista devuelve nulo, y el documento indica «Solo cantidades» en lugar de
  afirmar que el stock vale $ 0,00.
*/

const decimal2 = new Intl.NumberFormat('es-VE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dinero = (v: number): string => `$ ${decimal2.format(v)}`

/** Entera si es entera. Ocho mil litros no se leen «8.000,00». */
const cantidad = (v: number): string =>
  Number.isInteger(v) ? v.toLocaleString('es-VE') : decimal2.format(v)

const sufijo = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export interface EmpresaDelReporte {
  razonSocial: string
  rif: string
  actividad?: string | null
  domicilio?: string | null
  contacto?: string | null
}

// ---------------------------------------------------------------------------
// 📄 Reporte · {almacén}
// ---------------------------------------------------------------------------

/** Un producto con existencia en el almacén. */
export interface RenglonDeReporte {
  codigo: string
  producto: string
  categoria: string
  unidad: string
  stock: number
  /** Nulos si quien emite no ve precios. */
  costo: number | null
  valor: number | null
}

export interface DatosReporteAlmacen {
  almacen: string
  codigoAlmacen?: string | null
  propietario?: string | null
  esIndependiente?: boolean
  filtro?: string | null
  renglones: RenglonDeReporte[]
  empresa: EmpresaDelReporte
  emitidoPor: string
  momento: Date
}

const conPrecio = (r: RenglonDeReporte[]) => r.some((x) => x.valor !== null || x.costo !== null)
const totalDe = (r: RenglonDeReporte[]) => r.reduce((s, x) => s + (x.valor ?? 0), 0)
const unidadesDe = (r: RenglonDeReporte[]) => r.reduce((s, x) => s + (Number(x.stock) || 0), 0)

type Doc = import('jspdf').jsPDF
type AutoTableFn = (typeof import('jspdf-autotable'))['default']

/** Dibuja la tabla ejecutiva de existencias de un almacén y devuelve la Y final. */
function dibujarTablaExistencias(
  doc: Doc,
  autoTable: AutoTableFn,
  y: number,
  renglones: RenglonDeReporte[],
  precio: boolean,
  etiquetaTotal: string,
): number {
  const geo = geometriaDe(false)
  const unidadesRes = resumenUnidadesTexto(renglones, cantidad)
  const totalUnid = unidadesDe(renglones)
  const valorTot = totalDe(renglones)
  const totalStockTexto = unidadesRes.unidadUnica
    ? `${cantidad(totalUnid)}`
    : cantidad(totalUnid)

  const head = precio
    ? [['#', 'CÓDIGO', 'PRODUCTO', 'CATEGORÍA', 'UND', 'STOCK', 'COSTO UNIT.', 'VALOR']]
    : [['#', 'CÓDIGO', 'PRODUCTO', 'CATEGORÍA', 'UNIDAD', 'STOCK']]

  const body = renglones.map((r, idx) => [
    String(idx + 1),
    r.codigo,
    r.producto,
    r.categoria,
    r.unidad,
    cantidad(r.stock),
    ...(precio ? [dinero(r.costo ?? 0), dinero(r.valor ?? 0)] : []),
  ])

  const foot = precio
    ? [
        [
          '',
          'TOTAL',
          `${etiquetaTotal} · ${renglones.length.toLocaleString('es-VE')} ${renglones.length === 1 ? 'ítem' : 'ítems'}`,
          '',
          unidadesRes.unidadUnica ?? '',
          totalStockTexto,
          '',
          dinero(valorTot),
        ],
      ]
    : [
        [
          '',
          'TOTAL',
          `${etiquetaTotal} · ${renglones.length.toLocaleString('es-VE')} ${renglones.length === 1 ? 'ítem' : 'ítems'}`,
          '',
          unidadesRes.unidadUnica ?? 'VARIAS',
          totalStockTexto,
        ],
      ]

  const columnStyles: Record<number, Record<string, unknown>> = precio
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
      }

  autoTable(doc, {
    startY: y,
    margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
    head,
    body,
    foot,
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
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: MARCA,
      textColor: '#FFFFFF',
      fontStyle: 'bold',
      fontSize: 7.2,
      cellPadding: { top: 2.3, right: 2, bottom: 2.3, left: 2 },
      lineColor: MARCA,
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: FONDO_ZEBRA,
    },
    footStyles: {
      fillColor: FONDO_TOTAL,
      textColor: TINTA,
      fontStyle: 'bold',
      fontSize: 7.6,
      cellPadding: { top: 2.2, right: 2, bottom: 2.2, left: 2 },
      lineColor: '#d6c7be',
      lineWidth: 0.3,
    },
    columnStyles,
    didParseCell: (data) => {
      if (data.section === 'head') {
        if (data.column.index === 0 || data.column.index === 4) data.cell.styles.halign = 'center'
        if (data.column.index >= 5) data.cell.styles.halign = 'right'
      }
      if (data.section === 'foot') {
        if (data.column.index === 1) data.cell.styles.textColor = MARCA
        if (data.column.index === 4) data.cell.styles.halign = 'center'
        if (data.column.index >= 5) data.cell.styles.halign = 'right'
        if ((!precio && data.column.index === 5) || (precio && data.column.index === 7)) {
          data.cell.styles.textColor = MARCA
        }
      }
    },
  })

  const finalY = (doc as Doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y
  return finalY + 6
}

/** `descargarAlmacenPdf` en formato ejecutivo corporativo. */
export async function armarReporteAlmacen(d: DatosReporteAlmacen): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const geo = geometriaDe(false)

  const precio = conPrecio(d.renglones)
  const valorTot = totalDe(d.renglones)
  const unidadesRes = resumenUnidadesTexto(d.renglones, cantidad)
  const cats = resumenCategorias(d.renglones)
  const custodia = (d.propietario ?? '').trim() || (d.esIndependiente ? 'Tercero / Independiente' : 'La Cantera')
  const esTercero = Boolean(d.esIndependiente) || (custodia.toLowerCase() !== 'la cantera' && custodia !== '')

  let y = cabeceraEjecutivaInventario(doc, logo, {
    empresa: d.empresa,
    etiquetaTarjeta: 'INFORME DE INVENTARIO',
    filasTarjeta: [
      { etiqueta: 'CÓDIGO', valor: d.codigoAlmacen || 'SITIO', destacado: true },
      { etiqueta: 'GENERADO', valor: fechaLarga(d.momento), sep: 'solid' },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
      { etiqueta: 'CUSTODIA', valor: custodia, sep: 'dashed' },
    ],
    geo,
  })

  const badgeTexto = d.esIndependiente
    ? `${d.codigoAlmacen ? `${d.codigoAlmacen} · ` : ''}SITIO INDEPENDIENTE`
    : d.codigoAlmacen
      ? `${d.codigoAlmacen} · ALMACÉN`
      : 'EXISTENCIAS DE ALMACÉN'

  const subtituloSitio = d.esIndependiente
    ? `Inventario bajo custodia de ${custodia}. Sus existencias se controlan de forma independiente al inventario propio.`
    : `Control oficial de existencias físicas registradas en ${d.almacen}.`

  y = tituloBloqueInventario(doc, y, geo, {
    titulo: d.almacen,
    badge: badgeTexto,
    badgeTono: esTercero ? 'gob' : 'marca',
    subtitulo: subtituloSitio,
    filtro: d.filtro,
  })

  const catSub =
    cats.length === 0
      ? 'Sin categorías'
      : cats.length === 1
        ? `Categoría: ${cats[0].categoria}`
        : `${cats.length} categorías · Top: ${cats[0].categoria}`

  const tarjetas: TarjetaKpiInventario[] = [
    {
      color: MARCA,
      etiqueta: 'Productos (SKUs)',
      valor: d.renglones.length.toLocaleString('es-VE'),
      sub: catSub,
    },
    {
      color: NARANJA_INV,
      etiqueta: 'Existencia total',
      valor: unidadesRes.valorPrincipal,
      sub: unidadesRes.sub,
    },
    precio
      ? {
          color: VERDE_INV,
          etiqueta: 'Valoración total',
          valor: dinero(valorTot),
          sub: 'Costo promedio ponderado',
        }
      : {
          color: AZUL_INV,
          etiqueta: 'Control de stock',
          valor: 'Solo cantidades',
          sub: 'Sin valoración económica',
        },
    {
      color: ROTULO,
      etiqueta: 'Custodia / Sitio',
      valor: custodia,
      sub: d.esIndependiente ? 'Stock independiente' : 'Almacén operativo',
    },
  ]

  y = filaTarjetasKpi(doc, y, geo, tarjetas)

  if (cats.length > 1) {
    const desglose = cats
      .slice(0, 6)
      .map((c) => `${c.categoria}: ${c.skus} (${cantidad(c.unidades)})`)
      .join('  ·  ')
    y = bandaResumenCompacto(
      doc,
      y,
      geo,
      'Categorías',
      cats.length > 6 ? `${desglose}  ·  +${cats.length - 6} más` : desglose,
    )
  }

  y = encabezadoSeccionInventario(
    doc,
    y,
    geo,
    'Detalle de existencias',
    `${d.renglones.length.toLocaleString('es-VE')} SKUs · ${unidadesRes.valorPrincipal}`,
  )

  dibujarTablaExistencias(doc, autoTable, y, d.renglones, precio, 'TOTAL ALMACÉN')

  pieEjecutivoInventario(doc, geo, {
    empresa: d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: `${d.almacen}${d.codigoAlmacen ? ` (${d.codigoAlmacen})` : ''}`,
    emitidoPor: d.emitidoPor,
    momento: d.momento,
  })

  doc.setProperties({ title: `Inventario · ${d.almacen}` })
  return { blob: doc.output('blob'), nombre: `almacen-${sufijo(d.almacen)}.pdf` }
}

/** `descargarAlmacenExcel` de MGG. */
export function hojaReporteAlmacen(almacen: string, renglones: RenglonDeReporte[]): HojaXlsx {
  const precio = conPrecio(renglones)
  return {
    nombre: almacen,
    columnas: [
      { titulo: 'SKU', ancho: 16 },
      { titulo: 'Producto', ancho: 40 },
      { titulo: 'Categoría', ancho: 18 },
      { titulo: 'Unidad', ancho: 10 },
      { titulo: 'Stock', ancho: 12 },
      ...(precio
        ? [
            { titulo: 'Costo unit. (prom.)', ancho: 18 },
            { titulo: 'Valor', ancho: 14 },
          ]
        : []),
    ],
    filas: [
      ...renglones.map((r) => [
        r.codigo,
        r.producto,
        r.categoria,
        r.unidad,
        r.stock,
        ...(precio ? [r.costo ?? 0, r.valor ?? 0] : []),
      ]),
      ...(precio ? [[], ['', '', '', '', '', 'VALOR TOTAL', totalDe(renglones)]] : []),
    ],
  }
}

// ---------------------------------------------------------------------------
// 📄 Reporte general (todos los almacenes)
// ---------------------------------------------------------------------------

export interface AlmacenDelReporteGeneral {
  nombre: string
  codigo: string
  propietario?: string | null
  renglones: RenglonDeReporte[]
}

/** `descargarReporteAlmacenesPdf` en formato ejecutivo corporativo. */
export async function armarReporteGeneral(d: {
  almacenes: AlmacenDelReporteGeneral[]
  alcance?: string | null
  filtro?: string | null
  empresa: EmpresaDelReporte
  emitidoPor: string
  momento: Date
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const geo = geometriaDe(false)

  const todos = d.almacenes.flatMap((a) => a.renglones)
  const precio = conPrecio(todos)
  const valorTotal = totalDe(todos)
  const unidadesRes = resumenUnidadesTexto(todos, cantidad)
  const skusUnicos = new Set(todos.map((r) => r.codigo)).size
  const conStock = d.almacenes.filter((a) => a.renglones.length > 0).length
  const esTerceros = (d.alcance ?? '').toLowerCase().includes('tercero') || (d.alcance ?? '').toLowerCase().includes('gobern')

  let y = cabeceraEjecutivaInventario(doc, logo, {
    empresa: d.empresa,
    etiquetaTarjeta: 'REPORTE POR ALMACENES',
    filasTarjeta: [
      { etiqueta: 'ALMACENES', valor: String(d.almacenes.length), destacado: true },
      { etiqueta: 'GENERADO', valor: fechaLarga(d.momento), sep: 'solid' },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
      ...(d.alcance ? [{ etiqueta: 'ALCANCE', valor: d.alcance, sep: 'dashed' as const }] : []),
    ],
    geo,
  })

  const tituloGeneral = d.alcance
    ? /^inventario\b/i.test(d.alcance.trim())
      ? d.alcance.trim()
      : `Inventario · ${d.alcance.trim()}`
    : 'Inventario General por Almacenes'

  y = tituloBloqueInventario(doc, y, geo, {
    titulo: tituloGeneral,
    badge: `${d.almacenes.length} ${d.almacenes.length === 1 ? 'ALMACÉN' : 'ALMACENES'}`,
    badgeTono: esTerceros ? 'gob' : 'marca',
    subtitulo: 'Consolidado ejecutivo de existencias activas agrupadas por sitio operativo.',
    filtro: d.filtro,
  })

  y = filaTarjetasKpi(doc, y, geo, [
    {
      color: MARCA,
      etiqueta: 'Almacenes incluidos',
      valor: String(d.almacenes.length),
      sub: `${conStock} con existencias activas`,
    },
    {
      color: ROTULO,
      etiqueta: 'Productos (SKUs)',
      valor: skusUnicos.toLocaleString('es-VE'),
      sub: `${todos.length.toLocaleString('es-VE')} registros en almacenes`,
    },
    {
      color: NARANJA_INV,
      etiqueta: 'Existencia total',
      valor: unidadesRes.valorPrincipal,
      sub: unidadesRes.sub,
    },
    precio
      ? {
          color: VERDE_INV,
          etiqueta: 'Valoración total',
          valor: dinero(valorTotal),
          sub: 'Suma consolidada',
        }
      : {
          color: AZUL_INV,
          etiqueta: 'Control de stock',
          valor: 'Solo cantidades',
          sub: 'Sin valoración económica',
        },
  ])

  // Cuadro ejecutivo consolidado por almacén antes del detalle
  if (d.almacenes.length > 1) {
    y = encabezadoSeccionInventario(doc, y, geo, 'Resumen consolidado por almacén')
    const headResumen = precio
      ? [['CÓDIGO', 'ALMACÉN', 'PRODUCTOS', 'UNIDADES', 'VALORACIÓN']]
      : [['CÓDIGO', 'ALMACÉN', 'PRODUCTOS', 'UNIDADES']]
    const bodyResumen = d.almacenes.map((a) => {
      const u = resumenUnidadesTexto(a.renglones, cantidad)
      return [
        a.codigo,
        a.propietario ? `${a.nombre} (${a.propietario})` : a.nombre,
        a.renglones.length.toLocaleString('es-VE'),
        u.valorPrincipal,
        ...(precio ? [dinero(totalDe(a.renglones))] : []),
      ]
    })
    const footResumen = precio
      ? [['TOTAL', `${d.almacenes.length} almacenes`, todos.length.toLocaleString('es-VE'), unidadesRes.valorPrincipal, dinero(valorTotal)]]
      : [['TOTAL', `${d.almacenes.length} almacenes`, todos.length.toLocaleString('es-VE'), unidadesRes.valorPrincipal]]

    autoTable(doc, {
      startY: y,
      margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
      head: headResumen,
      body: bodyResumen,
      foot: footResumen,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.4,
        cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
        textColor: TINTA,
        lineColor: HAIRLINE,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: ROTULO,
        textColor: '#FFFFFF',
        fontStyle: 'bold',
        fontSize: 7.2,
      },
      alternateRowStyles: { fillColor: FONDO_ZEBRA },
      footStyles: {
        fillColor: FONDO_TOTAL,
        textColor: MARCA,
        fontStyle: 'bold',
        fontSize: 7.6,
      },
      columnStyles: precio
        ? {
            0: { cellWidth: 24, fontStyle: 'bold', textColor: ROTULO },
            1: { cellWidth: 78 },
            2: { cellWidth: 24, halign: 'right' },
            3: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
            4: { cellWidth: 28, halign: 'right', fontStyle: 'bold', textColor: MARCA },
          }
        : {
            0: { cellWidth: 28, fontStyle: 'bold', textColor: ROTULO },
            1: { cellWidth: 96 },
            2: { cellWidth: 26, halign: 'right' },
            3: { cellWidth: 32, halign: 'right', fontStyle: 'bold', textColor: MARCA },
          },
      didParseCell: (data) => {
        if ((data.section === 'head' || data.section === 'foot') && data.column.index >= 2) {
          data.cell.styles.halign = 'right'
        }
      },
    })
    y = ((doc as Doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 7
  }

  for (const a of d.almacenes) {
    if (y > geo.altoHoja - 44) {
      doc.addPage()
      y = 16
    }
    const u = resumenUnidadesTexto(a.renglones, cantidad)
    const derInfo = precio
      ? `${a.renglones.length} SKUs · ${dinero(totalDe(a.renglones))}`
      : `${a.renglones.length} SKUs · ${u.valorPrincipal}`

    y = encabezadoSeccionInventario(doc, y, geo, `${a.codigo} · ${a.nombre}`, derInfo)

    if (a.renglones.length === 0) {
      doc.setFont('helvetica', 'italic').setFontSize(7.8).setTextColor(GRIS)
      doc.text('Sin existencias registradas en este almacén.', geo.margen + 4, y + 3)
      y += 9
      continue
    }

    y = dibujarTablaExistencias(doc, autoTable, y, a.renglones, precio, `SUBTOTAL ${a.codigo}`)
  }

  pieEjecutivoInventario(doc, geo, {
    empresa: d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: tituloGeneral,
    emitidoPor: d.emitidoPor,
    momento: d.momento,
  })

  doc.setProperties({ title: 'Inventario · Reporte por almacenes' })
  return { blob: doc.output('blob'), nombre: `inventario-por-almacenes-${d.momento.toISOString().slice(0, 10)}.pdf` }
}

// ---------------------------------------------------------------------------
// 📊 Consumo · {almacén}
// ---------------------------------------------------------------------------

export interface RenglonDeConsumo {
  producto: string
  codigo: string
  unidad: string
  cantidad: number
  valor: number
}

export interface DatosConsumoAlmacen {
  almacen: string
  /** «15 días», «2026-11-01 → 2026-11-08». */
  periodo: string
  renglones: RenglonDeConsumo[]
  /** Falso si quien emite no ve precios: la columna de valor no sale. */
  conValor: boolean
  empresa: EmpresaDelReporte
  emitidoPor: string
  momento: Date
}

/** El PDF ejecutivo del modal de consumo de almacén. */
export async function armarConsumoAlmacen(d: DatosConsumoAlmacen): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const geo = geometriaDe(false)

  const totalValor = d.renglones.reduce((s, r) => s + r.valor, 0)
  const unidadesRes = resumenUnidadesTexto(
    d.renglones.map((r) => ({ unidad: r.unidad, stock: r.cantidad })),
    cantidad,
  )

  let y = cabeceraEjecutivaInventario(doc, logo, {
    empresa: d.empresa,
    etiquetaTarjeta: 'CONSUMO DE ALMACÉN',
    filasTarjeta: [
      { etiqueta: 'PERÍODO', valor: d.periodo, destacado: true },
      { etiqueta: 'GENERADO', valor: fechaLarga(d.momento), sep: 'solid' },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
    ],
    geo,
  })

  y = tituloBloqueInventario(doc, y, geo, {
    titulo: `Consumo · ${d.almacen}`,
    badge: d.periodo,
    subtitulo: 'Relación de consumos y salidas operativas registradas en el período seleccionado.',
  })

  const tarjetas: TarjetaKpiInventario[] = [
    {
      color: MARCA,
      etiqueta: 'Productos consumidos',
      valor: d.renglones.length.toLocaleString('es-VE'),
      sub: `Período: ${d.periodo}`,
    },
    {
      color: NARANJA_INV,
      etiqueta: 'Cantidad total',
      valor: unidadesRes.valorPrincipal,
      sub: unidadesRes.sub,
    },
    d.conValor
      ? {
          color: VERDE_INV,
          etiqueta: 'Valor consumido',
          valor: dinero(totalValor),
          sub: 'Costo acumulado del período',
        }
      : {
          color: AZUL_INV,
          etiqueta: 'Control de consumo',
          valor: 'Solo cantidades',
          sub: 'Sin valoración económica',
        },
  ]

  y = filaTarjetasKpi(doc, y, geo, tarjetas)
  y = encabezadoSeccionInventario(doc, y, geo, 'Detalle de consumo por producto', unidadesRes.valorPrincipal)

  const head = d.conValor
    ? [['#', 'CÓDIGO', 'PRODUCTO', 'UNIDAD', 'CANTIDAD', 'VALOR ($)']]
    : [['#', 'CÓDIGO', 'PRODUCTO', 'UNIDAD', 'CANTIDAD']]

  const body = d.renglones.map((r, i) => [
    String(i + 1),
    r.codigo,
    r.producto,
    r.unidad,
    cantidad(r.cantidad),
    ...(d.conValor ? [dinero(r.valor)] : []),
  ])

  const foot = d.conValor
    ? [['', 'TOTAL', `${d.renglones.length} producto(s)`, unidadesRes.unidadUnica ?? '', cantidad(d.renglones.reduce((s, r) => s + r.cantidad, 0)), dinero(totalValor)]]
    : [['', 'TOTAL', `${d.renglones.length} producto(s)`, unidadesRes.unidadUnica ?? '', cantidad(d.renglones.reduce((s, r) => s + r.cantidad, 0))]]

  autoTable(doc, {
    startY: y,
    margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
    head,
    body,
    foot,
    showHead: 'everyPage',
    showFoot: 'lastPage',
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: { top: 1.8, right: 2, bottom: 1.8, left: 2 },
      textColor: TINTA,
      lineColor: HAIRLINE,
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: { fillColor: MARCA, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 7.3 },
    alternateRowStyles: { fillColor: FONDO_ZEBRA },
    footStyles: { fillColor: FONDO_TOTAL, textColor: MARCA, fontStyle: 'bold', fontSize: 7.6 },
    columnStyles: d.conValor
      ? {
          0: { cellWidth: 10, halign: 'center', textColor: GRIS },
          1: { cellWidth: 24, fontStyle: 'bold', textColor: ROTULO },
          2: { cellWidth: 84 },
          3: { cellWidth: 16, halign: 'center', textColor: GRIS },
          4: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
          5: { cellWidth: 26, halign: 'right', fontStyle: 'bold', textColor: MARCA },
        }
      : {
          0: { cellWidth: 10, halign: 'center', textColor: GRIS },
          1: { cellWidth: 26, fontStyle: 'bold', textColor: ROTULO },
          2: { cellWidth: 104 },
          3: { cellWidth: 18, halign: 'center', textColor: GRIS },
          4: { cellWidth: 24, halign: 'right', fontStyle: 'bold', textColor: MARCA },
        },
    didParseCell: (data) => {
      if (data.section === 'head' || data.section === 'foot') {
        if (data.column.index === 0 || data.column.index === 3) data.cell.styles.halign = 'center'
        if (data.column.index >= 4) data.cell.styles.halign = 'right'
      }
    },
  })

  pieEjecutivoInventario(doc, geo, {
    empresa: d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: `Consumo · ${d.almacen} (${d.periodo})`,
    emitidoPor: d.emitidoPor,
    momento: d.momento,
  })

  doc.setProperties({ title: `Consumo · ${d.almacen}` })
  return {
    blob: doc.output('blob'),
    nombre: `consumo-${sufijo(d.almacen)}-${d.momento.toISOString().slice(0, 10)}.pdf`,
  }
}

/** El mismo consumo en Excel. */
export function hojaConsumoAlmacen(d: Pick<DatosConsumoAlmacen, 'almacen' | 'renglones' | 'conValor'>): HojaXlsx {
  const total = d.renglones.reduce((s, r) => s + r.valor, 0)
  const cant = d.renglones.reduce((s, r) => s + r.cantidad, 0)
  return {
    nombre: `Consumo ${d.almacen}`,
    columnas: [
      { titulo: 'SKU', ancho: 16 },
      { titulo: 'Producto', ancho: 40 },
      { titulo: 'Unidad', ancho: 10 },
      { titulo: 'Cantidad', ancho: 14 },
      ...(d.conValor ? [{ titulo: 'Valor ($)', ancho: 14 }] : []),
    ],
    filas: [
      ...d.renglones.map((r) => [r.codigo, r.producto, r.unidad, r.cantidad, ...(d.conValor ? [r.valor] : [])]),
      [],
      ['', 'TOTAL', '', cant, ...(d.conValor ? [total] : [])],
    ],
  }
}
