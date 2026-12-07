import type { Pestana } from '@/components/Pestanas'

/*
  LAS BARRAS DE PESTAÑAS DEL SISTEMA

  Viven aparte del componente y no junto a él por un motivo mecánico: un
  archivo que exporta un componente y además constantes rompe el refresco en
  caliente de Vite, que solo sabe reemplazar un módulo cuando todo lo que
  exporta son componentes. El lint lo avisa, y tiene razón.

  Que estén juntas tiene además una ventaja: se ve de un vistazo en qué se
  agrupó cada módulo, que es la decisión que de verdad importa aquí.
*/

/**
 * Las tres miradas al mismo material.
 *
 * 09/11/2026: la primera es la pantalla de inventario de MGG. Llevaba a la
 * pantalla vieja de Existencias, que se retiró (su dirección redirige aquí).
 */
export const PESTANAS_MATERIAL: Pestana[] = [
  { etiqueta: 'Inventario', a: '/app/inventario' },
  { etiqueta: 'Catálogo', a: '/app/inventario/articulos' },
  { etiqueta: 'Movimientos', a: '/app/inventario/movimientos' },
]

/**
 * Lo que sale y lo que se mueve, que es una sola pregunta partida en dos.
 *
 * Christopher, 16/09/2026: «nos solicitan querer ver las salidas y los
 * traslados en una misma pantalla». Estaban los dos en el libro, mezclados con
 * las entradas y sin forma de cruzarlos con el artículo, el almacenista o el
 * grupo que los recibió.
 */
/*
  Christopher, 16/09/2026, sobre la pestaña «Solicitudes»: «¿atiende qué
  exactamente? ¿Solicitudes de salida y traslado por igual?». Solo atendía
  salidas, y no lo decía. Ahora cada pestaña de acción tiene lo suyo entero —sus
  solicitudes y su forma directa—, y la consulta se llama por lo que es.
*/
export const PESTANAS_SALIDAS: Pestana[] = [
  { etiqueta: 'Historial', a: '/app/salidas' },
  { etiqueta: 'Salidas', a: '/app/salidas/solicitudes' },
  { etiqueta: 'Traslados', a: '/app/salidas/traslados' },
]

/**
 * Dónde se guarda: un taller es un almacén con máquinas dentro.
 *
 * Los dueños van aquí y no en Configuración porque no son un ajuste del
 * sistema: son una propiedad del sitio donde se guarda el material, y se eligen
 * desde el formulario que está dos pestañas más allá. Quien viene a crear un
 * almacén de la gobernación y descubre que el dueño no existe lo tiene a un
 * clic, no a tres menús.
 */
export const PESTANAS_SITIOS: Pestana[] = [
  { etiqueta: 'Depósitos y containers', a: '/app/inventario/almacenes' },
  { etiqueta: 'Talleres', a: '/app/inventario/talleres' },
  { etiqueta: 'Dueños del material', a: '/app/inventario/duenos' },
]

/** Quién trabaja aquí, y cuánto cobra su cargo. */
export const PESTANAS_PERSONAL: Pestana[] = [
  { etiqueta: 'Personal', a: '/app/nomina/personal' },
  { etiqueta: 'Tabulador de cargos', a: '/app/nomina/tabulador' },
  { etiqueta: 'Carnets', a: '/app/nomina/carnets' },
]

/** El período, en el orden en que se hace. */
export const PESTANAS_PERIODO: Pestana[] = [
  { etiqueta: '1 · Novedades', a: '/app/nomina/asistencia' },
  { etiqueta: '2 · Procesar', a: '/app/nomina/procesos' },
  { etiqueta: '3 · Recibos', a: '/app/nomina/recibos' },
]

/** Lo que no cambia cada quincena. */
export const PESTANAS_REGLAS: Pestana[] = [
  { etiqueta: 'Prestaciones sociales', a: '/app/nomina/prestaciones' },
  { etiqueta: 'Parámetros de nómina', a: '/app/nomina/parametros' },
  // Los bonos y descuentos que la casa se inventa. Van aquí y no en el período
  // porque son la lista, no el monto: lo que no cambia cada quincena.
  { etiqueta: 'Bonos y descuentos', a: '/app/nomina/conceptos' },
]

/** A quién se le compra, y qué papeles nos ha pasado. */
export const PESTANAS_PROVEEDORES: Pestana[] = [
  { etiqueta: 'Proveedores', a: '/app/compras/proveedores' },
  { etiqueta: 'Facturas recibidas', a: '/app/compras/facturas' },
]

/** Lo que se debe, por documento y agrupado por a quién. */
export const PESTANAS_DEUDAS: Pestana[] = [
  { etiqueta: 'Pagos por hacer', a: '/app/tesoreria/pagos' },
  { etiqueta: 'Por proveedor', a: '/app/tesoreria/por-pagar' },
]

/*
  Lo que dicen las compras cuando se miran juntas.

  El libro es una obligación fiscal —lo pide el SENIAT con ese formato— y el
  gasto por unidad es una pregunta de gerencia. Comparten pestaña porque las
  dos se responden con lo mismo: las compras del período, sumadas de otra
  manera.
*/
/*
  EL LIBRO DE COMPRAS SE FUE AL LIBRO MAYOR, EN TESORERÍA (24/09/2026).

  Se llevó consigo la razón por la que estas dos eran pestañas la una de la
  otra, así que «Gasto por unidad» se queda sin barra: una sola pestaña no es
  una barra de pestañas, es un título repetido.
*/
export const PESTANAS_ANALISIS: Pestana[] = [
  { etiqueta: 'Gasto por unidad', a: '/app/compras/gasto' },
]

/*
  LOS DOS LIBROS FISCALES, JUNTOS PERO NO REVUELTOS.

  El usuario los pidió «en conjunto Libro Mayor», y en conjunto quiere decir un
  solo sitio donde buscarlos — no una sola tabla. El de compras y el de ventas
  son dos libros que pide el SENIAT, cada uno con su formato: fundirlos en una
  lista sería juntar el IVA que se paga con el que se cobra, que es justo lo que
  el papel separa.

  Así que una pantalla, dos pestañas, y cada libro entero por dentro.
*/
/*
  REGISTRAR Y REPASAR, QUE SON DOS OFICIOS.

  La pantalla de compra directa solo registraba, y quien quería ver lo
  registrado no tenía dónde. Son dos momentos distintos —se compra con la
  factura en la mano, se repasa al cuadrar el mes— así que son dos pestañas y no
  una pantalla con una lista debajo del formulario.
*/
export const PESTANAS_COMPRA_DIRECTA: Pestana[] = [
  { etiqueta: 'Registrar', a: '/app/compras/directa' },
  { etiqueta: 'Historial', a: '/app/compras/directa/historial' },
]

export const PESTANAS_LIBRO_MAYOR: Pestana[] = [
  { etiqueta: 'Compras', a: '/app/tesoreria/libro-mayor' },
  { etiqueta: 'Ventas', a: '/app/tesoreria/libro-mayor/ventas' },
]
