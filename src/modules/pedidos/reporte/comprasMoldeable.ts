/* ============================================================
   La Cantera · Compras · Motor del Reporte Moldeable
   Clonado y adaptado desde MGG (comprasMoldeable.ts)

   Motor de datos PURO y SÍNCRONO para el reporte de compras flexible.
   Une TRES fuentes de compra de La Cantera en una sola fila normalizada:
     · compras_ordenes           → OC/OS con cotización (Orden de pedidos.ts)
     · compras_directas (OC dir.) → ordenes_compra con solicitud.directa = true
     · compras_servicios_directos → servicios directos (SD-*, con unidad_solicitante)

   REGLA DE ORO: aquí NO se lee de Supabase. Las funciones reciben los datos
   YA leídos por `datosReporteCompras.ts`, más el contexto de tasa BCV y mapas.
   ============================================================ */

import type { Orden, ServicioDirecto } from '@/lib/api/pedidos'
import type { Orden as OrdenCompraDirecta } from '@/lib/api/compras'
import { montoAPagar, totalRetenciones } from '@/lib/pagos'
import { etiquetaEstado, quienSolicita } from '@/lib/pedidos'
import { ETIQUETAS as ETIQUETAS_COMPRAS } from '@/pages/compras/etiquetasDeEstado'

/* ───────────── Tipos de configuración ───────────── */

/** Grano del dato que se está reportando. */
export type AmbitoCompras = 'ordenes' | 'items' | 'creditos'

/** De qué fuente salió la compra. */
export type TipoCompra = 'orden' | 'directa' | 'servicio'

/** Clase de estado unificada para las tres fuentes. */
export type ClaseEstadoCompra = 'finalizada' | 'pendiente' | 'excluida'

/** Dimensión principal de agrupación de las filas. */
export type ModoAgrupacionCompras =
  | 'departamento'
  | 'proveedor'
  | 'estado'
  | 'clasificacion'
  | 'tipo'
  | 'categoria'
  | 'producto'
  | 'mes'
  | 'dia'
  | 'detallado'

/* ───────────── Buckets con nombre claro ───────────── */

export const SIN_DEPARTAMENTO = 'Sin departamento asignado'
export const SIN_CATEGORIA_INV = 'Servicios / sin categoría'
export const SIN_CATEGORIA_GASTO = 'Compra directa'

/* ───────────── Contexto (tasa + mapas, ya leídos) ───────────── */

export interface ProveedorRefCompras {
  id: number
  nombre: string
  rif?: string | null
  contacto?: string | null
  telefono?: string | null
  direccion?: string | null
}

export interface ContextoCompras {
  /** Tasa BCV del día (Bs por $). 0 = no disponible → no se convierte. */
  tasaBcv: number
  /** codigo/sku del artículo → etiqueta de categoría de inventario. */
  categoriasPorSku: Map<string, string>
  /** articulo_id → etiqueta de categoría de inventario. */
  categoriasPorArticuloId?: Map<number, string>
  /** proveedor_id → nombre / razón social. */
  nombreProveedor: Map<number, string>
}

/* ───────────── Clasificación de estados ───────────── */

const ORDEN_FINALIZADA = new Set(['finalizada', 'pagada', 'recibida', 'por_recibir'])
const ORDEN_PENDIENTE = new Set(['oc_creada', 'confirmada_metodo', 'oc_aprobada', 'cuenta_abierta', 'oc_emitida'])

/** Clase de estado de una ORDEN (`compras_ordenes`). */
export function clasificarEstadoOrden(estado: string): ClaseEstadoCompra {
  if (ORDEN_FINALIZADA.has(estado)) return 'finalizada'
  if (ORDEN_PENDIENTE.has(estado)) return 'pendiente'
  return 'excluida'
}

/** Clase de estado de un SERVICIO DIRECTO (`compras_servicios_directos`). */
export function clasificarEstadoServicioDirecto(estado: string): ClaseEstadoCompra {
  if (estado === 'finalizada') return 'finalizada'
  if (estado === 'por_pagar' || estado === 'confirmada_pagar') return 'pendiente'
  return 'excluida'
}

const DIRECTA_FINALIZADA = new Set(['FINALIZADA', 'RECIBIDA', 'PAGADA_POR_RECIBIR'])
const DIRECTA_EXCLUIDA = new Set(['CANCELADA', 'PROVEEDOR_DESISTIO', 'BORRADOR'])

/** Clase de estado de una COMPRA DIRECTA (`ordenes_compra` con solicitud.directa). */
export function clasificarEstadoCompraDirecta(estado: string, finalizadaHistorico = false): ClaseEstadoCompra {
  if (finalizadaHistorico) return 'finalizada'
  const up = String(estado || '').toUpperCase()
  if (DIRECTA_EXCLUIDA.has(up)) return 'excluida'
  if (DIRECTA_FINALIZADA.has(up)) return 'finalizada'
  return 'pendiente'
}

/* ───────────── Conversión multimoneda ───────────── */

export function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100
}

/**
 * Convierte un monto nativo a $ y Bs con la tasa BCV. USD/USDT 1:1 con $; Bs por tasa.
 */
export function montoUsdBs(montoOriginal: number, moneda: string, tasaBcv: number): { usd: number; bs: number } {
  const monto = Number(montoOriginal) || 0
  const tasa = Number(tasaBcv) || 0
  const esBs = (moneda || '').trim().toUpperCase() === 'BS'
  if (esBs) {
    return { usd: tasa > 0 ? round2(monto / tasa) : 0, bs: round2(monto) }
  }
  return { usd: round2(monto), bs: tasa > 0 ? round2(monto * tasa) : 0 }
}

/* ───────────── Normalización de texto ───────────── */

export function normalizarDepartamento(valor: string | null | undefined): string {
  const limpio = (valor ?? '').replace(/\s+/g, ' ').trim()
  return limpio || SIN_DEPARTAMENTO
}

export function nombrePersonaSimple(v: string | null | undefined): string | null {
  const raw = (v ?? '').trim()
  if (!raw) return null
  if (raw.includes('@')) return raw.split('@')[0].replace(/[._-]+/g, ' ').trim() || raw
  return raw
}

/* ───────────── Utilidades de fecha ───────────── */

const MESES_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

/** Día (YYYY-MM-DD) de un instante ISO en hora de Venezuela, o YYYY-MM-DD directo. */
export function diaDe(valor: string | null | undefined): string {
  const s = (valor ?? '').trim()
  if (!s) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ''
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

export function mesEtiqueta(fechaIso: string): string {
  const [y, m] = (fechaIso || '').split('-')
  const mesIdx = Number(m) - 1
  if (mesIdx >= 0 && mesIdx < 12 && y) return `${MESES_ES[mesIdx]} ${y}`
  return fechaIso || 'Sin fecha'
}

/* ───────────── Fila normalizada ───────────── */

export interface FilaReporteCompras {
  id: string
  ambito: AmbitoCompras
  tipo_compra: TipoCompra

  fecha: string // YYYY-MM-DD (ancla: creado_en / creada_en)
  codigo: string
  departamento: string
  proveedor: string
  estado: string
  estado_rotulo: string
  clase_estado: ClaseEstadoCompra

  categoria: string
  categoria_gasto: string | null
  nombre_item: string
  cantidad: number | null

  moneda_original: string
  monto_original: number
  monto_usd: number
  monto_bs: number
  pagado_usd: number
  pagado_bs: number
  solicitante_nombre?: string | null
  nota_oc?: string | null
  finalidad_servicio?: string | null
  analista?: string | null
  notas?: string | null
  items_lista?: Array<{
    nombre: string
    cantidad: number
    unidad?: string | null
    precio_unitario?: number | null
    monto_usd?: number | null
  }> | null

  // Campos de grupo
  total_items?: number
  pct_del_total?: number

  // Cuentas a crédito
  es_credito?: boolean
  subtipo_credito?: 'OC' | 'OS' | null
}

export interface CuentaCreditoCompras {
  id: string
  codigo: string
  tipo: 'OC' | 'OS'
  fecha: string
  departamento: string
  proveedor: string
  analista: string | null
  moneda_original: string
  total_usd: number
  total_bs: number
  abonado_usd: number
  abonado_bs: number
  saldo_usd: number
  saldo_bs: number
  notas: string | null
}

/** Distingue una Orden de Servicio (OS/CS/SV) de una Orden de Compra (OC). */
export function esOrdenServicioCompra(
  o: Pick<Orden, 'clase' | 'codigo' | 'oc_codigo'>,
): boolean {
  if (o.clase === 'servicio') return true
  const cod = String(o.oc_codigo || o.codigo || '').trim().toUpperCase()
  return cod.startsWith('CS-') || cod.startsWith('OS-') || cod.startsWith('SV-')
}

/* ───────────── Normalizadores ───────────── */

function proveedorDe(id: number | null | undefined, ctx: ContextoCompras): string {
  const nombre = id != null ? ctx.nombreProveedor.get(id) : null
  return (nombre || '').trim() || '—'
}

/** Calcula el monto neto a pagar de una orden en su moneda. */
export function montoNetoOrden(o: Orden): number {
  const neto = montoAPagar(o)
  if (neto > 0) return neto
  return Math.max(0, round2(Number(o.total) || 0))
}

/** Normaliza las ÓRDENES (`compras_ordenes`) a filas del reporte. */
export function normalizarOrdenes(ordenes: readonly Orden[], ctx: ContextoCompras): FilaReporteCompras[] {
  const filas: FilaReporteCompras[] = []
  for (const o of ordenes) {
    const clase = clasificarEstadoOrden(o.estado)
    if (clase === 'excluida') continue
    const moneda = (o.moneda || 'USD').trim().toUpperCase() === 'BS' ? 'BS' : (o.moneda || 'USD').toUpperCase()
    const monto = montoNetoOrden(o)
    const { usd, bs } = montoUsdBs(monto, moneda, ctx.tasaBcv)
    const pagadoNativo = o.pagada_en
      ? monto
      : o.estado === 'cuenta_abierta'
        ? Math.min(monto, Math.max(0, Number(o.abonado_total) || 0))
        : 0
    const pagado = montoUsdBs(pagadoNativo, moneda, ctx.tasaBcv)
    const esServ = esOrdenServicioCompra(o)
    const esCred = o.estado === 'cuenta_abierta'
    const sol = quienSolicita(o) ?? o.creado_por_nombre ?? null
    const analista =
      nombrePersonaSimple(o.oc_creada_por_nombre || o.aprobada_por_nombre || o.creado_por_nombre) ??
      sol

    filas.push({
      id: `oc-${o.id}`,
      ambito: 'ordenes',
      tipo_compra: esServ ? 'servicio' : 'orden',
      fecha: diaDe(o.creado_en),
      codigo: (o.oc_codigo || o.codigo || '—').trim() || '—',
      departamento: normalizarDepartamento(o.unidad_solicitante),
      proveedor: proveedorDe(o.proveedor_id, ctx),
      estado: o.estado,
      estado_rotulo: etiquetaEstado(o.estado),
      clase_estado: clase,
      categoria: '',
      categoria_gasto: null,
      nombre_item: '',
      cantidad: null,
      moneda_original: moneda,
      monto_original: round2(monto),
      monto_usd: usd,
      monto_bs: bs,
      pagado_usd: pagado.usd,
      pagado_bs: pagado.bs,
      es_credito: esCred,
      subtipo_credito: esCred ? (esServ ? 'OS' : 'OC') : null,
      solicitante_nombre: sol,
      nota_oc: o.notas?.trim() || null,
      finalidad_servicio: esServ ? o.finalidad?.trim() || null : null,
      analista,
      notas: (o.notas || o.motivo || o.finalidad || '').trim() || null,
      items_lista: (Array.isArray(o.items) ? o.items : []).map((it) => {
        const cant = Number(it.cantidad) || 0
        const pUnit = (Number(it.precio_usd) > 0 ? Number(it.precio_usd) : Number(it.precio)) || 0
        const itMonto = montoUsdBs(cant * pUnit, moneda, ctx.tasaBcv)
        return {
          nombre: (it.nombre || '').trim() || '—',
          cantidad: cant,
          unidad: (it.unidad || '').trim() || 'u.',
          precio_unitario: pUnit,
          monto_usd: itMonto.usd,
        }
      }),
    })
  }
  return filas
}

/** Normaliza las ÓRDENES al ámbito ÍTEMS (una fila por ítem de orden no excluida). */
export function normalizarItemsOrdenes(ordenes: readonly Orden[], ctx: ContextoCompras): FilaReporteCompras[] {
  const filas: FilaReporteCompras[] = []
  for (const o of ordenes) {
    const clase = clasificarEstadoOrden(o.estado)
    if (clase === 'excluida') continue
    const moneda = (o.moneda || 'USD').trim().toUpperCase() === 'BS' ? 'BS' : (o.moneda || 'USD').toUpperCase()
    const codigo = (o.oc_codigo || o.codigo || '—').trim() || '—'
    const depto = normalizarDepartamento(o.unidad_solicitante)
    const prov = proveedorDe(o.proveedor_id, ctx)
    const rotulo = etiquetaEstado(o.estado)
    const items = Array.isArray(o.items) ? o.items : []
    const totalOrden = montoNetoOrden(o)
    const sumaPrecioNativo = items.reduce(
      (acc, it) => acc + (Number(it.cantidad) || 0) * (Number(it.precio) || 0),
      0,
    )
    const precioDirectoUsd =
      moneda !== 'BS' &&
      totalOrden > 0 &&
      (Math.abs(sumaPrecioNativo - totalOrden) <= Math.max(2, totalOrden * 0.1) ||
        (sumaPrecioNativo <= totalOrden * 1.5 && (ctx.tasaBcv <= 1 || sumaPrecioNativo < totalOrden * (ctx.tasaBcv * 0.1))))

    const esServ = esOrdenServicioCompra(o)
    const analista = nombrePersonaSimple(o.oc_creada_por_nombre || o.aprobada_por_nombre || o.creado_por_nombre)

    items.forEach((it, idx) => {
      if (it.comprar === false) return
      const cantidad = Number(it.cantidad) || 0
      let montoNativo: number
      if (moneda === 'BS') {
        montoNativo = cantidad * (Number(it.precio) || 0)
      } else {
        let precioUsd: number
        if (Number(it.precio_usd) > 0) {
          precioUsd = Number(it.precio_usd)
        } else if (precioDirectoUsd) {
          precioUsd = Number(it.precio) || 0
        } else {
          precioUsd = ctx.tasaBcv > 0 ? (Number(it.precio) || 0) / ctx.tasaBcv : Number(it.precio) || 0
        }
        montoNativo = cantidad * precioUsd
      }
      const monto = round2(montoNativo)
      const { usd, bs } = montoUsdBs(monto, moneda, ctx.tasaBcv)
      const categoria =
        (it.articulo_id ? ctx.categoriasPorArticuloId?.get(it.articulo_id) : undefined) ||
        ctx.categoriasPorSku.get(it.sku) ||
        it.servicio_categoria?.trim() ||
        SIN_CATEGORIA_INV
      filas.push({
        id: `oci-${o.id}-${idx}`,
        ambito: 'items',
        tipo_compra: esServ ? 'servicio' : 'orden',
        fecha: diaDe(o.creado_en),
        codigo,
        departamento: depto,
        proveedor: prov,
        estado: o.estado,
        estado_rotulo: rotulo,
        clase_estado: clase,
        categoria,
        categoria_gasto: null,
        nombre_item: (it.articulo_nombre || it.nombre || '').trim() || '—',
        cantidad,
        moneda_original: moneda,
        monto_original: monto,
        monto_usd: usd,
        monto_bs: bs,
        pagado_usd: 0,
        pagado_bs: 0,
        analista,
        notas: (o.notas || o.motivo || o.finalidad || '').trim() || null,
        items_lista: [
          {
            nombre: (it.articulo_nombre || it.nombre || '').trim() || '—',
            cantidad,
            unidad: (it.unidad || '').trim() || 'u.',
            precio_unitario: Number(it.precio_usd) > 0 ? Number(it.precio_usd) : Number(it.precio) || 0,
            monto_usd: usd,
          },
        ],
      })
    })
  }
  return filas
}

/** Normaliza las COMPRAS DIRECTAS (`/app/compras/directa` → `ordenes_compra`). */
export function normalizarDirectas(directas: readonly OrdenCompraDirecta[], ctx: ContextoCompras): FilaReporteCompras[] {
  const filas: FilaReporteCompras[] = []
  for (const c of directas) {
    const clase = clasificarEstadoCompraDirecta(c.estado, Boolean(c.solicitud?.historico_en))
    if (clase === 'excluida') continue
    const monedaRaw = (c.moneda || 'USD').trim().toUpperCase()
    const totalUsdVal = Number(c.total_usd) || 0
    const totalNatVal = Number(c.total) || 0
    const moneda = monedaRaw === 'BS' && totalUsdVal <= 0 ? 'BS' : 'USD'
    const montoBase = totalUsdVal > 0 ? totalUsdVal : totalNatVal
    const { usd, bs } = montoUsdBs(montoBase, moneda, ctx.tasaBcv)
    const bsFinal = Number(c.total_bs) > 0 ? round2(Number(c.total_bs)) : bs
    const estaPagada = Boolean(c.fecha_pago) || clase === 'finalizada'
    const destino = (c.solicitud?.destino || '').trim() || SIN_CATEGORIA_GASTO
    const rotulo = ETIQUETAS_COMPRAS[c.estado]?.texto || c.estado
    const renglones = Array.isArray(c.renglones) ? c.renglones : []

    filas.push({
      id: `cd-${c.id}`,
      ambito: 'ordenes',
      tipo_compra: 'directa',
      fecha: diaDe(c.creada_en),
      codigo: (c.numero || `CD-${c.id}`).trim(),
      departamento: SIN_DEPARTAMENTO,
      proveedor: c.proveedor?.nombre?.trim() || '—',
      estado: c.estado,
      estado_rotulo: rotulo,
      clase_estado: clase,
      categoria: '',
      categoria_gasto: destino,
      nombre_item: '',
      cantidad: null,
      moneda_original: moneda,
      monto_original: round2(montoBase),
      monto_usd: usd,
      monto_bs: bsFinal,
      pagado_usd: estaPagada ? usd : 0,
      pagado_bs: estaPagada ? bsFinal : 0,
      solicitante_nombre: destino !== SIN_CATEGORIA_GASTO ? destino : null,
      analista: null,
      notas: (c.solicitud?.titulo || '').trim() || null,
      items_lista: renglones.map((r) => ({
        nombre: (r.descripcion || '—').trim(),
        cantidad: Number(r.cantidad) || 1,
        unidad: r.unidad || 'u.',
        precio_unitario: Number(r.precio_unitario) || null,
        monto_usd: Number(r.subtotal) || null,
      })),
    })
  }
  return filas
}

const ETIQUETA_SERVICIO_DIRECTO: Record<string, string> = {
  en_proceso: 'En proceso',
  por_pagar: 'Por indicar método de pago',
  confirmada_pagar: 'Por pagar',
  finalizada: 'Pagado / finalizado',
}

/** Normaliza los SERVICIOS DIRECTOS (`compras_servicios_directos`). */
export function normalizarServicios(servicios: readonly ServicioDirecto[], ctx: ContextoCompras): FilaReporteCompras[] {
  const filas: FilaReporteCompras[] = []
  for (const s of servicios) {
    const clase = clasificarEstadoServicioDirecto(s.estado)
    if (clase === 'excluida') continue
    const moneda = (s.moneda || 'USD').trim().toUpperCase() === 'BS' ? 'BS' : (s.moneda || 'USD').toUpperCase()
    const gastoBruto = Number(s.gasto) || 0
    const desc = Math.max(0, Number(s.descuento_pago) || 0)
    const ret = totalRetenciones(s.retenciones)
    const monto = round2(Math.max(0, gastoBruto - desc - ret))
    const { usd, bs } = montoUsdBs(monto, moneda, ctx.tasaBcv)
    const pagadoNativo = s.pagada_en || s.estado === 'finalizada' ? monto : 0
    const pagado = montoUsdBs(pagadoNativo, moneda, ctx.tasaBcv)

    filas.push({
      id: `sd-${s.id}`,
      ambito: 'ordenes',
      tipo_compra: 'servicio',
      fecha: diaDe(s.creado_en),
      codigo: (s.codigo || `SD-${s.id}`).trim(),
      departamento: normalizarDepartamento(s.unidad_solicitante),
      proveedor: (s.proveedor_nombre || '').trim() || proveedorDe(s.proveedor_id, ctx),
      estado: s.estado,
      estado_rotulo: ETIQUETA_SERVICIO_DIRECTO[s.estado] ?? s.estado,
      clase_estado: clase,
      categoria: '',
      categoria_gasto: null,
      nombre_item: '',
      cantidad: null,
      moneda_original: moneda,
      monto_original: monto,
      monto_usd: usd,
      monto_bs: bs,
      pagado_usd: pagado.usd,
      pagado_bs: pagado.bs,
      solicitante_nombre: s.solicitante_nombre?.trim() || s.creado_por_nombre?.trim() || null,
      nota_oc: s.nota?.trim() || null,
      finalidad_servicio: s.descripcion?.trim() || null,
      es_credito: false,
      subtipo_credito: null,
      analista: nombrePersonaSimple(s.montado_por_nombre || s.creado_por_nombre || s.solicitante_nombre),
      notas: (s.nota || s.descripcion || '').trim() || null,
      items_lista: Array.isArray(s.items) && s.items.length > 0
        ? s.items.map((it) => ({
            nombre: (it.descripcion || 'Servicio directo').trim(),
            cantidad: Number(it.cantidad) || 1,
            unidad: 'srv.',
            precio_unitario: it.gasto ? Number(it.gasto) / (Number(it.cantidad) || 1) : null,
            monto_usd: it.gasto != null ? montoUsdBs(Number(it.gasto), moneda, ctx.tasaBcv).usd : usd,
          }))
        : [
            {
              nombre: (s.descripcion || 'Servicio directo').trim(),
              cantidad: Number(s.cantidad) || 1,
              unidad: 'srv.',
              precio_unitario: monto,
              monto_usd: usd,
            },
          ],
    })
  }
  return filas
}

/**
 * Extrae las CUENTAS A CRÉDITO vigentes de OC y OS (`estado = 'cuenta_abierta'`).
 */
export function normalizarCreditosCompras(ordenes: readonly Orden[], ctx: ContextoCompras): CuentaCreditoCompras[] {
  const out: CuentaCreditoCompras[] = []

  for (const o of ordenes) {
    if (o.estado !== 'cuenta_abierta') continue
    const esServ = esOrdenServicioCompra(o)
    const tipo: 'OC' | 'OS' = esServ ? 'OS' : 'OC'
    const codigo = (o.oc_codigo || o.codigo || '—').trim() || '—'
    const depto = normalizarDepartamento(o.unidad_solicitante)
    const prov = proveedorDe(o.proveedor_id, ctx)
    const analista = nombrePersonaSimple(o.oc_creada_por_nombre || o.creado_por_nombre || o.solicitante_nombre)
    const notas = (o.notas || o.motivo || o.finalidad || '').trim() || null
    const moneda = (o.moneda || 'USD').trim().toUpperCase() === 'BS' ? 'BS' : (o.moneda || 'USD').toUpperCase()
    const totalNat = montoNetoOrden(o)
    const abonadoNat = Math.max(0, Number(o.abonado_total) || 0)
    const saldoNat = Math.max(0, round2(totalNat - abonadoNat))
    if (saldoNat <= 0.01) continue
    const tot = montoUsdBs(totalNat, moneda, ctx.tasaBcv)
    const abo = montoUsdBs(abonadoNat, moneda, ctx.tasaBcv)
    const sal = montoUsdBs(saldoNat, moneda, ctx.tasaBcv)

    out.push({
      id: `cred-oc-${o.id}`,
      codigo,
      tipo,
      fecha: diaDe(o.creado_en),
      departamento: depto,
      proveedor: prov,
      analista,
      moneda_original: moneda,
      total_usd: tot.usd,
      total_bs: tot.bs,
      abonado_usd: abo.usd,
      abonado_bs: abo.bs,
      saldo_usd: sal.usd,
      saldo_bs: sal.bs,
      notas,
    })
  }

  return out.sort((a, b) => b.saldo_usd - a.saldo_usd || (b.fecha || '').localeCompare(a.fecha || ''))
}

/** Convierte las cuentas a crédito (OC y OS) a filas del reporte cuando el ámbito es `creditos`. */
export function normalizarFilasSoloCreditos(creditos: readonly CuentaCreditoCompras[]): FilaReporteCompras[] {
  return creditos.map((c) => ({
    id: c.id,
    ambito: 'creditos',
    tipo_compra: c.tipo === 'OS' ? 'servicio' : 'orden',
    fecha: c.fecha,
    codigo: c.codigo,
    departamento: c.departamento,
    proveedor: c.proveedor,
    estado: 'cuenta_abierta',
    estado_rotulo: (c.abonado_usd || 0) > 0.009 ? `Crédito ${c.tipo} · con abonos` : `Crédito ${c.tipo}`,
    clase_estado: 'pendiente',
    categoria: '',
    categoria_gasto: null,
    nombre_item: '',
    cantidad: null,
    moneda_original: c.moneda_original,
    monto_original: c.saldo_usd,
    monto_usd: c.saldo_usd,
    monto_bs: c.saldo_bs,
    pagado_usd: c.abonado_usd,
    pagado_bs: c.abonado_bs,
    es_credito: true,
    subtipo_credito: c.tipo,
    analista: c.analista,
    notas: c.notas,
  }))
}

/* ───────────── Filtros ───────────── */

export interface FiltrosCompras {
  departamentosSel?: string[]
  categoriasSel?: string[]
  proveedoresSel?: string[]
  estadosSel?: ClaseEstadoCompra[]
  tiposSel?: TipoCompra[]
}

export function filtrarFilasCompras(filas: readonly FilaReporteCompras[], f: FiltrosCompras): FilaReporteCompras[] {
  const { departamentosSel, categoriasSel, proveedoresSel, estadosSel, tiposSel } = f
  return filas.filter((row) => {
    if (departamentosSel && departamentosSel.length > 0 && !departamentosSel.includes(row.departamento)) return false
    if (categoriasSel && categoriasSel.length > 0 && !categoriasSel.includes(row.categoria)) return false
    if (proveedoresSel && proveedoresSel.length > 0 && !proveedoresSel.includes(row.proveedor)) return false
    if (estadosSel && estadosSel.length > 0 && !estadosSel.includes(row.clase_estado)) return false
    if (tiposSel && tiposSel.length > 0 && !tiposSel.includes(row.tipo_compra)) return false
    return true
  })
}

export function filtrarCreditosCompras(
  creditos: readonly CuentaCreditoCompras[],
  f: Pick<FiltrosCompras, 'departamentosSel' | 'proveedoresSel' | 'tiposSel'>,
): CuentaCreditoCompras[] {
  const { departamentosSel, proveedoresSel, tiposSel } = f
  return creditos.filter((c) => {
    if (departamentosSel && departamentosSel.length > 0 && !departamentosSel.includes(c.departamento)) return false
    if (proveedoresSel && proveedoresSel.length > 0 && !proveedoresSel.includes(c.proveedor)) return false
    if (tiposSel && tiposSel.length > 0) {
      const equivale: TipoCompra = c.tipo === 'OS' ? 'servicio' : 'orden'
      if (!tiposSel.includes(equivale)) return false
    }
    return true
  })
}

/* ───────────── Resumen / KPIs ───────────── */

export interface CotizacionCompras {
  departamento: string
}

export interface RankDepto {
  departamento: string
  usd: number
  bs: number
  pct: number
}

export interface BloqueCategoriaGasto {
  categoria: string
  usd: number
  bs: number
}

export interface TopCompras {
  nombre: string
  usd: number
  cantidad?: number
}

export interface ResumenReporteCompras {
  totalCompras: number
  totalUsd: number
  totalBs: number
  finalizadasCount: number
  finalizadasUsd: number
  finalizadasBs: number
  pendientesCount: number
  pendientesUsd: number
  pendientesBs: number
  pagadoUsd: number
  pagadoBs: number
  rankingDeptoGasto: RankDepto[]
  comprasDirectasPorCategoriaGasto: BloqueCategoriaGasto[]
  totalDirectasUsd: number
  totalDirectasBs: number
  rankingDeptoCotizaciones: { departamento: string; cotizaciones: number }[]
  topCategorias: TopCompras[]
  topItems: TopCompras[]
  deptoQueMasGasto: string | null
  tasaBcv: number
  cuentasCredito: CuentaCreditoCompras[]
  creditosCount: number
  creditosOcCount: number
  creditosOsCount: number
  creditosTotalUsd: number
  creditosTotalBs: number
  creditosAbonadoUsd: number
  creditosAbonadoBs: number
  creditosSaldoUsd: number
  creditosSaldoBs: number
}

function topPor(
  filas: readonly FilaReporteCompras[],
  clave: (f: FilaReporteCompras) => string,
  conCantidad: boolean,
  n = 5,
): TopCompras[] {
  const usd = new Map<string, number>()
  const cant = new Map<string, number>()
  for (const f of filas) {
    const k = clave(f)
    usd.set(k, (usd.get(k) || 0) + (f.monto_usd || 0))
    if (conCantidad) cant.set(k, (cant.get(k) || 0) + (f.cantidad || 0))
  }
  return Array.from(usd.entries())
    .map(([nombre, v]) =>
      conCantidad
        ? { nombre, usd: round2(v), cantidad: round2(cant.get(nombre) || 0) }
        : { nombre, usd: round2(v) },
    )
    .sort((a, b) => b.usd - a.usd)
    .slice(0, n)
}

function creditosDesdeFilas(filasOrdenes: readonly FilaReporteCompras[]): CuentaCreditoCompras[] {
  const list: CuentaCreditoCompras[] = []
  for (const f of filasOrdenes) {
    if (f.tipo_compra === 'directa') continue
    const codUp = String(f.codigo || '').trim().toUpperCase()
    if (f.id.startsWith('sd-') || codUp.startsWith('SD-') || codUp.startsWith('CD-')) continue
    const esCred = Boolean(f.es_credito || f.estado === 'cuenta_abierta')
    if (!esCred) continue
    const saldoUsd = Math.max(0, round2((f.monto_usd || 0) - (f.pagado_usd || 0)))
    const saldoBs = Math.max(0, round2((f.monto_bs || 0) - (f.pagado_bs || 0)))
    if (saldoUsd <= 0.01 && saldoBs <= 0.01) continue
    const esOs =
      f.subtipo_credito === 'OS' ||
      f.tipo_compra === 'servicio' ||
      codUp.startsWith('CS-') ||
      codUp.startsWith('OS-') ||
      codUp.startsWith('SV-')
    list.push({
      id: `cred-${f.id}`,
      codigo: f.codigo || '—',
      tipo: esOs ? 'OS' : 'OC',
      fecha: f.fecha || '',
      departamento: f.departamento,
      proveedor: f.proveedor,
      analista: f.analista ?? null,
      moneda_original: f.moneda_original || 'USD',
      total_usd: round2(f.monto_usd || 0),
      total_bs: round2(f.monto_bs || 0),
      abonado_usd: round2(f.pagado_usd || 0),
      abonado_bs: round2(f.pagado_bs || 0),
      saldo_usd: saldoUsd,
      saldo_bs: saldoBs,
      notas: f.notas ?? null,
    })
  }
  return list.sort((a, b) => b.saldo_usd - a.saldo_usd || (b.fecha || '').localeCompare(a.fecha || ''))
}

export function resumenCompras(
  filasOrdenes: readonly FilaReporteCompras[],
  filasItems: readonly FilaReporteCompras[],
  cotizaciones: readonly CotizacionCompras[],
  tasaBcv: number,
  creditosCompras?: readonly CuentaCreditoCompras[],
): ResumenReporteCompras {
  let totalUsd = 0
  let totalBs = 0
  let finCount = 0
  let finUsd = 0
  let finBs = 0
  let penCount = 0
  let penUsd = 0
  let penBs = 0
  let pagUsd = 0
  let pagBs = 0
  let dirUsd = 0
  let dirBs = 0

  const gastoDepto = new Map<string, { usd: number; bs: number }>()
  const dirPorCat = new Map<string, { usd: number; bs: number }>()

  for (const f of filasOrdenes) {
    totalUsd += f.monto_usd
    totalBs += f.monto_bs
    if (f.clase_estado === 'finalizada') {
      finCount += 1
      finUsd += f.monto_usd
      finBs += f.monto_bs
    } else if (f.clase_estado === 'pendiente') {
      penCount += 1
      penUsd += f.monto_usd
      penBs += f.monto_bs
    }
    pagUsd += f.pagado_usd
    pagBs += f.pagado_bs

    if (f.tipo_compra === 'directa') {
      dirUsd += f.monto_usd
      dirBs += f.monto_bs
      const cat = f.categoria_gasto || SIN_CATEGORIA_GASTO
      const g = dirPorCat.get(cat) || { usd: 0, bs: 0 }
      g.usd += f.monto_usd
      g.bs += f.monto_bs
      dirPorCat.set(cat, g)
    } else {
      const g = gastoDepto.get(f.departamento) || { usd: 0, bs: 0 }
      g.usd += f.monto_usd
      g.bs += f.monto_bs
      gastoDepto.set(f.departamento, g)
    }
  }

  const baseRanking = Array.from(gastoDepto.values()).reduce((a, g) => a + Math.abs(g.usd), 0)
  const rankingDeptoGasto: RankDepto[] = Array.from(gastoDepto.entries())
    .map(([departamento, g]) => ({
      departamento,
      usd: round2(g.usd),
      bs: round2(g.bs),
      pct: baseRanking > 0 ? Math.round((g.usd / baseRanking) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.usd - a.usd)

  const comprasDirectasPorCategoriaGasto: BloqueCategoriaGasto[] = Array.from(dirPorCat.entries())
    .map(([categoria, g]) => ({ categoria, usd: round2(g.usd), bs: round2(g.bs) }))
    .sort((a, b) => b.usd - a.usd)

  const cotDepto = new Map<string, number>()
  for (const c of cotizaciones) cotDepto.set(c.departamento, (cotDepto.get(c.departamento) || 0) + 1)
  const rankingDeptoCotizaciones = Array.from(cotDepto.entries())
    .map(([departamento, n]) => ({ departamento, cotizaciones: n }))
    .sort((a, b) => b.cotizaciones - a.cotizaciones)

  const cuentasCredito = [...(creditosCompras ?? creditosDesdeFilas(filasOrdenes))]
  let creditosOcCount = 0
  let creditosOsCount = 0
  let creditosTotalUsd = 0
  let creditosTotalBs = 0
  let creditosAbonadoUsd = 0
  let creditosAbonadoBs = 0
  let creditosSaldoUsd = 0
  let creditosSaldoBs = 0
  for (const c of cuentasCredito) {
    if (c.tipo === 'OS') creditosOsCount += 1
    else creditosOcCount += 1
    creditosTotalUsd += c.total_usd
    creditosTotalBs += c.total_bs
    creditosAbonadoUsd += c.abonado_usd
    creditosAbonadoBs += c.abonado_bs
    creditosSaldoUsd += c.saldo_usd
    creditosSaldoBs += c.saldo_bs
  }

  return {
    totalCompras: filasOrdenes.length,
    totalUsd: round2(totalUsd),
    totalBs: round2(totalBs),
    finalizadasCount: finCount,
    finalizadasUsd: round2(finUsd),
    finalizadasBs: round2(finBs),
    pendientesCount: penCount,
    pendientesUsd: round2(penUsd),
    pendientesBs: round2(penBs),
    pagadoUsd: round2(pagUsd),
    pagadoBs: round2(pagBs),
    rankingDeptoGasto,
    comprasDirectasPorCategoriaGasto,
    totalDirectasUsd: round2(dirUsd),
    totalDirectasBs: round2(dirBs),
    rankingDeptoCotizaciones,
    topCategorias: topPor(filasItems, (f) => f.categoria, false),
    topItems: topPor(filasItems, (f) => f.nombre_item, true),
    deptoQueMasGasto: rankingDeptoGasto[0]?.departamento ?? null,
    tasaBcv,
    cuentasCredito,
    creditosCount: cuentasCredito.length,
    creditosOcCount,
    creditosOsCount,
    creditosTotalUsd: round2(creditosTotalUsd),
    creditosTotalBs: round2(creditosTotalBs),
    creditosAbonadoUsd: round2(creditosAbonadoUsd),
    creditosAbonadoBs: round2(creditosAbonadoBs),
    creditosSaldoUsd: round2(creditosSaldoUsd),
    creditosSaldoBs: round2(creditosSaldoBs),
  }
}

/* ───────────── Catálogo de columnas ───────────── */

export interface CampoColumnaCompras {
  clave: string
  etiqueta: string
  descripcion?: string
  anchoPdf: number
  anchoExcel: number
  alineacion: 'left' | 'right' | 'center'
  formato?: 'texto' | 'numero' | 'moneda' | 'porcentaje'
  ambito?: AmbitoCompras | 'ambos'
}

export const CAMPOS_REPORTE_COMPRAS: CampoColumnaCompras[] = [
  { clave: 'fecha', etiqueta: 'Fecha', anchoPdf: 14, anchoExcel: 13, alineacion: 'center', formato: 'texto', descripcion: 'Fecha de la compra', ambito: 'ambos' },
  { clave: 'codigo', etiqueta: 'Código', anchoPdf: 16, anchoExcel: 16, alineacion: 'left', formato: 'texto', descripcion: 'Correlativo (OC/CS/SD)', ambito: 'ambos' },
  { clave: 'departamento', etiqueta: 'Departamento', anchoPdf: 22, anchoExcel: 22, alineacion: 'left', formato: 'texto', descripcion: 'Unidad solicitante', ambito: 'ambos' },
  { clave: 'proveedor', etiqueta: 'Proveedor', anchoPdf: 26, anchoExcel: 26, alineacion: 'left', formato: 'texto', descripcion: 'Razón social del proveedor', ambito: 'ambos' },
  { clave: 'analista', etiqueta: 'Analista', anchoPdf: 22, anchoExcel: 22, alineacion: 'left', formato: 'texto', descripcion: 'Responsable de compras', ambito: 'ambos' },
  { clave: 'estado_rotulo', etiqueta: 'Estado', anchoPdf: 16, anchoExcel: 16, alineacion: 'center', formato: 'texto', descripcion: 'Estado de la compra', ambito: 'ambos' },
  { clave: 'tipo_compra', etiqueta: 'Tipo', anchoPdf: 14, anchoExcel: 14, alineacion: 'center', formato: 'texto', descripcion: 'Orden, directa o servicio', ambito: 'ambos' },
  { clave: 'categoria', etiqueta: 'Categoría', anchoPdf: 22, anchoExcel: 22, alineacion: 'left', formato: 'texto', descripcion: 'Categoría de inventario', ambito: 'items' },
  { clave: 'nombre_item', etiqueta: 'Ítem', anchoPdf: 28, anchoExcel: 30, alineacion: 'left', formato: 'texto', descripcion: 'Nombre del ítem', ambito: 'items' },
  { clave: 'cantidad', etiqueta: 'Cantidad', anchoPdf: 13, anchoExcel: 13, alineacion: 'right', formato: 'numero', descripcion: 'Cantidad comprada', ambito: 'items' },
  { clave: 'monto_usd', etiqueta: 'Monto ($)', anchoPdf: 16, anchoExcel: 16, alineacion: 'right', formato: 'moneda', descripcion: 'Monto en dólares', ambito: 'ambos' },
  { clave: 'monto_bs', etiqueta: 'Monto (Bs)', anchoPdf: 18, anchoExcel: 18, alineacion: 'right', formato: 'moneda', descripcion: 'Monto en bolívares', ambito: 'ambos' },
  { clave: 'pagado_usd', etiqueta: 'Pagado ($)', anchoPdf: 16, anchoExcel: 16, alineacion: 'right', formato: 'moneda', descripcion: 'Monto pagado o abonado en dólares', ambito: 'ambos' },
  { clave: 'pct_total', etiqueta: '% del Total', anchoPdf: 13, anchoExcel: 12, alineacion: 'right', formato: 'porcentaje', descripcion: 'Peso sobre el total', ambito: 'ambos' },
]

export const CAMPOS_POR_DEFECTO_POR_MODO: Record<ModoAgrupacionCompras, string[]> = {
  departamento: ['departamento', 'monto_usd', 'monto_bs', 'pct_total'],
  proveedor: ['proveedor', 'monto_usd', 'monto_bs', 'pct_total'],
  estado: ['estado_rotulo', 'monto_usd', 'monto_bs', 'pct_total'],
  clasificacion: ['categoria', 'monto_usd', 'monto_bs', 'pct_total'],
  tipo: ['tipo_compra', 'monto_usd', 'monto_bs', 'pct_total'],
  categoria: ['categoria', 'cantidad', 'monto_usd', 'pct_total'],
  producto: ['nombre_item', 'cantidad', 'monto_usd', 'pct_total'],
  mes: ['fecha', 'monto_usd', 'monto_bs', 'pct_total'],
  dia: ['fecha', 'monto_usd', 'monto_bs'],
  detallado: ['fecha', 'codigo', 'departamento', 'proveedor', 'estado_rotulo', 'monto_usd', 'monto_bs'],
}

export const CAMPOS_DETALLE_POR_AMBITO: Record<AmbitoCompras, string[]> = {
  ordenes: ['fecha', 'codigo', 'departamento', 'proveedor', 'estado_rotulo', 'tipo_compra', 'monto_usd', 'monto_bs', 'pagado_usd'],
  items: ['fecha', 'codigo', 'departamento', 'categoria', 'nombre_item', 'cantidad', 'monto_usd', 'monto_bs'],
  creditos: ['fecha', 'codigo', 'departamento', 'proveedor', 'estado_rotulo', 'tipo_compra', 'monto_usd', 'monto_bs', 'pagado_usd'],
}

/* ───────────── Agrupación y procesamiento ───────────── */

export type OrdenReporteCompras = 'monto' | 'cantidad' | 'nombre' | 'fecha'

export const ETIQUETA_TIPO_COMPRA: Record<TipoCompra, string> = {
  orden: 'Orden de compra',
  directa: 'Compra directa',
  servicio: 'Servicio',
}

function claveGrupoCompras(f: FilaReporteCompras, modo: ModoAgrupacionCompras): { clave: string; etiqueta: string } {
  switch (modo) {
    case 'departamento': return { clave: f.departamento, etiqueta: f.departamento }
    case 'proveedor': return { clave: f.proveedor, etiqueta: f.proveedor }
    case 'estado': return { clave: f.estado, etiqueta: f.estado_rotulo }
    case 'tipo': return { clave: f.tipo_compra, etiqueta: ETIQUETA_TIPO_COMPRA[f.tipo_compra] }
    case 'clasificacion':
    case 'categoria': return { clave: f.categoria || SIN_CATEGORIA_INV, etiqueta: f.categoria || SIN_CATEGORIA_INV }
    case 'producto': return { clave: f.nombre_item || '—', etiqueta: f.nombre_item || '—' }
    case 'dia': return { clave: f.fecha || 'Sin fecha', etiqueta: f.fecha || 'Sin fecha' }
    case 'mes': return { clave: (f.fecha || '').slice(0, 7) || 'Sin fecha', etiqueta: mesEtiqueta(f.fecha) }
    default: return { clave: f.id, etiqueta: f.nombre_item || f.codigo }
  }
}

function ordenarFilasCompras(filas: FilaReporteCompras[], ordenarPor: OrdenReporteCompras): void {
  switch (ordenarPor) {
    case 'cantidad': filas.sort((a, b) => Math.abs(b.cantidad ?? 0) - Math.abs(a.cantidad ?? 0)); break
    case 'nombre': filas.sort((a, b) => (a.nombre_item || a.departamento).localeCompare(b.nombre_item || b.departamento, 'es')); break
    case 'fecha': filas.sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')); break
    default: filas.sort((a, b) => Math.abs(b.monto_usd) - Math.abs(a.monto_usd))
  }
}

export function procesarFilasCompras(
  filasDetalle: readonly FilaReporteCompras[],
  agrupacion: ModoAgrupacionCompras,
  opts: { ordenarPor?: OrdenReporteCompras; ambito?: AmbitoCompras } = {},
): { filas: FilaReporteCompras[] } {
  const ambito = opts.ambito ?? filasDetalle[0]?.ambito ?? 'ordenes'
  const ordenarPor = opts.ordenarPor ?? 'monto'
  const totalUsd = filasDetalle.reduce((a, f) => a + Math.abs(f.monto_usd), 0)
  const pctDe = (usd: number): number => (totalUsd > 0 ? Math.round((Math.abs(usd) / totalUsd) * 1000) / 10 : 0)

  if (agrupacion === 'detallado') {
    const filas = filasDetalle.map((f) => ({ ...f, total_items: 1, pct_del_total: pctDe(f.monto_usd) }))
    ordenarFilasCompras(filas, ordenarPor)
    return { filas }
  }

  interface Acc {
    clave: string
    etiqueta: string
    departamento: string
    proveedor: string
    categoria: string
    nombre_item: string
    estado: string
    estado_rotulo: string
    tipo_compra: TipoCompra
    fecha: string
    usd: number
    bs: number
    pagadoUsd: number
    pagadoBs: number
    cantidad: number
    items: number
    tieneCantidad: boolean
  }
  const mapa = new Map<string, Acc>()
  for (const f of filasDetalle) {
    const { clave, etiqueta } = claveGrupoCompras(f, agrupacion)
    let g = mapa.get(clave)
    if (!g) {
      g = {
        clave,
        etiqueta,
        departamento: f.departamento,
        proveedor: f.proveedor,
        categoria: f.categoria,
        nombre_item: f.nombre_item,
        estado: f.estado,
        estado_rotulo: f.estado_rotulo,
        tipo_compra: f.tipo_compra,
        fecha: f.fecha,
        usd: 0,
        bs: 0,
        pagadoUsd: 0,
        pagadoBs: 0,
        cantidad: 0,
        items: 0,
        tieneCantidad: false,
      }
      mapa.set(clave, g)
    }
    g.usd += f.monto_usd
    g.bs += f.monto_bs
    g.pagadoUsd += f.pagado_usd
    g.pagadoBs += f.pagado_bs
    if (f.cantidad != null) {
      g.cantidad += f.cantidad
      g.tieneCantidad = true
    }
    g.items += 1
  }

  const filas: FilaReporteCompras[] = Array.from(mapa.values()).map((g) => ({
    id: g.clave || g.etiqueta,
    ambito,
    tipo_compra: g.tipo_compra,
    fecha: agrupacion === 'mes' || agrupacion === 'dia' ? g.etiqueta : g.fecha,
    codigo: '',
    departamento: agrupacion === 'departamento' ? g.etiqueta : g.departamento,
    proveedor: agrupacion === 'proveedor' ? g.etiqueta : g.proveedor,
    estado: g.estado,
    estado_rotulo: agrupacion === 'estado' ? g.etiqueta : g.estado_rotulo,
    clase_estado: 'finalizada',
    categoria: agrupacion === 'categoria' || agrupacion === 'clasificacion' ? g.etiqueta : g.categoria,
    categoria_gasto: null,
    nombre_item: agrupacion === 'producto' ? g.etiqueta : g.nombre_item,
    cantidad: g.tieneCantidad ? round2(g.cantidad) : null,
    moneda_original: 'USD',
    monto_original: round2(g.usd),
    monto_usd: round2(g.usd),
    monto_bs: round2(g.bs),
    pagado_usd: round2(g.pagadoUsd),
    pagado_bs: round2(g.pagadoBs),
    analista: null,
    total_items: g.items,
    pct_del_total: pctDe(g.usd),
  }))

  if (agrupacion === 'mes' || agrupacion === 'dia') {
    filas.sort((a, b) => a.id.localeCompare(b.id))
  } else {
    ordenarFilasCompras(filas, ordenarPor)
  }
  return { filas }
}
