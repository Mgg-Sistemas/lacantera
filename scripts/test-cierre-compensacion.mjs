/*
  Pruebas de la lógica pura del cierre contable por compensación de convenio.
  Sin red ni navegador:

      node scripts/test-cierre-compensacion.mjs
*/
import assert from 'node:assert/strict'
import {
  agruparNotasConvenioPorCliente,
  agregarMarcaCierre,
  calcularEquivalenciaPorUnidad,
  calcularResumenFinancieroCierre,
  calcularTotalPartidas,
  construirMarcaCierre,
  datosDeCierre,
  estaCerradaPorCompensacion,
  extraerDatosPresupuesto,
  nombreArchivoCierre,
  resumirNotasParaCierre,
} from '../src/lib/cierreCompensacion.ts'

// 1. Construcción y lectura del sello (con y sin tildes / mayúsculas)
const marca = construirMarcaCierre({
  referencia: 'PPTO-2026-001',
  fechaCierre: '2026-12-29',
  empresaGrupo: 'Empresa Asociada C.A.',
  saldoTexto: '$0,00',
})
assert.equal(
  marca,
  '[CERRADA POR COMPENSACIÓN · REF: PPTO-2026-001 · 2026-12-29 · Vía: Empresa Asociada C.A. · Saldo $0,00]',
)

const leido = datosDeCierre(marca)
assert.ok(leido)
assert.equal(leido.referencia, 'PPTO-2026-001')
assert.equal(leido.fechaCierre, '2026-12-29')
assert.equal(leido.empresaGrupo, 'Empresa Asociada C.A.')
assert.equal(leido.saldoTexto, '$0,00')

// Variante normalizada por base (sin tilde, mayúsculas)
const leidoSinTilde = datosDeCierre(
  'NOTA DE RESPALDO\n[CERRADA POR COMPENSACION · REF: CONV-77 · 2026-12-29 · VIA: GRUPO DEMO · SALDO $0,00]',
)
assert.ok(leidoSinTilde)
assert.equal(leidoSinTilde.referencia, 'CONV-77')
assert.equal(leidoSinTilde.empresaGrupo, 'GRUPO DEMO')

// Detección de estado cerrado (ignora anuladas)
assert.equal(estaCerradaPorCompensacion({ estado: 'PENDIENTE', observacion: marca }), true)
assert.equal(estaCerradaPorCompensacion({ estado: 'ANULADA', observacion: marca }), false)
assert.equal(estaCerradaPorCompensacion({ estado: 'PENDIENTE', observacion: 'Respaldo normal' }), false)

// 2. Idempotencia al agregar la marca preservando observación previa
assert.equal(agregarMarcaCierre(null, marca), marca)
const conPrevio = agregarMarcaCierre('Despacho de obra norte', marca)
assert.equal(conPrevio, `Despacho de obra norte\n${marca}`)
assert.equal(agregarMarcaCierre(conPrevio, marca), conPrevio)
// Misma referencia normalizada tampoco duplica
const marcaSinTildeMismaRef =
  '[CERRADA POR COMPENSACION · REF: ppto-2026-001 · 2026-12-29 · VIA: EMPRESA ASOCIADA C.A. · SALDO $0,00]'
assert.equal(agregarMarcaCierre(conPrevio, marcaSinTildeMismaRef), conPrevio)

// 3. Resumen de notas, viajes, rangos NE/NS y volúmenes
const resumen = resumirNotasParaCierre(
  [
    {
      numero: 'NE-2026-0020',
      cliente_id: 10,
      nota_salida: 'NS-2026-0017',
      estado: 'PENDIENTE',
      observacion: marca,
      camiones: [{}, {}],
    },
    {
      numero: 'NE-2026-0100',
      cliente_id: 10,
      nota_salida: 'NS-2026-0050',
      estado: 'PENDIENTE',
      observacion: null,
      vehiculo: 'ABC-123',
    },
    {
      numero: 'NE-2026-0101',
      cliente_id: null,
      nota_salida: 'NS-2026-0050',
      estado: 'PENDIENTE',
      observacion: null,
    },
    {
      numero: 'NE-2026-0005',
      cliente_id: 10,
      nota_salida: 'NS-2026-0001',
      estado: 'ANULADA',
      observacion: null,
    },
  ],
  [
    { articulo: 'ARENA INTEGRAL', unidad: 'm3', cantidad: 100 },
    { articulo: 'ARENA INTEGRAL', unidad: 'M3', cantidad: 25.5 },
    { articulo: 'PIEDRA', unidad: 'M3', cantidad: 4 },
  ],
)
assert.equal(resumen.totalVigentes, 3)
assert.equal(resumen.cerradas, 1)
assert.equal(resumen.abiertas, 2)
assert.equal(resumen.sinCliente, 1)
assert.equal(resumen.anuladas, 1)
assert.equal(resumen.primeraNota, 'NE-2026-0020')
assert.equal(resumen.ultimaNota, 'NE-2026-0101')
assert.equal(resumen.primeraSalida, 'NS-2026-0017')
assert.equal(resumen.ultimaSalida, 'NS-2026-0050')
assert.equal(resumen.salidas.length, 2)
assert.equal(resumen.totalViajes, 3)
assert.deepEqual(resumen.volumenes, [{ unidad: 'M3', cantidad: 129.5 }])
assert.equal(resumen.materialesOrdenados[0].cantidad, 125.5)

// 4. Cálculo financiero con y sin IVA + suma de partidas
const conIva = calcularResumenFinancieroCierre({ subtotal: 1000, ivaPct: 16, incluirIva: true })
assert.equal(conIva.subtotal, 1000)
assert.equal(conIva.ivaMonto, 160)
assert.equal(conIva.total, 1160)
assert.equal(conIva.montoCierre, 1160)

const sinIva = calcularResumenFinancieroCierre({ subtotal: 12345.5, ivaPct: 16, incluirIva: false })
assert.equal(sinIva.ivaMonto, 1975.28)
assert.equal(sinIva.total, 14320.78)
assert.equal(sinIva.montoCierre, 12345.5)

const totalPartidas = calcularTotalPartidas([
  { descripcion: 'Partida A', cantidad: 3, unidad: 'VIAJE', precioUnitario: 400 },
  { descripcion: 'Partida B', cantidad: 1500, unidad: 'M2', precioUnitario: 2.5 },
  { descripcion: 'Vacía', cantidad: 0, unidad: 'UND', precioUnitario: 50 },
])
assert.equal(totalPartidas, 4950)

// 5. Equivalencia referencial en volumen por precio unitario global
const eq = calcularEquivalenciaPorUnidad({
  montoReferencia: 10000,
  precioUnitario: 20,
  volumenDespachado: 515.5,
})
assert.ok(eq)
assert.equal(eq.volumenEquivalente, 500)
assert.equal(eq.diferenciaVolumen, 15.5)
assert.equal(eq.diferenciaMonto, 310)
assert.equal(
  calcularEquivalenciaPorUnidad({ montoReferencia: 10000, precioUnitario: 0, volumenDespachado: 100 }),
  null,
)

// 6. Extracción rápida desde texto pegado de presupuesto
const ext = extraerDatosPresupuesto(
  'PRESUPUESTO\nCOD. PRES: DEMO-P-2026-123\nFECHA: 5/9/2026\nRIF: J-12.345.678-9\nOBRA: Servicio de mantenimiento vial tramo norte.\nSUB-TOTAL $ 14.500,50\nIVA 16% 2.320,08\nTOTAL $ 16.820,58',
)
assert.equal(ext.referencia, 'DEMO-P-2026-123')
assert.equal(ext.fechaPresupuesto, '2026-09-05')
assert.equal(ext.rif, 'J-12345678-9')
assert.equal(ext.obraServicio, 'Servicio de mantenimiento vial tramo norte.')
assert.equal(ext.subtotal, 14500.5)
assert.equal(ext.ivaPct, 16)

// 7. Agrupación de notas de convenio por destinatario
const grupos = agruparNotasConvenioPorCliente([
  { numero: 'NE-1', cliente_id: 2, cliente: 'PROVEEDOR B', cliente_rif: 'J-22222222-2', estado: 'PENDIENTE' },
  { numero: 'NE-2', cliente_id: 1, cliente: 'PROVEEDOR A', cliente_rif: 'J-11111111-1', estado: 'PENDIENTE' },
  { numero: 'NE-3', cliente_id: 1, cliente: 'PROVEEDOR A', cliente_rif: 'J-11111111-1', estado: 'PENDIENTE' },
  { numero: 'NE-4', cliente_id: null, cliente: null, cliente_rif: null, estado: 'PENDIENTE' },
  { numero: 'NE-5', cliente_id: 1, cliente: 'PROVEEDOR A', cliente_rif: null, estado: 'ANULADA' },
])
assert.equal(grupos.length, 3)
assert.equal(grupos[0].nombre, 'PROVEEDOR A')
assert.equal(grupos[0].notas.length, 2)
assert.equal(grupos[2].clave, 'SIN_CLIENTE')

// 8. Nombre dinámico del PDF reflejando opciones apagadas
assert.equal(
  nombreArchivoCierre({
    destinatario: 'Contratista Demo, C.A.',
    referencia: 'P-2026/08',
    fechaCierre: '2026-12-29',
    conLogo: true,
    conMateriales: true,
    conPresupuesto: true,
    conFirmas: true,
    conAnexo: true,
  }),
  'acta-cierre-compensacion-contratista-demo-c-a-ref-p-2026-08-2026-12-29.pdf',
)
assert.equal(
  nombreArchivoCierre({
    destinatario: 'Contratista Demo',
    referencia: '',
    fechaCierre: '2026-12-29',
    conLogo: false,
    conMateriales: false,
    conPresupuesto: false,
    conFirmas: false,
    conAnexo: false,
  }),
  'acta-cierre-compensacion-contratista-demo-2026-12-29-sin-logo-sin-materiales-sin-presupuesto-sin-firmas-sin-anexo.pdf',
)

console.log('✓ Todas las pruebas de cierre por compensación pasaron limpias.')
