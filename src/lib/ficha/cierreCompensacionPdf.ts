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
import { dinero, documento } from '@/lib/formato'
import type { NotaEntrega } from '@/lib/api/ventas'
import type { MaterialDespachado } from '@/lib/ficha/notasDeEntregaReportePdf'
import {
  MAX_IMAGENES_SOPORTE,
  calcularEquivalenciaPorUnidad,
  calcularResumenFinancieroCierre,
  clasificarSoportePresupuesto,
  estaCerradaPorCompensacion,
  nombreArchivoCierre,
  resumirNotasParaCierre,
  type PartidaPresupuestoCierre,
} from '@/lib/cierreCompensacion'

/*
  ACTA DE CIERRE CONTABLE POR COMPENSACIÓN (TRIANGULAR / CONVENIO)

  Documenta de forma ejecutiva que un conjunto de notas de despacho emitidas
  como respaldo de salida / convenio (no facturables) queda cerrado y saldado
  administrativamente mediante compensación de cuentas con una empresa del
  mismo grupo.

  Regla de papel: toda sección u opción que la persona apaga no deja rastro en
  el documento y queda reflejada en el nombre del archivo.
*/

type Doc = import('jspdf').jsPDF

const IZQ = 16
const DER = 194
const ANCHO_UTIL = DER - IZQ // 178 mm
const ARRIBA = 16
const ABAJO = 279
const PIE = 281

const VERDE = '#166534'
const VERDE_SUAVE = '#dcfce7'
const VERDE_BORDE = '#4ade80'
const VERDE_ACENTO = '#15803d'

const decimal2 = new Intl.NumberFormat('es-VE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const cantidadLegible = (v: number): string =>
  Number.isInteger(v) ? v.toLocaleString('es-VE') : decimal2.format(v)

export interface DatosActaCierreCompensacion {
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
  notas: NotaEntrega[]
  notasExcluidas?: NotaEntrega[]
  notaExcluidasTexto?: string
  materiales?: MaterialDespachado[]
  destinatario: string
  destinatarioRif?: string
  empresaGrupo: string
  empresaGrupoRif?: string
  empresaGrupoDomicilio?: string
  referencia: string
  fechaPresupuesto?: string
  obraServicio?: string
  moneda: string
  subtotal: number
  ivaPct?: number
  incluirIva?: boolean
  precioReferenciaUnidad?: number
  unidadReferencia?: string
  partidas?: PartidaPresupuestoCierre[]
  soportePresupuesto?: File[]
  fechaCierre: string
  concepto: string
  conLogo: boolean
  conMateriales: boolean
  conPresupuesto: boolean
  conFirmas: boolean
  conAnexo: boolean
}

function transporteTexto(nota: NotaEntrega): { vehiculo: string; chofer: string } {
  if (nota.camiones && nota.camiones.length > 0) {
    const primero = nota.camiones[0]
    const extra = nota.camiones.length > 1 ? ` (+${nota.camiones.length - 1})` : ''
    return {
      vehiculo: `${primero.vehiculo || 'Camión registrado'}${extra}`,
      chofer: primero.chofer || '',
    }
  }
  return {
    vehiculo: nota.vehiculo || '—',
    chofer: nota.chofer || '',
  }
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
  sizeMin = 5.4,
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
  referencia: string,
  fechaCierre: string,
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
  doc.text(ajustar(doc, razonSocial.toUpperCase(), 96), xTexto, y + 3.8)
  doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(GRIS)
  doc.text('ACTA DE CIERRE CONTABLE POR COMPENSACIÓN (CONT.)', xTexto, y + 7.6)

  doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(GRIS)
  doc.text(
    [referencia ? `Ref.: ${referencia}` : '', `Cierre: ${fechaCorta(fechaCierre)}`]
      .filter(Boolean)
      .join(' · '),
    DER,
    y + 5.8,
    { align: 'right' },
  )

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

function pintarCajaParte(
  doc: Doc,
  x: number,
  y: number,
  w: number,
  h: number,
  rol: string,
  nombre: string,
  rif: string,
  notaPie: string,
  acento: string,
  domicilio = '',
): void {
  doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.28)
  doc.roundedRect(x, y, w, h, 1.3, 1.3, 'FD')
  doc.setFillColor(acento)
  doc.rect(x, y, w, 1.5, 'F')

  doc.setFont('helvetica', 'bold').setFontSize(6.2).setTextColor(GRIS)
  doc.text(rol.toUpperCase(), x + 3, y + 5.1)

  doc.setFont('helvetica', 'bold').setFontSize(7.7).setTextColor('#1c1917')
  const lineasNombre = (doc.splitTextToSize(nombre || 'Por indicar', w - 6) as string[]).slice(0, 2)
  doc.text(lineasNombre, x + 3, y + 9.4, { lineHeightFactor: 1.25 })

  let yCursor = y + 9.4 + lineasNombre.length * 3.3
  if (rif) {
    doc.setFont('helvetica', 'normal').setFontSize(6.9).setTextColor(TINTA)
    doc.text(ajustar(doc, `RIF: ${documento(rif)}`, w - 6), x + 3, Math.min(yCursor, y + h - 5.2))
    yCursor += 3.1
  }
  if (domicilio.trim()) {
    doc.setFont('helvetica', 'normal').setFontSize(5.5).setTextColor(GRIS)
    const lineasDom = (doc.splitTextToSize(domicilio.trim().toUpperCase(), w - 6) as string[]).slice(0, 2)
    doc.text(lineasDom, x + 3, Math.min(yCursor, y + h - 6.8), { lineHeightFactor: 1.2 })
  }

  doc.setFont('helvetica', 'italic').setFontSize(6.3).setTextColor(GRIS)
  doc.text(ajustar(doc, notaPie, w - 6), x + 3, y + h - 2.3)
}

function cargarImagenComoJpeg(
  archivo: File,
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      try {
        const MAX_LADO = 1800
        let w = img.naturalWidth || img.width
        let h = img.naturalHeight || img.height
        if (w <= 0 || h <= 0) {
          throw new Error('Dimensiones de imagen no válidas')
        }
        if (Math.max(w, h) > MAX_LADO) {
          const factor = MAX_LADO / Math.max(w, h)
          w = Math.round(w * factor)
          h = Math.round(h * factor)
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('No se pudo preparar la imagen para el PDF')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.84), width: w, height: h })
      } catch {
        reject(new Error(`No se pudo leer la imagen «${archivo.name}». Usa JPG, PNG o WebP.`))
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`No se pudo leer la imagen «${archivo.name}». Usa JPG, PNG o WebP.`))
    }
    img.src = url
  })
}

export async function armarActaCierreCompensacion(
  d: DatosActaCierreCompensacion,
): Promise<ArchivoArmado> {
  const titulo = 'Acta de Cierre Contable por Compensación'
  const { jsPDF } = await import('jspdf')
  const logo = d.conLogo ? await logoComoImagen(600, false) : ''
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  const soportesEntrada = d.conPresupuesto ? (d.soportePresupuesto ?? []) : []
  const soportePdf =
    soportesEntrada.find(
      (f) => clasificarSoportePresupuesto({ nombre: f.name, tipo: f.type }) === 'pdf',
    ) ?? null
  const soportesImagen = soportePdf
    ? []
    : soportesEntrada
        .filter((f) => clasificarSoportePresupuesto({ nombre: f.name, tipo: f.type }) === 'imagen')
        .slice(0, MAX_IMAGENES_SOPORTE)
  const conSoporte = Boolean(soportePdf || soportesImagen.length > 0)

  const vigentes = d.notas.filter((n) => n.estado !== 'ANULADA')
  const excluidasVigentes = (d.notasExcluidas ?? []).filter((n) => n.estado !== 'ANULADA')
  const resumen = resumirNotasParaCierre(vigentes, d.conMateriales ? (d.materiales ?? []) : [])
  const fin = calcularResumenFinancieroCierre({
    subtotal: d.subtotal,
    ivaPct: d.incluirIva ? (d.ivaPct ?? 0) : 0,
    incluirIva: Boolean(d.incluirIva),
  })
  const partidasValidas = (d.partidas ?? []).filter(
    (p) => p.descripcion.trim() && p.cantidad > 0 && p.precioUnitario > 0,
  )

  let y = ARRIBA

  // ─────────────────────────────────────────────────────────────────────────
  // MEMBRETE Y TARJETA DE CONTROL
  // ─────────────────────────────────────────────────────────────────────────
  const LADO_LOGO = 19
  const ANCHO_CAJA = 70
  const xCaja = DER - ANCHO_CAJA
  const xTexto = logo ? IZQ + LADO_LOGO + 4 : IZQ
  const anchoNombre = Math.max(40, xCaja - 5 - xTexto)

  if (logo) {
    try {
      doc.addImage(logo, 'PNG', IZQ, y, LADO_LOGO, LADO_LOGO)
    } catch {
      // Si el logo falla al insertarse, el documento sale sin él.
    }
  }

  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(MARCA)
  textoEnUnaLinea(
    doc,
    d.empresa.razonSocial.toUpperCase(),
    xTexto,
    y + 5.5,
    anchoNombre,
    11,
    'bold',
    'left',
    8,
  )

  let yIzq = y + 6.2
  if (d.empresa.actividad) {
    doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(ROTULO)
    doc.text(ajustar(doc, d.empresa.actividad.toUpperCase(), anchoNombre), xTexto, yIzq + 3.8)
    yIzq += 4.3
  }
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
  doc.text(`RIF: ${d.empresa.rif}`, xTexto, yIzq + 4.2)
  yIzq += 4.4
  if (d.empresa.domicilio) {
    doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(GRIS)
    const lineasDom = (
      doc.splitTextToSize(d.empresa.domicilio.toUpperCase(), anchoNombre) as string[]
    ).slice(0, 2)
    doc.text(lineasDom, xTexto, yIzq + 3.6, { lineHeightFactor: 1.25 })
    yIzq += 3.6 + (lineasDom.length - 1) * 3
  }
  yIzq = Math.max(yIzq, logo ? y + LADO_LOGO : y + 17)

  const filasCaja = [
    { etiqueta: 'FECHA CIERRE', valor: fechaCorta(d.fechaCierre), color: TINTA },
    ...(d.referencia.trim()
      ? [{ etiqueta: 'REFERENCIA', valor: d.referencia.trim(), color: TINTA }]
      : []),
    { etiqueta: 'CONDICIÓN', valor: 'SALDADA · COMPENSADA', color: VERDE },
  ]
  const ALTO_CAB = 6.8
  const ALTO_FILA = 5.2
  const altoCaja = ALTO_CAB + filasCaja.length * ALTO_FILA + 2.2
  doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.3)
  doc.roundedRect(xCaja, y - 0.4, ANCHO_CAJA, altoCaja, 1.4, 1.4, 'FD')
  doc.setFillColor(MARCA)
  doc.rect(xCaja, y - 0.4, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor('#FFFFFF')
  doc.text('ACTA DE CIERRE POR COMPENSACIÓN', xCaja + ANCHO_CAJA / 2, y + 4.2, {
    align: 'center',
  })

  let yFila = y + ALTO_CAB + 4.0
  filasCaja.forEach((f, idx) => {
    if (idx > 0) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(xCaja + 3, yFila - 3.6, DER - 3, yFila - 3.6)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.5).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 3, yFila)
    doc.setTextColor(f.color)
    textoEnUnaLinea(doc, f.valor, DER - 3, yFila, ANCHO_CAJA - 27, 7.2, 'bold', 'right', 5.8)
    yFila += ALTO_FILA
  })

  y = Math.max(yIzq, y + altoCaja) + 3.5
  doc.setDrawColor(MARCA).setLineWidth(0.7)
  doc.line(IZQ, y, DER, y)
  y += 4.5

  // ─────────────────────────────────────────────────────────────────────────
  // TARJETAS DE RESUMEN EJECUTIVO
  // ─────────────────────────────────────────────────────────────────────────
  const GAP = 4
  const anchoCard = (ANCHO_UTIL - GAP * 2) / 3
  const altoCard = 22.5

  const rangoNe =
    resumen.primeraNota && resumen.ultimaNota
      ? resumen.primeraNota === resumen.ultimaNota
        ? resumen.primeraNota
        : `${resumen.primeraNota} a ${resumen.ultimaNota}`
      : 'Sin rango'
  const rangoNs =
    resumen.primeraSalida && resumen.ultimaSalida
      ? resumen.primeraSalida === resumen.ultimaSalida
        ? resumen.primeraSalida
        : `${resumen.primeraSalida} a ${resumen.ultimaSalida} (${resumen.salidas.length})`
      : 'Sin notas de salida'

  const volumenTexto = resumen.volumenes
    .map((v) => `${cantidadLegible(v.cantidad)} ${v.unidad}`)
    .join(' · ')

  const tarjetas = [
    {
      acento: ROTULO,
      titulo: excluidasVigentes.length > 0 ? 'NOTAS DEL CONVENIO' : 'NOTAS DE DESPACHO',
      valor:
        excluidasVigentes.length > 0
          ? `${resumen.totalVigentes} en convenio`
          : `${resumen.totalVigentes} ${resumen.totalVigentes === 1 ? 'nota vigente' : 'notas vigentes'}`,
      linea1: rangoNe,
      linea2:
        excluidasVigentes.length > 0
          ? `+ ${excluidasVigentes.length} aparte (prepago / fuera de convenio)`
          : `NS: ${rangoNs}`,
      colorValor: '#1c1917',
    },
    d.conMateriales && volumenTexto
      ? {
          acento: MARCA,
          titulo: 'VOLUMEN DESPACHADO',
          valor: volumenTexto,
          linea1: `${resumen.totalViajes} ${resumen.totalViajes === 1 ? 'viaje registrado' : 'viajes registrados'}`,
          linea2: 'Sin precio unitario inventado (respaldo)',
          colorValor: '#1c1917',
        }
      : {
          acento: MARCA,
          titulo: 'DESPACHOS Y SALIDAS',
          valor: `${resumen.totalViajes} ${resumen.totalViajes === 1 ? 'viaje' : 'viajes'}`,
          linea1: `${resumen.salidas.length} Nota${resumen.salidas.length === 1 ? '' : 's'} de Salida respaldada${resumen.salidas.length === 1 ? '' : 's'}`,
          linea2: 'Operación respaldada en almacén / patio',
          colorValor: '#1c1917',
        },
    d.conPresupuesto && fin.montoCierre > 0
      ? {
          acento: VERDE_ACENTO,
          titulo: 'MONTO COMPENSADO',
          valor: dinero(d.moneda, fin.montoCierre),
          linea1: fin.incluirIva ? `Incluye IVA (${decimal2.format(fin.ivaPct)}%)` : 'Monto compensado del convenio',
          linea2: `Saldo final: ${dinero(d.moneda, 0)} · SALDADA`,
          colorValor: VERDE,
        }
      : {
          acento: VERDE_ACENTO,
          titulo: 'ESTADO DEL CONVENIO',
          valor: 'SALDADA',
          linea1: `Saldo final pendiente: ${dinero(d.moneda, 0)}`,
          linea2: 'Cierre administrativo por compensación',
          colorValor: VERDE,
        },
  ]

  tarjetas.forEach((t, i) => {
    const x = IZQ + i * (anchoCard + GAP)
    doc.setFillColor('#ffffff').setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.roundedRect(x, y, anchoCard, altoCard, 1.4, 1.4, 'FD')
    doc.setFillColor(t.acento)
    doc.rect(x, y, anchoCard, 1.6, 'F')

    doc.setFont('helvetica', 'bold').setFontSize(6.4).setTextColor(GRIS)
    doc.text(t.titulo, x + 3.5, y + 5.7)
    doc.setTextColor(t.colorValor)
    textoEnUnaLinea(doc, t.valor, x + 3.5, y + 11.8, anchoCard - 7, 11.5, 'bold', 'left', 7.2)
    doc.setFont('helvetica', 'normal').setFontSize(6.9).setTextColor(TINTA)
    doc.text(ajustar(doc, t.linea1, anchoCard - 7), x + 3.5, y + 16.4)
    doc.setFont('helvetica', 'normal').setFontSize(6.4).setTextColor(GRIS)
    doc.text(ajustar(doc, t.linea2, anchoCard - 7), x + 3.5, y + 20.1)
  })
  y += altoCard + 6

  // ─────────────────────────────────────────────────────────────────────────
  // 1. PARTES INTERVINIENTES Y DECLARACIÓN DE COMPENSACIÓN
  // ─────────────────────────────────────────────────────────────────────────
  y = tituloSeccion(
    doc,
    y,
    '1. Partes intervinientes y declaración de compensación',
    'Acuerdo administrativo de extinción recíproca de obligaciones entre partes relacionadas',
  )

  const anchoParte = (ANCHO_UTIL - GAP * 2) / 3
  const hayDomicilioGrupo = Boolean(d.empresaGrupoDomicilio?.trim())
  const altoParte = hayDomicilioGrupo ? 27 : 22
  pintarCajaParte(
    doc,
    IZQ,
    y,
    anchoParte,
    altoParte,
    'Empresa despachante',
    d.empresa.razonSocial,
    d.empresa.rif,
    'Emitió las notas de respaldo de salida',
    MARCA,
  )
  pintarCajaParte(
    doc,
    IZQ + anchoParte + GAP,
    y,
    anchoParte,
    altoParte,
    'Empresa del grupo',
    d.empresaGrupo || 'No indicada',
    d.empresaGrupoRif ?? '',
    'Mismo grupo / obligación compensada',
    ROTULO,
    d.empresaGrupoDomicilio ?? '',
  )
  pintarCajaParte(
    doc,
    IZQ + (anchoParte + GAP) * 2,
    y,
    anchoParte,
    altoParte,
    'Contratista / Destinatario',
    d.destinatario || 'No indicado',
    d.destinatarioRif ?? '',
    'Recibió material y ejecutó obra/servicio',
    VERDE_ACENTO,
  )
  y += altoParte + 3.5

  doc.setFont('helvetica', 'normal').setFontSize(8.1)
  const lineasConcepto = doc.splitTextToSize(d.concepto.trim() || '—', ANCHO_UTIL - 8) as string[]
  const altoConcepto = Math.max(12, lineasConcepto.length * 3.9 + 5.5)
  doc.setFillColor('#faf8f6').setDrawColor(HAIRLINE).setLineWidth(0.3)
  doc.roundedRect(IZQ, y, ANCHO_UTIL, altoConcepto, 1.3, 1.3, 'FD')
  doc.setTextColor(TINTA)
  doc.text(lineasConcepto, IZQ + 4, y + 5.3, { lineHeightFactor: 1.32 })
  y += altoConcepto + 6

  // ─────────────────────────────────────────────────────────────────────────
  // 2. DESGLOSE DE MATERIAL DESPACHADO (OPCIONAL)
  // ─────────────────────────────────────────────────────────────────────────
  let numeroSeccion = 2
  if (d.conMateriales && resumen.materialesOrdenados.length > 0) {
    if (y + 28 > ABAJO - 14) {
      doc.addPage()
      y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
    }
    y = tituloSeccion(
      doc,
      y,
      `${numeroSeccion}. Resumen de materiales despachados`,
      'Cantidades consolidadas de las notas vigentes incluidas (sin precios unitarios asignados)',
      ROTULO,
    )
    numeroSeccion += 1

    const altoCab = 7
    doc.setFillColor(ROTULO)
    doc.rect(IZQ, y, ANCHO_UTIL, altoCab, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(7.1).setTextColor('#FFFFFF')
    doc.text('MATERIAL / ARTÍCULO', IZQ + 3, y + 4.7)
    doc.text('UNIDAD', DER - 48, y + 4.7, { align: 'center' })
    doc.text('CANTIDAD TOTAL', DER - 3, y + 4.7, { align: 'right' })
    y += altoCab

    for (const [idx, m] of resumen.materialesOrdenados.entries()) {
      const altoFila = 6.6
      if (y + altoFila > ABAJO - 16) {
        doc.addPage()
        y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
      }
      doc.setFillColor(idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
      doc.rect(IZQ, y, ANCHO_UTIL, altoFila, 'F')
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(IZQ, y + altoFila, DER, y + altoFila)

      doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor('#1c1917')
      doc.text(ajustar(doc, m.articulo, 108), IZQ + 3, y + 4.5)
      doc.setFont('helvetica', 'normal').setFontSize(7.3).setTextColor(GRIS)
      doc.text(m.unidad, DER - 48, y + 4.5, { align: 'center' })
      doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
      doc.text(cantidadLegible(m.cantidad), DER - 3, y + 4.5, { align: 'right' })
      y += altoFila
    }

    doc.setFillColor('#faf8f6').setDrawColor(ROTULO).setLineWidth(0.35)
    doc.rect(IZQ, y, ANCHO_UTIL, 7.2, 'FD')
    doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor(ROTULO)
    doc.text('VOLUMEN ACUMULADO', IZQ + 3, y + 4.8)
    doc.setTextColor('#111111')
    doc.text(volumenTexto || '—', DER - 3, y + 4.8, { align: 'right' })
    y += 12.2
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 3. OBRA / PRESUPUESTO DE REFERENCIA (OPCIONAL)
  // ─────────────────────────────────────────────────────────────────────────
  if (d.conPresupuesto) {
    if (y + 34 > ABAJO - 14) {
      doc.addPage()
      y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
    }
    y = tituloSeccion(
      doc,
      y,
      `${numeroSeccion}. Obra o presupuesto de referencia compensado`,
      'Soporte económico aportado por la administración para respaldar el cierre',
      MARCA,
    )
    numeroSeccion += 1

    const meta = [
      d.referencia.trim() ? `Código / Ref.: ${d.referencia.trim()}` : '',
      d.fechaPresupuesto ? `Fecha soporte: ${fechaCorta(d.fechaPresupuesto)}` : '',
    ]
      .filter(Boolean)
      .join('   ·   ')

    doc.setFont('helvetica', 'normal').setFontSize(7.7)
    const lineasObra = d.obraServicio?.trim()
      ? (doc.splitTextToSize(d.obraServicio.trim(), ANCHO_UTIL - 6) as string[])
      : []
    const textoSoporte = soportePdf
      ? `Soporte adjunto: «${soportePdf.name}» (anexado al final de este documento).`
      : soportesImagen.length > 0
        ? `Soporte adjunto: ${soportesImagen.length} imagen${soportesImagen.length === 1 ? '' : 'es'} anexada${soportesImagen.length === 1 ? '' : 's'} en este documento.`
        : ''
    const lineasSoporte = textoSoporte
      ? (doc.splitTextToSize(textoSoporte, ANCHO_UTIL - 6) as string[])
      : []
    const altoInfo =
      (meta ? 5.2 : 0) + lineasObra.length * 3.6 + lineasSoporte.length * 3.4 + 4.4
    doc.setFillColor('#faf8f6').setDrawColor(HAIRLINE).setLineWidth(0.28)
    doc.roundedRect(IZQ, y, ANCHO_UTIL, Math.max(10, altoInfo), 1.2, 1.2, 'FD')
    let yMeta = y + 4.8
    if (meta) {
      doc.setFont('helvetica', 'bold').setFontSize(7.4).setTextColor(MARCA)
      doc.text(ajustar(doc, meta, ANCHO_UTIL - 6), IZQ + 3, yMeta)
      yMeta += 4.3
    }
    if (lineasObra.length > 0) {
      doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(TINTA)
      doc.text(lineasObra, IZQ + 3, yMeta, { lineHeightFactor: 1.28 })
      yMeta += lineasObra.length * 3.6
    }
    if (lineasSoporte.length > 0) {
      doc.setFont('helvetica', 'italic').setFontSize(7).setTextColor(GRIS)
      doc.text(lineasSoporte, IZQ + 3, yMeta + 0.4, { lineHeightFactor: 1.25 })
    }
    y += Math.max(10, altoInfo) + 3

    if (partidasValidas.length > 0) {
      const altoCab = 6.8
      doc.setFillColor(MARCA)
      doc.rect(IZQ, y, ANCHO_UTIL, altoCab, 'F')
      doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor('#FFFFFF')
      doc.text('#', IZQ + 4, y + 4.6, { align: 'center' })
      doc.text('DESCRIPCIÓN DE PARTIDA', IZQ + 10, y + 4.6)
      doc.text('CANT.', DER - 67, y + 4.6, { align: 'right' })
      doc.text('UND.', DER - 55, y + 4.6, { align: 'center' })
      doc.text('P. UNIT.', DER - 29, y + 4.6, { align: 'right' })
      doc.text('MONTO', DER - 3, y + 4.6, { align: 'right' })
      y += altoCab

      partidasValidas.forEach((p, idx) => {
        doc.setFont('helvetica', 'normal').setFontSize(7.2)
        const desc = (doc.splitTextToSize(p.descripcion.trim(), 90) as string[]).slice(0, 3)
        const altoFila = Math.max(6.4, desc.length * 3.2 + 2.8)
        if (y + altoFila > ABAJO - 18) {
          doc.addPage()
          y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
        }
        doc.setFillColor(idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
        doc.rect(IZQ, y, ANCHO_UTIL, altoFila, 'F')
        doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
        doc.line(IZQ, y + altoFila, DER, y + altoFila)

        const yT = y + 4.3
        doc.setTextColor(GRIS)
        doc.text(String(idx + 1), IZQ + 4, yT, { align: 'center' })
        doc.setTextColor('#1c1917')
        doc.text(desc, IZQ + 10, yT, { lineHeightFactor: 1.25 })
        doc.setTextColor(TINTA)
        doc.text(cantidadLegible(p.cantidad), DER - 67, yT, { align: 'right' })
        doc.text(p.unidad.trim() || '—', DER - 55, yT, { align: 'center' })
        doc.text(dinero(d.moneda, p.precioUnitario), DER - 29, yT, { align: 'right' })
        doc.setFont('helvetica', 'bold')
        doc.text(dinero(d.moneda, p.cantidad * p.precioUnitario), DER - 3, yT, { align: 'right' })
        y += altoFila
      })
      y += 2.5
    }

    if (fin.subtotal > 0) {
      const unidadRef = (d.unidadReferencia || 'M3').trim().toUpperCase()
      const volDespachado =
        resumen.volumenes.find((v) => v.unidad === unidadRef)?.cantidad ?? 0
      const equiv =
        d.precioReferenciaUnidad && d.precioReferenciaUnidad > 0
          ? calcularEquivalenciaPorUnidad({
              montoReferencia: fin.subtotal,
              precioUnitario: d.precioReferenciaUnidad,
              volumenDespachado: d.conMateriales ? volDespachado : 0,
            })
          : null

      const anchoTot = 88
      const xTot = DER - anchoTot
      const filasTot = fin.incluirIva
        ? [
            { etiqueta: 'Sub-total base', valor: dinero(d.moneda, fin.subtotal), destacado: false },
            {
              etiqueta: `IVA (${decimal2.format(fin.ivaPct)}%)`,
              valor: dinero(d.moneda, fin.ivaMonto),
              destacado: false,
            },
            {
              etiqueta: 'Total soporte con IVA',
              valor: dinero(d.moneda, fin.montoCierre),
              destacado: true,
            },
          ]
        : [
            {
              etiqueta: 'Monto compensado',
              valor: dinero(d.moneda, fin.montoCierre),
              destacado: true,
            },
          ]
      const altoTot = filasTot.length * 5.6 + 3
      const altoBloqueTot = equiv ? Math.max(altoTot, 19.8) : altoTot

      if (equiv) {
        const anchoEq = ANCHO_UTIL - anchoTot - 4
        doc.setFillColor('#fff7ed').setDrawColor('#fdba74').setLineWidth(0.28)
        doc.roundedRect(IZQ, y, anchoEq, altoBloqueTot, 1.2, 1.2, 'FD')
        doc.setFont('helvetica', 'bold').setFontSize(6.5).setTextColor('#9a3412')
        doc.text(`EQUIVALENCIA REFERENCIAL (${unidadRef})`, IZQ + 3, y + 4.5)
        doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor('#1c1917')
        doc.text(
          `${dinero(d.moneda, equiv.montoReferencia)} ÷ ${dinero(d.moneda, equiv.precioUnitario)}/${unidadRef} = ${decimal2.format(equiv.volumenEquivalente)} ${unidadRef}`,
          IZQ + 3,
          y + 9.4,
        )
        doc.setFont('helvetica', 'normal').setFontSize(6.7).setTextColor(TINTA)
        if (d.conMateriales && equiv.volumenDespachado > 0) {
          const signo = equiv.diferenciaVolumen >= 0 ? '+' : '−'
          doc.text(
            `Despachado: ${cantidadLegible(equiv.volumenDespachado)} ${unidadRef} · Dif.: ${signo}${decimal2.format(Math.abs(equiv.diferenciaVolumen))} ${unidadRef} (${signo}${dinero(d.moneda, Math.abs(equiv.diferenciaMonto))})`,
            IZQ + 3,
            y + 13.7,
          )
        } else {
          doc.text('Cálculo referencial sobre el monto del soporte.', IZQ + 3, y + 13.7)
        }
        doc.setFont('helvetica', 'italic').setFontSize(6).setTextColor(GRIS)
        doc.text('Referencia informativa global; no asigna precios por nota.', IZQ + 3, y + 17.6)
      }

      doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.28)
      doc.roundedRect(xTot, y, anchoTot, altoBloqueTot, 1.2, 1.2, 'FD')
      let yT =
        filasTot.length === 1
          ? y + altoBloqueTot / 2 + 1.2
          : y + 5
      filasTot.forEach((ft, idx) => {
        if (idx > 0 && idx === filasTot.length - 1) {
          doc.setDrawColor(MARCA).setLineWidth(0.35)
          doc.line(xTot + 3, yT - 3.6, DER - 3, yT - 3.6)
        }
        doc.setFont('helvetica', ft.destacado ? 'bold' : 'normal')
        doc.setFontSize(ft.destacado ? (filasTot.length === 1 ? 8.6 : 8) : 7.3)
        doc.setTextColor(ft.destacado ? MARCA : GRIS)
        doc.text(ft.etiqueta, xTot + 3, yT)
        doc.setTextColor(ft.destacado ? '#111111' : TINTA)
        doc.text(ft.valor, DER - 3, yT, { align: 'right' })
        yT += 5.6
      })
      y += altoBloqueTot + 5.5
    } else {
      y += 3
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 4. CUADRO DE LIQUIDACIÓN Y CIERRE CONTABLE
  // ─────────────────────────────────────────────────────────────────────────
  if (y + 34 > ABAJO - 14) {
    doc.addPage()
    y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
  }
  y = tituloSeccion(
    doc,
    y,
    `${numeroSeccion}. Liquidación y cierre contable`,
    'Conciliación final que deja las notas de despacho en condición cerrada y deuda saldada',
    VERDE_ACENTO,
  )
  numeroSeccion += 1

  const filasLiq =
    d.conPresupuesto && fin.montoCierre > 0
      ? [
          {
            etiqueta: `Obligación / obra de referencia (${d.referencia || 'soporte adjunto'})`,
            valor: dinero(d.moneda, fin.montoCierre),
            nota: false,
          },
          {
            etiqueta: `Compensación mediante ${resumen.totalVigentes} notas de despacho y acuerdo con ${d.empresaGrupo || 'empresa del grupo'}`,
            valor: `− ${dinero(d.moneda, fin.montoCierre)}`,
            nota: false,
          },
          {
            etiqueta: 'SALDO FINAL PENDIENTE — DEUDA SALDADA',
            valor: dinero(d.moneda, 0),
            nota: true,
          },
        ]
      : [
          {
            etiqueta: `Notas de despacho incluidas (${resumen.totalVigentes} vigentes · ${rangoNe})`,
            valor: 'CERRADAS',
            nota: false,
          },
          {
            etiqueta: `Compensación administrativa acordada vía ${d.empresaGrupo || 'empresa del grupo'}`,
            valor: 'APLICADA',
            nota: false,
          },
          {
            etiqueta: 'SALDO FINAL PENDIENTE — DEUDA SALDADA',
            valor: dinero(d.moneda, 0),
            nota: true,
          },
        ]

  filasLiq.forEach((fila, idx) => {
    const alto = fila.nota ? 9.5 : 7.5
    if (fila.nota) {
      doc.setFillColor(VERDE_SUAVE).setDrawColor(VERDE_BORDE).setLineWidth(0.4)
      doc.rect(IZQ, y, ANCHO_UTIL, alto, 'FD')
      doc.setFont('helvetica', 'bold').setFontSize(8.4).setTextColor(VERDE)
      doc.text(fila.etiqueta, IZQ + 3.5, y + 6)
      doc.setFontSize(9.5)
      doc.text(fila.valor, DER - 3.5, y + 6.1, { align: 'right' })
    } else {
      doc.setFillColor(idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
      doc.setDrawColor(HAIRLINE).setLineWidth(0.25)
      doc.rect(IZQ, y, ANCHO_UTIL, alto, 'FD')
      doc.setFont('helvetica', 'normal').setFontSize(7.7).setTextColor(TINTA)
      doc.text(ajustar(doc, fila.etiqueta, 134), IZQ + 3.5, y + 5)
      doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor('#1c1917')
      doc.text(fila.valor, DER - 3.5, y + 5, { align: 'right' })
    }
    y += alto
  })

  if (excluidasVigentes.length > 0) {
    const numsEx = [...excluidasVigentes]
      .sort((a, b) => a.numero.localeCompare(b.numero, 'es', { numeric: true }))
      .map((n) => n.numero)
      .slice(0, 6)
      .join(', ')
    const sufijoMas = excluidasVigentes.length > 6 ? '…' : ''
    const hEx = 7.8
    doc.setFillColor('#fffbeb').setDrawColor('#f59e0b').setLineWidth(0.35)
    doc.rect(IZQ, y, ANCHO_UTIL, hEx, 'FD')
    doc.setFont('helvetica', 'bold').setFontSize(7.1).setTextColor('#92400e')
    doc.text(
      ajustar(
        doc,
        `Fuera de convenio (prepago / aparte): ${excluidasVigentes.length} nota${excluidasVigentes.length === 1 ? '' : 's'} (${numsEx}${sufijoMas})`,
        134,
      ),
      IZQ + 3.5,
      y + 5.1,
    )
    doc.text('PREPAGO / APARTE', DER - 3.5, y + 5.1, { align: 'right' })
    y += hEx
  }

  y += 3.5
  doc.setFont('helvetica', 'italic').setFontSize(6.8).setTextColor(GRIS)
  const notaContable = doc.splitTextToSize(
    'Nota contable: las notas de despacho de respaldo de salida / convenio no generan factura fiscal ni asiento comercial por separado. Esta acta documenta el cierre administrativo de la relación mediante compensación y debe archivarse junto con las facturas, presupuestos o comprobantes contables de las partes intervinientes.',
    ANCHO_UTIL,
  ) as string[]
  doc.text(notaContable, IZQ, y + 1.5, { lineHeightFactor: 1.3 })
  y += notaContable.length * 3.1 + 5.5

  // ─────────────────────────────────────────────────────────────────────────
  // 5. BLOQUE DE FIRMAS (OPCIONAL, 4 PARTES)
  // ─────────────────────────────────────────────────────────────────────────
  if (d.conFirmas) {
    if (y + 48 > ABAJO - 12) {
      doc.addPage()
      y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
    }
    y = tituloSeccion(
      doc,
      y,
      `${numeroSeccion}. Conformidad y firmas`,
      'Validación de la compensación y cierre de cuentas por las partes involucradas',
      ROTULO,
    )
    numeroSeccion += 1

    const sepX = 14
    const anchoFirma = (ANCHO_UTIL - sepX) / 2
    const firmantes = [
      { titulo: `Por ${d.empresa.razonSocial}`, sub: 'Representante / Administración' },
      {
        titulo: `Por ${d.empresaGrupo || 'Empresa del grupo'}`,
        sub: 'Representante / Obligación compensada',
      },
      {
        titulo: `Por ${d.destinatario || 'Contratista / Destinatario'}`,
        sub: 'Representante / Acreedor',
      },
      { titulo: 'Contabilidad / Auditoría', sub: 'Revisión y archivo de cierre' },
    ]

    firmantes.forEach((f, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = IZQ + col * (anchoFirma + sepX)
      const yLinea = y + 15 + row * 23

      doc.setDrawColor(TINTA).setLineWidth(0.35)
      doc.line(x, yLinea, x + anchoFirma, yLinea)
      doc.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor('#1c1917')
      doc.text(ajustar(doc, f.titulo, anchoFirma), x, yLinea + 4)
      doc.setFont('helvetica', 'normal').setFontSize(6.6).setTextColor(GRIS)
      doc.text(`${f.sub} · Firma, nombre y sello`, x, yLinea + 7.5)
    })
    y += 50
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 6. ANEXO DETALLADO DE NOTAS INCLUIDAS (OPCIONAL)
  // ─────────────────────────────────────────────────────────────────────────
  if (d.conAnexo && vigentes.length > 0) {
    if (y + 28 > ABAJO - 14) {
      doc.addPage()
      y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
    }
    y = tituloSeccion(
      doc,
      y,
      `${numeroSeccion}. Anexo: relación de notas cerradas por compensación`,
      `${vigentes.length} ${vigentes.length === 1 ? 'nota vigente incluida' : 'notas vigentes incluidas'} en el presente cierre`,
      ROTULO,
    )
    numeroSeccion += 1

    const COL = {
      idx: { x: IZQ, w: 10 },
      nota: { x: IZQ + 10, w: 28 },
      ns: { x: IZQ + 38, w: 28 },
      fecha: { x: IZQ + 66, w: 22 },
      trans: { x: IZQ + 88, w: 56 },
      estado: { x: IZQ + 144, w: 34 },
    }

    const pintarCabAnexo = (yCab: number) => {
      const H = 6.8
      doc.setFillColor(ROTULO)
      doc.rect(IZQ, yCab, ANCHO_UTIL, H, 'F')
      const yT = yCab + 4.6
      doc.setFont('helvetica', 'bold').setFontSize(6.7).setTextColor('#FFFFFF')
      doc.text('#', COL.idx.x + COL.idx.w / 2, yT, { align: 'center' })
      doc.text('NOTA DESPACHO', COL.nota.x + 2, yT)
      doc.text('NOTA SALIDA', COL.ns.x + 2, yT)
      doc.text('FECHA', COL.fecha.x + COL.fecha.w / 2, yT, { align: 'center' })
      doc.text('VEHÍCULO / CHOFER', COL.trans.x + 2, yT)
      doc.text('CONDICIÓN', COL.estado.x + COL.estado.w - 2, yT, { align: 'right' })
      return yCab + H
    }

    y = pintarCabAnexo(y)
    const ordenadas = [...vigentes].sort((a, b) =>
      a.numero.localeCompare(b.numero, 'es', { numeric: true }),
    )

    ordenadas.forEach((n, idx) => {
      const trans = transporteTexto(n)
      const altoFila = trans.chofer ? 8.2 : 6.1
      if (y + altoFila > ABAJO - 14) {
        doc.addPage()
        y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
        y = pintarCabAnexo(y)
      }
      doc.setFillColor(idx % 2 === 1 ? FILA_ALTERNA : '#ffffff')
      doc.rect(IZQ, y, ANCHO_UTIL, altoFila, 'F')
      doc.setDrawColor(HAIRLINE).setLineWidth(0.18)
      doc.line(IZQ, y + altoFila, DER, y + altoFila)

      const yT = y + 4.1
      doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(GRIS)
      doc.text(String(idx + 1), COL.idx.x + COL.idx.w / 2, yT, { align: 'center' })

      doc.setFont('helvetica', 'bold').setFontSize(7.1).setTextColor('#1c1917')
      doc.text(ajustar(doc, n.numero, COL.nota.w - 3), COL.nota.x + 2, yT)

      doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(TINTA)
      doc.text(ajustar(doc, n.nota_salida ?? '—', COL.ns.w - 3), COL.ns.x + 2, yT)

      doc.text(fechaCorta(n.fecha), COL.fecha.x + COL.fecha.w / 2, yT, { align: 'center' })

      doc.setFont('helvetica', 'bold').setFontSize(6.9).setTextColor('#1c1917')
      doc.text(ajustar(doc, trans.vehiculo, COL.trans.w - 3), COL.trans.x + 2, yT)
      if (trans.chofer) {
        doc.setFont('helvetica', 'normal').setFontSize(6.1).setTextColor(GRIS)
        doc.text(ajustar(doc, trans.chofer, COL.trans.w - 3), COL.trans.x + 2, yT + 2.9)
      }

      const cerrada = estaCerradaPorCompensacion(n)
      doc.setFont('helvetica', 'bold').setFontSize(6.4).setTextColor(VERDE)
      doc.text(
        cerrada ? 'Cerrada · Comp.' : 'Incluida en acta',
        COL.estado.x + COL.estado.w - 2,
        yT,
        { align: 'right' },
      )

      y += altoFila
    })

    doc.setDrawColor(ROTULO).setLineWidth(0.45)
    doc.line(IZQ, y, DER, y)
    y += 5.5
  }

  // Notas excluidas del convenio (por ejemplo, imputadas a prepago hacia la cantera)
  if (excluidasVigentes.length > 0) {
    if (y + 28 > ABAJO - 14) {
      doc.addPage()
      y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
    }
    const detalleExcl =
      d.notaExcluidasTexto?.trim() ||
      `No se cierran en este convenio; quedan imputadas al prepago del destinatario hacia ${d.empresa.razonSocial}.`
    y = tituloSeccion(
      doc,
      y,
      `${numeroSeccion}. Notas excluidas del convenio (prepago / aparte)`,
      `${excluidasVigentes.length} nota${excluidasVigentes.length === 1 ? '' : 's'} aparte · ${detalleExcl}`,
      '#d97706',
    )
    numeroSeccion += 1

    const COL_EX = {
      idx: { x: IZQ, w: 10 },
      nota: { x: IZQ + 10, w: 28 },
      ns: { x: IZQ + 38, w: 28 },
      fecha: { x: IZQ + 66, w: 22 },
      trans: { x: IZQ + 88, w: 50 },
      estado: { x: IZQ + 138, w: 40 },
    }

    doc.setFillColor('#b45309')
    doc.rect(IZQ, y, ANCHO_UTIL, 6.6, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor('#FFFFFF')
    doc.text('#', COL_EX.idx.x + COL_EX.idx.w / 2, y + 4.5, { align: 'center' })
    doc.text('NOTA DESPACHO', COL_EX.nota.x + 2, y + 4.5)
    doc.text('NOTA SALIDA', COL_EX.ns.x + 2, y + 4.5)
    doc.text('FECHA', COL_EX.fecha.x + COL_EX.fecha.w / 2, y + 4.5, { align: 'center' })
    doc.text('VEHÍCULO / CHOFER', COL_EX.trans.x + 2, y + 4.5)
    doc.text('TRATAMIENTO', COL_EX.estado.x + COL_EX.estado.w - 2, y + 4.5, { align: 'right' })
    y += 6.6

    const ordenadasEx = [...excluidasVigentes].sort((a, b) =>
      a.numero.localeCompare(b.numero, 'es', { numeric: true }),
    )
    ordenadasEx.forEach((n, idx) => {
      const trans = transporteTexto(n)
      const altoFila = trans.chofer ? 8.2 : 6.1
      if (y + altoFila > ABAJO - 14) {
        doc.addPage()
        y = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
      }
      doc.setFillColor(idx % 2 === 1 ? '#fffbeb' : '#ffffff')
      doc.rect(IZQ, y, ANCHO_UTIL, altoFila, 'F')
      doc.setDrawColor('#fde68a').setLineWidth(0.2)
      doc.line(IZQ, y + altoFila, DER, y + altoFila)

      const yT = y + 4.1
      doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(GRIS)
      doc.text(String(idx + 1), COL_EX.idx.x + COL_EX.idx.w / 2, yT, { align: 'center' })

      doc.setFont('helvetica', 'bold').setFontSize(7.1).setTextColor('#1c1917')
      doc.text(ajustar(doc, n.numero, COL_EX.nota.w - 3), COL_EX.nota.x + 2, yT)

      doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(TINTA)
      doc.text(ajustar(doc, n.nota_salida ?? '—', COL_EX.ns.w - 3), COL_EX.ns.x + 2, yT)

      doc.text(fechaCorta(n.fecha), COL_EX.fecha.x + COL_EX.fecha.w / 2, yT, { align: 'center' })

      doc.setFont('helvetica', 'bold').setFontSize(6.9).setTextColor('#1c1917')
      doc.text(ajustar(doc, trans.vehiculo, COL_EX.trans.w - 3), COL_EX.trans.x + 2, yT)
      if (trans.chofer) {
        doc.setFont('helvetica', 'normal').setFontSize(6.1).setTextColor(GRIS)
        doc.text(ajustar(doc, trans.chofer, COL_EX.trans.w - 3), COL_EX.trans.x + 2, yT + 2.9)
      }

      doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor('#92400e')
      doc.text('Prepago / Aparte', COL_EX.estado.x + COL_EX.estado.w - 2, yT, { align: 'right' })

      y += altoFila
    })

    doc.setDrawColor('#b45309').setLineWidth(0.45)
    doc.line(IZQ, y, DER, y)
    y += 3
    doc.setFont('helvetica', 'italic').setFontSize(6.6).setTextColor('#92400e')
    const notaPieEx = doc.splitTextToSize(
      `Nota: ${detalleExcl} Estas notas NO fueron selladas ni descontadas en el presente cierre de convenio.`,
      ANCHO_UTIL,
    ) as string[]
    doc.text(notaPieEx, IZQ, y + 1.5, { lineHeightFactor: 1.28 })
    y += notaPieEx.length * 3 + 3
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 7. ANEXO: SOPORTE DEL PRESUPUESTO EN IMÁGENES (OPCIONAL, MÁX. 6)
  // ─────────────────────────────────────────────────────────────────────────
  if (soportesImagen.length > 0) {
    for (let idx = 0; idx < soportesImagen.length; idx++) {
      const archivo = soportesImagen[idx]
      const { dataUrl, width, height } = await cargarImagenComoJpeg(archivo)
      doc.addPage()
      let ySop = cabeceraContinuacion(doc, logo, d.empresa.razonSocial, d.referencia, d.fechaCierre)
      if (idx === 0) {
        ySop = tituloSeccion(
          doc,
          ySop,
          `${numeroSeccion}. Anexo: soporte del presupuesto`,
          `${soportesImagen.length} imagen${soportesImagen.length === 1 ? '' : 'es'} adjunta${soportesImagen.length === 1 ? '' : 's'} como respaldo`,
          MARCA,
        )
        numeroSeccion += 1
      }
      const altoPieSop = 11
      const maxH = Math.max(60, ABAJO - ySop - altoPieSop - 6)
      const maxW = ANCHO_UTIL - 6
      const ratio = Math.min(maxW / width, maxH / height)
      const drawW = width * ratio
      const drawH = height * ratio
      const marcoX = IZQ
      const marcoW = ANCHO_UTIL
      const marcoH = drawH + 6
      const imgX = marcoX + (marcoW - drawW) / 2
      const imgY = ySop + 3

      doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.3)
      doc.roundedRect(marcoX, ySop, marcoW, marcoH, 1.4, 1.4, 'FD')
      doc.addImage(dataUrl, 'JPEG', imgX, imgY, drawW, drawH)

      doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(GRIS)
      doc.text(
        ajustar(doc, `Soporte ${idx + 1} de ${soportesImagen.length} · ${archivo.name}`, ANCHO_UTIL),
        IZQ + ANCHO_UTIL / 2,
        ySop + marcoH + 4.8,
        { align: 'center' },
      )
    }
  }

  // Pie de página en todas las páginas del acta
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

  let blobFinal = doc.output('blob')
  if (soportePdf) {
    const { PDFDocument } = await import('pdf-lib')
    const actaDoc = await PDFDocument.load(await blobFinal.arrayBuffer())
    let soporteDoc: Awaited<ReturnType<typeof PDFDocument.load>>
    try {
      soporteDoc = await PDFDocument.load(await soportePdf.arrayBuffer())
    } catch {
      throw new Error(
        `No se pudo anexar el PDF de soporte («${soportePdf.name}»). Verifica que no tenga contraseña ni esté dañado.`,
      )
    }
    const paginasSoporte = await actaDoc.copyPages(soporteDoc, soporteDoc.getPageIndices())
    paginasSoporte.forEach((pg) => actaDoc.addPage(pg))
    actaDoc.setTitle(titulo)
    const bytesUnidos = await actaDoc.save()
    blobFinal = new Blob([new Uint8Array(bytesUnidos)], { type: 'application/pdf' })
  }

  return {
    blob: blobFinal,
    nombre: nombreArchivoCierre({
      destinatario: d.destinatario,
      referencia: d.referencia,
      fechaCierre: d.fechaCierre,
      conLogo: d.conLogo,
      conMateriales: d.conMateriales,
      conPresupuesto: d.conPresupuesto,
      conFirmas: d.conFirmas,
      conAnexo: d.conAnexo,
      conSoporte,
    }),
  }
}
