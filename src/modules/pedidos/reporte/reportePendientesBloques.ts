/* ============================================================
   La Cantera · Compras y Cuentas Pendientes por Pagar (3 bloques)
   Clonado y adaptado desde MGG (reportePendientesBloques.ts)

   Formato institucional de 3 bloques (Excel, PDF + fichas, CSV):
     1. COMPRAS DIRECTAS
     2. ÓRDENES DE COMPRA (OC)
     3. CUENTAS POR PAGAR (CRÉDITOS) Y SERVICIOS
   Oculta automáticamente los bloques vacíos y permite separar:
     Todas · Solo Compras · Solo Servicios.
   ============================================================ */

import { BANCOS_VE } from '@/shared/lib/bancos'
import { EMPRESA } from '@/lib/empresa'
import { logoComoImagen } from '@/lib/ficha/logo'
import { pdfSafe } from '@/shared/lib/pdfSafe'
import { previewExcelArchivo, previewPdf } from '@/shared/lib/reportePreview'
import type { Orden } from '@/lib/api/pedidos'
import { montoAPagar, type PagoMetodo } from '@/lib/pagos'
import { quienSolicita } from '@/lib/pedidos'
import type { CuentaCreditoCompras, FilaReporteCompras } from './comprasMoldeable'
import { agregarFichasComprasPdf, cargarFichasCompras, type FichaCompraReporte } from './fichasComprasReporte'

type Registro = Record<string, unknown>
type Origen = 'oc' | 'cd' | 'sd'

export interface FilaBloquePendiente {
  bloque: 'directas' | 'ordenes' | 'cuentas_pagar'
  item: number
  codigo: string
  solicitudCodigo: string
  fechaSolicitud: string
  diasDeuda: number | null
  solicitante: string
  proveedor: string
  finalidad: string
  notas: string
  infoCuenta: string
  monedaPago: string
  estado: string
  montoUsd: number
  montoBs: number
}

export type AlcancePendientesBloques = 'todas' | 'compras' | 'servicios'

export interface DatosPendientesBloques {
  generadoEn: string
  tasaBcv: number
  alcance?: AlcancePendientesBloques
  tituloReporte?: string
  empresaNombre?: string
  empresaRif?: string
  directas: FilaBloquePendiente[]
  ordenes: FilaBloquePendiente[]
  cuentasPagar: FilaBloquePendiente[]
  fichas?: FichaCompraReporte[]
  totales: {
    directasUsd: number
    directasBs: number
    ordenesUsd: number
    ordenesBs: number
    cuentasPagarUsd: number
    cuentasPagarBs: number
    generalUsd: number
    generalBs: number
  }
}

const round2 = (n: number) => Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100
const fmtNum = (n: number) => (Number(n) || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtUsd = (n: number) => `$ ${fmtNum(n)}`
const fmtBs = (n: number) => `Bs ${fmtNum(n)}`
const fmtTasa = (t: number) => t.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
const hoyStr = () => new Date().toISOString().slice(0, 10)

export function ahoraVE(): string {
  return new Date().toLocaleString('es-VE', {
    timeZone: 'America/Caracas',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function fmtFechaVE(iso?: string | null): string {
  if (!iso) return ''
  const s = String(iso).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-')
    return `${d}/${m}/${y}`
  }
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return s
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

export function calcularDiasDeuda(fechaIso?: string | null, hoyMs = Date.now()): number | null {
  if (!fechaIso) return null
  const s = String(fechaIso).trim()
  const base = /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00Z` : s
  const t = new Date(base).getTime()
  if (!Number.isFinite(t)) return null
  return Math.max(0, Math.floor((hoyMs - t) / 86_400_000))
}

function nombreBanco(codigo?: string | null): string {
  const c = String(codigo ?? '').trim()
  if (!c) return ''
  const b = BANCOS_VE.find((x) => x.codigo === c)
  return b ? `${b.nombre} (${b.codigo})` : c
}

function docIdentidad(valor?: string | null, rifProv?: string | null): string {
  const raw = String(valor ?? '').trim() || String(rifProv ?? '').trim()
  if (!raw) return ''
  const clean = raw.toUpperCase().replace(/[\s.]/g, '')
  const m = /^([VEJGPC])?-?(\d+)-?(\d)?$/.exec(clean)
  if (!m) return raw
  const dig = m[2] + (m[3] ?? '')
  const letra = m[1] ?? (dig.length <= 8 ? 'V' : 'J')
  if (dig.length === 9) return `RIF ${letra}-${dig.slice(0, 8)}-${dig.slice(8)}`
  if (letra === 'V' || letra === 'E') return `CI ${letra}-${dig}`
  if (letra === 'P') return `P-${dig}`
  return `RIF ${letra}-${dig}`
}

export function formatearInfoCuenta(metodos: PagoMetodo[] | null | undefined, rifProv?: string | null): string {
  const lista = metodos ?? []
  if (!lista.length) return ''
  return lista
    .map((m) => {
      const d = (m.datos ?? {}) as Record<string, string>
      const partes: string[] = []
      if (m.metodo === 'transferencia') {
        if (d.cuenta) partes.push(d.cuenta.trim())
        if (d.nombre) partes.push(d.nombre.trim())
        const doc = docIdentidad(d.ci, rifProv)
        if (doc) partes.push(doc)
        if (d.banco) partes.push(nombreBanco(d.banco))
      } else if (m.metodo === 'pago_movil') {
        partes.push('Pago móvil')
        if (d.banco) partes.push(nombreBanco(d.banco))
        const doc = docIdentidad(d.ci_rif, rifProv)
        if (doc) partes.push(doc)
        if (d.telefono) partes.push(d.telefono.trim())
      } else if (m.metodo === 'zelle') {
        partes.push('Zelle')
        if (d.nombre) partes.push(d.nombre.trim())
        if (d.email) partes.push(d.email.trim())
      } else if (m.metodo === 'binance_usdt') {
        partes.push('Binance/USDT')
        if (d.email_o_id) partes.push(d.email_o_id.trim())
      } else {
        partes.push(m.metodo.replaceAll('_', ' '))
      }
      return partes.filter(Boolean).join(' · ')
    })
    .filter(Boolean)
    .join(' / ')
}

export function resolverMonedaPago(
  metodos: PagoMetodo[] | null | undefined,
  monedaOrden?: string | null,
  pagoEnDivisa?: boolean | null,
): string {
  const lista = metodos ?? []
  if (lista.length) {
    const mons = Array.from(
      new Set(
        lista.map((m) => {
          if (m.metodo === 'binance_usdt') return 'USDT'
          if (m.metodo === 'pago_movil' || m.metodo === 'transferencia') {
            return String(m.moneda || 'Bs').toUpperCase() === 'BS' ? 'Bs (BCV)' : String(m.moneda || 'Bs')
          }
          if (m.metodo === 'zelle' || m.metodo === 'divisas_efectivo') return 'USD'
          return String(m.moneda || monedaOrden || 'USD')
        }),
      ),
    )
    return mons.join(' / ')
  }
  if (pagoEnDivisa) return 'USD (Divisa)'
  const m = String(monedaOrden ?? 'USD').trim().toUpperCase()
  if (m === 'BS') return 'Bs'
  return m || 'USD'
}

function extraerReferencia(id: string): { origen: Origen; idNum: number } | null {
  const m = /^(?:cred-)?(oc|oci|cd|sd)-(\d+)(?:-\d+)?$/i.exec(id)
  if (!m) return null
  const origen = (m[1].toLowerCase() === 'oci' ? 'oc' : m[1].toLowerCase()) as Origen
  const idNum = Number(m[2])
  return Number.isInteger(idNum) && idNum > 0 ? { origen, idNum } : null
}

async function buscarLotes<T>(tabla: string, campo: string, valores: number[], columnas = '*'): Promise<T[]> {
  const unicos = [...new Set(valores.filter((v) => Number.isInteger(v) && v > 0))]
  if (!unicos.length) return []
  const { supabase } = await import('@/lib/supabase')
  const out: T[] = []
  for (let i = 0; i < unicos.length; i += 30) {
    const { data, error } = await supabase.from(tabla).select(columnas).in(campo, unicos.slice(i, i + 30))
    if (error) continue
    out.push(...((data ?? []) as unknown as T[]))
  }
  return out
}

export function armarBloquesPendientesPuro(
  filas: readonly FilaReporteCompras[],
  creditos: readonly CuentaCreditoCompras[],
  tasaBcv: number,
  extras?: {
    ordenesMap?: Map<number, Orden>
    directasMap?: Map<number, Registro>
    serviciosMap?: Map<number, Registro>
    proveedoresMap?: Map<number, { nombre: string; rif?: string | null }>
    padresCodigoMap?: Map<number, string>
    hoyMs?: number
  },
): DatosPendientesBloques {
  const tasa = Number(tasaBcv) || 0
  const hoyMs = extras?.hoyMs ?? Date.now()
  const ordenesMap = extras?.ordenesMap ?? new Map<number, Orden>()
  const directasMap = extras?.directasMap ?? new Map<number, Registro>()
  const serviciosMap = extras?.serviciosMap ?? new Map<number, Registro>()
  const proveedoresMap = extras?.proveedoresMap ?? new Map<number, { nombre: string; rif?: string | null }>()
  const padresCodigoMap = extras?.padresCodigoMap ?? new Map<number, string>()
  const credIds = new Set(creditos.map((c) => c.id.replace(/^cred-/, '')))
  const credByBase = new Map(creditos.map((c) => [c.id.replace(/^cred-/, ''), c]))

  const unicasMap = new Map<string, FilaReporteCompras>()
  for (const f of filas) {
    const baseId = f.id.replace(/^cred-/, '').replace(/-\d+$/, '')
    if (!unicasMap.has(baseId)) unicasMap.set(baseId, f)
  }
  for (const c of creditos) {
    const baseId = c.id.replace(/^cred-/, '')
    if (!unicasMap.has(baseId)) {
      unicasMap.set(baseId, {
        id: c.id,
        ambito: 'creditos',
        tipo_compra: c.tipo === 'OS' ? 'servicio' : 'orden',
        fecha: c.fecha,
        codigo: c.codigo,
        departamento: c.departamento,
        proveedor: c.proveedor,
        estado: 'cuenta_abierta',
        estado_rotulo: 'Cuenta abierta (Crédito)',
        clase_estado: 'pendiente',
        categoria: '',
        categoria_gasto: null,
        nombre_item: '',
        cantidad: null,
        moneda_original: c.moneda_original,
        monto_original: c.saldo_usd,
        monto_usd: c.saldo_usd,
        monto_bs: c.saldo_bs,
        pagado_usd: 0,
        pagado_bs: 0,
      })
    }
  }

  const directas: FilaBloquePendiente[] = []
  const ordenes: FilaBloquePendiente[] = []
  const cuentasPagar: FilaBloquePendiente[] = []

  const ordenadas = [...unicasMap.values()].sort(
    (a, b) => (a.fecha || '').localeCompare(b.fecha || '') || a.codigo.localeCompare(b.codigo, 'es', { numeric: true }),
  )

  for (const f of ordenadas) {
    const baseId = f.id.replace(/^cred-/, '').replace(/-\d+$/, '')
    const ref = extraerReferencia(f.id)
    const o = ref?.origen === 'oc' ? ordenesMap.get(ref.idNum) : undefined
    const cd = ref?.origen === 'cd' ? directasMap.get(ref.idNum) : undefined
    const sd = ref?.origen === 'sd' ? serviciosMap.get(ref.idNum) : undefined

    const esDirecta = f.tipo_compra === 'directa'
    const esServicio = f.tipo_compra === 'servicio' || /^CS-|^OS-|^SD-/i.test(f.codigo)
    const esCredito = f.ambito === 'creditos' || f.estado === 'cuenta_abierta' || credIds.has(baseId)
    const credObj = credByBase.get(baseId)

    const monedaPago = resolverMonedaPago(
      (o?.metodo_pago ?? (sd?.metodo_pago as PagoMetodo[] | null)) ?? null,
      o?.moneda ?? f.moneda_original,
      o?.pago_en_divisa,
    )

    const provId = o?.proveedor_id ?? (Number(cd?.proveedor_id || sd?.proveedor_id) || undefined)
    const provObj = provId ? proveedoresMap.get(provId) : undefined
    const infoCuenta =
      formatearInfoCuenta((o?.metodo_pago ?? (sd?.metodo_pago as PagoMetodo[] | null)) ?? null, provObj?.rif) ||
      (esCredito ? 'Cuenta a crédito abierta' : '')

    let importeUsd = credObj
      ? credObj.saldo_usd
      : o
        ? Math.max(0, round2(montoAPagar(o) - (Number(o.abonado_total) || 0)))
        : Math.max(0, round2((f.monto_usd || 0) - (f.pagado_usd || 0)))
    if (importeUsd <= 0 && f.monto_usd > 0) importeUsd = round2(f.monto_usd)
    const importeBs = tasa > 0 ? round2(importeUsd * tasa) : round2(credObj?.saldo_bs ?? f.monto_bs ?? 0)

    const solCod =
      o?.parent_orden_id != null
        ? padresCodigoMap.get(o.parent_orden_id) ?? ''
        : o && o.codigo !== f.codigo
          ? o.codigo
          : ''

    const fechaRaw = o?.creado_en ?? (cd?.creada_en as string | undefined) ?? (sd?.creado_en as string | undefined) ?? f.fecha
    const persona = (o ? quienSolicita(o) : null) ?? f.solicitante_nombre ?? ''
    const depto = o?.unidad_solicitante ?? f.departamento ?? ''
    const solicitante = [
      persona.trim().toUpperCase(),
      depto && depto !== 'Sin departamento asignado' && depto.toUpperCase() !== persona.trim().toUpperCase()
        ? depto.trim().toUpperCase()
        : '',
    ]
      .filter(Boolean)
      .join(' · ')

    const finalidad = String(o?.finalidad || o?.motivo || f.finalidad_servicio || sd?.descripcion || '').trim()
    const notas = [String(o?.notas || f.nota_oc || sd?.nota || f.notas || '').trim()].filter(Boolean).join(' · ')

    const bloque: FilaBloquePendiente['bloque'] = esDirecta
      ? 'directas'
      : esCredito || esServicio
        ? 'cuentas_pagar'
        : 'ordenes'

    const filaOut: FilaBloquePendiente = {
      bloque,
      item: 0,
      codigo: f.codigo,
      solicitudCodigo: solCod,
      fechaSolicitud: fmtFechaVE(fechaRaw),
      diasDeuda: bloque === 'cuentas_pagar' ? calcularDiasDeuda(fechaRaw, hoyMs) : null,
      solicitante: solicitante || '—',
      proveedor: (provObj?.nombre || f.proveedor || 'Sin proveedor registrado').trim(),
      finalidad: finalidad || '—',
      notas: notas || '—',
      infoCuenta: infoCuenta || '—',
      monedaPago,
      estado: f.estado_rotulo || f.estado || 'Pendiente',
      montoUsd: importeUsd,
      montoBs: importeBs,
    }

    if (bloque === 'directas') {
      filaOut.item = directas.length + 1
      directas.push(filaOut)
    } else if (bloque === 'ordenes') {
      filaOut.item = ordenes.length + 1
      ordenes.push(filaOut)
    } else {
      filaOut.item = cuentasPagar.length + 1
      cuentasPagar.push(filaOut)
    }
  }

  const sumUsd = (arr: FilaBloquePendiente[]) => round2(arr.reduce((a, x) => a + x.montoUsd, 0))
  const sumBs = (arr: FilaBloquePendiente[]) => round2(arr.reduce((a, x) => a + x.montoBs, 0))

  const directasUsd = sumUsd(directas)
  const directasBs = sumBs(directas)
  const ordenesUsd = sumUsd(ordenes)
  const ordenesBs = sumBs(ordenes)
  const cuentasPagarUsd = sumUsd(cuentasPagar)
  const cuentasPagarBs = sumBs(cuentasPagar)

  return {
    generadoEn: ahoraVE(),
    tasaBcv: tasa,
    directas,
    ordenes,
    cuentasPagar,
    totales: {
      directasUsd,
      directasBs,
      ordenesUsd,
      ordenesBs,
      cuentasPagarUsd,
      cuentasPagarBs,
      generalUsd: round2(directasUsd + ordenesUsd + cuentasPagarUsd),
      generalBs: round2(directasBs + ordenesBs + cuentasPagarBs),
    },
  }
}

export async function cargarDatosPendientesBloques(
  filas: readonly FilaReporteCompras[],
  creditos: readonly CuentaCreditoCompras[],
  tasaBcv: number,
  opts?: {
    alcance?: AlcancePendientesBloques
    incluirFichas?: boolean
    empresaNombre?: string
    empresaRif?: string
  },
): Promise<DatosPendientesBloques> {
  const alcance: AlcancePendientesBloques = opts?.alcance ?? 'todas'
  const filasAlcance =
    alcance === 'compras'
      ? filas.filter((f) => f.tipo_compra !== 'servicio' && !/^CS-|^OS-|^SD-/i.test(f.codigo))
      : alcance === 'servicios'
        ? filas.filter((f) => f.tipo_compra === 'servicio' || /^CS-|^OS-|^SD-/i.test(f.codigo))
        : filas
  const creditosAlcance =
    alcance === 'compras'
      ? creditos.filter((c) => c.tipo !== 'OS')
      : alcance === 'servicios'
        ? creditos.filter((c) => c.tipo === 'OS')
        : creditos

  const refs = [...filasAlcance.map((f) => f.id), ...creditosAlcance.map((c) => c.id)]
    .map(extraerReferencia)
    .filter((r): r is { origen: Origen; idNum: number } => Boolean(r))
  const idsPor = (o: Origen) => refs.filter((r) => r.origen === o).map((r) => r.idNum)

  const [ordenes, directas, servicios] = await Promise.all([
    buscarLotes<Orden>('compras_ordenes', 'id', idsPor('oc')),
    buscarLotes<Registro>('ordenes_compra', 'id', idsPor('cd')),
    buscarLotes<Registro>('compras_servicios_directos', 'id', idsPor('sd')),
  ])

  const padreIds = ordenes.map((o) => o.parent_orden_id).filter((v): v is number => v != null && v > 0)
  const provIds = ordenes.map((o) => o.proveedor_id).filter((v): v is number => v != null && v > 0)

  const [padres, proveedores] = await Promise.all([
    buscarLotes<{ id: number; codigo: string }>('compras_ordenes', 'id', padreIds, 'id,codigo'),
    buscarLotes<{ id: number; nombre: string; rif?: string | null }>('proveedores', 'id', provIds, 'id,nombre,rif'),
  ])

  const base = armarBloquesPendientesPuro(filasAlcance, creditosAlcance, tasaBcv, {
    ordenesMap: new Map(ordenes.map((o) => [o.id, o])),
    directasMap: new Map(directas.map((r) => [Number(r.id), r])),
    serviciosMap: new Map(servicios.map((r) => [Number(r.id), r])),
    proveedoresMap: new Map(proveedores.map((p) => [p.id, p])),
    padresCodigoMap: new Map(padres.map((p) => [p.id, p.codigo])),
  })

  const tituloReporte =
    alcance === 'compras'
      ? 'PENDIENTES POR PAGAR · SOLO COMPRAS'
      : alcance === 'servicios'
        ? 'PENDIENTES POR PAGAR · SOLO SERVICIOS'
        : 'COMPRAS Y CUENTAS PENDIENTES POR PAGAR'

  let fichas: FichaCompraReporte[] = []
  if (opts?.incluirFichas) {
    const idsFichas = Array.from(new Set([...filasAlcance.map((f) => f.id), ...creditosAlcance.map((c) => c.id.replace(/^cred-/, ''))]))
    if (idsFichas.length) {
      try {
        fichas = await cargarFichasCompras(idsFichas, creditosAlcance, { tasaBcv })
      } catch {
        fichas = []
      }
    }
  }

  return {
    ...base,
    alcance,
    tituloReporte,
    empresaNombre: opts?.empresaNombre || EMPRESA.razonSocial,
    empresaRif: opts?.empresaRif || EMPRESA.rif,
    fichas,
  }
}

export async function construirPendientesBloquesExcel(datos: DatosPendientesBloques): Promise<ArrayBuffer> {
  const { default: ExcelJS } = await import('exceljs')
  const empNombre = datos.empresaNombre || EMPRESA.razonSocial
  const empRif = datos.empresaRif || EMPRESA.rif
  const wb = new ExcelJS.Workbook()
  wb.creator = empNombre
  wb.created = new Date()

  const ws = wb.addWorksheet('Pendientes por Pagar', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    views: [{ showGridLines: true }],
  })

  ws.columns = [
    { width: 6 },
    { width: 18 },
    { width: 18 },
    { width: 12 },
    { width: 24 },
    { width: 28 },
    { width: 30 },
    { width: 34 },
    { width: 30 },
    { width: 14 },
    { width: 18 },
    { width: 15 },
    { width: 18 },
  ]

  ws.mergeCells('A1:M1')
  ws.getCell('A1').value = `${empNombre}  ·  RIF ${empRif}`
  ws.getCell('A1').font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FF8C2F1F' } }

  ws.mergeCells('A2:M2')
  ws.getCell('A2').value = datos.tituloReporte || 'COMPRAS Y CUENTAS PENDIENTES POR PAGAR'
  ws.getCell('A2').font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF1E293B' } }

  ws.mergeCells('A3:F3')
  ws.getCell('A3').value = `Tasa BCV del día: ${datos.tasaBcv > 0 ? `Bs ${fmtTasa(datos.tasaBcv)} / $` : 'No registrada'}`
  ws.getCell('A3').font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF475569' } }

  ws.mergeCells('G3:M3')
  ws.getCell('G3').value = `Fecha y hora de generación: ${datos.generadoEn}`
  ws.getCell('G3').font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF475569' } }
  ws.getCell('G3').alignment = { horizontal: 'right' }

  let row = 5

  const escribirBloque = (
    titulo: string,
    filas: FilaBloquePendiente[],
    subtotalLabel: string,
    subUsd: number,
    subBs: number,
    colorHeader: string,
    mostrarDias: boolean,
  ) => {
    ws.mergeCells(row, 1, row, 13)
    const tCell = ws.getCell(row, 1)
    tCell.value = titulo
    tCell.font = { name: 'Arial', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } }
    tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colorHeader } }
    ws.getRow(row).height = 22
    row++

    const headers = [
      '#',
      'CÓDIGO (OC / SP)',
      'FECHA DE SOLICITUD',
      mostrarDias ? 'DÍAS DE DEUDA' : 'REFERENCIA SP',
      'SOLICITANTE',
      'PROVEEDOR',
      'FINALIDAD / DETALLE',
      'NOTAS',
      'INFORMACIÓN CTA',
      'MONEDA DE PAGO',
      'ESTADO',
      'MONTO ($)',
      'MONTO (Bs)',
    ]
    const hr = ws.getRow(row)
    hr.height = 22
    headers.forEach((h, i) => {
      const c = hr.getCell(i + 1)
      c.value = h
      c.font = { name: 'Arial', size: 8.5, bold: true, color: { argb: 'FF1E293B' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
      c.alignment = {
        horizontal: i >= 11 ? 'right' : i === 0 || i === 3 || i === 9 ? 'center' : 'left',
        vertical: 'middle',
        wrapText: true,
      }
    })
    row++

    filas.forEach((f, idx) => {
      const r = ws.getRow(row++)
      const codTxt = f.solicitudCodigo ? `${f.codigo} (${f.solicitudCodigo})` : f.codigo
      const vals: (string | number)[] = [
        f.item,
        codTxt,
        f.fechaSolicitud || '—',
        mostrarDias ? (f.diasDeuda != null ? `${f.diasDeuda} d.` : '—') : f.solicitudCodigo || '—',
        f.solicitante,
        f.proveedor,
        f.finalidad,
        f.notas,
        f.infoCuenta,
        f.monedaPago,
        f.estado,
        f.montoUsd,
        f.montoBs,
      ]
      vals.forEach((v, i) => {
        const c = r.getCell(i + 1)
        c.value = v
        if (i === 11) c.numFmt = '"$"#,##0.00'
        if (i === 12) c.numFmt = '"Bs "#,##0.00'
        c.font = { name: 'Arial', size: 8.5, bold: i === 1 || i === 11, color: { argb: 'FF1E293B' } }
        c.alignment = {
          horizontal: i >= 11 ? 'right' : i === 0 || i === 3 || i === 9 ? 'center' : 'left',
          vertical: 'middle',
          wrapText: true,
        }
        if (idx % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF6F0' } }
      })
    })

    const sr = ws.getRow(row++)
    sr.height = 20
    ws.mergeCells(row - 1, 1, row - 1, 11)
    sr.getCell(1).value = `${subtotalLabel} (${filas.length})`
    sr.getCell(1).alignment = { horizontal: 'right', vertical: 'middle' }
    sr.getCell(12).value = subUsd
    sr.getCell(12).numFmt = '"$"#,##0.00'
    sr.getCell(13).value = subBs
    sr.getCell(13).numFmt = '"Bs "#,##0.00'
    for (let k = 1; k <= 13; k++) {
      sr.getCell(k).font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF1E293B' } }
      sr.getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
    }
    row += 1
  }

  const bloquesExcel = [
    { titulo: 'COMPRAS DIRECTAS', filas: datos.directas, subLabel: 'SUBTOTAL COMPRAS DIRECTAS', subUsd: datos.totales.directasUsd, subBs: datos.totales.directasBs, color: 'FF334155', mostrarDias: false },
    { titulo: 'ÓRDENES DE COMPRA (OC)', filas: datos.ordenes, subLabel: 'SUBTOTAL ÓRDENES DE COMPRA', subUsd: datos.totales.ordenesUsd, subBs: datos.totales.ordenesBs, color: 'FF8C2F1F', mostrarDias: false },
    { titulo: 'CUENTAS POR PAGAR (CP) Y SERVICIOS', filas: datos.cuentasPagar, subLabel: 'SUBTOTAL CUENTAS POR PAGAR Y SERVICIOS', subUsd: datos.totales.cuentasPagarUsd, subBs: datos.totales.cuentasPagarBs, color: 'FFB91C1C', mostrarDias: true },
  ].filter((b) => b.filas.length > 0)

  bloquesExcel.forEach((b, idx) => {
    escribirBloque(`${idx + 1}. ${b.titulo}`, b.filas, b.subLabel, b.subUsd, b.subBs, b.color, b.mostrarDias)
  })

  const gr = ws.getRow(row)
  gr.height = 24
  ws.mergeCells(row, 1, row, 11)
  gr.getCell(1).value = 'TOTAL GENERAL PENDIENTE POR PAGAR'
  gr.getCell(1).alignment = { horizontal: 'right', vertical: 'middle' }
  gr.getCell(12).value = datos.totales.generalUsd
  gr.getCell(12).numFmt = '"$"#,##0.00'
  gr.getCell(13).value = datos.totales.generalBs
  gr.getCell(13).numFmt = '"Bs "#,##0.00'
  for (let k = 1; k <= 13; k++) {
    gr.getCell(k).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF15803D' } }
    gr.getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } }
  }

  return (await wb.xlsx.writeBuffer()) as ArrayBuffer
}

export async function descargarPendientesBloquesExcel(datos: DatosPendientesBloques): Promise<void> {
  const bytes = await construirPendientesBloquesExcel(datos)
  await previewExcelArchivo(bytes, `compras-pendientes-por-pagar-${hoyStr()}.xlsx`)
}

export async function construirPendientesBloquesPdf(datos: DatosPendientesBloques) {
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    logoComoImagen(256, false).catch(() => ''),
  ])
  const empNombre = datos.empresaNombre || EMPRESA.razonSocial
  const empRif = datos.empresaRif || EMPRESA.rif
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const M = 22
  const uw = pageW - M * 2
  const MARCA: [number, number, number] = [140, 47, 31]
  const PIZARRA: [number, number, number] = [30, 41, 59]
  const GRIS: [number, number, number] = [100, 116, 139]
  const BORDE: [number, number, number] = [203, 213, 225]

  const encabezado = () => {
    const caja = 32
    if (logo) doc.addImage(logo, 'PNG', M, M - 4, caja, caja)
    const x = logo ? M + caja + 10 : M
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...PIZARRA)
    doc.text(pdfSafe(empNombre), x, M + 9)
    doc.setFont('helvetica', 'normal').setFontSize(7.8).setTextColor(...GRIS)
    doc.text(pdfSafe(`RIF: ${empRif} · Compras y Cuentas Pendientes por Pagar`), x, M + 20)

    doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(...MARCA)
    doc.text(pdfSafe(datos.tituloReporte || 'COMPRAS Y CUENTAS PENDIENTES POR PAGAR'), pageW - M, M + 9, { align: 'right' })
    doc.setFont('helvetica', 'normal').setFontSize(7.6).setTextColor(...GRIS)
    doc.text(
      pdfSafe(`Generado: ${datos.generadoEn}${datos.tasaBcv > 0 ? `  ·  Tasa BCV: Bs ${fmtTasa(datos.tasaBcv)}/$` : ''}`),
      pageW - M,
      M + 20,
      { align: 'right' },
    )
    doc.setDrawColor(...MARCA).setLineWidth(1.4).line(M, M + 29, pageW - M, M + 29)
  }

  encabezado()
  let y = M + 38

  const bloquesPdf = [
    { titulo: 'COMPRAS DIRECTAS', kpiTitulo: 'COMPRAS DIRECTAS', filas: datos.directas, subLabel: 'SUBTOTAL COMPRAS DIRECTAS', subUsd: datos.totales.directasUsd, subBs: datos.totales.directasBs, kpiUnidad: 'reg.', color: [51, 65, 85] as [number, number, number], mostrarDias: false },
    { titulo: 'ÓRDENES DE COMPRA (OC)', kpiTitulo: 'ÓRDENES DE COMPRA', filas: datos.ordenes, subLabel: 'SUBTOTAL ÓRDENES DE COMPRA', subUsd: datos.totales.ordenesUsd, subBs: datos.totales.ordenesBs, kpiUnidad: 'OC', color: MARCA, mostrarDias: false },
    { titulo: 'CUENTAS POR PAGAR (CP) Y SERVICIOS', kpiTitulo: 'CUENTAS POR PAGAR / SERV.', filas: datos.cuentasPagar, subLabel: 'SUBTOTAL CUENTAS POR PAGAR Y SERVICIOS', subUsd: datos.totales.cuentasPagarUsd, subBs: datos.totales.cuentasPagarBs, kpiUnidad: 'CP/CS', color: [185, 28, 28] as [number, number, number], mostrarDias: true },
  ].filter((b) => b.filas.length > 0)

  const kpis: [string, string, string, [number, number, number]][] = [
    ...bloquesPdf.map((b, idx): [string, string, string, [number, number, number]] => [
      `${idx + 1}. ${b.kpiTitulo}`,
      fmtUsd(b.subUsd),
      `${b.filas.length} ${b.kpiUnidad} · ${fmtBs(b.subBs)}`,
      b.color,
    ]),
    ['TOTAL PENDIENTE POR PAGAR', fmtUsd(datos.totales.generalUsd), `${datos.directas.length + datos.ordenes.length + datos.cuentasPagar.length} op. · ${fmtBs(datos.totales.generalBs)}`, [21, 128, 61]],
  ]
  const kw = (uw - 8 * Math.max(0, kpis.length - 1)) / Math.max(1, kpis.length)
  kpis.forEach(([lbl, val, sub, accent], i) => {
    const kx = M + i * (kw + 8)
    doc.setFillColor(250, 247, 245).setDrawColor(...BORDE).setLineWidth(0.5)
    doc.roundedRect(kx, y, kw, 40, 4, 4, 'FD')
    doc.setFillColor(...accent).rect(kx + 2, y, kw - 4, 2.5, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(...GRIS)
    doc.text(pdfSafe(lbl), kx + 7, y + 12)
    doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(...PIZARRA)
    doc.text(pdfSafe(val), kx + 7, y + 25)
    doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(...GRIS)
    doc.text(pdfSafe(sub), kx + 7, y + 35)
  })
  y += 50

  const renderBloque = (
    titulo: string,
    filas: FilaBloquePendiente[],
    subLabel: string,
    subUsd: number,
    subBs: number,
    colorHead: [number, number, number],
    mostrarDias: boolean,
  ) => {
    if (y > pageH - 85) {
      doc.addPage()
      encabezado()
      y = M + 40
    }
    doc.setFillColor(...colorHead).rect(M, y, 3.5, 13, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...PIZARRA)
    doc.text(pdfSafe(`${titulo} (${filas.length})`), M + 8, y + 10)
    y += 17

    const head = [[
      '#',
      'Código (OC / SP)',
      'Fecha sol.',
      ...(mostrarDias ? ['Días'] : []),
      'Solicitante',
      'Proveedor',
      'Finalidad / Notas',
      'Información CTA',
      'Moneda',
      'Estado',
      'Monto ($)',
      'Monto (Bs)',
    ]]
    const body: Array<Array<string | { content: string; colSpan?: number; styles?: Record<string, unknown> }>> = filas.map((f) => [
      String(f.item),
      pdfSafe(f.solicitudCodigo ? `${f.codigo}\n${f.solicitudCodigo}` : f.codigo),
      pdfSafe(f.fechaSolicitud || '—'),
      ...(mostrarDias ? [f.diasDeuda != null ? `${f.diasDeuda}d` : '—'] : []),
      pdfSafe(f.solicitante),
      pdfSafe(f.proveedor),
      pdfSafe([f.finalidad !== '—' ? f.finalidad : '', f.notas !== '—' ? f.notas : ''].filter(Boolean).join(' · ') || '—'),
      pdfSafe(f.infoCuenta),
      pdfSafe(f.monedaPago),
      pdfSafe(f.estado),
      fmtUsd(f.montoUsd),
      fmtBs(f.montoBs),
    ])

    const colSpanSub = head[0].length - 2
    body.push([
      { content: pdfSafe(`${subLabel} (${filas.length})`), colSpan: colSpanSub, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'right' } },
      { content: fmtUsd(subUsd), styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'right' } },
      { content: fmtBs(subBs), styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'right' } },
    ])

    autoTable(doc, {
      startY: y,
      margin: { top: M + 38, left: M, right: M, bottom: 26 },
      head,
      body,
      theme: 'grid',
      styles: { fontSize: 6.4, cellPadding: 2.5, textColor: PIZARRA, lineColor: BORDE, lineWidth: 0.25, overflow: 'linebreak', valign: 'middle' },
      headStyles: { fillColor: colorHead, textColor: 255, fontStyle: 'bold', fontSize: 6.6 },
      alternateRowStyles: { fillColor: [250, 246, 240] },
      columnStyles: {
        0: { cellWidth: 18, halign: 'center' },
        1: { cellWidth: 58, fontStyle: 'bold' },
        2: { cellWidth: 46, halign: 'center' },
        ...(mostrarDias ? { 3: { cellWidth: 26, halign: 'center', fontStyle: 'bold' } } : {}),
        [head[0].length - 4]: { cellWidth: 42, halign: 'center' },
        [head[0].length - 3]: { cellWidth: 48, halign: 'center' },
        [head[0].length - 2]: { cellWidth: 52, halign: 'right', fontStyle: 'bold' },
        [head[0].length - 1]: { cellWidth: 62, halign: 'right' },
      },
      didDrawPage: () => encabezado(),
    })
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12
  }

  bloquesPdf.forEach((b, idx) => {
    renderBloque(`${idx + 1}. ${b.titulo}`, b.filas, b.subLabel, b.subUsd, b.subBs, b.color, b.mostrarDias)
  })

  if (y > pageH - 45) {
    doc.addPage()
    encabezado()
    y = M + 40
  }
  doc.setFillColor(240, 253, 244).setDrawColor(21, 128, 61).setLineWidth(0.8)
  doc.roundedRect(M, y, uw, 24, 3, 3, 'FD')
  doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(21, 128, 61)
  doc.text('TOTAL GENERAL PENDIENTE POR PAGAR', M + 10, y + 15.5)
  doc.text(pdfSafe(`${fmtUsd(datos.totales.generalUsd)}   ·   ${fmtBs(datos.totales.generalBs)}`), pageW - M - 10, y + 15.5, { align: 'right' })

  if (datos.fichas?.length) {
    agregarFichasComprasPdf(
      doc,
      autoTable,
      datos.fichas,
      M,
      { nombre: empNombre, rif: empRif },
      { NARANJA: MARCA, VERDE: [21, 128, 61], TINTA: PIZARRA, BORDE },
      logo ? { ancho: 32, dibujar: (lx, ly) => doc.addImage(logo, 'PNG', lx, ly, 32, 32) } : undefined,
      y + 30,
    )
  }

  const pags = doc.getNumberOfPages()
  for (let p = 1; p <= pags; p++) {
    doc.setPage(p)
    doc.setDrawColor(...BORDE).setLineWidth(0.4).line(M, pageH - 18, pageW - M, pageH - 18)
    doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...GRIS)
    doc.text(pdfSafe(`${empNombre} · Compras y Cuentas Pendientes por Pagar`), M, pageH - 8)
    doc.text(`Página ${p} / ${pags}`, pageW - M, pageH - 8, { align: 'right' })
  }
  return doc
}

export async function mostrarPendientesBloquesPdf(datos: DatosPendientesBloques): Promise<void> {
  const doc = await construirPendientesBloquesPdf(datos)
  previewPdf(doc, `compras-pendientes-por-pagar-${hoyStr()}.pdf`)
}

export function construirPendientesBloquesCsv(datos: DatosPendientesBloques): string {
  const esc = (v: unknown) => {
    let s = String(v ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return s.includes(';') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s
  }
  const header = [
    'Bloque',
    '#',
    'Código',
    'Solicitud (SP/SS)',
    'Fecha de solicitud',
    'Días de deuda',
    'Solicitante',
    'Proveedor',
    'Finalidad / Detalle',
    'Notas',
    'Información CTA',
    'Moneda de pago',
    'Estado',
    'Monto ($)',
    'Monto (Bs)',
  ]
  const bloques: [string, FilaBloquePendiente[]][] = [
    ['1. COMPRAS DIRECTAS', datos.directas],
    ['2. ÓRDENES DE COMPRA (OC)', datos.ordenes],
    ['3. CUENTAS POR PAGAR (CP) Y SERVICIOS', datos.cuentasPagar],
  ]
  const lineas = [header.map(esc).join(';')]
  for (const [tit, arr] of bloques) {
    for (const f of arr) {
      lineas.push(
        [
          esc(tit),
          String(f.item),
          esc(f.codigo),
          esc(f.solicitudCodigo),
          esc(f.fechaSolicitud),
          f.diasDeuda != null ? String(f.diasDeuda) : '',
          esc(f.solicitante),
          esc(f.proveedor),
          esc(f.finalidad),
          esc(f.notas),
          esc(f.infoCuenta),
          esc(f.monedaPago),
          esc(f.estado),
          String(f.montoUsd).replace('.', ','),
          String(f.montoBs).replace('.', ','),
        ].join(';'),
      )
    }
  }
  return '\uFEFF' + lineas.join('\r\n')
}

export function descargarPendientesBloquesCsv(datos: DatosPendientesBloques): void {
  const csv = construirPendientesBloquesCsv(datos)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `compras-pendientes-por-pagar-${hoyStr()}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
