/* ============================================================
   La Cantera · Maquinaria · PDF Dinámico de Flota y Bitácora
   Usa el membrete y paleta Tierra de La Cantera (`papel.ts`) +
   `jspdf-autotable` y devuelve `ArchivoArmado` para `Visor`.
   ============================================================ */

import type { HechoDeFicha } from '@/components/Historial'
import type { Propietario } from '@/lib/api/inventario'
import type { Maquina } from '@/lib/api/maquinaria'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { logoComoImagen } from '@/lib/ficha/logo'
import {
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  encajar,
  membrete,
  pieDePagina,
  tituloDocumento,
  type Bordes,
  type EmpresaPapel,
} from '@/lib/ficha/papel'
import { fechaHoraVE } from '@/lib/pedidos'
import {
  agruparFlotaDinamica,
  camposElegidosEquipos,
  etiquetaEstadoMaquina,
  etiquetaTipoMaquina,
  generarResumenFlota,
  orientacionFinalFlota,
  resolverNombreDuenoFn,
  type AgrupacionResumenFlota,
  type ModoAgrupacionEquipos,
  type OrientacionHojaFlota,
} from '@/lib/maquinaria/reporteFlotaDinamico'

export interface OpcionesPdfFlotaDinamico {
  maquinas: Maquina[]
  columnasClaves: string[]
  agruparPor: ModoAgrupacionEquipos
  orientacion: OrientacionHojaFlota
  formatoPresentacion?: 'tabla' | 'fichas'
  resumen?: {
    activo: boolean
    agruparPor: AgrupacionResumenFlota
    soloResumen?: boolean
  }
  propietarios?: Propietario[]
  criterio?: string
  empresa: EmpresaPapel
  emitidoPor: string
}

export async function armarReporteFlotaDinamicoPdf(opts: OpcionesPdfFlotaDinamico): Promise<ArchivoArmado> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const logo = await logoComoImagen().catch(() => '')
  const orientation =
    opts.resumen?.activo && opts.resumen.soloResumen
      ? 'portrait'
      : opts.formatoPresentacion === 'fichas'
        ? 'portrait'
        : orientacionFinalFlota(opts.columnasClaves, opts.orientacion)

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation, compress: true })
  const ancho = orientation === 'landscape' ? 297 : 210
  const alto = orientation === 'landscape' ? 210 : 297
  const margen = orientation === 'landscape' ? 15 : 20
  const bordes: Bordes = { izq: margen, der: ancho - margen, pie: alto - 12 }
  const util = bordes.der - bordes.izq
  const abajo = bordes.pie - 10
  const generado = fechaHoraVE()
  const nombreDueno = resolverNombreDuenoFn(opts.propietarios)

  let y = membrete(doc, logo, {
    empresa: opts.empresa,
    bordes,
    desde: 16,
    datos: [
      ['EMISIÓN', generado],
      ['GENERADO POR', opts.emitidoPor || 'Sistema'],
      ['EQUIPOS', String(opts.maquinas.length)],
    ],
  })

  y = tituloDocumento(
    doc,
    y,
    opts.resumen?.soloResumen ? 'RESUMEN EJECUTIVO DE FLOTA Y MAQUINARIA' : 'REPORTE DINÁMICO DE MAQUINARIA Y EQUIPOS',
    ROTULO,
    bordes,
  )

  if (opts.criterio) {
    doc.setFont('helvetica', 'italic').setFontSize(7.5).setTextColor(GRIS)
    const lineas = doc.splitTextToSize(`Filtros: ${opts.criterio}`, util) as string[]
    doc.text(lineas, bordes.izq, y, { lineHeightFactor: 1.35 })
    y += lineas.length * 3.5 + 2
  }

  // Bloque de resumen en tarjetas si viene activo
  if (opts.resumen?.activo) {
    const res = generarResumenFlota(opts.maquinas, opts.resumen.agruparPor, opts.propietarios)

    doc.setFillColor(FILA_ALTERNA).setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.roundedRect(bordes.izq, y, util, 12, 1.5, 1.5, 'FD')
    const strip = [
      ['TOTAL FLOTA', `${res.total} equipo(s)`],
      ['CLASES', res.porClase.map((c) => `${c.etiqueta}: ${c.cantidad}`).join(' · ') || '—'],
      ['SEMÁFORO MANT.', `Bloq: ${res.porSemaforo.BLOQUEANTE} · Alarma: ${res.porSemaforo.ALARMA} · Aviso: ${res.porSemaforo.AVISO}`],
    ]
    const sw = util / strip.length
    strip.forEach(([k, v], i) => {
      const sx = bordes.izq + 3 + i * sw
      doc.setFont('helvetica', 'bold').setFontSize(6).setTextColor(GRIS)
      doc.text(k, sx, y + 4.2)
      const valEnc = encajar(doc, v, sw - 5, 7.8, 'bold')
      doc.setFont('helvetica', 'bold').setFontSize(valEnc.talla).setTextColor(TINTA)
      doc.text(valEnc.lineas[0] ?? v, sx, y + 9.2)
    })
    y += 15

    doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(ROTULO)
    doc.text(`DESGLOSE POR ${res.etiquetaAgrupacion.toUpperCase()}`, bordes.izq, y + 2)
    y += 5

    const cols = orientation === 'landscape' ? 3 : 2
    const gap = 3.5
    const cw = (util - gap * (cols - 1)) / cols
    const ch = 16
    let colIdx = 0

    for (const g of res.grupos) {
      if (colIdx === 0 && y + ch > abajo) {
        doc.addPage()
        y = 18
      }
      const cx = bordes.izq + colIdx * (cw + gap)
      doc.setFillColor('#FFFFFF').setDrawColor(HAIRLINE).setLineWidth(0.25)
      doc.roundedRect(cx, y, cw, ch, 1.2, 1.2, 'FD')
      doc.setFillColor(MARCA).rect(cx, y + 1, 1.2, ch - 2, 'F')

      const titEnc = encajar(doc, g.etiqueta, cw - 20, 8, 'bold')
      doc.setFont('helvetica', 'bold').setFontSize(titEnc.talla).setTextColor(TINTA)
      doc.text(titEnc.lineas[0] ?? g.etiqueta, cx + 3.5, y + 5.5)

      doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(MARCA)
      doc.text(`${g.cantidad} (${g.porcentaje}%)`, cx + cw - 3, y + 5.5, { align: 'right' })

      const desgloseTxt = g.desglose.slice(0, 4).map((d) => `${d.etiqueta} (${d.cantidad})`).join(' · ')
      const dEnc = encajar(doc, desgloseTxt || '—', cw - 7, 6.5, 'normal')
      doc.setFont('helvetica', 'normal').setFontSize(dEnc.talla).setTextColor(GRIS)
      doc.text(dEnc.lineas[0] ?? '—', cx + 3.5, y + 11.5)

      if (colIdx === cols - 1) {
        colIdx = 0
        y += ch + gap
      } else {
        colIdx++
      }
    }
    if (colIdx > 0) y += ch + gap

    if (opts.resumen.soloResumen) {
      pieDePagina(doc, `${opts.empresa.razonSocial} · Resumen de Flota · ${generado}`, bordes)
      const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' })
      return { blob: doc.output('blob'), nombre: `Resumen_Flota_${hoy}.pdf` }
    }
    y += 4
  }

  const campos = camposElegidosEquipos(opts.columnasClaves)
  const grupos = agruparFlotaDinamica(opts.maquinas, opts.agruparPor, opts.propietarios)

  if (opts.formatoPresentacion === 'fichas') {
    const gap = 4
    const cw = (util - gap) / 2
    const ch = 32
    for (const [tituloGrupo, lista] of grupos) {
      if (y + 12 > abajo) {
        doc.addPage()
        y = 18
      }
      doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(ROTULO)
      doc.text(`${tituloGrupo} (${lista.length})`, bordes.izq, y + 4)
      y += 7

      let colIdx = 0
      for (const m of lista) {
        if (colIdx === 0 && y + ch > abajo) {
          doc.addPage()
          y = 18
        }
        const cx = bordes.izq + colIdx * (cw + gap)
        doc.setFillColor('#FFFFFF').setDrawColor(HAIRLINE).setLineWidth(0.3)
        doc.roundedRect(cx, y, cw, ch, 1.6, 1.6, 'FD')
        doc.setFillColor(MARCA).rect(cx, y + 1.5, 1.3, ch - 3, 'F')

        const titEnc = encajar(doc, `${m.codigo} · ${m.nombre}`, cw - 24, 8.2, 'bold')
        doc.setFont('helvetica', 'bold').setFontSize(titEnc.talla).setTextColor(TINTA)
        doc.text(titEnc.lineas[0] ?? m.codigo, cx + 3.5, y + 6)

        doc.setFont('helvetica', 'bold').setFontSize(6.5).setTextColor(MARCA)
        doc.text(etiquetaEstadoMaquina(m.estado), cx + cw - 3, y + 6, { align: 'right' })

        const sub = [etiquetaTipoMaquina(m.tipo), m.marca, m.modelo, nombreDueno(m.propietario ?? 'LACANTERA')]
          .filter(Boolean)
          .join(' · ')
        const subEnc = encajar(doc, sub, cw - 7, 6.4, 'normal')
        doc.setFont('helvetica', 'normal').setFontSize(subEnc.talla).setTextColor(GRIS)
        doc.text(subEnc.lineas[0] ?? sub, cx + 3.5, y + 10.8)

        const extras = campos
          .filter((c) => c.clave !== 'codigo' && c.clave !== 'nombre' && c.clave !== 'estado')
          .slice(0, 4)
        const mw = (cw - 7) / Math.max(1, Math.min(2, extras.length))
        extras.forEach((c, i) => {
          const mx = cx + 3.5 + (i % 2) * mw
          const my = y + 16.5 + Math.floor(i / 2) * 7.5
          doc.setFont('helvetica', 'bold').setFontSize(5.3).setTextColor(GRIS)
          doc.text(c.etiqueta.toUpperCase(), mx, my)
          const vStr = String(c.valor(m, { nombreDueno }))
          const vEnc = encajar(doc, vStr, mw - 2, 7.2, 'bold')
          doc.setFont('helvetica', 'bold').setFontSize(vEnc.talla).setTextColor(TINTA)
          doc.text(vEnc.lineas[0] ?? vStr, mx, my + 3.3)
        })

        if (colIdx === 1) {
          colIdx = 0
          y += ch + gap
        } else {
          colIdx = 1
        }
      }
      if (colIdx === 1) y += ch + gap
      y += 3
    }
  } else {
    for (const [tituloGrupo, lista] of grupos) {
      if (y + 18 > abajo) {
        doc.addPage()
        y = 18
      }
      if (opts.agruparPor !== 'ninguno' || grupos.size > 1) {
        doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(ROTULO)
        doc.text(`${tituloGrupo} (${lista.length})`, bordes.izq, y + 3)
        y += 5
      }

      const sumaAncho = campos.reduce((a, c) => a + c.anchoPdf, 0) || 1
      const columnStyles: Record<number, { cellWidth: number; halign?: 'left' | 'right' | 'center' }> = {
        0: { cellWidth: 8, halign: 'center' },
      }
      const utilTabla = util - 8
      campos.forEach((c, idx) => {
        columnStyles[idx + 1] = {
          cellWidth: (c.anchoPdf / sumaAncho) * utilTabla,
          halign: c.alineacion ?? 'left',
        }
      })

      autoTable(doc, {
        startY: y,
        margin: { left: bordes.izq, right: bordes.izq, bottom: 18 },
        head: [['#', ...campos.map((c) => c.etiqueta)]],
        body: lista.map((m, i) => [String(i + 1), ...campos.map((c) => String(c.valor(m, { nombreDueno })))]),
        theme: 'grid',
        styles: {
          fontSize: 7.2,
          cellPadding: 1.8,
          textColor: TINTA,
          lineColor: HAIRLINE,
          lineWidth: 0.2,
          valign: 'middle',
        },
        headStyles: {
          fillColor: MARCA,
          textColor: '#ffffff',
          fontStyle: 'bold',
          fontSize: 7.2,
        },
        alternateRowStyles: {
          fillColor: FILA_ALTERNA,
        },
        columnStyles,
      })

      const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 18
      y = finalY + 6
    }
  }

  pieDePagina(doc, `${opts.empresa.razonSocial} · Flota de Maquinaria · ${generado}`, bordes)
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' })
  return { blob: doc.output('blob'), nombre: `Flota_Maquinaria_${hoy}.pdf` }
}

export async function armarBitacoraDinamicaEquipoPdf(d: {
  maquina: Maquina
  hechos: HechoDeFicha[]
  formato: 'tabla' | 'ficha'
  desde?: string
  hasta?: string
  criterio?: string
  empresa: EmpresaPapel
  emitidoPor: string
}): Promise<ArchivoArmado> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const logo = await logoComoImagen().catch(() => '')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })
  const bordes: Bordes = { izq: 15, der: 282, pie: 197 }
  const util = bordes.der - bordes.izq
  const generado = fechaHoraVE()

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    bordes,
    desde: 16,
    datos: [
      ['EQUIPO', d.maquina.codigo],
      ['EMISIÓN', generado],
      ['REGISTROS', String(d.hechos.length)],
    ],
  })

  y = tituloDocumento(doc, y, `BITÁCORA DINÁMICA · ${d.maquina.codigo} ${d.maquina.nombre}`, ROTULO, bordes)

  if (d.formato === 'ficha' || d.criterio) {
    doc.setFillColor(FILA_ALTERNA).setDrawColor(HAIRLINE).setLineWidth(0.25)
    doc.roundedRect(bordes.izq, y, util, 12, 1.5, 1.5, 'FD')
    const pares: Array<[string, string]> = [
      ['TIPO', etiquetaTipoMaquina(d.maquina.tipo)],
      ['ESTADO', etiquetaEstadoMaquina(d.maquina.estado)],
      ['MARCA / MODELO', [d.maquina.marca, d.maquina.modelo].filter(Boolean).join(' ') || '—'],
      ['HORÓMETRO ACTUAL', d.maquina.horometro_actual ? `${Number(d.maquina.horometro_actual).toLocaleString('es-VE')} h` : '—'],
    ]
    const w = util / pares.length
    pares.forEach(([k, v], i) => {
      const px = bordes.izq + 3 + i * w
      doc.setFont('helvetica', 'bold').setFontSize(6).setTextColor(GRIS)
      doc.text(k, px, y + 4.2)
      doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(TINTA)
      doc.text(v, px, y + 9.2)
    })
    y += 15
  }

  if (d.criterio) {
    doc.setFont('helvetica', 'italic').setFontSize(7.5).setTextColor(GRIS)
    doc.text(`Filtros: ${d.criterio}`, bordes.izq, y)
    y += 5
  }

  autoTable(doc, {
    startY: y,
    margin: { left: bordes.izq, right: bordes.izq, bottom: 18 },
    head: [['#', 'Fecha', 'Tipo', 'Título / Evento', 'Detalle', 'Cantidad', 'Lugar / Persona', 'Doc.']],
    body: d.hechos.map((h, i) => [
      String(i + 1),
      h.fecha || '—',
      h.clase,
      h.titulo,
      h.detalle || '—',
      h.cantidad != null ? `${Number(h.cantidad).toLocaleString('es-VE')} ${h.unidad ?? ''}`.trim() : '—',
      [h.lugar, h.persona].filter(Boolean).join(' · ') || '—',
      h.documento || '—',
    ]),
    theme: 'grid',
    styles: {
      fontSize: 7.4,
      cellPadding: 1.9,
      textColor: TINTA,
      lineColor: HAIRLINE,
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: MARCA,
      textColor: '#ffffff',
      fontStyle: 'bold',
      fontSize: 7.4,
    },
    alternateRowStyles: {
      fillColor: FILA_ALTERNA,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 21, halign: 'center' },
      2: { cellWidth: 28 },
      3: { cellWidth: 48, fontStyle: 'bold' },
      4: { cellWidth: 74 },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 42 },
      7: { cellWidth: 24 },
    },
  })

  pieDePagina(doc, `${d.empresa.razonSocial} · Bitácora ${d.maquina.codigo} · ${generado}`, bordes)
  return {
    blob: doc.output('blob'),
    nombre: `Bitacora_${d.maquina.codigo.replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`,
  }
}
