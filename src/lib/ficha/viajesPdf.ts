/*
  Los papeles de los viajes de camiones.

  Reproducen las dos hojas de Excel que hoy se llevan a mano: la planilla
  diaria por camión y el registro de pago por empresa.

  POR QUÉ EL REGISTRO DE PAGO NO SALE EN MATRIZ

  En la hoja de cálculo es empresa × día del mes, y en papel eso no cabe: la
  caja útil de esta casa son 150 mm en vertical, y treinta y un días serían
  columnas de menos de cinco milímetros. Apaisarlo obligaría a un segundo juego
  de márgenes y de membrete, es decir a duplicar `papel.ts` — que es justo lo
  que este plan prometió no hacer.

  Así que el papel va en lista —una línea por empresa y día, con su acumulado—
  y la matriz se conserva en los otros dos sitios donde sí cabe: la pantalla,
  que la dibuja entera, y el CSV, que se abre en la hoja de cálculo con la
  misma forma que tiene hoy. Las tres salen de la misma vista, así que no
  pueden discrepar.

  EL PAGO DEL DÍA ES UN TERCER PAPEL Y NO UN RECORTE DEL DEL MES

  Porque responde otra pregunta. El del mes sirve para cuadrar y para ver la
  tendencia; el del día se le enseña al transportista y dice una sola cosa:
  cuánto se le debe por lo de hoy. Meter ahí el acumulado, los otros días o la
  matriz sería contestarle algo que no preguntó. Sale de la misma vista que
  los otros dos, filtrada por fecha.
*/
import { logoComoImagen } from '@/lib/ficha/logo'
import { ABAJO, ARRIBA, PIE, ajustar } from '@/lib/ficha/hoja'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import {
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  encajar,
  fechaCorta,
  fechaLarga,
  etiquetaValor,
  firmas,
  lineaEmpresa,
  membrete,
  pieDePagina,
  seccion,
  tabla,
  tituloDocumento,
  type Bordes,
  type Celda,
  type Columna,
  type EmpresaPapel,
} from '@/lib/ficha/papel'

const decimal2 = new Intl.NumberFormat('es-VE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const numero = (v: string | number): string => decimal2.format(Number(v ?? 0))

/** Entera si es entera: ocho viajes no se leen «8,00». */
const cantidad = (v: string | number): string => {
  const n = Number(v ?? 0)
  return Number.isInteger(n) ? n.toLocaleString('es-VE') : decimal2.format(n)
}

/**
 * El guion del papel.
 *
 * Es la misma regla que en la pantalla: lo que no se sabe va en blanco. Un
 * cero en la columna de metros cúbicos diría que ese camión no movió nada.
 */
const oNada = (v: string | null | undefined, comoDinero = false): string => {
  if (v === null || v === undefined) return '—'
  return comoDinero ? `$ ${numero(v)}` : cantidad(v)
}

export interface ViajeDelPapel {
  secuencia: number
  tramo_dice: string
  hora: string | null
  carga_m3: string | null
  precio_usd: string | null
  estado: string
  motivo_anulacion: string | null
}

export interface CamionDelPapel {
  placa: string
  vehiculo: string | null
  transportista: string
  chofer: string | null
  viajes: ViajeDelPapel[]
}

/*
  QUIÉN FIRMA UN DÍA QUE CARGARON O APROBARON VARIOS.

  Christopher, 16/09/2026: el registro diario lleva «Registrado y aprobado», y
  nunca más de dos rayas. Pero un día lo pueden cargar dos personas y aprobarlo
  otras dos. Firma en cada raya quien más viajes cargó o aprobó, y los demás se
  nombran en el resumen con cuántos: el papel no calla a nadie que participó.
*/
export interface FirmaDelDia {
  nombre: string | null
  /** Cuántos viajes cargó o aprobó quien firma. */
  cuantos: number
  imagen: string | null
  /** Los demás que también cargaron o aprobaron ese día, con cuántos viajes. */
  otros: string | null
}

export interface FirmasDelDia {
  registro: FirmaDelDia
  aprobacion: FirmaDelDia
  /** Los que todavía esperan: sin ellos, «Aprobado por» se leería completo. */
  porAprobar: number
}

export interface DatosRegistroDiario {
  dia: string
  /** Cuando se filtró por una empresa, su nombre. Nulo si salen todas. */
  empresa: string | null
  camiones: CamionDelPapel[]
  /**
   * Listar también los viajes anulados y los rechazados.
   *
   * Por defecto NO salen. Christopher, 21/09/2026: el 17 y el 18 se cargaron
   * viajes con la fecha mal y hubo que anularlos y rechazarlos; el papel que
   * iba a administración los listaba mezclados con los buenos y «se confunde».
   * Nunca sumaron —ni viajes, ni m³, ni dinero—, así que quitarlos de la lista
   * no cambia ninguna cifra. Siguen en la pantalla y en la base: no se borra
   * nada, y esta casilla los devuelve al papel cuando haga falta revisarlos.
   */
  conDescartados?: boolean
  /** Quién va en «Registrado por» y en «Aprobado por». */
  firmas?: FirmasDelDia | null
  empresa_papel: EmpresaPapel
  emitidoPor: string
  momento: Date
}

/* Los anchos suman los 150 mm útiles. */
const COLUMNAS_VIAJE: Columna[] = [
  { titulo: 'N.º', ancho: 14 },
  { titulo: 'Ruta', ancho: 52 },
  { titulo: 'Hora', ancho: 20 },
  { titulo: 'm³', ancho: 22, alDerecha: true },
  { titulo: 'Precio', ancho: 24, alDerecha: true },
  { titulo: 'Estado', ancho: 18 },
]

/**
 * El registro diario de viajes: un bloque por camión.
 *
 * Es la tercera captura del Excel. Con `empresa` puesta, la cuarta.
 */
export async function armarRegistroDeViajes(d: DatosRegistroDiario): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  /*
    Lo descartado no sale, salvo que se pida. Un camión al que solo le queden
    viajes descartados tampoco: no hizo ningún viaje que contar. Y al quitarlos
    se renumera, para que el papel no salte del 11 al 35 sin explicación.
  */
  const descartado = (v: { estado: string }) => v.estado === 'ANULADO' || v.estado === 'RECHAZADO'
  const camiones: CamionDelPapel[] = d.conDescartados
    ? d.camiones
    : d.camiones
        .map((c) => ({
          ...c,
          viajes: c.viajes.filter((v) => !descartado(v)).map((v, i) => ({ ...v, secuencia: i + 1 })),
        }))
        .filter((c) => c.viajes.length > 0)

  // Cuentan lo aprobado y lo anterior a la aprobación. Lo que espera sale en
  // su renglón, pero no suma.
  const vivos = (c: CamionDelPapel) =>
    c.viajes.filter((v) => v.estado === 'REGISTRADO' || v.estado === 'APROBADO')

  const totalViajes = camiones.reduce((s, c) => s + vivos(c).length, 0)
  const conCarga = camiones.flatMap((c) => vivos(c)).filter((v) => v.carga_m3 !== null)
  const sinCarga = totalViajes - conCarga.length
  const totalM3 = conCarga.reduce((s, v) => s + Number(v.carga_m3), 0)

  const hayDinero = camiones.some((c) => vivos(c).some((v) => v.precio_usd !== null))
  const totalUsd = camiones
    .flatMap((c) => vivos(c))
    .reduce((s, v) => s + Number(v.precio_usd ?? 0), 0)

  let y = membrete(doc, logo, {
    empresa: d.empresa_papel,
    datos: [
      ['Día', fechaCorta(d.dia)],
      ['Generado', fechaLarga(d.momento)],
    ],
  })

  y = tituloDocumento(doc, y, 'Registro diario de acarreos internos')
  y = lineaEmpresa(
    doc,
    y,
    `${d.empresa_papel.razonSocial} · RIF ${d.empresa_papel.rif} · Acarreos internos`,
  )

  const f = d.firmas
  const quienYCuantos = (x: FirmaDelDia) =>
    x.nombre
      ? `${x.nombre}${x.otros ? ` (${cantidad(x.cuantos)}) · también ${x.otros}` : ''}`
      : null
  const registradoPor = f ? quienYCuantos(f.registro) : null
  const aprobadoPor = !f
    ? null
    : f.aprobacion.nombre
      ? `${quienYCuantos(f.aprobacion)}${f.porAprobar > 0 ? ` · ${cantidad(f.porAprobar)} por aprobar` : ''}`
      : f.porAprobar > 0
        ? `Pendiente: ${cantidad(f.porAprobar)} ${f.porAprobar === 1 ? 'viaje' : 'viajes'} por aprobar`
        : null

  y = seccion(doc, y, 'Resumen del día')
  y = etiquetaValor(doc, y, [
    ['Empresa', d.empresa ?? 'Todas'],
    ['Camiones', String(camiones.length)],
    ['Viajes', cantidad(totalViajes)],
    ['Metros cúbicos', sinCarga > 0 ? `${cantidad(totalM3)} (parcial)` : cantidad(totalM3)],
    ...(hayDinero ? ([['Total a pagar', `$ ${numero(totalUsd)}`]] as Array<[string, string]>) : []),
    ...(sinCarga > 0
      ? ([
          [
            'Sin medir',
            `${cantidad(sinCarga)} viajes no suman m³: esos camiones no tienen carga útil cargada`,
          ],
        ] as Array<[string, string]>)
      : []),
    ...(registradoPor ? ([['Registrado por', registradoPor]] as Array<[string, string]>) : []),
    ...(aprobadoPor ? ([['Aprobado por', aprobadoPor]] as Array<[string, string]>) : []),
  ])

  // Lo que ocupan las dos rayas con su nombre debajo, y la firma encima si la hay.
  const huecoDeFirmas = f ? (f.registro.imagen || f.aprobacion.imagen ? 18 : 8) : 0
  const altoDeFirmas = f ? huecoDeFirmas + 14 : 0

  for (const [i, camion] of camiones.entries()) {
    // Un bloque no se parte dejando el rótulo solo al final de la hoja: si no
    // caben el título y tres renglones, se empieza en la siguiente.
    const hueco = 4.5 + 6.5 + Math.min(camion.viajes.length, 3) * 8.8 + 8
    /*
      EL ÚLTIMO CAMIÓN SE LLEVA LAS FIRMAS. Si con ellas no cabe en lo que queda
      de hoja, empieza la siguiente y las rayas van debajo de él: cabiendo el
      camión solo, las firmas se iban a una hoja en blanco, que es un papel que
      nadie quiere firmar. El alto es una cuenta aproximada —un renglón que se
      parte ocupa más—; si falla, las firmas saltan de hoja igual, abajo.
    */
    const todoElBloque = 4.5 + 6.5 + camion.viajes.length * 8.8 + 8
    const esElUltimo = i === camiones.length - 1
    if (
      y + hueco > ABAJO - 30 ||
      (esElUltimo &&
        f &&
        y + todoElBloque + altoDeFirmas > PIE - 3 &&
        ARRIBA + todoElBloque + altoDeFirmas <= PIE - 3)
    ) {
      doc.addPage()
      y = ARRIBA
    }

    doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(TINTA)
    doc.text(
      [camion.placa, camion.transportista, camion.chofer, camion.vehiculo]
        .filter(Boolean)
        .join(' · ')
        .toUpperCase(),
      20 + 10,
      y,
    )
    y += 4.5

    const suyosVivos = vivos(camion)
    const suMonto = suyosVivos.reduce((s, v) => s + Number(v.precio_usd ?? 0), 0)
    const suDinero = suyosVivos.some((v) => v.precio_usd !== null)

    y = tabla(
      doc,
      y,
      COLUMNAS_VIAJE,
      camion.viajes.map((v) => [
        String(v.secuencia),
        // La flecha de la pantalla no existe en la letra del PDF: salía «!'».
        v.tramo_dice.replace(/\s*(→|->)\s*/g, ' a '),
        v.hora?.slice(0, 5) ?? '—',
        oNada(v.carga_m3),
        oNada(v.precio_usd, true),
        ({ ANULADO: 'Anulado', RECHAZADO: 'Rechazado', POR_APROBAR: 'Por aprobar' } as Record<string, string>)[
          v.estado
        ] ?? '',
      ]),
      suDinero
        ? `${camion.placa} · ${cantidad(suyosVivos.length)} viajes   $ ${numero(suMonto)}`
        : `${camion.placa} · ${cantidad(suyosVivos.length)} viajes`,
    )
  }

  /*
    Las dos rayas, después del último camión y enteras en una hoja: una firma
    partida entre dos páginas no la firma nadie.
  */
  if (f) {
    if (y + altoDeFirmas > PIE - 3) {
      doc.addPage()
      y = ARRIBA
    }
    firmas(
      doc,
      Math.max(y + huecoDeFirmas, ABAJO - 26),
      { texto: 'Registrado por', nombre: f.registro.nombre, imagen: f.registro.imagen },
      { texto: 'Aprobado por', nombre: f.aprobacion.nombre, imagen: f.aprobacion.imagen },
    )
  }

  pieDePagina(
    doc,
    `Registro diario de viajes · ${fechaCorta(d.dia)} · emitido por ${d.emitidoPor}`,
  )

  doc.setProperties({ title: `Registro diario de viajes — ${d.dia}` })

  const sufijo = (d.empresa ?? 'todas').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return { blob: doc.output('blob'), nombre: `viajes-${d.dia}-${sufijo}.pdf` }
}

type Doc = import('jspdf').jsPDF

export interface LineaDePago {
  transportista: string
  fecha: string
  viajes: number
  m3: string | null
  monto_usd: string | null
  acumulado_usd: string | null
}

/** Detalle diario por camión y ruta (proviene de `v_acarreos_dia`) para enriquecer el formato ejecutivo. */
export interface DetalleDiaPagoPdf {
  fecha: string
  transportista: string
  placa: string | null
  vehiculo: string | null
  chofer: string | null
  ruta: string | null
  viajes: number
  por_aprobar: number
  m3: string | null
  monto_usd: string | null
}

export interface DatosRegistroDePago {
  /** El período, con las dos fechas incluidas, en AAAA-MM-DD. */
  desde: string
  hasta: string
  /** Cuando se filtró por una empresa, su nombre. Nulo si salen todas. */
  empresa: string | null
  /** El acumulado de cada línea tiene que venir calculado dentro del período. */
  lineas: LineaDePago[]
  /** Desglose opcional por camión/chofer/ruta del período (`v_acarreos_dia`). */
  detallesDia?: DetalleDiaPagoPdf[]
  /** Tasa BCV referencial vigente (Bs/$) para mostrar equivalencia en bolívares. */
  tasaBcv?: number | null
  empresa_papel: EmpresaPapel
  emitidoPor: string
  momento: Date
}

export interface LineaDelDia {
  transportista: string
  viajes: number
  m3: string | null
  monto_usd: string | null
}

export interface DatosPagoDelDia {
  dia: string
  /** Cuando se filtró por una empresa, su nombre. Nulo si salen todas. */
  empresa: string | null
  lineas: LineaDelDia[]
  /** Desglose opcional por camión/chofer/ruta del día (`v_acarreos_dia`). */
  detallesDia?: DetalleDiaPagoPdf[]
  /** Tasa BCV referencial vigente (Bs/$) para mostrar equivalencia en bolívares. */
  tasaBcv?: number | null
  empresa_papel: EmpresaPapel
  emitidoPor: string
  momento: Date
}

/* ───────────────────── Geometría y utilidades ejecutivas A4 (178 mm útiles) */

const EJ_IZQ = 16
const EJ_DER = 194
const EJ_ANCHO = EJ_DER - EJ_IZQ // 178 mm
const EJ_ARRIBA = 15
const EJ_ABAJO = 277
const EJ_PIE = 284

const DIAS_SEM_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES_CORTO = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.']

/** «Lun 02 nov. 2026» sin depender de la zona horaria del navegador. */
function fechaConDiaSemana(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return fechaCorta(iso)
  const d = new Date(`${iso}T12:00:00Z`)
  const sem = DIAS_SEM_CORTO[d.getUTCDay()] ?? ''
  const dia = iso.slice(8, 10)
  const mes = MESES_CORTO[Number(iso.slice(5, 7)) - 1] ?? iso.slice(5, 7)
  const anio = iso.slice(0, 4)
  return `${sem} ${dia} ${mes} ${anio}`
}

/** «01/09/2026 al 11/09/2026», o una sola fecha si el período es de un día. */
const periodoDice = (desde: string, hasta: string): string => {
  const f = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
  return desde === hasta ? f(desde) : `${f(desde)} al ${f(hasta)}`
}

const limpiarFlechaRuta = (s: string): string => s.replace(/\s*(→|->)\s*/g, ' a ').trim()

const fmtUsd = (v: number): string => `$ ${numero(v)}`
const fmtBs = (v: number): string => `Bs ${numero(v)}`
const fmtPct = (parte: number, total: number): string =>
  total > 0 ? `${decimal2.format((parte / total) * 100)} %` : '0,00 %'

function textoUnaLineaEj(
  doc: Doc,
  texto: string,
  x: number,
  y: number,
  anchoMax: number,
  tallaBase: number,
  estilo: 'bold' | 'normal' = 'normal',
  align: 'left' | 'right' | 'center' = 'left',
  tallaMin = 5.6,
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

function pintarPastillaEj(
  doc: Doc,
  texto: string,
  xDerecha: number,
  yBase: number,
  anchoMax: number,
  estilo: { fondo: string; texto: string; borde?: string },
  tallaBase = 6.4,
): number {
  doc.setFont('helvetica', 'bold')
  const pad = 3.2
  let talla = tallaBase
  while (talla > 4.8) {
    doc.setFontSize(talla)
    if (doc.getTextWidth(texto) + pad <= anchoMax) break
    talla -= 0.2
  }
  doc.setFontSize(talla)
  const ajustado = doc.getTextWidth(texto) + pad <= anchoMax ? texto : ajustar(doc, texto, anchoMax - pad)
  const w = Math.min(anchoMax, Math.max(doc.getTextWidth(ajustado) + pad, 14))
  const h = 4.6
  const x = xDerecha - w
  const yCaja = yBase - 3.3

  doc.setFillColor(estilo.fondo)
  if (estilo.borde) {
    doc.setDrawColor(estilo.borde).setLineWidth(0.22)
    doc.roundedRect(x, yCaja, w, h, 1.0, 1.0, 'FD')
  } else {
    doc.roundedRect(x, yCaja, w, h, 1.0, 1.0, 'F')
  }
  doc.setTextColor(estilo.texto)
  doc.text(ajustado, x + w / 2, yBase, { align: 'center' })
  return w
}

function cabeceraEjecutivaAcarreos(
  doc: Doc,
  logo: string,
  d: {
    tituloCaja: string
    empresa: EmpresaPapel
    filasControl: Array<{ etiqueta: string; valor: string; destacado?: boolean }>
  },
): number {
  const y = EJ_ARRIBA
  const ANCHO_CAJA = 72
  const xCaja = EJ_DER - ANCHO_CAJA

  const LADO_LOGO = 22
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', EJ_IZQ, y - 0.5, LADO_LOGO, LADO_LOGO)
    } catch {
      /* continúa sin logo */
    }
  }

  const xTexto = logo ? EJ_IZQ + LADO_LOGO + 4.2 : EJ_IZQ
  const anchoNombre = xCaja - xTexto - 4

  const nombre = (d.empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.').toUpperCase()
  doc.setTextColor(MARCA)
  textoUnaLineaEj(doc, nombre, xTexto, y + 5, anchoNombre, 14.2, 'bold', 'left', 9.5)

  let bajoIzq = y + 5
  const subtitulo = (d.empresa.actividad || 'PRODUCCIÓN DE AGREGADOS').toUpperCase()
  doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor(ROTULO)
  doc.text(ajustar(doc, `${subtitulo} · ACARREOS INTERNOS`, anchoNombre), xTexto, y + 9.8)
  bajoIzq = y + 9.8

  const rifTxt = `RIF: ${d.empresa.rif || 'J-50209170-0'}`
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
  doc.text(rifTxt, xTexto, bajoIzq + 4.4)
  bajoIzq += 4.4

  if (d.empresa.domicilio) {
    doc.setFont('helvetica', 'normal').setFontSize(7.0).setTextColor(GRIS)
    const lineasDom = (doc.splitTextToSize(d.empresa.domicilio.toUpperCase(), anchoNombre) as string[]).slice(0, 2)
    doc.text(lineasDom, xTexto, bajoIzq + 3.8, { lineHeightFactor: 1.25 })
    bajoIzq = bajoIzq + 3.8 + (lineasDom.length - 1) * 2.8
  }
  if (d.empresa.contacto) {
    doc.setTextColor(GRIS)
    textoUnaLineaEj(doc, d.empresa.contacto, xTexto, bajoIzq + 3.6, anchoNombre, 6.8, 'normal', 'left', 5.4)
    bajoIzq += 3.6
  }
  bajoIzq = Math.max(bajoIzq, y + LADO_LOGO - 1)

  const ALTO_CAB = 6.6
  const ALTO_FILA = 5.0
  const altoCaja = ALTO_CAB + d.filasControl.length * ALTO_FILA + 2.2
  const yCaja = y - 0.5

  doc.setFillColor('#faf8f6')
  doc.setDrawColor('#d6d3d1').setLineWidth(0.3)
  doc.roundedRect(xCaja, yCaja, ANCHO_CAJA, altoCaja, 1.4, 1.4, 'FD')

  doc.setFillColor(MARCA)
  doc.rect(xCaja, yCaja, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor('#FFFFFF')
  doc.text(d.tituloCaja.toUpperCase(), xCaja + ANCHO_CAJA / 2, yCaja + 4.5, { align: 'center' })

  let yFila = yCaja + ALTO_CAB + 3.9
  d.filasControl.forEach((f, idx) => {
    if (idx > 0) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(xCaja + 3, yFila - 3.4, EJ_DER - 3, yFila - 3.4)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.5).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 3, yFila)

    doc.setTextColor(f.destacado ? MARCA : TINTA)
    textoUnaLineaEj(
      doc,
      f.valor,
      EJ_DER - 3,
      yFila,
      ANCHO_CAJA - 26,
      f.destacado ? 7.5 : 7.1,
      'bold',
      'right',
      5.6,
    )
    yFila += ALTO_FILA
  })

  const yRegla = Math.max(bajoIzq + 3.2, yCaja + altoCaja + 2.8)
  doc.setDrawColor(MARCA).setLineWidth(0.7)
  doc.line(EJ_IZQ, yRegla, EJ_DER, yRegla)

  return yRegla + 4.5
}

function cabeceraContinuacionAcarreos(
  doc: Doc,
  logo: string,
  titulo: string,
  razonSocial: string,
  periodoTexto: string,
): number {
  const LADO = 11.5
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', EJ_IZQ, EJ_ARRIBA - 1, LADO, LADO)
    } catch {
      /* continúa sin logo */
    }
  }
  const xTxt = logo ? EJ_IZQ + LADO + 3.2 : EJ_IZQ

  doc.setTextColor(MARCA).setFont('helvetica', 'bold').setFontSize(9.2)
  doc.text(titulo.toUpperCase(), xTxt, EJ_ARRIBA + 4.0)

  doc.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(ROTULO)
  doc.text(
    ajustar(doc, (razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.').toUpperCase(), 95),
    xTxt,
    EJ_ARRIBA + 8.2,
  )

  doc.setFont('helvetica', 'bold').setFontSize(7.3).setTextColor(TINTA)
  doc.text(`Período: ${periodoTexto}`, EJ_DER, EJ_ARRIBA + 6.2, { align: 'right' })

  const yRegla = EJ_ARRIBA + 11.8
  doc.setDrawColor(MARCA).setLineWidth(0.55)
  doc.line(EJ_IZQ, yRegla, EJ_DER, yRegla)

  return yRegla + 4.8
}

function pintarTarjetasKpiAcarreos(
  doc: Doc,
  y: number,
  tarjetas: Array<{
    acento: string
    titulo: string
    valor: string
    linea1: string
    linea2: string
    colorLinea2?: string
  }>,
): number {
  const GAP = 4
  const ancho = (EJ_ANCHO - GAP * 2) / 3
  const alto = 22

  tarjetas.forEach((t, i) => {
    const x = EJ_IZQ + i * (ancho + GAP)
    doc.setFillColor('#ffffff')
    doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.roundedRect(x, y, ancho, alto, 1.3, 1.3, 'FD')

    doc.setFillColor(t.acento)
    doc.rect(x, y, 2.1, alto, 'F')

    const xTexto = x + 4.6
    const anchoTexto = ancho - 6.8

    doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor(t.acento)
    doc.text(t.titulo.toUpperCase(), xTexto, y + 4.7)

    doc.setTextColor('#1c1917')
    textoUnaLineaEj(doc, t.valor, xTexto, y + 11.0, anchoTexto, 11.0, 'bold', 'left', 7.8)

    doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(TINTA)
    doc.text(ajustar(doc, t.linea1, anchoTexto), xTexto, y + 15.9)

    const col2 = t.colorLinea2 ?? GRIS
    doc.setFont('helvetica', col2 !== GRIS ? 'bold' : 'normal').setFontSize(6.4).setTextColor(col2)
    doc.text(ajustar(doc, t.linea2, anchoTexto), xTexto, y + 19.7)
  })

  return y + alto + 5.5
}

function tituloSeccionAcarreos(
  doc: Doc,
  y: number,
  titulo: string,
  subtitulo?: string,
  colorBarra = MARCA,
): number {
  doc.setFillColor(colorBarra)
  doc.rect(EJ_IZQ, y, 2.2, 5.0, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(9.2).setTextColor(ROTULO)
  const mayus = titulo.toUpperCase()
  doc.text(mayus, EJ_IZQ + 4.4, y + 3.9)

  if (subtitulo) {
    const xSub = EJ_IZQ + 4.4 + doc.getTextWidth(mayus) + 3
    if (xSub < EJ_DER - 15) {
      doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(GRIS)
      doc.text(ajustar(doc, subtitulo, EJ_DER - xSub), xSub, y + 3.9)
    }
  }

  return y + 6.8
}

interface ColTablaEjecutiva {
  titulo: string
  ancho: number
  align?: 'left' | 'right' | 'center'
  negrita?: boolean
  unaLinea?: boolean
}

interface FilaTablaEjecutiva {
  celdas: string[]
  subtituloCol0?: string | null
  destacada?: boolean
}

function pintarTablaEjecutivaAcarreos(
  doc: Doc,
  y0: number,
  columnas: ColTablaEjecutiva[],
  filas: FilaTablaEjecutiva[],
  pieTotales: { celdas: string[]; notaIzquierda?: string } | null,
  nuevaPagina: () => number,
  colorCabecera = MARCA,
): number {
  const PAD_X = 2.2
  const ALTO_CAB = 7.4
  let y = y0
  let yInicioTramo = y

  const xs: number[] = []
  let cursor = EJ_IZQ
  for (const c of columnas) {
    xs.push(cursor)
    cursor += c.ancho
  }

  const cerrarMarcoTramo = (yFin: number) => {
    doc.setDrawColor('#d6d3d1').setLineWidth(0.28)
    doc.line(EJ_IZQ, yInicioTramo, EJ_IZQ, yFin)
    doc.line(EJ_DER, yInicioTramo, EJ_DER, yFin)
    doc.setDrawColor(colorCabecera).setLineWidth(0.45)
    doc.line(EJ_IZQ, yFin, EJ_DER, yFin)
  }

  const pintarCabecera = () => {
    doc.setFillColor(colorCabecera)
    doc.rect(EJ_IZQ, y, EJ_ANCHO, ALTO_CAB, 'F')

    doc.setDrawColor('#b86354').setLineWidth(0.2)
    for (let i = 1; i < xs.length; i++) {
      doc.line(xs[i], y + 1.3, xs[i], y + ALTO_CAB - 1.3)
    }

    doc.setFont('helvetica', 'bold').setFontSize(6.7).setTextColor('#FFFFFF')
    columnas.forEach((col, i) => {
      const x =
        col.align === 'right'
          ? xs[i] + col.ancho - PAD_X
          : col.align === 'center'
            ? xs[i] + col.ancho / 2
            : xs[i] + PAD_X
      textoUnaLineaEj(
        doc,
        col.titulo.toUpperCase(),
        x,
        y + 4.9,
        col.ancho - PAD_X * 2,
        6.7,
        'bold',
        col.align ?? 'left',
        5.5,
      )
    })
    y += ALTO_CAB
  }

  if (y + ALTO_CAB + 10 > EJ_ABAJO) {
    y = nuevaPagina()
    yInicioTramo = y
  }
  pintarCabecera()

  filas.forEach((fila, idx) => {
    const lineasPorCol = columnas.map((col, cIdx) => {
      const txt = (fila.celdas[cIdx] ?? '').trim()
      if (!txt) return ['—']
      if (col.unaLinea || col.align === 'right') return [txt]
      doc.setFont('helvetica', col.negrita || cIdx === 0 ? 'bold' : 'normal').setFontSize(7.3)
      return (doc.splitTextToSize(txt, Math.max(8, col.ancho - PAD_X * 2)) as string[]).slice(0, 3)
    })

    const sub0 = fila.subtituloCol0?.trim() || ''
    const lineasSub0 = sub0
      ? (() => {
          doc.setFont('helvetica', 'normal').setFontSize(6.3)
          return (doc.splitTextToSize(sub0, Math.max(8, columnas[0].ancho - PAD_X * 2)) as string[]).slice(0, 2)
        })()
      : []

    const renglonesCol0 = lineasPorCol[0].length + lineasSub0.length
    const maxRenglones = Math.max(renglonesCol0, ...lineasPorCol.slice(1).map((l) => l.length))
    const altoFila = Math.max(6.6, 4.0 + maxRenglones * 3.0 + (lineasSub0.length > 0 ? 0.6 : 0))

    if (y + altoFila > EJ_ABAJO - (idx === filas.length - 1 && pieTotales ? 9 : 0)) {
      cerrarMarcoTramo(y)
      y = nuevaPagina()
      yInicioTramo = y
      pintarCabecera()
    }

    if (fila.destacada) {
      doc.setFillColor('#fefaf6')
      doc.rect(EJ_IZQ, y, EJ_ANCHO, altoFila, 'F')
    } else if (idx % 2 === 1) {
      doc.setFillColor(FILA_ALTERNA)
      doc.rect(EJ_IZQ, y, EJ_ANCHO, altoFila, 'F')
    }

    doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
    doc.line(EJ_IZQ, y + altoFila, EJ_DER, y + altoFila)

    columnas.forEach((col, cIdx) => {
      const estilo: 'bold' | 'normal' = col.negrita || (cIdx === 0 && Boolean(sub0)) ? 'bold' : 'normal'
      const colorTxt = cIdx === 0 || col.negrita ? TINTA : '#374151'
      doc.setTextColor(colorTxt)

      if (col.unaLinea || col.align === 'right' || col.align === 'center') {
        const x =
          col.align === 'right'
            ? xs[cIdx] + col.ancho - PAD_X
            : col.align === 'center'
              ? xs[cIdx] + col.ancho / 2
              : xs[cIdx] + PAD_X
        textoUnaLineaEj(
          doc,
          lineasPorCol[cIdx][0],
          x,
          y + 4.5,
          col.ancho - PAD_X * 2,
          7.3,
          estilo,
          col.align ?? 'left',
          5.6,
        )
      } else {
        doc.setFont('helvetica', estilo).setFontSize(7.3)
        doc.text(lineasPorCol[cIdx], xs[cIdx] + PAD_X, y + 4.4, { lineHeightFactor: 1.24 })
        if (cIdx === 0 && lineasSub0.length > 0) {
          const ySub = y + 4.4 + lineasPorCol[0].length * 3.0
          doc.setFont('helvetica', 'normal').setFontSize(6.2).setTextColor(GRIS)
          doc.text(lineasSub0, xs[0] + PAD_X, ySub, { lineHeightFactor: 1.2 })
        }
      }
    })

    y += altoFila
  })

  if (pieTotales) {
    const altoTot = 7.4
    if (y + altoTot > EJ_ABAJO) {
      cerrarMarcoTramo(y)
      y = nuevaPagina()
      yInicioTramo = y
      pintarCabecera()
    }

    doc.setFillColor('#f5efe9')
    doc.rect(EJ_IZQ, y, EJ_ANCHO, altoTot, 'F')
    doc.setDrawColor(MARCA).setLineWidth(0.35)
    doc.line(EJ_IZQ, y, EJ_DER, y)

    columnas.forEach((col, cIdx) => {
      const val = (pieTotales.celdas[cIdx] ?? '').trim()
      if (!val) return
      const x =
        col.align === 'right'
          ? xs[cIdx] + col.ancho - PAD_X
          : col.align === 'center'
            ? xs[cIdx] + col.ancho / 2
            : xs[cIdx] + PAD_X
      doc.setTextColor(cIdx === 0 || col.negrita ? MARCA : TINTA)
      textoUnaLineaEj(
        doc,
        val,
        x,
        y + 5.0,
        col.ancho - PAD_X * 2,
        7.5,
        'bold',
        col.align ?? 'left',
        5.8,
      )
    })

    y += altoTot
  }

  cerrarMarcoTramo(y)
  return y + 5.5
}

function pintarBloqueFirmasConformidad(
  doc: Doc,
  y0: number,
  emitidoPor: string,
  nuevaPagina: () => number,
  terceraCasilla = { cargo: 'AUTORIZADO PARA PAGO', area: 'Administración / Gerencia General' },
): number {
  const ALTO_BLOQUE = 30
  let y = y0 + 2
  if (y + ALTO_BLOQUE > EJ_ABAJO) {
    y = nuevaPagina() + 2
  }

  y = tituloSeccionAcarreos(
    doc,
    y,
    'Control, revisión y conformidad de liquidación',
    'Respaldo administrativo de viajes verificados y aprobados en sistema',
    ROTULO,
  )

  const GAP = 4.5
  const ancho = (EJ_ANCHO - GAP * 2) / 3
  const altoCaja = 21
  const casillas = [
    {
      rotulo: 'ELABORADO Y VERIFICADO POR',
      nombre: (emitidoPor || 'Control de Operaciones').toUpperCase(),
      sub: 'Control de Acarreos / Romana',
    },
    {
      rotulo: 'CONFORMADO POR',
      nombre: 'SUPERVISIÓN DE OPERACIONES',
      sub: 'Explotación y Planta',
    },
    {
      rotulo: terceraCasilla.cargo,
      nombre: terceraCasilla.area.toUpperCase(),
      sub: 'Firma y sello de conformidad',
    },
  ]

  casillas.forEach((c, idx) => {
    const x = EJ_IZQ + idx * (ancho + GAP)
    doc.setFillColor('#fafaf9')
    doc.setDrawColor('#d6d3d1').setLineWidth(0.26)
    doc.roundedRect(x, y, ancho, altoCaja, 1.2, 1.2, 'FD')

    doc.setFont('helvetica', 'bold').setFontSize(6.2).setTextColor(GRIS)
    doc.text(c.rotulo, x + ancho / 2, y + 4.2, { align: 'center' })

    const yLinea = y + 13.8
    doc.setDrawColor('#a8a29e').setLineWidth(0.3)
    doc.line(x + 6, yLinea, x + ancho - 6, yLinea)

    doc.setTextColor(TINTA)
    textoUnaLineaEj(doc, c.nombre, x + ancho / 2, yLinea + 3.6, ancho - 6, 7.0, 'bold', 'center', 5.6)

    doc.setFont('helvetica', 'normal').setFontSize(6.1).setTextColor(GRIS)
    doc.text(ajustar(doc, c.sub, ancho - 6), x + ancho / 2, yLinea + 6.4, { align: 'center' })
  })

  return y + altoCaja + 4
}

function pintarPiesEjecutivosAcarreos(doc: Doc, textoIzquierda: string) {
  const paginas = doc.getNumberOfPages()
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i)
    doc.setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.line(EJ_IZQ, EJ_PIE - 3.6, EJ_DER, EJ_PIE - 3.6)

    doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(GRIS)
    doc.text(ajustar(doc, textoIzquierda, EJ_ANCHO - 26), EJ_IZQ, EJ_PIE)

    doc.setFont('helvetica', 'bold').setFontSize(7.0).setTextColor(ROTULO)
    doc.text(`Página ${i} de ${paginas}`, EJ_DER, EJ_PIE, { align: 'right' })
  }
}

/** El registro de pago de un período, con resumen ejecutivo consolidado, rutas y desglose diario por empresa. */
export async function armarRegistroDePago(d: DatosRegistroDePago): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  const periodo = periodoDice(d.desde, d.hasta)
  const razonSocial = d.empresa_papel.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.'
  const tasa = Number(d.tasaBcv ?? 0) > 0 ? Number(d.tasaBcv) : 0
  const hayDinero = d.lineas.some((l) => l.monto_usd !== null)

  const detallesFiltrados = (d.detallesDia ?? []).filter(
    (x) => !d.empresa || x.transportista === d.empresa,
  )
  const detallesConViajes = detallesFiltrados.filter((x) => x.viajes > 0)
  const porAprobarTotal = detallesFiltrados.reduce((s, x) => s + Number(x.por_aprobar ?? 0), 0)

  const totalViajes = d.lineas.reduce((s, l) => s + l.viajes, 0)
  const totalUsd = d.lineas.reduce((s, l) => s + Number(l.monto_usd ?? 0), 0)
  const totalBs = tasa > 0 ? totalUsd * tasa : 0
  const lineasConM3 = d.lineas.filter((l) => l.m3 !== null && Number(l.m3) > 0)
  const totalM3 = lineasConM3.reduce((s, l) => s + Number(l.m3 ?? 0), 0)
  const diasUnicos = [...new Set(d.lineas.map((l) => l.fecha))].sort()
  const empresas = [...new Set(d.lineas.map((l) => l.transportista))].sort((a, b) => {
    const montoA = d.lineas
      .filter((l) => l.transportista === a)
      .reduce((s, l) => s + Number(l.monto_usd ?? 0), 0)
    const montoB = d.lineas
      .filter((l) => l.transportista === b)
      .reduce((s, l) => s + Number(l.monto_usd ?? 0), 0)
    return hayDinero && montoB !== montoA ? montoB - montoA : a.localeCompare(b, 'es')
  })

  const placasGlobales = new Set(
    detallesConViajes.map((x) => x.placa?.trim()).filter((p): p is string => Boolean(p)),
  )
  const rutasGlobales = new Set(
    detallesConViajes
      .map((x) => (x.ruta ? limpiarFlechaRuta(x.ruta) : ''))
      .filter((r) => Boolean(r)),
  )

  const nuevaPagina = () => {
    doc.addPage()
    return cabeceraContinuacionAcarreos(
      doc,
      logo,
      'Relación ejecutiva de pago de acarreos',
      razonSocial,
      periodo,
    )
  }

  let y = cabeceraEjecutivaAcarreos(doc, logo, {
    tituloCaja: 'Relación de pago de acarreos',
    empresa: d.empresa_papel,
    filasControl: [
      { etiqueta: 'PERÍODO', valor: periodo, destacado: true },
      { etiqueta: 'EMITIDO', valor: fechaLarga(d.momento) },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || 'Sistema' },
      {
        etiqueta: 'ALCANCE',
        valor: d.empresa
          ? d.empresa
          : `Todas (${empresas.length} ${empresas.length === 1 ? 'compañía' : 'compañías'})`,
      },
      ...(hayDinero && tasa > 0
        ? [{ etiqueta: 'TASA REF. BCV', valor: `Bs ${decimal2.format(tasa)} / $` }]
        : []),
    ],
  })

  const tarifaPromGlobal = totalViajes > 0 ? totalUsd / totalViajes : 0
  y = pintarTarjetasKpiAcarreos(doc, y, [
    {
      acento: ROTULO,
      titulo: 'Actividad del período',
      valor: `${cantidad(totalViajes)} ${totalViajes === 1 ? 'viaje aprobado' : 'viajes aprobados'}`,
      linea1: `${empresas.length} ${empresas.length === 1 ? 'compañía' : 'compañías'} · ${diasUnicos.length} ${diasUnicos.length === 1 ? 'día operado' : 'días operados'}${placasGlobales.size > 0 ? ` · ${placasGlobales.size} equipos` : ''}`,
      linea2:
        porAprobarTotal > 0
          ? `${cantidad(porAprobarTotal)} ${porAprobarTotal === 1 ? 'viaje pendiente' : 'viajes pendientes'} por aprobar (excluidos)`
          : 'Solo incluye viajes verificados y aprobados',
      colorLinea2: porAprobarTotal > 0 ? '#92400e' : GRIS,
    },
    {
      acento: MARCA,
      titulo: 'Monto total a liquidar',
      valor: hayDinero ? fmtUsd(totalUsd) : 'Monto reservado',
      linea1:
        !hayDinero
          ? 'Requiere permiso «Ver el pago de los viajes»'
          : tasa > 0
            ? `Ref. BCV: ${fmtBs(totalBs)}`
            : 'Liquidación expresada en divisas ($)',
      linea2: hayDinero
        ? `Promedio: ${fmtUsd(tarifaPromGlobal)} por viaje ejecutado`
        : 'Control operativo de viajes sin valoración',
    },
    {
      acento: '#0f766e',
      titulo: 'Volumen y rutas internas',
      valor: totalM3 > 0 ? `${cantidad(totalM3)} m³` : 'Liquidación por viaje',
      linea1:
        rutasGlobales.size > 0
          ? `${rutasGlobales.size} ${rutasGlobales.size === 1 ? 'ruta interna operada' : 'rutas internas operadas'}`
          : `${diasUnicos.length} ${diasUnicos.length === 1 ? 'jornada registrada' : 'jornadas registradas'}`,
      linea2:
        totalM3 > 0
          ? lineasConM3.length < d.lineas.length
            ? 'Volumen parcial (algunos equipos operan por tarifa de viaje)'
            : 'Suma de carga útil medida en los viajes del período'
          : 'Tarifas pactadas por viaje según tramo operativo',
    },
  ])

  // ───────────────────────────────────────────────────────────────────────────
  // 1. RESUMEN CONSOLIDADO POR COMPAÑÍA TRANSPORTISTA
  // ───────────────────────────────────────────────────────────────────────────
  y = tituloSeccionAcarreos(
    doc,
    y,
    'Resumen consolidado por compañía transportista',
    hayDinero && tasa > 0
      ? `Divisas ($) y referencia BCV (${fmtBs(tasa)}/$)`
      : 'Consolidado general del período',
  )

  const mostrarColBs = hayDinero && tasa > 0
  const colsConsolidado: ColTablaEjecutiva[] = mostrarColBs
    ? [
        { titulo: 'Compañía / Flota activa', ancho: 44 },
        { titulo: 'Días', ancho: 12, align: 'right', unaLinea: true },
        { titulo: 'Viajes', ancho: 15, align: 'right', unaLinea: true },
        { titulo: 'Volumen m³', ancho: 19, align: 'right', unaLinea: true },
        { titulo: 'Prom./Viaje', ancho: 19, align: 'right', unaLinea: true },
        { titulo: 'Total ($)', ancho: 23, align: 'right', negrita: true, unaLinea: true },
        { titulo: 'Ref. en Bs', ancho: 32, align: 'right', unaLinea: true },
        { titulo: '% $', ancho: 14, align: 'right', unaLinea: true },
      ]
    : [
        { titulo: 'Compañía / Flota activa', ancho: 58 },
        { titulo: 'Días', ancho: 16, align: 'right', unaLinea: true },
        { titulo: 'Viajes', ancho: 20, align: 'right', unaLinea: true },
        { titulo: 'Volumen m³', ancho: 24, align: 'right', unaLinea: true },
        { titulo: 'Prom./Viaje', ancho: 22, align: 'right', unaLinea: true },
        { titulo: 'Total ($)', ancho: 24, align: 'right', negrita: true, unaLinea: true },
        { titulo: '%', ancho: 14, align: 'right', unaLinea: true },
      ]

  const filasConsolidado: FilaTablaEjecutiva[] = empresas.map((emp) => {
    const suyas = d.lineas.filter((l) => l.transportista === emp)
    const detEmp = detallesConViajes.filter((x) => x.transportista === emp)
    const placasEmp = [...new Set(detEmp.map((x) => x.placa?.trim()).filter((p): p is string => Boolean(p)))]
    const rutasEmp = [
      ...new Set(detEmp.map((x) => (x.ruta ? limpiarFlechaRuta(x.ruta) : '')).filter(Boolean)),
    ]
    const subViajes = suyas.reduce((s, l) => s + l.viajes, 0)
    const subConM3 = suyas.some((l) => l.m3 !== null && Number(l.m3) > 0)
    const subM3 = suyas.reduce((s, l) => s + Number(l.m3 ?? 0), 0)
    const subUsd = suyas.reduce((s, l) => s + Number(l.monto_usd ?? 0), 0)
    const prom = subViajes > 0 ? subUsd / subViajes : 0

    const partesSub: string[] = []
    if (placasEmp.length > 0) {
      const muestra = placasEmp.slice(0, 4).join(', ') + (placasEmp.length > 4 ? ` (+${placasEmp.length - 4})` : '')
      partesSub.push(`${placasEmp.length} ${placasEmp.length === 1 ? 'camión' : 'camiones'}: ${muestra}`)
    }
    if (rutasEmp.length === 1) {
      partesSub.push(rutasEmp[0])
    } else if (rutasEmp.length > 1) {
      partesSub.push(`${rutasEmp.length} rutas operadas`)
    }

    const base = [
      emp,
      String(suyas.length),
      cantidad(subViajes),
      subConM3 ? `${cantidad(subM3)} m³` : '—',
      hayDinero ? fmtUsd(prom) : '—',
      hayDinero ? fmtUsd(subUsd) : '—',
    ]

    return {
      celdas: mostrarColBs
        ? [...base, fmtBs(subUsd * tasa), fmtPct(subUsd, totalUsd)]
        : [...base, hayDinero ? fmtPct(subUsd, totalUsd) : fmtPct(subViajes, totalViajes)],
      subtituloCol0: partesSub.join('  |  ') || null,
    }
  })

  y = pintarTablaEjecutivaAcarreos(
    doc,
    y,
    colsConsolidado,
    filasConsolidado,
    {
      celdas: mostrarColBs
        ? [
            `TOTAL GENERAL (${empresas.length} ${empresas.length === 1 ? 'COMPAÑÍA' : 'COMPAÑÍAS'})`,
            String(diasUnicos.length),
            cantidad(totalViajes),
            totalM3 > 0 ? `${cantidad(totalM3)} m³` : '—',
            hayDinero ? fmtUsd(tarifaPromGlobal) : '—',
            hayDinero ? fmtUsd(totalUsd) : '—',
            fmtBs(totalBs),
            '100,00 %',
          ]
        : [
            `TOTAL GENERAL (${empresas.length} ${empresas.length === 1 ? 'COMPAÑÍA' : 'COMPAÑÍAS'})`,
            String(diasUnicos.length),
            cantidad(totalViajes),
            totalM3 > 0 ? `${cantidad(totalM3)} m³` : '—',
            hayDinero ? fmtUsd(tarifaPromGlobal) : '—',
            hayDinero ? fmtUsd(totalUsd) : '—',
            '100,00 %',
          ],
    },
    nuevaPagina,
  )

  // ───────────────────────────────────────────────────────────────────────────
  // 2. DESGLOSE OPERATIVO POR RUTA DE ACARREO (si hay detalle de rutas)
  // ───────────────────────────────────────────────────────────────────────────
  if (detallesConViajes.length > 0) {
    const mapaRutas = new Map<
      string,
      {
        ruta: string
        companias: Set<string>
        placas: Set<string>
        viajes: number
        m3: number
        conM3: boolean
        usd: number
      }
    >()

    for (const item of detallesConViajes) {
      const claveRuta = item.ruta ? limpiarFlechaRuta(item.ruta) : 'Tramo interno general'
      const actual = mapaRutas.get(claveRuta) ?? {
        ruta: claveRuta,
        companias: new Set<string>(),
        placas: new Set<string>(),
        viajes: 0,
        m3: 0,
        conM3: false,
        usd: 0,
      }
      actual.companias.add(item.transportista)
      if (item.placa?.trim()) actual.placas.add(item.placa.trim())
      actual.viajes += item.viajes
      if (item.m3 !== null && Number(item.m3) > 0) {
        actual.m3 += Number(item.m3)
        actual.conM3 = true
      }
      actual.usd += Number(item.monto_usd ?? 0)
      mapaRutas.set(claveRuta, actual)
    }

    const listaRutas = [...mapaRutas.values()].sort((a, b) =>
      hayDinero && b.usd !== a.usd ? b.usd - a.usd : b.viajes - a.viajes,
    )

    if (listaRutas.length > 0) {
      if (y + 26 > EJ_ABAJO) y = nuevaPagina()

      y = tituloSeccionAcarreos(
        doc,
        y,
        'Desglose operativo por ruta de acarreo',
        'Distribución por tramo de origen y destino en cantera',
        '#b45309',
      )

      const colsRutas: ColTablaEjecutiva[] = mostrarColBs
        ? [
            { titulo: 'Ruta (Origen a Destino)', ancho: 52 },
            { titulo: 'Equipos', ancho: 14, align: 'right', unaLinea: true },
            { titulo: 'Viajes', ancho: 16, align: 'right', unaLinea: true },
            { titulo: 'Volumen m³', ancho: 18, align: 'right', unaLinea: true },
            { titulo: 'Tarifa prom.', ancho: 19, align: 'right', unaLinea: true },
            { titulo: 'Subtotal ($)', ancho: 21, align: 'right', negrita: true, unaLinea: true },
            { titulo: 'Ref. en Bs', ancho: 26, align: 'right', unaLinea: true },
            { titulo: '%', ancho: 12, align: 'right', unaLinea: true },
          ]
        : [
            { titulo: 'Ruta (Origen a Destino)', ancho: 68 },
            { titulo: 'Equipos', ancho: 16, align: 'right', unaLinea: true },
            { titulo: 'Viajes', ancho: 20, align: 'right', unaLinea: true },
            { titulo: 'Volumen m³', ancho: 22, align: 'right', unaLinea: true },
            { titulo: 'Tarifa prom.', ancho: 20, align: 'right', unaLinea: true },
            { titulo: 'Subtotal ($)', ancho: 20, align: 'right', negrita: true, unaLinea: true },
            { titulo: '%', ancho: 12, align: 'right', unaLinea: true },
          ]

      y = pintarTablaEjecutivaAcarreos(
        doc,
        y,
        colsRutas,
        listaRutas.map((r) => {
          const prom = r.viajes > 0 ? r.usd / r.viajes : 0
          const subComp = [...r.companias].join(', ')
          const base = [
            r.ruta,
            r.placas.size > 0 ? String(r.placas.size) : String(r.companias.size),
            cantidad(r.viajes),
            r.conM3 ? `${cantidad(r.m3)} m³` : '—',
            hayDinero ? fmtUsd(prom) : '—',
            hayDinero ? fmtUsd(r.usd) : '—',
          ]
          return {
            celdas: mostrarColBs
              ? [...base, fmtBs(r.usd * tasa), fmtPct(r.usd, totalUsd)]
              : [...base, hayDinero ? fmtPct(r.usd, totalUsd) : fmtPct(r.viajes, totalViajes)],
            subtituloCol0: `Compañías: ${subComp}`,
          }
        }),
        null,
        nuevaPagina,
        ROTULO,
      )
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 3. RELACIÓN DETALLADA DÍA POR DÍA POR COMPAÑÍA TRANSPORTISTA
  // ───────────────────────────────────────────────────────────────────────────
  if (y + 32 > EJ_ABAJO) y = nuevaPagina()

  y = tituloSeccionAcarreos(
    doc,
    y,
    'Relación detallada por compañía y jornada diaria',
    'Cronológico con equipos, rutas y acumulado',
  )

  const tieneDetalleEquipos = detallesConViajes.length > 0
  const colsEmpresa: ColTablaEjecutiva[] = tieneDetalleEquipos
    ? [
        { titulo: 'Fecha', ancho: 25, unaLinea: true, negrita: true },
        { titulo: 'Equipos y choferes', ancho: 41 },
        { titulo: 'Rutas operadas', ancho: 37 },
        { titulo: 'Viajes', ancho: 13, align: 'right', unaLinea: true },
        { titulo: 'm³', ancho: 14, align: 'right', unaLinea: true },
        { titulo: 'Tarifa', ancho: 15, align: 'right', unaLinea: true },
        { titulo: 'Monto ($)', ancho: 16, align: 'right', negrita: true, unaLinea: true },
        { titulo: 'Acumulado', ancho: 17, align: 'right', unaLinea: true },
      ]
    : [
        { titulo: 'Fecha de operación', ancho: 42, unaLinea: true, negrita: true },
        { titulo: 'Condición', ancho: 40, unaLinea: true },
        { titulo: 'Viajes aprobados', ancho: 22, align: 'right', unaLinea: true },
        { titulo: 'Volumen (m³)', ancho: 22, align: 'right', unaLinea: true },
        { titulo: 'Tarifa prom.', ancho: 18, align: 'right', unaLinea: true },
        { titulo: 'Monto día ($)', ancho: 17, align: 'right', negrita: true, unaLinea: true },
        { titulo: 'Acumulado ($)', ancho: 17, align: 'right', unaLinea: true },
      ]

  empresas.forEach((emp, idxEmp) => {
    const suyas = d.lineas
      .filter((l) => l.transportista === emp)
      .sort((a, b) => a.fecha.localeCompare(b.fecha))
    const detEmp = detallesConViajes.filter((x) => x.transportista === emp)
    const placasEmp = [...new Set(detEmp.map((x) => x.placa?.trim()).filter((p): p is string => Boolean(p)))]
    const subViajes = suyas.reduce((s, l) => s + l.viajes, 0)
    const subConM3 = suyas.some((l) => l.m3 !== null && Number(l.m3) > 0)
    const subM3 = suyas.reduce((s, l) => s + Number(l.m3 ?? 0), 0)
    const subUsd = suyas.reduce((s, l) => s + Number(l.monto_usd ?? 0), 0)
    const subProm = subViajes > 0 ? subUsd / subViajes : 0

    // Evitar que la banda de la empresa quede huérfana al final de la hoja
    if (y + 28 > EJ_ABAJO) {
      y = nuevaPagina()
    }

    // Banda ejecutiva de cabecera de la compañía
    const altoBanda = 10.5
    doc.setFillColor('#f7f3ef')
    doc.setDrawColor('#d6cfc9').setLineWidth(0.26)
    doc.roundedRect(EJ_IZQ, y, EJ_ANCHO, altoBanda, 1.1, 1.1, 'FD')
    doc.setFillColor(MARCA)
    doc.rect(EJ_IZQ, y, 2.2, altoBanda, 'F')

    doc.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(TINTA)
    doc.text(ajustar(doc, `${idxEmp + 1}. ${emp.toUpperCase()}`, 102), EJ_IZQ + 4.5, y + 4.4)

    const metaIzq = [
      `${suyas.length} ${suyas.length === 1 ? 'jornada activa' : 'jornadas activas'}`,
      placasEmp.length > 0
        ? `${placasEmp.length} ${placasEmp.length === 1 ? 'equipo' : 'equipos'} (${placasEmp.slice(0, 5).join(', ')}${placasEmp.length > 5 ? '…' : ''})`
        : null,
      hayDinero && tasa > 0 ? `Ref. BCV: ${fmtBs(subUsd * tasa)}` : null,
    ]
      .filter(Boolean)
      .join('  ·  ')
    doc.setFont('helvetica', 'normal').setFontSize(6.5).setTextColor(GRIS)
    doc.text(ajustar(doc, metaIzq, 118), EJ_IZQ + 4.5, y + 8.3)

    const textoPastilla = hayDinero
      ? `${cantidad(subViajes)} viajes · ${fmtUsd(subUsd)}`
      : `${cantidad(subViajes)} viajes aprobados`
    pintarPastillaEj(doc, textoPastilla, EJ_DER - 3, y + 6.3, 62, {
      fondo: '#ffffff',
      texto: MARCA,
      borde: '#dfc2ba',
    })

    y += altoBanda + 1.8

    let corridoEmpresa = 0
    const filasEmpresa: FilaTablaEjecutiva[] = suyas.map((l) => {
      const montoDia = Number(l.monto_usd ?? 0)
      corridoEmpresa += montoDia
      const promDia = l.viajes > 0 ? montoDia / l.viajes : 0

      if (!tieneDetalleEquipos) {
        return {
          celdas: [
            fechaConDiaSemana(l.fecha),
            'Viajes verificados y aprobados',
            cantidad(l.viajes),
            l.m3 !== null && Number(l.m3) > 0 ? cantidad(l.m3) : '—',
            hayDinero ? fmtUsd(promDia) : '—',
            l.monto_usd !== null ? fmtUsd(montoDia) : '—',
            l.monto_usd !== null ? fmtUsd(corridoEmpresa) : '—',
          ],
        }
      }

      const detDia = detEmp.filter((x) => x.fecha === l.fecha)
      const equiposDia = [
        ...new Map(
          detDia.map((x) => {
            const p = x.placa?.trim() || x.vehiculo?.trim() || 'Unidad'
            const ch = x.chofer?.trim()
            const primerNombre = ch ? ch.split(/\s+/).slice(0, 2).join(' ') : null
            return [p, primerNombre ? `${p} (${primerNombre})` : p]
          }),
        ).values(),
      ]

      const porRutaDia = new Map<string, number>()
      for (const x of detDia) {
        const nr = x.ruta ? limpiarFlechaRuta(x.ruta) : 'Ruta interna'
        porRutaDia.set(nr, (porRutaDia.get(nr) ?? 0) + x.viajes)
      }
      const rutasDiaTexto = [...porRutaDia.entries()]
        .map(([rNom, cant]) => (porRutaDia.size > 1 ? `${rNom} (${cant})` : rNom))
        .join(' · ')

      return {
        celdas: [
          fechaConDiaSemana(l.fecha),
          equiposDia.join(', ') || 'Flota asignada',
          rutasDiaTexto || 'Tramo interno aprobado',
          cantidad(l.viajes),
          l.m3 !== null && Number(l.m3) > 0 ? cantidad(l.m3) : '—',
          hayDinero ? fmtUsd(promDia) : '—',
          l.monto_usd !== null ? fmtUsd(montoDia) : '—',
          l.monto_usd !== null ? fmtUsd(corridoEmpresa) : '—',
        ],
      }
    })

    y = pintarTablaEjecutivaAcarreos(
      doc,
      y,
      colsEmpresa,
      filasEmpresa,
      tieneDetalleEquipos
        ? {
            celdas: [
              'SUBTOTAL',
              tasa > 0 && hayDinero ? `Equiv. BCV: ${fmtBs(subUsd * tasa)}` : `${suyas.length} días trabajados`,
              hayDinero ? `Participación: ${fmtPct(subUsd, totalUsd)}` : '',
              cantidad(subViajes),
              subConM3 ? cantidad(subM3) : '—',
              hayDinero ? fmtUsd(subProm) : '—',
              hayDinero ? fmtUsd(subUsd) : '—',
              hayDinero ? fmtUsd(subUsd) : '—',
            ],
          }
        : {
            celdas: [
              `SUBTOTAL (${suyas.length} ${suyas.length === 1 ? 'DÍA' : 'DÍAS'})`,
              tasa > 0 && hayDinero ? `Equiv. BCV: ${fmtBs(subUsd * tasa)}` : `Participación: ${fmtPct(subViajes, totalViajes)}`,
              cantidad(subViajes),
              subConM3 ? cantidad(subM3) : '—',
              hayDinero ? fmtUsd(subProm) : '—',
              hayDinero ? fmtUsd(subUsd) : '—',
              hayDinero ? fmtUsd(subUsd) : '—',
            ],
          },
      nuevaPagina,
    )
  })

  // ───────────────────────────────────────────────────────────────────────────
  // 4. BLOQUE EJECUTIVO DE FIRMAS Y PIE DE PÁGINA NUMERADO
  // ───────────────────────────────────────────────────────────────────────────
  pintarBloqueFirmasConformidad(doc, y, d.emitidoPor, nuevaPagina)

  pintarPiesEjecutivosAcarreos(
    doc,
    `Relación de Pago de Acarreos (${periodo}) · Emitido por ${d.emitidoPor || 'Sistema'} · ${fechaLarga(d.momento)}`,
  )
  doc.setProperties({ title: `Registro de pago de viajes — ${periodo}` })

  const sufijo = d.empresa ? `-${d.empresa.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : ''
  return {
    blob: doc.output('blob'),
    nombre: `pago-viajes-${d.desde}_a_${d.hasta}${sufijo}.pdf`,
  }
}

/**
 * Liquidación ejecutiva de acarreos de un solo día (por todas las compañías o una en específico).
 */
export async function armarPagoDelDia(d: DatosPagoDelDia): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  const diaTexto = fechaCorta(d.dia)
  const razonSocial = d.empresa_papel.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.'
  const tasa = Number(d.tasaBcv ?? 0) > 0 ? Number(d.tasaBcv) : 0
  const hayDinero = d.lineas.some((l) => l.monto_usd !== null)
  const totalUsd = d.lineas.reduce((s, l) => s + Number(l.monto_usd ?? 0), 0)
  const totalBs = tasa > 0 ? totalUsd * tasa : 0
  const totalViajes = d.lineas.reduce((s, l) => s + l.viajes, 0)
  const conM3 = d.lineas.filter((l) => l.m3 !== null && Number(l.m3) > 0)
  const totalM3 = conM3.reduce((s, l) => s + Number(l.m3 ?? 0), 0)

  const detallesFiltrados = (d.detallesDia ?? []).filter(
    (x) => x.fecha === d.dia && (!d.empresa || x.transportista === d.empresa),
  )
  const detallesConViajes = detallesFiltrados.filter((x) => x.viajes > 0)
  const porAprobar = detallesFiltrados.reduce((s, x) => s + Number(x.por_aprobar ?? 0), 0)
  const placasActivas = new Set(
    detallesConViajes.map((x) => x.placa?.trim()).filter((p): p is string => Boolean(p)),
  )

  const nuevaPagina = () => {
    doc.addPage()
    return cabeceraContinuacionAcarreos(
      doc,
      logo,
      'Liquidación diaria de acarreos internos',
      razonSocial,
      diaTexto,
    )
  }

  let y = cabeceraEjecutivaAcarreos(doc, logo, {
    tituloCaja: 'Liquidación diaria de acarreos',
    empresa: d.empresa_papel,
    filasControl: [
      { etiqueta: 'FECHA', valor: fechaConDiaSemana(d.dia), destacado: true },
      { etiqueta: 'EMITIDO', valor: fechaLarga(d.momento) },
      { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || 'Sistema' },
      {
        etiqueta: 'COMPAÑÍA',
        valor: d.empresa ?? `Todas (${d.lineas.length})`,
      },
      ...(hayDinero && tasa > 0
        ? [{ etiqueta: 'TASA REF. BCV', valor: `Bs ${decimal2.format(tasa)} / $` }]
        : []),
    ],
  })

  const promViaje = totalViajes > 0 ? totalUsd / totalViajes : 0
  y = pintarTarjetasKpiAcarreos(doc, y, [
    {
      acento: ROTULO,
      titulo: 'Operación de la jornada',
      valor: `${cantidad(totalViajes)} ${totalViajes === 1 ? 'viaje aprobado' : 'viajes aprobados'}`,
      linea1: `${d.lineas.length} ${d.lineas.length === 1 ? 'compañía activa' : 'compañías activas'}${placasActivas.size > 0 ? ` · ${placasActivas.size} camiones` : ''}`,
      linea2:
        porAprobar > 0
          ? `${cantidad(porAprobar)} ${porAprobar === 1 ? 'viaje pendiente' : 'viajes pendientes'} por aprobar`
          : 'Jornada conciliada con viajes aprobados',
      colorLinea2: porAprobar > 0 ? '#92400e' : GRIS,
    },
    {
      acento: MARCA,
      titulo: 'Total del día a pagar',
      valor: hayDinero ? fmtUsd(totalUsd) : 'Monto reservado',
      linea1:
        !hayDinero
          ? 'Requiere permiso «Ver el pago de los viajes»'
          : tasa > 0
            ? `Ref. BCV: ${fmtBs(totalBs)}`
            : 'Monto neto expresado en divisas ($)',
      linea2: hayDinero ? `Tarifa promedio: ${fmtUsd(promViaje)} / viaje` : 'Solo conteo físico de viajes',
    },
    {
      acento: '#0f766e',
      titulo: 'Volumen acarreado',
      valor: totalM3 > 0 ? `${cantidad(totalM3)} m³` : 'Liquidación por viaje',
      linea1: fechaConDiaSemana(d.dia),
      linea2:
        totalM3 > 0
          ? conM3.length < d.lineas.length
            ? 'Volumen parcial según camiones con carga útil'
            : 'Suma total de metros cúbicos movilizados'
          : 'Unidades liquidadas por tarifa fija de ruta',
    },
  ])

  y = tituloSeccionAcarreos(
    doc,
    y,
    'Relación de pago por compañía transportista',
    'Montos devengados por los viajes aprobados en la fecha seleccionada',
  )

  const mostrarColBs = hayDinero && tasa > 0
  const lineasOrdenadas = [...d.lineas].sort(
    (a, b) => Number(b.monto_usd ?? 0) - Number(a.monto_usd ?? 0) || a.transportista.localeCompare(b.transportista, 'es'),
  )

  const colsDia: ColTablaEjecutiva[] = mostrarColBs
    ? [
        { titulo: 'Compañía transportista', ancho: 54 },
        { titulo: 'Equipos', ancho: 16, align: 'right', unaLinea: true },
        { titulo: 'Viajes', ancho: 18, align: 'right', unaLinea: true },
        { titulo: 'Volumen m³', ancho: 20, align: 'right', unaLinea: true },
        { titulo: 'Prom./Viaje', ancho: 20, align: 'right', unaLinea: true },
        { titulo: 'Monto ($)', ancho: 22, align: 'right', negrita: true, unaLinea: true },
        { titulo: 'Ref. en Bs', ancho: 28, align: 'right', unaLinea: true },
      ]
    : [
        { titulo: 'Compañía transportista', ancho: 74 },
        { titulo: 'Equipos', ancho: 20, align: 'right', unaLinea: true },
        { titulo: 'Viajes', ancho: 22, align: 'right', unaLinea: true },
        { titulo: 'Volumen m³', ancho: 22, align: 'right', unaLinea: true },
        { titulo: 'Prom./Viaje', ancho: 20, align: 'right', unaLinea: true },
        { titulo: 'Monto ($)', ancho: 20, align: 'right', negrita: true, unaLinea: true },
      ]

  y = pintarTablaEjecutivaAcarreos(
    doc,
    y,
    colsDia,
    lineasOrdenadas.map((l) => {
      const detEmp = detallesConViajes.filter((x) => x.transportista === l.transportista)
      const placas = [...new Set(detEmp.map((x) => x.placa?.trim()).filter((p): p is string => Boolean(p)))]
      const rutas = [...new Set(detEmp.map((x) => (x.ruta ? limpiarFlechaRuta(x.ruta) : '')).filter(Boolean))]
      const monto = Number(l.monto_usd ?? 0)
      const prom = l.viajes > 0 ? monto / l.viajes : 0
      const base = [
        l.transportista,
        placas.length > 0 ? String(placas.length) : '—',
        cantidad(l.viajes),
        l.m3 !== null && Number(l.m3) > 0 ? `${cantidad(l.m3)} m³` : '—',
        hayDinero ? fmtUsd(prom) : '—',
        l.monto_usd !== null ? fmtUsd(monto) : '—',
      ]
      return {
        celdas: mostrarColBs ? [...base, fmtBs(monto * tasa)] : base,
        subtituloCol0: [placas.join(', '), rutas.join(' · ')].filter(Boolean).join('  |  ') || null,
      }
    }),
    {
      celdas: mostrarColBs
        ? [
            `TOTAL DEL DÍA (${d.lineas.length} ${d.lineas.length === 1 ? 'COMPAÑÍA' : 'COMPAÑÍAS'})`,
            placasActivas.size > 0 ? String(placasActivas.size) : '—',
            cantidad(totalViajes),
            totalM3 > 0 ? `${cantidad(totalM3)} m³` : '—',
            hayDinero ? fmtUsd(promViaje) : '—',
            hayDinero ? fmtUsd(totalUsd) : '—',
            fmtBs(totalBs),
          ]
        : [
            `TOTAL DEL DÍA (${d.lineas.length} ${d.lineas.length === 1 ? 'COMPAÑÍA' : 'COMPAÑÍAS'})`,
            placasActivas.size > 0 ? String(placasActivas.size) : '—',
            cantidad(totalViajes),
            totalM3 > 0 ? `${cantidad(totalM3)} m³` : '—',
            hayDinero ? fmtUsd(promViaje) : '—',
            hayDinero ? fmtUsd(totalUsd) : '—',
          ],
    },
    nuevaPagina,
  )

  if (detallesConViajes.length > 0) {
    if (y + 26 > EJ_ABAJO) y = nuevaPagina()
    y = tituloSeccionAcarreos(
      doc,
      y,
      'Detalle de unidades, choferes y rutas de la jornada',
      'Desglose operativo por camión y tramo ejecutado',
      ROTULO,
    )

    y = pintarTablaEjecutivaAcarreos(
      doc,
      y,
      [
        { titulo: 'Placa / Unidad', ancho: 36, negrita: true },
        { titulo: 'Compañía', ancho: 34 },
        { titulo: 'Chofer', ancho: 32 },
        { titulo: 'Ruta ejecutada', ancho: 36 },
        { titulo: 'Viajes', ancho: 12, align: 'right', unaLinea: true },
        { titulo: 'm³', ancho: 13, align: 'right', unaLinea: true },
        { titulo: 'Monto ($)', ancho: 15, align: 'right', negrita: true, unaLinea: true },
      ],
      detallesConViajes.map((x) => ({
        celdas: [
          x.placa || 'Unidad',
          x.transportista,
          x.chofer || '—',
          x.ruta ? limpiarFlechaRuta(x.ruta) : 'Ruta interna',
          cantidad(x.viajes),
          x.m3 !== null && Number(x.m3) > 0 ? cantidad(x.m3) : '—',
          x.monto_usd !== null ? fmtUsd(Number(x.monto_usd)) : '—',
        ],
        subtituloCol0: x.vehiculo || null,
      })),
      null,
      nuevaPagina,
      ROTULO,
    )
  }

  pintarBloqueFirmasConformidad(doc, y, d.emitidoPor, nuevaPagina, {
    cargo: d.empresa ? 'RECIBÍ CONFORME (TRANSPORTISTA)' : 'AUTORIZADO PARA PAGO',
    area: d.empresa || 'Administración / Gerencia General',
  })

  pintarPiesEjecutivosAcarreos(
    doc,
    `Documento generado por el sistema · Liquidación Diaria de Acarreos (${diaTexto}) · Emitido por ${d.emitidoPor || 'Sistema'} · ${fechaLarga(d.momento)}`,
  )
  doc.setProperties({ title: `Pago de acarreos — ${d.dia}` })

  const sufijo = (d.empresa ?? 'todas').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return { blob: doc.output('blob'), nombre: `pago-acarreos-${d.dia}-${sufijo}.pdf` }
}

/* ═════════════════════════════════════════════ reporte semanal apaisado (A4) */

export interface FilaSemanalPdf {
  compania: string
  placa: string
  nombre: string
  chofer: string | null
  /** Los 7 días de lunes a domingo (índice 0 = Lun, 6 = Dom). */
  porDia: number[]
  viajes: number
  porAprobar: number
  m3: number | null
  montoUsd: number | null
}

export interface ResumenRutaSemanalPdf {
  ruta: string
  equipos: number
  viajes: number
  porAprobar: number
  m3: number | null
  montoUsd: number | null
}

export interface DatosReporteSemanal {
  desde: string
  hasta: string
  diasCortos: string[]
  companiaFiltro: string | null
  rutaFiltro: string | null
  filas: FilaSemanalPdf[]
  rutas: ResumenRutaSemanalPdf[]
  hayDinero: boolean
  empresa_papel: EmpresaPapel
  emitidoPor: string
  momento: Date
}

interface ColPeso {
  titulo: string
  ancho: number
  alDerecha?: boolean
}

function tablaApaisada(
  doc: Doc,
  y0: number,
  b: Bordes,
  abajo: number,
  arriba: number,
  tituloSeccion: string | null,
  columnas: ColPeso[],
  filas: string[][],
  totales?: string[],
): number {
  const util = b.der - b.izq
  const pesoTotal = columnas.reduce((s, c) => s + c.ancho, 0) || 1
  const anchos = columnas.map((c) => (c.ancho / pesoTotal) * util)
  const altoFila = 6.0
  const altoRenglon = 3.1
  let fila = y0

  const limpiarRuta = (s: string) => s.replace(/\s*(→|->)\s*/g, ' a ')
  const medir = (textos: string[], base: number, estilo: 'bold' | 'normal'): Celda[] =>
    columnas.map((_, j) =>
      encajar(doc, limpiarRuta(textos[j] ?? ''), Math.max(4, anchos[j] - 2.6), base, estilo),
    )
  const altoDe = (c: Celda[]) =>
    altoFila + (Math.max(1, ...c.map((x) => x.lineas.length)) - 1) * altoRenglon

  const pintar = (celdas: Celda[], alto: number, estilo: 'bold' | 'normal') => {
    let x = b.izq + 1.3
    columnas.forEach((c, j) => {
      doc.setFont('helvetica', estilo).setFontSize(celdas[j].talla)
      doc.text(celdas[j].lineas, c.alDerecha ? x + anchos[j] - 2.6 : x, fila + 4.1, {
        align: c.alDerecha ? 'right' : 'left',
        lineHeightFactor: 1.28,
      })
      x += anchos[j]
    })
    fila += alto
  }

  const cabecera = () => {
    const celdas = medir(
      columnas.map((c) => c.titulo.toUpperCase()),
      6.6,
      'bold',
    )
    const alto = altoDe(celdas)
    doc.setFillColor(MARCA)
    doc.rect(b.izq, fila, util, alto, 'F')
    doc.setTextColor('#FFFFFF')
    pintar(celdas, alto, 'bold')
  }

  if (tituloSeccion) {
    if (fila > abajo - 18) {
      doc.addPage()
      fila = arriba
    }
    doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(ROTULO)
    doc.text(limpiarRuta(tituloSeccion).toUpperCase(), b.izq, fila + 2)
    fila += 4.8
  }

  cabecera()

  filas.forEach((textos, i) => {
    const celdas = medir(textos, 7.2, 'normal')
    const alto = altoDe(celdas)
    if (fila + alto > abajo) {
      doc.addPage()
      fila = arriba
      cabecera()
    }
    if (i % 2 === 1) {
      doc.setFillColor(FILA_ALTERNA)
      doc.rect(b.izq, fila, util, alto, 'F')
    }
    doc.setTextColor(TINTA)
    pintar(celdas, alto, 'normal')
  })

  if (totales) {
    const celdas = medir(totales, 7.3, 'bold')
    const alto = altoDe(celdas)
    if (fila + alto > abajo) {
      doc.addPage()
      fila = arriba
    }
    doc.setFillColor(FILA_ALTERNA)
    doc.rect(b.izq, fila, util, alto, 'F')
    doc.setTextColor(TINTA)
    pintar(celdas, alto, 'bold')
  }

  return fila + 6.5
}

/** Reporte semanal de acarreos internos (Lunes a Domingo) en formato horizontal A4. */
export async function armarReporteSemanalDeAcarreos(
  d: DatosReporteSemanal,
): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })

  const bordes: Bordes = { izq: 15, der: 282, pie: 200 }
  const arriba = 15
  const abajo = bordes.pie - 10
  const periodo = periodoDice(d.desde, d.hasta)

  let y = membrete(doc, logo, {
    empresa: d.empresa_papel,
    datos: [
      ['Semana', periodo],
      ['Generado', fechaLarga(d.momento)],
    ],
    bordes,
    desde: arriba,
  })
  y = tituloDocumento(doc, y, 'Reporte semanal de acarreos internos', ROTULO, bordes)

  const totalViajes = d.filas.reduce((s, f) => s + f.viajes, 0)
  const totalPorAprobar = d.filas.reduce((s, f) => s + f.porAprobar, 0)
  const conM3 = d.filas.filter((f) => f.m3 !== null)
  const totalM3 = conM3.reduce((s, f) => s + Number(f.m3 ?? 0), 0)
  const totalUsd = d.filas.reduce((s, f) => s + Number(f.montoUsd ?? 0), 0)

  const resumenPares: Array<[string, string]> = [
    ['Compañía', d.companiaFiltro ?? 'Todas'],
    ['Ruta', (d.rutaFiltro ?? 'Todas').replace(/\s*(→|->)\s*/g, ' a ')],
    ['Camiones con actividad', String(d.filas.length)],
    ['Viajes aprobados', cantidad(totalViajes)],
    ...(totalPorAprobar > 0
      ? ([['Por aprobar', cantidad(totalPorAprobar)]] as Array<[string, string]>)
      : []),
    ['Volumen movido', conM3.length > 0 ? `${cantidad(totalM3)} m³` : '—'],
    ...(d.hayDinero ? ([['Monto total', `$ ${numero(totalUsd)}`]] as Array<[string, string]>) : []),
  ]

  doc.setFont('helvetica', 'normal').setFontSize(8.3).setTextColor(TINTA)
  const resumenLinea = resumenPares.map(([k, v]) => `${k}: ${v}`).join('   ·   ')
  const lineasRes = doc.splitTextToSize(resumenLinea, bordes.der - bordes.izq) as string[]
  doc.text(lineasRes, bordes.izq, y, { lineHeightFactor: 1.38 })
  y += lineasRes.length * 4.1 + 3.5

  const companias = [...new Set(d.filas.map((f) => f.compania))]
  const etiquetasDia = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((nom, i) =>
    d.diasCortos[i] ? `${nom} ${d.diasCortos[i]}` : nom,
  )

  const colsMatriz: ColPeso[] = [
    { titulo: 'Placa', ancho: 18 },
    { titulo: 'Descripción · Chofer', ancho: 42 },
    ...etiquetasDia.map((t) => ({ titulo: t, ancho: 12, alDerecha: true })),
    { titulo: 'Viajes', ancho: 14, alDerecha: true },
    ...(d.hayDinero
      ? [
          { titulo: 'm³', ancho: 15, alDerecha: true },
          { titulo: 'Monto $', ancho: 20, alDerecha: true },
        ]
      : [{ titulo: 'm³', ancho: 18, alDerecha: true }]),
  ]

  for (const comp of companias) {
    const suyas = d.filas.filter((f) => f.compania === comp)
    const totDias = [0, 1, 2, 3, 4, 5, 6].map((i) =>
      suyas.reduce((s, f) => s + (f.porDia[i] ?? 0), 0),
    )
    const subViajes = suyas.reduce((s, f) => s + f.viajes, 0)
    const subConM3 = suyas.some((f) => f.m3 !== null)
    const subM3 = suyas.reduce((s, f) => s + Number(f.m3 ?? 0), 0)
    const subMonto = suyas.reduce((s, f) => s + Number(f.montoUsd ?? 0), 0)

    y = tablaApaisada(
      doc,
      y,
      bordes,
      abajo,
      arriba,
      `${comp} (${suyas.length} ${suyas.length === 1 ? 'camión' : 'camiones'})`,
      colsMatriz,
      suyas.map((f) => {
        const desc = [f.nombre, f.chofer].filter(Boolean).join(' · ') || '—'
        const celdasDia = f.porDia.map((n) => (n > 0 ? cantidad(n) : '—'))
        const celdaViajes =
          f.porAprobar > 0 ? `${cantidad(f.viajes)} (+${cantidad(f.porAprobar)})` : cantidad(f.viajes)
        const base = [
          f.placa,
          desc,
          ...celdasDia,
          celdaViajes,
          f.m3 !== null ? cantidad(f.m3) : '—',
        ]
        return d.hayDinero
          ? [...base, f.montoUsd !== null ? `$ ${numero(f.montoUsd)}` : '—']
          : base
      }),
      [
        `Subtotal ${comp}`,
        '',
        ...totDias.map((n) => (n > 0 ? cantidad(n) : '—')),
        cantidad(subViajes),
        subConM3 ? cantidad(subM3) : '—',
        ...(d.hayDinero ? [`$ ${numero(subMonto)}`] : []),
      ],
    )
  }

  if (d.rutas.length > 0) {
    const colsRutas: ColPeso[] = [
      { titulo: 'Ruta de acarreo', ancho: 56 },
      { titulo: 'Camiones', ancho: 16, alDerecha: true },
      { titulo: 'Viajes aprobados', ancho: 20, alDerecha: true },
      { titulo: 'Por aprobar', ancho: 18, alDerecha: true },
      { titulo: 'm³ movidos', ancho: 20, alDerecha: true },
      ...(d.hayDinero ? [{ titulo: 'Monto $', ancho: 24, alDerecha: true }] : []),
    ]

    y = tablaApaisada(
      doc,
      y,
      bordes,
      abajo,
      arriba,
      'Desglose semanal por ruta',
      colsRutas,
      d.rutas.map((r) => [
        r.ruta,
        cantidad(r.equipos),
        cantidad(r.viajes),
        r.porAprobar > 0 ? cantidad(r.porAprobar) : '—',
        r.m3 !== null ? cantidad(r.m3) : '—',
        ...(d.hayDinero ? [r.montoUsd !== null ? `$ ${numero(r.montoUsd)}` : '—'] : []),
      ]),
      [
        'Total rutas',
        '',
        cantidad(totalViajes),
        totalPorAprobar > 0 ? cantidad(totalPorAprobar) : '—',
        conM3.length > 0 ? cantidad(totalM3) : '—',
        ...(d.hayDinero ? [`$ ${numero(totalUsd)}`] : []),
      ],
    )
  }

  pieDePagina(
    doc,
    `Reporte semanal de acarreos internos · ${periodo} · emitido por ${d.emitidoPor}`,
    bordes,
  )
  doc.setProperties({ title: `Reporte semanal de acarreos — ${periodo}` })

  const sufijo = d.companiaFiltro
    ? `-${d.companiaFiltro.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    : ''
  return {
    blob: doc.output('blob'),
    nombre: `acarreos-semana-${d.desde}_a_${d.hasta}${sufijo}.pdf`,
  }
}

/* ═══════════════════════════ ficha individual de viajes de un camión (A4) */

export interface ViajeIndividualPdf {
  fecha: string
  secuencia: number
  ruta: string
  hora: string | null
  carga: string
  m3: string | null
  precio_usd: string | null
  estado: string
}

export interface DatosViajesDeEquipo {
  desde: string
  hasta: string
  placa: string
  nombre: string
  compania: string
  chofer: string | null
  cargaUtilM3: string | null
  viajes: ViajeIndividualPdf[]
  empresa_papel: EmpresaPapel
  emitidoPor: string
  momento: Date
}

const COLUMNAS_EQUIPO: Columna[] = [
  { titulo: 'Fecha', ancho: 22 },
  { titulo: 'N.º', ancho: 11, alDerecha: true },
  { titulo: 'Ruta', ancho: 47 },
  { titulo: 'Hora', ancho: 14 },
  { titulo: 'm³', ancho: 18, alDerecha: true },
  { titulo: 'Precio', ancho: 20, alDerecha: true },
  { titulo: 'Estado', ancho: 18 },
]

/** Ficha PDF con todos los viajes de un camión o máquina en un día o rango de fechas. */
export async function armarViajesDeEquipo(d: DatosViajesDeEquipo): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  const periodo = periodoDice(d.desde, d.hasta)
  const vivos = d.viajes.filter((v) => v.estado === 'APROBADO' || v.estado === 'REGISTRADO')
  const porAprobar = d.viajes.filter((v) => v.estado === 'POR_APROBAR').length
  const conM3 = vivos.filter((v) => v.m3 !== null)
  const totalM3 = conM3.reduce((s, v) => s + Number(v.m3 ?? 0), 0)
  const hayDinero = vivos.some((v) => v.precio_usd !== null)
  const totalUsd = vivos.reduce((s, v) => s + Number(v.precio_usd ?? 0), 0)

  let y = membrete(doc, logo, {
    empresa: d.empresa_papel,
    datos: [
      ['Período', periodo],
      ['Equipo', d.placa],
    ],
  })

  y = tituloDocumento(doc, y, `Historial de acarreos · ${d.placa}`)
  y = lineaEmpresa(
    doc,
    y,
    `${d.empresa_papel.razonSocial} · RIF ${d.empresa_papel.rif} · Acarreos internos`,
  )

  y = seccion(doc, y, 'Ficha del equipo y resumen')
  y = etiquetaValor(doc, y, [
    ['Placa / Código', d.placa],
    ['Descripción', d.nombre || '—'],
    ['Compañía', d.compania],
    ['Chofer asignado', d.chofer ?? '—'],
    ['Carga útil', d.cargaUtilM3 ? `${cantidad(d.cargaUtilM3)} m³` : 'Sin medir'],
    ['Viajes aprobados', cantidad(vivos.length)],
    ...(porAprobar > 0
      ? ([['Viajes por aprobar', cantidad(porAprobar)]] as Array<[string, string]>)
      : []),
    ['Volumen total', conM3.length > 0 ? `${cantidad(totalM3)} m³` : '—'],
    ...(hayDinero ? ([['Monto generado', `$ ${numero(totalUsd)}`]] as Array<[string, string]>) : []),
  ])

  y = seccion(doc, y, 'Desglose viaje por viaje')
  tabla(
    doc,
    y,
    COLUMNAS_EQUIPO,
    d.viajes.map((v) => [
      fechaCorta(v.fecha),
      String(v.secuencia),
      v.ruta.replace(/\s*(→|->)\s*/g, ' a '),
      v.hora?.slice(0, 5) ?? '—',
      oNada(v.m3),
      oNada(v.precio_usd, true),
      ({
        APROBADO: 'Aprobado',
        REGISTRADO: 'Contado',
        POR_APROBAR: 'Por aprobar',
        RECHAZADO: 'Rechazado',
        ANULADO: 'Anulado',
      } as Record<string, string>)[v.estado] ?? v.estado,
    ]),
    hayDinero
      ? `${d.placa} · ${cantidad(vivos.length)} viajes aprobados   $ ${numero(totalUsd)}`
      : `${d.placa} · ${cantidad(vivos.length)} viajes aprobados`,
  )

  pieDePagina(
    doc,
    `Historial de acarreos · ${d.placa} · ${periodo} · emitido por ${d.emitidoPor}`,
  )
  doc.setProperties({ title: `Acarreos ${d.placa} — ${periodo}` })

  const placaLimpia = d.placa.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return {
    blob: doc.output('blob'),
    nombre: `acarreos-${placaLimpia}-${d.desde}_a_${d.hasta}.pdf`,
  }
}

/** Texto resumen semanal listo para copiar y pegar en WhatsApp. */
export function textoDelReporteSemanal(d: {
  desde: string
  hasta: string
  razonSocial: string
  companiaFiltro: string | null
  filas: FilaSemanalPdf[]
  rutas: ResumenRutaSemanalPdf[]
  hayDinero: boolean
  observaciones?: string
}): string {
  const periodo = periodoDice(d.desde, d.hasta)
  const totalViajes = d.filas.reduce((s, f) => s + f.viajes, 0)
  const totalPorAprobar = d.filas.reduce((s, f) => s + f.porAprobar, 0)
  const conM3 = d.filas.filter((f) => f.m3 !== null)
  const totalM3 = conM3.reduce((s, f) => s + Number(f.m3 ?? 0), 0)
  const totalUsd = d.filas.reduce((s, f) => s + Number(f.montoUsd ?? 0), 0)

  const lineas: string[] = [
    `*REPORTE SEMANAL DE ACARREOS INTERNOS*`,
    d.razonSocial ? `${d.razonSocial}` : '',
    `Semana: *${periodo}* (Lun a Dom)`,
    d.companiaFiltro ? `Compañía: *${d.companiaFiltro}*` : '',
    '',
    `*RESUMEN GENERAL*`,
    `• Camiones activos: ${d.filas.length}`,
    `• Viajes aprobados: ${cantidad(totalViajes)}${totalPorAprobar > 0 ? ` (+${cantidad(totalPorAprobar)} por aprobar)` : ''}`,
    `• Volumen movido: ${conM3.length > 0 ? `${cantidad(totalM3)} m³` : '—'}`,
    d.hayDinero ? `• Total generado: $ ${numero(totalUsd)}` : '',
  ].filter((x, i, arr) => x !== '' || arr[i - 1] !== '')

  if (d.rutas.length > 0) {
    lineas.push('', `*POR RUTA*`)
    for (const r of d.rutas) {
      const m3Txt = r.m3 !== null ? ` · ${cantidad(r.m3)} m³` : ''
      const usdTxt = d.hayDinero && r.montoUsd !== null ? ` · $ ${numero(r.montoUsd)}` : ''
      lineas.push(`• ${r.ruta}: ${cantidad(r.viajes)} viajes${m3Txt}${usdTxt}`)
    }
  }

  const companias = [...new Set(d.filas.map((f) => f.compania))]
  if (companias.length > 0) {
    lineas.push('', `*POR COMPAÑÍA Y CAMIÓN*`)
    for (const comp of companias) {
      const suyas = d.filas.filter((f) => f.compania === comp)
      const subV = suyas.reduce((s, f) => s + f.viajes, 0)
      const subUsd = suyas.reduce((s, f) => s + Number(f.montoUsd ?? 0), 0)
      lineas.push(
        `*${comp}* (${cantidad(subV)} viajes${d.hayDinero ? ` · $ ${numero(subUsd)}` : ''}):`,
      )
      for (const f of suyas) {
        const desc = f.nombre ? ` (${f.nombre})` : ''
        const m3Txt = f.m3 !== null ? ` · ${cantidad(f.m3)} m³` : ''
        lineas.push(`  - ${f.placa}${desc}: ${cantidad(f.viajes)} viajes${m3Txt}`)
      }
    }
  }

  if (d.observaciones && d.observaciones.trim()) {
    lineas.push('', `*OBSERVACIONES*`, d.observaciones.trim())
  }

  return lineas.join('\n').trim()
}
