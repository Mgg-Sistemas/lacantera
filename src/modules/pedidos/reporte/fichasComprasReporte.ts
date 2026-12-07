/* ============================================================
   La Cantera · Compras · Fichas WhatsApp-style + Cotizaciones para PDF
   Clonado y adaptado desde MGG (fichasComprasReporte.ts)

   Lee desde las tablas reales de La Cantera (`compras_ordenes`, `ordenes_compra`
   directas, `compras_servicios_directos`, `compras_ofertas`, `compras_abonos`,
   `proveedores`), aceptando IDs numéricos (`oc-123`, `cd-45`, `sd-67`, `oci-123-0`).
   ============================================================ */

import type { jsPDF } from 'jspdf'
import type { default as autoTable } from 'jspdf-autotable'
import { BANCOS_VE } from '@/shared/lib/bancos'
import { dateTime, montoMoneda } from '@/shared/lib/format'
import { pdfSafe } from '@/shared/lib/pdfSafe'
import { montoAPagar, type PagoMetodo } from '@/lib/pagos'
import type { DetalleServicioItem, ItemOrden, Oferta, Orden } from '@/lib/api/pedidos'
import { etiquetaEstado, quienSolicita } from '@/lib/pedidos'
import type { CuentaCreditoCompras } from './comprasMoldeable'

type Registro = Record<string, unknown>
type Fila = [string, string]
type Color = [number, number, number]
type Origen = 'oc' | 'cd' | 'sd'

export interface CotizacionFichaDetalle {
  indice: number
  elegida: boolean
  proveedor: string
  estado: string
  registrada: string
  decision: string
  elegidaPor?: string
  precioBcv: string
  precioBcvBs?: string
  precioDivisa: string
  monedaOriginal: string
  tasaBcvUsd: string
  tasaBcvEur: string
  entregaPrometida: string
  condicionPago: string
  anticipo: string
  iva: string
  igtf: string
  descuento: string
  notas: string
  motivoDescarte: string
  adjuntos: string
  items: { num: string; sku: string; nombre: string; cantidad: string; unitario: string; subtotal: string; subtotalBs?: string; finalidad: string }[]
}

export interface OcDetalleFicha {
  refSolicitud: string
  fechaSolicitud: string
  emitida: string
  urgente: boolean
  esCuentaAbierta: boolean
  llevaAnticipo: boolean
  justificacionSeleccion: string
  proveedorLineas: string[]
  solicitudFilas: Fila[]
  resumenWhatsapp?: {
    solicita?: string
    autorizo?: string
    aprobadaEl?: string
    analista?: string
    entrega?: string
    detalle?: string
    nota?: string
    totalUsd?: string
    totalBs?: string
    tasaBcvTxt?: string
    analistaEscogio?: string
    datosPagoBloques?: { titulo: string; lineas: string[] }[]
  }
  itemsOC: { num: string; sku: string; nombre: string; cantidad: string; unitario: string; subtotal: string; subtotalBs?: string; finalidad: string }[]
  itemsCS: { num: string; parte: string; descripcion: string; monto: string }[]
  pagoFilas: Fila[]
  abonosFilas: Fila[]
  cotizaciones: CotizacionFichaDetalle[]
  historialFilas: Fila[]
}

export interface FichaCompraReporte {
  codigo: string
  tipo: string
  estado?: string
  fecha?: string
  proveedor?: string
  total?: string
  cotizacionesCount?: number
  ocDetalle?: OcDetalleFicha
  secciones: { titulo: string; filas: Fila[]; elegida?: boolean }[]
}

export function referenciasCompras(ids: readonly string[]) {
  const referencias = new Map<string, { origen: Origen; id: number }>()
  for (const fila of ids) {
    const match = /^(?:cred-)?(oc|oci|cd|sd)-(\d+)(?:-\d+)?$/i.exec(fila)
    if (!match) continue
    const origen = (match[1].toLowerCase() === 'oci' ? 'oc' : match[1].toLowerCase()) as Origen
    const id = Number(match[2])
    if (!Number.isInteger(id) || id <= 0) continue
    referencias.set(`${origen}-${id}`, { origen, id })
  }
  return [...referencias.values()]
}

async function buscar<T>(tabla: string, campo: string, valores: number[], columnas = '*'): Promise<T[]> {
  const resultado: T[] = []
  const unicos = [...new Set(valores.filter((v) => Number.isInteger(v) && v > 0))]
  if (!unicos.length) return resultado
  const { supabase } = await import('@/lib/supabase')
  for (let i = 0; i < unicos.length; i += 30) {
    const { data, error } = await supabase
      .from(tabla)
      .select(columnas)
      .in(campo, unicos.slice(i, i + 30))
      .order('id')
    if (error) continue
    resultado.push(...((data ?? []) as unknown as T[]))
  }
  return resultado
}

const fecha = (valor?: string | null) => (valor ? dateTime(valor) : '')
const fechaVE = (iso?: string | null): string => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return fecha(iso)
  return d.toLocaleString('es-VE', {
    timeZone: 'America/Caracas',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}
const texto = (valor: unknown) => pdfSafe(Array.isArray(valor) ? valor.join(' · ') : valor == null ? '' : String(valor))
const capitalizar = (valor: string) => (valor ? valor.charAt(0).toUpperCase() + valor.slice(1) : '')
const monto = (valor: unknown, moneda: unknown = 'USD') =>
  valor == null || valor === '' ? '' : montoMoneda(Number(valor), String(moneda || 'USD'))
const fechaActor = (momento?: string | null, actor?: string | null) => [fecha(momento), actor].filter(Boolean).join(' · ')
const numFmt = (n: number) => (Number(n) || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const tasaFmt = (t: number) => t.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 })

export function mostrarBsEnFichaCompras(metodos: PagoMetodo[] | null | undefined): boolean {
  return (metodos ?? []).some((m) => m.metodo === 'pago_movil' || m.metodo === 'transferencia')
}

const bsDeUsd = (val: unknown, tasaBcv: number, moneda?: string | null): string => {
  const n = Number(val)
  if (!Number.isFinite(n) || n <= 0 || !(tasaBcv > 0)) return ''
  if (String(moneda || 'USD').toUpperCase() === 'BS') return ''
  return `Bs ${numFmt(Math.round(n * tasaBcv * 100) / 100)}`
}

const ENTREGAS: Record<string, string> = {
  delivery: 'Delivery',
  retiro_tienda: 'Retiro en tienda',
  retiro: 'Retiro en tienda',
  carga_pesada: 'Carga pesada',
  proveedor: 'Proveedor a domicilio',
  proveedor_domicilio: 'Proveedor a domicilio',
  motorizado: 'Motorizado',
}
const labelEntrega = (v: unknown): string => {
  const k = String(v ?? '').trim()
  if (!k) return ''
  return ENTREGAS[k.toLowerCase()] ?? capitalizar(k.replaceAll('_', ' '))
}

const METODOS_LABEL: Record<string, string> = {
  transferencia: 'Transferencia',
  pago_movil: 'Pago móvil',
  zelle: 'Zelle',
  binance_usdt: 'Binance / USDT',
  divisas_efectivo: 'Divisas en efectivo',
  efectivo_bs: 'Efectivo Bs',
  otro: 'Otro',
}
const labelMetodo = (m: string) => METODOS_LABEL[m] ?? capitalizar(m.replaceAll('_', ' '))

function nombreBanco(codigo?: string | null): string {
  const c = String(codigo ?? '').trim()
  if (!c) return ''
  const b = BANCOS_VE.find((x) => x.codigo === c)
  return b ? `${b.nombre} (${b.codigo})` : c
}

function docIdentidad(valor?: string | null, rifProv?: string | null): { etiqueta: string; valor: string } | null {
  const raw = String(valor ?? '').trim() || String(rifProv ?? '').trim()
  if (!raw) return null
  const clean = raw.toUpperCase().replace(/[\s.]/g, '')
  const m = /^([VEJGPC])?-?(\d+)-?(\d)?$/.exec(clean)
  if (!m) return { etiqueta: 'CI/RIF', valor: raw }
  const dig = m[2] + (m[3] ?? '')
  const letra = m[1] ?? (dig.length <= 8 ? 'V' : 'J')
  if (dig.length === 9) return { etiqueta: 'RIF', valor: `${letra}-${dig.slice(0, 8)}-${dig.slice(8)}` }
  if (letra === 'V' || letra === 'E') return { etiqueta: 'CI', valor: `${letra}-${dig}` }
  if (letra === 'P') return { etiqueta: 'Pasaporte', valor: `P-${dig}` }
  return { etiqueta: 'RIF', valor: `${letra}-${dig}` }
}

function bloquesDatosPago(
  metodos: PagoMetodo[] | null | undefined,
  tasaBcv: number,
  rifProv?: string | null,
): { titulo: string; lineas: string[] }[] {
  const lista = metodos ?? []
  const partido = lista.length > 1
  return lista.map((m) => {
    const d = (m.datos ?? {}) as Record<string, string>
    const imp = Number(m.monto) || 0
    let sufijo = ''
    if (partido && imp > 0) {
      if (String(m.moneda || '').toUpperCase() === 'BS') {
        sufijo = tasaBcv > 0
          ? ` · Bs ${numFmt(Math.round(imp * tasaBcv * 100) / 100)} ($${numFmt(imp)})`
          : ` · $${numFmt(imp)} en Bs`
      } else {
        sufijo = ` · ${m.moneda || 'USD'} ${numFmt(imp)}`
      }
    }
    const lineas: string[] = []
    const add = (et: string, v?: string | null) => {
      if (v && String(v).trim()) lineas.push(`${et}: ${String(v).trim()}`)
    }
    const addDoc = (v?: string | null) => {
      const x = docIdentidad(v, rifProv)
      if (x) lineas.push(`${x.etiqueta}: ${x.valor}`)
    }
    if (m.metodo === 'transferencia') {
      add('Titular', d.nombre)
      addDoc(d.ci)
      add('Banco', nombreBanco(d.banco))
      add('Cuenta', d.cuenta)
    } else if (m.metodo === 'pago_movil') {
      add('Banco', nombreBanco(d.banco))
      addDoc(d.ci_rif)
      add('Tlf', d.telefono)
    } else if (m.metodo === 'zelle') {
      add('Titular', d.nombre)
      add('Correo', d.email)
    } else if (m.metodo === 'binance_usdt') {
      add('Correo/ID', d.email_o_id)
    } else if (m.detalle) {
      add('Detalle', m.detalle)
    }
    return { titulo: `${labelMetodo(m.metodo)}${sufijo}`, lineas }
  })
}

function filasItems(items: ItemOrden[], moneda?: string | null): Fila[] {
  return items.map((item, i) => [
    `${i + 1}. ${item.sku || ''}`,
    [
      item.nombre,
      `Cantidad ${item.cantidad} ${item.unidad || ''}`.trim(),
      item.precio != null && `Unitario ${monto(item.precio, moneda)} · Subtotal ${monto(item.precio * item.cantidad, moneda)}`,
      item.precio_usd != null && `Unitario divisa ${monto(item.precio_usd)}`,
      item.finalidad,
    ]
      .filter(Boolean)
      .join('\n'),
  ])
}

function mapItemsTabla(
  items: Array<{ sku?: string; nombre: string; cantidad: number; unidad?: string | null; precio?: number | null; precio_usd?: number | null; finalidad?: string | null }>,
  moneda?: string | null,
  tasaBcv = 0,
) {
  return items.map((item, i) => {
    const cant = Number(item.cantidad) || 0
    const precioBase = item.precio != null ? Number(item.precio) : item.precio_usd != null ? Number(item.precio_usd) : null
    const subNum = precioBase != null ? Math.round(precioBase * cant * 100) / 100 : null
    return {
      num: String(i + 1),
      sku: texto(item.sku || '—'),
      nombre: texto(item.nombre),
      cantidad: `${item.cantidad} ${item.unidad || ''}`.trim(),
      unitario: item.precio != null ? monto(item.precio, moneda) : item.precio_usd != null ? monto(item.precio_usd) : '—',
      subtotal: item.precio != null ? monto(item.precio * cant, moneda) : item.precio_usd != null ? monto(item.precio_usd * cant) : '—',
      subtotalBs: subNum != null ? bsDeUsd(subNum, tasaBcv, item.precio != null ? moneda : 'USD') : '',
      finalidad: texto(item.finalidad || ''),
    }
  })
}

const medio = (p: PagoMetodo) => `${labelMetodo(p.metodo)} · ${p.moneda === 'USDT' ? `USDT ${p.monto}` : monto(p.monto, p.moneda)}`

export async function cargarFichasCompras(
  ids: readonly string[],
  creditos: readonly CuentaCreditoCompras[],
  opts?: { tasaBcv?: number },
): Promise<FichaCompraReporte[]> {
  const tasaBcvGlobal = Number(opts?.tasaBcv) || 0
  const refs = referenciasCompras([...ids, ...creditos.map((c) => c.id)])
  const idsDe = (origen: Origen) => refs.filter((r) => r.origen === origen).map((r) => r.id)

  const [ordenes, directas, servicios] = await Promise.all([
    buscar<Orden>('compras_ordenes', 'id', idsDe('oc')),
    buscar<Registro>('ordenes_compra', 'id', idsDe('cd')),
    buscar<Registro>('compras_servicios_directos', 'id', idsDe('sd')),
  ])

  const porId = new Map(ordenes.map((o) => [o.id, o]))
  const padreIds = ordenes.map((o) => o.parent_orden_id).filter((id): id is number => id != null && !porId.has(id))
  const padres = await buscar<Pick<Orden, 'id' | 'codigo' | 'creado_en'>>('compras_ordenes', 'id', padreIds, 'id,codigo,creado_en')
  const solicitudes = new Map<number, Pick<Orden, 'id' | 'codigo' | 'creado_en'>>([...ordenes, ...padres].map((o) => [o.id, o]))

  const fuentesOfertas = [...new Set(ordenes.flatMap((o) => (o.parent_orden_id ? [o.id, o.parent_orden_id] : [o.id])))]
  const [ofertas, abonos] = await Promise.all([
    buscar<Oferta>('compras_ofertas', 'orden_id', fuentesOfertas),
    buscar<Registro>('compras_abonos', 'orden_id', ordenes.map((o) => o.id)),
  ])

  const provIds = [
    ...ordenes.map((o) => o.proveedor_id),
    ...directas.map((d) => Number(d.proveedor_id) || null),
    ...servicios.map((s) => Number(s.proveedor_id) || null),
    ...ofertas.map((of) => of.proveedor_id),
  ].filter((v): v is number => v != null && v > 0)

  const proveedores = await buscar<{
    id: number
    nombre: string
    nombre_comercial?: string | null
    rif?: string | null
    contacto?: string | null
    telefono?: string | null
    direccion?: string | null
  }>('proveedores', 'id', provIds, 'id,nombre,nombre_comercial,rif,contacto,telefono,direccion')

  const provMap = new Map(proveedores.map((p) => [p.id, p]))
  const saldoPorId = new Map(creditos.map((c) => [c.id.replace(/^cred-/, ''), c]))
  const fichas = new Map<string, FichaCompraReporte>()

  for (const o of ordenes) {
    const id = `oc-${o.id}`
    const solId = o.parent_orden_id ?? o.id
    const solicitud = solicitudes.get(solId) ?? o
    const ofertasOrden = ofertas.filter((of) => of.orden_id === o.id || (o.parent_orden_id != null && of.orden_id === o.parent_orden_id))
    // Unificar por proveedor manteniendo la aceptada o más reciente
    const porProv = new Map<number, Oferta>()
    for (const of of ofertasOrden) {
      const prev = porProv.get(of.proveedor_id)
      if (!prev || of.estado === 'aceptada') porProv.set(of.proveedor_id, of)
    }
    const cotizaciones = [...porProv.values()].sort((a, b) => a.registrada_en.localeCompare(b.registrada_en))
    const elegida =
      cotizaciones.find((of) => of.estado === 'aceptada' && (!o.proveedor_id || of.proveedor_id === o.proveedor_id)) ??
      cotizaciones.find((of) => of.estado === 'aceptada') ??
      null

    const esServicio = o.clase === 'servicio' || /^(CS|OS|SV)-/i.test(String(o.oc_codigo || o.codigo || ''))
    const monedaOrden = (o.moneda || 'USD').toUpperCase() === 'BS' ? 'Bs' : 'USD'
    const estadoLabel = etiquetaEstado(o.estado)
    const provObj = o.proveedor_id ? provMap.get(o.proveedor_id) : undefined
    const provNombre = provObj?.nombre?.trim() || provObj?.nombre_comercial?.trim() || 'Sin proveedor registrado'
    const totalNum = montoAPagar(o) || Number(o.total) || 0
    const totalLabel = monto(totalNum, monedaOrden)
    const mostrarBs = mostrarBsEnFichaCompras(o.metodo_pago)
    const tasaOrden = mostrarBs ? Number(o.pago_tasa || o.retenciones_tasa || tasaBcvGlobal) || 0 : 0
    const totalBsLabel = bsDeUsd(totalNum, tasaOrden, monedaOrden)
    const cred = saldoPorId.get(id)
    const esCuentaAbierta = Boolean(cred) || o.estado === 'cuenta_abierta' || String(o.condiciones_pago ?? '').toLowerCase().includes('cred')

    const solPersona = (quienSolicita(o) ?? o.creado_por_nombre ?? '').trim()
    const unidadSol = (o.unidad_solicitante ?? '').trim()
    const solicitaTxt = [solPersona.toUpperCase(), unidadSol && unidadSol.toUpperCase() !== solPersona.toUpperCase() ? unidadSol.toUpperCase() : '']
      .filter(Boolean)
      .join(' · ')
    const autorizoTxt = (o.oc_aprobada_por_nombre || o.aprobada_por_nombre || '').trim()
    const aprobadaElTxt = fechaVE(o.oc_aprobada_en || o.aprobada_en)
    const analistaTxt = (o.oc_creada_por_nombre || o.metodo_pago_por_nombre || '').trim()
    const entregaTxt = labelEntrega(o.modalidad_entrega)
    const detalleTxt = texto(o.finalidad || o.motivo)
    const notaTxt = texto(o.notas)

    const solicitudFilas: Fila[] = [
      ['Solicitud (SP / SS)', `${solicitud.codigo}${solicitud.creado_en ? ` · ${fecha(solicitud.creado_en)}` : ''}`],
      ['Solicitante', solicitaTxt || solPersona],
      ['Autorizó', autorizoTxt],
      ['Aprobada el', aprobadaElTxt],
      ['Analista encargado', analistaTxt],
      ['Estado actual', estadoLabel],
      ['Requerimiento', o.urgente ? 'URGENTE' : 'Normal'],
      ['Entrega', entregaTxt],
      ['Clasificación', texto(o.clasificacion)],
      ['Finalidad / Detalle', detalleTxt],
      ['Nota', notaTxt],
    ]

    const retTotal = (o.retenciones ?? []).reduce((a, r) => a + (Number(r.monto) || 0), 0)
    const pagoFilas: Fila[] = [
      ['Total a pagar', [totalLabel, totalBsLabel].filter(Boolean).join(' · ')],
      ['Total bruto', monto(o.total, monedaOrden)],
      ['IVA', monto(o.iva, monedaOrden)],
      ['IGTF', monto(o.igtf, monedaOrden)],
      ['Descuento', monto(o.descuento_obtenido, monedaOrden)],
      ['Retenciones', retTotal > 0 ? monto(retTotal, monedaOrden) : ''],
      ['Condición de pago', texto(o.condiciones_pago)],
      ['Cuenta abierta', esCuentaAbierta ? 'Sí · Cuenta abierta / Crédito' : 'No'],
      ...(cred
        ? ([
            ['Saldo pendiente ($)', monto(cred.saldo_usd, 'USD')],
            ['Abonado ($)', monto(cred.abonado_usd, 'USD')],
          ] as Fila[])
        : []),
      ['Método de pago', (o.metodo_pago ?? []).map(medio).join('\n')],
      ['Método indicado por', fechaActor(o.metodo_pago_en, o.metodo_pago_por_nombre)],
      ['Pago registrado', fechaActor(o.pagada_en, o.pagada_por_nombre)],
      ['Referencia de pago', texto(o.pago_referencia)],
      ['Tasa BCV', tasaOrden > 0 ? `Bs ${tasaFmt(tasaOrden)} / $` : ''],
      ['Recepción', fechaActor(o.recibida_en, o.recibida_por_nombre)],
      ['Nota de recepción', texto(o.nota_recepcion)],
      ['Finalización', fechaActor(o.finalizada_en, o.finalizada_por_nombre)],
    ]

    const abonosOrden = abonos.filter((a) => Number(a.orden_id) === o.id)
    const abonosFilas: Fila[] = abonosOrden.map((a) => [
      fecha(String(a.registrado_en ?? a.fecha ?? '')),
      [monto(a.monto, a.moneda), a.referencia ? `Ref. ${a.referencia}` : '', a.notas].filter(Boolean).join(' · '),
    ])

    const itemsOCMapped = mapItemsTabla(o.items ?? [], monedaOrden, tasaOrden)
    const detalleServicio: Array<{ num: string; parte: string; descripcion: string; monto: string }> = []
    ;(o.items ?? []).forEach((item, idx) => {
      const det = (item.detalle_items ?? []) as DetalleServicioItem[]
      det.forEach((d, dIdx) => {
        detalleServicio.push({
          num: `${idx + 1}.${dIdx + 1}`,
          parte: texto(item.nombre || 'Servicio'),
          descripcion: texto(d.descripcion || '—'),
          monto: d.precio != null ? monto(d.precio, monedaOrden) : '—',
        })
      })
    })

    const cotizacionesDetalle: CotizacionFichaDetalle[] = cotizaciones.map((of, i) => {
      const esElegida = of.id === elegida?.id
      const precioNum = esElegida && totalNum > 0 ? totalNum : Number(of.precio_total) || 0
      const ofItems = mapItemsTabla(of.items ?? [], monedaOrden, tasaOrden)
      const pOf = provMap.get(of.proveedor_id)
      const pOfNombre = pOf?.nombre?.trim() || pOf?.nombre_comercial?.trim() || 'Proveedor registrado'
      return {
        indice: i + 1,
        elegida: esElegida,
        proveedor: pOfNombre,
        estado: capitalizar(String(of.estado || '').replaceAll('_', ' ')),
        registrada: fechaActor(of.registrada_en, of.registrada_por_nombre),
        decision: fechaActor(of.decidida_en, of.decidida_por_nombre),
        elegidaPor: of.decidida_por_nombre || analistaTxt,
        precioBcv: monto(precioNum, monedaOrden) || monto(of.precio_total, monedaOrden),
        precioBcvBs: bsDeUsd(precioNum, tasaOrden, monedaOrden),
        precioDivisa: monto(of.precio_efectivo),
        monedaOriginal: texto(of.detalle?.tasa_etiqueta || of.detalle?.tasa_tipo || ''),
        tasaBcvUsd: texto(of.detalle?.tasa_bs),
        tasaBcvEur: '',
        entregaPrometida: of.fecha_entrega_prometida ?? '',
        condicionPago: of.condiciones_pago ?? '',
        anticipo: '',
        iva: monto(of.iva, monedaOrden),
        igtf: monto(of.igtf, monedaOrden),
        descuento: monto(of.descuento, monedaOrden),
        notas: of.notas ?? '',
        motivoDescarte: of.motivo_descarte ?? '',
        adjuntos: (of.adjuntos ?? []).map((a) => a.filename).filter(Boolean).join(' · '),
        items: ofItems.length ? ofItems : esElegida ? itemsOCMapped : [],
      }
    })

    const cotElegidaDet = cotizacionesDetalle.find((c) => c.elegida)
    const analistaEscogio = cotElegidaDet
      ? cotElegidaDet.elegidaPor
        ? `El analista ${cotElegidaDet.elegidaPor} escogió la COTIZACIÓN ${cotElegidaDet.indice} (${cotElegidaDet.proveedor})`
        : `Se escogió la COTIZACIÓN ${cotElegidaDet.indice} (${cotElegidaDet.proveedor})`
      : ''

    const historialFilas: Fila[] = (o.historial ?? []).map((e) => [
      fecha(e.at),
      [e.evento, e.actor_nombre || e.actor, e.motivo].filter(Boolean).join(' · '),
    ])

    const proveedorLineas = provObj
      ? [
          provNombre,
          provObj.rif ? `RIF: ${provObj.rif}` : '',
          provObj.contacto ? `Contacto: ${provObj.contacto}` : '',
          provObj.telefono ? `Tel: ${provObj.telefono}` : '',
          provObj.direccion ?? '',
        ].filter(Boolean)
      : [provNombre]

    fichas.set(id, {
      codigo: o.oc_codigo || o.codigo,
      tipo: esServicio ? 'Orden de servicio' : 'Orden de compra',
      estado: estadoLabel,
      fecha: fecha(o.oc_creada_en || solicitud.creado_en),
      proveedor: provNombre,
      total: [totalLabel, totalBsLabel].filter(Boolean).join(' · '),
      cotizacionesCount: cotizaciones.length,
      ocDetalle: {
        refSolicitud: solicitud.codigo,
        fechaSolicitud: fecha(solicitud.creado_en),
        emitida: fecha(o.oc_creada_en || solicitud.creado_en),
        urgente: Boolean(o.urgente),
        esCuentaAbierta,
        llevaAnticipo: false,
        justificacionSeleccion: texto(o.oferta_motivo),
        proveedorLineas,
        solicitudFilas,
        resumenWhatsapp: {
          solicita: solicitaTxt,
          autorizo: autorizoTxt,
          aprobadaEl: aprobadaElTxt,
          analista: analistaTxt,
          entrega: entregaTxt,
          detalle: detalleTxt,
          nota: notaTxt,
          totalUsd: totalLabel,
          totalBs: totalBsLabel,
          tasaBcvTxt: tasaOrden > 0 ? tasaFmt(tasaOrden) : '',
          analistaEscogio,
          datosPagoBloques: esCuentaAbierta ? [] : bloquesDatosPago(o.metodo_pago, tasaOrden, provObj?.rif),
        },
        itemsOC: itemsOCMapped,
        itemsCS: detalleServicio,
        pagoFilas,
        abonosFilas,
        cotizaciones: cotizacionesDetalle,
        historialFilas,
      },
      secciones: [
        { titulo: 'Solicitud y aprobación', filas: solicitudFilas },
        { titulo: 'Ítems de la orden', filas: filasItems(o.items ?? [], monedaOrden) },
        { titulo: 'Pago, crédito y recepción', filas: pagoFilas },
        { titulo: 'Abonos registrados', filas: abonosFilas },
        ...cotizacionesDetalle.map((c) => ({
          titulo: `Cotización ${c.indice}${c.elegida ? ' · Elegida' : ''}`,
          elegida: c.elegida,
          filas: [
            ['Proveedor', c.proveedor],
            ['Estado', c.estado],
            ['Registrada', c.registrada],
            ['Decisión del analista', c.decision],
            ['Precio a BCV', [c.precioBcv, c.precioBcvBs].filter(Boolean).join(' · ')],
            ['Precio divisa', c.precioDivisa],
            ['Condición de pago', c.condicionPago],
            ['Notas', c.notas],
          ] as Fila[],
        })),
        { titulo: 'Historial', filas: historialFilas },
      ],
    })
  }

  for (const s of servicios) {
    const id = `sd-${s.id}`
    const items = (Array.isArray(s.items) ? s.items : []) as Registro[]
    const metodos = Array.isArray(s.metodo_pago) ? (s.metodo_pago as PagoMetodo[]) : []
    const tasaDir = mostrarBsEnFichaCompras(metodos) ? tasaBcvGlobal : 0
    const monStr = String(s.moneda ?? 'USD')
    const provObj = Number(s.proveedor_id) ? provMap.get(Number(s.proveedor_id)) : undefined
    const provNom = (s.proveedor_nombre as string) || provObj?.nombre || 'Sin proveedor registrado'
    const totalDir = monto(s.gasto, monStr)
    const totalDirBs = bsDeUsd(s.gasto, tasaDir, monStr)

    const resumenFilas: Fila[] = [
      ['Fecha de registro', fecha(s.creado_en as string)],
      ['Solicitante', texto(s.solicitante_nombre || s.creado_por_nombre)],
      ['Unidad solicitante', texto(s.unidad_solicitante)],
      ['Estado', capitalizar(texto(s.estado).replaceAll('_', ' '))],
      ['Proveedor', provNom],
      ['Finalidad / Detalle', texto(s.descripcion)],
      ['Notas', texto(s.nota)],
      ['Total', [totalDir, totalDirBs].filter(Boolean).join(' · ')],
      ['Método de pago', metodos.map(medio).join('\n')],
    ]

    fichas.set(id, {
      codigo: texto(s.codigo || `SD-${s.id}`),
      tipo: 'Servicio directo',
      estado: capitalizar(texto(s.estado).replaceAll('_', ' ')),
      fecha: fecha(s.creado_en as string),
      proveedor: provNom,
      total: [totalDir, totalDirBs].filter(Boolean).join(' · '),
      ocDetalle: {
        refSolicitud: '',
        fechaSolicitud: fecha(s.creado_en as string),
        emitida: fecha(s.creado_en as string),
        urgente: false,
        esCuentaAbierta: false,
        llevaAnticipo: false,
        justificacionSeleccion: '',
        proveedorLineas: [provNom, provObj?.rif ? `RIF: ${provObj.rif}` : ''].filter(Boolean),
        solicitudFilas: resumenFilas,
        resumenWhatsapp: {
          solicita: [s.solicitante_nombre, s.unidad_solicitante].filter(Boolean).join(' · '),
          analista: texto(s.montado_por_nombre || s.creado_por_nombre),
          detalle: texto(s.descripcion),
          nota: texto(s.nota),
          totalUsd: totalDir,
          totalBs: totalDirBs,
          tasaBcvTxt: tasaDir > 0 ? tasaFmt(tasaDir) : '',
          datosPagoBloques: bloquesDatosPago(metodos, tasaDir, provObj?.rif),
        },
        itemsOC: items.map((it, idx) => ({
          num: String(idx + 1),
          sku: '—',
          nombre: texto(it.descripcion || 'Servicio directo'),
          cantidad: String(it.cantidad ?? 1),
          unitario: monto(it.gasto, monStr) || '—',
          subtotal: monto(it.gasto, monStr) || '—',
          subtotalBs: bsDeUsd(it.gasto, tasaDir, monStr),
          finalidad: texto(it.equipo_nombre),
        })),
        itemsCS: [],
        pagoFilas: resumenFilas,
        abonosFilas: [],
        cotizaciones: [],
        historialFilas: [],
      },
      secciones: [{ titulo: 'Servicio directo', filas: resumenFilas }],
    })
  }

  for (const d of directas) {
    const id = `cd-${d.id}`
    const provObj = Number(d.proveedor_id) ? provMap.get(Number(d.proveedor_id)) : undefined
    const provNom = provObj?.nombre || 'Sin proveedor registrado'
    const totalDir = monto(d.total_usd || d.total, d.moneda as string)
    const filas: Fila[] = [
      ['Fecha', fecha(d.creada_en as string)],
      ['Proveedor', provNom],
      ['Estado', texto(d.estado)],
      ['Total', totalDir],
    ]
    fichas.set(id, {
      codigo: texto(d.numero || `CD-${d.id}`),
      tipo: 'Compra directa',
      estado: texto(d.estado),
      fecha: fecha(d.creada_en as string),
      proveedor: provNom,
      total: totalDir,
      secciones: [{ titulo: 'Compra directa', filas }],
    })
  }

  return refs
    .map((r) => fichas.get(`${r.origen}-${r.id}`))
    .filter((f): f is FichaCompraReporte => Boolean(f))
}

export function agregarFichasComprasPdf(
  doc: jsPDF,
  tabla: typeof autoTable,
  fichas: FichaCompraReporte[],
  margen: number,
  empresa: { nombre: string; rif: string },
  colores: { NARANJA: Color; VERDE: Color; TINTA: Color; BORDE: Color },
  logo?: { ancho: number; dibujar: (x: number, y: number) => void },
  yInicio?: number,
): void {
  if (!fichas.length) return
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const uw = pageW - margen * 2
  const PIZARRA: Color = [30, 41, 59]
  const PIZARRA_SEC: Color = [51, 65, 85]
  const GRIS: Color = [100, 116, 139]
  const ROJO_URG: Color = [185, 28, 28]
  const FONDO_SUAVE: Color = [250, 247, 245]
  const FONDO_ALT: Color = [248, 250, 252]
  const FONDO_ELEGIDA: Color = [240, 253, 244]
  const FONDO_PAGO: Color = [255, 251, 235]

  let yCursor = yInicio ?? 0

  for (const ficha of fichas) {
    const oc = ficha.ocDetalle
    const spCodigo = oc?.refSolicitud && oc.refSolicitud !== ficha.codigo ? oc.refSolicitud : ''
    const cabeEnPaginaActual = yCursor > 0 && yCursor + 200 <= pageH - margen - 28
    if (!cabeEnPaginaActual) {
      doc.addPage()
    } else {
      yCursor += 10
      doc.setDrawColor(...colores.BORDE)
      doc.setLineWidth(0.75)
      doc.line(margen, yCursor, pageW - margen, yCursor)
      yCursor += 16
    }

    const dibujarBannerFicha = (yTop: number, continuacion: boolean) => {
      const cajaLogo = 34
      const contTxt = continuacion ? ' (continuación)' : ''
      if (logo) logo.dibujar(margen, yTop)
      const tx = logo ? margen + logo.ancho + 10 : margen
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(...colores.TINTA)
      doc.text(pdfSafe(empresa.nombre), tx, yTop + 11)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...GRIS)
      doc.text(pdfSafe(`RIF: ${empresa.rif}`), tx, yTop + 21)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(...colores.NARANJA)
      doc.text(pdfSafe(`${ficha.tipo.toUpperCase()} · ${ficha.codigo}${contTxt}`), pageW - margen, yTop + 11, { align: 'right' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...GRIS)
      const subEnc = [spCodigo ? `Solicitud: ${spCodigo}` : '', ficha.estado, ficha.fecha].filter(Boolean).join(' · ')
      doc.text(pdfSafe(subEnc), pageW - margen, yTop + 21, { align: 'right' })
      doc.setDrawColor(...colores.NARANJA)
      doc.setLineWidth(1.2)
      doc.line(margen, yTop + cajaLogo + 4, pageW - margen, yTop + cajaLogo + 4)
      return yTop + cajaLogo + 14
    }

    const encabezado = (continuacion = true) => {
      return dibujarBannerFicha(margen, continuacion)
    }

    let y = cabeEnPaginaActual ? dibujarBannerFicha(yCursor, false) : encabezado(false)

    const asegurarEspacio = (necesario: number) => {
      if (y + necesario > pageH - 36) {
        doc.addPage()
        y = encabezado(true)
      }
    }

    const tituloBloque = (titulo: string, color: Color = colores.NARANJA) => {
      asegurarEspacio(32)
      doc.setFillColor(...color)
      doc.rect(margen, y, 3.5, 13, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.2)
      doc.setTextColor(...PIZARRA)
      doc.text(pdfSafe(titulo.toUpperCase()), margen + 8, y + 10)
      y += 17
    }

    if (oc) {
      const badges: { texto: string; fill: Color; text: Color; border?: Color }[] = []
      if (spCodigo) badges.push({ texto: `SOLICITUD: ${spCodigo}`, fill: [255, 247, 237], text: [194, 65, 12], border: colores.NARANJA })
      badges.push({ texto: `ORDEN: ${ficha.codigo}`, fill: [241, 245, 249], text: PIZARRA, border: PIZARRA_SEC })
      if (oc.urgente) badges.push({ texto: 'ORDEN: URGENTE', fill: ROJO_URG, text: [255, 255, 255] })
      else badges.push({ texto: 'REQUERIMIENTO: NORMAL', fill: FONDO_ELEGIDA, text: [21, 128, 61], border: [134, 239, 172] })
      if (ficha.estado) badges.push({ texto: `ESTADO: ${ficha.estado.toUpperCase()}`, fill: [241, 245, 249], text: colores.TINTA, border: colores.BORDE })
      if (oc.esCuentaAbierta) badges.push({ texto: 'CUENTA ABIERTA / CRÉDITO', fill: [254, 243, 199], text: [146, 64, 14], border: [245, 158, 11] })
      if (ficha.total) badges.push({ texto: `TOTAL: ${ficha.total}`, fill: FONDO_ELEGIDA, text: colores.VERDE, border: colores.VERDE })

      let bx = margen
      for (const b of badges) {
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.4)
        const bw = doc.getTextWidth(pdfSafe(b.texto)) + 12
        if (bx + bw > pageW - margen) {
          bx = margen
          y += 19
        }
        doc.setFillColor(...b.fill)
        if (b.border) {
          doc.setDrawColor(...b.border)
          doc.setLineWidth(0.5)
          doc.roundedRect(bx, y, bw, 15, 3, 3, 'FD')
        } else {
          doc.roundedRect(bx, y, bw, 15, 3, 3, 'F')
        }
        doc.setTextColor(...b.text)
        doc.text(pdfSafe(b.texto), bx + 6, y + 10.2)
        bx += bw + 5
      }
      y += 22

      const rw = oc.resumenWhatsapp
      const provResumen = oc.proveedorLineas.join(' · ')
      const resumenFilas: Fila[] = []
      if (spCodigo) resumenFilas.push(['Solicitud (SP / SS)', `${spCodigo}${oc.fechaSolicitud ? ` · ${oc.fechaSolicitud}` : ''}`])
      resumenFilas.push(['Orden (OC / CS)', `${ficha.codigo}${oc.emitida ? ` · Emitida: ${oc.emitida}` : ''}`])
      resumenFilas.push(['Proveedor', provResumen])
      if (rw?.solicita) resumenFilas.push(['Solicita', rw.solicita])
      if (rw?.autorizo) resumenFilas.push(['Autorizó', rw.autorizo])
      if (rw?.aprobadaEl) resumenFilas.push(['Aprobada el', rw.aprobadaEl])
      if (rw?.analista) resumenFilas.push(['Analista encargado', rw.analista])
      resumenFilas.push(['Requerimiento', oc.urgente ? 'URGENTE' : 'Normal'])
      if (rw?.entrega) resumenFilas.push(['Entrega', rw.entrega])
      if (rw?.detalle) resumenFilas.push(['Detalle / Finalidad', rw.detalle])
      if (rw?.nota) resumenFilas.push(['Nota', rw.nota])

      const filasResumenFinal = rw
        ? resumenFilas.filter(([, v]) => v.trim())
        : oc.solicitudFilas.filter(([, v]) => v.trim())

      if (filasResumenFinal.length) {
        tabla(doc, {
          startY: y,
          margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
          head: [[{ content: pdfSafe(`RESUMEN DE LA ORDEN (${spCodigo ? `${spCodigo} -> ${ficha.codigo}` : ficha.codigo})`), colSpan: 2 }]],
          body: filasResumenFinal.map(([k, v]) => [pdfSafe(k), pdfSafe(v)]),
          theme: 'grid',
          rowPageBreak: 'avoid',
          styles: { fontSize: 8.1, cellPadding: { top: 2.8, bottom: 2.8, left: 6, right: 6 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.3, overflow: 'linebreak' },
          headStyles: { fillColor: PIZARRA, textColor: 255, fontStyle: 'bold', fontSize: 8.2 },
          alternateRowStyles: { fillColor: FONDO_SUAVE },
          columnStyles: { 0: { cellWidth: 132, fontStyle: 'bold', textColor: PIZARRA_SEC } },
          didDrawPage: () => { encabezado(true) },
        })
        y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
      }

      if (oc.cotizaciones.length) {
        tituloBloque(`Cotizaciones recibidas (${oc.cotizaciones.length})`, colores.VERDE)

        const lineasComp: string[] = oc.cotizaciones.map((c) => {
          const montosTxt = [c.precioBcv, c.precioBcvBs].filter(Boolean).join(' · ')
          return `${c.elegida ? '[ELEGIDA] ' : ''}COTIZACIÓN ${c.indice}: ${c.proveedor}${montosTxt ? ` · ${montosTxt}` : ''}`
        })
        if (rw?.tasaBcvTxt) lineasComp.push(`Tasa BCV: Bs ${rw.tasaBcvTxt}`)
        if (rw?.analistaEscogio) lineasComp.push(rw.analistaEscogio)
        if (oc.justificacionSeleccion.trim()) lineasComp.push(`Justificación del analista: ${oc.justificacionSeleccion.trim()}`)

        const compWrapped = lineasComp.flatMap((l) => doc.splitTextToSize(pdfSafe(l), uw - 20) as string[])
        const compH = compWrapped.length * 10.5 + 14
        asegurarEspacio(compH + 8)
        doc.setFillColor(...FONDO_ELEGIDA)
        doc.setDrawColor(...colores.VERDE)
        doc.setLineWidth(0.55)
        doc.roundedRect(margen, y, uw, compH, 3, 3, 'FD')
        doc.setFillColor(...colores.VERDE)
        doc.rect(margen, y + 2, 3, compH - 4, 'F')
        let cy = y + 12
        for (const l of lineasComp) {
          const esDestacada = l.startsWith('[ELEGIDA]') || l.startsWith('El analista') || l.startsWith('Justificación')
          doc.setFont('helvetica', esDestacada ? 'bold' : 'normal')
          doc.setFontSize(8.0)
          doc.setTextColor(...(l.startsWith('[ELEGIDA]') ? colores.VERDE : colores.TINTA))
          const part = doc.splitTextToSize(pdfSafe(l), uw - 20) as string[]
          doc.text(part, margen + 10, cy)
          cy += part.length * 10.5
        }
        y += compH + 10

        for (const cot of oc.cotizaciones) {
          const precioResumen = [cot.precioBcv, cot.precioBcvBs].filter(Boolean).join(' · ')
          const tituloCot = `COTIZACIÓN ${cot.indice} · ${cot.proveedor}${precioResumen ? ` · ${precioResumen}` : ''}${cot.elegida ? '  [ELEGIDA POR EL ANALISTA]' : ''}`
          const metaPartes = [
            cot.estado && `Estado: ${cot.estado}`,
            cot.condicionPago && `Pago: ${cot.condicionPago}`,
            cot.entregaPrometida && `Entrega: ${cot.entregaPrometida}`,
            cot.precioDivisa && `Divisa: ${cot.precioDivisa}`,
            cot.iva && `IVA: ${cot.iva}`,
            cot.igtf && `IGTF: ${cot.igtf}`,
            cot.descuento && `Desc.: ${cot.descuento}`,
            cot.registrada && `Cargada: ${cot.registrada}`,
            cot.notas && `Nota: ${cot.notas}`,
            cot.motivoDescarte && `Descarte: ${cot.motivoDescarte}`,
          ].filter(Boolean) as string[]

          asegurarEspacio(52)
          if (cot.items.length) {
            const conBsCol = cot.items.some((it) => Boolean(it.subtotalBs))
            const headRow = conBsCol
              ? ['#', 'Ítem / Descripción', 'Cant.', 'P. Unitario', 'Subtotal ($)', 'Subtotal (Bs)']
              : ['#', 'SKU', 'Ítem / Descripción', 'Cant.', 'P. Unitario', 'Subtotal']
            const bodyRows = cot.items.map((it) =>
              conBsCol
                ? [it.num, it.sku && it.sku !== '—' ? `[${it.sku}] ${it.nombre}` : it.nombre, it.cantidad, it.unitario, it.subtotal, it.subtotalBs || '—']
                : [it.num, it.sku, it.nombre, it.cantidad, it.unitario, it.subtotal],
            )
            const subHeaderRows: Array<Array<{ content: string; colSpan: number; styles?: Record<string, unknown> }>> = [
              [{ content: pdfSafe(tituloCot), colSpan: 6, styles: { fillColor: cot.elegida ? colores.VERDE : PIZARRA_SEC, textColor: 255, fontStyle: 'bold', fontSize: 8.1, halign: 'left' } }],
            ]
            if (metaPartes.length) {
              subHeaderRows.push([
                {
                  content: pdfSafe(metaPartes.join('  ·  ')),
                  colSpan: 6,
                  styles: { fillColor: cot.elegida ? FONDO_ELEGIDA : ([241, 245, 249] as Color), textColor: PIZARRA_SEC, fontStyle: 'normal', fontSize: 7.3, halign: 'left' },
                },
              ])
            }
            tabla(doc, {
              startY: y,
              margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
              head: [...subHeaderRows, headRow],
              body: bodyRows,
              theme: 'grid',
              rowPageBreak: 'avoid',
              styles: { fontSize: 7.6, cellPadding: { top: 2.5, bottom: 2.5, left: 4.5, right: 4.5 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.3, overflow: 'linebreak', valign: 'middle' },
              headStyles: { fillColor: cot.elegida ? [21, 128, 61] : [100, 116, 139], textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
              alternateRowStyles: { fillColor: cot.elegida ? FONDO_ELEGIDA : ([255, 255, 255] as Color) },
              columnStyles: conBsCol
                ? {
                    0: { cellWidth: 20, halign: 'center' },
                    2: { cellWidth: 52, halign: 'center' },
                    3: { cellWidth: 62, halign: 'right' },
                    4: { cellWidth: 64, halign: 'right', fontStyle: 'bold' },
                    5: { cellWidth: 74, halign: 'right' },
                  }
                : {
                    0: { cellWidth: 20, halign: 'center' },
                    1: { cellWidth: 58 },
                    3: { cellWidth: 55, halign: 'center' },
                    4: { cellWidth: 64, halign: 'right' },
                    5: { cellWidth: 66, halign: 'right', fontStyle: 'bold' },
                  },
              didDrawPage: () => { encabezado(true) },
            })
            y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
          } else {
            const metaRows: Fila[] = []
            if (cot.precioBcv) metaRows.push(['Monto BCV', [cot.precioBcv, cot.precioBcvBs].filter(Boolean).join(' · ')])
            if (cot.precioDivisa) metaRows.push(['Divisa', cot.precioDivisa])
            if (cot.condicionPago) metaRows.push(['Condición', cot.condicionPago])
            if (cot.entregaPrometida) metaRows.push(['Entrega', cot.entregaPrometida])
            if (cot.notas) metaRows.push(['Notas', cot.notas])
            if (!metaRows.length) metaRows.push(['Estado', cot.estado || 'Registrada'])
            tabla(doc, {
              startY: y,
              margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
              head: [[{ content: pdfSafe(tituloCot), colSpan: 2 }]],
              body: metaRows.map(([k, v]) => [pdfSafe(k), pdfSafe(v)]),
              theme: 'grid',
              rowPageBreak: 'avoid',
              styles: { fontSize: 7.8, cellPadding: { top: 2.5, bottom: 2.5, left: 6, right: 6 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.3 },
              headStyles: { fillColor: cot.elegida ? colores.VERDE : PIZARRA_SEC, textColor: 255, fontStyle: 'bold' },
              columnStyles: { 0: { cellWidth: 120, fontStyle: 'bold' } },
              didDrawPage: () => { encabezado(true) },
            })
            y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
          }
        }
      } else if (oc.itemsOC.length) {
        tituloBloque('Ítems / Productos de la orden', PIZARRA)
        const conBsCol = oc.itemsOC.some((it) => Boolean(it.subtotalBs))
        tabla(doc, {
          startY: y,
          margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
          head: [conBsCol ? ['#', 'Ítem', 'Cant.', 'Unitario', 'Subtotal ($)', 'Subtotal (Bs)'] : ['#', 'SKU', 'Ítem', 'Cant.', 'Unitario', 'Subtotal']],
          body: oc.itemsOC.map((it) =>
            conBsCol
              ? [it.num, it.sku && it.sku !== '—' ? `[${it.sku}] ${it.nombre}` : it.nombre, it.cantidad, it.unitario, it.subtotal, it.subtotalBs || '—']
              : [it.num, it.sku, it.nombre, it.cantidad, it.unitario, it.subtotal],
          ),
          theme: 'grid',
          rowPageBreak: 'avoid',
          styles: { fontSize: 7.8, cellPadding: { top: 2.6, bottom: 2.6, left: 5, right: 5 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.3 },
          headStyles: { fillColor: PIZARRA, textColor: 255, fontStyle: 'bold', fontSize: 7.8 },
          alternateRowStyles: { fillColor: FONDO_ALT },
          didDrawPage: () => { encabezado(true) },
        })
        y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
      }

      if (oc.itemsCS.length) {
        tituloBloque('Detalle del servicio', PIZARRA)
        tabla(doc, {
          startY: y,
          margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
          head: [['#', 'Parte / Área', 'Descripción', 'Monto']],
          body: oc.itemsCS.map((i) => [i.num, pdfSafe(i.parte), pdfSafe(i.descripcion), i.monto]),
          theme: 'grid',
          rowPageBreak: 'avoid',
          styles: { fontSize: 7.8, cellPadding: { top: 2.6, bottom: 2.6, left: 5, right: 5 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.3 },
          headStyles: { fillColor: PIZARRA, textColor: 255, fontStyle: 'bold' },
          didDrawPage: () => { encabezado(true) },
        })
        y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
      }

      const pagoBloques = rw?.datosPagoBloques ?? []
      const pagoResumenFilas: Fila[] = []
      if (rw?.totalUsd) pagoResumenFilas.push(['Total', rw.totalUsd])
      if (rw?.totalBs && rw?.tasaBcvTxt) pagoResumenFilas.push(['Monto en Bs', `${rw.totalBs} (tasa BCV ${rw.tasaBcvTxt})`])
      for (const b of pagoBloques) {
        pagoResumenFilas.push([b.titulo, b.lineas.length ? b.lineas.join('\n') : 'Sin datos adicionales'])
      }
      const clavesYa = new Set(['Total a pagar', 'Tasa BCV', ...(pagoBloques.length ? ['Método de pago'] : [])])
      for (const [k, v] of oc.pagoFilas) {
        if (!v.trim() || clavesYa.has(k)) continue
        if (k === 'Cuenta abierta' && v === 'No') continue
        pagoResumenFilas.push([k, v])
      }

      if (pagoResumenFilas.length) {
        tituloBloque('Total y datos de pago', colores.NARANJA)
        tabla(doc, {
          startY: y,
          margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
          body: pagoResumenFilas.map(([k, v]) => [pdfSafe(k), pdfSafe(v)]),
          theme: 'grid',
          rowPageBreak: 'avoid',
          styles: { fontSize: 8.1, cellPadding: { top: 2.8, bottom: 2.8, left: 6, right: 6 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.3, overflow: 'linebreak' },
          alternateRowStyles: { fillColor: FONDO_PAGO },
          columnStyles: { 0: { cellWidth: 132, fontStyle: 'bold', textColor: PIZARRA } },
          didDrawPage: () => { encabezado(true) },
        })
        y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
      }

      const abFilas = oc.abonosFilas.filter(([, v]) => v.trim())
      if (abFilas.length) {
        tituloBloque('Abonos registrados', colores.VERDE)
        tabla(doc, {
          startY: y,
          margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
          head: [['Fecha', 'Detalle del abono']],
          body: abFilas.map(([k, v]) => [pdfSafe(k), pdfSafe(v)]),
          theme: 'grid',
          rowPageBreak: 'avoid',
          styles: { fontSize: 8, cellPadding: { top: 2.8, bottom: 2.8, left: 6, right: 6 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.3 },
          headStyles: { fillColor: PIZARRA, textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: FONDO_ALT },
          columnStyles: { 0: { cellWidth: 115, fontStyle: 'bold' } },
          didDrawPage: () => { encabezado(true) },
        })
        y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
      }

      yCursor = y
      continue
    }

    for (const seccion of ficha.secciones) {
      const filas = seccion.filas.filter(([, valor]) => valor.trim())
      if (!filas.length) continue
      asegurarEspacio(45)
      tabla(doc, {
        startY: y,
        margin: { top: margen + 48, left: margen, right: margen, bottom: 28 },
        head: [[{ content: pdfSafe(seccion.titulo.toUpperCase()), colSpan: 2 }]],
        body: filas.map(([campo, valor]) => [pdfSafe(campo), pdfSafe(valor)]),
        theme: 'grid',
        rowPageBreak: 'avoid',
        styles: { fontSize: 8.2, cellPadding: { top: 3.2, bottom: 3.2, left: 6, right: 6 }, textColor: colores.TINTA, lineColor: colores.BORDE, lineWidth: 0.35, overflow: 'linebreak' },
        headStyles: { fillColor: seccion.elegida ? colores.VERDE : PIZARRA, textColor: 255, fontStyle: 'bold', fontSize: 8.3 },
        alternateRowStyles: { fillColor: seccion.elegida ? FONDO_ELEGIDA : FONDO_ALT },
        columnStyles: { 0: { cellWidth: 155, fontStyle: 'bold', textColor: PIZARRA_SEC } },
        didDrawPage: () => { encabezado(true) },
      })
      y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9
    }
    yCursor = y
  }
}
