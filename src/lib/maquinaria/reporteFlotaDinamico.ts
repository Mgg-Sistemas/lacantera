/* ============================================================
   La Cantera · Maquinaria · Motor de Reportes Dinámicos de Flota y Bitácora
   Portado y adaptado desde Golden Touch (`exportarEquipos.ts`,
   `resumenFlota.ts`, `maquinariaWhatsapp.ts`, `EquipoMovimientosModal`)
   a la estructura real de `Maquina`, `Propietario` y `HechoDeFicha` en LC.
   ============================================================ */

import type { HechoDeFicha } from '@/components/Historial'
import type { Propietario } from '@/lib/api/inventario'
import {
  ETIQUETA_CLASE,
  ETIQUETA_ESTADO,
  TIPOS_MAQUINA,
  type ClaseDeMaquina,
  type EstadoMaquina,
  type Maquina,
  type Semaforo,
} from '@/lib/api/maquinaria'
import { detalleDeDueno, LA_CASA } from '@/lib/deQuien'
import { sinTildes } from '@/lib/pedidos'

/* ───────────── Catálogo de columnas ───────────── */

export interface CampoEquipoDinamico {
  clave: string
  etiqueta: string
  anchoPdf: number
  anchoExcel: number
  alineacion?: 'left' | 'right' | 'center'
  valor: (m: Maquina, ctx?: { nombreDueno?: (c: string) => string }) => string | number
}

const fmtNum = (v: unknown): string => {
  if (v == null || v === '') return '—'
  const n = Number(v)
  return Number.isFinite(n) ? n.toLocaleString('es-VE', { maximumFractionDigits: 2 }) : String(v)
}

const txt = (v: string | null | undefined) => (v ?? '').trim()

export const etiquetaTipoMaquina = (tipo: string | null | undefined): string => {
  const t = (tipo ?? '').trim()
  if (!t) return 'Sin tipo'
  return TIPOS_MAQUINA.find((x) => x.valor === t)?.etiqueta ?? t
}

export const etiquetaClaseMaquina = (clase: ClaseDeMaquina | undefined): string =>
  ETIQUETA_CLASE[clase ?? 'MAQUINA'] ?? (clase || 'Maquinaria')

export const etiquetaEstadoMaquina = (estado: EstadoMaquina): string =>
  ETIQUETA_ESTADO[estado] ?? estado

export const CAMPOS_EQUIPO_LC: CampoEquipoDinamico[] = [
  { clave: 'codigo', etiqueta: 'Código', anchoPdf: 18, anchoExcel: 16, valor: (m) => txt(m.codigo) || '—' },
  { clave: 'nombre', etiqueta: 'Equipo / Máquina', anchoPdf: 32, anchoExcel: 28, valor: (m) => txt(m.nombre) || '—' },
  {
    clave: 'clase',
    etiqueta: 'Clase',
    anchoPdf: 18,
    anchoExcel: 16,
    valor: (m) => etiquetaClaseMaquina(m.clase),
  },
  {
    clave: 'tipo',
    etiqueta: 'Tipo de equipo',
    anchoPdf: 22,
    anchoExcel: 20,
    valor: (m) => etiquetaTipoMaquina(m.tipo),
  },
  {
    clave: 'propietario',
    etiqueta: 'Propietario',
    anchoPdf: 22,
    anchoExcel: 22,
    valor: (m, ctx) =>
      ctx?.nombreDueno
        ? ctx.nombreDueno(m.propietario ?? LA_CASA)
        : (detalleDeDueno(m.propietario ?? LA_CASA) ?? '—'),
  },
  { clave: 'operador', etiqueta: 'Operador / Encargado', anchoPdf: 24, anchoExcel: 24, valor: (m) => txt(m.operador) || '—' },
  {
    clave: 'estado',
    etiqueta: 'Estado',
    anchoPdf: 19,
    anchoExcel: 18,
    valor: (m) => etiquetaEstadoMaquina(m.estado),
  },
  { clave: 'semaforo', etiqueta: 'Semáforo mant.', anchoPdf: 16, anchoExcel: 15, alineacion: 'center', valor: (m) => m.semaforo },
  { clave: 'marca', etiqueta: 'Marca', anchoPdf: 16, anchoExcel: 16, valor: (m) => txt(m.marca) || '—' },
  { clave: 'modelo', etiqueta: 'Modelo', anchoPdf: 18, anchoExcel: 18, valor: (m) => txt(m.modelo) || '—' },
  {
    clave: 'anio',
    etiqueta: 'Año',
    anchoPdf: 10,
    anchoExcel: 10,
    alineacion: 'center',
    valor: (m) => (m.anio != null ? String(m.anio) : '—'),
  },
  { clave: 'serial', etiqueta: 'Serial / Chasis', anchoPdf: 22, anchoExcel: 22, valor: (m) => txt(m.serial) || '—' },
  { clave: 'almacen', etiqueta: 'Ubicación / Almacén', anchoPdf: 22, anchoExcel: 22, valor: (m) => txt(m.almacen) || '—' },
  {
    clave: 'horometro_actual',
    etiqueta: 'Horómetro (h)',
    anchoPdf: 16,
    anchoExcel: 15,
    alineacion: 'right',
    valor: (m) => fmtNum(m.horometro_actual),
  },
  {
    clave: 'horas_totales',
    etiqueta: 'Horas trab.',
    anchoPdf: 15,
    anchoExcel: 14,
    alineacion: 'right',
    valor: (m) => fmtNum(m.horas_totales),
  },
  {
    clave: 'horas_desde_mant',
    etiqueta: 'Horas ciclo actual',
    anchoPdf: 16,
    anchoExcel: 16,
    alineacion: 'right',
    valor: (m) => fmtNum(m.horas_desde_mant),
  },
  {
    clave: 'tope_horas',
    etiqueta: 'Mantt. cada (h)',
    anchoPdf: 15,
    anchoExcel: 14,
    alineacion: 'right',
    valor: (m) => fmtNum(m.tope_horas_efectivo || m.tope_horas),
  },
  {
    clave: 'horas_para_el_tope',
    etiqueta: 'Faltan mant. (h)',
    anchoPdf: 16,
    anchoExcel: 15,
    alineacion: 'right',
    valor: (m) => fmtNum(m.horas_para_el_tope),
  },
  {
    clave: 'averias_pendientes',
    etiqueta: 'Averías pend.',
    anchoPdf: 14,
    anchoExcel: 13,
    alineacion: 'center',
    valor: (m) => Number(m.averias_pendientes) || 0,
  },
  {
    clave: 'dias_en_taller',
    etiqueta: 'Días en taller',
    anchoPdf: 14,
    anchoExcel: 14,
    alineacion: 'center',
    valor: (m) => (m.dias_en_taller != null ? String(m.dias_en_taller) : '—'),
  },
  {
    clave: 'ultimo_mantenimiento',
    etiqueta: 'Último mant.',
    anchoPdf: 16,
    anchoExcel: 15,
    alineacion: 'center',
    valor: (m) => txt(m.ultimo_mantenimiento) || '—',
  },
  { clave: 'nota', etiqueta: 'Observaciones', anchoPdf: 30, anchoExcel: 32, valor: (m) => txt(m.nota) || '—' },
]

export const CAMPOS_POR_DEFECTO_EQUIPOS = [
  'codigo',
  'nombre',
  'tipo',
  'propietario',
  'operador',
  'estado',
  'marca',
  'modelo',
  'horometro_actual',
  'horas_para_el_tope',
]

export type ModoAgrupacionEquipos = 'propietario' | 'almacen' | 'clase' | 'estado' | 'ninguno'
export type AgrupacionResumenFlota = 'tipo' | 'marca' | 'clase' | 'estado' | 'propietario'
export type OrientacionHojaFlota = 'auto' | 'portrait' | 'landscape'

export interface FiltrosFlotaDinamica {
  texto?: string
  duenosSel?: string[]
  clasesSel?: string[]
  tiposSel?: string[]
  estadosSel?: string[]
  semaforosSel?: Semaforo[]
  almacenesSel?: string[]
  incluirDesincorporadas?: boolean
  soloPendientes?: boolean
}

export function camposElegidosEquipos(claves: string[]): CampoEquipoDinamico[] {
  const set = new Set(claves)
  return CAMPOS_EQUIPO_LC.filter((c) => set.has(c.clave))
}

export function orientacionFinalFlota(claves: string[], elegida: OrientacionHojaFlota = 'auto'): 'portrait' | 'landscape' {
  if (elegida === 'portrait') return 'portrait'
  if (elegida === 'landscape') return 'landscape'
  const anchoTotal = camposElegidosEquipos(claves).reduce((acc, c) => acc + c.anchoPdf, 0)
  return anchoTotal > 145 ? 'landscape' : 'portrait'
}

export function resolverNombreDuenoFn(propietarios: Propietario[] = []): (c: string) => string {
  const map = new Map(propietarios.map((p) => [p.codigo, p.nombre]))
  return (codigo: string) => map.get(codigo) ?? detalleDeDueno(codigo) ?? codigo
}

/** Filtra equipos según múltiples criterios combinados (multi-selección, texto libre y pendientes). */
export function filtrarFlotaDinamica(maquinas: Maquina[], filtros: FiltrosFlotaDinamica): Maquina[] {
  const duenos = new Set(filtros.duenosSel ?? [])
  const clases = new Set(filtros.clasesSel ?? [])
  const tipos = new Set(filtros.tiposSel ?? [])
  const estados = new Set(filtros.estadosSel ?? [])
  const semaforos = new Set(filtros.semaforosSel ?? [])
  const almacenes = new Set(filtros.almacenesSel ?? [])
  const tokens = sinTildes((filtros.texto ?? '').trim()).split(/\s+/).filter(Boolean)

  return maquinas.filter((m) => {
    if (!filtros.incluirDesincorporadas && estados.size === 0 && !m.en_la_flota) return false
    if (duenos.size > 0 && !duenos.has(m.propietario ?? LA_CASA)) return false
    if (clases.size > 0 && !clases.has(m.clase ?? 'MAQUINA')) return false
    if (tipos.size > 0 && !tipos.has(m.tipo)) return false
    if (estados.size > 0 && !estados.has(m.estado)) return false
    if (semaforos.size > 0 && !semaforos.has(m.semaforo)) return false
    if (almacenes.size > 0 && !almacenes.has(txt(m.almacen) || 'SIN UBICACIÓN')) return false
    if (filtros.soloPendientes && m.semaforo === 'OK' && (Number(m.averias_pendientes) || 0) === 0) return false

    if (tokens.length > 0) {
      const pajar = sinTildes(
        [
          m.codigo,
          m.nombre,
          etiquetaTipoMaquina(m.tipo),
          m.marca ?? '',
          m.modelo ?? '',
          m.serial ?? '',
          m.almacen ?? '',
          m.operador ?? '',
        ].join(' '),
      )
      if (!tokens.every((t) => pajar.includes(t))) return false
    }

    return true
  })
}

export function agruparFlotaDinamica(
  maquinas: Maquina[],
  modo: ModoAgrupacionEquipos,
  propietarios: Propietario[] = [],
): Map<string, Maquina[]> {
  if (modo === 'ninguno') {
    return new Map([['TODOS LOS EQUIPOS', maquinas]])
  }
  const nombreDueno = resolverNombreDuenoFn(propietarios)
  const map = new Map<string, Maquina[]>()
  for (const m of maquinas) {
    let clave = ''
    if (modo === 'propietario') clave = nombreDueno(m.propietario ?? LA_CASA)
    else if (modo === 'almacen') clave = txt(m.almacen) || 'Sin ubicación fija'
    else if (modo === 'clase') clave = etiquetaClaseMaquina(m.clase)
    else clave = etiquetaEstadoMaquina(m.estado)
    const arr = map.get(clave) ?? []
    arr.push(m)
    map.set(clave, arr)
  }
  return new Map([...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es')))
}

/* ───────────── Resumen de flota en tarjetas (paridad GT resumenFlota.ts) ───────────── */

export interface GrupoResumenFlota {
  clave: string
  etiqueta: string
  cantidad: number
  porcentaje: number
  desglose: { etiqueta: string; cantidad: number }[]
}

export interface ResumenFlotaDinamica {
  total: number
  agruparPor: AgrupacionResumenFlota
  etiquetaAgrupacion: string
  grupos: GrupoResumenFlota[]
  porClase: { etiqueta: string; cantidad: number }[]
  porEstado: { clave: EstadoMaquina; etiqueta: string; cantidad: number }[]
  porSemaforo: Record<Semaforo, number>
}

export const AGRUPACIONES_RESUMEN_FLOTA: { id: AgrupacionResumenFlota; label: string }[] = [
  { id: 'tipo', label: 'Tipo de equipo' },
  { id: 'marca', label: 'Marca' },
  { id: 'clase', label: 'Clase (Maq / Veh / Eq)' },
  { id: 'estado', label: 'Estado' },
  { id: 'propietario', label: 'Empresa / Propietario' },
]

function contarPorEtiqueta(xs: Maquina[], fn: (m: Maquina) => string): { etiqueta: string; cantidad: number }[] {
  const m = new Map<string, number>()
  for (const x of xs) {
    const k = fn(x)
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m.entries()]
    .map(([etiqueta, cantidad]) => ({ etiqueta, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, 'es'))
}

export function generarResumenFlota(
  maquinas: Maquina[],
  agruparPor: AgrupacionResumenFlota = 'tipo',
  propietarios: Propietario[] = [],
): ResumenFlotaDinamica {
  const nombreDueno = resolverNombreDuenoFn(propietarios)
  const total = maquinas.length

  const claveDe = (m: Maquina): string => {
    switch (agruparPor) {
      case 'tipo':
        return etiquetaTipoMaquina(m.tipo).toUpperCase()
      case 'marca':
        return txt(m.marca).toUpperCase() || 'SIN MARCA'
      case 'clase':
        return etiquetaClaseMaquina(m.clase)
      case 'estado':
        return etiquetaEstadoMaquina(m.estado)
      case 'propietario':
        return nombreDueno(m.propietario ?? LA_CASA)
    }
  }

  const subDe = (m: Maquina): string => {
    if (agruparPor === 'tipo') return txt(m.marca).toUpperCase() || 'SIN MARCA'
    if (agruparPor === 'marca') return etiquetaTipoMaquina(m.tipo).toUpperCase()
    if (agruparPor === 'estado') return etiquetaTipoMaquina(m.tipo).toUpperCase()
    return etiquetaEstadoMaquina(m.estado)
  }

  const map = new Map<string, Maquina[]>()
  const porSemaforo: Record<Semaforo, number> = { OK: 0, AVISO: 0, ALARMA: 0, BLOQUEANTE: 0 }

  for (const m of maquinas) {
    const k = claveDe(m)
    const arr = map.get(k) ?? []
    arr.push(m)
    map.set(k, arr)
    porSemaforo[m.semaforo] = (porSemaforo[m.semaforo] ?? 0) + 1
  }

  const grupos: GrupoResumenFlota[] = [...map.entries()]
    .map(([clave, items]) => ({
      clave,
      etiqueta: clave,
      cantidad: items.length,
      porcentaje: total > 0 ? Math.round((items.length / total) * 1000) / 10 : 0,
      desglose: contarPorEtiqueta(items, subDe),
    }))
    .sort((a, b) => b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, 'es'))

  const porClase = contarPorEtiqueta(maquinas, (m) => etiquetaClaseMaquina(m.clase))
  const estadoMap = new Map<EstadoMaquina, number>()
  for (const m of maquinas) estadoMap.set(m.estado, (estadoMap.get(m.estado) ?? 0) + 1)
  const porEstado = [...estadoMap.entries()]
    .map(([clave, cantidad]) => ({ clave, etiqueta: etiquetaEstadoMaquina(clave), cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad)

  return {
    total,
    agruparPor,
    etiquetaAgrupacion: AGRUPACIONES_RESUMEN_FLOTA.find((x) => x.id === agruparPor)?.label ?? agruparPor,
    grupos,
    porClase,
    porEstado,
    porSemaforo,
  }
}

export function construirWhatsappFlota(
  maquinas: Maquina[],
  resumen: ResumenFlotaDinamica,
  meta: { empresa: string; actor?: string | null; criterio?: string },
): string {
  const lineas: string[] = []
  lineas.push(`🚜 *${meta.empresa.toUpperCase()}*`)
  lineas.push('📋 *RESUMEN DE FLOTA Y MAQUINARIA*')
  if (meta.actor) lineas.push(`👤 *Generado por:* ${meta.actor}`)
  if (meta.criterio) lineas.push(`🔎 *Filtros:* ${meta.criterio}`)
  lineas.push('')
  lineas.push(`📊 *TOTAL EQUIPOS:* ${resumen.total}`)
  lineas.push(
    `• *Estados:* ${resumen.porEstado.map((e) => `${e.etiqueta}: ${e.cantidad}`).join(' · ')}`,
  )
  const criticos = resumen.porSemaforo.BLOQUEANTE + resumen.porSemaforo.ALARMA
  if (criticos > 0) {
    lineas.push(
      `🚨 *Alertas de mantenimiento:* ${resumen.porSemaforo.BLOQUEANTE} bloqueante(s) · ${resumen.porSemaforo.ALARMA} en alarma`,
    )
  }

  lineas.push('')
  lineas.push(`📂 *POR ${resumen.etiquetaAgrupacion.toUpperCase()}:*`)
  for (const g of resumen.grupos.slice(0, 12)) {
    const sub = g.desglose.slice(0, 4).map((d) => `${d.etiqueta} ${d.cantidad}`).join(' · ')
    lineas.push(`• *${g.etiqueta}:* ${g.cantidad} (${g.porcentaje}%)${sub ? ` — _${sub}_` : ''}`)
  }

  if (maquinas.length > 0) {
    const alertas = maquinas.filter((m) => m.semaforo === 'BLOQUEANTE' || m.semaforo === 'ALARMA')
    if (alertas.length > 0) {
      lineas.push('')
      lineas.push('⚠️ *EQUIPOS QUE REQUIEREN ATENCIÓN:*')
      alertas.slice(0, 10).forEach((m) => {
        lineas.push(`• *${m.codigo} ${m.nombre}* (${m.semaforo}) — Faltan ${fmtNum(m.horas_para_el_tope)} h`)
      })
    }
  }

  return lineas.join('\n')
}

/* ───────────── Bitácora dinámica de una máquina ───────────── */

export interface FiltrosBitacoraMaquina {
  desde?: string
  hasta?: string
  clase?: string
  texto?: string
  ascendente?: boolean
}

export function filtrarBitacoraMaquina(hechos: HechoDeFicha[], f: FiltrosBitacoraMaquina): HechoDeFicha[] {
  const desde = (f.desde ?? '').trim()
  const hasta = (f.hasta ?? '').trim()
  const clase = (f.clase ?? '').trim()
  const tokens = sinTildes((f.texto ?? '').trim()).split(/\s+/).filter(Boolean)

  const filtrados = hechos.filter((h) => {
    const dia = (h.fecha || h.cuando || '').slice(0, 10)
    if (desde && (!dia || dia < desde)) return false
    if (hasta && (!dia || dia > hasta)) return false
    if (clase && h.clase !== clase) return false
    if (tokens.length > 0) {
      const pajar = sinTildes(
        [h.titulo, h.detalle ?? '', h.lugar ?? '', h.persona ?? '', h.quien ?? '', h.documento ?? '', h.clase].join(' '),
      )
      if (!tokens.every((t) => pajar.includes(t))) return false
    }
    return true
  })

  filtrados.sort((a, b) => {
    const ka = a.cuando || a.fecha || ''
    const kb = b.cuando || b.fecha || ''
    return f.ascendente ? ka.localeCompare(kb) : kb.localeCompare(ka)
  })

  return filtrados
}

export function construirWhatsappBitacoraMaquina(
  maquina: Maquina,
  hechos: HechoDeFicha[],
  f: FiltrosBitacoraMaquina,
  meta: { empresa: string; actor?: string | null },
): string {
  const lineas: string[] = []
  lineas.push(`🔧 *${meta.empresa.toUpperCase()}*`)
  lineas.push(`📋 *BITÁCORA DE EQUIPO · ${maquina.codigo} ${maquina.nombre}*`)
  lineas.push(
    `🏷️ ${etiquetaTipoMaquina(maquina.tipo)} · ${etiquetaEstadoMaquina(maquina.estado)} · Horómetro: ${fmtNum(maquina.horometro_actual)} h`,
  )
  if (f.desde || f.hasta) lineas.push(`📅 *Período:* ${f.desde || 'Inicio'} al ${f.hasta || 'Hoy'}`)
  if (meta.actor) lineas.push(`👤 *Generado por:* ${meta.actor}`)
  lineas.push(`📊 *Registros mostrados:* ${hechos.length}`)
  lineas.push('')

  hechos.slice(0, 15).forEach((h, i) => {
    const cant = h.cantidad != null ? ` · *${fmtNum(h.cantidad)}${h.unidad ? ` ${h.unidad}` : ''}*` : ''
    const lug = h.lugar ? ` · ${h.lugar}` : ''
    lineas.push(`${i + 1}. *${h.fecha}* — ${h.titulo}${cant}${lug}`)
    if (h.detalle) lineas.push(`   _${h.detalle}_`)
  })
  if (hechos.length > 15) {
    lineas.push(`_…y ${hechos.length - 15} movimiento(s) más en el reporte completo._`)
  }
  return lineas.join('\n')
}
