import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { ajustar } from '@/lib/ficha/hoja'
import { cifra, documento, tasa as formatoTasa } from '@/lib/formato'
import {
  fechaLarga,
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  type EmpresaPapel,
} from '@/lib/ficha/papel'
import {
  enAmbas,
  etiquetaTipoTasa,
  resolverTasaPorPagar,
  type AbonoPorPagar,
  type CuentaPorPagar,
  type EstadoPorPagar,
  type TasasPorPagarDisponibles,
  type TipoTasaPorPagar,
} from '@/lib/api/porPagar'

/*
  CUENTAS PENDIENTES POR PAGAR — FORMATO EJECUTIVO A4 HORIZONTAL (30/11/2026).

  Mantiene la hoja horizontal (297 × 210 mm, 265 mm útiles con márgenes de 16 mm)
  con diseño corporativo limpio: membrete + ficha de control, 4 tarjetas KPI,
  tabla detallada con pastillas de tasa y estado, totales destacados, bloque de
  firmas de conformidad y pie de página numerado.
*/

type Doc = InstanceType<typeof import('jspdf').jsPDF>

export interface TasaDelPapel {
  tasa: number
  fecha: string
  arrastrada: boolean
}

export interface DatosPorPagarPdf {
  cuentas: CuentaPorPagar[]
  abonos: AbonoPorPagar[]
  tasa: TasaDelPapel | null
  tasas?: TasasPorPagarDisponibles
  conLogo: boolean
  conPagadas: boolean
  /** Lo que se filtró en pantalla, dicho en palabras. Vacío si no hay filtro. */
  filtros: string
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
  nombreArchivo: string
}

const ANCHO_HOJA = 297
const ALTO_HOJA = 210
const IZQ = 16
const DER = ANCHO_HOJA - 16
const ANCHO = DER - IZQ // 265 mm útiles
const ARRIBA = 11.5
const ABAJO = ALTO_HOJA - 14.5 // 195.5 mm
const Y_PIE = ALTO_HOJA - 8.2

const fechaCorta = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

function textoUnaLinea(
  doc: Doc,
  texto: string,
  x: number,
  y: number,
  anchoMax: number,
  tallaBase: number,
  estilo: 'bold' | 'normal' = 'normal',
  align: 'left' | 'right' | 'center' = 'left',
  tallaMin = 5.8,
) {
  doc.setFont('helvetica', estilo)
  let talla = tallaBase
  while (talla > tallaMin) {
    doc.setFontSize(talla)
    if (doc.getTextWidth(texto) <= anchoMax) break
    talla -= 0.25
  }
  doc.setFontSize(talla)
  const impreso = doc.getTextWidth(texto) <= anchoMax ? texto : ajustar(doc, texto, anchoMax)
  doc.text(impreso, x, y, { align })
}

function pintarPastillaCentrada(
  doc: Doc,
  texto: string,
  xCentro: number,
  yBase: number,
  anchoMax: number,
  estilo: { fondo: string; texto: string; borde?: string },
  talla = 6.3,
) {
  doc.setFont('helvetica', 'bold').setFontSize(talla)
  const pad = 3.2
  const txt = doc.getTextWidth(texto) + pad <= anchoMax ? texto : ajustar(doc, texto, anchoMax - pad)
  const w = Math.min(anchoMax, Math.max(doc.getTextWidth(txt) + pad, 14))
  const h = 4.4
  const x = xCentro - w / 2
  const yCaja = yBase - 3.2

  doc.setFillColor(estilo.fondo)
  if (estilo.borde) {
    doc.setDrawColor(estilo.borde).setLineWidth(0.22)
    doc.roundedRect(x, yCaja, w, h, 1.0, 1.0, 'FD')
  } else {
    doc.roundedRect(x, yCaja, w, h, 1.0, 1.0, 'F')
  }
  doc.setTextColor(estilo.texto)
  doc.text(txt, xCentro, yBase, { align: 'center' })
}

function estiloTasa(tipo: TipoTasaPorPagar): { fondo: string; texto: string; borde: string } {
  if (tipo === 'EUR_BCV') return { fondo: '#fef3c7', texto: '#92400e', borde: '#f5d08a' }
  if (tipo === 'USDT_BINANCE') return { fondo: '#e0f2fe', texto: '#075985', borde: '#bae6fd' }
  if (tipo === 'MANUAL') return { fondo: '#f3e8ff', texto: '#6b21a8', borde: '#d8b4fe' }
  return { fondo: '#f5f5f4', texto: '#44403c', borde: '#d6d3d1' }
}

function estiloEstado(estado: EstadoPorPagar): { etiqueta: string; fondo: string; texto: string; borde: string } {
  if (estado === 'PAGADA') return { etiqueta: 'Pagada', fondo: '#dcfce7', texto: '#166534', borde: '#86efac' }
  if (estado === 'ABONADA') return { etiqueta: 'Abonada', fondo: '#dbeafe', texto: '#1e40af', borde: '#93c5fd' }
  return { etiqueta: 'Pendiente', fondo: '#fef3c7', texto: '#92400e', borde: '#fcd34d' }
}

function cabeceraEjecutiva(
  doc: Doc,
  logo: string,
  d: DatosPorPagarPdf,
  tasasMapa: TasasPorPagarDisponibles,
): number {
  const y = ARRIBA
  const ANCHO_CAJA = 92
  const xCaja = DER - ANCHO_CAJA

  const LADO_LOGO = 20
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', IZQ, y - 0.5, LADO_LOGO, LADO_LOGO)
    } catch {
      /* continúa sin logo */
    }
  }

  const xTexto = logo ? IZQ + LADO_LOGO + 4.2 : IZQ
  const anchoNombre = xCaja - xTexto - 6

  const razon = (d.empresa.razonSocial || 'MINERIA INTERNACIONAL TS, C.A.').toUpperCase()
  doc.setTextColor(MARCA)
  textoUnaLinea(doc, razon, xTexto, y + 4.8, anchoNombre, 14.5, 'bold', 'left', 10)

  const actividad = (d.empresa.actividad || 'PRODUCCIÓN DE AGREGADOS').toUpperCase()
  doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor(ROTULO)
  doc.text(ajustar(doc, `${actividad} · ADMINISTRACIÓN Y GASTOS`, anchoNombre), xTexto, y + 9.4)

  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
  doc.text(`RIF: ${documento(d.empresa.rif)}`, xTexto, y + 13.7)

  let bajoIzq = y + 13.7
  if (d.empresa.domicilio) {
    doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
    doc.text(ajustar(doc, d.empresa.domicilio.toUpperCase(), anchoNombre), xTexto, y + 17.5)
    bajoIzq = y + 17.5
  }
  bajoIzq = Math.max(bajoIzq, y + LADO_LOGO - 0.5)

  const fechaCorte = d.momento.toLocaleDateString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const resumenTasas = [
    tasasMapa.USD_BCV ? `$ ${formatoTasa(tasasMapa.USD_BCV)}` : null,
    tasasMapa.EUR_BCV ? `€ ${formatoTasa(tasasMapa.EUR_BCV)}` : null,
    tasasMapa.USDT_BINANCE ? `USDT ${formatoTasa(tasasMapa.USDT_BINANCE)}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const filasControl: Array<{ etiqueta: string; valor: string; destacado?: boolean }> = [
    { etiqueta: 'CORTE AL', valor: fechaCorte, destacado: true },
    { etiqueta: 'EMITIDO POR', valor: (d.emitidoPor || 'Sistema').toUpperCase() },
    {
      etiqueta: 'ALCANCE',
      valor: d.filtros || (d.conPagadas ? 'Pendientes, abonadas y pagadas' : 'Solo cuentas pendientes y abonadas'),
    },
    ...(resumenTasas ? [{ etiqueta: 'TASAS (Bs)', valor: resumenTasas }] : []),
  ]

  const ALTO_CAB = 6.2
  const ALTO_FILA = 4.6
  const altoCaja = ALTO_CAB + filasControl.length * ALTO_FILA + 2.0
  const yCaja = y - 0.5

  doc.setFillColor('#faf8f6')
  doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
  doc.roundedRect(xCaja, yCaja, ANCHO_CAJA, altoCaja, 1.3, 1.3, 'FD')

  doc.setFillColor(MARCA)
  doc.rect(xCaja, yCaja, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor('#ffffff')
  doc.text('RELACIÓN DE CUENTAS PENDIENTES POR PAGAR', xCaja + ANCHO_CAJA / 2, yCaja + 4.3, {
    align: 'center',
  })

  let yFila = yCaja + ALTO_CAB + 3.6
  filasControl.forEach((f, idx) => {
    if (idx > 0) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(xCaja + 2.8, yFila - 3.1, DER - 2.8, yFila - 3.1)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.4).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 2.8, yFila)

    doc.setTextColor(f.destacado ? MARCA : TINTA)
    textoUnaLinea(
      doc,
      f.valor,
      DER - 2.8,
      yFila,
      ANCHO_CAJA - 26,
      f.destacado ? 7.4 : 6.9,
      'bold',
      'right',
      5.5,
    )
    yFila += ALTO_FILA
  })

  const yRegla = Math.max(bajoIzq + 2.4, yCaja + altoCaja + 2.0)
  doc.setDrawColor(MARCA).setLineWidth(0.7)
  doc.line(IZQ, yRegla, DER, yRegla)

  return yRegla + 3.4
}

function cabeceraContinuacion(doc: Doc, logo: string, d: DatosPorPagarPdf): number {
  const LADO = 10.5
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', IZQ, ARRIBA - 1, LADO, LADO)
    } catch {
      /* continúa sin logo */
    }
  }
  const xTxt = logo ? IZQ + LADO + 3 : IZQ
  doc.setFont('helvetica', 'bold').setFontSize(9.2).setTextColor(MARCA)
  doc.text('RELACIÓN DE CUENTAS PENDIENTES POR PAGAR', xTxt, ARRIBA + 3.6)
  doc.setFont('helvetica', 'bold').setFontSize(7.1).setTextColor(ROTULO)
  doc.text((d.empresa.razonSocial || 'MINERIA INTERNACIONAL TS, C.A.').toUpperCase(), xTxt, ARRIBA + 7.6)

  doc.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(TINTA)
  doc.text(
    `Corte al ${d.momento.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })}`,
    DER,
    ARRIBA + 5.6,
    { align: 'right' },
  )

  const yRegla = ARRIBA + 10.6
  doc.setDrawColor(MARCA).setLineWidth(0.55)
  doc.line(IZQ, yRegla, DER, yRegla)
  return yRegla + 4.2
}

function pintarTarjetasKpi(
  doc: Doc,
  y: number,
  tarjetas: Array<{
    acento: string
    titulo: string
    valor: string
    linea1: string
    linea2: string
  }>,
): number {
  const GAP = 4.2
  const ancho = (ANCHO - GAP * (tarjetas.length - 1)) / tarjetas.length
  const alto = 18.5

  tarjetas.forEach((t, i) => {
    const x = IZQ + i * (ancho + GAP)
    doc.setFillColor('#ffffff')
    doc.setDrawColor('#d6d3d1').setLineWidth(0.26)
    doc.roundedRect(x, y, ancho, alto, 1.3, 1.3, 'FD')

    doc.setFillColor(t.acento)
    doc.rect(x, y, 2.0, alto, 'F')

    const xTxt = x + 4.4
    const anchoTxt = ancho - 6.6

    doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor(t.acento)
    doc.text(t.titulo.toUpperCase(), xTxt, y + 4.1)

    doc.setTextColor('#1c1917')
    textoUnaLinea(doc, t.valor, xTxt, y + 9.6, anchoTxt, 10.8, 'bold', 'left', 7.8)

    doc.setFont('helvetica', 'bold').setFontSize(6.4).setTextColor(TINTA)
    doc.text(ajustar(doc, t.linea1, anchoTxt), xTxt, y + 13.7)

    doc.setFont('helvetica', 'normal').setFontSize(6.0).setTextColor(GRIS)
    doc.text(ajustar(doc, t.linea2, anchoTxt), xTxt, y + 16.9)
  })

  return y + alto + 3.8
}

function tituloSeccion(doc: Doc, y: number, titulo: string, subtitulo?: string, colorBarra = MARCA): number {
  doc.setFillColor(colorBarra)
  doc.rect(IZQ, y, 2.2, 4.6, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(ROTULO)
  const mayus = titulo.toUpperCase()
  doc.text(mayus, IZQ + 4.2, y + 3.6)

  if (subtitulo) {
    const xSub = IZQ + 4.2 + doc.getTextWidth(mayus) + 3.2
    if (xSub < DER - 20) {
      doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
      doc.text(ajustar(doc, subtitulo, DER - xSub), xSub, y + 3.6)
    }
  }
  return y + 6.2
}

function pintarPies(doc: Doc, d: DatosPorPagarPdf) {
  const total = doc.getNumberOfPages()
  const izqTexto = `Relación de Cuentas Pendientes por Pagar · Emitido por ${d.emitidoPor || 'Sistema'} · ${fechaLarga(d.momento)}`
  for (let i = 1; i <= total; i++) {
    doc.setPage(i)
    doc.setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.line(IZQ, Y_PIE - 3.4, DER, Y_PIE - 3.4)
    doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(GRIS)
    doc.text(ajustar(doc, izqTexto, ANCHO - 26), IZQ, Y_PIE)
    doc.setFont('helvetica', 'bold').setFontSize(7.0).setTextColor(ROTULO)
    doc.text(`Página ${i} de ${total}`, DER, Y_PIE, { align: 'right' })
  }
}

export async function armarPorPagarPdf(d: DatosPorPagarPdf): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = d.conLogo ? await logoComoImagen(600, false) : ''
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })

  const filas = d.cuentas.filter((c) => c.estado !== 'ANULADA' && (d.conPagadas || c.estado !== 'PAGADA'))
  const vivas = filas.filter((c) => c.estado !== 'PAGADA')

  const abonosDe = new Map<number, AbonoPorPagar[]>()
  for (const a of d.abonos) {
    if (a.anulado_en) continue
    abonosDe.set(a.cuenta_id, [...(abonosDe.get(a.cuenta_id) ?? []), a])
  }

  const tasasMapa: TasasPorPagarDisponibles = d.tasas ?? {
    USD_BCV: d.tasa?.tasa ?? null,
    EUR_BCV: null,
    USDT_BINANCE: null,
  }

  // Cálculos de resumen ejecutivo
  let totalBs = 0
  let totalUsd = 0
  let totalAbonadoUsd = 0
  let totalCompleto = true
  let conAbonos = 0
  const conteoPorTasa: Record<TipoTasaPorPagar, number> = {
    USD_BCV: 0,
    EUR_BCV: 0,
    USDT_BINANCE: 0,
    MANUAL: 0,
  }

  for (const c of vivas) {
    const tFila = resolverTasaPorPagar(c.tipo_tasa, c.tasa_manual, tasasMapa)
    const ambos = enAmbas(c.moneda, c.saldo, tFila)
    if (ambos.bs == null || ambos.usd == null) totalCompleto = false
    totalBs += ambos.bs ?? 0
    totalUsd += ambos.usd ?? 0
    if (c.abonado > 0) {
      const abAmbas = enAmbas(c.moneda, c.abonado, tFila)
      totalAbonadoUsd += abAmbas.usd ?? 0
    }
    if (c.estado === 'ABONADA') conAbonos++
    conteoPorTasa[c.tipo_tasa ?? 'USD_BCV']++
  }

  const nuevaPagina = () => {
    doc.addPage()
    return cabeceraContinuacion(doc, logo, d)
  }

  let y = cabeceraEjecutiva(doc, logo, d, tasasMapa)

  const resumenDistTasas = [
    conteoPorTasa.USD_BCV > 0 ? `${conteoPorTasa.USD_BCV} en $ BCV` : null,
    conteoPorTasa.EUR_BCV > 0 ? `${conteoPorTasa.EUR_BCV} en € BCV` : null,
    conteoPorTasa.USDT_BINANCE > 0 ? `${conteoPorTasa.USDT_BINANCE} en USDT` : null,
    conteoPorTasa.MANUAL > 0 ? `${conteoPorTasa.MANUAL} manual` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  y = pintarTarjetasKpi(doc, y, [
    {
      acento: MARCA,
      titulo: 'Saldo pendiente ($)',
      valor: totalCompleto ? `$ ${cifra(totalUsd)}` : 'Sin tasa',
      linea1: `${vivas.length} ${vivas.length === 1 ? 'cuenta activa' : 'cuentas activas'}${conAbonos > 0 ? ` · ${conAbonos} con abonos` : ''}`,
      linea2: 'Total pendiente por liquidar al corte',
    },
    {
      acento: ROTULO,
      titulo: 'Equivalente en bolívares',
      valor: totalCompleto ? `Bs ${cifra(totalBs)}` : 'Sin tasa',
      linea1: 'Calculado según la tasa de cada cuenta',
      linea2: tasasMapa.USD_BCV ? `Ref. $ BCV: Bs ${formatoTasa(tasasMapa.USD_BCV)}` : 'Sin tasa BCV registrada',
    },
    {
      acento: '#0f766e',
      titulo: 'Tasas aplicadas',
      valor: `${Object.values(conteoPorTasa).filter((n) => n > 0).length} ${Object.values(conteoPorTasa).filter((n) => n > 0).length === 1 ? 'tipo de tasa' : 'tipos de tasa'}`,
      linea1: resumenDistTasas || 'Sin cuentas pendientes',
      linea2:
        tasasMapa.EUR_BCV || tasasMapa.USDT_BINANCE
          ? [
              tasasMapa.EUR_BCV ? `€ ${formatoTasa(tasasMapa.EUR_BCV)}` : null,
              tasasMapa.USDT_BINANCE ? `USDT ${formatoTasa(tasasMapa.USDT_BINANCE)}` : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : 'Solo tasa oficial BCV',
    },
  ])

  // ── Tabla ejecutiva principal (265 mm exactos) ──
  y = tituloSeccion(
    doc,
    y,
    'Relación detallada de cuentas pendientes por pagar',
    'En negrita, la moneda original de la deuda; el otro monto corresponde a su equivalente según la tasa asignada',
  )

  const cols = [
    { titulo: 'N.º / FECHA', ancho: 25, align: 'left' as const },
    { titulo: 'PROVEEDOR / CONCEPTO', ancho: 47, align: 'left' as const },
    { titulo: 'DESCRIPCIÓN Y OBSERVACIÓN', ancho: 71, align: 'left' as const },
    { titulo: 'FORMA DE PAGO', ancho: 26, align: 'center' as const },
    { titulo: 'ESTADO', ancho: 19, align: 'center' as const },
    { titulo: 'ABONADO', ancho: 22, align: 'right' as const },
    { titulo: 'MONTO BS', ancho: 29, align: 'right' as const },
    { titulo: 'MONTO $', ancho: 26, align: 'right' as const },
  ]
  const xs: number[] = []
  let cursor = IZQ
  for (const col of cols) {
    xs.push(cursor)
    cursor += col.ancho
  }

  const PAD_X = 2.4
  const ALTO_CAB = 7.4
  let yInicioTramo = y

  const pintarCabeceraTabla = () => {
    doc.setFillColor(MARCA)
    doc.rect(IZQ, y, ANCHO, ALTO_CAB, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(6.7).setTextColor('#ffffff')
    cols.forEach((col, i) => {
      const x =
        col.align === 'right'
          ? xs[i] + col.ancho - PAD_X
          : col.align === 'center'
            ? xs[i] + col.ancho / 2
            : xs[i] + PAD_X
      doc.text(col.titulo, x, y + 4.9, { align: col.align })
    })
    y += ALTO_CAB
  }

  const cerrarMarco = (yFin: number) => {
    doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.rect(IZQ, yInicioTramo, ANCHO, yFin - yInicioTramo)
  }

  pintarCabeceraTabla()

  filas.forEach((c, idx) => {
    const pagada = c.estado === 'PAGADA'
    const montoFila = pagada ? c.monto : c.saldo
    const tFila = resolverTasaPorPagar(c.tipo_tasa, c.tasa_manual, tasasMapa)
    const ambos = enAmbas(c.moneda, montoFila, tFila)
    const susAbonos = abonosDe.get(c.id) ?? []

    // Col 1: Proveedor + factura (si tiene número) + abonos
    doc.setFont('helvetica', 'bold').setFontSize(7.5)
    const lineasProv = (doc.splitTextToSize(c.proveedor, cols[1].ancho - PAD_X * 2) as string[]).slice(0, 2)
    const metaProv: string[] = []
    if (!c.sin_factura && c.numero_factura) {
      metaProv.push(`Fact. ${c.numero_factura}`)
    }
    if (susAbonos.length > 0) {
      const detalleAb = susAbonos
        .map((a) => `${a.moneda === 'USD' ? '$' : 'Bs '}${cifra(a.monto)} (${fechaCorta(a.fecha)})`)
        .join(', ')
      doc.setFont('helvetica', 'normal').setFontSize(6.2)
      const lineasAb = (doc.splitTextToSize(`Abonos: ${detalleAb}`, cols[1].ancho - PAD_X * 2) as string[]).slice(0, 2)
      metaProv.push(...lineasAb)
    }

    // Col 2: Descripción + observación (si aporta dato clave como ID Binance)
    doc.setFont('helvetica', 'normal').setFontSize(7.2)
    const lineasDesc = (doc.splitTextToSize(c.descripcion, cols[2].ancho - PAD_X * 2) as string[]).slice(0, 4)
    const lineasObs =
      c.observacion && !c.observacion.startsWith('CARGA INICIAL')
        ? (() => {
            doc.setFont('helvetica', 'italic').setFontSize(6.2)
            return (doc.splitTextToSize(c.observacion, cols[2].ancho - PAD_X * 2) as string[]).slice(0, 2)
          })()
        : []

    const altoCol1 = 2.6 + lineasProv.length * 3.0 + metaProv.length * 2.5
    const altoCol2 = 2.6 + lineasDesc.length * 2.85 + (lineasObs.length > 0 ? 0.6 + lineasObs.length * 2.4 : 0)
    const altoFila = Math.max(9.6, altoCol1, altoCol2)

    if (y + altoFila > ABAJO - (idx === filas.length - 1 ? 10 : 0)) {
      cerrarMarco(y)
      y = nuevaPagina()
      yInicioTramo = y
      pintarCabeceraTabla()
    }

    if (pagada) {
      doc.setFillColor('#eef7f0')
      doc.rect(IZQ, y, ANCHO, altoFila, 'F')
    } else if (idx % 2 === 1) {
      doc.setFillColor(FILA_ALTERNA)
      doc.rect(IZQ, y, ANCHO, altoFila, 'F')
    }
    doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
    doc.line(IZQ, y + altoFila, DER, y + altoFila)

    // Col 0: # / N.º / Fecha
    doc.setFont('helvetica', 'bold').setFontSize(7.3).setTextColor(MARCA)
    doc.text(`${String(idx + 1).padStart(2, '0')} · ${c.numero}`, xs[0] + PAD_X, y + 4.3)
    doc.setFont('helvetica', 'normal').setFontSize(6.3).setTextColor(GRIS)
    doc.text(fechaCorta(c.fecha), xs[0] + PAD_X, y + 7.6)

    // Col 1: Proveedor + meta
    let yp = y + 4.2
    doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(TINTA)
    doc.text(lineasProv, xs[1] + PAD_X, yp, { lineHeightFactor: 1.22 })
    yp += lineasProv.length * 3.1
    doc.setFont('helvetica', 'normal').setFontSize(6.2).setTextColor(GRIS)
    metaProv.forEach((m) => {
      doc.text(ajustar(doc, m, cols[1].ancho - PAD_X * 2), xs[1] + PAD_X, yp)
      yp += 2.7
    })

    // Col 2: Descripción + observación
    let yd = y + 4.2
    doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor('#374151')
    doc.text(lineasDesc, xs[2] + PAD_X, yd, { lineHeightFactor: 1.22 })
    if (lineasObs.length > 0) {
      yd += lineasDesc.length * 3.0 + 0.6
      doc.setFont('helvetica', 'italic').setFontSize(6.2).setTextColor(GRIS)
      doc.text(lineasObs, xs[2] + PAD_X, yd, { lineHeightFactor: 1.18 })
    }

    // Col 3: Pastilla de tasa + valor Bs
    const xTasa = xs[3] + cols[3].ancho / 2
    pintarPastillaCentrada(
      doc,
      etiquetaTipoTasa(c.tipo_tasa, true),
      xTasa,
      y + 5.0,
      cols[3].ancho - 3,
      estiloTasa(c.tipo_tasa ?? 'USD_BCV'),
    )
    doc.setFont('helvetica', 'normal').setFontSize(6.1).setTextColor(GRIS)
    doc.text(tFila ? `Bs ${formatoTasa(tFila)}` : 'sin tasa', xTasa, y + 8.6, { align: 'center' })

    // Col 4: Pastilla de estado
    const st = estiloEstado(c.estado)
    pintarPastillaCentrada(doc, st.etiqueta, xs[4] + cols[4].ancho / 2, y + 5.4, cols[4].ancho - 2.5, st)

    // Col 5: Abonado
    const yMonto = y + 5.4
    if (c.abonado > 0) {
      doc.setTextColor('#0f766e')
      textoUnaLinea(
        doc,
        c.moneda === 'USD' ? `$ ${cifra(c.abonado)}` : `Bs ${cifra(c.abonado)}`,
        xs[5] + cols[5].ancho - PAD_X,
        yMonto,
        cols[5].ancho - PAD_X * 2,
        7.8,
        'bold',
        'right',
        5.8,
      )
      doc.setFont('helvetica', 'normal').setFontSize(5.9).setTextColor(GRIS)
      doc.text(
        `de ${c.moneda === 'USD' ? `$ ${cifra(c.monto)}` : `Bs ${cifra(c.monto)}`}`,
        xs[5] + cols[5].ancho - PAD_X,
        yMonto + 3.4,
        { align: 'right' },
      )
    } else {
      doc.setFont('helvetica', 'normal').setFontSize(7.6).setTextColor(GRIS)
      doc.text('—', xs[5] + cols[5].ancho - PAD_X, yMonto, { align: 'right' })
    }

    // Col 6 y 7: Monto Bs y Monto $
    doc.setTextColor(c.moneda === 'VES' ? TINTA : '#4b5563')
    textoUnaLinea(
      doc,
      ambos.bs == null ? 'sin tasa' : `Bs ${cifra(ambos.bs)}`,
      xs[6] + cols[6].ancho - PAD_X,
      yMonto,
      cols[6].ancho - PAD_X * 2,
      c.moneda === 'VES' ? 8.2 : 7.6,
      c.moneda === 'VES' ? 'bold' : 'normal',
      'right',
      5.8,
    )

    doc.setTextColor(c.moneda === 'USD' ? TINTA : '#4b5563')
    textoUnaLinea(
      doc,
      ambos.usd == null ? 'sin tasa' : `$ ${cifra(ambos.usd)}`,
      xs[7] + cols[7].ancho - PAD_X,
      yMonto,
      cols[7].ancho - PAD_X * 2,
      c.moneda === 'USD' ? 8.4 : 7.6,
      c.moneda === 'USD' ? 'bold' : 'normal',
      'right',
      6.0,
    )

    y += altoFila
  })

  // Fila de Totales
  const altoTot = 8.4
  if (y + altoTot > ABAJO) {
    cerrarMarco(y)
    y = nuevaPagina()
    yInicioTramo = y
    pintarCabeceraTabla()
  }

  doc.setFillColor('#f5efe9')
  doc.rect(IZQ, y, ANCHO, altoTot, 'F')
  doc.setDrawColor(MARCA).setLineWidth(0.4)
  doc.line(IZQ, y, DER, y)

  doc.setFont('helvetica', 'bold').setFontSize(8.2).setTextColor(MARCA)
  doc.text(
    `TOTAL PENDIENTE POR PAGAR (${vivas.length} ${vivas.length === 1 ? 'CUENTA' : 'CUENTAS'})`,
    IZQ + PAD_X,
    y + 5.6,
  )

  if (totalAbonadoUsd > 0) {
    doc.setTextColor('#0f766e')
    textoUnaLinea(
      doc,
      `$ ${cifra(totalAbonadoUsd)}`,
      xs[5] + cols[5].ancho - PAD_X,
      y + 5.6,
      cols[5].ancho - PAD_X * 2,
      8.0,
      'bold',
      'right',
      6.0,
    )
  }

  doc.setTextColor(TINTA)
  textoUnaLinea(
    doc,
    totalCompleto ? `Bs ${cifra(totalBs)}` : 'sin tasa',
    xs[6] + cols[6].ancho - PAD_X,
    y + 5.6,
    cols[6].ancho - PAD_X * 2,
    8.6,
    'bold',
    'right',
    6.0,
  )
  doc.setTextColor(MARCA)
  textoUnaLinea(
    doc,
    totalCompleto ? `$ ${cifra(totalUsd)}` : 'sin tasa',
    xs[7] + cols[7].ancho - PAD_X,
    y + 5.6,
    cols[7].ancho - PAD_X * 2,
    9.0,
    'bold',
    'right',
    6.2,
  )
  y += altoTot
  cerrarMarco(y)

  // Nota técnica de tasas
  y += 3.8
  doc.setFont('helvetica', 'italic').setFontSize(6.7).setTextColor(GRIS)
  const partesTasas = [
    tasasMapa.USD_BCV ? `$ BCV: Bs ${formatoTasa(tasasMapa.USD_BCV)}` : null,
    tasasMapa.EUR_BCV ? `Euro BCV: Bs ${formatoTasa(tasasMapa.EUR_BCV)}` : null,
    tasasMapa.USDT_BINANCE ? `USDT Binance: Bs ${formatoTasa(tasasMapa.USDT_BINANCE)}` : null,
  ].filter(Boolean)
  const nota = [
    partesTasas.length > 0 ? `Tasas de referencia al corte: ${partesTasas.join(' · ')}.` : '',
    'Los montos reflejan el saldo pendiente por cancelar; las cuentas con abonos muestran su historial bajo el proveedor.',
    d.conPagadas ? 'Las cuentas pagadas se muestran en verde y no suman al total pendiente.' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const lineasNota = doc.splitTextToSize(nota, ANCHO) as string[]
  doc.text(lineasNota, IZQ, y, { lineHeightFactor: 1.22 })

  pintarPies(doc, d)

  doc.setProperties({ title: 'Relación de cuentas pendientes por pagar' })
  return { blob: doc.output('blob'), nombre: d.nombreArchivo }
}

/* ───────────────────────────────────────────────────────────────────────────
   2. ESTADO DE CUENTA INDIVIDUAL POR PAGAR (A4 VERTICAL · 178 mm útiles)
   ─────────────────────────────────────────────────────────────────────────── */

export interface DatosCuentaIndividualPdf {
  cuenta: CuentaPorPagar
  abonos: AbonoPorPagar[]
  tasas: TasasPorPagarDisponibles
  conLogo?: boolean
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
}

export async function armarCuentaPorPagarIndividualPdf(
  d: DatosCuentaIndividualPdf,
): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = d.conLogo !== false ? await logoComoImagen(600, false) : ''
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })

  const V_IZQ = 16
  const V_DER = 194
  const V_ANCHO = V_DER - V_IZQ // 178 mm
  const V_ARRIBA = 14
  const V_ABAJO = 278
  const V_PIE = 285

  const c = d.cuenta
  const tCuenta = resolverTasaPorPagar(c.tipo_tasa, c.tasa_manual, d.tasas)
  const tUsdt = d.tasas.USDT_BINANCE && d.tasas.USDT_BINANCE > 0 ? d.tasas.USDT_BINANCE : null

  const montoOrigAmbas = enAmbas(c.moneda, c.monto, tCuenta)
  const abonadoAmbas = enAmbas(c.moneda, c.abonado, tCuenta)
  const saldoAmbas = enAmbas(c.moneda, c.saldo, tCuenta)
  const saldoUsdt =
    c.tipo_tasa === 'USDT_BINANCE' && c.moneda === 'USD'
      ? c.saldo
      : saldoAmbas.bs != null && tUsdt
        ? saldoAmbas.bs / tUsdt
        : null

  const pctAbonado = c.monto > 0 ? Math.min(100, (c.abonado / c.monto) * 100) : 0
  const abonosVigentes = d.abonos
    .filter((a) => a.cuenta_id === c.id && !a.anulado_en)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id)

  const fmtMon = (mon: 'USD' | 'VES', val: number) =>
    mon === 'USD' ? `$ ${cifra(val)}` : `Bs ${cifra(val)}`

  // ── Cabecera ejecutiva vertical ──
  const ANCHO_CAJA = 74
  const xCaja = V_DER - ANCHO_CAJA
  const LADO_LOGO = 20
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', V_IZQ, V_ARRIBA - 0.5, LADO_LOGO, LADO_LOGO)
    } catch {
      /* continúa sin logo */
    }
  }
  const xTxt = logo ? V_IZQ + LADO_LOGO + 4 : V_IZQ
  const anchoIzq = xCaja - xTxt - 4

  doc.setTextColor(MARCA)
  textoUnaLinea(
    doc,
    (d.empresa.razonSocial || 'MINERIA INTERNACIONAL TS, C.A.').toUpperCase(),
    xTxt,
    V_ARRIBA + 4.8,
    anchoIzq,
    13.2,
    'bold',
    'left',
    9.2,
  )
  doc.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(ROTULO)
  doc.text(
    ajustar(doc, `${(d.empresa.actividad || 'PRODUCCIÓN DE AGREGADOS').toUpperCase()} · CUENTAS POR PAGAR`, anchoIzq),
    xTxt,
    V_ARRIBA + 9.2,
  )
  doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(TINTA)
  doc.text(`RIF: ${documento(d.empresa.rif)}`, xTxt, V_ARRIBA + 13.5)
  let bajoIzq = V_ARRIBA + 13.5
  if (d.empresa.domicilio) {
    doc.setFont('helvetica', 'normal').setFontSize(6.9).setTextColor(GRIS)
    doc.text(ajustar(doc, d.empresa.domicilio.toUpperCase(), anchoIzq), xTxt, V_ARRIBA + 17.2)
    bajoIzq = V_ARRIBA + 17.2
  }
  bajoIzq = Math.max(bajoIzq, V_ARRIBA + LADO_LOGO - 0.5)

  const st = estiloEstado(c.estado)
  const filasCtrl: Array<{ etiqueta: string; valor: string; destacado?: boolean }> = [
    { etiqueta: 'CUENTA', valor: c.numero, destacado: true },
    { etiqueta: 'FECHA', valor: fechaCorta(c.fecha) },
    { etiqueta: 'ESTADO', valor: st.etiqueta.toUpperCase() },
    {
      etiqueta: 'FORMA DE PAGO',
      valor: `${etiquetaTipoTasa(c.tipo_tasa)}${tCuenta ? ` · Bs ${formatoTasa(tCuenta)}` : ''}`,
    },
    {
      etiqueta: 'CORTE AL',
      valor: d.momento.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' }),
    },
  ]
  const ALTO_CAB = 6.2
  const ALTO_F = 4.6
  const altoCaja = ALTO_CAB + filasCtrl.length * ALTO_F + 2.0
  const yCaja = V_ARRIBA - 0.5

  doc.setFillColor('#faf8f6')
  doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
  doc.roundedRect(xCaja, yCaja, ANCHO_CAJA, altoCaja, 1.3, 1.3, 'FD')
  doc.setFillColor(MARCA)
  doc.rect(xCaja, yCaja, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor('#ffffff')
  doc.text('ESTADO DE CUENTA POR PAGAR', xCaja + ANCHO_CAJA / 2, yCaja + 4.3, { align: 'center' })

  let yF = yCaja + ALTO_CAB + 3.6
  filasCtrl.forEach((f, idx) => {
    if (idx > 0) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(xCaja + 2.8, yF - 3.1, V_DER - 2.8, yF - 3.1)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.2).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 2.8, yF)
    doc.setTextColor(f.destacado ? MARCA : TINTA)
    textoUnaLinea(doc, f.valor, V_DER - 2.8, yF, ANCHO_CAJA - 27, f.destacado ? 7.4 : 6.8, 'bold', 'right', 5.4)
    yF += ALTO_F
  })

  let y = Math.max(bajoIzq + 3.2, yCaja + altoCaja + 2.8)
  doc.setDrawColor(MARCA).setLineWidth(0.7)
  doc.line(V_IZQ, y, V_DER, y)
  y += 4.6

  // ── 3 Tarjetas KPI ──
  const GAP_K = 4
  const anchoK = (V_ANCHO - GAP_K * 2) / 3
  const altoK = 21.5
  const tarjetasK = [
    {
      acento: ROTULO,
      titulo: 'Monto original',
      valor: fmtMon(c.moneda, c.monto),
      linea1:
        c.moneda === 'USD'
          ? montoOrigAmbas.bs != null
            ? `Ref. Bs ${cifra(montoOrigAmbas.bs)}`
            : 'Sin tasa de referencia'
          : montoOrigAmbas.usd != null
            ? `Ref. $ ${cifra(montoOrigAmbas.usd)}`
            : 'Sin tasa de referencia',
      linea2: `Registrada el ${fechaCorta(c.fecha)}`,
    },
    {
      acento: '#0f766e',
      titulo: 'Total abonado',
      valor: fmtMon(c.moneda, c.abonado),
      linea1: `${abonosVigentes.length} ${abonosVigentes.length === 1 ? 'abono registrado' : 'abonos registrados'} (${cifra(pctAbonado)} %)`,
      linea2:
        c.abonado > 0 && abonadoAmbas.bs != null && c.moneda === 'USD'
          ? `Ref. actual: Bs ${cifra(abonadoAmbas.bs)}`
          : 'Amortización aplicada al saldo',
    },
    {
      acento: MARCA,
      titulo: 'Saldo pendiente',
      valor: fmtMon(c.moneda, c.saldo),
      linea1:
        c.moneda === 'USD'
          ? saldoAmbas.bs != null
            ? `Bs ${cifra(saldoAmbas.bs)} (${etiquetaTipoTasa(c.tipo_tasa, true)})`
            : 'Sin tasa disponible'
          : saldoAmbas.usd != null
            ? `$ ${cifra(saldoAmbas.usd)} (${etiquetaTipoTasa(c.tipo_tasa, true)})`
            : 'Sin tasa disponible',
      linea2:
        saldoUsdt != null && c.saldo > 0
          ? `Equiv. Binance: ${cifra(saldoUsdt)} USDT`
          : st.etiqueta,
    },
  ]

  tarjetasK.forEach((tk, i) => {
    const x = V_IZQ + i * (anchoK + GAP_K)
    doc.setFillColor('#ffffff')
    doc.setDrawColor('#d6d3d1').setLineWidth(0.26)
    doc.roundedRect(x, y, anchoK, altoK, 1.3, 1.3, 'FD')
    doc.setFillColor(tk.acento)
    doc.rect(x, y, 2.0, altoK, 'F')

    const xt = x + 4.4
    const wt = anchoK - 6.6
    doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor(tk.acento)
    doc.text(tk.titulo.toUpperCase(), xt, y + 4.4)
    doc.setTextColor('#1c1917')
    textoUnaLinea(doc, tk.valor, xt, y + 10.6, wt, 11.2, 'bold', 'left', 7.8)
    doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor(TINTA)
    doc.text(ajustar(doc, tk.linea1, wt), xt, y + 15.2)
    doc.setFont('helvetica', 'normal').setFontSize(6.2).setTextColor(GRIS)
    doc.text(ajustar(doc, tk.linea2, wt), xt, y + 18.8)
  })
  y += altoK + 6

  // ── Sección 1: Detalle de la cuenta ──
  const pintarTitV = (titulo: string, sub?: string, color = MARCA) => {
    doc.setFillColor(color)
    doc.rect(V_IZQ, y, 2.2, 4.6, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(ROTULO)
    const m = titulo.toUpperCase()
    doc.text(m, V_IZQ + 4.2, y + 3.6)
    if (sub) {
      const xsSub = V_IZQ + 4.2 + doc.getTextWidth(m) + 3
      if (xsSub < V_DER - 18) {
        doc.setFont('helvetica', 'normal').setFontSize(7.0).setTextColor(GRIS)
        doc.text(ajustar(doc, sub, V_DER - xsSub), xsSub, y + 3.6)
      }
    }
    y += 6.4
  }

  pintarTitV('Detalle de la obligación', 'Información registrada de la cuenta por pagar')

  const filasDetalle: Array<[string, string]> = [
    ['PROVEEDOR / ACREEDOR', c.proveedor],
    ['DESCRIPCIÓN', c.descripcion],
    ...(c.observacion ? ([['OBSERVACIÓN / DATOS DE PAGO', c.observacion]] as Array<[string, string]>) : []),
    [
      'FORMA DE PAGO Y TASA',
      `${etiquetaTipoTasa(c.tipo_tasa)}${tCuenta ? ` · Bs ${formatoTasa(tCuenta)} por divisa` : ''}`,
    ],
    ...(c.vence ? ([['FECHA DE VENCIMIENTO', fechaCorta(c.vence)]] as Array<[string, string]>) : []),
    ...(!c.sin_factura && c.numero_factura
      ? ([['N.º DE FACTURA', c.numero_factura]] as Array<[string, string]>)
      : []),
    [
      'TRAZABILIDAD',
      `Registrado por ${c.registrado_por_nombre || '—'}${c.actualizado_por_nombre ? ` · Actualizado por ${c.actualizado_por_nombre}` : ''}`,
    ],
  ]

  const ANCHO_ETIQ = 48
  const ANCHO_VAL = V_ANCHO - ANCHO_ETIQ - 6
  const yCajaDetInicio = y

  filasDetalle.forEach(([etiq, val], idx) => {
    doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal').setFontSize(idx === 0 ? 8.4 : 7.8)
    const lineasVal = doc.splitTextToSize(val, ANCHO_VAL) as string[]
    const altoF = Math.max(7.4, 3.6 + lineasVal.length * 3.4)

    if (idx % 2 === 1) {
      doc.setFillColor(FILA_ALTERNA)
      doc.rect(V_IZQ, y, V_ANCHO, altoF, 'F')
    }
    doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
    doc.line(V_IZQ, y + altoF, V_DER, y + altoF)

    doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor(GRIS)
    doc.text(etiq, V_IZQ + 2.8, y + 4.7)

    doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal')
      .setFontSize(idx === 0 ? 8.4 : 7.8)
      .setTextColor(idx === 0 ? TINTA : '#374151')
    doc.text(lineasVal, V_IZQ + ANCHO_ETIQ + 2.8, y + 4.7, { lineHeightFactor: 1.24 })
    y += altoF
  })
  doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
  doc.rect(V_IZQ, yCajaDetInicio, V_ANCHO, y - yCajaDetInicio)
  y += 6.5

  // ── Sección 2: Historial cronológico de abonos ──
  pintarTitV(
    'Historial de abonos aplicados',
    abonosVigentes.length > 0
      ? `${abonosVigentes.length} ${abonosVigentes.length === 1 ? 'pago registrado' : 'pagos registrados'} contra esta cuenta`
      : 'Sin movimientos de pago al corte',
    '#0f766e',
  )

  if (abonosVigentes.length === 0) {
    doc.setFillColor('#fafaf9')
    doc.setDrawColor('#d6d3d1').setLineWidth(0.25)
    doc.roundedRect(V_IZQ, y, V_ANCHO, 13, 1.2, 1.2, 'FD')
    doc.setFont('helvetica', 'italic').setFontSize(7.8).setTextColor(GRIS)
    doc.text(
      'No se han registrado abonos para esta cuenta a la fecha de corte. El saldo total permanece pendiente.',
      V_IZQ + V_ANCHO / 2,
      y + 7.6,
      { align: 'center' },
    )
    y += 17
  } else {
    const colsAb = [
      { titulo: 'FECHA', ancho: 21, align: 'left' as const },
      { titulo: 'MONTO PAGADO', ancho: 30, align: 'right' as const },
      { titulo: 'TASA', ancho: 26, align: 'right' as const },
      { titulo: 'ABONADO', ancho: 26, align: 'right' as const },
      { titulo: 'SALDO', ancho: 26, align: 'right' as const },
      { titulo: 'REFERENCIA / NOTA', ancho: 49, align: 'left' as const },
    ]
    const xsAb: number[] = []
    let cx = V_IZQ
    for (const col of colsAb) {
      xsAb.push(cx)
      cx += col.ancho
    }
    const PAD = 2.2
    const yAbInicio = y
    doc.setFillColor(ROTULO)
    doc.rect(V_IZQ, y, V_ANCHO, 7.2, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor('#ffffff')
    colsAb.forEach((col, i) => {
      const x = col.align === 'right' ? xsAb[i] + col.ancho - PAD : xsAb[i] + PAD
      doc.text(col.titulo, x, y + 4.8, { align: col.align })
    })
    y += 7.2

    let saldoCorrido = c.monto
    abonosVigentes.forEach((a, idx) => {
      saldoCorrido = Math.max(0, saldoCorrido - a.monto_en_moneda_cuenta)
      const refNota = [a.referencia ? `Ref. ${a.referencia}` : null, a.nota].filter(Boolean).join(' · ') || '—'
      doc.setFont('helvetica', 'normal').setFontSize(7.0)
      const lineasRef = (doc.splitTextToSize(refNota, colsAb[5].ancho - PAD * 2) as string[]).slice(0, 2)
      const altoF = Math.max(7.2, 3.4 + lineasRef.length * 3.0)

      if (y + altoF > V_ABAJO - 10) {
        doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
        doc.rect(V_IZQ, yAbInicio, V_ANCHO, y - yAbInicio)
        doc.addPage()
        y = V_ARRIBA
      }

      if (idx % 2 === 1) {
        doc.setFillColor(FILA_ALTERNA)
        doc.rect(V_IZQ, y, V_ANCHO, altoF, 'F')
      }
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(V_IZQ, y + altoF, V_DER, y + altoF)

      doc.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(TINTA)
      doc.text(fechaCorta(a.fecha), xsAb[0] + PAD, y + 4.5)

      doc.setTextColor('#374151')
      textoUnaLinea(doc, fmtMon(a.moneda, a.monto), xsAb[1] + colsAb[1].ancho - PAD, y + 4.5, colsAb[1].ancho - PAD * 2, 7.3, 'normal', 'right', 5.6)

      doc.setTextColor(GRIS)
      textoUnaLinea(
        doc,
        a.tasa ? `Bs ${formatoTasa(a.tasa)}` : '—',
        xsAb[2] + colsAb[2].ancho - PAD,
        y + 4.5,
        colsAb[2].ancho - PAD * 2,
        7.0,
        'normal',
        'right',
        5.6,
      )

      doc.setTextColor('#0f766e')
      textoUnaLinea(
        doc,
        fmtMon(c.moneda, a.monto_en_moneda_cuenta),
        xsAb[3] + colsAb[3].ancho - PAD,
        y + 4.5,
        colsAb[3].ancho - PAD * 2,
        7.5,
        'bold',
        'right',
        5.8,
      )

      doc.setTextColor(TINTA)
      textoUnaLinea(
        doc,
        fmtMon(c.moneda, saldoCorrido),
        xsAb[4] + colsAb[4].ancho - PAD,
        y + 4.5,
        colsAb[4].ancho - PAD * 2,
        7.5,
        'bold',
        'right',
        5.8,
      )

      doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor('#374151')
      doc.text(lineasRef, xsAb[5] + PAD, y + 4.4, { lineHeightFactor: 1.2 })
      y += altoF
    })

    // Fila de cierre de abonos
    const altoTot = 7.6
    doc.setFillColor('#f5efe9')
    doc.rect(V_IZQ, y, V_ANCHO, altoTot, 'F')
    doc.setDrawColor(MARCA).setLineWidth(0.35)
    doc.line(V_IZQ, y, V_DER, y)

    doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(MARCA)
    doc.text('RESUMEN DE AMORTIZACIÓN', V_IZQ + PAD, y + 5.1)
    doc.setTextColor('#0f766e')
    textoUnaLinea(doc, fmtMon(c.moneda, c.abonado), xsAb[3] + colsAb[3].ancho - PAD, y + 5.1, colsAb[3].ancho - PAD * 2, 7.8, 'bold', 'right', 5.8)
    doc.setTextColor(MARCA)
    textoUnaLinea(doc, fmtMon(c.moneda, c.saldo), xsAb[4] + colsAb[4].ancho - PAD, y + 5.1, colsAb[4].ancho - PAD * 2, 8.0, 'bold', 'right', 5.8)
    doc.setFont('helvetica', 'normal').setFontSize(6.6).setTextColor(GRIS)
    doc.text(`Saldo pendiente (${cifra(100 - pctAbonado)} %)`, xsAb[5] + PAD, y + 5.1)
    y += altoTot

    doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.rect(V_IZQ, yAbInicio, V_ANCHO, y - yAbInicio)
  }

  // Pie numerado vertical
  const paginas = doc.getNumberOfPages()
  const izqPie = `Estado de Cuenta por Pagar (${c.numero}) · Emitido por ${d.emitidoPor || 'Sistema'} · ${fechaLarga(d.momento)}`
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i)
    doc.setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.line(V_IZQ, V_PIE - 3.4, V_DER, V_PIE - 3.4)
    doc.setFont('helvetica', 'normal').setFontSize(6.7).setTextColor(GRIS)
    doc.text(ajustar(doc, izqPie, V_ANCHO - 26), V_IZQ, V_PIE)
    doc.setFont('helvetica', 'bold').setFontSize(6.9).setTextColor(ROTULO)
    doc.text(`Página ${i} de ${paginas}`, V_DER, V_PIE, { align: 'right' })
  }

  doc.setProperties({ title: `Estado de cuenta ${c.numero} — ${c.proveedor}` })
  return {
    blob: doc.output('blob'),
    nombre: `cuenta-${c.numero.toLowerCase()}.pdf`,
  }
}

/* ───────────────────────────────────────────────────────────────────────────
   3. INFORME GLOBALIZADO CALCULADO A USDT BINANCE (A4 HORIZONTAL · 265 mm)
   ─────────────────────────────────────────────────────────────────────────── */

export async function armarPorPagarUsdtPdf(d: DatosPorPagarPdf): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = d.conLogo ? await logoComoImagen(600, false) : ''
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })

  const TEAL = '#0f766e'
  const filas = d.cuentas.filter((c) => c.estado !== 'ANULADA' && (d.conPagadas || c.estado !== 'PAGADA'))
  const vivas = filas.filter((c) => c.estado !== 'PAGADA')

  const abonosDe = new Map<number, AbonoPorPagar[]>()
  for (const a of d.abonos) {
    if (a.anulado_en) continue
    abonosDe.set(a.cuenta_id, [...(abonosDe.get(a.cuenta_id) ?? []), a])
  }

  const tasasMapa: TasasPorPagarDisponibles = d.tasas ?? {
    USD_BCV: d.tasa?.tasa ?? null,
    EUR_BCV: null,
    USDT_BINANCE: null,
  }
  const tUsdt = tasasMapa.USDT_BINANCE && tasasMapa.USDT_BINANCE > 0 ? tasasMapa.USDT_BINANCE : null

  const calcularUsdt = (c: CuentaPorPagar, montoEnMonedaCuenta: number) => {
    const tFila = resolverTasaPorPagar(c.tipo_tasa, c.tasa_manual, tasasMapa)
    const ambos = enAmbas(c.moneda, montoEnMonedaCuenta, tFila)
    const usdt =
      c.tipo_tasa === 'USDT_BINANCE' && c.moneda === 'USD'
        ? montoEnMonedaCuenta
        : ambos.bs != null && tUsdt
          ? ambos.bs / tUsdt
          : null
    return { tFila, bs: ambos.bs, nominalUsd: ambos.usd, usdt }
  }

  let totalBs = 0
  let totalNominalUsd = 0
  let totalUsdt = 0
  let totalAbonadoUsdt = 0
  let totalCompleto = Boolean(tUsdt)
  let conAbonos = 0

  for (const c of vivas) {
    const res = calcularUsdt(c, c.saldo)
    if (res.bs == null || res.usdt == null) totalCompleto = false
    totalBs += res.bs ?? 0
    totalNominalUsd += res.nominalUsd ?? 0
    totalUsdt += res.usdt ?? 0
    if (c.abonado > 0) {
      const abRes = calcularUsdt(c, c.abonado)
      totalAbonadoUsdt += abRes.usdt ?? 0
    }
    if (c.estado === 'ABONADA') conAbonos++
  }

  const brecha = totalNominalUsd - totalUsdt
  const pctBrecha = totalNominalUsd > 0 ? (brecha / totalNominalUsd) * 100 : 0

  const nuevaPagina = () => {
    doc.addPage()
    return cabeceraContinuacion(doc, logo, d)
  }

  // Cabecera ejecutiva con acento USDT Binance
  const y0 = ARRIBA
  const ANCHO_CAJA = 92
  const xCaja = DER - ANCHO_CAJA
  const LADO_LOGO = 20
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', IZQ, y0 - 0.5, LADO_LOGO, LADO_LOGO)
    } catch {
      /* continúa sin logo */
    }
  }
  const xTexto = logo ? IZQ + LADO_LOGO + 4.2 : IZQ
  const anchoNombre = xCaja - xTexto - 6

  doc.setTextColor(MARCA)
  textoUnaLinea(
    doc,
    (d.empresa.razonSocial || 'MINERIA INTERNACIONAL TS, C.A.').toUpperCase(),
    xTexto,
    y0 + 4.8,
    anchoNombre,
    14.5,
    'bold',
    'left',
    10,
  )
  doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor(ROTULO)
  doc.text(
    ajustar(doc, `${(d.empresa.actividad || 'PRODUCCIÓN DE AGREGADOS').toUpperCase()} · CONSOLIDADO EN USDT BINANCE`, anchoNombre),
    xTexto,
    y0 + 9.4,
  )
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
  doc.text(`RIF: ${documento(d.empresa.rif)}`, xTexto, y0 + 13.7)
  let bajoIzq = y0 + 13.7
  if (d.empresa.domicilio) {
    doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
    doc.text(ajustar(doc, d.empresa.domicilio.toUpperCase(), anchoNombre), xTexto, y0 + 17.5)
    bajoIzq = y0 + 17.5
  }
  bajoIzq = Math.max(bajoIzq, y0 + LADO_LOGO - 0.5)

  const fechaHoraCorte = fechaLarga(d.momento)
  const filasControl: Array<{ etiqueta: string; valor: string; destacado?: boolean }> = [
    { etiqueta: 'EMITIDO', valor: fechaHoraCorte, destacado: true },
    { etiqueta: 'EMITIDO POR', valor: (d.emitidoPor || 'Sistema').toUpperCase() },
    {
      etiqueta: 'TASA USDT BINANCE',
      valor: tUsdt ? `Bs ${formatoTasa(tUsdt)} / USDT` : 'Sin tasa USDT',
      destacado: true,
    },
    {
      etiqueta: 'REF. BCV',
      valor: [
        tasasMapa.USD_BCV ? `$ ${formatoTasa(tasasMapa.USD_BCV)}` : null,
        tasasMapa.EUR_BCV ? `€ ${formatoTasa(tasasMapa.EUR_BCV)}` : null,
      ]
        .filter(Boolean)
        .join(' · ') || '—',
    },
  ]

  const ALTO_CAB = 6.2
  const ALTO_F = 4.6
  const altoCaja = ALTO_CAB + filasControl.length * ALTO_F + 2.0
  const yCaja = y0 - 0.5

  doc.setFillColor('#f5fafa')
  doc.setDrawColor('#b5d6d3').setLineWidth(0.28)
  doc.roundedRect(xCaja, yCaja, ANCHO_CAJA, altoCaja, 1.3, 1.3, 'FD')
  doc.setFillColor(TEAL)
  doc.rect(xCaja, yCaja, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor('#ffffff')
  doc.text('CUENTAS POR PAGAR · GLOBAL USDT BINANCE', xCaja + ANCHO_CAJA / 2, yCaja + 4.3, {
    align: 'center',
  })

  let yFila = yCaja + ALTO_CAB + 3.6
  filasControl.forEach((f, idx) => {
    if (idx > 0) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(xCaja + 2.8, yFila - 3.1, DER - 2.8, yFila - 3.1)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 2.8, yFila)
    doc.setTextColor(f.destacado ? TEAL : TINTA)
    textoUnaLinea(doc, f.valor, DER - 2.8, yFila, ANCHO_CAJA - 32, f.destacado ? 7.3 : 6.9, 'bold', 'right', 5.5)
    yFila += ALTO_F
  })

  let y = Math.max(bajoIzq + 2.4, yCaja + altoCaja + 2.0)
  doc.setDrawColor(TEAL).setLineWidth(0.7)
  doc.line(IZQ, y, DER, y)
  y += 3.6

  // ── 3 Tarjetas KPI USDT ──
  y = pintarTarjetasKpi(doc, y, [
    {
      acento: TEAL,
      titulo: 'Total global en USDT Binance',
      valor: totalCompleto ? `${cifra(totalUsdt)} USDT` : 'Sin tasa USDT',
      linea1: `${vivas.length} ${vivas.length === 1 ? 'cuenta pendiente' : 'cuentas pendientes'}${conAbonos > 0 ? ` · ${conAbonos} con abonos` : ''}`,
      linea2: 'Fondeo real requerido en USDT a tasa Binance P2P',
    },
    {
      acento: MARCA,
      titulo: 'Equivalente en bolívares',
      valor: totalCompleto ? `Bs ${cifra(totalBs)}` : 'Sin tasa',
      linea1: 'Suma de obligaciones según la tasa de cada cuenta',
      linea2: tUsdt ? `Dividido entre Bs ${formatoTasa(tUsdt)} / USDT` : 'Sin tasa USDT registrada',
    },
    {
      acento: ROTULO,
      titulo: 'Diferencia frente a nominal ($)',
      valor:
        totalCompleto && totalNominalUsd > 0
          ? `${brecha >= 0 ? '-' : '+'} $ ${cifra(Math.abs(brecha))} (${cifra(Math.abs(pctBrecha))} %)`
          : '—',
      linea1: `Nominal: $ ${cifra(totalNominalUsd)} · Real: ${cifra(totalUsdt)} USDT`,
      linea2: 'Brecha cambiaria entre tasa de deuda y USDT Binance',
    },
  ])

  // ── Tabla global USDT (265 mm exactos) ──
  y = tituloSeccion(
    doc,
    y,
    'Detalle consolidado valorado a USDT Binance',
    'Cada deuda se expresa en bolívares a su tasa asignada y se convierte a USDT reales según la tasa Binance del corte',
    TEAL,
  )

  const cols = [
    { titulo: 'N.º / FECHA', ancho: 24, align: 'left' as const },
    { titulo: 'PROVEEDOR / CONCEPTO', ancho: 46, align: 'left' as const },
    { titulo: 'DESCRIPCIÓN Y OBSERVACIÓN', ancho: 68, align: 'left' as const },
    { titulo: 'FORMA DE PAGO', ancho: 25, align: 'center' as const },
    { titulo: 'ESTADO', ancho: 19, align: 'center' as const },
    { titulo: 'ABONADO', ancho: 22, align: 'right' as const },
    { titulo: 'MONTO BS', ancho: 31, align: 'right' as const },
    { titulo: 'TOTAL USDT', ancho: 30, align: 'right' as const },
  ]
  const xs: number[] = []
  let cursor = IZQ
  for (const col of cols) {
    xs.push(cursor)
    cursor += col.ancho
  }

  const PAD_X = 2.4
  const ALTO_CAB_T = 7.4
  let yInicioTramo = y

  const pintarCabTabla = () => {
    doc.setFillColor(TEAL)
    doc.rect(IZQ, y, ANCHO, ALTO_CAB_T, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(6.7).setTextColor('#ffffff')
    cols.forEach((col, i) => {
      const x =
        col.align === 'right'
          ? xs[i] + col.ancho - PAD_X
          : col.align === 'center'
            ? xs[i] + col.ancho / 2
            : xs[i] + PAD_X
      doc.text(col.titulo, x, y + 4.9, { align: col.align })
    })
    y += ALTO_CAB_T
  }
  const cerrarMarco = (yFin: number) => {
    doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.rect(IZQ, yInicioTramo, ANCHO, yFin - yInicioTramo)
  }

  pintarCabTabla()

  filas.forEach((c, idx) => {
    const pagada = c.estado === 'PAGADA'
    const montoFila = pagada ? c.monto : c.saldo
    const res = calcularUsdt(c, montoFila)
    const susAbonos = abonosDe.get(c.id) ?? []

    doc.setFont('helvetica', 'bold').setFontSize(7.5)
    const lineasProv = (doc.splitTextToSize(c.proveedor, cols[1].ancho - PAD_X * 2) as string[]).slice(0, 2)
    const metaProv: string[] = []
    if (!c.sin_factura && c.numero_factura) metaProv.push(`Fact. ${c.numero_factura}`)
    if (susAbonos.length > 0) {
      const detalleAb = susAbonos
        .map((a) => `${a.moneda === 'USD' ? '$' : 'Bs '}${cifra(a.monto)} (${fechaCorta(a.fecha)})`)
        .join(', ')
      doc.setFont('helvetica', 'normal').setFontSize(6.2)
      metaProv.push(...(doc.splitTextToSize(`Abonos: ${detalleAb}`, cols[1].ancho - PAD_X * 2) as string[]).slice(0, 2))
    }

    doc.setFont('helvetica', 'normal').setFontSize(7.2)
    const lineasDesc = (doc.splitTextToSize(c.descripcion, cols[2].ancho - PAD_X * 2) as string[]).slice(0, 4)
    const lineasObs =
      c.observacion && !c.observacion.startsWith('CARGA INICIAL')
        ? (() => {
            doc.setFont('helvetica', 'italic').setFontSize(6.2)
            return (doc.splitTextToSize(c.observacion, cols[2].ancho - PAD_X * 2) as string[]).slice(0, 2)
          })()
        : []

    const altoCol1 = 2.6 + lineasProv.length * 3.0 + metaProv.length * 2.5
    const altoCol2 = 2.6 + lineasDesc.length * 2.85 + (lineasObs.length > 0 ? 0.6 + lineasObs.length * 2.4 : 0)
    const altoFila = Math.max(9.8, altoCol1, altoCol2)

    if (y + altoFila > ABAJO - (idx === filas.length - 1 ? 10 : 0)) {
      cerrarMarco(y)
      y = nuevaPagina()
      yInicioTramo = y
      pintarCabTabla()
    }

    if (pagada) {
      doc.setFillColor('#eef7f0')
      doc.rect(IZQ, y, ANCHO, altoFila, 'F')
    } else if (idx % 2 === 1) {
      doc.setFillColor(FILA_ALTERNA)
      doc.rect(IZQ, y, ANCHO, altoFila, 'F')
    }
    doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
    doc.line(IZQ, y + altoFila, DER, y + altoFila)

    // Col 0
    doc.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(TEAL)
    doc.text(`${String(idx + 1).padStart(2, '0')} · ${c.numero}`, xs[0] + PAD_X, y + 4.3)
    doc.setFont('helvetica', 'normal').setFontSize(6.3).setTextColor(GRIS)
    doc.text(fechaCorta(c.fecha), xs[0] + PAD_X, y + 7.6)

    // Col 1
    let yp = y + 4.2
    doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(TINTA)
    doc.text(lineasProv, xs[1] + PAD_X, yp, { lineHeightFactor: 1.22 })
    yp += lineasProv.length * 3.0
    doc.setFont('helvetica', 'normal').setFontSize(6.2).setTextColor(GRIS)
    metaProv.forEach((m) => {
      doc.text(ajustar(doc, m, cols[1].ancho - PAD_X * 2), xs[1] + PAD_X, yp)
      yp += 2.5
    })

    // Col 2
    let yd = y + 4.2
    doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor('#374151')
    doc.text(lineasDesc, xs[2] + PAD_X, yd, { lineHeightFactor: 1.22 })
    if (lineasObs.length > 0) {
      yd += lineasDesc.length * 2.85 + 0.6
      doc.setFont('helvetica', 'italic').setFontSize(6.2).setTextColor(GRIS)
      doc.text(lineasObs, xs[2] + PAD_X, yd, { lineHeightFactor: 1.18 })
    }

    // Col 3: Forma de pago
    const xTasa = xs[3] + cols[3].ancho / 2
    pintarPastillaCentrada(
      doc,
      etiquetaTipoTasa(c.tipo_tasa, true),
      xTasa,
      y + 5.0,
      cols[3].ancho - 3,
      estiloTasa(c.tipo_tasa ?? 'USD_BCV'),
    )
    doc.setFont('helvetica', 'normal').setFontSize(6.0).setTextColor(GRIS)
    doc.text(res.tFila ? `Bs ${formatoTasa(res.tFila)}` : 'sin tasa', xTasa, y + 8.5, { align: 'center' })

    // Col 4: Estado
    const st = estiloEstado(c.estado)
    pintarPastillaCentrada(doc, st.etiqueta, xs[4] + cols[4].ancho / 2, y + 5.4, cols[4].ancho - 2.5, st)

    // Col 5: Abonado
    const yMonto = y + 5.2
    if (c.abonado > 0) {
      doc.setTextColor(TEAL)
      textoUnaLinea(
        doc,
        c.moneda === 'USD' ? `$ ${cifra(c.abonado)}` : `Bs ${cifra(c.abonado)}`,
        xs[5] + cols[5].ancho - PAD_X,
        yMonto,
        cols[5].ancho - PAD_X * 2,
        7.6,
        'bold',
        'right',
        5.8,
      )
      doc.setFont('helvetica', 'normal').setFontSize(5.9).setTextColor(GRIS)
      doc.text(
        `de ${c.moneda === 'USD' ? `$ ${cifra(c.monto)}` : `Bs ${cifra(c.monto)}`}`,
        xs[5] + cols[5].ancho - PAD_X,
        yMonto + 3.3,
        { align: 'right' },
      )
    } else {
      doc.setFont('helvetica', 'normal').setFontSize(7.6).setTextColor(GRIS)
      doc.text('—', xs[5] + cols[5].ancho - PAD_X, yMonto, { align: 'right' })
    }

    // Col 6: Monto Bs
    doc.setTextColor('#374151')
    textoUnaLinea(
      doc,
      res.bs == null ? 'sin tasa' : `Bs ${cifra(res.bs)}`,
      xs[6] + cols[6].ancho - PAD_X,
      yMonto,
      cols[6].ancho - PAD_X * 2,
      7.7,
      'normal',
      'right',
      5.8,
    )

    // Col 7: Total USDT + nominal debajo si difiere
    doc.setTextColor(TEAL)
    textoUnaLinea(
      doc,
      res.usdt == null ? 'sin tasa' : `${cifra(res.usdt)} USDT`,
      xs[7] + cols[7].ancho - PAD_X,
      yMonto,
      cols[7].ancho - PAD_X * 2,
      8.3,
      'bold',
      'right',
      6.0,
    )
    if (c.tipo_tasa !== 'USDT_BINANCE' && res.nominalUsd != null) {
      doc.setFont('helvetica', 'normal').setFontSize(5.9).setTextColor(GRIS)
      doc.text(`nom. $ ${cifra(res.nominalUsd)}`, xs[7] + cols[7].ancho - PAD_X, yMonto + 3.3, { align: 'right' })
    }

    y += altoFila
  })

  // Fila de Totales USDT
  const altoTot = 8.6
  if (y + altoTot > ABAJO) {
    cerrarMarco(y)
    y = nuevaPagina()
    yInicioTramo = y
    pintarCabTabla()
  }

  doc.setFillColor('#eef7f6')
  doc.rect(IZQ, y, ANCHO, altoTot, 'F')
  doc.setDrawColor(TEAL).setLineWidth(0.42)
  doc.line(IZQ, y, DER, y)

  doc.setFont('helvetica', 'bold').setFontSize(8.2).setTextColor(TEAL)
  doc.text(
    `TOTAL GLOBAL A LIQUIDAR EN USDT BINANCE (${vivas.length} ${vivas.length === 1 ? 'CUENTA' : 'CUENTAS'})`,
    IZQ + PAD_X,
    y + 5.7,
  )

  if (totalAbonadoUsdt > 0) {
    doc.setTextColor(TEAL)
    textoUnaLinea(
      doc,
      `${cifra(totalAbonadoUsdt)} USDT`,
      xs[5] + cols[5].ancho - PAD_X,
      y + 5.7,
      cols[5].ancho - PAD_X * 2,
      7.4,
      'bold',
      'right',
      5.6,
    )
  }

  doc.setTextColor(TINTA)
  textoUnaLinea(
    doc,
    totalCompleto ? `Bs ${cifra(totalBs)}` : 'sin tasa',
    xs[6] + cols[6].ancho - PAD_X,
    y + 5.7,
    cols[6].ancho - PAD_X * 2,
    8.5,
    'bold',
    'right',
    6.0,
  )
  doc.setTextColor(TEAL)
  textoUnaLinea(
    doc,
    totalCompleto ? `${cifra(totalUsdt)} USDT` : 'sin tasa',
    xs[7] + cols[7].ancho - PAD_X,
    y + 5.7,
    cols[7].ancho - PAD_X * 2,
    8.9,
    'bold',
    'right',
    6.0,
  )
  y += altoTot
  cerrarMarco(y)

  // Nota técnica
  y += 3.8
  doc.setFont('helvetica', 'italic').setFontSize(6.7).setTextColor(GRIS)
  const nota = [
    tUsdt
      ? `Cálculo globalizado a tasa USDT Binance: Bs ${formatoTasa(tUsdt)} por USDT (fórmula: Monto en Bs ÷ Tasa USDT Binance; las deudas directas en USDT se mantienen al 100 %).`
      : 'No hay tasa USDT Binance disponible para calcular el consolidado.',
    `Nominal total de cuentas: $ ${cifra(totalNominalUsd)}.`,
    d.conPagadas ? 'Las cuentas pagadas se muestran en verde y no suman al total.' : '',
  ]
    .filter(Boolean)
    .join(' ')
  doc.text(doc.splitTextToSize(nota, ANCHO) as string[], IZQ, y, { lineHeightFactor: 1.22 })

  pintarPies(doc, d)

  doc.setProperties({ title: 'Cuentas pendientes por pagar — Global USDT Binance' })
  return { blob: doc.output('blob'), nombre: d.nombreArchivo }
}
