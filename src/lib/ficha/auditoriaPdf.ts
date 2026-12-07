import { logoComoImagen } from '@/lib/ficha/logo'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import {
  etiquetaValor,
  fechaCorta,
  fechaLarga,
  lineaEmpresa,
  membrete,
  pieDePagina,
  seccion,
  tabla,
  tituloDocumento,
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
        u.modulosTop[0]?.modulo ?? 'Solo lectura',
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
