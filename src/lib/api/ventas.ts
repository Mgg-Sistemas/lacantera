import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { desenvolver, rpc } from './rpc'

/**
 * Ventas: clientes, precios, cotizaciones y notas de despacho.
 *
 * Lo fiscal —facturas, notas de crédito, cobros y cuentas por cobrar— vive desde
 * el 15/09/2026 en `facturacion.ts`, que es su propio módulo.
 *
 * Los importes llegan como `string` porque PostgREST serializa `numeric` en
 * texto para no perder precisión. Aquí no se convierten: se pasan tal cual a
 * las funciones de formato, que son las únicas que hacen `Number` y solo para
 * mostrar.
 */

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------

export interface Cliente {
  id: number
  rif: string
  nombre: string
  nombre_comercial: string | null
  contacto: string | null
  telefono: string | null
  correo: string | null
  direccion: string | null
  condicion_pago: string
  limite_credito: string
  moneda_preferida: string
  contribuyente_especial: boolean
  retencion_iva: string
  exento_iva: boolean
  activo: boolean
  notas: string | null
  /** De la vista: lo que debe hoy y cuánto le queda de su límite. */
  deuda_usd: string
  disponible_usd: string
  facturas: number
  ultima_venta: string | null
}

export const CONDICIONES_PAGO = [
  { valor: 'CONTADO', etiqueta: 'De contado' },
  { valor: 'CREDITO_15', etiqueta: 'Crédito a 15 días' },
  { valor: 'CREDITO_30', etiqueta: 'Crédito a 30 días' },
  { valor: 'CREDITO_60', etiqueta: 'Crédito a 60 días' },
]

/*
  AQUÍ HABÍA UNA LISTA DE MONEDAS ESCRITA A MANO

  Tenía dos elementos, dólar y bolívar, y la usaban cinco pantallas. Cuando
  entraron el euro y el USDT con tasa vigente, esas cinco siguieron ofreciendo
  dos: ventas no podía cotizar, despachar, poner precio ni asignarle moneda a un
  cliente en euros, teniendo la base las cuatro.

  Se quitó en vez de ampliarla. `useMonedasUsables()` de `lib/api/tasas` ya hacía
  el trabajo bien —y mejor: solo ofrece las que tienen tasa registrada, porque
  ofrecer una moneda que va a fallar al guardar es peor que no ofrecerla—.

  Lo encontró el carril de base de datos comparando lo que sabe la base con lo
  que enseñan las pantallas.
*/

export function useClientes(soloActivos = false) {
  return useQuery({
    queryKey: ['clientes', soloActivos],
    queryFn: async () => {
      let q = supabase.from('v_clientes').select('*').order('nombre')
      if (soloActivos) q = q.eq('activo', true)
      return desenvolver<Cliente[]>(await q)
    },
  })
}

/**
 * Lo que deben los clientes por NOTAS DE DESPACHO (07/11/2026): las marcadas
 * pendientes por cobrar, sin cobrar y no anuladas. Aparte de `deuda_usd`, que es
 * de facturas y descuenta del límite de crédito. Solo lectura: se cobra marcando
 * la nota en Notas de despacho.
 */
export interface NotaPorCobrarDeCliente {
  cliente_id: number | null
  cliente: string | null
  rif: string | null
  nota_id: number
  numero: string
  fecha: string
  fecha_pago: string | null
  vencida: boolean
  moneda: string
  total: string
  total_bs: string | null
  total_usd: string | null
}

export function useNotasPorCobrarDeClientes() {
  return useQuery({
    // Bajo ['ventas', 'notas'] para que se refresque cuando una nota se cobra.
    queryKey: ['ventas', 'notas', 'por-cobrar-de-clientes'],
    queryFn: () => rpc<NotaPorCobrarDeCliente[]>('notas_por_cobrar_de_clientes', {}),
  })
}

export interface ClienteAGuardar {
  id?: number
  rif: string
  nombre: string
  nombre_comercial?: string | null
  contacto?: string | null
  telefono?: string | null
  correo?: string | null
  direccion?: string | null
  condicion_pago?: string
  limite_credito?: number
  moneda_preferida?: string
  contribuyente_especial?: boolean
  retencion_iva?: number
  exento_iva?: boolean
  activo?: boolean
  notas?: string | null
}

export function useGuardarCliente() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (c: ClienteAGuardar) =>
      rpc<number>('guardar_cliente', {
        p_id: c.id ?? null,
        p_rif: c.rif,
        p_nombre: c.nombre,
        p_nombre_comercial: c.nombre_comercial || null,
        p_contacto: c.contacto || null,
        p_telefono: c.telefono || null,
        p_correo: c.correo || null,
        p_direccion: c.direccion || null,
        p_condicion_pago: c.condicion_pago ?? 'CONTADO',
        p_limite_credito: c.limite_credito ?? 0,
        p_moneda: c.moneda_preferida ?? 'USD',
        p_especial: c.contribuyente_especial ?? false,
        p_retencion_iva: c.retencion_iva ?? 75,
        p_exento_iva: c.exento_iva ?? false,
        p_activo: c.activo ?? true,
        p_notas: c.notas || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['clientes'] })
      void qc.invalidateQueries({ queryKey: ['ventas'] })
    },
  })
}

// ---------------------------------------------------------------------------
// Lista de precios
// ---------------------------------------------------------------------------

/**
 * Una fila por cada precio: arena a 12 por M3 y a 9 por TON son dos. Lo que
 * todavía no tiene ninguno sale una vez, en la unidad del artículo y sin cifra.
 */
export interface PrecioVenta {
  articulo_id: number
  codigo: string
  nombre: string
  categoria: string
  /** La unidad en que se vende a este precio. Sin precio, la del artículo. */
  unidad: string
  /** Nulos cuando el artículo todavía no tiene precio puesto. */
  moneda: string | null
  precio: string | null
  precio_minimo: string | null
  nota: string | null
  actualizado_en: string | null
  activo: boolean
  /** La unidad en que lo lleva el patio. */
  unidad_articulo: string
  /** Toneladas por metro cúbico. Sin ella no se vende en la otra unidad. */
  densidad_ton_m3: string | null
}

export function usePrecios() {
  return useQuery({
    queryKey: ['precios-venta'],
    queryFn: async () =>
      desenvolver<PrecioVenta[]>(
        await supabase
          .from('v_precios_venta')
          .select('*')
          .order('categoria')
          .order('nombre')
          .order('unidad'),
      ),
  })
}

/**
 * Una cuenta bancaria activa de Tesorería, con lo que se le da a un cliente
 * para pagar (11/11/2026). La base la entrega a quien ve Ventas o Facturación.
 */
export interface CuentaParaPagos {
  banco: string | null
  numero_cuenta: string | null
  titular: string | null
  documento: string | null
  moneda: string
}

/** Las cuentas para el PDF de la lista de precios; se piden al armarlo. */
export async function traerCuentasParaPagos(): Promise<CuentaParaPagos[]> {
  return (await rpc<CuentaParaPagos[]>('cuentas_para_recibir_pagos')) ?? []
}

/**
 * En qué unidades se puede vender un artículo.
 *
 * La suya siempre. La otra entre metros cúbicos y toneladas solo si tiene
 * densidad, porque sin ella no se sabe cuánto sale del patio. Es la misma regla
 * con la que la base guarda un precio y carga un renglón.
 */
export function unidadesDeVenta(p: Pick<PrecioVenta, 'unidad_articulo' | 'densidad_ton_m3'>): string[] {
  if (!p.densidad_ton_m3) return [p.unidad_articulo]
  if (p.unidad_articulo === 'M3') return ['M3', 'TON']
  if (p.unidad_articulo === 'TON') return ['TON', 'M3']
  return [p.unidad_articulo]
}

export function useGuardarPrecio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (p: {
      articulo_id: number
      unidad: string
      precio: number
      precio_minimo?: number
      moneda?: string
      nota?: string | null
    }) =>
      rpc<number>('guardar_precio_venta', {
        p_articulo_id: p.articulo_id,
        p_precio: p.precio,
        p_minimo: p.precio_minimo ?? 0,
        p_moneda: p.moneda ?? 'USD',
        p_nota: p.nota || null,
        p_unidad: p.unidad,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['precios-venta'] }),
  })
}

/** Lo ya emitido no cambia: cada renglón guardó el precio de lista que tenía. */
export function useQuitarPrecio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (p: { articulo_id: number; unidad: string }) =>
      rpc<void>('quitar_precio_venta', { p_articulo_id: p.articulo_id, p_unidad: p.unidad }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['precios-venta'] }),
  })
}

// ---------------------------------------------------------------------------
// Lo que se escribe en un documento de venta
// ---------------------------------------------------------------------------

/**
 * A qué precio sale un renglón. Lo dice quien vende y la base calcula el precio
 * a partir de ahí: la lista no se copia a mano ni un cero se cuela sin motivo.
 */
export type CondicionVenta = 'LISTA' | 'DESCUENTO' | 'SIN_CARGO' | 'ACORDADO'

export const CONDICION_VENTA: Record<CondicionVenta, { etiqueta: string; ayuda: string }> = {
  LISTA: {
    etiqueta: 'Precio de lista',
    ayuda: 'El de Ventas › Lista de precios, en la moneda del documento.',
  },
  DESCUENTO: {
    etiqueta: 'Con descuento',
    ayuda: 'Sobre el precio de lista, en porcentaje o en monto por unidad.',
  },
  SIN_CARGO: {
    etiqueta: 'Sin cargo',
    ayuda: 'Sale sin cobrarse. Se dice por qué, y lo autoriza quien pueda vender bajo el mínimo.',
  },
  ACORDADO: {
    etiqueta: 'Precio acordado',
    ayuda: 'Esa unidad no tiene precio de lista: se escribe el que se acordó.',
  },
}

/** Cómo se supo lo que salió del patio. Solo en notas y facturas. */
export type MedidaRenglon = 'DIRECTA' | 'ROMANA' | 'ESTIMADA'

export interface RenglonVenta {
  articulo_id: number
  descripcion?: string
  cantidad: number
  unidad?: string
  /** Solo cuenta con precio acordado: en los demás lo calcula la base. */
  precio_unitario: number
  exento_iva?: boolean
  condicion: CondicionVenta
  descuento_pct?: number | null
  descuento_unitario?: number | null
  motivo_condicion?: string | null
  /** Solo en el despacho: el patio de este renglón, si no es el de la nota. */
  almacen_id?: number | null
  /** Nació de una nota de salida, sin precio, y todavía lo espera. */
  precio_pendiente?: boolean
}

/**
 * Toda escritura de ventas invalida lo mismo.
 *
 * Un despacho toca el patio; una factura, la cobranza; un cobro, el libro de
 * tesorería. Refrescar solo la pantalla donde se hizo el clic deja el resto
 * contando otra cosa, y ese "resto" lo está mirando alguien más.
 */
function useAccionVentas<A, R = unknown>(fn: (args: A) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['ventas'] })
      void qc.invalidateQueries({ queryKey: ['cobranza'] })
      void qc.invalidateQueries({ queryKey: ['clientes'] })
      void qc.invalidateQueries({ queryKey: ['existencias'] })
      void qc.invalidateQueries({ queryKey: ['movimientos'] })
      void qc.invalidateQueries({ queryKey: ['tesoreria'] })
    },
  })
}

// ---------------------------------------------------------------------------
// Cotizaciones
// ---------------------------------------------------------------------------

export interface CotizacionVenta {
  id: number
  numero: string
  cliente_id: number
  cliente: string
  cliente_rif: string
  fecha: string
  validez_dias: number
  vence_el: string
  vencida: boolean
  moneda: string
  tasa: string
  tasa_usd: string
  alicuota_iva: string
  descuento: string
  flete: string
  subtotal: string
  base_imponible: string
  iva: string
  total: string
  total_bs: string
  total_usd: string
  /** Cero si no se marcó. */
  alicuota_igtf?: string
  igtf?: string
  estado: string
  observacion: string | null
  motivo_cierre: string | null
  creada_en: string
  renglones: number
  despachos: number
  /*
    EL DESPACHO PEDIDO DESDE LA COTIZACIÓN (12/11/2026). «Despachar» lo marca
    aquí y Facturación lo completa; `despacho_por_completar` lo deduce la base
    (pedido, no cancelado, sin un SD esperando aprobación) y
    `despacho_por_aprobar` trae ese SD si ya se completó.
  */
  despacho_pedido_en?: string | null
  despacho_pedido_por_nombre?: string | null
  despacho_cancelado_en?: string | null
  despacho_motivo_cancelacion?: string | null
  despacho_por_completar?: boolean
  despacho_por_aprobar?: string | null
}

/** Pide el despacho de una cotización enviada: queda por completar en Facturación. */
export function usePedirDespachoDeCotizacion() {
  return useAccionVentas((id: number) => rpc<string>('pedir_despacho_de_cotizacion', { p_id: id }))
}

/** Si al final no se despacha: queda quién y por qué; la cotización sigue enviada. */
export function useCancelarPedidoDeDespacho() {
  return useAccionVentas((c: { id: number; motivo: string }) =>
    rpc<void>('cancelar_pedido_de_despacho', { p_id: c.id, p_motivo: c.motivo }),
  )
}

/** Las cotizaciones con el despacho pedido que Facturación todavía no completa. */
export function useDespachosPorCompletar() {
  return useQuery({
    queryKey: ['ventas', 'cotizaciones', 'por-completar'],
    queryFn: async () =>
      desenvolver<CotizacionVenta[]>(
        await supabase
          .from('v_cotizaciones_venta')
          .select('*')
          .eq('despacho_por_completar', true)
          .order('despacho_pedido_en', { ascending: true }),
      ),
  })
}

export interface RenglonGuardado {
  id: number
  linea: number
  articulo_id: number
  descripcion: string
  cantidad: string
  unidad: string
  precio_unitario: string
  exento_iva: boolean
  subtotal: string
  /** Las notas de crédito no llevan condición: corrigen, no venden. */
  condicion?: CondicionVenta
  precio_lista?: string | null
  descuento_pct?: string | null
  descuento_unitario?: string | null
  motivo_condicion?: string | null
  /** Solo notas de despacho y facturas: lo que salió del patio, en su unidad. */
  cantidad_inventario?: string | null
  medida?: MedidaRenglon | null
  densidad_usada?: string | null
  /** Solo notas de despacho: el patio del renglón, si no fue el de la nota. */
  almacen_id?: number | null
}

export function useCotizacionesVenta(estado?: string) {
  return useQuery({
    queryKey: ['ventas', 'cotizaciones', estado ?? 'todas'],
    queryFn: async () => {
      let q = supabase
        .from('v_cotizaciones_venta')
        .select('*')
        .order('fecha', { ascending: false })
        .order('id', { ascending: false })
        .limit(200)
      if (estado) q = q.eq('estado', estado)
      return desenvolver<CotizacionVenta[]>(await q)
    },
  })
}

export function useRenglones(tabla: string, columna: string, id: number | null) {
  return useQuery({
    queryKey: ['ventas', 'renglones', tabla, id],
    enabled: id !== null,
    queryFn: async () =>
      desenvolver<RenglonGuardado[]>(
        await supabase.from(tabla).select('*').eq(columna, id!).order('linea'),
      ),
  })
}

/** Un renglón de nota de despacho, con el nombre de su artículo — para el
 *  desglose por material del reporte, no para editar la nota. */
export interface RenglonConArticulo {
  nota_id: number
  articulo: string
  unidad: string
  cantidad: string
  subtotal: string
}

/**
 * Los renglones de varias notas a la vez, con su artículo.
 *
 * No es un hook: se pide una sola vez, al armar el reporte, igual que
 * `densidadesDeArticulos` en Existencias — no hace falta mantenerlo en caché
 * ni refrescarlo, porque el papel ya quedó armado cuando esto termina.
 */
export async function renglonesDeNotas(notaIds: number[]): Promise<RenglonConArticulo[]> {
  if (notaIds.length === 0) return []
  type ArticuloEmbebido = { nombre: string; unidad: string }
  const filas = desenvolver<
    Array<{
      nota_id: number
      cantidad: string
      subtotal: string
      // Sin tipos generados de la base, supabase-js infiere el embed de una
      // relación a-uno como arreglo: mismo patrón que `bajaDe` en inventario.ts.
      articulo: ArticuloEmbebido | ArticuloEmbebido[] | null
    }>
  >(
    await supabase
      .from('nota_entrega_renglones')
      .select('nota_id, cantidad, subtotal, articulo:articulos(nombre, unidad)')
      .in('nota_id', notaIds),
  )
  return filas.map((f) => {
    const articulo = Array.isArray(f.articulo) ? f.articulo[0] : f.articulo
    return {
      nota_id: f.nota_id,
      articulo: articulo?.nombre ?? 'Artículo eliminado',
      unidad: articulo?.unidad ?? '',
      cantidad: f.cantidad,
      subtotal: f.subtotal,
    }
  })
}

/**
 * Los renglones ENTEROS de varias notas a la vez —los mismos que trae
 * `useRenglones` para una sola—, cada uno con el `nota_id` al que pertenece.
 *
 * No sirve `renglonesDeNotas`: ese trae el resumen que pide el reporte por
 * material (artículo, cantidad, subtotal), y para imprimir cada nota completa
 * hace falta la descripción, el precio unitario y si el renglón es exento —lo
 * que ya trae `RenglonGuardado`, aquí multiplicado por nota.
 */
export async function renglonesCompletosDeNotas(
  notaIds: number[],
): Promise<(RenglonGuardado & { nota_id: number })[]> {
  if (notaIds.length === 0) return []
  return desenvolver<(RenglonGuardado & { nota_id: number })[]>(
    await supabase
      .from('nota_entrega_renglones')
      .select('*')
      .in('nota_id', notaIds)
      .order('linea'),
  )
}

export function useCrearCotizacion() {
  return useAccionVentas<
    {
      cliente_id: number
      renglones: RenglonVenta[]
      moneda?: string
      validez_dias?: number
      alicuota_iva?: number
      alicuota_igtf?: number
      descuento?: number
      flete?: number
      fecha?: string
      observacion?: string | null
    },
    number
  >((c) =>
    rpc<number>('crear_cotizacion_venta', {
      p_cliente_id: c.cliente_id,
      p_renglones: c.renglones,
      p_moneda: c.moneda ?? null,
      p_validez_dias: c.validez_dias ?? 15,
      p_alicuota_iva: c.alicuota_iva ?? 0,
      p_descuento: c.descuento ?? 0,
      p_flete: c.flete ?? 0,
      p_fecha: c.fecha || null,
      p_observacion: c.observacion || null,
      p_alicuota_igtf: c.alicuota_igtf ?? 0,
    }),
  )
}

export function useCerrarCotizacion() {
  return useAccionVentas((c: { id: number; estado: string; motivo?: string }) =>
    rpc<void>('cerrar_cotizacion_venta', {
      p_id: c.id,
      p_estado: c.estado,
      p_motivo: c.motivo || null,
    }),
  )
}

// ---------------------------------------------------------------------------
// Notas de despacho
// ---------------------------------------------------------------------------

export interface NotaEntrega {
  id: number
  numero: string
  /** Nulo solo en la que nació de una salida y todavía no tiene cliente. */
  cliente_id: number | null
  cliente: string | null
  cliente_rif: string | null
  cotizacion_id: number | null
  almacen_id: number
  almacen: string
  fecha: string
  vehiculo: string | null
  chofer: string | null
  cedula_chofer: string | null
  peso_bruto: string | null
  peso_tara: string | null
  peso_neto: string | null
  ticket_romana: string | null
  moneda: string
  tasa: string
  tasa_usd: string
  alicuota_iva: string
  descuento: string
  flete: string
  subtotal: string
  base_imponible: string
  iva: string
  total: string
  total_bs: string
  total_usd: string
  estado: string
  factura_id: number | null
  factura_numero: string | null
  observacion: string | null
  despachada_en: string
  motivo_anulacion: string | null
  renglones: number
  /** El NS del que nació, cuando una nota de salida dejó su nota de despacho. */
  nota_salida: string | null
  solicitud_salida_id: number | null
  /** Falso: es solo respaldo y no entra nunca a una factura. */
  facturable: boolean
  /** Renglones que nacieron sin precio y todavía lo esperan. */
  precios_pendientes: number
  /**
   * Los camiones de la nota, en orden. Desde el 22/09/2026 una nota puede
   * llevar varios —un convenio que sale en dos gandolas— y la que nace de una
   * salida, que no traía ninguno, los recibe después. Vacío en las notas de
   * antes: esas siguen diciendo su camión en `vehiculo`, `chofer` y
   * `cedula_chofer`, y el papel imprime lo uno o lo otro.
   */
  camiones: CamionDeNota[]
  /** Si se espera cobrar parte en $ y parte en Bs. No es un cobro real: ver
   *  `Despacho.pago_combinado`. */
  pago_combinado: boolean
  monto_usd_combinado: string | null
  monto_bs_combinado: string | null
  /**
   * Pendiente por cobrar, aparte de Facturación. Christopher, 12/10/2026: un
   * recordatorio con fecha de pago, sin enlazarse a ninguna factura.
   * `vencida_por_cobrar` queda siempre en falso desde el 11/11/2026: las
   * cuentas por cobrar no vencen. Desde el 20/10/2026 Cuentas por cobrar también la
   * ENSEÑA —«debería poder verlas también desde cuentas por cobrar»—: solo
   * lectura, la deuda sigue viviendo aquí y se cobra marcando la nota.
   */
  pendiente_por_cobrar: boolean
  fecha_pago: string | null
  cobrada_en: string | null
  vencida_por_cobrar: boolean
  /** Los articulo_id de sus renglones, sin repetir. Para el filtro por producto; no se enseña en pantalla. */
  articulos_ids: number[]
}

/** Un camión de una nota de despacho: la foto del momento, no el catálogo. */
export interface CamionDeNota {
  id: number
  orden: number
  vehiculo_id: number | null
  chofer_id: number | null
  /** «A11A56G · IVECO VOLTEO»: placa y descripción, ya juntas. */
  vehiculo: string | null
  chofer: string | null
  cedula_chofer: string | null
  ticket: string | null
  peso_neto: number | string | null
}

/** Una nota por su número: para abrirla desde un enlace aunque la lista no la traiga. */
export async function leerNotaEntregaPorNumero(numero: string): Promise<NotaEntrega | null> {
  return (
    desenvolver<NotaEntrega[]>(await supabase.from('v_notas_entrega').select('*').eq('numero', numero).limit(1))[0] ??
    null
  )
}

/*
  CÓMO SE BUSCA UNA NOTA DE DESPACHO

  Christopher, 28/09/2026: «poder buscar una nota en específico». La lista
  trae las 200 más recientes, así que filtrar en la pantalla encontraría solo
  entre esas: una nota de hace meses no llegaría nunca. Por eso lo que se
  escribe viaja a la BASE.

  Se compara contra todo lo que alguien tiene a mano cuando busca una nota: su
  número, el cliente y su RIF, la placa, el chofer, el ticket de romana, el NS
  que respalda y la factura en la que terminó.
*/
export interface FiltrosDeNotas {
  /** Número de nota, cliente, RIF, placa, chofer, ticket, NS o factura. */
  texto?: string
  estado?: string
  desde?: string
  hasta?: string
  /** La moneda en la que se emitió la nota: «USD», «VES»… No el equivalente. */
  moneda?: string
  /** «PENDIENTE»: todavía sin cobrar. «COBRADA»: cuenta por cobrar ya pagada. (Sin «vencida» desde el 11/11/2026.) */
  cobro?: 'PENDIENTE' | 'COBRADA' | ''
  /** «CON_FLETE»: notas con flete > 0. «SIN_FLETE»: notas sin servicio de flete (flete = 0). */
  flete?: 'CON_FLETE' | 'SIN_FLETE' | ''
  /** El articulo_id de un producto (categoría PRODUCTO): la nota lleva algún renglón de ese material. */
  producto?: string
}

const COLUMNAS_QUE_SE_BUSCAN = [
  'numero',
  'cliente',
  'cliente_rif',
  'vehiculo',
  'chofer',
  'ticket_romana',
  'nota_salida',
  'factura_numero',
]

export function useNotasEntrega(filtros: string | FiltrosDeNotas = {}) {
  const f: FiltrosDeNotas = typeof filtros === 'string' ? { estado: filtros } : filtros
  // La base guarda el texto en mayúscula y sin tildes (`trg_normalizar`), y
  // `ilike` no distingue mayúsculas: se compara tal cual se escribió.
  const texto = (f.texto ?? '').replace(/[,()]/g, ' ').trim()

  return useQuery({
    queryKey: [
      'ventas',
      'notas',
      f.estado ?? 'todas',
      texto,
      f.desde ?? '',
      f.hasta ?? '',
      f.moneda ?? '',
      f.cobro ?? '',
      f.flete ?? '',
      f.producto ?? '',
    ],
    queryFn: async () => {
      let q = supabase
        .from('v_notas_entrega')
        .select('*')
        .order('fecha', { ascending: false })
        .order('id', { ascending: false })
        .limit(200)
      if (f.estado) q = q.eq('estado', f.estado)
      if (f.desde) q = q.gte('fecha', f.desde)
      if (f.hasta) q = q.lte('fecha', f.hasta)
      if (f.moneda) q = q.eq('moneda', f.moneda)
      if (f.cobro === 'PENDIENTE') q = q.eq('pendiente_por_cobrar', true).is('cobrada_en', null)
      if (f.cobro === 'COBRADA') {
        q = q.eq('pendiente_por_cobrar', true).not('cobrada_en', 'is', null).neq('estado', 'ANULADA')
      }
      if (f.flete === 'CON_FLETE') q = q.gt('flete', 0)
      if (f.flete === 'SIN_FLETE') q = q.lte('flete', 0)
      if (f.producto) q = q.contains('articulos_ids', [Number(f.producto)])
      if (texto) q = q.or(COLUMNAS_QUE_SE_BUSCAN.map((c) => `${c}.ilike.%${texto}%`).join(','))
      return desenvolver<NotaEntrega[]>(await q)
    },
  })
}

/**
 * Lee las notas de despacho vigentes que incluyen servicio de flete (`flete > 0`)
 * respetando los filtros activos en pantalla (sin el tope de 200 filas), para el
 * reporte ejecutivo «Fletes».
 */
export async function leerNotasConFlete(filtros: FiltrosDeNotas = {}): Promise<NotaEntrega[]> {
  const texto = (filtros.texto ?? '').replace(/[,()]/g, ' ').trim()
  let q = supabase
    .from('v_notas_entrega')
    .select('*')
    .gt('flete', 0)
    .neq('estado', 'ANULADA')
    .order('fecha', { ascending: false })
    .order('id', { ascending: false })
    .limit(1000)
  if (filtros.estado && filtros.estado !== 'ANULADA') q = q.eq('estado', filtros.estado)
  if (filtros.desde) q = q.gte('fecha', filtros.desde)
  if (filtros.hasta) q = q.lte('fecha', filtros.hasta)
  if (filtros.moneda) q = q.eq('moneda', filtros.moneda)
  if (filtros.cobro === 'PENDIENTE') q = q.eq('pendiente_por_cobrar', true).is('cobrada_en', null)
  if (filtros.cobro === 'COBRADA') {
    q = q.eq('pendiente_por_cobrar', true).not('cobrada_en', 'is', null)
  }
  if (filtros.producto) q = q.contains('articulos_ids', [Number(filtros.producto)])
  if (texto) q = q.or(COLUMNAS_QUE_SE_BUSCAN.map((c) => `${c}.ilike.%${texto}%`).join(','))
  return desenvolver<NotaEntrega[]>(await q)
}

/**
 * Todas las notas de despacho vigentes de convenio / respaldo de salida
 * (sin el tope de 200 filas de la lista general), para que el cierre por
 * compensación encuentre siempre el historial completo de cada destinatario.
 */
export async function leerTodasNotasConvenio(): Promise<NotaEntrega[]> {
  const TANDA = 1000
  const todo: NotaEntrega[] = []
  for (let desde = 0; ; desde += TANDA) {
    const q = supabase
      .from('v_notas_entrega')
      .select('*')
      .neq('estado', 'ANULADA')
      .or('facturable.eq.false,and(nota_salida.not.is.null,total_usd.is.null),and(nota_salida.not.is.null,total_usd.eq.0)')
      .order('fecha', { ascending: false })
      .order('id', { ascending: false })
      .range(desde, desde + TANDA - 1)
    const tanda = desenvolver<NotaEntrega[]>(await q)
    todo.push(...tanda)
    if (tanda.length < TANDA) return todo
  }
}

/**
 * Todas las notas de despacho vigentes que tuvieron cuenta por cobrar y cuya
 * cancelación ya fue confirmada (sin el tope de 200 filas de la lista general),
 * para el informe ejecutivo de cuentas por cobrar pagadas.
 */
export function useNotasCobradas(habilitado = true) {
  return useQuery({
    queryKey: ['ventas', 'notas', 'cobradas-de-cuentas-por-cobrar'],
    enabled: habilitado,
    queryFn: async () =>
      desenvolver<NotaEntrega[]>(
        await supabase
          .from('v_notas_entrega')
          .select('*')
          .eq('pendiente_por_cobrar', true)
          .not('cobrada_en', 'is', null)
          .neq('estado', 'ANULADA')
          .order('cobrada_en', { ascending: false })
          .order('id', { ascending: false }),
      ),
  })
}

export interface Despacho {
  cliente_id: number
  almacen_id: number
  renglones: RenglonVenta[]
  moneda?: string
  cotizacion_id?: number | null
  vehiculo?: string | null
  chofer?: string | null
  cedula_chofer?: string | null
  peso_bruto?: number | null
  peso_tara?: number | null
  ticket?: string | null
  alicuota_iva?: number | null
  descuento?: number
  flete?: number
  fecha?: string
  observacion?: string | null
  ticket_id?: number | null
  guia_id?: number | null
  /*
    PAGO COMBINADO: PARTE EN $ Y PARTE EN BS.

    No es un cobro real —no entra dinero a ninguna cuenta al pedir el
    despacho—, solo lo que se espera cobrar, para que quien aprueba lo vea
    y quien factura lo recuerde. El cobro de verdad se registra después,
    en Facturación, con ModalCobro.
  */
  pago_combinado?: boolean
  monto_usd_combinado?: number | null
  monto_bs_combinado?: number | null
  /**
   * PENDIENTE POR COBRAR, APARTE DE FACTURACIÓN.
   *
   * Christopher, 12/10/2026: un recordatorio con fecha de pago, sin enlazarse
   * a cuentas por cobrar, notas de crédito ni ninguna factura. La fecha es
   * obligatoria si se marca, y no puede ser anterior a hoy — lo exige la base.
   */
  pendiente_por_cobrar?: boolean
  fecha_pago?: string | null
}

/*
  EL DESPACHO SE PIDE Y SE APRUEBA. Angélica, 18/09/2026: «quiero que las notas
  de entrega lleven igual un nivel de autorización», y que salgan siempre con
  chofer, cédula y placa. Pedir no mueve nada; al aprobar corre el despacho de
  siempre y nace la nota de despacho. Desde el navegador ya no se puede
  despachar sin pasar por aquí: la base lo mudó a un esquema privado.
*/
export interface PedidoDeDespacho extends Despacho {
  vehiculo: string
  chofer: string
  cedula_chofer: string
  /** Marca y modelo. Solo hace falta si la placa no está en el catálogo. */
  vehiculo_descripcion?: string | null
}

export function useSolicitarDespacho() {
  return useAccionVentas<PedidoDeDespacho, string>((d) =>
    rpc<string>('solicitar_despacho', {
      p_cliente_id: d.cliente_id,
      p_almacen_id: d.almacen_id,
      p_renglones: d.renglones,
      p_vehiculo: d.vehiculo,
      p_chofer: d.chofer,
      p_cedula_chofer: d.cedula_chofer,
      p_vehiculo_descripcion: d.vehiculo_descripcion || null,
      p_moneda: d.moneda ?? null,
      p_cotizacion_id: d.cotizacion_id ?? null,
      p_peso_bruto: d.peso_bruto ?? null,
      p_peso_tara: d.peso_tara ?? null,
      p_ticket: d.ticket || null,
      p_descuento: d.descuento ?? 0,
      p_flete: d.flete ?? 0,
      p_observacion: d.observacion || null,
      // Los dos papeles de la garita. Con ticket, los pesos y la placa salen
      // de la báscula.
      p_ticket_id: d.ticket_id ?? null,
      p_guia_id: d.guia_id ?? null,
      p_pago_combinado: d.pago_combinado ?? false,
      p_monto_usd_combinado: d.monto_usd_combinado ?? null,
      p_monto_bs_combinado: d.monto_bs_combinado ?? null,
      p_pendiente_por_cobrar: d.pendiente_por_cobrar ?? false,
      p_fecha_pago: d.fecha_pago || null,
    }),
  )
}

export type EstadoDeDespacho = 'PEDIDA' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA'

export interface SolicitudDeDespacho {
  id: number
  numero: string
  estado: EstadoDeDespacho
  cliente_id: number
  cliente: string
  cliente_rif: string
  almacen_id: number
  almacen: string
  moneda: string | null
  vehiculo: string
  vehiculo_descripcion: string | null
  chofer: string
  cedula_chofer: string
  ticket: string | null
  peso_bruto: string | null
  peso_tara: string | null
  flete: string
  observacion: string | null
  pedida_por: string | null
  pedida_en: string
  resuelta_por: string | null
  resuelta_en: string | null
  motivo_cierre: string | null
  nota_id: number | null
  nota_numero: string | null
  pago_combinado: boolean
  monto_usd_combinado: string | null
  monto_bs_combinado: string | null
  pendiente_por_cobrar: boolean
  fecha_pago: string | null
  renglones: Array<{
    articulo_id: number
    articulo: string | null
    descripcion?: string
    cantidad: number
    unidad?: string
    /** Solo llega a quien ve los montos. */
    precio_unitario?: number
    exento_iva?: boolean
    condicion?: CondicionVenta
    descuento_pct?: number | null
    descuento_unitario?: number | null
    motivo_condicion?: string | null
    almacen_id?: number | null
  }>
}

export interface EdicionDeSolicitudDespacho {
  id: number
  cliente_id: number
  almacen_id: number
  renglones: RenglonVenta[]
  vehiculo: string
  chofer: string
  cedula_chofer: string
  vehiculo_descripcion?: string | null
  moneda?: string | null
  peso_bruto?: number | null
  peso_tara?: number | null
  ticket?: string | null
  flete?: number
  observacion?: string | null
  pago_combinado?: boolean
  monto_usd_combinado?: number | null
  monto_bs_combinado?: number | null
  pendiente_por_cobrar?: boolean
  fecha_pago?: string | null
}

/** Edita un despacho pedido antes de aprobarlo. Solo lo ve quien es ADMIN: lo exige la propia función. */
export function useEditarSolicitudDespacho() {
  return useAccionVentas((d: EdicionDeSolicitudDespacho) =>
    rpc<void>('editar_solicitud_despacho', {
      p_id: d.id,
      p_cliente_id: d.cliente_id,
      p_almacen_id: d.almacen_id,
      p_renglones: d.renglones,
      p_vehiculo: d.vehiculo,
      p_chofer: d.chofer,
      p_cedula_chofer: d.cedula_chofer,
      p_vehiculo_descripcion: d.vehiculo_descripcion || null,
      p_moneda: d.moneda ?? null,
      p_peso_bruto: d.peso_bruto ?? null,
      p_peso_tara: d.peso_tara ?? null,
      p_ticket: d.ticket || null,
      p_flete: d.flete ?? 0,
      p_observacion: d.observacion || null,
      p_pago_combinado: d.pago_combinado ?? false,
      p_monto_usd_combinado: d.monto_usd_combinado ?? null,
      p_monto_bs_combinado: d.monto_bs_combinado ?? null,
      p_pendiente_por_cobrar: d.pendiente_por_cobrar ?? false,
      p_fecha_pago: d.fecha_pago || null,
    }),
  )
}

export function useSolicitudesDespacho() {
  return useQuery({
    queryKey: ['ventas', 'solicitudes-despacho'],
    queryFn: async () =>
      desenvolver<SolicitudDeDespacho[]>(
        await supabase
          .from('v_solicitudes_despacho')
          .select('*')
          .order('pedida_en', { ascending: false })
          .limit(200),
      ),
  })
}

/** Si quien mira tiene la casilla de aprobar despachos en la matriz de su rol. */
export function usePuedoAprobarDespachos() {
  return useQuery({
    queryKey: ['mis-acciones', 'aprobar-despachos'],
    queryFn: () => rpc<boolean>('puedo_aprobar_despachos'),
    staleTime: 60_000,
  })
}

export function useAprobarDespacho() {
  return useAccionVentas((id: number) => rpc<number>('aprobar_despacho', { p_id: id }))
}

export function useRechazarDespacho() {
  return useAccionVentas((r: { id: number; motivo: string }) =>
    rpc<void>('rechazar_despacho', { p_id: r.id, p_motivo: r.motivo }),
  )
}

export function useCancelarDespacho() {
  return useAccionVentas((r: { id: number; motivo: string }) =>
    rpc<void>('cancelar_despacho', { p_id: r.id, p_motivo: r.motivo }),
  )
}

export function useAnularNota() {
  return useAccionVentas((n: { id: number; motivo: string }) =>
    rpc<void>('anular_nota_entrega', { p_id: n.id, p_motivo: n.motivo }),
  )
}

/** Apaga el recordatorio de «pendiente por cobrar»: no reversa nada, no hay nada que reversar. */
export function useMarcarNotaCobrada() {
  return useAccionVentas((n: { id: number }) =>
    rpc<void>('marcar_nota_de_entrega_cobrada', { p_id: n.id }),
  )
}

/**
 * Para una nota que ya nació sin la casilla: la deja pendiente por cobrar
 * después. Sin fecha de pago desde el 11/11/2026: las cuentas por cobrar no
 * vencen.
 */
export function useMarcarNotaPendientePorCobrar() {
  return useAccionVentas((n: { id: number }) =>
    rpc<void>('marcar_nota_de_entrega_pendiente_por_cobrar', { p_id: n.id }),
  )
}

/** Edita el papel entero. Solo lo ve quien es ADMIN: lo exige la propia función. */
export interface EdicionDeNota {
  id: number
  motivo: string
  cliente_id: number
  almacen_id: number
  fecha: string
  moneda: string
  vehiculo?: string | null
  chofer?: string | null
  cedula_chofer?: string | null
  peso_bruto?: number | null
  peso_tara?: number | null
  ticket_romana?: string | null
  flete?: number
  descuento?: number
  observacion?: string | null
  /** Ausente: los renglones se dejan como están (la que respalda una salida no los toca aquí). */
  renglones?: RenglonVenta[]
}

export function editarNotaEntregaLote(n: EdicionDeNota): Promise<void> {
  return rpc<void>('editar_nota_entrega', {
    p_id: n.id,
    p_motivo: n.motivo,
    p_cliente_id: n.cliente_id,
    p_almacen_id: n.almacen_id,
    p_fecha: n.fecha,
    p_moneda: n.moneda,
    p_vehiculo: n.vehiculo || null,
    p_chofer: n.chofer || null,
    p_cedula_chofer: n.cedula_chofer || null,
    p_peso_bruto: n.peso_bruto ?? null,
    p_peso_tara: n.peso_tara ?? null,
    p_ticket_romana: n.ticket_romana || null,
    p_flete: n.flete ?? 0,
    p_descuento: n.descuento ?? 0,
    p_observacion: n.observacion || null,
    p_renglones: n.renglones ?? null,
  })
}

export function useEditarNotaEntrega() {
  return useAccionVentas((n: EdicionDeNota) => editarNotaEntregaLote(n))
}

/**
 * El precio de los renglones de una nota que respalda una salida (11/11/2026).
 * Solo el precio: el material y la cantidad son los que descontó la salida, y
 * el inventario no se toca. Solo ADMIN, con motivo.
 */
export function useCambiarPreciosNotaDeSalida() {
  return useAccionVentas((a: { id: number; motivo: string; precios: Array<{ renglon_id: number; precio: number }> }) =>
    rpc<void>('cambiar_precios_nota_de_salida', { p_id: a.id, p_precios: a.precios, p_motivo: a.motivo }),
  )
}

// ---------------------------------------------------------------------------
// El desglose del informe de despachos
// ---------------------------------------------------------------------------

export interface RenglonPorArticulo {
  articulo: string
  unidad: string
  cantidad: number
}

export interface RenglonPorDestino {
  destino: string
  movimientos: number
}

export interface RenglonPorCliente {
  cliente: string
  monto_usd: number
}

export interface DetalleDespachos {
  por_articulo: RenglonPorArticulo[]
  por_destino: RenglonPorDestino[]
  por_cliente: RenglonPorCliente[]
}

/**
 * El desglose del informe de despachos: top 8 por artículo, por destino y
 * por cliente. Los cinco totales ya están en `useResumenPanel` —se calculan
 * en cada visita al Panel—; esto es lo que de verdad cuesta (sus GROUP BY),
 * y por eso se pide aparte, solo al generar el informe en PDF.
 */
export function useResumenDespachosDetalle(activo: boolean) {
  return useQuery({
    queryKey: ['ventas', 'despachos-detalle'],
    queryFn: () => rpc<DetalleDespachos>('resumen_despachos_detalle', {}),
    enabled: activo,
  })
}
