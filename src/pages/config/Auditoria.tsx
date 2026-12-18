import { useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Layers,
  LogIn,
  LogOut,
  Monitor,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { SelectBuscable, type OpcionBuscable } from '@/components/ui/SelectBuscable'
import { FechaCalendario, hoyYmdCaracas } from '@/components/ui/FechaCalendario'
import { Segmento } from '@/components/ui/Segmento'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { Visor } from '@/components/Visor'
import {
  BarraHorizontalTierra,
  LineaActividadTierra,
  type PuntoGrafica,
} from '@/components/auditoria/GraficasAuditoria'
import { ExportarAuditoriaModal } from '@/components/auditoria/ExportarAuditoriaModal'
import { ModalInterpretacion } from '@/components/auditoria/ModalInterpretacion'
import { ModalUsuarioAuditoria } from '@/components/auditoria/ModalUsuarioAuditoria'
import { extraerHallazgosAuditoria, resumirActividadHumana } from '@/lib/auditoria/reporteMoldeable'
import {
  ChipsAntesDespues,
  VistaTimelineYTabla,
} from '@/components/auditoria/VistaTimelineYTabla'
import {
  TOPE_DE_COPIA,
  TONO,
  VERBOS,
  copiarAuditoriaCsv,
  copiarAuditoriaJson,
  intentoEnPalabras,
  nombreDeTabla,
  useAuditoria,
  useIntentosFallidos,
  useModulosAuditados,
  useTablasAuditadas,
  type FiltrosAuditoria,
  type Movimiento,
  type Operacion,
} from '@/lib/api/auditoria'
import {
  agruparSesionesPorLapso,
  construirAnaliticaAuditoria,
  etiquetaMotivoFin,
  fmtDuracionCorta,
  interpretarMovimientoHumano,
  resumirAntesDespuesInline,
  usePeriodoAuditoria,
  type GranularidadTiempo,
  type ResumenUsuarioAuditoria,
} from '@/lib/api/auditoriaAnalitica'
import { usePerfiles } from '@/lib/api/catalogo'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { usePresencia, useMisPermisos } from '@/lib/api/usuarios'
import { useSesion } from '@/lib/sesion'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarInformeAuditoriaUsuario } from '@/lib/ficha/auditoriaPdf'
import { fechaHora, hace } from '@/lib/formato'
import { cn } from '@/lib/cn'

type VistaAuditoria = 'reporte' | 'sesiones' | 'bitacora' | 'fallidos'
type PresetPeriodo = 'hoy' | '7d' | 'mes' | 'personalizado'
type MetricaSerie = 'acciones' | 'sesiones' | 'accesos'

const OPERACIONES: { valor: Operacion; etiqueta: string }[] = [
  { valor: 'INSERT', etiqueta: 'Creaciones (altas)' },
  { valor: 'UPDATE', etiqueta: 'Modificaciones (ediciones)' },
  { valor: 'DELETE', etiqueta: 'Eliminaciones (bajas)' },
  { valor: 'ACCESO', etiqueta: 'Entradas al sistema' },
  { valor: 'DESCONEXION', etiqueta: 'Salidas / desconexiones' },
  { valor: 'CLAVE', etiqueta: 'Cambios de clave' },
]

const OPCIONES_GRANULARIDAD: OpcionBuscable[] = [
  { valor: 'hora', etiqueta: 'Agrupar por horas', detalle: 'Bloques de 1 hora (hora local)' },
  { valor: 'dia', etiqueta: 'Agrupar por días', detalle: 'Resumen diario completo' },
  { valor: 'semana', etiqueta: 'Agrupar por semanas', detalle: 'Semanas de lunes a domingo' },
  { valor: 'mes', etiqueta: 'Agrupar por meses', detalle: 'Evolución mensual' },
]

const OPCIONES_ESTADO_SESION: OpcionBuscable[] = [
  { valor: 'en_linea', etiqueta: 'En línea ahora', detalle: 'Sesiones con latido activo' },
  { valor: 'cerrada', etiqueta: 'Cerradas / desconectadas', detalle: 'Salida voluntaria, pestaña o inactividad' },
  { valor: 'inactiva', etiqueta: 'Sin señal reciente', detalle: 'Sesiones abiertas pendientes de cierre' },
  { valor: 'inferida', etiqueta: 'Reconstruidas por actividad', detalle: 'Sesiones históricas previas al registro' },
]

function restarDiasYmd(ymd: string, dias: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) - dias))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}

function primerDiaMesYmd(ymd: string): string {
  return `${ymd.slice(0, 7)}-01`
}

function inicialesDe(nombre: string): string {
  const p = nombre.trim().split(/\s+/).filter(Boolean)
  if (!p.length) return '?'
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase()
  return `${p[0][0]}${p[p.length - 1][0]}`.toUpperCase()
}

export function Auditoria() {
  const hoy = useMemo(() => hoyYmdCaracas(), [])
  const { nombre: miNombre, usuario: miUsuario } = useSesion()
  const { data: empresa } = useEmpresa()
  const { puede } = useMisPermisos()
  const puedeVerVersionGit = puede('AUDITORIA', 'TOTAL')

  const [vista, setVista] = useState<VistaAuditoria>('reporte')
  const [preset, setPreset] = useState<PresetPeriodo>('7d')
  const [desdePeriodo, setDesdePeriodo] = useState(() => restarDiasYmd(hoy, 6))
  const [hastaPeriodo, setHastaPeriodo] = useState(() => hoy)
  const [granularidad, setGranularidad] = useState<GranularidadTiempo>('dia')
  const [metricaSerie, setMetricaSerie] = useState<MetricaSerie>('acciones')

  // Filtros compartidos / Bitácora + Sesiones
  const [filtros, setFiltros] = useState<FiltrosAuditoria>(() => ({
    desde: restarDiasYmd(hoy, 6),
    hasta: hoy,
  }))
  const [pagina, setPagina] = useState(0)
  const [estadoSesionFiltro, setEstadoSesionFiltro] = useState('')
  const [sesionExpandida, setSesionExpandida] = useState<string | null>(null)
  const [modoBitacora, setModoBitacora] = useState<'timeline' | 'tabla'>('timeline')

  // Modales y descargas
  const [detalle, setDetalle] = useState<Movimiento | null>(null)
  const [usuarioSeleccionado, setUsuarioSeleccionado] =
    useState<ResumenUsuarioAuditoria | null>(null)
  const [archivoPdf, setArchivoPdf] = useState<ArchivoArmado | null>(null)
  const [tituloPdf, setTituloPdf] = useState('Reporte de Auditoría')
  const [armandoPdf, setArmandoPdf] = useState(false)
  const [exportadorAbierto, setExportadorAbierto] = useState(false)
  const [copiando, setCopiando] = useState<'csv' | 'json' | null>(null)
  const [avisoExport, setAvisoExport] = useState<string | null>(null)

  const perfiles = usePerfiles()
  const modulos = useModulosAuditados()
  const tablas = useTablasAuditadas()
  const presencia = usePresencia()
  const intentosFallidos = useIntentosFallidos(80)

  const periodoQuery = usePeriodoAuditoria({
    desde: desdePeriodo || '2026-01-01',
    hasta: hastaPeriodo || hoy,
    incluirSistema: filtros.incluirSistema,
    usuario_id: filtros.usuario_id || undefined,
    modulo: filtros.modulo || undefined,
    operacion: filtros.operacion || undefined,
  })

  const bitacoraQuery = useAuditoria(filtros, pagina)

  const analitica = useMemo(() => {
    const movs = periodoQuery.data?.movimientos ?? []
    const sesReg = periodoQuery.data?.sesiones ?? []
    const disp = periodoQuery.data?.sesionesDisponibles ?? false
    return construirAnaliticaAuditoria(
      movs,
      sesReg,
      granularidad,
      presencia.data,
      disp,
    )
  }, [periodoQuery.data, granularidad, presencia.data])

  const hallazgosPeriodo = useMemo(
    () => extraerHallazgosAuditoria(periodoQuery.data?.movimientos ?? [], analitica.sesiones),
    [periodoQuery.data?.movimientos, analitica.sesiones],
  )

  const sesionesFiltradas = useMemo(() => {
    return analitica.sesiones.filter((s) => {
      if (estadoSesionFiltro && s.estado !== estadoSesionFiltro) return false
      if (filtros.texto?.trim()) {
        const q = filtros.texto.trim().toLowerCase()
        const coincide =
          s.nombre.toLowerCase().includes(q) ||
          s.usuario.toLowerCase().includes(q) ||
          (s.dispositivo ?? '').toLowerCase().includes(q) ||
          (s.ip ?? '').toLowerCase().includes(q) ||
          s.resumenActividad.toLowerCase().includes(q)
        if (!coincide) return false
      }
      return true
    })
  }, [analitica.sesiones, estadoSesionFiltro, filtros.texto])

  const gruposSesiones = useMemo(
    () => agruparSesionesPorLapso(sesionesFiltradas, granularidad),
    [sesionesFiltradas, granularidad],
  )

  // Opciones buscables para todos los selectores
  const opcionesUsuarios: OpcionBuscable[] = useMemo(
    () =>
      (perfiles.data ?? []).map((p) => ({
        valor: p.id,
        codigo: p.usuario,
        nombre: p.nombre,
        detalle: p.cargo ?? undefined,
      })),
    [perfiles.data],
  )

  const opcionesOperaciones: OpcionBuscable[] = useMemo(
    () =>
      OPERACIONES.map((o) => ({
        valor: o.valor,
        codigo: o.valor,
        nombre: o.etiqueta,
      })),
    [],
  )

  const opcionesModulos: OpcionBuscable[] = useMemo(
    () =>
      (modulos.data ?? []).map((m) => ({
        valor: m,
        etiqueta: m,
      })),
    [modulos.data],
  )

  const opcionesTablas: OpcionBuscable[] = useMemo(
    () =>
      (tablas.data ?? []).map((t) => ({
        valor: t,
        nombre: nombreDeTabla(t),
        detalle: t,
      })),
    [tablas.data],
  )

  const cambiarPreset = (nuevo: PresetPeriodo) => {
    setPreset(nuevo)
    let d = hoy
    const h = hoy
    if (nuevo === 'hoy') {
      d = hoy
      if (granularidad === 'mes' || granularidad === 'semana') {
        setGranularidad('hora')
      }
    } else if (nuevo === '7d') {
      d = restarDiasYmd(hoy, 6)
      if (granularidad === 'mes') setGranularidad('dia')
    } else if (nuevo === 'mes') {
      d = primerDiaMesYmd(hoy)
    } else {
      return
    }
    setDesdePeriodo(d)
    setHastaPeriodo(h)
    setFiltros((f) => ({ ...f, desde: d, hasta: h }))
    setPagina(0)
  }

  const cambiarFiltro = (c: Partial<FiltrosAuditoria>) => {
    setFiltros((f) => ({ ...f, ...c }))
    if (c.desde !== undefined) {
      setDesdePeriodo(c.desde)
      setPreset('personalizado')
    }
    if (c.hasta !== undefined) {
      setHastaPeriodo(c.hasta)
      setPreset('personalizado')
    }
    setPagina(0)
  }

  const limpiarFiltros = () => {
    const d = restarDiasYmd(hoy, 6)
    setPreset('7d')
    setDesdePeriodo(d)
    setHastaPeriodo(hoy)
    setEstadoSesionFiltro('')
    setFiltros({ desde: d, hasta: hoy })
    setPagina(0)
  }

  const exportar = async (formato: 'csv' | 'json') => {
    setCopiando(formato)
    setAvisoExport(null)
    try {
      const n =
        formato === 'csv'
          ? await copiarAuditoriaCsv(filtros)
          : await copiarAuditoriaJson(filtros)
      setAvisoExport(
        n >= TOPE_DE_COPIA
          ? `Se descargaron los primeros ${n.toLocaleString('es-VE')} registros. Acote el rango si requiere más detalle.`
          : `Descarga completada: ${n.toLocaleString('es-VE')} registros en ${formato.toUpperCase()}.`,
      )
    } catch (err) {
      setAvisoExport(err instanceof Error ? err.message : 'No se pudo exportar.')
    } finally {
      setCopiando(null)
    }
  }

  const abrirPdfUsuario = async (u: ResumenUsuarioAuditoria) => {
    setArmandoPdf(true)
    try {
      const sesUser = analitica.sesiones.filter((s) => s.usuario_id === u.usuario_id)
      const movsUser = (periodoQuery.data?.movimientos ?? []).filter(
        (m) => (m.usuario_id ?? '__sistema__') === u.usuario_id,
      )
      const pdf = await armarInformeAuditoriaUsuario({
        desde: desdePeriodo || hoy,
        hasta: hastaPeriodo || hoy,
        usuario: u,
        sesiones: sesUser,
        eventos: movsUser,
        empresa: empresaDelPapel(empresa),
        emitidoPor: miNombre || miUsuario || 'Administración',
        momento: new Date(),
      })
      setTituloPdf(`Auditoría · ${u.nombre}`)
      setArchivoPdf(pdf)
    } finally {
      setArmandoPdf(false)
    }
  }

  // Datos formateados para las gráficas Tierra
  const puntosSerie: PuntoGrafica[] = useMemo(
    () =>
      analitica.serieTemporal.map((pt) => {
        const valor =
          metricaSerie === 'sesiones'
            ? pt.sesiones
            : metricaSerie === 'accesos'
              ? pt.accesos + pt.desconexiones
              : pt.acciones
        return {
          clave: pt.clave,
          etiqueta: pt.etiqueta,
          valor,
          detalle: `${pt.etiqueta}: ${pt.acciones} acciones · ${pt.sesiones} sesiones · ${pt.accesos} accesos · ${pt.desconexiones} salidas`,
        }
      }),
    [analitica.serieTemporal, metricaSerie],
  )

  const puntosUsuarios: PuntoGrafica[] = useMemo(
    () =>
      analitica.porUsuario
        .filter((u) => u.usuario_id !== '__sistema__')
        .slice(0, 8)
        .map((u) => ({
          clave: u.usuario_id,
          etiqueta: u.nombre,
          subetiqueta: `@${u.usuario} · ${u.sesiones} ${u.sesiones === 1 ? 'sesión' : 'sesiones'} · ${fmtDuracionCorta(u.duracionSeg)}`,
          valor: u.acciones,
          detalle: `${u.nombre}: ${u.acciones} cambios (${u.inserts} altas, ${u.updates} ediciones, ${u.deletes} bajas) en ${u.sesiones} sesiones`,
        })),
    [analitica.porUsuario],
  )

  const puntosModulos: PuntoGrafica[] = useMemo(
    () =>
      analitica.porModulo.slice(0, 8).map((m) => ({
        clave: m.modulo,
        etiqueta: m.modulo,
        subetiqueta: `${m.inserts} altas · ${m.updates} ediciones · ${m.deletes} bajas`,
        valor: m.acciones,
      })),
    [analitica.porModulo],
  )

  const enLineaAhora = useMemo(
    () => (presencia.data ?? []).filter((p) => p.en_linea),
    [presencia.data],
  )

  const totalBitacora = bitacoraQuery.data?.total ?? 0
  const hayFiltrosExtra = Boolean(
    filtros.texto ||
      filtros.usuario_id ||
      filtros.operacion ||
      filtros.modulo ||
      filtros.tabla ||
      filtros.sesion_id ||
      filtros.incluirSistema ||
      estadoSesionFiltro,
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Auditoría del sistema"
        description="Reporte dinámico, sesiones de entrada/salida por período e interpretación legible de cada cambio."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<FileSpreadsheet className="size-4" />}
              disabled={copiando !== null}
              onClick={() => void exportar('csv')}
            >
              {copiando === 'csv' ? 'Exportando…' : 'CSV'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<Download className="size-4" />}
              disabled={copiando !== null}
              onClick={() => void exportar('json')}
            >
              {copiando === 'json' ? 'Exportando…' : 'JSON'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<FileText className="size-4" />}
              onClick={() => setExportadorAbierto(true)}
            >
              Reporte PDF
            </Button>
          </div>
        }
      />

      {puedeVerVersionGit && (() => {
        const env = import.meta.env as Record<string, string | undefined>
        const hash = (env.VITE_APP_VERSION ?? '').trim()
        const autor = (env.VITE_APP_COMMIT_AUTHOR ?? '').trim()
        const titulo = (env.VITE_APP_COMMIT_TITLE ?? '').trim()
        const fechaIso = (env.VITE_APP_COMMIT_DATE ?? '').trim()
        const compilado = (env.VITE_APP_BUILD_TIME ?? '').trim()
        const sello = typeof __VERSION__ !== 'undefined' ? __VERSION__ : ''
        const fechaFmt = fechaIso ? fechaHora(fechaIso) : compilado
        if (!hash && !titulo && !sello) return null
        return (
          <Card className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Chip tone="royal">🚀 Versión en vivo</Chip>
              {(hash || sello) && (
                <code className="text-tierra-600 dark:text-tierra-300 font-mono font-bold">
                  {hash || sello}
                </code>
              )}
              {titulo && <span className="text-ink font-semibold">{titulo}</span>}
            </div>
            <div className="text-ink/60 flex flex-wrap items-center gap-3">
              {autor && <span>👤 {autor}</span>}
              {fechaFmt && <span>🕒 {fechaFmt}</span>}
            </div>
          </Card>
        )
      })()}

      {/* Barra global de navegación y período */}
      <Card className="p-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmento
              valor={vista}
              onCambio={(v) => setVista(v as VistaAuditoria)}
              opciones={[
                {
                  valor: 'reporte',
                  etiqueta: 'Reporte dinámico',
                  pista: 'KPIs, gráficas y resumen por persona/módulo',
                },
                {
                  valor: 'sesiones',
                  etiqueta: `Sesiones (${analitica.sesiones.length})`,
                  pista: 'Entradas, desconexiones y acciones agrupadas por sesión y lapso',
                },
                {
                  valor: 'bitacora',
                  etiqueta: 'Timeline y bitácora',
                  pista: 'Cronología completa (en fichas o tabla) por usuario, módulo o día',
                },
                {
                  valor: 'fallidos',
                  etiqueta: `Intentos fallidos (${intentosFallidos.data?.length ?? 0})`,
                  pista: 'Acciones rechazadas por permisos o validaciones',
                },
              ]}
            />

            <Segmento
              valor={preset}
              onCambio={(v) => cambiarPreset(v as PresetPeriodo)}
              opciones={[
                { valor: 'hoy', etiqueta: 'Hoy' },
                { valor: '7d', etiqueta: 'Últimos 7 días' },
                { valor: 'mes', etiqueta: 'Este mes' },
              ]}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FechaCalendario
              label="Desde"
              valor={desdePeriodo}
              max={hastaPeriodo || hoy}
              onCambio={(iso) => {
                setDesdePeriodo(iso)
                setPreset('personalizado')
                setFiltros((f) => ({ ...f, desde: iso || undefined }))
                setPagina(0)
              }}
            />
            <FechaCalendario
              label="Hasta"
              valor={hastaPeriodo}
              min={desdePeriodo || undefined}
              max={hoy}
              onCambio={(iso) => {
                setHastaPeriodo(iso)
                setPreset('personalizado')
                setFiltros((f) => ({ ...f, hasta: iso || undefined }))
                setPagina(0)
              }}
            />
            <SelectBuscable
              label="Agrupar por lapso"
              opciones={OPCIONES_GRANULARIDAD}
              valor={granularidad}
              onCambio={(v) => {
                if (v) setGranularidad(v as GranularidadTiempo)
              }}
            />
            <SelectBuscable
              label="Filtrar por usuario"
              vacio="Todos los usuarios"
              opciones={opcionesUsuarios}
              valor={filtros.usuario_id ?? ''}
              onCambio={(v) => cambiarFiltro({ usuario_id: v || undefined })}
            />
          </div>

          {hayFiltrosExtra ? (
            <div className="border-hairline flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs">
              <div className="text-ink/65 flex flex-wrap items-center gap-2">
                <span>Filtros activos:</span>
                {filtros.modulo ? <Chip tone="royal">Módulo: {filtros.modulo}</Chip> : null}
                {filtros.operacion ? (
                  <Chip tone="info">{VERBOS[filtros.operacion as Operacion] ?? filtros.operacion}</Chip>
                ) : null}
                {filtros.sesion_id ? (
                  <Chip tone="warning">Sesión específica</Chip>
                ) : null}
              </div>
              <button
                type="button"
                onClick={limpiarFiltros}
                className="text-tierra-700 dark:text-tierra-300 flex items-center gap-1 font-medium hover:underline"
              >
                <X className="size-3.5" />
                Restablecer filtros
              </button>
            </div>
          ) : null}
        </div>
      </Card>

      {avisoExport ? (
        <div className="border-tierra-500/25 bg-tierra-50/70 dark:bg-tierra-950/35 text-ink flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm">
          <span>{avisoExport}</span>
          <button
            type="button"
            onClick={() => setAvisoExport(null)}
            className="text-ink/50 hover:text-ink text-xs"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {/* ===================================================================== */}
      {/* VISTA 1: REPORTE DINÁMICO                                             */}
      {/* ===================================================================== */}
      {vista === 'reporte' ? (
        periodoQuery.isLoading ? (
          <Cargando texto="Armando reporte dinámico de auditoría…" />
        ) : periodoQuery.error ? (
          <ErrorDeCarga error={periodoQuery.error} />
        ) : (
          <div className="space-y-5">
            {/* 4 KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-4">
                <div className="text-ink/55 flex items-center justify-between text-xs font-medium">
                  <span>Tiempo conectado · Sesiones</span>
                  <Clock className="text-tierra-600 size-4" />
                </div>
                <div className="text-ink mt-1.5 text-2xl font-bold tabular-nums">
                  {fmtDuracionCorta(analitica.kpis.tiempoConectadoSeg)}
                </div>
                <p className="text-ink/50 mt-1 text-xs">
                  {analitica.kpis.totalSesiones}{' '}
                  {analitica.kpis.totalSesiones === 1 ? 'sesión' : 'sesiones'} en el período
                </p>
              </Card>

              <Card className="p-4">
                <div className="text-ink/55 flex items-center justify-between text-xs font-medium">
                  <span>Accesos y desconexiones</span>
                  <LogIn className="text-tierra-600 size-4" />
                </div>
                <div className="text-ink mt-1.5 text-2xl font-bold tabular-nums">
                  {analitica.kpis.accesos} <span className="text-ink/40 text-base font-normal">/</span>{' '}
                  {analitica.kpis.desconexiones}
                </div>
                <p className="text-ink/50 mt-1 text-xs">
                  {analitica.kpis.accesos} entradas · {analitica.kpis.desconexiones} salidas registradas
                </p>
              </Card>

              <Card className="p-4">
                <div className="text-ink/55 flex items-center justify-between text-xs font-medium">
                  <span>Cambios en el sistema</span>
                  <Activity className="text-tierra-600 size-4" />
                </div>
                <div className="text-ink mt-1.5 text-2xl font-bold tabular-nums">
                  {analitica.kpis.totalAcciones}
                </div>
                <p className="text-ink/50 mt-1 text-xs">
                  {analitica.kpis.creaciones} altas · {analitica.kpis.modificaciones} ediciones ·{' '}
                  {analitica.kpis.eliminaciones} bajas
                </p>
              </Card>

              <Card className="p-4">
                <div className="text-ink/55 flex items-center justify-between text-xs font-medium">
                  <span>Presencia en vivo</span>
                  <Users className="text-success size-4" />
                </div>
                <div className="text-ink mt-1.5 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums">
                    {enLineaAhora.length}
                  </span>
                  <span className="text-success text-xs font-semibold">en línea</span>
                </div>
                <p className="text-ink/50 mt-1 text-xs">
                  {analitica.kpis.usuariosActivos} personas activas en este rango
                </p>
              </Card>
            </div>

            {hallazgosPeriodo.length > 0 ? (
              <Card className="p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-ink text-sm font-semibold">
                      Hallazgos clave del período ({hallazgosPeriodo.length})
                    </h2>
                    <p className="text-ink/50 text-xs">
                      Lectura rápida de bajas, cambios de permisos/seguridad, movimientos sensibles y cierres sin salir.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setExportadorAbierto(true)}>
                    Exportar reporte completo
                  </Button>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {hallazgosPeriodo.map((h) => (
                    <div
                      key={h.id}
                      className={cn(
                        'border-hairline bg-canvas/55 rounded-xl border p-3 text-xs',
                        h.severidad === 'alta' && 'border-danger/45 bg-danger-soft/40',
                      )}
                    >
                      <p className={cn('font-semibold', h.severidad === 'alta' ? 'text-danger' : 'text-ink')}>
                        {h.titulo}
                      </p>
                      <p className="text-ink/70 mt-1 leading-relaxed">{h.detalle}</p>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            {/* Quién está conectado ahora */}
            <Card className="p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-ink flex items-center gap-2 text-sm font-semibold">
                    <span
                      className={cn(
                        'size-2.5 rounded-full',
                        enLineaAhora.length > 0 ? 'bg-success animate-pulse' : 'bg-ink/25',
                      )}
                    />
                    Conectados ahora ({enLineaAhora.length})
                  </h2>
                  <p className="text-ink/50 text-xs">
                    Actualizado cada 30 s. Haga clic en una persona para inspeccionar sus sesiones y acciones.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setVista('sesiones')}
                >
                  Ver todas las sesiones
                </Button>
              </div>

              {presencia.isLoading ? (
                <p className="text-ink/45 text-xs">Consultando presencia…</p>
              ) : (presencia.data ?? []).length === 0 ? (
                <p className="text-ink/45 text-xs">Sin cuentas activas.</p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {(presencia.data ?? []).map((p) => {
                    const stats = analitica.porUsuario.find((u) => u.usuario_id === p.id)
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (stats) {
                            setUsuarioSeleccionado(stats)
                          } else {
                            setUsuarioSeleccionado({
                              usuario_id: p.id,
                              usuario: p.usuario,
                              nombre: p.nombre,
                              cargo: p.cargo,
                              sesiones: 0,
                              sesionesEnLinea: p.en_linea ? 1 : 0,
                              duracionSeg: 0,
                              acciones: 0,
                              inserts: 0,
                              updates: 0,
                              deletes: 0,
                              accesos: 0,
                              desconexiones: 0,
                              claves: 0,
                              ultimoAcceso: p.ultimo_acceso,
                              ultimaActividad: p.visto_en,
                              enLinea: p.en_linea,
                              modulosTop: [],
                            })
                          }
                        }}
                        className={cn(
                          'border-hairline hover:border-tierra-500/40 hover:bg-tierra-50/40 dark:hover:bg-tierra-950/30 flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors',
                          p.en_linea ? 'bg-surface' : 'opacity-70',
                        )}
                      >
                        <div
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                            p.en_linea
                              ? 'bg-success-soft text-success'
                              : 'bg-ink/8 text-ink/55',
                          )}
                        >
                          {inicialesDe(p.nombre)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                'size-2 shrink-0 rounded-full',
                                p.en_linea ? 'bg-success' : 'bg-ink/25',
                              )}
                            />
                            <span className="text-ink truncate text-sm font-semibold">
                              {p.nombre}
                            </span>
                          </div>
                          <div className="text-ink/50 truncate text-[11px]">
                            {p.en_linea
                              ? stats?.modulosTop[0]?.modulo
                                ? `En línea · ${stats.modulosTop[0].modulo}`
                                : 'En línea ahora'
                              : p.visto_en
                                ? `Visto ${hace(p.visto_en)}`
                                : 'Sin señal reciente'}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </Card>

            {/* Gráfica de evolución temporal */}
            <Card className="p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-ink flex items-center gap-2 text-sm font-semibold">
                    <BarChart3 className="text-tierra-600 size-4" />
                    Actividad agrupada por {granularidad}
                  </h2>
                  <p className="text-ink/50 text-xs">
                    Pase el cursor por cada punto para ver acciones, sesiones y entradas/salidas del lapso.
                  </p>
                </div>
                <Segmento
                  valor={metricaSerie}
                  onCambio={(v) => setMetricaSerie(v as MetricaSerie)}
                  opciones={[
                    { valor: 'acciones', etiqueta: 'Acciones' },
                    { valor: 'sesiones', etiqueta: 'Sesiones' },
                    { valor: 'accesos', etiqueta: 'Entradas / Salidas' },
                  ]}
                />
              </div>

              <LineaActividadTierra datos={puntosSerie} />
            </Card>

            {/* Dos gráficas horizontales: Usuarios & Módulos */}
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="p-4">
                <div className="mb-3">
                  <h2 className="text-ink text-sm font-semibold">
                    Actividad por persona
                  </h2>
                  <p className="text-ink/50 text-xs">
                    Toque cualquier usuario para abrir su ficha detallada de sesiones y cambios.
                  </p>
                </div>
                <BarraHorizontalTierra
                  datos={puntosUsuarios}
                  colorBarra="var(--color-tierra-600)"
                  onClic={(pt) => {
                    const u = analitica.porUsuario.find((x) => x.usuario_id === pt.clave)
                    if (u) setUsuarioSeleccionado(u)
                  }}
                />
              </Card>

              <Card className="p-4">
                <div className="mb-3">
                  <h2 className="text-ink text-sm font-semibold">
                    Actividad por módulo
                  </h2>
                  <p className="text-ink/50 text-xs">
                    Toque un módulo para filtrar directamente la bitácora detallada en él.
                  </p>
                </div>
                <BarraHorizontalTierra
                  datos={puntosModulos}
                  colorBarra="var(--color-tierra-400)"
                  onClic={(pt) => {
                    if (pt.clave) {
                      cambiarFiltro({ modulo: pt.clave })
                      setVista('bitacora')
                    }
                  }}
                />
              </Card>
            </div>

            {/* Tarjetas de usuarios en el período + Cronología reciente */}
            <Card className="p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-ink text-sm font-semibold">
                    Participación en el período ({analitica.porUsuario.length})
                  </h2>
                  <p className="text-ink/50 text-xs">
                    Resumen consolidado de sesiones, tiempo conectado, accesos, desconexiones y cambios.
                  </p>
                </div>
              </div>

              {analitica.porUsuario.length === 0 ? (
                <Vacio
                  icono={<Users />}
                  titulo="Sin actividad en el rango"
                  descripcion="Amplíe el rango de fechas o limpie los filtros."
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {analitica.porUsuario.map((u) => (
                    <div
                      key={u.usuario_id}
                      className="border-hairline hover:border-tierra-500/40 bg-canvas/35 flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setUsuarioSeleccionado(u)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <div className="bg-tierra-600/12 text-tierra-700 dark:text-tierra-300 flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                            {inicialesDe(u.nombre)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-ink truncate text-sm font-semibold">
                                {u.nombre}
                              </span>
                              {u.enLinea ? (
                                <span
                                  className="bg-success size-2 shrink-0 rounded-full"
                                  title="En línea ahora"
                                />
                              ) : null}
                            </div>
                            <p className="text-ink/50 truncate text-xs">
                              @{u.usuario}
                              {u.cargo ? ` · ${u.cargo}` : ''}
                            </p>
                          </div>
                        </button>

                        <Button
                          variant="ghost"
                          size="sm"
                          title="Vista previa PDF de este usuario"
                          onClick={() => void abrirPdfUsuario(u)}
                        >
                          <FileText className="size-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-surface border-hairline rounded-lg border px-2 py-1.5">
                          <div className="text-ink font-bold tabular-nums">{u.sesiones}</div>
                          <div className="text-ink/45 text-[11px]">Sesiones</div>
                        </div>
                        <div className="bg-surface border-hairline rounded-lg border px-2 py-1.5">
                          <div className="text-ink font-bold tabular-nums">
                            {fmtDuracionCorta(u.duracionSeg)}
                          </div>
                          <div className="text-ink/45 text-[11px]">Tiempo</div>
                        </div>
                        <div className="bg-surface border-hairline rounded-lg border px-2 py-1.5">
                          <div className="text-ink font-bold tabular-nums">{u.acciones}</div>
                          <div className="text-ink/45 text-[11px]">Cambios</div>
                        </div>
                      </div>

                      <p className="text-ink/75 text-xs leading-relaxed">
                        {resumirActividadHumana(
                          (periodoQuery.data?.movimientos ?? []).filter(
                            (m) => (m.usuario_id ?? '__sistema__') === u.usuario_id,
                          ),
                          2,
                        )}
                      </p>

                      <div className="text-ink/55 flex items-center justify-between text-xs">
                        <span>
                          {u.accesos} ent. · {u.desconexiones} sal.
                        </span>
                        <button
                          type="button"
                          onClick={() => setUsuarioSeleccionado(u)}
                          className="text-tierra-700 dark:text-tierra-300 font-semibold hover:underline"
                        >
                          Ver detalle →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Cronología reciente en lenguaje claro */}
            <Card className="p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-ink text-sm font-semibold">
                    Lo que pasó recientemente (interpretación rápida)
                  </h2>
                  <p className="text-ink/50 text-xs">
                    Toque cualquier movimiento para ver el antes, después y contexto completo.
                  </p>
                </div>
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => setVista('bitacora')}
                >
                  Abrir bitácora completa
                </Button>
              </div>

              {(periodoQuery.data?.movimientos ?? []).length === 0 ? (
                <p className="text-ink/45 py-6 text-center text-sm">
                  Sin eventos en el rango seleccionado.
                </p>
              ) : (
                <div className="divide-hairline divide-y">
                  {(periodoQuery.data?.movimientos ?? []).slice(0, 12).map((m) => {
                    const interp = interpretarMovimientoHumano(m, undefined)
                    const inline = resumirAntesDespuesInline(m, 3)
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDetalle(m)}
                        className="hover:bg-ink/3 flex w-full items-start justify-between gap-4 py-3 text-left transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <Chip tone={TONO[m.operacion]}>
                              {VERBOS[m.operacion] ?? m.operacion}
                            </Chip>
                            <span className="text-ink text-xs font-semibold">
                              {m.nombre?.trim() || m.usuario}
                            </span>
                            <span className="text-ink/45 text-xs">
                              · {m.modulo ?? nombreDeTabla(m.tabla)}
                            </span>
                          </div>
                          <p className="text-ink/85 mb-1.5 text-sm">{interp.frasePrincipal}</p>
                          <ChipsAntesDespues
                            chips={inline.chips}
                            restantes={inline.restantes}
                            compacto
                          />
                        </div>
                        <span className="text-ink/45 shrink-0 text-xs tabular-nums">
                          {fechaHora(m.ocurrido_en)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>
        )
      ) : null}

      {/* ===================================================================== */}
      {/* VISTA 2: SESIONES Y ACCESOS AGRUPADOS POR LAPSO                        */}
      {/* ===================================================================== */}
      {vista === 'sesiones' ? (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="Buscar en sesiones"
                placeholder="Usuario, equipo, IP o acción…"
                icon={<Search />}
                sinNormalizar
                value={filtros.texto ?? ''}
                onChange={(e) => cambiarFiltro({ texto: e.target.value })}
              />
              <SelectBuscable
                label="Estado de sesión"
                vacio="Todos los estados"
                opciones={OPCIONES_ESTADO_SESION}
                valor={estadoSesionFiltro}
                onCambio={setEstadoSesionFiltro}
              />
              <SelectBuscable
                label="Módulo trabajado"
                vacio="Cualquier módulo"
                opciones={opcionesModulos}
                valor={filtros.modulo ?? ''}
                onCambio={(v) => cambiarFiltro({ modulo: v || undefined })}
              />
            </div>

            {!analitica.fuenteSesionesDisponible && !periodoQuery.isLoading ? (
              <div className="border-warning/30 bg-warning-soft text-ink/85 mt-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed">
                <strong>Modo compatibilidad:</strong> las sesiones mostradas abajo se reconstruyen automáticamente desde los registros de entrada y actividad. Para capturar desconexiones exactas (cierre de sesión, cierre de pestaña o inactividad) y latidos de sesión, ejecute el script{' '}
                <code className="font-mono font-semibold">
                  supabase/sql/auditoria/01_auditoria_sesiones_accesos_y_reportes.sql
                </code>{' '}
                en Supabase.
              </div>
            ) : null}
          </Card>

          {periodoQuery.isLoading ? (
            <Cargando texto="Agrupando sesiones y tiempos…" />
          ) : periodoQuery.error ? (
            <ErrorDeCarga error={periodoQuery.error} />
          ) : gruposSesiones.length === 0 ? (
            <Card>
              <Vacio
                icono={<Layers />}
                titulo="No hay sesiones con esos criterios"
                descripcion="Ajuste el rango de fechas, estado de sesión o usuario."
              />
            </Card>
          ) : (
            <div className="space-y-4">
              {gruposSesiones.map((grupo) => (
                <Card key={grupo.clave} className="overflow-hidden p-0">
                  {/* Cabecera del lapso (hora / día / semana / mes) */}
                  <div className="border-hairline bg-canvas/70 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Layers className="text-tierra-600 size-4 shrink-0" />
                      <h3 className="text-ink text-sm font-bold">{grupo.etiqueta}</h3>
                      <Chip tone="neutral">
                        {grupo.sesiones.length}{' '}
                        {grupo.sesiones.length === 1 ? 'sesión' : 'sesiones'}
                      </Chip>
                    </div>
                    <div className="text-ink/55 flex flex-wrap items-center gap-3 text-xs tabular-nums">
                      <span>{grupo.usuariosUnicos} usuarios</span>
                      <span>·</span>
                      <span>{fmtDuracionCorta(grupo.totalDuracionSeg)} conectados</span>
                      <span>·</span>
                      <span>{grupo.totalAcciones} acciones</span>
                    </div>
                  </div>

                  {/* Sesiones dentro de ese lapso */}
                  <div className="divide-hairline divide-y">
                    {grupo.sesiones.map((s) => {
                      const abierta = sesionExpandida === s.id
                      return (
                        <div key={s.id} className="p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => setSesionExpandida(abierta ? null : s.id)}
                              className="flex min-w-0 flex-1 items-start gap-3 text-left"
                            >
                              <ChevronRight
                                className={cn(
                                  'text-ink/45 mt-1 size-4 shrink-0 transition-transform',
                                  abierta && 'rotate-90',
                                )}
                              />
                              <div className="bg-tierra-600/12 text-tierra-700 dark:text-tierra-300 flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                                {inicialesDe(s.nombre || s.usuario)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-ink text-sm font-semibold">
                                    {s.nombre || s.usuario}
                                  </span>
                                  <span className="text-ink/45 font-mono text-xs">
                                    @{s.usuario}
                                  </span>
                                  {s.estado === 'en_linea' ? (
                                    <Chip tone="success">En línea ahora</Chip>
                                  ) : s.estado === 'inferida' ? (
                                    <Chip tone="neutral">Por actividad</Chip>
                                  ) : s.estado === 'inactiva' ? (
                                    <Chip tone="warning">Sin latido reciente</Chip>
                                  ) : (
                                    <Chip tone="info">
                                      {etiquetaMotivoFin(s.motivo_fin)}
                                    </Chip>
                                  )}
                                </div>

                                <div className="text-ink/65 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                                  <span className="inline-flex items-center gap-1">
                                    <LogIn className="text-success size-3.5" />
                                    Entrada: {fechaHora(s.inicio_en)}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <LogOut className="text-info size-3.5" />
                                    {s.estado === 'en_linea'
                                      ? `Último latido: ${hace(s.ultimo_latido)}`
                                      : `Salida: ${fechaHora(s.fin_en ?? s.ultimo_latido)}`}
                                  </span>
                                  {s.dispositivo ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Monitor className="size-3.5 opacity-60" />
                                      {s.dispositivo}
                                    </span>
                                  ) : null}
                                  {s.ip ? <span className="font-mono">IP {s.ip}</span> : null}
                                </div>

                                <p className="text-ink/50 mt-1 text-xs">
                                  {s.resumenActividad}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-3">
                              <div className="text-right text-xs">
                                <div className="text-ink font-bold tabular-nums">
                                  {fmtDuracionCorta(s.duracion_segundos)}
                                </div>
                                <div className="text-ink/50">
                                  {s.acciones_count} acciones
                                </div>
                              </div>
                              {s.fuente === 'registrada' ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    cambiarFiltro({ sesion_id: s.id })
                                    setVista('bitacora')
                                  }}
                                >
                                  Ver en bitácora
                                </Button>
                              ) : null}
                            </div>
                          </div>

                          {abierta ? (
                            <div className="border-hairline mt-3 ml-7 space-y-2 border-t pt-3">
                              {s.eventos.length === 0 ? (
                                <p className="text-ink/45 text-xs">
                                  Durante esta sesión no se guardaron modificaciones en las tablas auditadas (solo consulta).
                                </p>
                              ) : (
                                s.eventos.map((ev) => {
                                  const interp = interpretarMovimientoHumano(ev, undefined)
                                  return (
                                    <button
                                      key={ev.id}
                                      type="button"
                                      onClick={() => setDetalle(ev)}
                                      className="border-hairline hover:bg-ink/4 bg-canvas/40 flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="mb-0.5 flex flex-wrap items-center gap-2">
                                          <Chip tone={TONO[ev.operacion]}>
                                            {VERBOS[ev.operacion] ?? ev.operacion}
                                          </Chip>
                                          <span className="text-ink/55 text-xs">
                                            {ev.modulo ?? nombreDeTabla(ev.tabla)}
                                          </span>
                                        </div>
                                        <p className="text-ink text-sm font-medium">
                                          {interp.frasePrincipal}
                                        </p>
                                      </div>
                                      <span className="text-ink/45 shrink-0 text-xs tabular-nums">
                                        {fechaHora(ev.ocurrido_en)}
                                      </span>
                                    </button>
                                  )
                                })
                              )}
                            </div>
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* ===================================================================== */}
      {/* VISTA 3: BITÁCORA DETALLADA (TODAS LAS LISTAS BUSCADORAS)              */}
      {/* ===================================================================== */}
      {vista === 'bitacora' ? (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-ink text-sm font-semibold">
                  Timeline y bitácora del sistema
                </h2>
                <p className="text-ink/50 text-xs">
                  Visualiza en fichas cronológicas o en tabla qué cambió (Antes → Después) completo, por módulo, por usuario o en un día específico.
                </p>
              </div>
              <Segmento
                valor={modoBitacora}
                onCambio={(v) => setModoBitacora(v as 'timeline' | 'tabla')}
                opciones={[
                  { valor: 'timeline', etiqueta: 'Timeline (Fichas)' },
                  { valor: 'tabla', etiqueta: 'Tabla (Antes → Después)' },
                ]}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="Buscar texto o motivo"
                placeholder="Nombre, documento, referencia o motivo…"
                icon={<Search />}
                sinNormalizar
                value={filtros.texto ?? ''}
                onChange={(e) => cambiarFiltro({ texto: e.target.value })}
              />
              <SelectBuscable
                label="Módulo"
                vacio="Todos los módulos (timeline completa)"
                opciones={opcionesModulos}
                valor={filtros.modulo ?? ''}
                onCambio={(v) => cambiarFiltro({ modulo: v || undefined })}
              />
              <SelectBuscable
                label="Operación"
                vacio="Todas las operaciones"
                opciones={opcionesOperaciones}
                valor={filtros.operacion ?? ''}
                onCambio={(v) => cambiarFiltro({ operacion: v || undefined })}
              />
              <SelectBuscable
                label="Entidad / Tabla"
                vacio="Todas las tablas"
                opciones={opcionesTablas}
                valor={filtros.tabla ?? ''}
                onCambio={(v) => cambiarFiltro({ tabla: v || undefined })}
              />
              <FechaCalendario
                label="Ver un día específico"
                valor={desdePeriodo === hastaPeriodo ? desdePeriodo : ''}
                placeholder="Elegir 1 día…"
                max={hoy}
                onCambio={(iso) => {
                  if (iso) {
                    setDesdePeriodo(iso)
                    setHastaPeriodo(iso)
                    setPreset('personalizado')
                    setFiltros((f) => ({ ...f, desde: iso, hasta: iso }))
                    setPagina(0)
                  }
                }}
              />
              <div className="flex items-end">
                <label className="text-ink/75 flex cursor-pointer items-center gap-2 pb-2 text-sm select-none">
                  <input
                    type="checkbox"
                    className="accent-royal-600 size-4 rounded"
                    checked={filtros.incluirSistema ?? false}
                    onChange={(e) =>
                      cambiarFiltro({ incluirSistema: e.target.checked || undefined })
                    }
                  />
                  Incluir procesos del sistema
                </label>
              </div>
            </div>
          </Card>

          {bitacoraQuery.isLoading ? (
            <Card className="p-8">
              <Cargando texto="Cargando timeline y bitácora…" />
            </Card>
          ) : bitacoraQuery.error ? (
            <Card className="p-8">
              <ErrorDeCarga error={bitacoraQuery.error} />
            </Card>
          ) : (bitacoraQuery.data?.filas ?? []).length === 0 ? (
            <Card className="p-8">
              <Vacio
                icono={<History />}
                titulo="Sin movimientos que coincidan"
                descripcion="Pruebe ampliando el rango de fechas o quitando filtros."
              />
            </Card>
          ) : (
            <VistaTimelineYTabla
              filas={bitacoraQuery.data?.filas ?? []}
              total={totalBitacora}
              pagina={pagina}
              onCambiarPagina={setPagina}
              modo={modoBitacora}
              onSeleccionarMovimiento={setDetalle}
            />
          )}
        </div>
      ) : null}

      {/* ===================================================================== */}
      {/* VISTA 4: INTENTOS FALLIDOS / BLOQUEADOS                               */}
      {/* ===================================================================== */}
      {vista === 'fallidos' ? (
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-ink flex items-center gap-2 text-base font-semibold">
                <ShieldAlert className="text-warning size-4" />
                Lo que se intentó y no se pudo hacer
              </h2>
              <p className="text-ink/55 text-xs">
                Acciones rechazadas por validaciones de negocio o falta de permisos en la base de datos.
              </p>
            </div>
            <Chip tone="warning">Últimos 80</Chip>
          </div>

          {intentosFallidos.isLoading ? (
            <Cargando texto="Cargando intentos rechazados…" />
          ) : intentosFallidos.error ? (
            <ErrorDeCarga error={intentosFallidos.error} />
          ) : (intentosFallidos.data ?? []).length === 0 ? (
            <Vacio
              icono={<ShieldCheck />}
              titulo="Sin intentos fallidos recientes"
              descripcion="Todas las operaciones recientes pasaron sin rechazos."
              resuelto
            />
          ) : (
            <div className="space-y-2.5">
              {(intentosFallidos.data ?? []).map((it) => (
                <div
                  key={it.id}
                  className="border-hairline bg-canvas/40 flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Chip tone="warning">{intentoEnPalabras(it.funcion)}</Chip>
                      <span className="text-ink text-xs font-semibold">
                        {it.usuario ?? 'Sin usuario'}
                      </span>
                      {it.pantalla ? (
                        <span className="text-ink/45 font-mono text-[11px]">
                          {it.pantalla}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-ink text-sm font-medium">{it.mensaje}</p>
                    {it.codigo ? (
                      <span className="text-ink/45 font-mono text-[11px]">
                        Código PostgreSQL: {it.codigo}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-ink/50 text-right text-xs tabular-nums">
                    <div>{fechaHora(it.ocurrido_en)}</div>
                    <div className="text-[11px]">{hace(it.ocurrido_en)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* Modal de interpretación humana para cualquier evento */}
      <ModalInterpretacion
        movimiento={detalle}
        onCerrar={() => setDetalle(null)}
        onIrASesion={(sid) => {
          setVista('sesiones')
          setSesionExpandida(sid)
        }}
      />

      {/* Modal de ficha por usuario (drill-down) */}
      <ModalUsuarioAuditoria
        usuario={usuarioSeleccionado}
        sesiones={
          usuarioSeleccionado
            ? analitica.sesiones.filter(
                (s) => s.usuario_id === usuarioSeleccionado.usuario_id,
              )
            : []
        }
        eventos={
          usuarioSeleccionado
            ? (periodoQuery.data?.movimientos ?? []).filter(
                (m) =>
                  (m.usuario_id ?? '__sistema__') ===
                  usuarioSeleccionado.usuario_id,
              )
            : []
        }
        desde={desdePeriodo || hoy}
        hasta={hastaPeriodo || hoy}
        onCerrar={() => setUsuarioSeleccionado(null)}
        onVerMovimiento={(m) => setDetalle(m)}
        onAbrirPdf={(u) => void abrirPdfUsuario(u)}
        generandoPdf={armandoPdf}
      />

      {/* Visor PDF con membrete de La Cantera */}
      <Visor
        abierto={Boolean(archivoPdf)}
        onCerrar={() => setArchivoPdf(null)}
        blob={archivoPdf?.blob ?? null}
        nombreArchivo={archivoPdf?.nombre ?? 'auditoria.pdf'}
        titulo={tituloPdf}
        descripcion={`Período ${desdePeriodo} al ${hastaPeriodo}`}
      />

      {/* Constructor dinámico de reporte PDF / Excel / CSV (similar a GT) */}
      {exportadorAbierto ? (
        <ExportarAuditoriaModal
          abierto
          onCerrar={() => setExportadorAbierto(false)}
          desdeInicial={desdePeriodo || hoy}
          hastaInicial={hastaPeriodo || hoy}
          usuarioInicial={filtros.usuario_id}
          moduloInicial={filtros.modulo}
          operacionInicial={filtros.operacion}
          incluirSistemaInicial={Boolean(filtros.incluirSistema)}
        />
      ) : null}
    </div>
  )
}
