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
  membrete,
  tituloDocumento,
  lineaEmpresa,
  seccion,
  etiquetaValor,
  tabla,
  pieDePagina,
  fechaLarga,
  notaBajoLaTabla,
  type Bordes,
  type Celda,
  type Columna,
  type EmpresaPapel,
} from '@/lib/ficha/papel'

/*
  LOS PAPELES DE LA PANTALLA PRINCIPAL DE INVENTARIO (fases 3 y 4 de
  «Almacén e Inventario como MGG», 08/11/2026).

  Tres documentos de MGG con el membrete de La Cantera:
  - «Trazabilidad de producto» (`productoPdf.ts` de MGG): stock por almacén y
    los movimientos con su saldo.
  - «Resumen de inventario» (`inventarioResumenPdf.ts`): el valor por almacén
    y las salidas, traslados y productos nuevos de un período.
  - «Inventario» (`almacenExport.ts`, el general): agrupado por almacén con su
    subtotal y el «VALOR TOTAL».

  Los anchos de cada tabla suman los 150 mm útiles. Sin permiso para ver el
  valor (los montos llegan nulos de la base), las columnas de dinero no se
  dibujan: un papel firmado diciendo que todo vale 0,00 afirma algo falso.
*/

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
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const conValor = d.stock.some((s) => s.valor !== null) || d.movimientos.some((m) => m.costo !== null)

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['Producto', d.sku],
      ['Generado', fechaLarga(d.momento)],
    ],
  })
  y = tituloDocumento(doc, y, 'Trazabilidad de producto')
  y = lineaEmpresa(doc, y, `${d.empresa.razonSocial} · Generado ${fechaLarga(d.momento)} por ${d.emitidoPor}`)

  const total = d.stock.reduce((s, r) => s + r.stock, 0)
  const valor = d.stock.reduce((s, r) => s + (r.valor ?? 0), 0)
  y = seccion(doc, y, 'Producto')
  y = etiquetaValor(doc, y, [
    ['Código', d.sku],
    ['Nombre', d.nombre],
    ['Categoría', d.categoria],
    ['Unidad', d.unidad],
    ['Stock total', `${cantidad(total)} ${d.unidad}`],
    ['Mínimo', d.minimo > 0 ? `${cantidad(d.minimo)} ${d.unidad}` : 'Sin mínimo'],
    ...(conValor ? ([['Valor', dinero(valor)]] as [string, string][]) : []),
  ])

  y = seccion(doc, y, 'Stock por almacén')
  const colStock: Columna[] = conValor
    ? [
        { titulo: 'Almacén', ancho: 46 },
        { titulo: 'Dueño', ancho: 30 },
        { titulo: 'Stock', ancho: 26, alDerecha: true },
        { titulo: 'Costo prom.', ancho: 22, alDerecha: true },
        { titulo: 'Valor', ancho: 26, alDerecha: true },
      ]
    : [
        { titulo: 'Almacén', ancho: 70 },
        { titulo: 'Dueño', ancho: 44 },
        { titulo: 'Stock', ancho: 36, alDerecha: true },
      ]
  y = tabla(
    doc,
    y,
    colStock,
    d.stock.map((s) => [
      s.almacen,
      s.dueno ?? '—',
      `${cantidad(s.stock)} ${d.unidad}`,
      ...(conValor ? [dinero(s.costo), dinero(s.valor)] : []),
    ]),
    conValor ? `VALOR TOTAL   ${dinero(valor)}` : undefined,
  )

  y = seccion(doc, y, `Movimientos (${d.movimientos.length})`)
  const colMov: Columna[] = conValor
    ? [
        { titulo: 'Fecha', ancho: 15 },
        { titulo: 'Tipo', ancho: 22 },
        { titulo: 'Almacén', ancho: 20 },
        { titulo: 'Δ', ancho: 12, alDerecha: true },
        { titulo: 'Saldo', ancho: 13, alDerecha: true },
        { titulo: 'Costo unit.', ancho: 13, alDerecha: true },
        { titulo: 'PMP', ancho: 13, alDerecha: true },
        { titulo: 'Ref.', ancho: 17 },
        { titulo: 'Detalle', ancho: 25 },
      ]
    : [
        { titulo: 'Fecha', ancho: 16 },
        { titulo: 'Tipo', ancho: 26 },
        { titulo: 'Almacén', ancho: 24 },
        { titulo: 'Δ', ancho: 14, alDerecha: true },
        { titulo: 'Saldo', ancho: 15, alDerecha: true },
        { titulo: 'Ref.', ancho: 20 },
        { titulo: 'Detalle', ancho: 35 },
      ]
  y = tabla(
    doc,
    y,
    colMov,
    d.movimientos.map((m) => [
      m.fecha,
      m.tipo,
      m.almacen,
      `${m.delta > 0 ? '+' : m.delta < 0 ? '−' : ''}${cantidad(Math.abs(m.delta))}`,
      cantidad(m.saldo),
      ...(conValor ? [dinero(m.costo), dinero(m.pmp)] : []),
      m.referencia,
      m.detalle,
    ]),
  )
  notaBajoLaTabla(
    doc,
    y,
    d.nota ??
      'El saldo es lo que quedó en ese almacén después de cada movimiento. Las correcciones de costo salen y vuelven a entrar la misma cantidad: no cambian el stock.',
  )

  pieDePagina(doc, `Trazabilidad · ${d.sku} · ${fechaLarga(d.momento)}`)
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
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const conValor = d.valorTotal !== null

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['Período', `${d.desde} → ${d.hasta}`],
      ['Generado', fechaLarga(d.momento)],
    ],
  })
  y = tituloDocumento(doc, y, 'Resumen de inventario')
  y = lineaEmpresa(doc, y, `${d.empresa.razonSocial} · Generado ${fechaLarga(d.momento)} por ${d.emitidoPor}`)

  y = seccion(doc, y, 'Resumen')
  y = etiquetaValor(doc, y, [
    ['Valor total', conValor ? dinero(d.valorTotal) : 'No se muestra: quien emite no ve precios'],
    ['Almacenes', String(d.almacenes.length)],
    ...d.grupos.map(
      (g) =>
        [g.titulo, `${g.filas.length}${conValor && g.valor !== null ? ` · ${dinero(g.valor)}` : ''}`] as [string, string],
    ),
  ])

  y = seccion(doc, y, 'Total por almacén')
  y = tabla(
    doc,
    y,
    conValor
      ? [
          { titulo: 'Almacén', ancho: 66 },
          { titulo: 'Productos', ancho: 24, alDerecha: true },
          { titulo: 'Unidades', ancho: 28, alDerecha: true },
          { titulo: 'Valor', ancho: 32, alDerecha: true },
        ]
      : [
          { titulo: 'Almacén', ancho: 90 },
          { titulo: 'Productos', ancho: 28, alDerecha: true },
          { titulo: 'Unidades', ancho: 32, alDerecha: true },
        ],
    d.almacenes.map((a) => [
      a.nombre,
      String(a.productos),
      cantidad(a.unidades),
      ...(conValor ? [dinero(a.valor)] : []),
    ]),
    conValor ? `VALOR TOTAL   ${dinero(d.valorTotal)}` : undefined,
  )

  for (const g of d.grupos) {
    y = seccion(doc, y, `${g.titulo} (${g.filas.length})`)
    if (g.filas.length === 0) {
      doc.setFont('helvetica', 'normal').setFontSize(9)
      doc.text('Sin movimientos en el período.', 30, y)
      y += 10
      continue
    }
    y = tabla(
      doc,
      y,
      conValor
        ? [
            { titulo: 'Fecha', ancho: 17 },
            { titulo: 'SKU', ancho: 18 },
            { titulo: 'Producto', ancho: 37 },
            { titulo: 'Cant.', ancho: 18, alDerecha: true },
            { titulo: 'Almacén', ancho: 20 },
            { titulo: 'Destino', ancho: 20 },
            { titulo: 'Valor', ancho: 20, alDerecha: true },
          ]
        : [
            { titulo: 'Fecha', ancho: 18 },
            { titulo: 'SKU', ancho: 20 },
            { titulo: 'Producto', ancho: 46 },
            { titulo: 'Cant.', ancho: 20, alDerecha: true },
            { titulo: 'Almacén', ancho: 23 },
            { titulo: 'Destino', ancho: 23 },
          ],
      g.filas.map((f) => [
        f.fecha,
        f.sku,
        f.producto,
        f.cantidad,
        f.almacen,
        f.destino || '—',
        ...(conValor ? [dinero(f.valor)] : []),
      ]),
    )
  }

  pieDePagina(doc, `Resumen de inventario · ${d.desde} → ${d.hasta}`)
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
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const conValor = d.renglones.some((r) => r.valor !== null)
  const total = d.renglones.reduce((s, r) => s + (r.valor ?? 0), 0)

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['Productos', String(new Set(d.renglones.map((r) => r.sku)).size)],
      ['Generado', fechaLarga(d.momento)],
    ],
  })
  y = tituloDocumento(doc, y, 'Inventario')
  y = lineaEmpresa(doc, y, `${d.empresa.razonSocial} · Generado ${fechaLarga(d.momento)} por ${d.emitidoPor}`)
  y = seccion(doc, y, 'Alcance')
  y = etiquetaValor(doc, y, [
    ['Filtro aplicado', d.filtro || 'Ninguno: se lista todo'],
    ['Valor total', conValor ? dinero(total) : 'No se muestra: quien emite no ve precios'],
  ])

  const columnas: Columna[] = conValor
    ? [
        { titulo: 'SKU', ancho: 20 },
        { titulo: 'Producto', ancho: 42 },
        { titulo: 'Categoría', ancho: 20 },
        { titulo: 'Unidad', ancho: 14 },
        { titulo: 'Stock', ancho: 16, alDerecha: true },
        { titulo: 'Costo unit.', ancho: 18, alDerecha: true },
        { titulo: 'Valor', ancho: 20, alDerecha: true },
      ]
    : [
        { titulo: 'SKU', ancho: 24 },
        { titulo: 'Producto', ancho: 62 },
        { titulo: 'Categoría', ancho: 26 },
        { titulo: 'Unidad', ancho: 18 },
        { titulo: 'Stock', ancho: 20, alDerecha: true },
      ]

  // Agrupado por almacén, con su subtotal: el reporte general de MGG.
  const almacenes = [...new Set(d.renglones.map((r) => r.almacen))]
  for (const alm of almacenes) {
    const filas = d.renglones.filter((r) => r.almacen === alm)
    const sub = filas.reduce((s, r) => s + (r.valor ?? 0), 0)
    y = seccion(doc, y, alm)
    y = tabla(
      doc,
      y,
      columnas,
      filas.map((r) => [
        r.sku,
        r.producto,
        r.categoria,
        r.unidad,
        cantidad(r.stock),
        ...(conValor ? [dinero(r.costo), dinero(r.valor)] : []),
      ]),
      conValor ? `Subtotal   ${dinero(sub)}` : undefined,
    )
  }
  if (conValor && almacenes.length > 1) {
    seccion(doc, y, `VALOR TOTAL   ${dinero(total)}`)
  }

  pieDePagina(doc, `Inventario · ${fechaLarga(d.momento)}`)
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
  const logo = await logoComoImagen()
  const apaisado = Boolean(d.apaisado)
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: apaisado ? 'landscape' : 'portrait',
    compress: true,
  })

  const anchoHoja = apaisado ? 297 : 210
  const altoHoja = apaisado ? 210 : 297
  const margen = apaisado ? 15 : 22
  const bordes: Bordes = {
    izq: margen,
    der: anchoHoja - margen,
    pie: altoHoja - (apaisado ? 10 : 18),
  }
  const arriba = apaisado ? 15 : 22
  const abajo = bordes.pie - 10
  const util = bordes.der - bordes.izq

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['Alcance', d.alcanceLabel],
      ['Agrupación', d.dimensionLabel],
      ['Emitido', fechaLarga(d.momento)],
    ],
    bordes,
    desde: arriba,
  })

  y = tituloDocumento(doc, y, d.titulo, ROTULO, bordes)

  if (d.resumenPares.length > 0) {
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(TINTA)
    const texto = d.resumenPares.map(([k, v]) => `${k}: ${v}`).join('   ·   ')
    const lineas = doc.splitTextToSize(texto, util) as string[]
    doc.text(lineas, bordes.izq, y, { lineHeightFactor: 1.4 })
    y += lineas.length * 4.2 + 2
  }

  if (d.criterio) {
    doc.setFont('helvetica', 'italic').setFontSize(7.5).setTextColor(GRIS)
    const lineas = doc.splitTextToSize(d.criterio, util) as string[]
    doc.text(lineas, bordes.izq, y, { lineHeightFactor: 1.35 })
    y += lineas.length * 3.6 + 3
  }

  const cols = d.columnas.length > 0 ? d.columnas : [{ titulo: 'Elemento', ancho: 1 }]
  const peso = cols.reduce((acc, c) => acc + c.ancho, 0) || 1
  const anchos = cols.map((c) => (c.ancho / peso) * util)
  const ALTO_FILA = 6.2
  const ALTO_RENGLON = 3.2
  let fila = y

  if (d.formatoPresentacion === 'fichas' && d.fichas && d.fichas.length > 0) {
    const gap = 4
    const cardW = (util - gap) / 2
    const cardH = 34
    let colIdx = 0

    for (const ficha of d.fichas) {
      if (colIdx === 0 && fila + cardH > abajo) {
        doc.addPage()
        fila = arriba
      }
      const cx = bordes.izq + colIdx * (cardW + gap)
      const cy = fila

      doc.setFillColor('#FFFFFF').setDrawColor(HAIRLINE).setLineWidth(0.35)
      doc.roundedRect(cx, cy, cardW, cardH, 1.8, 1.8, 'FD')
      // Barra lateral Tierra
      doc.setFillColor(MARCA)
      doc.rect(cx, cy + 1.5, 1.4, cardH - 3, 'F')

      // Badge derecha
      doc.setFont('helvetica', 'bold').setFontSize(6.8)
      const bw = Math.min(cardW * 0.36, doc.getTextWidth(ficha.badge) + 5)
      doc.setFillColor(FILA_ALTERNA)
      doc.roundedRect(cx + cardW - bw - 3, cy + 2.5, bw, 5, 1, 1, 'F')
      doc.setTextColor(MARCA)
      doc.text(encajar(doc, ficha.badge, bw - 2, 6.8, 'bold').lineas[0] ?? '', cx + cardW - bw / 2 - 3, cy + 6, {
        align: 'center',
      })

      // Título y subtítulo
      const maxTitW = cardW - bw - 10
      const titEnc = encajar(doc, ficha.titulo, Math.max(20, maxTitW), 8.6, 'bold')
      doc.setFont('helvetica', 'bold').setFontSize(titEnc.talla).setTextColor(TINTA)
      doc.text(titEnc.lineas[0] ?? ficha.titulo, cx + 4, cy + 6.5)

      const subEnc = encajar(doc, ficha.subtitulo, cardW - 8, 6.6, 'normal')
      doc.setFont('helvetica', 'normal').setFontSize(subEnc.talla).setTextColor(GRIS)
      doc.text(subEnc.lineas[0] ?? '', cx + 4, cy + 11.2)

      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(cx + 3.5, cy + 13.5, cx + cardW - 3.5, cy + 13.5)

      const metricas = ficha.metricas.slice(0, 4)
      const mCols = Math.min(2, Math.max(1, metricas.length))
      const mW = (cardW - 8) / mCols
      metricas.forEach((m, mi) => {
        const mx = cx + 4 + (mi % mCols) * mW
        const my = cy + 18 + Math.floor(mi / mCols) * 8.5
        doc.setFont('helvetica', 'bold').setFontSize(5.5).setTextColor(GRIS)
        doc.text(m.etiqueta, mx, my)
        const vEnc = encajar(doc, m.valor, mW - 3, 7.6, 'bold')
        doc.setFont('helvetica', 'bold').setFontSize(vEnc.talla).setTextColor(ROTULO)
        doc.text(vEnc.lineas[0] ?? m.valor, mx, my + 3.4)
        if (m.sub) {
          const sEnc = encajar(doc, m.sub, mW - 3, 5.4, 'normal')
          doc.setFont('helvetica', 'normal').setFontSize(5.4).setTextColor(GRIS)
          doc.text(sEnc.lineas[0] ?? m.sub, mx, my + 6.2)
        }
      })

      if (colIdx === 1) {
        colIdx = 0
        fila += cardH + gap
      } else {
        colIdx = 1
      }
    }
  } else {

  const medir = (textos: string[], base: number, estilo: 'bold' | 'normal'): Celda[] =>
    cols.map((_, j) => encajar(doc, textos[j] ?? '', Math.max(4, anchos[j] - 3), base, estilo))
  const altoDe = (celdas: Celda[]) =>
    ALTO_FILA + (Math.max(1, ...celdas.map((c) => c.lineas.length)) - 1) * ALTO_RENGLON

  const pintar = (celdas: Celda[], alto: number, estilo: 'bold' | 'normal') => {
    let x = bordes.izq + 1.5
    cols.forEach((c, j) => {
      doc.setFont('helvetica', estilo).setFontSize(celdas[j].talla)
      doc.text(celdas[j].lineas, c.alDerecha ? x + anchos[j] - 3 : x, fila + 4.2, {
        align: c.alDerecha ? 'right' : 'left',
        lineHeightFactor: 1.3,
      })
      x += anchos[j]
    })
    fila += alto
  }

  const cabecera = () => {
    const celdas = medir(
      cols.map((c) => c.titulo.toUpperCase()),
      7,
      'bold',
    )
    const alto = altoDe(celdas)
    doc.setFillColor(MARCA)
    doc.rect(bordes.izq, fila, util, alto, 'F')
    doc.setTextColor('#FFFFFF')
    pintar(celdas, alto, 'bold')
  }

  cabecera()

  d.filas.forEach((textos, i) => {
    const celdas = medir(textos, 7.5, 'normal')
    const alto = altoDe(celdas)
    if (fila + alto > abajo) {
      doc.addPage()
      fila = arriba
      cabecera()
    }
    if (i % 2 === 1) {
      doc.setFillColor(FILA_ALTERNA)
      doc.rect(bordes.izq, fila, util, alto, 'F')
    }
    doc.setTextColor(TINTA)
    pintar(celdas, alto, 'normal')
  })

  if (d.totales && d.filas.length > 0) {
    const celdas = medir(d.totales, 7.5, 'bold')
    const alto = altoDe(celdas)
    if (fila + alto > abajo) {
      doc.addPage()
      fila = arriba
    }
    doc.setFillColor(FILA_ALTERNA)
    doc.rect(bordes.izq, fila, util, alto, 'F')
    doc.setTextColor(TINTA)
    pintar(celdas, alto, 'bold')
  }
  }

  pieDePagina(
    doc,
    `Inventario · ${d.titulo} · ${d.emitidoPor} · ${fechaLarga(d.momento)}`,
    bordes,
  )
  doc.setProperties({ title: d.titulo })

  return {
    blob: doc.output('blob'),
    nombre: d.nombreArchivo,
  }
}
