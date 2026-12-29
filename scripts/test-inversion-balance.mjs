/*
  Pruebas de la lógica pura del reporte de Inversión, Balance y Cruce.
  Sin red ni navegador:

      node scripts/test-inversion-balance.mjs
*/
import assert from 'node:assert/strict'
import {
  calcularProyeccionInversion,
  claveDocInforme,
  detectarPosiblesDuplicados,
  esCamionFlota,
  esMovimientoPosibleAporte,
  nombreArchivoInversion,
  puedeVerInversion,
  resumirBalanceInversion,
  resumirOperacionInversion,
} from '../src/lib/inversionBalance.ts'

// 1. Permisos: solo ADMIN, TESORERIA y GERENCIA
assert.equal(puedeVerInversion({ esAdmin: true, roles: ['VENTAS'] }), true)
assert.equal(puedeVerInversion({ esAdmin: false, puedeTesoreria: true, roles: [] }), true)
assert.equal(puedeVerInversion({ esAdmin: false, roles: ['GERENCIA'] }), true)
assert.equal(puedeVerInversion({ esAdmin: false, roles: ['GERENTE_GENERAL'] }), true)
assert.equal(puedeVerInversion({ esAdmin: false, roles: ['TESORERIA'] }), true)
assert.equal(puedeVerInversion({ esAdmin: false, roles: ['VENTAS'] }), false)
assert.equal(puedeVerInversion({ esAdmin: false, roles: ['COMPRAS', 'ALMACEN'] }), false)

// 2. Detección de posibles aportes en caja (excluye transferencias y aperturas)
assert.equal(
  esMovimientoPosibleAporte({
    tipo: 'INGRESO',
    signo: 1,
    concepto: 'Aporte de capital socio principal',
    categoria_nombre: null,
    contraparte: null,
  }),
  true,
)
assert.equal(
  esMovimientoPosibleAporte({
    tipo: 'TRANSFERENCIA',
    signo: 1,
    concepto: 'Aporte entre cuentas propias',
    categoria_nombre: null,
    contraparte: null,
  }),
  false,
)
assert.equal(
  esMovimientoPosibleAporte({
    tipo: 'APERTURA',
    signo: 1,
    concepto: 'Fondo inicial apertura',
    categoria_nombre: null,
    contraparte: null,
  }),
  false,
)
assert.equal(
  esMovimientoPosibleAporte({
    tipo: 'INGRESO',
    signo: 1,
    concepto: 'Cobro nota de despacho cliente',
    categoria_nombre: 'VENTAS',
    contraparte: null,
  }),
  false,
)

// 3. Detección de posibles duplicados (documento igual o fecha ±2d + monto similar)
const docs = [
  {
    tipo: 'COMPRA',
    id: 1,
    numero: 'OC-100',
    fecha: '2026-12-10',
    contraparte: 'PROVEEDOR A',
    documento: 'FACT-0099',
    categoria_nombre: 'Órdenes de compra',
    detalle: null,
    moneda: 'USD',
    monto: 500,
    total_bs: 475000,
    total_usd: 500,
  },
  {
    tipo: 'GASTO',
    id: 10,
    numero: 'GTO-10',
    fecha: '2026-12-11',
    contraparte: 'PROVEEDOR A',
    documento: 'FACT-0099',
    categoria_nombre: 'Repuestos',
    detalle: 'Filtro',
    moneda: 'USD',
    monto: 500,
    total_bs: 475000,
    total_usd: 500,
  },
  {
    tipo: 'GASTO',
    id: 11,
    numero: 'GTO-11',
    fecha: '2026-12-12',
    contraparte: 'PROVEEDOR B',
    documento: 'FACT-7777',
    categoria_nombre: 'Combustible',
    detalle: 'Gasoil',
    moneda: 'USD',
    monto: 120,
    total_bs: 114000,
    total_usd: 120,
  },
  {
    tipo: 'NOMINA',
    id: 2,
    numero: 'NOM-2026-12Q1',
    fecha: '2026-12-15',
    contraparte: 'NÓMINA QUINCENAL',
    documento: null,
    categoria_nombre: 'Nómina',
    detalle: 'Quincena 1',
    moneda: 'VES',
    monto: 950000,
    total_bs: 950000,
    total_usd: 1000,
  },
  {
    tipo: 'VENTA',
    id: 3,
    numero: 'NE-2026-0001',
    fecha: '2026-12-14',
    contraparte: 'CLIENTE X',
    documento: null,
    categoria_nombre: null,
    detalle: null,
    moneda: 'USD',
    monto: 3000,
    total_bs: 2850000,
    total_usd: 3000,
  },
  {
    tipo: 'GASTO_ANULADO',
    id: 12,
    numero: 'GTO-12',
    fecha: '2026-12-12',
    contraparte: 'IGNORAR',
    documento: 'FACT-0000',
    categoria_nombre: 'Anulado',
    detalle: null,
    moneda: 'USD',
    monto: 999,
    total_bs: 900000,
    total_usd: 999,
  },
]
const dup = detectarPosiblesDuplicados(docs)
assert.equal(dup.has(claveDocInforme({ tipo: 'GASTO', id: 10 })), true)
assert.equal(dup.has(claveDocInforme({ tipo: 'GASTO', id: 11 })), false)

// 4. Resumen sin doble conteo: excluyendo el duplicado GTO-10 y excluyendo TRANSFERENCIA / APERTURA
const res = resumirBalanceInversion({
  cuentas: [
    { id: 1, nombre: 'Banco USD', tipo: 'BANCO', moneda: 'USD', saldo: '4000', saldo_usd: '4000', activa: true },
    { id: 2, nombre: 'Banco Bs', tipo: 'BANCO', moneda: 'VES', saldo: '950000', saldo_usd: '1000', activa: true },
  ],
  porCobrarFacturasUsd: 800,
  porCobrarNotasUsd: 200,
  porPagarPorMoneda: { USD: 500, VES: 10000 },
  libro: [
    { id: 1, numero: 'T-1', fecha: '2026-12-01', cuenta: 'Banco USD', moneda: 'USD', tipo: 'TRANSFERENCIA', signo: 1, monto: 900, debe: 900, haber: 0, monto_usd: 900, concepto: 'Traslado', referencia: null, contraparte: null, categoria_nombre: null },
    { id: 2, numero: 'A-1', fecha: '2026-12-01', cuenta: 'Banco USD', moneda: 'USD', tipo: 'APERTURA', signo: 1, monto: 5000, debe: 5000, haber: 0, monto_usd: 5000, concepto: 'Apertura', referencia: null, contraparte: null, categoria_nombre: null },
    { id: 3, numero: 'I-1', fecha: '2026-12-02', cuenta: 'Banco USD', moneda: 'USD', tipo: 'INGRESO', signo: 1, monto: 2000, debe: 2000, haber: 0, monto_usd: 2000, concepto: 'Aporte socio', referencia: 'REF-1', contraparte: 'Empresa Grupo', categoria_nombre: null },
    { id: 4, numero: 'I-2', fecha: '2026-12-14', cuenta: 'Banco USD', moneda: 'USD', tipo: 'INGRESO', signo: 1, monto: 3000, debe: 3000, haber: 0, monto_usd: 3000, concepto: 'Cobro cliente', referencia: null, contraparte: 'CLIENTE X', categoria_nombre: null },
    { id: 5, numero: 'E-1', fecha: '2026-12-15', cuenta: 'Banco USD', moneda: 'USD', tipo: 'EGRESO', signo: -1, monto: 1500, debe: 0, haber: 1500, monto_usd: 1500, concepto: 'Pago operativo', referencia: null, contraparte: null, categoria_nombre: null },
  ],
  docsInforme: docs,
  idsMovimientosAporte: new Set([3]),
  idsDocsExcluidos: new Set(['GASTO:10']),
  aportesExternos: [
    { id: 'ext1', fecha: '2026-12-05', origen: 'Otra empresa', concepto: 'Pago directo', moneda: 'USD', monto: 700, montoUsd: 700 },
  ],
  incluirCompras: true,
  incluirNomina: true,
  incluirGastos: true,
})

assert.equal(res.saldoCuentasUsd, 5000)
assert.equal(res.porCobrarTotalUsd, 1000)
assert.equal(res.porPagarUsd, 500)
assert.equal(res.posicionNetaUsd, 5500)
assert.equal(res.transferenciasInternas, 1)
assert.equal(res.aportesEnCajaUsd, 2000)
assert.equal(res.aportesExternosUsd, 700)
assert.equal(res.totalInvertidoUsd, 2700)
assert.equal(res.entradasCajaUsd, 3000)
assert.equal(res.salidasCajaUsd, 1500)
assert.equal(res.flujoOperativoCajaUsd, 1500)
assert.equal(res.comprasUsd, 500)
assert.equal(res.nominaUsd, 1000)
assert.equal(res.gastosUsd, 120) // GTO-10 excluido, GASTO_ANULADO ignorado
assert.equal(res.totalGastadoCruceUsd, 1620)
assert.equal(res.duplicadosActivos, 0)
assert.equal(res.ventasCobradasUsd, 3000)
assert.equal(res.resultadoCruceUsd, 1380) // 3000 - 1620
assert.equal(res.saldoVsInversionUsd, -1320) // 1380 - 2700

// 5. Movimiento ya guardado en aportes_inversion NO se duplica con la caja
const sinDuplicar = resumirBalanceInversion({
  cuentas: [],
  porCobrarFacturasUsd: 0,
  porCobrarNotasUsd: 0,
  porPagarPorMoneda: null,
  libro: [
    { id: 77, numero: 'I-77', fecha: '2026-12-10', cuenta: 'Banco USD', moneda: 'USD', tipo: 'INGRESO', signo: 1, monto: 1500, debe: 1500, haber: 0, monto_usd: 1500, concepto: 'Aporte grupo', referencia: null, contraparte: 'Empresa Grupo', categoria_nombre: null },
  ],
  docsInforme: [],
  idsMovimientosAporte: new Set([77]),
  idsMovimientosYaRegistrados: new Set([77]),
  idsDocsExcluidos: new Set(),
  aportesExternos: [
    { id: 'db-1', fecha: '2026-12-10', origen: 'Empresa Grupo', concepto: 'Aporte grupo', moneda: 'USD', monto: 1500, montoUsd: 1500 },
  ],
  incluirCompras: true,
  incluirNomina: true,
  incluirGastos: true,
})
assert.equal(sinDuplicar.aportesEnCajaUsd, 0)
assert.equal(sinDuplicar.entradasCajaUsd, 0)
assert.equal(sinDuplicar.aportesExternosUsd, 1500)
assert.equal(sinDuplicar.totalInvertidoUsd, 1500)

// 6. Nombre de archivo refleja todas las opciones apagadas
assert.equal(
  nombreArchivoInversion({
    desde: '2026-12-01',
    hasta: '2026-12-29',
    conLogo: false,
    conSaldos: true,
    conAportes: false,
    conCruce: false,
    incluirCompras: true,
    incluirNomina: false,
    incluirGastos: true,
    conOperacion: false,
    conProyeccion: false,
  }),
  'reporte-inversion-balance-2026-12-01-a-2026-12-29-sin-logo-sin-aportes-sin-cruce-sin-operacion-sin-proyeccion-sin-nomina.pdf',
)

// 7. Operación (patrimonio, producción, despachos, combustible y camiones) sin doble conteo
assert.equal(esCamionFlota('CAMION', 'Unidad 01'), true)
assert.equal(esCamionFlota('EXCAVADORA', 'EX-01'), false)
assert.equal(esCamionFlota('OTRO', 'Volqueta 03'), true)

const op = resumirOperacionInversion({
  inventarios: [
    { propietario: 'CASA', nombre: 'Cantera', es_la_casa: true, articulos: 20, valor_usd: '10000' },
    { propietario: 'TERC', nombre: 'Terceros', es_la_casa: false, articulos: 5, valor_usd: '3000' },
  ],
  produccion: [
    { id: 1, fecha: '2026-12-10', toneladas: '400', horas_operativas: '10', horas_paro: '2', estado: 'REGISTRADA' },
    { id: 2, fecha: '2026-12-11', toneladas: '999', horas_operativas: '5', horas_paro: '0', estado: 'ANULADA' },
  ],
  notas: [
    { id: 1, facturable: true, estado: 'DESPACHADA' },
    { id: 2, facturable: false, estado: 'PENDIENTE' },
    { id: 3, facturable: true, estado: 'ANULADA' },
  ],
  renglonesNotas: [
    { unidad: 'm3', cantidad: '150' },
    { unidad: 'M3', cantidad: '50' },
    { unidad: 'TON', cantidad: '20' },
  ],
  combustibles: [
    { id: 1, cantidad: '200', costo_usd: '100', maquina_tipo: 'CAMION', destino: 'Camión 01', anulado_en: null },
    { id: 2, cantidad: '300', costo_usd: '150', maquina_tipo: 'EXCAVADORA', destino: 'Excavadora 02', anulado_en: null },
    { id: 3, cantidad: '999', costo_usd: '500', maquina_tipo: 'CAMION', destino: 'Camión 01', anulado_en: '2026-12-12' },
  ],
  mantenimientos: [
    { id: 1, maquina: 'Camión 01', maquina_tipo: 'CAMION', costo_total_usd: '250', estado: 'CERRADA' },
    { id: 2, maquina: 'Excavadora 02', maquina_tipo: 'EXCAVADORA', costo_total_usd: '400', estado: 'CERRADA' },
    { id: 3, maquina: 'Camión 01', maquina_tipo: 'CAMION', costo_total_usd: '900', estado: 'ANULADA' },
  ],
})
assert.equal(op.inventarioPropioUsd, 10000)
assert.equal(op.inventarioTercerosUsd, 3000)
assert.equal(op.inventarioTotalUsd, 13000)
assert.equal(op.turnosProduccion, 1)
assert.equal(op.toneladasProducidas, 400)
assert.equal(op.rendimientoTonHora, 40)
assert.equal(op.notasDespachadas, 2)
assert.equal(op.notasFacturables, 1)
assert.equal(op.notasRespaldo, 1)
assert.deepEqual(op.volumenesDespachados, [
  { unidad: 'M3', cantidad: 200 },
  { unidad: 'TON', cantidad: 20 },
])
assert.equal(op.litrosCombustibleTotal, 500)
assert.equal(op.costoCombustibleUsd, 250)
assert.equal(op.litrosCamiones, 200)
assert.equal(op.costoCombustibleCamionesUsd, 100)
assert.equal(op.costoMantenimientoCamionesUsd, 250)
assert.equal(op.costoFlotaCamionesUsd, 350)
assert.equal(op.costoMantenimientoTotalUsd, 650)

// 8. Proyección financiera (sin inventar rubros) a 3, 6 y 12 meses
const proy = calcularProyeccionInversion({
  desde: '2026-12-01',
  hasta: '2026-12-30',
  saldoCuentasUsd: 10000,
  ventasCobradasUsd: 12000,
  totalGastadoCruceUsd: 6000,
  toneladasProducidas: 1000,
  partidas: [
    { id: 'p1', categoria: 'TECNICO', concepto: 'Especialista', frecuencia: 'MENSUAL', montoUsd: 1000 },
    { id: 'p2', categoria: 'FLOTA_CAMION', concepto: 'Inversión camión', frecuencia: 'UNICA', montoUsd: 5000 },
    { id: 'p3', categoria: 'OTRO', concepto: 'Vacío', frecuencia: 'MENSUAL', montoUsd: 0 },
  ],
})
assert.equal(proy.diasPeriodo, 30)
assert.equal(proy.ingresoMensualBaseUsd, 12000)
assert.equal(proy.egresoMensualBaseUsd, 6000)
assert.equal(proy.extraMensualUsd, 1000)
assert.equal(proy.extraUnicoUsd, 5000)
assert.equal(proy.puntoEquilibrioMensualUsd, 7000)
assert.equal(proy.partidasActivas.length, 2)
assert.equal(proy.horizontes[0].meses, 3)
assert.equal(proy.horizontes[0].egresosExtrasProyectadosUsd, 8000) // 1000*3 + 5000
assert.equal(proy.horizontes[0].flujoNetoProyectadoUsd, 10000) // 36000 - (18000 + 8000)
assert.equal(proy.horizontes[0].cajaEstimadaUsd, 20000) // 10000 + 10000
assert.equal(proy.horizontes[2].meses, 12)
assert.equal(proy.horizontes[2].toneladasEstimadas, 12000)

console.log('✓ Todas las pruebas de inversión, balance y cruce pasaron limpias.')
