import { useMemo, useState } from 'react'
import {
  Columns3,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Landmark,
  Layers,
  ListTree,
  Package,
  RotateCcw,
  Search,
  Tags,
  Warehouse,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Segmento } from '@/components/ui/Segmento'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Visor } from '@/components/Visor'
import { useArticulos, useCategoriasDeInventario, useUnidades } from '@/lib/api/catalogo'
import { esContainer, useAlmacenes, useExistencias, usePropietarios } from '@/lib/api/inventario'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { useSesion } from '@/lib/sesion'
import { detalleDeDueno, esAjeno } from '@/lib/deQuien'
import { armarReporteDinamicoInventarioPdf } from '@/lib/ficha/inventarioMggPdf'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { bajarArchivo, escribirXlsx } from '@/lib/xlsx'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import { cn } from '@/lib/cn'
import { dolares, enteros } from '@/lib/formato'
import {
  CAMPOS_POR_DEFECTO_INVENTARIO,
  CAMPOS_REPORTE_INVENTARIO,
  esColumnaAplicableModoInventario,
  filaTotalesInventario,
  formatearCeldaReporteInventario,
  formatearNumeroInventario,
  procesarReporteDinamicoInventario,
  type AlcancePropiedadInventario,
  type CondicionStockInventario,
  type EstadoArticuloInventario,
  type ModoAgrupacionInventario,
  type OrdenInventario,
} from '@/lib/inventario/reporteDinamico'
import { almacenUsable, filaUsable } from './comun'

const NINGUNO = '__ninguno__'

const MODOS: Array<{ id: ModoAgrupacionInventario; etiqueta: string; icono: typeof Warehouse }> = [
  { id: 'almacen', etiqueta: 'Por Almacén', icono: Warehouse },
  { id: 'dueno', etiqueta: 'Por Dueño', icono: Landmark },
  { id: 'categoria', etiqueta: 'Por Categoría', icono: Tags },
  { id: 'producto', etiqueta: 'Por Producto', icono: Package },
  { id: 'detallado', etiqueta: 'Detallado', icono: ListTree },
]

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
  const [columnasPorModo, setColumnasPorModo] = useState<Record<ModoAgrupacionInventario, string[]>>({
    ...CAMPOS_POR_DEFECTO_INVENTARIO,
  })
  const [apaisado, setApaisado] = useState(false)
  const [generando, setGenerando] = useState<'csv' | 'pdf' | 'excel' | null>(null)
  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)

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
    () => CAMPOS_REPORTE_INVENTARIO.filter((c) => esColumnaAplicableModoInventario(c.clave, modo, veValor)),
    [modo, veValor],
  )

  const columnasActivas = useMemo(() => {
    const elegidas = columnasPorModo[modo] ?? CAMPOS_POR_DEFECTO_INVENTARIO[modo]
    const validas = elegidas.filter((k) => esColumnaAplicableModoInventario(k, modo, veValor))
    return validas.length > 0 ? validas : columnasDisponibles.map((c) => c.clave)
  }, [columnasPorModo, modo, veValor, columnasDisponibles])

  const cambiarModo = (nuevo: ModoAgrupacionInventario) => {
    setModo(nuevo)
    if (nuevo === 'detallado') setOrden('almacen_asc')
    else if (orden === 'almacen_asc') setOrden('valor_desc')
  }

  const alternarColumna = (clave: string) => {
    const actual = columnasActivas
    const siguiente = actual.includes(clave)
      ? actual.length > 1
        ? actual.filter((k) => k !== clave)
        : actual
      : [...actual, clave]
    setColumnasPorModo((prev) => ({ ...prev, [modo]: siguiente }))
  }

  const resultado = useMemo(
    () =>
      procesarReporteDinamicoInventario({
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
      }),
    [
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
      modo,
      orden,
      veValor,
    ],
  )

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
    setOrden(modo === 'detallado' ? 'almacen_asc' : 'valor_desc')
    setColumnasPorModo({ ...CAMPOS_POR_DEFECTO_INVENTARIO })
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
        ['Registros', enteros(resultado.resumen.totalFilas)],
        ['Almacenes', enteros(resultado.resumen.totalAlmacenes)],
        ['Productos (SKU)', enteros(resultado.resumen.totalSkus)],
        ['Unidades', formatearNumeroInventario(resultado.resumen.totalUnidades)],
        ...(resultado.resumen.totalValorUsd != null
          ? [['Valor total', dolares(resultado.resumen.totalValorUsd)] as [string, string]]
          : []),
      ]
      setPdf(
        await armarReporteDinamicoInventarioPdf({
          titulo: `Inventario · ${dimensionLabel}`,
          alcanceLabel,
          dimensionLabel,
          criterio: criterioEnPalabras(),
          resumenPares,
          columnas: cols,
          filas: filasPdf,
          totales: filaTotalesInventario(columnasActivas, resultado),
          apaisado: apaisado || columnasActivas.length > 7,
          empresa: empresaDelPapel(empresa),
          emitidoPor: yo ?? '',
          momento: new Date(),
          nombreArchivo: `inventario-${modo}-${hoyEnCaracas()}.pdf`,
        }),
      )
      toast(`PDF generado · ${enteros(resultado.resumen.totalFilas)} fila(s)`, 'success')
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo armar el PDF'), 'error')
    } finally {
      setGenerando(null)
    }
  }

  const exportarExcel = () => {
    if (resultado.filas.length === 0) return toast('Ningún registro coincide con los filtros', 'warning')
    setGenerando('excel')
    try {
      const columnas = columnasActivas.map((k) => {
        const c = campo(k)
        return { titulo: c.etiqueta, ancho: c.anchoExcel }
      })
      const filas = resultado.filas.map((f) =>
        columnasActivas.map((k) => {
          const val = (f as unknown as Record<string, unknown>)[k]
          return val == null ? '' : typeof val === 'number' ? Math.round(val * 100) / 100 : String(val)
        }),
      )
      const tot = filaTotalesInventario(columnasActivas, resultado)
      const blob = escribirXlsx({
        nombre: `Inventario ${dimensionLabel}`.slice(0, 31),
        columnas,
        filas: tot ? [...filas, tot] : filas,
      })
      bajarArchivo(blob, `inventario-${modo}-${hoyEnCaracas()}.xlsx`)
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
                onClick={exportarCsv}
              >
                <Download className="mr-1.5 size-4" />
                CSV
              </Button>
              <Button
                variant="outline"
                disabled={generando !== null || resultado.filas.length === 0}
                onClick={exportarExcel}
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
              {MODOS.map((m) => {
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

          {/* Columnas personalizables */}
          <div className="border-hairline rounded-xl border p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Columns3 className="text-ink/55 size-4" />
                <span className="text-ink/85 text-xs font-semibold">Columnas a incluir</span>
              </div>
              <label className="text-ink/70 flex cursor-pointer items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  className="accent-royal-600 size-3.5"
                  checked={apaisado || columnasActivas.length > 7}
                  disabled={columnasActivas.length > 7}
                  onChange={(e) => setApaisado(e.target.checked)}
                />
                Orientación horizontal en PDF
              </label>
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
    </>
  )
}
