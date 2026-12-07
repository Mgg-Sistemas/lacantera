import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { AvisosFlotantes } from '@/components/AvisosFlotantes'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Segmento } from '@/components/ui/Segmento'
import { Cargando, Vacio } from '@/components/ui/Estado'
import { cn } from '@/lib/cn'
import { useMisRoles, useProveedores } from '@/lib/api/catalogo'
import { useMisAcciones, useMisPermisos } from '@/lib/api/usuarios'
import { useEmpresa, empresaDelPapel } from '@/lib/api/empresa'
import { useAlmacenes } from '@/lib/api/inventario'
import { ModalWhatsappCompra } from '@/pages/compras/ModalWhatsappCompra'
import {
  useAprobarOrden,
  useCancelarOrden,
  useNoLeidos,
  usePedidos,
  usePermisosPedidos,
  usePorRecibir,
  useSolicitudesEnRevision,
  type EstadoOrden,
  type Orden,
  type PermisosPedidos,
} from '@/lib/api/pedidos'
import {
  ACENTO_COLUMNA,
  ESTADOS_FASES_SP,
  KANBAN_COLS_OC,
  agruparOcPorSolicitud,
  solicitudConComprasCerradas,
  KANBAN_COLS_PEDIDOS,
  KANBAN_COLS_SERVICIO,
  TOPE_COLUMNA_OC,
  coincide,
  esMercado,
  fechaHoraVE,
  money,
  MOTIVO_NO_PAGO,
  progresoRecepcion,
  puedeFinalizarse,
  quienCargo,
  quienSolicita,
  relTime,
  textoNoPago,
  type TonoEstado,
} from '@/lib/pedidos'
import { desglosarOc, infoModalidad, moneyBs, resolverTasaOrden, type MapaTasasCotizacion } from '@/lib/ofertas'
import { useTasasCotizacion } from '@/lib/tasasCotizacion'
import { esCredito, nombreMetodoPago, montoAPagar, saldoCredito, totalRetenciones } from '@/lib/pagos'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import { CrearOrdenModal } from './CrearOrdenModal'
import {
  ConfirmarRetiroModal,
  esperaRetiro,
  etiquetaRetiroMotorizado,
  mensajeConfirmarRetiroWhatsapp,
} from './ConfirmarRetiroModal'
import { EstadoBadge, OrdenDetailModal } from './OrdenDetailModal'
import { MODALIDADES_ENTREGA } from '@/shared/lib/types'
import { ConfirmDialog, MotivoModal } from './Dialogos'
import { NuevoServicioModal } from './NuevoServicioModal'
import { SolicitudMercadoModal } from './SolicitudMercadoModal'
import { CategoriasModal } from './CategoriasModal'
import { ReporteComprasModal } from './ReporteComprasModal'
import { CierreDiarioModal } from './CierreDiarioModal'
import { SolicitudesAlmacenPage } from './SolicitudesAlmacenPage'
import { ComprasFijasModal } from '@/modules/pedidos/ComprasFijasModal'
import {
  type CompraFija,
  estadoFija,
  textoEstadoFija,
} from '@/modules/pedidos/comprasFijas'
import { listComprasFijas } from '@/modules/pedidos/comprasFijas.repository'
import { hoyVenezuela } from '@/shared/lib/rangosFecha'

/*
  PEDIDOS / COMPRAS (MGG `PedidosPage`) · FASES 1, 2 Y 3

  Angélica, 07/11/2026: el módulo de compras se reemplaza por una copia exacta
  del de MGG —estructura, pestañas, columnas, tarjetas, botones y textos con
  sus emojis—, dibujada con las piezas de La Cantera. La fase 1 es la pestaña
  «✉ Solicitud de Pedido»; la fase 2, «🧾 Órdenes de Compra» con las columnas
  de MGG (cargar ofertas, OC por aprobar, … proveedor desistió) y sus
  tarjetas con proveedor, modalidad de pago y «💬 n». La fase 3 aprueba y
  paga dentro de Compras (sin Tesorería): en las tarjetas
  el método, el monto a pagar (total − retenciones), el saldo del crédito y el
  pago registrado. La fase 4 recibe en el almacén (pantalla del almacén) y
  finaliza en Compras con la evaluación del proveedor; las tarjetas dicen lo
  recibido, la recepción parcial y si está lista para finalizar. Las demás
  pestañas están en su sitio con un aviso de la fase en que llegan.

  El tope de 10 tarjetas por columna lleva, como en MGG, al Histórico (fase
  5b), con el estado de la columna ya marcado. Desde el 10/11/2026 vale en
  todas las pestañas y columnas, con scroll (la dueña: «solo mostrar las
  primeras 10, las demás pasan a un histórico»).

  QUIÉN VE QUÉ. Pedir lo puede cualquiera (06/11/2026). Quien no lleva Compras
  es el «soloSolicitud» de MGG: no ve pestañas ni filtros de OC, solo sus
  solicitudes y solo en las fases de la SP; si la abre por enlace estando ya
  más adelante, se le dice que ya está en Compras.

  La fase 5a pone «🛠 Servicios» (solicitudes SV con sus columnas de MGG:
  Solicitado … Servicio realizado, Finalizado), «🔧 Servicio Directo», «🛒
  Solicitud de Mercado» y «📒 Categorías» (unidades solicitantes, categorías y
  tipos de servicio). Compra Directa sigue siendo la de La Cantera.

  La fase 5b pone a la derecha de la barra, para quien lleva Compras, «⌕
  Histórico» (`/app/pedidos/historico`), «📊 Reporte por renglón» y «📆
  Cierre diario», como en MGG.

  LO QUE NO ESTÁ (y por qué):
    - Sin la tarjeta «🛒 La cocina solicitó restablecer el mercado»: en La
      Cantera no hay alertas de mercado; la cocina lo pide desde Alimentación.
    - El administrador arranca en la última pestaña que usó (la primera vez,
      «✉ Solicitud de Pedido»), no siempre en «🧾 Órdenes de Compra» como en
      MGG.
*/

// «🔧 Servicio Directo» y «📋 OC por lote» se quitaron el 08/11/2026 por pedido de la dueña.
type Scope = 'pedidos' | 'almacen_revision' | 'almacen_recepciones' | 'oc' | 'compra_directa' | 'servicio'
type ViewMode = 'kanban' | 'lista'

const VIEW_KEY = 'pedidos.vista'
const SCOPE_KEY = 'pedidos.pestana'

const leer = <T extends string>(clave: string, validos: readonly T[], respaldo: T): T => {
  try {
    const v = localStorage.getItem(clave)
    return v && (validos as readonly string[]).includes(v) ? (v as T) : respaldo
  } catch {
    return respaldo
  }
}
const guardar = (clave: string, valor: string) => {
  try {
    localStorage.setItem(clave, valor)
  } catch {
    /* localStorage no disponible */
  }
}

const PESTANAS: { scope: Scope; label: string; title: string }[] = [
  { scope: 'pedidos', label: '✉ Solicitud de Pedido', title: 'Ver solicitudes de pedido' },
  { scope: 'oc', label: '🧾 Órdenes de Compra', title: 'Ver órdenes de compra' },
  { scope: 'compra_directa', label: '🛒 Compra Directa', title: 'Compras sin proveedor' },
  {
    scope: 'servicio',
    label: '🛠 Servicios',
    title: 'Solicitudes de servicio (recarga de gas, recarga de agua, mantenimiento de maquinaria…)',
  },
]

type ModalKind =
  | { kind: 'none' }
  | { kind: 'detail'; ordenId: number; alAbrir?: 'pdf' | 'whatsapp' }
  | { kind: 'create'; compraFija?: CompraFija | null }
  | { kind: 'create-servicio' }
  | { kind: 'mercado' }
  | { kind: 'categorias' }
  | { kind: 'reporte' }
  | { kind: 'cierre' }
  | { kind: 'edit'; orden: Orden }
  | { kind: 'approve'; orden: Orden }
  | { kind: 'cancel'; orden: Orden }
  | { kind: 'confirmar_retiro'; orden: Orden }
  | { kind: 'whatsapp_retiro'; titulo: string; texto: string }

const ACENTO: Record<TonoEstado, string> = {
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  royal: 'bg-royal-600',
  danger: 'bg-danger',
  neutral: 'bg-ink/25',
}

export function PedidosPage() {
  const permisosQ = usePermisosPedidos()
  const pedidos = usePedidos()

  if (permisosQ.isPending) return <Cargando texto="Cargando órdenes..." />
  if (!permisosQ.data) {
    return (
      <Card className="border-danger mt-6 border">
        <strong>Error:</strong> {mensajeDe(permisosQ.error, 'Error al cargar pedidos')}
      </Card>
    )
  }
  return <Pagina permisos={permisosQ.data} pedidos={pedidos} />
}

function Pagina({ permisos, pedidos }: { permisos: PermisosPedidos; pedidos: ReturnType<typeof usePedidos> }) {
  const soloSolicitud = !permisos.compras
  const isAdmin = permisos.gestiona
  const { puede: puedeModulo } = useMisPermisos()
  const [searchParams, setSearchParams] = useSearchParams()
  const veAlmacenRevision = Boolean(permisos.revisa_almacen || puedeModulo('INVENTARIO', 'LECTURA'))
  const veAlmacenRecepciones = Boolean(permisos.recibe_almacen || puedeModulo('INVENTARIO', 'LECTURA'))
  const enRevQ = useSolicitudesEnRevision()
  const porRecibirQ = usePorRecibir()
  const enRevCount = (enRevQ.data ?? []).length
  const porRecibirCount = (porRecibirQ.data ?? []).length

  const pestanasVisibles = useMemo<Array<{ scope: Scope; label: string; title: string }>>(
    () => [
      {
        scope: 'pedidos',
        label: soloSolicitud ? '✉ Mis Solicitudes' : '✉ Solicitudes de Pedido',
        title: 'Crear y consultar solicitudes de pedido',
      },
      ...(veAlmacenRevision
        ? [
            {
              scope: 'almacen_revision' as const,
              label: `🔍 Revisión Almacén${enRevCount > 0 ? ` (${enRevCount})` : ''}`,
              title: 'El almacén confirma stock disponible antes de Compras',
            },
          ]
        : []),
      ...(veAlmacenRecepciones
        ? [
            {
              scope: 'almacen_recepciones' as const,
              label: `📥 Recepciones Almacén${porRecibirCount > 0 ? ` (${porRecibirCount})` : ''}`,
              title: 'Recepción física en almacén de órdenes aprobadas',
            },
          ]
        : []),
      ...(!soloSolicitud ? PESTANAS.filter((p) => p.scope !== 'pedidos') : []),
    ],
    [soloSolicitud, veAlmacenRevision, veAlmacenRecepciones, enRevCount, porRecibirCount],
  )

  const [scope, setScope] = useState<Scope>(() => {
    const s = searchParams.get('scope')
    if (s === 'almacen_revision' && veAlmacenRevision) return 'almacen_revision'
    if (s === 'almacen_recepciones' && veAlmacenRecepciones) return 'almacen_recepciones'
    if (searchParams.get('pestana') === 'recepciones' && veAlmacenRecepciones) return 'almacen_recepciones'
    return soloSolicitud
      ? 'pedidos'
      : leer(
          SCOPE_KEY,
          ['pedidos', 'almacen_revision', 'almacen_recepciones', 'oc', 'compra_directa', 'servicio'] as const,
          'pedidos',
        )
  })
  const [viewMode, setViewMode] = useState<ViewMode>(() => leer(VIEW_KEY, ['kanban', 'lista'] as const, 'kanban'))
  const [filterText, setFilterText] = useState('')
  const [filterEstado, setFilterEstado] = useState<EstadoOrden | ''>('')
  const [filterCreador, setFilterCreador] = useState('')
  const [modal, setModal] = useState<ModalKind>({ kind: 'none' })
  const [comprasFijas, setComprasFijas] = useState<CompraFija[]>([])
  const [comprasFijasOpen, setComprasFijasOpen] = useState(false)

  const loadComprasFijas = useCallback(async () => {
    try {
      const res = await listComprasFijas()
      setComprasFijas(res.lista)
    } catch {
      /* noop */
    }
  }, [])

  useEffect(() => {
    void loadComprasFijas()
  }, [loadComprasFijas])

  const fijasQueTocan = useMemo(() => {
    const hoy = hoyVenezuela()
    return comprasFijas.filter((c) => {
      if (c.sugerida || c.activa === false) return false
      const est = estadoFija(c, hoy)
      return est === 'hoy' || est === 'vencida'
    })
  }, [comprasFijas])

  const aprobar = useAprobarOrden()
  const cancelar = useCancelarOrden()
  const navigate = useNavigate()
  const { tasas: tasasCot } = useTasasCotizacion()
  const { roles: misRoles } = useMisRoles()
  const acciones = useMisAcciones()
  const puedeConfirmarRetiro = misRoles.includes('ADMIN') || acciones.puede('COMPRAS.CONFIRMAR_RETIRO')
  const { data: empresa } = useEmpresa()
  const empresaNombre = empresaDelPapel(empresa).razonSocial
  const { data: almacenes } = useAlmacenes()

  const ordenes = useMemo(() => pedidos.data ?? [], [pedidos.data])

  const proveedoresQ = useProveedores(false)
  const proveedorDe = useMemo(() => {
    const m = new Map<number, { nombre: string; direccion?: string | null }>()
    for (const p of proveedoresQ.data ?? []) m.set(p.id, p)
    return (id: number | null | undefined) => (id ? (m.get(id) ?? null) : null)
  }, [proveedoresQ.data])
  const nombreProveedor = useMemo(() => {
    const m = new Map<number, string>()
    for (const p of proveedoresQ.data ?? []) m.set(p.id, p.nombre)
    return (id: number | null | undefined) => (id ? (m.get(id) ?? null) : null)
  }, [proveedoresQ.data])
  const abrirWhatsappRetiro = useCallback(
    (o: Orden) => {
      const p = proveedorDe(o.proveedor_id)
      const almNombre =
        (almacenes ?? []).find((a) => a.id === o.almacen_entrega_id)?.nombre ?? 'Almacén General'
      const texto = mensajeConfirmarRetiroWhatsapp({
        orden: o,
        proveedorNombre: p?.nombre ?? '—',
        proveedorDireccion: p?.direccion,
        almacenNombre: almNombre,
        modalidad: o.modalidad_entrega ?? 'delivery',
        empresaNombre,
        confirmadoPor: o.retiro_confirmado_por_nombre,
      })
      setModal({ kind: 'whatsapp_retiro', titulo: `Avisar retiro por WhatsApp · OC ${o.oc_codigo ?? o.codigo}`, texto })
    },
    [almacenes, empresaNombre, proveedorDe],
  )
  const noLeidos = useNoLeidos(permisos.yo)

  // Servicios muestra solo clase='servicio'; el resto, solo productos. Sin
  // Compras, solo las fases de la SP.
  const ordenesDePestana = useMemo(
    () =>
      ordenes.filter(
        (o) => (o.clase === 'servicio') === (scope === 'servicio') && (!soloSolicitud || ESTADOS_FASES_SP.has(o.estado)),
      ),
    [ordenes, scope, soloSolicitud],
  )

  const creadores = useMemo(() => {
    const m = new Map<string, string>()
    for (const o of ordenesDePestana) m.set(o.creado_por, o.creado_por_nombre ?? '—')
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], 'es'))
  }, [ordenesDePestana])

  // Las OC hijas de cada SP repartida entre proveedores (la madre las nombra en
  // su tarjeta y el buscador la encuentra por sus códigos).
  const hijasDe = useMemo(() => agruparOcPorSolicitud(ordenes), [ordenes])

  const filteredOrdenes = useMemo(
    () =>
      ordenesDePestana.filter(
        (o) =>
          !(scope === 'pedidos' && !soloSolicitud && solicitudConComprasCerradas(o, hijasDe.get(o.id))) &&
          !(filterEstado && o.estado !== filterEstado) &&
          !(filterCreador && o.creado_por !== filterCreador) &&
          coincide(
            o,
            filterText,
            nombreProveedor(o.proveedor_id),
            (hijasDe.get(o.id) ?? []).flatMap((h) => [h.codigo, h.oc_codigo, nombreProveedor(h.proveedor_id)]),
          ),
      ),
    [ordenesDePestana, filterEstado, filterCreador, filterText, nombreProveedor, hijasDe, scope, soloSolicitud],
  )

  const columnas = scope === 'oc' ? KANBAN_COLS_OC : scope === 'servicio' ? KANBAN_COLS_SERVICIO : KANBAN_COLS_PEDIDOS
  const kanbanCols =
    filterEstado && columnas.some((c) => c.key === filterEstado)
      ? columnas.filter((c) => c.key === filterEstado)
      : columnas

  // ?scope=… lleva a una pestaña (MGG: oc|pedidos|compra_directa|almacen_revision|almacen_recepciones…).
  useEffect(() => {
    const s = searchParams.get('scope')
    const pestanaLegacy = searchParams.get('pestana')
    const destino = s || (pestanaLegacy === 'recepciones' ? 'almacen_recepciones' : null)
    if (!destino) return
    const next = new URLSearchParams(searchParams)
    next.delete('scope')
    next.delete('pestana')
    setSearchParams(next, { replace: true })
    if (pestanasVisibles.some((p) => p.scope === destino)) {
      setScope(destino as Scope)
      guardar(SCOPE_KEY, destino)
    }
  }, [searchParams, setSearchParams, pestanasVisibles])
  useEffect(() => {
    const id = searchParams.get('detalle')
    if (!id || !pedidos.isSuccess) return
    // `&accion=pdf|whatsapp`: el «📄 PDF» / «💬 WhatsApp» del Histórico.
    const accion = searchParams.get('accion')
    const alAbrir = accion === 'pdf' || accion === 'whatsapp' ? accion : undefined
    const next = new URLSearchParams(searchParams)
    next.delete('detalle')
    next.delete('accion')
    setSearchParams(next, { replace: true })
    const o = ordenes.find((x) => String(x.id) === id)
    if (!o) toast('Esa orden no existe o fue eliminada.', 'warning')
    else if (soloSolicitud && (o.clase === 'servicio' || !ESTADOS_FASES_SP.has(o.estado)))
      toast('Esa orden ya está en Compras: no la puedes abrir.', 'warning')
    else setModal({ kind: 'detail', ordenId: o.id, alAbrir })
  }, [searchParams, setSearchParams, pedidos.isSuccess, ordenes, soloSolicitud])

  useEffect(() => {
    const cf = searchParams.get('comprasFijas')
    if (cf === '1') {
      setComprasFijasOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('comprasFijas')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  function switchScope(next: Scope) {
    setScope(next)
    guardar(SCOPE_KEY, next)
  }
  function switchView(mode: ViewMode) {
    setViewMode(mode)
    guardar(VIEW_KEY, mode)
  }

  const currentDetail = modal.kind === 'detail' ? (ordenes.find((o) => o.id === modal.ordenId) ?? null) : null

  const titulo =
    scope === 'almacen_revision'
      ? 'Solicitudes · Revisión de Almacén'
      : scope === 'almacen_recepciones'
        ? 'Solicitudes · Recepciones de Almacén'
        : soloSolicitud
          ? 'Solicitudes de Pedido'
          : scope === 'oc'
            ? 'Órdenes de Compra'
            : scope === 'compra_directa'
              ? 'Compra Directa'
              : scope === 'servicio'
                ? 'Servicios'
                : 'Solicitudes de Pedido'

  const hint =
    scope === 'almacen_revision'
      ? 'El almacén confirma qué tiene en existencia antes de que Compras emita cotizaciones.'
      : scope === 'almacen_recepciones'
        ? 'Órdenes aprobadas o pagadas pendientes de ingreso físico al almacén.'
        : soloSolicitud
          ? 'Crea tus solicitudes de pedido y sigue en qué fase van. Compras se encarga del resto.'
          : scope === 'oc'
            ? 'Seguimiento del ciclo de compras: emisión de OC, recepción y finalización del pedido.'
            : scope === 'compra_directa'
              ? 'Compras sin proveedor. En proceso → Finalizada: al finalizar, el material entra al inventario.'
              : isAdmin
                ? 'Todo el flujo en un solo lugar: solicitudes, revisión en almacén y aprobación antes de emitir OC.'
                : 'Crea solicitudes de pedido. Almacén revisa existencias y gerencia aprueba antes de emitir OC.'

  const enVistaAlmacen = scope === 'almacen_revision' || scope === 'almacen_recepciones'

  return (
    <div>
      <PageHeader
        title={titulo}
        description={hint}
        actions={
          enVistaAlmacen ? (
            soloSolicitud ? (
              <Button onClick={() => setModal({ kind: 'create' })}>+ Nueva solicitud</Button>
            ) : null
          ) : soloSolicitud ? (
            <Button onClick={() => setModal({ kind: 'create' })}>+ Nueva solicitud</Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Link to="/app/pedidos/historico" title="Todas las órdenes, en lista y con buscador, con su PDF y su WhatsApp">
                <Button variant="outline">📚 Ver histórico</Button>
              </Link>
              <Button variant="outline" onClick={() => setModal({ kind: 'reporte' })}>
                📄 Reporte
              </Button>
              <Button variant="ghost" onClick={() => setModal({ kind: 'cierre' })}>
                📆 Cierre diario
              </Button>
              {scope !== 'compra_directa' ? (
                <AccionesDePestana
                  scope={scope}
                  gestiona={permisos.gestiona}
                  fijasQueTocanCount={fijasQueTocan.length}
                  onComprasFijas={() => setComprasFijasOpen(true)}
                  onModal={setModal}
                />
              ) : null}
            </div>
          )
        }
      />

      {/* Aviso de Compras Fijas que tocan hoy o están vencidas */}
      {permisos.gestiona && fijasQueTocan.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-warning/30 bg-warning-soft p-3.5 text-sm text-ink">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-surface border border-hairline text-lg">
              🔁
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-ink">
                Hay {fijasQueTocan.length} compra{fijasQueTocan.length === 1 ? '' : 's'} fija{fijasQueTocan.length === 1 ? '' : 's'} programada{fijasQueTocan.length === 1 ? '' : 's'} para hoy o vencida{fijasQueTocan.length === 1 ? '' : 's'}
              </p>
              <p className="text-xs text-ink/75 truncate">
                {fijasQueTocan.map((f) => `${f.icono} ${f.nombre} (${textoEstadoFija(f, hoyVenezuela())})`).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="outline" onClick={() => setComprasFijasOpen(true)}>
              Revisar compras fijas
            </Button>
            {fijasQueTocan[0] && (
              <Button
                size="sm"
                onClick={() => {
                  const primera = fijasQueTocan[0]
                  if (primera.modo === 'compra_directa') {
                    void navigate('/app/compras/directa')
                  } else {
                    setModal({ kind: 'create', compraFija: primera })
                  }
                }}
              >
                Generar {fijasQueTocan[0].nombre}
              </Button>
            )}
          </div>
        </div>
      ) : null}

      {/* Unifica Solicitudes de Pedido + Revisión/Recepciones en Almacén + Compras */}
      {pestanasVisibles.length > 1 ? (
        <div role="tablist" aria-label="Tipo de vista" className="mb-4 flex flex-wrap gap-1.5">
          {pestanasVisibles.map((p) => (
            <button
              key={p.scope}
              type="button"
              role="tab"
              aria-selected={scope === p.scope}
              title={p.title}
              onClick={() => switchScope(p.scope)}
              className={cn(
                'rounded-[8px] px-3 py-1.5 text-sm font-medium transition-colors',
                scope === p.scope
                  ? 'bg-royal-600/12 text-royal-700 dark:text-royal-300'
                  : 'text-ink/60 hover:bg-ink/5',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      ) : null}

      {pedidos.error && !enVistaAlmacen ? (
        <Card className="border-danger mb-4 border">
          <strong>Error:</strong> {mensajeDe(pedidos.error, 'Error al cargar pedidos')}
        </Card>
      ) : null}

      {scope === 'almacen_revision' ? (
        <SolicitudesAlmacenPage embebido vistaInicial="pendientes" />
      ) : scope === 'almacen_recepciones' ? (
        <SolicitudesAlmacenPage embebido vistaInicial="recepciones" />
      ) : scope === 'compra_directa' ? (
        /* Decisión de la dueña: la compra directa sigue siendo la de La Cantera. */
        <Card className="max-w-xl">
          <p className="text-ink/75 text-sm">
            La compra directa de La Cantera sigue siendo la misma: se paga y se recibe sin pedir ni cotizar.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/app/compras/directa">
              <Button>🛒 Registrar una compra directa</Button>
            </Link>
            <Link to="/app/compras/directa/historial">
              <Button variant="outline">Historial de directas</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end gap-2">
            <Input
              label="Buscar"
              ocultarEtiqueta
              sinNormalizar
              type="search"
              placeholder="Buscar por código, proveedor, solicitante, ítem, estado, monto, fecha…"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="min-w-[16rem] flex-1"
            />
            <select
              className="rounded-control border-ink/20 bg-surface text-ink/85 h-10 max-w-[220px] border px-3 text-sm"
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value as EstadoOrden | '')}
              title="Filtra por estado en Kanban (deja solo esa columna) y en Lista"
              aria-label="Estado"
            >
              <option value="">Todos los estados</option>
              <option value="revision_almacen">En revisión de almacén</option>
              <option value="pendiente">Pendientes</option>
              <option value="aprobada">Aprobadas · en espera de cotización</option>
              <option value="asignada">Cotización elegida (repartidas en OC)</option>
              {!soloSolicitud ? (
                <>
                  <option value="oc_creada">OC creada</option>
                  <option value="cuenta_abierta">Crédito / cuentas abiertas</option>
                  <option value="confirmada_metodo">Confirmada (indicar método de pago)</option>
                  <option value="oc_aprobada">OC confirmada</option>
                  <option value="por_recibir">Pendiente por recepción</option>
                  <option value="pagada">Pagadas</option>
                  <option value="anulada">Anuladas</option>
                  <option value="desistida_proveedor">Proveedor desistió</option>
                </>
              ) : null}
              <option value="recibida">Recibidas</option>
              <option value="finalizada">Finalizadas</option>
              <option value="atendida_almacen">Atendidas por almacén</option>
              <option value="cancelada">Canceladas</option>
            </select>
            <select
              className="rounded-control border-ink/20 bg-surface text-ink/85 h-10 max-w-[240px] border px-3 text-sm"
              value={filterCreador}
              onChange={(e) => setFilterCreador(e.target.value)}
              aria-label="Realizada por"
              title="Ver solo las órdenes realizadas por un usuario"
            >
              <option value="">Realizada por: todos los usuarios</option>
              {creadores.map(([id, nombre]) => (
                <option key={id} value={id}>
                  {nombre}
                </option>
              ))}
            </select>
            <Segmento
              className="h-10"
              valor={viewMode}
              onCambio={(v) => switchView(v as ViewMode)}
              opciones={[
                { valor: 'kanban', etiqueta: '▦ Kanban', pista: 'Vista Kanban' },
                { valor: 'lista', etiqueta: '☰ Lista', pista: 'Vista Lista' },
              ]}
            />
          </div>

          {pedidos.isPending ? (
            <Vacio icono={<span className="text-3xl">◔</span>} titulo="Cargando órdenes..." />
          ) : viewMode === 'kanban' ? (
              <KanbanBoard
              ordenes={filteredOrdenes}
              cols={kanbanCols}
              hijasDe={hijasDe}
              // El Histórico es de Compras: quien solo pide ve todas las suyas.
              tope={permisos.compras ? TOPE_COLUMNA_OC : null}
              proveedor={nombreProveedor}
              noLeidos={noLeidos.data}
              tasas={tasasCot}
              onOpen={(id) => setModal({ kind: 'detail', ordenId: id })}
              onVerMas={(estado) => void navigate(`/app/pedidos/historico?estado=${estado}`)}
              onConfirmarRetiro={puedeConfirmarRetiro ? (o) => setModal({ kind: 'confirmar_retiro', orden: o }) : undefined}
              onVerWhatsappRetiro={abrirWhatsappRetiro}
            />
          ) : (
            <OrdenesTable
              ordenes={filteredOrdenes}
              hijasDe={hijasDe}
              puedeAprobarPedido={permisos.aprueba_op}
              proveedor={nombreProveedor}
              noLeidos={noLeidos.data}
              tasas={tasasCot}
              onView={(id, alAbrir) => setModal({ kind: 'detail', ordenId: id, alAbrir })}
              onApprove={(o) => setModal({ kind: 'approve', orden: o })}
            />
          )}
        </>
      )}

      {modal.kind === 'detail' && currentDetail ? (
        <OrdenDetailModal
          key={`${currentDetail.id}-${modal.kind === 'detail' ? (modal.alAbrir ?? '') : ''}`}
          orden={currentDetail}
          alAbrir={modal.kind === 'detail' ? modal.alAbrir : undefined}
          ordenes={ordenes}
          permisos={permisos}
          onAbrir={(id) => setModal({ kind: 'detail', ordenId: id })}
          onClose={() => setModal({ kind: 'none' })}
          onApprove={() => setModal({ kind: 'approve', orden: currentDetail })}
          onEditar={() => setModal({ kind: 'edit', orden: currentDetail })}
          onCancel={() => setModal({ kind: 'cancel', orden: currentDetail })}
        />
      ) : null}

      {/* Los servicios se editan con el formato de servicio (MGG), no con el de productos. */}
      {modal.kind === 'create-servicio' || (modal.kind === 'edit' && modal.orden.clase === 'servicio') ? (
        <NuevoServicioModal
          orden={modal.kind === 'edit' ? modal.orden : null}
          permisos={permisos}
          onClose={() => setModal(modal.kind === 'edit' ? { kind: 'detail', ordenId: modal.orden.id } : { kind: 'none' })}
          onCreated={() => setModal(modal.kind === 'edit' ? { kind: 'detail', ordenId: modal.orden.id } : { kind: 'none' })}
        />
      ) : null}

      {modal.kind === 'mercado' ? (
        <SolicitudMercadoModal onClose={() => setModal({ kind: 'none' })} onCreated={(id) => setModal({ kind: 'detail', ordenId: id })} />
      ) : null}

      {modal.kind === 'categorias' ? <CategoriasModal onClose={() => setModal({ kind: 'none' })} /> : null}

      {modal.kind === 'reporte' ? <ReporteComprasModal ordenes={ordenes} onClose={() => setModal({ kind: 'none' })} /> : null}
      {modal.kind === 'cierre' ? <CierreDiarioModal onClose={() => setModal({ kind: 'none' })} /> : null}

      {modal.kind === 'create' || (modal.kind === 'edit' && modal.orden.clase !== 'servicio') ? (
        <CrearOrdenModal
          orden={modal.kind === 'edit' ? modal.orden : null}
          compraFija={modal.kind === 'create' ? modal.compraFija : null}
          permisos={permisos}
          onClose={() => setModal(modal.kind === 'edit' ? { kind: 'detail', ordenId: modal.orden.id } : { kind: 'none' })}
          onCreated={(ordenId) => {
            void loadComprasFijas()
            setModal(ordenId ? { kind: 'detail', ordenId } : { kind: 'none' })
          }}
        />
      ) : null}

      {comprasFijasOpen ? (
        <ComprasFijasModal
          onClose={() => {
            setComprasFijasOpen(false)
            void loadComprasFijas()
          }}
          onGenerarSolicitud={(c) => {
            setComprasFijasOpen(false)
            setModal({ kind: 'create', compraFija: c })
          }}
          onGenerarDirecta={() => {
            setComprasFijasOpen(false)
            void navigate('/app/compras/directa')
          }}
        />
      ) : null}

      {modal.kind === 'approve' && permisos.aprueba_op ? (
        <ConfirmDialog
          title={modal.orden.clase === 'servicio' ? 'Aprobar Solicitud de Servicio' : 'Aprobar Solicitud de Pedido'}
          message={`Aprobar ${modal.orden.codigo} por ${money(modal.orden.total)}.`}
          confirmText="Aprobar"
          success
          busy={aprobar.isPending}
          onCancel={() => setModal({ kind: 'detail', ordenId: modal.orden.id })}
          onConfirm={async () => {
            try {
              await aprobar.mutateAsync(modal.orden.id)
              toast(`Solicitud aprobada: ${modal.orden.codigo}`, 'success')
              setModal({ kind: 'none' })
            } catch (e) {
              toast(mensajeDe(e, 'Error al aprobar'), 'error')
            }
          }}
        />
      ) : null}

      {modal.kind === 'cancel' ? (
        <MotivoModal
          title={`Cancelar ${modal.orden.codigo}`}
          intro="Cancelar la orden. Útil cuando el cliente solicita cancelar o la empresa desiste del proyecto."
          label="Motivo"
          confirmText="Cancelar orden"
          doubleConfirm={`¿Seguro que querés cancelar la orden ${modal.orden.codigo}? Esta acción no se puede deshacer.`}
          busy={cancelar.isPending}
          onClose={() => setModal({ kind: 'detail', ordenId: modal.orden.id })}
          onConfirm={async (motivo) => {
            try {
              await cancelar.mutateAsync({ id: modal.orden.id, motivo })
              toast(`Orden cancelada: ${modal.orden.codigo}`, 'warning')
              setModal({ kind: 'none' })
            } catch (e) {
              toast(mensajeDe(e, 'No se pudo cancelar la orden'), 'error')
            }
          }}
        />
      ) : null}

      {modal.kind === 'confirmar_retiro' ? (
        <ConfirmarRetiroModal
          orden={modal.orden}
          proveedorNombre={proveedorDe(modal.orden.proveedor_id)?.nombre ?? '—'}
          proveedorDireccion={proveedorDe(modal.orden.proveedor_id)?.direccion}
          empresaNombre={empresaNombre}
          onClose={() => setModal({ kind: 'none' })}
          onConfirmado={(textoWs) =>
            setModal({
              kind: 'whatsapp_retiro',
              titulo: `Avisar retiro por WhatsApp · OC ${modal.orden.oc_codigo ?? modal.orden.codigo}`,
              texto: textoWs,
            })
          }
        />
      ) : null}

      {modal.kind === 'whatsapp_retiro' ? (
        <ModalWhatsappCompra
          titulo={modal.titulo}
          texto={modal.texto}
          onCerrar={() => setModal({ kind: 'none' })}
        />
      ) : null}

      <AvisosFlotantes />
    </div>
  )
}

/** «📒 Categorías», «+ Nuevo servicio» / «🛒 Solicitud de Mercado» y «+ Nueva orden» (MGG `PedidosPage.tsx:664-700`). */
function AccionesDePestana({
  scope,
  gestiona,
  fijasQueTocanCount,
  onComprasFijas,
  onModal,
}: {
  scope: Scope
  gestiona: boolean
  fijasQueTocanCount: number
  onComprasFijas: () => void
  onModal: (m: ModalKind) => void
}) {
  return (
    <>
      {gestiona ? (
        <>
          <Button
            variant="outline"
            className="relative gap-1.5"
            title="Compras fijas y periódicas con plantilla recurrente"
            onClick={onComprasFijas}
          >
            <span>🔁 Compras fijas</span>
            {fijasQueTocanCount > 0 ? (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-tierra-600 px-1 text-[11px] font-bold text-white shadow-sm">
                {fijasQueTocanCount}
              </span>
            ) : null}
          </Button>
          <Button variant="ghost" title="Gestionar las unidades solicitantes" onClick={() => onModal({ kind: 'categorias' })}>
            📒 Categorías
          </Button>
        </>
      ) : null}
      {scope === 'servicio' ? (
        <Button onClick={() => onModal({ kind: 'create-servicio' })}>+ Nuevo servicio</Button>
      ) : (
        <>
          {scope === 'pedidos' ? (
            <Button
              variant="ghost"
              title="Solicitud de Mercado: víveres y art. de limpieza para la cocina (urgente)"
              onClick={() => onModal({ kind: 'mercado' })}
            >
              🛒 Solicitud de Mercado
            </Button>
          ) : null}
          <Button onClick={() => onModal({ kind: 'create' })}>+ Nueva orden</Button>
        </>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// Vista Lista (MGG `OrdenesTable`)
// ---------------------------------------------------------------------------

type NombreProveedor = (id: number | null | undefined) => string | null

/** MGG «↻ n»: cuántas veces cambió el proveedor de la orden. */
const cambiosDeProveedor = (o: Orden): number => (o.historial ?? []).filter((h) => h.evento === 'proveedor_cambiado').length

/** «🛒 Mercado»: la Solicitud de Mercado y sus OC hijas se reconocen a simple vista. */
function MarcaMercado({ className }: { className?: string }) {
  return (
    <span
      className={cn('bg-safety/15 text-ink/85 rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold', className)}
      title="Solicitud de Mercado: víveres y art. de limpieza para la cocina"
    >
      🛒 Mercado
    </span>
  )
}

/** «🧾 OC-…, OC-…»: las OC hijas de una SP repartida entre proveedores. */
function OcHijas({ hijas, className }: { hijas: Orden[]; className?: string }) {
  if (!hijas.length) return null
  return (
    <div className={cn('text-ink/55 text-[11px]', className)} title="Órdenes de compra en que se repartió la solicitud">
      🧾 {hijas.length === 1 ? 'OC' : `${hijas.length} OC`}: {hijas.map((h) => h.oc_codigo ?? h.codigo).join(' · ')}
    </div>
  )
}

function OrdenesTable({
  ordenes,
  hijasDe,
  puedeAprobarPedido,
  proveedor,
  noLeidos,
  tasas,
  onView,
  onApprove,
}: {
  ordenes: Orden[]
  hijasDe: Map<number, Orden[]>
  puedeAprobarPedido: boolean
  proveedor: NombreProveedor
  noLeidos: Map<number, number> | undefined
  tasas: MapaTasasCotizacion
  onView: (id: number, alAbrir?: 'pdf' | 'whatsapp') => void
  onApprove: (o: Orden) => void
}) {
  if (!ordenes.length) {
    return (
      <Card>
        <Vacio icono={<span className="text-3xl">✉</span>} titulo="Sin órdenes que coincidan." />
      </Card>
    )
  }
  return (
    <Card flush className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="text-ink/55 border-hairline border-b text-left text-xs">
          <tr>
            <th className="px-4 py-2.5 font-medium">Código</th>
            <th className="px-4 py-2.5 font-medium">Proveedor</th>
            <th className="px-4 py-2.5 font-medium">Solicitante</th>
            <th className="px-4 py-2.5 text-right font-medium">Ítems</th>
            <th className="px-4 py-2.5 text-right font-medium">Total</th>
            <th className="px-4 py-2.5 font-medium">Estado</th>
            <th className="px-4 py-2.5 font-medium">Fecha</th>
            <th className="px-4 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {ordenes.map((o) => {
            const sinLeer = noLeidos?.get(o.id) ?? 0
            const cambios = cambiosDeProveedor(o)
            return (
              <tr
                key={o.id}
                className="border-hairline hover:bg-ink/3 cursor-pointer border-b last:border-b-0"
                onClick={() => onView(o.id)}
                title="Ver detalle"
              >
                <td className="px-4 py-2.5 font-mono">
                  {o.oc_codigo ?? o.codigo}
                  {o.oc_codigo ? <div className="text-ink/45 text-[11px]">{o.codigo}</div> : null}
                  {esMercado(o) ? <MarcaMercado className="ml-1.5" /> : null}
                  {o.urgente ? (
                    <span className="bg-danger ml-1.5 rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white">
                      🚨 URGENTE
                    </span>
                  ) : null}
                  <OcHijas hijas={hijasDe.get(o.id) ?? []} className="font-sans" />
                  {sinLeer ? (
                    <Chip tone="royal" className="ml-1.5 font-sans" title={`${sinLeer} mensaje(s) sin leer`}>
                      💬 {sinLeer}
                    </Chip>
                  ) : null}
                </td>
                <td className="px-4 py-2.5">
                  {proveedor(o.proveedor_id) ?? '—'}
                  {cambios ? <div className="text-warning text-[11px]">↻ {cambios} cambio(s) de proveedor</div> : null}
                </td>
                <td className="px-4 py-2.5">{quienSolicita(o) ?? '—'}</td>
                <td className="px-4 py-2.5 text-right font-mono">{o.items.length}</td>
                <td className="px-4 py-2.5 text-right font-mono whitespace-nowrap tabular-nums">
                  {(() => {
                    const tr = resolverTasaOrden(o, null, tasas)
                    const totalNum = Number(o.total) || 0
                    return (
                      <>
                        <div>{o.modalidad_pago === 'usd' ? money(o.total) : tr.enDivisa(o.total)}</div>
                        {totalNum > 0 && tr.tasaBs > 0 ? (
                          <div className="text-royal-700 dark:text-royal-300 text-[11px] font-semibold">
                            {tr.enBs(totalNum)}
                            {tr.tipo !== 'USD_BCV' ? ` · ${tr.info.corta}` : ''}
                          </div>
                        ) : null}
                      </>
                    )
                  })()}
                </td>
                <td className="px-4 py-2.5">
                  <EstadoBadge estado={o.estado} />
                </td>
                <td className="text-ink/55 px-4 py-2.5 text-xs">{fechaHoraVE(o.creado_en)}</td>
                <td className="px-4 py-2.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                  <Button size="sm" variant="ghost" onClick={() => onView(o.id)}>
                    Ver
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title={o.oc_codigo ? 'PDF de la OC' : 'PDF de la Solicitud de Pedido'}
                    onClick={() => onView(o.id, 'pdf')}
                  >
                    📄 PDF
                  </Button>
                  <Button size="sm" variant="ghost" title="Mensaje de WhatsApp de esta etapa" onClick={() => onView(o.id, 'whatsapp')}>
                    💬 WhatsApp
                  </Button>
                  {puedeAprobarPedido && o.estado === 'pendiente' ? (
                    <Button size="sm" className="bg-success hover:bg-success ml-1 hover:brightness-95" onClick={() => onApprove(o)}>
                      Aprobar
                    </Button>
                  ) : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Kanban (MGG `KanbanBoard` / `KanbanCard`)
// ---------------------------------------------------------------------------

function KanbanBoard({
  ordenes,
  cols,
  hijasDe,
  tope,
  proveedor,
  noLeidos,
  tasas,
  onOpen,
  onVerMas,
  onConfirmarRetiro,
  onVerWhatsappRetiro,
}: {
  ordenes: Orden[]
  cols: { key: EstadoOrden; label: string }[]
  hijasDe: Map<number, Orden[]>
  /** 10 tarjetas por columna, con scroll; las demás, en el Histórico (la dueña, 10/11/2026). */
  tope: number | null
  proveedor: NombreProveedor
  noLeidos: Map<number, number> | undefined
  tasas: MapaTasasCotizacion
  onOpen: (id: number) => void
  onVerMas: (estado: EstadoOrden) => void
  onConfirmarRetiro?: (o: Orden) => void
  onVerWhatsappRetiro?: (o: Orden) => void
}) {
  const byState = useMemo(() => {
    const map = new Map<EstadoOrden, Orden[]>()
    cols.forEach((c) => map.set(c.key, []))
    ordenes.forEach((o) => {
      map.get(o.estado)?.push(o)
    })
    return map
  }, [ordenes, cols])

  return (
    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-3">
      {cols.map((col) => {
        const items = byState.get(col.key) ?? []
        const acento = ACENTO_COLUMNA[col.key]
        const limite = tope
        const visibles = limite ? items.slice(0, limite) : items
        const sobran = items.length - visibles.length
        return (
          <section
            key={col.key}
            className={cn(
              'bg-ink/3 flex w-72 shrink-0 flex-col rounded-[10px] border',
              acento ? 'border-hairline' : 'border-ink/10',
            )}
          >
            <header className="flex items-center justify-between gap-2 px-3 py-2.5">
              <span className="text-ink/70 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                <span className={cn('size-2 rounded-full', ACENTO[acento ?? 'neutral'])} aria-hidden="true" />
                {col.label}
              </span>
              <span className="bg-ink/8 text-ink/65 rounded-full px-2 py-0.5 text-xs font-medium">{items.length}</span>
            </header>
            <div className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto px-2 pb-2">
              {items.length === 0 ? (
                <div className="text-ink/40 border-ink/10 rounded-[8px] border border-dashed px-3 py-4 text-center text-xs">
                  Sin órdenes
                </div>
              ) : (
                visibles.map((o) => (
                  <KanbanCard
                    key={o.id}
                    orden={o}
                    hijas={hijasDe.get(o.id)}
                    proveedor={proveedor(o.proveedor_id)}
                    sinLeer={noLeidos?.get(o.id) ?? 0}
                    tasas={tasas}
                    onOpen={onOpen}
                    onConfirmarRetiro={onConfirmarRetiro}
                    onVerWhatsappRetiro={onVerWhatsappRetiro}
                  />
                ))
              )}
              {sobran > 0 ? (
                <button
                  type="button"
                  className="text-royal-700 dark:text-royal-300 px-2 py-1 text-left text-xs font-medium hover:underline"
                  onClick={() => onVerMas(col.key)}
                >
                  + {sobran} más · ver en el Histórico →
                </button>
              ) : null}
            </div>
          </section>
        )
      })}
    </div>
  )
}

const KanbanCard = memo(function KanbanCard({
  orden,
  hijas,
  proveedor,
  sinLeer,
  tasas,
  onOpen,
  onConfirmarRetiro,
  onVerWhatsappRetiro,
}: {
  orden: Orden
  hijas: Orden[] | undefined
  proveedor: string | null
  sinLeer: number
  tasas: MapaTasasCotizacion
  onOpen: (id: number) => void
  onConfirmarRetiro?: (o: Orden) => void
  onVerWhatsappRetiro?: (o: Orden) => void
}) {
  const tr = resolverTasaOrden(orden, null, tasas)
  const solicita = quienSolicita(orden)
  const cargo = quienCargo(orden)
  const n = orden.items.length
  const cambios = cambiosDeProveedor(orden)
  const bcv = Number(orden.oferta_precio_bcv) || 0
  const efe = Number(orden.oferta_precio_efectivo) || 0
  const iva = Number(orden.iva) || 0
  const des = desglosarOc(orden)
  const cuadra = !orden.oc_codigo || des.cuadra
  const ivaPct = iva && des.subtotal ? Math.round((iva / Math.max(0.01, des.subtotal - des.descuento - (orden.iva_incluido ? iva : 0))) * 100) : 0
  // El pago (fase 3): lo que MGG muestra en las columnas de Tesorería, aquí en la tarjeta.
  const rets = orden.retenciones ?? []
  const credito = esCredito(orden) && ['cuenta_abierta', 'por_recibir', 'recibida', 'pagada'].includes(orden.estado)
  const saldo = credito ? saldoCredito(orden) : 0
  const creditoSaldado = credito && Number(orden.abonado_total) > 0 && saldo <= 0.01
  const metodos = (orden.metodo_pago ?? []).map((m) => nombreMetodoPago(m.metodo, m.detalle)).join(' + ')
  const pago =
    credito && !creditoSaldado ? (
      <span className="text-warning">
        💳 Abonado {money(orden.abonado_total)} · Saldo {money(saldo)}
      </span>
    ) : orden.pagada_en && orden.pago_monto_usd != null ? (
      <span className="text-success">
        ✓ Pagada {money(orden.pago_monto_usd)}
        {orden.pago_referencia ? <span className="text-ink/50"> · ref. {orden.pago_referencia}</span> : null}
      </span>
    ) : orden.estado === 'oc_aprobada' || orden.estado === 'confirmada_metodo' ? (
      <span className="text-ink/65">
        {metodos ? <>💳 {metodos} · </> : null}
        {rets.length || Number(orden.descuento_pago) > 0 ? (
          <span title={`Retenciones −${money(totalRetenciones(rets))}`}>A pagar </span>
        ) : null}
        {rets.length || Number(orden.descuento_pago) > 0 || metodos ? (
          <strong className="font-mono">{money(montoAPagar(orden))}</strong>
        ) : null}
      </span>
    ) : null
  // La recepción y el cierre (fase 4).
  const prog = progresoRecepcion(orden)
  const listaParaFinalizar = puedeFinalizarse(orden)
  const recepcion =
    orden.estado === 'finalizada' ? (
      <span className="text-success">✓ Finalizada{orden.finalizada_en ? ` · ${fechaHoraVE(orden.finalizada_en)}` : ''}</span>
    ) : orden.recibida_en ? (
      <span className={listaParaFinalizar ? 'text-success' : 'text-ink/65'}>
        📦 Recibida {money(orden.recibido_total)}
        {orden.estado === 'recibida' && orden.condiciones_pago === 'contra_entrega' && !orden.metodo_pago?.length ? (
          <span className="text-warning"> · 💳 indicar método (pagar lo recibido)</span>
        ) : listaParaFinalizar ? (
          ' · lista para finalizar'
        ) : orden.estado === 'cuenta_abierta' ? (
          <span className="text-warning"> · pendiente por pagar</span>
        ) : null}
      </span>
    ) : prog.parcial ? (
      <span className="text-warning">
        📦 Recepción parcial · {prog.completos}/{prog.total} completos · {money(orden.recibido_total)}
      </span>
    ) : null
  /*
    01/12/2026: la SP repartida no lleva precio propio —lo llevan sus OC—, así
    que su tarjeta decía $0,00 aunque ya se hubiera elegido cotización. Si la
    solicitud no tiene total, se muestra la suma de sus OC vigentes (las
    anuladas, canceladas o desistidas no cuentan), con su Bs a la tasa de cada OC.
  */
  const hijasVigentes = (hijas ?? []).filter((h) => !['anulada', 'cancelada', 'desistida_proveedor'].includes(h.estado))
  const totalPropio = Number(orden.total) || 0
  const totalDeHijas = hijasVigentes.reduce((s, h) => s + (Number(h.total) || 0), 0)
  const usaHijas = totalPropio <= 0 && totalDeHijas > 0
  const bsDeHijas = usaHijas
    ? hijasVigentes.reduce((s, h) => {
        const t = resolverTasaOrden(h, null, tasas).tasaBs
        return s + (t > 0 ? (Number(h.total) || 0) * t : 0)
      }, 0)
    : 0
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(orden.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen(orden.id)
      }}
      className={cn(
        'bg-surface shadow-card hover:border-royal-600/40 cursor-pointer rounded-[8px] border p-3 text-sm transition-colors',
        orden.urgente ? 'border-danger ring-danger ring-1' : 'border-transparent',
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs font-semibold">
        {orden.oc_codigo ?? orden.codigo}
        {esMercado(orden) ? <MarcaMercado /> : null}
        {orden.urgente ? (
          <span className="bg-danger rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white">
            🚨 URGENTE
          </span>
        ) : null}
        {sinLeer ? (
          <Chip tone="royal" className="ml-auto font-sans" title={`${sinLeer} mensaje(s) sin leer`}>
            💬 {sinLeer}
          </Chip>
        ) : null}
      </div>
      {orden.oc_codigo ? <div className="text-ink/45 font-mono text-[11px]">{orden.codigo}</div> : null}
      {orden.estado === 'asignada' ? (
        <div className="text-info mt-0.5 text-[11px] font-medium">Repartida entre proveedores</div>
      ) : null}
      <OcHijas hijas={hijas ?? []} className="mt-0.5" />
      <div className="text-ink/90 mt-1 font-semibold">
        {proveedor
          ? proveedor
          : solicita || orden.unidad_solicitante
            ? `Solicita: ${solicita ?? orden.unidad_solicitante}`
            : 'Sin proveedor asignado'}
      </div>
      <div className="text-ink/60 mt-1 flex flex-wrap items-center gap-1.5 text-xs">
        <span>
          {n} ítem{n !== 1 ? 's' : ''}
        </span>
        {cambios ? (
          <Chip tone="warning" title="Cambios de proveedor">
            ↻ {cambios}
          </Chip>
        ) : null}
        {creditoSaldado ? (
          <Chip tone="success" title="Crédito pagado en su totalidad">
            ✓ Pagado · {orden.recibida_en ? 'finalizar' : 'a recepción'}
          </Chip>
        ) : null}
        {rets.length ? (
          <Chip tone="neutral" title={rets.map((r) => `${r.tipo} −${money(r.monto)}`).join(' · ')}>
            🧾 Contiene retención
          </Chip>
        ) : null}
        {orden.pagada_en && !esCredito(orden) ? <span className="text-ink/45">✓ Pagada</span> : null}
        {orden.revisada_almacen_en ? (
          <Chip tone="info" title={`Revisada por almacén · ${fechaHoraVE(orden.revisada_almacen_en)}`}>
            📦 Revisada por almacén
          </Chip>
        ) : null}
        {orden.oc_codigo && orden.clase !== 'servicio' && orden.modalidad_entrega ? (() => {
          const mod = MODALIDADES_ENTREGA.find((m) => m.key === orden.modalidad_entrega)
          const subMoto = mod?.key === 'delivery' ? etiquetaRetiroMotorizado(orden.historial) : undefined
          return mod ? (
            <Chip tone={mod.key === 'carga_pesada' ? 'warning' : 'neutral'} title={mod.ayuda}>
              {mod.icono} {mod.label}
              {subMoto ? ` · ${subMoto}` : ''}
            </Chip>
          ) : null
        })() : null}
        {esperaRetiro(orden) ? (
          <div className="w-full space-y-1">
            <Chip tone="warning" title="Confirmar retiro para liberar a Delivery / Carga pesada">
              📦 Confirmar retiro
            </Chip>
            {onConfirmarRetiro ? (
              <button
                type="button"
                className="bg-royal-600 hover:bg-royal-700 w-full rounded-[6px] px-2 py-1 text-xs font-semibold text-white shadow-xs transition-colors"
                title="Confirmar cómo se retira esta OC para enviarla a Delivery o Carga pesada"
                onClick={(e) => {
                  e.stopPropagation()
                  onConfirmarRetiro(orden)
                }}
              >
                ✓ Confirmar retiro…
              </button>
            ) : null}
          </div>
        ) : orden.retiro_confirmado_en && ['por_recibir', 'pagada'].includes(orden.estado) && !orden.recibida_en ? (
          <div className="w-full space-y-1">
            <Chip tone="success" title={`Retiro confirmado · ${fechaHoraVE(orden.retiro_confirmado_en)}`}>
              ✅ Retiro confirmado
            </Chip>
            {onVerWhatsappRetiro ? (
              <button
                type="button"
                className="border-hairline hover:bg-ink/5 text-ink/80 w-full rounded-[6px] border px-2 py-1 text-xs font-medium transition-colors"
                title="Abrir el mensaje de WhatsApp del retiro confirmado para copiar o compartir"
                onClick={(e) => {
                  e.stopPropagation()
                  onVerWhatsappRetiro(orden)
                }}
              >
                💬 Ver msj de WhatsApp
              </button>
            ) : null}
          </div>
        ) : null}
        {/* «¿Se pagará esta OC?» → No (09/11/2026): mientras siga por aprobar. */}
        {orden.estado === 'oc_creada' && orden.no_pago_motivo ? (
          <Chip
            tone={orden.no_pago_motivo === 'no_procede' ? 'danger' : 'warning'}
            title={`${textoNoPago(orden)} · ${orden.no_pago_por_nombre ?? '—'} · ${fechaHoraVE(orden.no_pago_en)}`}
          >
            {MOTIVO_NO_PAGO[orden.no_pago_motivo].icono} {MOTIVO_NO_PAGO[orden.no_pago_motivo].corto}
          </Chip>
        ) : null}
      </div>
      <div
        className="text-ink/60 mt-1 flex flex-wrap gap-x-1.5 text-[11px]"
        title={
          `${solicita ? `Solicita: ${solicita}` : 'Sin solicitante indicado'}` +
          `${orden.unidad_solicitante ? ` · Unidad: ${orden.unidad_solicitante}` : ''}` +
          `${cargo ? `\nCargada por: ${cargo}` : ''}` +
          `\nCreada: ${fechaHoraVE(orden.creado_en)}`
        }
      >
        <span>
          👤 {solicita ?? '—'}
          {orden.unidad_solicitante ? <span className="text-ink/45"> · {orden.unidad_solicitante}</span> : null}
        </span>
        {cargo ? <span className="text-ink/45">✎ {cargo}</span> : null}
        <span className="text-ink/45">· {fechaHoraVE(orden.creado_en)}</span>
      </div>
      {proveedor && orden.modalidad_pago ? (
        <div className="mt-1 text-[11px]">
          <Chip tone={orden.modalidad_pago === 'usd' ? 'success' : 'info'}>
            {infoModalidad(orden.modalidad_pago).icono}{' '}
            {orden.modalidad_pago === 'usd' ? infoModalidad('usd').label : `Pago en Bs (${tr.info.corta})`}
          </Chip>
          {tr.tipo !== 'USD_BCV' ? (
            <Chip tone={tr.tipo === 'EUR_BCV' ? 'warning' : 'neutral'} className="ml-1">
              {tr.info.icono} {tr.info.corta}
            </Chip>
          ) : null}
          {bcv > 0 && efe > 0 && efe < bcv ? (
            <div className="text-ink/55 mt-0.5">
              Cotiz. {tr.info.corta}: {tr.enDivisa(bcv)} → en $: {money(efe)} (-{tr.enDivisa(bcv - efe)})
            </div>
          ) : efe > 0 && orden.modalidad_pago === 'usd' ? (
            <div className="text-ink/55 mt-0.5">Opción en $: {money(efe)}</div>
          ) : null}
          {iva ? (
            <div className="text-ink/55">
              incl. IVA {ivaPct}% · {tr.enDivisa(iva)}
            </div>
          ) : null}
        </div>
      ) : null}
      {pago ? <div className="mt-1 text-[11px]">{pago}</div> : null}
      {recepcion ? <div className="mt-1 text-[11px]">{recepcion}</div> : null}
      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          {usaHijas ? (
            <>
              <div className="text-ink/50 text-[10px] font-medium tracking-wide uppercase">
                Cotizado en {hijasVigentes.length === 1 ? 'la OC' : `${hijasVigentes.length} OC`}
              </div>
              <div className="font-mono font-semibold">{money(totalDeHijas)}</div>
              {bsDeHijas > 0 ? (
                <div className="text-royal-700 dark:text-royal-300 font-mono text-[11px] font-semibold">
                  {moneyBs(bsDeHijas)}
                </div>
              ) : null}
            </>
          ) : (
            <>
              <div className={cn('font-mono font-semibold', !cuadra && 'text-warning')} title={cuadra ? undefined : 'El total no cuadra con sus partes'}>
                {cuadra ? '' : '⚠ '}
                {orden.modalidad_pago === 'usd' ? money(orden.total) : tr.enDivisa(orden.total)}
              </div>
              {Number(orden.total) > 0 && tr.tasaBs > 0 ? (
                <div className="text-royal-700 dark:text-royal-300 font-mono text-[11px] font-semibold">
                  {tr.enBs(orden.total)}
                </div>
              ) : null}
            </>
          )}
        </div>
        <span className="text-ink/45 text-xs" title={fechaHoraVE(orden.creado_en)}>
          {relTime(orden.creado_en)}
        </span>
      </div>
    </div>
  )
})
