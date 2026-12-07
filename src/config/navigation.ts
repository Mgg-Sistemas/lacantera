import {
  ScanLine,
  // BookUser, (era el icono de Contactos, apagado el 12/11/2026)
  Banknote,
  Fuel,
  HandHelping,
  Wrench,
  BookOpen,
  Boxes,
  Briefcase,
  ClipboardList,
  Gauge,
  Landmark,
  Network,
  PackageMinus,
  Pickaxe,
  Receipt,
  FileSpreadsheet,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavChild {
  label: string
  to: string
  /**
   * Esta pantalla concreta no se ofrece todavía, aunque su módulo sí.
   *
   * Hizo falta al entrar Tesorería: el módulo va al riel entero menos «Cuentas
   * por cobrar», que es de ventas y ventas no está en el MVP. Antes el marbete
   * era del módulo completo, y ocultar una sola pantalla obligaba a sacarla del
   * menú a mano — que es como se pierde la cuenta de lo que está oculto y por
   * qué.
   */
  fueraDelMvp?: boolean
  /**
   * Solo para el rol ADMIN, por encima de los permisos por módulo.
   *
   * Los módulos se reparten: a alguien de tesorería se le puede dar Nómina en
   * lectura. La auditoría no se reparte — es el registro de lo que ha hecho
   * todo el mundo, incluida la propia administración, y quien lo lee ve de una
   * sentada los sueldos, las cédulas y las cuentas bancarias que pasaron por el
   * sistema. Eso no es un permiso más, es una llave aparte.
   */
  soloAdmin?: boolean
}

/** Rutas cerradas a quien no sea ADMIN, pase lo que pase con los módulos. */
export const RUTAS_SOLO_ADMIN = ['/app/config/auditoria']

export function esRutaSoloAdmin(ruta: string): boolean {
  return RUTAS_SOLO_ADMIN.some((prefijo) => ruta.startsWith(prefijo))
}

export interface NavItem {
  label: string
  icon: LucideIcon
  /** Destino directo. Excluyente con `children`. */
  to?: string
  /**
   * Un enlace directo que se pinta activo en toda una rama, no solo en su
   * dirección. 08/11/2026, fase 7: «Salidas y traslados» quedó en una sola
   * entrada que lleva a las solicitudes, y tiene que seguir encendida en el
   * historial y en los traslados, que se abren desde su cabecera.
   */
  activoBajo?: string
  children?: NavChild[]
  /** Contador de pendientes. Se resolverá contra datos reales. */
  badge?: number
  /**
   * Fuera del MVP: la rama entera no sale en el menú, ni en la lupa.
   *
   * Esconder, no cerrar: la ruta sigue abierta y quien escriba la dirección
   * entra. Es deliberado y lo pidió Christopher así — el equipo sigue
   * desarrollando estos módulos y cerrarlos lo dejaría sin poder verlos. La
   * diferencia con `RUTAS_SOLO_ADMIN`, que sí cierra, es justo esa.
   *
   * Y se esconde para todo el mundo, ADMIN incluido: el MVP se enseña desde
   * una cuenta con todos los permisos, y si al administrador le siguiera
   * saliendo el menú entero, esconderlo no habría servido de nada. La
   * dirección escrita a mano es la puerta de servicio del equipo.
   */
  fueraDelMvp?: boolean
  /**
   * Se ve siempre, sin comprobar permisos.
   *
   * Para lo que no es un módulo del negocio sino ayuda del propio sistema. El
   * manual es el caso: quien más lo necesita es quien acaba de entrar y todavía
   * no tiene ningún permiso asignado, y esconderle justo las instrucciones es
   * dejarlo sin la única pantalla que le explica a quién pedírselos.
   */
  siempre?: boolean
}

/**
 * Qué módulo gobierna cada rama del menú.
 *
 * Se resuelve por prefijo y de arriba abajo, así que lo más específico va
 * primero: "Usuarios y roles" cuelga de Configuración en el menú, pero es su
 * propio módulo — quien mantiene el catálogo de artículos no tiene por qué
 * poder crear cuentas.
 *
 * Espeja el catálogo public.modulos. Si aquí aparece una rama nueva, allá hace
 * falta la fila; si no, no habría forma de darle o quitarle permiso y quedaría
 * abierta a todo el mundo.
 */
const MODULO_POR_PREFIJO: [string, string][] = [
  // Antes que `/app/config`, que atraparía esta ruta: gana el primero que
  // coincide. El respaldo cuelga de Configuración en el menú pero es su propio
  // módulo, como Usuarios: quien mantiene el catálogo de artículos no tiene por
  // qué poder llevarse la base entera.
  /*
    Los pagos de una compra son de COMPRAS, no de TESORERIA.

    Van antes que `/app/tesoreria`, que si no las atraparía. Al pasar la cola
    de pagos a Compras había que mover también su permiso: si no, quien lleva
    compras vería la entrada en su menú y se toparía con «Tesorería no está a
    tu alcance».

    Y coincide con lo que ya pedía la base: `registrar_pago_compra` exige
    COMPRAS en escritura, no tesorería. El mapa iba por detrás de la función.
  */
  ['/app/tesoreria/pagos', 'COMPRAS'],
  ['/app/tesoreria/por-pagar', 'COMPRAS'],
  /*
    AQUÍ ESTABA EL LIBRO DE TESORERÍA ATADO A COMPRAS, y se quita el 24/09/2026.

    La línea existía porque la entrada colgaba del menú de Compras, y esa
    entrada se puso al mover allí la cola de pagos: se dijo que el historial de
    lo pagado venía con ellos. Pero la pantalla no es el historial de una
    compra: es «todo el dinero que entró y salió», el libro entero de la
    empresa, con sus ingresos y sus traslados entre cuentas.

    Lo vio el usuario de un vistazo —«en compras hay un libro de tesorería, no
    tiene sentido alguno que eso esté ahí»— y al medirlo resultó peor que un
    problema de menú: COMPRAS lo tienen los QUINCE usuarios, incluidos ALMACEN,
    CONSULTA y SOLICITANTE. Un jefe de cuadrilla que solo puede pedir material
    tenía delante todo el movimiento de dinero de la empresa.

    Es el mismo fallo que el panel ya había corregido para sus tarjetas —«poder
    pedir algo no es llevar las compras»— y que a esta pantalla no le llegó.

    Al quitar la línea cae por prefijo en TESORERIA, que es de donde es. Y para
    que quien registra los pagos no se quede sin el libro, el rol COMPRAS gana
    Tesorería en lectura; eso va en la matriz de la base, no aquí.
  */
  // El centro de costo es su propio módulo: acepta viajes, cierra cajas y
  // enseña dinero, y nada de eso es tarea de quien compra.
  ['/app/costos', 'COSTOS'],
  // La planilla de lo despachado. Módulo propio, aparte de DESPACHOS (romana y
  // guías): quien lleva esta planilla no tiene por qué ver el pesaje.
  ['/app/control-despacho', 'CONTROL_DESPACHO'],
  ['/app/asistencia', 'ASISTENCIA'],
  ['/app/contactos', 'CONTACTOS'],
  ['/app/config/respaldo', 'RESPALDO'],
  ['/app/config/usuarios', 'USUARIOS'],
  ['/app/explotacion', 'EXPLOTACION'],
  ['/app/maquinaria', 'MAQUINARIA'],
  ['/app/combustible', 'COMBUSTIBLE'],
  ['/app/alimentacion', 'ALIMENTACION'],
  ['/app/asignaciones', 'ASIGNACIONES'],
  /*
    Salidas y traslados son su propio módulo desde el 16/09/2026: lo que sale
    del almacén y lo que se mueve entre almacenes se mira junto, y quien lo
    mira no tiene por qué poder tocar el catálogo ni los conteos.
  */
  ['/app/salidas', 'SALIDAS'],
  ['/app/inventario', 'INVENTARIO'],
  // La revisión de las solicitudes de pedido es del almacén (MGG:
  // `RequireModule module="inventario"`).
  ['/app/solicitudes-pedido', 'INVENTARIO'],
  ['/app/despachos', 'DESPACHOS'],
  ['/app/administracion', 'COMPRAS'],
  ['/app/compras', 'COMPRAS'],
  ['/app/retenciones', 'RETENCIONES'],
  // Abierta a todos por `RUTAS_PROPIAS`; el módulo decide solo quién la ve
  // dentro del grupo Compras del menú (los demás entran por «Solicitud de
  // pedido», arriba).
  ['/app/pedidos', 'COMPRAS'],
  // Gastos, 22/10/2026: la factura física transcrita, categorizada y con su
  // foto. Módulo propio, aparte de Centro de Costo, que está en evaluación de
  // cambiar o eliminarse.
  ['/app/gastos', 'GASTOS'],
  // La facturación es su propio módulo desde el 15/09/2026: gasta números de
  // control, entra al libro y deja a alguien debiendo, y eso no es tarea de
  // quien cotiza ni de quien despacha.
  ['/app/facturacion', 'FACTURACION'],
  ['/app/ventas', 'VENTAS'],
  ['/app/organigrama', 'NOMINA'],
  ['/app/nomina', 'NOMINA'],
  ['/app/tesoreria', 'TESORERIA'],
  ['/app/tasas', 'TASAS'],
  ['/app/config', 'CONFIGURACION'],
]

/*
  PALABRAS CON LAS QUE LA GENTE BUSCA, QUE NO SON LAS DEL MENÚ

  El menú dice «Tasas de cambio» y quien necesita la calculadora escribe
  «convertir». Christopher lo hizo y no encontró nada, habiendo una calculadora
  en esa misma pantalla y en el panel de la barra.

  Aquí van los sinónimos, el trabajo que se hace en cada sitio y el nombre del
  documento que sale de ella. No hace falta repetir el título: la lupa ya
  compara contra él, contra su grupo y contra su sección.
*/
/*
  LAS PANTALLAS QUE NO ESTÁN EN EL MENÚ

  Al agrupar los módulos, varias pantallas dejaron de tener entrada propia: se
  llega a ellas por un botón o por una pestaña. Christopher buscó «cargar
  articulo» y «cargar proveedor» en la lupa y no salió nada, con razón — la
  lupa recorría `navigation` y ahí ya no estaban.

  Es el mismo error que se cobró las rutas hace unas horas: confundir lo que el
  menú OFRECE con lo que EXISTE. Aquí van las que existen sin figurar, con la
  sección a la que pertenecen para que la lupa las sepa colocar.
*/
export const PANTALLAS_SIN_ENTRADA: Array<{
  label: string
  to: string
  grupo: string
  seccion: string
}> = [
  {
    label: 'Cargar artículos por planilla',
    to: '/app/inventario/articulos/carga',
    grupo: 'Inventario',
    seccion: 'Operación',
  },
  {
    label: 'Cargar personal por planilla',
    to: '/app/nomina/personal/carga',
    grupo: 'Nómina',
    seccion: 'Administración',
  },
  {
    label: 'Cargar proveedores por planilla',
    to: '/app/compras/proveedores/carga',
    grupo: 'Compras',
    seccion: 'Administración',
  },
  {
    label: 'Catálogo de artículos',
    to: '/app/inventario/articulos',
    grupo: 'Inventario',
    seccion: 'Operación',
  },
  {
    label: 'Movimientos de inventario',
    to: '/app/inventario/movimientos',
    grupo: 'Inventario',
    seccion: 'Operación',
  },
  // 08/11/2026, fase 7: salieron del menú (las repiten pestañas y cabeceras de
  // las pantallas de MGG), pero se siguen buscando por su nombre. «Existencias»
  // ya no está: el 09/11/2026 la pantalla vieja se retiró y la lupa la
  // encuentra como «Inventario» (ver CLAVES_DE_BUSQUEDA).
  {
    label: 'Historial de salidas y traslados',
    to: '/app/salidas',
    grupo: 'Salidas y traslados',
    seccion: 'Operación',
  },
  {
    label: 'Traslados',
    to: '/app/salidas/traslados',
    grupo: 'Salidas y traslados',
    seccion: 'Operación',
  },
  {
    label: 'Talleres',
    to: '/app/inventario/talleres',
    grupo: 'Inventario',
    seccion: 'Operación',
  },
  {
    label: 'Histórico de Pedidos / Compras',
    to: '/app/pedidos/historico',
    grupo: 'Compras',
    seccion: 'Administración',
  },
  {
    label: 'Facturas de proveedor',
    to: '/app/compras/facturas',
    grupo: 'Compras',
    seccion: 'Administración',
  },
  {
    label: 'Tabulador de cargos',
    to: '/app/nomina/tabulador',
    grupo: 'Nómina',
    seccion: 'Administración',
  },
  {
    label: 'Procesar nómina',
    to: '/app/nomina/procesos',
    grupo: 'Nómina',
    seccion: 'Administración',
  },
  {
    label: 'Recibos de pago',
    to: '/app/nomina/recibos',
    grupo: 'Nómina',
    seccion: 'Administración',
  },
  {
    label: 'Parámetros de nómina',
    to: '/app/nomina/parametros',
    grupo: 'Nómina',
    seccion: 'Administración',
  },
]

export const CLAVES_DE_BUSQUEDA: Record<string, string> = {
  '/app/inventario/articulos/carga':
    'cargar articulo articulos producto productos catalogo excel csv planilla plantilla lote masivo importar subir',
  '/app/nomina/personal/carga':
    'cargar personal trabajador trabajadores empleado empleados gente nomina excel csv planilla plantilla lote masivo importar subir',
  '/app/compras/proveedores/carga':
    'cargar proveedor proveedores suplidor excel csv planilla plantilla lote masivo importar subir',
  '/app/tasas': 'convertir calculadora conversor cambio divisa dolar euro usdt bcv paralelo binance',
  '/app/tesoreria/cuentas': 'banco caja billetera saldo dinero efectivo zelle binance traslado',
  '/app/tesoreria': 'movimientos ingresos egresos flujo',
  '/app/tesoreria/reportes':
    'reporte reportes libro mayor debe haber saldo cierre mes gastos categoria resumen moneda pdf excel',
  '/app/pedidos': 'orden pedido oc requisicion comprar solicitud cotizar oferta servicio mercado lote pagar',
  '/app/pedidos/historico':
    'historico historial finalizadas anuladas canceladas compras anteriores viejas sol reporte demanda materiales',
  '/app/compras/directa': 'compra rapida ya hecha factura sin cotizar sin gerente contado',
  '/app/compras/proveedores': 'rif suplidor',
  '/app/compras/recepciones': 'recibir entrada mercancia llegada',
  '/app/retenciones': 'retenciones retencion comprobante iva islr isae reintegro seniat txt fiscal gaceta 43484',
  '/app/tesoreria/libro-mayor': 'iva impuesto seniat fiscal credito libro mayor compras',
  '/app/facturacion': 'factura fac cobrar cobro emitir fiscal numero de control',
  '/app/facturacion/notas-credito': 'nota de credito ncr devolucion descuento correccion',
  '/app/facturacion/notas-debito': 'nota de debito ndb recargo diferencia de precio cambio ajuste seniat providencia',
  '/app/facturacion/por-cobrar': 'deuda deben clientes cartera vencida saldo cobranza',
  '/app/tesoreria/libro-mayor/ventas': 'iva impuesto seniat fiscal debito libro mayor ventas',
  '/app/facturacion/notas-entrega': 'nota de despacho guia de despacho orden de entrega nota de entrega ne remision despachar material',
  '/app/ventas/clientes': 'rif comprador',
  '/app/ventas/precios': 'tarifa lista precio',
  '/app/ventas/registros-de-pagos': 'banco deposito transferencia referencia cotejo conciliar pago caja',
  '/app/inventario':
    'existencias stock cuanto hay disponible sacar salida merma consumo motivo razon contar conteo ajuste acta entrada saldo inicial deposito depositos container containers',
  '/app/inventario/almacenes': 'almacen almacenes deposito depositos container containers patio taller sitio',
  '/app/inventario/articulos': 'catalogo repuesto insumo herramienta epp material',
  '/app/organigrama': 'organizacion estructura jerarquia cargos quien depende de quien departamentos arbol',
  '/app/salidas': 'historial salidas traslados que se entrego a quien almacenista grupo consulta',
  '/app/salidas/solicitudes': 'salida sacar solicitar solicitud material aprobar entregar requisicion vale directa',
  '/app/salidas/traslados': 'mover traspaso entre almacenes traslado',
  '/app/despachos/guias': 'permiso movilizacion ministerio guia',
  '/app/despachos/tickets': 'romana pesaje peso bruto tara',
  '/app/maquinaria': 'excavadora cargador equipo horometro camion vehiculo volteo chuto gandola placa chofer transportista carga util flota',
  '/app/maquinaria/nueva': 'nueva maquina alta equipo cargar flota foto combustible capacidad',
  '/app/maquinaria/mantenimientos': 'reparacion taller averia servicio',
  '/app/nomina/personal': 'trabajador empleado ficha cedula contratar incidencia enfermedad lesion ausencia accidente reposo conflicto dotacion asignacion',
  '/app/nomina/procesos': 'pagar quincena periodo calcular sueldo',
  '/app/nomina/recibos': 'recibo pago sueldo',
  '/app/nomina/prestaciones': 'antiguedad liquidacion intereses garantia',
  '/app/nomina/tabulador': 'cargo sueldo escala aumento',
  '/app/combustible': 'gasoil gasolina diesel surtir tanque',
  '/app/alimentacion':
    'alimentacion comida cocina comedor viveres desayuno almuerzo cena platos costo por plato raciones',
  '/app/asignaciones': 'herramienta prestada quien tiene responsable',
  '/app/asignaciones/dotacion': 'dotacion cargo botas guantes casco epp reponer cada cuanto le toca',
  '/app/nomina/carnets': 'carnet qr codigo verificar emitir plastico identificacion quien tiene',
  '/app/config/usuarios': 'permiso acceso clave rol alta',
  '/app/config/auditoria': 'quien hizo rastro historial cambios',
  '/app/explotacion/voladuras': 'explosivo barreno detonante',
  '/app/explotacion/produccion': 'turno tonelada extraccion',
  '/app/explotacion/viajes':
    'acarreo acarreos internos viajes camion camiones transportista flete planilla aprobar viaje vacio semanal',
  '/app/explotacion/plantas': 'planta mina ruta tarifa operador gobernacion aliado ceder cerrar abrir sitio',
  '/app/explotacion/salidas': 'salida planta producto arena piedra m3 camion sale estimado',
  '/app/control-despacho':
    'control despacho planilla excel nota entrega salida cliente rif material m3 precio monto status contado cruce autorizado observaciones correlativo',
  '/app/asistencia':
    'asistencia carnet qr escanear entrada salida hora jornada calendario presente marcar turno noche dia horas trabajadas visitantes visita visitante garita gente de afuera',
  '/app/contactos':
    'contactos directorio agenda telefono celular whatsapp correo email empresa persona cargo direccion etiqueta cliente proveedor prospecto socio importar exportar excel vcard duplicados',
  '/app/costos':
    'caja costo por m3 metro cubico fondo entregado deuda casa matriz socio gastos fijos cerrar caja tasa referencial precio',
  '/app/gastos/por-pagar':
    'pendiente por pagar cuentas por pagar deuda deudas debemos abono abonar pagar factura servicio proveedor bolivares dolares tasa saldo',
}

/** El módulo al que pertenece una ruta. El panel es la raíz. */
export function moduloDeRuta(ruta: string): string {
  return MODULO_POR_PREFIJO.find(([prefijo]) => ruta.startsWith(prefijo))?.[1] ?? 'PANEL'
}

/**
 * Rutas que no pertenecen a ningún módulo y no se le cierran a nadie.
 *
 * Su cuenta y su clave las alcanza siempre, aunque le hayan cerrado todo lo
 * demás: un usuario al que se le quitaron los permisos mientras se resuelve
 * algo tiene que poder seguir cambiándose la clave.
 *
 * El manual va aquí por lo mismo visto al revés: no contiene ningún dato de la
 * empresa, solo explica cómo se usa el sistema. Cerrarlo por permisos no
 * protegería nada y dejaría sin instrucciones a quien acaba de llegar.
 */
/*
  El organigrama entra aquí el 16/09/2026, y solo para MIRARLO. Christopher:
  «solo personas autorizadas pueden editar el organigrama, aunque todos deberían
  poder descargarlo en pdf o imagen». Editar sigue pidiendo nómina —lo niega la
  base, no la pantalla—; saber a quién le toca qué no le hace daño a nadie y le
  ahorra a media empresa preguntarlo.
*/
// La solicitud de pedido también: la hace cualquiera (06/11/2026); desde la
// fase 5b `/app/compras/nuevo` solo redirige a `/app/pedidos`. Y desde el
// 07/11/2026, la página de Pedidos / Compras como en MGG: quien no lleva
// compras entra y ve solo sus solicitudes (el «soloSolicitud» de MGG); lo que
// ve cada quien lo decide la base.
const RUTAS_PROPIAS = ['/app/cuenta', '/app/manual', '/app/organigrama', '/app/compras/nuevo', '/app/pedidos']

export function esRutaPropia(ruta: string): boolean {
  return RUTAS_PROPIAS.some((prefijo) => ruta.startsWith(prefijo))
}

/**
 * A qué pantalla de teléfono lleva cada casilla de aterrizaje.
 *
 * Una sola lista para las tres cosas que la necesitan: `Entrada.tsx` decide
 * dónde aterriza quien tiene la casilla, `ExigePermiso` decide qué le queda
 * cerrado del resto si su rol es `solo_telefono`, y el riel le ofrece el
 * enlace directo a su pantalla en vez del tablero de escritorio del módulo.
 * Repetirla en los tres sitios es como una se queda desactualizada el día
 * que entre una cuarta.
 */
export interface PantallaDeTelefono {
  accion: string
  ruta: string
  label: string
  icon: LucideIcon
}

export const PANTALLAS_DE_TELEFONO: PantallaDeTelefono[] = [
  // Primero el surtidor: si alguien tuviera las dos casillas, gana él — el
  // combustible se mueve más veces al día que la cocina, y desde cada
  // pantalla se llega a la otra por su propio menú.
  { accion: 'COMBUSTIBLE.SURTIDOR_TELEFONO', ruta: '/app/combustible/surtidor', label: 'Surtidor', icon: Fuel },
  { accion: 'ALIMENTACION.COCINA_TELEFONO', ruta: '/app/alimentacion/cocina', label: 'Cocina', icon: UtensilsCrossed },
  { accion: 'ALIMENTACION.TELEFONO', ruta: '/app/alimentacion/cocina', label: 'Alimentación', icon: UtensilsCrossed },
  { accion: 'INVENTARIO.ALMACEN_TELEFONO', ruta: '/app/inventario/almacen', label: 'Almacén', icon: Boxes },
  // La de compras (07/11/2026). Desde la fase 5b lleva a «Pedidos / Compras»:
  // la pantalla de teléfono del flujo anterior se retiró con él.
  { accion: 'COMPRAS.TELEFONO', ruta: '/app/pedidos', label: 'Compras', icon: ShoppingCart },
  // La revisión de las solicitudes de pedido en el almacén (07/11/2026, MGG
  // vista «solicitudes»). La última: solo aterriza aquí quien no tiene otra.
  {
    accion: 'INVENTARIO.SOLICITUDES_TELEFONO',
    ruta: '/app/solicitudes-pedido/telefono',
    label: 'Solicitudes de pedido',
    icon: ClipboardList,
  },
]

/**
 * ¿Esta ruta le queda abierta a una cuenta `solo_telefono`?
 *
 * Siempre las propias (cuenta, manual, organigrama) y la raíz —que es donde
 * `Entrada.tsx` hace el salto a la pantalla que le toque—, y de ahí para
 * abajo solo la suya: `/app/inventario/almacen` entra, pero
 * `/app/inventario` y `/app/inventario/existencias`, que son del mismo
 * módulo y el mismo permiso, no.
 */
export function rutaPermitidaSoloTelefono(ruta: string, puedeAccion: (accion: string) => boolean): boolean {
  if (ruta === '/app' || esRutaPropia(ruta)) return true
  const dentro = (base: string) => ruta === base || ruta.startsWith(base + '/')
  return (
    PANTALLAS_DE_TELEFONO.some((p) => puedeAccion(p.accion) && dentro(p.ruta)) ||
    Object.entries(PANTALLAS_DE_TELEFONO_EXTRA).some(
      ([accion, rutas]) => puedeAccion(accion) && rutas.some(dentro),
    )
  )
}

/**
 * Pantallas de teléfono que se abren desde otra, sin casilla propia.
 *
 * El almacén del teléfono lleva a «Solicitudes de pedido» (revisar y
 * recibir, 08/11/2026): quien tiene la casilla del almacén no necesita
 * además la de esa pantalla. No van en `PANTALLAS_DE_TELEFONO` porque esa
 * lista también pinta las casillas en Usuarios.
 */
const PANTALLAS_DE_TELEFONO_EXTRA: Record<string, string[]> = {
  'INVENTARIO.ALMACEN_TELEFONO': ['/app/solicitudes-pedido/telefono'],
}

export interface NavSection {
  /** Ausente en el primer bloque: no se rotula lo que abre la lista. */
  label?: string
  items: NavItem[]
}

/**
 * El orden refleja el flujo del material, no el organigrama:
 * se extrae, se almacena, se compra lo que hace falta, se vende, se paga
 * a quien lo hizo y se concilia la plata.
 */
export const navigation: NavSection[] = [
  {
    items: [
      { label: 'Panel', icon: Gauge, to: '/app' },
      /*
        Pedir lo puede cualquiera (Angélica, 06/11/2026): «todos los usuarios
        tendrán acceso a crear una solicitud de pedido, pero solo los que
        manejen compras harán el proceso de compras». Por eso va arriba y para
        todos, y no dentro de Compras.
      */
      // Desde el 07/11/2026 abre Pedidos / Compras como en MGG: quien no
      // lleva compras ve ahí «Solicitudes de Pedido» y «+ Nueva solicitud».
      { label: 'Solicitud de pedido', icon: ClipboardList, to: '/app/pedidos', siempre: true },
    ],
  },
  {
    label: 'Operación',
    items: [
      {
        /*
          VUELVE AL RIEL, el 12 de septiembre de 2026.

          Se escondió el 31 de agosto con esta razón: «la cantera todavía no
          registra ni la extracción ni la salida por el portón, y ofrecer dos
          módulos que nadie va a usar los llena de pantallas vacías que después
          nadie sabe si están rotas o sin datos».

          Esa razón se acabó: la extracción ya se registra. «Viajes de camiones»
          cuenta lo que baja de la mina y lo que se le paga a cada transportista,
          que es lo que hoy se lleva en tres hojas de Excel.

          PERO NO VUELVE ENTERO, Y ESO ES A PROPÓSITO. El marbete tiene dos
          alturas y aquí se usa la de abajo: el módulo se ofrece y las pantallas
          que todavía no pueden guardar nada siguen escondidas, cada una con su
          motivo escrito al lado. Traerlas también sería repetir justo lo que se
          quiso evitar en agosto.

          Ojo con lo que esto arrastra, que no es solo el menú: mientras el
          módulo estaba marcado, `ExigePermiso` BLOQUEABA sus rutas —ni
          escribiendo la dirección se entraba— y `MODULOS_EN_OBRA` lo sacaba de
          la matriz de permisos, así que no se le podía dar Explotación a ningún
          rol. Las dos cosas se sueltan solas al quitar la marca.
        */
        label: 'Explotación',
        icon: Pickaxe,
        children: [
          { label: 'Tablero', to: '/app/explotacion' },
          { label: 'Acarreos internos', to: '/app/explotacion/viajes' },
          // Las minas, plantas y bases, quién las opera y las rutas con su
          // tarifa. Existe desde que Christopher preguntó qué pasaba si mañana
          // abre o cierra una planta, o la cede la gobernación.
          { label: 'Plantas y rutas', to: '/app/explotacion/plantas' },
          // Lo que sale de la planta, camión por camión. Es el denominador
          // del costo por m³ y va separado de facturación: la salida no
          // espera a la factura.
          { label: 'Salidas de planta', to: '/app/explotacion/salidas' },
          // Las TRES que siguen en obra, y por qué cada una:
          //
          // Frentes y bancos está vacío y nada cuelga de él. Comprobado contra
          // producción el 23/09/2026: 0 frentes cargados, 0 acarreos apuntando
          // a uno, 0 turnos de producción y 0 voladuras. Una pestaña que solo
          // sabe enseñar «no hay nada» le cuesta a quien la abre el mismo clic
          // que una que sirve, y le enseña que el módulo está vacío.
          //
          // Y se va antes que las otras dos porque es la que las bloquea: el
          // parte de planta exige un frente para poder guardar, así que
          // mientras esto esté vacío aquello no puede entrar.
          //
          // Voladuras no se usa: la cantera arranca el material con máquina, no
          // con explosivo, y el módulo pide barrenos y cantidad de detonante.
          //
          // Producción por turno es el parte de planta y está construido, pero
          // hoy no puede guardar nada: exige un frente y un producto, y no hay
          // ni frentes ni artículos con categoría PRODUCTO cargados. Vuelve en
          // la fase 3, cuando estén los ocho agregados y sus dos patios.
          //
          // Las tres vuelven quitándoles el marbete: la lista de rutas cerradas
          // se arma sola a partir de él, así que no hay segunda lista que nadie
          // se acuerde de actualizar.
          { label: 'Frentes y bancos', to: '/app/explotacion/frentes', fueraDelMvp: true },
          { label: 'Voladuras', to: '/app/explotacion/voladuras', fueraDelMvp: true },
          { label: 'Producción por turno', to: '/app/explotacion/produccion', fueraDelMvp: true },
        ],
      },
      {
        // Va entre Explotación e Inventario porque ese es su sitio en la
        // jornada: la máquina trabaja en el frente y lo que consume sale del
        // patio. No tiene submenú — hay una sola pantalla y la pregunta que
        // trae a la gente es siempre la misma: cuál toca atender.
        label: 'Maquinaria',
        icon: Wrench,
        children: [
          { label: 'Equipos', to: '/app/maquinaria' },
          // El historial es la vista al revés: no cada máquina y su última
          // reparación, sino qué ha pasado por el taller y qué costó.
          { label: 'Historial de taller', to: '/app/maquinaria/mantenimientos' },
        ],
      },
      {
        // El catálogo y los almacenes vivían en Configuración, y ahí no los
        // encontraba quien los usa: los mantiene el almacenista, no quien
        // administra el sistema. Lo que se guarda y dónde se guarda es
        // inventario, aunque no se mueva todos los días.
        label: 'Inventario',
        icon: Boxes,
        /*
          CUATRO ENTRADAS DONDE HABÍA OCHO

          Christopher lo pidió así: «simplificar, disminuir, unificar la
          cantidad de elementos o pasos para una acción». Ocho entradas para un
          módulo obligan a decidir ocho veces antes de hacer una sola cosa.

          Lo que se fue no desapareció: se agrupó donde se usa.

            Existencias  ← existencias, catálogo y movimientos, en pestañas.
                           Son tres miradas al mismo material: cuánto hay, qué
                           puede haber, y qué le pasó.
            Almacenes    ← almacenes y talleres. Un taller es un almacén con
                           máquinas dentro; separarlos obligaba a saber de
                           antemano en cuál de los dos estaba lo que se busca.

          «Cargar por planilla» deja de ser pestaña y pasa a ser un botón
          dentro del catálogo, que es donde se está cuando hace falta. Su
          dirección sigue viva.
        */
        /*
          08/11/2026, fase 7 de «Almacén e Inventario como MGG»: sale
          «Existencias». La pantalla de inventario de MGG ya enseña el stock por
          almacén y por dueño, y lleva arriba las pestañas «Existencias ·
          Catálogo · Movimientos»: la entrada del menú repetía una pestaña. La
          dirección sigue viva (la lupa la encuentra en PANTALLAS_SIN_ENTRADA).
        */
        children: [
          // 08/11/2026: pantalla principal de inventario (modelo GT + Containers).
          { label: 'Inventario', to: '/app/inventario' },
          { label: 'Depósitos y containers', to: '/app/inventario/almacenes' },
          // El almacén general revisa cada solicitud de pedido antes de Compras.
          { label: 'Solicitudes de pedido', to: '/app/solicitudes-pedido' },
        ],
      },
      {
        /*
          SALIDAS Y TRASLADOS, FUERA DE INVENTARIO

          Christopher, 16/09/2026: «debemos extraer de inventario las salidas y
          los traslados, convirtiéndolos en un módulo que se alimenta de
          inventario». Inventario se queda con lo que hay y lo que puede haber;
          aquí vive lo que se entrega y lo que se mueve, que es lo que la gente
          viene a preguntar: qué se le dio a quién, cuándo y por qué.
        */
        label: 'Salidas y traslados',
        icon: PackageMinus,
        /*
          08/11/2026, fase 7 de «Almacén e Inventario como MGG»: una sola
          entrada, como MGG. Desde la fase 5 la pantalla lleva su propia
          cabecera «↘ Salidas / ↔ Traslados» y «🗂 Solicitudes / 📚 Histórico /
          📜 Historial / 📊 Resumen», así que «Historial», «Salidas» y
          «Traslados» repetían esos botones. Las tres direcciones siguen vivas
          y la lupa las encuentra (PANTALLAS_SIN_ENTRADA).
        */
        to: '/app/salidas/solicitudes',
        activoBajo: '/app/salidas',
      },
      {
        /*
          Módulo propio por lo mismo que Asignaciones: quien está en la bomba
          no tiene por qué poder tocar el almacén general, y quien lleva el
          almacén no necesariamente despacha combustible.

          Va pegado a Maquinaria porque el número que justifica el módulo —los
          litros por hora— sale de cruzar lo despachado con el horómetro.
        */
        label: 'Combustible',
        icon: Fuel,
        to: '/app/combustible',
      },
      {
        /*
          Módulo propio y no una pantalla de inventario.

          Lo asignado sale de un almacén, sí, pero la otra mitad del asunto es
          una persona: quién lo tiene y de quién es la responsabilidad si no
          vuelve. Colgado de Inventario el permiso quedaba mal en las dos
          puntas — quien lleva personal necesitaba acceso al almacén, y
          cualquiera con acceso al almacén podía entregar cosas a nombre de un
          trabajador.
        */
        label: 'Asignaciones',
        icon: HandHelping,
        /*
          ENTRA AL MENÚ.

          Estuvo fuera mientras no se usaba, y estar fuera arrastró consigo los
          permisos: la migración que vació de la matriz los módulos en obra dejó
          ASIGNACIONES en NINGUNO para todos menos administración, y con eso ni
          almacén ni personal podían entregar nada. Coherente entonces —un
          permiso sobre una pantalla con candado no sirve— y equivocado ahora.

          Christopher lo puso en uso: las personas con jerarquía asignan y dan
          dotación. Los niveles volvieron a lo que tenían, sacados de la
          auditoría fila por fila y no de memoria.
        */
        children: [
          { label: 'Bienes asignados', to: '/app/asignaciones' },
          { label: 'Dotación por cargo', to: '/app/asignaciones/dotacion' },
          { label: 'Incidencias', to: '/app/asignaciones/incidencias' },
        ],
      },
      {
        // Fuera del riel desde el 31 de agosto, con Explotación y por lo mismo.
        // Ver el comentario de aquel.
        label: 'Despachos',
        icon: Truck,
        children: [
          { label: 'Tablero', to: '/app/despachos', fueraDelMvp: true },
          { label: 'Tickets de romana', to: '/app/despachos/tickets', fueraDelMvp: true },
          // "De movilización" y no "de despacho": es el permiso del ministerio
          // para que el camión circule con el mineral, no el papel que se le
          // entrega al cliente. Ese es la nota de despacho y vive en Ventas.
          { label: 'Guías de movilización', to: '/app/despachos/guias', fueraDelMvp: true },
          // Los vehículos vivían aquí. Desde el 16/09/2026 los camiones están
          // en Maquinaria › Equipos, con las máquinas: Christopher los lleva en
          // un solo catálogo en su otro sistema. Con eso Despachos no ofrece
          // ninguna pantalla y queda en obra, como ya estaban las otras tres.
        ],
      },
    ],
  },
  {
    label: 'Administración',
    items: [
      /*
        CENTRO DE COSTO APAGADO (12/11/2026), hasta nuevo aviso de gerencia.
        Sale del menú para todos y su dirección lleva al Panel (App.tsx). Sus
        datos siguen intactos en la base (tablas costo_*), sin borrar nada.
        Para encenderlo, devolver esta entrada y la ruta. Era:

        { label: 'Centro de costo', icon: Landmark, to: '/app/costos' },

        El centro de costo, con entrada propia. Sustituye al «Centro de
        costos» que abría el análisis de Compras y leía un libro de tesorería
        vacío. Este es una caja: lo que entra para operar, lo que cuesta
        producir y a cuánto sale el metro cúbico, congelado al cerrar.
      */
      {
        label: 'Administración',
        icon: Briefcase,
        to: '/app/administracion',
      },
      {
        label: 'Compras',
        icon: ShoppingCart,
        children: [
          // El tablero es la pantalla del módulo: una tarjeta por compra,
          // desde que alguien la pide hasta que llega el material. No hay
          // "requisiciones" por un lado y "órdenes" por otro, porque quien
          // compra no piensa en dos documentos sino en una sola compra.
          /*
            PEDIDOS / COMPRAS COMO EN MGG (07/11/2026). Va primero: es la
            pantalla del módulo. «Tablero (anterior)» se retiró en la fase 5b:
            lo que se cargó en el flujo anterior se consulta en Histórico ›
            «Compras anteriores», y `/app/compras` lleva aquí.
          */
          { label: 'Pedidos / Compras', to: '/app/pedidos' },
          // «Compra directa» salió del menú el 08/11/2026: estaba dos veces.
          // Se entra por la pestaña «🛒 Compra Directa» de Pedidos / Compras.
          // El historial de lo comprado así. Entra el 24/09/2026: la pantalla
          // de al lado solo registraba, y cuarenta y cinco compras no tenían
          // dónde repasarse.
          { label: 'Historial de directas', to: '/app/compras/directa/historial' },
          // Las facturas del proveedor pasan a ser pestaña de Proveedores: una
          // factura pertenece a alguien, y es ahí donde se busca. Como entrada
          // suelta invitaba a registrarla sin decir contra qué orden.
          { label: 'Proveedores', to: '/app/compras/proveedores' },
          { label: 'Retenciones fiscales', to: '/app/retenciones' },
          // «Recepciones» (las órdenes del flujo anterior por recibir) salió del
          // menú en la fase 5b: lo de Pedidos / Compras lo recibe el almacén en
          // Inventario › Solicitudes de pedido › «📥 Recepciones por recibir», y
          // una compra directa pendiente se recibe desde su historial. La
          // dirección sigue abierta para quien la tenga guardada.
          /*
            LOS PAGOS ENTRAN EN COMPRAS

            Por instrucción de la líder: tesorería se combina con compras, y la
            empresa deja de llevar bancos y cajas. El sistema ya no lleva saldo
            disponible de nadie — refleja los movimientos, no los controla.

            De tesorería sobrevive lo que es parte del camino de una compra: la
            cola de lo que hay que pagar, y el historial de lo que se pagó.
            Bancos, cajas, traslados entre cuentas y cobranza se quedan fuera:
            eran la gestión de un saldo que ya no se gestiona.

            La cola va de entrada y no de pestaña del tablero porque es trabajo
            de otra persona: quien paga entra a hacer eso, no a mirar en qué
            punto va cada compra.
          */
          { label: 'Pagos por hacer', to: '/app/tesoreria/pagos' },
          /*
            AQUÍ ESTABA «MOVIMIENTOS DE DINERO» y se fue a Tesorería el
            24/09/2026. No era el historial de lo pagado en una compra: era el
            libro entero de la empresa. Lo que Compras necesita de verdad —qué
            se pagó de ESTA compra— sigue estando en la ficha de cada una, que
            tiene su bloque de pagos.
          */
          // El centro de costos que abría este grupo se retiró el 14/09/2026:
          // leía un libro de tesorería vacío. Lo sustituye el módulo «Centro
          // de costo», con entrada propia en Administración.
          //
          // Y EL LIBRO DE COMPRAS SE FUE EL 24/09/2026, al Libro Mayor de
          // Tesorería. Colgaba de aquí porque quien lo sacaba era quien cargaba
          // las facturas del proveedor; el usuario decidió que un libro fiscal
          // es cuenta de tesorería, sabiendo que siete de las quince personas
          // que lo veían dejan de verlo.
          // A dónde va el dinero. La líder preguntó qué unidad genera más
          // gasto, y la respuesta sale de las mismas compras que alimentan el
          // libro: por eso son pestañas la una de la otra.
          { label: 'Gasto por unidad', to: '/app/compras/gasto' },
        ],
      },
      {
        // El orden es el del camino del material hacia afuera: se registra al
        // cliente, se le pone precio a lo que se vende, se cotiza, sale el
        // camión con su nota y al final se factura. Puesto al revés —empezando
        // por facturación, que es lo que más se usa— la primera semana nadie
        // encuentra dónde se carga un cliente.
        /*
          OJO AL DEVOLVER VENTAS: HAY UNA ASIMETRIA DE PERMISO SIN CERRAR.

          `guardar_precio_venta` exige VENTAS:TOTAL —«poner precios es decidir a
          cuanto vende la empresa»— pero `cargar_articulos_por_lote` pisa la
          misma tabla con solo VENTAS:ESCRITURA. Son las dos unicas escritoras
          de `precios_venta`.

          Mientras el modulo estuvo aparcado no mordia porque nadie tenia
          permisos de VENTAS. Al volver el modulo el hueco sigue ahi, pero no se
          abre por tener el modulo en el menu: se abre al DAR el permiso. Asi
          que se devuelve la pantalla y se deja escrito que
          **VENTAS:ESCRITURA no se reparte hasta que corra la migracion
          `20260828120000_el_precio_pide_total`**, que la iguala.
        */
        label: 'Ventas',
        icon: ClipboardList,
        children: [
          // El tablero va primero y se llama igual que el de compras: los dos
          // modulos son hermanos y quien aprende uno no deberia reaprender el
          // otro. Antes la primera entrada era Clientes, y quien
          // entra a Ventas quiere vender, no abrir una lista de clientes. El
          // menu nombraba siete documentos y ninguno decia por donde se
          // empieza.
          { label: 'Tablero', to: '/app/ventas' },
          { label: 'Clientes', to: '/app/ventas/clientes' },
          { label: 'Lista de precios', to: '/app/ventas/precios' },
          { label: 'Cotizaciones', to: '/app/ventas/cotizaciones' },
          { label: 'Conciliación de Pagos', to: '/app/ventas/registros-de-pagos' },
        ],
      },
      {
        /*
          GASTOS, 22/10/2026. Christopher pidió un sitio para cargar la factura
          física (escaneo o foto), transcribirla con una observación de para qué
          se usó lo comprado, y un informe de gasto por categoría. Se pensó
          primero como extensión de Centro de Costo, pero ese módulo está en
          evaluación de cambiar o eliminarse, así que nace aparte: su propio
          catálogo de categorías, su propia tabla, su propio permiso. Es
          bitácora, no contabilidad — no toca ninguna cuenta de Tesorería.
        */
        label: 'Gastos',
        icon: Wallet,
        children: [
          { label: 'Historial de gastos', to: '/app/gastos' },
          // Las cuentas por pagar (12/11/2026): las ve quien entra a Gastos;
          // las escriben solo quienes están en su lista (ver la migración).
          { label: 'Pendiente por pagar', to: '/app/gastos/por-pagar' },
          { label: 'Categorías', to: '/app/gastos/categorias' },
        ],
      },
      /*
        CONTROL DE DESPACHO APAGADO (12/11/2026), hasta nuevo aviso. Sale del
        menú para todos y su dirección lleva al Panel (App.tsx). No se tocó la
        base. Para encenderlo, devolver esta entrada y la ruta. Era:

        { label: 'Control de despacho', icon: ClipboardList, to: '/app/control-despacho' },

        CONTROL DE DESPACHO, 21/09/2026. La planilla de Excel de Christopher
        con la mitad izquierda llenándose sola: lee las notas de despacho y las
        de salida, y no escribe en ningún otro módulo.
      */
      {
        /*
          CONTROL DE ASISTENCIA, 22/09/2026. El carnet con QR ya existía para
          verificar; ahora también marca. Una fila por jornada, con la entrada y
          la salida juntas, y la hora la pone la base.
        */
        label: 'Control de asistencia',
        icon: ScanLine,
        to: '/app/asistencia',
      },
      /*
        CONTACTOS APAGADO (12/11/2026), hasta nuevo aviso. Sale del menú para
        todos y su dirección lleva al Panel (App.tsx). La libreta sigue en la
        base y Asistencia › Visitantes la sigue usando para elegir a quién
        viene. Para encenderlo, devolver esta entrada y la ruta. Era:

        { label: 'Contactos', icon: BookUser, to: '/app/contactos' },

        CONTACTOS, 24/09/2026. El directorio general: personas y empresas
        con sus canales, dirección, etiquetas y quién los atiende.
      */
      {
        /*
          ALIMENTACIÓN, 05/10/2026. Traída de MGG a los rieles de la casa: cada
          comida servida descuenta sus víveres del inventario al promedio, y de
          ahí sale el costo por plato. La cocina tiene su vista de teléfono.
        */
        label: 'Alimentación',
        icon: UtensilsCrossed,
        to: '/app/alimentacion',
      },
      {
        /*
          FACTURACIÓN, MÓDULO PROPIO DESDE EL 15/09/2026.

          Facturas, notas de crédito, lo que deben los clientes y el libro de
          ventas vivían dentro de Ventas y con su mismo permiso. Se separan
          porque son otra cosa: gastan número de control, entran al libro y dejan
          a alguien debiendo. Quien lleva eso —administración, el contador— no
          tiene por qué poder cotizar ni despachar, ni al revés.

          Ventas se queda con el camino del material: cliente, precio, cotización
          y nota de despacho. La factura se hace aquí, sobre esas notas.

          El orden es el del trabajo: se factura, se corrige lo facturado, se
          cobra lo que se debe y al cierre del mes se saca el libro.
        */
        label: 'Facturación',
        icon: Receipt,
        children: [
          /*
            La nota de despacho abre el ciclo que cierran las facturas: se
            despacha, se factura lo despachado y se cobra. Estaba en Ventas, que
            es donde se cotiza; Christopher la mudó aquí el 16/09/2026.
          */
          { label: 'Notas de despacho', to: '/app/facturacion/notas-entrega' },
          { label: 'Facturas', to: '/app/facturacion' },
          { label: 'Notas de crédito', to: '/app/facturacion/notas-credito' },
          // Providencia SNAT/2026/00093 (23/11/2026): ajustes en más sobre una factura.
          { label: 'Notas de débito', to: '/app/facturacion/notas-debito' },
          { label: 'Cuentas por cobrar', to: '/app/facturacion/por-cobrar' },
        ],
      },
      {
        /*
          RETENCIONES FISCALES (G.O. 43.484 / Providencia SNAT/2026/00093).
          Comprobantes R14 (14 dígitos), Libro fiscal y gestión de reintegros post-pago.
        */
        label: 'Retenciones',
        icon: FileSpreadsheet,
        children: [
          { label: 'Facturas por retener', to: '/app/retenciones?tab=pendientes' },
          { label: 'Control de retenciones', to: '/app/retenciones?tab=agrupada' },
          { label: 'Realizadas', to: '/app/retenciones?tab=hechas' },
          { label: 'Reintegros pendientes', to: '/app/retenciones?tab=reintegros' },
          { label: 'Buzón móvil', to: '/app/retenciones?tab=buzon' },
          { label: 'Períodos fiscales', to: '/app/retenciones?tab=periodos' },
          { label: 'Reportes y SENIAT (TXT)', to: '/app/retenciones?tab=reportes' },
          { label: 'Auditoría fiscal', to: '/app/retenciones?tab=auditoria' },
        ],
      },
      {
        label: 'Nómina',
        icon: Users,
        children: [
          { label: 'Tablero', to: '/app/nomina' },
          // La gente y lo que cobra su cargo: quién trabaja aquí y cuánto le
          // toca por serlo. Se consultan juntas porque la respuesta de una es
          // la pregunta de la otra.
          { label: 'Personal', to: '/app/nomina/personal' },
          // El período, en el orden en que se hace: se anotan las novedades,
          // se calcula, y salen los recibos. Tres pasos de una misma tarea,
          // que como entradas sueltas obligaban a recordar cuál iba primero.
          { label: 'Nómina del período', to: '/app/nomina/asistencia' },
          // Lo que no cambia cada quincena: las reglas del cálculo y la deuda
          // de prestaciones, que se tocan de mes en mes.
          { label: 'Prestaciones y parámetros', to: '/app/nomina/prestaciones' },
        ],
      },
      {
        /*
          Sección propia y no una pantalla dentro de Nómina, que es como lo
          pidió la líder de sistemas. El permiso sí es el de Nómina: quien
          lleva el personal es quien sabe de quién depende quién.

          VUELVE AL RIEL

          Estuvo fuera mientras su pantalla no se podía enseñar: era una lista
          con sangría, que decía quién depende de quién pero no servía para
          poner delante de nadie. Rehecha por bancos, ya se presenta, y una
          pantalla que se presenta no tiene sentido detrás de un cartel de
          obra — que además obligaba a escribir la dirección a mano.
        */
        label: 'Organigrama',
        icon: Network,
        to: '/app/organigrama',
      },
      /*
        TESORERÍA ENTRA AL MVP

        Por orden de la líder, «para lograr completar el ciclo de compras». Y es
        exacto: sin tesorería una compra aprobada se queda esperando un pago que
        nadie puede registrar, y la orden no llega nunca a «pagada».

        De seis entradas a cuatro, con el mismo criterio que Inventario y
        Nómina. «Cuentas por pagar» era la misma deuda que «Pagos por hacer»
        agrupada por proveedor, así que pasa a ser su pestaña.

        «Cuentas por cobrar» se queda fuera: es de ventas, y ventas no está en
        el MVP. Una pantalla que solo puede estar vacía enseña a desconfiar de
        las que sí tienen datos.
      */
      /*
        TESORERÍA DEJA DE SER UN MÓDULO

        Duró una mañana. La líder la mandó activar «para completar el ciclo de
        compras» y horas después llegó el cambio: la empresa no va a llevar
        bancos ni cajas, y el sistema no manejará saldo disponible — solo
        refleja los movimientos.

        Sin saldos, un módulo de tesorería es una carpeta con dos pantallas que
        pertenecen a otro sitio. Sus dos piezas útiles se van a Compras, que es
        donde nace el pago: la cola de pagos por hacer y el historial de lo
        pagado.

        Las rutas siguen abiertas —`/app/tesoreria/cuentas` y las demás— y
        quedan fuera del MVP: el día que la empresa quiera llevar sus cuentas,
        el módulo está entero y basta con devolverlo al riel.

        ESE DÍA FUE EL 21/09/2026. Christopher: «su caja de $, su caja de
        bolívares, su caja de USDT, pero que también pueda crear otras cajas,
        sus entradas, salidas, sus monedas, todo con sus reportes». Vuelve con
        lo que tenía —las cajas, el libro, los traslados— y con lo único que le
        faltaba, que eran los reportes. Los pagos y los movimientos siguen
        ofreciéndose desde Compras, que es donde la gente ya los busca.
      */
      {
        label: 'Tesorería',
        icon: Landmark,
        children: [
          { label: 'Tablero', to: '/app/tesoreria' },
          { label: 'Bancos y cajas', to: '/app/tesoreria/cuentas' },
          { label: 'Retenciones fiscales', to: '/app/retenciones' },
          { label: 'Reportes', to: '/app/tesoreria/reportes' },
          /*
            Los dos libros fiscales, juntos y aquí desde el 24/09/2026. Estaban
            uno en Compras y otro en Facturación, cada uno donde nace su papel;
            el usuario los quiso en un solo sitio y en el módulo que lleva las
            cuentas.
          */
          { label: 'Libro Mayor', to: '/app/tesoreria/libro-mayor' },
          /*
            El libro de tesorería, que hasta el 24/09/2026 colgaba del menú de
            Compras. Se llama aquí como se llama en su propia pantalla: lo de
            «Movimientos de dinero» era el nombre que le pusieron para que
            encajara donde no le tocaba.
          */
          { label: 'Libro de tesorería', to: '/app/tesoreria/movimientos' },
        ],
      },
    ],
  },
  {
    label: 'Sistema',
    items: [
      {
        label: 'Tasas de cambio',
        icon: Banknote,
        to: '/app/tasas',
      },
      {
        label: 'Configuración',
        icon: Settings,
        children: [
          // Igual que en los demás módulos: la primera entrada es el tablero.
          // Configuración era el único que abría directamente en una lista, y
          // una lista no dice si lo que hay debajo está bien puesto.
          { label: 'Tablero', to: '/app/config' },
          { label: 'Usuarios y roles', to: '/app/config/usuarios' },
          { label: 'Datos de la empresa', to: '/app/config/empresa' },
          { label: 'Documentos legales', to: '/app/config/documentos' },
          { label: 'Auditoría', to: '/app/config/auditoria', soloAdmin: true },
          { label: 'Respaldo de la base', to: '/app/config/respaldo' },
        ],
      },
      {
        // Al final de todo el menú, que es donde se busca la ayuda en cualquier
        // programa. No se abre a diario, pero el día que hace falta se necesita
        // encontrar sin preguntarle a nadie: para eso está.
        label: 'Manual de usuario',
        icon: BookOpen,
        to: '/app/manual',
        siempre: true,
      },
    ],
  },
]

/*
  LAS DIRECCIONES DE LO QUE QUEDÓ FUERA DEL MVP

  Se calculan del propio menú y no se escriben a mano: si mañana un módulo
  vuelve al riel, basta con quitarle el marbete y esta lista se entera sola.
  Una lista paralela sería justo la que alguien olvida actualizar, y entonces
  un módulo volvería al menú pero seguiría dando la pantalla de obra.
*/
const FUERA_DEL_MVP: string[] = navigation
  .flatMap((seccion) => seccion.items)
  .flatMap((item) =>
    item.fueraDelMvp
      ? // El módulo entero: él y todo lo que cuelga de él.
        [item.to, ...(item.children ?? []).map((hijo) => hijo.to)]
      : // El módulo se ofrece, pero puede tener pantallas que no.
        (item.children ?? []).filter((hijo) => hijo.fueraDelMvp).map((hijo) => hijo.to),
  )
  .filter((ruta): ruta is string => Boolean(ruta))

/*
  LO QUE EL MENÚ SÍ OFRECE HOY, DIRECCIÓN POR DIRECCIÓN

  Manda sobre la regla del prefijo. Hizo falta al llevar la cola de pagos de
  Tesorería a Compras: el tablero de Tesorería vive en `/app/tesoreria`, y por
  prefijo se tragaba a `/app/tesoreria/pagos` — que ahora se ofrece desde
  Compras y por tanto no está fuera de nada.

  Sin esto, una pantalla podía estar en el menú y dar el cartel de obra al
  pulsarla, que es la contradicción más difícil de explicar de todas.
*/
const OFRECIDAS: Set<string> = new Set(
  navigation
    .flatMap((seccion) => seccion.items)
    .filter((item) => !item.fueraDelMvp)
    .flatMap((item) => [
      item.to,
      ...(item.children ?? []).filter((hijo) => !hijo.fueraDelMvp).map((hijo) => hijo.to),
    ])
    .filter((ruta): ruta is string => Boolean(ruta)),
)

/**
 * ¿Esta dirección es de algo que hoy no se ofrece?
 *
 * Se compara por prefijo con la barra detrás, no con `startsWith` a secas:
 * `/app/ventas` no debe atrapar una hipotética `/app/ventasexpress`, y sí
 * tiene que atrapar `/app/ventas/clientes`.
 *
 * Salvo que el menú la ofrezca por su nombre, que gana siempre: una pantalla
 * puede haberse mudado de módulo sin cambiar de dirección.
 */
export function esRutaFueraDelMvp(ruta: string): boolean {
  if (OFRECIDAS.has(ruta)) return false
  return FUERA_DEL_MVP.some((base) => ruta === base || ruta.startsWith(base + '/'))
}

/**
 * Los módulos que hoy no se ofrecen por ninguna de sus pantallas.
 *
 * No es lo mismo que «tiene alguna pantalla escondida»: Nómina esconde el
 * organigrama y sigue estando en el riel, así que Nómina no está aquí. Un
 * módulo entra en esta lista solo cuando NINGUNA de sus rutas se ofrece.
 *
 * Se calcula del menú, como el resto: una lista escrita a mano es la que
 * alguien olvida el día que un módulo vuelve, y entonces el módulo estaría en
 * el riel y seguiría sin poder repartirse.
 *
 * Christopher lo pidió al ver la matriz de permisos: enseñaba los niveles de
 * cinco módulos que nadie puede abrir, y los enseñaba repartidos, así que quien
 * la leyera creería que Almacén trabaja en Despachos y que Ventas factura. La
 * pantalla decía una cosa y el menú otra. Mientras un módulo esté en obra, lo
 * abre solo administración y no sale en la matriz.
 */
export const MODULOS_EN_OBRA: ReadonlySet<string> = (() => {
  const conPantallaViva = new Set<string>()
  for (const ruta of OFRECIDAS) conPantallaViva.add(moduloDeRuta(ruta))
  return new Set(MODULO_POR_PREFIJO.map(([, modulo]) => modulo).filter((m) => !conPantallaViva.has(m)))
})()

export function esModuloEnObra(modulo: string): boolean {
  return MODULOS_EN_OBRA.has(modulo)
}
