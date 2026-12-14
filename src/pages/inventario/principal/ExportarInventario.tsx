import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  Calendar,
  Columns3,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Landmark,
  Layers,
  LayoutGrid,
  ListTree,
  MessageCircle,
  Package,
  RotateCcw,
  Search,
  Table2,
  Tags,
  Warehouse,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FechaCalendario } from '@/components/ui/FechaCalendario'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Segmento } from '@/components/ui/Segmento'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Visor } from '@/components/Visor'
import { useArticulos, useCategoriasDeInventario, useUnidades } from '@/lib/api/catalogo'
import { esContainer, useAlmacenes, useExistencias, useMovimientos, usePropietarios } from '@/lib/api/inventario'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { useSesion } from '@/lib/sesion'
import { detalleDeDueno, esAjeno } from '@/lib/deQuien'
import { armarReporteDinamicoInventarioPdf } from '@/lib/ficha/inventarioMggPdf'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { bajarArchivo } from '@/lib/xlsx'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import { cn } from '@/lib/cn'
import { dolares, enteros } from '@/lib/formato'
import { ModalWhatsappCompra } from '@/pages/compras/ModalWhatsappCompra'
import {
  CAMPOS_POR_DEFECTO_INVENTARIO,
  CAMPOS_POR_DEFECTO_MOVIMIENTOS,
  CAMPOS_REPORTE_INVENTARIO,
  ETIQUETA_TIPO_MOV,
  construirFichasEjecutivasInventario,
  construirWhatsappInventario,
  esColumnaAplicableModoInventario,
  filaTotalesInventario,
  formatearCeldaReporteInventario,
  formatearNumeroInventario,
  procesarReporteDinamicoInventario,
  procesarReporteMovimientosInventario,
  type AlcancePropiedadInventario,
  type AmbitoInventario,
  type CondicionStockInventario,
  type EstadoArticuloInventario,
  type ModoAgrupacionInventario,
  type OrdenInventario,
  type TipoMovInventario,
} from '@/lib/inventario/reporteDinamico'
import { almacenUsable, filaUsable } from './comun'

const NINGUNO = '__ninguno__'

const MODOS: Array<{
  id: ModoAgrupacionInventario
  etiqueta: string
  icono: typeof Warehouse
  soloMovimientos?: boolean
}> = [
  { id: 'almacen', etiqueta: 'Por Almacén', icono: Warehouse },
  { id: 'dueno', etiqueta: 'Por Dueño', icono: Landmark },
  { id: 'categoria', etiqueta: 'Por Categoría', icono: Tags },
  { id: 'producto', etiqueta: 'Por Producto', icono: Package },
  { id: 'tipo', etiqueta: 'Por Tipo', icono: ArrowLeftRight, soloMovimientos: true },
  { id: 'dia', etiqueta: 'Por Día', icono: Calendar, soloMovimientos: true },
  { id: 'mes', etiqueta: 'Por Mes', icono: Calendar, soloMovimientos: true },
  { id: 'detallado', etiqueta: 'Detallado', icono: ListTree },
]

const TIPOS_MOV: Array<{ id: TipoMovInventario; etiqueta: string }> = [
  { id: 'entrada', etiqueta: ETIQUETA_TIPO_MOV.entrada },
  { id: 'salida', etiqueta: ETIQUETA_TIPO_MOV.salida },
  { id: 'consumo', etiqueta: ETIQUETA_TIPO_MOV.consumo },
  { id: 'traslado', etiqueta: ETIQUETA_TIPO_MOV.traslado },
  { id: 'ajuste', etiqueta: ETIQUETA_TIPO_MOV.ajuste },
]

function rangoMesHoy(offsetMes: number): { desde: string; hasta: string } {
  const hoy = hoyEnCaracas()
  const [yS, mS] = hoy.split('-')
  const d0 = new Date(Date.UTC(Number(yS), Number(mS) - 1 + offsetMes, 1))
  const fin = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 0))
  const iso = (dt: Date) =>
    `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
  return { desde: iso(d0), hasta: offsetMes === 0 ? hoy : iso(fin) }
}

function haceDiasHoy(dias: number): string {
  const hoy = hoyEnCaracas()
  const d = new Date(`${hoy}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - dias)
  return d.toISOString().slice(0, 10)
}

type PestanaFiltro = 'almacenes' | 'duenos' | 'categorias' | 'opciones'

function ListaFiltroBuscable({
  titulo,
  opciones,
  sel,
  onCambio,
}: {
  titulo: string
  opciones: Array<{ valor: string; etiqueta: string; detalle?: string }>
  sel: string[]
  onCambio: (s: string[]) => void
}) {
  const [busqueda, setBusqueda] = useState('')
  const q = busqueda.trim().toLowerCase()
  const filtradas = useMemo(
    () =>
      q
        ? opciones.filter((o) => `${o.etiqueta} ${o.detalle ?? ''}`.toLowerCase().includes(q))
        : opciones,
    [opciones, q],
  )

  const marcado = (v: string) => sel.length === 0 || sel.includes(v)
  const alternar = (v: string) => {
    const base = sel.length === 0 ? opciones.map((o) => o.valor) : sel.filter((x) => x !== NINGUNO)
    const nuevo = base.includes(v) ? base.filter((x) => x !== v) : [...base, v]
    onCambio(nuevo.length === opciones.length ? [] : nuevo.length === 0 ? [NINGUNO] : nuevo)
  }

  return (
    <div className="border-hairline bg-surface rounded-lg border p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-ink/80 text-xs font-semibold">{titulo}</span>
        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            className="text-royal-700 hover:bg-royal-50 rounded px-1.5 py-0.5 font-medium"
            onClick={() => onCambio([])}
          >
            Todos
          </button>
          <button
            type="button"
            className="text-ink/60 hover:bg-ink/6 rounded px-1.5 py-0.5"
            onClick={() => onCambio([NINGUNO])}
          >
            Ninguno
          </button>
        </div>
      </div>
      {opciones.length > 6 ? (
        <div className="mb-2">
          <Input
            label="Filtrar opciones"
            maxLength={60}
            icon={<Search />}
            placeholder="Escribe para filtrar…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      ) : null}
      <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
        {filtradas.length === 0 ? (
          <p className="text-ink/45 py-2 text-center text-xs">Sin coincidencias.</p>
        ) : (
          filtradas.map((o) => (
            <label
              key={o.valor}
              className="hover:bg-ink/4 flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2">
                <input
                  type="checkbox"
                  className="accent-royal-600 size-3.5 shrink-0"
                  checked={marcado(o.valor)}
                  onChange={() => alternar(o.valor)}
                />
                <span className="text-ink/85 truncate font-medium">{o.etiqueta}</span>
              </span>
              {o.detalle ? <span className="text-ink/50 shrink-0 text-[11px]">{o.detalle}</span> : null}
            </label>
          ))
        )}
      </div>
    </div>
  )
}

export function ExportarInventario({
  onCerrar,
  inicial,
}: {
  onCerrar: () => void
  /** Los filtros que ya tenía la pantalla principal. */
  inicial?: {
    texto?: string
    categorias?: string[]
    almacen?: string
    alcance?: AlcancePropiedadInventario
    dueno?: string
  }
}) {
  const { data: articulos } = useArticulos(false)
  const existenciasQ = useExistencias()
  const { data: almacenesTodos } = useAlmacenes()
  const { data: propietarios } = usePropietarios()
  const { data: categorias } = useCategoriasDeInventario()
  const { data: unidades } = useUnidades()
  const { data: empresa } = useEmpresa()
  const { nombre: yo } = useSesion()

  const tieneAlmacenInicial = Boolean(inicial?.almacen)
  const [ambito, setAmbito] = useState<AmbitoInventario>('existencias')
  const [desde, setDesde] = useState(() => rangoMesHoy(0).desde)
  const [hasta, setHasta] = useState(() => hoyEnCaracas())
  const [tiposMov, setTiposMov] = useState<TipoMovInventario[]>([])
  const [formatoPresentacion, setFormatoPresentacion] = useState<'tabla' | 'fichas'>('tabla')
  const [verWhatsapp, setVerWhatsapp] = useState(false)

  const movimientosQ = useMovimientos({ desde, hasta, tope: 5000 }, ambito === 'movimientos')

  const [modo, setModo] = useState<ModoAgrupacionInventario>(tieneAlmacenInicial ? 'detallado' : 'almacen')
  const [alcance, setAlcance] = useState<AlcancePropiedadInventario>(inicial?.alcance ?? 'propios')
  const [almacenIds, setAlmacenIds] = useState<string[]>(inicial?.almacen ? [inicial.almacen] : [])
  const [duenos, setDuenos] = useState<string[]>(inicial?.dueno ? [inicial.dueno] : [])
  const [cats, setCats] = useState<string[]>(inicial?.categorias ?? [])
  const [texto, setTexto] = useState(inicial?.texto ?? '')
  const [estado, setEstado] = useState<EstadoArticuloInventario>('activos')
  const [condicionStock, setCondicionStock] = useState<CondicionStockInventario>('con_stock')
  const [unidad, setUnidad] = useState('')
  const [orden, setOrden] = useState<OrdenInventario>(tieneAlmacenInicial ? 'almacen_asc' : 'valor_desc')
  const [pestana, setPestana] = useState<PestanaFiltro>('almacenes')
  const [columnasExistenciasPorModo, setColumnasExistenciasPorModo] = useState<
    Record<ModoAgrupacionInventario, string[]>
  >({
    ...CAMPOS_POR_DEFECTO_INVENTARIO,
  })
  const [columnasMovPorModo, setColumnasMovPorModo] = useState<Record<ModoAgrupacionInventario, string[]>>({
    ...CAMPOS_POR_DEFECTO_MOVIMIENTOS,
  })
  const [apaisado, setApaisado] = useState(false)
  const [generando, setGenerando] = useState<'csv' | 'pdf' | 'excel' | null>(null)
  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)

  const modosVisibles = useMemo(
    () => MODOS.filter((m) => ambito === 'movimientos' || !m.soloMovimientos),
    [ambito],
  )

  const veValor = (existenciasQ.data ?? []).some((e) => e.valor_usd !== null)
  const almacenesUsables = useMemo(() => (almacenesTodos ?? []).filter(almacenUsable), [almacenesTodos])

  const almacenesParaChecklist = useMemo(
    () =>
      almacenesUsables.filter((a) => {
        if (alcance === 'propios') return !esAjeno(a.propietario)
        if (alcance === 'terceros') return esAjeno(a.propietario)
        return true
      }),
    [almacenesUsables, alcance],
  )

  const columnasDisponibles = useMemo(
    () => CAMPOS_REPORTE_INVENTARIO.filter((c) => esColumnaAplicableModoInventario(c.clave, modo, veValor, ambito)),
    [modo, veValor, ambito],
  )

  const columnasActivas = useMemo(() => {
    const mapActual = ambito === 'movimientos' ? columnasMovPorModo : columnasExistenciasPorModo
    const defMap = ambito === 'movimientos' ? CAMPOS_POR_DEFECTO_MOVIMIENTOS : CAMPOS_POR_DEFECTO_INVENTARIO
    const elegidas = mapActual[modo] ?? defMap[modo]
    const validas = elegidas.filter((k) => esColumnaAplicableModoInventario(k, modo, veValor, ambito))
    return validas.length > 0 ? validas : columnasDisponibles.map((c) => c.clave)
  }, [ambito, columnasExistenciasPorModo, columnasMovPorModo, modo, veValor, columnasDisponibles])

  const cambiarAmbito = (nuevo: AmbitoInventario) => {
    setAmbito(nuevo)
    if (nuevo === 'existencias' && (modo === 'tipo' || modo === 'dia' || modo === 'mes')) {
      setModo('almacen')
    } else if (nuevo === 'movimientos' && modo === 'almacen') {
      setModo('tipo')
    }
  }

  const cambiarModo = (nuevo: ModoAgrupacionInventario) => {
    setModo(nuevo)
    if (nuevo === 'detallado') setOrden(ambito === 'movimientos' ? 'fecha_desc' : 'almacen_asc')
    else if (orden === 'almacen_asc' || orden === 'fecha_desc') setOrden('valor_desc')
  }

  const alternarColumna = (clave: string) => {
    const actual = columnasActivas
    const siguiente = actual.includes(clave)
      ? actual.length > 1
        ? actual.filter((k) => k !== clave)
        : actual
      : [...actual, clave]
    if (ambito === 'movimientos') {
      setColumnasMovPorModo((prev) => ({ ...prev, [modo]: siguiente }))
    } else {
      setColumnasExistenciasPorModo((prev) => ({ ...prev, [modo]: siguiente }))
    }
  }

  const resultado = useMemo(() => {
    if (ambito === 'movimientos') {
      return procesarReporteMovimientosInventario({
        movimientos: movimientosQ.data ?? [],
        articulos: articulos ?? [],
        almacenes: almacenesUsables,
        propietarios: propietarios ?? [],
        categorias: categorias ?? [],
        filtro: {
          texto,
          alcance,
          almacenIds,
          duenos,
          categorias: cats,
          unidad,
          tiposMov,
          desde,
          hasta,
        },
        modo,
        orden,
        veValor,
      })
    }
    return procesarReporteDinamicoInventario({
      existencias: (existenciasQ.data ?? []).filter(filaUsable),
      articulos: articulos ?? [],
      almacenes: almacenesUsables,
      propietarios: propietarios ?? [],
      categorias: categorias ?? [],
      filtro: {
        texto,
        alcance,
        almacenIds,
        duenos,
        categorias: cats,
        estado,
        unidad,
        condicionStock,
      },
      modo,
      orden,
      veValor,
    })
  }, [
    ambito,
    movimientosQ.data,
    existenciasQ.data,
    articulos,
    almacenesUsables,
    propietarios,
    categorias,
    texto,
    alcance,
    almacenIds,
    duenos,
    cats,
    estado,
    unidad,
    condicionStock,
    tiposMov,
    desde,
    hasta,
    modo,
    orden,
    veValor,
  ])

  const etiquetaDe = (codigo: string) => (categorias ?? []).find((c) => c.codigo === codigo)?.etiqueta ?? codigo
  const etiquetaDueno = (codigo: string) =>
    (propietarios ?? []).find((p) => p.codigo === codigo)?.nombre ?? detalleDeDueno(codigo)

  const alcanceLabel =
    alcance === 'propios'
      ? 'Propios · La Cantera'
      : alcance === 'terceros'
        ? 'Terceros / Gobernación'
        : 'Todos los almacenes y containers'

  const dimensionLabel = MODOS.find((m) => m.id === modo)?.etiqueta ?? modo

  const criterioEnPalabras = () => {
    const partes: string[] = []
    if (almacenIds.length > 0 && !almacenIds.includes(NINGUNO)) {
      const nombres = almacenIds.map((id) => almacenesUsables.find((a) => String(a.id) === id)?.nombre ?? id)
      partes.push(`Almacenes (${nombres.length}): ${nombres.slice(0, 4).join(', ')}${nombres.length > 4 ? '…' : ''}`)
    } else if (almacenIds.includes(NINGUNO)) {
      partes.push('Sin almacenes seleccionados')
    }
    if (duenos.length > 0 && !duenos.includes(NINGUNO)) {
      partes.push(`Dueños: ${duenos.map(etiquetaDueno).join(', ')}`)
    }
    if (cats.length > 0 && !cats.includes(NINGUNO)) {
      partes.push(`Categorías (${cats.length}): ${cats.map(etiquetaDe).slice(0, 4).join(', ')}`)
    }
    if (texto.trim()) partes.push(`Búsqueda: «${texto.trim()}»`)
    if (estado === 'activos') partes.push('Artículos activos')
    else if (estado === 'inactivos') partes.push('Artículos inactivos')
    if (condicionStock === 'bajo_minimo') partes.push('Solo bajo mínimo')
    else if (condicionStock === 'sin_stock') partes.push('Sin existencia')
    else if (condicionStock === 'con_stock') partes.push('Con stock disponible')
    if (unidad) partes.push(`Unidad: ${unidad}`)
    return partes.join(' · ') || 'Sin restricciones adicionales · Todos los sitios del alcance'
  }

  const restablecer = () => {
    setAlcance('propios')
    setAlmacenIds([])
    setDuenos([])
    setCats([])
    setTexto('')
    setEstado('activos')
    setCondicionStock('con_stock')
    setUnidad('')
    setTiposMov([])
    setDesde(rangoMesHoy(0).desde)
    setHasta(hoyEnCaracas())
    setOrden(modo === 'detallado' ? 'almacen_asc' : 'valor_desc')
    setColumnasExistenciasPorModo({ ...CAMPOS_POR_DEFECTO_INVENTARIO })
    setColumnasMovPorModo({ ...CAMPOS_POR_DEFECTO_MOVIMIENTOS })
  }

  const campo = (clave: string) =>
    CAMPOS_REPORTE_INVENTARIO.find((c) => c.clave === clave) ?? {
      clave,
      etiqueta: clave,
      anchoPdf: 18,
      anchoExcel: 16,
      alineacion: 'left' as const,
      formato: 'texto' as const,
      modos: [modo],
    }

  const exportarPdf = async () => {
    if (resultado.filas.length === 0) return toast('Ningún registro coincide con los filtros', 'warning')
    setGenerando('pdf')
    try {
      const cols = columnasActivas.map((k) => {
        const c = campo(k)
        return { titulo: c.etiqueta, ancho: c.anchoPdf, alDerecha: c.alineacion === 'right' }
      })
      const filasPdf = resultado.filas.map((f) => columnasActivas.map((k) => formatearCeldaReporteInventario(f, k)))
      const resumenPares: Array<[string, string]> = [
        ['Ámbito', ambito === 'movimientos' ? `Movimientos (${desde} a ${hasta})` : 'Existencias actuales'],
        ['Registros', enteros(resultado.resumen.totalFilas)],
        ['Almacenes', enteros(resultado.resumen.totalAlmacenes)],
        ['Productos (SKU)', enteros(resultado.resumen.totalSkus)],
        [
          ambito === 'movimientos' ? 'Unidades mov.' : 'Unidades',
          formatearNumeroInventario(resultado.resumen.totalUnidades),
        ],
        ...(resultado.resumen.totalValorUsd != null
          ? [['Valor total', dolares(resultado.resumen.totalValorUsd)] as [string, string]]
          : []),
      ]
      const fichas =
        formatoPresentacion === 'fichas'
          ? construirFichasEjecutivasInventario(resultado.filas, columnasActivas, ambito)
          : undefined
      setPdf(
        await armarReporteDinamicoInventarioPdf({
          titulo:
            ambito === 'movimientos'
              ? `Movimientos de Inventario · ${dimensionLabel}`
              : `Inventario · ${dimensionLabel}`,
          alcanceLabel,
          dimensionLabel,
          criterio: criterioEnPalabras(),
          resumenPares,
          columnas: cols,
          filas: filasPdf,
          totales: filaTotalesInventario(columnasActivas, resultado),
          formatoPresentacion,
          fichas,
          apaisado: formatoPresentacion === 'tabla' && (apaisado || columnasActivas.length > 7),
          empresa: empresaDelPapel(empresa),
          emitidoPor: yo ?? '',
          momento: new Date(),
          nombreArchivo: `inventario-${ambito}-${modo}-${hoyEnCaracas()}.pdf`,
        }),
      )
      toast(`PDF generado · ${enteros(resultado.resumen.totalFilas)} fila(s)`, 'success')
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo armar el PDF'), 'error')
    } finally {
      setGenerando(null)
    }
  }

  const exportarExcel = async () => {
    if (resultado.filas.length === 0) return toast('Ningún registro coincide con los filtros', 'warning')
    setGenerando('excel')
    try {
      const ExcelJS = await import('exceljs')
      const wb = new ExcelJS.Workbook()
      const empNombre = empresaDelPapel(empresa).razonSocial
      wb.creator = empNombre
      wb.created = new Date()

      const wsRes = wb.addWorksheet('Resumen')
      wsRes.columns = [{ width: 32 }, { width: 38 }]
      wsRes.addRow([
        empNombre.toUpperCase(),
        ambito === 'movimientos' ? 'MOVIMIENTOS DE INVENTARIO' : 'EXISTENCIAS DE INVENTARIO',
      ])
      wsRes.getRow(1).font = { bold: true, color: { argb: 'FF8C2F1F' }, size: 12 }
      wsRes.addRow(['Dimensión', dimensionLabel])
      wsRes.addRow(['Alcance', alcanceLabel])
      if (ambito === 'movimientos') wsRes.addRow(['Período', `${desde} al ${hasta}`])
      wsRes.addRow(['Criterios', criterioEnPalabras()])
      wsRes.addRow(['Filas exportadas', resultado.resumen.totalFilas])
      wsRes.addRow(['Almacenes', resultado.resumen.totalAlmacenes])
      wsRes.addRow(['Productos (SKU)', resultado.resumen.totalSkus])
      wsRes.addRow([
        ambito === 'movimientos' ? 'Unidades movilizadas' : 'Unidades totales',
        resultado.resumen.totalUnidades,
      ])
      if (resultado.resumen.totalValorUsd != null) {
        wsRes.addRow(['Valor total (USD)', resultado.resumen.totalValorUsd])
      }
      if (resultado.resumen.movimientos) {
        const mv = resultado.resumen.movimientos
        wsRes.addRow(['Movimientos analizados', mv.totalMovimientos])
        wsRes.addRow(['Entradas (u.)', mv.entradas])
        wsRes.addRow(['Salidas (u.)', mv.salidas])
        wsRes.addRow(['Consumo (u.)', mv.consumo])
        wsRes.addRow(['Traslados (u.)', mv.traslados])
      }

      const wsDet = wb.addWorksheet(`Detalle ${dimensionLabel}`.slice(0, 31))
      wsDet.columns = columnasActivas.map((k) => {
        const c = campo(k)
        return { header: c.etiqueta, key: k, width: Math.max(12, c.anchoExcel) }
      })
      const headerRow = wsDet.getRow(1)
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }

      for (const f of resultado.filas) {
        const rowData: Record<string, unknown> = {}
        for (const k of columnasActivas) {
          const val = (f as unknown as Record<string, unknown>)[k]
          rowData[k] = val == null ? '' : typeof val === 'number' ? Math.round(val * 1000) / 1000 : String(val)
        }
        wsDet.addRow(rowData)
      }

      const tot = filaTotalesInventario(columnasActivas, resultado)
      if (tot) {
        const totRow = wsDet.addRow(tot)
        totRow.font = { bold: true }
      }

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      bajarArchivo(blob, `inventario-${ambito}-${modo}-${hoyEnCaracas()}.xlsx`)
      toast(`Excel generado · ${enteros(resultado.resumen.totalFilas)} fila(s)`, 'success')
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo armar el Excel'), 'error')
    } finally {
      setGenerando(null)
    }
  }

  const exportarCsv = () => {
    if (resultado.filas.length === 0) return toast('Ningún registro coincide con los filtros', 'warning')
    setGenerando('csv')
    try {
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
      const header = columnasActivas.map((k) => esc(campo(k).etiqueta)).join(',')
      const body = resultado.filas.map((f) =>
        columnasActivas.map((k) => esc(formatearCeldaReporteInventario(f, k))).join(','),
      )
      const tot = filaTotalesInventario(columnasActivas, resultado)
      const csv = [header, ...body, ...(tot ? [tot.map(esc).join(',')] : [])].join('\n')
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
      bajarArchivo(blob, `inventario-${modo}-${hoyEnCaracas()}.csv`)
      toast(`CSV generado · ${enteros(resultado.resumen.totalFilas)} fila(s)`, 'success')
    } finally {
      setGenerando(null)
    }
  }

  return (
    <>
      <Modal
        abierto
        ancho="xl"
        onCerrar={onCerrar}
        titulo="Reporte Dinámico de Inventario"
        descripcion="Combina alcances (La Cantera, Terceros / Gobernación o todos los almacenes), agrupa por dimensión y personaliza columnas antes de exportar."
        acciones={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="text-ink/70 text-xs">
              <strong>{enteros(resultado.resumen.totalFilas)}</strong> fila(s) ·{' '}
              <strong>{enteros(resultado.resumen.totalAlmacenes)}</strong> almacén(es) ·{' '}
              <strong>{enteros(resultado.resumen.totalSkus)}</strong> SKU(s)
              {resultado.resumen.totalValorUsd != null ? (
                <>
                  {' · '}
                  <strong className="text-ink/90 tabular">{dolares(resultado.resumen.totalValorUsd)}</strong>
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={onCerrar}>
                Cerrar
              </Button>
              <Button
                variant="outline"
                disabled={generando !== null || resultado.filas.length === 0}
                onClick={() => setVerWhatsapp(true)}
              >
                <MessageCircle className="mr-1.5 size-4" />
                WhatsApp
              </Button>
              <Button
                variant="outline"
                disabled={generando !== null || resultado.filas.length === 0}
                onClick={exportarCsv}
              >
                <Download className="mr-1.5 size-4" />
                CSV
              </Button>
              <Button
                variant="outline"
                disabled={generando !== null || resultado.filas.length === 0}
                onClick={() => void exportarExcel()}
              >
                <FileSpreadsheet className="mr-1.5 size-4" />
                {generando === 'excel' ? 'Generando…' : 'Excel'}
              </Button>
              <Button
                disabled={generando !== null || resultado.filas.length === 0}
                onClick={() => void exportarPdf()}
              >
                <FileText className="mr-1.5 size-4" />
                {generando === 'pdf' ? 'Generando…' : 'PDF'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Ámbito del reporte: Existencias actuales vs Movimientos del período */}
          <div className="border-hairline bg-ink/2 space-y-3 rounded-xl border p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-ink/85 text-xs font-semibold">Ámbito del reporte</p>
                <p className="text-ink/55 text-xs">
                  {ambito === 'movimientos'
                    ? 'Entradas, salidas, consumos y traslados registrados en el período elegido.'
                    : 'Foto actual de existencias y valoración en stock por almacén y propietario.'}
                </p>
              </div>
              <Segmento
                valor={ambito}
                onCambio={(v) => cambiarAmbito(v as AmbitoInventario)}
                opciones={[
                  { valor: 'existencias', etiqueta: '📦 Existencias actuales' },
                  { valor: 'movimientos', etiqueta: '🔄 Movimientos del período' },
                ]}
              />
            </div>

            {ambito === 'movimientos' ? (
              <div className="border-hairline flex flex-wrap items-end justify-between gap-2.5 border-t pt-3">
                <div className="flex flex-wrap items-end gap-2">
                  <FechaCalendario label="Desde" valor={desde} onCambio={setDesde} className="w-40" />
                  <FechaCalendario label="Hasta" valor={hasta} onCambio={setHasta} className="w-40" />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const h = hoyEnCaracas()
                      setDesde(h)
                      setHasta(h)
                    }}
                  >
                    Hoy
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDesde(haceDiasHoy(6))
                      setHasta(hoyEnCaracas())
                    }}
                  >
                    7 días
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const r = rangoMesHoy(0)
                      setDesde(r.desde)
                      setHasta(r.hasta)
                    }}
                  >
                    Este mes
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const r = rangoMesHoy(-1)
                      setDesde(r.desde)
                      setHasta(r.hasta)
                    }}
                  >
                    Mes pasado
                  </Button>
                </div>
                {movimientosQ.isFetching ? (
                  <span className="text-royal-600 text-xs font-medium">Cargando movimientos…</span>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Alcance de propiedad */}
          <div className="border-hairline bg-ink/2 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
            <div>
              <p className="text-ink/85 text-xs font-semibold">Alcance de almacenes y propiedad</p>
              <p className="text-ink/55 text-xs">
                {alcance === 'propios'
                  ? 'Solo almacenes y containers cuyo dueño es La Cantera (excluye terceros).'
                  : alcance === 'terceros'
                    ? 'Solo material y almacenes de Gobernación u otros terceros.'
                    : 'Consolida todos los almacenes, containers y sitios de terceros.'}
              </p>
            </div>
            <Segmento
              valor={alcance}
              onCambio={(v) => {
                setAlcance(v as AlcancePropiedadInventario)
                setAlmacenIds([])
                if (v === 'propios') setDuenos([])
              }}
              opciones={[
                { valor: 'propios', etiqueta: 'La Cantera' },
                { valor: 'terceros', etiqueta: 'Terceros / Gobernación' },
                { valor: 'todos', etiqueta: 'Todos los almacenes' },
              ]}
            />
          </div>

          {/* Dimensión Principal */}
          <div className="border-hairline rounded-xl border p-3">
            <div className="mb-2 flex items-center gap-1.5">
              <Layers className="text-royal-600 size-4" />
              <span className="text-ink/85 text-xs font-semibold">Dimensión Principal (Agrupar por)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {modosVisibles.map((m) => {
                const Icono = m.icono
                const activo = modo === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => cambiarModo(m.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                      activo
                        ? 'border-royal-600 bg-royal-600 text-white'
                        : 'border-hairline bg-surface text-ink/75 hover:bg-ink/4',
                    )}
                  >
                    <Icono className="size-3.5 shrink-0" />
                    {m.etiqueta}
                  </button>
                )
              })}
            </div>
            {ambito === 'movimientos' ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-black/5 pt-2.5 dark:border-white/10">
                <span className="text-ink/55 mr-1 text-[11px] font-semibold">Tipos:</span>
                {TIPOS_MOV.map((t) => {
                  const sel = tiposMov.includes(t.id)
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setTiposMov((prev) => (sel ? prev.filter((x) => x !== t.id) : [...prev, t.id]))
                      }
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
                        sel
                          ? 'border-tierra-500 bg-tierra-500/15 text-tierra-700 dark:text-tierra-300'
                          : 'border-hairline text-ink/65 hover:bg-ink/4',
                      )}
                    >
                      {t.etiqueta}
                    </button>
                  )
                })}
                {tiposMov.length > 0 ? (
                  <button
                    type="button"
                    className="text-ink/50 hover:text-ink ml-1 text-[11px] underline"
                    onClick={() => setTiposMov([])}
                  >
                    Ver todos
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Filtros dinámicos */}
          <div className="border-hairline rounded-xl border p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Filter className="text-ink/55 mr-1 size-4" />
                {(
                  [
                    {
                      id: 'almacenes',
                      label: `Almacenes${almacenIds.length > 0 && !almacenIds.includes(NINGUNO) ? ` (${almacenIds.length})` : ''}`,
                    },
                    {
                      id: 'duenos',
                      label: `Dueños${duenos.length > 0 && !duenos.includes(NINGUNO) ? ` (${duenos.length})` : ''}`,
                    },
                    {
                      id: 'categorias',
                      label: `Categorías${cats.length > 0 && !cats.includes(NINGUNO) ? ` (${cats.length})` : ''}`,
                    },
                    { id: 'opciones', label: 'Filtros y orden' },
                  ] as Array<{ id: PestanaFiltro; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPestana(t.id)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                      pestana === t.id
                        ? 'border-royal-600 bg-royal-50 text-royal-800'
                        : 'border-hairline text-ink/65 hover:bg-ink/4',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <Button variant="ghost" size="sm" onClick={restablecer}>
                <RotateCcw className="mr-1 size-3.5" />
                Restablecer
              </Button>
            </div>

            {pestana === 'almacenes' ? (
              <ListaFiltroBuscable
                titulo={`Almacenes disponibles en «${alcanceLabel}»`}
                opciones={almacenesParaChecklist.map((a) => ({
                  valor: String(a.id),
                  etiqueta: a.nombre,
                  detalle: [
                    esContainer(a.tipo) ? 'Container' : null,
                    esAjeno(a.propietario) ? detalleDeDueno(a.propietario) : 'La Cantera',
                  ]
                    .filter(Boolean)
                    .join(' · '),
                }))}
                sel={almacenIds}
                onCambio={setAlmacenIds}
              />
            ) : null}

            {pestana === 'duenos' ? (
              <ListaFiltroBuscable
                titulo="Dueños del material"
                opciones={(propietarios ?? []).map((p) => ({
                  valor: p.codigo,
                  etiqueta: p.nombre,
                  detalle: p.es_la_casa ? 'Propio' : 'Tercero',
                }))}
                sel={duenos}
                onCambio={(v) => {
                  setDuenos(v)
                  if (v.length > 0 && !v.includes(NINGUNO) && v.every((d) => esAjeno(d))) {
                    setAlcance('terceros')
                  }
                }}
              />
            ) : null}

            {pestana === 'categorias' ? (
              <ListaFiltroBuscable
                titulo="Categorías de inventario"
                opciones={(categorias ?? [])
                  .filter((c) => c.codigo !== 'COMBUSTIBLE')
                  .map((c) => ({ valor: c.codigo, etiqueta: c.etiqueta }))}
                sel={cats}
                onCambio={setCats}
              />
            ) : null}

            {pestana === 'opciones' ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Input
                  maxLength={100}
                  label="Texto (SKU o nombre)"
                  icon={<Search />}
                  placeholder="Filtrar productos…"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                />
                <SelectBuscable
                  label="Condición de stock"
                  valor={condicionStock}
                  onCambio={(v) => setCondicionStock((v || 'con_stock') as CondicionStockInventario)}
                  opciones={[
                    { valor: 'con_stock', etiqueta: 'Con existencia (> 0)' },
                    { valor: 'bajo_minimo', etiqueta: 'Solo bajo mínimo' },
                    { valor: 'sin_stock', etiqueta: 'Sin existencia (0)' },
                    { valor: 'todos', etiqueta: 'Todos' },
                  ]}
                />
                <SelectBuscable
                  label="Estado del catálogo"
                  valor={estado}
                  onCambio={(v) => setEstado(v as EstadoArticuloInventario)}
                  opciones={[
                    { valor: 'activos', etiqueta: 'Activos' },
                    { valor: 'inactivos', etiqueta: 'Inactivos' },
                    { valor: '', etiqueta: 'Todos' },
                  ]}
                />
                <SelectBuscable
                  label="Unidad de medida"
                  vacio="Todas"
                  valor={unidad}
                  onCambio={setUnidad}
                  opciones={(unidades ?? []).map((u) => ({ valor: u.codigo, etiqueta: u.nombre }))}
                />
                <SelectBuscable
                  label="Ordenar resultado"
                  valor={orden}
                  onCambio={(v) => setOrden((v || 'valor_desc') as OrdenInventario)}
                  opciones={[
                    ...(ambito === 'movimientos' ? [{ valor: 'fecha_desc', etiqueta: 'Fecha más reciente' }] : []),
                    ...(veValor ? [{ valor: 'valor_desc', etiqueta: 'Mayor valor (USD)' }] : []),
                    { valor: 'stock_desc', etiqueta: 'Mayor cantidad / stock' },
                    { valor: 'almacen_asc', etiqueta: 'Almacén (A → Z)' },
                    { valor: 'nombre_asc', etiqueta: 'Nombre (A → Z)' },
                    { valor: 'sku_asc', etiqueta: 'Código SKU (A → Z)' },
                  ]}
                />
              </div>
            ) : null}
          </div>

          {/* Columnas personalizables y Formato PDF */}
          <div className="border-hairline rounded-xl border p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Columns3 className="text-ink/55 size-4" />
                <span className="text-ink/85 text-xs font-semibold">Columnas y presentación PDF</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="border-hairline inline-flex overflow-hidden rounded-md border text-xs">
                  <button
                    type="button"
                    onClick={() => setFormatoPresentacion('fichas')}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 font-medium',
                      formatoPresentacion === 'fichas' ? 'bg-royal-600 text-white' : 'text-ink/70 hover:bg-ink/5',
                    )}
                  >
                    <LayoutGrid className="size-3.5" />
                    Fichas Ejecutivas
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormatoPresentacion('tabla')}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 font-medium',
                      formatoPresentacion === 'tabla' ? 'bg-royal-600 text-white' : 'text-ink/70 hover:bg-ink/5',
                    )}
                  >
                    <Table2 className="size-3.5" />
                    Tabla
                  </button>
                </div>
                {formatoPresentacion === 'tabla' ? (
                  <label className="text-ink/70 flex cursor-pointer items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      className="accent-royal-600 size-3.5"
                      checked={apaisado || columnasActivas.length > 7}
                      disabled={columnasActivas.length > 7}
                      onChange={(e) => setApaisado(e.target.checked)}
                    />
                    Horizontal en PDF
                  </label>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {columnasDisponibles.map((c) => {
                const activa = columnasActivas.includes(c.clave)
                return (
                  <button
                    key={c.clave}
                    type="button"
                    onClick={() => alternarColumna(c.clave)}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                      activa
                        ? 'border-royal-600/40 bg-royal-50 text-royal-800'
                        : 'border-hairline text-ink/55 hover:bg-ink/4',
                    )}
                  >
                    {activa ? '✓ ' : ''}
                    {c.etiqueta}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Vista previa rápida */}
          {resultado.filas.length > 0 ? (
            <div className="border-hairline overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[540px] text-xs">
                <thead>
                  <tr className="bg-ink/4 text-ink/60 border-hairline border-b text-left">
                    {columnasActivas.map((k) => {
                      const c = campo(k)
                      return (
                        <th
                          key={k}
                          className={cn('px-3 py-2 font-semibold', c.alineacion === 'right' && 'text-right')}
                        >
                          {c.etiqueta}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {resultado.filas.slice(0, 6).map((f, idx) => (
                    <tr key={idx} className="border-hairline border-b last:border-0">
                      {columnasActivas.map((k) => {
                        const c = campo(k)
                        return (
                          <td
                            key={k}
                            className={cn(
                              'px-3 py-1.5',
                              c.alineacion === 'right' && 'tabular text-right',
                            )}
                          >
                            {formatearCeldaReporteInventario(f, k)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {resultado.filas.length > 6 ? (
                <p className="text-ink/50 border-hairline border-t px-3 py-1.5 text-[11px]">
                  Mostrando primeras 6 de {enteros(resultado.filas.length)} filas de la vista previa.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-ink/55 py-3 text-center text-sm">
              Ningún almacén ni producto coincide con los filtros actuales.
            </p>
          )}
        </div>
      </Modal>

      <Visor
        abierto={pdf !== null}
        onCerrar={() => setPdf(null)}
        blob={pdf?.blob ?? null}
        nombreArchivo={pdf?.nombre ?? ''}
        titulo={`Inventario · ${dimensionLabel}`}
      />

      {verWhatsapp ? (
        <ModalWhatsappCompra
          titulo={`Inventario (${dimensionLabel}) · WhatsApp`}
          texto={construirWhatsappInventario(resultado, {
            empresa: empresaDelPapel(empresa).razonSocial,
            ambito,
            dimensionLabel,
            alcanceLabel,
            criterio: criterioEnPalabras(),
            actor: yo,
            desde,
            hasta,
          })}
          onCerrar={() => setVerWhatsapp(false)}
        />
      ) : null}
    </>
  )
}
