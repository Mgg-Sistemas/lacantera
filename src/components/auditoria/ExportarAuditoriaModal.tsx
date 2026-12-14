import { useMemo, useState } from 'react'
import {
  Calendar,
  Columns3,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Info,
  Layers,
  RotateCcw,
} from 'lucide-react'
import { Visor } from '@/components/Visor'
import { Button } from '@/components/ui/Button'
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado'
import { FechaCalendario, hoyYmdCaracas } from '@/components/ui/FechaCalendario'
import { Modal } from '@/components/ui/Modal'
import { Segmento } from '@/components/ui/Segmento'
import { SelectBuscable, type OpcionBuscable } from '@/components/ui/SelectBuscable'
import {
  VERBOS,
  nombreDeTabla,
  type Operacion,
} from '@/lib/api/auditoria'
import {
  agruparMovimientosEnSesiones,
  fmtDuracionCorta,
  usePeriodoAuditoria,
} from '@/lib/api/auditoriaAnalitica'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { usePresencia } from '@/lib/api/usuarios'
import {
  CAMPOS_POR_DEFECTO_AUDITORIA,
  CAMPOS_REPORTE_AUDITORIA,
  esColumnaAplicableModoAuditoria,
  extraerHallazgosAuditoria,
  filtrarDatosAuditoria,
  formatearCeldaReporteAuditoria,
  procesarFilasReporteAuditoria,
  type FilaReporteAuditoria,
  type ModoAgrupacionAuditoria,
  type OrdenReporteAuditoria,
} from '@/lib/auditoria/reporteMoldeable'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarReporteDinamicoAuditoriaPdf } from '@/lib/ficha/auditoriaPdf'
import { useSesion } from '@/lib/sesion'
import { bajarArchivo } from '@/lib/xlsx'
import { cn } from '@/lib/cn'

const NINGUNO = '__ninguno__'

const MODOS: Array<{ id: ModoAgrupacionAuditoria; etiqueta: string }> = [
  { id: 'usuario', etiqueta: 'Por Usuario' },
  { id: 'sesion', etiqueta: 'Por Sesión' },
  { id: 'modulo', etiqueta: 'Por Módulo' },
  { id: 'modulo_usuario', etiqueta: 'Módulo × Usuario' },
  { id: 'operacion', etiqueta: 'Por Operación' },
  { id: 'hora', etiqueta: 'Por Hora' },
  { id: 'dia', etiqueta: 'Por Día' },
  { id: 'semana', etiqueta: 'Por Semana' },
  { id: 'mes', etiqueta: 'Por Mes' },
  { id: 'detallado', etiqueta: 'Detallado' },
]

type CategoriaFiltro = 'usuarios' | 'modulos' | 'operaciones' | 'tablas' | 'estados'

const ETIQUETAS_ESTADO_SESION: Record<string, string> = {
  en_linea: 'En línea ahora',
  cerrada: 'Cerradas / desconectadas',
  inactiva: 'Sin latido reciente',
  inferida: 'Reconstruidas por actividad',
}

function restarDiasIso(iso: string, dias: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) - dias))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}

function rangoMesAnterior(hoy: string): { desde: string; hasta: string } {
  const y = Number(hoy.slice(0, 4)) || 2026
  const m = Number(hoy.slice(5, 7)) || 1
  const primerDiaMesActualUtc = Date.UTC(y, m - 1, 1)
  const ultimoMesAnt = new Date(primerDiaMesActualUtc - 86_400_000)
  const py = ultimoMesAnt.getUTCFullYear()
  const pm = String(ultimoMesAnt.getUTCMonth() + 1).padStart(2, '0')
  const pd = String(ultimoMesAnt.getUTCDate()).padStart(2, '0')
  return { desde: `${py}-${pm}-01`, hasta: `${py}-${pm}-${pd}` }
}

function colInfo(clave: string) {
  return (
    CAMPOS_REPORTE_AUDITORIA.find((c) => c.clave === clave) ?? {
      clave,
      etiqueta: clave,
      descripcion: clave,
      anchoPdf: 14,
      anchoExcel: 16,
      alineacion: 'left' as const,
      formato: 'texto' as const,
    }
  )
}

function PastillaTierra({
  activa,
  onClick,
  children,
  title,
}: {
  activa: boolean
  onClick: () => void
  children: React.ReactNode
  title?: string
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
        activa
          ? 'bg-tierra-600 border-tierra-600 text-white shadow-xs'
          : 'border-hairline bg-surface text-ink/75 hover:bg-ink/5 hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}

export function ExportarAuditoriaModal({
  abierto,
  onCerrar,
  desdeInicial,
  hastaInicial,
  usuarioInicial,
  moduloInicial,
  operacionInicial,
  incluirSistemaInicial = false,
}: {
  abierto: boolean
  onCerrar: () => void
  desdeInicial: string
  hastaInicial: string
  usuarioInicial?: string
  moduloInicial?: string
  operacionInicial?: string
  incluirSistemaInicial?: boolean
}) {
  const hoy = useMemo(() => hoyYmdCaracas(), [])
  const { data: empresa } = useEmpresa()
  const { nombre: miNombre, usuario: miUsuario } = useSesion()
  const presencia = usePresencia()

  const [desde, setDesde] = useState(() => desdeInicial || restarDiasIso(hoy, 6))
  const [hasta, setHasta] = useState(() => hastaInicial || hoy)
  const [agrupacion, setAgrupacion] = useState<ModoAgrupacionAuditoria>('usuario')
  const [columnas, setColumnas] = useState<string[]>(CAMPOS_POR_DEFECTO_AUDITORIA.usuario)
  const [ordenarPor, setOrdenarPor] = useState<OrdenReporteAuditoria>('acciones')
  const [orientacion, setOrientacion] = useState<'landscape' | 'portrait'>('landscape')
  const [formatoPresentacion, setFormatoPresentacion] = useState<'fichas' | 'tabla'>('fichas')
  const [incluirSistema, setIncluirSistema] = useState(incluirSistemaInicial)

  // Filtros multi-selección (vacío = todos)
  const [usuariosSel, setUsuariosSel] = useState<string[]>(
    usuarioInicial ? [usuarioInicial] : [],
  )
  const [modulosSel, setModulosSel] = useState<string[]>(
    moduloInicial ? [moduloInicial] : [],
  )
  const [operacionesSel, setOperacionesSel] = useState<Operacion[]>(
    operacionInicial ? [operacionInicial as Operacion] : [],
  )
  const [tablasSel, setTablasSel] = useState<string[]>([])
  const [estadosSesionSel, setEstadosSesionSel] = useState<string[]>([])

  const [catFiltro, setCatFiltro] = useState<CategoriaFiltro>('usuarios')
  const [busquedaSelect, setBusquedaSelect] = useState('')

  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)
  const [errorPdf, setErrorPdf] = useState<string | null>(null)
  const [generandoPdf, setGenerandoPdf] = useState(false)

  // Trae el período completo del modal para poder cross-filtrar en vivo sin recargar al marcar opciones
  const periodo = usePeriodoAuditoria({
    desde: desde || '2026-01-01',
    hasta: hasta || hoy,
    incluirSistema,
  })

  const sesionesReconstruidas = useMemo(
    () =>
      agruparMovimientosEnSesiones(
        periodo.data?.movimientos ?? [],
        periodo.data?.sesiones ?? [],
        presencia.data,
      ),
    [periodo.data, presencia.data],
  )

  // Catálogos dinámicos detectados en los datos del rango elegido
  const catalogos = useMemo(() => {
    const movs = periodo.data?.movimientos ?? []
    const usrMap = new Map<string, { label: string; count: number }>()
    const modMap = new Map<string, number>()
    const opMap = new Map<string, number>()
    const tabMap = new Map<string, number>()
    const estMap = new Map<string, number>()

    for (const m of movs) {
      if (!incluirSistema && !m.usuario_id) continue
      const uid = m.usuario_id ?? '__sistema__'
      const label =
        uid === '__sistema__'
          ? 'Sistema automático'
          : m.nombre?.trim()
            ? `${m.nombre} (@${m.usuario})`
            : m.usuario
      const prevU = usrMap.get(uid)
      usrMap.set(uid, { label, count: (prevU?.count ?? 0) + 1 })

      const mod = m.modulo ?? nombreDeTabla(m.tabla)
      modMap.set(mod, (modMap.get(mod) ?? 0) + 1)

      opMap.set(m.operacion, (opMap.get(m.operacion) ?? 0) + 1)
      tabMap.set(m.tabla, (tabMap.get(m.tabla) ?? 0) + 1)
    }

    for (const s of sesionesReconstruidas) {
      if (!incluirSistema && s.usuario_id === '__sistema__') continue
      if (!usrMap.has(s.usuario_id)) {
        const label = s.nombre?.trim()
          ? `${s.nombre} (@${s.usuario})`
          : s.usuario
        usrMap.set(s.usuario_id, { label, count: 0 })
      }
      estMap.set(s.estado, (estMap.get(s.estado) ?? 0) + 1)
    }

    return {
      usuarios: [...usrMap.entries()]
        .map(([valor, d]) => ({ valor, etiqueta: d.label, count: d.count }))
        .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es')),
      modulos: [...modMap.entries()]
        .map(([valor, count]) => ({ valor, etiqueta: valor, count }))
        .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es')),
      operaciones: [...opMap.entries()]
        .map(([valor, count]) => ({
          valor,
          etiqueta: VERBOS[valor as Operacion] ?? valor,
          count,
        }))
        .sort((a, b) => b.count - a.count),
      tablas: [...tabMap.entries()]
        .map(([valor, count]) => ({
          valor,
          etiqueta: nombreDeTabla(valor),
          count,
        }))
        .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es')),
      estados: [...estMap.entries()].map(([valor, count]) => ({
        valor,
        etiqueta: ETIQUETAS_ESTADO_SESION[valor] ?? valor,
        count,
      })),
    }
  }, [periodo.data?.movimientos, sesionesReconstruidas, incluirSistema])

  const filtrados = useMemo(
    () =>
      filtrarDatosAuditoria(periodo.data?.movimientos ?? [], sesionesReconstruidas, {
        incluirSistema,
        usuariosSel,
        modulosSel,
        operacionesSel,
        tablasSel,
        estadosSesionSel,
      }),
    [
      periodo.data?.movimientos,
      sesionesReconstruidas,
      incluirSistema,
      usuariosSel,
      modulosSel,
      operacionesSel,
      tablasSel,
      estadosSesionSel,
    ],
  )

  const { filas, resumen } = useMemo(
    () =>
      procesarFilasReporteAuditoria(
        filtrados.movimientos,
        filtrados.sesiones,
        agrupacion,
        ordenarPor,
      ),
    [filtrados.movimientos, filtrados.sesiones, agrupacion, ordenarPor],
  )

  const hallazgos = useMemo(
    () => extraerHallazgosAuditoria(filtrados.movimientos, filtrados.sesiones),
    [filtrados.movimientos, filtrados.sesiones],
  )
  const topeAlcanzado = (periodo.data?.movimientos.length ?? 0) >= 3000

  const disponibles = useMemo(
    () =>
      CAMPOS_REPORTE_AUDITORIA.map((c) => c.clave).filter((c) =>
        esColumnaAplicableModoAuditoria(c, agrupacion),
      ),
    [agrupacion],
  )

  const visibles = useMemo(
    () => columnas.filter((c) => disponibles.includes(c)),
    [columnas, disponibles],
  )

  const cambiarModo = (nuevo: ModoAgrupacionAuditoria) => {
    setAgrupacion(nuevo)
    setColumnas(CAMPOS_POR_DEFECTO_AUDITORIA[nuevo])
  }

  const alternarColumna = (clave: string) => {
    setColumnas((prev) =>
      prev.includes(clave) ? prev.filter((x) => x !== clave) : [...prev, clave],
    )
  }

  // Helpers para la categoría de filtro activa (con SelectBuscable + píldoras)
  const configFiltroActivo = useMemo(() => {
    switch (catFiltro) {
      case 'modulos':
        return {
          titulo: 'Módulos',
          opciones: catalogos.modulos,
          sel: modulosSel,
          onCambio: setModulosSel,
        }
      case 'operaciones':
        return {
          titulo: 'Operaciones',
          opciones: catalogos.operaciones,
          sel: operacionesSel as string[],
          onCambio: (v: string[]) => setOperacionesSel(v as Operacion[]),
        }
      case 'tablas':
        return {
          titulo: 'Tablas / Entidades',
          opciones: catalogos.tablas,
          sel: tablasSel,
          onCambio: setTablasSel,
        }
      case 'estados':
        return {
          titulo: 'Estados de sesión',
          opciones: catalogos.estados,
          sel: estadosSesionSel,
          onCambio: setEstadosSesionSel,
        }
      default:
        return {
          titulo: 'Usuarios',
          opciones: catalogos.usuarios,
          sel: usuariosSel,
          onCambio: setUsuariosSel,
        }
    }
  }, [
    catFiltro,
    catalogos,
    usuariosSel,
    modulosSel,
    operacionesSel,
    tablasSel,
    estadosSesionSel,
  ])

  const opcionesSelectActivo: OpcionBuscable[] = useMemo(
    () =>
      configFiltroActivo.opciones.map((o) => ({
        valor: o.valor,
        nombre: o.etiqueta,
        detalle: `${o.count} en el período`,
      })),
    [configFiltroActivo.opciones],
  )

  const alternarValorFiltro = (
    valor: string,
    opciones: Array<{ valor: string }>,
    sel: string[],
    onCambio: (v: string[]) => void,
  ) => {
    const base =
      sel.length === 0
        ? opciones.map((o) => o.valor)
        : sel.filter((x) => x !== NINGUNO)
    const next = base.includes(valor)
      ? base.filter((x) => x !== valor)
      : [...base, valor]
    onCambio(
      next.length === opciones.length
        ? []
        : next.length === 0
          ? [NINGUNO]
          : next,
    )
  }

  const hayFiltrosActivos =
    usuariosSel.length > 0 ||
    modulosSel.length > 0 ||
    operacionesSel.length > 0 ||
    tablasSel.length > 0 ||
    estadosSesionSel.length > 0

  const restablecerFiltros = () => {
    setUsuariosSel([])
    setModulosSel([])
    setOperacionesSel([])
    setTablasSel([])
    setEstadosSesionSel([])
    setBusquedaSelect('')
  }

  const anteriorMes = useMemo(() => rangoMesAnterior(hoy), [hoy])
  const presets = [
    { label: 'Hoy', d: hoy, h: hoy },
    { label: 'Ayer', d: restarDiasIso(hoy, 1), h: restarDiasIso(hoy, 1) },
    { label: 'Últimos 7d', d: restarDiasIso(hoy, 6), h: hoy },
    { label: 'Este mes', d: `${hoy.slice(0, 7)}-01`, h: hoy },
    { label: 'Mes anterior', d: anteriorMes.desde, h: anteriorMes.hasta },
    { label: 'Últimos 30d', d: restarDiasIso(hoy, 29), h: hoy },
    { label: 'Este año', d: `${hoy.slice(0, 4)}-01-01`, h: hoy },
  ]

  const agrupacionLabel =
    MODOS.find((m) => m.id === agrupacion)?.etiqueta ?? agrupacion
  const nombreArchivo = (ext: string) =>
    `reporte-auditoria-${agrupacion}-${desde}-a-${hasta}.${ext}`

  const criterioTexto = useMemo(() => {
    const partes: string[] = [
      `Agrupación: ${agrupacionLabel}`,
      `Rango: ${desde} al ${hasta}`,
    ]
    if (usuariosSel.includes(NINGUNO)) partes.push('Usuarios: Ninguno')
    else if (usuariosSel.length) partes.push(`Usuarios filtrados: ${usuariosSel.length}`)

    if (modulosSel.includes(NINGUNO)) partes.push('Módulos: Ninguno')
    else if (modulosSel.length) partes.push(`Módulos: ${modulosSel.join(', ')}`)

    if ((operacionesSel as string[]).includes(NINGUNO)) partes.push('Operaciones: Ninguno')
    else if (operacionesSel.length)
      partes.push(`Operaciones: ${operacionesSel.map((o) => VERBOS[o] ?? o).join(', ')}`)

    if (tablasSel.includes(NINGUNO)) partes.push('Tablas: Ninguno')
    else if (tablasSel.length) partes.push(`Tablas: ${tablasSel.length}`)

    if (estadosSesionSel.includes(NINGUNO)) partes.push('Estados sesión: Ninguno')
    else if (estadosSesionSel.length) partes.push(`Estados sesión: ${estadosSesionSel.length}`)

    if (!incluirSistema) partes.push('Solo acciones de usuarios (sin tareas automáticas)')
    return partes.join(' · ')
  }, [
    agrupacionLabel,
    desde,
    hasta,
    usuariosSel,
    modulosSel,
    operacionesSel,
    tablasSel,
    estadosSesionSel,
    incluirSistema,
  ])

  const totalesFila = useMemo(
    () =>
      visibles.map((c, idx) => {
        if (idx === 0) return 'TOTALES'
        if (c === 'sesiones') return String(resumen.totalSesiones)
        if (c === 'duracion_seg') return fmtDuracionCorta(resumen.totalDuracionSeg)
        if (c === 'accesos') return String(resumen.totalAccesos)
        if (c === 'desconexiones') return String(resumen.totalDesconexiones)
        if (c === 'inserts') return String(resumen.totalInserts)
        if (c === 'updates') return String(resumen.totalUpdates)
        if (c === 'deletes') return String(resumen.totalDeletes)
        if (c === 'acciones') return String(resumen.totalAcciones)
        return ''
      }),
    [visibles, resumen],
  )

  const generarPdf = async () => {
    setErrorPdf(null)
    setGenerandoPdf(true)
    try {
      const armado = await armarReporteDinamicoAuditoriaPdf({
        titulo: `Reporte de Auditoría · ${agrupacionLabel}`,
        desde,
        hasta,
        agrupacionLabel,
        criterio: criterioTexto,
        resumenPares: [
          ['Registros en tabla', String(resumen.totalFilas)],
          ['Sesiones', String(resumen.totalSesiones)],
          ['Tiempo conectado', fmtDuracionCorta(resumen.totalDuracionSeg)],
          [
            'Entradas / Salidas',
            `${resumen.totalAccesos} / ${resumen.totalDesconexiones}`,
          ],
          ['Cambios totales', String(resumen.totalAcciones)],
        ],
        hallazgos,
        columnas: visibles.map((c) => {
          const info = colInfo(c)
          return {
            titulo: info.etiqueta,
            ancho: info.anchoPdf,
            alDerecha: info.alineacion === 'right',
          }
        }),
        filas: filas.map((f) =>
          visibles.map((c) => formatearCeldaReporteAuditoria(f, c)),
        ),
        totales: totalesFila,
        apaisado: orientacion === 'landscape',
        formato: formatoPresentacion,
        fichas: filas.map((f) => ({
          encabezado: f.grupo,
          etiqueta:
            agrupacion === 'detallado'
              ? `${f.operacion_label} · ${f.modulo}`
              : f.modulo !== '—'
                ? f.modulo
                : f.operacion_label,
          cuerpo: f.interpretacion,
          detalle: f.detalle_cambios,
          meta: [
            f.fecha_inicio !== '—' ? `Fecha: ${f.fecha_inicio}` : '',
            f.fecha_fin !== '—' && agrupacion === 'sesion' ? f.fecha_fin : '',
            f.sesiones > 0 && agrupacion !== 'detallado'
              ? `${f.sesiones} ${f.sesiones === 1 ? 'sesión' : 'sesiones'} (${fmtDuracionCorta(f.duracion_seg)})`
              : '',
            f.dispositivo_ip !== '—' ? f.dispositivo_ip : '',
            f.motivo !== '—' ? `Motivo: ${f.motivo}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
        })),
        empresa: empresaDelPapel(empresa),
        emitidoPor: miNombre || miUsuario || 'Administración',
        momento: new Date(),
        nombreArchivo: nombreArchivo('pdf'),
      })
      setPdf(armado)
    } catch (e) {
      setErrorPdf(e instanceof Error ? e.message : 'No se pudo generar el PDF')
    } finally {
      setGenerandoPdf(false)
    }
  }

  const valorCrudoExcel = (f: FilaReporteAuditoria, c: string): string | number => {
    if (c === 'duracion_seg') return fmtDuracionCorta(f.duracion_seg)
    const val = (f as unknown as Record<string, unknown>)[c]
    if (typeof val === 'number') return val
    return val == null ? '' : String(val)
  }

  const descargarExcel = async () => {
    const ExcelJS = (await import('exceljs')).default
    const wb = new ExcelJS.Workbook()
    wb.creator = miNombre || miUsuario || 'La Cantera'
    wb.created = new Date()

    const wsRes = wb.addWorksheet('Resumen y Hallazgos')
    wsRes.columns = [{ width: 32 }, { width: 70 }]
    wsRes.addRow([`Reporte de Auditoría · ${agrupacionLabel}`, `${desde} al ${hasta}`]).font = { bold: true, size: 13 }
    wsRes.addRow(['Criterio', criterioTexto])
    wsRes.addRow(['Sesiones', resumen.totalSesiones])
    wsRes.addRow(['Tiempo conectado', fmtDuracionCorta(resumen.totalDuracionSeg)])
    wsRes.addRow(['Entradas / Salidas', `${resumen.totalAccesos} / ${resumen.totalDesconexiones}`])
    wsRes.addRow(['Cambios totales', `${resumen.totalAcciones} (${resumen.totalInserts} altas, ${resumen.totalUpdates} ediciones, ${resumen.totalDeletes} bajas)`])
    wsRes.addRow([])
    const rHallTit = wsRes.addRow(['HALLAZGOS CLAVE PARA REVISIÓN HUMANA', 'DETALLE'])
    rHallTit.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }
    })
    if (hallazgos.length === 0) {
      wsRes.addRow(['Sin alertas críticas', 'No se detectaron bajas, cambios de permisos ni eventos atípicos en este corte.'])
    } else {
      for (const h of hallazgos) {
        wsRes.addRow([`[${h.severidad.toUpperCase()}] ${h.titulo}`, h.detalle])
      }
    }

    const ws = wb.addWorksheet('Detalle Auditoría')
    ws.columns = visibles.map((c) => {
      const info = colInfo(c)
      return { header: info.etiqueta, width: info.anchoExcel }
    })
    const headerRow = ws.getRow(1)
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }
    })
    for (const f of filas) {
      ws.addRow(visibles.map((c) => valorCrudoExcel(f, c)))
    }
    if (filas.length > 0) {
      const totRow = ws.addRow(totalesFila)
      totRow.font = { bold: true }
    }
    ws.views = [{ state: 'frozen', ySplit: 1 }]

    const buffer = await wb.xlsx.writeBuffer()
    bajarArchivo(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      nombreArchivo('xlsx'),
    )
  }

  const descargarCsvLocal = () => {
    const esc = (v: unknown) => {
      const t = String(v ?? '')
      return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
    }
    const lineas = [
      visibles.map((c) => esc(colInfo(c).etiqueta)).join(';'),
      ...filas.map((f) =>
        visibles.map((c) => esc(formatearCeldaReporteAuditoria(f, c))).join(';'),
      ),
    ]
    bajarArchivo(
      new Blob([`\ufeff${lineas.join('\r\n')}`], {
        type: 'text/csv;charset=utf-8',
      }),
      nombreArchivo('csv'),
    )
  }

  if (!abierto) return null

  const sinDatos = filas.length === 0 || visibles.length === 0

  return (
    <>
      <Modal
        abierto
        onCerrar={onCerrar}
        titulo="Generar reporte dinámico de Auditoría"
        descripcion="Configure período, dimensión principal, filtros cruzados y columnas antes de exportar a PDF, Excel o CSV."
        ancho="xl"
        acciones={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="text-ink/60 text-xs font-medium tabular-nums">
              {filas.length.toLocaleString('es-VE')} fila(s) a exportar
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" onClick={onCerrar}>
                Cerrar
              </Button>
              <Button
                variant="outline"
                icon={<Download className="size-4" />}
                disabled={sinDatos}
                onClick={descargarCsvLocal}
              >
                CSV
              </Button>
              <Button
                variant="outline"
                icon={<FileSpreadsheet className="size-4" />}
                disabled={sinDatos}
                onClick={() => void descargarExcel()}
              >
                Excel
              </Button>
              <Button
                variant="primary"
                icon={<FileText className="size-4" />}
                disabled={sinDatos || generandoPdf}
                onClick={() => void generarPdf()}
              >
                {generandoPdf ? 'Generando PDF…' : 'Vista previa PDF'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-3.5">
          {/* 1. Rango de fechas con calendario La Cantera + atajos */}
          <div className="border-hairline bg-canvas/55 rounded-xl border p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink flex items-center gap-1.5 text-sm font-semibold">
                <Calendar className="text-tierra-600 size-4" />
                Rango de fechas
              </span>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((pr) => {
                  const activo = desde === pr.d && hasta === pr.h
                  return (
                    <PastillaTierra
                      key={pr.label}
                      activa={activo}
                      onClick={() => {
                        setDesde(pr.d)
                        setHasta(pr.h)
                      }}
                    >
                      {pr.label}
                    </PastillaTierra>
                  )
                })}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FechaCalendario
                label="Desde"
                valor={desde}
                max={hasta || hoy}
                onCambio={(iso) => {
                  if (iso) setDesde(iso)
                }}
              />
              <FechaCalendario
                label="Hasta"
                valor={hasta}
                min={desde || undefined}
                max={hoy}
                onCambio={(iso) => {
                  if (iso) setHasta(iso)
                }}
              />
            </div>
          </div>

          {/* 2. Dimensión principal + Alcance y formato PDF */}
          <div className="grid gap-3.5 md:grid-cols-2">
            <div className="border-hairline bg-canvas/55 rounded-xl border p-3.5">
              <p className="text-ink mb-2.5 flex items-center gap-1.5 text-sm font-semibold">
                <Layers className="text-tierra-600 size-4" />
                Dimensión principal (agrupar por)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MODOS.map((m) => (
                  <PastillaTierra
                    key={m.id}
                    activa={agrupacion === m.id}
                    onClick={() => cambiarModo(m.id)}
                  >
                    {m.etiqueta}
                  </PastillaTierra>
                ))}
              </div>
            </div>

            <div className="border-hairline bg-canvas/55 flex flex-col justify-between gap-3 rounded-xl border p-3.5">
              <div>
                <p className="text-ink mb-2 text-sm font-semibold">
                  Opciones del reporte y PDF
                </p>
                <label className="text-ink/80 flex cursor-pointer items-center gap-2 text-xs select-none">
                  <input
                    type="checkbox"
                    className="accent-royal-600 size-4 rounded"
                    checked={incluirSistema}
                    onChange={(e) => setIncluirSistema(e.target.checked)}
                  />
                  Incluir procesos automáticos del sistema (sin usuario)
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-ink/55">Formato:</span>
                  <Segmento
                    valor={formatoPresentacion}
                    onCambio={(v) => setFormatoPresentacion(v as 'fichas' | 'tabla')}
                    opciones={[
                      { valor: 'tabla', etiqueta: 'Tabla' },
                      { valor: 'fichas', etiqueta: 'Fichas visuales' },
                    ]}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-ink/55">Orientación PDF:</span>
                  <Segmento
                    valor={orientacion}
                    onCambio={(v) => setOrientacion(v as 'landscape' | 'portrait')}
                    opciones={[
                      { valor: 'landscape', etiqueta: 'Horizontal' },
                      { valor: 'portrait', etiqueta: 'Vertical' },
                    ]}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Filtros dinámicos multi-criterio con lista buscadora */}
          <div className="border-hairline bg-canvas/55 rounded-xl border p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink flex items-center gap-1.5 text-sm font-semibold">
                <Filter className="text-tierra-600 size-4" />
                Filtros por Usuario, Módulo, Operación, Tabla y Sesión
              </span>
              {hayFiltrosActivos ? (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RotateCcw className="size-3.5" />}
                  onClick={restablecerFiltros}
                >
                  Restablecer filtros
                </Button>
              ) : null}
            </div>

            {/* Selector de pestaña de filtro */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'usuarios', label: 'Usuarios', count: usuariosSel.length },
                  { id: 'modulos', label: 'Módulos', count: modulosSel.length },
                  { id: 'operaciones', label: 'Operaciones', count: operacionesSel.length },
                  { id: 'tablas', label: 'Tablas / Entidades', count: tablasSel.length },
                  { id: 'estados', label: 'Estado de sesión', count: estadosSesionSel.length },
                ] as const
              ).map((tab) => (
                <PastillaTierra
                  key={tab.id}
                  activa={catFiltro === tab.id}
                  onClick={() => {
                    setCatFiltro(tab.id)
                    setBusquedaSelect('')
                  }}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 ? (
                    <span className="bg-surface/25 rounded-full px-1.5 text-[10px] font-bold">
                      {tab.count}
                    </span>
                  ) : null}
                </PastillaTierra>
              ))}
            </div>

            {/* Lista buscadora + selector múltiple de píldoras */}
            <div className="border-hairline bg-surface rounded-xl border p-3">
              <div className="mb-2.5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <SelectBuscable
                  label={`Buscar en ${configFiltroActivo.titulo}`}
                  vacio="Mostrar / incluir todos"
                  opciones={opcionesSelectActivo}
                  valor={busquedaSelect}
                  onCambio={(v) => {
                    setBusquedaSelect(v)
                    if (!v) {
                      configFiltroActivo.onCambio([])
                    } else {
                      alternarValorFiltro(
                        v,
                        configFiltroActivo.opciones,
                        configFiltroActivo.sel,
                        configFiltroActivo.onCambio,
                      )
                    }
                  }}
                />
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => configFiltroActivo.onCambio([])}
                  >
                    Todos
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => configFiltroActivo.onCambio([NINGUNO])}
                  >
                    Ninguno
                  </Button>
                </div>
              </div>

              {configFiltroActivo.opciones.length === 0 ? (
                <p className="text-ink/45 py-2 text-xs">
                  No hay elementos en {configFiltroActivo.titulo} para este período.
                </p>
              ) : (
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pt-1">
                  {configFiltroActivo.opciones.map((o) => {
                    const marcado =
                      configFiltroActivo.sel.length === 0 ||
                      configFiltroActivo.sel.includes(o.valor)
                    return (
                      <button
                        key={o.valor}
                        type="button"
                        onClick={() =>
                          alternarValorFiltro(
                            o.valor,
                            configFiltroActivo.opciones,
                            configFiltroActivo.sel,
                            configFiltroActivo.onCambio,
                          )
                        }
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors',
                          marcado
                            ? 'bg-tierra-600/12 border-tierra-600/35 text-tierra-800 dark:text-tierra-200 font-medium'
                            : 'border-hairline text-ink/45 hover:bg-ink/4',
                        )}
                      >
                        <span>{o.etiqueta}</span>
                        <span className="opacity-65 tabular-nums">({o.count})</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Banner de criterio vivo */}
            <div className="border-tierra-500/25 bg-tierra-50/70 dark:bg-tierra-950/35 text-ink/80 mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs">
              <Info className="text-tierra-600 mt-0.5 size-4 shrink-0" />
              <div>
                <span className="font-semibold">Criterio activo:</span> {criterioTexto}.
              </div>
            </div>
          </div>

          {/* 4. Columnas configurables y orden */}
          <div className="border-hairline bg-canvas/55 rounded-xl border p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink flex items-center gap-1.5 text-sm font-semibold">
                <Columns3 className="text-tierra-600 size-4" />
                Columnas visibles ({visibles.length})
              </span>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  className="text-ink/60 hover:text-ink font-medium"
                  onClick={() => setColumnas(CAMPOS_POR_DEFECTO_AUDITORIA[agrupacion])}
                >
                  Principales
                </button>
                <span className="text-ink/25">·</span>
                <button
                  type="button"
                  className="text-ink/60 hover:text-ink font-medium"
                  onClick={() => setColumnas(disponibles)}
                >
                  Todas
                </button>
                <span className="text-ink/25">·</span>
                <button
                  type="button"
                  className="text-ink/60 hover:text-ink font-medium"
                  onClick={() => setColumnas([])}
                >
                  Ninguna
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {disponibles.map((clave) => {
                const info = colInfo(clave)
                return (
                  <PastillaTierra
                    key={clave}
                    activa={columnas.includes(clave)}
                    onClick={() => alternarColumna(clave)}
                    title={info.descripcion}
                  >
                    {info.etiqueta}
                  </PastillaTierra>
                )
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-ink/55">Ordenar filas por:</span>
              <Segmento
                valor={ordenarPor}
                onCambio={(v) => setOrdenarPor(v as OrdenReporteAuditoria)}
                opciones={[
                  { valor: 'acciones', etiqueta: 'Acciones' },
                  { valor: 'sesiones', etiqueta: 'Sesiones' },
                  { valor: 'tiempo', etiqueta: 'Tiempo' },
                  { valor: 'fecha', etiqueta: 'Más reciente' },
                ]}
              />
            </div>
          </div>

          {/* 5. Mini KPIs + Vista previa en vivo de la tabla a exportar */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <div className="border-hairline bg-surface rounded-xl border p-2.5 text-center">
              <div className="text-ink text-base font-bold tabular-nums">
                {resumen.totalFilas}
              </div>
              <div className="text-ink/50 text-[11px]">Filas</div>
            </div>
            <div className="border-hairline bg-surface rounded-xl border p-2.5 text-center">
              <div className="text-ink text-base font-bold tabular-nums">
                {resumen.totalSesiones}
              </div>
              <div className="text-ink/50 text-[11px]">Sesiones</div>
            </div>
            <div className="border-hairline bg-surface rounded-xl border p-2.5 text-center">
              <div className="text-ink text-base font-bold tabular-nums">
                {fmtDuracionCorta(resumen.totalDuracionSeg)}
              </div>
              <div className="text-ink/50 text-[11px]">Tiempo</div>
            </div>
            <div className="border-hairline bg-surface rounded-xl border p-2.5 text-center">
              <div className="text-ink text-base font-bold tabular-nums">
                {resumen.totalAccesos} / {resumen.totalDesconexiones}
              </div>
              <div className="text-ink/50 text-[11px]">Ent. / Sal.</div>
            </div>
            <div className="border-hairline bg-surface col-span-2 rounded-xl border p-2.5 text-center sm:col-span-1">
              <div className="text-tierra-700 dark:text-tierra-300 text-base font-bold tabular-nums">
                {resumen.totalAcciones}
              </div>
              <div className="text-ink/50 text-[11px]">Cambios</div>
            </div>
          </div>

          {periodo.isLoading ? <Cargando texto="Consultando movimientos del rango…" /> : null}
          {periodo.error ? <ErrorDeCarga error={periodo.error} /> : null}

          {topeAlcanzado ? (
            <div className="border-warning/40 bg-warning-soft text-ink rounded-xl border px-3 py-2 text-xs">
              <strong>Corte de lectura alcanzado (3.000 eventos):</strong> este rango contiene mucha actividad. Acote las fechas o filtre por usuario/módulo si necesita auditoría exhaustiva.
            </div>
          ) : null}

          {hallazgos.length > 0 ? (
            <div className="border-hairline bg-canvas/65 rounded-xl border p-3">
              <p className="text-tierra-700 dark:text-tierra-300 mb-2 text-xs font-bold uppercase tracking-wider">
                Hallazgos clave para revisión ({hallazgos.length})
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {hallazgos.map((h) => (
                  <div
                    key={h.id}
                    className={cn(
                      'border-hairline bg-surface rounded-lg border px-2.5 py-2 text-xs',
                      h.severidad === 'alta' && 'border-danger/40',
                    )}
                  >
                    <p className={cn('font-semibold', h.severidad === 'alta' ? 'text-danger' : 'text-ink')}>
                      {h.titulo}
                    </p>
                    <p className="text-ink/65 mt-0.5 leading-snug">{h.detalle}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-ink text-xs font-semibold uppercase tracking-wider">
                Vista previa ({formatoPresentacion === 'fichas' ? 'Fichas visuales' : 'Tabla'} · {Math.min(filas.length, formatoPresentacion === 'fichas' ? 60 : 100)} de {filas.length})
              </p>
            </div>

            {formatoPresentacion === 'fichas' ? (
              sinDatos ? (
                <div className="border-hairline text-ink/45 rounded-xl border px-3 py-6 text-center text-xs">
                  No hay registros que coincidan con los filtros elegidos.
                </div>
              ) : (
                <div className="grid max-h-80 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filas.slice(0, 60).map((f) => (
                    <div
                      key={f.id}
                      className="border-hairline border-l-tierra-600 bg-surface rounded-xl border border-l-4 p-3 text-xs shadow-2xs"
                    >
                      <div className="mb-1.5 flex flex-wrap items-start justify-between gap-2">
                        <span className="text-ink min-w-0 flex-1 break-words font-bold leading-snug">
                          {f.grupo}
                        </span>
                        <span className="bg-tierra-600/12 text-tierra-800 dark:text-tierra-200 max-w-full shrink-0 break-words rounded-md px-1.5 py-0.5 text-[10px] font-semibold">
                          {agrupacion === 'detallado'
                            ? `${f.operacion_label} · ${f.modulo}`
                            : f.modulo !== '—'
                              ? f.modulo
                              : f.operacion_label}
                        </span>
                      </div>
                      <p className="text-ink/90 mb-2 break-words leading-relaxed">{f.interpretacion}</p>
                      <p className="text-tierra-700 dark:text-tierra-300 bg-canvas/70 break-words rounded-md px-2 py-1.5 text-[11px] font-medium leading-relaxed">
                        {f.detalle_cambios}
                      </p>
                      <p className="text-ink/55 mt-1.5 break-words text-[11px]">
                        {[
                          f.fecha_inicio !== '—' ? f.fecha_inicio : '',
                          f.sesiones > 0 && agrupacion !== 'detallado'
                            ? `${f.sesiones} ${f.sesiones === 1 ? 'sesión' : 'sesiones'} (${fmtDuracionCorta(f.duracion_seg)})`
                            : '',
                          f.dispositivo_ip !== '—' ? f.dispositivo_ip : '',
                          f.motivo !== '—' ? `Motivo: ${f.motivo}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="border-hairline max-h-72 overflow-auto rounded-xl border">
                <table className="w-full text-xs">
                  <thead className="bg-canvas sticky top-0 z-10">
                    <tr className="border-hairline text-ink/60 border-b text-left">
                      {visibles.map((c) => {
                        const info = colInfo(c)
                        return (
                          <th
                            key={c}
                            className={cn(
                              'px-2.5 py-2 font-semibold whitespace-nowrap',
                              info.alineacion === 'right' && 'text-right',
                            )}
                          >
                            {info.etiqueta}
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-hairline divide-y">
                    {sinDatos ? (
                      <tr>
                        <td
                          colSpan={Math.max(1, visibles.length)}
                          className="text-ink/45 px-3 py-6 text-center"
                        >
                          {visibles.length === 0
                            ? 'Seleccione al menos una columna para previsualizar.'
                            : 'No hay registros que coincidan con los filtros elegidos.'}
                        </td>
                      </tr>
                    ) : (
                      filas.slice(0, 100).map((f) => (
                        <tr key={f.id} className="hover:bg-ink/3">
                          {visibles.map((c) => {
                            const info = colInfo(c)
                            const esAncha =
                              c === 'interpretacion' ||
                              c === 'detalle_cambios' ||
                              c === 'motivo'
                            const esCompacta = info.alineacion === 'right' || c === 'fecha_inicio' || c === 'fecha_fin'
                            return (
                              <td
                                key={c}
                                className={cn(
                                  'text-ink/85 px-2.5 py-2 align-top',
                                  esCompacta
                                    ? 'whitespace-nowrap'
                                    : esAncha
                                      ? 'min-w-[200px] max-w-[340px] whitespace-normal break-words leading-relaxed'
                                      : 'min-w-[110px] max-w-[220px] whitespace-normal break-words',
                                  info.alineacion === 'right' && 'text-right tabular-nums',
                                )}
                              >
                                {formatearCeldaReporteAuditoria(f, c)}
                              </td>
                            )
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Modal>

      <Visor
        abierto={pdf !== null || errorPdf !== null}
        onCerrar={() => {
          setPdf(null)
          setErrorPdf(null)
        }}
        blob={pdf?.blob ?? null}
        nombreArchivo={pdf?.nombre ?? 'reporte-auditoria.pdf'}
        titulo={`Reporte de Auditoría · ${agrupacionLabel}`}
        descripcion={`${desde} al ${hasta}`}
        error={errorPdf}
      />
    </>
  )
}
