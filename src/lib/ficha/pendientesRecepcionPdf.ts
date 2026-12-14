/* ============================================================
   La Cantera · Pedidos / Almacén · PDF Reporte de Pendientes por Recepcionar
   Diseño editorial La Cantera (membrete Tierra #8C2F1F + marrón rótulo #4F3A2C)
   Devuelve `ArchivoArmado` para vista previa en `Visor` o descarga.
   ============================================================ */

import type { ArchivoArmado } from '@/lib/ficha/armado'
import { logoComoImagen } from '@/lib/ficha/logo'
import {
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  REALCE,
  ROTULO,
  TINTA,
  chip,
  membrete,
  pieDePagina,
  tituloDocumento,
  type Bordes,
  type EmpresaPapel,
} from '@/lib/ficha/papel'
import { fechaHoraVE, fmtCant, money } from '@/lib/pedidos'
import {
  AVISO_WHATSAPP_POR_DEFECTO,
  calcularTotalesPendientes,
  type FilaPendienteRecepcion,
  type FiltrosReportePendientes,
} from '@/pages/pedidos/pendientesRecepcionReporte'

const BORDES_APAISADO: Bordes = { izq: 15, der: 282, pie: 197 }

/** Arma el PDF horizontal (A4) del reporte dinámico de recepciones pendientes (listado o ficha individual). */
export async function armarReportePendientesRecepcionPdf(
  filas: FilaPendienteRecepcion[],
  empresa: EmpresaPapel,
  filtros?: FiltrosReportePendientes,
  actor?: string | null,
): Promise<ArchivoArmado> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const logo = await logoComoImagen().catch(() => '')
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  const generado = fechaHoraVE()
  const esOrdenUnica = filas.length === 1

  const criterios: string[] = []
  if (filtros?.tipo && filtros.tipo !== 'todos') {
    criterios.push(filtros.tipo === 'cs' ? 'Solo Servicios (CS)' : 'Solo Órdenes de Compra (OC)')
  }
  if (filtros?.analista) criterios.push(`Analista: ${filtros.analista}`)
  if (filtros?.soloUrgentes) criterios.push('Solo urgentes')
  if (filtros?.soloDelivery) criterios.push('Con Delivery / Carga pesada')
  if (filtros?.desde || filtros?.hasta) {
    criterios.push(`Fecha (${filtros.criterioFecha === 'pago' ? 'pago' : 'montada'}): ${filtros.desde || '—'} al ${filtros.hasta || '—'}`)
  }

  let y = membrete(doc, logo, {
    empresa,
    bordes: BORDES_APAISADO,
    datos: [
      ['EMISIÓN', generado],
      ['GENERADO POR', actor || 'Sistema'],
      ['REGISTROS', String(filas.length)],
      ...(criterios.length ? [['FILTROS', criterios.join(' · ')] as [string, string]] : []),
    ],
  })

  y = tituloDocumento(
    doc,
    y,
    esOrdenUnica
      ? `PENDIENTE POR RECEPCIONAR · ${filas[0].codigo}`
      : 'REPORTE DE MERCANCÍA PENDIENTE POR RECEPCIONAR',
    ROTULO,
    BORDES_APAISADO,
  )

  // Chip de alerta operativa + KPIs ejecutivos
  chip(doc, BORDES_APAISADO.izq, y, AVISO_WHATSAPP_POR_DEFECTO, REALCE)
  const totales = calcularTotalesPendientes(filas)
  const desglose = [`${totales.totalOc} OC`, totales.totalCs > 0 ? `${totales.totalCs} CS` : null]
    .filter(Boolean)
    .join(' · ')

  y += 4
  const ancho = BORDES_APAISADO.der - BORDES_APAISADO.izq
  doc.setFillColor(FILA_ALTERNA).setDrawColor(HAIRLINE).setLineWidth(0.25)
  doc.roundedRect(BORDES_APAISADO.izq, y, ancho, 13, 1.5, 1.5, 'FD')

  const kpis: Array<[string, string]> = [
    ['ÓRDENES PENDIENTES', `${totales.totalRegistros} (${desglose})`],
    ['URGENTES / DELIVERY', `${totales.totalUrgentes} urg. · ${totales.totalDelivery} transp.`],
    ['ÍTEMS / UNIDADES', `${totales.totalItems} ítems (${fmtCant(totales.totalUnidades)} und.)`],
    [
      'MONTO PENDIENTE',
      [
        totales.totalUsd > 0 ? money(totales.totalUsd) : null,
        totales.totalBs > 0 ? `Bs ${fmtCant(totales.totalBs)}` : null,
      ]
        .filter(Boolean)
        .join(' · ') || '$ 0,00',
    ],
  ]

  const colW = ancho / kpis.length
  kpis.forEach(([etiq, val], i) => {
    const kx = BORDES_APAISADO.izq + 3 + i * colW
    doc.setFont('helvetica', 'bold').setFontSize(6.5).setTextColor(GRIS)
    doc.text(etiq, kx, y + 4.5)
    doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(TINTA)
    doc.text(val, kx, y + 10)
  })

  y += 17

  autoTable(doc, {
    startY: y,
    margin: { left: BORDES_APAISADO.izq, right: BORDES_APAISADO.izq, bottom: 20 },
    head: [[
      '#',
      'Código / Tipo',
      'Montada',
      'Pago',
      'Analista',
      'Proveedor',
      'Almacén / Delivery',
      'Ítems / Und.',
      'Monto',
      'Estado',
    ]],
    body: filas.map((f, i) => [
      String(i + 1),
      `${f.codigo}\n[${f.origenCorto}${f.urgente ? ' · URGENTE' : ''}]`,
      f.fechaMontadaFmt,
      f.fechaPagoFmt,
      f.analista,
      f.proveedor,
      f.deliveryEstado ? `${f.almacenDestino}\n(${f.deliveryEstado})` : f.almacenDestino,
      `${f.numItems} ítem(s)\n(${fmtCant(f.totalUnidades)} und.)`,
      f.moneda === 'Bs' ? `Bs ${fmtCant(f.montoNativo)}` : money(f.montoNativo),
      f.estadoLabel,
    ]),
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      textColor: TINTA,
      valign: 'middle',
      lineColor: HAIRLINE,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: MARCA,
      textColor: '#ffffff',
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: FILA_ALTERNA,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 32, fontStyle: 'bold' },
      2: { cellWidth: 23, halign: 'center' },
      3: { cellWidth: 26, halign: 'center' },
      4: { cellWidth: 31 },
      5: { cellWidth: 41 },
      6: { cellWidth: 37 },
      7: { cellWidth: 23, halign: 'center' },
      8: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
      9: { cellWidth: 22, halign: 'center' },
    },
  })

  if (esOrdenUnica && filas[0].items.length > 0) {
    const f = filas[0]
    const ultimoY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 30
    let yItems = ultimoY + 8
    if (yItems > 165) {
      doc.addPage()
      yItems = 20
    }

    doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(ROTULO)
    doc.text(`DETALLE DE MATERIALES / ÍTEMS PENDIENTES DE ${f.codigo} (${f.items.length})`, BORDES_APAISADO.izq, yItems)

    autoTable(doc, {
      startY: yItems + 3,
      margin: { left: BORDES_APAISADO.izq, right: BORDES_APAISADO.izq, bottom: 20 },
      head: [['#', 'SKU / Código', 'Material / Servicio', 'Pedido', 'Recibido', 'Por recibir', 'Unidad', 'Subtotal Est. ($)']],
      body: f.items.map((it, idx) => [
        String(idx + 1),
        it.sku,
        it.nombre,
        fmtCant(it.cantidadPedida),
        fmtCant(it.cantidadRecibida),
        fmtCant(it.cantidadPendiente),
        it.unidad || 'UND',
        it.subtotalUsd > 0 ? money(it.subtotalUsd) : '—',
      ]),
      foot: [[
        '',
        '',
        'TOTAL PENDIENTE POR RECEPCIONAR',
        '',
        '',
        fmtCant(f.totalUnidades),
        '',
        f.moneda === 'Bs' ? `Bs ${fmtCant(f.montoNativo)}` : money(f.montoNativo),
      ]],
      theme: 'grid',
      styles: {
        fontSize: 7.8,
        cellPadding: 2,
        textColor: TINTA,
        valign: 'middle',
        lineColor: HAIRLINE,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: MARCA,
        textColor: '#ffffff',
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: FILA_ALTERNA,
        textColor: ROTULO,
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 9, halign: 'center' },
        1: { cellWidth: 28 },
        2: { cellWidth: 98 },
        3: { cellWidth: 22, halign: 'right' },
        4: { cellWidth: 22, halign: 'right' },
        5: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
        6: { cellWidth: 22, halign: 'center' },
        7: { cellWidth: 42, halign: 'right', fontStyle: 'bold' },
      },
    })
  }

  pieDePagina(
    doc,
    `${empresa.razonSocial} · Pendientes por Recepcionar · ${AVISO_WHATSAPP_POR_DEFECTO}`,
    BORDES_APAISADO,
  )

  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' })
  const sufijo = esOrdenUnica ? filas[0].codigo.replace(/[^A-Za-z0-9_-]/g, '_') : hoy
  return {
    blob: doc.output('blob'),
    nombre: `Pendientes_Recepcion_${sufijo}.pdf`,
  }
}
