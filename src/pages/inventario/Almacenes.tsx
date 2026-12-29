import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import {
  BarChart3,
  FileText,
  Landmark,
  PackageOpen,
  Pencil,
  Plus,
  Search,
  Warehouse,
  Wrench,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Pestanas } from '@/components/Pestanas'
import { PESTANAS_SITIOS } from '@/components/pestanasDeModulos'
import { DeQuienEs } from '@/components/DeQuienEs'
import { Visor } from '@/components/Visor'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Segmento } from '@/components/ui/Segmento'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import {
  TIPOS_ALMACEN,
  esContainer,
  guardaMaterial,
  useAlmacenes,
  useExistencias,
  useGuardarAlmacen,
  useAsignarAlmacenPadre,
  enArbol,
  usePropietarios,
} from '@/lib/api/inventario'
import type { Almacen, Existencia } from '@/lib/api/inventario'
import { detalleDeDueno, esAjeno } from '@/lib/deQuien'
import {
  FUERA_DE_VALORES,
  VALOR_VACIO,
  useQueImpideDesactivarAlmacen,
  valorContainersDeAlmacenes,
  valorPropiosDeAlmacenes,
  valorTercerosDeAlmacenes,
  valoresPorAlmacen,
} from '@/lib/api/almacenesValor'
import { useCategoriasDeInventario } from '@/lib/api/catalogo'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { useEmpleados } from '@/lib/api/nomina'
import { useMisAcciones, useMisPermisos } from '@/lib/api/usuarios'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarReporteGeneral } from '@/lib/ficha/reporteAlmacen'
import { dolares, enteros } from '@/lib/formato'
import { useSesion } from '@/lib/sesion'
import { cn } from '@/lib/cn'
import { DetalleAlmacen } from './almacenes/DetalleAlmacen'
import { ModalConsumoAlmacen } from './almacenes/ModalConsumoAlmacen'
import { ModalReporteAlmacen } from './almacenes/ModalReporteAlmacen'
import { cantidad, guardarVista, leerVista, productos, renglonesDeReporte } from './almacenes/comun'
import { rutaDeAlmacen } from './depositos'

/*
  ▣ ALMACENES COMO MGG (fase 6, 08/11/2026)

  La pantalla de almacenes de MGG (`AlmacenesView.tsx`, archivo 1 §3-4 del
  spec `mgg-inventario`) con lo que La Cantera ya tenía:
  - «▦ Kanban» / «☰ Lista». Cada almacén con «VALOR TOTAL» y «{n} producto(s)
    · {n} und.», y sus botones 📄 (reporte), 📊 (consumo), ✎ (el formulario de
    siempre) y ✕ (desactivar, con lo que la base dice que lo impide).
  - Se quedan Tipo, Dueño, Responsable y «Recibe compras»: son de La Cantera y
    MGG no los tiene.
  - La tarjeta de un taller lleva a Talleres, donde viven sus órdenes.
  - Tocar un almacén abre su detalle (`?almacen=ID`, sin ruta nueva).

  Lo que no se copia: sedes, subalmacenes y ubicación física (no existen aquí y
  no hay migración en esta fase), y eliminar un almacén (aquí se desactiva: su
  libro no se borra).

  Combustible no se toca: los tanques siguen en «☰ Lista», donde estaban, pero
  fuera de los valores, del kanban, del reporte y del consumo. «En tránsito» ya
  no se listaba (lo esconde `useAlmacenes`).
*/

type Vista = 'kanban' | 'lista'
const CLAVE_VISTA = 'lacantera.almacenes.vista'

const vacio = {
  codigo: '',
  nombre: '',
  tipo: 'ALMACEN',
  ubicacion: '',
  recibe_compras: false,
  activo: true,
  propietario: 'LACANTERA',
  responsable_id: '',
  capacidad: '',
  trabajos_a_la_vez: '',
  /** Subalmacén de MGG (11/11/2026): el almacén del que cuelga; vacío = principal. */
  padre_id: '',
}

/** Los que no entran en los valores ni en el kanban. */
const fuera = (a: Almacen) => FUERA_DE_VALORES.includes(a.tipo)

/** Un patio de máquinas no guarda material: no tiene valor, ni reporte, ni consumo. */
const conMaterial = (a: Almacen) => !fuera(a) && guardaMaterial(a.tipo)

export function Almacenes() {
  const navegar = useNavigate()
  const [params, setParams] = useSearchParams()

  // `true` al final: esta es la pantalla donde se administran, así que aquí
  // sí aparecen los sitios que no guardan material.
  const { data, isPending, error } = useAlmacenes(false, true)
  const guardar = useGuardarAlmacen()
  const asignarPadre = useAsignarAlmacenPadre()
  const nombreDelAlmacen = (id?: number | null) => (data ?? []).find((x) => x.id === id)?.nombre ?? null
  const { data: propietarios } = usePropietarios()
  const { data: empleados } = useEmpleados(true)
  const existenciasQ = useExistencias()
  const { data: categorias } = useCategoriasDeInventario()
  const { data: empresa } = useEmpresa()
  const { nombre: yo } = useSesion()
  const [edicion, setEdicion] = useState<(typeof vacio & { id?: number }) | null>(null)

  /*
    Quién ve ✎, ✕ y «+ Agregar almacén»: quien escribe en Inventario o tiene
    la casilla «Crear y corregir los sitios». La base vuelve a comprobarlo.
  */
  const { puede: alcanza } = useMisPermisos()
  const { puede: puedeAccion } = useMisAcciones()
  const escribe = alcanza('INVENTARIO', 'ESCRITURA') || puedeAccion('INVENTARIO.GUARDAR_ALMACEN')

  const [vista, setVistaEstado] = useState<Vista>(() => leerVista(CLAVE_VISTA, 'kanban', ['kanban', 'lista']))
  const setVista = (v: Vista) => {
    setVistaEstado(v)
    guardarVista(CLAVE_VISTA, v)
  }
  const [filtroPropiedad, setFiltroPropiedad] = useState<'todos' | 'propios' | 'terceros'>('todos')
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'ALMACEN' | 'TALLER' | 'CONTAINER' | 'PATIO'>('todos')
  const [busqueda, setBusqueda] = useState('')
  const [filtroDueno, setFiltroDueno] = useState('')
  const [tituloGeneralPdf, setTituloGeneralPdf] = useState('Reporte de inventario')
  const [reporteDe, setReporteDe] = useState<Almacen | null>(null)
  const [consumoDe, setConsumoDe] = useState<Almacen | null>(null)
  const [desactivando, setDesactivando] = useState<Almacen | null>(null)
  const [general, setGeneral] = useState<ArchivoArmado | null>(null)
  const [armandoGeneral, setArmandoGeneral] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<unknown>(null)

  const abrir = (a?: Almacen, tipoDefecto: string = 'ALMACEN') => {
    // Un error de antes (un ✓ que la base negó) no se arrastra al formulario.
    guardar.reset()
    setEdicion(
      a
        ? {
            id: a.id,
            codigo: a.codigo,
            nombre: a.nombre,
            tipo: a.tipo,
            ubicacion: a.ubicacion ?? '',
            recibe_compras: a.recibe_compras,
            activo: a.activo,
            propietario: a.propietario ?? 'LACANTERA',
            responsable_id: a.responsable_id ? String(a.responsable_id) : '',
            capacidad: a.capacidad ?? '',
            trabajos_a_la_vez: a.trabajos_a_la_vez ? String(a.trabajos_a_la_vez) : '',
            padre_id: a.padre_id ? String(a.padre_id) : '',
          }
        : { ...vacio, tipo: tipoDefecto },
    )
  }

  useEffect(() => {
    if (params.get('nuevo') !== '1' || !escribe) return
    setEdicion({ ...vacio })
    setParams((actuales) => {
      const siguientes = new URLSearchParams(actuales)
      siguientes.delete('nuevo')
      return siguientes
    }, { replace: true })
  }, [params, setParams, escribe])

  const cambiar = (c: Partial<typeof vacio>) => setEdicion((e) => (e ? { ...e, ...c } : e))

  /* Solo los activos vienen del gancho: quien lleve un almacén y ya no trabaje
     aquí sale como «Sin asignar», que es la verdad —nadie responde— y no un
     nombre que ya no se puede llamar. */
  const nombreDe = (id?: number | null) => {
    const e = (empleados ?? []).find((x) => x.id === id)
    return e ? `${e.nombres} ${e.apellidos}` : null
  }

  const etiquetaDeCategoria = useMemo(() => {
    const mapa = new Map((categorias ?? []).map((c) => [c.codigo, c.etiqueta]))
    return (codigo: string) => mapa.get(codigo) ?? codigo
  }, [categorias])

  const tipoDe = (a: Almacen) => TIPOS_ALMACEN.find((t) => t.valor === a.tipo)?.etiqueta ?? a.tipo

  // ------------------------------------------------------------ valores
  const existencias = useMemo(
    () => (existenciasQ.data ?? []).filter((e) => !FUERA_DE_VALORES.includes(e.almacen_tipo ?? '')),
    [existenciasQ.data],
  )
  const valores = useMemo(() => valoresPorAlmacen(existencias), [existencias])
  const bajoMinimoPorAlmacen = useMemo(() => {
    const m = new Map<number, number>()
    for (const e of existencias) {
      const min = Number(e.stock_minimo) || 0
      const ex = Number(e.existencia) || 0
      if (min > 0 && ex <= min) m.set(e.almacen_id, (m.get(e.almacen_id) ?? 0) + 1)
    }
    return m
  }, [existencias])
  const filasDe = (id: number): Existencia[] => existencias.filter((e) => e.almacen_id === id)
  /*
    El valor llega NULO a quien no tiene INVENTARIO.VER_VALORACION (la vista lo
    anula en la base). Sin valor visible, «VALOR TOTAL» dice «—» y no $ 0,00.
  */
  const veValor =
    existencias.length === 0
      ? puedeAccion('INVENTARIO.VER_VALORACION')
      : existencias.some((e) => e.valor_usd !== null)

  const kanbanBase = useMemo(
    () =>
      enArbol((data ?? []).filter((a) => !fuera(a)))
        .map((x) => x.a)
        .sort((a, b) => Number(b.activo) - Number(a.activo)),
    [data],
  )
  const kanban = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return kanbanBase.filter((a) => {
      if (filtroDueno && (a.propietario ?? 'LACANTERA') !== filtroDueno) return false
      if (!filtroDueno) {
        if (filtroPropiedad === 'propios' && esAjeno(a.propietario)) return false
        if (filtroPropiedad === 'terceros' && !esAjeno(a.propietario)) return false
      }
      if (filtroTipo !== 'todos' && a.tipo !== filtroTipo) return false
      if (q && !`${a.nombre} ${a.codigo} ${a.ubicacion ?? ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [kanbanBase, filtroPropiedad, filtroDueno, filtroTipo, busqueda])
  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return enArbol(
      (data ?? []).filter((a) => {
        if (filtroDueno && (a.propietario ?? 'LACANTERA') !== filtroDueno) return false
        if (!filtroDueno) {
          if (filtroPropiedad === 'propios' && esAjeno(a.propietario)) return false
          if (filtroPropiedad === 'terceros' && !esAjeno(a.propietario)) return false
        }
        if (filtroTipo !== 'todos' && a.tipo !== filtroTipo) return false
        if (q && !`${a.nombre} ${a.codigo} ${a.ubicacion ?? ''}`.toLowerCase().includes(q)) return false
        return true
      }),
    )
  }, [data, filtroPropiedad, filtroDueno, filtroTipo, busqueda])

  const tanques = (data ?? []).filter(fuera).length
  const sitiosMaterial = useMemo(() => kanbanBase.filter((a) => a.activo && conMaterial(a)), [kanbanBase])
  const cantidadPropios = sitiosMaterial.filter((a) => !esAjeno(a.propietario)).length
  const cantidadTerceros = sitiosMaterial.filter((a) => esAjeno(a.propietario)).length
  const talleresActivos = sitiosMaterial.filter((a) => a.tipo === 'TALLER')
  const cantidadContainers = sitiosMaterial.filter((a) => esContainer(a.tipo)).length
  const valorPropios = valorPropiosDeAlmacenes(kanbanBase, valores)
  const valorTerceros = valorTercerosDeAlmacenes(kanbanBase, valores)
  const valorContainers = valorContainersDeAlmacenes(kanbanBase, valores)
  const valorTalleres = talleresActivos.reduce((s, a) => s + (valores.get(a.id) ?? VALOR_VACIO).valor, 0)
  const resumenSeleccion = useMemo(() => {
    let items = 0
    let unidades = 0
    let valor = 0
    for (const a of kanban) {
      if (!conMaterial(a)) continue
      const v = valores.get(a.id) ?? VALOR_VACIO
      items += v.items
      unidades += v.unidades
      valor += v.valor
    }
    return { sitios: kanban.length, items, unidades, valor }
  }, [kanban, valores])
  const opcionesTipo = useMemo(
    () => [
      { valor: 'todos', etiqueta: 'Todos' },
      ...(kanbanBase.some((a) => a.tipo === 'ALMACEN') ? [{ valor: 'ALMACEN', etiqueta: 'Almacenes' }] : []),
      ...(kanbanBase.some((a) => a.tipo === 'TALLER') ? [{ valor: 'TALLER', etiqueta: 'Talleres' }] : []),
      ...(kanbanBase.some((a) => a.tipo === 'CONTAINER') ? [{ valor: 'CONTAINER', etiqueta: 'Containers' }] : []),
      ...(kanbanBase.some((a) => a.tipo === 'PATIO') ? [{ valor: 'PATIO', etiqueta: 'Patios' }] : []),
    ],
    [kanbanBase],
  )

  // ----------------------------------------------------------- acciones
  const seleccionado = (data ?? []).find((a) => String(a.id) === params.get('almacen')) ?? null

  /** Tocar un almacén o taller abre su detalle (existencias, valor y reporte); combustible abre su ficha. */
  const abrirAlmacen = (a: Almacen) => {
    if (fuera(a)) {
      if (escribe) abrir(a)
    } else setParams({ almacen: String(a.id) })
  }

  const guardarActivo = (a: Almacen, activo: boolean) =>
    guardar.mutateAsync({
      id: a.id,
      codigo: a.codigo,
      nombre: a.nombre,
      tipo: a.tipo,
      ubicacion: a.ubicacion,
      recibe_compras: a.recibe_compras,
      activo,
      propietario: a.propietario,
      // Viaja el que tiene: nulo aquí sería soltar el cargo, y no se pidió eso.
      responsable_id: a.responsable_id ?? null,
      capacidad: a.capacidad ?? null,
      trabajos_a_la_vez: a.trabajos_a_la_vez ?? null,
    })

  const reporteGeneral = async (alcance: 'propios' | 'terceros') => {
    setArmandoGeneral(true)
    setErrorGeneral(null)
    try {
      const incluidos = kanbanBase.filter((a) => {
        if (!a.activo || !conMaterial(a)) return false
        if (alcance === 'terceros') {
          if (filtroDueno) return (a.propietario ?? 'LACANTERA') === filtroDueno
          return esAjeno(a.propietario)
        }
        return !esAjeno(a.propietario) && !esContainer(a.tipo)
      })
      setTituloGeneralPdf(
        alcance === 'terceros'
          ? 'Reporte independiente · Terceros / Gobernación'
          : 'Reporte de inventario propio · La Cantera',
      )
      setGeneral(
        await armarReporteGeneral({
          almacenes: incluidos.map((a) => ({
            nombre: a.nombre,
            codigo: a.codigo,
            propietario: esAjeno(a.propietario) ? detalleDeDueno(a.propietario) : null,
            renglones: renglonesDeReporte(filasDe(a.id), etiquetaDeCategoria),
          })),
          alcance: alcance === 'terceros' ? 'Terceros / Gobernación' : 'Inventario propio · La Cantera',
          empresa: empresaDelPapel(empresa),
          emitidoPor: yo ?? '',
          momento: new Date(),
        }),
      )
    } catch (e) {
      setErrorGeneral(e)
    } finally {
      setArmandoGeneral(false)
    }
  }

  /** Los botones de un almacén, iguales en la tarjeta y en la fila. */
  const acciones = (a: Almacen, conTexto = false) => (
    <div className="flex flex-wrap items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      {conTexto && !fuera(a) ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => abrirAlmacen(a)}
          title={a.tipo === 'TALLER' ? 'Ver el taller en Talleres' : 'Ver productos del almacén'}
        >
          Ver
        </Button>
      ) : null}
      {conMaterial(a) ? (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void navegar(rutaDeAlmacen(a.id))}
            title="Abrir inventario de este almacén"
          >
            <PackageOpen className="size-4" />
            {conTexto ? <span className="ml-1">Inventario</span> : null}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setReporteDe(a)}
            title="Reporte del almacén (Excel / PDF)"
          >
            <FileText className="size-4" />
            {conTexto ? <span className="ml-1">Reporte</span> : null}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConsumoDe(a)}
            title="Gráfica de consumo por producto"
          >
            <BarChart3 className="size-4" />
            {conTexto ? <span className="ml-1">Consumo</span> : null}
          </Button>
        </>
      ) : null}
      {escribe ? (
        <>
          <Button variant="ghost" size="sm" onClick={() => abrir(a)} title="Editar">
            <Pencil className="size-3.5" />
            {conTexto ? <span className="ml-1">Editar</span> : null}
          </Button>
          {/* Combustible no se toca: su tanque se apaga desde el formulario, como siempre. */}
          {fuera(a) ? null : a.activo ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-danger hover:text-danger"
              onClick={() => setDesactivando(a)}
              title="Desactivar"
            >
              ✕
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="text-success hover:text-success"
              disabled={guardar.isPending}
              onClick={() => void guardarActivo(a, true).catch(() => undefined)}
              title="Activar"
            >
              ✓
            </Button>
          )}
        </>
      ) : null}
    </div>
  )

  /** Etiquetas limpias sin ruido: dueño externo primero cuando aplica, tipo neutro si es container. */
  const marcas = (a: Almacen) => (
    <>
      <DeQuienEs propietario={a.propietario} />
      <Chip tone={a.tipo === 'TALLER' ? 'info' : 'neutral'}>
        {esContainer(a.tipo) ? 'Container · Independiente' : tipoDe(a)}
      </Chip>
      {a.recibe_compras ? <Chip tone="royal">Recibe compras</Chip> : null}
      {a.activo ? null : <Chip tone="neutral">Inactivo</Chip>}
    </>
  )

  return (
    <>
      <PageHeader
        eyebrow="Inventario"
        title="Almacenes y sitios"
        description="Gestión de almacenes, patios, talleres y containers. Asigna «Gobernación» u otro dueño para aislar su inventario y reportes sin afectar a La Cantera."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<FileText className="size-4" />}
              title="Descargar PDF solo del inventario propio de La Cantera (excluye terceros y containers)"
              disabled={armandoGeneral || existenciasQ.isPending}
              onClick={() => void reporteGeneral('propios')}
            >
              {armandoGeneral ? 'Generando…' : 'PDF La Cantera'}
            </Button>
            {cantidadTerceros > 0 ? (
              <Button
                variant="outline"
                size="sm"
                icon={<Landmark className="size-4" />}
                title="Descargar PDF independiente solo de los almacenes y containers de Gobernación / terceros"
                disabled={armandoGeneral || existenciasQ.isPending}
                onClick={() => void reporteGeneral('terceros')}
              >
                PDF Terceros
              </Button>
            ) : null}
            {escribe ? (
              <Button icon={<Plus className="size-4" />} size="sm" onClick={() => abrir(undefined, 'ALMACEN')}>
                Nuevo almacén / container
              </Button>
            ) : null}
          </div>
        }
      />

      <Pestanas pestanas={PESTANAS_SITIOS} />

      {isPending ? <Cargando /> : null}
      {error ? <ErrorDeCarga error={error} /> : null}
      {existenciasQ.error ? <ErrorDeCarga error={existenciasQ.error} className="mb-4" /> : null}
      {errorGeneral ? <ErrorDeCarga error={errorGeneral} className="mb-4" /> : null}
      {/* Lo que la base contestó al ✓ de activar (los modales enseñan el suyo). */}
      {guardar.error && !edicion && !desactivando ? (
        <ErrorDeCarga error={guardar.error} className="mb-4" />
      ) : null}

      {seleccionado && !fuera(seleccionado) ? (
        <DetalleAlmacen
          key={seleccionado.id}
          almacen={seleccionado}
          filas={filasDe(seleccionado.id)}
          etiquetaDeCategoria={etiquetaDeCategoria}
          escribe={escribe}
          onVolver={() => setParams({})}
          onConsumo={() => setConsumoDe(seleccionado)}
          onEditar={escribe ? () => abrir(seleccionado) : undefined}
        />
      ) : null}

      {!seleccionado && data && data.length === 0 ? (
        <Card>
          <Vacio
            icono={<Warehouse />}
            titulo="No hay almacenes."
            descripcion="Creá el primero con «+ Agregar almacén»: se necesita al menos uno para recibir material."
            accion={
              escribe ? (
                <Button icon={<Plus />} onClick={() => abrir()}>
                  Agregar almacén
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : null}

      {!seleccionado && data && data.length > 0 ? (
        <>
          {/* Tarjetas resumen del valor total calculadas solo sobre los sitios autorizados del usuario */}
          <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="border-hairline border p-4">
              <p className="text-ink/50 text-2xs font-mono tracking-[0.12em] uppercase">
                Propio · La Cantera
              </p>
              <p className="text-royal-700 dark:text-royal-300 tabular mt-1 text-2xl font-semibold">
                {existenciasQ.isPending ? '…' : veValor ? dolares(valorPropios) : `${enteros(cantidadPropios)} sitio(s)`}
              </p>
              <p className="text-ink/55 mt-1 text-xs">
                {veValor ? `${enteros(cantidadPropios)} sitio(s) activos asignados` : 'Sin permiso de valoración'}
              </p>
            </Card>
            {cantidadTerceros > 0 ? (
              <Card className="border-hairline border p-4">
                <p className="text-warning text-2xs font-mono tracking-[0.12em] uppercase">
                  Terceros / Gobernación
                </p>
                <p className="text-warning tabular mt-1 text-2xl font-semibold">
                  {existenciasQ.isPending ? '…' : veValor ? dolares(valorTerceros) : `${enteros(cantidadTerceros)} sitio(s)`}
                </p>
                <p className="text-ink/55 mt-1 text-xs">
                  {enteros(cantidadTerceros)} sitio(s) independientes bajo custodia
                </p>
              </Card>
            ) : null}
            {talleresActivos.length > 0 ? (
              <Card className="border-hairline border p-4">
                <p className="text-info text-2xs font-mono tracking-[0.12em] uppercase">
                  Talleres autorizados
                </p>
                <p className="text-ink/90 tabular mt-1 text-2xl font-semibold">
                  {existenciasQ.isPending
                    ? '…'
                    : veValor
                      ? dolares(valorTalleres)
                      : `${enteros(talleresActivos.length)} taller(es)`}
                </p>
                <p className="text-ink/55 mt-1 text-xs">
                  {enteros(talleresActivos.length)} taller(es) con material
                </p>
              </Card>
            ) : null}
            <Card className="border-hairline border p-4">
              <p className="text-ink/50 text-2xs font-mono tracking-[0.12em] uppercase">
                En vista actual ({enteros(resumenSeleccion.sitios)})
              </p>
              <p className="text-ink/90 tabular mt-1 text-2xl font-semibold">
                {existenciasQ.isPending
                  ? '…'
                  : veValor
                    ? dolares(resumenSeleccion.valor)
                    : `${enteros(resumenSeleccion.items)} productos`}
              </p>
              <p className="text-ink/55 mt-1 text-xs">
                {productos(resumenSeleccion.items)} · {cantidad(resumenSeleccion.unidades)} und.
                {cantidadContainers > 0 && veValor ? ` · ${enteros(cantidadContainers)} container(s) (${dolares(valorContainers)})` : ''}
              </p>
            </Card>
          </div>

          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-hairline bg-surface p-3">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <Input
                maxLength={80}
                label="Buscar almacén o taller"
                icon={<Search />}
                placeholder="Nombre, código o ubicación…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <SelectBuscable
                label="Ir directo a un almacén o taller"
                vacio="Seleccionar para abrir su detalle…"
                valor=""
                onCambio={(id) => {
                  if (id) setParams({ almacen: id })
                }}
                opciones={kanbanBase.filter(conMaterial).map((a) => {
                  const v = valores.get(a.id) ?? VALOR_VACIO
                  return {
                    valor: String(a.id),
                    codigo: a.codigo,
                    nombre: a.nombre,
                    detalle: [
                      tipoDe(a),
                      esAjeno(a.propietario) ? 'Tercero' : 'La Cantera',
                      veValor ? dolares(v.valor) : `${enteros(v.items)} prod.`,
                    ].join(' · '),
                  }
                })}
              />
              {(propietarios ?? []).length > 1 ? (
                <SelectBuscable
                  label="Dueño del material"
                  vacio="Cualquier dueño"
                  valor={filtroDueno}
                  onCambio={setFiltroDueno}
                  opciones={(propietarios ?? []).map((d) => ({
                    valor: d.codigo,
                    nombre: d.nombre,
                    detalle: d.es_la_casa ? 'Propio' : 'Tercero / ente externo',
                  }))}
                />
              ) : null}
              <div className="flex flex-wrap items-end gap-2">
                <Segmento
                  valor={vista}
                  onCambio={(v) => setVista(v as Vista)}
                  opciones={[
                    { valor: 'kanban', etiqueta: 'Tarjetas' },
                    { valor: 'lista', etiqueta: 'Tabla' },
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2.5">
              {opcionesTipo.length > 2 ? (
                <Segmento
                  valor={filtroTipo}
                  onCambio={(v) =>
                    setFiltroTipo(v as 'todos' | 'ALMACEN' | 'TALLER' | 'CONTAINER' | 'PATIO')
                  }
                  opciones={opcionesTipo}
                />
              ) : (
                <span />
              )}
              {(propietarios ?? []).length > 1 ? (
                <Segmento
                  valor={filtroPropiedad}
                  onCambio={(v) => {
                    setFiltroPropiedad(v as 'todos' | 'propios' | 'terceros')
                    setFiltroDueno('')
                  }}
                  opciones={[
                    { valor: 'todos', etiqueta: 'Todos' },
                    { valor: 'propios', etiqueta: 'Propios · La Cantera' },
                    {
                      valor: 'terceros',
                      etiqueta: `Terceros / Gobernación (${cantidadTerceros})`,
                    },
                  ]}
                />
              ) : null}
            </div>
          </div>

          {vista === 'kanban' ? (
            /* ------------------------------------------------- kanban */
            <>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(275px,1fr))]">
                {kanban.map((a) => {
                  const v = valores.get(a.id) ?? VALOR_VACIO
                  const bajos = bajoMinimoPorAlmacen.get(a.id) ?? 0
                  const taller = a.tipo === 'TALLER'
                  const container = esContainer(a.tipo)
                  const ajeno = esAjeno(a.propietario)
                  return (
                    <Card
                      key={a.id}
                      onClick={() => abrirAlmacen(a)}
                      title={
                        taller
                          ? 'Ver detalle e inventario del taller'
                          : ajeno
                            ? 'Sitio independiente de terceros (no afecta inventario de La Cantera)'
                            : 'Ver detalle del almacén'
                      }
                      className={cn(
                        'hover:shadow-primary relative flex cursor-pointer flex-col overflow-hidden transition-shadow',
                        !a.activo && 'opacity-60',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute inset-x-0 top-0 h-[3px]',
                          ajeno ? 'bg-warning' : taller ? 'bg-info' : 'bg-royal-600',
                        )}
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                        <div className="min-w-0">
                          <p className="text-ink/90 flex items-center gap-1.5 font-semibold">
                            {ajeno ? (
                              <Landmark className="text-warning size-4 shrink-0" />
                            ) : taller ? (
                              <Wrench className="text-info size-4 shrink-0" />
                            ) : (
                              <Warehouse className="text-royal-600 size-4 shrink-0" />
                            )}
                            <span className="truncate">
                              {a.padre_id ? `↳ ${a.nombre}` : a.nombre}
                            </span>
                          </p>
                          {a.padre_id && nombreDelAlmacen(a.padre_id) ? (
                            <p className="text-ink/50 text-xs">Sección de {nombreDelAlmacen(a.padre_id)}</p>
                          ) : null}
                          <p className="text-ink/45 text-xs">
                            <span className="font-mono">{a.codigo}</span> · {a.ubicacion || 'Sin ubicación'}
                          </p>
                        </div>
                        {acciones(a)}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {marcas(a)}
                        {bajos > 0 ? <Chip tone="warning">{bajos} bajo mín.</Chip> : null}
                      </div>

                      {conMaterial(a) ? (
                        <>
                          <div className="mt-4">
                            <p className="text-ink/45 text-2xs font-mono tracking-[0.12em] uppercase">
                              {ajeno
                                ? 'Valor bajo custodia'
                                : container
                                  ? 'Valor en container'
                                  : taller
                                    ? 'Valor asignado al taller'
                                    : 'Valor total'}
                            </p>
                            <p
                              className={cn(
                                'tabular text-2xl font-semibold',
                                ajeno ? 'text-warning' : 'text-royal-700 dark:text-royal-300',
                              )}
                            >
                              {existenciasQ.isPending ? '…' : veValor ? dolares(v.valor) : '—'}
                            </p>
                          </div>
                          <p className="text-ink/55 mt-1 text-sm">
                            {productos(v.items)} · {cantidad(v.unidades)} und.
                          </p>
                        </>
                      ) : (
                        <p className="text-ink/45 mt-4 text-sm">No guarda material.</p>
                      )}

                      <div className="text-ink/50 mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs">
                        <span className="truncate">
                          Resp.: {nombreDe(a.responsable_id) ?? <span className="text-ink/35">Sin asignar</span>}
                        </span>
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          {taller ? (
                            <button
                              type="button"
                              className="text-info hover:underline font-medium"
                              onClick={() => void navegar('/app/inventario/talleres')}
                            >
                              Órdenes ›
                            </button>
                          ) : null}
                          {conMaterial(a) ? (
                            <button
                              type="button"
                              className="text-royal-700 dark:text-royal-300 hover:underline font-medium"
                              onClick={() => void navegar(rutaDeAlmacen(a.id))}
                            >
                              Inventario ›
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
              {tanques > 0 ? (
                <p className="text-ink/45 mt-3 text-xs">
                  Los tanques de combustible no entran en estas cuentas: se ven en «☰ Lista» y en
                  Combustible.
                </p>
              ) : null}
            </>
          ) : (
            /* -------------------------------------------------- lista */
            <Card flush>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-sm">
                  <thead>
                    <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                      <th className="px-5 py-3 font-medium">Código</th>
                      <th className="px-3 py-3 font-medium">Almacén</th>
                      <th className="px-3 py-3 font-medium">Tipo</th>
                      <th className="px-3 py-3 font-medium">Ubicación</th>
                      {/* A quién se le pregunta. Va en la tabla y no solo dentro del
                          formulario: la pregunta «¿quién lleva este almacén?» se
                          hace mirando la lista, no abriendo once fichas. */}
                      <th className="px-3 py-3 font-medium">Responsable</th>
                      <th className="px-3 py-3 text-right font-medium">Productos</th>
                      <th className="px-3 py-3 text-right font-medium">Unidades</th>
                      <th className="px-3 py-3 text-right font-medium">Valor total</th>
                      <th className="px-3 py-3 text-right font-medium">Estado</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {listaFiltrada.map(({ a, nivel }) => {
                      const v = valores.get(a.id) ?? VALOR_VACIO
                      const material = conMaterial(a)
                      return (
                        <tr
                          key={a.id}
                          onClick={() => abrirAlmacen(a)}
                          className="border-hairline hover:bg-ink/3 cursor-pointer border-b transition-colors last:border-0"
                        >
                          <td className="text-ink/60 px-5 py-3 font-mono text-xs">{a.codigo}</td>
                          <td className="text-ink/85 px-3 py-3 font-medium" style={{ paddingLeft: `${0.75 + nivel * 1.25}rem` }}>
                            {nivel ? <span className="text-ink/40 mr-1">↳</span> : null}
                            {a.nombre}
                            {esContainer(a.tipo) ? (
                              <Chip tone="neutral" className="ml-2">
                                Container
                              </Chip>
                            ) : null}
                            {a.recibe_compras ? (
                              <Chip tone="royal" className="ml-2">
                                Recibe compras
                              </Chip>
                            ) : null}
                            <DeQuienEs propietario={a.propietario} className="ml-2" />
                          </td>
                          <td className="text-ink/70 px-3 py-3">{tipoDe(a)}</td>
                          <td className="text-ink/60 px-3 py-3">{a.ubicacion ?? '—'}</td>
                          <td className="text-ink/60 px-3 py-3">
                            {nombreDe(a.responsable_id) ?? <span className="text-ink/35">Sin asignar</span>}
                          </td>
                          <td className="tabular px-3 py-3 text-right">{material ? enteros(v.items) : '—'}</td>
                          <td className="tabular px-3 py-3 text-right">{material ? cantidad(v.unidades) : '—'}</td>
                          <td className="text-royal-700 dark:text-royal-300 tabular px-3 py-3 text-right font-semibold">
                            {material && veValor ? dolares(v.valor) : '—'}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <Chip tone={a.activo ? 'success' : 'neutral'}>{a.activo ? 'Activo' : 'Inactivo'}</Chip>
                          </td>
                          <td className="px-5 py-2">
                            {acciones(a, true)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      ) : null}

      {reporteDe ? (
        <ModalReporteAlmacen
          almacen={reporteDe}
          filas={filasDe(reporteDe.id)}
          etiquetaDeCategoria={etiquetaDeCategoria}
          onCerrar={() => setReporteDe(null)}
        />
      ) : null}

      {consumoDe ? (
        <ModalConsumoAlmacen almacen={consumoDe} filas={filasDe(consumoDe.id)} onCerrar={() => setConsumoDe(null)} />
      ) : null}

      {desactivando ? (
        <ModalDesactivarAlmacen
          almacen={desactivando}
          pendiente={guardar.isPending}
          error={guardar.error}
          onCerrar={() => {
            guardar.reset()
            setDesactivando(null)
          }}
          onConfirmar={async () => {
            await guardarActivo(desactivando, false)
            setDesactivando(null)
          }}
        />
      ) : null}

      <Visor
        abierto={general !== null}
        onCerrar={() => setGeneral(null)}
        blob={general?.blob ?? null}
        nombreArchivo={general?.nombre ?? ''}
        titulo={tituloGeneralPdf}
      />

      {asignarPadre.error ? <ErrorDeCarga error={asignarPadre.error} /> : null}

      {edicion ? (
        <Modal
          abierto
          onCerrar={() => setEdicion(null)}
          titulo={edicion.id ? 'Editar almacén' : 'Nuevo almacén'}
          acciones={
            <>
              <Button variant="ghost" onClick={() => setEdicion(null)}>
                Cancelar
              </Button>
              <Button
                /*
                  Al crear, el código ya no hace falta: si se deja vacío lo
                  pone la base, con las tres letras del tipo y el siguiente
                  número de esa serie. Al editar sí se exige, porque vaciarlo
                  no significa «ponme otro», significa que se borró sin querer.
                */
                disabled={
                  guardar.isPending || asignarPadre.isPending || !edicion.nombre || (!!edicion.id && !edicion.codigo)
                }
                onClick={async () => {
                  // Los dos campos de tipo viajan como numero o como nada: la
                  // base rechaza una capacidad en un patio, y una cadena vacia
                  // no es cero.
                  const idGuardado = await guardar.mutateAsync({
                    ...edicion,
                    // El padre no viaja aquí: lo cuelga `asignar_almacen_padre`, abajo.
                    padre_id: undefined,
                    capacidad: edicion.tipo === 'COMBUSTIBLE' ? edicion.capacidad || null : null,
                    trabajos_a_la_vez:
                      edicion.tipo === 'TALLER' && edicion.trabajos_a_la_vez
                        ? Number(edicion.trabajos_a_la_vez)
                        : null,
                    // Vacío es nadie, y llega como nadie: la base lo escribe tal
                    // cual para que se pueda soltar el cargo.
                    responsable_id: edicion.responsable_id
                      ? Number(edicion.responsable_id)
                      : null,
                  })
                  const idAlmacen = edicion.id ?? idGuardado
                  const padreAntes = (data ?? []).find((x) => x.id === idAlmacen)?.padre_id ?? null
                  const padreNuevo = edicion.padre_id ? Number(edicion.padre_id) : null
                  if (idAlmacen && padreNuevo !== padreAntes) {
                    await asignarPadre.mutateAsync({ id: idAlmacen, padre_id: padreNuevo })
                  }
                  setEdicion(null)
                }}
              >
                {guardar.isPending ? 'Guardando…' : 'Guardar'}
              </Button>
            </>
          }
        >
          <div className="space-y-5">
            {/* 1 · Identificación y tipo */}
            <section className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-1.5">
                <span className="text-ink/55 text-xs font-semibold tracking-wide uppercase">
                  1 · Identificación y tipo
                </span>
                {!edicion.id ? (
                  <span
                    className="border-hairline bg-canvas text-ink/70 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs select-none"
                    title="El código se genera automáticamente al guardar según el tipo de sitio."
                  >
                    <span className="text-ink/45">Código automático:</span>
                    <strong className="font-mono text-ink/90">
                      {(edicion.tipo || 'ALM').slice(0, 3).toUpperCase()}-…
                    </strong>
                  </span>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {edicion.id ? (
                  <Input
                    solo="alfanumerico"
                    maxLength={20}
                    label="Código *"
                    placeholder="ALM-0001"
                    value={edicion.codigo}
                    onChange={(e) => cambiar({ codigo: e.target.value.toUpperCase() })}
                  />
                ) : null}
                <div className={!edicion.id ? 'sm:col-span-2' : undefined}>
                  <Input
                    maxLength={120}
                    label="Nombre del sitio *"
                    placeholder="Ej. Almacén General, Container Gobernación…"
                    value={edicion.nombre}
                    onChange={(e) => cambiar({ nombre: e.target.value })}
                  />
                </div>
                <SelectBuscable
                  label="Tipo de sitio"
                  valor={edicion.tipo}
                  onCambio={(v) => cambiar({ tipo: v })}
                  opciones={TIPOS_ALMACEN.filter((t) => t.valor !== 'TRANSITO').map((t) => ({
                    valor: t.valor,
                    etiqueta: t.etiqueta,
                  }))}
                />
                <SelectBuscable
                  label="Es sección de"
                  vacio="Ninguno: es un almacén principal"
                  hint="Para un subalmacén: la sección, el estante o la pila dentro de otro."
                  valor={edicion.padre_id}
                  onCambio={(v) => cambiar({ padre_id: v })}
                  opciones={(data ?? [])
                    .filter((x) => x.id !== edicion.id && x.activo && x.tipo !== 'TRANSITO')
                    .map((x) => ({ valor: String(x.id), etiqueta: x.nombre }))}
                />
              </div>
            </section>

            {/* 2 · Propiedad y responsable */}
            <section className="space-y-3.5 border-t border-hairline pt-4">
              <span className="text-ink/55 block text-xs font-semibold tracking-wide uppercase">
                2 · Propiedad y responsable
              </span>
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectBuscable
                  label="Dueño del material"
                  valor={edicion.propietario}
                  onCambio={(v) => cambiar({ propietario: v })}
                  hint={
                    edicion.id
                      ? 'Solo se puede cambiar cuando el almacén no tiene stock.'
                      : 'Elige «Gobernación» para mantener su inventario y reportes totalmente independientes.'
                  }
                  opciones={(propietarios ?? []).map((d) => ({
                    valor: d.codigo,
                    nombre: d.nombre,
                    detalle: d.es_la_casa ? 'Inventario propio de La Cantera' : 'Inventario independiente de terceros',
                  }))}
                />
                <SelectBuscable
                  label="Responsable"
                  vacio="Sin asignar"
                  valor={edicion.responsable_id}
                  onCambio={(v) => cambiar({ responsable_id: v })}
                  hint="Una misma persona puede llevar varios almacenes."
                  opciones={(empleados ?? []).map((e) => ({
                    valor: String(e.id),
                    codigo: e.ficha,
                    nombre: `${e.nombres} ${e.apellidos}`,
                    detalle: e.cargo,
                  }))}
                />
                {esAjeno(edicion.propietario) || edicion.tipo === 'CONTAINER' ? (
                  <div className="border-hairline bg-canvas text-ink/75 rounded-card border px-3.5 py-2.5 text-xs sm:col-span-2">
                    {esAjeno(edicion.propietario) ? (
                      <>
                        <strong>Sitio de terceros:</strong> todo lo que entre o salga de este almacén pertenecerá al dueño seleccionado y se mantendrá separado del inventario propio y balance de La Cantera.
                      </>
                    ) : (
                      <>
                        <strong>Container independiente:</strong> lleva sus propias entradas, salidas, conteos y reportes sin sumarse al valor general.
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </section>

            {/* 3 · Ubicación y configuración */}
            <section className="space-y-3.5 border-t border-hairline pt-4">
              <span className="text-ink/55 block text-xs font-semibold tracking-wide uppercase">
                3 · Ubicación y opciones
              </span>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className={edicion.tipo !== 'COMBUSTIBLE' && edicion.tipo !== 'TALLER' ? 'sm:col-span-2' : undefined}>
                  <Input
                    maxLength={200}
                    label="Ubicación física (opcional)"
                    placeholder="Ej. Al lado de la planta principal"
                    value={edicion.ubicacion}
                    onChange={(e) => cambiar({ ubicacion: e.target.value })}
                  />
                </div>

                {edicion.tipo === 'COMBUSTIBLE' ? (
                  <Input
                    limite={{ maxDecimales: 2, sinNegativos: true }}
                    label="Capacidad del tanque"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="Litros"
                    value={edicion.capacidad}
                    onChange={(e) => cambiar({ capacidad: e.target.value })}
                    hint="El saldo se muestra como «720 de 5.000»."
                  />
                ) : null}

                {edicion.tipo === 'TALLER' ? (
                  <Input
                    limite={{ maxEnteros: 3, maxDecimales: 0, sinNegativos: true }}
                    label="Trabajos simultáneos"
                    type="number"
                    min="1"
                    step="1"
                    value={edicion.trabajos_a_la_vez}
                    onChange={(e) => cambiar({ trabajos_a_la_vez: e.target.value })}
                    hint="Sin este dato no se indica si el taller tiene sitio."
                  />
                ) : null}
              </div>

              <div className="space-y-2 pt-1">
                <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-sm select-none">
                  <input
                    type="checkbox"
                    className="accent-royal-600 size-4"
                    checked={edicion.recibe_compras}
                    onChange={(e) => cambiar({ recibe_compras: e.target.checked })}
                  />
                  Es el almacén propuesto al recibir una compra
                </label>
                <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-sm select-none">
                  <input
                    type="checkbox"
                    className="accent-royal-600 size-4"
                    checked={edicion.activo}
                    onChange={(e) => cambiar({ activo: e.target.checked })}
                  />
                  Activo
                </label>
              </div>
            </section>
          </div>

          {guardar.error ? <ErrorDeCarga error={guardar.error} className="mt-4" /> : null}
        </Modal>
      ) : null}
    </>
  )
}

/*
  ✕ DESACTIVAR UN ALMACÉN.

  MGG elimina; aquí se desactiva, porque el libro de un almacén no se borra
  nunca. Antes de ofrecer el botón se le pregunta a la base qué lo impide
  (`que_impide_desactivar_almacen`): la misma lista con la que después se
  negaría. Con algo que bloquea, el botón no se ofrece.
*/
function ModalDesactivarAlmacen({
  almacen,
  pendiente,
  error,
  onCerrar,
  onConfirmar,
}: {
  almacen: Almacen
  pendiente: boolean
  error: unknown
  onCerrar: () => void
  onConfirmar: () => Promise<void>
}) {
  const q = useQueImpideDesactivarAlmacen(almacen.id)
  const lista = q.data ?? []
  const bloquea = lista.some((c) => c.nivel === 'BLOQUEA')

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Desactivar almacén"
      ancho="sm"
      acciones={
        <>
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={pendiente || q.isPending || !!q.error || bloquea}
            onClick={() => void onConfirmar().catch(() => undefined)}
          >
            {pendiente ? 'Desactivando…' : 'Desactivar'}
          </Button>
        </>
      }
    >
      <p className="text-ink/80 text-sm">
        ¿Seguro que querés desactivar el almacén <strong>«{almacen.nombre}»</strong>? Deja de
        ofrecerse para recibir y mover material. Su historia no se borra y se puede volver a activar
        con ✓.
      </p>

      {q.isPending ? <Cargando texto="Revisando qué lo impide…" /> : null}
      {q.error ? <ErrorDeCarga error={q.error} className="mt-3" /> : null}
      {lista.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {lista.map((c) => (
            <li
              key={c.que}
              className={cn(
                'rounded-lg px-3 py-2 text-sm',
                c.nivel === 'BLOQUEA' ? 'bg-danger/10 text-danger' : 'bg-warning/12 text-warning',
              )}
            >
              <strong>{c.nivel === 'BLOQUEA' ? 'No se puede: ' : 'Ojo: '}</strong>
              {c.detalle}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? <ErrorDeCarga error={error} className="mt-3" /> : null}
    </Modal>
  )
}
