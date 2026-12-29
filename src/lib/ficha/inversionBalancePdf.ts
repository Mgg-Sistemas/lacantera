import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { ajustar } from '@/lib/ficha/hoja'
import {
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  fechaCorta,
  fechaLarga,
  type EmpresaPapel,
} from '@/lib/ficha/papel'
import { dinero, dolares } from '@/lib/formato'
import {
  nombreArchivoInversion,
  type CategoriaProyeccion,
  type FilaCruceInversion,
  type ProyeccionInversion,
  type ResumenBalanceInversion,
  type ResumenOperacionInversion,
} from '@/lib/inversionBalance'

/*
  REPORTE EJECUTIVO DE INVERSIÓN, BALANCE Y CRUCE

  Consolida en un solo PDF A4:
  - Cuánto hay (saldos reales por cuenta y moneda)
  - Cuánto se gastó (compras, nómina y gastos operativos sin repetir)
  - Cuánto dinero se ha invertido (aportes en caja y transferencias externas)
  - Cuánto quedó (flujo operativo, posición neta y cruce vs. inversión)
  - Hoja de cruce línea por línea para auditoría contable

  Regla de papel: lo que se apaga no deja rastro y queda en el nombre del archivo.
*/

type Doc = import('jspdf').jsPDF

const IZQ = 16
const DER = 194
const ANCHO_UTIL = DER - IZQ
const ARRIBA = 16
const ABAJO = 279
const PIE = 281

const VERDE = '#166534'
const ROJO = '#991b1b'
const AMBAR = '#92400e'

const ETIQUETA_ORIGEN: Record<FilaCruceInversion['origen'], string> = {
  APORTE_CAJA: 'Inversión (caja)',
  APORTE_EXTERNO: 'Inversión (ext.)',
  INGRESO_VENTA: 'Venta cobrada',
  POR_COBRAR: 'Por cobrar',
  COMPRA: 'Compra',
  NOMINA: 'Nómina',
  GASTO: 'Gasto',
}

function textoEnUnaLinea(
  doc: Doc,
  texto: string,
  x: number,
  y: number,
  maxAncho: number,
  sizeBase: number,
  peso: 'normal' | 'bold' = 'normal',
  align: 'left' | 'right' | 'center' = 'left',
  sizeMin = 5.6,
): void {
  doc.setFont('helvetica', peso)
  let s = sizeBase
  doc.setFontSize(s)
  while (s > sizeMin && doc.getTextWidth(texto) > maxAncho) {
    s = Math.max(sizeMin, s - 0.25)
    doc.setFontSize(s)
  }
  doc.text(ajustar(doc, texto, maxAncho), x, y, { align })
}

function cabeceraContinuacion(
  doc: Doc,
  logo: string,
  razonSocial: string,
  desde: string,
  hasta: string,
): number {
  const y = ARRIBA
  let xTexto = IZQ
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', IZQ, y, 9, 9)
      xTexto = IZQ + 12
    } catch {
      xTexto = IZQ
    }
  }
  doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(MARCA)
  doc.text(ajustar(doc, razonSocial.toUpperCase(), 95), xTexto, y + 3.8)
  doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
  doc.text('REPORTE DE INVERSIÓN Y BALANCE (CONT.)', xTexto, y + 7.6)

  doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
  doc.text(`${fechaCorta(desde)} al ${fechaCorta(hasta)}`, DER, y + 5.8, { align: 'right' })

  doc.setDrawColor(MARCA).setLineWidth(0.55)
  doc.line(IZQ, y + 11, DER, y + 11)
  return y + 15.5
}

function tituloSeccion(
  doc: Doc,
  y: number,
  titulo: string,
  subtitulo: string,
  acento = MARCA,
): number {
  doc.setFillColor(acento)
  doc.rect(IZQ, y + 0.5, 2.5, subtitulo ? 7.2 : 4.6, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(9.1).setTextColor('#1c1917')
  doc.text(titulo, IZQ + 4.8, y + 4)
  if (subtitulo) {
    doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
    doc.text(ajustar(doc, subtitulo, ANCHO_UTIL - 6), IZQ + 4.8, y + 7.5)
    return y + 10.2
  }
  return y + 7
}

const ETIQUETA_CAT_PROY: Record<CategoriaProyeccion, string> = {
  TECNICO: 'Técnico',
  AMBIENTAL_LEGAL: 'Ambiental / Legal',
  FLOTA_CAMION: 'Camión / Flota',
  OTRO: 'Otro',
}

const decimal2 = new Intl.NumberFormat('es-VE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const cantTexto = (v: number): string =>
  Number.isInteger(v) ? v.toLocaleString('es-VE') : decimal2.format(v)

export interface OpcionesPdfInversion {
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
  desde: string
  hasta: string
  tituloReunion?: string
  resumen: ResumenBalanceInversion
  operacion?: ResumenOperacionInversion | null
  proyeccion?: ProyeccionInversion | null
  conLogo: boolean
  conSaldos: boolean
  conAportes: boolean
  conCruce: boolean
  conOperacion?: boolean
  conProyeccion?: boolean
  incluirCompras: boolean
  incluirNomina: boolean
  incluirGastos: boolean
}

export async function armarReporteInversionBalance(
  d: OpcionesPdfInversion,
): Promise<ArchivoArmado> {
  const titulo = 'Reporte de Inversión y Balance'
  const { jsPDF } = await import('jspdf')
  const logo = d.conLogo ? await logoComoImagen(600, false) : ''
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const r = d.resumen

  let y = ARRIBA

  // Membrete
  const LADO_LOGO = 19
  const ANCHO_CAJA = 68
  const xCaja = DER - ANCHO_CAJA
  const xTexto = logo ? IZQ + LADO_LOGO + 4 : IZQ
  const anchoNombre = Math.max(40, xCaja - 5 - xTexto)

  if (logo) {
    try {
      doc.addImage(logo, 'PNG', IZQ, y, LADO_LOGO, LADO_LOGO)
    } catch {
      // Sin logo si falla la inserción.
    }
  }

  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(MARCA)
  textoEnUnaLinea(doc, d.empresa.razonSocial.toUpperCase(), xTexto, y + 5.5, anchoNombre, 11, 'bold', 'left', 8)

  let yIzq = y + 6.2
  if (d.empresa.actividad) {
    doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(ROTULO)
    doc.text(ajustar(doc, d.empresa.actividad.toUpperCase(), anchoNombre), xTexto, yIzq + 3.8)
    yIzq += 4.3
  }
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
  doc.text(`RIF: ${d.empresa.rif}`, xTexto, yIzq + 4.2)
  yIzq = Math.max(yIzq + 6, logo ? y + LADO_LOGO : y + 17)

  const filasCaja = [
    ...(d.tituloReunion?.trim()
      ? [{ etiqueta: 'INFORME', valor: d.tituloReunion.trim() }]
      : []),
    { etiqueta: 'PERÍODO', valor: `${fechaCorta(d.desde)} – ${fechaCorta(d.hasta)}` },
    { etiqueta: 'EMITIDO', valor: fechaLarga(d.momento) },
    { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || 'Sistema' },
  ]
  const ALTO_CAB = 6.8
  const ALTO_FILA = 5.1
  const altoCaja = ALTO_CAB + filasCaja.length * ALTO_FILA + 2.2
  doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.3)
  doc.roundedRect(xCaja, y - 0.4, ANCHO_CAJA, altoCaja, 1.4, 1.4, 'FD')
  doc.setFillColor(MARCA)
  doc.rect(xCaja, y - 0.4, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(7.7).setTextColor('#FFFFFF')
  doc.text('INVERSIÓN Y BALANCE GENERAL', xCaja + ANCHO_CAJA / 2, y + 4.2, { align: 'center' })

  let yF = y + ALTO_CAB + 4
  filasCaja.forEach((f, idx) => {
    if (idx > 0) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(xCaja + 3, yF - 3.5, DER - 3, yF - 3.5)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 3, yF)
    doc.setTextColor(TINTA)
    textoEnUnaLinea(doc, f.valor, DER - 3, yF, ANCHO_CAJA - 24, 6.9, 'bold', 'right', 5.6)
    yF += ALTO_FILA
  })

  y = Math.max(yIzq, y + altoCaja) + 3.5
  doc.setDrawColor(MARCA).setLineWidth(0.7)
  doc.line(IZQ, y, DER, y)
  y += 4.5

  // 4 KPI Cards
  const tarjetas = [
    ...(d.conSaldos
      ? [
          {
            acento: '#15803d',
            titulo: 'CUÁNTO HAY (CAJA)',
            valor: dolares(r.saldoCuentasUsd),
            sub: `Posición neta: ${dolares(r.posicionNetaUsd)}`,
            color: VERDE,
          },
        ]
      : []),
    {
      acento: MARCA,
      titulo: 'CUÁNTO SE GASTÓ',
      valor: dolares(r.totalGastadoCruceUsd),
      sub: [
        d.incluirCompras ? 'Compras' : null,
        d.incluirNomina ? 'Nómina' : null,
        d.incluirGastos ? 'Gastos' : null,
      ]
        .filter(Boolean)
        .join(' + ') || 'Sin bloques',
      color: '#1c1917',
    },
    ...(d.conAportes
      ? [
          {
            acento: '#d97706',
            titulo: 'DINERO INVERTIDO',
            valor: dolares(r.totalInvertidoUsd),
            sub: `Caja: ${dolares(r.aportesEnCajaUsd)} · Ext.: ${dolares(r.aportesExternosUsd)}`,
            color: AMBAR,
          },
        ]
      : []),
    {
      acento: r.resultadoCruceUsd >= 0 ? '#15803d' : '#dc2626',
      titulo: 'CUÁNTO QUEDÓ',
      valor: dolares(r.resultadoCruceUsd),
      sub: `Cobrado: ${dolares(r.ventasCobradasUsd)}`,
      color: r.resultadoCruceUsd >= 0 ? VERDE : ROJO,
    },
  ]

  const GAP = 3.5
  const anchoCard = (ANCHO_UTIL - GAP * (tarjetas.length - 1)) / tarjetas.length
  const altoCard = 20
  tarjetas.forEach((t, i) => {
    const x = IZQ + i * (anchoCard + GAP)
    doc.setFillColor('#ffffff').setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.roundedRect(x, y, anchoCard, altoCard, 1.4, 1.4, 'FD')
    doc.setFillColor(t.acento)
    doc.rect(x, y, anchoCard, 1.6, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(6.2).setTextColor(GRIS)
    doc.text(t.titulo, x + 3, y + 5.6)
    doc.setTextColor(t.color)
    textoEnUnaLinea(doc, t.valor, x + 3, y + 11.8, anchoCard - 6, 11, 'bold', 'left', 7.2)
    doc.setFont('helvetica', 'normal').setFontSize(6.3).setTextColor(GRIS)
    doc.text(ajustar(doc, t.sub, anchoCard - 6), x + 3, y + 16.8)
  })
  y += altoCard + 6

  let seccion = 1

  // Sección Saldos actuales por moneda
  if (d.conSaldos) {
    y = tituloSeccion(
      doc,
      y,
      `${seccion}. Balance actual (saldos y pendientes)`,
      'Saldos reales en bancos/cajas hoy, más por cobrar y menos por pagar',
      '#15803d',
    )
    seccion += 1

    const filasBalance = [
      ...r.saldoPorMoneda.map((m) => ({
        etiqueta: `Saldo en cuentas (${m.moneda})`,
        valor: `${dinero(m.moneda, m.saldo)}  (≈ ${dolares(m.saldoUsd)})`,
        dest: false,
      })),
      {
        etiqueta: 'Cuentas por cobrar (facturas + notas sin factura)',
        valor: `+ ${dolares(r.porCobrarTotalUsd)}`,
        dest: false,
      },
      {
        etiqueta: 'Cuentas por pagar (USD)',
        valor: `− ${dolares(r.porPagarUsd)}`,
        dest: false,
      },
      {
        etiqueta: 'POSICIÓN NETA ESTIMADA (USD)',
        valor: dolares(r.posicionNetaUsd),
        dest: true,
      },
    ]

    filasBalance.forEach((f, idx) => {
      const h = f.dest ? 7.8 : 6.4
      doc.setFillColor(f.dest ? '#dcfce7' : idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
      doc.setDrawColor(HAIRLINE).setLineWidth(0.22)
      doc.rect(IZQ, y, ANCHO_UTIL, h, 'FD')
      doc.setFont('helvetica', f.dest ? 'bold' : 'normal').setFontSize(f.dest ? 8 : 7.4)
      doc.setTextColor(f.dest ? VERDE : TINTA)
      doc.text(f.etiqueta, IZQ + 3, y + (f.dest ? 5.1 : 4.3))
      doc.setFont('helvetica', 'bold')
      doc.text(f.valor, DER - 3, y + (f.dest ? 5.1 : 4.3), { align: 'right' })
      y += h
    })
    y += 5.5
  }

  // Sección Resumen del período (ingresos, gastos y cruce)
  y = tituloSeccion(
    doc,
    y,
    `${seccion}. Resumen de ingresos, gastos y resultado del período`,
    'Desglose separado por fuente para evitar doble conteo (valores expresados en USD)',
    MARCA,
  )
  seccion += 1

  const filasCruceRes = [
    { etiqueta: 'Ingresos operativos cobrados (notas despachadas cobradas)', valor: dolares(r.ventasCobradasUsd), dest: false },
    { etiqueta: 'Referencia: notas despachadas aún por cobrar en el período', valor: dolares(r.ventasPorCobrarPeriodoUsd), dest: false },
    ...(d.incluirCompras
      ? [{ etiqueta: 'Compras pagadas (órdenes y abonos)', valor: `− ${dolares(r.comprasUsd)}`, dest: false }]
      : []),
    ...(d.incluirNomina
      ? [{ etiqueta: 'Mano de obra / Nómina (asignaciones + aportes)', valor: `− ${dolares(r.nominaUsd)}`, dest: false }]
      : []),
    ...(d.incluirGastos
      ? [{ etiqueta: 'Otros gastos operativos transcritos (sin excluidos)', valor: `− ${dolares(r.gastosUsd)}`, dest: false }]
      : []),
    {
      etiqueta: 'TOTAL GASTADO DEL CRUCE',
      valor: dolares(r.totalGastadoCruceUsd),
      dest: true,
    },
    {
      etiqueta: 'RESULTADO OPERATIVO (COBRADO − GASTADO)',
      valor: dolares(r.resultadoCruceUsd),
      dest: true,
    },
    ...(d.conAportes
      ? [
          {
            etiqueta: `Total dinero invertido / aportes del dueño o grupo`,
            valor: dolares(r.totalInvertidoUsd),
            dest: false,
          },
          {
            etiqueta: 'CRUCE: RESULTADO − INVERSIÓN',
            valor: dolares(r.saldoVsInversionUsd),
            dest: true,
          },
        ]
      : []),
  ]

  filasCruceRes.forEach((f, idx) => {
    const h = f.dest ? 7.6 : 6.3
    doc.setFillColor(f.dest ? '#faf8f6' : idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
    doc.setDrawColor(f.dest ? MARCA : HAIRLINE).setLineWidth(f.dest ? 0.3 : 0.22)
    doc.rect(IZQ, y, ANCHO_UTIL, h, 'FD')
    doc.setFont('helvetica', f.dest ? 'bold' : 'normal').setFontSize(f.dest ? 7.9 : 7.3)
    doc.setTextColor(f.dest ? MARCA : TINTA)
    doc.text(f.etiqueta, IZQ + 3, y + (f.dest ? 5 : 4.2))
    doc.setFont('helvetica', 'bold').setTextColor('#1c1917')
    doc.text(f.valor, DER - 3, y + (f.dest ? 5 : 4.2), { align: 'right' })
    y += h
  })

  if (r.transferenciasInternas > 0) {
    y += 3
    doc.setFont('helvetica', 'italic').setFontSize(6.6).setTextColor(GRIS)
    doc.text(
      `Nota: ${r.transferenciasInternas} traslado(s) interno(s) entre cuentas propias fueron excluidos del resultado para no inflar ingresos ni gastos.`,
      IZQ,
      y + 2,
    )
    y += 5
  } else {
    y += 4.5
  }

  // Sección Operación, Producción, Inventario y Flota / Camiones (informativo)
  if (d.conOperacion !== false && d.operacion) {
    const op = d.operacion
    if (y + 44 > ABAJO - 14) {
      doc.addPage()
      y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.desde, d.hasta)
    }
    y = tituloSeccion(
      doc,
      y,
      `${seccion}. Patrimonio, producción, despachos y camiones`,
      'Indicadores operativos reales del período (combustible y taller son informativos: no se suman otra vez a Compras)',
      ROTULO,
    )
    seccion += 1

    const volTexto = op.volumenesDespachados
      .map((v) => `${cantTexto(v.cantidad)} ${v.unidad}`)
      .join(' · ') || 'Sin renglones'

    const filasOp = [
      { etiqueta: 'Inventario propio de la cantera (foto actual)', valor: dolares(op.inventarioPropioUsd), dest: false },
      { etiqueta: 'Inventario de terceros / custodia (foto actual)', valor: dolares(op.inventarioTercerosUsd), dest: false },
      { etiqueta: 'Producción en turnos vigentes', valor: `${cantTexto(op.toneladasProducidas)} TON (${op.turnosProduccion} turnos)`, dest: false },
      { etiqueta: 'Horas operativas / paro / rendimiento', valor: `${cantTexto(op.horasOperativas)} h · ${cantTexto(op.horasParo)} h paro · ${decimal2.format(op.rendimientoTonHora)} TON/h`, dest: false },
      { etiqueta: 'Notas despachadas (facturables / respaldo)', valor: `${op.notasDespachadas} (${op.notasFacturables} / ${op.notasRespaldo})`, dest: false },
      { etiqueta: 'Volumen despachado acumulado', valor: volTexto, dest: false },
      { etiqueta: 'Combustible consumido total (informativo)', valor: `${cantTexto(op.litrosCombustibleTotal)} L · ${dolares(op.costoCombustibleUsd)}`, dest: false },
      { etiqueta: 'Camiones: combustible + mantenimiento (informativo)', valor: `${cantTexto(op.litrosCamiones)} L · ${dolares(op.costoFlotaCamionesUsd)}`, dest: true },
    ]

    filasOp.forEach((f, idx) => {
      const h = f.dest ? 7.2 : 6.1
      doc.setFillColor(f.dest ? '#faf8f6' : idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
      doc.setDrawColor(f.dest ? ROTULO : HAIRLINE).setLineWidth(f.dest ? 0.3 : 0.22)
      doc.rect(IZQ, y, ANCHO_UTIL, h, 'FD')
      doc.setFont('helvetica', f.dest ? 'bold' : 'normal').setFontSize(f.dest ? 7.5 : 7.2)
      doc.setTextColor(f.dest ? ROTULO : TINTA)
      doc.text(f.etiqueta, IZQ + 3, y + (f.dest ? 4.8 : 4.1))
      doc.setFont('helvetica', 'bold').setTextColor('#1c1917')
      textoEnUnaLinea(doc, f.valor, DER - 3, y + (f.dest ? 4.8 : 4.1), 88, f.dest ? 7.4 : 7.1, 'bold', 'right', 5.4)
      y += h
    })

    if (op.detalleFlota.length > 0) {
      y += 2.5
      const topFlota = op.detalleFlota.slice(0, 10)
      if (y + 12 + topFlota.length * 5.6 > ABAJO - 14) {
        doc.addPage()
        y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.desde, d.hasta)
      }
      doc.setFillColor(ROTULO)
      doc.rect(IZQ, y, ANCHO_UTIL, 6.2, 'F')
      doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor('#FFFFFF')
      doc.text('EQUIPO / CAMIÓN', IZQ + 2.5, y + 4.1)
      doc.text('TIPO', IZQ + 78, y + 4.1)
      doc.text('LITROS', DER - 56, y + 4.1, { align: 'right' })
      doc.text('COMBUSTIBLE', DER - 29, y + 4.1, { align: 'right' })
      doc.text('TALLER', DER - 2.5, y + 4.1, { align: 'right' })
      y += 6.2
      topFlota.forEach((fl, idx) => {
        doc.setFillColor(idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
        doc.rect(IZQ, y, ANCHO_UTIL, 5.6, 'F')
        doc.setDrawColor(HAIRLINE).setLineWidth(0.18)
        doc.line(IZQ, y + 5.6, DER, y + 5.6)
        doc.setFont('helvetica', fl.esCamion ? 'bold' : 'normal').setFontSize(6.5).setTextColor('#1c1917')
        doc.text(ajustar(doc, fl.destino, 72), IZQ + 2.5, y + 3.8)
        doc.setFont('helvetica', 'normal').setTextColor(GRIS)
        doc.text(ajustar(doc, fl.tipo, 28), IZQ + 78, y + 3.8)
        doc.setTextColor(TINTA)
        doc.text(cantTexto(fl.litros), DER - 56, y + 3.8, { align: 'right' })
        doc.text(dolares(fl.combustibleUsd), DER - 29, y + 3.8, { align: 'right' })
        doc.text(dolares(fl.mantenimientosUsd), DER - 2.5, y + 3.8, { align: 'right' })
        y += 5.6
      })
    }

    y += 2.5
    doc.setFont('helvetica', 'italic').setFontSize(6.3).setTextColor(GRIS)
    doc.text(
      'Nota: el combustible consumido y los mantenimientos se muestran con fines operativos; no se suman de nuevo al gasto total de Compras/Gastos.',
      IZQ,
      y + 1.5,
    )
    y += 6
  }

  // Sección Proyección a 3, 6 y 12 meses
  if (d.conProyeccion !== false && d.proyeccion) {
    const pr = d.proyeccion
    if (y + 42 > ABAJO - 14) {
      doc.addPage()
      y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.desde, d.hasta)
    }
    y = tituloSeccion(
      doc,
      y,
      `${seccion}. Proyección financiera (3, 6 y 12 meses)`,
      `Ritmo mensual calculado sobre ${pr.diasPeriodo} día(s) (${decimal2.format(pr.mesesPeriodo)} meses)${pr.partidasActivas.length > 0 ? ' más partidas proyectadas por gerencia' : ''}`,
      '#d97706',
    )
    seccion += 1

    const cobertura =
      pr.mesesCoberturaCaja === null ? 'Sin egresos base' : `${decimal2.format(pr.mesesCoberturaCaja)} meses`
    doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.roundedRect(IZQ, y, ANCHO_UTIL, 12.5, 1.2, 1.2, 'FD')
    doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(TINTA)
    doc.text(
      `Base mensual est.: Ingresos ${dolares(pr.ingresoMensualBaseUsd)} · Egresos ${dolares(pr.egresoMensualBaseUsd)} · Producción ${cantTexto(pr.toneladasMensualBase)} TON`,
      IZQ + 3,
      y + 5,
    )
    doc.setFont('helvetica', 'bold').setTextColor(MARCA)
    doc.text(
      `Punto de equilibrio mensual: ${dolares(pr.puntoEquilibrioMensualUsd)} · Cobertura de caja actual: ${cobertura}`,
      IZQ + 3,
      y + 9.7,
    )
    y += 15.5

    if (pr.partidasActivas.length > 0) {
      doc.setFillColor('#d97706')
      doc.rect(IZQ, y, ANCHO_UTIL, 6.2, 'F')
      doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor('#FFFFFF')
      doc.text('CATEGORÍA', IZQ + 2.5, y + 4.1)
      doc.text('CONCEPTO PROYECTADO', IZQ + 33, y + 4.1)
      doc.text('FRECUENCIA', DER - 36, y + 4.1, { align: 'center' })
      doc.text('MONTO USD', DER - 2.5, y + 4.1, { align: 'right' })
      y += 6.2
      pr.partidasActivas.forEach((p, idx) => {
        if (y + 6 > ABAJO - 14) {
          doc.addPage()
          y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.desde, d.hasta)
        }
        doc.setFillColor(idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
        doc.rect(IZQ, y, ANCHO_UTIL, 5.8, 'F')
        doc.setDrawColor(HAIRLINE).setLineWidth(0.18)
        doc.line(IZQ, y + 5.8, DER, y + 5.8)
        doc.setFont('helvetica', 'bold').setFontSize(6.4).setTextColor(AMBAR)
        doc.text(ETIQUETA_CAT_PROY[p.categoria], IZQ + 2.5, y + 3.9)
        doc.setFont('helvetica', 'normal').setTextColor('#1c1917')
        doc.text(ajustar(doc, p.nota ? `${p.concepto} (${p.nota})` : p.concepto, 98), IZQ + 33, y + 3.9)
        doc.setTextColor(GRIS)
        doc.text(p.frecuencia === 'MENSUAL' ? 'Mensual' : 'Única', DER - 36, y + 3.9, { align: 'center' })
        doc.setFont('helvetica', 'bold').setTextColor('#1c1917')
        doc.text(dolares(p.montoUsd), DER - 2.5, y + 3.9, { align: 'right' })
        y += 5.8
      })
      y += 3
    }

    doc.setFillColor(MARCA)
    doc.rect(IZQ, y, ANCHO_UTIL, 6.5, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor('#FFFFFF')
    doc.text('HORIZONTE', IZQ + 2.5, y + 4.3)
    doc.text('INGRESOS EST.', IZQ + 52, y + 4.3, { align: 'right' })
    doc.text('EGRESOS BASE', IZQ + 84, y + 4.3, { align: 'right' })
    doc.text('PROYECTADOS', IZQ + 114, y + 4.3, { align: 'right' })
    doc.text('FLUJO NETO', IZQ + 146, y + 4.3, { align: 'right' })
    doc.text('CAJA EST.', DER - 2.5, y + 4.3, { align: 'right' })
    y += 6.5

    pr.horizontes.forEach((h, idx) => {
      doc.setFillColor(idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
      doc.rect(IZQ, y, ANCHO_UTIL, 6.4, 'F')
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(IZQ, y + 6.4, DER, y + 6.4)
      doc.setFont('helvetica', 'bold').setFontSize(6.9).setTextColor('#1c1917')
      doc.text(`${h.meses} meses (${cantTexto(h.toneladasEstimadas)} TON)`, IZQ + 2.5, y + 4.3)
      doc.setFont('helvetica', 'normal').setTextColor(TINTA)
      doc.text(dolares(h.ingresosProyectadosUsd), IZQ + 52, y + 4.3, { align: 'right' })
      doc.text(dolares(h.egresosBaseProyectadosUsd), IZQ + 84, y + 4.3, { align: 'right' })
      doc.text(dolares(h.egresosExtrasProyectadosUsd), IZQ + 114, y + 4.3, { align: 'right' })
      doc.setFont('helvetica', 'bold').setTextColor(h.flujoNetoProyectadoUsd >= 0 ? VERDE : ROJO)
      doc.text(dolares(h.flujoNetoProyectadoUsd), IZQ + 146, y + 4.3, { align: 'right' })
      doc.setTextColor(h.cajaEstimadaUsd >= 0 ? VERDE : ROJO)
      doc.text(dolares(h.cajaEstimadaUsd), DER - 2.5, y + 4.3, { align: 'right' })
      y += 6.4
    })
    y += 5.5
  }

  // Hoja de cruce detallada
  if (d.conCruce) {
    const filasVisibles = r.filasCruce.filter((f) => {
      if (!f.incluida) return false
      if (!d.conAportes && (f.origen === 'APORTE_CAJA' || f.origen === 'APORTE_EXTERNO')) return false
      return true
    })

    if (filasVisibles.length > 0) {
      if (y + 30 > ABAJO - 14) {
        doc.addPage()
        y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.desde, d.hasta)
      }
      y = tituloSeccion(
        doc,
        y,
        `${seccion}. Hoja de cruce detallada`,
        `${filasVisibles.length} registro(s) incluidos en el cruce del período`,
        ROTULO,
      )

      const COL = {
        fecha: { x: IZQ, w: 19 },
        tipo: { x: IZQ + 19, w: 25 },
        ref: { x: IZQ + 44, w: 28 },
        contraparte: { x: IZQ + 72, w: 58 },
        orig: { x: IZQ + 130, w: 26 },
        usd: { x: IZQ + 156, w: 22 },
      }

      const pintarCab = (yCab: number) => {
        doc.setFillColor(ROTULO)
        doc.rect(IZQ, yCab, ANCHO_UTIL, 6.8, 'F')
        doc.setFont('helvetica', 'bold').setFontSize(6.5).setTextColor('#FFFFFF')
        doc.text('FECHA', COL.fecha.x + 1.8, yCab + 4.5)
        doc.text('ORIGEN', COL.tipo.x + 1.8, yCab + 4.5)
        doc.text('REFERENCIA', COL.ref.x + 1.8, yCab + 4.5)
        doc.text('CONTRAPARTE / DETALLE', COL.contraparte.x + 1.8, yCab + 4.5)
        doc.text('MONTO ORIG.', COL.orig.x + COL.orig.w - 1.8, yCab + 4.5, { align: 'right' })
        doc.text('USD', COL.usd.x + COL.usd.w - 1.8, yCab + 4.5, { align: 'right' })
        return yCab + 6.8
      }

      y = pintarCab(y)

      filasVisibles.forEach((f, idx) => {
        const alto = f.posibleDuplicado ? 8.6 : 6.2
        if (y + alto > ABAJO - 14) {
          doc.addPage()
          y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.desde, d.hasta)
          y = pintarCab(y)
        }
        doc.setFillColor(f.posibleDuplicado ? '#fef3c7' : idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
        doc.rect(IZQ, y, ANCHO_UTIL, alto, 'F')
        doc.setDrawColor(HAIRLINE).setLineWidth(0.18)
        doc.line(IZQ, y + alto, DER, y + alto)

        const yT = y + 4.1
        doc.setFont('helvetica', 'normal').setFontSize(6.5).setTextColor(TINTA)
        doc.text(fechaCorta(f.fecha), COL.fecha.x + 1.8, yT)
        doc.setFont('helvetica', 'bold').setFontSize(6.2).setTextColor(ROTULO)
        doc.text(ajustar(doc, ETIQUETA_ORIGEN[f.origen], COL.tipo.w - 3), COL.tipo.x + 1.8, yT)
        doc.setFont('helvetica', 'normal').setFontSize(6.5).setTextColor('#1c1917')
        doc.text(ajustar(doc, f.referencia, COL.ref.w - 3), COL.ref.x + 1.8, yT)
        doc.text(
          ajustar(doc, `${f.contraparte}${f.descripcion ? ` · ${f.descripcion}` : ''}`, COL.contraparte.w - 3),
          COL.contraparte.x + 1.8,
          yT,
        )
        if (f.posibleDuplicado) {
          doc.setFont('helvetica', 'italic').setFontSize(5.7).setTextColor(AMBAR)
          doc.text(ajustar(doc, f.posibleDuplicado, COL.contraparte.w - 3), COL.contraparte.x + 1.8, yT + 2.9)
        }
        doc.setFont('helvetica', 'normal').setFontSize(6.4).setTextColor(TINTA)
        textoEnUnaLinea(doc, dinero(f.moneda, f.monto), COL.orig.x + COL.orig.w - 1.8, yT, COL.orig.w - 3, 6.4, 'normal', 'right', 5)
        doc.setTextColor('#1c1917')
        textoEnUnaLinea(doc, dolares(f.montoUsd), COL.usd.x + COL.usd.w - 1.8, yT, COL.usd.w - 3, 6.6, 'bold', 'right', 5)
        y += alto
      })
    }
  }

  // Pie de página
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    doc.setDrawColor('#d6d3d1').setLineWidth(0.3)
    doc.line(IZQ, PIE - 5.5, DER, PIE - 5.5)
    doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
    doc.text(
      `Documento generado por el sistema · ${titulo} · Emitido por ${d.emitidoPor || 'Sistema'} · ${fechaLarga(d.momento)}`,
      IZQ,
      PIE - 1,
    )
    doc.setFont('helvetica', 'bold').setFontSize(7.3).setTextColor(ROTULO)
    doc.text(`Página ${p} de ${paginas}`, DER, PIE - 1, { align: 'right' })
  }

  doc.setProperties({ title: titulo })
  return {
    blob: doc.output('blob'),
    nombre: nombreArchivoInversion({
      desde: d.desde,
      hasta: d.hasta,
      conLogo: d.conLogo,
      conSaldos: d.conSaldos,
      conAportes: d.conAportes,
      conCruce: d.conCruce,
      incluirCompras: d.incluirCompras,
      incluirNomina: d.incluirNomina,
      incluirGastos: d.incluirGastos,
      conOperacion: d.conOperacion,
      conProyeccion: d.conProyeccion,
    }),
  }
}
