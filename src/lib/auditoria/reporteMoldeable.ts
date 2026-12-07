import {
  TONO,
  VERBOS,
  nombreDeTabla,
  type Movimiento,
  type Operacion,
} from '@/lib/api/auditoria'
import {
  claveLapso,
  etiquetaMotivoFin,
  fmtDuracionCorta,
  interpretarMovimientoHumano,
  parsearDispositivo,
  resumirAntesDespuesInline,
  type SesionConEventos,
} from '@/lib/api/auditoriaAnalitica'
import { fechaHora } from '@/lib/formato'

export type ModoAgrupacionAuditoria =
  | 'usuario'
  | 'sesion'
  | 'modulo'
  | 'operacion'
  | 'hora'
  | 'dia'
  | 'semana'
  | 'mes'
  | 'detallado'

export type OrdenReporteAuditoria = 'acciones' | 'sesiones' | 'tiempo' | 'fecha'

export interface DefinicionColumnaAuditoria {
  clave: string
  etiqueta: string
  descripcion: string
  anchoPdf: number
  anchoExcel: number
  alineacion: 'left' | 'right'
  formato: 'texto' | 'numero' | 'duracion'
}

export const CAMPOS_REPORTE_AUDITORIA: DefinicionColumnaAuditoria[] = [
  {
    clave: 'grupo',
    etiqueta: 'Agrupación',
    descripcion: 'Elemento principal según la dimensión elegida',
    anchoPdf: 26,
    anchoExcel: 28,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'usuario_label',
    etiqueta: 'Usuario',
    descripcion: 'Nombre y usuario de la persona responsable',
    anchoPdf: 24,
    anchoExcel: 26,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'sesiones',
    etiqueta: 'Sesiones',
    descripcion: 'Cantidad de sesiones abiertas en el lapso',
    anchoPdf: 12,
    anchoExcel: 11,
    alineacion: 'right',
    formato: 'numero',
  },
  {
    clave: 'duracion_seg',
    etiqueta: 'Tiempo',
    descripcion: 'Duración acumulada de conexión',
    anchoPdf: 15,
    anchoExcel: 18,
    alineacion: 'right',
    formato: 'duracion',
  },
  {
    clave: 'accesos',
    etiqueta: 'Entradas',
    descripcion: 'Inicios de sesión registrados (ACCESO)',
    anchoPdf: 11,
    anchoExcel: 10,
    alineacion: 'right',
    formato: 'numero',
  },
  {
    clave: 'desconexiones',
    etiqueta: 'Salidas',
    descripcion: 'Desconexiones registradas (DESCONEXION)',
    anchoPdf: 11,
    anchoExcel: 10,
    alineacion: 'right',
    formato: 'numero',
  },
  {
    clave: 'inserts',
    etiqueta: 'Altas',
    descripcion: 'Creaciones de registros (INSERT)',
    anchoPdf: 9,
    anchoExcel: 10,
    alineacion: 'right',
    formato: 'numero',
  },
  {
    clave: 'updates',
    etiqueta: 'Ediciones',
    descripcion: 'Modificaciones de registros (UPDATE)',
    anchoPdf: 12,
    anchoExcel: 11,
    alineacion: 'right',
    formato: 'numero',
  },
  {
    clave: 'deletes',
    etiqueta: 'Bajas',
    descripcion: 'Eliminaciones de registros (DELETE)',
    anchoPdf: 9,
    anchoExcel: 10,
    alineacion: 'right',
    formato: 'numero',
  },
  {
    clave: 'acciones',
    etiqueta: 'Cambios',
    descripcion: 'Total de acciones registradas en los módulos',
    anchoPdf: 12,
    anchoExcel: 11,
    alineacion: 'right',
    formato: 'numero',
  },
  {
    clave: 'modulo',
    etiqueta: 'Módulo',
    descripcion: 'Módulo funcional afectado o principal',
    anchoPdf: 18,
    anchoExcel: 20,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'tabla_label',
    etiqueta: 'Entidad / Tabla',
    descripcion: 'Tabla o documento donde ocurrió la acción',
    anchoPdf: 18,
    anchoExcel: 22,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'operacion_label',
    etiqueta: 'Operación',
    descripcion: 'Tipo de evento en lenguaje legible',
    anchoPdf: 15,
    anchoExcel: 18,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'fecha_inicio',
    etiqueta: 'Entrada / Fecha',
    descripcion: 'Fecha y hora de entrada o del evento',
    anchoPdf: 17,
    anchoExcel: 20,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'fecha_fin',
    etiqueta: 'Salida / Estado',
    descripcion: 'Hora de salida, estado en línea o cierre',
    anchoPdf: 17,
    anchoExcel: 20,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'dispositivo_ip',
    etiqueta: 'Equipo / IP',
    descripcion: 'Navegador, sistema e IP de origen',
    anchoPdf: 20,
    anchoExcel: 24,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'interpretacion',
    etiqueta: 'Qué ocurrió',
    descripcion: 'Explicación humana de lo ocurrido',
    anchoPdf: 32,
    anchoExcel: 44,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'detalle_cambios',
    etiqueta: 'Antes → Después / Datos',
    descripcion: 'Valores previos y posteriores del cambio o contenido guardado',
    anchoPdf: 36,
    anchoExcel: 50,
    alineacion: 'left',
    formato: 'texto',
  },
  {
    clave: 'motivo',
    etiqueta: 'Motivo / Nota',
    descripcion: 'Justificación registrada en el movimiento',
    anchoPdf: 20,
    anchoExcel: 26,
    alineacion: 'left',
    formato: 'texto',
  },
]

export const CAMPOS_POR_DEFECTO_AUDITORIA: Record<ModoAgrupacionAuditoria, string[]> = {
  usuario: [
    'grupo',
    'sesiones',
    'duracion_seg',
    'acciones',
    'modulo',
    'interpretacion',
    'detalle_cambios',
  ],
  sesion: [
    'usuario_label',
    'fecha_inicio',
    'fecha_fin',
    'duracion_seg',
    'acciones',
    'modulo',
    'interpretacion',
    'dispositivo_ip',
  ],
  modulo: ['grupo', 'inserts', 'updates', 'deletes', 'acciones', 'usuario_label', 'interpretacion'],
  operacion: ['grupo', 'acciones', 'modulo', 'usuario_label', 'interpretacion'],
  hora: ['grupo', 'sesiones', 'duracion_seg', 'acciones', 'usuario_label', 'modulo', 'interpretacion'],
  dia: ['grupo', 'sesiones', 'duracion_seg', 'acciones', 'usuario_label', 'modulo', 'interpretacion'],
  semana: ['grupo', 'sesiones', 'duracion_seg', 'acciones', 'usuario_label', 'modulo', 'interpretacion'],
  mes: ['grupo', 'sesiones', 'duracion_seg', 'acciones', 'usuario_label', 'modulo', 'interpretacion'],
  detallado: [
    'fecha_inicio',
    'usuario_label',
    'operacion_label',
    'modulo',
    'tabla_label',
    'interpretacion',
    'detalle_cambios',
  ],
}

export function esColumnaAplicableModoAuditoria(
  clave: string,
  modo: ModoAgrupacionAuditoria,
): boolean {
  if (modo === 'detallado') {
    return [
      'fecha_inicio',
      'usuario_label',
      'operacion_label',
      'modulo',
      'tabla_label',
      'interpretacion',
      'detalle_cambios',
      'motivo',
      'dispositivo_ip',
    ].includes(clave)
  }
  if (modo === 'sesion') {
    return [
      'usuario_label',
      'fecha_inicio',
      'fecha_fin',
      'duracion_seg',
      'acciones',
      'inserts',
      'updates',
      'deletes',
      'modulo',
      'dispositivo_ip',
      'motivo',
    ].includes(clave)
  }
  if (modo === 'modulo' || modo === 'operacion') {
    return [
      'grupo',
      'inserts',
      'updates',
      'deletes',
      'acciones',
      'accesos',
      'desconexiones',
      'modulo',
      'usuario_label',
      'interpretacion',
      'detalle_cambios',
    ].includes(clave)
  }
  if (modo === 'usuario') {
    return [
      'grupo',
      'sesiones',
      'duracion_seg',
      'accesos',
      'desconexiones',
      'inserts',
      'updates',
      'deletes',
      'acciones',
      'modulo',
      'fecha_inicio',
    ].includes(clave)
  }
  // hora | dia | semana | mes
  return [
    'grupo',
    'sesiones',
    'duracion_seg',
    'accesos',
    'desconexiones',
    'inserts',
    'updates',
    'deletes',
    'acciones',
  ].includes(clave)
}

export interface FilaReporteAuditoria {
  id: string
  ordenFecha: number
  grupo: string
  usuario_label: string
  sesiones: number
  duracion_seg: number
  accesos: number
  desconexiones: number
  inserts: number
  updates: number
  deletes: number
  acciones: number
  modulo: string
  tabla_label: string
  operacion_label: string
  fecha_inicio: string
  fecha_fin: string
  dispositivo_ip: string
  interpretacion: string
  detalle_cambios: string
  motivo: string
}

export interface ResumenReporteAuditoria {
  totalFilas: number
  totalSesiones: number
  totalDuracionSeg: number
  totalAccesos: number
  totalDesconexiones: number
  totalInserts: number
  totalUpdates: number
  totalDeletes: number
  totalAcciones: number
}

export interface FiltrosReporteDinamico {
  incluirSistema: boolean
  usuariosSel: string[]
  modulosSel: string[]
  operacionesSel: Operacion[]
  tablasSel: string[]
  estadosSesionSel: string[]
}

const NINGUNO = '__ninguno__'

function coincideLista(lista: string[], valor: string): boolean {
  if (lista.length === 0) return true
  if (lista.includes(NINGUNO) && lista.length === 1) return false
  return lista.includes(valor)
}

export function filtrarDatosAuditoria(
  movimientos: Movimiento[],
  sesiones: SesionConEventos[],
  filtros: FiltrosReporteDinamico,
): {
  movimientos: Movimiento[]
  sesiones: SesionConEventos[]
} {
  const movFiltrados = movimientos.filter((m) => {
    if (!filtros.incluirSistema && !m.usuario_id) return false
    const uid = m.usuario_id ?? '__sistema__'
    if (!coincideLista(filtros.usuariosSel, uid)) return false
    const mod = m.modulo ?? nombreDeTabla(m.tabla)
    if (!coincideLista(filtros.modulosSel, mod)) return false
    if (!coincideLista(filtros.operacionesSel, m.operacion)) return false
    if (!coincideLista(filtros.tablasSel, m.tabla)) return false
    return true
  })

  const sesFiltradas = sesiones
    .filter((s) => {
      if (!filtros.incluirSistema && s.usuario_id === '__sistema__') return false
      if (!coincideLista(filtros.usuariosSel, s.usuario_id)) return false
      if (!coincideLista(filtros.estadosSesionSel, s.estado)) return false
      if (filtros.modulosSel.length > 0) {
        const tieneMod = s.modulos.some((mod) => coincideLista(filtros.modulosSel, mod))
        if (!tieneMod && !(s.modulos.length === 0 && filtros.modulosSel.includes('USUARIOS'))) {
          return false
        }
      }
      return true
    })

  return { movimientos: movFiltrados, sesiones: sesFiltradas }
}

const ms = (iso: string): number => {
  const t = new Date(iso).getTime()
  return Number.isNaN(t) ? 0 : t
}

function topLista(mapa: Map<string, number>, limite = 3): string {
  const top = [...mapa.entries()].sort((a, b) => b[1] - a[1]).slice(0, limite)
  if (top.length === 0) return '—'
  return top.map(([k, n]) => `${k} (${n})`).join(', ')
}

function resumirHechos(eventos: Movimiento[], limite = 2): string {
  const trabajo = eventos.filter((e) => e.tabla !== 'acceso' && e.operacion !== 'DESCONEXION')
  const fuente = trabajo.length > 0 ? trabajo : eventos
  if (fuente.length === 0) return ''
  const vistos = new Set<string>()
  const frases: string[] = []
  for (const ev of fuente) {
    const f = interpretarMovimientoHumano(ev, undefined).frasePrincipal.replace(/\.$/, '')
    if (!vistos.has(f)) {
      vistos.add(f)
      frases.push(f)
    }
    if (frases.length >= limite) break
  }
  return frases.join(' · ')
}

export function procesarFilasReporteAuditoria(
  movimientos: Movimiento[],
  sesiones: SesionConEventos[],
  modo: ModoAgrupacionAuditoria,
  ordenarPor: OrdenReporteAuditoria,
): {
  filas: FilaReporteAuditoria[]
  resumen: ResumenReporteAuditoria
} {
  const filas: FilaReporteAuditoria[] = []

  if (modo === 'detallado') {
    for (const m of movimientos) {
      const interp = interpretarMovimientoHumano(m, undefined)
      const diff = resumirAntesDespuesInline(m, 5)
      const mod = m.modulo ?? nombreDeTabla(m.tabla)
      const autor = m.nombre?.trim() ? `${m.nombre} (@${m.usuario})` : m.usuario || 'SISTEMA'
      const disp = parsearDispositivo(
        (m.despues?.dispositivo as string | undefined) ??
          (m.tabla === 'acceso' ? m.etiqueta : null),
      )
      const esTrabajo = m.tabla !== 'acceso' && m.operacion !== 'DESCONEXION'
      const detalle = diff.textoCompacto || interp.subtitulo || nombreDeTabla(m.tabla)
      filas.push({
        id: String(m.id),
        ordenFecha: ms(m.ocurrido_en),
        grupo: interp.titulo,
        usuario_label: autor,
        sesiones: m.sesion_id ? 1 : 0,
        duracion_seg: Number(m.despues?.duracion_seg ?? 0) || 0,
        accesos: m.operacion === 'ACCESO' && m.tabla === 'acceso' ? 1 : 0,
        desconexiones: m.operacion === 'DESCONEXION' ? 1 : 0,
        inserts: m.operacion === 'INSERT' ? 1 : 0,
        updates: m.operacion === 'UPDATE' ? 1 : 0,
        deletes: m.operacion === 'DELETE' ? 1 : 0,
        acciones: esTrabajo ? 1 : 0,
        modulo: mod,
        tabla_label: nombreDeTabla(m.tabla),
        operacion_label: VERBOS[m.operacion] ?? m.operacion,
        fecha_inicio: fechaHora(m.ocurrido_en),
        fecha_fin: TONO[m.operacion],
        dispositivo_ip: [disp ?? '', m.ip ?? ''].filter(Boolean).join(' · ') || '—',
        interpretacion: m.etiqueta ? `${interp.frasePrincipal} (${m.etiqueta})` : interp.frasePrincipal,
        detalle_cambios: detalle,
        motivo: m.motivo ?? '—',
      })
    }
  } else if (modo === 'sesion') {
    for (const s of sesiones) {
      let inserts = 0
      let updates = 0
      let deletes = 0
      const tablasCount = new Map<string, number>()
      for (const ev of s.eventos) {
        if (ev.operacion === 'INSERT') inserts++
        else if (ev.operacion === 'UPDATE') updates++
        else if (ev.operacion === 'DELETE') deletes++
        if (ev.tabla !== 'acceso' && ev.operacion !== 'DESCONEXION') {
          const tb = nombreDeTabla(ev.tabla)
          tablasCount.set(tb, (tablasCount.get(tb) ?? 0) + 1)
        }
      }
      const autor = s.nombre?.trim() ? `${s.nombre} (@${s.usuario})` : s.usuario
      const hechos = resumirHechos(s.eventos, 2)
      const entidades = topLista(tablasCount, 3)
      const modTxt = s.modulos.join(', ') || 'Solo navegación / consulta'
      const interpretacion =
        hechos && s.acciones_count > 0
          ? `${s.resumenActividad}. ${hechos}.`
          : s.resumenActividad
      const detalleCambios =
        s.acciones_count > 0
          ? `${inserts} altas · ${updates} ediciones · ${deletes} bajas · Entidades: ${entidades}`
          : 'Sin escrituras en tablas durante esta sesión'
      filas.push({
        id: s.id,
        ordenFecha: ms(s.inicio_en),
        grupo: `${autor} · ${fechaHora(s.inicio_en)}`,
        usuario_label: autor,
        sesiones: 1,
        duracion_seg: s.duracion_segundos,
        accesos: 1,
        desconexiones: s.estado === 'en_linea' ? 0 : 1,
        inserts,
        updates,
        deletes,
        acciones: s.acciones_count,
        modulo: modTxt,
        tabla_label: entidades,
        operacion_label:
          s.estado === 'en_linea'
            ? 'En línea'
            : s.estado === 'inferida'
              ? 'Por actividad'
              : etiquetaMotivoFin(s.motivo_fin),
        fecha_inicio: fechaHora(s.inicio_en),
        fecha_fin:
          s.estado === 'en_linea'
            ? `En línea (${fechaHora(s.ultimo_latido)})`
            : `${fechaHora(s.fin_en ?? s.ultimo_latido)} · ${
                s.estado === 'inferida' ? 'Inferida' : etiquetaMotivoFin(s.motivo_fin)
              }`,
        dispositivo_ip: [s.dispositivo ?? '', s.ip ? `IP ${s.ip}` : '']
          .filter(Boolean)
          .join(' · ') || '—',
        interpretacion,
        detalle_cambios: detalleCambios,
        motivo: s.motivo_fin ? etiquetaMotivoFin(s.motivo_fin) : '—',
      })
    }
  } else if (modo === 'usuario') {
    const mapa = new Map<
      string,
      {
        label: string
        sesiones: number
        duracion: number
        accesos: number
        desconexiones: number
        inserts: number
        updates: number
        deletes: number
        acciones: number
        modCounts: Map<string, number>
        tabCounts: Map<string, number>
        eventos: Movimiento[]
        ultimoDisp: string
        ultimo: number
        ultimoIso: string
      }
    >()

    const asegurar = (uid: string, nombre: string | null, usuario: string) => {
      let cur = mapa.get(uid)
      if (!cur) {
        const label =
          uid === '__sistema__'
            ? 'Sistema automático'
            : nombre?.trim()
              ? `${nombre} (@${usuario})`
              : usuario
        cur = {
          label,
          sesiones: 0,
          duracion: 0,
          accesos: 0,
          desconexiones: 0,
          inserts: 0,
          updates: 0,
          deletes: 0,
          acciones: 0,
          modCounts: new Map(),
          tabCounts: new Map(),
          eventos: [],
          ultimoDisp: '',
          ultimo: 0,
          ultimoIso: '',
        }
        mapa.set(uid, cur)
      }
      return cur
    }

    for (const s of sesiones) {
      const u = asegurar(s.usuario_id, s.nombre, s.usuario)
      u.sesiones++
      u.duracion += s.duracion_segundos
      const t = ms(s.inicio_en)
      if (t > u.ultimo) {
        u.ultimo = t
        u.ultimoIso = s.inicio_en
        u.ultimoDisp = [s.dispositivo ?? '', s.ip ? `IP ${s.ip}` : ''].filter(Boolean).join(' · ')
      }
    }

    for (const m of movimientos) {
      const uid = m.usuario_id ?? '__sistema__'
      const u = asegurar(uid, m.nombre, m.usuario)
      u.eventos.push(m)
      const t = ms(m.ocurrido_en)
      if (t > u.ultimo) {
        u.ultimo = t
        u.ultimoIso = m.ocurrido_en
        const disp = parsearDispositivo(
          (m.despues?.dispositivo as string | undefined) ?? (m.tabla === 'acceso' ? m.etiqueta : null),
        )
        const dTxt = [disp ?? '', m.ip ? `IP ${m.ip}` : ''].filter(Boolean).join(' · ')
        if (dTxt) u.ultimoDisp = dTxt
      }
      if (m.operacion === 'ACCESO' && m.tabla === 'acceso') u.accesos++
      else if (m.operacion === 'DESCONEXION') u.desconexiones++
      else {
        u.acciones++
        if (m.operacion === 'INSERT') u.inserts++
        else if (m.operacion === 'UPDATE') u.updates++
        else if (m.operacion === 'DELETE') u.deletes++
        const mod = m.modulo ?? nombreDeTabla(m.tabla)
        u.modCounts.set(mod, (u.modCounts.get(mod) ?? 0) + 1)
        const tb = nombreDeTabla(m.tabla)
        u.tabCounts.set(tb, (u.tabCounts.get(tb) ?? 0) + 1)
      }
    }

    for (const [uid, u] of mapa.entries()) {
      const modsTxt = topLista(u.modCounts, 3)
      const tabsTxt = topLista(u.tabCounts, 3)
      const ordenados = [...u.eventos].sort((a, b) => ms(b.ocurrido_en) - ms(a.ocurrido_en))
      const recientes = resumirHechos(ordenados, 2)
      const interpretacion =
        u.acciones > 0
          ? `Operó en ${modsTxt} sobre ${tabsTxt}.${recientes ? ` Reciente: ${recientes}.` : ''}`
          : u.accesos > 0
            ? `Ingresó al sistema ${u.accesos} ${u.accesos === 1 ? 'vez' : 'veces'} (${fmtDuracionCorta(u.duracion)}) sin escrituras en módulos.`
            : `${u.sesiones} sesiones (${fmtDuracionCorta(u.duracion)})`

      filas.push({
        id: uid,
        ordenFecha: u.ultimo,
        grupo: u.label,
        usuario_label: u.label,
        sesiones: u.sesiones,
        duracion_seg: u.duracion,
        accesos: u.accesos,
        desconexiones: u.desconexiones,
        inserts: u.inserts,
        updates: u.updates,
        deletes: u.deletes,
        acciones: u.acciones,
        modulo: modsTxt,
        tabla_label: tabsTxt,
        operacion_label: 'Resumen usuario',
        fecha_inicio: u.ultimoIso ? fechaHora(u.ultimoIso) : '—',
        fecha_fin: '—',
        dispositivo_ip: u.ultimoDisp || '—',
        interpretacion,
        detalle_cambios:
          u.acciones > 0
            ? `${u.inserts} altas · ${u.updates} ediciones · ${u.deletes} bajas · Tablas: ${tabsTxt}`
            : `${u.accesos} entradas · ${u.desconexiones} salidas · Sin modificaciones`,
        motivo: '—',
      })
    }
  } else if (modo === 'modulo' || modo === 'operacion') {
    const mapa = new Map<
      string,
      {
        etiqueta: string
        accesos: number
        desconexiones: number
        inserts: number
        updates: number
        deletes: number
        acciones: number
        usuarios: Map<string, number>
        tablas: Map<string, number>
        modulos: Map<string, number>
        eventos: Movimiento[]
        ultimo: number
        ultimoIso: string
      }
    >()

    for (const m of movimientos) {
      const clave =
        modo === 'modulo'
          ? (m.modulo ?? nombreDeTabla(m.tabla))
          : m.operacion
      const etiqueta =
        modo === 'modulo'
          ? clave
          : (VERBOS[m.operacion] ?? m.operacion)

      let cur = mapa.get(clave)
      if (!cur) {
        cur = {
          etiqueta,
          accesos: 0,
          desconexiones: 0,
          inserts: 0,
          updates: 0,
          deletes: 0,
          acciones: 0,
          usuarios: new Map(),
          tablas: new Map(),
          modulos: new Map(),
          eventos: [],
          ultimo: 0,
          ultimoIso: '',
        }
        mapa.set(clave, cur)
      }
      cur.eventos.push(m)
      const t = ms(m.ocurrido_en)
      if (t > cur.ultimo) {
        cur.ultimo = t
        cur.ultimoIso = m.ocurrido_en
      }
      const persona = m.nombre?.trim() || m.usuario || 'SISTEMA'
      cur.usuarios.set(persona, (cur.usuarios.get(persona) ?? 0) + 1)
      const mod = m.modulo ?? nombreDeTabla(m.tabla)
      cur.modulos.set(mod, (cur.modulos.get(mod) ?? 0) + 1)
      const tb = nombreDeTabla(m.tabla)
      cur.tablas.set(tb, (cur.tablas.get(tb) ?? 0) + 1)
      if (m.operacion === 'ACCESO' && m.tabla === 'acceso') cur.accesos++
      else if (m.operacion === 'DESCONEXION') cur.desconexiones++
      else {
        cur.acciones++
        if (m.operacion === 'INSERT') cur.inserts++
        else if (m.operacion === 'UPDATE') cur.updates++
        else if (m.operacion === 'DELETE') cur.deletes++
      }
    }

    for (const [k, v] of mapa.entries()) {
      const totalOp = modo === 'operacion' ? v.acciones + v.accesos + v.desconexiones : v.acciones
      const topUsrs = topLista(v.usuarios, 3)
      const topTabs = topLista(v.tablas, 3)
      const topMods = topLista(v.modulos, 3)
      const ordenados = [...v.eventos].sort((a, b) => ms(b.ocurrido_en) - ms(a.ocurrido_en))
      const recientes = resumirHechos(ordenados, 2)
      const interpretacion =
        modo === 'modulo'
          ? `${v.usuarios.size} ${v.usuarios.size === 1 ? 'persona' : 'personas'} (${topUsrs}) sobre ${topTabs}.${recientes ? ` Reciente: ${recientes}.` : ''}`
          : `${totalOp} eventos en ${topMods} por ${topUsrs}.${recientes ? ` Ej.: ${recientes}.` : ''}`

      filas.push({
        id: k,
        ordenFecha: v.ultimo,
        grupo: v.etiqueta,
        usuario_label: topUsrs,
        sesiones: 0,
        duracion_seg: 0,
        accesos: v.accesos,
        desconexiones: v.desconexiones,
        inserts: v.inserts,
        updates: v.updates,
        deletes: v.deletes,
        acciones: totalOp,
        modulo: modo === 'modulo' ? v.etiqueta : topMods,
        tabla_label: topTabs,
        operacion_label: v.etiqueta,
        fecha_inicio: v.ultimoIso ? fechaHora(v.ultimoIso) : '—',
        fecha_fin: '—',
        dispositivo_ip: '—',
        interpretacion,
        detalle_cambios: `${v.inserts} altas · ${v.updates} ediciones · ${v.deletes} bajas · Tablas: ${topTabs}`,
        motivo: '—',
      })
    }
  } else {
    // Agrupación temporal: hora | dia | semana | mes
    const mapa = new Map<
      string,
      {
        etiqueta: string
        orden: number
        sesiones: number
        duracion: number
        accesos: number
        desconexiones: number
        inserts: number
        updates: number
        deletes: number
        acciones: number
        usuarios: Map<string, number>
        modulos: Map<string, number>
        eventos: Movimiento[]
      }
    >()

    const asegurarBucket = (iso: string) => {
      const info = claveLapso(iso, modo)
      let cur = mapa.get(info.clave)
      if (!cur) {
        cur = {
          etiqueta: info.etiqueta,
          orden: info.orden,
          sesiones: 0,
          duracion: 0,
          accesos: 0,
          desconexiones: 0,
          inserts: 0,
          updates: 0,
          deletes: 0,
          acciones: 0,
          usuarios: new Map(),
          modulos: new Map(),
          eventos: [],
        }
        mapa.set(info.clave, cur)
      }
      return cur
    }

    for (const s of sesiones) {
      const b = asegurarBucket(s.inicio_en)
      b.sesiones++
      b.duracion += s.duracion_segundos
      const persona = s.nombre?.trim() || s.usuario
      b.usuarios.set(persona, (b.usuarios.get(persona) ?? 0) + 1)
    }
    for (const m of movimientos) {
      const b = asegurarBucket(m.ocurrido_en)
      b.eventos.push(m)
      const persona = m.nombre?.trim() || m.usuario || 'SISTEMA'
      b.usuarios.set(persona, (b.usuarios.get(persona) ?? 0) + 1)
      if (m.operacion === 'ACCESO' && m.tabla === 'acceso') b.accesos++
      else if (m.operacion === 'DESCONEXION') b.desconexiones++
      else {
        b.acciones++
        if (m.operacion === 'INSERT') b.inserts++
        else if (m.operacion === 'UPDATE') b.updates++
        else if (m.operacion === 'DELETE') b.deletes++
        const mod = m.modulo ?? nombreDeTabla(m.tabla)
        b.modulos.set(mod, (b.modulos.get(mod) ?? 0) + 1)
      }
    }

    for (const [k, b] of mapa.entries()) {
      const topUsrs = topLista(b.usuarios, 3)
      const topMods = topLista(b.modulos, 3)
      const ordenados = [...b.eventos].sort((a, b2) => ms(b2.ocurrido_en) - ms(a.ocurrido_en))
      const recientes = resumirHechos(ordenados, 2)
      const interpretacion =
        b.acciones > 0
          ? `${b.usuarios.size} ${b.usuarios.size === 1 ? 'persona' : 'personas'} en ${topMods}.${recientes ? ` Destacado: ${recientes}.` : ''}`
          : `${b.sesiones} sesiones (${fmtDuracionCorta(b.duracion)}) por ${topUsrs} sin modificaciones en tablas.`
      filas.push({
        id: k,
        ordenFecha: b.orden,
        grupo: b.etiqueta,
        usuario_label: topUsrs,
        sesiones: b.sesiones,
        duracion_seg: b.duracion,
        accesos: b.accesos,
        desconexiones: b.desconexiones,
        inserts: b.inserts,
        updates: b.updates,
        deletes: b.deletes,
        acciones: b.acciones,
        modulo: topMods,
        tabla_label: '—',
        operacion_label: 'Resumen temporal',
        fecha_inicio: b.etiqueta,
        fecha_fin: '—',
        dispositivo_ip: '—',
        interpretacion,
        detalle_cambios:
          b.acciones > 0
            ? `${b.sesiones} sesiones · ${b.inserts} altas · ${b.updates} ediciones · ${b.deletes} bajas · Módulos: ${topMods}`
            : `${b.accesos} entradas · ${b.desconexiones} salidas · Participantes: ${topUsrs}`,
        motivo: '—',
      })
    }
  }

  // Ordenamiento elegido
  filas.sort((a, b) => {
    if (ordenarPor === 'fecha') return b.ordenFecha - a.ordenFecha
    if (ordenarPor === 'sesiones') return b.sesiones - a.sesiones || b.acciones - a.acciones
    if (ordenarPor === 'tiempo') return b.duracion_seg - a.duracion_seg || b.acciones - a.acciones
    return b.acciones - a.acciones || b.sesiones - a.sesiones || b.ordenFecha - a.ordenFecha
  })

  const totalSesionesReal =
    modo === 'sesion' || modo === 'usuario' || modo === 'hora' || modo === 'dia' || modo === 'semana' || modo === 'mes'
      ? filas.reduce((acc, f) => acc + f.sesiones, 0)
      : sesiones.length
  const totalDuracionReal =
    modo === 'sesion' || modo === 'usuario' || modo === 'hora' || modo === 'dia' || modo === 'semana' || modo === 'mes'
      ? filas.reduce((acc, f) => acc + f.duracion_seg, 0)
      : sesiones.reduce((acc, s) => acc + s.duracion_segundos, 0)

  const resumen: ResumenReporteAuditoria = {
    totalFilas: filas.length,
    totalSesiones: totalSesionesReal,
    totalDuracionSeg: totalDuracionReal,
    totalAccesos: filas.reduce((acc, f) => acc + f.accesos, 0),
    totalDesconexiones: filas.reduce((acc, f) => acc + f.desconexiones, 0),
    totalInserts: filas.reduce((acc, f) => acc + f.inserts, 0),
    totalUpdates: filas.reduce((acc, f) => acc + f.updates, 0),
    totalDeletes: filas.reduce((acc, f) => acc + f.deletes, 0),
    totalAcciones: filas.reduce((acc, f) => acc + f.acciones, 0),
  }

  return { filas, resumen }
}

export function formatearCeldaReporteAuditoria(
  fila: FilaReporteAuditoria,
  clave: string,
): string {
  const col = CAMPOS_REPORTE_AUDITORIA.find((c) => c.clave === clave)
  const val = (fila as unknown as Record<string, unknown>)[clave]
  if (val == null || val === '') return '—'
  if (col?.formato === 'duracion') return fmtDuracionCorta(Number(val))
  if (col?.formato === 'numero') return Number(val).toLocaleString('es-VE')
  return String(val)
}
