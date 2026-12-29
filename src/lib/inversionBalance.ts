/*
  INVERSION, BALANCE Y CRUCE FINANCIERO (SIN DOBLE CONTEO)

  Lógica pura, sin red ni PDF, para la pantalla `Facturación › Inversión`
  (solo ADMIN, TESORERIA y GERENCIA).

  Se prueba directamente con `node`:
      node scripts/test-inversion-balance.mjs

  Reglas clave:
  - Los traslados entre cuentas propias (`TRANSFERENCIA`) y los saldos de
    apertura (`APERTURA`) nunca cuentan como ingreso ni como gasto operativo.
  - Los aportes del dueño o transferencias desde otras empresas del grupo se
    separan de los ingresos por ventas para no inflar el resultado operativo.
  - Al cruzar Compras, Nómina y Gastos transcritos, se detectan posibles
    duplicados (mismo documento o fecha cercana + monto similar) para que
    contabilidad pueda excluirlos con un clic y no repetir un mismo pago.
*/

const ROLES_INVERSION = new Set([
  'ADMIN',
  'TESORERIA',
  'GERENCIA',
  'GERENTE',
  'GERENTE_GENERAL',
])

export function puedeVerInversion(entrada: {
  esAdmin: boolean
  roles?: ReadonlyArray<string>
  puedeTesoreria?: boolean
}): boolean {
  if (entrada.esAdmin) return true
  if (entrada.puedeTesoreria) return true
  return (entrada.roles ?? []).some((r) => ROLES_INVERSION.has(r.trim().toUpperCase()))
}

export interface CuentaSaldoMinima {
  id: number
  nombre: string
  tipo: string
  moneda: string
  saldo: string | number
  saldo_usd: string | number
  activa?: boolean
}

export interface MovimientoCajaMinimo {
  id: number
  numero: string
  fecha: string
  cuenta: string | null
  moneda: string
  tipo: string
  signo: number
  monto: string | number
  debe: string | number
  haber: string | number
  monto_usd: string | number | null
  concepto: string
  referencia: string | null
  contraparte: string | null
  categoria_nombre: string | null
}

export type TipoDocCruce =
  | 'GASTO'
  | 'GASTO_ANULADO'
  | 'VENTA'
  | 'POR_COBRAR'
  | 'COMPRA'
  | 'NOMINA'

export interface DocInformeMinimo {
  tipo: TipoDocCruce
  id: number
  numero: string | null
  fecha: string
  contraparte: string
  documento: string | null
  categoria_nombre: string | null
  detalle: string | null
  moneda: string
  monto: number
  total_bs: number | null
  total_usd: number | null
}

export interface AporteExterno {
  id: string
  fecha: string
  origen: string
  concepto: string
  referencia?: string
  moneda: string
  monto: number
  montoUsd: number
}

export interface PosibleDuplicado {
  clave: string
  motivo: string
}

export type OrigenFilaCruce =
  | 'APORTE_CAJA'
  | 'APORTE_EXTERNO'
  | 'INGRESO_VENTA'
  | 'POR_COBRAR'
  | 'COMPRA'
  | 'NOMINA'
  | 'GASTO'

export interface FilaCruceInversion {
  clave: string
  origen: OrigenFilaCruce
  fecha: string
  referencia: string
  contraparte: string
  descripcion: string
  moneda: string
  monto: number
  montoUsd: number
  incluida: boolean
  posibleDuplicado: string | null
}

export interface ResumenBalanceInversion {
  // A. Balance actual (cuánto hay)
  saldoPorMoneda: Array<{ moneda: string; saldo: number; saldoUsd: number }>
  saldoCuentasUsd: number
  porCobrarFacturasUsd: number
  porCobrarNotasUsd: number
  porCobrarTotalUsd: number
  porPagarUsd: number
  porPagarOtrasMonedas: Array<{ moneda: string; monto: number }>

  // B. Inversión / fondos del dueño o empresas del grupo
  aportesEnCajaUsd: number
  aportesExternosUsd: number
  totalInvertidoUsd: number

  // C. Flujo real en Tesorería del período
  entradasCajaUsd: number
  salidasCajaUsd: number
  flujoOperativoCajaUsd: number
  transferenciasInternas: number

  // D. Desglose del período (sin repetir)
  ventasCobradasUsd: number
  ventasPorCobrarPeriodoUsd: number
  comprasUsd: number
  nominaUsd: number
  gastosUsd: number
  totalGastadoCruceUsd: number

  // E. Resultado y cruce final (cuánto quedó)
  resultadoCruceUsd: number
  posicionNetaUsd: number
  saldoVsInversionUsd: number

  // F. Alertas y detalle para cruzar
  duplicadosActivos: number
  filasCruce: FilaCruceInversion[]
}

const PALABRAS_APORTE = [
  'APORTE',
  'INVERSION',
  'CAPITAL',
  'SOCIO',
  'FONDO',
  'CASA MATRIZ',
  'PRESTAMO',
  'DUENO',
  'INYECCION',
]

function r2(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function normalizar(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
}

function claveDocLimpia(valor: string | null | undefined): string {
  const limpio = (valor ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  return limpio.length >= 4 ? limpio : ''
}

function diasEntre(a: string, b: string): number {
  const ta = Date.parse(`${a.slice(0, 10)}T12:00:00Z`)
  const tb = Date.parse(`${b.slice(0, 10)}T12:00:00Z`)
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return 999
  return Math.abs(ta - tb) / 86_400_000
}

/** Clave única estable para excluir o incluir un documento del cruce. */
export function claveDocInforme(d: Pick<DocInformeMinimo, 'tipo' | 'id'>): string {
  return `${d.tipo}:${d.id}`
}

/**
 * Sugiere si una entrada de Tesorería parece un aporte de capital / fondo del
 * dueño o de otra empresa del grupo, en lugar de una venta operativa.
 */
export function esMovimientoPosibleAporte(m: Pick<
  MovimientoCajaMinimo,
  'tipo' | 'signo' | 'concepto' | 'categoria_nombre' | 'contraparte'
>): boolean {
  if (m.signo <= 0) return false
  if (m.tipo === 'TRANSFERENCIA' || m.tipo === 'APERTURA') return false
  const texto = normalizar([m.concepto, m.categoria_nombre, m.contraparte].filter(Boolean).join(' '))
  return PALABRAS_APORTE.some((p) => texto.includes(p))
}

/**
 * Detecta posibles duplicados entre facturas de `Gastos` (bitácora) y órdenes
 * pagadas de `Compras` (mismo documento o fecha cercana ±2 días y monto similar).
 */
export function detectarPosiblesDuplicados(
  docs: ReadonlyArray<DocInformeMinimo>,
): Map<string, string> {
  const alertas = new Map<string, string>()
  const compras = docs.filter((d) => d.tipo === 'COMPRA' && (d.total_usd ?? 0) > 0)
  const gastos = docs.filter((d) => d.tipo === 'GASTO' && (d.total_usd ?? 0) > 0)

  for (const g of gastos) {
    const docG = claveDocLimpia(g.documento || g.numero)
    const usdG = Number(g.total_usd ?? 0)

    for (const c of compras) {
      const docC = claveDocLimpia(c.documento || c.numero)
      const usdC = Number(c.total_usd ?? 0)

      if (docG && docC && docG === docC) {
        alertas.set(
          claveDocInforme(g),
          `Coincide con compra ${c.numero ?? c.id} (mismo documento)`,
        )
        break
      }

      if (diasEntre(g.fecha, c.fecha) <= 2 && Math.abs(usdG - usdC) <= 0.5) {
        alertas.set(
          claveDocInforme(g),
          `Posible duplicado con compra ${c.numero ?? c.id} (fecha y monto similares)`,
        )
        break
      }
    }
  }

  return alertas
}

export function resumirBalanceInversion(entrada: {
  cuentas: ReadonlyArray<CuentaSaldoMinima>
  porCobrarFacturasUsd: number
  porCobrarNotasUsd: number
  porPagarPorMoneda: Record<string, number> | null
  libro: ReadonlyArray<MovimientoCajaMinimo>
  docsInforme: ReadonlyArray<DocInformeMinimo>
  idsMovimientosAporte: ReadonlySet<number>
  /** Movimientos de Tesorería ya guardados en `aportes_inversion` (no se cuentan dos veces). */
  idsMovimientosYaRegistrados?: ReadonlySet<number>
  idsDocsExcluidos: ReadonlySet<string>
  aportesExternos: ReadonlyArray<AporteExterno>
  incluirCompras: boolean
  incluirNomina: boolean
  incluirGastos: boolean
}): ResumenBalanceInversion {
  // A. Balance actual en bancos/cajas
  const mapaMoneda = new Map<string, { moneda: string; saldo: number; saldoUsd: number }>()
  let saldoCuentasUsd = 0
  for (const c of entrada.cuentas) {
    if (c.activa === false) continue
    const saldo = Number(c.saldo ?? 0)
    const saldoUsd = Number(c.saldo_usd ?? 0)
    const previo = mapaMoneda.get(c.moneda) ?? { moneda: c.moneda, saldo: 0, saldoUsd: 0 }
    previo.saldo = r2(previo.saldo + saldo)
    previo.saldoUsd = r2(previo.saldoUsd + saldoUsd)
    mapaMoneda.set(c.moneda, previo)
    saldoCuentasUsd += saldoUsd
  }
  saldoCuentasUsd = r2(saldoCuentasUsd)

  const porPagarUsd = r2(entrada.porPagarPorMoneda?.USD ?? 0)
  const porPagarOtrasMonedas = Object.entries(entrada.porPagarPorMoneda ?? {})
    .filter(([m, v]) => m !== 'USD' && v > 0)
    .map(([moneda, monto]) => ({ moneda, monto: r2(monto) }))
    .sort((a, b) => a.moneda.localeCompare(b.moneda))

  const porCobrarFacturasUsd = r2(entrada.porCobrarFacturasUsd)
  const porCobrarNotasUsd = r2(entrada.porCobrarNotasUsd)
  const porCobrarTotalUsd = r2(porCobrarFacturasUsd + porCobrarNotasUsd)

  // B y C. Flujo real en Tesorería + aportes detectados/marcados en caja
  let entradasCajaUsd = 0
  let salidasCajaUsd = 0
  let aportesEnCajaUsd = 0
  let transferenciasInternas = 0
  const filasCruce: FilaCruceInversion[] = []

  for (const m of entrada.libro) {
    if (m.tipo === 'TRANSFERENCIA') {
      transferenciasInternas += 1
      continue
    }
    if (m.tipo === 'APERTURA') continue
    if (entrada.idsMovimientosYaRegistrados?.has(m.id)) continue

    const usd = Math.abs(Number(m.monto_usd ?? 0))
    const esAporte = m.signo > 0 && entrada.idsMovimientosAporte.has(m.id)
    if (esAporte) {
      aportesEnCajaUsd += usd
      filasCruce.push({
        clave: `MOV:${m.id}`,
        origen: 'APORTE_CAJA',
        fecha: m.fecha,
        referencia: m.referencia || m.numero,
        contraparte: m.contraparte || m.cuenta || 'Caja / Banco',
        descripcion: m.concepto,
        moneda: m.moneda,
        monto: Math.abs(Number(m.monto ?? 0)),
        montoUsd: r2(usd),
        incluida: true,
        posibleDuplicado: null,
      })
    } else if (m.signo > 0) {
      entradasCajaUsd += usd
    } else if (m.signo < 0) {
      salidasCajaUsd += usd
    }
  }

  let aportesExternosUsd = 0
  for (const a of entrada.aportesExternos) {
    const usd = Math.max(0, Number(a.montoUsd) || 0)
    aportesExternosUsd += usd
    filasCruce.push({
      clave: `EXT:${a.id}`,
      origen: 'APORTE_EXTERNO',
      fecha: a.fecha,
      referencia: a.referencia || 'EXTERNO',
      contraparte: a.origen,
      descripcion: a.concepto,
      moneda: a.moneda,
      monto: Math.max(0, Number(a.monto) || 0),
      montoUsd: r2(usd),
      incluida: true,
      posibleDuplicado: null,
    })
  }

  aportesEnCajaUsd = r2(aportesEnCajaUsd)
  aportesExternosUsd = r2(aportesExternosUsd)
  entradasCajaUsd = r2(entradasCajaUsd)
  salidasCajaUsd = r2(salidasCajaUsd)
  const totalInvertidoUsd = r2(aportesEnCajaUsd + aportesExternosUsd)
  const flujoOperativoCajaUsd = r2(entradasCajaUsd - salidasCajaUsd)

  // D. Desglose operativo desde informe_gastos_y_ventas
  const duplicados = detectarPosiblesDuplicados(entrada.docsInforme)
  let ventasCobradasUsd = 0
  let ventasPorCobrarPeriodoUsd = 0
  let comprasUsd = 0
  let nominaUsd = 0
  let gastosUsd = 0
  let duplicadosActivos = 0

  for (const d of entrada.docsInforme) {
    if (d.tipo === 'GASTO_ANULADO') continue
    const clave = claveDocInforme(d)
    const usd = Number(d.total_usd ?? 0)
    const alerta = duplicados.get(clave) ?? null
    const excluidoPorUsuario = entrada.idsDocsExcluidos.has(clave)

    if (d.tipo === 'VENTA') {
      ventasCobradasUsd += usd
      filasCruce.push({
        clave,
        origen: 'INGRESO_VENTA',
        fecha: d.fecha,
        referencia: d.numero ?? `NE-${d.id}`,
        contraparte: d.contraparte,
        descripcion: 'Nota de despacho cobrada',
        moneda: d.moneda,
        monto: d.monto,
        montoUsd: r2(usd),
        incluida: true,
        posibleDuplicado: null,
      })
    } else if (d.tipo === 'POR_COBRAR') {
      ventasPorCobrarPeriodoUsd += usd
      filasCruce.push({
        clave,
        origen: 'POR_COBRAR',
        fecha: d.fecha,
        referencia: d.numero ?? `NE-${d.id}`,
        contraparte: d.contraparte,
        descripcion: 'Nota de despacho por cobrar',
        moneda: d.moneda,
        monto: d.monto,
        montoUsd: r2(usd),
        incluida: true,
        posibleDuplicado: null,
      })
    } else if (d.tipo === 'COMPRA') {
      const incluida = entrada.incluirCompras && !excluidoPorUsuario
      if (incluida) comprasUsd += usd
      filasCruce.push({
        clave,
        origen: 'COMPRA',
        fecha: d.fecha,
        referencia: d.numero ?? `OC-${d.id}`,
        contraparte: d.contraparte,
        descripcion: d.categoria_nombre || 'Compra pagada',
        moneda: d.moneda,
        monto: d.monto,
        montoUsd: r2(usd),
        incluida,
        posibleDuplicado: null,
      })
    } else if (d.tipo === 'NOMINA') {
      const incluida = entrada.incluirNomina && !excluidoPorUsuario
      if (incluida) nominaUsd += usd
      filasCruce.push({
        clave,
        origen: 'NOMINA',
        fecha: d.fecha,
        referencia: d.numero ?? `NOM-${d.id}`,
        contraparte: d.contraparte,
        descripcion: d.detalle || 'Nómina del período (asignaciones + aportes)',
        moneda: d.moneda,
        monto: d.monto,
        montoUsd: r2(usd),
        incluida,
        posibleDuplicado: null,
      })
    } else if (d.tipo === 'GASTO') {
      const incluida = entrada.incluirGastos && !excluidoPorUsuario
      if (incluida) {
        gastosUsd += usd
        if (alerta) duplicadosActivos += 1
      }
      filasCruce.push({
        clave,
        origen: 'GASTO',
        fecha: d.fecha,
        referencia: d.documento || d.numero || `GTO-${d.id}`,
        contraparte: d.contraparte,
        descripcion: [d.categoria_nombre, d.detalle].filter(Boolean).join(' · ') || 'Gasto',
        moneda: d.moneda,
        monto: d.monto,
        montoUsd: r2(usd),
        incluida,
        posibleDuplicado: alerta,
      })
    }
  }

  ventasCobradasUsd = r2(ventasCobradasUsd)
  ventasPorCobrarPeriodoUsd = r2(ventasPorCobrarPeriodoUsd)
  comprasUsd = r2(comprasUsd)
  nominaUsd = r2(nominaUsd)
  gastosUsd = r2(gastosUsd)
  const totalGastadoCruceUsd = r2(comprasUsd + nominaUsd + gastosUsd)
  const resultadoCruceUsd = r2(ventasCobradasUsd - totalGastadoCruceUsd)
  const posicionNetaUsd = r2(saldoCuentasUsd + porCobrarTotalUsd - porPagarUsd)
  const saldoVsInversionUsd = r2(resultadoCruceUsd - totalInvertidoUsd)

  filasCruce.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.referencia.localeCompare(b.referencia))

  return {
    saldoPorMoneda: [...mapaMoneda.values()].sort((a, b) => a.moneda.localeCompare(b.moneda)),
    saldoCuentasUsd,
    porCobrarFacturasUsd,
    porCobrarNotasUsd,
    porCobrarTotalUsd,
    porPagarUsd,
    porPagarOtrasMonedas,
    aportesEnCajaUsd,
    aportesExternosUsd,
    totalInvertidoUsd,
    entradasCajaUsd,
    salidasCajaUsd,
    flujoOperativoCajaUsd,
    transferenciasInternas,
    ventasCobradasUsd,
    ventasPorCobrarPeriodoUsd,
    comprasUsd,
    nominaUsd,
    gastosUsd,
    totalGastadoCruceUsd,
    resultadoCruceUsd,
    posicionNetaUsd,
    saldoVsInversionUsd,
    duplicadosActivos,
    filasCruce,
  }
}

export function nombreArchivoInversion(o: {
  desde: string
  hasta: string
  conLogo: boolean
  conSaldos: boolean
  conAportes: boolean
  conCruce: boolean
  incluirCompras: boolean
  incluirNomina: boolean
  incluirGastos: boolean
}): string {
  const partes = ['reporte-inversion-balance', o.desde, 'a', o.hasta]
  if (!o.conLogo) partes.push('sin-logo')
  if (!o.conSaldos) partes.push('sin-saldos')
  if (!o.conAportes) partes.push('sin-aportes')
  if (!o.conCruce) partes.push('sin-cruce')
  if (!o.incluirCompras) partes.push('sin-compras')
  if (!o.incluirNomina) partes.push('sin-nomina')
  if (!o.incluirGastos) partes.push('sin-gastos')
  return `${partes.join('-')}.pdf`
}
