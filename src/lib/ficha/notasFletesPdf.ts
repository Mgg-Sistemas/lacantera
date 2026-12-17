import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { ajustar } from '@/lib/ficha/hoja'
import {
  FILA_ALTERNA,
  GRIS,
  GRIS_SUAVE,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  fechaCorta,
  fechaLarga,
  type EmpresaPapel,
} from '@/lib/ficha/papel'
import { bolivares, documento, dolares } from '@/lib/formato'
import type { NotaEntrega, RenglonConArticulo } from '@/lib/api/ventas'

/*
  REPORTE EJECUTIVO DE FLETES EN NOTAS DE DESPACHO (17/12/2026)

  Muestra únicamente las notas de despacho vigentes que incluyen servicio de
  flete (`flete > 0`), separando por columnas el monto del material (subtotal),
  el coste del flete y el total general —tanto en bolívares como en dólares—
  para agilizar la auditoría administrativa y la conciliación de transporte.
*/

const MARGEN = 16
const DER = 281
const ANCHO_UTIL = DER - MARGEN // 265 mm (A4 apaisado)
const NARANJA = '#c2500a'
const AZUL = '#2f6fed'

export interface DatosReporteFletes {
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
  notas: NotaEntrega[]
  renglones?: RenglonConArticulo[]
  alcance?: string | null
}

const fmtCant = (v: number): string =>
  Number.isInteger(v)
    ? v.toLocaleString('es-VE', { maximumFractionDigits: 0 })
    : v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function transporteTexto(n: NotaEntrega): string {
  const camiones = n.camiones ?? []
  if (camiones.length > 0) {
    const primero = camiones[0]
    const placa = primero.vehiculo || n.vehiculo || '—'
    const extra = camiones.length > 1 ? ` (+${camiones.length - 1})` : ''
    const chofer = primero.chofer || n.chofer || ''
    return chofer ? `${placa}${extra}\n${chofer}` : `${placa}${extra}`
  }
  const placa = n.vehiculo || '—'
  return n.chofer ? `${placa}\n${n.chofer}` : placa
}

export async function armarReporteFletes(d: DatosReporteFletes): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = await logoComoImagen(600, false)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })

  const notas = d.notas.filter((n) => n.estado !== 'ANULADA' && Number(n.flete) > 0)
  const porNota = new Map(notas.map((n) => [n.id, n]))

  // Agrupar renglones por nota y acumular resumen por material
  const renglonesPorNota = new Map<number, string[]>()
  const resumenMateriales = new Map<
    string,
    { articulo: string; unidad: string; cantidad: number; subtotalBs: number; subtotalUsd: number }
  >()
  for (const r of d.renglones ?? []) {
    const nota = porNota.get(r.nota_id)
    if (!nota) continue
    const cant = Number(r.cantidad) || 0
    const linea = `${r.articulo} (${fmtCant(cant)} ${r.unidad})`
    const arr = renglonesPorNota.get(r.nota_id) ?? []
    arr.push(linea)
    renglonesPorNota.set(r.nota_id, arr)

    const sub = Number(r.subtotal) || 0
    const subBs = sub * (Number(nota.tasa) || 1)
    const subUsd = Number(nota.tasa_usd) > 0 ? subBs / Number(nota.tasa_usd) : 0
    const clave = `${r.articulo}··${r.unidad}`
    const prev = resumenMateriales.get(clave)
    resumenMateriales.set(clave, {
      articulo: r.articulo,
      unidad: r.unidad,
      cantidad: (prev?.cantidad ?? 0) + cant,
      subtotalBs: (prev?.subtotalBs ?? 0) + subBs,
      subtotalUsd: (prev?.subtotalUsd ?? 0) + subUsd,
    })
  }

  let sumMaterialBs = 0
  let sumMaterialUsd = 0
  let sumFleteBs = 0
  let sumFleteUsd = 0
  let sumTotalBs = 0
  let sumTotalUsd = 0

  const filas = notas.map((n) => {
    const totalBs = Number(n.total_bs) || 0
    const totalUsd = Number(n.total_usd) || 0
    const fleteBs = (Number(n.flete) || 0) * (Number(n.tasa) || 1)
    const fleteUsd = Number(n.tasa_usd) > 0 ? fleteBs / Number(n.tasa_usd) : 0
    const materialBs = Math.max(0, totalBs - fleteBs)
    const materialUsd = Math.max(0, totalUsd - fleteUsd)

    sumMaterialBs += materialBs
    sumMaterialUsd += materialUsd
    sumFleteBs += fleteBs
    sumFleteUsd += fleteUsd
    sumTotalBs += totalBs
    sumTotalUsd += totalUsd

    const cliente = n.cliente ?? 'Cliente por concretar'
    const rif = n.cliente_rif ? documento(n.cliente_rif) : ''
    const clienteCelda = rif ? `${cliente}\n${rif}` : cliente
    const notaCelda = `${n.numero}\n${fechaCorta(n.fecha)}`
    const materialDespachado = (renglonesPorNota.get(n.id) ?? []).join('\n') || '—'

    return [
      notaCelda,
      clienteCelda,
      materialDespachado,
      transporteTexto(n),
      `${bolivares(materialBs)}\n${dolares(materialUsd)}`,
      `${bolivares(fleteBs)}\n${dolares(fleteUsd)}`,
      `${bolivares(totalBs)}\n${dolares(totalUsd)}`,
    ]
  })

  // ── Cabecera ejecutiva ────────────────────────────────────────────────────
  const y0 = 13
  const ANCHO_CAJA = 70
  const xCaja = DER - ANCHO_CAJA
  const LADO_LOGO = 20

  if (logo) doc.addImage(logo, 'PNG', MARGEN, y0, LADO_LOGO, LADO_LOGO)

  const xTexto = logo ? MARGEN + LADO_LOGO + 4.5 : MARGEN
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
  doc.text(ajustar(doc, nombreEmpresa, anchoNombre), xTexto, y0 + 4.8)

  let bajoIzq = y0 + 4.8
  if (d.empresa.actividad) {
    doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(ROTULO)
    doc.text(ajustar(doc, d.empresa.actividad.toUpperCase(), anchoNombre), xTexto, y0 + 9.4)
    bajoIzq = y0 + 9.4
  }

  const rifTexto = `RIF: ${d.empresa.rif}`
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(TINTA)
  doc.text(rifTexto, xTexto, y0 + 13.8)
  if (d.empresa.contacto) {
    const xContacto = xTexto + doc.getTextWidth(rifTexto)
    doc.setFont('helvetica', 'normal').setTextColor(GRIS)
    doc.text(
      ajustar(doc, `  ·  ${d.empresa.contacto}`, Math.max(12, anchoNombre - (xContacto - xTexto))),
      xContacto,
      y0 + 13.8,
    )
  }
  bajoIzq = y0 + 13.8

  if (d.empresa.domicilio) {
    doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(GRIS)
    const lineasDom = (
      doc.splitTextToSize(d.empresa.domicilio.toUpperCase(), anchoNombre) as string[]
    ).slice(0, 2)
    doc.text(lineasDom, xTexto, y0 + 17.6, { lineHeightFactor: 1.25 })
    bajoIzq = y0 + 17.6 + (lineasDom.length - 1) * 2.8
  }
  bajoIzq = Math.max(bajoIzq, y0 + LADO_LOGO - 0.5)

  // Tarjeta de control derecha
  const filasCaja: Array<{ etiqueta: string; valor: string; destacado?: boolean; sep?: 'solid' | 'dashed' }> = [
    { etiqueta: 'NOTAS CON FLETE', valor: String(notas.length), destacado: true },
    { etiqueta: 'FECHA', valor: fechaLarga(d.momento), sep: 'solid' },
    { etiqueta: 'EMITIDO POR', valor: d.emitidoPor || '—', sep: 'dashed' },
  ]
  const ALTO_CAB = 6.5
  const ALTO_FILA = 5.1
  const altoCaja = ALTO_CAB + filasCaja.length * ALTO_FILA + 2
  const yCaja = y0 - 0.5

  doc.setFillColor('#faf8f6').setDrawColor('#d6d3d1').setLineWidth(0.3)
  doc.roundedRect(xCaja, yCaja, ANCHO_CAJA, altoCaja, 1.4, 1.4, 'FD')
  doc.setFillColor(NARANJA)
  doc.rect(xCaja, yCaja, ANCHO_CAJA, ALTO_CAB, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor('#FFFFFF')
  doc.text('REPORTE DE FLETES', xCaja + ANCHO_CAJA / 2, yCaja + 4.5, { align: 'center' })

  let yF = yCaja + ALTO_CAB + 4.1
  for (const f of filasCaja) {
    if (f.sep) {
      doc.setDrawColor(HAIRLINE).setLineWidth(0.22)
      if (f.sep === 'dashed') doc.setLineDashPattern([0.9, 0.9], 0)
      doc.line(xCaja + 3, yF - 3.5, DER - 3, yF - 3.5)
      if (f.sep === 'dashed') doc.setLineDashPattern([], 0)
    }
    doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor(GRIS)
    doc.text(`${f.etiqueta}:`, xCaja + 3, yF)
    doc
      .setFont('helvetica', 'bold')
      .setFontSize(f.destacado ? 9.5 : 7.4)
      .setTextColor(f.destacado ? NARANJA : TINTA)
    doc.text(ajustar(doc, f.valor, 38), DER - 3, yF, { align: 'right' })
    yF += ALTO_FILA
  }

  const regla = Math.max(bajoIzq + 3, yCaja + altoCaja + 3)
  doc.setDrawColor(NARANJA).setLineWidth(0.75)
  doc.line(MARGEN, regla, DER, regla)
  let y = regla + 4.5

  if (d.alcance) {
    doc.setFont('helvetica', 'italic').setFontSize(7.5).setTextColor(GRIS)
    doc.text(ajustar(doc, `Alcance: ${d.alcance}`, ANCHO_UTIL), MARGEN, y)
    y += 4.5
  }

  // ── 3 Tarjetas KPI (Material · Fletes · Total) ────────────────────────────
  const pctFlete = sumTotalUsd > 0 ? ((sumFleteUsd / sumTotalUsd) * 100).toFixed(1) : '0.0'
  const kpis = [
    {
      color: AZUL,
      etiqueta: 'ACUMULADO MATERIAL (SUBTOTAL)',
      principal: bolivares(sumMaterialBs),
      secundario: `${dolares(sumMaterialUsd)} · sin servicio de flete`,
    },
    {
      color: NARANJA,
      etiqueta: 'ACUMULADO EN FLETES',
      principal: bolivares(sumFleteBs),
      secundario: `${dolares(sumFleteUsd)} · ${pctFlete}% del total`,
    },
    {
      color: MARCA,
      etiqueta: 'TOTAL GENERAL (MATERIAL + FLETE)',
      principal: bolivares(sumTotalBs),
      secundario: `${dolares(sumTotalUsd)} · ${notas.length} ${notas.length === 1 ? 'nota' : 'notas'}`,
    },
  ]

  const gap = 5
  const anchoCard = (ANCHO_UTIL - gap * 2) / 3
  const altoCard = 17.5

  kpis.forEach((k, i) => {
    const cx = MARGEN + i * (anchoCard + gap)
    doc.setFillColor('#ffffff').setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.roundedRect(cx, y, anchoCard, altoCard, 1.8, 1.8, 'FD')
    doc.setFillColor(k.color)
    doc.roundedRect(cx, y, 2.6, altoCard, 0.9, 0.9, 'F')

    const util = anchoCard - 8
    doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor(GRIS)
    doc.text(ajustar(doc, k.etiqueta, util), cx + 5.5, y + 4.8)

    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(i === 1 ? NARANJA : TINTA)
    doc.text(ajustar(doc, k.principal, util), cx + 5.5, y + 10.7)

    doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(GRIS_SUAVE)
    doc.text(ajustar(doc, k.secundario, util), cx + 5.5, y + 14.9)
  })

  y += altoCard + 5.5

  // ── Tabla detallada ───────────────────────────────────────────────────────
  if (filas.length === 0) {
    doc.setFillColor('#faf8f6').setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.roundedRect(MARGEN, y, ANCHO_UTIL, 14, 1.5, 1.5, 'FD')
    doc.setFont('helvetica', 'italic').setFontSize(8.5).setTextColor(GRIS)
    doc.text('No hay notas de despacho vigentes con flete incluido en el rango seleccionado.', MARGEN + ANCHO_UTIL / 2, y + 8.5, {
      align: 'center',
    })
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: MARGEN, right: MARGEN, bottom: 16 },
      head: [['Nota · Fecha', 'Cliente', 'Material despachado', 'Vehículo · Chofer', 'Material (Subtotal)', 'Flete', 'Total']],
      body: filas,
      foot: [
        [
          'TOTALES',
          `${notas.length} ${notas.length === 1 ? 'nota con flete' : 'notas con flete'}`,
          '',
          '',
          `${bolivares(sumMaterialBs)}\n${dolares(sumMaterialUsd)}`,
          `${bolivares(sumFleteBs)}\n${dolares(sumFleteUsd)}`,
          `${bolivares(sumTotalBs)}\n${dolares(sumTotalUsd)}`,
        ],
      ],
      showFoot: 'lastPage',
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
      },
      footStyles: {
        fillColor: '#f5efe9',
        textColor: TINTA,
        fontStyle: 'bold',
        fontSize: 7.3,
      },
      alternateRowStyles: {
        fillColor: FILA_ALTERNA,
      },
      columnStyles: {
        0: { cellWidth: 26 },
        1: { cellWidth: 48 },
        2: { cellWidth: 50 },
        3: { cellWidth: 36 },
        4: { cellWidth: 35, halign: 'right' },
        5: { cellWidth: 35, halign: 'right', textColor: '#9a3412', fontStyle: 'bold' },
        6: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
      },
      didParseCell(hookData) {
        if (hookData.section === 'head' && hookData.column.index >= 4) {
          hookData.cell.styles.halign = 'right'
        }
        if (hookData.section === 'foot' && hookData.column.index >= 4) {
          hookData.cell.styles.halign = 'right'
        }
      },
    })

    // ── Resumen de material despachado ──────────────────────────────────────
    const listaMateriales = [...resumenMateriales.values()].sort((a, b) => b.subtotalUsd - a.subtotalUsd)
    if (listaMateriales.length > 0) {
      const ultimoY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 20
      let yMat = ultimoY + 8
      if (yMat + 26 > 192) {
        doc.addPage()
        yMat = 18
      }

      doc.setFillColor(AZUL).roundedRect(MARGEN, yMat - 3.2, 2.2, 4.2, 0.6, 0.6, 'F')
      doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(TINTA)
      doc.text('RESUMEN DE MATERIAL DESPACHADO (NOTAS CON FLETE)', MARGEN + 4, yMat)
      yMat += 2.8

      const sumMatBs = listaMateriales.reduce((s, m) => s + m.subtotalBs, 0)
      const sumMatUsd = listaMateriales.reduce((s, m) => s + m.subtotalUsd, 0)

      autoTable(doc, {
        startY: yMat,
        margin: { left: MARGEN, right: MARGEN, bottom: 16 },
        head: [['Material', 'Unidad', 'Cantidad despachada', 'Subtotal Material (Bs)', 'Subtotal Material ($)']],
        body: listaMateriales.map((m) => [
          m.articulo,
          m.unidad,
          fmtCant(m.cantidad),
          bolivares(m.subtotalBs),
          dolares(m.subtotalUsd),
        ]),
        foot: [['TOTAL MATERIAL DESPACHADO', '', '', bolivares(sumMatBs), dolares(sumMatUsd)]],
        showFoot: 'lastPage',
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 7.4,
          cellPadding: { top: 2.2, right: 2.5, bottom: 2.2, left: 2.5 },
          textColor: TINTA,
          lineColor: HAIRLINE,
          lineWidth: 0.2,
          valign: 'middle',
        },
        headStyles: {
          fillColor: ROTULO,
          textColor: '#FFFFFF',
          fontStyle: 'bold',
          fontSize: 7.4,
        },
        footStyles: {
          fillColor: '#f5efe9',
          textColor: TINTA,
          fontStyle: 'bold',
          fontSize: 7.5,
        },
        alternateRowStyles: {
          fillColor: FILA_ALTERNA,
        },
        columnStyles: {
          0: { cellWidth: 115 },
          1: { cellWidth: 25, halign: 'center' },
          2: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
          3: { cellWidth: 45, halign: 'right' },
          4: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
        },
        didParseCell(hookData) {
          if (hookData.section === 'head' || hookData.section === 'foot') {
            if (hookData.column.index === 1) hookData.cell.styles.halign = 'center'
            if (hookData.column.index >= 2) hookData.cell.styles.halign = 'right'
          }
        },
      })
    }
  }

  // Pie de página
  const totalPaginas = doc.getNumberOfPages()
  for (let p = 1; p <= totalPaginas; p++) {
    doc.setPage(p)
    doc.setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.line(MARGEN, 198, DER, 198)
    doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(GRIS)
    doc.text(
      `${d.empresa.razonSocial} · Reporte de fletes en notas de despacho · Generado el ${fechaLarga(d.momento)} por ${d.emitidoPor}`,
      MARGEN,
      202.5,
    )
    doc.text(`Página ${p} de ${totalPaginas}`, DER, 202.5, { align: 'right' })
  }

  doc.setProperties({
    title: 'Reporte de fletes en notas de despacho',
    subject: 'Desglose de material y servicio de flete',
    author: d.empresa.razonSocial,
  })

  return { blob: doc.output('blob'), nombre: 'reporte-fletes-notas-despacho.pdf' }
}
