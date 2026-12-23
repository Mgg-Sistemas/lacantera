import { Cargando } from '@/components/ui/Cargando'
/* ============================================================
   La Cantera · Compras · Diálogo del Reporte de Compras (Moldeable)
   Clonado y adaptado desde MGG (ExportarComprasModal.tsx)

   - Ámbito: Órdenes de Compra · Ítems · Cuentas a Crédito (OC / OS)
   - Rango de fechas con atajos + FechaCalendario + Tasa BCV en vivo
   - Formatos: Resumen · DETALLADO + COTIZACIONES · Consolidado ·
     Resumen de OC y servicios · Pendientes por pagar (3 bloques)
   - Resumen rápido pendiente: Total de OC / Total OC ($) / Total de servicios / Total servicios ($)
   - Selector dinámico de órdenes/servicios en DETALLADO + COTIZACIONES
   - Dimensiones: Por Departamento / Proveedor / Estado / Tipo / Categoría / Ítem / Mes / Día / Detallado
   - Filtros multi-selección, columnas configurables, vista previa, analítica
   - Exporta PDF (con vista previa), Excel (.xlsx), CSV y WhatsApp (ModalWhatsappCompra)
   - Enlace directo a Cierre diario y al clásico Reporte por renglón.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { FechaCalendario } from '@/components/ui/FechaCalendario'
import { cn } from '@/lib/cn'
import { useEmpresa, empresaDelPapel } from '@/lib/api/empresa'
import type { Orden } from '@/lib/api/pedidos'
import { useTasasCotizacion } from '@/lib/tasasCotizacion'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import { ModalWhatsappCompra } from '@/pages/compras/ModalWhatsappCompra'
import {
  CAMPOS_DETALLE_POR_AMBITO,
  CAMPOS_POR_DEFECTO_POR_MODO,
  CAMPOS_REPORTE_COMPRAS,
  ETIQUETA_TIPO_COMPRA,
  filtrarCreditosCompras,
  filtrarFilasCompras,
  normalizarFilasSoloCreditos,
  procesarFilasCompras,
  resumenCompras,
  type AmbitoCompras,
  type ClaseEstadoCompra,
  type FilaReporteCompras,
  type FiltrosCompras,
  type ModoAgrupacionCompras,
  type OrdenReporteCompras,
  type ResumenReporteCompras,
  type TipoCompra,
} from '@/modules/pedidos/reporte/comprasMoldeable'
import {
  descargarComprasCsv,
  descargarComprasExcel,
  descargarComprasPdf,
  type MetadatosExportacionCompras,
} from '@/modules/pedidos/reporte/exportarComprasMoldeable'
import { cargarDatosReporteCompras, type DatosReporteCompras } from '@/modules/pedidos/reporte/datosReporteCompras'
import {
  descargarResumenOcCsv,
  descargarResumenOcExcel,
  mostrarResumenOcPdf,
  resumenOc,
  textoWhatsappResumenOc,
} from '@/modules/pedidos/reporte/resumenOcPdf'
import {
  cargarDatosPendientesBloques,
  descargarPendientesBloquesCsv,
  descargarPendientesBloquesExcel,
  mostrarPendientesBloquesPdf,
  type AlcancePendientesBloques,
} from '@/modules/pedidos/reporte/reportePendientesBloques'
import { textoWhatsappCompras } from '@/modules/pedidos/reporte/whatsappCompras'

const CLAVE_CAMPOS = 'lacantera.compras.reporte.campos.v1'
const CLAVE_AMBITO = 'lacantera.compras.reporte.ambito.v1'
const CLAVE_AGRUPACION = 'lacantera.compras.reporte.agrupacion.v1'
const CLAVE_FORMATO = 'lacantera.compras.reporte.formato.v1'

type Formato = 'resumen' | 'detallado' | 'hibrido' | 'resumen_oc' | 'pendientes_bloques'

const AMBITOS: { id: AmbitoCompras; icon: string; label: string }[] = [
  { id: 'ordenes', icon: '🧾', label: 'Órdenes de Compra' },
  { id: 'items', icon: '📦', label: 'Ítems' },
  { id: 'creditos', icon: '💳', label: 'Cuentas a Crédito (OC / OS)' },
]

const MODOS: { id: ModoAgrupacionCompras; icon: string; label: string; ambito?: AmbitoCompras }[] = [
  { id: 'departamento', icon: '🏢', label: 'Por Departamento' },
  { id: 'proveedor', icon: '🚚', label: 'Por Proveedor' },
  { id: 'estado', icon: '🗂️', label: 'Por Estado' },
  { id: 'tipo', icon: '🔀', label: 'Por Tipo' },
  { id: 'categoria', icon: '🏷️', label: 'Por Categoría', ambito: 'items' },
  { id: 'producto', icon: '📦', label: 'Por Ítem', ambito: 'items' },
  { id: 'mes', icon: '📅', label: 'Por Mes' },
  { id: 'dia', icon: '📆', label: 'Por Día' },
  { id: 'detallado', icon: '📋', label: 'Detallado' },
]

const FORMATOS: { id: Formato; icon: string; label: string; hint: string }[] = [
  { id: 'resumen', icon: '📊', label: 'Resumen', hint: 'Solo la página de resumen y analítica (PDF, Excel, CSV y WhatsApp).' },
  {
    id: 'detallado',
    icon: '📋',
    label: 'DETALLADO + COTIZACIONES',
    hint: 'Listado completo y ficha por compra o servicio estilo WhatsApp con sus cotizaciones e ítems por proveedor.',
  },
  { id: 'hibrido', icon: '🧩', label: 'Consolidado', hint: 'Resumen ejecutivo + compras pendientes (PDF, Excel, CSV y WhatsApp).' },
  {
    id: 'resumen_oc',
    icon: '📄',
    label: 'Resumen de OC y servicios',
    hint: 'Órdenes de compra, servicios y cuentas a crédito pendientes por pagar (PDF, Excel, CSV y WhatsApp).',
  },
  {
    id: 'pendientes_bloques',
    icon: '📑',
    label: 'Pendientes por pagar (3 bloques)',
    hint: '3 bloques (1. Compras Directas, 2. Órdenes de Compra, 3. Cuentas por Pagar y Servicios) con fecha de solicitud, días de deuda, cuenta, moneda y fichas.',
  },
]

const TIPOS: { id: TipoCompra; label: string }[] = [
  { id: 'orden', label: 'Órdenes' },
  { id: 'directa', label: 'Compras directas' },
  { id: 'servicio', label: 'Servicios' },
]
const ESTADOS: { id: ClaseEstadoCompra; label: string }[] = [
  { id: 'finalizada', label: 'Finalizadas' },
  { id: 'pendiente', label: 'Pendientes' },
]

function hoyVE(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}
function primerDiaMesActual(): string {
  return `${hoyVE().slice(0, 7)}-01`
}
function primerDiaMesAnterior(): string {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - 1)
  return d.toISOString().slice(0, 7) + '-01'
}
function ultimoDiaMesAnterior(): string {
  const d = new Date()
  d.setDate(0)
  return d.toISOString().slice(0, 10)
}
function diasAtras(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}
function primerDiaAnioActual(): string {
  return `${new Date().getFullYear()}-01-01`
}

function leerPrefs() {
  let ambito: AmbitoCompras = 'ordenes'
  try {
    const a = localStorage.getItem(CLAVE_AMBITO) as AmbitoCompras
    if (a && AMBITOS.some((x) => x.id === a)) ambito = a
  } catch {
    /* default */
  }
  let agrupacion: ModoAgrupacionCompras = 'departamento'
  try {
    const a = localStorage.getItem(CLAVE_AGRUPACION) as ModoAgrupacionCompras
    if (a && MODOS.some((x) => x.id === a)) agrupacion = a
  } catch {
    /* default */
  }
  let formato: Formato = 'hibrido'
  try {
    const f = localStorage.getItem(CLAVE_FORMATO) as Formato
    if (f && FORMATOS.some((x) => x.id === f)) formato = f
  } catch {
    /* default */
  }
  let campos = CAMPOS_POR_DEFECTO_POR_MODO[agrupacion]
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE_CAMPOS) ?? 'null')
    if (Array.isArray(c) && c.length) campos = c
  } catch {
    /* default */
  }
  return { ambito, agrupacion, formato, campos }
}

const fmtUsd = (v: number) => `$ ${v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtBs = (v: number) => `Bs ${v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtNum = (v: number) => v.toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
const claveOrdenFila = (f: FilaReporteCompras) => f.id.replace(/^cred-/, '').replace(/-\d+$/, '')

interface Props {
  onClose: () => void
  ordenes?: readonly Orden[]
  onCierreDiario?: () => void
}

export function ReporteComprasModal({ onClose, ordenes, onCierreDiario }: Props) {
  const prefs = useMemo(() => leerPrefs(), [])
  const { data: empresa } = useEmpresa()
  const papel = empresaDelPapel(empresa)
  const { tasas } = useTasasCotizacion(false)

  const [desde, setDesde] = useState<string>(primerDiaMesActual())
  const [hasta, setHasta] = useState<string>(hoyVE())
  const [ambito, setAmbito] = useState<AmbitoCompras>(prefs.ambito)
  const [agrupacion, setAgrupacion] = useState<ModoAgrupacionCompras>(prefs.agrupacion)
  const [formato, setFormato] = useState<Formato>(prefs.formato)
  const [marcados, setMarcados] = useState<string[]>(prefs.campos)
  const [mostrarUsd, setMostrarUsd] = useState(true)
  const [mostrarBs, setMostrarBs] = useState(true)
  const [incluirCreditos, setIncluirCreditos] = useState(true)
  const [ordenarPor, setOrdenarPor] = useState<OrdenReporteCompras>('monto')
  const [ordenRanking, setOrdenRanking] = useState<'desc' | 'asc'>('desc')
  const [orientacion, setOrientacion] = useState<'landscape' | 'portrait'>('landscape')
  const [verWhatsapp, setVerWhatsapp] = useState(false)

  // Filtros (vacío = todos)
  const [departamentosSel, setDepartamentosSel] = useState<string[]>([])
  const [proveedoresSel, setProveedoresSel] = useState<string[]>([])
  const [categoriasSel, setCategoriasSel] = useState<string[]>([])
  const [estadosSel, setEstadosSel] = useState<ClaseEstadoCompra[]>([])
  const [tiposSel, setTiposSel] = useState<TipoCompra[]>([])
  const [seccionFiltro, setSeccionFiltro] = useState<'departamentos' | 'proveedores' | 'categorias' | 'estados' | 'tipos'>('departamentos')

  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState<'pdf' | 'xlsx' | 'csv' | null>(null)
  const [datos, setDatos] = useState<DatosReporteCompras | null>(null)
  const [soloOrdenesIds, setSoloOrdenesIds] = useState<Set<string> | null>(null)
  const [busquedaOrdenes, setBusquedaOrdenes] = useState('')
  const [filtrarPendientesPorFecha, setFiltrarPendientesPorFecha] = useState(false)
  const [filtroTipoDetallado, setFiltroTipoDetallado] = useState<'todas' | 'orden' | 'servicio'>('todas')
  const [alcanceBloques, setAlcanceBloques] = useState<AlcancePendientesBloques>('todas')

  useEffect(() => {
    setSoloOrdenesIds(null)
  }, [desde, hasta, filtrarPendientesPorFecha, filtroTipoDetallado])

  useEffect(() => {
    let cancelado = false
    async function cargar() {
      setCargando(true)
      try {
        const d = await cargarDatosReporteCompras(desde, hasta, {
          ordenes,
          tasaBcv: tasas.USD_BCV > 0 ? tasas.USD_BCV : undefined,
        })
        if (!cancelado) setDatos(d)
      } catch (e) {
        if (!cancelado) toast(mensajeDe(e, 'No se pudieron cargar las compras'), 'error')
      } finally {
        if (!cancelado) setCargando(false)
      }
    }
    void cargar()
    return () => {
      cancelado = true
    }
  }, [desde, hasta, ordenes, tasas.USD_BCV])

  const filasOrdenes = datos?.filasOrdenes ?? []
  const filasItems = datos?.filasItems ?? []
  const creditosCompras = datos?.creditosCompras ?? []
  const tasaBcv = datos?.tasaBcv || tasas.USD_BCV || 0

  const filtrosBase: FiltrosCompras = useMemo(
    () => ({
      departamentosSel: departamentosSel.length ? departamentosSel : undefined,
      proveedoresSel: proveedoresSel.length ? proveedoresSel : undefined,
      estadosSel: estadosSel.length ? estadosSel : undefined,
      tiposSel: tiposSel.length ? tiposSel : undefined,
    }),
    [departamentosSel, proveedoresSel, estadosSel, tiposSel],
  )

  const resumenPendientes = useMemo(() => resumenOc(datos?.filasComprasPorPagar ?? []), [datos?.filasComprasPorPagar])
  const periodoResumenOc = `Pendientes por pagar al ${hoyVE().split('-').reverse().join('/')}`
  const hayDatosResumenOc = resumenPendientes.ordenes.length > 0 || resumenPendientes.servicios.length > 0

  const filasPendientesBloques = useMemo(() => {
    const directasPend = filasOrdenes.filter((f) => f.tipo_compra === 'directa' && f.clase_estado === 'pendiente')
    const todas = [...(datos?.filasComprasPorPagar ?? []), ...directasPend]
    return [...new Map(todas.map((f) => [f.id, f])).values()]
  }, [datos?.filasComprasPorPagar, filasOrdenes])

  const filasPendientesBloquesComprasCount = useMemo(
    () => filasPendientesBloques.filter((f) => f.tipo_compra !== 'servicio' && !/^CS-|^OS-|^SD-/i.test(f.codigo)).length,
    [filasPendientesBloques],
  )
  const filasPendientesBloquesServiciosCount = useMemo(
    () => filasPendientesBloques.filter((f) => f.tipo_compra === 'servicio' || /^CS-|^OS-|^SD-/i.test(f.codigo)).length,
    [filasPendientesBloques],
  )
  const hayDatosPendientesBloques =
    alcanceBloques === 'compras'
      ? filasPendientesBloquesComprasCount > 0 || creditosCompras.some((c) => c.tipo !== 'OS')
      : alcanceBloques === 'servicios'
        ? filasPendientesBloquesServiciosCount > 0 || creditosCompras.some((c) => c.tipo === 'OS')
        : filasPendientesBloques.length > 0 || creditosCompras.length > 0

  const creditosActivos = ambito === 'creditos' || incluirCreditos

  const filasSoloCreditos = useMemo(() => normalizarFilasSoloCreditos(creditosCompras), [creditosCompras])
  const filasPendientesPorPagarTodas = useMemo(() => {
    const unicas = [...new Map((datos?.filasComprasPorPagar ?? []).map((f) => [f.id, f])).values()]
    return unicas.filter((f) => f.tipo_compra === 'orden' || f.tipo_compra === 'servicio')
  }, [datos?.filasComprasPorPagar])
  const filasPendientesPorPagarRango = useMemo(
    () =>
      filasPendientesPorPagarTodas.filter(
        (f) => (!desde || !f.fecha || f.fecha >= desde) && (!hasta || !f.fecha || f.fecha <= hasta),
      ),
    [filasPendientesPorPagarTodas, desde, hasta],
  )
  const filasPendientesDetalladoBase = filtrarPendientesPorFecha ? filasPendientesPorPagarRango : filasPendientesPorPagarTodas
  const filasPendientesOcCount = useMemo(
    () => filasPendientesDetalladoBase.filter((f) => f.tipo_compra === 'orden').length,
    [filasPendientesDetalladoBase],
  )
  const filasPendientesOsCount = useMemo(
    () => filasPendientesDetalladoBase.filter((f) => f.tipo_compra === 'servicio').length,
    [filasPendientesDetalladoBase],
  )
  const filasPendientesDetallado = useMemo(() => {
    if (filtroTipoDetallado === 'todas') return filasPendientesDetalladoBase
    return filasPendientesDetalladoBase.filter((f) => f.tipo_compra === filtroTipoDetallado)
  }, [filasPendientesDetalladoBase, filtroTipoDetallado])

  const filasDetalle =
    formato === 'detallado'
      ? filasPendientesDetallado
      : ambito === 'creditos'
        ? filasSoloCreditos
        : ambito === 'ordenes'
          ? filasOrdenes
          : filasItems

  const filtradasBase = useMemo(
    () =>
      filtrarFilasCompras(filasDetalle, {
        ...filtrosBase,
        categoriasSel: ambito === 'items' && formato !== 'detallado' && categoriasSel.length ? categoriasSel : undefined,
      }),
    [filasDetalle, filtrosBase, categoriasSel, ambito, formato],
  )

  const ordenesDisponibles = useMemo(() => {
    const mapa = new Map<
      string,
      { key: string; codigo: string; fecha: string; proveedor: string; departamento: string; estado: string; tipo: TipoCompra; montoUsd: number }
    >()
    for (const f of filtradasBase) {
      const key = claveOrdenFila(f)
      const prev = mapa.get(key)
      if (prev) {
        if (ambito === 'items') prev.montoUsd += f.monto_usd
      } else {
        mapa.set(key, {
          key,
          codigo: f.codigo,
          fecha: f.fecha,
          proveedor: f.proveedor,
          departamento: f.departamento,
          estado: f.estado_rotulo,
          tipo: f.tipo_compra,
          montoUsd: f.monto_usd,
        })
      }
    }
    return [...mapa.values()].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || b.codigo.localeCompare(a.codigo))
  }, [filtradasBase, ambito])

  const ordenesFiltradasBuscador = useMemo(() => {
    const q = busquedaOrdenes.trim().toLowerCase()
    if (!q) return ordenesDisponibles
    return ordenesDisponibles.filter(
      (o) =>
        o.codigo.toLowerCase().includes(q) ||
        o.proveedor.toLowerCase().includes(q) ||
        o.departamento.toLowerCase().includes(q) ||
        o.estado.toLowerCase().includes(q) ||
        o.fecha.includes(q),
    )
  }, [ordenesDisponibles, busquedaOrdenes])

  const filtradas = useMemo(() => {
    if (formato !== 'detallado' || soloOrdenesIds === null) return filtradasBase
    return filtradasBase.filter((f) => soloOrdenesIds.has(claveOrdenFila(f)))
  }, [filtradasBase, formato, soloOrdenesIds])

  const toggleOrdenSeleccionada = (key: string) => {
    setSoloOrdenesIds((prev) => {
      const base = prev === null ? new Set(ordenesDisponibles.map((o) => o.key)) : new Set(prev)
      if (base.has(key)) base.delete(key)
      else base.add(key)
      return base.size === ordenesDisponibles.length ? null : base
    })
  }

  const cantidadOrdenesSel =
    soloOrdenesIds === null ? ordenesDisponibles.length : ordenesDisponibles.filter((o) => soloOrdenesIds.has(o.key)).length

  const resumen: ResumenReporteCompras = useMemo(() => {
    if (formato === 'detallado') {
      const ordPend = filtradas.map((f) => ({ ...f, clase_estado: 'pendiente' as const }))
      const idsActivos = new Set(filtradas.map(claveOrdenFila))
      const itFilt = filtrarFilasCompras(filasItems, {
        ...filtrosBase,
        categoriasSel: categoriasSel.length ? categoriasSel : undefined,
      }).filter((f) => idsActivos.has(claveOrdenFila(f)))
      const cot = departamentosSel.length ? (datos?.cotizaciones ?? []).filter((c) => departamentosSel.includes(c.departamento)) : datos?.cotizaciones ?? []
      const credFilt = creditosActivos
        ? filtrarCreditosCompras(creditosCompras, filtrosBase).filter((c) => idsActivos.has(c.id.replace(/^cred-/, '')))
        : []
      return resumenCompras(ordPend, itFilt, cot, tasaBcv, credFilt)
    }
    const ordFilt = filtrarFilasCompras(filasOrdenes, filtrosBase)
    const itFilt = filtrarFilasCompras(filasItems, {
      ...filtrosBase,
      categoriasSel: categoriasSel.length ? categoriasSel : undefined,
    })
    const cot = departamentosSel.length ? (datos?.cotizaciones ?? []).filter((c) => departamentosSel.includes(c.departamento)) : datos?.cotizaciones ?? []
    const credFilt = creditosActivos ? filtrarCreditosCompras(creditosCompras, filtrosBase) : []
    return resumenCompras(ordFilt, itFilt, cot, tasaBcv, credFilt)
  }, [formato, filtradas, filasItems, filtrosBase, categoriasSel, departamentosSel, datos, creditosActivos, creditosCompras, tasaBcv, filasOrdenes])

  const resumenMostrado: ResumenReporteCompras = useMemo(() => {
    if (ordenRanking === 'desc') return resumen
    return {
      ...resumen,
      rankingDeptoGasto: [...resumen.rankingDeptoGasto].reverse(),
      rankingDeptoCotizaciones: [...resumen.rankingDeptoCotizaciones].reverse(),
    }
  }, [resumen, ordenRanking])

  const { filas } = useMemo(
    () => procesarFilasCompras(filtradas, agrupacion, { ordenarPor, ambito }),
    [filtradas, agrupacion, ordenarPor, ambito],
  )

  const catalogos = useMemo(() => {
    const cuenta = (vals: string[]) => {
      const m = new Map<string, number>()
      for (const v of vals) if (v) m.set(v, (m.get(v) || 0) + 1)
      return Array.from(m.entries())
        .map(([nombre, count]) => ({ nombre, count }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    }
    return {
      departamentos: cuenta([...filasOrdenes.map((f) => f.departamento), ...creditosCompras.map((c) => c.departamento)]),
      proveedores: cuenta([...filasOrdenes.map((f) => f.proveedor), ...creditosCompras.map((c) => c.proveedor)].filter((p) => p !== '—')),
      categorias: cuenta(filasItems.map((f) => f.categoria)),
    }
  }, [filasOrdenes, filasItems, creditosCompras])

  const columnasAmbito = useMemo(
    () => CAMPOS_REPORTE_COMPRAS.filter((c) => !c.ambito || c.ambito === 'ambos' || c.ambito === ambito),
    [ambito],
  )
  const marcadosVisibles = useMemo(
    () => marcados.filter((c) => columnasAmbito.some((col) => col.clave === c)),
    [marcados, columnasAmbito],
  )
  const modosDisponibles = MODOS.filter((m) => !m.ambito || m.ambito === ambito)

  const cambiarAmbito = (nuevo: AmbitoCompras) => {
    setAmbito(nuevo)
    const modo = MODOS.find((m) => m.id === agrupacion)
    if (modo?.ambito && modo.ambito !== nuevo) {
      const base: ModoAgrupacionCompras = 'departamento'
      setAgrupacion(base)
      setMarcados(CAMPOS_POR_DEFECTO_POR_MODO[base])
    }
  }
  const cambiarAgrupacion = (modo: ModoAgrupacionCompras) => {
    setAgrupacion(modo)
    setMarcados(modo === 'detallado' ? CAMPOS_DETALLE_POR_AMBITO[ambito] : CAMPOS_POR_DEFECTO_POR_MODO[modo])
  }
  const alternarColumna = (clave: string) =>
    setMarcados((prev) => (prev.includes(clave) ? prev.filter((c) => c !== clave) : [...prev, clave]))
  const toggleFiltro = <T extends string>(setLista: React.Dispatch<React.SetStateAction<T[]>>, item: T) =>
    setLista((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]))
  const filtroActivo = (lista: readonly string[], item: string) => lista.length === 0 || lista.includes(item)

  const hayFiltros = departamentosSel.length || proveedoresSel.length || categoriasSel.length || estadosSel.length || tiposSel.length
  const limpiarFiltros = () => {
    setDepartamentosSel([])
    setProveedoresSel([])
    setCategoriasSel([])
    setEstadosSel([])
    setTiposSel([])
  }

  const subtituloFiltros = useMemo(() => {
    const partes: string[] = []
    if (formato === 'detallado' && filtroTipoDetallado !== 'todas') {
      partes.push(filtroTipoDetallado === 'orden' ? 'Solo Órdenes de Compra' : 'Solo Órdenes de Servicio')
    }
    if (departamentosSel.length) partes.push(departamentosSel.length === 1 ? departamentosSel[0] : `${departamentosSel.length} departamentos`)
    if (proveedoresSel.length) partes.push(proveedoresSel.length === 1 ? proveedoresSel[0] : `${proveedoresSel.length} proveedores`)
    if (categoriasSel.length) partes.push(categoriasSel.length === 1 ? categoriasSel[0] : `${categoriasSel.length} categorías`)
    if (estadosSel.length) partes.push(estadosSel.map((e) => ESTADOS.find((x) => x.id === e)?.label ?? e).join('/'))
    if (tiposSel.length) partes.push(tiposSel.map((t) => ETIQUETA_TIPO_COMPRA[t]).join('/'))
    return partes.length ? `Filtros: ${partes.join(' · ')}` : undefined
  }, [formato, filtroTipoDetallado, departamentosSel, proveedoresSel, categoriasSel, estadosSel, tiposSel])

  const dinero = (usd: number, bs: number) =>
    mostrarUsd && mostrarBs ? `${fmtUsd(usd)} · ${fmtBs(bs)}` : mostrarUsd ? fmtUsd(usd) : fmtBs(bs)

  const sinDatosExportar =
    formato === 'resumen_oc'
      ? !hayDatosResumenOc
      : formato === 'pendientes_bloques'
        ? !hayDatosPendientesBloques
        : ambito === 'creditos'
          ? false
          : resumen.totalCompras === 0 && resumen.creditosCount === 0
  const sinDatosCsv =
    formato === 'resumen_oc'
      ? !hayDatosResumenOc
      : formato === 'pendientes_bloques'
        ? !hayDatosPendientesBloques
        : filas.length === 0 && filtradas.length === 0

  const metaDe = (): MetadatosExportacionCompras => ({
    desde,
    hasta,
    ambito,
    agrupacion,
    formato: formato === 'resumen_oc' || formato === 'pendientes_bloques' ? 'resumen' : formato,
    subtituloFiltros,
    mostrarUsd,
    mostrarBs,
    tasaBcv,
    orientacion,
    incluirCreditos: creditosActivos,
    empresaNombre: papel.razonSocial,
    empresaRif: papel.rif,
    empresaActividad: papel.actividad,
    empresaDomicilio: papel.domicilio,
  })

  const descargar = async (fmt: 'pdf' | 'xlsx' | 'csv') => {
    if (formato === 'pendientes_bloques') {
      if (!hayDatosPendientesBloques) {
        toast('No hay compras ni cuentas pendientes por pagar.', 'warning')
        return
      }
      setOcupado(fmt)
      try {
        localStorage.setItem(CLAVE_FORMATO, formato)
      } catch {
        /* no crítico */
      }
      try {
        const bloques = await cargarDatosPendientesBloques(filasPendientesBloques, creditosCompras, tasaBcv, {
          alcance: alcanceBloques,
          incluirFichas: fmt === 'pdf',
          empresaNombre: papel.razonSocial,
          empresaRif: papel.rif,
        })
        if (fmt === 'pdf') await mostrarPendientesBloquesPdf(bloques)
        else if (fmt === 'xlsx') await descargarPendientesBloquesExcel(bloques)
        else descargarPendientesBloquesCsv(bloques)
      } catch (e) {
        toast(mensajeDe(e, 'No se pudo generar el reporte de pendientes por pagar (3 bloques)'), 'error')
      } finally {
        setOcupado(null)
      }
      return
    }

    if (formato === 'resumen_oc') {
      const filasOc = datos?.filasComprasPorPagar ?? []
      if (!hayDatosResumenOc) {
        toast('No hay órdenes de compra ni servicios pendientes por pagar.', 'warning')
        return
      }
      setOcupado(fmt)
      try {
        localStorage.setItem(CLAVE_FORMATO, formato)
      } catch {
        /* no crítico */
      }
      try {
        if (fmt === 'pdf') await mostrarResumenOcPdf(filasOc, periodoResumenOc, { razonSocial: papel.razonSocial, rif: papel.rif })
        else if (fmt === 'xlsx') await descargarResumenOcExcel(filasOc, periodoResumenOc, tasaBcv, papel.razonSocial)
        else descargarResumenOcCsv(filasOc, tasaBcv)
      } catch (e) {
        toast(mensajeDe(e, 'No se pudo generar el Resumen de OC y servicios'), 'error')
      } finally {
        setOcupado(null)
      }
      return
    }

    if (!mostrarUsd && !mostrarBs) {
      toast('Deja encendida al menos una moneda ($ o Bs).', 'warning')
      return
    }
    if (formato !== 'resumen' && ambito !== 'creditos' && marcadosVisibles.length === 0) {
      toast('Marca al menos una columna para el listado.', 'warning')
      return
    }
    if (fmt === 'csv' ? sinDatosCsv : fmt === 'xlsx' && ambito === 'creditos' ? resumen.creditosCount === 0 : sinDatosExportar) {
      toast('No hay compras ni cuentas a crédito con los filtros seleccionados.', 'warning')
      return
    }
    setOcupado(fmt)
    try {
      localStorage.setItem(CLAVE_CAMPOS, JSON.stringify(marcados))
      localStorage.setItem(CLAVE_AMBITO, ambito)
      localStorage.setItem(CLAVE_AGRUPACION, agrupacion)
      localStorage.setItem(CLAVE_FORMATO, formato)
    } catch {
      /* no crítico */
    }
    const meta = metaDe()
    try {
      if (fmt === 'pdf') await descargarComprasPdf(filtradas, resumenMostrado, marcados, meta)
      else if (fmt === 'xlsx') await descargarComprasExcel(filas, resumenMostrado, marcados, meta)
      else descargarComprasCsv(filas.length ? filas : filtradas, marcados, meta)
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo generar la exportación'), 'error')
    } finally {
      setOcupado(null)
    }
  }

  const textoWsp = useMemo(
    () =>
      formato === 'resumen_oc'
        ? textoWhatsappResumenOc(datos?.filasComprasPorPagar ?? [], periodoResumenOc, tasaBcv, papel.razonSocial)
        : textoWhatsappCompras(resumenMostrado, {
            desde,
            hasta,
            mostrarUsd,
            mostrarBs,
            tasaBcv,
            incluirCreditos: creditosActivos,
            mostrarCeroCreditos: creditosActivos,
            soloCreditos: ambito === 'creditos',
            empresaNombre: papel.razonSocial,
          }),
    [formato, datos?.filasComprasPorPagar, periodoResumenOc, resumenMostrado, desde, hasta, mostrarUsd, mostrarBs, tasaBcv, creditosActivos, ambito, papel.razonSocial],
  )

  const renderPills = (
    items: { nombre: string; count: number }[],
    lista: string[],
    setLista: React.Dispatch<React.SetStateAction<string[]>>,
    vacio: string,
  ) => (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-ink/60 text-xs">{lista.length === 0 ? 'Todos incluidos' : `${lista.length} seleccionado(s)`}</span>
        <Button size="sm" variant="ghost" onClick={() => setLista([])}>
          Todos
        </Button>
      </div>
      <div className="flex max-h-[150px] flex-wrap gap-1.5 overflow-y-auto py-0.5">
        {!items.length && <span className="text-ink/55 text-xs">{vacio}</span>}
        {items.map((it) => {
          const activo = filtroActivo(lista, it.nombre)
          return (
            <button
              key={it.nombre}
              type="button"
              onClick={() => toggleFiltro(setLista, it.nombre)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors',
                activo
                  ? 'border-tierra-600/50 bg-tierra-600/12 text-ink font-medium'
                  : 'border-hairline bg-surface text-ink/60 hover:bg-ink/5',
              )}
            >
              <input type="checkbox" checked={activo} readOnly className="pointer-events-none accent-tierra-600" />
              <span>{it.nombre}</span>
              <span className="text-ink/50 text-[11px]">({it.count})</span>
            </button>
          )
        })}
      </div>
    </div>
  )

  const renderChips = <T extends string>(opts: { id: T; label: string }[], lista: T[], setLista: React.Dispatch<React.SetStateAction<T[]>>) => (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-ink/60 text-xs">{lista.length === 0 ? 'Todos incluidos' : `${lista.length} seleccionado(s)`}</span>
        <Button size="sm" variant="ghost" onClick={() => setLista([])}>
          Todos
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {opts.map((o) => {
          const activo = filtroActivo(lista, o.id)
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => toggleFiltro(setLista, o.id)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors',
                activo
                  ? 'border-tierra-600/50 bg-tierra-600/12 text-ink font-medium'
                  : 'border-hairline bg-surface text-ink/60 hover:bg-ink/5',
              )}
            >
              <input type="checkbox" checked={activo} readOnly className="pointer-events-none accent-tierra-600" />
              <span>{o.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )

  const incluyeDetalle = formato !== 'resumen'
  const opcionBtn = (activo: boolean) =>
    cn(
      'inline-flex cursor-pointer items-center gap-1 rounded-[7px] border px-2.5 py-1 text-xs font-medium transition-colors',
      activo
        ? 'border-tierra-600 bg-tierra-600 text-white shadow-sm'
        : 'border-hairline bg-surface text-ink/75 hover:bg-ink/5 hover:text-ink',
    )
  const pillBtn = (activo: boolean) =>
    cn(
      'inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
      activo
        ? 'border-tierra-600 bg-tierra-600 text-white shadow-sm'
        : 'border-hairline bg-surface text-ink/75 hover:bg-ink/5 hover:text-ink',
    )

  return (
    <>
      <Modal
        abierto
        onCerrar={onClose}
        titulo="📄 Reporte de Compras"
        ancho="xl"
        acciones={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="text-ink/60 text-xs">
              {cargando
                ? 'Cargando datos…'
                : `${resumen.totalCompras} compra(s) · ${filas.length} fila(s)${incluirCreditos && resumen.creditosCount > 0 ? ` · ${resumen.creditosCount} a crédito (OC/OS)` : ''}`}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {onCierreDiario ? (
                <Button variant="ghost" size="sm" onClick={onCierreDiario}>
                  📊 Cierre diario
                </Button>
              ) : null}
              <Button variant="ghost" size="sm" onClick={onClose} disabled={!!ocupado}>
                Cerrar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void descargar('csv')}
                disabled={!!ocupado || cargando || sinDatosCsv}
              >
                {ocupado === 'csv' ? 'Generando…' : '📝 CSV'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void descargar('xlsx')}
                disabled={!!ocupado || cargando || sinDatosExportar}
              >
                {ocupado === 'xlsx' ? 'Generando…' : '📊 Excel'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setVerWhatsapp(true)}
                disabled={!!ocupado || cargando || sinDatosExportar}
              >
                💬 WhatsApp
              </Button>
              <Button
                size="sm"
                onClick={() => void descargar('pdf')}
                disabled={!!ocupado || cargando || sinDatosExportar}
              >
                {ocupado === 'pdf' ? 'Generando…' : '📄 PDF'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          {/* Ámbito del reporte */}
          <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
            <div className="text-ink mb-2 text-[13px] font-semibold">🧭 Ámbito del reporte</div>
            <div className="flex flex-wrap gap-1.5">
              {AMBITOS.map((a) => (
                <button key={a.id} type="button" className={opcionBtn(ambito === a.id)} onClick={() => cambiarAmbito(a.id)}>
                  <span>{a.icon}</span>
                  <span>{a.label}</span>
                </button>
              ))}
            </div>
            <p className="text-ink/60 mt-1.5 text-xs italic">
              {ambito === 'creditos'
                ? 'Exclusivamente las Órdenes de Compra (OC) y Órdenes de Servicio (OS) con cuenta a crédito abierta.'
                : ambito === 'ordenes'
                  ? 'Una fila por compra (órdenes, compras directas y servicios directos) + cuentas a crédito OC y OS.'
                  : 'Una fila por ítem de orden (para categorías de inventario e ítem más comprado).'}
            </p>
          </section>

          {/* Rango de Fechas */}
          <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink text-[13px] font-semibold">📅 Rango de Fechas</span>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => { setDesde(hoyVE()); setHasta(hoyVE()) }}>Hoy</Button>
                <Button size="sm" variant="ghost" onClick={() => { setDesde(primerDiaMesActual()); setHasta(hoyVE()) }}>Este mes</Button>
                <Button size="sm" variant="ghost" onClick={() => { setDesde(primerDiaMesAnterior()); setHasta(ultimoDiaMesAnterior()) }}>Mes anterior</Button>
                <Button size="sm" variant="ghost" onClick={() => { setDesde(diasAtras(30)); setHasta(hoyVE()) }}>Últimos 30d</Button>
                <Button size="sm" variant="ghost" onClick={() => { setDesde(primerDiaAnioActual()); setHasta(hoyVE()) }}>Este año</Button>
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-[180px]">
                <FechaCalendario label="Desde" valor={desde} onCambio={setDesde} permitirLimpiar={false} />
              </div>
              <div className="w-[180px]">
                <FechaCalendario label="Hasta" valor={hasta} onCambio={setHasta} permitirLimpiar={false} />
              </div>
              {tasaBcv > 0 ? (
                <span className="text-ink/60 ml-auto text-xs tabular-nums">Tasa BCV: Bs {fmtNum(tasaBcv)} / $</span>
              ) : null}
            </div>
          </section>

          {/* Formato */}
          <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
            <div className="text-ink mb-2 text-[13px] font-semibold">🧩 Formato</div>
            <div className="flex flex-wrap gap-1.5">
              {FORMATOS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  title={f.hint}
                  className={opcionBtn(formato === f.id)}
                  onClick={() => setFormato(f.id)}
                >
                  <span>{f.icon}</span>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
            <p className="text-ink/60 mt-1.5 text-xs italic">{FORMATOS.find((f) => f.id === formato)?.hint}</p>

            {/* 4 mini-tarjetas de resumen de pendientes por pagar (OC y servicios) */}
            <div className="mt-2.5 flex flex-wrap gap-2">
              <div className="border-hairline bg-surface min-w-[115px] rounded-md border px-3 py-2">
                <div className="text-ink/55 text-[11px]">Total de OC</div>
                <strong className="text-ink text-sm tabular-nums">{resumenPendientes.ordenes.length}</strong>
              </div>
              <div className="border-hairline bg-surface min-w-[130px] rounded-md border px-3 py-2">
                <div className="text-ink/55 text-[11px]">Total OC ($)</div>
                <strong className="text-ink text-sm tabular-nums">{fmtUsd(resumenPendientes.totalOcUsd)}</strong>
              </div>
              <div className="border-hairline bg-surface min-w-[125px] rounded-md border px-3 py-2">
                <div className="text-ink/55 text-[11px]">Total de servicios</div>
                <strong className="text-ink text-sm tabular-nums">{resumenPendientes.servicios.length}</strong>
              </div>
              <div className="border-hairline bg-surface min-w-[135px] rounded-md border px-3 py-2">
                <div className="text-ink/55 text-[11px]">Total servicios ($)</div>
                <strong className="text-ink text-sm tabular-nums">{fmtUsd(resumenPendientes.totalServiciosUsd)}</strong>
              </div>
            </div>

            {formato === 'pendientes_bloques' ? (
              <div className="border-hairline mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-dashed pt-2.5">
                <span className="text-ink/60 text-xs font-semibold">Separar reporte por:</span>
                <button type="button" className={opcionBtn(alcanceBloques === 'todas')} onClick={() => setAlcanceBloques('todas')}>
                  📋 Todas ({filasPendientesBloques.length})
                </button>
                <button type="button" className={opcionBtn(alcanceBloques === 'compras')} onClick={() => setAlcanceBloques('compras')}>
                  🧾 Solo Compras ({filasPendientesBloquesComprasCount})
                </button>
                <button type="button" className={opcionBtn(alcanceBloques === 'servicios')} onClick={() => setAlcanceBloques('servicios')}>
                  🛠️ Solo Servicios ({filasPendientesBloquesServiciosCount})
                </button>
                <span className="text-ink/55 ml-auto text-[11px]">
                  En PDF incluye fichas estilo WhatsApp + todas las cotizaciones.
                </span>
              </div>
            ) : null}
          </section>

          {/* Selector dinámico de órdenes cuando se elige DETALLADO + COTIZACIONES */}
          {formato === 'detallado' ? (
            <section className="border-tierra-600/45 bg-canvas/55 rounded-lg border p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink flex items-center gap-2 text-[13px] font-semibold">
                  ☑️ OC y CS pendientes por pagar en DETALLADO + COTIZACIONES
                  <span className="bg-tierra-600/15 text-tierra-700 dark:text-tierra-300 rounded-full px-2 py-0.5 text-[11px] font-bold">
                    {cantidadOrdenesSel} de {ordenesDisponibles.length}
                  </span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    className={opcionBtn(!filtrarPendientesPorFecha)}
                    onClick={() => setFiltrarPendientesPorFecha(false)}
                  >
                    Todas ({filasPendientesPorPagarTodas.length})
                  </button>
                  <button
                    type="button"
                    className={opcionBtn(filtrarPendientesPorFecha)}
                    onClick={() => setFiltrarPendientesPorFecha(true)}
                  >
                    📅 Solo del rango ({filasPendientesPorPagarRango.length})
                  </button>
                  <Button size="sm" variant="ghost" onClick={() => setSoloOrdenesIds(null)}>Marcar todas</Button>
                  <Button size="sm" variant="ghost" onClick={() => setSoloOrdenesIds(new Set())}>Ninguna</Button>
                </div>
              </div>

              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="text-ink/60 text-xs font-semibold">Separar por:</span>
                <button type="button" className={opcionBtn(filtroTipoDetallado === 'todas')} onClick={() => setFiltroTipoDetallado('todas')}>
                  📋 Todas ({filasPendientesDetalladoBase.length})
                </button>
                <button type="button" className={opcionBtn(filtroTipoDetallado === 'orden')} onClick={() => setFiltroTipoDetallado('orden')}>
                  🧾 Órdenes de Compra ({filasPendientesOcCount})
                </button>
                <button type="button" className={opcionBtn(filtroTipoDetallado === 'servicio')} onClick={() => setFiltroTipoDetallado('servicio')}>
                  🛠️ Órdenes de Servicio ({filasPendientesOsCount})
                </button>
              </div>

              <input
                type="search"
                className="border-hairline bg-surface text-ink placeholder:text-ink/40 mb-2 h-10 w-full rounded-lg border px-3 text-xs outline-none focus:border-tierra-600"
                aria-label="Buscar órdenes y servicios por código, proveedor, departamento o estado"
                placeholder="🔍 Buscar por código, proveedor, departamento o estado…"
                value={busquedaOrdenes}
                onChange={(e) => setBusquedaOrdenes(e.target.value)}
              />

              {cargando ? (
                <Cargando compacto texto="Cargando órdenes…" />
              ) : ordenesFiltradasBuscador.length === 0 ? (
                <div className="text-ink/55 py-2 text-xs">No hay órdenes que coincidan con el rango o búsqueda.</div>
              ) : (
                <div className="flex max-h-[210px] flex-col gap-1 overflow-y-auto pr-0.5">
                  {ordenesFiltradasBuscador.map((ord) => {
                    const marcado = soloOrdenesIds === null || soloOrdenesIds.has(ord.key)
                    return (
                      <label
                        key={ord.key}
                        className={cn(
                          'flex cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs',
                          marcado ? 'border-tierra-600/45 bg-tierra-600/8' : 'border-hairline bg-surface',
                        )}
                      >
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={marcado}
                            onChange={() => toggleOrdenSeleccionada(ord.key)}
                            className="accent-tierra-600"
                          />
                          <strong className="text-tierra-700 dark:text-tierra-300 font-mono whitespace-nowrap">{ord.codigo}</strong>
                          <span className="text-ink/55 whitespace-nowrap">{ord.fecha || '—'}</span>
                          <span className="text-ink truncate">{ord.proveedor}</span>
                          <span className="text-ink/50 truncate text-[11px]">· {ord.departamento}</span>
                        </span>
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className="bg-ink/6 text-ink/70 rounded px-1.5 py-0.5 text-[10px]">{ord.estado}</span>
                          <strong className="text-success font-mono">{fmtUsd(ord.montoUsd)}</strong>
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
              {soloOrdenesIds !== null && cantidadOrdenesSel === 0 ? (
                <div className="text-warning mt-1.5 text-xs">⚠️ Selecciona al menos una orden o presiona «Marcar todas».</div>
              ) : null}
            </section>
          ) : null}

          {/* Dimensión del listado */}
          {incluyeDetalle ? (
            <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
              <div className="text-ink mb-2 text-[13px] font-semibold">🎯 Dimensión del listado (Agrupar por)</div>
              <div className="flex flex-wrap gap-1.5">
                {modosDisponibles.map((m) => (
                  <button key={m.id} type="button" className={opcionBtn(agrupacion === m.id)} onClick={() => cambiarAgrupacion(m.id)}>
                    <span>{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {/* Filtros */}
          <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink text-[13px] font-semibold">🔍 Filtros</span>
              {hayFiltros ? (
                <Button size="sm" variant="ghost" onClick={limpiarFiltros}>
                  ↺ Restablecer filtros
                </Button>
              ) : null}
            </div>
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {(
                [
                  ['departamentos', '🏢 Departamentos', departamentosSel],
                  ['proveedores', '🚚 Proveedores', proveedoresSel],
                  ...(ambito === 'items' ? ([['categorias', '🏷️ Categorías', categoriasSel]] as const) : []),
                  ['estados', '🗂️ Estados', estadosSel],
                  ['tipos', '🔀 Tipos', tiposSel],
                ] as const
              ).map(([id, label, sel]) => (
                <button
                  key={id}
                  type="button"
                  className={pillBtn(seccionFiltro === id)}
                  onClick={() => setSeccionFiltro(id)}
                >
                  <span>{label}</span>
                  {sel.length > 0 ? (
                    <span className="bg-surface text-ink ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold">
                      {sel.length}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
            <div className="border-hairline border-t pt-2.5">
              {seccionFiltro === 'departamentos' &&
                renderPills(catalogos.departamentos, departamentosSel, setDepartamentosSel, 'Sin departamentos.')}
              {seccionFiltro === 'proveedores' &&
                renderPills(catalogos.proveedores, proveedoresSel, setProveedoresSel, 'Sin proveedores.')}
              {seccionFiltro === 'categorias' &&
                ambito === 'items' &&
                renderPills(catalogos.categorias, categoriasSel, setCategoriasSel, 'Sin categorías.')}
              {seccionFiltro === 'estados' && renderChips(ESTADOS, estadosSel, setEstadosSel)}
              {seccionFiltro === 'tipos' && renderChips(TIPOS, tiposSel, setTiposSel)}
            </div>
          </section>

          {/* Columnas del listado */}
          {incluyeDetalle ? (
            <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink text-[13px] font-semibold">
                  ☑️ Columnas del listado ({marcadosVisibles.length} seleccionadas)
                </span>
                <div className="flex flex-wrap gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setMarcados(agrupacion === 'detallado' ? CAMPOS_DETALLE_POR_AMBITO[ambito] : CAMPOS_POR_DEFECTO_POR_MODO[agrupacion])
                    }
                  >
                    Principales
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setMarcados(columnasAmbito.map((c) => c.clave))}>
                    Todas
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setMarcados([])}>
                    Ninguna
                  </Button>
                </div>
              </div>
              <div className="grid max-h-[155px] grid-cols-[repeat(auto-fill,minmax(175px,1fr))] gap-1.5 overflow-y-auto">
                {columnasAmbito.map((col) => {
                  const marcado = marcados.includes(col.clave)
                  return (
                    <label
                      key={col.clave}
                      title={col.descripcion}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 text-xs',
                        marcado ? 'text-ink font-medium' : 'text-ink/55',
                      )}
                    >
                      <input type="checkbox" checked={marcado} onChange={() => alternarColumna(col.clave)} className="accent-tierra-600" />
                      <span>{col.etiqueta}</span>
                    </label>
                  )
                })}
              </div>
            </section>
          ) : null}

          {/* Moneda / Ranking / Ordenar / Orientación */}
          <section className="border-hairline bg-canvas/55 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-ink text-xs font-semibold">💱 Mostrar:</span>
              <button type="button" className={pillBtn(mostrarUsd)} onClick={() => setMostrarUsd((v) => !v)}>
                $ Dólares
              </button>
              <button type="button" className={pillBtn(mostrarBs)} onClick={() => setMostrarBs((v) => !v)}>
                Bs Bolívares
              </button>
              <button
                type="button"
                className={pillBtn(incluirCreditos)}
                onClick={() => setIncluirCreditos((v) => !v)}
                title="Incluir en el PDF, Excel y WhatsApp las cuentas a crédito abiertas originadas en Compras (OC y OS)"
              >
                💳 Cuentas a crédito (OC/OS)
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-ink text-xs font-semibold">📊 Ranking:</span>
              <button type="button" className={pillBtn(ordenRanking === 'desc')} onClick={() => setOrdenRanking('desc')}>
                Mayor a menor
              </button>
              <button type="button" className={pillBtn(ordenRanking === 'asc')} onClick={() => setOrdenRanking('asc')}>
                Menor a mayor
              </button>
            </div>
            {incluyeDetalle ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-ink text-xs font-semibold">🎯 Ordenar listado:</span>
                <button type="button" className={pillBtn(ordenarPor === 'monto')} onClick={() => setOrdenarPor('monto')}>
                  💵 Monto
                </button>
                <button type="button" className={pillBtn(ordenarPor === 'nombre')} onClick={() => setOrdenarPor('nombre')}>
                  🔤 Nombre
                </button>
                <button type="button" className={pillBtn(ordenarPor === 'fecha')} onClick={() => setOrdenarPor('fecha')}>
                  📆 Fecha
                </button>
              </div>
            ) : null}
            {incluyeDetalle ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-ink text-xs font-semibold">📐 Orientación:</span>
                <button type="button" className={pillBtn(orientacion === 'landscape')} onClick={() => setOrientacion('landscape')}>
                  Horizontal
                </button>
                <button type="button" className={pillBtn(orientacion === 'portrait')} onClick={() => setOrientacion('portrait')}>
                  Vertical
                </button>
              </div>
            ) : null}
          </section>

          {/* KPIs */}
          <section className="border-hairline bg-surface grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5 rounded-lg border p-3">
            <div>
              <div className="text-ink/55 text-[11px] font-semibold">TOTAL DE COMPRAS</div>
              <div className="text-tierra-600 dark:text-tierra-400 text-lg font-bold tabular-nums">{resumen.totalCompras}</div>
              <div className="text-ink/55 text-[11px] tabular-nums">{dinero(resumen.totalUsd, resumen.totalBs)}</div>
            </div>
            <div>
              <div className="text-ink/55 text-[11px] font-semibold">FINALIZADAS</div>
              <div className="text-success text-lg font-bold tabular-nums">{resumen.finalizadasCount}</div>
              <div className="text-ink/55 text-[11px] tabular-nums">{dinero(resumen.finalizadasUsd, resumen.finalizadasBs)}</div>
            </div>
            <div>
              <div className="text-ink/55 text-[11px] font-semibold">PENDIENTES</div>
              <div className="text-warning text-lg font-bold tabular-nums">{resumen.pendientesCount}</div>
              <div className="text-ink/55 text-[11px] tabular-nums">{dinero(resumen.pendientesUsd, resumen.pendientesBs)}</div>
            </div>
            {incluirCreditos ? (
              <div>
                <div className="text-ink/55 text-[11px] font-semibold">CRÉDITOS (OC / OS)</div>
                <div className="text-danger text-lg font-bold tabular-nums">
                  {resumen.creditosCount}{' '}
                  <span className="text-ink/55 text-xs font-medium">
                    ({resumen.creditosOcCount} OC · {resumen.creditosOsCount} OS)
                  </span>
                </div>
                <div className="text-ink/55 text-[11px] tabular-nums">
                  Saldo: {dinero(resumen.creditosSaldoUsd, resumen.creditosSaldoBs)}
                </div>
              </div>
            ) : null}
            <div>
              <div className="text-ink/55 text-[11px] font-semibold">MÁS GASTÓ</div>
              <div className="text-royal-600 dark:text-royal-400 truncate text-base font-bold">
                {resumenMostrado.deptoQueMasGasto ?? '—'}
              </div>
              <div className="text-ink/50 text-[11px]">no incluye compras directas</div>
            </div>
          </section>

          {/* Vista previa del listado */}
          {incluyeDetalle ? (
            <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-ink flex items-center gap-2 text-[13px] font-semibold">
                  👁️ Vista previa del listado
                  <span className="bg-ink/8 text-ink/70 rounded-full px-2 py-0.5 text-[11px]">
                    {filas.length} {filas.length === 1 ? 'fila' : 'filas'}
                  </span>
                </span>
              </div>
              {cargando ? (
                <Cargando compacto texto="Cargando compras…" />
              ) : filas.length === 0 ? (
                <div className="text-ink/55 py-5 text-center text-xs">
                  No hay compras para el período o los filtros seleccionados.
                </div>
              ) : (
                <div className="border-hairline bg-surface max-h-[260px] overflow-auto rounded-md border">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-hairline bg-canvas border-b">
                        {marcadosVisibles.map((cKey) => {
                          const cDef = columnasAmbito.find((c) => c.clave === cKey)
                          return (
                            <th
                              key={cKey}
                              className="text-ink/60 px-2.5 py-2 font-semibold whitespace-nowrap"
                              style={{ textAlign: cDef?.alineacion || 'left' }}
                            >
                              {cDef?.etiqueta || cKey}
                            </th>
                          )
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {filas.map((f, idx) => (
                        <tr key={f.id || idx} className="border-hairline border-b last:border-b-0 odd:bg-transparent even:bg-ink/[0.02]">
                          {marcadosVisibles.map((cKey) => {
                            const cDef = columnasAmbito.find((c) => c.clave === cKey)
                            return (
                              <td
                                key={cKey}
                                className={cn(
                                  'px-2.5 py-1.5 whitespace-nowrap',
                                  cKey === 'monto_usd' ? 'text-success font-mono font-semibold' : 'text-ink',
                                )}
                                style={{ textAlign: cDef?.alineacion || 'left' }}
                              >
                                {celdaTexto(f, cKey)}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}

          {/* Analítica (resumen) */}
          <section className="border-hairline bg-canvas/55 rounded-lg border p-3">
            <div className="text-ink mb-2.5 text-[13px] font-semibold">📊 Analítica (resumen)</div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
              <div>
                <div className="text-ink/60 text-[11px] font-semibold">RANKING POR DEPARTAMENTO (GASTO)</div>
                <div className="text-ink/45 mb-1 text-[11px] italic">No incluye las compras directas.</div>
                {resumenMostrado.rankingDeptoGasto.slice(0, 6).map((d) => (
                  <div key={d.departamento} className="flex justify-between gap-2 py-0.5 text-xs">
                    <span className="text-ink truncate">
                      {d.departamento} <span className="text-ink/50">({d.pct.toFixed(1)}%)</span>
                    </span>
                    <span className="text-success font-mono whitespace-nowrap">{dinero(d.usd, d.bs)}</span>
                  </div>
                ))}
                {!resumenMostrado.rankingDeptoGasto.length ? (
                  <span className="text-ink/50 text-xs">Sin datos en el rango.</span>
                ) : null}
              </div>

              {resumenMostrado.comprasDirectasPorCategoriaGasto.length > 0 ? (
                <div>
                  <div className="text-ink/60 mb-1 text-[11px] font-semibold">COMPRAS DIRECTAS POR DESTINO / CATEGORÍA</div>
                  {resumenMostrado.comprasDirectasPorCategoriaGasto.slice(0, 6).map((c) => (
                    <div key={c.categoria} className="flex justify-between gap-2 py-0.5 text-xs">
                      <span className="text-ink truncate">{c.categoria}</span>
                      <span className="text-royal-600 dark:text-royal-400 font-mono whitespace-nowrap">{dinero(c.usd, c.bs)}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {resumenMostrado.topItems.length > 0 ? (
                <div>
                  <div className="text-ink/60 mb-1 text-[11px] font-semibold">TOP ÍTEMS (POR MONTO)</div>
                  {resumenMostrado.topItems.slice(0, 6).map((t) => (
                    <div key={t.nombre} className="flex justify-between gap-2 py-0.5 text-xs">
                      <span className="text-ink truncate">
                        {t.nombre}
                        {t.cantidad != null ? ` · ${fmtNum(t.cantidad)} u.` : ''}
                      </span>
                      <span className="text-success font-mono whitespace-nowrap">{fmtUsd(t.usd)}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {incluirCreditos ? (
                <div>
                  <div className="text-ink/60 mb-1 text-[11px] font-semibold">
                    CUENTAS A CRÉDITO COMPRAS · OC Y OS ({resumenMostrado.creditosCount})
                  </div>
                  {resumenMostrado.cuentasCredito.slice(0, 6).map((c) => (
                    <div key={c.id} className="flex justify-between gap-2 py-0.5 text-xs">
                      <span className="text-ink truncate">
                        <strong className={c.tipo === 'OS' ? 'text-royal-600 dark:text-royal-400' : 'text-tierra-600 dark:text-tierra-400'}>
                          [{c.tipo}]
                        </strong>{' '}
                        {c.codigo} · {c.proveedor}
                      </span>
                      <span className="text-danger font-mono font-semibold whitespace-nowrap">{dinero(c.saldo_usd, c.saldo_bs)}</span>
                    </div>
                  ))}
                  {!resumenMostrado.cuentasCredito.length ? (
                    <span className="text-ink/50 text-xs">Sin cuentas a crédito abiertas.</span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </Modal>

      {verWhatsapp ? (
        <ModalWhatsappCompra
          titulo={formato === 'resumen_oc' ? 'Resumen de OC y servicios · WhatsApp' : 'Reporte de Compras · WhatsApp'}
          texto={textoWsp}
          onCerrar={() => setVerWhatsapp(false)}
        />
      ) : null}
    </>
  )
}

function celdaTexto(f: FilaReporteCompras, cKey: string): string {
  switch (cKey) {
    case 'monto_usd':
      return fmtUsd(f.monto_usd)
    case 'monto_bs':
      return fmtBs(f.monto_bs)
    case 'pagado_usd':
      return fmtUsd(f.pagado_usd)
    case 'cantidad':
      return f.cantidad != null ? fmtNum(f.cantidad) : '—'
    case 'pct_total':
      return f.pct_del_total != null ? `${f.pct_del_total.toFixed(1)}%` : '—'
    case 'tipo_compra':
      return ETIQUETA_TIPO_COMPRA[f.tipo_compra]
    case 'fecha':
      return f.fecha || '—'
    default: {
      const raw = (f as unknown as Record<string, unknown>)[cKey]
      return raw != null && raw !== '' ? String(raw) : '—'
    }
  }
}
