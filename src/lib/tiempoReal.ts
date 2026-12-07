import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

/**
 * El sistema en vivo.
 *
 * Un solo canal escucha los cambios de la base y los traduce a "vuelve a pedir
 * estas consultas". Que sea uno solo y no uno por pantalla es lo que hace que
 * el tablero de compras se entere de que tesorería pagó, aunque quien mire el
 * tablero no haya abierto tesorería en su vida.
 *
 * No se usa el contenido del aviso, solo el hecho de que llegó. Aplicar la
 * fila recibida directamente a la caché sería más rápido y mucho más frágil:
 * casi todas estas pantallas leen vistas —saldos sumados del libro, el tablero
 * de compras, el resumen del panel— que no son la tabla que cambió. Pedir de
 * nuevo devuelve la verdad; parchear a mano devuelve una aproximación que se
 * va separando de ella sin avisar.
 */

/** Qué consultas quedan viejas cuando cambia cada tabla. */
const AFECTA: Record<string, string[][]> = {
  solicitudes_pedido: [['compras']],
  solicitud_renglones: [['compras']],
  cotizaciones: [['compras']],
  cotizacion_renglones: [['compras']],
  ordenes_compra: [['compras'], ['tesoreria']],
  orden_renglones: [['compras']],
  compras_bitacora: [['compras']],
  // Pedidos / Compras como en MGG: la misma fila es la SP y su OC, y la tocan
  // quien pide, el almacén y Compras, cada uno en su pantalla.
  compras_ordenes: [['pedidos']],
  compras_unidades_solicitantes: [['pedidos', 'unidades'], ['pedidos', 'catalogos']],
  // Fase 2: las cotizaciones mueven la comparativa y el score; el chat, su
  // hilo y el «💬 n» de las tarjetas.
  compras_ofertas: [['pedidos', 'ofertas'], ['pedidos', 'estadisticas-proveedores'], ['pedidos', 'reportes']],
  compras_mensajes: [['pedidos', 'mensajes']],
  // Fase 3: los abonos de un crédito y las cuentas del proveedor para pagarle.
  compras_abonos: [['pedidos', 'abonos'], ['pedidos', 'reportes']],
  proveedor_datos_pago: [['pedidos', 'datos-pago']],
  // Fase 4: cada recepción del almacén (la orden ya avisa por `compras_ordenes`)
  // y la evaluación al finalizar, que mueve el score de las cotizaciones.
  compras_recepciones: [['pedidos', 'recepciones'], ['pedidos', 'por-recibir']],
  compras_evaluaciones: [['pedidos', 'evaluaciones'], ['pedidos', 'estadisticas-proveedores']],
  // Fase 5a: los catálogos de «📒 Categorías» y el servicio directo.
  compras_categorias_servicio: [['pedidos', 'catalogos']],
  compras_tipos_servicio: [['pedidos', 'catalogos']],
  // Fase 5b: el reporte por renglón y el cierre diario cuentan también los
  // servicios directos, los abonos y las cotizaciones.
  compras_servicios_directos: [['pedidos', 'servicios-directos'], ['pedidos', 'reportes']],
  proveedores: [['proveedores']],

  // Maquinaria y taller. La orden de mantenimiento toca tres pantallas: la
  // ficha de la máquina, el historial de taller y —si el camión es propio— la
  // flota, donde se ve su semáforo antes de cargarlo. Y al cerrarla con
  // repuestos se descuenta del almacén, así que el inventario también queda
  // viejo.
  maquinaria: [['maquinaria'], ['vehiculos'], ['historial-maquina']],
  // Lo que se le monta a una maquina sale en dos sitios de la misma ficha: la
  // tarjeta de «que lleva encima» y su historia.
  maquina_agregados: [['agregados-maquina'], ['historial-maquina']],
  horometro_lecturas: [['maquinaria']],
  mantenimientos: [['maquinaria'], ['vehiculos']],
  mantenimiento_repuestos: [['maquinaria'], ['existencias'], ['existencias-totales']],
  vehiculos: [['vehiculos']],
  metodos_pago: [['metodos-pago']],

  // Una instrucción de pago vive entre los dos módulos: nace en la compra y se
  // salda en tesorería. Cualquiera de las dos pantallas queda vieja.
  instrucciones_pago: [['compras'], ['tesoreria']],

  // Recibir material cierra la compra, mueve las existencias y cambia lo que
  // vale el inventario en el panel, que se lee bajo la clave de tesorería.
  /*
    08/11/2026, fase 7 de «Almacén e Inventario como MGG»: las pantallas nuevas
    (el teléfono del almacenista, la pantalla principal de inventario, los
    almacenes con su valor y Salidas) leen además el total por artículo, la
    trazabilidad, los movimientos de un almacén y los históricos del teléfono.
    ['movimientos'] ya cubre el kardex, el resumen y los costos sugeridos.
  */
  inventario_movimientos: [
    ['movimientos'],
    ['existencias'],
    ['existencias-totales'],
    ['existencias-articulo'],
    ['historial-articulo'],
    ['movimientos-de-almacen'],
    ['telefono-reporte-stock'],
    ['telefono-historico-salidas'],
    ['telefono-historico-traslados'],
    ['compras'],
    ['tesoreria'],
    // El libro de cada tanque (`v_combustible_libro`) y sus saldos son este libro.
    ['combustible'],
  ],
  // Las formas de contar cuelgan del artículo y se escriben en la misma
  // transacción que él: `guardar_presentacion_de_articulo` toca las dos tablas.
  // Sin esta clave, quien tiene abierta una entrada mientras otro declara un
  // bidón sigue viendo solo el tambor hasta que recargue.
  articulos: [
    ['articulos'],
    ['existencias'],
    ['existencias-totales'],
    ['telefono-reporte-stock'],
    ['tesoreria'],
    ['presentaciones-articulo'],
  ],
  // ['almacenes'] cubre también «qué impide desactivar» del detalle (fase 6).
  // Un tanque es un almacén: su nombre, su capacidad y si está activo salen de aquí.
  almacenes: [
    ['almacenes'],
    ['existencias'],
    ['existencias-totales'],
    ['movimientos-de-almacen'],
    ['combustible'],
  ],
  // Cada paso de un traslado escribe en el libro —aceptar saca del origen,
  // recibir mete en el destino— y avisa. La lista de Transferencias lo sigue en
  // vivo, y Existencias también, porque lo que va de camino se ve ahí.
  traslados: [
    ['traslados'],
    ['existencias'],
    ['existencias-totales'],
    ['movimientos'],
    ['telefono-historico-traslados'],
    ['notificaciones'],
  ],
  // Una solicitud la pide uno y la aprueba otro, casi siempre con las dos
  // pantallas abiertas a la vez: sin esto, quien aprueba sigue viendo «por
  // aprobar» después de haberla aprobado desde el móvil.
  // 08/11/2026, fase 7: la tabla no estaba en la publicación de tiempo real y
  // estos avisos nunca llegaban; la migración de la fase 7 la agrega.
  solicitudes_salida: [
    ['solicitudes-salida'],
    ['existencias'],
    ['existencias-totales'],
    ['movimientos'],
    ['telefono-historico-salidas'],
    ['notificaciones'],
  ],
  /*
    Un préstamo lo entrega el teléfono («¿Retorna? SÍ») y lo devuelve otro día,
    a veces en parte. «🔄 Por retornar» del teléfono y Asignaciones lo siguen
    en vivo (08/11/2026, fase 7).
  */
  asignaciones_herramienta: [
    ['asignaciones'],
    ['asignables'],
    ['entregables'],
    ['telefono-por-retornar'],
    ['existencias'],
    ['existencias-totales'],
  ],
  // El nombre del dueño se pinta en los almacenes y en las máquinas: si alguien
  // registra a la gobernación mientras otro tiene abierto el formulario del
  // almacén, el desplegable tiene que ofrecerla sin recargar.
  propietarios: [['propietarios'], ['almacenes'], ['maquinaria']],

  cuentas_tesoreria: [['tesoreria']],
  // El libro alimenta también el centro de costos: cada egreso cambia el
  // gastado, el balance y el reparto de la torta. Sin esto, quien tenga la
  // pantalla abierta la sigue viendo con las cifras de antes del último pago.
  tesoreria_movimientos: [['tesoreria'], ['nomina'], ['ventas'], ['centro-costos']],
  presupuestos: [['centro-costos']],
  despachos_combustible: [['combustible'], ['existencias']],
  /*
    Combustible como Golden Touch (10/11/2026). El libro del tanque es una
    vista sobre `inventario_movimientos` (que ya avisa a ['combustible'] más
    abajo) y estas tablas le ponen los datos de Golden Touch: hora, equipo,
    autorizado, contador, horómetro, cuaderno. Quien mira el tanque desde la
    PC ve el surtido que acaban de cargar en el teléfono sin recargar.
  */
  combustible_mov_datos: [['combustible']],
  combustible_tanques: [['combustible'], ['almacenes']],
  combustible_catalogos: [['combustible']],
  combustible_cubicaciones: [['combustible']],
  combustible_conciliaciones: [['combustible']],
  motivos_despacho: [['combustible']],

  // Ventas cruza medio sistema: un despacho rebaja el patio, una factura entra
  // en la cobranza y un cobro escribe en el libro de tesorería. Dos personas
  // facturando a la vez tienen que ver la misma cola de notas por facturar, o
  // la segunda emite un papel por material que ya se facturó.
  clientes: [['clientes'], ['ventas']],
  precios_venta: [['precios-venta']],
  cotizaciones_venta: [['ventas']],
  cotizacion_venta_renglones: [['ventas']],
  notas_entrega: [['ventas'], ['existencias'], ['movimientos']],
  solicitudes_despacho: [['ventas']],
  fotos_de_carga: [['fotos-de-carga']],
  choferes: [['catalogo-transporte']],
  vehiculos_de_despacho: [['catalogo-transporte']],
  nota_entrega_renglones: [['ventas']],
  facturas_venta: [['ventas'], ['cobranza'], ['clientes']],
  factura_venta_renglones: [['ventas']],
  cobros_venta: [['ventas'], ['cobranza'], ['clientes'], ['tesoreria']],
  // Una nota de crédito baja lo que debe el cliente igual que un cobro, y si
  // devolvió material también mueve el patio.
  notas_credito: [['ventas'], ['cobranza'], ['clientes'], ['existencias'], ['movimientos']],

  // El parte de turno es la puerta por la que entra la piedra al patio: quien
  // esté mirando las existencias tiene que ver el material nuevo sin recargar,
  // porque de eso depende si puede despachar.
  frentes_explotacion: [['explotacion']],
  voladuras: [['explotacion']],
  produccion_turnos: [['explotacion'], ['existencias'], ['movimientos']],
  produccion_renglones: [['explotacion'], ['existencias']],

  // El pesaje y la guía los produce la garita y los consume ventas. Sin esto,
  // quien está armando la nota de despacho no ve el ticket que acaban de pesar.
  romana_tickets: [['despachos'], ['ventas']],
  guias_movilizacion: [['despachos'], ['ventas']],

  facturas_compra: [['facturas-compra'], ['compras'], ['tesoreria']],
  pagos_compra: [['facturas-compra'], ['tesoreria']],

  /*
    Los papeles de una compra los suben tres áreas distintas.

    Tesorería el comprobante del pago, almacén la nota de despacho, compras la
    factura. Los tres miran la misma compra a la vez —es cuando se está
    cerrando— y sin esto cada uno sube el suyo creyendo que los otros dos
    faltan.
  */
  compras_papeles: [['compras']],

  // El organigrama lo edita una persona y lo mira toda la empresa. Un cambio
  // de estructura que no llega deja a media plantilla viendo un jefe que ya no
  // lo es.
  organigrama_nodos: [['organigrama']],

  // Una incidencia de personal —un conflicto, una lesión— la abre quien la
  // presencia y la consulta RRHH. Aparece en la ficha del trabajador y en el
  // tablero de nómina.
  incidencias_personal: [['nomina'], ['incidencias']],
  incidencia_participantes: [['nomina'], ['incidencias']],

  prestaciones_corte: [['prestaciones']],
  prestaciones_depositos: [['prestaciones']],
  prestaciones_intereses: [['prestaciones']],
  prestaciones_anticipos: [['prestaciones'], ['tesoreria']],
  prestaciones_liquidaciones: [['prestaciones'], ['tesoreria'], ['nomina']],

  // El tabulador decide sueldos: al tocarlo cambia la lista de quién está
  // desfasado, y con ella el botón de sincronizar. Va en las dos claves porque
  // el personal también muestra el cargo que sale de aquí.
  nomina_tabulador: [['tabulador'], ['nomina']],

  empleados: [['nomina'], ['tabulador']],
  nomina_periodos: [['nomina']],
  nomina_recibos: [['nomina']],
  nomina_recibo_lineas: [['nomina']],
  nomina_novedades: [['nomina']],
  nomina_novedades_montos: [['nomina']],
  nomina_parametros: [['nomina']],

  // Quitarle un rol a alguien tiene que llegarle a esa persona sin que
  // recargue: hasta que no se refresque su menú, sigue viendo pantallas a las
  // que ya no debería llegar. La base ya le dice que no, pero la pantalla
  // todavía se las ofrece.
  roles: [['roles'], ['mis-permisos']],
  rol_permisos: [['rol-permisos'], ['mis-permisos']],
  usuarios_roles: [['usuarios'], ['mis-roles'], ['mis-permisos']],

  // El RIF y el domicilio salen impresos en lo que emite el sistema: quien
  // tenga un recibo a medias en otra pestaña debe verlos corregidos sin
  // recargar. Y un documento que alguien acaba de cargar tiene que aparecerle
  // a quien lo está buscando en ese momento.
  empresa: [['empresa']],
  empresa_documentos: [['documentos-legales']],

  // La auditoría se mira mientras algo está pasando: quien la tiene abierta
  // investigando no debería tener que recargar para ver el movimiento que
  // acaba de ocurrir. El reenvío respeta las políticas, así que solo le llega
  // a la administración.
  auditoria: [['auditoria']],

  notificaciones: [['notificaciones']],
  notificaciones_leidas: [['notificaciones']],
  tasas_cambio: [['tasas'], ['tasa-vigente']],
  perfiles: [['perfiles'], ['usuarios']],
  delivery_pedidos: [['pedidos']],
}

/**
 * Cuánto se espera antes de refrescar.
 *
 * Una sola acción escribe en varias tablas dentro de la misma transacción:
 * recepcionar una compra toca el movimiento de inventario, la orden y la
 * bitácora. Sin esta pausa llegarían tres avisos y la pantalla pediría los
 * datos tres veces seguidas. Un cuarto de segundo no se percibe y convierte la
 * ráfaga en una sola recarga.
 */
const ESPERA_MS = 250

/** Cada cuánto se comprueba que el socket sigue vivo. */
const LATIDO_MS = 5_000

export type EstadoTiempoReal = 'conectando' | 'en-vivo' | 'sin-conexion'

export function useTiempoReal(): EstadoTiempoReal {
  const qc = useQueryClient()
  const [estado, setEstado] = useState<EstadoTiempoReal>('conectando')

  useEffect(() => {
    const pendientes = new Set<string>()
    let temporizador: ReturnType<typeof setTimeout> | undefined
    let suscrito = false

    const refrescar = () => {
      temporizador = undefined

      // Se juntan las claves de todas las tablas de la ráfaga y se quitan las
      // repetidas: dos tablas que afectan a "compras" no la piden dos veces.
      const claves = new Map<string, string[]>()
      for (const tabla of pendientes) {
        for (const clave of AFECTA[tabla] ?? []) claves.set(clave.join('|'), clave)
      }
      pendientes.clear()

      for (const clave of claves.values()) {
        void qc.invalidateQueries({ queryKey: clave })
      }
    }

    const anotar = (tabla: string) => {
      pendientes.add(tabla)
      if (temporizador) clearTimeout(temporizador)
      temporizador = setTimeout(refrescar, ESPERA_MS)
    }

    const canal = supabase.channel('cambios-del-sistema')

    for (const tabla of Object.keys(AFECTA)) {
      canal.on('postgres_changes', { event: '*', schema: 'public', table: tabla }, () =>
        anotar(tabla),
      )
    }

    canal.subscribe((situacion) => {
      if (situacion === 'SUBSCRIBED') {
        suscrito = true
        setEstado('en-vivo')
        // Al reconectar después de un corte, lo que hay en pantalla puede ser
        // de hace rato. Se pide todo de nuevo una vez: los avisos que
        // ocurrieron mientras el socket estaba caído no van a llegar nunca.
        void qc.invalidateQueries()
        return
      }

      if (situacion === 'CHANNEL_ERROR' || situacion === 'TIMED_OUT' || situacion === 'CLOSED') {
        suscrito = false
        setEstado('sin-conexion')
      }
    })

    /*
      El canal no basta para saber si seguimos en vivo.

      Cuando se cae la red, el canal no cambia de estado hasta que vence su
      propio latido —medio minuto largo—, y durante ese rato la pantalla jura
      estar al día mientras ya no le llega nada. El socket sí lo sabe antes.
      Se comprueban las dos cosas, más el aviso del sistema operativo, que es
      inmediato: en un frente de cantera la señal se va cada tanto y quien
      mira los saldos tiene que enterarse enseguida, no medio minuto después.
    */
    const revisar = () => {
      const enLinea = navigator.onLine && supabase.realtime.isConnected()
      setEstado(enLinea && suscrito ? 'en-vivo' : enLinea ? 'conectando' : 'sin-conexion')
    }

    const latido = setInterval(revisar, LATIDO_MS)
    window.addEventListener('online', revisar)
    window.addEventListener('offline', revisar)

    return () => {
      if (temporizador) clearTimeout(temporizador)
      clearInterval(latido)
      window.removeEventListener('online', revisar)
      window.removeEventListener('offline', revisar)
      void supabase.removeChannel(canal)
    }
  }, [qc])

  return estado
}
