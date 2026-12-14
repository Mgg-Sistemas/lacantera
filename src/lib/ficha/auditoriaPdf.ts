import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import {
  FILA_ALTERNA,
  GRIS,
  MARCA,
  ROTULO,
  TINTA,
  encajar,
  etiquetaValor,
  fechaCorta,
  fechaLarga,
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
import type { Movimiento } from '@/lib/api/auditoria'
import {
  etiquetaMotivoFin,
  fmtDuracionCorta,
  interpretarMovimientoHumano,
  type AnaliticaAuditoriaPeriodo,
  type GranularidadTiempo,
  type ResumenUsuarioAuditoria,
  type SesionConEventos,
} from '@/lib/api/auditoriaAnalitica'

const ETIQUETA_GRANULARIDAD: Record<GranularidadTiempo, string> = {
  hora: 'Por hora',
  dia: 'Por día',
  semana: 'Por semana',
  mes: 'Por mes',
}

function fmtHoraCorta(iso: string): string {
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return '—'
  return new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(dt)
}

const COLS_USUARIOS: Columna[] = [
  { titulo: 'Usuario', ancho: 48 },
  { titulo: 'Sesiones', ancho: 18, alDerecha: true },
  { titulo: 'Tiempo', ancho: 24, alDerecha: true },
  { titulo: 'Acciones', ancho: 18, alDerecha: true },
  { titulo: 'Ent./Sal.', ancho: 20, alDerecha: true },
  { titulo: 'Módulo principal', ancho: 22 },
]

const COLS_MODULOS: Columna[] = [
  { titulo: 'Módulo', ancho: 66 },
  { titulo: 'Creaciones', ancho: 21, alDerecha: true },
  { titulo: 'Modificac.', ancho: 21, alDerecha: true },
  { titulo: 'Bajas', ancho: 21, alDerecha: true },
  { titulo: 'Total', ancho: 21, alDerecha: true },
]

const COLS_SESIONES: Columna[] = [
  { titulo: 'Usuario', ancho: 36 },
  { titulo: 'Entrada', ancho: 30 },
  { titulo: 'Salida / Estado', ancho: 34 },
  { titulo: 'Duración', ancho: 20, alDerecha: true },
  { titulo: 'Cambios', ancho: 14, alDerecha: true },
  { titulo: 'Motivo', ancho: 16 },
]

export async function armarInformeAuditoriaGeneral(d: {
  desde: string
  hasta: string
  granularidad: GranularidadTiempo
  analitica: AnaliticaAuditoriaPeriodo
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['Período', `${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)}`],
      ['Agrupación', ETIQUETA_GRANULARIDAD[d.granularidad]],
      ['Emitido', fechaLarga(d.momento)],
    ],
  })

  y = tituloDocumento(doc, y, 'Reporte de Auditoría y Sesiones')
  y = lineaEmpresa(
    doc,
    y,
    `${d.empresa.razonSocial} · RIF ${d.empresa.rif} · Bitácora del sistema`,
  )

  const k = d.analitica.kpis
  y = seccion(doc, y, 'Resumen ejecutivo del período')
  y = etiquetaValor(doc, y, [
    ['Período evaluado', `${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)}`],
    ['Acciones registradas', String(k.totalAcciones)],
    ['Sesiones detectadas', String(k.totalSesiones)],
    ['Tiempo conectado', fmtDuracionCorta(k.tiempoConectadoSeg)],
    ['Entradas / Salidas', `${k.accesos} accesos · ${k.desconexiones} desconexiones`],
    [
      'Desglose de cambios',
      `${k.creaciones} altas · ${k.modificaciones} ediciones · ${k.eliminaciones} bajas`,
    ],
    ['Usuarios con actividad', String(k.usuariosActivos)],
    ['Emitido por', d.emitidoPor],
  ])

  y = seccion(doc, y, 'Resumen por usuario')
  if (d.analitica.porUsuario.length === 0) {
    y = etiquetaValor(
      doc,
      y,
      [['Sin actividad', 'No se registraron movimientos de usuarios en este rango']],
      { columnas: 1 },
    )
  } else {
    y = tabla(
      doc,
      y,
      COLS_USUARIOS,
      d.analitica.porUsuario.slice(0, 35).map((u) => [
        `${u.nombre} (${u.usuario})`,
        String(u.sesiones),
        fmtDuracionCorta(u.duracionSeg),
        String(u.acciones),
        `${u.accesos} / ${u.desconexiones}`,
        u.modulosTop[0]?.modulo ?? '—',
      ]),
    )
  }

  y = seccion(doc, y, 'Actividad por módulo')
  if (d.analitica.porModulo.length === 0) {
    y = etiquetaValor(
      doc,
      y,
      [['Sin cambios', 'Ningún módulo tuvo escrituras registradas en este rango']],
      { columnas: 1 },
    )
  } else {
    y = tabla(
      doc,
      y,
      COLS_MODULOS,
      d.analitica.porModulo.slice(0, 25).map((m) => [
        m.modulo,
        String(m.inserts),
        String(m.updates),
        String(m.deletes),
        String(m.acciones),
      ]),
      `Total cambios: ${k.totalAcciones}`,
    )
  }

  y = seccion(doc, y, 'Sesiones recientes en el período')
  if (d.analitica.sesiones.length === 0) {
    y = etiquetaValor(
      doc,
      y,
      [['Sin sesiones', 'No hay sesiones en este período']],
      { columnas: 1 },
    )
  } else {
    y = tabla(
      doc,
      y,
      COLS_SESIONES,
      d.analitica.sesiones.slice(0, 45).map((s) => [
        s.nombre || s.usuario,
        fmtHoraCorta(s.inicio_en),
        s.estado === 'en_linea'
          ? 'En línea ahora'
          : s.fin_en
            ? fmtHoraCorta(s.fin_en)
            : fmtHoraCorta(s.ultimo_latido),
        fmtDuracionCorta(s.duracion_segundos),
        String(s.acciones_count),
        s.estado === 'en_linea'
          ? 'Activa'
          : s.estado === 'inferida'
            ? 'Por actividad'
            : etiquetaMotivoFin(s.motivo_fin),
      ]),
    )
  }

  pieDePagina(
    doc,
    `Auditoría del sistema · ${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)} · ${fechaLarga(d.momento)}`,
  )
  doc.setProperties({
    title: `Reporte de Auditoría — ${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)}`,
  })

  return {
    blob: doc.output('blob'),
    nombre: `auditoria-resumen-${d.desde}-a-${d.hasta}.pdf`,
  }
}

const COLS_SESIONES_USUARIO: Columna[] = [
  { titulo: 'Entrada', ancho: 32 },
  { titulo: 'Salida / Estado', ancho: 32 },
  { titulo: 'Duración', ancho: 20, alDerecha: true },
  { titulo: 'Cambios', ancho: 16, alDerecha: true },
  { titulo: 'Equipo / Motivo', ancho: 50 },
]

const COLS_EVENTOS_USUARIO: Columna[] = [
  { titulo: 'Fecha y hora', ancho: 28 },
  { titulo: 'Módulo / Acción', ancho: 36 },
  { titulo: 'Interpretación legible', ancho: 86 },
]

export async function armarInformeAuditoriaUsuario(d: {
  desde: string
  hasta: string
  usuario: ResumenUsuarioAuditoria
  sesiones: SesionConEventos[]
  eventos: Movimiento[]
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['Período', `${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)}`],
      ['Usuario', d.usuario.usuario],
      ['Emitido', fechaLarga(d.momento)],
    ],
  })

  y = tituloDocumento(doc, y, `Auditoría individual · ${d.usuario.nombre}`)
  y = lineaEmpresa(
    doc,
    y,
    `${d.empresa.razonSocial} · RIF ${d.empresa.rif} · Historial de sesiones y movimientos`,
  )

  y = seccion(doc, y, 'Resumen del usuario')
  y = etiquetaValor(doc, y, [
    ['Persona', `${d.usuario.nombre} (@${d.usuario.usuario})`],
    ['Cargo', d.usuario.cargo ?? 'No especificado'],
    ['Sesiones en período', String(d.usuario.sesiones)],
    ['Tiempo total conectado', fmtDuracionCorta(d.usuario.duracionSeg)],
    ['Entradas / Salidas', `${d.usuario.accesos} entradas · ${d.usuario.desconexiones} desconexiones`],
    [
      'Acciones registradas',
      `${d.usuario.acciones} (${d.usuario.inserts} altas, ${d.usuario.updates} cambios, ${d.usuario.deletes} bajas)`,
    ],
    ['Emitido por', d.emitidoPor],
  ])

  y = seccion(doc, y, 'Sesiones en el período')
  if (d.sesiones.length === 0) {
    y = etiquetaValor(
      doc,
      y,
      [['Sin sesiones', 'No se registraron sesiones para este usuario en el rango']],
      { columnas: 1 },
    )
  } else {
    y = tabla(
      doc,
      y,
      COLS_SESIONES_USUARIO,
      d.sesiones.slice(0, 35).map((s) => [
        fmtHoraCorta(s.inicio_en),
        s.estado === 'en_linea'
          ? 'En línea ahora'
          : s.fin_en
            ? fmtHoraCorta(s.fin_en)
            : fmtHoraCorta(s.ultimo_latido),
        fmtDuracionCorta(s.duracion_segundos),
        String(s.acciones_count),
        `${s.dispositivo ?? 'Navegador'}${s.estado === 'inferida' ? ' · Inferida' : ` · ${etiquetaMotivoFin(s.motivo_fin)}`}`,
      ]),
    )
  }

  y = seccion(doc, y, 'Detalle legible de movimientos')
  if (d.eventos.length === 0) {
    y = etiquetaValor(
      doc,
      y,
      [['Sin movimientos', 'Sin acciones detalladas en el período']],
      { columnas: 1 },
    )
  } else {
    y = tabla(
      doc,
      y,
      COLS_EVENTOS_USUARIO,
      d.eventos.slice(0, 80).map((ev) => {
        const interp = interpretarMovimientoHumano(ev, undefined)
        return [
          fmtHoraCorta(ev.ocurrido_en),
          `${ev.modulo ?? 'Sistema'}\n${interp.titulo}`,
          interp.frasePrincipal,
        ]
      }),
    )
  }

  pieDePagina(
    doc,
    `Auditoría individual (${d.usuario.usuario}) · ${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)}`,
  )
  doc.setProperties({
    title: `Auditoría ${d.usuario.nombre} — ${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)}`,
  })

  return {
    blob: doc.output('blob'),
    nombre: `auditoria-${d.usuario.usuario}-${d.desde}-a-${d.hasta}.pdf`,
  }
}

export async function armarReporteDinamicoAuditoriaPdf(d: {
  titulo: string
  desde: string
  hasta: string
  agrupacionLabel: string
  criterio?: string
  resumenPares: Array<[string, string]>
  hallazgos?: Array<{ severidad: 'alta' | 'media' | 'info'; titulo: string; detalle: string }>
  columnas: Array<{ titulo: string; ancho: number; alDerecha?: boolean }>
  filas: string[][]
  totales?: string[]
  apaisado?: boolean
  formato?: 'tabla' | 'fichas'
  fichas?: Array<{
    encabezado: string
    etiqueta: string
    cuerpo: string
    detalle?: string
    meta?: string
  }>
  empresa: EmpresaPapel
  emitidoPor: string
  momento: Date
  nombreArchivo: string
}): Promise<ArchivoArmado> {
  const { jsPDF } = await import('jspdf')
  const logo = await logoComoImagen()
  const apaisado = Boolean(d.apaisado)
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: apaisado ? 'landscape' : 'portrait',
    compress: true,
  })

  const anchoHoja = apaisado ? 297 : 210
  const altoHoja = apaisado ? 210 : 297
  const margen = apaisado ? 15 : 22
  const bordes: Bordes = {
    izq: margen,
    der: anchoHoja - margen,
    pie: altoHoja - (apaisado ? 10 : 18),
  }
  const arriba = apaisado ? 15 : 22
  const abajo = bordes.pie - 10
  const util = bordes.der - bordes.izq

  let y = membrete(doc, logo, {
    empresa: d.empresa,
    datos: [
      ['Período', `${fechaCorta(d.desde)} al ${fechaCorta(d.hasta)}`],
      ['Dimensión', d.agrupacionLabel],
      ['Emitido', fechaLarga(d.momento)],
    ],
    bordes,
    desde: arriba,
  })

  y = tituloDocumento(doc, y, d.titulo, ROTULO, bordes)

  if (d.resumenPares.length > 0) {
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(TINTA)
    const texto = d.resumenPares.map(([k, v]) => `${k}: ${v}`).join('   ·   ')
    const lineas = doc.splitTextToSize(texto, util) as string[]
    doc.text(lineas, bordes.izq, y, { lineHeightFactor: 1.4 })
    y += lineas.length * 4.2 + 2
  }

  if (d.criterio) {
    doc.setFont('helvetica', 'italic').setFontSize(7.5).setTextColor(GRIS)
    const lineas = doc.splitTextToSize(d.criterio, util) as string[]
    doc.text(lineas, bordes.izq, y, { lineHeightFactor: 1.35 })
    y += lineas.length * 3.6 + 3
  }

  if (d.hallazgos && d.hallazgos.length > 0) {
    const itemsHall = d.hallazgos.slice(0, 6)
    const lineasHall: Array<{ titulo: string; detalle: string; sev: 'alta' | 'media' | 'info'; lTit: string[]; lDet: string[] }> = []
    let altoHall = 9
    for (const h of itemsHall) {
      doc.setFont('helvetica', 'bold').setFontSize(7.8)
      const lTit = doc.splitTextToSize(`• ${h.titulo}`, util - 8) as string[]
      doc.setFont('helvetica', 'normal').setFontSize(7.3)
      const lDet = doc.splitTextToSize(h.detalle, util - 11) as string[]
      lineasHall.push({ titulo: h.titulo, detalle: h.detalle, sev: h.severidad, lTit, lDet })
      altoHall += lTit.length * 3.6 + lDet.length * 3.4 + 2.2
    }
    if (y + altoHall > abajo) {
      doc.addPage()
      y = arriba
    }
    doc.setFillColor(FILA_ALTERNA)
    doc.roundedRect(bordes.izq, y, util, altoHall, 2, 2, 'F')
    doc.setDrawColor('#d8d0c8').setLineWidth(0.25)
    doc.roundedRect(bordes.izq, y, util, altoHall, 2, 2, 'S')
    doc.setFillColor(MARCA)
    doc.rect(bordes.izq, y + 1.5, 1.4, altoHall - 3, 'F')

    let hy = y + 5
    doc.setFont('helvetica', 'bold').setFontSize(8.2).setTextColor(MARCA)
    doc.text('HALLAZGOS CLAVE PARA REVISIÓN HUMANA', bordes.izq + 4.5, hy)
    hy += 4.5
    for (const item of lineasHall) {
      doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(item.sev === 'alta' ? '#b91c1c' : TINTA)
      doc.text(item.lTit, bordes.izq + 4.5, hy, { lineHeightFactor: 1.3 })
      hy += item.lTit.length * 3.6
      doc.setFont('helvetica', 'normal').setFontSize(7.3).setTextColor(GRIS)
      doc.text(item.lDet, bordes.izq + 7.5, hy, { lineHeightFactor: 1.28 })
      hy += item.lDet.length * 3.4 + 2.2
    }
    y += altoHall + 4
  }

  if (d.formato === 'fichas' && d.fichas && d.fichas.length > 0) {
    const partirTextoSeguro = (texto: string, maxAncho: number, talla: number, estilo: 'bold' | 'normal') => {
      doc.setFont('helvetica', estilo).setFontSize(talla)
      const lineasRaw = doc.splitTextToSize(texto || '—', Math.max(10, maxAncho)) as string[]
      const out: string[] = []
      for (const ln of lineasRaw) {
        if (doc.getTextWidth(ln) <= maxAncho + 0.5) {
          out.push(ln)
          continue
        }
        let actual = ''
        for (const ch of ln) {
          if (doc.getTextWidth(actual + ch) > maxAncho && actual.length > 0) {
            out.push(actual)
            actual = ch
          } else {
            actual += ch
          }
        }
        if (actual) out.push(actual)
      }
      return out.length > 0 ? out : ['—']
    }

    let cursorY = y + 2
    const colsFicha = apaisado ? 2 : 1
    const gap = 4
    const cardW = (util - gap * (colsFicha - 1)) / colsFicha
    let colIdx = 0
    let filaMaxY = cursorY

    const alturaLinea = (tallaPt: number, factor = 1.32) => tallaPt * 0.352778 * factor

    for (const f of d.fichas) {
      const innerW = cardW - 8
      const badgeTxt = (f.etiqueta || 'Sistema').toUpperCase()
      doc.setFont('helvetica', 'bold').setFontSize(6.8)
      const badgeMaxW = Math.min(innerW * 0.44, doc.getTextWidth(badgeTxt) + 4)
      const encInline = doc.getTextWidth(badgeTxt) + 6 <= innerW * 0.48
      const lEnc = partirTextoSeguro(
        f.encabezado || '—',
        encInline ? Math.max(24, innerW - badgeMaxW - 3) : innerW,
        8.6,
        'bold',
      )
      const lBadge = partirTextoSeguro(badgeTxt, encInline ? badgeMaxW : innerW, 6.6, 'bold')
      const lCuerpo = partirTextoSeguro(f.cuerpo || '—', innerW, 8, 'normal')
      const lDet = f.detalle ? partirTextoSeguro(f.detalle, innerW - 3, 7.3, 'bold') : []
      const lMeta = f.meta ? partirTextoSeguro(f.meta, innerW, 6.8, 'normal') : []

      const hEnc = lEnc.length * alturaLinea(8.6)
      const hBadge = lBadge.length * alturaLinea(6.6)
      const hCab = encInline ? Math.max(hEnc, hBadge) : hEnc + hBadge + 1.5
      const hCuerpo = lCuerpo.length * alturaLinea(8)
      const hDet = lDet.length ? lDet.length * alturaLinea(7.3) + 3.4 : 0
      const hMeta = lMeta.length ? lMeta.length * alturaLinea(6.8) + 2.2 : 0

      const cardH = 5.5 + hCab + 2.4 + hCuerpo + hDet + hMeta + 3.5

      if (cursorY + cardH > abajo) {
        if (colIdx > 0) {
          colIdx = 0
        }
        doc.addPage()
        cursorY = arriba
        filaMaxY = cursorY
      }

      const x = bordes.izq + colIdx * (cardW + gap)

      // Tarjeta con acento lateral Tierra
      doc.setFillColor(FILA_ALTERNA)
      doc.roundedRect(x, cursorY, cardW, cardH, 2, 2, 'F')
      doc.setDrawColor('#d8d0c8').setLineWidth(0.25)
      doc.roundedRect(x, cursorY, cardW, cardH, 2, 2, 'S')
      doc.setFillColor(MARCA)
      doc.rect(x, cursorY + 2, 1.4, cardH - 4, 'F')

      let ty = cursorY + 5
      doc.setFont('helvetica', 'bold').setFontSize(8.6).setTextColor(TINTA)
      doc.text(lEnc, x + 4.5, ty, { lineHeightFactor: 1.32 })

      if (encInline) {
        doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor(ROTULO)
        doc.text(lBadge, x + cardW - 3.5, ty, { align: 'right', lineHeightFactor: 1.25 })
      } else {
        doc.setFont('helvetica', 'bold').setFontSize(6.6).setTextColor(ROTULO)
        doc.text(lBadge, x + 4.5, ty + hEnc + 0.8, { lineHeightFactor: 1.25 })
      }

      ty += hCab + 1.2
      doc.setDrawColor('#e5ddd5').setLineWidth(0.2)
      doc.line(x + 4.5, ty, x + cardW - 3.5, ty)
      ty += 2.2

      doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(TINTA)
      doc.text(lCuerpo, x + 4.5, ty, { lineHeightFactor: 1.32 })
      ty += hCuerpo

      if (lDet.length) {
        ty += 1.4
        const cajaDetH = lDet.length * alturaLinea(7.3) + 2.2
        doc.setFillColor('#ffffff')
        doc.roundedRect(x + 4.5, ty - 2.6, innerW, cajaDetH, 1.2, 1.2, 'F')
        doc.setFont('helvetica', 'bold').setFontSize(7.3).setTextColor(MARCA)
        doc.text(lDet, x + 6, ty + 0.4, { lineHeightFactor: 1.32 })
        ty += cajaDetH + 0.4
      }

      if (lMeta.length) {
        ty += 1.6
        doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(GRIS)
        doc.text(lMeta, x + 4.5, ty, { lineHeightFactor: 1.28 })
      }

      filaMaxY = Math.max(filaMaxY, cursorY + cardH)
      colIdx++
      if (colIdx >= colsFicha) {
        colIdx = 0
        cursorY = filaMaxY + 3.5
      }
    }

    pieDePagina(
      doc,
      `Auditoría del sistema · ${d.titulo} · ${d.emitidoPor} · ${fechaLarga(d.momento)}`,
      bordes,
    )
    doc.setProperties({ title: d.titulo })
    return {
      blob: doc.output('blob'),
      nombre: d.nombreArchivo,
    }
  }

  // Tabla con anchos proporcionales y partición estricta para evitar desbordes horizontales o solapes
  const cols = d.columnas.length > 0 ? d.columnas : [{ titulo: 'Elemento', ancho: 1 }]
  const peso = cols.reduce((acc, c) => acc + c.ancho, 0) || 1
  const anchos = cols.map((c) => (c.ancho / peso) * util)
  const tallaBase = cols.length > 8 ? 6.8 : 7.4
  let fila = y

  const partirCelda = (texto: string, maxAncho: number, base: number, estilo: 'bold' | 'normal'): Celda => {
    const baseCell = encajar(doc, texto, maxAncho, base, estilo)
    doc.setFont('helvetica', estilo).setFontSize(baseCell.talla)
    const finales: string[] = []
    for (const ln of baseCell.lineas) {
      if (doc.getTextWidth(ln) <= maxAncho + 0.3) {
        finales.push(ln)
        continue
      }
      let seg = ''
      for (const ch of ln) {
        if (doc.getTextWidth(seg + ch) > maxAncho && seg.length > 0) {
          finales.push(seg)
          seg = ch
        } else {
          seg += ch
        }
      }
      if (seg) finales.push(seg)
    }
    return {
      talla: baseCell.talla,
      lineas: finales.length > 0 ? finales : ['—'],
    }
  }

  const medir = (textos: string[], base: number, estilo: 'bold' | 'normal'): Celda[] =>
    cols.map((_, j) => partirCelda(textos[j] ?? '—', Math.max(6, anchos[j] - 3), base, estilo))

  const altoDe = (celdas: Celda[]) => {
    const maxLineas = Math.max(1, ...celdas.map((c) => c.lineas.length))
    const maxTalla = Math.max(...celdas.map((c) => c.talla))
    const hLinea = maxTalla * 0.352778 * 1.35
    return Math.max(6.8, maxLineas * hLinea + 2.8)
  }

  const pintar = (celdas: Celda[], alto: number, estilo: 'bold' | 'normal', esCabecera = false) => {
    let x = bordes.izq
    cols.forEach((c, j) => {
      doc.setFont('helvetica', estilo).setFontSize(celdas[j].talla)
      const textoX = c.alDerecha ? x + anchos[j] - 1.5 : x + 1.5
      doc.text(celdas[j].lineas, textoX, fila + 4.1, {
        align: c.alDerecha ? 'right' : 'left',
        lineHeightFactor: 1.32,
      })
      if (!esCabecera && j < cols.length - 1) {
        doc.setDrawColor('#ede7e1').setLineWidth(0.15)
        doc.line(x + anchos[j], fila, x + anchos[j], fila + alto)
      }
      x += anchos[j]
    })
    if (!esCabecera) {
      doc.setDrawColor('#e5ddd5').setLineWidth(0.2)
      doc.line(bordes.izq, fila + alto, bordes.der, fila + alto)
    }
    fila += alto
  }

  const cabecera = () => {
    const celdas = medir(
      cols.map((c) => c.titulo.toUpperCase()),
      Math.min(7, tallaBase),
      'bold',
    )
    const alto = altoDe(celdas)
    doc.setFillColor(MARCA)
    doc.rect(bordes.izq, fila, util, alto, 'F')
    doc.setTextColor('#FFFFFF')
    pintar(celdas, alto, 'bold', true)
  }

  cabecera()

  d.filas.forEach((textos, i) => {
    const celdas = medir(textos, tallaBase, 'normal')
    const alto = altoDe(celdas)
    if (fila + alto > abajo) {
      doc.addPage()
      fila = arriba
      cabecera()
    }
    if (i % 2 === 1) {
      doc.setFillColor(FILA_ALTERNA)
      doc.rect(bordes.izq, fila, util, alto, 'F')
    }
    doc.setTextColor(TINTA)
    pintar(celdas, alto, 'normal')
  })

  if (d.totales && d.filas.length > 0) {
    const celdas = medir(d.totales, tallaBase, 'bold')
    const alto = altoDe(celdas)
    if (fila + alto > abajo) {
      doc.addPage()
      fila = arriba
    }
    doc.setFillColor(FILA_ALTERNA)
    doc.rect(bordes.izq, fila, util, alto, 'F')
    doc.setTextColor(TINTA)
    pintar(celdas, alto, 'bold')
  }

  pieDePagina(
    doc,
    `Auditoría del sistema · ${d.titulo} · ${d.emitidoPor} · ${fechaLarga(d.momento)}`,
    bordes,
  )
  doc.setProperties({ title: d.titulo })

  return {
    blob: doc.output('blob'),
    nombre: d.nombreArchivo,
  }
}
