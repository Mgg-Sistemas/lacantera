import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { desenvolver } from './rpc'
import type { Presencia } from './usuarios'
import {
  VERBOS,
  accionCorta,
  cambiosDeFondo,
  camposOrdenados,
  camposSinCambiar,
  codigoEnPalabras,
  conQueSeHizo,
  esDeRegistro,
  narracion,
  nombreApuntado,
  nombreDeCampo,
  nombreDeTabla,
  valorLegible,
  type Movimiento,
  type NombresApuntados,
} from './auditoria'

export type GranularidadTiempo = 'hora' | 'dia' | 'semana' | 'mes'

export interface SesionAuditoria {
  id: string
  sesion_key?: string | null
  usuario_id: string
  usuario: string
  nombre: string
  cargo?: string | null
  inicio_en: string
  ultimo_latido: string
  fin_en: string | null
  motivo_fin: string | null
  dispositivo: string | null
  ip: string | null
  estado: 'en_linea' | 'inactiva' | 'cerrada' | 'inferida'
  duracion_segundos: number
  acciones_count: number
}

export interface SesionConEventos extends SesionAuditoria {
  fuente: 'registrada' | 'inferida'
  eventos: Movimiento[]
  modulos: string[]
  resumenActividad: string
}

export interface GrupoLapsoSesiones {
  clave: string
  etiqueta: string
  orden: number
  sesiones: SesionConEventos[]
  totalAcciones: number
  totalDuracionSeg: number
  usuariosUnicos: number
}

export interface ResumenUsuarioAuditoria {
  usuario_id: string
  usuario: string
  nombre: string
  cargo: string | null
  sesiones: number
  sesionesEnLinea: number
  duracionSeg: number
  acciones: number
  inserts: number
  updates: number
  deletes: number
  accesos: number
  desconexiones: number
  claves: number
  ultimoAcceso: string | null
  ultimaActividad: string | null
  enLinea: boolean
  modulosTop: Array<{ modulo: string; cantidad: number }>
}

export interface ResumenModuloAuditoria {
  modulo: string
  acciones: number
  inserts: number
  updates: number
  deletes: number
}

export interface PuntoTiempoAuditoria {
  clave: string
  etiqueta: string
  orden: number
  acciones: number
  sesiones: number
  accesos: number
  desconexiones: number
}

export interface AnaliticaAuditoriaPeriodo {
  kpis: {
    totalAcciones: number
    totalSesiones: number
    usuariosActivos: number
    tiempoConectadoSeg: number
    accesos: number
    desconexiones: number
    creaciones: number
    modificaciones: number
    eliminaciones: number
    conectadosAhora: number
  }
  sesiones: SesionConEventos[]
  porUsuario: ResumenUsuarioAuditoria[]
  porModulo: ResumenModuloAuditoria[]
  serieTemporal: PuntoTiempoAuditoria[]
  fuenteSesionesDisponible: boolean
}

export function fmtDuracionCorta(segundos: number): string {
  const s = Math.max(0, Math.round(segundos || 0))
  if (s === 0) return '—'
  if (s < 60) return '< 1 min'
  const mins = Math.round(s / 60)
  if (mins < 60) return `${mins} min`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

export function parsearDispositivo(raw: string | null | undefined): string | null {
  if (!raw) return null
  const txt = raw.trim()
  if (!txt) return null
  if (!/Mozilla\/|AppleWebKit|Gecko\//i.test(txt)) {
    return txt.length > 60 ? `${txt.slice(0, 57)}…` : txt
  }
  let nav = 'Navegador'
  if (/Edg\//.test(txt)) nav = 'Edge'
  else if (/OPR\/|Opera/.test(txt)) nav = 'Opera'
  else if (/Chrome\//.test(txt) && !/Edg\//.test(txt)) nav = 'Chrome'
  else if (/Firefox\//.test(txt)) nav = 'Firefox'
  else if (/Safari\//.test(txt) && !/Chrome\//.test(txt)) nav = 'Safari'

  let os = 'Equipo'
  if (/Windows/.test(txt)) os = 'Windows'
  else if (/Android/.test(txt)) os = 'Android'
  else if (/iPhone|iPad|iPod/.test(txt)) os = 'iOS'
  else if (/Mac OS X/.test(txt)) os = 'macOS'
  else if (/Linux/.test(txt)) os = 'Linux'

  const movil = /Mobile|Android|iPhone/i.test(txt) ? ' · Móvil' : ''
  return `${nav} · ${os}${movil}`
}

export function etiquetaMotivoFin(motivo: string | null | undefined): string {
  switch (motivo) {
    case 'salida_voluntaria':
      return 'Cerró sesión'
    case 'pestana_cerrada':
      return 'Cerró ventana / pestaña'
    case 'inactiva':
      return 'Sin señal (inactividad)'
    case 'expirada':
      return 'Sesión expirada'
    case 'reemplazada':
      return 'Sesión reemplazada'
    default:
      return 'Desconectado'
  }
}

export function partesCaracas(iso: string): {
  year: number
  month: number
  day: number
  hour: number
  ymd: string
  weekdayIndex: number // 0=Dom..6=Sab -> calculado en UTC sobre ymd
} {
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) {
    return { year: 2026, month: 1, day: 1, hour: 0, ymd: '2026-01-01', weekdayIndex: 4 }
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(dt)
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? 2026)
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? 1)
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1)
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0)
  const hour = rawHour === 24 ? 0 : rawHour
  const ymd = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const utc = new Date(Date.UTC(year, month - 1, day))
  return { year, month, day, hour, ymd, weekdayIndex: utc.getUTCDay() }
}

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const MESES_LARGOS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export function claveLapso(
  iso: string,
  granularidad: GranularidadTiempo,
): { clave: string; etiqueta: string; orden: number } {
  const p = partesCaracas(iso)

  if (granularidad === 'hora') {
    const hStr = String(p.hour).padStart(2, '0')
    const clave = `${p.ymd}T${hStr}`
    const orden = Date.UTC(p.year, p.month - 1, p.day, p.hour)
    const etiqueta = `${String(p.day).padStart(2, '0')} ${MESES_CORTOS[p.month - 1]} · ${hStr}:00`
    return { clave, etiqueta, orden }
  }

  if (granularidad === 'dia') {
    const orden = Date.UTC(p.year, p.month - 1, p.day)
    const etiqueta = `${DIAS_CORTOS[p.weekdayIndex]} ${String(p.day).padStart(2, '0')} ${MESES_CORTOS[p.month - 1]} ${p.year}`
    return { clave: p.ymd, etiqueta, orden }
  }

  if (granularidad === 'semana') {
    const offsetLunes = (p.weekdayIndex + 6) % 7
    const lunesMs = Date.UTC(p.year, p.month - 1, p.day - offsetLunes)
    const domingoMs = lunesMs + 6 * 86_400_000
    const lu = new Date(lunesMs)
    const doDt = new Date(domingoMs)
    const luYmd = `${lu.getUTCFullYear()}-${String(lu.getUTCMonth() + 1).padStart(2, '0')}-${String(lu.getUTCDate()).padStart(2, '0')}`
    const etiqueta = `Sem. ${String(lu.getUTCDate()).padStart(2, '0')} ${MESES_CORTOS[lu.getUTCMonth()]} – ${String(doDt.getUTCDate()).padStart(2, '0')} ${MESES_CORTOS[doDt.getUTCMonth()]}`
    return { clave: `W-${luYmd}`, etiqueta, orden: lunesMs }
  }

  const orden = Date.UTC(p.year, p.month - 1, 1)
  const clave = `${p.year}-${String(p.month).padStart(2, '0')}`
  const etiqueta = `${MESES_LARGOS[p.month - 1]} ${p.year}`
  return { clave, etiqueta, orden }
}

const ms = (iso: string): number => {
  const t = new Date(iso).getTime()
  return Number.isNaN(t) ? 0 : t
}

function esEventoDeTrabajo(e: Movimiento): boolean {
  return e.tabla !== 'acceso' && e.operacion !== 'ACCESO' && e.operacion !== 'DESCONEXION'
}

function resumirActividadDeSesion(
  eventos: Movimiento[],
  estado: SesionAuditoria['estado'],
  motivoFin: string | null,
  dispositivo: string | null,
): string {
  const accionesTrabajo = eventos.filter(esEventoDeTrabajo)
  const conteoMod = new Map<string, number>()
  for (const e of accionesTrabajo) {
    const mod = e.modulo ?? nombreDeTabla(e.tabla)
    conteoMod.set(mod, (conteoMod.get(mod) ?? 0) + 1)
  }
  const topMods = [...conteoMod.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([m, c]) => `${c} en ${m}`)

  const partes: string[] = []
  if (dispositivo) partes.push(dispositivo)
  if (accionesTrabajo.length === 0) {
    partes.push('Ingresó sin cambios en tablas (consulta / navegación)')
  } else {
    partes.push(
      `${accionesTrabajo.length} ${accionesTrabajo.length === 1 ? 'acción' : 'acciones'}${topMods.length ? ` (${topMods.join(', ')})` : ''}`,
    )
  }
  if (estado === 'en_linea') partes.push('En línea ahora')
  else if (estado === 'inferida') partes.push('Reconstruida por actividad')
  else partes.push(etiquetaMotivoFin(motivoFin))

  return partes.join(' · ')
}

/**
 * Agrupa todos los movimientos del período en sesiones reales (cuando existe
 * `auditoria_sesiones`) e infiere sesiones históricas para movimientos anteriores
 * o sin `sesion_id` registrado.
 */
export function agruparMovimientosEnSesiones(
  movimientos: Movimiento[],
  sesionesRegistradas: SesionAuditoria[],
  presencia?: Presencia[],
): SesionConEventos[] {
  const presenciaMap = new Map((presencia ?? []).map((p) => [p.id, p]))
  const sesionesMap = new Map<
    string,
    { base: SesionAuditoria; fuente: 'registrada' | 'inferida'; eventos: Movimiento[] }
  >()

  for (const s of sesionesRegistradas) {
    sesionesMap.set(s.id, { base: s, fuente: 'registrada', eventos: [] })
  }

  const porUsuarioReg = new Map<string, SesionAuditoria[]>()
  for (const s of sesionesRegistradas) {
    const arr = porUsuarioReg.get(s.usuario_id) ?? []
    arr.push(s)
    porUsuarioReg.set(s.usuario_id, arr)
  }

  const huerfanos: Movimiento[] = []

  for (const m of movimientos) {
    if (m.sesion_id && sesionesMap.has(m.sesion_id)) {
      sesionesMap.get(m.sesion_id)!.eventos.push(m)
      continue
    }

    if (m.usuario_id && porUsuarioReg.has(m.usuario_id)) {
      const tMov = ms(m.ocurrido_en)
      const candidata = porUsuarioReg.get(m.usuario_id)!.find((s) => {
        const tIni = ms(s.inicio_en) - 25_000
        const tFin = ms(s.fin_en ?? s.ultimo_latido) + 180_000
        return tMov >= tIni && tMov <= tFin
      })
      if (candidata) {
        sesionesMap.get(candidata.id)!.eventos.push(m)
        continue
      }
    }

    huerfanos.push(m)
  }

  // Agrupar huérfanos en sesiones sintéticas por usuario + ACCESO + cortes > 45 min
  const huerfanosPorUsuario = new Map<string, Movimiento[]>()
  for (const m of huerfanos) {
    const key = m.usuario_id ?? '__sistema__'
    const arr = huerfanosPorUsuario.get(key) ?? []
    arr.push(m)
    huerfanosPorUsuario.set(key, arr)
  }

  const MAX_BRECHA_MS = 45 * 60_000

  for (const [uid, lista] of huerfanosPorUsuario.entries()) {
    const asc = [...lista].sort((a, b) => ms(a.ocurrido_en) - ms(b.ocurrido_en))
    let bloque: Movimiento[] = []

    const cerrarBloque = (idx: number) => {
      if (bloque.length === 0) return
      const primero = bloque[0]
      const ultimo = bloque[bloque.length - 1]
      const entrada = bloque.find((e) => e.operacion === 'ACCESO' && e.tabla === 'acceso')
      const salida = [...bloque].reverse().find((e) => e.operacion === 'DESCONEXION')
      const perf = uid !== '__sistema__' ? presenciaMap.get(uid) : undefined
      const durSeg = Math.max(
        0,
        Math.round((ms(ultimo.ocurrido_en) - ms(primero.ocurrido_en)) / 1000),
      )
      const id = `inf-${uid}-${ms(primero.ocurrido_en)}-${idx}`
      const base: SesionAuditoria = {
        id,
        usuario_id: uid,
        usuario: primero.usuario || 'SISTEMA',
        nombre:
          primero.nombre?.trim() ||
          perf?.nombre ||
          (uid === '__sistema__' ? 'Tareas automáticas del sistema' : primero.usuario),
        cargo: perf?.cargo ?? null,
        inicio_en: primero.ocurrido_en,
        ultimo_latido: ultimo.ocurrido_en,
        fin_en: salida ? salida.ocurrido_en : ultimo.ocurrido_en,
        motivo_fin: salida ? 'salida_voluntaria' : null,
        dispositivo: parsearDispositivo(entrada?.etiqueta),
        ip: primero.ip ?? ultimo.ip ?? null,
        estado: 'inferida',
        duracion_segundos: durSeg,
        acciones_count: bloque.filter(esEventoDeTrabajo).length,
      }
      sesionesMap.set(id, { base, fuente: 'inferida', eventos: [...bloque].reverse() })
      bloque = []
    }

    asc.forEach((m, i) => {
      if (bloque.length === 0) {
        bloque.push(m)
        return
      }
      const prev = bloque[bloque.length - 1]
      const brecha = ms(m.ocurrido_en) - ms(prev.ocurrido_en)
      const iniciaAcceso = m.operacion === 'ACCESO' && prev.operacion !== 'ACCESO'
      const despuesDeSalida = prev.operacion === 'DESCONEXION'
      if (brecha > MAX_BRECHA_MS || iniciaAcceso || despuesDeSalida) {
        cerrarBloque(i)
      }
      bloque.push(m)
    })
    cerrarBloque(asc.length)
  }

  return [...sesionesMap.values()]
    .map(({ base, fuente, eventos }) => {
      const ordenados = [...eventos].sort((a, b) => ms(b.ocurrido_en) - ms(a.ocurrido_en))
      const modSet = new Set<string>()
      let accionesReal = 0
      for (const e of ordenados) {
        if (esEventoDeTrabajo(e)) {
          accionesReal++
          modSet.add(e.modulo ?? nombreDeTabla(e.tabla))
        }
      }
      const perf = presenciaMap.get(base.usuario_id)
      const enLineaVivo =
        base.estado === 'en_linea' ||
        (fuente === 'registrada' &&
          !base.fin_en &&
          Boolean(perf?.en_linea) &&
          Date.now() - ms(base.ultimo_latido) < 5 * 60_000)

      const estado: SesionAuditoria['estado'] = enLineaVivo ? 'en_linea' : base.estado
      const dispositivoLimpio = parsearDispositivo(base.dispositivo)
      return {
        ...base,
        dispositivo: dispositivoLimpio,
        estado,
        acciones_count: accionesReal,
        fuente,
        eventos: ordenados,
        modulos: [...modSet],
        resumenActividad: resumirActividadDeSesion(
          ordenados,
          estado,
          base.motivo_fin,
          dispositivoLimpio,
        ),
      }
    })
    .sort((a, b) => ms(b.inicio_en) - ms(a.inicio_en))
}

export function agruparSesionesPorLapso(
  sesiones: SesionConEventos[],
  granularidad: GranularidadTiempo,
): GrupoLapsoSesiones[] {
  const map = new Map<
    string,
    {
      etiqueta: string
      orden: number
      sesiones: SesionConEventos[]
      usuarios: Set<string>
      totalAcciones: number
      totalDuracionSeg: number
    }
  >()

  for (const s of sesiones) {
    const info = claveLapso(s.inicio_en, granularidad)
    const entry = map.get(info.clave) ?? {
      etiqueta: info.etiqueta,
      orden: info.orden,
      sesiones: [],
      usuarios: new Set<string>(),
      totalAcciones: 0,
      totalDuracionSeg: 0,
    }
    entry.sesiones.push(s)
    entry.usuarios.add(s.usuario_id)
    entry.totalAcciones += s.acciones_count
    entry.totalDuracionSeg += s.duracion_segundos
    map.set(info.clave, entry)
  }

  return [...map.entries()]
    .map(([clave, v]) => ({
      clave,
      etiqueta: v.etiqueta,
      orden: v.orden,
      sesiones: v.sesiones,
      totalAcciones: v.totalAcciones,
      totalDuracionSeg: v.totalDuracionSeg,
      usuariosUnicos: v.usuarios.size,
    }))
    .sort((a, b) => b.orden - a.orden)
}

export function construirAnaliticaAuditoria(
  movimientos: Movimiento[],
  sesionesRegistradas: SesionAuditoria[],
  granularidad: GranularidadTiempo,
  presencia?: Presencia[],
  fuenteSesionesDisponible = false,
): AnaliticaAuditoriaPeriodo {
  const presenciaMap = new Map((presencia ?? []).map((p) => [p.id, p]))
  const sesiones = agruparMovimientosEnSesiones(
    movimientos,
    sesionesRegistradas,
    presencia,
  )

  const porUsuarioMap = new Map<
    string,
    {
      usuario_id: string
      usuario: string
      nombre: string
      cargo: string | null
      sesiones: number
      sesionesEnLinea: number
      duracionSeg: number
      acciones: number
      inserts: number
      updates: number
      deletes: number
      accesos: number
      desconexiones: number
      claves: number
      ultimoAcceso: string | null
      ultimaActividad: string | null
      enLinea: boolean
      modulos: Map<string, number>
    }
  >()

  const asegurarUsuario = (
    uid: string,
    usuario: string,
    nombre: string | null,
  ) => {
    const perf = presenciaMap.get(uid)
    let cur = porUsuarioMap.get(uid)
    if (!cur) {
      cur = {
        usuario_id: uid,
        usuario: usuario || perf?.usuario || 'SISTEMA',
        nombre:
          nombre?.trim() ||
          perf?.nombre ||
          (uid === '__sistema__' ? 'Sistema automático' : usuario),
        cargo: perf?.cargo ?? null,
        sesiones: 0,
        sesionesEnLinea: 0,
        duracionSeg: 0,
        acciones: 0,
        inserts: 0,
        updates: 0,
        deletes: 0,
        accesos: 0,
        desconexiones: 0,
        claves: 0,
        ultimoAcceso: perf?.ultimo_acceso ?? null,
        ultimaActividad: null,
        enLinea: Boolean(perf?.en_linea),
        modulos: new Map<string, number>(),
      }
      porUsuarioMap.set(uid, cur)
    }
    return cur
  }

  for (const s of sesiones) {
    const u = asegurarUsuario(s.usuario_id, s.usuario, s.nombre)
    u.sesiones++
    if (s.estado === 'en_linea') u.sesionesEnLinea++
    u.duracionSeg += s.duracion_segundos
    if (!u.ultimoAcceso || ms(s.inicio_en) > ms(u.ultimoAcceso)) {
      u.ultimoAcceso = s.inicio_en
    }
  }

  const porModuloMap = new Map<string, ResumenModuloAuditoria>()
  const serieMap = new Map<string, PuntoTiempoAuditoria>()

  const asegurarBucket = (iso: string) => {
    const info = claveLapso(iso, granularidad)
    let b = serieMap.get(info.clave)
    if (!b) {
      b = {
        clave: info.clave,
        etiqueta: info.etiqueta,
        orden: info.orden,
        acciones: 0,
        sesiones: 0,
        accesos: 0,
        desconexiones: 0,
      }
      serieMap.set(info.clave, b)
    }
    return b
  }

  for (const s of sesiones) {
    const b = asegurarBucket(s.inicio_en)
    b.sesiones++
  }

  let accesos = 0
  let desconexiones = 0
  let creaciones = 0
  let modificaciones = 0
  let eliminaciones = 0

  for (const m of movimientos) {
    const uid = m.usuario_id ?? '__sistema__'
    const u = asegurarUsuario(uid, m.usuario, m.nombre)
    if (!u.ultimaActividad || ms(m.ocurrido_en) > ms(u.ultimaActividad)) {
      u.ultimaActividad = m.ocurrido_en
    }

    const bucket = asegurarBucket(m.ocurrido_en)
    if (m.operacion === 'ACCESO') {
      accesos++
      u.accesos++
      bucket.accesos++
      if (!u.ultimoAcceso || ms(m.ocurrido_en) > ms(u.ultimoAcceso)) {
        u.ultimoAcceso = m.ocurrido_en
      }
    } else if (m.operacion === 'DESCONEXION') {
      desconexiones++
      u.desconexiones++
      bucket.desconexiones++
    } else {
      u.acciones++
      bucket.acciones++
      if (m.operacion === 'INSERT') {
        creaciones++
        u.inserts++
      } else if (m.operacion === 'UPDATE') {
        modificaciones++
        u.updates++
      } else if (m.operacion === 'DELETE') {
        eliminaciones++
        u.deletes++
      } else if (m.operacion === 'CLAVE') {
        u.claves++
      }

      const mod = m.modulo ?? nombreDeTabla(m.tabla)
      u.modulos.set(mod, (u.modulos.get(mod) ?? 0) + 1)

      const curMod = porModuloMap.get(mod) ?? {
        modulo: mod,
        acciones: 0,
        inserts: 0,
        updates: 0,
        deletes: 0,
      }
      curMod.acciones++
      if (m.operacion === 'INSERT') curMod.inserts++
      else if (m.operacion === 'UPDATE') curMod.updates++
      else if (m.operacion === 'DELETE') curMod.deletes++
      porModuloMap.set(mod, curMod)
    }
  }

  const porUsuario: ResumenUsuarioAuditoria[] = [...porUsuarioMap.values()]
    .map((u) => ({
      usuario_id: u.usuario_id,
      usuario: u.usuario,
      nombre: u.nombre,
      cargo: u.cargo,
      sesiones: u.sesiones,
      sesionesEnLinea: u.sesionesEnLinea,
      duracionSeg: u.duracionSeg,
      acciones: u.acciones,
      inserts: u.inserts,
      updates: u.updates,
      deletes: u.deletes,
      accesos: u.accesos,
      desconexiones: u.desconexiones,
      claves: u.claves,
      ultimoAcceso: u.ultimoAcceso,
      ultimaActividad: u.ultimaActividad,
      enLinea: u.enLinea,
      modulosTop: [...u.modulos.entries()]
        .map(([modulo, cantidad]) => ({ modulo, cantidad }))
        .sort((a, b) => b.cantidad - a.cantidad)
        .slice(0, 3),
    }))
    .sort((a, b) => b.acciones - a.acciones || b.sesiones - a.sesiones)

  const porModulo = [...porModuloMap.values()].sort(
    (a, b) => b.acciones - a.acciones,
  )

  const serieTemporal = [...serieMap.values()].sort((a, b) => a.orden - b.orden)

  const tiempoConectadoSeg = sesiones.reduce(
    (acc, s) => acc + (s.duracion_segundos || 0),
    0,
  )
  const conectadosAhora = (presencia ?? []).filter((p) => p.en_linea).length

  return {
    kpis: {
      totalAcciones:
        creaciones +
        modificaciones +
        eliminaciones +
        movimientos.filter(
          (m) => m.operacion === 'CLAVE' || (m.operacion === 'ACCESO' && m.tabla !== 'acceso'),
        ).length,
      totalSesiones: sesiones.length,
      usuariosActivos: porUsuario.filter((u) => u.usuario_id !== '__sistema__').length,
      tiempoConectadoSeg,
      accesos,
      desconexiones,
      creaciones,
      modificaciones,
      eliminaciones,
      conectadosAhora,
    },
    sesiones,
    porUsuario,
    porModulo,
    serieTemporal,
    fuenteSesionesDisponible,
  }
}

export function usePeriodoAuditoria(filtros: {
  desde: string
  hasta: string
  incluirSistema?: boolean
  usuario_id?: string
  modulo?: string
  operacion?: string
}) {
  return useQuery({
    queryKey: ['auditoria', 'periodo', filtros],
    staleTime: 30_000,
    queryFn: async () => {
      // Cierra sesiones abandonadas > 12 min o pestañas cerradas > 25s (no falla si SQL aún no existe)
      await supabase
        .rpc('auditoria_cerrar_inactivas', { p_minutos_gracia: 12 })
        .then(() => undefined, () => undefined)

      let qMov = supabase
        .from('v_auditoria')
        .select('*')
        .gte('ocurrido_en', `${filtros.desde}T00:00:00`)
        .lte('ocurrido_en', `${filtros.hasta}T23:59:59.999`)
        .order('ocurrido_en', { ascending: false })
        .order('id', { ascending: false })
        .limit(3000)

      if (!filtros.incluirSistema) qMov = qMov.not('usuario_id', 'is', null)
      if (filtros.usuario_id) qMov = qMov.eq('usuario_id', filtros.usuario_id)
      if (filtros.modulo) qMov = qMov.eq('modulo', filtros.modulo)
      if (filtros.operacion) qMov = qMov.eq('operacion', filtros.operacion)

      let qSes = supabase
        .from('v_auditoria_sesiones')
        .select('*')
        .gte('inicio_en', `${filtros.desde}T00:00:00`)
        .lte('inicio_en', `${filtros.hasta}T23:59:59.999`)
        .order('inicio_en', { ascending: false })
        .limit(1000)

      if (filtros.usuario_id) qSes = qSes.eq('usuario_id', filtros.usuario_id)

      const [resMov, resSes] = await Promise.all([qMov, qSes])
      const movimientos = desenvolver<Movimiento[]>(resMov)
      const sesionesDisponibles = !resSes.error
      const sesiones: SesionAuditoria[] = sesionesDisponibles
        ? (resSes.data as SesionAuditoria[])
        : []

      return { movimientos, sesiones, sesionesDisponibles }
    },
  })
}

export interface CambioLegible {
  campo: string
  etiqueta: string
  antes: string
  despues: string
}

export interface DatoLegible {
  campo: string
  etiqueta: string
  valor: string
}

export interface InterpretacionHumana {
  titulo: string
  frasePrincipal: string
  subtitulo: string
  severidad: 'entrada' | 'salida' | 'creacion' | 'edicion' | 'baja' | 'seguridad'
  diferencias: CambioLegible[]
  datosRelevantes: DatoLegible[]
  camposSinCambiarCount: number
  origenLegible: string | null
}

function pintarCampoValor(
  campo: string,
  val: unknown,
  nombres: NombresApuntados | undefined,
): string {
  const apuntado = nombreApuntado(nombres, campo, val)
  if (apuntado) return apuntado
  const enPalabras = codigoEnPalabras(campo, val)
  if (enPalabras) return enPalabras
  return valorLegible(val)
}

/**
 * Convierte un movimiento crudo de PostgreSQL en una explicación humana directa:
 * qué pasó, quién lo hizo, sobre qué elemento y qué cambió exactamente.
 */
export function interpretarMovimientoHumano(
  m: Movimiento,
  nombres: NombresApuntados | undefined,
): InterpretacionHumana {
  const actor = m.nombre?.trim() || m.usuario || 'El sistema'
  const tablaBonita = nombreDeTabla(m.tabla)
  const registro = m.etiqueta ? `«${m.etiqueta}»` : `registro de ${tablaBonita.toLowerCase()}`
  const origenLegible = conQueSeHizo(m.origen)
  const resolverNombre = (campo: string, valor: unknown) =>
    nombreApuntado(nombres, campo, valor) ?? codigoEnPalabras(campo, valor)

  const fraseBase = narracion(m, resolverNombre)
  const accion = accionCorta(m)

  if (m.operacion === 'ACCESO') {
    const dispBruto =
      (m.despues?.dispositivo as string | undefined) || m.etiqueta || 'navegador web'
    const disp = parsearDispositivo(dispBruto) ?? String(dispBruto)
    const esRespaldo = m.tabla === 'respaldo'
    return {
      titulo: esRespaldo ? 'Descarga / envío de respaldo' : 'Inicio de sesión en el sistema',
      frasePrincipal: esRespaldo
        ? `${actor} generó o descargó una copia de respaldo (${m.etiqueta ?? 'completo'}).`
        : `${actor} ingresó al sistema desde ${disp}.`,
      subtitulo: m.ip ? `Dirección IP: ${m.ip}` : 'Acceso autenticado',
      severidad: 'entrada',
      diferencias: [],
      datosRelevantes: [
        ...(esRespaldo && m.etiqueta
          ? [{ campo: 'respaldo', etiqueta: 'Alcance del respaldo', valor: m.etiqueta }]
          : [{ campo: 'dispositivo', etiqueta: 'Equipo / navegador', valor: disp }]),
        ...(m.ip ? [{ campo: 'ip', etiqueta: 'Dirección IP', valor: m.ip }] : []),
      ],
      camposSinCambiarCount: 0,
      origenLegible,
    }
  }

  if (m.operacion === 'DESCONEXION') {
    const motivoFin = (m.despues?.motivo_fin as string | undefined) ?? null
    const durSeg = Number(m.despues?.duracion_seg ?? 0)
    const disp = (m.despues?.dispositivo as string | undefined) || null
    const textoMotivo = etiquetaMotivoFin(motivoFin)
    const fraseDuracion = durSeg > 0 ? ` tras ${fmtDuracionCorta(durSeg)} de sesión` : ''
    return {
      titulo: `Desconexión · ${textoMotivo}`,
      frasePrincipal: `${actor} se desconectó del sistema (${textoMotivo.toLowerCase()})${fraseDuracion}.`,
      subtitulo: m.motivo ?? (disp ? `Desde ${disp}` : 'Cierre de sesión registrado'),
      severidad: 'salida',
      diferencias: [],
      datosRelevantes: [
        { campo: 'motivo_fin', etiqueta: 'Motivo de salida', valor: textoMotivo },
        ...(durSeg > 0
          ? [{ campo: 'duracion', etiqueta: 'Duración estimada', valor: fmtDuracionCorta(durSeg) }]
          : []),
        ...(disp ? [{ campo: 'dispositivo', etiqueta: 'Equipo', valor: disp }] : []),
        ...(m.ip ? [{ campo: 'ip', etiqueta: 'Dirección IP', valor: m.ip }] : []),
      ],
      camposSinCambiarCount: 0,
      origenLegible,
    }
  }

  if (m.operacion === 'CLAVE') {
    return {
      titulo: 'Cambio de contraseña',
      frasePrincipal: `${actor} realizó un cambio de clave de acceso${m.etiqueta ? ` para ${m.etiqueta}` : ''}.`,
      subtitulo: 'Evento de seguridad de cuentas',
      severidad: 'seguridad',
      diferencias: [],
      datosRelevantes: m.ip ? [{ campo: 'ip', etiqueta: 'Dirección IP', valor: m.ip }] : [],
      camposSinCambiarCount: 0,
      origenLegible,
    }
  }

  if (m.operacion === 'UPDATE') {
    const antes = m.antes ?? {}
    const despues = m.despues ?? {}
    const cambiadosBase = cambiosDeFondo(m.cambios)
    const cambiados =
      cambiadosBase.length > 0
        ? cambiadosBase
        : [...new Set([...Object.keys(antes), ...Object.keys(despues)])].filter(
            (k) => !esDeRegistro(k) && JSON.stringify(antes[k]) !== JSON.stringify(despues[k]),
          )
    const sinCambiar = camposSinCambiar(despues, m.cambios, nombreDeCampo)
    const diferencias: CambioLegible[] = cambiados.map((campo) => ({
      campo,
      etiqueta: nombreDeCampo(campo),
      antes: pintarCampoValor(campo, antes[campo], nombres),
      despues: pintarCampoValor(campo, despues[campo], nombres),
    }))

    const resumenCampos =
      diferencias.length === 0
        ? 'sin cambios visibles fuera de los metadatos internos'
        : diferencias.length === 1
          ? `cambió «${diferencias[0].etiqueta}» de «${diferencias[0].antes}» a «${diferencias[0].despues}»`
          : `modificó ${diferencias.length} datos (${diferencias
              .slice(0, 3)
              .map((d) => d.etiqueta)
              .join(', ')}${diferencias.length > 3 ? ', …' : ''})`

    const titulo = accion
      ? `${accion} · ${tablaBonita}`
      : `Actualizó ${tablaBonita.toLowerCase()}`
    const frasePrincipal =
      fraseBase ??
      `${actor} modificó ${registro} en ${m.modulo ?? tablaBonita}: ${resumenCampos}.${m.motivo ? ` Motivo: «${m.motivo}».` : ''}`

    return {
      titulo,
      frasePrincipal,
      subtitulo: `${m.modulo ?? 'Sistema'} · ${diferencias.length} ${diferencias.length === 1 ? 'campo modificado' : 'campos modificados'}`,
      severidad: 'edicion',
      diferencias,
      datosRelevantes: [],
      camposSinCambiarCount: sinCambiar.length,
      origenLegible,
    }
  }

  const fila = m.despues ?? m.antes ?? {}
  const ordenados = camposOrdenados(fila, nombreDeCampo).slice(0, 12)
  const datosRelevantes: DatoLegible[] = ordenados.map(([campo, val]) => ({
    campo,
    etiqueta: nombreDeCampo(campo),
    valor: pintarCampoValor(campo, val, nombres),
  }))

  if (m.operacion === 'DELETE') {
    const titulo = `Eliminó ${tablaBonita.toLowerCase()}`
    const frasePrincipal =
      fraseBase ??
      `${actor} eliminó o retiró ${registro} de ${m.modulo ?? tablaBonita}.${m.motivo ? ` Motivo: «${m.motivo}».` : ''}`
    return {
      titulo,
      frasePrincipal,
      subtitulo: `${m.modulo ?? 'Sistema'} · Registro retirado de la base`,
      severidad: 'baja',
      diferencias: [],
      datosRelevantes,
      camposSinCambiarCount: 0,
      origenLegible,
    }
  }

  // INSERT
  const verbLabel = accion ?? `${VERBOS.INSERT} ${tablaBonita.toLowerCase()}`
  const frasePrincipal =
    fraseBase ??
    `${actor} registró ${registro} en ${m.modulo ?? tablaBonita}.${m.motivo ? ` Motivo: «${m.motivo}».` : ''}`
  return {
    titulo: verbLabel,
    frasePrincipal,
    subtitulo: `${m.modulo ?? 'Sistema'} · Nuevo registro creado`,
    severidad: 'creacion',
    diferencias: [],
    datosRelevantes,
    camposSinCambiarCount: 0,
    origenLegible,
  }
}

export interface ChipAntesDespues {
  campo: string
  antes?: string
  despues: string
  tipo: 'cambio' | 'alta' | 'baja' | 'info'
}

export interface ResumenAntesDespues {
  chips: ChipAntesDespues[]
  restantes: number
  textoCompacto: string
}

function acortarValor(s: string, max = 38): string {
  const limpio = s.replace(/\s+/g, ' ').trim()
  if (limpio.length <= max) return limpio
  return `${limpio.slice(0, max - 1)}…`
}

/**
 * Resume en chips y en una línea exacta qué cambió (Antes -> Después), qué se
 * creó o qué había antes de borrar un registro, sin tener que abrir el modal.
 */
export function resumirAntesDespuesInline(
  m: Movimiento,
  limite = 3,
): ResumenAntesDespues {
  if (m.operacion === 'ACCESO') {
    if (m.tabla === 'respaldo') {
      const txt = m.etiqueta ? `Respaldo: ${m.etiqueta}` : 'Generó copia de respaldo'
      return {
        chips: [{ campo: 'Respaldo', despues: acortarValor(m.etiqueta ?? 'Completo', 46), tipo: 'info' }],
        restantes: 0,
        textoCompacto: txt,
      }
    }
    const disp =
      parsearDispositivo((m.despues?.dispositivo as string | undefined) ?? m.etiqueta) ??
      'Sesión web'
    const ips = m.ip ? `IP ${m.ip}` : ''
    const txt = [disp, ips].filter(Boolean).join(' · ')
    return {
      chips: [
        { campo: 'Acceso', despues: disp, tipo: 'info' },
        ...(m.ip ? [{ campo: 'IP', despues: m.ip, tipo: 'info' as const }] : []),
      ],
      restantes: 0,
      textoCompacto: `Entró: ${txt}`,
    }
  }

  if (m.operacion === 'DESCONEXION') {
    const mot = etiquetaMotivoFin((m.despues?.motivo_fin as string | undefined) ?? null)
    const dur = Number(m.despues?.duracion_seg ?? 0)
    const chips: ChipAntesDespues[] = [{ campo: 'Salida', despues: mot, tipo: 'info' }]
    if (dur > 0) chips.push({ campo: 'Duración', despues: fmtDuracionCorta(dur), tipo: 'info' })
    return {
      chips,
      restantes: 0,
      textoCompacto: dur > 0 ? `Salió: ${mot} (${fmtDuracionCorta(dur)})` : `Salió: ${mot}`,
    }
  }

  if (m.operacion === 'CLAVE') {
    const quien = m.etiqueta ?? m.usuario
    return {
      chips: [{ campo: 'Clave', despues: `Actualizada para ${acortarValor(quien, 28)}`, tipo: 'info' }],
      restantes: 0,
      textoCompacto: `Cambio de clave (${quien})`,
    }
  }

  if (m.operacion === 'UPDATE') {
    const antes = m.antes ?? {}
    const despues = m.despues ?? {}
    const cambiadosBase = cambiosDeFondo(m.cambios)
    const cambiados =
      cambiadosBase.length > 0
        ? cambiadosBase
        : [...new Set([...Object.keys(antes), ...Object.keys(despues)])].filter(
            (k) => !esDeRegistro(k) && JSON.stringify(antes[k]) !== JSON.stringify(despues[k]),
          )

    if (cambiados.length === 0) {
      return {
        chips: [{ campo: 'Registro', despues: 'Sin cambios en campos visibles', tipo: 'info' }],
        restantes: 0,
        textoCompacto: 'Actualización sin diferencias visibles',
      }
    }

    const todos: ChipAntesDespues[] = cambiados.map((c) => {
      const aVal = codigoEnPalabras(c, antes[c]) ?? valorLegible(antes[c])
      const dVal = codigoEnPalabras(c, despues[c]) ?? valorLegible(despues[c])
      return {
        campo: nombreDeCampo(c),
        antes: acortarValor(aVal, 28),
        despues: acortarValor(dVal, 28),
        tipo: 'cambio',
      }
    })

    const visibles = todos.slice(0, limite)
    const restantes = Math.max(0, todos.length - visibles.length)
    const textoCompacto = visibles
      .map((x) => `${x.campo}: ${x.antes} → ${x.despues}`)
      .join(' · ') + (restantes > 0 ? ` (+${restantes} más)` : '')

    return { chips: visibles, restantes, textoCompacto }
  }

  const fila = (m.operacion === 'DELETE' ? m.antes : m.despues) ?? m.antes ?? m.despues ?? {}
  const ordenados = camposOrdenados(fila, nombreDeCampo)
  const visibles = ordenados.slice(0, limite).map(([c, v]): ChipAntesDespues => {
    const txt = codigoEnPalabras(c, v) ?? valorLegible(v)
    return {
      campo: nombreDeCampo(c),
      despues: acortarValor(txt, 32),
      tipo: m.operacion === 'DELETE' ? 'baja' : 'alta',
    }
  })
  const restantes = Math.max(0, ordenados.length - visibles.length)
  const prefijo = m.operacion === 'DELETE' ? 'Tenía antes: ' : 'Registró: '
  const textoCompacto =
    visibles.length > 0
      ? prefijo +
        visibles.map((x) => `${x.campo}: ${x.despues}`).join(' · ') +
        (restantes > 0 ? ` (+${restantes})` : '')
      : m.etiqueta ?? nombreDeTabla(m.tabla)

  return { chips: visibles, restantes, textoCompacto }
}
