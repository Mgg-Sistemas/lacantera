import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import {
  encajar,
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  membrete,
  pieDePagina,
  ROTULO,
  TINTA,
  tituloDocumento,
  fechaLarga,
  type Bordes,
  type Celda,
  type EmpresaPapel,
} from '@/lib/ficha/papel'

/*
  LOS PAPELES DEL COMBUSTIBLE (Golden Touch: tanquePdf.ts, conciliacionPdf.ts,
  reporteExistenciasPdf.ts y exportarCombustible.ts; 10/11/2026).

  Golden Touch los arma con jspdf-autotable; aquí no hay esa librería, así que
  se arman con el membrete, el título y el pie de `papel.ts` y una tabla propia
  que, a diferencia de `tabla()`, sabe dibujarse en una hoja apaisada: el libro
  de un tanque tiene veinte columnas y en 150 mm no se lee.

  Los anchos de las columnas son PESOS, no milímetros: se reparten en el ancho
  útil de la hoja que toque. Así el mismo reporte sale en vertical o apaisado
  sin rehacer las cuentas.

  Los renglones anulados se imprimen tachados, como se ven en pantalla: el libro
  no se borra, y un papel que los escondiera no cuadraría con el saldo.
*/

type Doc = import('jspdf').jsPDF

export interface ColumnaPdf {
  titulo: string
  /** Peso relativo del ancho. */
  ancho: number
  alDerecha?: boolean
}

export interface SeccionPdf {
  titulo?: string
  columnas: ColumnaPdf[]
  filas: string[][]
  /** Índices de las filas que van tachadas (anuladas). */
  tachadas?: number[]
  /** El renglón de totales, ya escrito celda por celda. */
  totales?: string[]
}

export interface FichaPdfCombustible {
  titulo: string
  subtitulo: string
  badge: string
  metricas: Array<{ etiqueta: string; valor: string; sub?: string }>
}

export interface DatosPapelCombustible {
  titulo: string
  empresa: EmpresaPapel
  /** Lo de la derecha del membrete. */
  datos?: Array<[string, string]>
  /** Pares etiqueta · valor bajo el título. */
  resumen?: Array<[string, string]>
  secciones: SeccionPdf[]
  formatoPresentacion?: 'fichas' | 'tabla'
  fichas?: FichaPdfCombustible[]
  apaisado?: boolean
  emitidoPor: string
  momento: Date
  /** Con el que se descarga. */
  nombreArchivo: string
  /** Una nota al final («lo anulado no suma»). */
  nota?: string
}

const ALTO_FILA = 6.2
const ALTO_RENGLON = 3.2

function tablaEn(doc: Doc, y0: number, b: Bordes, abajo: number, arriba: number, s: SeccionPdf): number {
  const util = b.der - b.izq
  const peso = s.columnas.reduce((a, c) => a + c.ancho, 0) || 1
  const anchos = s.columnas.map((c) => (c.ancho / peso) * util)
  let fila = y0

  const medir = (textos: string[], base: number, estilo: 'bold' | 'normal'): Celda[] =>
    s.columnas.map((_, j) => encajar(doc, textos[j] ?? '', Math.max(4, anchos[j] - 3), base, estilo))
  const altoDe = (c: Celda[]) => ALTO_FILA + (Math.max(1, ...c.map((x) => x.lineas.length)) - 1) * ALTO_RENGLON

  const pintar = (celdas: Celda[], alto: number, estilo: 'bold' | 'normal') => {
    let x = b.izq + 1.5
    s.columnas.forEach((c, j) => {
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
      s.columnas.map((c) => c.titulo.toUpperCase()),
      7,
      'bold',
    )
    const alto = altoDe(celdas)
    doc.setFillColor(MARCA)
    doc.rect(b.izq, fila, util, alto, 'F')
    doc.setTextColor('#FFFFFF')
    pintar(celdas, alto, 'bold')
  }

  if (s.titulo) {
    if (fila > abajo - 20) {
      doc.addPage()
      fila = arriba
    }
    doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(ROTULO)
    doc.text(s.titulo.toUpperCase(), b.izq, fila + 2)
    fila += 5
  }

  cabecera()
  const tachadas = new Set(s.tachadas ?? [])

  s.filas.forEach((textos, i) => {
    const celdas = medir(textos, 7.5, 'normal')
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
    const inicio = fila
    doc.setTextColor(tachadas.has(i) ? GRIS : TINTA)
    pintar(celdas, alto, 'normal')
    if (tachadas.has(i)) {
      doc.setDrawColor(GRIS).setLineWidth(0.25)
      doc.line(b.izq + 1, inicio + alto / 2, b.der - 1, inicio + alto / 2)
    }
  })

  if (s.totales) {
    const celdas = medir(s.totales, 7.5, 'bold')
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

  return fila + 7
}

/** Un papel de combustible: membrete, título, resumen y una o varias tablas. */
export async function armarPapelCombustible(d: DatosPapelCombustible): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: d.apaisado ? 'landscape' : 'portrait',
    compress: true,
  })
  const ancho = d.apaisado ? 297 : 210
  const alto = d.apaisado ? 210 : 297
  const margen = d.apaisado ? 15 : 30
  const bordes: Bordes = { izq: margen, der: ancho - margen, pie: alto - (d.apaisado ? 10 : 32) }
  const arriba = d.apaisado ? 15 : 30
  const abajo = bordes.pie - 10

  let y = membrete(doc, logo, { empresa: d.empresa, datos: d.datos, bordes, desde: arriba })
  y = tituloDocumento(doc, y, d.titulo, ROTULO, bordes)

  if (d.resumen?.length) {
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(TINTA)
    const texto = d.resumen.map(([k, v]) => `${k}: ${v}`).join('   ·   ')
    const lineas = doc.splitTextToSize(texto, bordes.der - bordes.izq) as string[]
    doc.text(lineas, bordes.izq, y, { lineHeightFactor: 1.4 })
    y += lineas.length * 4.2 + 3
  }

  if (d.formatoPresentacion === 'fichas' && d.fichas && d.fichas.length > 0) {
    const util = bordes.der - bordes.izq
    const gap = 4
    const cardW = (util - gap) / 2
    const cardH = 34
    let colIdx = 0

    for (const f of d.fichas) {
      if (colIdx === 0 && y + cardH > abajo) {
        doc.addPage()
        y = arriba
      }
      const cx = bordes.izq + colIdx * (cardW + gap)
      const cy = y

      doc.setFillColor('#FFFFFF').setDrawColor(HAIRLINE).setLineWidth(0.35)
      doc.roundedRect(cx, cy, cardW, cardH, 1.8, 1.8, 'FD')
      doc.setFillColor(MARCA)
      doc.rect(cx, cy + 1.5, 1.4, cardH - 3, 'F')

      doc.setFont('helvetica', 'bold').setFontSize(6.6)
      const bw = Math.min(cardW * 0.36, doc.getTextWidth(f.badge) + 5)
      doc.setFillColor(FILA_ALTERNA)
      doc.roundedRect(cx + cardW - bw - 3, cy + 2.5, bw, 5, 1, 1, 'F')
      doc.setTextColor(MARCA)
      doc.text(encajar(doc, f.badge, bw - 2, 6.6, 'bold').lineas[0] ?? '', cx + cardW - bw / 2 - 3, cy + 6, { align: 'center' })

      const titEnc = encajar(doc, f.titulo, Math.max(20, cardW - bw - 10), 8.5, 'bold')
      doc.setFont('helvetica', 'bold').setFontSize(titEnc.talla).setTextColor(TINTA)
      doc.text(titEnc.lineas[0] ?? f.titulo, cx + 4, cy + 6.5)

      const subEnc = encajar(doc, f.subtitulo, cardW - 8, 6.5, 'normal')
      doc.setFont('helvetica', 'normal').setFontSize(subEnc.talla).setTextColor(GRIS)
      doc.text(subEnc.lineas[0] ?? '', cx + 4, cy + 11.2)

      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      doc.line(cx + 3.5, cy + 13.5, cx + cardW - 3.5, cy + 13.5)

      const metricas = f.metricas.slice(0, 4)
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
        y += cardH + gap
      } else {
        colIdx = 1
      }
    }
    if (colIdx === 1) y += cardH + gap
    for (const s of d.secciones.slice(1)) y = tablaEn(doc, y, bordes, abajo, arriba, s)
  } else {
    for (const s of d.secciones) y = tablaEn(doc, y, bordes, abajo, arriba, s)
  }

  if (d.nota) {
    if (y > abajo - 8) {
      doc.addPage()
      y = arriba
    }
    doc.setFont('helvetica', 'italic').setFontSize(7).setTextColor(GRIS)
    doc.text(doc.splitTextToSize(d.nota, bordes.der - bordes.izq) as string[], bordes.izq, y)
  }

  pieDePagina(
    doc,
    `Documento generado por el sistema · ${d.titulo} · ${d.emitidoPor} · ${fechaLarga(d.momento)}`,
    bordes,
  )
  doc.setProperties({ title: d.titulo })
  return { blob: doc.output('blob'), nombre: d.nombreArchivo }
}

/** Un nombre de archivo sin acentos ni espacios. */
export const paraArchivo = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
