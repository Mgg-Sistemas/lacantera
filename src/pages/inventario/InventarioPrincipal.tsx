import {
  almacenesDeInventario,
  rutaTelefonoDeposito,
} from './depositos'
import { CrearDepositoModal } from './CrearDepositoModal'
import { ResumenInventario } from './principal/ResumenInventario'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  AlertTriangle,
  Boxes,
  ChevronDown,
  FileText,
  FolderCog,
  Landmark,
  PackageOpen,
  Pencil,
  Plus,
  Search,
  Smartphone,
  Warehouse,
  Wrench,
} from 'lucide-react'
import { Pestanas } from '@/components/Pestanas'
import { PESTANAS_MATERIAL } from '@/components/pestanasDeModulos'
import { DeQuienEs } from '@/components/DeQuienEs'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Segmento } from '@/components/ui/Segmento'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Textarea } from '@/components/ui/Textarea'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import {
  useArticulos,
  useCategoriasDeInventario,
  useEliminarArticuloDuplicado,
  useMisRoles,
} from '@/lib/api/catalogo'
import type { Articulo } from '@/lib/api/catalogo'
import {
  esContainer,
  useAlmacenes,
  useExistencias,
  useExistenciasTotales,
  useMovimientos,
  usePropietarios,
} from '@/lib/api/inventario'
import type { Existencia } from '@/lib/api/inventario'
import { usePorRecibir } from '@/lib/api/pedidos'
import { useMisAcciones, useMisPermisos } from '@/lib/api/usuarios'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { descargarPlantilla } from '@/lib/hojas/plantilla'
import { LA_CASA, detalleDeDueno, esAjeno } from '@/lib/deQuien'
import { dolares, enteros } from '@/lib/formato'
import { cn } from '@/lib/cn'
import { useNotaDeTraslado } from '@/pages/salidas/NotaDeTraslado'
import { BotonActaDeConteo } from './BotonActaDeConteo'
import { BotonPlanillaDeEntrada } from './BotonPlanillaDeEntrada'
import { ModalCorregirCosto, ModalDesglose } from './ModalesDeExistencias'
import { MaterialPorRecibir } from './MaterialPorRecibir'
import { ModalAlTaller } from './ModalAlTaller'
import { ModalCambioDeDueno } from './ModalCambioDeDueno'
import { ModalConteo } from './ModalConteo'
import { ModalEditarArticulo } from './ModalEditarArticulo'
import { ModalEntradaDeMaterial } from './ModalEntradaDeMaterial'
import { ModalTraslado } from './ModalTraslado'
import { ModalTrasvase } from './ModalTrasvase'
import { QueHacerDelInventario } from './Tablero'
import { decorate } from './restock'
import type { AbcClass, Decoracion, ProductoParaRestock } from './restock'
import { useColumnasDeArticulos } from './columnasDeArticulos'
import { ModalArticuloNuevo } from './Articulos'
import { BorrarProducto } from './principal/BorrarProducto'
import { CategoriasConCasillas } from './principal/CategoriasConCasillas'
import { CategoriasYMedidas } from './principal/CategoriasYMedidas'
import { Deshabilitados } from './principal/Deshabilitados'
import { ExportarInventario } from './principal/ExportarInventario'
import { ImportarExcel } from './principal/ImportarExcel'
import { ModalReporteAlmacen } from './almacenes/ModalReporteAlmacen'
import { Movimiento } from './principal/Movimiento'
import { Mover } from './principal/Mover'
import { SinCosto } from './principal/SinCosto'
import { Trazabilidad } from './principal/Trazabilidad'

/*
  ⬢ INVENTARIO · LA PANTALLA PRINCIPAL DE MGG (fase 2, 08/11/2026)

  La dueña decidió el 08/11/2026 que `/app/inventario` sea la pantalla de
  inventario de MGG (`InventarioModulo` en `InventarioPage.tsx`): título,
  barra de botones, KPIs, tarjeta de stock crítico, filtros y tabla con ABC,
  umbral y estado. El Tablero de antes («Qué hacer», «Primera vez») no se
  borra: queda plegado al final.

  REGLAS QUE MANDAN AQUÍ (spec `mgg-inventario/7-fases.md`, fase 2)
  - Solo interfaz. Ninguna escritura nueva desde aquí: cada botón abre el
    modal o la pantalla de La Cantera que ya hace eso.
  - 08/11/2026, fases 3 y 4: los botones abren ya los modales de MGG, en
    `./principal/`: «📋 Trazabilidad», «↕ Movimiento», «⇄ Mover», «✕ Borrar
    producto» y, en la cabecera, «⚙ Categorías», «↓ Plantilla», «↑ Importar
    Excel», «📊 Resumen», «⚠ Sin costo», «🗄 PRODUCTOS DESHABILITADOS» y
    «↓ Exportar». `/app/inventario?trazabilidad={id}` abre la trazabilidad de
    ese artículo (a eso redirige la ficha vieja).
  - El stock sigue siendo la suma del libro (`v_existencias`). La fila es un
    artículo del catálogo con su stock sumado en el ámbito elegido (almacén y
    dueño), igual que los «productos virtuales» de MGG en una sede.
  - Combustible no se toca: los almacenes COMBUSTIBLE y TRANSITO quedan fuera
    del selector y de todas las cuentas de esta pantalla.
  - Estructura y textos de MGG; estilo y componentes de La Cantera.
*/

/** Los sitios que esta pantalla no mira (spec, regla general). */
const FUERA = ['COMBUSTIBLE', 'TRANSITO']

/** Cuántas filas se pintan de una vez. El catálogo pasa de mil artículos. */
const TANDA = 200

type FiltroStock = '' | 'critico' | 'restock' | 'ok' | 'sin_mov'

/** Entera si es entera, con dos decimales si no. */
function cantidad(valor: number): string {
  return Number.isInteger(valor)
    ? enteros(valor)
    : valor.toLocaleString('es-VE', { maximumFractionDigits: 2 })
}

/** Un producto de la tabla: el artículo con su stock en el ámbito elegido. */
interface ProductoBase extends ProductoParaRestock {
  articulo: Articulo
  sku: string
  categoria: string
  unidad: string
  /** Las filas de `v_existencias` del ámbito: un almacén por fila. */
  filas: Existencia[]
  /** Lo que se ve en «Stock en {ámbito}». */
  stock: number
  /** De ese stock, cuánto es de otros dueños (solo sin filtro de dueño). */
  stockAjeno: number
  /** Costo promedio ponderado del ámbito; nulo si no se puede ver. */
  precio: number | null
  /** De la existencia, cuánto entró sin costo. */
  sinValorar: number
}

type Producto = ProductoBase & Decoracion

/** Las acciones que necesitan saber de qué almacén se habla. */
type AccionConAlmacen = 'contar' | 'costo' | 'taller' | 'dueno'

const TITULO_ACCION: Record<AccionConAlmacen, string> = {
  contar: 'Contar',
  costo: 'Corregir el costo',
  taller: 'Al taller',
  dueno: 'Cambiar de dueño',
}

const TONO_ABC: Record<AbcClass, 'royal' | 'info' | 'neutral'> = {
  A: 'royal',
  B: 'info',
  C: 'neutral',
}

export function InventarioPrincipal() {
  const navegar = useNavigate()

  // ---------------------------------------------------------------- datos
  const articulosQ = useArticulos(false)
  const existenciasQ = useExistencias()
  const { data: almacenes } = useAlmacenes()
  // Con los apagados: un tanque de combustible apagado sigue sin contar aquí.
  const { data: todosLosAlmacenes } = useAlmacenes(false)
  const { data: propietarios } = usePropietarios()
  const { data: categorias } = useCategoriasDeInventario()
  const hoy = hoyEnCaracas()
  const movimientosHoy = useMovimientos({ desde: hoy, hasta: hoy, tope: 1000 })
  const porRecibir = usePorRecibir()
  const columnasDePlantilla = useColumnasDeArticulos()
  const [parametros, setParametros] = useSearchParams()

  // ------------------------------------------------------------- permisos
  /*
    Los mismos que ya usan Existencias y el Catálogo para los mismos botones:
    rol ALMACEN para contar, sacar y trasladar; INVENTARIO.AJUSTAR_COSTO para
    el costo; INVENTARIO en TOTAL para el dueño y las categorías; ADMIN para
    eliminar un duplicado. La base vuelve a comprobarlo todo.
  */
  const { puede: tieneRol, isSuccess: rolesListos } = useMisRoles()
  const { puede: alcanza } = useMisPermisos()
  const { puede: puedeAccion } = useMisAcciones()
  const escribe = alcanza('INVENTARIO', 'ESCRITURA')
  const almacenista = tieneRol('ALMACEN')

  // -------------------------------------------------------------- filtros
  /*
    `?almacen=`, `?dueno=` y `?stock=` ponen el filtro al entrar: son los que
    traían los enlaces a la pantalla vieja de Existencias (09/11/2026), que
    ahora redirige aquí.
  */
  const [texto, setTexto] = useState('')
  const [cats, setCats] = useState<string[]>([])
  const almacenSel = parametros.get('almacen') ?? ''
  const setAlmacenSel = (id: string) => setParametros((actuales) => {
    const siguientes = new URLSearchParams(actuales)
    if (id) siguientes.set('almacen', id)
    else siguientes.delete('almacen')
    return siguientes
  })
  const [dueno, setDueno] = useState(() => parametros.get('dueno') ?? '')
  const [alcancePropiedad, setAlcancePropiedad] = useState<'propios' | 'terceros' | 'todos'>(() => {
    const d = parametros.get('dueno')
    if (d && d !== LA_CASA) return 'terceros'
    return 'propios'
  })
  const [clase, setClase] = useState<'' | AbcClass>('')
  const [filtroStock, setFiltroStock] = useState<FiltroStock>(() => {
    const s = parametros.get('stock')
    return s === 'critico' || s === 'restock' || s === 'ok' || s === 'sin_mov' ? s : ''
  })
  const [limite, setLimite] = useState(TANDA)

  // ------------------------------------------------------------- modales
  const [movimiento, setMovimiento] = useState<Producto | null>(null)
  const [moviendo, setMoviendo] = useState<Producto | null>(null)
  const [trazabilidadDe, setTrazabilidadDe] = useState<number | null>(null)
  const [masAcciones, setMasAcciones] = useState<Producto | null>(null)
  const [eligiendo, setEligiendo] = useState<{
    producto: Producto
    accion: AccionConAlmacen
    opciones: Existencia[]
  } | null>(null)
  const [editando, setEditando] = useState<Articulo | null>(null)
  const [borrando, setBorrando] = useState<Articulo | null>(null)
  const [duplicando, setDuplicando] = useState<Articulo | null>(null)
  const [desgloseDe, setDesgloseDe] = useState<number | null>(null)
  const [costo, setCosto] = useState<Existencia | null>(null)
  const [alTaller, setAlTaller] = useState<Existencia | null>(null)
  const [cambiandoDueno, setCambiandoDueno] = useState<Existencia | null>(null)
  const [trasvase, setTrasvase] = useState<Existencia | null>(null)
  /*
    Lo que hacía la cabecera de la pantalla vieja de Existencias (09/11/2026):
    contar una fila, la entrada de varios renglones, el traslado y mandar al
    taller sin elegir antes un producto.
  */
  const [contando, setContando] = useState<Existencia | null>(null)
  const [entrando, setEntrando] = useState<{ almacen: string; articulo: string } | null>(null)
  const [trasladando, setTrasladando] = useState(false)
  const [alTallerSuelto, setAlTallerSuelto] = useState(false)
  const notaDeTraslado = useNotaDeTraslado()
  const [categoriasAbiertas, setCategoriasAbiertas] = useState(false)
  // Los modales de la cabecera (GT / MGG).
  const [cabecera, setCabecera] = useState<
    | ''
    | 'exportar'
    | 'reporteAlmacen'
    | 'importar'
    | 'sinCosto'
    | 'deshabilitados'
    | 'nuevo'
    | 'resumen'
    | 'nuevoDeposito'
    | 'editarDeposito'
  >('')

  // «Ver dónde está» usa el modal de siempre (`ModalesDeExistencias`), que pide la fila total.
  const totales = useExistenciasTotales(desgloseDe !== null)
  const totalDelDesglose = (totales.data ?? []).find((t) => t.articulo_id === desgloseDe) ?? null

  // ---------------------------------------------------------- el ámbito
  /*
    LOS SITIOS QUE NO SE MIRAN.

    `useAlmacenes` ya esconde TRANSITO; COMBUSTIBLE se quita aquí. Las filas de
    `v_existencias` traen su tipo, y con eso se cubre también el tránsito.
  */
  const idsFuera = useMemo(() => {
    const ids = new Set<number>()
    for (const a of todosLosAlmacenes ?? []) if (FUERA.includes(a.tipo)) ids.add(a.id)
    for (const e of existenciasQ.data ?? []) if (FUERA.includes(e.almacen_tipo ?? '')) ids.add(e.almacen_id)
    return ids
  }, [todosLosAlmacenes, existenciasQ.data])

  /** IDs de todos los sitios de terceros (p. ej. Gobernación). */
  const idsAjenos = useMemo(() => {
    const ids = new Set<number>()
    for (const a of todosLosAlmacenes ?? []) if (esAjeno(a.propietario)) ids.add(a.id)
    return ids
  }, [todosLosAlmacenes])

  const almacenesUsables = useMemo(
    () => almacenesDeInventario(almacenes ?? []),
    [almacenes],
  )
  const almacenesPropios = useMemo(
    () => almacenesUsables.filter((a) => !esAjeno(a.propietario) && !esContainer(a.tipo)),
    [almacenesUsables],
  )
  const almacenesTerceros = useMemo(
    () => almacenesUsables.filter((a) => esAjeno(a.propietario)),
    [almacenesUsables],
  )
  const containersPropios = useMemo(
    () => almacenesUsables.filter((a) => !esAjeno(a.propietario) && esContainer(a.tipo)),
    [almacenesUsables],
  )
  const almacenesDePills = useMemo(() => {
    if (alcancePropiedad === 'terceros') return almacenesTerceros
    if (alcancePropiedad === 'todos') return almacenesUsables
    return [...almacenesPropios, ...containersPropios]
  }, [alcancePropiedad, almacenesPropios, containersPropios, almacenesTerceros, almacenesUsables])

  const almacenActual = useMemo(
    () => (almacenSel ? (todosLosAlmacenes ?? almacenesUsables).find((a) => String(a.id) === almacenSel) ?? null : null),
    [almacenSel, todosLosAlmacenes, almacenesUsables],
  )
  const enGeneral = !almacenSel
  const enContainer = !!almacenActual && esContainer(almacenActual.tipo)
  const enTercero = (!!almacenActual && esAjeno(almacenActual.propietario)) || (!almacenSel && alcancePropiedad === 'terceros')

  const nombreDeDueno = (codigo?: string | null) =>
    (propietarios ?? []).find((d) => d.codigo === codigo)?.nombre ?? codigo ?? undefined
  const etiquetaDeCategoria = (codigo: string) =>
    (categorias ?? []).find((c) => c.codigo === codigo)?.etiqueta ?? codigo

  /*
    El valor llega NULO a quien no tiene INVENTARIO.VER_VALORACION (la vista lo
    anula en la base). Sin valor visible no hay «Valor del inventario» ni ABC
    por valor: todo cae en C, que es lo que hace MGG con lo que vale 0.
  */
  const veValor = (existenciasQ.data ?? []).some((e) => e.valor_usd !== null)

  const productosScope = useMemo<Producto[]>(() => {
    const filasPorArticulo = new Map<number, Existencia[]>()
    const tocaCombustible = new Set<number>()
    for (const e of existenciasQ.data ?? []) {
      if (idsFuera.has(e.almacen_id)) {
        tocaCombustible.add(e.articulo_id)
        continue
      }
      if (!almacenSel) {
        if (alcancePropiedad === 'propios') {
          if (idsAjenos.has(e.almacen_id)) continue
        } else if (alcancePropiedad === 'terceros') {
          if (!idsAjenos.has(e.almacen_id) && Number(e.existencia_ajena ?? 0) <= 0) continue
        }
      }
      const lista = filasPorArticulo.get(e.articulo_id) ?? []
      lista.push(e)
      filasPorArticulo.set(e.articulo_id, lista)
    }

    const base: ProductoBase[] = []
    for (const a of articulosQ.data ?? []) {
      if (!a.activo || !a.inventariable || a.categoria === 'COMBUSTIBLE') continue
      const todas = filasPorArticulo.get(a.id) ?? []
      if (todas.length === 0 && tocaCombustible.has(a.id)) continue

      const filas = almacenSel ? todas.filter((f) => String(f.almacen_id) === almacenSel) : todas
      if ((almacenSel || alcancePropiedad === 'terceros') && filas.length === 0) continue

      const cuantoDe = (f: Existencia) => {
        if (dueno) {
          if (dueno === LA_CASA) return Number(f.existencia_propia ?? 0)
          return (f.duenos ?? []).includes(dueno) ? Number(f.existencia_ajena ?? 0) : 0
        }
        if (!almacenSel && alcancePropiedad === 'propios') return Number(f.existencia_propia ?? 0)
        if (!almacenSel && alcancePropiedad === 'terceros') return Number(f.existencia_ajena ?? 0)
        return Number(f.existencia)
      }

      let stock = 0
      let propio = 0
      let ajeno = 0
      let valor = 0
      let valorado = 0
      let sinValorar = 0
      let hayValor = false
      for (const f of filas) {
        const existencia = Number(f.existencia)
        const aqui = cuantoDe(f)
        stock += aqui
        propio += Number(f.existencia_propia ?? 0)
        ajeno += Number(f.existencia_ajena ?? 0)
        const sv = Math.min(aqui, Number(f.existencia_sin_valorar ?? 0))
        sinValorar += sv
        if (f.valor_usd !== null) {
          hayValor = true
          // Con dueño elegido, la parte del valor que le toca a lo suyo.
          valor += existencia > 0 ? Number(f.valor_usd) * (aqui / existencia) : 0
          valorado += Math.max(0, aqui - sv)
        }
      }
      if ((dueno || alcancePropiedad === 'terceros') && stock <= 0) continue

      const unaSola = filas.length === 1 ? filas[0] : null
      const precio = !hayValor
        ? null
        : valorado > 0
          ? valor / valorado
          : unaSola?.costo_promedio_usd
            ? Number(unaSola.costo_promedio_usd)
            : null

      const minimo = Number(a.stock_minimo) || 0
      const todoAjeno = (!dueno && propio === 0 && ajeno > 0) || enTercero
      const alertable = dueno ? dueno === LA_CASA : !todoAjeno
      const stockAlerta = dueno ? stock : propio

      base.push({
        id: a.id,
        nombre: a.nombre,
        articulo: a,
        sku: a.codigo,
        categoria: a.categoria,
        unidad: a.unidad,
        filas,
        stock,
        stockAjeno: dueno ? 0 : ajeno,
        stockAlerta,
        minimo: alertable ? minimo : 0,
        restockPct: a.restock_pct != null ? Number(a.restock_pct) : null,
        valor: hayValor ? valor : null,
        precio,
        sinValorar,
      })
    }
    return decorate(base)
  }, [
    articulosQ.data,
    existenciasQ.data,
    idsFuera,
    idsAjenos,
    almacenSel,
    dueno,
    alcancePropiedad,
    enTercero,
  ])

  const filtrados = useMemo(() => {
    const q = texto.trim().toLowerCase()
    const tokens = q.split(/\s+/).filter(Boolean)
    return productosScope.filter((p) => {
      if (cats.length > 0 && !cats.includes(p.categoria)) return false
      if (clase && p._klass !== clase) return false
      if (filtroStock === 'critico' && !p._critical) return false
      if (filtroStock === 'restock' && !(p._needsRestock && !p._critical)) return false
      if (filtroStock === 'ok' && p._needsRestock) return false
      if (filtroStock === 'sin_mov' && p.stock > 0) return false
      if (tokens.length > 0) {
        /*
          Búsqueda POR PALABRAS, como MGG: cada palabra tiene que aparecer en
          algún dato, en cualquier orden. Desde el 11/11/2026 también el alias,
          el modelo, el fabricante, el color y la ubicación física (ficha MGG).
        */
        const a = p.articulo
        const pajar = [
          a.codigo,
          a.codigo_anterior,
          a.nombre,
          a.marca,
          a.numero_parte,
          a.alias,
          a.modelo,
          a.fabricante,
          a.color,
          a.ubicacion_fisica,
          a.descripcion,
          a.presentacion,
          a.categoria,
          etiquetaDeCategoria(a.categoria),
          a.unidad,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!tokens.every((t) => pajar.includes(t))) return false
      }
      return true
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productosScope, texto, cats, clase, filtroStock, categorias])

  // Volver a la primera tanda cuando cambia lo que se busca.
  useEffect(() => {
    setLimite(TANDA)
  }, [texto, cats, clase, filtroStock, almacenSel, dueno])

  // ---------------------------------------------------------------- KPIs
  const kpis = useMemo(
    () => ({
      total: productosScope.length,
      valor: productosScope.reduce((s, p) => s + (p.valor ?? 0), 0),
      criticos: productosScope.filter((p) => p._critical).length,
    }),
    [productosScope],
  )
  const movHoy = (movimientosHoy.data ?? []).filter((m) => {
    if (idsFuera.has(m.almacen_id)) return false
    if (almacenSel) return String(m.almacen_id) === almacenSel
    if (alcancePropiedad === 'propios') return !idsAjenos.has(m.almacen_id)
    if (alcancePropiedad === 'terceros') return idsAjenos.has(m.almacen_id)
    return true
  }).length
  const sinCosto = productosScope.filter((p) => p.sinValorar > 0).length
  const deshabilitados = (articulosQ.data ?? []).filter((a) => !a.activo && a.inventariable).length
  const recepciones = porRecibir.data?.length ?? 0

  const nombreAlmacenSel = almacenActual?.nombre
  const stockLabel = `Stock en ${
    nombreAlmacenSel ??
    (alcancePropiedad === 'terceros' ? 'Terceros / Gobernación' : 'inventario general')
  }${dueno ? ` · ${nombreDeDueno(dueno)}` : ''}`

  // ------------------------------------------------------------ acciones
  /*
    «📋» ABRE LA TRAZABILIDAD DE MGG (fase 3). `?trazabilidad={id}` la abre al
    entrar: es a donde redirige la ficha vieja `/app/inventario/articulos/:id`.
  */
  const idDelEnlace = Number(parametros.get('trazabilidad')) || null
  const verFicha = (id: number) => setTrazabilidadDe(id)
  const cerrarTrazabilidad = () => {
    setTrazabilidadDe(null)
    if (parametros.has('trazabilidad')) {
      const siguen = new URLSearchParams(parametros)
      siguen.delete('trazabilidad')
      setParametros(siguen, { replace: true })
    }
  }
  const idEnTrazabilidad = trazabilidadDe ?? idDelEnlace
  const articuloEnTrazabilidad =
    idEnTrazabilidad === null ? null : ((articulosQ.data ?? []).find((a) => a.id === idEnTrazabilidad) ?? null)

  const ejecutar = (accion: AccionConAlmacen, fila: Existencia) => {
    setEligiendo(null)
    setMasAcciones(null)
    setMovimiento(null)
    // El conteo es su propio modal desde el 09/11/2026 (antes vivía en Existencias).
    if (accion === 'contar') setContando(fila)
    else if (accion === 'costo') setCosto(fila)
    else if (accion === 'taller') setAlTaller(fila)
    else setCambiandoDueno(fila)
  }

  /** Con un solo almacén posible va directo; con varios, se pregunta cuál. */
  const conAlmacen = (producto: Producto, accion: AccionConAlmacen, opciones: Existencia[]) => {
    if (opciones.length === 1) ejecutar(accion, opciones[0])
    else {
      setMasAcciones(null)
      setMovimiento(null)
      setEligiendo({ producto, accion, opciones })
    }
  }

  const conExistencia = (p: Producto) => p.filas.filter((f) => Number(f.existencia) > 0)

  /*
    `?accion=entrada|contar&articulo={id}&almacen={id}`: lo que pedían los
    enlaces a la pantalla vieja de Existencias, que ahora redirige aquí con la
    misma dirección. Se lee una vez, con los datos ya cargados, y se borra para
    que recargar no vuelva a abrir el formulario.
  */
  const accionPedida = parametros.get('accion')
  const datosListos = rolesListos && articulosQ.isSuccess && existenciasQ.isSuccess
  useEffect(() => {
    if (!accionPedida || !datosListos) return
    const articuloPedido = Number(parametros.get('articulo')) || null
    const almacenPedido = parametros.get('almacen') ?? ''
    if (accionPedida === 'entrada' && almacenista) {
      setEntrando({ almacen: almacenPedido, articulo: articuloPedido ? String(articuloPedido) : '' })
    } else if (accionPedida === 'contar' && articuloPedido && almacenista) {
      const filas = (existenciasQ.data ?? []).filter((e) => e.articulo_id === articuloPedido)
      const fila = almacenPedido
        ? filas.find((e) => String(e.almacen_id) === almacenPedido)
        : filas.length === 1
          ? filas[0]
          : undefined
      if (fila) setContando(fila)
      // En varios sitios y sin decir cuál: «Ver dónde está», que sabe elegir.
      else if (filas.length > 1) setDesgloseDe(articuloPedido)
    }
    const siguen = new URLSearchParams(parametros)
    siguen.delete('accion')
    siguen.delete('articulo')
    setParametros(siguen, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accionPedida, datosListos])

  /* El acta lleva lo que se está viendo, sin lo que está en cero (salvo lo que
     está por reponer, donde el cero es justo la alerta). */
  const renglonesDelActa = filtrados
    .filter((p) => p.stock !== 0 || p._needsRestock || filtroStock === 'sin_mov')
    .map((p) => ({
      articuloId: p.id,
      codigo: p.sku,
      articulo: p.nombre,
      unidad: p.unidad,
      existencia: p.stock,
      costoUsd: veValor ? (p.precio ?? 0) : null,
      valorUsd: veValor ? (p.valor ?? 0) : null,
    }))
  const filtroDelActa =
    [
      texto.trim() ? `Búsqueda: «${texto.trim()}»` : null,
      cats.length > 0 ? `Categorías: ${cats.map(etiquetaDeCategoria).join(', ')}` : null,
      dueno ? `Solo lo de ${nombreDeDueno(dueno) ?? dueno}` : null,
      clase ? `Clase ${clase}` : null,
      filtroStock === 'critico'
        ? 'Solo lo crítico'
        : filtroStock === 'restock'
          ? 'Solo lo que hay que reabastecer'
          : filtroStock === 'ok'
            ? 'Solo el stock óptimo'
            : filtroStock === 'sin_mov'
              ? 'Solo lo que está sin existencias'
              : null,
    ]
      .filter(Boolean)
      .join(' · ') || null

  const hayFiltros = !!texto.trim() || cats.length > 0 || !!clase || !!filtroStock

  const cargando = articulosQ.isPending || existenciasQ.isPending
  const error = articulosQ.error ?? existenciasQ.error

  /* Las pestañas de siempre: esta pantalla, el catálogo y los movimientos. */
  const pestanas = PESTANAS_MATERIAL

  return (
    <>
      {/* ------------------------------------------------ cabecera estilo Tierra */}
      <div className="border-hairline mb-6 border-b pt-6 pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              {enTercero ? (
                <Landmark className="text-warning size-6 shrink-0" />
              ) : (
                <Warehouse className="text-royal-600 size-6 shrink-0" />
              )}
              <h1 className="text-ink/90 text-2xl font-semibold tracking-tight">
                {!enGeneral
                  ? nombreAlmacenSel ?? 'Almacén'
                  : alcancePropiedad === 'terceros'
                    ? 'Inventario de terceros · Gobernación'
                    : alcancePropiedad === 'todos'
                      ? 'Inventario completo'
                      : 'Inventario general · La Cantera'}
              </h1>
              {almacenActual ? <DeQuienEs propietario={almacenActual.propietario} /> : null}
              {enContainer ? <Chip tone="neutral">Container · Independiente</Chip> : null}
            </div>
            <p className="text-ink/55 mt-1 text-sm">
              {almacenActual && (esAjeno(almacenActual.propietario) || enContainer) ? (
                <>
                  Sitio independiente: sus entradas, salidas y reportes no alteran el inventario ni el valor de La Cantera.{' '}
                </>
              ) : alcancePropiedad === 'terceros' && enGeneral ? (
                <>
                  Almacenes, containers e ítems de Gobernación / terceros bajo custodia, 100 % independientes de La Cantera.{' '}
                </>
              ) : (
                <>
                  Existencias y catálogo propio de La Cantera (excluye sitios de terceros).{' '}
                </>
              )}
              <span className="text-ink/40">Política ABC · A 120% · B 100% · C 80%</span>
            </p>
          </div>

          {(propietarios ?? []).length > 1 ? (
            <Segmento
              valor={alcancePropiedad}
              onCambio={(v) => {
                const modo = v as 'propios' | 'terceros' | 'todos'
                setAlcancePropiedad(modo)
                setAlmacenSel('')
                setDueno('')
              }}
              opciones={[
                { valor: 'propios', etiqueta: 'La Cantera' },
                { valor: 'terceros', etiqueta: 'Gobernación / Terceros' },
                { valor: 'todos', etiqueta: 'Todos' },
              ]}
            />
          ) : null}
        </div>

        <nav
          aria-label="Almacenes y sitios del inventario"
          className="mt-4 flex flex-wrap items-center gap-1.5"
        >
          {almacenesUsables.length > 1 ? (
            <Button
              variant={almacenSel ? 'outline' : 'primary'}
              size="sm"
              aria-pressed={!almacenSel}
              onClick={() => setAlmacenSel('')}
            >
              {alcancePropiedad === 'terceros' ? 'Todos los terceros' : 'General'}
            </Button>
          ) : null}
          {almacenesDePills.map((almacen) => {
            const activo = almacenSel === String(almacen.id)
            const tercero = esAjeno(almacen.propietario)
            const esTaller = almacen.tipo === 'TALLER'
            const esCont = esContainer(almacen.tipo)
            return (
              <Button
                key={almacen.id}
                size="sm"
                aria-pressed={activo}
                variant={activo ? 'primary' : 'outline'}
                icon={
                  tercero ? (
                    <Landmark className="size-3.5 text-warning" />
                  ) : esTaller ? (
                    <Wrench className="size-3.5" />
                  ) : esCont ? (
                    <PackageOpen className="size-3.5" />
                  ) : (
                    <Warehouse className="size-3.5" />
                  )
                }
                onClick={() => setAlmacenSel(String(almacen.id))}
              >
                {almacen.nombre}
              </Button>
            )
          })}
          {(escribe || puedeAccion('INVENTARIO.GUARDAR_ALMACEN')) && (
            <>
              {almacenActual ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Pencil className="size-3.5" />}
                  title={`Editar «${almacenActual.nombre}» (nombre, dueño, tipo, responsable…)`}
                  onClick={() => setCabecera('editarDeposito')}
                >
                  Editar sitio
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                icon={<Plus className="size-3.5" />}
                title="Crear un nuevo almacén o container"
                onClick={() => setCabecera('nuevoDeposito')}
              >
                Nuevo sitio
              </Button>
            </>
          )}
        </nav>

        {/* Barra de acciones compacta: uso diario al frente + menús agrupados */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {escribe ? (
              <Button size="sm" className="shadow-none" onClick={() => setCabecera('nuevo')}>
                + Nuevo producto
              </Button>
            ) : null}
            {almacenista ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  title="Material que entra sin una compra: saldo inicial, compra por fuera, donación."
                  onClick={() => setEntrando({ almacen: almacenSel, articulo: '' })}
                >
                  + Registrar entrada
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  title="Pedir una salida de material del almacén"
                  onClick={() =>
                    void navegar(
                      `/app/salidas/solicitudes?solicitar=1${almacenSel ? `&almacen=${almacenSel}` : ''}`,
                    )
                  }
                >
                  Solicitar salida
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  title="Trasladar material de un almacén a otro"
                  onClick={() => setTrasladando(true)}
                >
                  ⇄ Trasladar
                </Button>
              </>
            ) : null}
            {recepciones > 0 ? (
              <Link to="/app/pedidos?scope=almacen_recepciones" title="Órdenes de compra por recibir en almacén">
                <Button variant="outline" size="sm">
                  Recepciones <Chip tone="warning">{recepciones}</Chip>
                </Button>
              </Link>
            ) : null}
            {sinCosto > 0 ? (
              <Button
                variant="outline"
                size="sm"
                title="Existencias con stock pero sin valorar: cárgalas con su costo"
                onClick={() => setCabecera('sinCosto')}
              >
                <AlertTriangle className="text-warning mr-1.5 size-3.5" />
                Sin costo <Chip tone="warning">{sinCosto}</Chip>
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MenuBarra
              etiqueta="Operaciones"
              icono={<Wrench className="size-3.5" />}
            >
              {(cerrar) => (
                <>
                  {almacenista ? (
                    <>
                      <MenuAccion
                        onClick={() => {
                          cerrar()
                          setAlTallerSuelto(true)
                        }}
                      >
                        Mandar al taller
                      </MenuAccion>
                      <BotonActaDeConteo
                        modoMenu
                        onDisparar={cerrar}
                        sitio={nombreAlmacenSel ?? null}
                        filtro={filtroDelActa}
                        renglones={renglonesDelActa}
                      />
                    </>
                  ) : null}
                  <MenuAccion
                    onClick={() => {
                      cerrar()
                      void navegar('/app/pedidos?scope=almacen_recepciones')
                    }}
                  >
                    <span>Recepciones por recibir</span>
                    {recepciones > 0 ? <Chip tone="warning">{recepciones}</Chip> : null}
                  </MenuAccion>
                  <MenuAccion
                    onClick={() => {
                      cerrar()
                      void navegar('/app/pedidos?scope=almacen_recepciones&historico=1')
                    }}
                  >
                    Histórico de recepciones
                  </MenuAccion>
                  <MenuAccion
                    onClick={() => {
                      cerrar()
                      void navegar(rutaTelefonoDeposito(almacenActual?.id))
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Smartphone className="size-3.5" /> Vista teléfono
                    </span>
                  </MenuAccion>
                </>
              )}
            </MenuBarra>

            <MenuBarra
              etiqueta="Reportes"
              icono={<FileText className="size-3.5" />}
            >
              {(cerrar) => (
                <>
                  {almacenActual ? (
                    <MenuAccion
                      onClick={() => {
                        cerrar()
                        setCabecera('reporteAlmacen')
                      }}
                    >
                      Reporte · {almacenActual.nombre}
                    </MenuAccion>
                  ) : null}
                  <MenuAccion
                    onClick={() => {
                      cerrar()
                      setCabecera('exportar')
                    }}
                  >
                    Reporte Dinámico (todos los almacenes)
                  </MenuAccion>
                  {veValor ? (
                    <MenuAccion
                      onClick={() => {
                        cerrar()
                        setCabecera('resumen')
                      }}
                    >
                      Resumen por período
                    </MenuAccion>
                  ) : null}
                  <BotonPlanillaDeEntrada modoMenu onDisparar={cerrar} />
                </>
              )}
            </MenuBarra>

            <MenuBarra
              etiqueta="Catálogo y Excel"
              icono={<FolderCog className="size-3.5" />}
              insignia={deshabilitados > 0 ? <Chip tone="neutral">{deshabilitados}</Chip> : null}
            >
              {(cerrar) => (
                <>
                  {alcanza('INVENTARIO', 'TOTAL') ? (
                    <MenuAccion
                      onClick={() => {
                        cerrar()
                        setCategoriasAbiertas(true)
                      }}
                    >
                      Categorías y medidas
                    </MenuAccion>
                  ) : null}
                  {deshabilitados > 0 ? (
                    <MenuAccion
                      onClick={() => {
                        cerrar()
                        setCabecera('deshabilitados')
                      }}
                    >
                      <span>Deshabilitados</span>
                      <Chip tone="neutral">{deshabilitados}</Chip>
                    </MenuAccion>
                  ) : null}
                  <MenuAccion
                    onClick={() => {
                      cerrar()
                      descargarPlantilla('plantilla-articulos.xlsx', 'artículos', columnasDePlantilla)
                    }}
                  >
                    Descargar plantilla Excel
                  </MenuAccion>
                  {escribe ? (
                    <MenuAccion
                      onClick={() => {
                        cerrar()
                        setCabecera('importar')
                      }}
                    >
                      Importar Excel
                    </MenuAccion>
                  ) : null}
                </>
              )}
            </MenuBarra>
          </div>
        </div>
      </div>

      <Pestanas pestanas={pestanas} />

      {cargando ? <Cargando texto="Cargando productos…" /> : null}
      {error ? <ErrorDeCarga error={error} className="mb-4" /> : null}

      {!cargando && !error ? (
        <>
          {/* --------------------------------------------------- KPIs */}
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              icono="⬢"
              label="Productos activos"
              valor={enteros(kpis.total)}
              pie={enGeneral ? 'SKUs en inventario general' : `SKUs en ${nombreAlmacenSel ?? 'este depósito'}`}
            />
            <Kpi
              icono={enTercero ? '🏛' : '$'}
              label={
                enTercero
                  ? 'Valor bajo custodia'
                  : enContainer
                    ? 'Valor en container'
                    : alcancePropiedad === 'todos' && enGeneral
                      ? 'Valor consolidado visible'
                      : 'Valor del inventario propio'
              }
              valor={veValor ? dolares(kpis.valor) : '—'}
              pie={
                !veValor
                  ? 'Sin permiso para ver el valor'
                  : enTercero
                    ? 'Independiente · No suma a La Cantera'
                    : enContainer
                      ? 'Container independiente'
                      : 'Solo inventario propio (La Cantera)'
              }
            />
            <Kpi
              icono="⚠"
              label="En estado crítico"
              valor={enteros(kpis.criticos)}
              pie={kpis.criticos > 0 ? 'requieren atención' : 'todo en orden'}
              alerta={kpis.criticos > 0}
            />
            {/* MGG pone aquí «🔥 En fundición»; aquí no hay fundición. */}
            <Kpi
              icono="↕"
              label="Movimientos de hoy"
              valor={enteros(movHoy)}
              pie="Entradas, salidas y traslados"
            />
          </div>

          {/* ------------------------- alertas y material de clientes */}
          <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-start">
            <AlertasStock productos={productosScope} onVerProducto={verFicha} />
            {/* Lo que un cliente trae para pagar una factura: lo único de la
                pantalla que alguien más está esperando. Se esconde solo
                cuando no hay nada. */}
            <div className="min-w-0 flex-1 empty:hidden [&>div]:mb-0">
              <MaterialPorRecibir />
            </div>
          </div>

          {/* ------------------------------------------------- filtros */}
          <Card className="mb-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <div className="sm:col-span-2 lg:col-span-3 xl:col-span-2">
                <Input
                  maxLength={100}
                  label="Buscar"
                  icon={<Search />}
                  placeholder="Buscar: nombre, código, alias, marca, ubicación… (ej. clavo media pulgada)"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                />
              </div>
              <CategoriasConCasillas
                opciones={(categorias ?? [])
                  .filter((c) => productosScope.some((p) => p.categoria === c.codigo))
                  .map((c) => ({ valor: c.codigo, etiqueta: c.etiqueta }))}
                seleccionadas={cats}
                onCambio={setCats}
              />
              <SelectBuscable
                label="Almacén / Container"
                vacio={alcancePropiedad === 'terceros' ? 'Todos los terceros' : 'Inventario general'}
                valor={almacenSel}
                onCambio={setAlmacenSel}
                opciones={almacenesUsables.map((a) => ({
                  valor: String(a.id),
                  codigo: a.codigo,
                  nombre: a.nombre,
                  detalle: esContainer(a.tipo)
                    ? [
                        'Container',
                        detalleDeDueno(a.propietario, nombreDeDueno(a.propietario)),
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : detalleDeDueno(a.propietario, nombreDeDueno(a.propietario)),
                }))}
              />
              {(propietarios ?? []).length > 1 ? (
                <SelectBuscable
                  label="Dueño del material"
                  vacio="Según alcance arriba"
                  valor={dueno}
                  onCambio={(v) => {
                    setDueno(v)
                    if (v === LA_CASA) setAlcancePropiedad('propios')
                    else if (v) setAlcancePropiedad('terceros')
                  }}
                  opciones={(propietarios ?? []).map((d) => ({
                    valor: d.codigo,
                    nombre: d.nombre,
                    detalle: d.es_la_casa ? 'Propio' : 'Tercero / ente externo',
                  }))}
                />
              ) : null}
              <SelectBuscable
                label="Clase ABC"
                vacio="Todas las clases"
                valor={clase}
                onCambio={(v) => setClase(v as '' | AbcClass)}
                opciones={[
                  { valor: 'A', etiqueta: 'Clase A' },
                  { valor: 'B', etiqueta: 'Clase B' },
                  { valor: 'C', etiqueta: 'Clase C' },
                ]}
              />
              <SelectBuscable
                label="Stock"
                vacio="Todo el stock"
                valor={filtroStock}
                onCambio={(v) => setFiltroStock(v as FiltroStock)}
                opciones={[
                  { valor: 'critico', etiqueta: 'Crítico' },
                  { valor: 'restock', etiqueta: 'Reabastecer (no crítico)' },
                  { valor: 'ok', etiqueta: 'Stock óptimo' },
                  { valor: 'sin_mov', etiqueta: 'Sin existencias' },
                ]}
              />
            </div>
          </Card>

          {/* --------------------------------------------------- tabla */}
          {filtrados.length === 0 ? (
            <Card>
              <Vacio
                icono={<Boxes />}
                titulo="Sin productos que coincidan con los filtros."
                descripcion={
                  hayFiltros || almacenSel || dueno
                    ? undefined
                    : 'El catálogo está vacío: cargalo con «↑ Importar Excel» o «+ Nuevo producto».'
                }
              />
            </Card>
          ) : (
            <Card flush>
              <div className="border-hairline flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-3">
                <p className="text-ink/60 text-sm">
                  {enteros(filtrados.length)} producto{filtrados.length === 1 ? '' : 's'}
                </p>
              </div>
              {/* La tabla se desplaza sola en el teléfono; la página no. */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1080px] text-sm">
                  <thead>
                    <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                      <th className="px-5 py-3 font-medium">SKU</th>
                      <th className="px-3 py-3 font-medium">Producto</th>
                      <th className="px-3 py-3 font-medium">Categoría</th>
                      <th className="px-3 py-3 font-medium" title="Clasificación ABC (Pareto)">
                        ABC
                      </th>
                      <th
                        className="px-3 py-3 text-right font-medium"
                        title={`${stockLabel}: solo lo que hay en ese ámbito. El reparto por almacén se ve en «⋯ › Ver dónde está».`}
                      >
                        {stockLabel}
                      </th>
                      <th className="px-3 py-3 text-right font-medium" title="Umbral efectivo según la política">
                        Umbral
                      </th>
                      <th className="px-3 py-3 text-right font-medium">Precio UND</th>
                      <th
                        className="px-3 py-3 text-right font-medium"
                        title="Precio total = stock × precio UND"
                      >
                        Valor
                      </th>
                      <th className="px-3 py-3 font-medium">Estado</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.slice(0, limite).map((p) => (
                      <FilaProducto
                        key={p.id}
                        p={p}
                        categoria={etiquetaDeCategoria(p.categoria)}
                        puedeMovimiento={almacenista || alcanza('SALIDAS', 'LECTURA')}
                        puedeMover={almacenista}
                        escribe={escribe}
                        onVer={() => verFicha(p.id)}
                        onMovimiento={() => setMovimiento(p)}
                        onMover={() => setMoviendo(p)}
                        onEditar={() => setEditando(p.articulo)}
                        onDesactivar={() => setBorrando(p.articulo)}
                        onMas={() => setMasAcciones(p)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              {filtrados.length > limite ? (
                <div className="border-hairline border-t px-5 py-3 text-center">
                  <Button variant="ghost" size="sm" onClick={() => setLimite((l) => l + TANDA)}>
                    Ver {enteros(Math.min(TANDA, filtrados.length - limite))} más de{' '}
                    {enteros(filtrados.length - limite)}
                  </Button>
                </div>
              ) : null}
            </Card>
          )}

          {/* ------------------------------ el Tablero de antes, plegado */}
          <details className="group mt-8">
            <summary className="text-ink/60 hover:text-ink/85 flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
              <ChevronDown className="size-4 -rotate-90 transition-transform group-open:rotate-0" />
              Qué hacer en el inventario y primera vez
            </summary>
            <div className="mt-2">
              <QueHacerDelInventario faltantes={kpis.criticos} />
            </div>
          </details>
        </>
      ) : null}

      {/* --------------------------------- ↕ Movimiento · SKU (fase 3) */}
      {movimiento ? (
        <Movimiento
          articulo={movimiento.articulo}
          almacenInicial={almacenSel ? Number(almacenSel) : null}
          tipoInicial={almacenista ? 'entrada' : 'salida'}
          onCerrar={() => setMovimiento(null)}
        />
      ) : null}

      {/* ------------------------------------- ⇄ Mover · nombre (fase 3) */}
      {moviendo ? (
        <Mover
          articulo={moviendo.articulo}
          almacenInicial={almacenSel ? Number(almacenSel) : null}
          onCerrar={() => setMoviendo(null)}
        />
      ) : null}

      {/* ------------------------------------- ⋯ lo propio de La Cantera */}
      {masAcciones ? (
        <Modal
          abierto
          ancho="sm"
          onCerrar={() => setMasAcciones(null)}
          titulo={`${masAcciones.sku} · ${masAcciones.nombre}`}
          descripcion="Lo que La Cantera hace con un artículo y MGG no tiene."
          acciones={
            <Button variant="ghost" onClick={() => setMasAcciones(null)}>
              Cerrar
            </Button>
          }
        >
          <div className="grid gap-2">
            {almacenista && masAcciones.filas.length > 0 ? (
              <OpcionDeMenu
                titulo="Contar"
                detalle="Conteo físico. La diferencia queda como ajuste."
                onClick={() => conAlmacen(masAcciones, 'contar', masAcciones.filas)}
              />
            ) : null}
            {puedeAccion('INVENTARIO.AJUSTAR_COSTO') && conExistencia(masAcciones).length > 0 ? (
              <OpcionDeMenu
                titulo="Corregir el costo"
                detalle="El costo por unidad de lo que hay en un almacén, con su factura."
                onClick={() => conAlmacen(masAcciones, 'costo', conExistencia(masAcciones))}
              />
            ) : null}
            {almacenista && masAcciones.articulo.reparable && conExistencia(masAcciones).length > 0 ? (
              <OpcionDeMenu
                titulo="Al taller"
                detalle="Mandarlo a reparar. Vuelve, no se consume."
                onClick={() => conAlmacen(masAcciones, 'taller', conExistencia(masAcciones))}
              />
            ) : null}
            {alcanza('INVENTARIO', 'TOTAL') &&
            (propietarios ?? []).length > 1 &&
            conExistencia(masAcciones).length > 0 ? (
              <OpcionDeMenu
                titulo="Cambiar de dueño"
                detalle="El material no se mueve; cambia de dueño."
                onClick={() => conAlmacen(masAcciones, 'dueno', conExistencia(masAcciones))}
              />
            ) : null}
            <OpcionDeMenu
              titulo="Ver dónde está"
              detalle="En qué almacenes está y cuánto hay en cada uno."
              onClick={() => {
                setDesgloseDe(masAcciones.id)
                setMasAcciones(null)
              }}
            />
            {tieneRol('ADMIN') ? (
              <OpcionDeMenu
                titulo="Eliminar duplicado"
                detalle="Para lo cargado dos veces o mal cargado. Solo ADMIN."
                peligro
                onClick={() => {
                  setDuplicando(masAcciones.articulo)
                  setMasAcciones(null)
                }}
              />
            ) : null}
          </div>
        </Modal>
      ) : null}

      {/* --------------------------------------- ¿de qué almacén? */}
      {eligiendo ? (
        <Modal
          abierto
          ancho="sm"
          onCerrar={() => setEligiendo(null)}
          titulo={`${TITULO_ACCION[eligiendo.accion]} · ${eligiendo.producto.sku}`}
          descripcion="Está en más de un almacén. Elegí en cuál."
          acciones={
            <Button variant="ghost" onClick={() => setEligiendo(null)}>
              Cancelar
            </Button>
          }
        >
          <div className="grid gap-2">
            {eligiendo.opciones.map((f) => (
              <OpcionDeMenu
                key={f.almacen_id}
                titulo={f.almacen}
                detalle={`${cantidad(Number(f.existencia))} ${f.unidad}`}
                onClick={() => ejecutar(eligiendo.accion, f)}
              />
            ))}
          </div>
        </Modal>
      ) : null}

      {/* ----------------------------------------- ✕ Desactivar */}
      {borrando ? <BorrarProducto articulo={borrando} onCerrar={() => setBorrando(null)} /> : null}

      {/* -------------------------------------- Eliminar duplicado */}
      {duplicando ? (
        <ModalEliminarDuplicado articulo={duplicando} onCerrar={() => setDuplicando(null)} />
      ) : null}

      {/* Los modales de siempre, los mismos que abría la pantalla vieja de Existencias. */}
      {editando ? <ModalEditarArticulo articulo={editando} onCerrar={() => setEditando(null)} /> : null}
      {costo ? <ModalCorregirCosto fila={costo} onCerrar={() => setCosto(null)} /> : null}
      {cambiandoDueno ? (
        <ModalCambioDeDueno fila={cambiandoDueno} onCerrar={() => setCambiandoDueno(null)} />
      ) : null}
      <ModalAlTaller
        fila={alTaller}
        abierto={alTallerSuelto}
        onCerrar={() => {
          setAlTaller(null)
          setAlTallerSuelto(false)
        }}
      />
      <ModalTrasvase fila={trasvase} onCerrar={() => setTrasvase(null)} />
      {contando ? <ModalConteo fila={contando} onCerrar={() => setContando(null)} /> : null}
      {entrando ? (
        <ModalEntradaDeMaterial
          almacenInicial={entrando.almacen}
          articuloInicial={entrando.articulo}
          onCerrar={() => setEntrando(null)}
        />
      ) : null}
      <ModalTraslado
        abierto={trasladando}
        onCerrar={() => setTrasladando(false)}
        origen={almacenSel || undefined}
        // La nota sale cuando el material ya salió; un pedido todavía no mueve nada.
        onTrasladado={(t) => {
          if (t.forma !== 'PEDIR') void notaDeTraslado.abrirTraslado(t.id)
        }}
      />
      {notaDeTraslado.visor}
      <ModalDesglose
        articulo={totalDelDesglose}
        onCerrar={() => setDesgloseDe(null)}
        puedeMover={almacenista}
        puedeCorregirCosto={puedeAccion('INVENTARIO.AJUSTAR_COSTO')}
        onTrasvasar={(f) => {
          setDesgloseDe(null)
          setTrasvase(f)
        }}
        onCorregirCosto={(f) => {
          setDesgloseDe(null)
          setCosto(f)
        }}
        onSolicitarSalida={(f) => {
          setDesgloseDe(null)
          void navegar(
            `/app/salidas/solicitudes?solicitar=1&articulo=${f.articulo_id}&almacen=${f.almacen_id}`,
          )
        }}
        onContar={(f) => {
          setDesgloseDe(null)
          ejecutar('contar', f)
        }}
      />
      {categoriasAbiertas ? <CategoriasYMedidas onCerrar={() => setCategoriasAbiertas(false)} /> : null}

      {/* ------------------------------- los modales de la cabecera (fase 4) */}
      {cabecera === 'exportar' ? (
        <ExportarInventario
          onCerrar={() => setCabecera('')}
          inicial={{
            texto,
            categorias: cats,
            almacen: almacenSel,
            alcance: alcancePropiedad,
            dueno,
          }}
        />
      ) : null}
      {cabecera === 'reporteAlmacen' && almacenActual ? (
        <ModalReporteAlmacen
          almacen={almacenActual}
          filas={(existenciasQ.data ?? []).filter((e) => e.almacen_id === almacenActual.id)}
          etiquetaDeCategoria={etiquetaDeCategoria}
          onCerrar={() => setCabecera('')}
        />
      ) : null}
      {cabecera === 'resumen' && veValor && <ResumenInventario almacenId={Number(almacenSel) || undefined} onCerrar={() => setCabecera('')}
        onVerProducto={(id) => { setCabecera(''); verFicha(id) }} />}
      {cabecera === 'nuevoDeposito' ? (
        <CrearDepositoModal
          abierto
          existentes={todosLosAlmacenes ?? almacenesUsables}
          onCerrar={() => setCabecera('')}
          onCreado={(id) => {
            setAlmacenSel(String(id))
          }}
        />
      ) : null}
      {cabecera === 'editarDeposito' && almacenActual ? (
        <CrearDepositoModal
          abierto
          almacenEditar={almacenActual}
          existentes={todosLosAlmacenes ?? almacenesUsables}
          onCerrar={() => setCabecera('')}
          onCreado={(id) => {
            setAlmacenSel(String(id))
          }}
        />
      ) : null}
      {cabecera === 'importar' ? <ImportarExcel onCerrar={() => setCabecera('')} /> : null}
      {cabecera === 'nuevo' ? (
        <ModalArticuloNuevo
          almacenInicialId={almacenActual?.id ?? null}
          onCerrar={() => setCabecera('')}
        />
      ) : null}
      {cabecera === 'sinCosto' ? <SinCosto onCerrar={() => setCabecera('')} /> : null}
      {cabecera === 'deshabilitados' ? (
        <Deshabilitados onCerrar={() => setCabecera('')} onVerProducto={verFicha} />
      ) : null}

      {/* 📋 Trazabilidad va la última: se abre también encima del resumen y
          de los deshabilitados. */}
      {articuloEnTrazabilidad ? (
        <Trazabilidad
          key={articuloEnTrazabilidad.id}
          articulo={articuloEnTrazabilidad}
          almacenOrigen={almacenSel ? Number(almacenSel) : null}
          onCerrar={cerrarTrazabilidad}
        />
      ) : null}
    </>
  )
}

/* -------------------------------------------------------------------------- */

/** Un KPI de MGG con la tarjeta de La Cantera. */
function Kpi({
  icono,
  label,
  valor,
  pie,
  alerta = false,
}: {
  icono: string
  label: string
  valor: string
  pie: string
  alerta?: boolean
}) {
  return (
    <Card className={cn('relative overflow-hidden', alerta && 'border-danger/40 border')}>
      {alerta ? <span className="bg-danger absolute inset-x-0 top-0 h-[3px]" aria-hidden="true" /> : null}
      <div className="flex items-start justify-between gap-3">
        <p className="text-ink/45 text-2xs font-mono tracking-[0.16em] uppercase">{label}</p>
        <span className={cn('text-lg leading-none', alerta ? 'text-danger' : 'text-ink/25')} aria-hidden="true">
          {icono}
        </span>
      </div>
      <p className="text-ink/90 tabular mt-3 text-3xl font-light">{valor}</p>
      <p className={cn('mt-2 text-xs', alerta ? 'text-danger' : 'text-ink/45')}>{pie}</p>
    </Card>
  )
}

/*
  «⚠ STOCK CRÍTICO» / «PRODUCTOS A REABASTECER» (`AlertasStock.tsx` de MGG).

  Solo si hay algo. Borde rojo si hay críticos, ámbar si no. Ocho botones de
  cada grupo como mucho; el resto se cuenta. Tocar uno abre su «📋
  Trazabilidad» de MGG (fase 3, 08/11/2026).
*/
function AlertasStock({
  productos,
  onVerProducto,
}: {
  productos: Producto[]
  onVerProducto: (id: number) => void
}) {
  const criticos = productos.filter((p) => p._critical)
  const reabastecer = productos.filter((p) => p._needsRestock && !p._critical)
  if (!criticos.length && !reabastecer.length) return null

  return (
    <Card
      className={cn(
        'min-w-0 flex-1 border',
        criticos.length ? 'border-danger/40' : 'border-warning/40',
      )}
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-ink/85 font-semibold">
          {criticos.length > 0 ? '⚠ Stock crítico' : 'Productos a reabastecer'}
        </p>
        <p className="text-ink/50 font-mono text-xs">
          {criticos.length > 0 ? `${enteros(criticos.length)} crítico${criticos.length !== 1 ? 's' : ''}` : ''}
          {criticos.length > 0 && reabastecer.length > 0 ? ' · ' : ''}
          {reabastecer.length > 0 ? `${enteros(reabastecer.length)} a reponer` : ''}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {criticos.slice(0, 8).map((p) => (
          <Button
            key={p.id}
            size="sm"
            variant="danger"
            title={`Stock ${cantidad(p.stockAlerta)} < mínimo ${cantidad(p.minimo)}`}
            onClick={() => onVerProducto(p.id)}
          >
            {p.sku} · {cantidad(p.stockAlerta)}/{cantidad(p.minimo)} {p.unidad}
          </Button>
        ))}
        {reabastecer.slice(0, 8).map((p) => (
          <Button
            key={p.id}
            size="sm"
            variant="outline"
            title={`Stock ${cantidad(p.stockAlerta)} ≤ umbral ${cantidad(p._threshold)} (clase ${p._klass})`}
            onClick={() => onVerProducto(p.id)}
          >
            <Chip tone={TONO_ABC[p._klass]}>{p._klass}</Chip>
            {p.sku} · {cantidad(p.stockAlerta)} {p.unidad}
          </Button>
        ))}
        {criticos.length + reabastecer.length > 16 ? (
          <span className="text-ink/50 self-center text-sm">
            …y {enteros(criticos.length + reabastecer.length - 16)} más
          </span>
        ) : null}
      </div>
    </Card>
  )
}

/** Una fila de la tabla de productos (`ProductosTable.tsx` de MGG). */
function FilaProducto({
  p,
  categoria,
  puedeMovimiento,
  puedeMover,
  escribe,
  onVer,
  onMovimiento,
  onMover,
  onEditar,
  onDesactivar,
  onMas,
}: {
  p: Producto
  categoria: string
  puedeMovimiento: boolean
  puedeMover: boolean
  escribe: boolean
  onVer: () => void
  onMovimiento: () => void
  onMover: () => void
  onEditar: () => void
  onDesactivar: () => void
  onMas: () => void
}) {
  const umbral = p._threshold
  const conMinimo = p.minimo > 0
  const ratio = conMinimo ? Math.min(1, p.stockAlerta / Math.max(1, umbral)) : 0
  const relleno = p._critical ? 'bg-danger' : ratio < 0.75 ? 'bg-warning' : 'bg-success'

  return (
    <tr className="border-hairline border-b last:border-0">
      <td className="text-ink/60 px-5 py-3 font-mono text-xs">{p.sku}</td>
      <td className="px-3 py-3">
        <p className="text-ink/85 font-medium">{p.nombre}</p>
        {p.articulo.ubicacion_fisica ? (
          <p className="text-ink/50 text-2xs mt-0.5">📍 {p.articulo.ubicacion_fisica}</p>
        ) : null}
        {/* La barra de stock de MGG: llena = en el umbral o por encima. */}
        <div
          className="bg-ink/8 mt-1.5 h-1.5 w-[140px] overflow-hidden rounded-full"
          title={conMinimo ? `${Math.round(ratio * 100)} % del umbral` : 'Sin stock mínimo: no tiene punto de pedido'}
        >
          {conMinimo ? (
            <div className={cn('h-full rounded-full', relleno)} style={{ width: `${Math.round(ratio * 100)}%` }} />
          ) : null}
        </div>
      </td>
      <td className="px-3 py-3">
        <Chip>{categoria}</Chip>
      </td>
      <td className="px-3 py-3">
        <Chip tone={TONO_ABC[p._klass]}>{p._klass}</Chip>
      </td>
      <td className="px-3 py-3 text-right whitespace-nowrap">
        <span className={cn('tabular font-semibold', p._critical ? 'text-danger' : 'text-ink/85')}>
          {cantidad(p.stock)}
        </span>
        <span className="text-ink/45 ml-1 text-xs">{p.unidad}</span>
        {p._critical ? (
          <Chip tone="danger" className="ml-2" title="Stock por debajo del mínimo">
            ⚠ crítico
          </Chip>
        ) : p._needsRestock ? (
          <Chip tone="warning" className="ml-2">
            reabastecer
          </Chip>
        ) : null}
        {p.stockAjeno > 0 ? (
          <p className="text-warning text-2xs mt-0.5">{cantidad(p.stockAjeno)} de otros dueños</p>
        ) : null}
      </td>
      <td
        className="tabular text-ink/55 px-3 py-3 text-right whitespace-nowrap"
        title={
          conMinimo
            ? `${cantidad(p.minimo)} mín × ${p._pct}%${p._pctPropio ? ' (umbral propio del producto)' : ''}`
            : 'Sin stock mínimo'
        }
      >
        {conMinimo ? `≤ ${cantidad(umbral)}` : '—'}
        {conMinimo && p._pctPropio ? <span className="text-royal-600 ml-1 text-2xs">★ {p._pct}%</span> : null}
      </td>
      <td className="tabular text-ink/65 px-3 py-3 text-right whitespace-nowrap">
        {p.precio !== null ? dolares(p.precio) : '—'}
      </td>
      <td className="tabular text-ink/85 px-3 py-3 text-right whitespace-nowrap">
        {p.valor !== null ? dolares(p.valor) : '—'}
        {p.sinValorar > 0 ? (
          <p className="text-warning text-2xs mt-0.5">{cantidad(p.sinValorar)} sin valorar</p>
        ) : null}
      </td>
      <td className="px-3 py-3">
        <Chip tone="success">Activo</Chip>
      </td>
      <td className="px-5 py-3 text-right whitespace-nowrap">
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" title="Ver detalle y kardex" aria-label={`Ver ${p.nombre}`} onClick={onVer}>
            📋
          </Button>
          {puedeMovimiento ? (
            <Button
              size="sm"
              variant="ghost"
              title="Registrar movimiento"
              aria-label={`Movimiento de ${p.nombre}`}
              onClick={onMovimiento}
            >
              ↕
            </Button>
          ) : null}
          {/* ⇄ Mover: en MGG solo en el detalle de un almacén; aquí también en
              la lista, porque la lista puede mirar un almacén (fase 3). */}
          {puedeMover && p.stock > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              title="Mover a otro almacén"
              aria-label={`Mover ${p.nombre}`}
              onClick={onMover}
            >
              ⇄
            </Button>
          ) : null}
          {escribe ? (
            <>
              <Button size="sm" variant="ghost" onClick={onEditar}>
                Editar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
                title="Borrar producto"
                aria-label={`Borrar ${p.nombre}`}
                onClick={onDesactivar}
              >
                ✕
              </Button>
            </>
          ) : null}
          <Button size="sm" variant="ghost" title="Más acciones" aria-label={`Más acciones de ${p.nombre}`} onClick={onMas}>
            ⋯
          </Button>
        </div>
      </td>
    </tr>
  )
}

/** Un renglón grande de los menús «↕» y «⋯»: cabe el dedo en el teléfono. */
function OpcionDeMenu({
  titulo,
  detalle,
  peligro = false,
  onClick,
}: {
  titulo: string
  detalle?: string
  peligro?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border-ink/12 hover:border-ink/25 hover:bg-ink/4 rounded-control w-full border px-4 py-3 text-left transition-colors"
    >
      <span className={cn('block text-sm font-medium', peligro ? 'text-danger' : 'text-ink/85')}>
        {titulo}
      </span>
      {detalle ? <span className="text-ink/50 mt-0.5 block text-xs">{detalle}</span> : null}
    </button>
  )
}

/* Eliminar duplicado: el mismo de Existencias (`eliminar_articulo_duplicado`). */
function ModalEliminarDuplicado({ articulo, onCerrar }: { articulo: Articulo; onCerrar: () => void }) {
  const eliminar = useEliminarArticuloDuplicado()
  const [motivo, setMotivo] = useState('')
  return (
    <Modal
      abierto
      ancho="sm"
      onCerrar={onCerrar}
      titulo={`Eliminar duplicado: ${articulo.nombre}`}
      descripcion="Esto no genera una salida. Si el artículo nunca tuvo movimiento se borra entero; si ya tuvo, reversa cada movimiento (una corrección, no un consumo) y lo desactiva, dejando la existencia en cero. Si figura en una factura, una nota u otro documento, no se puede eliminar: se desactiva."
      acciones={
        <>
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={eliminar.isPending || motivo.trim().length < 4}
            onClick={async () => {
              await eliminar.mutateAsync({ id: articulo.id, motivo })
              onCerrar()
            }}
          >
            {eliminar.isPending ? 'Eliminando…' : 'Eliminar duplicado'}
          </Button>
        </>
      }
    >
      <Textarea
        maxLength={500}
        label="Motivo (queda en la auditoría)"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        placeholder="Ej.: se cargó dos veces por error al crear el catálogo"
        rows={3}
      />
      {eliminar.error ? <ErrorDeCarga error={eliminar.error} className="mt-3" /> : null}
    </Modal>
  )
}

function MenuBarra({
  etiqueta,
  icono,
  insignia,
  children,
}: {
  etiqueta: string
  icono: ReactNode
  insignia?: ReactNode
  children: (cerrar: () => void) => ReactNode
}) {
  const [abierto, setAbierto] = useState(false)
  const contRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    const onDown = (e: MouseEvent) => {
      if (contRef.current && !contRef.current.contains(e.target as Node)) setAbierto(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [abierto])

  return (
    <div ref={contRef} className="relative">
      <Button
        variant="outline"
        size="sm"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
      >
        <span className="inline-flex items-center gap-1.5">
          {icono}
          {etiqueta}
          {insignia}
          <ChevronDown className={cn('size-3.5 transition-transform', abierto && 'rotate-180')} />
        </span>
      </Button>
      <div
        className={cn(
          'border-hairline bg-surface shadow-card absolute right-0 z-40 mt-1.5 min-w-[230px] rounded-xl border p-1.5',
          abierto ? 'block' : 'hidden',
        )}
      >
        {children(() => setAbierto(false))}
      </div>
    </div>
  )
}

function MenuAccion({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hover:bg-ink/5 text-ink/85 flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors"
    >
      {children}
    </button>
  )
}
