import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { desenvolver, rpc } from './rpc'
import type { HechoDeFicha } from '@/components/Historial'

// ---------------------------------------------------------------------------
// Almacenes
// ---------------------------------------------------------------------------

export interface Almacen {
  id: number
  codigo: string
  nombre: string
  tipo: string
  ubicacion: string | null
  recibe_compras: boolean
  activo: boolean
  /**
   * Aqui puede entrar material que esta empresa no pago.
   *
   * El costo promedio se lleva por pareja (almacen, articulo), asi que un sitio
   * marcado con esto lleva el suyo aparte del resto — que es justamente de lo
   * que se trata. Hoy solo lo tiene el tanque del combustible inicial.
   */
  admite_sin_costo?: boolean
  /*
    DE QUIÉN ES LO QUE HAY AQUÍ.

    Christopher: «hay elementos, sillas, mesas, equipos, etc. que son de la
    gobernación, entre los items que tiene a disposición la cantera». Va en el
    ALMACÉN y no en el artículo porque veinte sillas pueden ser ocho de ellos y
    doce compradas: marcar el artículo obligaría a inventar dos sillas.
  */
  propietario?: string
  /*
    QUIÉN RESPONDE POR ESTE SITIO.

    Christopher: «se nos solicita que un empleado pueda ser responsable de algún
    área, como almacén(es), es decir, un empleado puede tener a su cargo uno o
    más almacenes». Por eso el cargo vive aquí y no una lista de almacenes en la
    ficha del empleado: así una persona puede aparecer en varios sin que nada lo
    impida, y cada sitio sigue teniendo una sola respuesta a «¿quién responde?».

    Puede quedar vacío. Un almacén sin encargado es un hecho —pasa cuando alguien
    se va— y obligar a rellenarlo solo consigue que se ponga a cualquiera.
  */
  responsable_id?: number | null
  /** Cuanto le cabe. Solo en un tanque de combustible. */
  capacidad?: string | null
  /** Cuantas ordenes aguanta a la vez. Solo en un taller. */
  trabajos_a_la_vez?: number | null
  /** Subalmacén de MGG (11/11/2026): el almacén del que cuelga, o nulo. */
  padre_id?: number | null
}

/** Colgar un almacén de otro, o soltarlo (nulo). La base impide las vueltas. */
export function useAsignarAlmacenPadre() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: { id: number; padre_id: number | null }) =>
      rpc('asignar_almacen_padre', { p_id: a.id, p_padre_id: a.padre_id }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['almacenes'] }),
  })
}

/**
 * Los almacenes en árbol: cada padre seguido de sus subalmacenes, con su
 * profundidad para sangrar. Lo que cuelga de un almacén que no está en la
 * lista sale arriba, como raíz.
 */
export function enArbol<T extends { id: number; nombre: string; padre_id?: number | null }>(
  lista: T[],
): { a: T; nivel: number }[] {
  const ids = new Set(lista.map((x) => x.id))
  const hijos = new Map<number | null, T[]>()
  for (const x of lista) {
    const p = x.padre_id && ids.has(x.padre_id) ? x.padre_id : null
    hijos.set(p, [...(hijos.get(p) ?? []), x])
  }
  const out: { a: T; nivel: number }[] = []
  const visto = new Set<number>()
  const bajar = (p: number | null, nivel: number) => {
    for (const x of (hijos.get(p) ?? []).sort((m, n) => m.nombre.localeCompare(n.nombre, 'es'))) {
      if (visto.has(x.id)) continue
      visto.add(x.id)
      out.push({ a: x, nivel })
      bajar(x.id, nivel + 1)
    }
  }
  bajar(null, 0)
  // Por si quedó algo fuera (no debería: la base impide las vueltas).
  for (const x of lista) if (!visto.has(x.id)) out.push({ a: x, nivel: 0 })
  return out
}

/*
  LOS TIPOS DE SITIO.

  `guardaMaterial` no es decoración: un patio de máquinas no lleva existencias, y
  la base lo rechaza en `private.registrar_movimiento` —el único sitio de toda la
  base que escribe el libro—. Aquí sirve para no ofrecerlo, que es la otra mitad
  de la misma regla: la base rechaza y la pantalla no propone.
*/
export const TIPOS_ALMACEN = [
  { valor: 'ALMACEN', etiqueta: 'Almacén / Depósito' },
  { valor: 'CONTAINER', etiqueta: 'Container (no suma al $ general)' },
  { valor: 'PATIO', etiqueta: 'Patio de material' },
  { valor: 'TALLER', etiqueta: 'Taller' },
  { valor: 'COMBUSTIBLE', etiqueta: 'Combustible' },
  { valor: 'TRANSITO', etiqueta: 'En tránsito' },
  /*
    Christopher: «debemos ampliar las opciones, incluso añadir un lugar que sea
    un patio, pero no de material, pensado por ejemplo para patio de máquinas o
    vehículos». Es un tipo y no una casilla sobre los que ya hay: una casilla
    dejaría marcar un taller como que no guarda material, y un taller así no
    podría recibir el repuesto que va a montar.
  */
  { valor: 'PATIO_MAQUINAS', etiqueta: 'Patio de máquinas y vehículos' },
]

/** Un container es un depósito independiente que NO suma al valor $ del inventario general. */
export const esContainer = (tipo?: string | null) => tipo === 'CONTAINER'

/** ¿Suma este sitio al valor en dólares ($) del inventario general? */
export const sumaAlValorGeneral = (tipo?: string | null) =>
  !esContainer(tipo) && tipo !== 'PATIO_MAQUINAS' && tipo !== 'COMBUSTIBLE' && tipo !== 'TRANSITO'

/** Los tipos donde de verdad se puede llevar existencia. */
export const SITIOS_SIN_MATERIAL = ['PATIO_MAQUINAS']

export const guardaMaterial = (tipo?: string | null) =>
  !SITIOS_SIN_MATERIAL.includes(tipo ?? '')

/*
  «EN CAMINO» SÍ LLEVA EXISTENCIA, PERO NO SE OFRECE.

  Es donde espera lo que ya salió de un sitio y todavía no llegó al otro, y solo
  lo mueven los traslados: la base cierra cualquier otra puerta. Ofrecerlo en un
  desplegable sería ofrecer una puerta cerrada. Lo que hay ahí se ve igual en
  Existencias, que no lee de esta lista.
*/
export const SITIOS_DEL_SISTEMA = ['TRANSITO']

/**
 * Los sitios.
 *
 * POR QUÉ LOS QUE NO GUARDAN MATERIAL SE ESCONDEN POR DEFECTO
 *
 * Este gancho lo llaman veinte pantallas, y diecinueve de ellas preguntan
 * «¿a qué almacén?» para mover material. Un patio de máquinas no lleva
 * existencias —la base lo rechaza— así que ofrecerlo en esos veinte
 * desplegables sería ofrecer diecinueve puertas cerradas.
 *
 * El defecto es el que no puede hacer daño: se esconden, y las dos pantallas
 * que sí los necesitan —la lista de sitios y «dónde se resguarda» de una
 * máquina— los piden a propósito. Al revés habría hecho falta acordarse de
 * filtrar en diecinueve sitios, y de eso uno se olvida.
 */
export function useAlmacenes(soloActivos = true, conSitiosSinMaterial = false, activa = true) {
  return useQuery({
    queryKey: ['almacenes', soloActivos, conSitiosSinMaterial],
    enabled: activa,
    queryFn: async () => {
      let q = supabase.from('almacenes').select('*').order('nombre')
      if (soloActivos) q = q.eq('activo', true)
      const filas = (await desenvolver<Almacen[]>(await q)).filter(
        (a) => !SITIOS_DEL_SISTEMA.includes(a.tipo),
      )
      return conSitiosSinMaterial ? filas : filas.filter((a) => guardaMaterial(a.tipo))
    },
    staleTime: 5 * 60_000,
  })
}

export function useGuardarAlmacen() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: Partial<Almacen> & { codigo: string; nombre: string; tipo: string }) =>
      rpc<number>('guardar_almacen', {
        p_id: a.id ?? null,
        p_codigo: a.codigo,
        p_nombre: a.nombre,
        p_tipo: a.tipo,
        p_ubicacion: a.ubicacion ?? null,
        p_recibe_compras: a.recibe_compras ?? false,
        p_activo: a.activo ?? true,
        // Solo significan algo en su tipo: la capacidad en un tanque y los
        // trabajos a la vez en un taller. La base rechaza lo demas.
        p_capacidad: a.capacidad ?? null,
        p_trabajos_a_la_vez: a.trabajos_a_la_vez ?? null,
        // Nulo deja el que tenga; en un alta, la base pone la casa.
        p_propietario: a.propietario ?? null,
        // Este SÍ viaja tal cual: soltar el cargo es una decisión, y si nulo
        // significara «déjalo como está» no habría manera de soltarlo.
        p_responsable_id: a.responsable_id ?? null,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['almacenes'] }),
  })
}

/*
  DE QUIÉN PUEDE SER ALGO.

  Una tabla y no un booleano «es de la gobernación» porque ya se sabe que van a
  ser más de dos: en la conversación de facturación aparecieron la gobernación,
  Rápido y la comunidad. `es_la_casa` marca cuál somos nosotros, y solo puede
  haber uno.
*/
export interface Propietario {
  codigo: string
  nombre: string
  es_la_casa: boolean
  activo: boolean
}

/**
 * Los dueños.
 *
 * `soloActivos` en falso solo lo pide la pantalla que los administra: en un
 * desplegable, ofrecer un dueño retirado es ofrecer una puerta cerrada.
 */
export function usePropietarios(soloActivos = true) {
  return useQuery({
    queryKey: ['propietarios', soloActivos],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      let q = supabase.from('propietarios').select('codigo, nombre, es_la_casa, activo')
      if (soloActivos) q = q.eq('activo', true)
      return desenvolver<Propietario[]>(await q.order('orden'))
    },
  })
}

/*
  ALTA Y CORRECCIÓN DE UN DUEÑO.

  Christopher: «no se apreció dónde ubicar lo de la gobernación o registrarlo».
  Hasta hoy la tabla tenía sus dos filas metidas a mano en una migración y
  ninguna puerta.

  `es_la_casa` NO viaja, y la función tampoco lo acepta: de esa marca cuelga
  «cuánto vale lo nuestro», y moverla desde un formulario de catálogo cambiaría
  esa respuesta sin que nadie relacionara las dos cosas.
*/
export function useGuardarPropietario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: { codigo: string; nombre: string; activo?: boolean; orden?: number }) =>
      rpc<string>('guardar_propietario', {
        p_codigo: d.codigo,
        p_nombre: d.nombre,
        p_activo: d.activo ?? true,
        p_orden: d.orden ?? null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['propietarios'] })
      // El nombre del dueño se pinta en almacenes y máquinas: si cambia, ahí
      // también.
      void qc.invalidateQueries({ queryKey: ['almacenes'] })
      void qc.invalidateQueries({ queryKey: ['maquinaria'] })
    },
  })
}

/*
  CUÁNTO VALE LO DE CADA DUEÑO.

  Christopher: «no podemos omitir la pregunta de ¿cuánto vale todo el inventario?
  ¿cuánto vale lo de la cantera o lo de la gobernación por separado?».

  Son tres preguntas y las tres son legítimas: lo que se custodia, lo que es
  patrimonio y lo que hay que devolver. Un número solo no contesta ninguna sin
  ambigüedad, y el material ajeno SÍ se valora — entra con su valor declarado
  como cualquier otra entrada.

  Una fila por dueño y no dos columnas fijas: «por separado» hoy son dos y mañana
  cuatro. El dueño sale aunque no tenga nada, porque un cero es una respuesta.
*/
export interface InventarioDeDueno {
  propietario: string
  nombre: string
  es_la_casa: boolean
  orden: number
  articulos: number
  valor_usd: string
  almacenes: number
}

export function useInventarioPorDueno() {
  return useQuery({
    queryKey: ['existencias', 'por-dueno'],
    staleTime: 60_000,
    queryFn: async () =>
      desenvolver<InventarioDeDueno[]>(
        await supabase.from('v_inventario_por_dueno').select('*').order('orden'),
      ),
  })
}

// ---------------------------------------------------------------------------
// Existencias
// ---------------------------------------------------------------------------

export interface Existencia {
  almacen_id: number
  almacen_codigo: string
  almacen: string
  /** El tipo de sitio. «TRANSITO» es «En tránsito»: ahí solo mueven los traslados. */
  almacen_tipo?: string | null
  articulo_id: number
  articulo_codigo: string
  articulo: string
  categoria: string
  unidad: string
  stock_minimo: string
  existencia: string
  /** De la existencia, cuánto está en manos de alguien y no se puede entregar. */
  prestadas: string
  /** Lo que se puede entregar hoy: existencia menos lo prestado. */
  disponibles: string
  valor_usd: string
  costo_promedio_usd: string | null
  ultimo_movimiento: string | null
  /*
    DE QUIÉN ES LO QUE HAY AQUÍ.

    Desde que el dueño viaja con el material, un almacén puede tener tres bombas
    nuestras y ocho de la gobernación. La fila sigue siendo una —partirla habría
    roto todas las pantallas que cuentan renglones— con el reparto dentro.

    `duenos` es un arreglo y no dos columnas porque los dueños son N. Solo entran
    los que tienen saldo positivo ahí: uno que ya se llevó lo suyo no está en ese
    almacén, y ofrecerlo en un desplegable sería ofrecer un cero.
  */
  existencia_propia: string
  existencia_ajena: string
  duenos: string[]
  /*
    CUÁNTO DE ESO NO TIENE PRECIO.

    «20 sillas · 120,00 USD» contesta a medias sin avisar: quien lo lee saca que
    cada silla vale 6, y no vale 6 ninguna. La cifra del valor es cierta —vale eso
    lo que está valorado— y esto dice cuánto queda fuera de la cuenta.
  */
  existencia_sin_valorar: string
}

export function useExistencias(almacenId?: number, activa = true) {
  return useQuery({
    queryKey: ['existencias', almacenId ?? 'todos'],
    queryFn: async () => {
      let q = supabase.from('v_existencias').select('*').order('articulo')
      if (almacenId) q = q.eq('almacen_id', almacenId)
      return desenvolver<Existencia[]>(await q)
    },
    enabled: activa,
  })
}

/**
 * El inventario de la empresa entero, sin partir por almacén.
 *
 * POR QUÉ NO SE SUMA EN LA PANTALLA
 *
 * La existencia sí se podría sumar aquí. El costo promedio no: promediar los
 * promedios de cada almacén da un número que no es el costo de nada. La vista
 * lo recalcula sobre el libro completo, que es la única forma de que cuadre.
 */
export interface ExistenciaTotal {
  articulo_id: number
  articulo_codigo: string
  articulo: string
  categoria: string
  unidad: string
  stock_minimo: string
  densidad_ton_m3: string | null
  existencia: string
  prestadas: string
  disponibles: string
  modo_entrega: string
  /** La misma existencia en la otra medida. Nula si nadie midió la densidad. */
  existencia_equivalente: string | null
  unidad_equivalente: string | null
  valor_usd: string
  costo_promedio_usd: string | null
  /** En cuántos almacenes o talleres ha pasado por el libro. */
  almacenes: number
  ultimo_movimiento: string | null
  /*
    EL REPARTO POR DUEÑO, DENTRO DE LA MISMA FILA.

    Christopher preguntó si unas botas que tienen los dos dueños son dos
    artículos, y si habría que retocar el código para diferenciarlas en los
    reportes. No: son unas botas, y partir el código dejaría «¿cuántas botas
    hay?» sin respuesta a menos que uno se sepa los dos códigos.

    La diferenciación se hace con la dimensión del dueño, que es lo que son
    estas cuatro columnas. Una fila por artículo con el desglose dentro, en vez
    de dos filas que ya no se pueden sumar.
  */
  existencia_propia: string
  existencia_ajena: string
  /** Nulos sin INVENTARIO.VER_VALORACION, igual que `valor_usd`. */
  valor_propio_usd: string | null
  valor_ajeno_usd: string | null
  /** Cuánto de eso no tiene precio declarado. Ver `Existencia`. */
  existencia_sin_valorar: string
}

export function useExistenciasTotales(activa = true) {
  return useQuery({
    queryKey: ['existencias-totales'],
    queryFn: async () =>
      desenvolver<ExistenciaTotal[]>(
        await supabase.from('v_existencias_totales').select('*').order('articulo'),
      ),
    enabled: activa,
  })
}

/**
 * Dónde está repartido un artículo.
 *
 * Es el escalón que faltaba entre el total de la empresa y un almacén
 * concreto: ver que hay 400 sacos no dice en cuál de los cuatro sitios
 * buscarlos.
 */
export function useExistenciasDeArticulo(articuloId: number | null) {
  return useQuery({
    queryKey: ['existencias-articulo', articuloId],
    queryFn: async () =>
      desenvolver<Existencia[]>(
        await supabase
          .from('v_existencias')
          .select('*')
          .eq('articulo_id', articuloId!)
          .order('almacen'),
      ),
    enabled: articuloId !== null,
  })
}

// ---------------------------------------------------------------------------
// Movimientos
// ---------------------------------------------------------------------------

export interface Movimiento {
  id: number
  numero: string
  fecha: string
  tipo: string
  signo: number
  almacen_id: number
  articulo_id: number
  cantidad: string
  unidad: string
  costo_usd: string
  valor_usd: string
  orden_id: number | null
  nota: string | null
  /** El papel que respalda esta salida. Varios renglones de la misma nota lo comparten. */
  nota_salida: string | null
  registrado_por: string | null
  registrado_en: string
  almacen: { nombre: string } | null
  articulo: { codigo: string; nombre: string } | null
  /** La compra de la que vino, si vino de una. La marca `directa` cuelga de la solicitud. */
  orden: { numero: string; solicitud: { directa: boolean } | null } | null
  /**
   * Cuántas veces se salió el costo del promedio que el artículo ya tenía,
   * cuando alguien vio el aviso y lo guardó igual. Nulo es lo normal.
   */
  aviso_costo: string | null
  /**
   * Lo que la persona contó, al lado de lo que el sistema opera.
   *
   * «7 TAMBOR + 10 L» junto a «1.466 L». Quien contó siete tambores no
   * reconoce 1.466 al releerlo dentro de un mes, y entonces no puede cuadrar el
   * movimiento contra su hoja de conteo. Nulas cuando se contó directamente en
   * la unidad de operación, que es lo normal.
   *
   * No se derivan una de otra a propósito: `unidades_por_presentacion` se puede
   * editar en el catálogo, y un asiento viejo contaría entonces una mentira
   * nueva. Un movimiento tiene que poder leerse dentro de diez años sin
   * depender de una tabla que cambia.
   */
  cantidad_capturada: string | null
  unidad_capturada: string | null
  suelto_capturado: string | null
  /**
   * Por qué salió, con las palabras que la razón tenía en la lista ese día:
   * «VENTA», «SE USO TRABAJANDO». Es lo que dicen la fila, el detalle, el papel
   * y la auditoría. Nula en lo anterior al 15/09/2026: ver `motivoDeSalida`.
   */
  razon_salida?: string | null
  /**
   * Para qué grupo de gente salió: el nodo del organigrama —un área o un
   * cargo— que lo recibe. Obligatorio al sacar desde el 16/09/2026; nulo en lo
   * anterior y en lo que no es una salida. El nombre, en `useGruposDeSalida`.
   */
  grupo_id?: number | null
  /**
   * Cuando la salida no va a un grupo de la empresa: a quién va —una empresa o
   * una persona— y quién responde por ello. Van juntas o no van: ver
   * `paraQuienSalio`.
   */
  destino_externo?: string | null
  responsable_externo?: string | null
  /**
   * Por qué puerta pasó: la ruta de la petición que lo escribió. Nulo en lo
   * anterior al 16/09/2026 y en lo que corre sin petición. Ver
   * `puertaEnPalabras`.
   */
  hecho_con?: string | null
  /**
   * La causa de las salidas viejas que se anotaron como baja —«Robado»—. Ya no
   * se escriben; las que hay se siguen leyendo. Según cómo lo resuelva el
   * servidor llega como objeto o como lista de uno: ver `bajaDe`.
   */
  baja?:
    | { causa: string; destino: string | null }
    | Array<{ causa: string; destino: string | null }>
    | null
  /** De quién es lo que se movió. */
  propietario?: string | null
  /** El costo tal como se tecleó, antes de pasarlo a dólares, y en qué moneda. */
  costo_capturado?: string | null
  moneda_capturada?: string | null
}

export const TIPOS_MOVIMIENTO: Record<string, string> = {
  ENTRADA_COMPRA: 'Entrada por compra',
  ENTRADA_PRODUCCION: 'Entrada de producción',
  ENTRADA_DEVOLUCION: 'Devolución',
  /*
    «Entrada directa» se leia como «compra directa» y significan lo contrario:
    esta es la que NO tiene compra detras —un saldo inicial, un traslado de otra
    empresa del grupo, material que ya estaba cuando llego el sistema— mientras
    que una compra directa SI es una compra, con su orden y su factura, y entra
    como ENTRADA_COMPRA. Lo pregunto Christopher el 7/09/2026, y si lo pregunta
    quien conoce el sistema, quien lo usa ya se lo habia preguntado.
  */
  ENTRADA_DIRECTA: 'Entrada sin compra',
  SALIDA_CONSUMO: 'Salida a consumo',
  SALIDA_DESPACHO: 'Salida por despacho',
  // Compra por intercambio (17/09/2026): el material pagó una orden de compra.
  SALIDA_INTERCAMBIO: 'Salida como pago de una compra',
  SALIDA_MERMA: 'Merma',
  // «Todo será englobado por Salida» —Christopher, 15/09/2026—. Ya no se
  // escribe: lo llevan solo las salidas viejas, que se leen «Salida · Robado».
  SALIDA_BAJA: 'Salida',
  AJUSTE_COSTO: 'Corrección de costo',
  AJUSTE_POSITIVO: 'Ajuste por conteo (sobrante)',
  AJUSTE_NEGATIVO: 'Ajuste por conteo (faltante)',
  TRANSFERENCIA_SALIDA: 'Traslado, salida',
  TRANSFERENCIA_ENTRADA: 'Traslado, entrada',
  /*
    CAMBIAR DE DUEÑO NO ES UN TRASLADO, y por eso lleva nombre propio.

    Los dos mueven material de una columna a otra, pero un traslado contesta
    «se movió de patio» y esto contesta «dejó de ser nuestro». Con el mismo
    rótulo, ningún reporte podría distinguirlos, y la segunda es la que le
    interesa a quien cuadra con el ente.
  */
  CAMBIO_DUENO_SALIDA: 'Dejó de ser suyo',
  CAMBIO_DUENO_ENTRADA: 'Pasó a ser suyo',
  REVERSO: 'Reverso',
}

export function useMovimientos(
  filtros: {
    almacenId?: number
    articuloId?: number
    desde?: string
    hasta?: string
    /** Quién lo registró. */
    registradoPor?: string
    /** A qué grupo del organigrama salió. */
    grupoId?: number
    /*
      EL NÚMERO DE UN PAPEL QUE SE TIENE EN LA MANO.

      Christopher, 28/09/2026: «en las notas de salida y de entrega poder
      buscar una nota en específico». Quien llega con un NS escrito en un
      papel no quiere acotar por artículo ni por fecha: quiere ese número.

      Se busca en la BASE y no en la lista, porque la lista son los 200 más
      recientes: una nota de hace tres meses no está entre ellos, y filtrar
      aquí devolvería «no hay nada» sobre una nota que sí existe. Se compara
      contra el número de la nota de salida y contra el del propio
      movimiento, que es el otro número impreso.
    */
    nota?: string
    /*
      QUÉ TIPOS SE QUIEREN VER.

      El libro los trae todos; la pantalla de salidas y traslados pide solo los
      suyos. Se filtra en la BASE y no aquí porque la consulta devuelve los 200
      más recientes: filtrar después dejaría una lista de salidas con tres filas
      porque las otras ciento noventa y siete eran entradas.
    */
    tipos?: string[]
    /*
      CUÁNTOS SE TRAEN, Y POR QUÉ SE PUEDE PEDIR MÁS.

      Doscientos es lo que necesita una lista que se mira: nadie recorre con la
      vista el renglón mil. Pero desde que el libro SUMA —cuánto salió de arena,
      cuántas veces lo movió alguien, cuánto en enero contra abril— el tope deja
      de ser cosmético: un total calculado sobre doscientos de trescientos es un
      número equivocado, y encima calladamente.

      Así que se puede pedir más, y solo lo pide quien va a sumar. Las pantallas
      que únicamente listan se quedan en doscientos y no pagan por la diferencia.
    */
    tope?: number
  } = {},
  /*
    Para quien solo quiere saber SI hay movimientos —el formulario del artículo,
    antes de dejar cambiarle la unidad— y no quiere traerse doscientos mientras
    nadie mira. Por defecto se pide, que es lo que hace el libro.
  */
  habilitado = true,
) {
  return useQuery({
    enabled: habilitado,
    queryKey: ['movimientos', filtros],
    queryFn: async () => {
      let q = supabase
        .from('inventario_movimientos')
        /*
          La orden viaja con el movimiento para poder decir DE QUE compra vino.
          Sin eso las dos se ven igual en la lista, y son distintas: una orden
          normal se aprueba antes de comprar y la directa se registra con la
          factura ya en la mano.

          `directa` NO esta en `ordenes_compra` —se comprobo ejecutando, la
          primera version de esto reventaba con «column ordenes_compra_1.directa
          does not exist»—. Vive en la solicitud que origino la orden, asi que
          hay que saltar dos veces: movimiento -> orden -> solicitud.
        */
        .select(
          '*, almacen:almacenes(nombre), articulo:articulos(codigo, nombre), orden:ordenes_compra(numero, solicitud:solicitudes_pedido(directa)), baja:inventario_bajas(causa, destino)',
        )
        .order('registrado_en', { ascending: false })
        .limit(filtros.tope ?? 200)

      if (filtros.almacenId) q = q.eq('almacen_id', filtros.almacenId)
      if (filtros.articuloId) q = q.eq('articulo_id', filtros.articuloId)
      if (filtros.registradoPor) q = q.eq('registrado_por', filtros.registradoPor)
      if (filtros.grupoId) q = q.eq('grupo_id', filtros.grupoId)
      if (filtros.tipos && filtros.tipos.length > 0) q = q.in('tipo', filtros.tipos)

      // Las comas y los paréntesis rompen la sintaxis del `or` de PostgREST.
      const aguja = (filtros.nota ?? '').replace(/[,()]/g, ' ').trim()
      if (aguja) q = q.or(`nota_salida.ilike.%${aguja}%,numero.ilike.%${aguja}%`)

      /*
        Se filtra por `fecha`, no por `registrado_en`.

        Son distintas a propósito: una entrada del sábado se puede registrar el
        lunes, y quien pregunta «qué se movió el sábado» pregunta por el día en
        que pasó, no por el día en que alguien lo escribió. `registrado_en`
        sigue mandando en el orden de la lista, que ahí sí importa el momento
        exacto para desempatar dos movimientos del mismo día.
      */
      if (filtros.desde) q = q.gte('fecha', filtros.desde)
      if (filtros.hasta) q = q.lte('fecha', filtros.hasta)

      return desenvolver<Movimiento[]>(await q)
    },
  })
}

export interface ReferenciaDeFotos {
  origen: 'SALIDA' | 'DESPACHO'
  referencia: string
}

/*
  A QUÉ PAPEL PREGUNTARLE LAS FOTOS DE ESTE MOVIMIENTO, SI TIENE.

  El movimiento no lo sabe por sí solo —ver el porqué en la migración
  `de_donde_salen_las_fotos_de_un_movimiento`—, así que se le pregunta a la
  base, que sí puede cruzar las tablas que hace falta. `null` cuando el
  movimiento no nació de ninguna salida ni despacho —una entrada, un ajuste,
  un reverso, un traslado— y por tanto no hay fotos que buscar.
*/
export function useReferenciaDeFotosDelMovimiento(movimientoId: number | null) {
  return useQuery({
    enabled: movimientoId != null,
    queryKey: ['referencia-de-fotos-del-movimiento', movimientoId],
    queryFn: async () => {
      const filas = await rpc<ReferenciaDeFotos[]>('referencia_de_fotos_del_movimiento', {
        p_movimiento_id: movimientoId,
      })
      return filas[0] ?? null
    },
  })
}

/**
 * Toda escritura de inventario invalida existencias, movimientos, el tablero
 * de compras y los avisos: una recepción cierra una orden y emite una
 * notificación, así que refrescar solo el inventario dejaría el resto de la
 * pantalla contando otra cosa.
 */
function useAccionInventario<A>(fn: (args: A) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['existencias'] })
      /*
        «existencias-totales» y «existencias-articulo» NO cuelgan de
        «existencias»: son claves propias, así que invalidar solo la primera
        dejaba la vista «Todo el inventario» y el desglose «Ver dónde está»
        enseñando lo de antes hasta recargar la página a mano. Un ajuste hecho
        ahí parecía no haber pasado.
      */
      void qc.invalidateQueries({ queryKey: ['existencias-totales'] })
      void qc.invalidateQueries({ queryKey: ['existencias-articulo'] })
      void qc.invalidateQueries({ queryKey: ['movimientos'] })
      void qc.invalidateQueries({ queryKey: ['compras'] })
      void qc.invalidateQueries({ queryKey: ['notificaciones'] })
      // Aceptar o recibir un traslado mueve existencias y cambia su estado.
      void qc.invalidateQueries({ queryKey: ['traslados'] })
    },
  })
}

/** El parte que da la base antes de corregir un costo. Lo devuelve entero. */
export interface ImpactoDeCosto {
  articulo: string
  unidad: string
  existencia: number
  costo_actual: number
  valor_actual: number
  /** Ya en dólares: lo convirtió la base. */
  costo_correcto: number
  /** La cifra tal como se tecleó, en `moneda`. */
  costo_declarado: number
  moneda: string
  /** Con qué se convirtió: la tasa de `moneda` y la del dólar, del día de la factura. */
  tasa: number
  tasa_usd: number
  fecha_tasa: string
  valor_corregido: number
  ajuste: number
  /** Lo que ya salió del almacén cargado al costo equivocado. */
  ya_salio: number
  ya_salio_cargado_a: number
  ya_salio_deberia_ser: number
  /**
   * Lo que no se recupera: eso ya se le cargó a una máquina o a un centro de
   * costo, y corregir hoy no reprecia lo que salió ayer.
   *
   * La base lo devuelve a propósito, y por eso la pantalla lo enseña: esconder
   * la parte incómoda sería peor que no tener la herramienta.
   */
  no_se_recupera: number
}

/**
 * Qué pasaría si se corrige el costo. Solo lee.
 *
 * Va antes de la corrección y no después: «los sistemas deben ser similar a un
 * runbook, o pasos secuenciales» —Christopher, 7/09/2026—. Quien va a mover
 * medio millón de dólares de valoración tiene que ver el número antes.
 */
export function useImpactoDeCorregirCosto(
  almacenId: number | null,
  articuloId: number | null,
  costo: number,
  /*
    La moneda de la factura y el día de su tasa. La conversión la hace la base
    —regla 4— y devuelve la cifra en dólares junto a la tasa que usó, para que la
    pantalla enseñe lo que se va a guardar antes de guardarlo.
  */
  moneda = 'USD',
  fechaTasa: string | null = null,
) {
  return useQuery({
    queryKey: ['impacto-costo', almacenId, articuloId, costo, moneda, fechaTasa],
    enabled: !!almacenId && !!articuloId && Number.isFinite(costo) && costo >= 0,
    queryFn: () =>
      rpc<ImpactoDeCosto>('impacto_de_corregir_costo', {
        p_almacen_id: almacenId,
        p_articulo_id: articuloId,
        p_costo_correcto: costo,
        p_moneda: moneda,
        p_fecha_tasa: fechaTasa,
      }),
  })
}

/**
 * Corregir el costo promedio de un artículo en un almacén.
 *
 * NO EDITA NADA: el libro es inmutable a propósito. Escribe un par de
 * movimientos —sale todo al costo equivocado, vuelve a entrar todo al
 * correcto—, así que la existencia no cambia y los dos renglones quedan a la
 * vista en el historial. Una corrección de esta magnitud tiene que verse.
 *
 * Exige `INVENTARIO.AJUSTAR_COSTO`, que el rol ALMACEN NO tiene y es
 * deliberado: «almacén no tiene interés sobre el precio o valor de las cosas,
 * pero sí en que sus ítems estén rigurosamente contados» —Christopher—. Esto no
 * cambia ni una unidad contada; cambia dinero. Y avisa a ADMIN y a
 * GERENTE_GENERAL, porque el valor del inventario sale en informes de gerencia.
 */
export function useCorregirCosto() {
  return useAccionInventario(
    (c: {
      almacen_id: number
      articulo_id: number
      /** En la moneda de la factura: la base lo pasa a dólares con la tasa de ese día. */
      costo_correcto: number
      motivo: string
      fecha?: string
      moneda?: string
      /** El día de la factura, cuya tasa convierte. Sin él, el del movimiento. */
      fecha_tasa?: string | null
    }) =>
      rpc<number>('corregir_costo', {
        p_almacen_id: c.almacen_id,
        p_articulo_id: c.articulo_id,
        p_costo_correcto: c.costo_correcto,
        p_motivo: c.motivo,
        p_fecha: c.fecha ?? null,
        p_moneda: c.moneda ?? 'USD',
        p_fecha_tasa: c.fecha_tasa ?? null,
      }),
  )
}

export interface RenglonRecibido {
  orden_renglon_id: number
  cantidad: number
  /**
   * Alguien vio que el precio de la orden se sale de lo que el artículo viene
   * costando, y decidió recibirlo igual.
   *
   * `registrar_recepcion` tiene la misma reja que las entradas: el precio del
   * renglón se tecleó en algún momento y de ahí pasa al libro. Sin esta clave
   * la recepción rebota entera —los demás renglones incluidos— con un mensaje
   * que dice «acéptalo», y hasta hoy no había nada que aceptar en la pantalla.
   */
  confirmado?: boolean
}

export function useRegistrarRecepcion() {
  return useAccionInventario(
    (r: {
      orden_id: number
      almacen_id: number
      renglones: RenglonRecibido[]
      nota?: string
      fecha?: string
    }) =>
      rpc<number>('registrar_recepcion', {
        p_orden_id: r.orden_id,
        p_almacen_id: r.almacen_id,
        p_renglones: r.renglones,
        p_nota: r.nota || null,
        p_fecha: r.fecha || null,
      }),
  )
}

/**
 * Recibir de golpe todo lo que falta de una orden.
 *
 * `registrar_recepcion` pide la lista de qué llegó y con qué id de renglón, que
 * es lo correcto para una recepción parcial. Quien acaba de cargar una compra
 * directa no tiene esos ids —los acaba de crear la base— y además no tiene nada
 * que elegir: el material ya está entero.
 *
 * Por debajo llama a la de siempre, así que conserva sus cuatro comprobaciones,
 * incluida la del papel del proveedor.
 */
export function useRecibirOrdenCompleta() {
  return useAccionInventario(
    (r: { orden_id: number; almacen_id: number; nota?: string | null; fecha?: string | null }) =>
      rpc<number>('recibir_orden_completa', {
        p_orden_id: r.orden_id,
        p_almacen_id: r.almacen_id,
        p_nota: r.nota || null,
        p_fecha: r.fecha || null,
      }),
  )
}

/**
 * Meter mercancía sin una compra detrás.
 *
 * El saldo con el que arranca un almacén, algo comprado por fuera, material
 * que trae alguien. Lleva costo propio — al revés que el ajuste de conteo, que
 * hereda el promedio— porque aquí el costo es un dato que se conoce, y sin él
 * el almacén quedaría lleno y valorado en nada.
 *
 * `sin_costo` es la excepción declarada a eso, y no un atajo. Llegó combustible
 * trasladado desde la base principal del grupo, donde ya se registró el gasto:
 * no hay factura porque no hubo compra aquí. Marcándolo, el costo entra en cero
 * y la base exige a cambio una explicación entera de dónde vino y quién asumió
 * el gasto — que dentro de un año es lo único que lo va a contestar.
 */
export function useRegistrarEntrada() {
  return useAccionInventario(
    (e: {
      almacen_id: number
      articulo_id: number
      cantidad: number
      costo_usd: number
      motivo: string
      referencia?: string | null
      fecha?: string
      /** El gasto lo asumió otra empresa del grupo. Obliga a costo cero. */
      sin_costo?: boolean
      /**
       * Alguien vio el aviso de costo raro y decidió guardarlo igual.
       *
       * Esta puerta también tiene la reja de las diez veces. Sin mandar esto,
       * cargar combustible a precio de mercado sobre un promedio subsidiado
       * fallaba con un «acéptalo» que la pantalla no ofrecía cómo aceptar.
       */
      confirmado?: boolean
      /*
        NO SE SABE CUÁNTO VALE, que no es lo mismo que no costó nada.

        `sin_costo` dice «lo pagó otra empresa»: es un cero comprobable. Esto
        dice que no hay cifra. Las sillas de la gobernación llegan así, y
        escribir cero diría que no valen nada.

        Lo pidió Christopher, y el porqué llegó después: el inventario de la
        gobernación está sin hacer, van a cargar cientos de renglones sin precio,
        y exigir una cifra obligaría a inventarla.
      */
      sin_valor?: boolean
    }) =>
      rpc<number>('registrar_entrada', {
        p_almacen_id: e.almacen_id,
        p_articulo_id: e.articulo_id,
        p_cantidad: e.cantidad,
        p_costo_usd: e.costo_usd,
        p_motivo: e.motivo,
        p_referencia: e.referencia ?? null,
        p_fecha: e.fecha ?? null,
        p_sin_costo: e.sin_costo ?? false,
        p_confirmado: e.confirmado ?? false,
        p_sin_valor: e.sin_valor ?? false,
      }),
  )
}

/** Un renglón de una entrada: a qué almacén, qué, cuánto, y cuánto costó en qué moneda. */
export interface RenglonDeEntrada {
  /**
   * A qué almacén entra ESTE renglón.
   *
   * Mismo criterio que `registrar_salidas` (03/11/2026): una entrada puede
   * repartirse entre más de un sitio —parte del lote al almacén general, el
   * resto al de obra—, y obligar a una entrada por almacén parte en dos un
   * papel que es uno solo.
   */
  almacen_id: number
  articulo_id: number
  /**
   * Lo suelto, en la unidad de operación.
   *
   * Con `presentaciones` al lado esto son «los diez litros del octavo tambor»;
   * sin ella, la cantidad entera de siempre.
   */
  cantidad: number
  /**
   * Bultos enteros contados: los siete tambores de «7 tambores y 10 L».
   *
   * LA SUMA LA HACE LA BASE, y ése es el punto. `private.en_unidad_base`
   * multiplica por `unidades_por_presentacion` y guarda al lado lo que la
   * persona contó —7, TAMBOR, 10— para que el asiento se pueda cuadrar contra
   * la hoja de conteo dentro de un año. Si el navegador mandara ya la
   * multiplicación hecha, esas tres cifras se perderían y la base volvería a no
   * tener ni idea de que existen los tambores.
   */
  presentaciones?: number | null
  /**
   * En cuál de las presentaciones se contó.
   *
   * SIN ESTO, DOS PRESENTACIONES SON UNA TRAMPA. Un aceite declarado en TAMBOR
   * (208 L) y en BIDON (20 L) recibe «3 bultos» y la base no tiene forma de
   * saber cuáles: coge la de por defecto y deja 624 litros donde había 60.
   *
   * Nulo cuando el artículo solo tiene una forma —ahí la base la resuelve sola,
   * que es lo que hace compatible todo lo anterior a esto.
   */
  presentacion?: string | null
  costo: number
  moneda: string
  /**
   * Alguien vio el aviso de costo raro y decidió guardarlo igual.
   *
   * La base avisa cuando el costo se sale diez veces del promedio que el
   * artículo ya tenía, y no impide: un precio puede multiplicarse por diez de
   * verdad. Lo que no deja es aceptarlo en silencio — el movimiento queda
   * marcado con el factor.
   */
  confirmado?: boolean
  /**
   * No se sabe cuánto costó, que NO es lo mismo que no costó nada.
   *
   * Una laptop donada desde otra base: sin factura, sin precio aproximado, y
   * sin haber salido del presupuesto de aquí. Escribir cero diría que no vale
   * nada, y ese cero se promedia con lo que el artículo ya tenía y abarata cada
   * salida futura.
   *
   * Marcado, el renglón entra con el costo en nulo. El hueco se guarda como
   * hueco: fuera del promedio por los dos lados de la división, y contado en
   * `existencia_sin_valorar` para que una valoración a medias no se lea como
   * completa.
   */
  sin_valor?: boolean
  /** Dueño explícito del material que entra; si se omite, la base hereda el del almacén destino. */
  propietario?: string | null
}

/** Lo que la base contesta sobre un costo que se está tecleando. */
export interface RevisionDeCosto {
  /**
   * `PRIMERA` no hay promedio contra el que comparar · `DESVIA` se sale diez
   * veces · `NORMAL` nada que decir · `SIN_TASA` no hay tasa de ese día, así
   * que no se puede comparar · `SIN_ARTICULO` no existe o está inactivo.
   */
  estado: 'PRIMERA' | 'DESVIA' | 'NORMAL' | 'SIN_TASA' | 'SIN_ARTICULO'
  hacia?: 'ARRIBA' | 'ABAJO'
  /** Las tres cifras vienen nulas a quien no puede ver la valoración. */
  veces?: number | null
  viene_costando?: number | null
  entra_a?: number | null
  /**
   * Solo en la primera vez: la moneda de lo tecleado y cuánto es en la otra
   * —en bolívares si se tecleó en dólares, en dólares si no—. Sin tasa no viene.
   */
  moneda?: string
  equivale?: number | null
  equivale_en?: string
}

/**
 * ¿Este costo es el primero de este artículo aquí, o se sale de lo que viene
 * costando?
 *
 * LA PANTALLA NO PUEDE DEDUCIRLO SOLA, y creerlo costó una reja entera. El
 * formulario lo sacaba de `v_existencias.costo_promedio_usd`, que devuelve nulo
 * a quien no tiene INVENTARIO.VER_VALORACION —nivel TOTAL, y ALMACEN tiene
 * ESCRITURA—. Para el almacenista salía nulo siempre, así que la pantalla decía
 * «es la primera vez que entra» en la entrada número treinta, y la casilla que
 * marcaba para poder seguir manda `confirmado`, que en la base vale también
 * para la reja de las diez veces: el aviso del desvío quedaba aceptado sin
 * haberse llegado a enseñar.
 *
 * La vista filtra para MOSTRAR; esta función contesta para DECIDIR. Dice QUE
 * pasa a todo el mundo y CUANTO solo a quien puede ver el dinero, igual que los
 * mensajes de la base.
 *
 * Y como la conversión la hace ella con la tasa del día, el aviso también
 * funciona en bolívares — antes callaba con cualquier moneda que no fuera el
 * dólar, que es justo la moneda de las facturas de aquí.
 */
export function useRevisarCostoDeEntrada(
  almacenId: number | null,
  articuloId: number | null,
  costo: number,
  moneda: string,
) {
  return useQuery({
    queryKey: ['revision-costo', almacenId, articuloId, costo, moneda],
    // Sin moneda no hay nada que preguntar: el renglón todavía no la tiene.
    enabled: !!almacenId && !!articuloId && costo > 0 && !!moneda,
    // El costo no cambia solo: lo que conteste para estas cuatro cosas vale
    // mientras el formulario siga abierto.
    staleTime: 5 * 60 * 1000,
    queryFn: () =>
      rpc<RevisionDeCosto>('revisar_costo_de_entrada', {
        p_almacen_id: almacenId,
        p_articulo_id: articuloId,
        p_costo: costo,
        p_moneda: moneda,
        p_fecha: null,
      }),
  })
}

/**
 * Meter varias cosas al almacén de una vez, sin compra detrás.
 *
 * Antes era de una en una: cargar el saldo inicial de un almacén con veinte
 * artículos eran veinte formularios, veinte veces eligiendo el mismo sitio.
 *
 * Cada renglón dice en qué moneda costó y la conversión a dólares la hace la
 * base con la tasa del día — aquí no se calcula ninguna tasa, que es la regla
 * de la casa. La unidad tampoco viaja: sale del artículo.
 *
 * CADA RENGLÓN DICE A DÓNDE ENTRA (03/11/2026). El almacén de cabecera es
 * solo el valor por defecto —mismo criterio que `useRegistrarSalidas`—: se
 * usa si el renglón no trae el suyo.
 */
export function useRegistrarEntradas() {
  return useAccionInventario(
    (e: {
      almacen_id: number | null
      renglones: RenglonDeEntrada[]
      motivo: string
      referencia?: string | null
      fecha?: string
    }) =>
      rpc<number>('registrar_entradas', {
        p_almacen_id: e.almacen_id,
        p_renglones: e.renglones.map((r) => ({
          ...r,
          almacen_id: String(r.almacen_id),
          // Las dos claves solo viajan cuando hay bultos: sin ellas la base
          // cuenta exactamente como siempre, que es lo que hace esto compatible.
          presentaciones: r.presentaciones || undefined,
          presentacion: (r.presentaciones && r.presentacion) || undefined,
        })),
        p_motivo: e.motivo,
        p_referencia: e.referencia ?? null,
        p_fecha: e.fecha ?? null,
      }),
  )
}

export function useRegistrarSalida() {
  return useAccionInventario(
    (s: {
      almacen_id: number
      articulo_id: number
      cantidad: number
      motivo: string
      tipo?: string
      fecha?: string
    }) =>
      rpc<number>('registrar_salida', {
        p_almacen_id: s.almacen_id,
        p_articulo_id: s.articulo_id,
        p_cantidad: s.cantidad,
        p_motivo: s.motivo,
        p_tipo: s.tipo ?? 'SALIDA_CONSUMO',
        p_fecha: s.fecha || null,
      }),
  )
}

/**
 * Sacar varios materiales de una vez, bajo un solo número de nota.
 *
 * Cada renglón puede decir de qué almacén sale. El de arriba es solo el valor
 * por defecto: el aceite está en el almacén general y las varillas en el patio,
 * y obligar a hacer dos salidas para un mismo trabajo parte en dos un papel que
 * es uno solo.
 *
 * Devuelve el número de nota —NS-2026-0001—, que es lo que después permite
 * volver a leerla entera con `leerNotaDeSalida`.
 */
export function useRegistrarSalidas() {
  return useAccionInventario(
    (s: {
      almacen_id: number | null
      renglones: Array<{
        almacen_id: number
        articulo_id: number
        /** Lo suelto. Con `presentaciones` al lado, lo que acompaña a los bultos. */
        cantidad: number
        /** Bultos enteros: la cuenta la hace la base, no el navegador. */
        presentaciones?: number | null
        /** En cuál se contó. Sin esto, dos presentaciones son una trampa. */
        presentacion?: string | null
        /*
          DE QUIÉN SALE. Por renglón y no por nota: una salida de cinco cosas
          donde solo una es material ajeno no debería partirse en dos.

          Solo hace falta cuando en ese sitio ese artículo es de varios dueños;
          con uno solo la base lo resuelve.
        */
        propietario?: string | null
      }>
      motivo: string
      tipo?: string
      fecha?: string
      /*
        PARA QUIÉN SALE, y la base no acepta una salida sin ello: es lo que
        después contesta «¿cuántas mascarillas se le han dado al personal de
        cribado?». O el nodo del organigrama que lo recibe, o —si sale de la
        empresa— a quién va y quién responde. Nunca las dos cosas.
      */
      grupo_id?: number | null
      externo?: string | null
      responsable?: string | null
    }) =>
      rpc<string>('registrar_salidas', {
        p_almacen_id: s.almacen_id,
        p_renglones: s.renglones.map((r) => ({
          almacen_id: String(r.almacen_id),
          articulo_id: String(r.articulo_id),
          cantidad: String(r.cantidad),
          ...(r.propietario ? { propietario: r.propietario } : {}),
          ...(r.presentaciones
            ? {
                presentaciones: String(r.presentaciones),
                ...(r.presentacion ? { presentacion: r.presentacion } : {}),
              }
            : {}),
        })),
        p_motivo: s.motivo,
        p_tipo: s.tipo ?? 'SALIDA_CONSUMO',
        p_fecha: s.fecha || null,
        p_grupo_id: s.grupo_id ?? null,
        p_externo: s.externo || null,
        p_responsable: s.responsable || null,
      }),
  )
}

/** Un renglón de una nota de salida, tal como se emitió. */
export interface RenglonDeNota {
  nota: string
  fecha: string
  almacen: string
  tipo: string
  motivo: string | null
  articulo_codigo: string
  articulo: string
  cantidad: string
  unidad: string
  costo_usd: string
  valor_usd: string
  registrado_en: string
  /**
   * Lo que la persona contó, para que el papel lo diga.
   *
   * Quien entregó siete tambores y firma un papel que dice «1.466 L» no puede
   * cotejar lo que firma con lo que sacó del estante. Y ese papel es la única
   * prueba de la entrega: si mañana falta material, es contra él que se compara.
   */
  cantidad_capturada: string | null
  unidad_capturada: string | null
  suelto_capturado: string | null
}

/**
 * Los renglones de una nota, para volver a imprimirla.
 *
 * No es un hook: se llama en el momento en que alguien pide el papel, no al
 * pintar la lista. Doscientos movimientos en pantalla no son doscientas notas
 * que traer por si acaso.
 */
export function leerNotaDeSalida(numero: string) {
  return rpc<RenglonDeNota[]>('nota_de_salida', { p_numero: numero })
}

/** Lo que hace falta para armar la nota de un traslado, leído del libro. */
export interface TrasladoParaNota {
  numero: string
  fecha: string
  origen: string
  destino: string
  motivo: string | null
  articuloCodigo: string
  articulo: string
  cantidad: string
  unidad: string
  costoUsd: string | null
  valorUsd: string | null
  /** «7 TAMBOR y 10 L», cuando se contó en bultos. */
  contado: string | null
  /** El paso en el que está, cuando el traslado tiene número propio. */
  estado?: EstadoTraslado | null
  /**
   * El traslado entero, cuando tiene número propio: quién hizo cada paso y si
   * eligió poner su firma. Los de antes no lo tienen, y su papel sale con las
   * rayas en blanco.
   */
  traslado?: Traslado | null
}

/**
 * Un traslado, leído desde su salida, para imprimir su nota.
 *
 * La entrada cuelga de la salida por `movimiento_origen` —así la escribe
 * `transferir_existencia`— y de ella sale el destino. La nota de la salida
 * también lo dice («Traslado a …»), pero sacarlo del texto fallaría con el
 * primer almacén que lleve un punto en el nombre.
 *
 * Como `leerNotaDeSalida`, no es un hook: se lee cuando alguien pide el papel.
 */
export async function leerTraslado(idSalida: number): Promise<TrasladoParaNota> {
  /*
    SI EL ASIENTO ES DE UN TRASLADO CON NÚMERO, LA NOTA ES LA DEL TRASLADO.

    Desde que el traslado pasa por «En camino», una salida puede ser medio paso
    —del origen a «En camino», o de ahí al destino— y su pareja ya no es el
    destino. El papel tiene que decir de dónde sale y a dónde va de verdad, y
    eso lo sabe el traslado. Se le reconoce por su salida, o porque este asiento
    cuelga de su entrada en «En camino».
  */
  const { data: asiento } = await supabase
    .from('inventario_movimientos')
    .select('movimiento_origen')
    .eq('id', idSalida)
    .maybeSingle()
  const deCamino = (asiento as { movimiento_origen: number | null } | null)?.movimiento_origen
  const { data: cabeza } = await supabase
    .from('traslados')
    .select('id')
    .or(
      deCamino
        ? `mov_salida.eq.${idSalida},mov_en_camino.eq.${deCamino}`
        : `mov_salida.eq.${idSalida}`,
    )
    .limit(1)
    .maybeSingle()
  if (cabeza) return leerTrasladoPorId((cabeza as { id: number }).id)

  const salida = desenvolver<{
    numero: string
    fecha: string
    cantidad: string
    unidad: string
    costo_usd: string | null
    valor_usd: string | null
    nota: string | null
    cantidad_capturada: string | null
    unidad_capturada: string | null
    suelto_capturado: string | null
    almacen: { nombre: string } | null
    articulo: { codigo: string; nombre: string } | null
  }>(
    await supabase
      .from('inventario_movimientos')
      .select(
        'numero, fecha, cantidad, unidad, costo_usd, valor_usd, nota, cantidad_capturada, unidad_capturada, suelto_capturado, almacen:almacenes(nombre), articulo:articulos(codigo, nombre)',
      )
      .eq('id', idSalida)
      .eq('tipo', 'TRANSFERENCIA_SALIDA')
      .single(),
  )

  const entrada = desenvolver<{ almacen: { nombre: string } | null } | null>(
    await supabase
      .from('inventario_movimientos')
      .select('almacen:almacenes(nombre)')
      .eq('movimiento_origen', idSalida)
      .eq('tipo', 'TRANSFERENCIA_ENTRADA')
      .maybeSingle(),
  )

  const origen = salida.almacen?.nombre ?? '—'
  const destino = entrada?.almacen?.nombre ?? '—'

  // La nota empieza por «Traslado a DESTINO.», y en el papel el destino ya va
  // arriba: aquí solo queda el motivo.
  const prefijo = `TRASLADO A ${destino}.`.toUpperCase()
  const nota = (salida.nota ?? '').trim()
  const motivo = nota.toUpperCase().startsWith(prefijo) ? nota.slice(prefijo.length).trim() : nota

  const suelto = Number(salida.suelto_capturado)
  const contado = salida.cantidad_capturada
    ? `${Number(salida.cantidad_capturada).toLocaleString('es-VE')} ${salida.unidad_capturada ?? ''}` +
      (suelto ? ` y ${suelto.toLocaleString('es-VE')} ${salida.unidad}` : '')
    : null

  return {
    numero: salida.numero,
    fecha: salida.fecha,
    origen,
    destino,
    motivo: motivo || null,
    articuloCodigo: salida.articulo?.codigo ?? '',
    articulo: salida.articulo?.nombre ?? '',
    cantidad: salida.cantidad,
    unidad: salida.unidad,
    costoUsd: salida.costo_usd,
    valorUsd: salida.valor_usd,
    contado,
  }
}

/** Un traslado con número, para su nota: de dónde sale y a dónde va de verdad. */
export async function leerTrasladoPorId(id: number): Promise<TrasladoParaNota> {
  const t = desenvolver<Traslado>(
    await supabase.from('v_traslados').select('*').eq('id', id).single(),
  )

  // El costo es el del asiento de salida, que ya lo cubre el permiso del libro.
  // Una solicitud todavía no tiene salida, y su papel va sin cifras.
  const salida = t.mov_salida
    ? desenvolver<{ costo_usd: string | null; valor_usd: string | null }>(
        await supabase
          .from('inventario_movimientos')
          .select('costo_usd, valor_usd')
          .eq('id', t.mov_salida)
          .single(),
      )
    : null

  const suelto = Number(t.suelto)
  const contado = t.presentaciones
    ? `${Number(t.presentaciones).toLocaleString('es-VE')} ${t.presentacion ?? ''}` +
      (suelto ? ` y ${suelto.toLocaleString('es-VE')} ${t.unidad ?? ''}` : '')
    : null

  return {
    numero: t.numero,
    fecha: t.fecha,
    origen: t.origen ?? '—',
    destino: t.destino ?? '—',
    motivo: t.motivo || null,
    articuloCodigo: t.articulo_codigo ?? '',
    articulo: t.articulo ?? '',
    cantidad: t.cantidad,
    unidad: t.unidad ?? '',
    costoUsd: salida?.costo_usd ?? null,
    valorUsd: salida?.valor_usd ?? null,
    contado,
    estado: t.estado,
    traslado: t,
  }
}

/*
  DE QUÉ CLASE ES UNA SALIDA, Y ESA LISTA LA LLEVA LA EMPRESA

  Empezó siendo dos opciones escritas aquí —consumo y merma—, y la misma queja
  llegó DOS VECES:

    «Esta lista no da las opciones necesarias o al menos otorga la opción "Otro"
     para especificar por qué sale, es que está el caso en que no se dañó, no se
     perdió, pero es obsoleto por ejemplo»

    «Solo 2 opciones no da apertura necesaria, ¿y si solo lo sacan porque está
     obsoleto? Y si mejor se le añade la opción "Otro" y que especifique»

  La primera vez se contestó con un puente a «Dar de baja», que contablemente es
  correcto y como respuesta es mala: cuando alguien pregunta dos veces lo mismo,
  el problema no es que no se lo hayan explicado.

  Desde el patio, «sacar material» es UNA acción. Que el sistema la parta en dos
  funciones es asunto nuestro. Así que la lista es una y cada opción sabe si va a
  consumo o a merma; la base encamina. Las que daban el material por perdido se
  quitaron el 15/09/2026: «todos los motivos referentes a baja deben ser
  eliminados del sistema, si se necesita sacar algún material se hará por
  salidas».

  Y es editable, como pidió la líder para los motivos del vale: «igual debe ser
  editable, no quiero nos llamen a cada rato por cosas así». Es la tercera lista
  que se pasa de CHECK a tabla por el mismo motivo.

  El porcentaje de merma sigue separado del consumo, que era para lo que servía
  distinguir clases: es lo que se vigila para detectar un faltante, y si todo lo
  que se pierde se anota como consumo, la merma da cero para siempre.

  EL DESPACHO NO SE OFRECE, y eso no cambia. Lo escribe una venta cuando sale el
  camión, con su nota de despacho detrás. A mano permitiría restar material «por
  despacho» sin documento, y al facturar la venta el patio quedaría descontado
  dos veces.
*/
export interface ClaseDeSalida {
  codigo: string
  nombre: string
  pista: string | null
  /** A dónde va en el libro. No lo elige quien saca el material. */
  tipo: 'SALIDA_CONSUMO' | 'SALIDA_MERMA' | 'SALIDA_BAJA'
  causa_baja: string | null
  orden: number
  /** Cierto si obliga a explicarse en más de cuatro palabras. */
  exige_detalle: boolean
  activa: boolean
}

export function useClasesDeSalida(incluirApagadas = false) {
  return useQuery({
    queryKey: ['clases-de-salida', incluirApagadas],
    queryFn: () =>
      rpc<ClaseDeSalida[]>('clases_de_salida', { p_incluir_apagadas: incluirApagadas }),
  })
}

function useAccionDeClase<A>(fn: (a: A) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['clases-de-salida'] }),
  })
}

export function useGuardarClaseDeSalida() {
  return useAccionDeClase(
    (c: { codigo?: string | null; nombre: string; pista?: string | null; activa?: boolean }) =>
      rpc<string>('guardar_clase_de_salida', {
        p_codigo: c.codigo ?? null,
        p_nombre: c.nombre,
        p_pista: c.pista ?? null,
        p_activa: c.activa ?? true,
      }),
  )
}

export function useBorrarClaseDeSalida() {
  return useAccionDeClase((codigo: string) =>
    rpc<void>('borrar_clase_de_salida', { p_codigo: codigo }),
  )
}

/*
  PARA QUIÉN SALE EL MATERIAL

  Christopher: «¿cuántas mascarillas se le han dado al personal de cribado?,
  ¿cuántos lentes de sol se le han dado a los conductores?, ¿en agosto el
  almacenista X dio algún insumo a los operadores?». Ninguna se podía contestar:
  el libro decía qué salió y quién lo sacó, pero no para qué grupo de gente.

  El grupo es un nodo del organigrama —un área o un cargo—, que es la lista que
  la empresa ya mantiene. Hacer otra al lado sería tener dos organigramas que se
  contradicen al mes.

  No se lee del organigrama directamente: esa tabla la cierra su RLS a quien
  tiene nómina, y quien saca material no la tiene. La base abre una puerta
  estrecha, `grupos_de_salida`, que solo devuelve el nombre y el camino.
*/
export interface GrupoDeSalida {
  id: number
  nombre: string
  /** «PRESIDENCIA › … › PERSONAL › CHOFERES», para distinguir dos que se llamen igual. */
  camino: string
  tipo: 'UNIDAD' | 'CARGO'
  activo: boolean
}

export function useGruposDeSalida() {
  return useQuery({
    queryKey: ['grupos-de-salida'],
    queryFn: () => rpc<GrupoDeSalida[]>('grupos_de_salida', {}),
  })
}

/*
  Las dos últimas ramas del camino: «PERSONAL › CHOFERES».

  El camino entero no cabe en una lista desplegable y el nombre suelto no basta:
  «MANTENIMIENTO» es a la vez un cargo del almacén y un departamento de la
  gente. Con el padre delante ya no hay dos iguales.
*/
export const grupoEnCorto = (g: GrupoDeSalida) => g.camino.split(' › ').slice(-2).join(' › ')

/** El nombre del grupo de un movimiento, buscado en la lista. */
export const nombreDeGrupo = (grupos: GrupoDeSalida[] | undefined, id?: number | null) =>
  (id ? (grupos ?? []).find((g) => g.id === id)?.nombre : null) ?? null

/*
  POR QUÉ PUERTA PASÓ, EN PALABRAS.

  Christopher: «las entradas que se hagan mediante planilla, ¿se diferencian de
  alguna que sea por Registrar entrada? De no ser así, es positivo
  distinguirlo». No se diferenciaban: la planilla llama a la misma función y
  deja la misma fila.

  Se dice con el nombre de la función, que en esta casa está en castellano y ya
  se lee —«registrar recepcion», «despachar combustible»—, salvo dos que no se
  entenderían fuera del código. No se traduce a nombres de pantalla inventados:
  una misma función la llaman a veces dos pantallas, y decir la equivocada sería
  escribir algo falso en el libro. Es la misma regla que sigue la auditoría.
*/
const PUERTAS: Record<string, string> = {
  cargar_articulos_por_lote: 'planilla',
  registrar_entradas: 'registrar entrada',
}

export function puertaEnPalabras(hechoCon?: string | null): string | null {
  if (!hechoCon) return null
  const funcion = /\/rpc\/([a-z0-9_]+)/i.exec(hechoCon)?.[1]
  if (!funcion) return null
  return PUERTAS[funcion] ?? funcion.replaceAll('_', ' ')
}

/*
  PARA QUIÉN SALIÓ, SEA DE LA CASA O DE FUERA.

  Christopher: «puede ser bien de la empresa o bien puede ser a un externo (debe
  indicar el responsable, empresa o persona)». Lo de fuera se dice con las dos
  cosas y diciendo que es de fuera —«FERRETERIA OSMAIRA, de fuera de la empresa ·
  responde JOSE PEREZ»—, porque un nombre de empresa sin nadie detrás no sirve
  para reclamar nada, y un nombre suelto no dice si es de la casa.
*/
export const paraQuienSalio = (
  m: Pick<Movimiento, 'grupo_id' | 'destino_externo' | 'responsable_externo'>,
  grupos: GrupoDeSalida[] | undefined,
): string | null =>
  nombreDeGrupo(grupos, m.grupo_id) ??
  (m.destino_externo
    ? `${m.destino_externo}, de fuera de la empresa${m.responsable_externo ? ` · responde ${m.responsable_externo}` : ''}`
    : null)

/*
  LAS CAUSAS DE LAS SALIDAS VIEJAS QUE SE ANOTARON COMO BAJA

  Ya no se escriben: el 15/09/2026 se quitaron del sistema todos los motivos de
  baja, y lo que sale, sale por salidas. La lista se queda para leer las cuatro
  que hay, que no se tocan, con la misma palabra en el libro, en el papel y en
  la auditoría.
*/
export const CAUSAS_DE_BAJA: Array<{ valor: string; etiqueta: string; dice: string }> = [
  {
    valor: 'DANADO',
    etiqueta: 'Dañado',
    dice: 'Se rompió y no compensa arreglarlo.',
  },
  {
    valor: 'OBSOLETO',
    etiqueta: 'Obsoleto',
    dice: 'Funciona, pero ya no sirve para lo que se hace hoy.',
  },
  {
    valor: 'VENCIDO',
    etiqueta: 'Vencido',
    dice: 'Caducó: químicos, filtros con vida útil, consumibles.',
  },
  {
    valor: 'EXTRAVIADO',
    etiqueta: 'Extraviado',
    dice: 'No aparece y nadie sabe dónde está.',
  },
  {
    valor: 'ROBADO',
    etiqueta: 'Robado',
    dice: 'Falta, y hay motivos para creer que se lo llevaron.',
  },
]

/** La causa de una salida vieja anotada como baja, dicha tal cual: «Robado». */
export const causaDeBaja = (causa?: string | null): string | null =>
  causa ? (CAUSAS_DE_BAJA.find((c) => c.valor === causa)?.etiqueta ?? causa) : null

/** Esa causa, venga como objeto o como lista de uno. */
export const bajaDe = (m: Pick<Movimiento, 'baja'>) =>
  (Array.isArray(m.baja) ? m.baja[0] : m.baja) ?? null

/*
  POR QUÉ SALIÓ, CON LAS MISMAS PALABRAS EN TODAS PARTES.

  Christopher: «el motivo que aparezca en pantalla debe ser fiel al motivo que
  aparezca en el pdf y auditoría, no puede ser que en la pantalla diga "Se lo
  llevaron" y en otro sitio diga "Robado"».

  Pasaba porque la salida no guardaba la razón elegida: el papel del momento la
  tomaba del formulario, y el libro, la reimpresión y la auditoría solo tenían el
  tipo, o la causa de la baja con otra palabra. Ahora el movimiento guarda la
  razón tal como se leía en la lista, y todo sitio que diga por qué salió algo lo
  dice desde aquí. Lo de antes no la tiene y no se inventa: dice su causa si la
  anotó, y si no, nada.
*/
/*
  LAS CUATRO SALIDAS DE SEPTIEMBRE ANOTADAS COMO ROBO POR ERROR DE QUIEN LAS CARGÓ.

  Son las mismas cuatro que nombra Christopher, 15/09/2026, al cerrar las
  razones de baja —MOV 0078, 0079, 0085 y 0086, confirmado con una consulta
  a `inventario_bajas` el 07/10/2026: no hay una quinta en todo el
  historial—: «no tocaremos lo existente» — el libro se queda con su causa
  tal como se anotó entonces, no se reversa ni se reescribe. Pero la nota de
  cada una ya explicaba lo que de verdad pasó, y el usuario del sistema lo
  confirmó el 07/10/2026: MOV-2026-0085, MOV-2026-0079 y MOV-2026-0086
  fueron una venta normal que se cargó por la puerta de baja; MOV-2026-0078
  fue un convenio con una ferretería para donación.

  Esto corrige solo lo que se LEE —con la misma palabra en pantalla, en el
  PDF y al reimprimir la nota, que es justo lo que pide la cita de arriba—,
  sin tocar la causa guardada en `inventario_bajas` ni el libro.
*/
const RAZON_CORREGIDA_A_MANO: Record<string, string> = {
  'MOV-2026-0085': 'Venta',
  'MOV-2026-0079': 'Venta',
  'MOV-2026-0086': 'Venta',
  'MOV-2026-0078': 'Convenio',
}

export function motivoDeSalida(
  m: Pick<Movimiento, 'numero' | 'razon_salida' | 'baja'>,
): string | null {
  return RAZON_CORREGIDA_A_MANO[m.numero] || m.razon_salida?.trim() || causaDeBaja(bajaDe(m)?.causa)
}

/** El tipo, con su motivo al lado cuando lo tiene: «Salida a consumo · VENTA». */
export function nombreDeMovimiento(
  m: Pick<Movimiento, 'numero' | 'tipo' | 'razon_salida' | 'baja'>,
): string {
  const tipo = TIPOS_MOVIMIENTO[m.tipo] ?? m.tipo
  const motivo = motivoDeSalida(m)
  return motivo ? `${tipo} · ${motivo}` : tipo
}

/** Lo que la nota de salida pone como motivo: el guardado, o el tipo si no hay. */
export const motivoParaLaNota = (m: Pick<Movimiento, 'numero' | 'tipo' | 'razon_salida' | 'baja'>) =>
  motivoDeSalida(m) ?? TIPOS_MOVIMIENTO[m.tipo] ?? m.tipo

/*
  LA CABECERA DE UNA NOTA —EL MOTIVO Y PARA QUIÉN—, LEÍDA DEL LIBRO Y NO DEL
  FORMULARIO.

  Es el mismo camino que usa Movimientos al reimprimir. Si el papel del momento
  lo tomara de la lista que tiene abierta la pantalla, bastaría que alguien
  corrigiera el nombre de una razón entretanto para que la misma nota saliera con
  dos motivos distintos.
*/
export async function leerCabeceraDeNota(numero: string): Promise<{
  motivo: string
  para: Pick<Movimiento, 'grupo_id' | 'destino_externo' | 'responsable_externo'>
}> {
  const fila = desenvolver<
    Pick<
      Movimiento,
      | 'numero'
      | 'tipo'
      | 'razon_salida'
      | 'baja'
      | 'grupo_id'
      | 'destino_externo'
      | 'responsable_externo'
    >
  >(
    await supabase
      .from('inventario_movimientos')
      .select('*, baja:inventario_bajas(causa, destino)')
      .eq('nota_salida', numero)
      .limit(1)
      .single(),
  )
  return { motivo: motivoParaLaNota(fila), para: fila }
}

/*
  QUÉ ENVASES HAY DE VERDAD AQUÍ, O POR QUÉ NO SE SABE.

  Christopher: «está bien que se pueda denotar en L (base) pero lo que hay
  realmente es un tambor (sobre la base), ¿cómo se puede expresar así con el
  valor acorde?».

  NO es una división. Dividir 208 entre 208 acierta por casualidad, y con el
  HIDRAULICO 68 fallaba: decía «2 tambores» habiendo uno y veintiuna pailas. Esto
  es un saldo que arranca del último conteo y aplica lo que pasó después.

  Y basta un movimiento sin envase para que devuelva `confiable: false` con el
  motivo escrito. Es lo contrario de redondear: en vez de contestar siempre y a
  veces mentir, contesta cuando lo sabe y dice que no cuando no.
*/
export interface EnvasesAqui {
  confiable: boolean
  por_que?: string
  desde?: string | null
  nunca_contado?: boolean
  unidad?: string
  envases?: {
    presentacion: string
    cuantos: number
    unidades: number
    valor_usd: number | null
  }[]
  sueltos?: number
  valor_sueltos?: number | null
}

export function useEnvasesAqui(articuloId: number | null, almacenId: number | null) {
  return useQuery({
    queryKey: ['envases-aqui', articuloId, almacenId],
    enabled: articuloId !== null && almacenId !== null,
    staleTime: 60_000,
    queryFn: () =>
      rpc<EnvasesAqui>('envases_aqui', {
        p_articulo_id: articuloId!,
        p_almacen_id: almacenId!,
      }),
  })
}

/*
  TRASVASAR: cambiar de envase sin cambiar de cantidad.

  Vaciar un tambor en diez pailas y 18 L sueltos para que los operadores puedan
  moverlas. La base exige que las dos orillas den el mismo volumen, así que un
  trasvase mal contado no se puede anotar.
*/
export function useReenvasar() {
  return useAccionInventario((r: {
    almacen_id: number
    articulo_id: number
    desde_presentacion: string | null
    desde_cantidad: number
    desde_suelto?: number
    hacia_presentacion: string | null
    hacia_cantidad: number
    hacia_suelto?: number
    motivo: string
    fecha?: string
  }) =>
    rpc<number>('reenvasar', {
      p_almacen_id: r.almacen_id,
      p_articulo_id: r.articulo_id,
      p_desde_presentacion: r.desde_presentacion,
      p_desde_cantidad: r.desde_cantidad,
      p_desde_suelto: r.desde_suelto ?? 0,
      p_hacia_presentacion: r.hacia_presentacion,
      p_hacia_cantidad: r.hacia_cantidad,
      p_hacia_suelto: r.hacia_suelto ?? 0,
      p_motivo: r.motivo,
      p_fecha: r.fecha || null,
    }),
  )
}

export function useRegistrarAjuste() {
  return useAccionInventario(
    (a: {
      almacen_id: number
      articulo_id: number
      /** Lo suelto. Con `presentaciones` al lado, lo que acompaña a los bultos. */
      contado: number
      /**
       * Bultos enteros contados.
       *
       * Contar un almacén es JUSTO lo que se hace en bultos: nadie recorre las
       * estanterías anotando «1.466 litros», anota siete tambores llenos y uno
       * empezado. La suma la hace la base, y guarda al lado lo que la persona
       * contó para que el movimiento se pueda cuadrar contra su hoja.
       */
      presentaciones?: number | null
      /** En cuál se contó. Contar un almacén es justo donde más importa. */
      presentacion?: string | null
      /*
        LA HOJA DE CONTEO, cuando en el estante hay de varios tipos.

        «1 tambor y 20 pailas» no cabe en un solo envase, y era el caso real del
        ACEITE HIDRAULICO 68. La base suma cada línea, guarda el total en el
        libro y anota la hoja aparte, en `conteo_envases`: es el único momento
        en que alguien sabe de verdad cuántos envases hay, porque los tiene
        delante.
      */
      envases?: { presentacion: string; cantidad: number }[] | null
      motivo: string
      fecha?: string
      /*
        DE QUIÉN ES LO QUE SE CONTÓ.

        Un conteo de un sitio mezclado cuenta lo de UN dueño: contar veinte
        sillas cuando ocho son de la gobernación no dice cuántas faltan de cada
        uno, y el ajuste no sabría a quién cargarle la diferencia.

        Solo hace falta cuando ahí hay de varios.
      */
      propietario?: string | null
    }) =>
      rpc<number>('registrar_ajuste', {
        p_envases: a.envases && a.envases.length > 0 ? a.envases : null,
        p_almacen_id: a.almacen_id,
        p_articulo_id: a.articulo_id,
        p_contado: a.contado,
        p_presentaciones: a.presentaciones || null,
        p_presentacion: (a.presentaciones && a.presentacion) || null,
        p_motivo: a.motivo,
        p_fecha: a.fecha || null,
        p_propietario: a.propietario ?? null,
      }),
  )
}

/**
 * Traslado entre almacenes.
 *
 * Devuelve el id de la salida, que es la cabeza de la pareja: la entrada al
 * destino cuelga de ella. Quien quiera deshacerlo reversa esa y caen las dos.
 */
export function useTransferir() {
  return useAccionInventario(
    (t: {
      origen_id: number
      destino_id: number
      articulo_id: number
      cantidad: number
      motivo: string
      fecha?: string
      /*
        LO QUE SE TECLEÓ, cuando se contó en envases. Se manda además del total
        y no en su lugar: la base rehace la cuenta con `en_unidad_base` —el
        mismo ayudante que usan la entrada y la salida— y deja las tres cifras
        al lado de las dos patas del traslado. Un asiento que solo guarda «213
        L» no le dice nada a quien cargó un tambor y cinco litros.
      */
      presentaciones?: number | null
      presentacion?: string | null
      suelto?: number | null
      /*
        DE QUIÉN ES LO QUE SE MUEVE.

        Un traslado no cambia de dueño: lo lleva. Solo hace falta decirlo cuando
        en el origen hay material de varios dueños; con uno solo la base lo
        resuelve y preguntar sería hacer trabajar a quien ya sabe la respuesta.
      */
      propietario?: string | null
    }) =>
      rpc<number>('transferir_existencia', {
        p_origen_id: t.origen_id,
        p_destino_id: t.destino_id,
        p_articulo_id: t.articulo_id,
        p_cantidad: t.cantidad,
        p_motivo: t.motivo,
        p_fecha: t.fecha || null,
        p_presentaciones: t.presentaciones ?? null,
        p_presentacion: t.presentacion || null,
        p_suelto: t.suelto ?? null,
        p_propietario: t.propietario ?? null,
      }),
  )
}

// ---------------------------------------------------------------------------
// Traslados con pasos
// ---------------------------------------------------------------------------

/*
  EL TRASLADO PASA POR SOLICITUD, ACEPTADA Y RECIBIDA.

  Christopher: «Un traslado puede pasar por Solicitud, Aceptada,
  Recibida/Finalizada, Cancelada». El material sale del origen al aceptarse,
  espera en «En camino» y entra al destino al recibirse. Acepta quien responde
  por el origen y recibe quien responde por el destino; administración
  —Administrador y Gerente general— puede hacer las dos cosas.

  Los estados se dicen como se leen en el patio: nadie dice «solicitud», dice
  que está pedido y que todavía no lo han enviado.

  «ACEPTAR» Y «RECIBIR» YA NO SE DICEN ASÍ. Christopher, 16/09/2026: «no se
  entiende… necesitamos no dejar asumir al usuario, mantener lo explícito como
  norma». Aceptar un traslado era, en la práctica, aprobarlo y despacharlo; y
  recibirlo, confirmar que llegó. Los botones, los estados y los errores de la
  base dicen ahora eso mismo, con esas palabras.
*/
export type EstadoTraslado = 'SOLICITUD' | 'ACEPTADA' | 'RECIBIDA' | 'CANCELADA'

export const ESTADO_TRASLADO: Record<
  EstadoTraslado,
  { texto: string; tono: 'warning' | 'royal' | 'success' | 'neutral' }
> = {
  SOLICITUD: { texto: 'Solicitado', tono: 'warning' },
  ACEPTADA: { texto: 'En tránsito', tono: 'royal' },
  RECIBIDA: { texto: 'Recibido', tono: 'success' },
  CANCELADA: { texto: 'Cancelado', tono: 'neutral' },
}

/*
  TRES FORMAS DE MOVER MATERIAL, ELEGIDAS DELANTE.

  Christopher, al ver «Nuevo traslado»: «si hago una solicitud, ¿es para pedir
  material? ¿no puedo hacer una solicitud para entregar material?». No se podía:
  el traslado solo sabía nacer pedido, y quien quería mandar material tenía que
  pedírselo a sí mismo y aprobárselo. «Hacerlo ya» era una casilla que solo
  aparecía a veces.

  Ahora son tres opciones a la vista, y cada una dice quién hace qué. La base
  sigue siendo quien decide: aquí solo se evita ofrecer lo que va a rechazar.
*/
export type FormaDeTraslado = 'PEDIR' | 'ENVIAR' | 'DIRECTO'

export const FORMA_DE_TRASLADO: Record<
  FormaDeTraslado,
  { titulo: string; explica: string; boton: string; enLaLista: string }
> = {
  PEDIR: {
    titulo: 'Pedir material de otro almacén',
    explica:
      'Queda pedido y todavía no se mueve nada. Lo aprueba y envía quien responde por el almacén de donde sale; quien responde por el de destino confirma que llegó.',
    boton: 'Pedir traslado',
    enLaLista: 'Pedido',
  },
  ENVIAR: {
    titulo: 'Enviar material a otro almacén',
    explica:
      'Sale ahora de un almacén por el que responde y queda «En tránsito». Quien responde por el de destino confirma que llegó.',
    boton: 'Enviar ahora',
    enLaLista: 'Enviado',
  },
  DIRECTO: {
    titulo: 'Traslado directo',
    explica:
      'Sale y llega en este mismo momento, sin esperar a nadie. Solo si responde por los dos almacenes, o es administración.',
    boton: 'Trasladar ahora',
    enLaLista: 'Directo',
  },
}

/**
 * Las formas que se ofrecen hoy. El traslado directo se apagó la mañana del
 * 16/09/2026 con la salida directa —«ocultaremos las salidas y traslados
 * directos por ahora»— y volvió esa misma mañana: «por instrucción los
 * traslados pueden volver a ser directos». La salida directa sigue cerrada. Si
 * alguna forma se vuelve a apagar, se quita de aquí y de la base.
 */
export const FORMAS_DE_TRASLADO_ABIERTAS: FormaDeTraslado[] = ['PEDIR', 'ENVIAR', 'DIRECTO']

export const formaDelTraslado = (t: Pick<Traslado, 'inmediato' | 'enviado'>): FormaDeTraslado =>
  t.inmediato ? 'DIRECTO' : t.enviado ? 'ENVIAR' : 'PEDIR'

/** Lo que le falta a un traslado abierto, y a quién le toca. Null si ya terminó. */
export function queFaltaAlTraslado(t: Traslado): string | null {
  if (t.estado === 'SOLICITUD') {
    return `Falta que lo apruebe y envíe quien responde por ${t.origen ?? 'el almacén de origen'}.`
  }
  if (t.estado === 'ACEPTADA') {
    return `Falta que quien responde por ${t.destino ?? 'el almacén de destino'} confirme que llegó.`
  }
  return null
}

export interface Traslado {
  id: number
  numero: string
  estado: EstadoTraslado
  inmediato: boolean
  fecha: string
  origen_id: number
  origen_codigo: string | null
  origen: string | null
  destino_id: number
  destino_codigo: string | null
  destino: string | null
  articulo_id: number
  articulo_codigo: string | null
  articulo: string | null
  unidad: string | null
  cantidad: string
  presentaciones: string | null
  presentacion: string | null
  suelto: string | null
  propietario: string
  motivo: string
  solicitado_por: string | null
  solicitado_por_nombre: string | null
  solicitado_en: string
  aceptado_por: string | null
  aceptado_por_nombre: string | null
  aceptado_en: string | null
  aceptado_de_respaldo: boolean | null
  recibido_por: string | null
  recibido_por_nombre: string | null
  recibido_en: string | null
  recibido_de_respaldo: boolean | null
  cancelado_por: string | null
  cancelado_por_nombre: string | null
  cancelado_en: string | null
  motivo_cancelacion: string | null
  mov_salida: number | null
  mov_en_camino: number | null
  mov_llegada: number | null
  mov_vuelta: number | null
  /** Nació enviado por quien responde por el origen, sin pedido previo. */
  enviado: boolean
  /**
   * Si quien envió y quien confirmó la llegada eligieron poner su firma digital
   * en la nota. Nula mientras ese paso no se ha dado.
   */
  firma_de_quien_envia: boolean | null
  firma_de_quien_recibe: boolean | null
}

export function useTraslados() {
  return useQuery({
    queryKey: ['traslados'],
    queryFn: async () =>
      desenvolver<Traslado[]>(
        await supabase
          .from('v_traslados')
          .select('*')
          .order('solicitado_en', { ascending: false })
          .limit(300),
      ),
  })
}

/** Quién soy para los traslados: si soy respaldo y de qué sitios respondo. */
export interface ComoActuoEnTraslados {
  yo: string
  respaldo: boolean
  sitios: number[]
}

export function useComoActuoEnTraslados() {
  return useQuery({
    queryKey: ['traslados', 'como-actuo'],
    queryFn: () => rpc<ComoActuoEnTraslados>('como_actuo_en_traslados'),
    staleTime: 60_000,
  })
}

/**
 * Lo que la pantalla ofrece en cada fila.
 *
 * Es la misma regla que aplica la base, dicha aquí solo para no enseñar
 * botones que van a fallar. Quien decide sigue siendo la base al pulsar.
 */
export function quePuedoHacer(t: Traslado, yo?: ComoActuoEnTraslados | null) {
  if (!yo) return { aceptar: false, recibir: false, cancelar: false }
  const respondoPor = (sitio: number) => yo.respaldo || yo.sitios.includes(sitio)
  return {
    aceptar: t.estado === 'SOLICITUD' && respondoPor(t.origen_id),
    recibir: t.estado === 'ACEPTADA' && respondoPor(t.destino_id),
    cancelar:
      (t.estado === 'SOLICITUD' &&
        (t.solicitado_por === yo.yo || respondoPor(t.origen_id) || respondoPor(t.destino_id))) ||
      (t.estado === 'ACEPTADA' && (respondoPor(t.origen_id) || respondoPor(t.destino_id))),
  }
}

/**
 * Pide, envía o hace directo un traslado.
 *
 * Devuelve el id del traslado. Enviar lo puede quien responde por el origen;
 * directo, quien responde por los dos sitios. Administración, las dos cosas.
 */
export function useSolicitarTraslado() {
  return useAccionInventario(
    (t: {
      origen_id: number
      destino_id: number
      articulo_id: number
      cantidad: number
      motivo: string
      fecha?: string
      presentaciones?: number | null
      presentacion?: string | null
      suelto?: number | null
      propietario?: string | null
      forma: FormaDeTraslado
      /** Enviado o directo: si quien lo hace pone su firma en la nota. */
      con_firma?: boolean
    }) =>
      rpc<number>('solicitar_traslado', {
        p_origen_id: t.origen_id,
        p_destino_id: t.destino_id,
        p_articulo_id: t.articulo_id,
        p_cantidad: t.cantidad,
        p_motivo: t.motivo,
        p_fecha: t.fecha || null,
        p_presentaciones: t.presentaciones ?? null,
        p_presentacion: t.presentacion || null,
        p_suelto: t.suelto ?? null,
        p_propietario: t.propietario ?? null,
        p_inmediato: t.forma === 'DIRECTO',
        p_enviar: t.forma === 'ENVIAR',
        p_con_firma: t.con_firma === true,
      }),
  )
}

/*
  LA FIRMA LA DECIDE QUIEN ACTÚA, AL ACTUAR.

  Como en la orden de salida: quien aprueba y envía dice si su firma va en
  «Envió», y quien confirma la llegada, si va en «Recibió». La base guarda lo
  que de verdad se puede estampar —sin firma encendida, queda en falso—, así
  que aquí basta con pasar lo que se marcó.
*/
export function useAceptarTraslado() {
  return useAccionInventario((a: { id: number; con_firma: boolean }) =>
    rpc<number>('aceptar_traslado', { p_id: a.id, p_con_firma: a.con_firma }),
  )
}

export function useRecibirTraslado() {
  return useAccionInventario((a: { id: number; con_firma: boolean }) =>
    rpc<number>('recibir_traslado', { p_id: a.id, p_con_firma: a.con_firma }),
  )
}

export function useCancelarTraslado() {
  return useAccionInventario((c: { id: number; motivo: string }) =>
    rpc<number>('cancelar_traslado', { p_id: c.id, p_motivo: c.motivo }),
  )
}

/*
  PASAR MATERIAL DE UN DUEÑO A OTRO.

  Christopher: «¿cómo se hace una transferencia de dueño de uno o N items?».

  No mueve nada de sitio: las sillas de la gobernación que pasan a ser nuestras
  siguen donde estaban. Lo que cambia es de quién son, y por eso las dos patas
  del asiento van en el mismo almacén.

  El valor con el que entran en los libros del nuevo dueño es, por defecto, el
  mismo con el que estaban. Se puede declarar otro —una donación puede acordarse
  en un valor distinto del que tenía en los papeles de quien la entrega— y
  entonces queda escrito que se declaró.
*/
export function useCambiarDuenoDeMaterial() {
  return useAccionInventario(
    (c: {
      almacen_id: number
      articulo_id: number
      cantidad: number
      de: string
      a: string
      /** Diez letras como mínimo: dentro de un año es lo único que lo explica. */
      motivo: string
      fecha?: string | null
      /** El valor TOTAL declarado, no el unitario. Nulo deja el que tenía. */
      valor_usd?: number | null
    }) =>
      rpc<number>('cambiar_dueno_de_material', {
        p_almacen_id: c.almacen_id,
        p_articulo_id: c.articulo_id,
        p_cantidad: c.cantidad,
        p_de: c.de,
        p_a: c.a,
        p_motivo: c.motivo,
        p_fecha: c.fecha || null,
        p_valor_usd: c.valor_usd ?? null,
      }),
  )
}

export function useReversarMovimiento() {
  return useAccionInventario((r: { id: number; motivo: string }) =>
    rpc<number>('reversar_movimiento', { p_id: r.id, p_motivo: r.motivo }),
  )
}

// ---------------------------------------------------------------------------
// La historia de un artículo
// ---------------------------------------------------------------------------

/*
  TODO LO QUE LE HA PASADO, SEGUIDO

  Estaba todo escrito y repartido en tres sitios que nadie cruza a mano: el
  libro, las asignaciones y la propia fila del catálogo. Christopher lo pidió
  con la comparación exacta —«tal como ya lo hacen las solicitudes de compras»—
  y tenía razón: una compra sí cuenta su historia seguida y un artículo no.

  SALÍA DE UNA VISTA, Y AHORA DE UNA FUNCIÓN

  `v_historial_articulo` es `security_invoker` y se apoya en RLS. Suena bien y
  miente: `empleados` exige NOMINA:LECTURA y ALMACEN la tiene en NINGUNO, así que
  un almacenista miraba la ficha de un casco y veía «se entregó» sin A QUIÉN. La
  columna salía nula y nada avisaba. Es el mismo fallo que ya costó el nombre de
  quien recibe en el vale de combustible.

  Y una vista sin permiso devuelve CERO FILAS, que la pantalla pinta como «no ha
  pasado nada» — una mentira peor que un error.

  `historial_articulo()` es SECURITY DEFINER, hace su propia comprobación y
  lanza si falta. Además añade lo que la vista no tenía: los viajes al taller y
  el número de la nota de salida en papel.
*/
export function useHistorialArticulo(articuloId: number | null) {
  return useQuery({
    queryKey: ['historial-articulo', articuloId],
    enabled: articuloId != null,
    queryFn: () =>
      rpc<HechoDeFicha[]>('historial_articulo', {
        p_articulo_id: articuloId,
        p_limite: 200,
      }),
  })
}
