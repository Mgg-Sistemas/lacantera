/* ============================================================
   La Cantera · Pedidos / Almacén · Reporte Dinámico de Pendientes por Recepcionar
   Portado y adaptado desde Golden Touch (`pendientesRecepcionReporte.ts`)
   a la estructura de `PorRecibir` + Delivery en La Cantera.
   ============================================================ */

import type { EntregaDeliveryPorRecepcionar, PorRecibir } from '@/lib/api/pedidos'
import {
  ETIQUETA_ALMACEN,
  etiquetaEstado,
  faltaDe,
  fechaHoraVE,
  fmtCant,
  money,
  progresoRecepcion,
  quienSolicita,
  recibidoDe,
  renglonesARecibir,
  sinTildes,
  skuDe,
  unidadRecepcion,
} from '@/lib/pedidos'

export const AVISO_WHATSAPP_POR_DEFECTO = 'NO HA LLEGADO A ALMACEN DAR STATUS'

const TZ_VE = 'America/Caracas'

export type OrigenPendienteRecepcion = 'oc' | 'cs'
export type TipoFiltroRecepcion = 'todos' | 'oc' | 'cs'
export type CriterioFechaPendientes = 'montada' | 'pago'

export interface ItemPendienteRecepcion {
  sku: string
  nombre: string
  cantidadPedida: number
  cantidadRecibida: number
  cantidadPendiente: number
  unidad: string
  subtotalUsd: number
}

export interface FilaPendienteRecepcion {
  uid: string
  id: number
  origen: OrigenPendienteRecepcion
  origenLabel: string
  origenCorto: 'OC' | 'CS'
  codigo: string
  codigoSolicitud: string | null
  estado: string
  estadoLabel: string
  urgente: boolean
  parcial: boolean
  condicionesPago: string | null
  analista: string
  solicitante: string
  unidadSolicitante: string | null
  fechaMontadaIso: string | null
  fechaMontadaDia: string
  fechaMontadaFmt: string
  fechaMontadaHoraFmt: string
  fechaPagoIso: string | null
  fechaPagoDia: string
  fechaPagoFmt: string
  fechaPagoHoraFmt: string
  tienePagoTesoreria: boolean
  diasPendiente: number
  proveedor: string
  proveedorRif: string | null
  almacenDestino: string
  deliveryEstado: string | null
  recepcionesPrevias: number
  numItems: number
  totalUnidades: number
  moneda: 'USD' | 'Bs'
  montoNativo: number
  montoUsd: number
  items: ItemPendienteRecepcion[]
  itemsResumen: string
}

export interface FiltrosReportePendientes {
  texto?: string
  analista?: string
  tipo?: TipoFiltroRecepcion
  soloUrgentes?: boolean
  soloDelivery?: boolean
  criterioFecha?: CriterioFechaPendientes
  desde?: string
  hasta?: string
  uidsExcluidos?: string[]
}

export interface TotalesPendientesRecepcion {
  totalRegistros: number
  totalOc: number
  totalCs: number
  totalUrgentes: number
  totalDelivery: number
  totalItems: number
  totalUnidades: number
  totalUsd: number
  totalBs: number
  analistas: string[]
}

export interface OpcionesNormalizarPendientes {
  filas: PorRecibir[]
  deliveryPorOrden?: Map<number, EntregaDeliveryPorRecepcionar>
  ahoraMs?: number
}

export function isoADiaVE(iso: string | null | undefined): string {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return String(iso).slice(0, 10)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ_VE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt)
}

export function fechaCortaVE(iso: string | null | undefined): string {
  if (!iso) return '—'
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return '—'
  return dt.toLocaleDateString('es-VE', {
    timeZone: TZ_VE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function etiquetaSinPago(condicion: string | null | undefined): string {
  if (!condicion) return 'Pendiente de pago'
  const c = condicion.toLowerCase()
  if (c === 'credito') return 'Crédito (sin pago)'
  if (c === 'contra_entrega' || c === 'contraentrega') return 'Contra entrega'
  return 'Pendiente de pago'
}

function calcularDiasPendiente(fechaRef: string | null, fechaFallback: string | null, ahoraMs: number): number {
  const base = fechaRef || fechaFallback
  if (!base) return 0
  const t = new Date(base).getTime()
  if (!Number.isFinite(t)) return 0
  return Math.max(0, Math.floor((ahoraMs - t) / 86_400_000))
}

function descripcionDelivery(dlv: EntregaDeliveryPorRecepcionar | undefined, modalidad: string | null | undefined): string | null {
  if (dlv) {
    const tipo = dlv.flota === 'carga_pesada' ? 'Carga pesada' : 'Delivery'
    return `${tipo} · ${dlv.repartidor_nombre?.trim() || 'Asignado'}`
  }
  if (modalidad === 'delivery') return 'Delivery'
  if (modalidad === 'carga_pesada') return 'Carga pesada'
  return null
}

/** Convierte `PorRecibir[]` (y su mapa de Delivery) en filas homogéneas para reporte, PDF, Excel y WhatsApp. */
export function normalizarPendientesRecepcion({
  filas,
  deliveryPorOrden,
  ahoraMs = Date.now(),
}: OpcionesNormalizarPendientes): FilaPendienteRecepcion[] {
  const resultado: FilaPendienteRecepcion[] = []

  for (const row of filas) {
    const o = row.orden
    const codigo = (o.oc_codigo || o.codigo || '').trim() || '—'
    const esServicio = o.clase === 'servicio' || codigo.toUpperCase().startsWith('CS-')
    const origen: OrigenPendienteRecepcion = esServicio ? 'cs' : 'oc'
    const fMontada = o.oc_creada_en || o.creado_en || null
    const fPago = o.pagada_en || null
    const sinPagoTxt = etiquetaSinPago(o.condiciones_pago)

    const ren = renglonesARecibir(o)
    const items: ItemPendienteRecepcion[] = ren.map((it) => {
      const pedida = Number(it.cantidad) || 0
      const recibida = recibidoDe(it)
      const pendiente = faltaDe(it)
      const cantActiva = pendiente > 0 ? pendiente : pedida
      const precio = Number(it.precio) || 0
      return {
        sku: skuDe(it),
        nombre: String(it.nombre ?? 'Material').trim(),
        cantidadPedida: pedida,
        cantidadRecibida: recibida,
        cantidadPendiente: cantActiva,
        unidad: unidadRecepcion(it),
        subtotalUsd: Math.round(cantActiva * precio * 100) / 100,
      }
    })

    const totalUnidades = items.reduce((acc, it) => acc + it.cantidadPendiente, 0)
    const analista = (o.oc_creada_por_nombre || o.creado_por_nombre || '').trim() || '—'
    const solicitante = quienSolicita(o) || '—'
    const dlv = deliveryPorOrden?.get(o.id)
    const prog = progresoRecepcion(o)
    const moneda: 'USD' | 'Bs' = o.moneda === 'Bs' ? 'Bs' : 'USD'
    const montoNativo = Number(o.total) || 0
    const montoUsd = Number(o.pago_monto_usd) || (moneda === 'USD' ? montoNativo : 0)

    resultado.push({
      uid: `orden:${o.id}`,
      id: o.id,
      origen,
      origenLabel: esServicio ? 'Control de Servicio' : 'Orden de Compra',
      origenCorto: esServicio ? 'CS' : 'OC',
      codigo,
      codigoSolicitud: o.oc_codigo && o.codigo && o.codigo !== o.oc_codigo ? o.codigo : null,
      estado: o.estado,
      estadoLabel: prog.parcial ? `${etiquetaEstado(o.estado)} (Parcial ${prog.completos}/${prog.total})` : etiquetaEstado(o.estado),
      urgente: Boolean(o.urgente),
      parcial: prog.parcial,
      condicionesPago: o.condiciones_pago ?? null,
      analista,
      solicitante,
      unidadSolicitante: o.unidad_solicitante?.trim() || null,
      fechaMontadaIso: fMontada,
      fechaMontadaDia: isoADiaVE(fMontada),
      fechaMontadaFmt: fechaCortaVE(fMontada),
      fechaMontadaHoraFmt: fMontada ? fechaHoraVE(fMontada) : '—',
      fechaPagoIso: fPago,
      fechaPagoDia: isoADiaVE(fPago),
      fechaPagoFmt: fPago ? fechaCortaVE(fPago) : sinPagoTxt,
      fechaPagoHoraFmt: fPago ? fechaHoraVE(fPago) : sinPagoTxt,
      tienePagoTesoreria: Boolean(fPago),
      diasPendiente: calcularDiasPendiente(fPago, fMontada, ahoraMs),
      proveedor: row.proveedor?.trim() || '—',
      proveedorRif: row.proveedor_rif ?? null,
      almacenDestino: esServicio ? 'Servicio (Área / Equipo)' : dlv?.almacen_entrega?.trim() || ETIQUETA_ALMACEN,
      deliveryEstado: descripcionDelivery(dlv, o.modalidad_entrega),
      recepcionesPrevias: Number(row.recepciones) || 0,
      numItems: items.length,
      totalUnidades: Math.round(totalUnidades * 1000) / 1000,
      moneda,
      montoNativo,
      montoUsd,
      items,
      itemsResumen:
        items
          .map((it) => `${it.nombre} (${fmtCant(it.cantidadPendiente)}${it.unidad ? ` ${it.unidad}` : ''})`)
          .join(', ') || 'Sin ítems',
    })
  }

  return resultado
}

/** Filtra dinámicamente las recepciones pendientes. */
export function filtrarPendientesRecepcion(
  filas: FilaPendienteRecepcion[],
  filtros: FiltrosReportePendientes,
): FilaPendienteRecepcion[] {
  const txt = sinTildes((filtros.texto ?? '').trim())
  const analista = (filtros.analista ?? '').trim()
  const tipo = filtros.tipo && filtros.tipo !== 'todos' ? filtros.tipo : null
  const criterio = filtros.criterioFecha || 'montada'
  const desde = (filtros.desde ?? '').trim()
  const hasta = (filtros.hasta ?? '').trim()
  const excluidos = new Set(filtros.uidsExcluidos ?? [])

  return filas.filter((f) => {
    if (excluidos.has(f.uid)) return false
    if (tipo && f.origen !== tipo) return false
    if (analista && f.analista !== analista) return false
    if (filtros.soloUrgentes && !f.urgente) return false
    if (filtros.soloDelivery && !f.deliveryEstado) return false

    if (txt) {
      const pajar = sinTildes(
        [
          f.codigo,
          f.codigoSolicitud ?? '',
          f.analista,
          f.proveedor,
          f.solicitante,
          f.almacenDestino,
          f.deliveryEstado ?? '',
          f.itemsResumen,
        ].join(' '),
      )
      if (!pajar.includes(txt)) return false
    }

    if (desde || hasta) {
      const dia = criterio === 'pago' ? f.fechaPagoDia : f.fechaMontadaDia
      if (!dia) return false
      if (desde && dia < desde) return false
      if (hasta && dia > hasta) return false
    }

    return true
  })
}

/** Calcula totales e indicadores dinámicos para KPIs y resúmenes. */
export function calcularTotalesPendientes(filas: FilaPendienteRecepcion[]): TotalesPendientesRecepcion {
  let totalOc = 0
  let totalCs = 0
  let totalUrgentes = 0
  let totalDelivery = 0
  let totalItems = 0
  let totalUnidades = 0
  let totalUsd = 0
  let totalBs = 0
  const analistasSet = new Set<string>()

  for (const f of filas) {
    if (f.origen === 'cs') totalCs++
    else totalOc++
    if (f.urgente) totalUrgentes++
    if (f.deliveryEstado) totalDelivery++

    totalItems += f.numItems
    totalUnidades += f.totalUnidades

    if (f.moneda === 'Bs') totalBs += f.montoNativo
    else totalUsd += f.montoNativo

    if (f.analista && f.analista !== '—') analistasSet.add(f.analista)
  }

  return {
    totalRegistros: filas.length,
    totalOc,
    totalCs,
    totalUrgentes,
    totalDelivery,
    totalItems,
    totalUnidades: Math.round(totalUnidades * 1000) / 1000,
    totalUsd: Math.round(totalUsd * 100) / 100,
    totalBs: Math.round(totalBs * 100) / 100,
    analistas: Array.from(analistasSet).sort((a, b) => a.localeCompare(b, 'es-VE')),
  }
}

export interface MetaWhatsappPendientes {
  empresa: string
  actor?: string | null
}

/** Genera el mensaje estructurado para WhatsApp del listado completo o filtrado. */
export function construirWhatsappPendientesRecepcion(
  filas: FilaPendienteRecepcion[],
  filtros: FiltrosReportePendientes | undefined,
  meta: MetaWhatsappPendientes,
): string {
  const totales = calcularTotalesPendientes(filas)
  const ahora = new Date()
  const fechaStr = ahora.toLocaleDateString('es-VE', { timeZone: TZ_VE })
  const horaStr = ahora.toLocaleTimeString('es-VE', { timeZone: TZ_VE, hour: '2-digit', minute: '2-digit' })

  const lineas: string[] = []
  lineas.push(`📦 *${meta.empresa.toUpperCase()}*`)
  lineas.push('📋 *REPORTE DE PENDIENTES POR RECEPCIONAR*')
  lineas.push(`🚨 *${AVISO_WHATSAPP_POR_DEFECTO}*`)
  lineas.push(`📅 *Fecha de emisión:* ${fechaStr} · ${horaStr}`)
  if (meta.actor) lineas.push(`👤 *Generado por:* ${meta.actor}`)
  if (filtros?.analista) lineas.push(`👥 *Analista filtrado:* ${filtros.analista}`)

  const desgloseTipos = [`${totales.totalOc} OC`, totales.totalCs > 0 ? `${totales.totalCs} CS` : null]
    .filter(Boolean)
    .join(' · ')

  lineas.push('')
  lineas.push('📊 *RESUMEN DE PENDIENTES:*')
  lineas.push(`• *Total pendientes:* ${totales.totalRegistros} (${desgloseTipos})`)
  if (totales.totalUrgentes > 0) lineas.push(`• *Órdenes urgentes:* ${totales.totalUrgentes}`)
  if (totales.totalDelivery > 0) lineas.push(`• *Con delivery / carga pesada:* ${totales.totalDelivery}`)
  lineas.push(`• *Total ítems:* ${totales.totalItems} (${fmtCant(totales.totalUnidades)} und. estimadas)`)
  if (totales.totalUsd > 0) lineas.push(`• *Monto en divisas:* ${money(totales.totalUsd)}`)
  if (totales.totalBs > 0) lineas.push(`• *Monto en bolívares:* Bs ${fmtCant(totales.totalBs)}`)
  lineas.push('')

  if (!filas.length) {
    lineas.push('✅ _No hay mercancía pendiente por recepcionar con los filtros actuales._')
    return lineas.join('\n')
  }

  lineas.push('━━━━━━━━━━━━━━━━━━━━━━━━')
  lineas.push('📝 *DETALLE DE ÓRDENES POR RECIBIR:*')
  lineas.push('━━━━━━━━━━━━━━━━━━━━━━━━')

  filas.forEach((f, idx) => {
    const urgTag = f.urgente ? ' 🚨 *URGENTE*' : ''
    lineas.push(`${idx + 1}. 🔹 *${f.codigo}* (${f.estadoLabel})${urgTag}`)
    lineas.push(`   ⚠️ *${AVISO_WHATSAPP_POR_DEFECTO}*`)
    lineas.push(`   📅 *Montada:* ${f.fechaMontadaFmt} · *Pago:* ${f.fechaPagoFmt}`)
    lineas.push(`   👤 *Analista:* ${f.analista}`)
    if (f.proveedor && f.proveedor !== '—') lineas.push(`   🏭 *Proveedor:* ${f.proveedor}`)
    lineas.push(`   🏢 *Almacén:* ${f.almacenDestino}${f.deliveryEstado ? ` · ${f.deliveryEstado}` : ''}`)
    lineas.push(`   📦 *Ítems:* ${f.numItems} ítem(s) · ${fmtCant(f.totalUnidades)} und.`)
    lineas.push(`   💰 *Monto:* ${f.moneda === 'Bs' ? `Bs ${fmtCant(f.montoNativo)}` : money(f.montoNativo)}`)

    if (f.items.length > 0) {
      if (filas.length === 1) {
        lineas.push('   🛒 *Materiales / ítems por recibir:*')
        f.items.forEach((it, i) => {
          const skuTxt = it.sku && it.sku !== '—' ? ` · ${it.sku}` : ''
          const undTxt = it.unidad ? ` ${it.unidad}` : ' und.'
          lineas.push(`      ${i + 1}. ${it.nombre}${skuTxt}: *${fmtCant(it.cantidadPendiente)}${undTxt}*`)
        })
      } else {
        const resumenItems = f.items
          .slice(0, 3)
          .map((it) => `${it.nombre} (${fmtCant(it.cantidadPendiente)}${it.unidad ? ` ${it.unidad}` : ''})`)
          .join(', ')
        const resto = f.items.length > 3 ? ` y ${f.items.length - 3} más…` : ''
        lineas.push(`   🛒 _${resumenItems}${resto}_`)
      }
    }

    lineas.push('────────────────────────')
  })

  lineas.push('')
  lineas.push(`🚨 *${AVISO_WHATSAPP_POR_DEFECTO}*`)
  lineas.push('ℹ️ _Favor coordinar con el equipo de compras/logística para dar entrada oportuna en inventario._')

  return lineas.join('\n')
}

/** Mensaje de WhatsApp detallado para una orden individual pendiente por recepcionar. */
export function construirWhatsappDetallePendiente(f: FilaPendienteRecepcion, meta: MetaWhatsappPendientes): string {
  const ahora = new Date()
  const fechaStr = ahora.toLocaleDateString('es-VE', { timeZone: TZ_VE })
  const horaStr = ahora.toLocaleTimeString('es-VE', { timeZone: TZ_VE, hour: '2-digit', minute: '2-digit' })

  const lineas: string[] = []
  lineas.push(`📦 *${meta.empresa.toUpperCase()}*`)
  lineas.push(`📋 *ORDEN PENDIENTE POR RECEPCIONAR · ${f.codigo}*`)
  lineas.push(`🚨 *${AVISO_WHATSAPP_POR_DEFECTO}*`)
  lineas.push(`📅 *Fecha de emisión:* ${fechaStr} · ${horaStr}`)
  if (meta.actor) lineas.push(`👤 *Generado por:* ${meta.actor}`)
  lineas.push('')
  lineas.push('━━━━━━━━━━━━━━━━━━━━━━━━')
  lineas.push(`🔹 *${f.codigo}* (${f.estadoLabel})${f.urgente ? ' 🚨 *URGENTE*' : ''}`)
  lineas.push(`📄 *Tipo:* ${f.origenLabel}${f.codigoSolicitud ? ` · Solicitud ${f.codigoSolicitud}` : ''}`)
  lineas.push(`📅 *Montada:* ${f.fechaMontadaFmt}`)
  lineas.push(`💳 *Estado de pago:* ${f.fechaPagoFmt}`)
  lineas.push(`👤 *Analista:* ${f.analista}`)
  if (f.solicitante && f.solicitante !== '—') lineas.push(`🙋 *Solicita:* ${f.solicitante}`)
  if (f.proveedor && f.proveedor !== '—') lineas.push(`🏭 *Proveedor:* ${f.proveedor}`)
  lineas.push(`🏢 *Destino:* ${f.almacenDestino}${f.deliveryEstado ? ` · ${f.deliveryEstado}` : ''}`)
  lineas.push(`📦 *Resumen:* ${f.numItems} ítem(s) · ${fmtCant(f.totalUnidades)} und.`)
  lineas.push(`💰 *Monto total:* ${f.moneda === 'Bs' ? `Bs ${fmtCant(f.montoNativo)}` : money(f.montoNativo)}`)
  lineas.push('━━━━━━━━━━━━━━━━━━━━━━━━')

  if (f.items.length > 0) {
    lineas.push('')
    lineas.push(`🛒 *MATERIALES / ÍTEMS POR RECIBIR (${f.items.length}):*`)
    f.items.forEach((it, idx) => {
      const skuTxt = it.sku && it.sku !== '—' ? ` · ${it.sku}` : ''
      const undTxt = it.unidad ? ` ${it.unidad}` : ' und.'
      const subTxt = it.subtotalUsd > 0 ? ` · ${money(it.subtotalUsd)}` : ''
      lineas.push(`${idx + 1}. *${it.nombre}*${skuTxt} — *${fmtCant(it.cantidadPendiente)}${undTxt}*${subTxt}`)
    })
  }

  lineas.push('')
  lineas.push(`🚨 *${AVISO_WHATSAPP_POR_DEFECTO}*`)
  lineas.push('ℹ️ _Favor indicar estatus de entrega para coordinar su recepción oportuna en almacén._')

  return lineas.join('\n')
}
