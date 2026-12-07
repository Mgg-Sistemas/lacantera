import type { GuiaPasoAPaso } from './tipos'

export const GUIAS_PASO_A_PASO: GuiaPasoAPaso[] = [
  {
    id: 'guia-emitir-retencion-iva',
    titulo: 'Cómo emitir un comprobante de retención de IVA (R14)',
    area: 'COMPRAS_RETENCIONES',
    rolRequerido: 'Compras, Tesorería o Administrador',
    rutaMenu: 'Administración › Retenciones › «Facturas por retener»',
    rutaDirecta: '/app/retenciones',
    resumen:
      'Generación del comprobante oficial de 14 dígitos (formato AAAAMMSSSSSSSS) conforme a la Providencia SNAT/2026/00093 para compras respaldadas en factura fiscal.',
    pasos: [
      {
        numero: 1,
        titulo: 'Localizar la factura pendiente',
        detalle:
          'En la pestaña «Por realizar», identifique la compra por su número de orden o nombre del proveedor. Compruebe que el soporte sea FACTURA.',
        boton: 'Retener',
        ruta: '/app/retenciones',
      },
      {
        numero: 2,
        titulo: 'Verificar datos fiscales del proveedor',
        detalle:
          'El modal precargará RIF, N° Factura, N° de Control, base imponible e IVA causado. Si falta el correo fiscal o el domicilio, complételos.',
      },
      {
        numero: 3,
        titulo: 'Seleccionar alícuota y monto retenido',
        detalle:
          'Por defecto aplica el 75% del IVA causado (o 100% si el proveedor es contribuyente especial según consulta fiscal). El monto retenido y su equivalente en bolívares se calculan en vivo.',
      },
      {
        numero: 4,
        titulo: 'Emitir comprobante legal',
        detalle:
          'Pulse el botón «Emitir comprobante R14». El sistema genera el correlativo único de 14 dígitos y registra la retención en el libro fiscal.',
        boton: 'Emitir comprobante R14',
      },
    ],
    resultado:
      'El comprobante queda asentado en el Libro de Retenciones con estado REGISTRADA y el botón de descarga en PDF disponible para entregar al proveedor.',
    revertir:
      'Si se emitió con datos erróneos, abra la pestaña «Libro fiscal», localice el comprobante y pulse el icono rojo de basurero para anularlo indicando el motivo formal. El número correlativo queda anulado e inhabilitado.',
    palabrasClave: ['retencion', 'iva', 'r14', 'seniat', 'comprobante', 'factura', 'alicuota', '75%'],
  },
  {
    id: 'guia-gestionar-reintegro-postpago',
    titulo: 'Cómo gestionar y cobrar un reintegro diferido de proveedor',
    area: 'COMPRAS_RETENCIONES',
    rolRequerido: 'Compras, Tesorería o Administrador',
    rutaMenu: 'Administración › Retenciones › «Reintegros pendientes»',
    rutaDirecta: '/app/retenciones?tab=reintegros',
    resumen:
      'Procedimiento para recuperar el monto retenido a una orden de compra que ya había sido cancelada al 100% al proveedor.',
    pasos: [
      {
        numero: 1,
        titulo: 'Entregar comprobante al proveedor',
        detalle:
          'Descargue el comprobante PDF de retención y remítalo a la administración del proveedor para que procesen la devolución bancaria.',
        boton: 'Descargar PDF',
      },
      {
        numero: 2,
        titulo: 'Monitorear los días en espera',
        detalle:
          'El sistema muestra un contador automático de días transcurridos desde la emisión. Contacte al proveedor usando el teléfono y correo que figuran en la fila.',
      },
      {
        numero: 3,
        titulo: 'Confirmar el ingreso en cuenta',
        detalle:
          'Una vez que el proveedor envíe el comprobante de transferencia o pago móvil, diríjase a la fila y pulse «Registrar reintegro».',
        boton: 'Registrar reintegro',
      },
      {
        numero: 4,
        titulo: 'Asentar en Tesorería',
        detalle:
          'Seleccione la cuenta bancaria de la empresa que recibió los fondos, ingrese el número de referencia y confirme el monto recibido.',
        boton: 'Asentar ingreso en tesorería',
      },
    ],
    resultado:
      'El reintegro pasa a estado COBRADO, se archiva de la lista de pendientes y los fondos quedan reflejados en el saldo de la cuenta de tesorería seleccionada.',
    revertir:
      'Si asentó el reintegro en una cuenta bancaria equivocada, diríjase a Tesorería para registrar el traspaso interno entre cuentas con la misma referencia.',
    palabrasClave: ['reintegro', 'devolucion', 'postpago', 'proveedor', 'espera', 'tesoreria', 'banco'],
  },
  {
    id: 'guia-exportar-txt-seniat',
    titulo: 'Cómo generar y exportar el TXT oficial para el SENIAT',
    area: 'COMPRAS_RETENCIONES',
    rolRequerido: 'Administración o Auditoría Fiscal',
    rutaMenu: 'Administración › Retenciones › «Reportes y SENIAT (TXT)»',
    rutaDirecta: '/app/retenciones?tab=reportes',
    resumen:
      'Generación del archivo de 16 campos separados por tabuladores reglamentarios para cargar en el portal fiscal del SENIAT.',
    pasos: [
      {
        numero: 1,
        titulo: 'Definir el período fiscal',
        detalle:
          'Ingrese los 6 dígitos del período a declarar en formato AAAAMM (por ejemplo, «202611» para noviembre de 2026).',
      },
      {
        numero: 2,
        titulo: 'Comprobar el resumen consolidado',
        detalle:
          'Revise que la cantidad de comprobantes emitidos, el monto total retenido en bolívares y el equivalente en divisas coincidan con su contabilidad quincenal.',
      },
      {
        numero: 3,
        titulo: 'Descargar archivo TXT',
        detalle:
          'Pulse «Descargar TXT SENIAT». El navegador guardará el archivo nombrado con el RIF de la empresa y el período (ej. «J-123456789_202611_IVA.txt»).',
        boton: 'Descargar TXT SENIAT',
      },
      {
        numero: 4,
        titulo: 'Cargar en el portal del SENIAT',
        detalle:
          'Ingrese a seniat.gob.ve › Contribuyentes Especiales › Retenciones de IVA › Carga de Archivo y seleccione el archivo generado.',
      },
    ],
    resultado:
      'Archivo plano 100% conforme con las 16 columnas requeridas por la normativa tributaria venezolana.',
    revertir:
      'Si el portal del SENIAT reporta inconsistencia en algún RIF, corrija los datos del proveedor en el módulo de Compras y vuelva a generar el TXT.',
    palabrasClave: ['txt', 'seniat', 'declaracion', 'quincenal', 'exportar', '16 columnas', 'iva'],
  },
  {
    id: 'guia-despachar-cotizacion',
    titulo: 'Cómo despachar una cotización de venta a báscula o facturación',
    area: 'FACTURACION_VENTAS',
    rolRequerido: 'Ventas, Facturación o Administrador',
    rutaMenu: 'Ventas › Cotizaciones',
    rutaDirecta: '/app/ventas/cotizaciones',
    resumen:
      'Envío formal de una cotización aprobada hacia el área de despacho/romana, dejando el registro listo para completar los datos reales de carga.',
    pasos: [
      {
        numero: 1,
        titulo: 'Ubicar la cotización aprobada',
        detalle:
          'Filtre la lista por cliente o fecha. Asegúrese de que la cotización esté en estado APROBADA y con los precios acordados vigentes.',
      },
      {
        numero: 2,
        titulo: 'Solicitar despacho',
        detalle:
          'Abra el menú de acciones de la fila y pulse «Despachar esta cotización». Confirme el almacén o planta de retiro.',
        boton: 'Despachar esta cotización',
      },
      {
        numero: 3,
        titulo: 'Completar datos en Facturación / Romana',
        detalle:
          'El despacho queda en estado «Por completar». Cuando el camión cargue en patio, el operador pulsa «Completar datos» para asentar el tonelaje de báscula, chofer y placa.',
        boton: 'Completar datos',
      },
    ],
    resultado:
      'Se genera la Nota de Despacho asociada a la cotización y se descuentan las existencias del material vendido.',
    revertir:
      'Si el cliente canceló el pedido antes de cargar, un usuario con permisos de Facturación puede anular el despacho pendiente desde la lista de notas de despacho.',
    palabrasClave: ['cotizacion', 'despacho', 'completar', 'romana', 'venta', 'nota de despacho', 'nota de entrega'],
  },
  {
    id: 'guia-formato-salida-autorizada',
    titulo: 'Cómo generar el Formato de Salida Autorizada con anexo fotográfico',
    area: 'ROMANA_DESPACHOS',
    rolRequerido: 'Romana, Seguridad de Planta o Administrador',
    rutaMenu: 'Operaciones › Salidas › Solicitudes',
    rutaDirecta: '/app/salidas',
    resumen:
      'Emisión del documento de control para camiones y materiales que abandonan las instalaciones de la cantera.',
    pasos: [
      {
        numero: 1,
        titulo: 'Seleccionar la salida verificada',
        detalle:
          'En la pestaña de Salidas del día, ubique el registro correspondiente al vehículo pesado en puerta.',
      },
      {
        numero: 2,
        titulo: 'Cargar anexo fotográfico',
        detalle:
          'Presione «Formato de salida autorizada». Adjunte las fotografías del camión con carga visible y el precinto de seguridad.',
        boton: 'Formato de salida autorizada',
      },
      {
        numero: 3,
        titulo: 'Validar firmas requeridas',
        detalle:
          'El formato incluye los casilleros de firma digitalizada del despachador, conductor y vigilante de turno.',
      },
      {
        numero: 4,
        titulo: 'Imprimir o enviar PDF',
        detalle:
          'Genere el PDF de salida autorizada. El sistema omite automáticamente cualquier tabla o casillero que no haya sido completado.',
        boton: 'Generar PDF',
      },
    ],
    resultado:
      'El camión queda habilitado para traspasar la garita de seguridad con respaldo físico y digital.',
    revertir:
      'Las salidas autorizadas quedan grabadas en auditoría. Si hubo error en placa o chofer, emita una aclaratoria firmada por el jefe de romana.',
    palabrasClave: ['salida', 'formato', 'anexo fotografico', 'camion', 'garita', 'seguridad', 'romana'],
  },
  {
    id: 'guia-carga-masiva-banco-tesoro',
    titulo: 'Cómo procesar el pago masivo de nómina (Banco del Tesoro 0163)',
    area: 'NOMINA_PERSONAL',
    rolRequerido: 'Nómina, Recursos Humanos o Gerencia',
    rutaMenu: 'Administración › Nómina › Procesos',
    rutaDirecta: '/app/nomina/procesos',
    resumen:
      'Generación y validación del archivo de dispersión bancaria para transferencias masivas a cuentas del Banco del Tesoro.',
    pasos: [
      {
        numero: 1,
        titulo: 'Cerrar período de nómina',
        detalle:
          'Verifique que todas las asistencias, horas extras y deducciones de la quincena estén computadas y la prenómina esté aprobada.',
      },
      {
        numero: 2,
        titulo: 'Abrir conciliador bancario',
        detalle:
          'En la barra superior de Nómina, pulse «Pago bancario masivo». Seleccione la plantilla Banco del Tesoro (0163).',
        boton: 'Pago bancario masivo',
      },
      {
        numero: 3,
        titulo: 'Validar las 44 columnas reglamentarias',
        detalle:
          'El sistema revisa que no haya cédulas repetidas, cuentas incompletas (deben ser 20 dígitos comenzando por 0163) ni montos negativos.',
      },
      {
        numero: 4,
        titulo: 'Descargar archivo TXT / Excel',
        detalle:
          'Descargue el archivo de texto estructurado y súbalo a la plataforma Tesoro en Línea para aplicar los pagos.',
        boton: 'Descargar archivo bancario',
      },
    ],
    resultado:
      'El período de nómina pasa a estado PAGADO y los recibos quedan disponibles para firma de los trabajadores.',
    revertir:
      'Si el banco rechaza alguna cuenta, el sistema permite descargar el reporte de inconsistencias para corregir la ficha del trabajador y reintentar solo los fallidos.',
    palabrasClave: ['nomina', 'banco del tesoro', '0163', 'carga masiva', 'pago', 'dispersion', 'quincena'],
  },
  {
    id: 'guia-feriado-bancario-tasa-bcv',
    titulo: 'Cómo consultar y aplicar la tasa BCV en feriados bancarios SUDEBAN',
    area: 'TESORERIA_TASAS',
    rolRequerido: 'Cualquier usuario con acceso a montos',
    rutaMenu: 'Barra superior (Topbar) › Pastilla de Tasa BCV',
    rutaDirecta: '/app/tasas',
    resumen:
      'Comportamiento automático del sistema ante lunes bancarios y feriados nacionales según el calendario oficial de SUDEBAN.',
    pasos: [
      {
        numero: 1,
        titulo: 'Identificar la pastilla en cabecera',
        detalle:
          'En días feriados, la pastilla superior indica «Tasa BCV · feriado (fecha anterior)». Esto no es un error: indica que el sistema opera con la tasa oficial protegida.',
      },
      {
        numero: 2,
        titulo: 'Detección de tasa anticipada',
        detalle:
          'Si el BCV ya publicó en la tarde previa la tasa con fecha efectiva del siguiente día hábil, el sistema la toma automáticamente sin generar alertas de desfase.',
      },
      {
        numero: 3,
        titulo: 'Registro manual de contingencia',
        detalle:
          'Si el servicio web del BCV se encuentra inaccesible, el administrador puede entrar a «Tasas de cambio» y pulsar «Registrar tasa» para asentar la cotización manual.',
        boton: 'Registrar tasa',
        ruta: '/app/tasas',
      },
    ],
    resultado:
      'Todas las conversiones de facturas, cotizaciones y retenciones utilizan la tasa oficial correspondiente sin frenar la facturación.',
    revertir:
      'Las tasas ya registradas con operaciones atadas no se pueden eliminar para proteger la integridad de los libros fiscales.',
    palabrasClave: ['tasa', 'bcv', 'feriado', 'sudeban', 'dolar', 'bolivares', 'cambio'],
  },
  {
    id: 'guia-flujo-pedidos-multiproveedor-y-errores',
    titulo: 'Cómo crear una Solicitud de Pedido, cotizar (único o multi-proveedor) y corregir errores',
    area: 'COMPRAS_RETENCIONES',
    rolRequerido: 'Solicitante, Almacén, Compras o Aprobador',
    rutaMenu: 'Solicitud de pedido (/app/pedidos)',
    rutaDirecta: '/app/pedidos',
    resumen:
      'Ciclo completo unificado desde la solicitud inicial y revisión de stock en almacén hasta la selección de uno o varios proveedores, aprobación, pago y mecanismos de recuperación ante errores.',
    pasos: [
      {
        numero: 1,
        titulo: 'Crear la Solicitud de Pedido (SP)',
        detalle:
          'Pulse «+ Nueva solicitud», indique unidad/equipo solicitante, marque si es urgente, cargue productos del catálogo (o temporales) con cantidades y guarde.',
        boton: '+ Nueva solicitud',
        ruta: '/app/pedidos',
      },
      {
        numero: 2,
        titulo: 'Revisión de Almacén y aprobación de SP',
        detalle:
          'Si hay stock total en Almacén General, el pedido se atiende internamente sin comprar. Si falta mercancía, pasa a Compras solo la columna «A comprar» tras pulsar «Aprobar Solicitud de Pedido».',
        boton: 'Aprobar Solicitud de Pedido',
      },
      {
        numero: 3,
        titulo: 'Cargar ofertas y elegir único o multi-proveedor',
        detalle:
          'Cargue cotizaciones (tasa BCV/USDT/USD y adjuntos). Acepte una oferta completa o pulse «🧩 Asignar por producto (multi-proveedor)» para dividir ítems generando sub-OC por cada proveedor ganador.',
        boton: '🧩 Asignar por producto (multi-proveedor)',
      },
      {
        numero: 4,
        titulo: 'Aprobar OC, indicar método/pago o corregir ante errores',
        detalle:
          'Pulse «✔ Aprobar OC» y luego «💳 Indicar método de pago / Enviar para Pagar». Ante errores o cambios use «✎ Editar OC (todo)», «↩ Re-elegir oferta», «⚠ Proveedor desistió», «💳 Editar método de pago / datos» o «⊘ Anular OC».',
        boton: '✔ Aprobar OC',
      },
    ],
    resultado:
      'Cada proveedor adjudicado queda con su OC trazable lista para pago, confirmación de retiro, recepción parcial/total en almacén y finalización evaluada.',
    revertir:
      'Mientras la OC no tenga abonos, pagos ni recepciones, puede devolverse a aprobación o anularse sin alterar existencias.',
    palabrasClave: ['solicitud', 'pedido', 'compras', 'multiproveedor', 'reintentar', 'corregir', 'desistio', 'oc'],
  },
  {
    id: 'guia-confirmar-retiro-y-cambiar-delivery',
    titulo: 'Cómo habilitar retiro para Delivery, entrega a domicilio o cambiar de Moto a Carga Pesada',
    area: 'COMPRAS_RETENCIONES',
    rolRequerido: 'Compras o Confirmador de Retiro',
    rutaMenu: 'Pedidos › Órdenes de Compra › Detalle de OC',
    rutaDirecta: '/app/delivery',
    resumen:
      'Autorización logística para que la mercancía sea retirada por Delivery (Moto/Motocarga), enviada a Carga Pesada o entregada directamente por el proveedor a domicilio.',
    pasos: [
      {
        numero: 1,
        titulo: 'Abrir la Orden de Compra en etapa de retiro',
        detalle:
          'Una vez pagada la OC (o aprobada como contra entrega / crédito enviado a recepción), abra el detalle de la orden y pulse «🚚 Confirmar retiro».',
        boton: '🚚 Confirmar retiro',
        ruta: '/app/pedidos',
      },
      {
        numero: 2,
        titulo: 'Seleccionar modalidad de entrega y almacén destino',
        detalle:
          'Elija «🛵 Delivery» (indicando Moto Delivery o Motocarga), «🚚 Carga pesada» (camión/flete) o «🏠 Con entrega a domicilio» (la lleva el proveedor, no entra a colas Delivery). Seleccione el almacén destino.',
      },
      {
        numero: 3,
        titulo: 'Cambiar de Moto a Carga Pesada si cambia el volumen',
        detalle:
          'Si el pedido ya fue liberado y luego requiere cambiar vehículo o modalidad (antes de ser recibido), pulse «🔄 Reelegir transporte» en la tarjeta de entrega, elija la nueva flota y confirme.',
        boton: '🔄 Reelegir transporte',
      },
    ],
    resultado:
      'La orden aparece de inmediato en el panel móvil y de escritorio de Delivery o Carga Pesada (o queda en espera directa si la entrega el proveedor).',
    revertir:
      'Puede reelegirse el transporte las veces necesarias antes de que Almacén confirme la recepción física.',
    palabrasClave: ['delivery', 'carga pesada', 'moto', 'motocarga', 'domicilio', 'retiro', 'reelegir transporte'],
  },
  {
    id: 'guia-duenos-y-almacen-terceros',
    titulo: 'Cómo añadir un nuevo dueño y crear un almacén o container de terceros (ej. Gobernación)',
    area: 'INVENTARIO_ALMACEN',
    rolRequerido: 'Inventario (Escritura) o Administrador',
    rutaMenu: 'Inventario › Dueños del material / Almacenes y sitios',
    rutaDirecta: '/app/inventario/duenos',
    resumen:
      'Aislamiento patrimonial por propietario: todo producto o entrada cargada dentro de un almacén/container hereda al dueño del sitio sin mezclar cuentas ni reportes con La Cantera.',
    pasos: [
      {
        numero: 1,
        titulo: 'Registrar el nuevo dueño (si aún no existe)',
        detalle:
          'Vaya a Inventario › Dueños del material y pulse «Nuevo dueño». Indique un código corto (ej. GOBERNACION) y el nombre completo del ente o tercero.',
        boton: 'Nuevo dueño',
        ruta: '/app/inventario/duenos',
      },
      {
        numero: 2,
        titulo: 'Crear el almacén o container asignando ese dueño',
        detalle:
          'Entre a Almacenes y sitios («+ Nuevo almacén») o en Inventario General pulse «+ Nuevo sitio». Elija Tipo (Almacén, Patio, Taller o Container) y seleccione al nuevo dueño en «Dueño del material».',
        boton: '+ Nuevo sitio',
        ruta: '/app/inventario/almacenes',
      },
      {
        numero: 3,
        titulo: 'Crear artículos o cargar entradas en 1 solo paso',
        detalle:
          'Al crear un producto o registrar una entrada dentro de ese sitio, la existencia heredará automáticamente al dueño del almacén y sus reportes quedarán separados.',
      },
    ],
    resultado:
      'El inventario de terceros aparece aislado en la pestaña «Gobernación / Terceros», con sus propios totales y reportes independientes.',
    revertir:
      'Si el almacén aún no tiene existencias ni movimientos, puede cambiar su dueño al editar el sitio o desactivar el dueño si queda sin almacenes ni máquinas asociadas.',
    palabrasClave: ['dueno', 'tercero', 'gobernacion', 'container', 'almacen', 'propiedad', '1 paso'],
  },
  {
    id: 'guia-cargar-documentos-administracion-y-config-retencion',
    titulo: 'Cómo cargar documentos en Administración y configurar el módulo de Retenciones',
    area: 'COMPRAS_RETENCIONES',
    rolRequerido: 'Administración / Configuración Fiscal',
    rutaMenu: 'Administración (/app/administracion) · Retenciones (/app/retenciones)',
    rutaDirecta: '/app/administracion?tab=documentos',
    resumen:
      'Control documental con vencimientos en Administración y parametrización multi-empresa de impuestos, correlativos R14, firma/sello y buzón en Retenciones.',
    pasos: [
      {
        numero: 1,
        titulo: 'Cargar o renovar documentos en Administración',
        detalle:
          'En Administración › Documentos seleccione la empresa en cabecera, suba hasta 10 archivos, asigne tipo (RIF, solvencias INCES/IVSS/FAOV/MINTRAS, permisos) y fecha de vigencia para activar alertas de 60/30/15 días.',
        boton: 'Subir documentos',
        ruta: '/app/administracion?tab=documentos',
      },
      {
        numero: 2,
        titulo: 'Abrir parámetros de Retenciones',
        detalle:
          'En Retenciones (/app/retenciones), elija la empresa arriba y pulse «⚙ Parámetros» en la barra superior.',
        boton: '⚙ Parámetros',
        ruta: '/app/retenciones',
      },
      {
        numero: 3,
        titulo: 'Configurar ajustes iniciales y avanzados',
        detalle:
          'En Ajustes: cargue datos fiscales, firma/sello, flujo de compras (estatus habilitados), empresas multi-empresa y buzón móvil. En Ajustes avanzados: conceptos ISLR, UT, % IVA/IGTF, supuestos y correlativo inicial R14.',
      },
    ],
    resultado:
      'La empresa queda operando con alertas vigentes de permisología y parámetros fiscales listos para retener IVA/ISLR/IGTF y exportar TXT/XML.',
    revertir:
      'Los cambios en parámetros aplican solo a retenciones nuevas; los comprobantes ya emitidos conservan intactos los datos y montos de su emisión.',
    palabrasClave: ['administracion', 'documentos', 'vencimiento', 'configurar', 'retenciones', 'parametros', 'correlativo'],
  },
]
