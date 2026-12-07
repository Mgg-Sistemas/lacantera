import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { desenvolver, rpc } from './rpc'

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

export type Rol =
  | 'ADMIN'
  | 'GERENTE_GENERAL'
  | 'COMPRAS'
  | 'TESORERIA'
  | 'ALMACEN'
  | 'OPERACIONES'
  | 'RRHH'
  | 'BASICO'
  | 'CONSULTA'

/**
 * Los roles solo deciden qué botones se dibujan. Quien intente la acción sin
 * el rol recibe el mismo "no" de la base, así que ocultar el botón es
 * cortesía, no seguridad.
 */
export function useMisRoles() {
  const consulta = useQuery({
    queryKey: ['mis-roles'],
    queryFn: () => rpc<Rol[]>('mis_roles'),
    staleTime: 5 * 60_000,
  })

  const roles = consulta.data ?? []
  const puede = (...requeridos: Rol[]) =>
    roles.includes('ADMIN') || requeridos.some((r) => roles.includes(r))

  return { ...consulta, roles, puede }
}

export function usePerfiles() {
  return useQuery({
    queryKey: ['perfiles'],
    queryFn: leerPerfiles,
    staleTime: 5 * 60_000,
  })
}

/** Lo mismo que `usePerfiles`, para quien arma un papel y no puede esperar a la pantalla. */
export async function leerPerfiles() {
  return desenvolver<{ id: string; usuario: string; nombre: string; cargo: string | null; activo: boolean }[]>(
    await supabase.from('perfiles').select('id, usuario, nombre, cargo, activo').order('nombre'),
  )
}

// ---------------------------------------------------------------------------
// Unidades y artículos
// ---------------------------------------------------------------------------

export interface Unidad {
  codigo: string
  nombre: string
  tipo: string
}

export interface Articulo {
  id: number
  codigo: string
  /**
   * El código que tenía antes de renumerarlo, cuando lo tuvo.
   *
   * Once artículos llevaban su propio nombre en el campo del código —«ACEITE
   * AGROFLUIDOS» era a la vez nombre y código— porque la planilla exigía uno y
   * quien la llenó no tenía ninguno que escribir. Al ponerles código de verdad
   * se guardó el viejo aquí, y la búsqueda lo mira: quien lo apuntó en una
   * planilla suya sigue encontrando el artículo.
   */
  codigo_anterior: string | null
  nombre: string
  descripcion: string | null
  categoria: string
  unidad: string
  /**
   * Toneladas por metro cúbico, para leer lo mismo en las dos medidas.
   *
   * Solo tiene sentido en lo que se mide de las dos formas —lo que baja de la
   * mina y sale de la planta—. Los seis productos llevan 1,44 desde el
   * 16/09/2026: es el estimado de la casa, puesto porque nadie ha pesado
   * todavía. Quien lo mida, que lo cambie en la ficha.
   */
  densidad_ton_m3: string | null
  /**
   * Por qué se cambió la densidad la última vez, quién y cuándo. Desde el
   * 16/09/2026 cambiarla pide motivo: los papeles convierten con la densidad
   * del día en que se imprimen, también los viejos.
   */
  densidad_motivo?: string | null
  densidad_cambiada_por?: string | null
  densidad_cambiada_en?: string | null
  inventariable: boolean
  /**
   * Si esto se puede mandar al taller y volver arreglado.
   *
   * Lo pidió Christopher viendo el selector del taller lleno de aceite de motor
   * y arena lavada: «no podemos mandar al taller a reparar un pote de aceite».
   * Un repuesto vuelve arreglado; un litro de aceite no se rectifica, se gasta.
   */
  reparable: boolean
  stock_minimo: string
  activo: boolean
  /**
   * Por qué se desactivó o se volvió a activar la última vez, quién y cuándo.
   * Nulos en lo que nunca cambió con motivo: se pide desde el 16/09/2026, y lo
   * de antes no lo tiene. La historia completa está en la auditoría.
   */
  motivo_estado: string | null
  estado_cambiado_por: string | null
  estado_cambiado_en: string | null
  /**
   * Qué pasa cuando se le entrega a una persona.
   *
   * `NO` no se entrega a nadie, `RETORNABLE` se presta y vuelve, `CONSUMIBLE`
   * se lo lleva y no vuelve. Solo lo retornable aparece en asignaciones:
   * prestar algo que se consume abre una deuda que no puede cerrarse.
   */
  modo_entrega: string
  /**
   * Como llega el articulo, y cuantas unidades trae.
   *
   * SON DOS COSAS DISTINTAS Y POR ESO SON DOS CAMPOS. `unidad` es lo que la
   * empresa **usa** —litros, kilos, metros cubicos, unidades— y es en lo que
   * se lleva la existencia y se descuenta el consumo. `presentacion` es como
   * la empresa lo **recibe**: un bulto, un bidon de 20 L, una paleta.
   *
   * Una barra de acero llega suelta y no tiene presentacion: aqui va nulo, y
   * no es un dato que falte. El agua Minalba llega en bultos de seis, y
   * entonces `presentacion` dice BULTO y `unidades_por_presentacion` dice 6.
   *
   * Lo pidio Christopher al ver que la presentacion que se anota en una
   * cotizacion no tenia donde vivir en el catalogo: el proveedor la manda una
   * vez, pero el articulo llega asi siempre.
   */
  presentacion: string | null
  unidades_por_presentacion: string | null
  /**
   * Lo que identifica al producto y no cabe en el nombre.
   *
   * `marca` es libre pero el formulario ofrece las que ya se han usado: una
   * lista cerrada de marcas envejece mal —cada compra puede traer una nueva—
   * pero dejarla a pelo produce MOTUL, Motul y Motul S.A.
   *
   * `numero_parte` no tiene catalogo posible: es el serial o la referencia del
   * fabricante, distinta en cada producto. Es lo que se le dice al proveedor
   * cuando el nombre no basta para que mande la pieza correcta.
   */
  marca: string | null
  numero_parte: string | null
  /*
    LA FICHA DE MGG (la dueña, 11/11/2026: «trae la estructura de MGG»).
    Dónde está en el almacén (estante, pila, pasillo), otro nombre con el que
    se le busca, y lo que lo identifica. `restock_pct`: el umbral propio de
    reabastecimiento, en % del mínimo; nulo sigue la política ABC.
  */
  ubicacion_fisica?: string | null
  alias?: string | null
  modelo?: string | null
  fabricante?: string | null
  color?: string | null
  restock_pct?: string | null
}

/** Lo de la ficha de MGG que se guarda aparte de crear/editar el artículo. */
export interface FichaMgg {
  ubicacion_fisica?: string | null
  alias?: string | null
  modelo?: string | null
  fabricante?: string | null
  color?: string | null
  restock_pct?: number | null
}

export function useGuardarFichaDeArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: FichaMgg & { id: number }) =>
      rpc('guardar_ficha_de_articulo', {
        p_id: a.id,
        p_ubicacion_fisica: a.ubicacion_fisica || null,
        p_alias: a.alias || null,
        p_modelo: a.modelo || null,
        p_fabricante: a.fabricante || null,
        p_color: a.color || null,
        p_restock_pct: a.restock_pct ?? null,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['articulos'] }),
  })
}

/**
 * «6 UND por BULTO», o nada si el articulo llega suelto.
 *
 * Se arma en un solo sitio porque lo enseñan varias pantallas y una frase
 * escrita dos veces acaba diciendo dos cosas distintas.
 */
export function comoLlega(
  a:
    | {
        presentacion?: string | null
        unidades_por_presentacion?: string | null
        unidad?: string
      }
    | undefined
    | null,
): string | null {
  if (!a?.presentacion) return null
  const cuantas = Number(a.unidades_por_presentacion)
  if (!Number.isFinite(cuantas) || cuantas <= 0) return a.presentacion
  return `${cuantas} ${a.unidad ?? ''} por ${a.presentacion}`.replace(/\s+/g, ' ').trim()
}

/*
  LAS CATEGORÍAS VIVEN EN LA BASE DESDE EL 05/10/2026.

  Aquí hubo una lista escrita a mano, con una gemela en la planilla y una
  tercera en el CHECK de la tabla: añadir una categoría era una migración.
  Christopher: «necesito poder crear nuevas categorías sin necesidad de que
  sea por código». Ahora manda la tabla `categorias_articulo`: estas
  consultas la leen y la pantalla de Artículos la edita, con control total
  de Inventario.

  Las categorías DE SISTEMA (combustible, producto, víveres…) siguen ahí
  como filas marcadas: el programa se ramifica comparando contra esas
  palabras, así que no se eliminan. Las creadas a mano solo clasifican, que
  es exactamente lo que se pidió.
*/
export interface CategoriaDeInventario {
  codigo: string
  etiqueta: string
  /** Las letras con las que empiezan los códigos de sus artículos (VIV-0001). */
  prefijo: string
  activa: boolean
  de_sistema: boolean
  /** Marcada, la cocina puede consumir sus artículos y entran a la lista del mercado. */
  de_cocina: boolean
}

export function useCategoriasDeInventario() {
  return useQuery({
    queryKey: ['categorias-articulo'],
    queryFn: async () =>
      desenvolver<CategoriaDeInventario[]>(
        await supabase.from('categorias_articulo').select('*').order('etiqueta'),
      ),
    staleTime: 5 * 60_000,
  })
}

/** Las opciones del desplegable de categoría, donde haga falta. */
export function opcionesDeCategoria(categorias: CategoriaDeInventario[] | undefined) {
  return (categorias ?? [])
    .filter((c) => c.activa)
    .map((c) => ({ valor: c.codigo, etiqueta: c.etiqueta }))
}

export function useCrearCategoriaDeArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (c: { etiqueta: string; prefijo?: string | null }) =>
      rpc<{ codigo: string; etiqueta: string; prefijo: string }>('crear_categoria_de_articulo', {
        p_etiqueta: c.etiqueta,
        p_prefijo: c.prefijo || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['categorias-articulo'] })
      // La planilla de carga arma su desplegable con la otra consulta.
      void qc.invalidateQueries({ queryKey: ['categorias-de-articulo'] })
    },
  })
}

/**
 * Marcar o quitar «Se consume en cocina» a una categoría.
 *
 * Es lo que decide que una categoría entre a la pantalla de servir, a la
 * lista del mercado y a la validación de la base — sin tocar código. La misma
 * reja que crear una: control total de inventario.
 */
export function useMarcarCategoriaDeCocina() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (c: { codigo: string; de_cocina: boolean }) =>
      rpc<void>('marcar_categoria_de_cocina', {
        p_codigo: c.codigo,
        p_de_cocina: c.de_cocina,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['categorias-articulo'] })
      void qc.invalidateQueries({ queryKey: ['categorias-de-articulo'] })
      // La cocina arma su lista de víveres con esta casilla.
      void qc.invalidateQueries({ queryKey: ['alimentacion'] })
    },
  })
}

export function useEliminarCategoriaDeArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (codigo: string) =>
      rpc<void>('eliminar_categoria_de_articulo', { p_codigo: codigo }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['categorias-articulo'] })
      void qc.invalidateQueries({ queryKey: ['categorias-de-articulo'] })
    },
  })
}

/*
  CÓMO SE COMPORTA UN ARTÍCULO AL ENTREGARLO

  Christopher lo vio con la gasolina: el sistema ofrecía entregarla a un
  trabajador diciendo «queda a su nombre hasta que la devuelva». Entregar un
  destornillador y entregar gasolina no son la misma operación.
*/
export const MODOS_ENTREGA = [
  {
    valor: 'RETORNABLE',
    etiqueta: 'Retornable',
    ayuda: 'Queda a nombre de quien lo recibe y se le pide de vuelta. Aparece en Asignaciones.',
  },
  {
    valor: 'CONSUMIBLE',
    etiqueta: 'Consumible',
    ayuda: 'Se gasta al usarlo. Sale por su propio camino —combustible, dotación, movimiento de almacén— y no como préstamo.',
  },
  {
    valor: 'NO',
    etiqueta: 'No entregable',
    ayuda: 'Lo que se vende o se contrata. Nadie se lo lleva.',
  },
]

export interface Presentacion {
  codigo: string
  nombre: string
}

/**
 * En que viene empacado un articulo.
 *
 * ES UNA LISTA Y NO UN CAMPO LIBRE, y es lo primero que se pidió al verlo
 * escrito a mano: «haran desastre, ej. Bidon, Bidom». Con texto libre, el
 * mismo envase acaba escrito de cuatro formas y ninguna consulta los junta —
 * ni la que dice cuánto se compró en bidones, ni la que busca lo que llega en
 * paletas.
 *
 * La medida no va en el nombre. «BIDON DE 20 L» sería otra vez texto libre con
 * un desplegable delante: la presentación dice BIDON y cuántos litros trae lo
 * dice el propio artículo, que es donde se puede contar.
 */
export function usePresentaciones() {
  return useQuery({
    queryKey: ['presentaciones'],
    queryFn: async () =>
      desenvolver<Presentacion[]>(
        // Las retiradas no se ofrecen, pero siguen existiendo: un movimiento que
        // dijo «Barril» tiene que seguir diciendolo. Retirar no es borrar.
        await supabase
          .from('presentaciones')
          .select('codigo, nombre')
          .eq('activa', true)
          .order('orden'),
      ),
    // Deja de ser Infinity: ahora la lista se puede ampliar desde la pantalla, y
    // con Infinity quien acaba de crear PAILA no la veria hasta recargar.
    staleTime: 5 * 60_000,
  })
}

/*
  LA LISTA SE PUEDE AMPLIAR, PERO CON PORTERO.

  Christopher: «debemos de permitir personalizar estos aspectos, pero de forma
  celosa o no tan flexible con el tipeado o duplicado». El caso que lo levanto:
  hay aceites que vienen en pailas y PAILA no estaba en la lista.

  El portero vive en la base —`guardar_presentacion` rechaza el homonimo por
  nucleo, asi que «Tambores» no entra al lado de «Tambor»— y aqui solo se
  ensena lo que ya hay parecido ANTES de guardar, que es cuando sirve de algo.
*/
export interface PresentacionParecida {
  codigo: string
  nombre: string
  activa: boolean
  parecido: number
  /** Los dos nombres se reducen a lo mismo. Esto la base lo rechaza sin casilla. */
  es_la_misma: boolean
}

export function usePresentacionesParecidas(nombre: string) {
  const busca = nombre.trim()
  return useQuery({
    queryKey: ['presentaciones-parecidas', busca],
    // Con menos de tres letras todo se parece a todo y el aviso se vuelve ruido.
    enabled: busca.length >= 3,
    staleTime: 60_000,
    queryFn: () => rpc<PresentacionParecida[]>('presentaciones_parecidas', { p_nombre: busca }),
  })
}

export function useGuardarPresentacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (p: { codigo?: string; nombre: string; orden?: number; activa?: boolean }) =>
      rpc<string>('guardar_presentacion', {
        p_codigo: p.codigo ?? null,
        p_nombre: p.nombre,
        p_orden: p.orden ?? null,
        p_activa: p.activa ?? true,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['presentaciones'] })
      qc.invalidateQueries({ queryKey: ['presentaciones-parecidas'] })
    },
  })
}

/*
  BORRAR UNA FORMA DE CONTAR QUE NO SE USÓ NUNCA.

  Christopher: «necesitamos que elimines de este item el Barril, pues fue puesto
  por prueba, pero unas botas no llegan en barril». Se podía apagar y no borrar,
  y apagar deja una fila tachada que dentro de un año hay que explicar.

  La base decide cuál de las dos: si sostiene algún papel se apaga, si no, se
  borra. Aquí solo se pide.
*/
/*
  PONERLE AL ARTÍCULO EL CÓDIGO QUE LE TOCA POR SU CATEGORÍA.

  Christopher: «he cambiado de categoría, pero el código no actualizó hacia la
  nueva categoría». Que no la siga es deliberado —el código es la identidad, se
  imprime en órdenes y guías y se escribe en el estante— pero esa razón no existe
  si el artículo no ha salido nunca en un papel.

  La base decide mirando: si dejó rastro, rechaza y dice dónde.
*/
export function useRenumerarArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => rpc<string>('renumerar_articulo', { p_id: id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articulos'] }),
  })
}

export function useBorrarPresentacionDeArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => rpc<void>('borrar_presentacion_de_articulo', { p_id: id }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['presentaciones-articulo'] })
      // El artículo también: sus dos columnas viejas siguen a la de por defecto.
      void qc.invalidateQueries({ queryKey: ['articulos'] })
    },
  })
}

export function useBorrarPresentacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (codigo: string) => rpc<void>('borrar_presentacion', { p_codigo: codigo }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['presentaciones'] }),
  })
}

export function useUnidades() {
  return useQuery({
    queryKey: ['unidades'],
    queryFn: async () =>
      desenvolver<Unidad[]>(
        await supabase.from('unidades').select('codigo, nombre, tipo').order('orden'),
      ),
    staleTime: Infinity,
  })
}

/**
 * Las categorías que admite un artículo, dichas por la base.
 *
 * No es una lista escrita aquí a propósito. Había tres diciendo cosas
 * distintas —el CHECK de la tabla con diez, la carga por lote con nueve y el
 * texto de la plantilla con nueve— y la planilla rechazaba EQUIPO, que la tabla
 * sí admite y que es la categoría de la laptop donada que destapó todo esto.
 *
 * `public.categorias_de_articulo` las lee del propio CHECK, así que el día que
 * se añada una, la plantilla la ofrece sin que nadie toque nada.
 */
export function useCategoriasDeArticulo() {
  return useQuery({
    queryKey: ['categorias-de-articulo'],
    queryFn: () =>
      rpc<{ codigo: string; etiqueta: string; de_cocina: boolean }[]>('categorias_de_articulo', {}),
    staleTime: Infinity,
  })
}

/**
 * La densidad de unos artículos, para el papel que se arma en el momento.
 *
 * No es un hook: se lee cuando alguien pide el PDF, con solo los artículos que
 * lleva ese papel. Se buscan por id o por código, porque las notas de salida
 * guardan el código y los documentos de venta el id. Ver `lib/medidas.ts`.
 */
export async function densidadesDeArticulos(
  filtro: { ids?: number[]; codigos?: string[] },
): Promise<{ id: number; codigo: string; densidad_ton_m3: string | null }[]> {
  const ids = [...new Set(filtro.ids ?? [])]
  const codigos = [...new Set(filtro.codigos ?? [])]
  if (ids.length === 0 && codigos.length === 0) return []
  let q = supabase.from('articulos').select('id, codigo, densidad_ton_m3')
  q = ids.length > 0 ? q.in('id', ids) : q.in('codigo', codigos)
  return desenvolver<{ id: number; codigo: string; densidad_ton_m3: string | null }[]>(await q)
}

export function useArticulos(soloActivos = true) {
  return useQuery({
    queryKey: ['articulos', soloActivos],
    queryFn: async () => {
      let q = supabase.from('articulos').select('*').order('nombre')
      if (soloActivos) q = q.eq('activo', true)
      return desenvolver<Articulo[]>(await q)
    },
    staleTime: 5 * 60_000,
  })
}

export function useCrearArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: {
      codigo: string
      nombre: string
      categoria: string
      unidad: string
      descripcion?: string
      inventariable?: boolean
      reparable?: boolean
      stock_minimo?: number
      modo_entrega?: string
      presentacion?: string | null
      unidades_por_presentacion?: number | null
      marca?: string | null
      numero_parte?: string | null
      /**
       * Alguien vio que ya hay un artículo que se llama casi igual y dijo que
       * el suyo es otra cosa.
       *
       * La base para cuando los dos nombres se reducen al mismo núcleo —«Insumos»
       * e «Insumo», «Repuesto disco de corte 7"» y «Disco de corte 7»— y no
       * impide: DISCO DE CORTE 7 y DISCO DE CORTE 9 son dos cosas de verdad. Lo
       * que no puede pasar es que se decida sin verlo.
       */
      confirmado?: boolean
      /** Toneladas por metro cúbico. Sin ella no nace nada en M3 ni en TON. */
      densidad_ton_m3?: number | null
    }) =>
      rpc<number>('crear_articulo', {
        p_densidad_ton_m3: a.densidad_ton_m3 ?? null,
        p_confirmado: a.confirmado ?? false,
        p_reparable: a.reparable ?? null,
        p_presentacion: a.presentacion || null,
        p_unidades_por_presentacion: a.unidades_por_presentacion ?? null,
        p_marca: a.marca || null,
        p_numero_parte: a.numero_parte || null,
        p_codigo: a.codigo,
        p_nombre: a.nombre,
        p_categoria: a.categoria,
        p_unidad: a.unidad,
        p_descripcion: a.descripcion ?? null,
        p_inventariable: a.inventariable ?? true,
        p_stock_minimo: a.stock_minimo ?? 0,
        p_modo_entrega: a.modo_entrega ?? null,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['articulos'] }),
  })
}

/**
 * Crea un artículo en el catálogo, guarda su ficha técnica y (si se indica
 * cantidad > 0) registra su existencia inicial en 1 transacción atómica,
 * heredando automáticamente el dueño del almacén destino.
 */
export function useCrearArticuloConExistencia() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: {
      codigo: string
      nombre: string
      categoria: string
      unidad: string
      descripcion?: string
      inventariable?: boolean
      reparable?: boolean
      stock_minimo?: number
      modo_entrega?: string
      presentacion?: string | null
      unidades_por_presentacion?: number | null
      marca?: string | null
      numero_parte?: string | null
      confirmado?: boolean
      densidad_ton_m3?: number | null
      ubicacion_fisica?: string | null
      alias?: string | null
      modelo?: string | null
      fabricante?: string | null
      color?: string | null
      restock_pct?: number | null
      almacen_id?: number | null
      cantidad?: number
      costo?: number
      costo_confirmado?: boolean
      sin_valor?: boolean
      motivo_entrada?: string | null
    }) =>
      rpc<number>('crear_articulo_con_existencia', {
        p_codigo: a.codigo,
        p_nombre: a.nombre,
        p_categoria: a.categoria,
        p_unidad: a.unidad,
        p_descripcion: a.descripcion ?? null,
        p_inventariable: a.inventariable ?? true,
        p_stock_minimo: a.stock_minimo ?? 0,
        p_modo_entrega: a.modo_entrega ?? null,
        p_reparable: a.reparable ?? null,
        p_presentacion: a.presentacion || null,
        p_unidades_por_presentacion: a.unidades_por_presentacion ?? null,
        p_marca: a.marca || null,
        p_numero_parte: a.numero_parte || null,
        p_confirmado: a.confirmado ?? false,
        p_densidad_ton_m3: a.densidad_ton_m3 ?? null,
        p_ubicacion_fisica: a.ubicacion_fisica || null,
        p_alias: a.alias || null,
        p_modelo: a.modelo || null,
        p_fabricante: a.fabricante || null,
        p_color: a.color || null,
        p_restock_pct: a.restock_pct ?? null,
        p_almacen_id: a.almacen_id ?? null,
        p_cantidad: a.cantidad ?? 0,
        p_costo: a.costo ?? 0,
        p_costo_confirmado: a.costo_confirmado ?? false,
        p_sin_valor: a.sin_valor ?? false,
        p_motivo_entrada: a.motivo_entrada ?? null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['articulos'] })
      void qc.invalidateQueries({ queryKey: ['existencias'] })
      void qc.invalidateQueries({ queryKey: ['movimientos'] })
    },
  })
}

/**
 * El código que la base le puso a un artículo recién creado.
 *
 * 08/11/2026: `crear_articulo` devuelve solo el id, y el «Producto nuevo» del
 * teléfono del almacén (copia de MGG) termina diciendo «Cargado en
 * {almacén}: {código}» y lo manda por WhatsApp. Se lee la fila en vez de
 * esperar a que se recargue el catálogo entero.
 */
export async function leerCodigoDeArticulo(id: number): Promise<string> {
  const fila = desenvolver<{ codigo: string }>(
    await supabase.from('articulos').select('codigo').eq('id', id).single(),
  )
  return fila.codigo
}

/**
 * Los que ya están y se llaman parecido.
 *
 * Christopher: «debemos asegurar que el sistema impide (o mínimo
 * advierte/sugiere) duplicados... "Insumos" o "Insumo", "Repuesto disco de
 * corte 7'" o "Disco de corte 7'"».
 *
 * Se pregunta mientras se escribe el nombre, para que el aviso llegue antes de
 * llenar el resto de la ficha y no al pulsar Guardar. La base compara sin
 * tildes, sin puntuación, en singular y sin las palabras que no distinguen.
 */
export interface ArticuloParecido {
  id: number
  codigo: string
  nombre: string
  categoria: string
  unidad: string
  activo: boolean
  parecido: number
  /** Los dos nombres se reducen a lo mismo. Aquí la base para y pide confirmar. */
  es_el_mismo: boolean
}

export function useArticulosParecidos(nombre: string, excluir?: number, categoria?: string) {
  const busca = nombre.trim()
  return useQuery({
    queryKey: ['articulos-parecidos', busca, excluir ?? null, categoria ?? null],
    // Con menos de tres letras todo se parece a todo y el aviso se vuelve ruido.
    enabled: busca.length >= 3,
    staleTime: 60_000,
    queryFn: () =>
      rpc<ArticuloParecido[]>('articulos_parecidos', {
        p_nombre: busca,
        p_excluir: excluir ?? null,
        p_categoria: categoria || null,
      }),
  })
}

/**
 * Corregir un artículo ya creado.
 *
 * El código no viaja: es con lo que se pide en el almacén y ya está impreso en
 * órdenes y guías emitidas. Todo lo demás sí, porque un nombre mal tecleado se
 * quedaba mal para siempre.
 */
export function useEditarArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: {
      id: number
      nombre: string
      categoria: string
      unidad: string
      descripcion?: string
      inventariable?: boolean
      reparable?: boolean
      stock_minimo?: number
      modo_entrega?: string
      presentacion?: string | null
      unidades_por_presentacion?: number | null
      marca?: string | null
      numero_parte?: string | null
      /** Toneladas por metro cúbico. Lo que no se manda no se pisa. */
      densidad_ton_m3?: number | null
      /** Por qué cambia la densidad que ya tenía. La base lo exige para cambiarla. */
      motivo_densidad?: string | null
      /** Alguien vio que ya hay otro que se llama casi igual y dijo que es otra cosa. */
      confirmado?: boolean
    }) =>
      rpc('editar_articulo', {
        p_motivo_densidad: a.motivo_densidad || null,
        /*
          Renombrar encima de otro es el camino mas facil de crear un duplicado
          sin querer: no hace falta crear nada, basta con corregirle el nombre a
          uno que ya esta. La base para igual que al crear, asi que la
          confirmacion tiene que poder viajar.
        */
        p_densidad_ton_m3: a.densidad_ton_m3 ?? null,
        p_confirmado: a.confirmado ?? false,
        p_reparable: a.reparable ?? null,
        p_presentacion: a.presentacion || null,
        p_unidades_por_presentacion: a.unidades_por_presentacion ?? null,
        p_marca: a.marca || null,
        p_numero_parte: a.numero_parte || null,
        p_id: a.id,
        p_nombre: a.nombre,
        p_categoria: a.categoria,
        p_unidad: a.unidad,
        p_descripcion: a.descripcion ?? null,
        p_inventariable: a.inventariable ?? true,
        p_stock_minimo: a.stock_minimo ?? 0,
        p_modo_entrega: a.modo_entrega ?? null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['articulos'] })
      void qc.invalidateQueries({ queryKey: ['asignables'] })
    },
  })
}

/**
 * Borrar uno creado por error.
 *
 * Solo sale si no lo ha tocado nada. En cuanto aparece en una orden, un
 * movimiento o una guía, la base lo impide y el mensaje dice qué hacer en su
 * lugar: desactivarlo.
 */
export function useEliminarArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: { id: number }) => rpc('eliminar_articulo', { p_id: a.id }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['articulos'] }),
  })
}

export function useCambiarEstadoArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: { id: number; activo: boolean; motivo: string }) =>
      rpc('cambiar_estado_articulo', { p_id: a.id, p_activo: a.activo, p_motivo: a.motivo }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['articulos'] }),
  })
}

/**
 * Borrar un duplicado o uno mal cargado, solo ADMIN.
 *
 * El libro de inventario no se puede borrar, para nadie — así que esto no es
 * un DELETE a secas: si el artículo tiene movimientos, los reversa uno por
 * uno (una corrección, no una salida) y lo desactiva; solo se borra entero
 * si nunca tuvo ni un movimiento. Si ya está en una factura, una nota o
 * cualquier otro documento de verdad, la base lo niega y dice en qué está.
 *
 * Toca existencias además del catálogo —un reverso mueve el libro—, así que
 * invalida las tres cachés de existencias, no solo «articulos».
 */
export function useEliminarArticuloDuplicado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (a: { id: number; motivo: string }) =>
      rpc<'BORRADO' | 'REVERSADO_Y_DESACTIVADO'>('eliminar_articulo_duplicado', {
        p_articulo_id: a.id,
        p_motivo: a.motivo,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['articulos'] })
      void qc.invalidateQueries({ queryKey: ['existencias'] })
      void qc.invalidateQueries({ queryKey: ['existencias-totales'] })
      void qc.invalidateQueries({ queryKey: ['existencias-articulo'] })
      void qc.invalidateQueries({ queryKey: ['movimientos'] })
    },
  })
}

// ---------------------------------------------------------------------------
// Proveedores
// ---------------------------------------------------------------------------

export interface Proveedor {
  id: number
  rif: string
  nombre: string
  nombre_comercial: string | null
  contacto: string | null
  telefono: string | null
  correo: string | null
  direccion: string | null
  condicion_pago: string
  moneda_preferida: string
  /** Cómo suele cobrar. Se propone al pagarle; no obliga. */
  metodo_pago_preferido: string | null
  contribuyente_especial: boolean
  /** Código CIIU (SENIAT) de la actividad económica del proveedor. */
  actividad_economica?: string | null
  /** Calificación de persona / sujeto ISLR (PNR, PJD, etc.). */
  tipo_persona?: string | null
  /** Teléfono o contacto de administración para retenciones. */
  numero_administracion?: string | null
  lat?: number | null
  lng?: number | null
  activo: boolean
  notas: string | null
}

/**
 * Cómo se paga una compra.
 *
 * `CONTRA_ENTREGA` no es una etiqueta más: cambia el orden del recorrido. Las
 * otras tres dicen CUÁNDO se paga —ahora, o a tantos días— pero todas pagan
 * antes de recibir. Contra entrega recibe primero y paga solo lo que llegó, así
 * que la orden nace en `POR_RECIBIR` en vez de esperando instrucción de pago.
 *
 * Esta lista es la de compras. Ventas tiene la suya en `ventas.ts` y de momento
 * no ofrece contra entrega: nadie lo ha pedido de ese lado, y un valor que
 * ninguna pantalla ofrece es una puerta sin puerta detrás.
 */
export const CONDICIONES_PAGO = [
  { valor: 'CONTADO', etiqueta: 'De contado' },
  { valor: 'CONTRA_ENTREGA', etiqueta: 'Contra entrega' },
  { valor: 'CREDITO_15', etiqueta: 'Crédito 15 días' },
  { valor: 'CREDITO_30', etiqueta: 'Crédito 30 días' },
  { valor: 'CREDITO_60', etiqueta: 'Crédito 60 días' },
]

export function useProveedores(soloActivos = true) {
  return useQuery({
    queryKey: ['proveedores', soloActivos],
    queryFn: async () => {
      let q = supabase.from('proveedores').select('*').order('nombre')
      if (soloActivos) q = q.eq('activo', true)
      return desenvolver<Proveedor[]>(await q)
    },
    staleTime: 5 * 60_000,
  })
}

export function useGuardarProveedor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (p: Partial<Proveedor> & { rif: string; nombre: string }) => {
      return rpc<number>('guardar_proveedor', {
        p_id: p.id ?? null,
        p_rif: p.rif,
        p_nombre: p.nombre,
        p_nombre_comercial: p.nombre_comercial ?? null,
        p_contacto: p.contacto ?? null,
        p_telefono: p.telefono ?? null,
        p_correo: p.correo ?? null,
        p_direccion: p.direccion ?? null,
        p_condicion_pago: p.condicion_pago ?? 'CONTADO',
        p_moneda_preferida: p.moneda_preferida ?? 'USD',
        p_contribuyente_especial: null,
        p_notas: p.notas ?? null,
        p_activo: p.activo ?? true,
        p_metodo_pago_preferido: p.metodo_pago_preferido ?? null,
      })
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['proveedores'] }),
  })
}

export function useGuardarUbicacionProveedor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { proveedorId: number; lat: number | null; lng: number | null }) =>
      rpc('guardar_ubicacion_proveedor', {
        p_proveedor_id: v.proveedorId,
        p_lat: v.lat,
        p_lng: v.lng,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['proveedores'] })
    },
  })
}

// ---------------------------------------------------------------------------
// De cuántas formas se puede contar un artículo
// ---------------------------------------------------------------------------

/**
 * Una de las maneras de contar un artículo.
 *
 * La existencia sigue siendo UNA, en la unidad de operación: estas son maneras
 * de contar, no maneras de almacenar. El aceite en tambor y en bidón es el
 * mismo aceite y el mismo número de litros.
 */
export interface PresentacionDeArticulo {
  id: number
  articulo_id: number
  /** El nombre, del catálogo compartido: TAMBOR, CAJA, SACO. */
  presentacion: string
  /** Cuántas unidades de operación trae. Exacto, no aproximado. */
  unidades: string
  /** La que propone el formulario. Una por artículo. */
  por_defecto: boolean
  /** Se apagan, no se borran: los movimientos viejos siguen legibles. */
  activa: boolean
}

export function usePresentacionesDeArticulo(articuloId: number | null) {
  return useQuery({
    queryKey: ['presentaciones-articulo', articuloId],
    enabled: articuloId !== null,
    staleTime: 60_000,
    queryFn: async () =>
      desenvolver<PresentacionDeArticulo[]>(
        await supabase
          .from('articulo_presentaciones')
          .select('*')
          .eq('articulo_id', articuloId!)
          .order('por_defecto', { ascending: false })
          .order('presentacion'),
      ),
  })
}

/**
 * Todas las declaradas y activas, para las pantallas que mueven material.
 *
 * Se piden de una vez y no artículo por artículo: una entrada de quince
 * renglones haría quince consultas, y son quince filas en total.
 */
export function useTodasLasPresentaciones(activa = true) {
  return useQuery({
    queryKey: ['presentaciones-articulo', 'todas', activa],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      let q = supabase.from('articulo_presentaciones').select('*').order('presentacion')
      if (activa) q = q.eq('activa', true)
      return desenvolver<PresentacionDeArticulo[]>(await q)
    },
  })
}

/**
 * Le cuelga a un artículo sus formas de contarlo, para pasárselo a los campos.
 *
 * Existe para que las pantallas que mueven material no tengan que saber nada de
 * `articulo_presentaciones`: piden la lista entera una vez con
 * `useTodasLasPresentaciones` y envuelven el artículo elegido con esto.
 *
 * La que va por defecto queda primera: es la que el campo propone, y proponer
 * la que el almacén usa siempre es la mitad del ahorro de teclas.
 *
 * Si el artículo no tiene ninguna declarada se devuelve tal cual, y los campos
 * caen en las dos columnas viejas — que es como se comportaba todo antes.
 */
export function conSusFormas<T extends { id: number }>(
  articulo: T | undefined,
  todas: PresentacionDeArticulo[] | undefined,
): T | (T & { presentaciones: { presentacion: string; unidades: string }[] }) | undefined {
  if (!articulo) return articulo
  const suyas = (todas ?? [])
    .filter((p) => p.articulo_id === articulo.id && p.activa)
    .sort(
      (a, b) =>
        Number(b.por_defecto) - Number(a.por_defecto) ||
        a.presentacion.localeCompare(b.presentacion, 'es'),
    )
  if (suyas.length === 0) return articulo
  return {
    ...articulo,
    presentaciones: suyas.map((p) => ({ presentacion: p.presentacion, unidades: p.unidades })),
  }
}

/*
  A CUÁNTO SALIÓ EL LITRO CADA VEZ QUE SE COMPRÓ, Y EN QUÉ ENVASE.

  Christopher: «denotar en caso el precio de ese item en esa otra unidad es
  diferente (imaginando el caso de que existan dos compras en tiempos distintos,
  donde se compre tambor y otra donde se compre en galón o paila, sus precios en
  litro serían diferentes aunque fuera el mismo producto)».

  NO es un segundo costo del inventario. El inventario se valora al promedio, que
  es una sola cifra, porque una vez en el almacén no hay dos montones y nadie
  puede decir de cuál compra salieron los litros que salen. Esto es el rastro de
  cómo se formó ese promedio: la diferencia entre comprar al mayor y comprar al
  detal deja de estar escondida dentro de una media.
*/
export interface CostoDeUnEnvase {
  /** Nulo cuando la compra se hizo en la unidad de operación. */
  presentacion: string | null
  /** Cuántas unidades de operación trae ese envase hoy. Nulo si ya no se declara. */
  unidades: string | null
  veces: number
  cantidad_base: string
  costo_base: string
  costo_envase: string | null
  primera: string
  ultima: string
  /** La valoración se corrigió después: el asiento de entrada guarda el número viejo. */
  corregido_despues: boolean
}

/**
 * A cuánto salió cada envase, en todos los sitios o en uno.
 *
 * Con `almacenId` contesta la pregunta de Christopher —«si se compra un tambor
 * para un almacén, cómo veo esa presentación en ese almacén y con el valor
 * acorde»—. Sin él mira todos los sitios, que es lo que pregunta la ficha del
 * artículo: ahí interesa cómo se compra esto, no dónde acabó.
 *
 * Hace falta separarlo porque el costo promedio se lleva POR ALMACÉN: mezclar
 * los sitios daría una media que no rige en ninguno de los dos.
 */
export function useCostoPorPresentacion(articuloId: number | null, almacenId?: number | null) {
  return useQuery({
    queryKey: ['costo-por-presentacion', articuloId, almacenId ?? null],
    enabled: articuloId !== null,
    staleTime: 60_000,
    queryFn: () =>
      rpc<CostoDeUnEnvase[]>('costo_por_presentacion', {
        p_articulo_id: articuloId!,
        p_almacen_id: almacenId ?? null,
      }),
  })
}

export function useGuardarPresentacionDeArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (p: {
      articulo_id: number
      presentacion: string
      unidades: number
      por_defecto?: boolean
    }) =>
      rpc<number>('guardar_presentacion_de_articulo', {
        p_articulo_id: p.articulo_id,
        p_presentacion: p.presentacion,
        p_unidades: p.unidades,
        p_por_defecto: p.por_defecto ?? false,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['presentaciones-articulo'] })
      // El artículo también: sus dos columnas viejas siguen a la de por defecto.
      void qc.invalidateQueries({ queryKey: ['articulos'] })
    },
  })
}

export function useCambiarEstadoPresentacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (p: { id: number; activa: boolean }) =>
      rpc('cambiar_estado_presentacion', { p_id: p.id, p_activa: p.activa }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['presentaciones-articulo'] })
      void qc.invalidateQueries({ queryKey: ['articulos'] })
    },
  })
}
