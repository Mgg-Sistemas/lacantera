import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { conAvisoSiNoLlega } from '@/lib/cargarPagina'
import { ModalesEnVentana } from '@/shared/ui/Modal'

/*
  Cada pantalla se carga aparte, y con red de seguridad.

  `conAvisoSiNoLlega` cubre el caso de desplegar con la pestaña abierta: si el
  trozo de una pantalla ya no está, `lazy` se quedaría en blanco sin decir nada.
  En su lugar se explica y se deja el botón de actualizar, sin recargar sola.
*/
// `any` es el mismo que usa el tipo de `lazy` en React: la firma tiene que
// admitir componentes con props distintas, y estrecharlo rompe los que las
// llevan.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pagina<T extends ComponentType<any>>(importar: () => Promise<{ default: T }>) {
  return lazy(conAvisoSiNoLlega(importar))
}
import { salioAProposito } from '@/lib/auth'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router'
import { Landing } from '@/pages/Landing'
import { Login } from '@/pages/Login'
import { ModuloPendiente } from '@/pages/ModuloPendiente'
import { navigation } from '@/config/navigation'
import { SesionProvider, useSesion } from '@/lib/sesion'
import { useMiPerfil } from '@/lib/api/usuarios'
import { Logo } from '@/components/Logo'
import { AvisoVersion } from '@/components/AvisoVersion'
import { ToastHost } from '@/shared/ui/Toast'

/*
  Cada pantalla, en su propio archivo.

  Con todo junto, entrar al sistema costaba descargar 154 kB comprimidos antes
  de ver el formulario de acceso: la nómina entera, la tesorería, las compras y
  el inventario viajaban aunque solo se fuera a mirar el panel. En la oficina no
  se nota; en un teléfono en la cantera, con la señal que hay, sí.

  Ahora cada módulo se pide al entrar en él. La portada y el acceso siguen
  viniendo de entrada —son la primera pantalla y no pueden esperar a un segundo
  viaje—, y `ModuloPendiente` también, porque es un aviso de cuatro líneas y
  partirlo costaría más que traerlo.

  Los `.then(...)` están porque estas pantallas se exportan por su nombre y no
  por defecto: es el precio de no tener veinte archivos llamados `index`.
*/
// El armazón también. Quien está en la portada no ha entrado al sistema: no
// necesita el menú lateral, ni la barra superior, ni los iconos de los once
// módulos. Traérselos es cobrarle el sistema entero por mirar la puerta.
const AppLayout = pagina(() => import('@/layouts/AppLayout').then((m) => ({ default: m.AppLayout })))
const ExigePermiso = pagina(() =>
  import('@/layouts/ExigePermiso').then((m) => ({ default: m.ExigePermiso })),
)

const Dashboard = pagina(() => import('@/pages/Dashboard').then((m) => ({ default: m.Dashboard })))
/* Quien tiene la casilla del surtidor aterriza ahí; el resto, en el tablero. */
const Entrada = pagina(() => import('@/pages/Entrada').then((m) => ({ default: m.Entrada })))
const Alimentacion = pagina(() =>
  import('@/pages/alimentacion/Alimentacion').then((m) => ({ default: m.Alimentacion })),
)
/* La cocina del teléfono va en su propio trozo, por lo mismo que el surtidor. */
const Cocina = pagina(() =>
  import('@/pages/alimentacion/Cocina').then((m) => ({ default: m.Cocina })),
)
const MiCuenta = pagina(() => import('@/pages/MiCuenta').then((m) => ({ default: m.MiCuenta })))
const ExigeClaveNueva = pagina(() =>
  import('@/pages/MiCuenta').then((m) => ({ default: m.ExigeClaveNueva })),
)
const Tasas = pagina(() => import('@/pages/Tasas').then((m) => ({ default: m.Tasas })))
const Almacenes = pagina(() =>
  import('@/pages/inventario/Almacenes').then((m) => ({ default: m.Almacenes })),
)
const Duenos = pagina(() =>
  import('@/pages/inventario/Duenos').then((m) => ({ default: m.Duenos })),
)
const Articulos = pagina(() =>
  import('@/pages/inventario/Articulos').then((m) => ({ default: m.Articulos })),
)
const Traslados = pagina(() =>
  import('@/pages/salidas/Traslados').then((m) => ({ default: m.Traslados })),
)
const Salidas = pagina(() =>
  import('@/pages/salidas/Salidas').then((m) => ({ default: m.Salidas })),
)
const SolicitudesDeSalida = pagina(() =>
  import('@/pages/salidas/Solicitudes').then((m) => ({ default: m.Solicitudes })),
)
const Empresa = pagina(() => import('@/pages/config/Empresa').then((m) => ({ default: m.Empresa })))
const Documentos = pagina(() =>
  import('@/pages/config/Documentos').then((m) => ({ default: m.Documentos })),
)
const Usuarios = pagina(() => import('@/pages/config/Usuarios').then((m) => ({ default: m.Usuarios })))
const Auditoria = pagina(() =>
  import('@/pages/config/Auditoria').then((m) => ({ default: m.Auditoria })),
)
const EsquemaRespaldo = pagina(() =>
  import('@/pages/config/EsquemaRespaldo').then((m) => ({ default: m.EsquemaRespaldo })),
)
const Respaldo = pagina(() =>
  import('@/pages/config/Respaldo').then((m) => ({ default: m.Respaldo })),
)
/*
  08/11/2026 · `/app/inventario` es la pantalla de inventario de MGG (fase 2 de
  «Almacén e Inventario como MGG»). El Tablero de antes no se borra: su «Qué
  hacer» y «Primera vez» quedan plegados al final de la pantalla nueva.
*/
const InventarioPrincipal = pagina(() =>
  import('@/pages/inventario/InventarioPrincipal').then((m) => ({
    default: m.InventarioPrincipal,
  })),
)
const Combustible = pagina(() =>
  import('@/pages/combustible/Combustible').then((m) => ({ default: m.Combustible })),
)
/*
  La pantalla del surtidor va en su propio trozo a propósito: el teléfono que
  la abre es el que peor señal tiene, y no tiene por qué bajarse la pantalla de
  escritorio del combustible para surtir veinte litros.
*/
const Surtidor = pagina(() =>
  import('@/pages/combustible/Surtidor').then((m) => ({ default: m.Surtidor })),
)
const Asignaciones = pagina(() =>
  import('@/pages/asignaciones/Asignaciones').then((m) => ({ default: m.Asignaciones })),
)
const EntregarATrabajador = pagina(() =>
  import('@/pages/asignaciones/Entregar').then((m) => ({ default: m.Entregar })),
)
const VerificarCarnet = pagina(() =>
  import('@/pages/VerificarCarnet').then((m) => ({ default: m.VerificarCarnet })),
)
const CarnetsDelPersonal = pagina(() =>
  import('@/pages/nomina/Carnets').then((m) => ({ default: m.Carnets })),
)
const Incidencias = pagina(() =>
  import('@/pages/asignaciones/Incidencias').then((m) => ({ default: m.Incidencias })),
)
const Dotacion = pagina(() =>
  import('@/pages/asignaciones/Dotacion').then((m) => ({ default: m.Dotacion })),
)
const Talleres = pagina(() =>
  import('@/pages/inventario/Talleres').then((m) => ({ default: m.Talleres })),
)
const FichaCamion = pagina(() =>
  import('@/pages/maquinaria/FichaCamion').then((m) => ({ default: m.FichaCamion })),
)
const Mantenimientos = pagina(() =>
  import('@/pages/maquinaria/Mantenimientos').then((m) => ({ default: m.Mantenimientos })),
)
const FichaMaquina = pagina(() =>
  import('@/pages/maquinaria/FichaMaquina').then((m) => ({ default: m.FichaMaquina })),
)
const Maquinaria = pagina(() =>
  import('@/pages/maquinaria/Maquinaria').then((m) => ({ default: m.Maquinaria })),
)
const Movimientos = pagina(() =>
  import('@/pages/inventario/Movimientos').then((m) => ({ default: m.Movimientos })),
)
const AdministracionPage = pagina(() =>
  import('@/modules/administracion/AdministracionPage').then((m) => ({
    default: m.AdministracionPageApp,
  })),
)
/*
  EL ALMACÉN DEL TELÉFONO, EN SUS PROPIOS TROZOS, por lo mismo que la cocina
  y el surtidor: quien registra una entrada o entrega material en el patio no
  tiene por qué bajarse el tablero entero de Existencias.
*/
const Almacen = pagina(() =>
  import('@/pages/inventario/Almacen').then((m) => ({ default: m.Almacen })),
)
const AlmacenEntrada = pagina(() =>
  import('@/pages/inventario/AlmacenEntrada').then((m) => ({ default: m.AlmacenEntrada })),
)
const AlmacenSalida = pagina(() =>
  import('@/pages/inventario/AlmacenSalida').then((m) => ({ default: m.AlmacenSalida })),
)
const AlmacenPedirSalida = pagina(() =>
  import('@/pages/inventario/AlmacenPedirSalida').then((m) => ({ default: m.AlmacenPedirSalida })),
)
const AlmacenPrestamo = pagina(() =>
  import('@/pages/inventario/AlmacenPrestamo').then((m) => ({ default: m.AlmacenPrestamo })),
)
const AlmacenExistencias = pagina(() =>
  import('@/pages/inventario/AlmacenExistencias').then((m) => ({ default: m.AlmacenExistencias })),
)
const AlmacenMovimientos = pagina(() =>
  import('@/pages/inventario/AlmacenMovimientos').then((m) => ({ default: m.AlmacenMovimientos })),
)
const DescansosRrhh = pagina(() =>
  import('@/pages/nomina/RegistrosRrhh').then((m) => ({ default: m.DescansosRrhh })),
)
const AdministrativoRrhh = pagina(() =>
  import('@/pages/nomina/RegistrosRrhh').then((m) => ({ default: m.AdministrativoRrhh })),
)
const MinutasRrhh = pagina(() =>
  import('@/pages/nomina/RegistrosRrhh').then((m) => ({ default: m.MinutasRrhh })),
)
const AnticiposRrhh = pagina(() =>
  import('@/pages/nomina/OperacionesRrhh').then((m) => ({ default: m.AnticiposRrhh })),
)
const VacacionesRrhh = pagina(() =>
  import('@/pages/nomina/OperacionesRrhh').then((m) => ({ default: m.VacacionesRrhh })),
)
const TableroNomina = pagina(() =>
  import('@/pages/nomina/Tablero').then((m) => ({ default: m.TableroNomina })),
)
const Asistencia = pagina(() =>
  import('@/pages/nomina/Asistencia').then((m) => ({ default: m.Asistencia })),
)
const FichaArticulo = pagina(() =>
  import('@/pages/inventario/FichaArticulo').then((m) => ({ default: m.FichaArticulo })),
)
const CargaPorLote = pagina(() =>
  import('@/pages/inventario/CargaPorLote').then((m) => ({ default: m.CargaPorLote })),
)
const CargarPersonal = pagina(() =>
  import('@/pages/nomina/CargarPersonal').then((m) => ({ default: m.CargarPersonal })),
)
const CargarProveedores = pagina(() =>
  import('@/pages/compras/CargarProveedores').then((m) => ({ default: m.CargarProveedores })),
)
const TableroConfiguracion = pagina(() =>
  import('@/pages/config/Tablero').then((m) => ({ default: m.TableroConfiguracion })),
)
const Organigrama = pagina(() =>
  import('@/pages/organigrama/Organigrama').then((m) => ({ default: m.Organigrama })),
)
const FichaTrabajador = pagina(() =>
  import('@/pages/nomina/FichaTrabajador').then((m) => ({ default: m.FichaTrabajador })),
)
const FormularioTrabajador = pagina(() =>
  import('@/pages/nomina/FormularioTrabajador').then((m) => ({ default: m.FormularioTrabajador })),
)
const Parametros = pagina(() =>
  import('@/pages/nomina/Parametros').then((m) => ({ default: m.Parametros })),
)
const ConceptosDeNomina = pagina(() =>
  import('@/pages/nomina/Conceptos').then((m) => ({ default: m.Conceptos })),
)
const Personal = pagina(() => import('@/pages/nomina/Personal').then((m) => ({ default: m.Personal })))
const Procesos = pagina(() => import('@/pages/nomina/Procesos').then((m) => ({ default: m.Procesos })))
const Recibos = pagina(() => import('@/pages/nomina/Recibos').then((m) => ({ default: m.Recibos })))
const Tabulador = pagina(() =>
  import('@/pages/nomina/Tabulador').then((m) => ({ default: m.Tabulador })),
)
const TableroTesoreria = pagina(() =>
  import('@/pages/tesoreria/Tablero').then((m) => ({ default: m.TableroTesoreria })),
)
const Cuentas = pagina(() =>
  import('@/pages/tesoreria/Cuentas').then((m) => ({ default: m.Cuentas })),
)
const MovimientosTesoreria = pagina(() =>
  import('@/pages/tesoreria/Movimientos').then((m) => ({ default: m.MovimientosTesoreria })),
)
const ReportesTesoreria = pagina(() =>
  import('@/pages/tesoreria/Reportes').then((m) => ({ default: m.ReportesTesoreria })),
)
const Pagos = pagina(() => import('@/pages/tesoreria/Pagos').then((m) => ({ default: m.Pagos })))
const PorPagar = pagina(() =>
  import('@/pages/tesoreria/PorPagar').then((m) => ({ default: m.PorPagar })),
)
const HistorialDirectas = pagina(() =>
  import('@/pages/compras/HistorialDirectas').then((m) => ({ default: m.HistorialDirectas })),
)
const DetalleCompra = pagina(() =>
  import('@/pages/compras/DetalleCompra').then((m) => ({ default: m.DetalleCompra })),
)
const GastoPorUnidad = pagina(() =>
  import('@/pages/compras/GastoPorUnidad').then((m) => ({ default: m.GastoPorUnidad })),
)
const FichaProveedor = pagina(() =>
  import('@/pages/compras/FichaProveedor').then((m) => ({ default: m.FichaProveedor })),
)
const Proveedores = pagina(() =>
  import('@/pages/compras/Proveedores').then((m) => ({ default: m.Proveedores })),
)
const CompraDirecta = pagina(() =>
  import('@/pages/compras/CompraDirecta').then((m) => ({ default: m.CompraDirecta })),
)
const TableroVentas = pagina(() =>
  import('@/pages/ventas/TableroVentas').then((m) => ({ default: m.TableroVentas })),
)
const ClientesVenta = pagina(() =>
  import('@/pages/ventas/Clientes').then((m) => ({ default: m.Clientes })),
)
const PreciosVenta = pagina(() =>
  import('@/pages/ventas/Precios').then((m) => ({ default: m.Precios })),
)
const CotizacionesVenta = pagina(() =>
  import('@/pages/ventas/Cotizaciones').then((m) => ({ default: m.Cotizaciones })),
)
const RegistrosDePagos = pagina(() =>
  import('@/pages/ventas/RegistrosDePagos').then((m) => ({ default: m.RegistrosDePagos })),
)
const NotasDeEntrega = pagina(() =>
  import('@/pages/facturacion/NotasDeEntrega').then((m) => ({ default: m.NotasDeEntrega })),
)
const Facturacion = pagina(() =>
  import('@/pages/facturacion/Facturacion').then((m) => ({ default: m.Facturacion })),
)
const Retenciones = pagina(() =>
  import('@/modules/retenciones/RetencionesPage').then((m) => ({ default: m.RetencionesPage })),
)
const RetencionesMovil = pagina(() =>
  import('@/modules/retenciones/RetencionesMovilView').then((m) => ({ default: m.RetencionesMovilView })),
)
const PorCobrar = pagina(() =>
  import('@/pages/facturacion/PorCobrar').then((m) => ({ default: m.PorCobrar })),
)
const Inversion = pagina(() =>
  import('@/pages/facturacion/Inversion').then((m) => ({ default: m.Inversion })),
)
const TableroExplotacion = pagina(() =>
  import('@/pages/explotacion/Tablero').then((m) => ({ default: m.TableroExplotacion })),
)
const Frentes = pagina(() =>
  import('@/pages/explotacion/Frentes').then((m) => ({ default: m.Frentes })),
)
const Voladuras = pagina(() =>
  import('@/pages/explotacion/Voladuras').then((m) => ({ default: m.Voladuras })),
)
const ProduccionTurno = pagina(() =>
  import('@/pages/explotacion/Produccion').then((m) => ({ default: m.Produccion })),
)
const ViajesDeCamiones = pagina(() =>
  import('@/pages/explotacion/Viajes').then((m) => ({ default: m.Viajes })),
)
const SalidasDePlanta = pagina(() =>
  import('@/pages/explotacion/SalidasDePlanta').then((m) => ({ default: m.SalidasDePlanta })),
)
const PlantasYRutas = pagina(() =>
  import('@/pages/explotacion/Plantas').then((m) => ({ default: m.Plantas })),
)
// Control de despacho apagado el 12/11/2026 (ver su ruta, abajo).
// const ControlDespacho = pagina(() =>
//   import('@/pages/controlDespacho/ControlDespacho').then((m) => ({ default: m.ControlDespacho })),
// )
const ControlDeAsistencia = pagina(() =>
  import('@/pages/asistencia/ControlDeAsistencia').then((m) => ({ default: m.ControlDeAsistencia })),
)
const Gastos = pagina(() => import('@/pages/gastos/Gastos').then((m) => ({ default: m.Gastos })))
const CategoriasDeGasto = pagina(() =>
  import('@/pages/gastos/Categorias').then((m) => ({ default: m.Categorias })),
)
const PendientePorPagar = pagina(() =>
  import('@/pages/gastos/PendientePorPagar').then((m) => ({ default: m.PendientePorPagar })),
)
// Centro de costo apagado el 12/11/2026 (ver la ruta '/app/costos', abajo).
// const CentroDeCosto = pagina(() =>
//   import('@/pages/costos/CentroDeCosto').then((m) => ({ default: m.CentroDeCosto })),
// )
const TableroDespachos = pagina(() =>
  import('@/pages/despachos/Tablero').then((m) => ({ default: m.TableroDespachos })),
)
const Tickets = pagina(() =>
  import('@/pages/despachos/Tickets').then((m) => ({ default: m.Tickets })),
)
const Guias = pagina(() => import('@/pages/despachos/Guias').then((m) => ({ default: m.Guias })))
const FacturasProveedor = pagina(() =>
  import('@/pages/compras/FacturasProveedor').then((m) => ({ default: m.FacturasProveedor })),
)
const Prestaciones = pagina(() =>
  import('@/pages/nomina/Prestaciones').then((m) => ({ default: m.Prestaciones })),
)
const Recepciones = pagina(() =>
  import('@/pages/compras/Recepciones').then((m) => ({ default: m.Recepciones })),
)
const LibroCompras = pagina(() =>
  import('@/pages/compras/LibroCompras').then((m) => ({ default: m.LibroCompras })),
)
const LibroVentas = pagina(() =>
  import('@/pages/facturacion/LibroVentas').then((m) => ({ default: m.LibroVentas })),
)
const NotasCredito = pagina(() =>
  import('@/pages/facturacion/NotasCredito').then((m) => ({ default: m.NotasCredito })),
)
const NotasDebito = pagina(() =>
  import('@/pages/facturacion/NotasDebito').then((m) => ({ default: m.NotasDebito })),
)
/*
  PEDIDOS / COMPRAS COMO EN MGG (fase 1, 07/11/2026). La página principal, la
  revisión del almacén y su vista de teléfono.
*/
const PedidosPage = pagina(() =>
  import('@/pages/pedidos/PedidosPage').then((m) => ({ default: m.PedidosPage })),
)
const SolicitudesAlmacenPage = pagina(() =>
  import('@/pages/pedidos/SolicitudesAlmacenPage').then((m) => ({ default: m.SolicitudesAlmacenPage })),
)
const SolicitudesAlmacenMovil = pagina(() =>
  import('@/pages/pedidos/SolicitudesAlmacenMovil').then((m) => ({ default: m.SolicitudesAlmacenMovil })),
)

function RedirigirSolicitudesAlmacen() {
  const { search } = useLocation()
  const p = new URLSearchParams(search)
  const pestana = p.get('pestana')
  const historico = p.get('historico')
  const detalle = p.get('detalle')
  const siguiente = new URLSearchParams()
  if (historico) siguiente.set('historico', historico)
  if (detalle) siguiente.set('detalle', detalle)
  if (pestana === 'recepciones') {
    const qs = siguiente.toString()
    return <Navigate to={`/app/inventario/recepciones${qs ? `?${qs}` : ''}`} replace />
  }
  siguiente.set('scope', 'almacen_revision')
  return <Navigate to={`/app/pedidos?${siguiente.toString()}`} replace />
}
const DeliveryPage = pagina(() =>
  import('@/modules/delivery/DeliveryPage').then((m) => ({ default: m.DeliveryPage })),
)
const DeliveryMovilView = pagina(() =>
  import('@/modules/delivery/DeliveryMovilView').then((m) => ({ default: m.DeliveryMovilView })),
)
// Fase 5b: el Histórico de MGG (`/app/pedidos/historico`), con «Compras anteriores».
const HistoricoPedidos = pagina(() =>
  import('@/pages/pedidos/HistoricoPage').then((m) => ({ default: m.HistoricoPage })),
)
// El manual pesa medio megabyte de texto. Partido, solo lo descarga quien lo abre.
const Manual = pagina(() => import('@/pages/Manual').then((m) => ({ default: m.Manual })))

/**
 * Pantallas ya construidas, por ruta.
 *
 * Las rutas del menú siguen derivándose de `navigation` para que no exista una
 * entrada sin destino; lo que hace este mapa es decidir cuál de ellas ya tiene
 * pantalla real y cuál sigue mostrando el aviso de pendiente. Así el menú y las
 * rutas no se pueden desincronizar.
 */
const paginas: Record<string, ReactNode> = {
  '/app/explotacion': <TableroExplotacion />,
  '/app/explotacion/frentes': <Frentes />,
  '/app/explotacion/voladuras': <Voladuras />,
  '/app/explotacion/produccion': <ProduccionTurno />,
  '/app/explotacion/viajes': <ViajesDeCamiones />,
  '/app/explotacion/plantas': <PlantasYRutas />,
  '/app/explotacion/salidas': <SalidasDePlanta />,
  // CENTRO DE COSTO APAGADO (12/11/2026), hasta nuevo aviso: quien tenga la
  // dirección guardada cae en el Panel. Los datos siguen en la base; para
  // encenderlo, volver a `<CentroDeCosto />` y a su entrada del menú.
  '/app/costos': <Navigate to="/app" replace />,
  // Control de despacho está fuera del menú. Su ruta anterior lleva al Panel.
  '/app/control-despacho': <Navigate to="/app" replace />,
  '/app/asistencia': <ControlDeAsistencia />,
  '/app/gastos': <Gastos />,
  '/app/gastos/categorias': <CategoriasDeGasto />,
  '/app/gastos/por-pagar': <PendientePorPagar />,
  '/app/despachos': <TableroDespachos />,
  '/app/despachos/tickets': <Tickets />,
  '/app/despachos/guias': <Guias />,
  /*
    EL FLUJO DE COMPRAS ANTERIOR SE RETIRÓ DEL MENÚ (fase 5b, 07/11/2026).

    Su tablero, «Nuevo pedido» y la pantalla de teléfono ya no existen: todo se
    pide y se compra en «Pedidos / Compras». Quien tenga guardada la dirección
    vieja cae en la nueva; lo que se cargó antes se consulta, solo para leer,
    en Histórico › «Compras anteriores». Las tablas y los datos no se tocaron.
  */
  '/app/administracion': <AdministracionPage />,
  '/app/delivery': <DeliveryPage canal="delivery" />,
  '/app/delivery/telefono': <DeliveryMovilView canal="delivery" />,
  '/app/carga-pesada': <DeliveryPage canal="carga_pesada" />,
  '/app/carga-pesada/telefono': <DeliveryMovilView canal="carga_pesada" />,
  '/app/compras': <Navigate to="/app/pedidos" replace />,
  '/app/pedidos': <PedidosPage />,
  '/app/pedidos/historico': <HistoricoPedidos />,
  '/app/solicitudes-pedido': <RedirigirSolicitudesAlmacen />,
  '/app/inventario/recepciones': <SolicitudesAlmacenPage vistaInicial="recepciones" />,
  '/app/compras/proveedores': <Proveedores />,
  '/app/compras/proveedores/:id': <FichaProveedor />,
  // El centro de costos viejo de Compras se retiró el 14/09/2026. Quien tenga
  // la dirección guardada cae en el módulo que lo sustituye.
  '/app/compras/centro-de-costos': <Navigate to="/app" replace />,
  '/app/compras/gasto': <GastoPorUnidad />,
  '/app/compras/recepciones': <Recepciones />,
  '/app/compras/facturas': <FacturasProveedor />,
  /*
    EL LIBRO MAYOR VIVE EN TESORERÍA, Y LA RUTA ES EL PERMISO.

    No hace falta tocar el mapa de módulos: `moduloDeRuta` va por prefijo, así
    que mudar la dirección a `/app/tesoreria/` es lo que hace que la pantalla
    pida TESORERIA en vez de COMPRAS.

    Y eso tiene consecuencia medida, decidida por el usuario el 24/09/2026:
    **siete de las quince personas que hoy ven el libro de compras dejan de
    verlo**, y no lo gana nadie nuevo. Se eligió sabiéndolo — el libro es cuenta
    de tesorería, no de quien carga las facturas.
  */
  '/app/tesoreria/libro-mayor': <LibroCompras />,
  '/app/tesoreria/libro-mayor/ventas': <LibroVentas />,
  /*
    LA FACTURACIÓN ES SU PROPIO MÓDULO DESDE EL 15/09/2026.

    Sus cuatro pantallas vivían en Ventas y en Tesorería. Quien tenga guardada
    una dirección vieja cae en la nueva en vez de en la portada.
  */
  '/app/facturacion': <Facturacion />,
  '/app/facturacion/notas-credito': <NotasCredito />,
  '/app/facturacion/notas-debito': <NotasDebito />,
  '/app/facturacion/por-cobrar': <PorCobrar />,
  '/app/facturacion/inversion': <Inversion />,
  '/app/retenciones': <ModalesEnVentana><Retenciones /></ModalesEnVentana>,
  '/app/retenciones/telefono': <ModalesEnVentana><RetencionesMovil /></ModalesEnVentana>,
  '/app/compras/retenciones': <Navigate to="/app/retenciones" replace />,
  '/app/tesoreria/retenciones': <Navigate to="/app/retenciones" replace />,
  '/app/ventas/facturacion': <Navigate to="/app/facturacion" replace />,
  '/app/ventas/notas-credito': <Navigate to="/app/facturacion/notas-credito" replace />,
  // Los enlaces viejos siguen llevando a alguna parte. Al Libro Mayor desde
  // el 24/09/2026 — quien no tenga Tesorería se topará con el aviso de permiso,
  // que es más honesto que una dirección que ya no existe.
  '/app/ventas/libro': <Navigate to="/app/tesoreria/libro-mayor/ventas" replace />,
  '/app/compras/libro': <Navigate to="/app/tesoreria/libro-mayor" replace />,
  '/app/facturacion/libro-ventas': <Navigate to="/app/tesoreria/libro-mayor/ventas" replace />,
  '/app/tesoreria/por-cobrar': <Navigate to="/app/facturacion/por-cobrar" replace />,
  '/app/nomina/prestaciones': <Prestaciones />,
  '/app/maquinaria': <Maquinaria />,
  '/app/maquinaria/nueva': <FichaMaquina />,
  '/app/maquinaria/mantenimientos': <Mantenimientos />,
  '/app/inventario': <InventarioPrincipal />,
  // 09/11/2026: la pantalla vieja se retiró. Ver `AExistencias`.
  '/app/inventario/existencias': <AExistencias />,
  '/app/inventario/movimientos': <Movimientos />,
  '/app/inventario/talleres': <Talleres />,
  '/app/inventario/almacen': <Almacen />,
  '/app/inventario/almacen/entrada': <AlmacenEntrada />,
  '/app/inventario/almacen/salida': <AlmacenSalida />,
  '/app/inventario/almacen/salida/pedir': <AlmacenPedirSalida />,
  '/app/inventario/almacen/prestamo': <AlmacenPrestamo />,
  // 08/11/2026, fase 1b de «Almacén e Inventario como MGG»: «Por retornar» vive en
  // la página única del teléfono, con retorno parcial. `AlmacenRetorno` queda sin ruta.
  '/app/inventario/almacen/retornar': <Navigate to="/app/inventario/almacen?paso=retornos" replace />,
  '/app/inventario/almacen/existencias': <AlmacenExistencias />,
  '/app/inventario/almacen/movimientos': <AlmacenMovimientos />,
  '/app/combustible': <Combustible />,
  '/app/combustible/surtidor': <Surtidor />,
  '/app/alimentacion': <Alimentacion />,
  '/app/alimentacion/cocina': <Cocina />,
  '/app/asignaciones': <Asignaciones />,
  '/app/asignaciones/incidencias': <Incidencias />,
  '/app/asignaciones/dotacion': <Dotacion />,
  '/app/nomina/carnets': <CarnetsDelPersonal />,
  '/app/nomina': <TableroNomina />,
  '/app/nomina/anticipos': <AnticiposRrhh />,
  '/app/nomina/descansos': <DescansosRrhh />,
  '/app/nomina/administrativo': <AdministrativoRrhh />,
  '/app/nomina/minutas': <MinutasRrhh />,
  '/app/nomina/vacaciones': <VacacionesRrhh />,
  '/app/nomina/personal': <Personal />,
  '/app/nomina/tabulador': <Tabulador />,
  '/app/nomina/asistencia': <Asistencia />,
  '/app/nomina/procesos': <Procesos />,
  '/app/nomina/recibos': <Recibos />,
  '/app/nomina/parametros': <Parametros />,
  '/app/nomina/conceptos': <ConceptosDeNomina />,
  '/app/tesoreria': <TableroTesoreria />,
  '/app/tesoreria/cuentas': <Cuentas />,
  '/app/tesoreria/reportes': <ReportesTesoreria />,
  '/app/tesoreria/pagos': <Pagos />,
  '/app/tesoreria/por-pagar': <PorPagar />,
  '/app/tesoreria/movimientos': <MovimientosTesoreria />,
  '/app/ventas': <TableroVentas />,
  '/app/ventas/clientes': <ClientesVenta />,
  '/app/ventas/precios': <PreciosVenta />,
  '/app/ventas/cotizaciones': <CotizacionesVenta />,
  '/app/ventas/registros-de-pagos': <RegistrosDePagos />,
  /*
    La nota de despacho vive en Facturación desde el 16/09/2026: gasta
    numeración y deja a alguien debiendo. La dirección vieja sigue llevando
    allí, que hay quien la tiene en marcadores.
  */
  '/app/ventas/despachos': <Navigate to="/app/facturacion/notas-entrega" replace />,
  '/app/facturacion/notas-entrega': <NotasDeEntrega />,
  '/app/config': <TableroConfiguracion />,
  '/app/config/usuarios': <Usuarios />,
  '/app/inventario/articulos': <Articulos />,
  '/app/inventario/articulos/carga': <CargaPorLote />,
  '/app/nomina/personal/carga': <CargarPersonal />,
  '/app/compras/proveedores/carga': <CargarProveedores />,
  '/app/inventario/almacenes': <Almacenes />,
  '/app/inventario/duenos': <Duenos />,
  /*
    Salidas y traslados son su propio módulo desde el 16/09/2026. La dirección
    vieja sigue viva y lleva a la nueva: hay quien la tiene en marcadores, y una
    página en blanco se lee como «se rompió», no como «se mudó».
  */
  '/app/inventario/transferencias': <Navigate to="/app/salidas/traslados" replace />,
  '/app/salidas': <Salidas />,
  '/app/salidas/solicitudes': <SolicitudesDeSalida />,
  '/app/salidas/traslados': <Traslados />,
  '/app/config/empresa': <Empresa />,
  '/app/config/documentos': <Documentos />,
  '/app/config/auditoria': <Auditoria />,
  '/app/config/respaldo': <Respaldo />,
  '/app/config/esquema': <EsquemaRespaldo />,
  '/app/tasas': <Tasas />,
  '/app/manual': <Manual />,
}

/*
  LAS RUTAS SALEN DE LAS PANTALLAS QUE EXISTEN, NO DEL MENÚ

  Antes se generaban recorriendo `navigation`. Parecía elegante —una sola
  lista— y era una trampa: el menú dice qué se OFRECE y el mapa de páginas dice
  qué EXISTE, y son dos cosas distintas.

  Se cobró la pieza el 21/08/2026. Al reducir Inventario de ocho entradas a
  cuatro, Catálogo, Movimientos y Talleres dejaron de estar en el menú y con
  ello dejaron de tener ruta: React Router caía en el comodín y mandaba a la
  portada. Desde la pantalla se leía como que el sistema te expulsaba, que es
  justo lo que Christopher reportó.

  Ahora manda `paginas`. Una pantalla existe si está ahí, la ofrezca el menú o
  no — que es la misma regla que ya rige para los módulos escondidos, cuyas
  direcciones siguen abiertas a propósito.

  `ModuloPendiente` se queda para las entradas de menú que todavía no tienen
  pantalla: son las que aparecen en `navigation` y no en `paginas`.
*/
const rutasDelMenu = navigation.flatMap((seccion) =>
  seccion.items.flatMap((item) => {
    if (item.children) {
      return item.children.map((hijo) => ({
        path: hijo.to,
        label: hijo.label,
        seccion: item.label,
      }))
    }
    if (item.to && item.to !== '/app') {
      return [{ path: item.to, label: item.label, seccion: seccion.label ?? '' }]
    }
    return []
  }),
)

const rutasDeModulos = [
  ...rutasDelMenu,
  // Las que existen sin figurar en el menú: se llega a ellas por un botón,
  // por una pestaña, o escribiendo la dirección.
  ...Object.keys(paginas)
    .filter((ruta) => ruta !== '/app' && !rutasDelMenu.some((r) => r.path === ruta))
    .map((ruta) => ({ path: ruta, label: ruta, seccion: '' })),
]

/**
 * Pantalla de espera mientras se resuelve la sesión guardada.
 *
 * Sin ella, quien ya tiene sesión ve el login parpadear antes de entrar: en el
 * primer fotograma la sesión todavía no se ha leído del almacenamiento y el
 * guardián la interpreta como ausente.
 */
function Cargando() {
  return (
    <div className="bg-canvas flex min-h-svh items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <span className="sr-only">Cargando…</span>
        <div className="bg-ink/10 h-1 w-32 overflow-hidden rounded-full">
          <div className="bg-royal-600 h-full w-1/3 animate-pulse rounded-full" />
        </div>
      </div>
    </div>
  )
}

/**
 * Exige sesión. Sin ella, devuelve al formulario de acceso.
 *
 * Va a `/entrar` y no a la portada a propósito: quien llega aquí es alguien a
 * quien se le venció la sesión trabajando, y devolverlo a la portada le
 * añadiría un clic para volver a donde estaba.
 */
/** La ficha vieja de un vehículo lleva a la de su camión, con el mismo número. */
function AFichaDeCamion() {
  const { id } = useParams()
  return <Navigate to={`/app/maquinaria/camiones/${id ?? ''}`} replace />
}

/*
  09/11/2026 · LA PANTALLA VIEJA DE «EXISTENCIAS» SE RETIRÓ.

  La dueña: «esto mantiene el formato viejo, cambialo». Sus botones (entrada,
  salida, traslado, taller, conteo y acta) viven ahora en la pantalla de
  inventario de MGG y en el detalle de cada almacén. La dirección sigue viva
  para no romper marcadores ni enlaces guardados:
  - con un almacén (`?almacen=ID`) lleva al detalle nuevo de ese almacén;
  - con una acción (`?accion=entrada|contar&articulo=…`) o sin almacén, a la
    pantalla de inventario, que lee los mismos parámetros.
*/
function AExistencias() {
  const [parametros] = useSearchParams()
  const almacen = parametros.get('almacen')
  if (almacen && !parametros.get('accion')) {
    return <Navigate to={`/app/inventario/almacenes?almacen=${encodeURIComponent(almacen)}`} replace />
  }
  const resto = parametros.toString()
  return <Navigate to={`/app/inventario${resto ? `?${resto}` : ''}`} replace />
}

/** «Corregir» un pedido del flujo anterior ya no existe: se ve su ficha, solo para leer. */
function ALaCompraAnterior() {
  const { id } = useParams()
  return <Navigate to={`/app/compras/${id ?? ''}`} replace />
}

function RutaProtegida({ children }: { children: ReactNode }) {
  const { session, cargando } = useSesion()
  const lugar = useLocation()

  if (cargando) return <Cargando />

  /*
    SE VA AL ACCESO DICIENDO POR QUE, Y GUARDANDO DONDE ESTABA

    Antes se saltaba a `/entrar` sin mas. Quien estaba trabajando veia
    aparecer el formulario de acceso de la nada, sin una linea que explicara
    que habia pasado, y al volver a entrar aterrizaba en el panel en vez de en
    la pantalla que tenia abierta. Lo reporto un usuario tal cual: «me cerro la
    sesion porque si», y la captura que mando era el login en blanco.

    La sesion se pierde por cosas que no son culpa de nadie —el token se
    refresca cada hora y un corte de red en ese momento basta, o se entro con
    la huella desde otro equipo y la cadena de tokens se rompio—. Que ocurra es
    inevitable; que ocurra en silencio, no.
  */
  if (!session) {
    // Quien pulsó «Salir» no recibe explicación ni vuelve a donde estaba: se
    // fue porque quiso. Sin esto, salir se contestaba con una alarma.
    if (salioAProposito()) return <Navigate to="/entrar" replace state={{ salio: true }} />

    return (
      <Navigate
        to="/entrar"
        replace
        state={{ expiro: true, volverA: lugar.pathname + lugar.search }}
      />
    )
  }

  return children
}

/**
 * La clave prestada no pasa de aquí.
 *
 * Mientras la clave sea la que asignó la administración, la sesión existe pero
 * no identifica a nadie: la saben dos personas. Se deja entrar y se corta
 * antes de cualquier pantalla, porque lo que hay del otro lado se firma.
 */
function ExigeClavePropia({ children }: { children: ReactNode }) {
  const { data: yo, isPending } = useMiPerfil()

  if (isPending) return <Cargando />
  // Esta pantalla se muestra fuera del armazón, así que trae su propia espera:
  // la de `AppLayout` cuelga del `Outlet`, y aquí todavía no hemos llegado.
  if (yo?.debe_cambiar_clave) {
    return (
      <Suspense fallback={<Cargando />}>
        <ExigeClaveNueva nombre={yo.nombre} />
      </Suspense>
    )
  }
  return children
}

/** Evita que quien ya entró vuelva a ver el formulario de acceso. */
function RutaPublica({ children }: { children: ReactNode }) {
  const { session, cargando } = useSesion()
  const lugar = useLocation()

  if (cargando) return <Cargando />

  // Al volver a entrar se vuelve a donde estaba, no al panel.
  if (session) {
    const volverA = (lugar.state as { volverA?: string } | null)?.volverA
    return <Navigate to={volverA && volverA.startsWith('/app') ? volverA : '/app'} replace />
  }

  return children
}

export default function App() {
  return (
    <SesionProvider>
      {/* Fuera del enrutador: da igual en qué pantalla esté quien lo lea. */}
      <AvisoVersion />
      <ToastHost />

      <BrowserRouter useTransitions={false}>
        <Routes>
          {/* La portada es la única pantalla sin guardián: se ve con sesión y
              sin ella. Es la puerta de la calle, no una pantalla del sistema. */}
          <Route path="/" element={<Landing />} />

          {/*
            VERIFICAR UN CARNET. LA SEGUNDA PANTALLA SIN GUARDIÁN.

            La abre el QR impreso en el reverso de un carnet, y quien la abre es
            un vigilante en un portón o un fiscal en la carretera: nadie con
            cuenta en el sistema.

            No lleva `RutaPublica`, y eso NO es un olvido. `RutaPublica` echa a
            quien SÍ tiene sesión —está para que el login no se le aparezca a
            alguien que ya entró— y aquí dejaría a un supervisor de la empresa
            sin poder escanear un carnet: le rebotaría a `/app` al instante.

            Van dos rutas: con código, que es la que trae el QR, y sin él, para
            teclearlo a mano cuando el plástico está rayado y no lee.
          */}
          <Route path="/v" element={<VerificarCarnet />} />
          <Route path="/v/:codigo" element={<VerificarCarnet />} />

          <Route
            path="/entrar"
            element={
              <RutaPublica>
                <Login />
              </RutaPublica>
            }
          />

          <Route
            path="/app"
            element={
              <RutaProtegida>
                <ExigeClavePropia>
                  {/* El armazón llega en su propio archivo. Esta espera es la
                      de traerlo; la de cada pantalla vive dentro de él, para
                      que el menú no parpadee al cambiar de módulo. */}
                  <Suspense fallback={<Cargando />}>
                    <AppLayout />
                  </Suspense>
                </ExigeClavePropia>
              </RutaProtegida>
            }
          >
            {/* Capa sin ruta propia: cuelga de ella todo lo que hay dentro del
                sistema, para que el permiso del módulo se compruebe en un solo
                sitio y no una vez por pantalla. */}
            {/*
              LOS CAMIONES SE MUDARON A MAQUINARIA (16/09/2026), y la dirección
              vieja tiene que seguir llevando a algún sitio: está en marcadores,
              en mensajes y en el historial del navegador.

              Van FUERA de la reja y no en el mapa de pantallas. Despachos quedó
              sin ninguna pantalla que se ofrezca, así que la reja pintaría el
              cartel de obra antes de llegar a redirigir. La pantalla de destino
              ya comprueba su propio permiso.
            */}
            <Route path="despachos/vehiculos" element={<Navigate to="/app/maquinaria#camiones" replace />} />
            <Route path="despachos/vehiculos/:id" element={<AFichaDeCamion />} />

            <Route element={<ExigePermiso />}>
              <Route index element={<Entrada tablero={<Dashboard />} />} />

              {/* La cuenta de cada quien no pertenece a ningún módulo: se
                  alcanza siempre, aunque le hayan cerrado todo lo demás. */}
              <Route path="cuenta" element={<MiCuenta />} />

              {/* Pantallas que no están en el menú porque se llega a ellas desde
                  el tablero, no desde la navegación. */}
              {/* El flujo anterior se retiró (fase 5b): sus direcciones llevan
                  al nuevo o al Histórico. «compras/nuevo» está abierta a todos
                  (`RUTAS_PROPIAS`), así que la redirección también. */}
              <Route path="compras/nuevo" element={<Navigate to="/app/pedidos" replace />} />
              <Route path="compras/directa" element={<CompraDirecta />} />
              <Route path="compras/:id/editar" element={<ALaCompraAnterior />} />
              {/* Antes que `compras/:id`, que si no atraparía «directa» como si
                  fuera el número de una orden. */}
              <Route path="compras/directa/historial" element={<HistorialDirectas />} />
              <Route
                path="compras/historico"
                element={<Navigate to="/app/pedidos/historico?pestana=anteriores" replace />}
              />
              <Route path="compras/telefono" element={<Navigate to="/app/pedidos" replace />} />
              <Route path="compras/:id" element={<DetalleCompra />} />
              {/* La revisión del almacén en el teléfono (MGG «solicitudes»). */}
              <Route path="solicitudes-pedido/telefono" element={<SolicitudesAlmacenMovil />} />
              {/* `nuevo` antes que `:id` para leerlo de un vistazo, aunque el
                  enrutador ya prefiere lo estático sobre lo dinámico. */}
              <Route path="organigrama" element={<Organigrama />} />
              {/* La ficha de una maquina. `nueva` no esta aqui sino en el mapa
                  de pantallas de arriba, que es donde viven las rutas fijas. */}
              <Route path="maquinaria/:id" element={<FichaMaquina />} />
              {/* La ficha de un camión. Vivía en Despachos hasta el 16/09/2026. */}
              <Route path="maquinaria/camiones/:id" element={<FichaCamion />} />
              <Route path="inventario/articulos/:id" element={<FichaArticulo />} />
              <Route path="nomina/personal/nuevo" element={<FormularioTrabajador />} />
              <Route path="nomina/personal/:id/editar" element={<FormularioTrabajador />} />
              <Route path="nomina/personal/:id" element={<FichaTrabajador />} />

              {/* Es una acción, no una entrada del menú, así que no sale de
                  `navigation` y se declara aquí como las de personal. */}
              <Route path="asignaciones/entregar" element={<EntregarATrabajador />} />

              {rutasDeModulos.map((ruta) => (
                <Route
                  key={ruta.path}
                  // Las rutas del menú son absolutas; aquí se necesitan relativas al padre.
                  path={ruta.path.replace('/app/', '')}
                  element={
                    paginas[ruta.path] ?? (
                      <ModuloPendiente title={ruta.label} seccion={ruta.seccion} />
                    )
                  }
                />
              ))}
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SesionProvider>
  )
}
