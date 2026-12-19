/* ============================================================
   La Cantera · Compras · Capa de datos del Reporte Moldeable
   Clonado y adaptado desde MGG (datosReporteCompras.ts)

   Une las tres fuentes reales de La Cantera:
     · `compras_ordenes` (órdenes y servicios vía RPC `compras_ordenes_visibles`)
     · `ordenes_compra` directas (`solicitud.directa = true`, opcional / segura)
     · `compras_servicios_directos` (servicios directos `SD-*`)
   Más cotizaciones (`compras_ofertas`), catálogo de inventario (`articulos` +
   `categorias_articulo`), proveedores y la tasa BCV vigente. Solo lectura.
   ============================================================ */

import { supabase } from '@/lib/supabase'
import type { Orden, ServicioDirecto } from '@/lib/api/pedidos'
import type { Orden as OrdenCompraDirecta } from '@/lib/api/compras'
import {
  clasificarEstadoOrden,
  diaDe,
  normalizarCreditosCompras,
  normalizarDepartamento,
  normalizarDirectas,
  normalizarItemsOrdenes,
  normalizarOrdenes,
  normalizarServicios,
  SIN_DEPARTAMENTO,
  type ContextoCompras,
  type CotizacionCompras,
  type CuentaCreditoCompras,
  type FilaReporteCompras,
} from './comprasMoldeable'

export interface DatosReporteCompras {
  filasOrdenes: FilaReporteCompras[]
  filasComprasPorPagar: FilaReporteCompras[]
  filasItems: FilaReporteCompras[]
  cotizaciones: CotizacionCompras[]
  creditosCompras: CuentaCreditoCompras[]
  tasaBcv: number
  departamentos: string[]
  categorias: string[]
  proveedores: string[]
}

export function filtrarPorRango<T>(
  rows: readonly T[],
  campoFecha: (r: T) => string | null | undefined,
  desde: string,
  hasta: string,
): T[] {
  const d = desde.slice(0, 10)
  const h = hasta.slice(0, 10)
  return rows.filter((r) => {
    const f = diaDe(campoFecha(r))
    return Boolean(f) && f >= d && f <= h
  })
}

function unicos(valores: string[]): string[] {
  return Array.from(new Set(valores.filter((v) => v && v.trim()))).sort((a, b) => a.localeCompare(b, 'es'))
}

async function leerDirectasSeguras(): Promise<OrdenCompraDirecta[]> {
  try {
    const { data, error } = await supabase
      .from('ordenes_compra')
      .select('*, proveedor:proveedores(id, nombre, rif), solicitud:solicitudes_pedido!inner(id, numero, titulo, destino, directa, historico_en), renglones:orden_renglones(*)')
      .eq('solicitud.directa', true)
      .order('creada_en', { ascending: false })
      .limit(400)
    if (error || !Array.isArray(data)) return []
    return data as unknown as OrdenCompraDirecta[]
  } catch {
    return []
  }
}

async function leerOfertasConteoSeguras(ordenIds: number[]): Promise<Array<{ orden_id: number }>> {
  if (!ordenIds.length) return []
  const out: Array<{ orden_id: number }> = []
  for (let i = 0; i < ordenIds.length; i += 60) {
    const chunk = ordenIds.slice(i, i + 60)
    const { data, error } = await supabase.from('compras_ofertas').select('orden_id').in('orden_id', chunk)
    if (!error && Array.isArray(data)) {
      out.push(...(data as Array<{ orden_id: number }>))
    }
  }
  return out
}

export async function cargarDatosReporteCompras(
  desde: string,
  hasta: string,
  opts?: { ordenes?: readonly Orden[]; tasaBcv?: number },
): Promise<DatosReporteCompras> {
  const [ordenesRes, directasAll, serviciosRes, provRes, artRes, catRes, tasaDbRes] = await Promise.all([
    opts?.ordenes
      ? Promise.resolve({ data: opts.ordenes as Orden[], error: null })
      : supabase.rpc('compras_ordenes_visibles', { p_vista: 'todas' }),
    leerDirectasSeguras(),
    supabase.from('compras_servicios_directos').select('*').order('creado_en', { ascending: false }),
    supabase.from('proveedores').select('id, nombre, nombre_comercial, rif'),
    supabase.from('articulos').select('id, codigo, categoria'),
    supabase.from('categorias_articulo').select('codigo, etiqueta'),
    opts?.tasaBcv && opts.tasaBcv > 0
      ? Promise.resolve(null)
      : supabase
          .from('tasas_cambio')
          .select('tasa')
          .eq('moneda_origen', 'USD')
          .eq('moneda_destino', 'VES')
          .eq('fuente', 'BCV')
          .order('fecha', { ascending: false })
          .limit(1)
          .maybeSingle(),
  ])

  const ordenesAll = ((ordenesRes.data ?? []) as Orden[]).slice()
  const serviciosAll = ((serviciosRes.data ?? []) as ServicioDirecto[]).slice()
  const tasaBcv = Number(opts?.tasaBcv) || Number((tasaDbRes?.data as { tasa?: number } | null)?.tasa) || 0

  const ordenes = filtrarPorRango(ordenesAll, (o) => o.creado_en, desde, hasta)
  const directas = filtrarPorRango(directasAll, (c) => c.creada_en, desde, hasta)
  const servicios = filtrarPorRango(serviciosAll, (s) => s.creado_en, desde, hasta)

  const etiquetaCat = new Map<string, string>(
    ((catRes.data ?? []) as Array<{ codigo: string; etiqueta: string }>).map((c) => [c.codigo, c.etiqueta]),
  )
  const categoriasPorSku = new Map<string, string>()
  const categoriasPorArticuloId = new Map<number, string>()
  for (const a of (artRes.data ?? []) as Array<{ id: number; codigo: string | null; categoria: string | null }>) {
    const cat = (a.categoria ? etiquetaCat.get(a.categoria) || a.categoria : '').trim()
    if (!cat) continue
    if (a.codigo) categoriasPorSku.set(a.codigo, cat)
    if (a.id) categoriasPorArticuloId.set(a.id, cat)
  }

  const nombreProveedor = new Map<number, string>(
    ((provRes.data ?? []) as Array<{ id: number; nombre: string | null; nombre_comercial?: string | null }>).map((p) => [
      p.id,
      (p.nombre || p.nombre_comercial || '').trim(),
    ]),
  )

  const ctx: ContextoCompras = { tasaBcv, categoriasPorSku, categoriasPorArticuloId, nombreProveedor }

  const filasOrdenes = [
    ...normalizarOrdenes(ordenes, ctx),
    ...normalizarDirectas(directas, ctx),
    ...normalizarServicios(servicios, ctx),
  ]
  const filasItems = normalizarItemsOrdenes(ordenes, ctx)
  const creditosCompras = normalizarCreditosCompras(ordenesAll, ctx)

  const creditoIds = new Set(creditosCompras.map((c) => c.id.replace(/^cred-/, '')))
  const creditoPorId = new Map(creditosCompras.map((c) => [c.id, c]))

  const filasCreditosPendientes = normalizarOrdenes(
    ordenesAll.filter((o) => creditoIds.has(`oc-${o.id}`)),
    ctx,
  ).flatMap((f) => {
    const c = creditoPorId.get(`cred-${f.id}`)
    if (!c) return []
    return [{ ...f, ambito: 'creditos' as const, monto_usd: c.saldo_usd, monto_bs: c.saldo_bs, pagado_usd: 0 }]
  })

  const filasPorPagarOrdenes = normalizarOrdenes(
    ordenesAll.filter(
      (o) => !creditoIds.has(`oc-${o.id}`) && (o.estado === 'oc_aprobada' || o.estado === 'confirmada_metodo'),
    ),
    ctx,
  )

  const filasServiciosPorPagar = normalizarServicios(
    serviciosAll.filter((s) => s.estado === 'por_pagar' || s.estado === 'confirmada_pagar'),
    ctx,
  )

  const deptoPorOrden = new Map<number, string>(
    ordenes.map((o) => [o.id, normalizarDepartamento(o.unidad_solicitante || o.solicitante_nombre)]),
  )
  const ordIdsValidas = ordenes.filter((o) => clasificarEstadoOrden(o.estado) !== 'excluida').map((o) => o.id)
  const ofertasRaw = await leerOfertasConteoSeguras(ordIdsValidas)
  const cotizaciones: CotizacionCompras[] = ofertasRaw.map((r) => ({
    departamento: deptoPorOrden.get(r.orden_id) ?? SIN_DEPARTAMENTO,
  }))

  return {
    filasOrdenes,
    filasComprasPorPagar: [...filasCreditosPendientes, ...filasPorPagarOrdenes, ...filasServiciosPorPagar],
    filasItems,
    cotizaciones,
    creditosCompras,
    tasaBcv,
    departamentos: unicos([...filasOrdenes.map((f) => f.departamento), ...creditosCompras.map((c) => c.departamento)]),
    categorias: unicos(filasItems.map((f) => f.categoria)),
    proveedores: unicos([...filasOrdenes.map((f) => f.proveedor), ...creditosCompras.map((c) => c.proveedor)].filter((p) => p !== '—')),
  }
}
