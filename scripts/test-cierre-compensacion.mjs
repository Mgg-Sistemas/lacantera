/*
  Pruebas de la lógica pura del cierre contable por compensación de convenio.
  Sin red ni navegador:

      node scripts/test-cierre-compensacion.mjs
*/
import assert from 'node:assert/strict'
import {
  MAX_BYTES_SOPORTE_IMAGEN,
  MAX_BYTES_SOPORTE_PDF,
  MAX_IMAGENES_SOPORTE,
  agruparNotasConvenioPorCliente,
  agregarMarcaCierre,
  calcularEquivalenciaPorUnidad,
  calcularResumenFinancieroCierre,
  calcularTotalPartidas,
  clasificarSoportePresupuesto,
  construirMarcaCierre,
  datosDeCierre,
  estaCerradaPorCompensacion,
  extraerDatosPresupuesto,
  filtrarNotasParaCierre,
  nombreArchivoCierre,
  resumirNotasParaCierre,
  validarSoportesPresupuesto,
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
    conSoporte: true,
  }),
  'acta-cierre-compensacion-contratista-demo-2026-12-29-sin-logo-sin-materiales-sin-presupuesto-sin-firmas-sin-anexo.pdf',
)
assert.equal(
  nombreArchivoCierre({
    destinatario: 'Contratista Demo',
    referencia: 'P-1',
    fechaCierre: '2026-12-29',
    conLogo: true,
    conMateriales: true,
    conPresupuesto: true,
    conFirmas: true,
    conAnexo: true,
    conSoporte: true,
  }),
  'acta-cierre-compensacion-contratista-demo-ref-p-1-2026-12-29-con-soporte.pdf',
)

// 9. Validación de soporte de presupuesto (1 PDF o máx. 6 imágenes)
assert.equal(clasificarSoportePresupuesto({ nombre: 'ppto.PDF', tipo: '' }), 'pdf')
assert.equal(clasificarSoportePresupuesto({ nombre: 'foto.jpg', tipo: '' }), 'imagen')
assert.equal(clasificarSoportePresupuesto({ nombre: 'nota.docx', tipo: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), null)

const pdf1 = { nombre: 'presupuesto.pdf', tipo: 'application/pdf', tamano: 1024 }
const pdf2 = { nombre: 'otro.pdf', tipo: 'application/pdf', tamano: 2048 }
const pdfGrande = { nombre: 'pesado.pdf', tipo: 'application/pdf', tamano: MAX_BYTES_SOPORTE_PDF + 1 }
const imgGrande = { nombre: 'pesada.png', tipo: 'image/png', tamano: MAX_BYTES_SOPORTE_IMAGEN + 1 }
const imgs = Array.from({ length: 7 }, (_, i) => ({
  nombre: `foto-${i + 1}.jpg`,
  tipo: 'image/jpeg',
  tamano: 5000,
}))

const rPdf = validarSoportesPresupuesto([], [pdf1, pdf2])
assert.equal(rPdf.tipoActual, 'pdf')
assert.equal(rPdf.aceptados.length, 1)
assert.equal(rPdf.aceptados[0].nombre, 'presupuesto.pdf')
assert.ok(rPdf.error)

const rMezcla = validarSoportesPresupuesto([], [pdf1, imgs[0]])
assert.equal(rMezcla.aceptados.length, 0)
assert.ok(rMezcla.error?.includes('no ambos'))

const rImgSobrePdf = validarSoportesPresupuesto([pdf1], [imgs[0]])
assert.equal(rImgSobrePdf.aceptados.length, 1)
assert.equal(rImgSobrePdf.tipoActual, 'pdf')
assert.ok(rImgSobrePdf.error?.includes('PDF'))

const rImgs = validarSoportesPresupuesto([], imgs)
assert.equal(rImgs.tipoActual, 'imagen')
assert.equal(rImgs.aceptados.length, MAX_IMAGENES_SOPORTE)
assert.ok(rImgs.error?.includes('6'))

const rPdfSobreImg = validarSoportesPresupuesto(rImgs.aceptados, [pdf1])
assert.equal(rPdfSobreImg.tipoActual, 'imagen')
assert.equal(rPdfSobreImg.aceptados.length, MAX_IMAGENES_SOPORTE)
assert.ok(rPdfSobreImg.error?.includes('imágenes'))

const rGrandes = validarSoportesPresupuesto([], [pdfGrande, imgGrande])
assert.equal(rGrandes.aceptados.length, 0)
assert.ok(rGrandes.error)

// 10. Filtro de corte por fecha y exclusión puntual de notas en el cierre
const muestraNotas = [
  { id: 1, numero: 'NE-1', fecha: '2026-12-27' },
  { id: 2, numero: 'NE-2', fecha: '2026-12-28' },
  { id: 3, numero: 'NE-3', fecha: '2026-12-29' },
  { id: 4, numero: 'NE-4', fecha: '2026-12-29' },
]
const porFecha = filtrarNotasParaCierre(muestraNotas, { hastaFecha: '2026-12-28' })
assert.equal(porFecha.incluidas.length, 2)
assert.equal(porFecha.excluidas.length, 2)

const porIds = filtrarNotasParaCierre(muestraNotas, { excluidasIds: new Set([3, 4]) })
assert.deepEqual(porIds.incluidas.map((n) => n.id), [1, 2])
assert.deepEqual(porIds.excluidas.map((n) => n.id), [3, 4])

const combinado = filtrarNotasParaCierre(muestraNotas, {
  hastaFecha: '2026-12-28',
  excluidasIds: new Set([1]),
})
assert.deepEqual(combinado.incluidas.map((n) => n.id), [2])
assert.equal(combinado.excluidas.length, 3)

const porNumeros = filtrarNotasParaCierre(muestraNotas, {
  excluidasNumeros: new Set(['NE-3', 'NE-4']),
})
assert.deepEqual(porNumeros.incluidas.map((n) => n.id), [1, 2])
assert.deepEqual(porNumeros.excluidas.map((n) => n.id), [3, 4])

console.log('✓ Todas las pruebas de cierre por compensación pasaron limpias.')
