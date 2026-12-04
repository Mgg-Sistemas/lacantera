/**
 * Los dos papeles de la maquinaria: la ficha técnica de un equipo y el
 * informe de la flota entera.
 *
 * Hasta hoy maquinaria era el único módulo grande que no imprimía nada. Se
 * podía ver todo en pantalla y no sacar nada de ahí: ni la ficha para
 * acompañar un equipo que se presta o se lleva al taller, ni el listado para
 * un inventario de activos o para enseñarle a la Gobernación qué es suyo y en
 * qué estado está.
 *
 * LOS DOS SALEN DE AQUÍ Y NO DE DOS ARCHIVOS
 *
 * Comparten la mitad: el membrete, cómo se nombra un estado, cómo se escribe
 * «no hay dato». Separados, esa mitad se escribiría dos veces y en la segunda
 * corrección dirían cosas distintas en cada papel.
 *
 * Como en todos los papeles del sistema, jsPDF se carga solo cuando alguien
 * pulsa el botón: es la biblioteca más pesada del proyecto y no tiene por qué
 * estar en la primera pantalla.
 */

import { logoComoImagen } from './logo'
import type { ArchivoArmado } from './armado'
import { ABAJO, ajustar, ANCHO_UTIL, ARRIBA, DER, IZQ } from './hoja'
import {
  bloqueEtiquetado,
  type Columna,
  type EmpresaPapel,
  etiquetaValor,
  fechaCorta,
  fechaLarga,
  firmas,
  GRIS,
  GRIS_SUAVE,
  HAIRLINE,
  MARCA,
  membrete,
  notaAlPie,
  pieDePagina,
  ROTULO,
  seccion,
  tabla,
  TINTA,
  tituloDocumento,
} from './papel'

type Doc = import('jspdf').jsPDF

/**
 * El guion cuando no hay dato.
 *
 * Una celda vacía en un papel se lee como un descuido —«se les olvidó
 * ponerlo»—; un guion dice que el sistema lo miró y no había nada. En una
 * ficha de equipo la diferencia importa: hoy muchos de estos campos están
 * vacíos porque nadie los ha cargado todavía, y el papel no debe disimularlo.
 */
export const SIN_DATO = '—'

const texto = (v: string | number | null | undefined): string => {
  if (v === null || v === undefined) return SIN_DATO
  const s = String(v).trim()
  return s === '' ? SIN_DATO : s
}

// ---------------------------------------------------------------------------
// LA FICHA TÉCNICA DE UN EQUIPO
// ---------------------------------------------------------------------------

/** Un apartado de la ficha. Las filas son [qué se pregunta, qué responde]. */
export interface SeccionDeFicha {
  titulo: string
  filas: Array<[string, string | null | undefined]>
}

export interface DatosFichaMaquina {
  codigo: string
  nombre: string
  /** «Maquinaria · Excavadora». Lo que es, en una línea. */
  queEs: string
  /** «Activa», «Fuera de servicio». Ya traducido: aquí no se traduce nada. */
  estado: string
  secciones: SeccionDeFicha[]
  /** Lo que no cabe en un campo. Se imprime entero, no recortado. */
  nota: string | null
  emitidaPor: string
  momento: Date
  empresa: EmpresaPapel
}

/**
 * La cabecera de la ficha: qué equipo es, de un golpe.
 *
 * El código va grande y arriba porque es con lo que se le nombra en el patio
 * y en todos los papeles; el nombre debajo. Al revés —nombre grande, código
 * pequeño— obliga a buscar el código, que es justo el dato con el que alguien
 * llega a este papel.
 */
function encabezado(doc: Doc, d: DatosFichaMaquina, y: number): number {
  doc.setTextColor(TINTA).setFont('helvetica', 'bold').setFontSize(17)
  doc.text(d.codigo, IZQ, y + 6)

  doc.setTextColor(TINTA).setFont('helvetica', 'bold').setFontSize(11)
  doc.text(d.nombre, IZQ, y + 13)

  doc.setTextColor(GRIS).setFont('helvetica', 'normal').setFontSize(9)
  doc.text(d.queEs, IZQ, y + 19)

  // El estado va a la derecha, a la altura del código: las dos cosas que se
  // miran primero quedan en el mismo renglón y en extremos opuestos.
  doc.setTextColor(TINTA).setFont('helvetica', 'bold').setFontSize(9)
  doc.text(d.estado.toUpperCase(), DER, y + 6, { align: 'right' })

  return y + 27
}

export async function armarFichaDeMaquina(d: DatosFichaMaquina): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['EQUIPO', d.codigo],
      ['EMITIDA', fechaLarga(d.momento)],
    ],
  })

  y = tituloDocumento(doc, y, 'Ficha técnica del equipo')
  y = encabezado(doc, d, y)

  for (const s of d.secciones) {
    // Un apartado no se queda huérfano al pie: si no caben su rótulo y un par
    // de filas, empieza en la hoja siguiente.
    if (y + 18 > ABAJO - 20) {
      doc.addPage()
      y = ARRIBA
    }
    y = seccion(doc, y, s.titulo)
    y =
      etiquetaValor(
        doc,
        y,
        s.filas.map(([clave, valor]) => [clave, texto(valor)] as [string, string]),
      ) + 4
  }

  if (d.nota !== null && d.nota.trim() !== '') {
    if (y + 18 > ABAJO - 20) {
      doc.addPage()
      y = ARRIBA
    }
    y = seccion(doc, y, 'Observaciones')
    etiquetaValor(doc, y, [['Nota', d.nota]], { columnas: 1 })
  }

  pieDePagina(doc, `Emitida el ${fechaLarga(d.momento)} por ${d.emitidaPor} · Documento interno`)

  doc.setProperties({
    title: `Ficha técnica ${d.codigo} — ${d.nombre}`,
    subject: 'Ficha técnica del equipo',
    author: d.empresa.razonSocial,
  })

  return {
    blob: doc.output('blob'),
    nombre: `ficha-tecnica-${d.codigo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
  }
}

// ---------------------------------------------------------------------------
// EL INFORME DE LA FLOTA
// ---------------------------------------------------------------------------

export interface MaquinaDelInforme {
  codigo: string
  nombre: string
  /** «Maquinaria», «Vehículo liviano», «Equipo». */
  clase: string
  tipo: string
  marcaModelo: string
  anio?: number | null
  serial?: string | null
  propietario: string
  operador?: string | null
  ubicacion?: string | null
  horometro?: string | null
  horasParaMant?: string | null
  ultimoMantenimiento?: string | null
  averiasPendientes?: number
  diasEnTaller?: number | null
  /** Ya traducido a lo que se lee: «Activa», «Fuera de servicio». */
  estado: string
}

export interface DatosInformeFlota {
  maquinas: MaquinaDelInforme[]
  /**
   * El filtro que estaba puesto cuando se pidió, si había alguno.
   *
   * Un listado que no dice su alcance miente por omisión: quien lo recibe
   * supone que están todas. Si se exportó filtrando por un dueño o un estado,
   * el papel lo dice antes que ninguna otra cosa.
   */
  alcance: string | null
  emitidoPor: string
  momento: Date
  empresa: EmpresaPapel
}

/**
 * Informe ejecutivo de la flota en A4 horizontal (297 × 210 mm) para dar cabida
 * a toda la información técnica, operativa y de mantenimiento sin apretar columnas.
 */
const ANCHO_LANDSCAPE = 297
const MARGEN_L = 16
const DER_L = ANCHO_LANDSCAPE - MARGEN_L
const ANCHO_UTIL_L = DER_L - MARGEN_L // 265 mm
const ABAJO_L = 192

const COLUMNAS_L: Array<{ titulo: string; ancho: number; alinear?: 'left' | 'right' }> = [
  { titulo: 'Código', ancho: 26 },
  { titulo: 'Equipo · Clase', ancho: 48 },
  { titulo: 'Marca · Modelo · Año', ancho: 46 },
  { titulo: 'Serial / Chasis', ancho: 34 },
  { titulo: 'Propietario', ancho: 28 },
  { titulo: 'Operador · Ubicación', ancho: 41 },
  { titulo: 'Horómetro · Mant.', ancho: 22, alinear: 'right' },
  { titulo: 'Estado · Alertas', ancho: 20 },
]

const VERDE_EJECUTIVO = '#1f9d55'
const NARANJA_EJECUTIVO = '#C2500A'
const AZUL_EJECUTIVO = '#2f6fed'

const celdasEjecutivas = (m: MaquinaDelInforme): string[] => {
  const claseTipo = [m.clase, m.tipo].filter(Boolean).join(' · ')
  const equipo = claseTipo ? `${texto(m.nombre)}\n${claseTipo}` : texto(m.nombre)
  const marcaAnio = [texto(m.marcaModelo), m.anio ? String(m.anio) : null]
    .filter((x) => x && x !== SIN_DATO)
    .join(' · ') || SIN_DATO
  const opUbic = [m.operador, m.ubicacion].filter(Boolean).join('\n') || SIN_DATO

  const partesHoro: string[] = [m.horometro ? `${m.horometro} h` : SIN_DATO]
  if (m.horasParaMant) partesHoro.push(`Próx: ${m.horasParaMant} h`)
  if (m.ultimoMantenimiento) partesHoro.push(`Últ: ${fechaCorta(m.ultimoMantenimiento)}`)

  const alertas: string[] = [texto(m.estado)]
  if ((m.averiasPendientes ?? 0) > 0) {
    alertas.push(`${m.averiasPendientes} avería${m.averiasPendientes === 1 ? '' : 's'}`)
  }
  if ((m.diasEnTaller ?? 0) > 0) {
    alertas.push(`${m.diasEnTaller} d taller`)
  }

  return [
    texto(m.codigo),
    equipo,
    marcaAnio,
    texto(m.serial),
    texto(m.propietario),
    opUbic,
    partesHoro.join('\n'),
    alertas.join('\n'),
  ]
}

/** Cuántas hay de cada cosa, de la más numerosa a la que menos. */
function contar(lista: MaquinaDelInforme[], de: (m: MaquinaDelInforme) => string) {
  const cuenta = new Map<string, number>()
  for (const m of lista) {
    const clave = de(m) === '' ? SIN_DATO : de(m)
    cuenta.set(clave, (cuenta.get(clave) ?? 0) + 1)
  }
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1])
}

/** Cabecera ejecutiva estilo Notas de Despacho: logo prominente + tarjeta derecha. */
function cabeceraFlota(doc: Doc, logo: string, d: DatosInformeFlota): number {
  const y = 13
  const ANCHO_CAJA = 68
  const xCaja = DER_L - ANCHO_CAJA
  const LADO_LOGO = 21

  if (logo) doc.addImage(logo, 'PNG', MARGEN_L, y, LADO_LOGO, LADO_LOGO)

  const xTexto = logo ? MARGEN_L + LADO_LOGO + 4.5 : MARGEN_L
  const anchoNombre = xCaja - xTexto - 5

  let talla = 14.5
  doc.setFont('helvetica', 'bold')
  const nombreEmpresa = d.empresa.razonSocial.toUpperCase()
  while (talla > 9.5) {
    doc.setFontSize(talla)
    if (doc.getTextWidth(nombreEmpresa) <= anchoNombre) break
    talla -= 0.5
  }

  doc.setTextColor(MARCA).setFontSize(talla)
  doc.text(ajustar(doc, nombreEmpresa, anchoNombre), xTexto, y + 4.8)

  let bajoIzq = y + 4.8
  if (d.empresa.actividad) {
    doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(ROTULO)
    doc.text(ajustar(doc, d.empresa.actividad.toUpperCase(), anchoNombre), xTexto, y + 9.4)
    bajoIzq = y + 9.4
  }

  const rifTexto = `RIF: ${d.empresa.rif}`
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
  doc.text(rifTexto, xTexto, y + 13.8)
  if (d.empresa.contacto) {
    const xContacto = xTexto + doc.getTextWidth(rifTexto)
    doc.setFont('helvetica', 'normal').setTextColor(GRIS)
    doc.text(
      ajustar(doc, `  ·  ${d.empresa.contacto}`, Math.max(12, anchoNombre - (xContacto - xTexto))),
      xContacto,
      y + 13.8,
    )
  }
  bajoIzq = y + 13.8

  if (d.empresa.domicilio) {
    doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(GRIS)
    const lineas = (
      doc.splitTextToSize(d.empresa.domicilio.toUpperCase(), anchoNombre) as string[]
    ).slice(0, 2)
    doc.text(lineas, xTexto, y + 17.8, { lineHeightFactor: 1.28 })
    bajoIzq = y + 17.8 + (lineas.length - 1) * 2.9
  }
  bajoIzq = Math.max(bajoIzq, y + LADO_LOGO - 0.5)

  // Tarjeta derecha (estilo Nota de Despacho)
  const filasCaja: Array<{
    etiqueta: string
    valor: string
    destacado?: boolean
    separador?: 'dashed' | 'solid'
  }> = [
    { etiqueta: 'UNIDADES', valor: String(d.maquinas.length), destacado: true },
    { etiqueta: 'FECHA', valor: fechaLarga(d.momento), separador: 'solid' },
    { etiqueta: 'EMITIDO POR', valor: d.emitidoPor, separador: 'dashed' },
  ]
  if (d.alcance) {
    filasCaja.push({ etiqueta: 'ALCANCE', valor: d.alcance, separador: 'dashed' })
  }

  const ALTO_CABECERA_CAJA = 6.5
  const ALTO_FILA_CAJA = 5.2
  const altoCaja = ALTO_CABECERA_CAJA + filasCaja.length * ALTO_FILA_CAJA + 2.2
  const yCaja = y - 0.5

  doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.3)
  doc.roundedRect(xCaja, yCaja, ANCHO_CAJA, altoCaja, 1.4, 1.4, 'FD')

  doc.setFillColor(MARCA)
  doc.rect(xCaja, yCaja, ANCHO_CAJA, ALTO_CABECERA_CAJA, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor('#FFFFFF')
  doc.text('INFORME DE FLOTA', xCaja + ANCHO_CAJA / 2, yCaja + 4.5, { align: 'center' })

  let yFila = yCaja + ALTO_CABECERA_CAJA + 4.2
  for (const f of filasCaja) {
    if (f.separador) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.22)
      if (f.separador === 'dashed') doc.setLineDashPattern([0.9, 0.9], 0)
      doc.line(xCaja + 3, yFila - 3.6, DER_L - 3, yFila - 3.6)
      if (f.separador === 'dashed') doc.setLineDashPattern([], 0)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 3, yFila)
    doc
      .setFont('helvetica', 'bold')
      .setFontSize(f.destacado ? 9.5 : 7.5)
      .setTextColor(f.destacado ? MARCA : TINTA)
    doc.text(ajustar(doc, f.valor, 41), DER_L - 3, yFila, { align: 'right' })
    yFila += ALTO_FILA_CAJA
  }

  const regla = Math.max(bajoIzq + 3, yCaja + altoCaja + 3)
  doc.setDrawColor(MARCA).setLineWidth(0.75)
  doc.line(MARGEN_L, regla, DER_L, regla)
  return regla + 5
}

function tarjetaKpiFlota(
  doc: Doc,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  etiqueta: string,
  valor: string,
  sub: string,
) {
  doc.setFillColor('#ffffff').setDrawColor(HAIRLINE).setLineWidth(0.25)
  doc.roundedRect(x, y, w, h, 1.8, 1.8, 'FD')
  doc.setFillColor(color)
  doc.roundedRect(x, y, 2.6, h, 0.9, 0.9, 'F')

  const util = w - 8
  doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(GRIS)
  doc.text(ajustar(doc, etiqueta, util), x + 5.5, y + 4.8)

  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(TINTA)
  doc.text(ajustar(doc, valor, util), x + 5.5, y + 10.8)

  doc.setFont('helvetica', 'normal').setFontSize(6.5).setTextColor(GRIS_SUAVE)
  doc.text(ajustar(doc, sub, util), x + 5.5, y + 14.8)
}

export async function armarInformeDeFlota(d: DatosInformeFlota): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })

  let y = cabeceraFlota(doc, logo, d)

  // ── Tarjetas KPI con barra lateral de acento ─────────────────────────────
  const total = d.maquinas.length
  const activas = d.maquinas.filter((m) => m.estado.toLowerCase().includes('activa')).length
  const fuera = d.maquinas.filter((m) => m.estado.toLowerCase().includes('fuera')).length
  const taller = d.maquinas.filter(
    (m) => m.estado.toLowerCase().includes('mantenimiento') || (m.diasEnTaller ?? 0) > 0,
  ).length
  const averiasTotal = d.maquinas.reduce((s, m) => s + (m.averiasPendientes ?? 0), 0)
  const proxMant = d.maquinas.filter((m) => {
    const h = Number(m.horasParaMant)
    return m.horasParaMant !== null && m.horasParaMant !== undefined && !Number.isNaN(h) && h <= 50
  }).length
  const pctDisp = total > 0 ? Math.round((activas / total) * 100) : 0

  const clasesResumen = contar(d.maquinas, (m) => m.clase)
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ')
  const duenos = contar(d.maquinas, (m) => m.propietario)
    .slice(0, 2)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ')

  const tarjetas = [
    {
      color: MARCA,
      etiqueta: 'TOTAL FLOTA',
      valor: String(total),
      sub: clasesResumen || 'Unidades registradas',
    },
    {
      color: VERDE_EJECUTIVO,
      etiqueta: 'OPERATIVAS / ACTIVAS',
      valor: `${activas} (${pctDisp}%)`,
      sub: duenos || 'Disponibilidad operativa',
    },
    {
      color: NARANJA_EJECUTIVO,
      etiqueta: 'FUERA DE SERVICIO',
      valor: String(fuera),
      sub: taller > 0 ? `${taller} unidad${taller === 1 ? '' : 'es'} en taller` : 'Sin unidades en taller',
    },
    {
      color: AZUL_EJECUTIVO,
      etiqueta: 'AVERÍAS / PRÓX. MANT.',
      valor: `${averiasTotal} / ${proxMant}`,
      sub: 'Averías abiertas / Mant. <= 50 h',
    },
  ]

  const gap = 4.5
  const anchoCard = (ANCHO_UTIL_L - gap * (tarjetas.length - 1)) / tarjetas.length
  const altoCard = 17.5

  tarjetas.forEach((t, idx) => {
    const cx = MARGEN_L + idx * (anchoCard + gap)
    tarjetaKpiFlota(doc, cx, y, anchoCard, altoCard, t.color, t.etiqueta, t.valor, t.sub)
  })

  y += altoCard + 6

  // ── Tablas agrupadas por estado ──────────────────────────────────────────
  for (const [estado, cuantas] of contar(d.maquinas, (m) => m.estado)) {
    const grupo = d.maquinas
      .filter((m) => (m.estado === '' ? SIN_DATO : m.estado) === estado)
      .sort((a, b) => a.codigo.localeCompare(b.codigo, 'es'))

    if (y + 24 > ABAJO_L) {
      doc.addPage()
      y = 16
    }

    const esActiva = estado.toLowerCase().includes('activa')
    const colorGrupo = esActiva ? VERDE_EJECUTIVO : MARCA

    doc.setFillColor(colorGrupo).roundedRect(MARGEN_L, y - 3.2, 2.2, 4.2, 0.6, 0.6, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(TINTA)
    doc.text(`${estado.toUpperCase()} · ${cuantas} ${cuantas === 1 ? 'unidad' : 'unidades'}`, MARGEN_L + 4, y)
    y += 2.8

    autoTable(doc, {
      startY: y,
      margin: { left: MARGEN_L, right: MARGEN_L, bottom: 16 },
      head: [COLUMNAS_L.map((c) => c.titulo)],
      body: grupo.map(celdasEjecutivas),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.2,
        cellPadding: { top: 2.2, right: 2.2, bottom: 2.2, left: 2.2 },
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
        halign: 'left',
      },
      alternateRowStyles: {
        fillColor: '#FAF6F3',
      },
      columnStyles: Object.fromEntries(
        COLUMNAS_L.map((c, i) => [
          i,
          { cellWidth: c.ancho, ...(c.alinear ? { halign: c.alinear } : {}) },
        ]),
      ),
      didParseCell(hookData) {
        if (hookData.section === 'body' && hookData.column.index === 7) {
          const textoCelda = String(hookData.cell.raw ?? '').toLowerCase()
          hookData.cell.styles.fontStyle = 'bold'
          if (textoCelda.includes('fuera')) {
            hookData.cell.styles.textColor = MARCA
          } else if (textoCelda.includes('avería') || textoCelda.includes('taller')) {
            hookData.cell.styles.textColor = NARANJA_EJECUTIVO
          } else if (textoCelda.includes('activa')) {
            hookData.cell.styles.textColor = VERDE_EJECUTIVO
          }
        }
      },
    })

    const ultimoY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY
    y = (ultimoY ?? y + 15) + 6
  }

  // Pie de página en todas las hojas
  const totalPaginas = doc.getNumberOfPages()
  for (let p = 1; p <= totalPaginas; p++) {
    doc.setPage(p)
    doc.setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.line(MARGEN_L, 198, DER_L, 198)
    doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(GRIS)
    doc.text(
      `${d.empresa.razonSocial} · Informe de la flota · Generado el ${fechaLarga(d.momento)} por ${d.emitidoPor}`,
      MARGEN_L,
      202.5,
    )
    doc.text(`Página ${p} de ${totalPaginas}`, DER_L, 202.5, { align: 'right' })
  }

  doc.setProperties({
    title: 'Informe ejecutivo de la flota',
    subject: 'Maquinaria, vehículos y equipos',
    author: d.empresa.razonSocial,
  })

  return { blob: doc.output('blob'), nombre: 'informe-de-la-flota.pdf' }
}

// ---------------------------------------------------------------------------
// EL INFORME DE MANTENIMIENTO
//
// A diferencia del informe de flota —un inventario de activos—, este es un
// histórico de órdenes de taller: qué entró, qué se le hizo, quién lo hizo y
// cuánto costó. Se pide por una máquina (todo su historial) o por un rango de
// fechas (todas las máquinas de ese período); los dos casos arman el mismo
// papel, solo cambia qué tan explícito hay que ser con cuál es cuál en
// `alcance`.
// ---------------------------------------------------------------------------

/**
 * Las siete clases de trabajo que se pueden marcar en una orden, varias a la
 * vez. Vive aquí —no en `lib/api/maquinaria`— porque el papel es quien
 * necesita la lista COMPLETA para dibujar la casilla de cada una, marcada o
 * no: `OrdenDelInforme.intervenciones` solo trae las que SÍ se marcaron.
 */
const TIPOS_INTERVENCION_PDF = [
  { valor: 'MECANICA', etiqueta: 'Mecánica' },
  { valor: 'ELECTRICIDAD', etiqueta: 'Electricidad' },
  { valor: 'HIDRAULICA', etiqueta: 'Mangueras / hidráulica' },
  { valor: 'SERVICIO', etiqueta: 'Servicio' },
  { valor: 'SOLDADURA', etiqueta: 'Soldadura' },
  { valor: 'REPUESTO', etiqueta: 'Repuesto' },
  { valor: 'OTRA', etiqueta: 'Otra' },
]

export interface RepuestoDelInforme {
  cantidad: number
  articulo: string
  unidad: string
  costo: number
}

export interface OrdenDelInforme {
  numero: string | null
  maquinaCodigo: string
  maquina: string
  marca: string | null
  modelo: string | null
  serial: string | null
  /** Ya traducido: «Mantenimiento», «Servicio», «Reparación». */
  tipo: string
  /** Ya traducido: «Abierta», «Terminada», «Anulada». */
  estado: string
  fecha: string
  fechaSalida: string | null
  dias: number | null
  taller: string | null
  tecnico: string | null
  /** Si el técnico es de la casa o un taller/proveedor de afuera. */
  origenTecnico: string | null
  motivo: string | null
  detalle: string | null
  costoManoObra: number | null
  costoRepuestos: number
  costoTotal: number
  repuestosDetalle: RepuestoDelInforme[]
  /** El horómetro al entrar al taller, y a cuántas horas toca el próximo —si se fijó uno para este ciclo—. */
  horometro: number | null
  intervaloHoras: number | null
  /** Las claves de `TIPOS_INTERVENCION_PDF` que se marcaron, sin traducir. */
  intervenciones: string[]
  /** La avería que esta orden atendió, si alguna. */
  averiaNumero: string | null
}

export interface DatosInformeMantenimiento {
  ordenes: OrdenDelInforme[]
  /** Por qué máquina o qué rango de fechas se pidió. Nunca viene vacío: este
   *  papel siempre dice su alcance, a diferencia del de flota. */
  alcance: string
  emitidoPor: string
  momento: Date
  empresa: EmpresaPapel
}

const COLUMNAS_MANTENIMIENTO: Columna[] = [
  { titulo: 'Orden', ancho: 16 },
  { titulo: 'Máquina', ancho: 24 },
  { titulo: 'Tipo · Estado', ancho: 20 },
  { titulo: 'Entrada · Salida', ancho: 24 },
  { titulo: 'Taller · Técnico', ancho: 26 },
  { titulo: 'Qué se hizo', ancho: 26 },
  { titulo: 'Costo', ancho: 14, alDerecha: true },
]

/**
 * Un vistazo del texto libre, para el índice.
 *
 * EL ÍNDICE RESUME; LA HOJA DE LA ORDEN CUENTA.
 *
 * La celda «Qué se hizo» mide 26 mm y recibía el relato ENTERO. `tabla` parte
 * las celdas en renglones y hace la fila tan alta como haga falta, así que una
 * avería contada en un párrafo producía una fila de más de un metro: se salía
 * de la hoja y ni empezando en una nueva cabía. Con cuarenta frases medimos
 * una fila de 1.204 mm sobre un papel de 297.
 *
 * Aquí se corta, y no se pierde nada: el texto completo va íntegro en la hoja
 * propia de esa orden, que viene justo después.
 */
const vistazo = (t: string | null | undefined, tope = 90): string => {
  const limpio = (t ?? '').replace(/\s+/g, ' ').trim()
  if (limpio === '') return ''
  return limpio.length <= tope ? limpio : `${limpio.slice(0, tope - 1).trimEnd()}…`
}

const celdasMantenimiento = (o: OrdenDelInforme): string[] => [
  texto(o.numero),
  `${texto(o.maquinaCodigo)} · ${texto(o.maquina)}`,
  `${texto(o.tipo)} · ${texto(o.estado)}`,
  [
    fechaCorta(o.fecha),
    o.fechaSalida ? fechaCorta(o.fechaSalida) : null,
    o.dias !== null ? `${o.dias} día${o.dias === 1 ? '' : 's'}` : null,
  ]
    .filter((x) => x !== null)
    .join(' · ') || SIN_DATO,
  [
    o.taller,
    o.tecnico,
    o.origenTecnico === 'EXTERNO' ? 'externo' : o.origenTecnico === 'INTERNO' ? 'interno' : null,
  ]
    .filter((x) => x)
    .join(' · ') || SIN_DATO,
  [
    vistazo(o.detalle || o.motivo),
    o.repuestosDetalle.length > 0
      ? `${o.repuestosDetalle.length} repuesto${o.repuestosDetalle.length === 1 ? '' : 's'}`
      : null,
    o.intervaloHoras !== null ? `próximo a las ${o.intervaloHoras} h` : null,
    o.averiaNumero ? `atiende ${o.averiaNumero}` : null,
  ]
    .filter((x) => x)
    .join(' · ') || SIN_DATO,
  o.costoTotal > 0 ? `$${o.costoTotal.toFixed(2)}` : SIN_DATO,
]

const COLUMNAS_REPUESTOS: Columna[] = [
  { titulo: 'Cant.', ancho: 20 },
  { titulo: 'Repuesto o insumo', ancho: 98 },
  { titulo: 'Costo', ancho: 32, alDerecha: true },
]

const celdasRepuesto = (r: RepuestoDelInforme): string[] => [
  `${r.cantidad} ${r.unidad}`.trim(),
  texto(r.articulo),
  r.costo > 0 ? `$${r.costo.toFixed(2)}` : SIN_DATO,
]

/**
 * Hasta dónde puede llegar el contenido de una hoja.
 *
 * NO es `ABAJO`. El pie se dibuja DENTRO del margen —una raya en `PIE - 5` y
 * el texto en `PIE`—, así que un recuadro que baje hasta `ABAJO` le pasa por
 * encima. El contenido se detiene antes y le deja el sitio.
 */
export const FONDO = ABAJO - 10

/**
 * Asegura `alto` milímetros de hoja antes de pintar un bloque que no sabe
 * partirse.
 *
 * `tabla` mira el hueco antes de cada fila, pero ni `etiquetaValor` ni los
 * rótulos sueltos ni las casillas lo hacen: se dibujan donde se les diga,
 * aunque sea por debajo del margen. Esto es lo que antes faltaba y lo que
 * sacaba medio bloque fuera del papel.
 */
export function conHueco(doc: Doc, y: number, alto: number): number {
  if (y + alto > FONDO) {
    doc.addPage()
    return ARRIBA
  }
  return y
}

/**
 * La casilla de cada tipo de intervención, marcada o no —igual que en el
 * papel que se llena a mano—: se dibujan TODAS, para que quien lo lea vea de
 * un vistazo qué se descartó y no solo qué se marcó.
 */
function checkboxesIntervencion(doc: Doc, y: number, marcados: string[]): number {
  const COLUMNAS_FILA = 3
  const ANCHO_COL = ANCHO_UTIL / COLUMNAS_FILA
  const ALTO_FILA = 6
  let fila = y

  TIPOS_INTERVENCION_PDF.forEach((t, i) => {
    const col = i % COLUMNAS_FILA
    if (col === 0 && i > 0) fila += ALTO_FILA
    const x = IZQ + col * ANCHO_COL
    const marcado = marcados.includes(t.valor)

    doc.setDrawColor(TINTA).setLineWidth(0.3)
    doc.rect(x, fila - 2.6, 3.2, 3.2)
    if (marcado) {
      doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(TINTA)
      doc.text('X', x + 0.5, fila + 0.1)
    }

    doc.setFont('helvetica', marcado ? 'bold' : 'normal').setFontSize(8)
    doc.setTextColor(marcado ? TINTA : GRIS_SUAVE)
    doc.text(t.etiqueta, x + 4.6, fila)
  })

  return fila + ALTO_FILA + 3
}

/**
 * Un bloque con barra de título y un párrafo debajo, para texto libre —no una
 * tabla de etiqueta/valor—.
 *
 * SE PARTE POR HOJAS, PORQUE ANTES NO SE PARTÍA.
 *
 * Dibujaba el recuadro del alto que hiciera falta allí donde estuviera, sin
 * mirar cuánto quedaba de hoja. Una avería contada en seis renglones salía por
 * el borde de abajo: el recuadro cruzaba el pie y el texto se perdía fuera del
 * papel. Ahora se mide primero, y lo que no cabe sigue en la hoja siguiente.
 */
export function bloqueParrafo(doc: Doc, y: number, titulo: string, cuerpo: string): number {
  const ALTO_TITULO = 6
  const ALTO_LINEA = 4.1
  /* El aire del recuadro bajo la última línea, y el que lo separa de abajo. */
  const AIRE = 4.5
  let fila = y

  // La fuente se fija ANTES de medir: `splitTextToSize` parte según el ancho
  // del tipo que esté puesto, y con otro cuerpo daría un número de renglones
  // que no es el que luego se dibuja.
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(TINTA)
  const lineas = doc.splitTextToSize(cuerpo || SIN_DATO, ANCHO_UTIL - 6) as string[]

  // Un título solo al pie de la hoja no dice nada. Si no caben él y un par de
  // renglones, el bloque entero empieza en la hoja siguiente.
  if (fila + ALTO_TITULO + 2 * ALTO_LINEA + AIRE > FONDO) {
    doc.addPage()
    fila = ARRIBA
  }

  doc.setFillColor(MARCA)
  doc.rect(IZQ, fila, ANCHO_UTIL, ALTO_TITULO, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor('#FFFFFF')
  doc.text(titulo, IZQ + 3, fila + 4.3)
  fila += ALTO_TITULO

  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(TINTA)

  let puesta = 0
  while (puesta < lineas.length) {
    // Cuántos renglones caben de aquí al margen de abajo. Nunca menos de uno:
    // con cero, el bucle no avanzaría y el documento no se terminaría nunca.
    const caben = Math.max(1, Math.floor((FONDO - fila - AIRE) / ALTO_LINEA))
    const trozo = lineas.slice(puesta, puesta + caben)
    const alto = trozo.length * ALTO_LINEA + AIRE

    doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
    doc.rect(IZQ, fila, ANCHO_UTIL, alto)
    doc.text(trozo, IZQ + 3, fila + 4.6, { lineHeightFactor: 1.35 })

    fila += alto
    puesta += trozo.length

    if (puesta < lineas.length) {
      doc.addPage()
      fila = ARRIBA
    }
  }

  return fila + 4
}

/**
 * Una orden, en su propia hoja —el modelo que se pidió clonar, con los datos
 * de La Cantera—: fecha, técnico, equipo, de qué se trató, qué se encontró,
 * qué se hizo, el horómetro, los repuestos con su costo real (los nuestros
 * descuentan inventario de verdad; el papel de origen solo los describía) y
 * las dos rayas para firmar a mano.
 */
function pintarOrden(doc: Doc, o: OrdenDelInforme): void {
  let y = ARRIBA

  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(GRIS_SUAVE)
  doc.text('INFORME DE MANTENIMIENTO', IZQ, y)
  doc.text(texto(o.numero), DER, y, { align: 'right' })
  y += 6

  const ALTO_BARRA = 11
  doc.setFillColor(MARCA)
  doc.rect(IZQ, y, ANCHO_UTIL, ALTO_BARRA, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor('#FFFFFF')
  doc.text('ORDEN DE TALLER', IZQ + 3, y + 7.3)
  doc.setFont('helvetica', 'normal').setFontSize(8.5)
  doc.text(`${o.tipo} · ${o.estado}`, DER - 3, y + 7.3, { align: 'right' })
  y += ALTO_BARRA + 5

  const generales: Array<[string, string | null | undefined]> = [
    [
      'Fecha',
      [fechaCorta(o.fecha), o.fechaSalida ? `salió el ${fechaCorta(o.fechaSalida)}` : null]
        .filter(Boolean)
        .join(' · '),
    ],
    ['Equipo', [o.maquinaCodigo, o.maquina].filter(Boolean).join(' · ')],
  ]
  if (o.marca || o.modelo) generales.push(['Marca y modelo', [o.marca, o.modelo].filter(Boolean).join(' ')])
  if (o.serial) generales.push(['Código de serial', o.serial])
  generales.push([
    'Técnico',
    o.tecnico
      ? `${o.tecnico}${o.origenTecnico === 'EXTERNO' ? ' · externo' : o.origenTecnico === 'INTERNO' ? ' · de la casa' : ''}`
      : null,
  ])
  if (o.taller) generales.push(['Taller', o.taller])
  if (o.averiaNumero) generales.push(['Avería que atiende', o.averiaNumero])

  y = bloqueEtiquetado(doc, y, 'DATOS GENERALES', generales)

  /* El rótulo y sus tres filas de casillas van juntos o no van: 6 del rótulo
     y 21 de las casillas, que son siete repartidas de tres en tres. */
  y = conHueco(doc, y, 27)
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(TINTA)
  doc.text('TIPO DE INTERVENCIÓN', IZQ, y)
  y += 6
  y = checkboxesIntervencion(doc, y, o.intervenciones)

  y = bloqueParrafo(doc, y, 'DESCRIPCIÓN DEL PROBLEMA', o.motivo ?? '')
  y = bloqueParrafo(
    doc,
    y,
    'ACCIONES REALIZADAS',
    o.detalle ?? (o.estado === 'Abierta' ? 'Sigue en el taller: aún sin cerrar.' : ''),
  )

  if (o.horometro !== null || o.intervaloHoras !== null) {
    y = conHueco(doc, y, 18)
    y =
      etiquetaValor(
        doc,
        y,
        [
          ['Llevaba desde el mantenimiento anterior', o.horometro !== null ? `${o.horometro} h` : null],
          ['Próximo mantenimiento', o.intervaloHoras !== null ? `en ${o.intervaloHoras} h` : null],
        ].filter(([, v]) => v) as Array<[string, string]>,
      ) + 3
  }

  // El rótulo no se queda solo al pie: hacen falta él, la cabecera de la
  // tabla y un par de renglones para que empezar aquí sirva de algo.
  y = conHueco(doc, y, 24)
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(TINTA)
  doc.text('REPUESTOS UTILIZADOS', IZQ, y)
  y += 5
  if (o.repuestosDetalle.length > 0) {
    y = tabla(doc, y, COLUMNAS_REPUESTOS, o.repuestosDetalle.map(celdasRepuesto)) + 3
  } else {
    doc.setFont('helvetica', 'italic').setFontSize(8).setTextColor(GRIS_SUAVE)
    doc.text('Sin repuestos registrados.', IZQ, y + 3)
    y += 9
  }

  if (o.costoManoObra !== null || o.costoTotal > 0) {
    y = conHueco(doc, y, 22)
    y =
      etiquetaValor(doc, y, [
        ['Mano de obra', o.costoManoObra !== null ? `$${o.costoManoObra.toFixed(2)}` : SIN_DATO],
        ['Repuestos', `$${o.costoRepuestos.toFixed(2)}`],
        ['Total', `$${o.costoTotal.toFixed(2)}`],
      ]) + 4
  }

  /*
    LAS FIRMAS, DONDE SE PUEDAN FIRMAR.

    Antes se pedían 24 mm y luego se dibujaban 20 mm MÁS ABAJO del sitio
    comprobado, así que la raya aterrizaba en el pie —y su rótulo encima del
    texto del pie—. Y cuando no cabían, abría hoja nueva para ponerlas al
    final del todo: una hoja en blanco con dos rayas pegadas al borde.

    El tope es el mismo de la ficha del trabajador: nunca por debajo de
    `ABAJO - 16`, que es lo que necesita el rótulo bajo la raya para no tocar
    el pie. Si el contenido llega hasta ahí, las firmas empiezan hoja nueva
    ARRIBA, no al borde de abajo.
  */
  const ALTO_FIRMA = 16
  if (y + 8 > ABAJO - ALTO_FIRMA) {
    doc.addPage()
    y = ARRIBA
  }
  firmas(
    doc,
    Math.min(Math.max(y + 8, ABAJO - 24), ABAJO - ALTO_FIRMA),
    'Firma de quien hizo el trabajo',
    'Firma de quien autoriza',
  )
}

export async function armarInformeMantenimiento(
  d: DatosInformeMantenimiento,
): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  const costoTotal = d.ordenes.reduce((s, o) => s + o.costoTotal, 0)

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['ÓRDENES', String(d.ordenes.length)],
      ['GENERADO', fechaLarga(d.momento)],
    ],
  })

  y = tituloDocumento(doc, y, 'Informe de mantenimiento')
  y = notaAlPie(doc, y, d.alcance) + 2

  y = seccion(doc, y, 'Resumen')
  y =
    etiquetaValor(doc, y, [
      ['Órdenes', String(d.ordenes.length)],
      ['Mano de obra + repuestos', `$${costoTotal.toFixed(2)}`],
    ]) + 4

  y = seccion(doc, y, 'Índice de órdenes')
  tabla(doc, y, COLUMNAS_MANTENIMIENTO, d.ordenes.map(celdasMantenimiento))

  /*
    CADA ORDEN, EN SU PROPIA HOJA. Es el modelo que se pidió clonar —un
    reporte, una hoja, firmable a mano—, adaptado con los datos reales de la
    cantera: el horómetro, el costo de mano de obra y repuestos, y la avería
    que atendió, que el papel de origen no llevaba.
  */
  for (const orden of d.ordenes) {
    doc.addPage()
    pintarOrden(doc, orden)
  }

  pieDePagina(doc, `Generado el ${fechaLarga(d.momento)} por ${d.emitidoPor} · Documento interno`)

  doc.setProperties({
    title: 'Informe de mantenimiento',
    subject: 'Órdenes de taller de la maquinaria',
    author: d.empresa.razonSocial,
  })

  return { blob: doc.output('blob'), nombre: 'informe-de-mantenimiento.pdf' }
}
