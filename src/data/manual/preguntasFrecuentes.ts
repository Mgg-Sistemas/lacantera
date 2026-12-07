import type { PreguntaFrecuente } from './tipos'

export const PREGUNTAS_FRECUENTES: PreguntaFrecuente[] = [
  {
    id: 'qa-retencion-post-pago',
    pregunta: '¿Qué hago si una compra ya se pagó y después me piden el comprobante de retención?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Emita la retención con normalidad. El sistema detecta automáticamente que la compra ya fue pagada al 100% y la coloca en «Reintegros pendientes» para rastrear la devolución de los fondos.',
    causaRaiz:
      'Ocurre cuando el pago se liquidó íntegramente al proveedor sin deducir el porcentaje tributario previo. Como el impuesto debe enterarse obligatoriamente al SENIAT, el proveedor tiene la obligación legal de reintegrar ese monto a la empresa.',
    accionSolucion:
      '1. Vaya a Administración › Retenciones › «Facturas por retener» y emita el comprobante R14.\n2. El sistema lo marcará como «Reintegro pendiente» y comenzará a contar los días en espera.\n3. Entregue el comprobante PDF al proveedor.\n4. Cuando el proveedor transfiera el dinero, vaya a «Reintegros pendientes» y pulse «Registrar reintegro» indicando la cuenta de tesorería donde ingresó el dinero.',
    rutaRecomendada: '/app/retenciones?tab=reintegros',
    textoRuta: 'Ver reintegros pendientes',
    palabrasClave: ['reintegro', 'ya pagada', 'postpago', 'retencion', 'devolucion', 'proveedor'],
  },
  {
    id: 'qa-retencion-nota-entrega',
    pregunta: '¿Por qué el sistema no me deja emitir retención sobre una Nota de Entrega?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Las retenciones fiscales de IVA e ISLR aplican exclusivamente a FACTURAS legales. Las notas de entrega no causan retención tributaria ante el SENIAT.',
    causaRaiz:
      'La Providencia SNAT/2026/00093 (G.O. 43.484) y la Ley del IVA establecen taxativamente que los agentes de retención solo practican retención sobre documentos con número de control y factura fiscal formal. Retener sobre una nota de entrega generaría un archivo TXT rechazado por el portal del SENIAT.',
    accionSolucion:
      '1. Si el proveedor debe emitir factura, solicítele la factura fiscal con su número de control.\n2. Al recibirla, edite la orden de compra o el registro del documento cambiando el tipo de comprobante de NOTA_ENTREGA a FACTURA.\n3. Una vez guardado como Factura, aparecerá de inmediato en la cola de retenciones.',
    rutaRecomendada: '/app/compras',
    textoRuta: 'Ir a Compras',
    palabrasClave: ['nota de entrega', 'factura', 'seniat', 'bloqueo', 'gaceta', '43.484'],
  },
  {
    id: 'qa-tasa-lunes-bancario',
    pregunta: '¿Por qué hoy no hay tasa BCV del día si es lunes o feriado bancario?',
    area: 'TESORERIA_TASAS',
    respuestaCorta:
      'En feriados bancarios de la SUDEBAN y fines de semana, el BCV no emite rueda cambiaria. El sistema toma automáticamente la tasa anticipada publicada para el siguiente día hábil o mantiene la tasa vigente oficial.',
    causaRaiz:
      'El calendario oficial de feriados bancarios de la SUDEBAN (incluyendo San José, Corpus Christi, Día de la Chiquinquirá, etc.) suspende las mesas de dinero. Por normativa del BCV, la última tasa fijada rige durante todo el período no hábil.',
    accionSolucion:
      'El sistema está programado con el calendario oficial de SUDEBAN. No se requiere ninguna acción manual. En la barra superior verá la pastilla indicando «feriado» y el sistema operará con total normalidad para conversiones y cálculos.',
    rutaRecomendada: '/app/tasas',
    textoRuta: 'Consultar Tasas de Cambio',
    palabrasClave: ['feriado', 'sudeban', 'lunes bancario', 'tasa', 'bcv', 'festivo'],
  },
  {
    id: 'qa-anular-comprobante-r14',
    pregunta: '¿Puedo reutilizar el número de un comprobante de retención anulado?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'No. El número correlativo de 14 dígitos (R14) es de asignación estricta y única. Al anular un comprobante, ese correlativo se quema y se conserva en el historial con el motivo registrado.',
    causaRaiz:
      'El Artículo 18 de la G.O. 43.484 exige que la numeración sea consecutiva e ininterrumpida. Si se reutilizara un número, el portal del SENIAT rechazaría la declaración por duplicidad de correlativo.',
    accionSolucion:
      'Si un comprobante fue emitido con errores materiales:\n1. Vaya a «Libro fiscal» y pulse «Anular» ingresando la justificación.\n2. Emita un nuevo comprobante para la factura; el sistema le asignará el siguiente correlativo libre.\n3. Ambos números constarán en el libro para tranquilidad de cualquier auditoría fiscal.',
    rutaRecomendada: '/app/retenciones?tab=libro',
    textoRuta: 'Abrir Libro Fiscal',
    palabrasClave: ['anular', 'reutilizar', 'correlativo', 'r14', 'seniat', 'auditoria'],
  },
  {
    id: 'qa-despacho-por-completar',
    pregunta: '¿Por qué una cotización despachada queda en estado «Por completar» en Facturación?',
    area: 'FACTURACION_VENTAS',
    respuestaCorta:
      'Porque una cotización solo estima lo que el cliente desea comprar; el despacho real depende de las toneladas exactas pesadas en la báscula de romana.',
    causaRaiz:
      'En cantera, un camión puede pedir 15 toneladas de piedra pero cargar 15.42 tn según la báscula. Si el sistema facturara a ciegas la cotización, se generarían descuadres inmediatos de existencias y dinero.',
    accionSolucion:
      'Cuando el camión pasa por romana:\n1. El operador ingresa a Facturación › Notas de Despacho.\n2. Pulsa «Completar datos» en el despacho pendiente.\n3. Registra el peso bruto, la tara, el chofer y la placa.\n4. Al guardar, se asienta la Nota de Despacho con la cifra real y se descuenta el inventario.',
    rutaRecomendada: '/app/facturacion/notas-entrega',
    textoRuta: 'Ver Notas de Despacho',
    palabrasClave: ['cotizacion', 'por completar', 'bascula', 'romana', 'peso', 'toneladas'],
  },
  {
    id: 'qa-surtir-maquina-inactiva',
    pregunta: '¿Por qué no puedo surtir combustible a un equipo que está en la mina?',
    area: 'COMBUSTIBLE_MAQUINAS',
    respuestaCorta:
      'El surtidor de combustible solo admite despachar a equipos marcados como OPERATIVOS. Los equipos en taller, dados de baja o en mantenimiento no pueden recibir combustible directo.',
    causaRaiz:
      'Regla de control interno para prevenir desvío o fugas de diésel cargado a maquinarias paradas.',
    accionSolucion:
      '1. Verifique en Maquinaria el estado del equipo.\n2. Si la máquina fue reparada y reincorporada al frente de trabajo, el jefe de taller debe cambiar su estatus a «Operativa».\n3. Si el combustible se usó para una planta auxiliar o transporte externo, regístrelo bajo el catálogo correspondiente (Planta o Acarreo interno) en lugar de maquinaria.',
    rutaRecomendada: '/app/maquinaria',
    textoRuta: 'Ir a Maquinaria',
    palabrasClave: ['combustible', 'surtidor', 'diesel', 'inactiva', 'taller', 'operativa'],
  },
  {
    id: 'qa-descargar-txt-seniat-error',
    pregunta: '¿Qué columnas exige el SENIAT en el archivo TXT de retenciones de IVA?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'El SENIAT exige exactamente 16 campos separados por tabuladores, incluyendo RIF del agente, período, fecha de factura, tipo de operación, tipo de documento, RIF del proveedor, número de factura, número de control, total, base, alícuota y monto retenido.',
    causaRaiz:
      'El formato TXT del SENIAT es rígido y automatizado. Cualquier campo con comas en lugar de puntos, o con tabuladores de más o de menos, genera error inmediato de carga en el portal tributario.',
    accionSolucion:
      'Nuestro módulo exporta el formato oficial verificado contra el validador del SENIAT. Solo ingrese a Retenciones › «Reportes y SENIAT (TXT)», escriba el período AAAAMM y descargue el archivo listo para subir.',
    rutaRecomendada: '/app/retenciones?tab=reportes',
    textoRuta: 'Generar TXT SENIAT',
    palabrasClave: ['columnas', '16 campos', 'validador', 'txt', 'seniat', 'iva'],
  },
  {
    id: 'qa-reintegro-otra-cuenta',
    pregunta: '¿Qué ocurre si el proveedor devuelve el reintegro en una cuenta bancaria distinta a la que se le pagó?',
    area: 'TESORERIA_TASAS',
    respuestaCorta:
      'No hay ningún problema. El modal «Registrar reintegro» permite seleccionar con total libertad cualquiera de las cuentas activas de la empresa (Banesco, Mercantil, Tesoro, Binance o Caja).',
    causaRaiz:
      'Muchos proveedores no pueden devolver por el mismo banco por límites diarios o disponibilidad de fondos.',
    accionSolucion:
      'Al pulsar «Registrar reintegro» en la fila correspondiente, elija en el desplegable la cuenta que efectivamente recibió el depósito o transferencia y asiente el número de referencia bancaria.',
    rutaRecomendada: '/app/retenciones?tab=reintegros',
    textoRuta: 'Ver Reintegros',
    palabrasClave: ['cuenta bancaria', 'reintegro', 'tesoreria', 'banco', 'transferencia'],
  },
  {
    id: 'qa-recepcion-parcial-inventario',
    pregunta: '¿Qué pasa si el proveedor trajo menos material del que dice la orden de compra?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Debe marcar «Recepción parcial». Ingrese la cantidad real recibida en almacén; el sistema mantendrá la orden como RECIBIDA_PARCIAL hasta que llegue el resto del pedido.',
    causaRaiz:
      'Confirmar la recepción total sin haber descargado el material completo distorsiona las existencias físicas y autoriza pagos por mercancía inexistente.',
    accionSolucion:
      '1. Diríjase a Inventario › Solicitudes de pedido › Recepciones.\n2. Pulse «Recibir» sobre la orden.\n3. Active «Recepción parcial» e ingrese la cantidad medida en patio.\n4. Cuando el proveedor entregue el remanente, repita el proceso para completar la orden.',
    rutaRecomendada: '/app/inventario/solicitudes',
    textoRuta: 'Ir a Recepciones',
    palabrasClave: ['recepcion parcial', 'faltante', 'inventario', 'almacen', 'orden'],
  },
  {
    id: 'qa-nomina-banco-tesoro-error-cuenta',
    pregunta: '¿Por qué el archivo de nómina del Banco del Tesoro rechaza a un trabajador?',
    area: 'NOMINA_PERSONAL',
    respuestaCorta:
      'Las cuentas del Banco del Tesoro deben tener obligatoriamente 20 dígitos y comenzar con los cuatro dígitos 0163. Si el trabajador tiene cuenta de otro banco, se debe pagar por transferencia interbancaria separada.',
    causaRaiz:
      'La plantilla de pago masivo del Tesoro (0163) solo procesa transferencias directas entre clientes del mismo banco.',
    accionSolucion:
      '1. Revise en la ficha del trabajador que el número de cuenta no tenga espacios, guiones ni falte ningún dígito.\n2. Asegúrese de que el código inicial sea 0163.\n3. Vuelva a generar el archivo de dispersión desde Nómina › Procesos.',
    rutaRecomendada: '/app/nomina/personal',
    textoRuta: 'Fichas de Personal',
    palabrasClave: ['banco del tesoro', '0163', 'cuenta', 'nomina', 'rechazo', 'error'],
  },
  {
    id: 'qa-diferencial-cambiario-debito',
    pregunta: '¿Cómo registro la diferencia si el cliente cotizó a una tasa y pagó días después a otra tasa BCV superior?',
    area: 'FACTURACION_VENTAS',
    respuestaCorta:
      'Emita una Nota de Débito fiscal por diferencial cambiario. La Providencia SNAT/2026/00093 establece que toda variación cambiaria entre la emisión y el cobro efectivo debe asentarse mediante Nota de Débito.',
    causaRaiz:
      'Las cotizaciones y notas de entrega se fijan en divisas pero su equivalente en bolívares fluctúa según la tasa oficial del BCV. Cuando el cliente cancela en bolívares a una tasa mayor, se genera una base gravable adicional de IVA que debe declararse ante el SENIAT.',
    accionSolucion:
      '1. Ingrese a Facturación › Notas de Débito.\n2. Seleccione la venta o factura original del cliente.\n3. El sistema calcula de inmediato el diferencial cambiario exacto (Tasa de cobro vs Tasa de origen).\n4. Pulse «Emitir Nota de Débito» para generar el documento fiscal y asentar el cobro definitivo.',
    rutaRecomendada: '/app/facturacion/notas-debito',
    textoRuta: 'Ir a Notas de Débito',
    palabrasClave: ['diferencial cambiario', 'nota de debito', 'tasa bcv', 'cambio', 'facturacion', 'ajuste'],
  },
  {
    id: 'qa-romana-tara-descuadre',
    pregunta: '¿Qué hacer si un camión llega a la báscula de romana con una tara muy diferente a la de su registro histórico?',
    area: 'ROMANA_DESPACHOS',
    respuestaCorta:
      'Pese siempre la tara real del camión al vacío antes de autorizar la carga. La tara del registro es solo referencial; la tara del ticket debe ser la pesada física del día.',
    causaRaiz:
      'El peso al vacío de una gandola o volqueta cambia constantemente según la cantidad de diésel en su tanque (hasta 400 kg de variación), si lleva caucho de repuesto, herramientas en la caja, barro acumulado en el chasis o si cambió de batea.',
    accionSolucion:
      '1. En Romana › Nueva Pesada, coloque el camión vacío en la plataforma de la báscula.\n2. Capture el peso estable como «Peso Tara».\n3. Autorice el pase al patio de carga de áridos (arena, grava o piedra).\n4. Al regresar cargado, capture el «Peso Bruto».\n5. El sistema restará: Bruto − Tara = Peso Neto real exacto a facturar.',
    rutaRecomendada: '/app/control-despacho',
    textoRuta: 'Ir a Romana y Pesaje',
    palabrasClave: ['tara', 'peso vacio', 'romana', 'bascula', 'camion', 'descuadre', 'bruto', 'neto'],
  },
  {
    id: 'qa-combustible-horometro-menor',
    pregunta: '¿Por qué el sistema no me deja registrar un horómetro menor al anterior en el surtidor?',
    area: 'COMBUSTIBLE_MAQUINAS',
    respuestaCorta:
      'El horómetro de una máquina es un contador progresivo unidireccional. Si marca menos que el último registro, se considera un error tipográfico o una inconsistencia mecánica.',
    causaRaiz:
      'Un equipo pesado no puede retroceder sus horas de trabajo. Permitir valores menores rompería el cálculo de rendimiento de combustible (litros consumidos por hora operada) y la planificación de mantenimiento de filtros y aceite.',
    accionSolucion:
      '1. Revise físicamente el reloj horómetro en la cabina de la máquina y confirme el número.\n2. Si el operador anterior anotó mal una cifra (ej. escribió 5200 en lugar de 5020), solicite al Administrador la corrección del registro previo con motivo justificado.\n3. Si el reloj horómetro fue reemplazado por daño, regístrelo en Maquinaria › «Sustitución de Horómetro» para iniciar nuevo ciclo.',
    rutaRecomendada: '/app/combustible',
    textoRuta: 'Ir a Surtidor de Combustible',
    palabrasClave: ['horometro', 'surtidor', 'diesel', 'contador', 'maquina', 'bloqueo'],
  },
  {
    id: 'qa-facturacion-consolidar-notas',
    pregunta: '¿Puedo emitir una sola Factura fiscal que agrupe varias Notas de Entrega de un cliente?',
    area: 'FACTURACION_VENTAS',
    respuestaCorta:
      'Sí. La normativa tributaria y el sistema permiten la consolidación periódica (semanal o quincenal) de notas de entrega en una factura resumen fiscal única.',
    causaRaiz:
      'Clientes de construcción o contratistas despachan decenas de viajes de agregados al día. Emitir una factura por cada camión colapsaría los talonarios fiscales autorizados.',
    accionSolucion:
      '1. Vaya a Facturación › Notas de Entrega.\n2. Filtre por el cliente deseado y seleccione las notas que se van a consolidar.\n3. Pulse «Facturar seleccionadas».\n4. El sistema generará una sola factura fiscal con el total consolidado y listará en el cuerpo o anexo los números de notas de entrega amparadas.',
    rutaRecomendada: '/app/facturacion',
    textoRuta: 'Ir a Facturación',
    palabrasClave: ['consolidar', 'agrupar', 'notas de entrega', 'factura', 'viajes', 'seniat'],
  },
  {
    id: 'qa-alimentacion-doble-comida',
    pregunta: '¿Por qué el sistema bloquea registrar dos veces a un trabajador en el mismo turno de comida?',
    area: 'NOMINA_PERSONAL',
    respuestaCorta:
      'Por control de raciones y auditoría del comedor. Cada trabajador tiene derecho a una sola comida por turno (desayuno, almuerzo o cena).',
    causaRaiz:
      'Evitar cobros dobles por parte del concesionario de cocina y asegurar que las porciones alcancen para todos los frentes de trabajo de la mina.',
    accionSolucion:
      '1. Si el trabajador necesita retirar comida para un compañero en tajo lejano, debe seleccionarse el trabajador destinatario real mediante su cédula o código QR del carnet.\n2. Si hubo un error de selección en el escáner, el encargado del comedor puede anular la marcación errónea en los primeros 10 minutos desde el menú «Registros del Turno».',
    rutaRecomendada: '/app/alimentacion',
    textoRuta: 'Ir a Comedor y Alimentación',
    palabrasClave: ['comedor', 'comida', 'racion', 'doble plato', 'almuerzo', 'asistencia'],
  },
  {
    id: 'qa-alertas-vencimiento-administracion',
    pregunta: '¿Con cuántos días de anticipación avisa el sistema sobre vencimientos de documentos legales y pólizas?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'El sistema emite alertas automáticas y notificaciones sonoras a los 60 días, 30 días, 15 días y al momento de vencerse el documento o permiso.',
    causaRaiz:
      'En minería, renovar el RIF, las pólizas de responsabilidad civil, permisos de servidumbre o solvencias parafiscales (FAOV/INCES) toma semanas ante las instituciones públicas.',
    accionSolucion:
      '1. En el módulo de Administración › Documentos y Permisos, verá la columna «Semáforo de Vigencia».\n2. Verde: Vigente (>60 días).\n3. Amarillo: Próximo a vencer (<30 días).\n4. Rojo: Crítico o Vencido.\n5. Al renovar el documento, pulse «Renovar», cargue el nuevo PDF y fije la nueva fecha de vigencia.',
    rutaRecomendada: '/app/administracion',
    textoRuta: 'Ir a Documentos y Permisos',
    palabrasClave: ['vencimiento', 'permisos', 'rif', 'polizas', 'alertas', 'administracion'],
  },
  {
    id: 'qa-almacen-finiquito-herramientas',
    pregunta: '¿Cómo registrar la devolución de herramientas y equipos asignados a un trabajador que se retira?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Desde Asignaciones › Ficha de Trabajador, seleccione los equipos activos y pulse «Procesar devolución». Los ítems reingresan de inmediato al stock del almacén.',
    causaRaiz:
      'Antes de liquidar prestaciones en Nómina, Almacén debe certificar el finiquito de herramientas (radios, cascos, botas, llaves de impacto, arneses) para evitar pérdidas patrimoniales.',
    accionSolucion:
      '1. Vaya a Asignaciones e ingrese la cédula del trabajador.\n2. Revise la lista de activos en custodia.\n3. Verifique el estado físico y pulse «Devolver al Almacén» indicando si está operativo o para desincorporación.\n4. El sistema emite el comprobante de Solvencia de Materiales para el expediente de Recursos Humanos.',
    rutaRecomendada: '/app/asignaciones',
    textoRuta: 'Ver Asignaciones de Personal',
    palabrasClave: ['herramientas', 'devolucion', 'finiquito', 'equipos', 'almacen', 'solvencia'],
  },
  {
    id: 'qa-cubicacion-bancos-tajo',
    pregunta: '¿Cómo se cruzan los metros cúbicos cubicados en el tajo con las toneladas pesadas en romana?',
    area: 'EXPLOTACION_MINA',
    respuestaCorta:
      'Se multiplican los metros cúbicos (m³) por la densidad específica del material (ej. 1.6 tn/m³ para arena lavada, 1.8 tn/m³ para piedra picada) y se ajusta con el factor de esponjamiento.',
    causaRaiz:
      'En banco la roca está compacta (volumen en banco); al volarla y triturarla, el volumen aumenta por los huecos de aire (volumen suelto). Sin este cálculo, la producción teórica de mina nunca cuadra con los tickets de báscula.',
    accionSolucion:
      '1. En Mina › Producción, ingrese la cota inicial y final del banco extraído.\n2. Seleccione el tipo de material para cargar su densidad estándar de laboratorio.\n3. El sistema proyectará las toneladas métricas esperadas y las comparará contra el total de toneladas efectivamente pesadas en los tickets de romana del período.',
    rutaRecomendada: '/app/explotacion',
    textoRuta: 'Ir a Mina y Producción',
    palabrasClave: ['cubicacion', 'toneladas', 'metros cubicos', 'densidad', 'tajo', 'esponjamiento', 'romana'],
  },
  {
    id: 'qa-hacer-solicitud-pedido',
    pregunta: '¿Cómo hacer una Solicitud de Pedido (SP) paso a paso?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Entre a Pedidos / Compras, pulse «+ Nueva solicitud», indique unidad solicitante, urgencia, productos/cantidades y guarde. Si Almacén general participa en revisión, confirmará primero qué tiene en stock antes de pasar el faltante a Compras.',
    causaRaiz:
      'Unificar todas las peticiones en Pedidos evita comprar repuestos que ya existen en depósito y conserva trazabilidad desde quien pide hasta quien recibe.',
    accionSolucion:
      '1. Vaya a Solicitud de pedido (/app/pedidos) y presione «+ Nueva solicitud».\n2. Indique unidad/máquina o frente destino, si es urgente, motivo y agregue cada ítem del catálogo (o uno temporal si aún no existe) con su cantidad.\n3. Al guardar, si requiere revisión de almacén, aparecerá en «Revisión Almacén». El almacén despacha lo que ya posee y solo la columna «A comprar» sigue hacia Compras.',
    rutaRecomendada: '/app/pedidos',
    textoRuta: 'Ir a Solicitudes de Pedido',
    palabrasClave: ['solicitud de pedido', 'sp', 'nueva solicitud', 'pedir', 'requisicion', 'compras', 'almacen'],
  },
  {
    id: 'qa-avanzar-flujo-compras',
    pregunta: '¿Cómo avanza una compra desde Solicitud hasta Finalizada en el flujo de Compras?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'El circuito pasa por 6 etapas: Solicitud (Revisión Almacén / Aprobación SP) → Cotización y selección de oferta (OC creada) → Aprobación de OC → Método y pago/crédito → Confirmación de retiro y recepción en almacén → Finalización con factura y evaluación.',
    causaRaiz:
      'Cada cambio de estado habilita únicamente los botones válidos de esa etapa para impedir pagar sin aprobación o recibir sin orden emitida.',
    accionSolucion:
      '1. En «✉ Solicitudes de Pedido», apruebe la SP («Aprobar Solicitud de Pedido»).\n2. Cargue una o varias cotizaciones en «Ofertas y comparativa» y elija ganador (o reparta por producto) para generar la OC.\n3. Quien aprueba OC pulsa «✔ Aprobar OC».\n4. Indique condición/método («💳 Indicar método de pago / Enviar para Pagar») o marque «💵 Marcar pagada» / abonos en crédito.\n5. Pulse «🚚 Confirmar retiro» para habilitar Delivery/Carga pesada o marcar entrega del proveedor, y luego confirme recepción en Inventario › Recepciones.\n6. Con recepción y pago completos, pulse «✓ Finalizar orden» evaluando al proveedor.',
    rutaRecomendada: '/app/pedidos',
    textoRuta: 'Abrir Pedidos y Compras',
    palabrasClave: ['flujo de compras', 'avanzar', 'etapas', 'orden de compra', 'oc', 'aprobar', 'finalizar'],
  },
  {
    id: 'qa-escoger-proveedor-multiproveedor',
    pregunta: '¿Cómo escoger un proveedor o repartir una compra en modalidad multi-proveedor?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Cargue las cotizaciones de cada proveedor (indicando tasa BCV, USDT o USD efectivo). Luego puede aceptar una oferta completa para toda la orden, o pulsar «🧩 Asignar por producto (multi-proveedor)» para dividir ítems y generar una sub-OC por proveedor.',
    causaRaiz:
      'Es habitual que un proveedor tenga mejor precio en filtros y otro en lubricantes o correas. Dividir por renglón optimiza costos sin perder el vínculo con la solicitud original.',
    accionSolucion:
      '1. Con la SP aprobada, abra el detalle de la orden y cargue al menos dos ofertas con «Agregar oferta» (incluya tasa, marcas, IVA y adjuntos).\n2. En el panel «Ofertas y comparativa», revise precios equivalentes en Bs y USD.\n3. Para compra única: pulse aceptar en la oferta ganadora, elija marca si hubo varias y escriba el motivo de elección.\n4. Para compra dividida: pulse «🧩 Asignar por producto (multi-proveedor)», seleccione cada proveedor y marque los ítems que se le comprarán. El sistema crea automáticamente sub-órdenes independientes por proveedor conservando el historial en la orden madre.',
    rutaRecomendada: '/app/pedidos',
    textoRuta: 'Ver comparativa en Pedidos',
    palabrasClave: ['multiproveedor', 'multi-proveedor', 'cotizacion', 'ofertas', 'escoger proveedor', 'sub-oc', 'comparativa'],
  },
  {
    id: 'qa-reintentar-corregir-error-compras',
    pregunta: '¿Cómo reintentar, devolver o corregir una orden si hubo un error en Compras o el proveedor falló?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'No es necesario borrar ni crear todo desde cero: según la etapa, la orden ofrece «✎ Editar OC (todo)», «↩ Re-elegir oferta», «⚠ Proveedor desistió», «✎ Modificar OC / Editar método de pago» o «🔄 Reelegir transporte».',
    causaRaiz:
      'Cambios de precio, errores de tasa, falta de stock del proveedor o fallos al cargar método/transporte requieren corregir sobre la misma trazabilidad auditada.',
    accionSolucion:
      '• Antes de aprobar la SP: use «✎ Editar orden» o «Cancelar orden».\n• Con la OC creada sin aprobar: pulse «✎ Editar OC (todo)» para ajustar ítems/precios/IVA/IGTF, «↩ Re-elegir oferta» para volver a las cotizaciones, o «⚠ Proveedor desistió» si no cumplió (deja la orden libre para otro).\n• Ya aprobada (sin pagos ni recepción): «✎ Modificar OC» la devuelve a aprobación si cambia proveedor/condición, o «💳 Editar método de pago / datos» corrige cuenta, documento o retenciones; «⊘ Anular OC» la cancela.\n• Si erró el vehículo de retiro (antes de recibir): use «🔄 Reelegir transporte».\n• Si llegó menos material físico en almacén: registre «Recepción parcial» y complete la entrega pendiente cuando llegue el resto.',
    rutaRecomendada: '/app/pedidos',
    textoRuta: 'Ir a Pedidos / Compras',
    palabrasClave: ['reintentar', 'error', 'corregir', 'desistio', 're-elegir', 'anular', 'modificar oc', 'devolver'],
  },
  {
    id: 'qa-indicar-delivery-retiro-o-domicilio',
    pregunta: '¿Cómo indicarle a Delivery que un pedido ya puede ser retirado, o si lo entrega el proveedor a domicilio?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Dentro de la Orden de Compra, en el bloque amarillo «Esperando confirmación de retiro» (o en el botón «🚚 Confirmar retiro»), elija «🛵 Delivery» (Moto Delivery o Motocarga), «🚚 Carga pesada» o «🏠 Con entrega a domicilio».',
    causaRaiz:
      'Para evitar viajes en vano de motorizados o camiones, Delivery y Carga Pesada solo ven la orden cuando el pago (o contra entrega / crédito) está listo y Compras confirma que el proveedor ya preparó el paquete.',
    accionSolucion:
      '1. Abra la OC en «🧾 Órdenes de Compra».\n2. Pulse «🚚 Confirmar retiro».\n3. Seleccione quién entrega:\n   • «🛵 Delivery» (elija Moto Delivery o Motocarga): aparece de inmediato en /app/delivery.\n   • «🚚 Carga pesada»: aparece exclusivamente en /app/carga-pesada.\n   • «🏠 Con entrega a domicilio»: indica que el proveedor la lleva directo; NO se envía a las colas de Delivery ni Carga Pesada.\n4. Elija el almacén destino de recepción y envíe si desea el mensaje de WhatsApp generado.',
    rutaRecomendada: '/app/delivery',
    textoRuta: 'Abrir Panel Delivery',
    palabrasClave: ['delivery', 'retiro', 'confirmar retiro', 'domicilio', 'proveedor entrega', 'motocarga', 'moto'],
  },
  {
    id: 'qa-cambiar-delivery-moto-a-carga-pesada',
    pregunta: '¿Cómo cambiar una orden de Delivery (Moto) a Carga Pesada o viceversa?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Abra el detalle de la Orden de Compra y en la tarjeta de modalidad de entrega pulse «🔄 Reelegir transporte» (disponible mientras la orden no haya sido recibida en almacén ni cerrada/anulada).',
    causaRaiz:
      'Un pedido pensado para motorizado puede resultar más pesado o voluminoso al momento de facturar o embalar, requiriendo camioneta o camión de Carga Pesada.',
    accionSolucion:
      '1. Ingrese a la OC desde Pedidos (/app/pedidos) con usuario autorizado para confirmar retiro.\n2. En el bloque superior de «Modalidad de entrega / Retiro confirmado», pulse «🔄 Reelegir transporte».\n3. Cambie entre «🛵 Delivery», «🚚 Carga pesada» o «🏠 Con entrega a domicilio», ajuste el almacén destino si aplica, escriba el motivo y guarde.\n4. La orden desaparece automáticamente de la cola anterior y aparece en la flota seleccionada. En PC, también puede alternar ambas vistas desde Delivery (/app/delivery y /app/carga-pesada).',
    rutaRecomendada: '/app/carga-pesada',
    textoRuta: 'Ver Carga Pesada',
    palabrasClave: ['cambiar delivery', 'carga pesada', 'moto', 'reelegir transporte', 'motocarga', 'camion'],
  },
  {
    id: 'qa-crear-almacen-tercero-y-nuevo-dueno',
    pregunta: '¿Cómo crear un almacén o container de alguien más (ej. Gobernación) y cómo añadir un nuevo dueño?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Si el propietario es nuevo, agréguelo primero en Inventario › Dueños del material («+ Nuevo dueño»). Luego cree el almacén, patio o container seleccionando ese dueño en «Dueño del material» para mantener su inventario aislado.',
    causaRaiz:
      'En La Cantera, la propiedad del material la define el almacén o container donde ingresa. Así un mismo catálogo de artículos permite separar lo propio de lo resguardado para Gobernación u otros entes.',
    accionSolucion:
      '1. Para registrar un propietario nuevo: vaya a Inventario › Dueños del material (/app/inventario/duenos), pulse «Nuevo dueño», indique código y nombre y guarde.\n2. Para crear su almacén o container: entre a Inventario General («+ Nuevo sitio») o Almacenes y sitios («+ Nuevo almacén»), seleccione Tipo (ej. Container o Almacén), escriba el nombre (el código es automático) y en «Dueño del material» elija al propietario.\n3. Al crear o ingresar existencias allí, el stock hereda automáticamente ese dueño sin alterar el valor del inventario propio de La Cantera.',
    rutaRecomendada: '/app/inventario/duenos',
    textoRuta: 'Ir a Dueños del material',
    palabrasClave: ['dueno', 'nuevo dueno', 'gobernacion', 'tercero', 'container', 'almacen', 'propiedad', 'aislado'],
  },
  {
    id: 'qa-cargar-documentos-administracion',
    pregunta: '¿Cómo cargar y renovar documentos legales o solvencias en Administración?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Entre a Administración › Documentos (/app/administracion?tab=documentos), seleccione la empresa arriba, arrastre o elija hasta 10 archivos (PDF/imagen), asigne el tipo de documento y su fecha de vencimiento (o «No vence»).',
    causaRaiz:
      'Centralizar RIF, actas, pólizas, solvencias (INCES, BANAVIH/FAOV, IVSS, MINTRAS, municipales) con su fecha de caducidad activa el semáforo de alertas tempranas (60, 30 y 15 días).',
    accionSolucion:
      '1. Abra Administración (/app/administracion) y asegúrese de tener seleccionada la empresa correcta en el selector de cabecera (o active «Multiempresa» para gestionar varias).\n2. Vaya a la pestaña «Documentos».\n3. Arrastre o seleccione los archivos (hasta 10 por carga).\n4. Para cada archivo indique su categoría/tipo y la fecha de vencimiento o período de vigencia sugerido.\n5. Al renovar un documento vencido o por vencer, utilice «Renovar» para subir el nuevo soporte y actualizar su vigencia sin perder el histórico.',
    rutaRecomendada: '/app/administracion?tab=documentos',
    textoRuta: 'Ir a Documentos en Administración',
    palabrasClave: ['documentos', 'administracion', 'subir', 'cargar', 'renovar', 'solvencia', 'rif', 'vigencia'],
  },
  {
    id: 'qa-como-retener-correctamente',
    pregunta: '¿Cómo practicar correctamente una retención de IVA, ISLR, Municipal o IGTF sin errores?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Seleccione primero la empresa receptora en cabecera, abra la factura desde «Por hacer» o «📥 Buzón Móvil», verifique RIF, número de control, fecha de factura, bases y alícuotas según tipo de contribuyente y emita el comprobante oficial.',
    causaRaiz:
      'Errores en el número de control, fecha de factura fuera de período, porcentaje de IVA incorrecto (75% vs 100%) o concepto ISLR inadecuado provocan rechazos en el TXT/XML del SENIAT.',
    accionSolucion:
      '1. Confirme arriba qué empresa recibe la factura (ej. MITS o empresa relacionada).\n2. En «Por hacer» (órdenes con FACTURA) o «📥 Buzón Móvil» (facturas subidas desde teléfono), pulse sobre la factura pendiente.\n3. Verifique RIF del proveedor, N° Factura, N° Control (con guion exacto) y fecha de emisión.\n4. Seleccione el % de IVA (75% regla general o 100% según supuesto/consulta fiscal), concepto ISLR (Decreto 1.808) o alícuota municipal si corresponde.\n5. Si una factura no lleva retención, use «No aplica» registrando el motivo; si la OC ya estaba pagada, se enviará automáticamente a «Reintegros» tras emitir.',
    rutaRecomendada: '/app/retenciones',
    textoRuta: 'Ir a Retenciones',
    palabrasClave: ['retener', 'como retener', 'iva', 'islr', 'igtf', 'municipal', 'buzon', 'seniat', 'no aplica'],
  },
  {
    id: 'qa-como-configurar-modulo-retencion',
    pregunta: '¿Cómo configurar los parámetros, correlativos, empresas y porcentajes del módulo de Retenciones?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'En Retenciones (/app/retenciones), pulse el botón «⚙ Parámetros» en la cabecera para abrir el panel de configuración básica (empresa, firma/sello, flujo de compras, buzón) y avanzada (impuestos ISLR, UT/IGTF, supuestos, períodos y régimen fiscal).',
    causaRaiz:
      'La parametrización fiscal controla qué órdenes entran a cola, desde qué correlativo R14 arranca cada empresa y qué porcentajes y membretes salen en el PDF/TXT.',
    accionSolucion:
      '1. Ingrese a Retenciones (/app/retenciones) con usuario de Administración/Configuración fiscal y pulse «⚙ Parámetros».\n2. En Ajustes iniciales configure: Ficha fiscal (RIF, Original/Copia), Flujo de compras y kanban (estados elegibles e impuestos que practica), Firma y sello (logo PNG/JPG y firmas con vigencia), Gestión de empresas multi-empresa y activación del Buzón móvil.\n3. En Ajustes avanzados ajuste: Impuestos y reglas ISLR, Valores (UT y % IGTF), Supuestos del % (100% IVA), Períodos y numeración (serie inicial del R14) y Régimen fiscal (Agente de IVA / Contribuyente Especial).\n4. Use «Perfil fiscal de proveedor» en la barra superior para ajustar domicilio, correo o retención habitual de proveedores puntuales.',
    rutaRecomendada: '/app/retenciones',
    textoRuta: 'Configurar Retenciones',
    palabrasClave: ['configurar retencion', 'parametros', 'correlativo', 'firma', 'sello', 'agente', 'regimen', 'multi-empresa'],
  },
  // ── Compras Directas, Servicios y Buzón Móvil ──────────────────────────────
  {
    id: 'qa-compra-directa-vs-orden',
    pregunta: '¿Cuándo debo usar Compra Directa en lugar de Solicitud de Pedido y Orden de Compra?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Use Compra Directa únicamente para compras menores, urgentes o eventuales sin proveedor formalizado ni licitación; para compras regulares, repuestos o crédito use siempre Solicitud de Pedido (/app/pedidos) para conservar trazabilidad completa.',
    causaRaiz:
      'La Compra Directa simplifica emergencias en pista sin pasar por cuadro comparativo multi-proveedor, mientras la Orden de Compra controla aprobaciones, retenciones y evaluación.',
    accionSolucion:
      '1. En Pedidos / Compras vaya a «🛒 Compra Directa» o a /app/compras/directa.\n2. Cargue los renglones, monto, cuenta o método pagado y adjunte la factura o nota de respaldo.\n3. Si el proveedor sí es recurrente y entrega factura fiscal sujeta a retención, prefiera crear Orden de Compra.',
    rutaRecomendada: '/app/compras/directa',
    textoRuta: 'Ir a Compra Directa',
    palabrasClave: ['compra directa', 'caja chica', 'menor', 'emergencia', 'sin proveedor', 'oc'],
  },
  {
    id: 'qa-solicitud-servicio-diferencia',
    pregunta: '¿Cómo se tramita un servicio (mantenimiento externo, recarga de gas/agua, flete) sin entrar al inventario?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'En Pedidos, cambie a la pestaña «🛠 Servicios» y cree una Solicitud de Servicio. Sigue el flujo de cotización, aprobación y pago sin afectar existencias físicas de almacén.',
    causaRaiz:
      'Los servicios no generan unidades apilables en estantes ni recepciones por cantidad en depósito, pero sí causan orden, factura y eventualmente retención de ISLR/IVA.',
    accionSolucion:
      '1. Entre a /app/pedidos y pulse la pestaña «🛠 Servicios».\n2. Cree la solicitud indicando equipo o área beneficiada y detalle del servicio.\n3. Cotice, apruebe la OC de servicio y, al ejecutarse el trabajo, márquelo con «🔧 Servicio realizado».',
    rutaRecomendada: '/app/pedidos',
    textoRuta: 'Abrir Servicios en Pedidos',
    palabrasClave: ['servicio', 'mantenimiento', 'gas', 'flete', 'no entra al inventario', 'servicio realizado'],
  },
  {
    id: 'qa-buzon-movil-retenciones',
    pregunta: '¿Para qué sirve «📥 Buzón Móvil» y «📱 Teléfono» en Retenciones y cómo funciona con varias empresas?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'Permite fotografiar o subir desde el teléfono facturas externas (gastos, cajas, compras fuera de OC) asociadas a cada empresa receptora para que Fiscal las retenga en PC sin esperar transcripciones manuales.',
    causaRaiz:
      'Muchas facturas llegan directo a obra o caja por WhatsApp antes de pasar por Compras, retrasando el comprobante quincenal del SENIAT.',
    accionSolucion:
      '1. En el teléfono o barra superior de Retenciones abra «📱 Teléfono» (/app/retenciones/telefono).\n2. Seleccione la empresa receptora, capture la factura (foto/PDF) y envíe.\n3. En PC, vaya a Retenciones › «📥 Buzón Móvil», revise las facturas nuevas y pulse «Retener» para precargar los datos en el comprobante o «Descartar» si no procede.',
    rutaRecomendada: '/app/retenciones?tab=buzon',
    textoRuta: 'Abrir Buzón Móvil',
    palabrasClave: ['buzon movil', 'telefono', 'multi-empresa', 'facturas externas', 'captura', 'movil'],
  },
  {
    id: 'qa-multiempresa-administracion-empresas',
    pregunta: '¿Cómo agregar o gestionar varias empresas en Administración y sincronizarlas con Retenciones?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'En Administración active el interruptor «Multiempresa», pulse «⚙ Gestionar empresas» para crear o editar sus empresas (clave, RIF, razón social) y luego sincronícelas en Retenciones › «⚙ Parámetros» › «Gestión de empresas».',
    causaRaiz:
      'Un mismo grupo operativo puede administrar MITS y otras razones sociales con libros de retenciones, permisos y gastos separados.',
    accionSolucion:
      '1. Ingrese a /app/administracion y active «Multiempresa» arriba.\n2. Pulse «Gestionar empresas» para registrar cada entidad con su RIF.\n3. En /app/retenciones › «⚙ Parámetros» › «Gestión de empresas», presione sincronizar para habilitar su selector independiente de comprobantes R14 y libro fiscal.',
    rutaRecomendada: '/app/administracion',
    textoRuta: 'Ir a Administración',
    palabrasClave: ['multiempresa', 'gestionar empresas', 'mits', 'sincronizar', 'administracion', 'rif'],
  },

  // ── Inventario, Almacenes, Salidas y Asignaciones ──────────────────────────
  {
    id: 'qa-crear-producto-en-un-paso',
    pregunta: '¿Cómo crear un producto y cargarle su existencia inicial en un solo paso sin ir luego a Entrada?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Pulse «+ Nuevo producto» desde Inventario General o desde un almacén específico, complete identificación (código automático) y llene el bloque «Stock inicial (opcional · 1 solo paso)» antes de guardar.',
    causaRaiz:
      'Evita crear primero la ficha en catálogo y luego buscar el producto para darle entrada manual, asegurando además que herede automáticamente el dueño del almacén destino.',
    accionSolucion:
      '1. Abra /app/inventario (o entre directo a su almacén o container).\n2. Pulse «+ Nuevo producto»; el código interno se asigna solo según la categoría.\n3. En «3 · Stock inicial», seleccione el Almacén/Container, la cantidad inicial y el costo en USD (o marque «Ingresar sin costo de compra» si es material de terceros/Gobernación).\n4. Guarde: el producto y su existencia inicial quedan registrados atómicamente.',
    rutaRecomendada: '/app/inventario',
    textoRuta: 'Abrir Inventario',
    palabrasClave: ['nuevo producto', '1 paso', 'stock inicial', 'codigo automatico', 'sin costo', 'catalogo'],
  },
  {
    id: 'qa-reporte-almacen-vs-dinamico',
    pregunta: '¿Cuál es la diferencia entre «Reporte del almacén» y «Reporte Dinámico» en Inventario?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      '«Reporte del almacén» genera el balance oficial del sitio activo actual (o del General); «Reporte Dinámico» permite elegir múltiples almacenes/containers a la vez, filtrar por dueño (La Cantera vs Terceros), categorías o estados y exportar a PDF o Excel.',
    causaRaiz:
      'Un almacenista necesita el corte de su propio depósito, mientras Gerencia requiere consolidar solo propios o solo containers de Gobernación en un documento moldeable.',
    accionSolucion:
      '1. En Inventario (/app/inventario), abra el menú «Reportes» en la barra de acciones.\n2. Elija «Reporte del almacén» para imprimir el sitio seleccionado.\n3. Elija «Reporte Dinámico» para marcar depósitos puntuales, separar por dueño, ver columnas personalizadas y descargar en PDF o Excel.',
    rutaRecomendada: '/app/inventario',
    textoRuta: 'Ir a Reportes de Inventario',
    palabrasClave: ['reporte del almacen', 'reporte dinamico', 'pdf', 'excel', 'consolidado', 'almacenes'],
  },
  {
    id: 'qa-traslado-entre-almacenes',
    pregunta: '¿Cómo trasladar material de un almacén o container a otro manteniendo la trazabilidad?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'En Inventario pulse «⇄ Trasladar» (o desde Salidas y traslados /app/salidas), elija almacén origen, almacén destino, productos y cantidades; el sistema descuenta del origen y suma en el destino con un comprobante único.',
    causaRaiz:
      'Mover repuestos manualmente con salida + entrada separadas descuadra costos y pierde quién despachó y quién recibió entre depósitos.',
    accionSolucion:
      '1. Entre a /app/inventario y pulse «⇄ Trasladar».\n2. Seleccione Almacén origen y Almacén destino.\n3. Indique cada producto, cantidad a mover y motivo del traslado.\n4. Confirme para registrar el movimiento espejo en ambos depósitos y generar su constancia.',
    rutaRecomendada: '/app/inventario',
    textoRuta: 'Hacer un Traslado',
    palabrasClave: ['trasladar', 'traslado', 'mover stock', 'origen', 'destino', 'salidas'],
  },
  {
    id: 'qa-mandar-al-taller-y-retorno',
    pregunta: '¿Cómo enviar una herramienta o pieza reparable al taller y registrar su retorno al almacén?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Solo los artículos marcados como «Se puede mandar al taller» pueden enviarse desde Inventario › «Operaciones» › «Mandar al taller». Al concluir la reparación, registre el retorno en el taller/almacén correspondiente.',
    causaRaiz:
      'Consumibles como aceites o arena no se reparan; distinguir repuestos/herramientas reparables impide enviar consumibles al taller por error.',
    accionSolucion:
      '1. Verifique que el artículo tenga activada la casilla «Se puede mandar al taller» en su ficha.\n2. Desde el almacén, abra «Operaciones» › «Mandar al taller».\n3. Indique pieza, cantidad, falla/motivo y taller destino.\n4. Cuando regrese reparado, ejecute «Retorno» en la ficha del almacén/taller para reintegrarlo al stock disponible.',
    rutaRecomendada: '/app/inventario',
    textoRuta: 'Ir a Operaciones de Inventario',
    palabrasClave: ['mandar al taller', 'taller', 'reparable', 'retorno', 'herramienta', 'reparacion'],
  },
  {
    id: 'qa-acta-conteo-fisico-y-sin-costo',
    pregunta: '¿Cómo levantar un Acta de Conteo Físico y cómo valorar existencias marcadas «Sin costo»?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Genere el formato en Inventario › «Operaciones» › «Acta de conteo físico» con las cantidades ocultas para auditoría a ciegas; y use el botón «⚠ Sin costo» en la barra para cargarles precio de referencia a existencias sin valorar.',
    causaRaiz:
      'El conteo físico periódico detecta mermas reales y las existencias sin costo subestiman el valor total del inventario propio.',
    accionSolucion:
      '1. En el almacén elegido, abra «Operaciones» › «Acta de conteo físico» e imprima la planilla para conteo en estante.\n2. Si ve el botón «⚠ Sin costo» arriba, púlselo para filtrar ítems con stock > 0 sin costo asignado (tenga en cuenta que el material de Gobernación/terceros puede quedar sin costo propio intencionalmente).',
    rutaRecomendada: '/app/inventario',
    textoRuta: 'Abrir Conteos y Sin Costo',
    palabrasClave: ['acta de conteo', 'conteo fisico', 'sin costo', 'valorar', 'auditoria inventario'],
  },
  {
    id: 'qa-despachar-salida-almacen',
    pregunta: '¿Cómo solicitar o autorizar una salida de material del almacén hacia una máquina, planta o cuadrilla?',
    area: 'INVENTARIO_ALMACEN',
    respuestaCorta:
      'Pulse «Solicitar salida» desde Inventario o entre a Salidas y traslados (/app/salidas), elija los materiales y destino (equipo, planta o área). El almacenista autorizado confirma la entrega para descontar del inventario.',
    causaRaiz:
      'Separar la solicitud del despacho físico evita que cualquiera rebaje existencias sin verificación previa en ventanilla.',
    accionSolucion:
      '1. Vaya a /app/salidas o pulse «Solicitar salida» en Inventario.\n2. Indique destino (máquina, proyecto, área) y los artículos requeridos.\n3. El encargado de almacén revisa la solicitud pendiente en Salidas y confirma la entrega física.',
    rutaRecomendada: '/app/salidas',
    textoRuta: 'Ir a Salidas y Traslados',
    palabrasClave: ['solicitar salida', 'salida de almacen', 'despacho interno', 'consumo', 'rebajar stock'],
  },

  // ── Facturación y Ventas ───────────────────────────────────────────────────
  {
    id: 'qa-anular-o-emitir-nota-credito-venta',
    pregunta: '¿Cómo corregir o reversar una factura de venta ya emitida (Nota de Crédito)?',
    area: 'FACTURACION_VENTAS',
    respuestaCorta:
      'Una factura fiscal asentada en el libro no se borra; si hubo devolución total o parcial de material o error de facturación, emita una Nota de Crédito vinculada a esa factura original en Facturación › Notas de Crédito.',
    causaRaiz:
      'Por normativa del SENIAT todo documento con número de control consumido debe conservarse en el libro de ventas y ajustarse fiscalmente con Nota de Crédito o Nota de Débito.',
    accionSolucion:
      '1. Ingrese a Facturación › Notas de Crédito (/app/facturacion/notas-credito).\n2. Seleccione la factura original y el tipo de ajuste (devolución o descuento).\n3. Verifique montos e IVA y emita la Nota de Crédito para actualizar el saldo por cobrar.',
    rutaRecomendada: '/app/facturacion/notas-credito',
    textoRuta: 'Ir a Notas de Crédito',
    palabrasClave: ['nota de credito', 'anular factura', 'devolucion cliente', 'libro de ventas', 'seniat'],
  },
  {
    id: 'qa-registrar-cobro-factura-venta',
    pregunta: '¿Cómo registrar el cobro (total o abono) de una factura de venta y ver lo pendiente por cobrar?',
    area: 'FACTURACION_VENTAS',
    respuestaCorta:
      'En Facturación seleccione la factura o la cuenta del cliente y registre el cobro indicando cuenta bancaria/caja receptora, fecha, referencia y tasa del día; si el cobro ocurrió a una tasa mayor, el sistema sugiere Nota de Débito.',
    causaRaiz:
      'Llevar los abonos por moneda y tasa evita diferencias ocultas entre lo facturado en bolívares y el saldo real ingresado a Tesorería.',
    accionSolucion:
      '1. Abra /app/facturacion o el detalle del cliente.\n2. Seleccione «Registrar cobro» indicando cuenta destino, referencia y monto recibido.\n3. Si hubo diferencial cambiario por tasa BCV superior al momento del pago, emita la Nota de Débito correspondiente.',
    rutaRecomendada: '/app/facturacion',
    textoRuta: 'Abrir Facturación',
    palabrasClave: ['cobro', 'cuentas por cobrar', 'abono cliente', 'pago factura', 'ventas'],
  },

  // ── Romana, Control de Despacho, Mina y Combustible ────────────────────────
  {
    id: 'qa-diferencia-romana-vs-control-despacho',
    pregunta: '¿Cuál es la diferencia entre Romana y Despachos (/app/despachos) y Control de Despacho (/app/control-despacho)?',
    area: 'ROMANA_DESPACHOS',
    respuestaCorta:
      'Romana y Despachos registra el pesaje físico en báscula (Tara, Peso Bruto, guía); Control de Despacho lleva la planilla consolidada de control operativo de lo despachado sin necesidad de dar acceso a todo el módulo de báscula.',
    causaRaiz:
      'Separar la operación en plataforma de romana de la auditoría o planilla de despachos protege los pesos y permisos por rol.',
    accionSolucion:
      '• Si pesará camiones en báscula y generará tickets/guías: entre a /app/despachos.\n• Si auditará o revisará la planilla diaria de camiones despachados: entre a /app/control-despacho.',
    rutaRecomendada: '/app/despachos',
    textoRuta: 'Ir a Romana y Despachos',
    palabrasClave: ['romana', 'control despacho', 'planilla', 'bascula', 'guia', 'despacho'],
  },
  {
    id: 'qa-plantas-y-acarreos-explotacion',
    pregunta: '¿Cómo registrar producción en Plantas (Fija y Lavado) y acarreos internos en Explotación?',
    area: 'EXPLOTACION_MINA',
    respuestaCorta:
      'En Mina y Producción (/app/explotacion) registre primero los acarreos desde tajo hacia tolva/stockpile y luego asiente la producción procesada en cada Planta indicando horas trabajadas, material de entrada y producto obtenido.',
    causaRaiz:
      'Llevar separado el acarreo bruto del rendimiento de planta permite medir rechazo, desperdicio de lavado y disponibilidad real por pila.',
    accionSolucion:
      '1. Entre a /app/explotacion.\n2. Registre los viajes/acarreos internos del turno.\n3. En la pestaña Plantas registre los m³ o toneladas trituradas/lavadas por turno para actualizar los stockpiles disponibles para venta.',
    rutaRecomendada: '/app/explotacion',
    textoRuta: 'Ir a Explotación',
    palabrasClave: ['plantas', 'acarreos', 'explotacion', 'lavado', 'trituracion', 'stockpile'],
  },
  {
    id: 'qa-recepcion-tanque-combustible-y-mantenimiento',
    pregunta: '¿Cómo cargar una cisterna de diésel a un tanque de Combustible y cuándo programar mantenimiento a una máquina?',
    area: 'COMBUSTIBLE_MAQUINAS',
    respuestaCorta:
      'En Combustible (/app/combustible) registre la recepción de cisterna indicando tanque, litros recibidos y medida física (varilla/aforo). En Maquinaria (/app/maquinaria), actualice las horas de servicio y cambie estado a «En taller» al abrir mantenimiento.',
    causaRaiz:
      'Cada despacho del surtidor descuenta del tanque y actualiza el horómetro del equipo, disparando alertas preventivas cuando se acerca su intervalo de cambio de filtros/aceite.',
    accionSolucion:
      '1. Para ingresos de gasoil: vaya a /app/combustible › Recepciones/Tanques y cargue la entrada con soporte.\n2. Para alertas de servicio: revise en /app/maquinaria las máquinas próximas a horas de mantenimiento y abra su orden de taller.',
    rutaRecomendada: '/app/combustible',
    textoRuta: 'Ir a Combustible y Flota',
    palabrasClave: ['tanque', 'cisterna', 'diesel', 'gasoil', 'mantenimiento', 'preventivo', 'maquinaria'],
  },

  // ── Personal, Asistencia, Comedor y Nómina ─────────────────────────────────
  {
    id: 'qa-control-asistencia-diaria-nomina',
    pregunta: '¿Cómo registrar la asistencia diaria y cómo impacta en el cálculo de la quincena en Nómina?',
    area: 'NOMINA_PERSONAL',
    respuestaCorta:
      'En Control de Asistencia (/app/asistencia) marque el estatus diario (Presente, Reposo, Falta, Permiso, Horas extra) por trabajador o cuadrilla; Nómina toma esos días trabajados e inasistencias al generar la prenómina del período.',
    causaRaiz:
      'Evitar hojas de cálculo paralelas garantiza que bonos, cestaticket, días de descanso y deducciones cuadren automáticamente con la asistencia real en frente.',
    accionSolucion:
      '1. Entre a /app/asistencia y seleccione la fecha/turno.\n2. Marque novedades (faltas justificadas/injustificadas, horas extra o reposos).\n3. Al abrir Nómina (/app/nomina), verifique los días computados antes de aprobar el período.',
    rutaRecomendada: '/app/asistencia',
    textoRuta: 'Ir a Asistencia',
    palabrasClave: ['asistencia', 'dias trabajados', 'faltas', 'horas extra', 'prenomina', 'nomina'],
  },
  {
    id: 'qa-prestaciones-y-egreso-trabajador',
    pregunta: '¿Qué pasos se deben cumplir antes de liquidar prestaciones sociales a un trabajador en Nómina?',
    area: 'NOMINA_PERSONAL',
    respuestaCorta:
      'Primero debe emitir la Solvencia de Materiales en Asignaciones (devolución de cascos, botas y herramientas) y luego procesar el cálculo de liquidación/prestaciones en la ficha del trabajador dentro de Nómina.',
    causaRaiz:
      'Pagar el finiquito antes de verificar Asignaciones y préstamos pendientes impide descontar equipos extraviados o adelantos otorgados.',
    accionSolucion:
      '1. Vaya a /app/asignaciones y procese la devolución total de herramientas del trabajador.\n2. Verifique préstamos activos en Nómina.\n3. Abra la ficha del trabajador (/app/nomina/personal) y calcule/asiente su liquidación.',
    rutaRecomendada: '/app/nomina/personal',
    textoRuta: 'Ver Fichas de Personal',
    palabrasClave: ['prestaciones', 'liquidacion', 'egreso', 'finiquito', 'solvencia', 'nomina'],
  },

  // ── Tesorería, Gastos y Tasas ──────────────────────────────────────────────
  {
    id: 'qa-traspasos-y-libro-tesoreria',
    pregunta: '¿Cómo registrar un traspaso entre cuentas o cajas y consultar el Libro Mayor de Tesorería?',
    area: 'TESORERIA_TASAS',
    respuestaCorta:
      'En Tesorería (/app/tesoreria) use «Traspaso entre cuentas» indicando cuenta origen, cuenta destino, referencia y tasa de conversión si cambia de moneda. Todos los movimientos se consolidan en «Libro Mayor» (/app/tesoreria/libro-mayor).',
    causaRaiz:
      'Registrar salida e ingreso manuales desconectados duplicaría montos o rompería el cuadre de saldo en bolívares y divisas.',
    accionSolucion:
      '1. Entre a /app/tesoreria.\n2. Seleccione «Traspaso entre cuentas» y llene origen, destino, monto y referencia bancaria.\n3. Consulte /app/tesoreria/libro-mayor para auditar o filtrar todo ingreso y egreso del sistema.',
    rutaRecomendada: '/app/tesoreria',
    textoRuta: 'Abrir Tesorería',
    palabrasClave: ['traspaso', 'entre cuentas', 'libro mayor', 'caja', 'banco', 'saldo', 'tesoreria'],
  },
  {
    id: 'qa-registrar-gasto-con-soporte',
    pregunta: '¿Cómo registrar gastos operativos o facturas de caja chica en el módulo de Gastos?',
    area: 'COMPRAS_RETENCIONES',
    respuestaCorta:
      'En Gastos (/app/gastos), cargue los datos del comprobante o factura física, seleccione categoría, moneda/tasa, método de pago y adjunte la foto del soporte para trazabilidad contable.',
    causaRaiz:
      'Centralizar gastos menores con categoría y foto evita bolsas de efectivo sin respaldo al cierre de mes.',
    accionSolucion:
      '1. Vaya a /app/gastos y pulse nuevo gasto.\n2. Ingrese proveedor/concepto, monto, categoría y moneda.\n3. Suba la fotografía del recibo/factura y guarde.',
    rutaRecomendada: '/app/gastos',
    textoRuta: 'Ir a Gastos',
    palabrasClave: ['gastos', 'caja chica', 'recibo', 'soporte', 'factura fisica', 'egreso'],
  },

  // ── Sistema, Usuarios, Auditoría y PWA / Push ──────────────────────────────
  {
    id: 'qa-usuarios-roles-permisos-almacenes',
    pregunta: '¿Cómo darle permiso a un usuario para un módulo o restringirlo a almacenes puntuales?',
    area: 'SISTEMA_CONFIG',
    respuestaCorta:
      'En Configuración › Usuarios y Roles (/app/config/usuarios), abra la cuenta del usuario y ajuste su Rol base, los permisos específicos por módulo/acción (Lectura o Escritura) y la lista de almacenes permitidos.',
    causaRaiz:
      'Un almacenista de Patio o Container de Gobernación no debe editar existencias de Almacén General ni visualizar módulos administrativos o de nómina.',
    accionSolucion:
      '1. Ingrese con cuenta Administradora a /app/config/usuarios.\n2. Edite el usuario deseado.\n3. Asigne sus roles o ajuste permisos granulares por módulo y los almacenes puntuales autorizados.\n4. Pida al usuario recargar o volver a iniciar sesión si no ve el menú actualizado de inmediato.',
    rutaRecomendada: '/app/config/usuarios',
    textoRuta: 'Administrar Usuarios y Roles',
    palabrasClave: ['usuarios', 'roles', 'permisos', 'almacenes permitidos', 'acceso', 'configuracion'],
  },
  {
    id: 'qa-interpretar-reporte-auditoria',
    pregunta: '¿Cómo usar el Timeline, las Fichas y el Reporte Dinámico en Auditoría para rastrear un cambio?',
    area: 'SISTEMA_CONFIG',
    respuestaCorta:
      'Solo el rol ADMIN accede a Auditoría (/app/config/auditoria). En la vista «Timeline y bitácora» puede ver el riel cronológico en fichas o en tabla (Antes → Después), y desde «Exportar / Reporte» puede agrupar por usuario, sesión, módulo o día en formato Fichas o Tabla.',
    causaRaiz:
      'Cada escritura en tablas sensibles dispara un trigger en base de datos imposible de alterar desde la interfaz, guardando usuario, IP, valores previos/nuevos y motivo.',
    accionSolucion:
      '1. Entre a /app/config/auditoria y filtre por rango de fechas, usuario o módulo.\n2. Use «Timeline (Fichas)» o «Tabla (Antes → Después)» y pulse «Interpretar» en cualquier fila para ver la explicación completa y el JSON diferencial.\n3. Para informes gerenciales, pulse «Exportar / Reporte moldeable», elija agrupación y descárguelo en PDF (Fichas o Tabla), Excel o CSV.',
    rutaRecomendada: '/app/config/auditoria',
    textoRuta: 'Abrir Auditoría',
    palabrasClave: ['auditoria', 'timeline', 'fichas', 'antes despues', 'reporte', 'exportar', 'admin'],
  },
  {
    id: 'qa-instalar-pwa-y-activar-push',
    pregunta: '¿Cómo instalar La Cantera como App (PWA) y activar notificaciones push con sonido en el dispositivo?',
    area: 'SISTEMA_CONFIG',
    respuestaCorta:
      'En Chrome/Edge pulse «Instalar aplicación» en el menú de usuario o en «Mi cuenta» (/app/cuenta); en iPhone/iPad (Safari) use Compartir › «Agregar a pantalla de inicio». Luego active «Activar push» y compruebe que la campana superior no esté silenciada.',
    causaRaiz:
      'Los navegadores bloquean notificaciones nativas y audio hasta que el usuario concede el permiso y realiza al menos un clic/toque en la página; además en iOS Apple exige instalar primero en pantalla de inicio.',
    accionSolucion:
      '1. Entre a «Mi cuenta» (/app/cuenta) y verifique en la tarjeta «App instalable (PWA) y notificaciones push» que el estado diga SW activo.\n2. Pulse «Activar push» y acepte el permiso en el navegador.\n3. Pulse «Enviar prueba» para validar el aviso nativo del sistema operativo y el sonido.\n4. Active o silencie avisos por módulo según su trabajo.',
    rutaRecomendada: '/app/cuenta',
    textoRuta: 'Configurar en Mi Cuenta',
    palabrasClave: ['pwa', 'instalar aplicacion', 'push', 'notificaciones', 'sonido', 'iphone', 'safari', 'chrome'],
  },
  {
    id: 'qa-respaldo-base-datos',
    pregunta: '¿Cómo descargar o revisar los respaldos de la base de datos en Configuración?',
    area: 'SISTEMA_CONFIG',
    respuestaCorta:
      'Desde Configuración › Respaldos (/app/config/respaldo) los usuarios autorizados pueden generar un respaldo manual descargable o verificar el estatus de envío automático por correo (ENVIADO, NO ENVIADO o SIN CONSTANCIA).',
    causaRaiz:
      'Garantizar copias periódicas descargadas fuera del servidor protege la contabilidad e inventario ante contingencias.',
    accionSolucion:
      '1. Vaya a /app/config/respaldo.\n2. Revise los últimos envíos programados o pulse para generar una copia de respaldo inmediata.\n3. Verifique en Auditoría cualquier descarga o envío realizado.',
    rutaRecomendada: '/app/config/respaldo',
    textoRuta: 'Ir a Respaldos',
    palabrasClave: ['respaldo', 'backup', 'correo', 'base de datos', 'copia de seguridad', 'configuracion'],
  },
]
