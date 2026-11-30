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
