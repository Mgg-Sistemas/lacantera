import { ajustar } from '@/lib/ficha/hoja'
import {
  FILA_ALTERNA,
  GRIS,
  GRIS_SUAVE,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  fechaLarga,
  type EmpresaPapel,
} from '@/lib/ficha/papel'

type Doc = import('jspdf').jsPDF

/*
  PLANTILLA EJECUTIVA UNIFICADA PARA INFORMES PDF DE INVENTARIO / ALMACENES

  Comparte el lenguaje visual corporativo de Notas de Despacho y el Informe
  Ejecutivo de Flota (`maquinariaPdf.ts` / `notasFletesPdf.ts`):
  - Membrete corporativo con logo nítido + tarjeta de control a la derecha.
  - Título limpio del almacén/reporte con etiqueta de custodia o alcance.
  - Fila de tarjetas KPI con barra lateral de acento (SKUs, unidades, valor, custodia).
  - Cabeceras de sección con acento corporativo y pie de página limpio sin recortes.
*/

export const VERDE_INV = '#1f9d55'
export const NARANJA_INV = '#c2500a'
export const AZUL_INV = '#2f6fed'
export const FONDO_ZEBRA = '#faf8f6'
export const FONDO_TOTAL = '#f3ece7'
export const FONDO_CHIP = '#f8f2ee'
export const FONDO_CHIP_GOB = '#fef5e7'
export const TEXTO_CHIP_GOB = '#9a4a0c'

export interface GeometriaHoja {
  apaisado: boolean
  anchoHoja: number
  altoHoja: number
  margen: number
  der: number
  anchoUtil: number
  pieY: number
  margenInferiorTabla: number
}

export function geometriaDe(apaisado = false): GeometriaHoja {
  const anchoHoja = apaisado ? 297 : 210
  const altoHoja = apaisado ? 210 : 297
  const margen = apaisado ? 15 : 14
  return {
    apaisado,
    anchoHoja,
    altoHoja,
    margen,
    der: anchoHoja - margen,
    anchoUtil: anchoHoja - margen * 2, // 182 mm vertical · 267 mm horizontal
    pieY: altoHoja - 7.5,
    margenInferiorTabla: 16,
  }
}

export interface FilaCajaControl {
  etiqueta: string
  valor: string
  destacado?: boolean
  sep?: 'solid' | 'dashed'
}

export interface OpcionesCabeceraInventario {
  empresa: EmpresaPapel
  etiquetaTarjeta: string
  filasTarjeta: FilaCajaControl[]
  geo: GeometriaHoja
}

/**
 * Membrete corporativo ejecutivo: logo + datos completos de la empresa a la
 * izquierda y tarjeta de control del documento a la derecha.
 */
export function cabeceraEjecutivaInventario(
  doc: Doc,
  logo: string,
  opts: OpcionesCabeceraInventario,
): number {
  const { empresa, etiquetaTarjeta, filasTarjeta, geo } = opts
  const y0 = 12
  const ANCHO_CAJA = geo.apaisado ? 72 : 66
  const xCaja = geo.der - ANCHO_CAJA
  const LADO_LOGO = 18.5

  if (logo) doc.addImage(logo, 'PNG', geo.margen, y0, LADO_LOGO, LADO_LOGO)

  const xTexto = logo ? geo.margen + LADO_LOGO + 4 : geo.margen
  const anchoNombre = xCaja - xTexto - 4.5

  let talla = geo.apaisado ? 14 : 12.2
  doc.setFont('helvetica', 'bold')
  const nombreEmpresa = (empresa.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.').toUpperCase()
  while (talla > 8.5) {
    doc.setFontSize(talla)
    if (doc.getTextWidth(nombreEmpresa) <= anchoNombre) break
    talla -= 0.4
  }
  doc.setTextColor(MARCA).setFontSize(talla)
  doc.text(ajustar(doc, nombreEmpresa, anchoNombre), xTexto, y0 + 4.4)

  let yIzq = y0 + 4.4
  if (empresa.actividad) {
    yIzq += 4.2
    doc.setFont('helvetica', 'bold').setFontSize(7.4).setTextColor(ROTULO)
    doc.text(ajustar(doc, empresa.actividad.toUpperCase(), anchoNombre), xTexto, yIzq)
  }

  yIzq += 4.1
  const rifTexto = empresa.rif ? `RIF: ${empresa.rif}` : ''
  if (rifTexto) {
    doc.setFont('helvetica', 'bold').setFontSize(7.4).setTextColor(TINTA)
    doc.text(rifTexto, xTexto, yIzq)
    if (empresa.contacto) {
      const xContacto = xTexto + doc.getTextWidth(rifTexto)
      doc.setFont('helvetica', 'normal').setTextColor(GRIS)
      doc.text(
        ajustar(doc, `  ·  ${empresa.contacto}`, Math.max(12, anchoNombre - (xContacto - xTexto))),
        xContacto,
        yIzq,
      )
    }
  }

  if (empresa.domicilio) {
    yIzq += 3.6
    doc.setFont('helvetica', 'normal').setFontSize(6.6).setTextColor(GRIS)
    const lineasDom = (
      doc.splitTextToSize(empresa.domicilio.toUpperCase(), anchoNombre) as string[]
    ).slice(0, 2)
    doc.text(lineasDom, xTexto, yIzq, { lineHeightFactor: 1.25 })
    yIzq += (lineasDom.length - 1) * 2.7
  }
  const bajoIzq = Math.max(yIzq, y0 + LADO_LOGO - 0.5)

  // Tarjeta de control derecha
  const ALTO_CAB = 6.2
  const ALTO_FILA = 4.9
  const altoCaja = ALTO_CAB + filasTarjeta.length * ALTO_FILA + 2
  const yCaja = y0 - 0.5

  doc.setFillColor(FONDO_ZEBRA).setDrawColor('#d6d3d1').setLineWidth(0.28)
  doc.roundedRect(xCaja, yCaja, ANCHO_CAJA, altoCaja, 1.4, 1.4, 'FD')

  doc.setFillColor(MARCA)
  doc.rect(xCaja, yCaja, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor('#FFFFFF')
  doc.text(etiquetaTarjeta.toUpperCase(), xCaja + ANCHO_CAJA / 2, yCaja + 4.2, { align: 'center' })

  let yFila = yCaja + ALTO_CAB + 3.9
  const anchoValorMax = ANCHO_CAJA - 24
  for (const f of filasTarjeta) {
    if (f.sep) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
      if (f.sep === 'dashed') doc.setLineDashPattern([0.9, 0.9], 0)
      doc.line(xCaja + 2.6, yFila - 3.3, geo.der - 2.6, yFila - 3.3)
      if (f.sep === 'dashed') doc.setLineDashPattern([], 0)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.4).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 2.6, yFila)
    doc
      .setFont('helvetica', 'bold')
      .setFontSize(f.destacado ? 8.6 : 7.1)
      .setTextColor(f.destacado ? MARCA : TINTA)
    doc.text(ajustar(doc, f.valor || '—', anchoValorMax), geo.der - 2.6, yFila, { align: 'right' })
    yFila += ALTO_FILA
  }

  const regla = Math.max(bajoIzq + 3, yCaja + altoCaja + 3)
  doc.setDrawColor(MARCA).setLineWidth(0.75)
  doc.line(geo.margen, regla, geo.der, regla)
  return regla + 5.2
}

/**
 * Banda principal de título del reporte + píldora de custodia/sitio + subtítulo o filtros.
 */
export function tituloBloqueInventario(
  doc: Doc,
  y: number,
  geo: GeometriaHoja,
  opts: {
    titulo: string
    badge?: string | null
    badgeTono?: 'marca' | 'gob'
    subtitulo?: string | null
    filtro?: string | null
  },
): number {
  let anchoTit = geo.anchoUtil
  let badgeW = 0

  if (opts.badge) {
    doc.setFont('helvetica', 'bold').setFontSize(7)
    badgeW = Math.min(72, doc.getTextWidth(opts.badge.toUpperCase()) + 6.5)
    anchoTit = geo.anchoUtil - badgeW - 4
  }

  doc.setFont('helvetica', 'bold').setFontSize(12.5).setTextColor(TINTA)
  const tituloTexto = ajustar(doc, opts.titulo.toUpperCase(), anchoTit)
  doc.text(tituloTexto, geo.margen, y)

  if (opts.badge && badgeW > 0) {
    const bx = geo.der - badgeW
    const by = y - 4.2
    const esGob = opts.badgeTono === 'gob'
    doc.setFillColor(esGob ? FONDO_CHIP_GOB : FONDO_CHIP)
    doc.setDrawColor(esGob ? '#f0c892' : '#e6cfc9')
    doc.setLineWidth(0.25)
    doc.roundedRect(bx, by, badgeW, 5.4, 1.3, 1.3, 'FD')
    doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(esGob ? TEXTO_CHIP_GOB : MARCA)
    doc.text(ajustar(doc, opts.badge.toUpperCase(), badgeW - 3.5), bx + badgeW / 2, by + 3.7, {
      align: 'center',
    })
  }

  let nextY = y + 4.3
  if (opts.subtitulo) {
    doc.setFont('helvetica', 'normal').setFontSize(7.6).setTextColor(GRIS)
    const lineas = doc.splitTextToSize(opts.subtitulo, geo.anchoUtil) as string[]
    doc.text(lineas, geo.margen, nextY, { lineHeightFactor: 1.3 })
    nextY += lineas.length * 3.4 + 0.8
  }
  if (opts.filtro) {
    doc.setFont('helvetica', 'italic').setFontSize(7.2).setTextColor(ROTULO)
    const lineas = doc.splitTextToSize(`Filtro aplicado: ${opts.filtro}`, geo.anchoUtil) as string[]
    doc.text(lineas, geo.margen, nextY, { lineHeightFactor: 1.3 })
    nextY += lineas.length * 3.3 + 0.8
  }

  return nextY + 1.2
}

export interface TarjetaKpiInventario {
  color: string
  etiqueta: string
  valor: string
  sub: string
}

/** Fila horizontal de tarjetas KPI con barra lateral de acento corporativo. */
export function filaTarjetasKpi(
  doc: Doc,
  y: number,
  geo: GeometriaHoja,
  tarjetas: TarjetaKpiInventario[],
): number {
  if (tarjetas.length === 0) return y
  const gap = 3.5
  const anchoCard = (geo.anchoUtil - gap * (tarjetas.length - 1)) / tarjetas.length
  const altoCard = 16.5

  tarjetas.forEach((t, idx) => {
    const cx = geo.margen + idx * (anchoCard + gap)
    doc.setFillColor('#FFFFFF').setDrawColor(HAIRLINE).setLineWidth(0.26)
    doc.roundedRect(cx, y, anchoCard, altoCard, 1.6, 1.6, 'FD')

    doc.setFillColor(t.color)
    doc.roundedRect(cx, y, 2.3, altoCard, 0.8, 0.8, 'F')

    const util = anchoCard - 6.8
    doc.setFont('helvetica', 'bold').setFontSize(6.3).setTextColor(GRIS)
    doc.text(ajustar(doc, t.etiqueta.toUpperCase(), util), cx + 4.8, y + 4.5)

    // Auto-ajustar tamaño del valor si es largo (ej. montos altos o textos descriptivos)
    let fv = 11.5
    doc.setFont('helvetica', 'bold')
    while (fv > 8) {
      doc.setFontSize(fv)
      if (doc.getTextWidth(t.valor) <= util) break
      fv -= 0.5
    }
    doc.setTextColor(TINTA).setFontSize(fv)
    doc.text(ajustar(doc, t.valor, util), cx + 4.8, y + 10.2)

    doc.setFont('helvetica', 'normal').setFontSize(6.3).setTextColor(GRIS_SUAVE)
    doc.text(ajustar(doc, t.sub, util), cx + 4.8, y + 14.1)
  })

  return y + altoCard + 5
}

/** Banda compacta de desglose (ej. categorías o unidades) antes de la tabla. */
export function bandaResumenCompacto(
  doc: Doc,
  y: number,
  geo: GeometriaHoja,
  etiqueta: string,
  texto: string,
): number {
  doc.setFont('helvetica', 'bold').setFontSize(6.8)
  const wEtiq = doc.getTextWidth(`${etiqueta.toUpperCase()}: `)
  doc.setFont('helvetica', 'normal').setFontSize(7.1)
  const lineas = (doc.splitTextToSize(texto, geo.anchoUtil - wEtiq - 7) as string[]).slice(0, 2)
  const alto = Math.max(6.8, lineas.length * 3.4 + 3.4)

  doc.setFillColor(FILA_ALTERNA).setDrawColor(HAIRLINE).setLineWidth(0.22)
  doc.roundedRect(geo.margen, y, geo.anchoUtil, alto, 1.3, 1.3, 'FD')

  doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(ROTULO)
  doc.text(`${etiqueta.toUpperCase()}:`, geo.margen + 3, y + 4.4)

  doc.setFont('helvetica', 'normal').setFontSize(7.1).setTextColor(TINTA)
  doc.text(lineas, geo.margen + 3 + wEtiq, y + 4.4, { lineHeightFactor: 1.3 })

  return y + alto + 4.2
}

/** Rótulo de sección con barra vertical corporativa y resumen opcional a la derecha. */
export function encabezadoSeccionInventario(
  doc: Doc,
  y: number,
  geo: GeometriaHoja,
  titulo: string,
  resumenDerecha?: string,
): number {
  doc.setFillColor(MARCA).roundedRect(geo.margen, y - 3.3, 2.2, 4.3, 0.6, 0.6, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(TINTA)
  const maxTit = resumenDerecha ? geo.anchoUtil - 64 : geo.anchoUtil - 6
  doc.text(ajustar(doc, titulo.toUpperCase(), maxTit), geo.margen + 4, y)

  if (resumenDerecha) {
    doc.setFont('helvetica', 'bold').setFontSize(7.3).setTextColor(ROTULO)
    doc.text(ajustar(doc, resumenDerecha, 60), geo.der, y, { align: 'right' })
  }

  return y + 2.8
}

/** Pie de página ejecutivo uniforme en todas las páginas, garantizando cero recortes. */
export function pieEjecutivoInventario(
  doc: Doc,
  geo: GeometriaHoja,
  opts: {
    empresa: string
    documento: string
    emitidoPor?: string
    momento: Date
  },
) {
  const totalPaginas = doc.getNumberOfPages()
  const yLinea = geo.altoHoja - 11.5
  const yTexto = geo.pieY
  const fecha = fechaLarga(opts.momento)

  for (let i = 1; i <= totalPaginas; i++) {
    doc.setPage(i)
    doc.setDrawColor(HAIRLINE).setLineWidth(0.3)
    doc.line(geo.margen, yLinea, geo.der, yLinea)

    const izq = `${opts.empresa} · ${opts.documento}`
    const pag = `Página ${i} de ${totalPaginas}`
    doc.setFont('helvetica', 'bold').setFontSize(7).setTextColor(ROTULO)
    const wPag = doc.getTextWidth(pag)
    doc.text(pag, geo.der, yTexto, { align: 'right' })

    const meta = opts.emitidoPor ? `${opts.emitidoPor} · ${fecha}` : fecha
    doc.setFont('helvetica', 'normal').setFontSize(6.6).setTextColor(GRIS)
    const xMeta = geo.der - wPag - 4
    const wMeta = Math.min(72, doc.getTextWidth(meta))
    doc.text(ajustar(doc, meta, 72), xMeta, yTexto, { align: 'right' })

    const maxIzq = Math.max(40, geo.anchoUtil - wPag - wMeta - 9)
    doc.setFont('helvetica', 'normal').setFontSize(6.6).setTextColor(GRIS)
    doc.text(ajustar(doc, izq, maxIzq), geo.margen, yTexto)
  }
}

/** Construye resumen de unidades agrupadas por unidad de medida (ej. "611 UND · 40 LT"). */
export function resumenUnidadesTexto(
  items: Array<{ unidad: string; stock: number }>,
  fmtNum: (n: number) => string,
): { valorPrincipal: string; sub: string; unidadUnica: string | null } {
  const porUnidad = new Map<string, number>()
  let total = 0
  for (const it of items) {
    const u = (it.unidad || 'UND').trim().toUpperCase()
    const s = Number(it.stock) || 0
    total += s
    porUnidad.set(u, (porUnidad.get(u) ?? 0) + s)
  }
  const ordenadas = [...porUnidad.entries()].sort((a, b) => b[1] - a[1])
  if (ordenadas.length === 0) {
    return { valorPrincipal: '0', sub: 'Sin unidades registradas', unidadUnica: null }
  }
  if (ordenadas.length === 1) {
    const [u, cant] = ordenadas[0]
    return {
      valorPrincipal: `${fmtNum(cant)} ${u}`,
      sub: 'Total en existencia',
      unidadUnica: u,
    }
  }
  const desglose = ordenadas
    .slice(0, 3)
    .map(([u, cant]) => `${fmtNum(cant)} ${u}`)
    .join(' · ')
  return {
    valorPrincipal: fmtNum(total),
    sub: ordenadas.length > 3 ? `${desglose} (+${ordenadas.length - 3})` : desglose,
    unidadUnica: null,
  }
}

/** Resumen de categorías ordenadas de mayor a menor SKU. */
export function resumenCategorias(
  items: Array<{ categoria: string; stock: number }>,
): Array<{ categoria: string; skus: number; unidades: number }> {
  const mapa = new Map<string, { skus: number; unidades: number }>()
  for (const it of items) {
    const c = (it.categoria || 'Sin categoría').trim()
    const prev = mapa.get(c)
    mapa.set(c, {
      skus: (prev?.skus ?? 0) + 1,
      unidades: (prev?.unidades ?? 0) + (Number(it.stock) || 0),
    })
  }
  return [...mapa.entries()]
    .map(([categoria, v]) => ({ categoria, ...v }))
    .sort((a, b) => b.skus - a.skus || a.categoria.localeCompare(b.categoria, 'es'))
}
