import { describe, expect, it, vi } from 'vitest'
import type { Orden, ServicioDirecto } from '@/lib/api/pedidos'
import {
  normalizarCreditosCompras,
  normalizarItemsOrdenes,
  normalizarOrdenes,
  normalizarServicios,
  procesarFilasCompras,
  resumenCompras,
  type ContextoCompras,
} from './comprasMoldeable'
import { armarBloquesPendientesPuro, construirPendientesBloquesCsv } from './reportePendientesBloques'
import { construirResumenOcCsv, construirResumenOcPdf, resumenOc, textoWhatsappResumenOc } from './resumenOcPdf'
import { textoWhatsappCompras } from './whatsappCompras'
import { construirComprasCsv, construirComprasExcel, construirComprasPdf } from './exportarComprasMoldeable'

vi.mock('@/lib/ficha/logo', () => ({ logoComoImagen: async () => '' }))

function ordenFixture(over: Partial<Orden> = {}): Orden {
  return {
    id: 1,
    codigo: 'SP-2026-0001',
    parent_orden_id: null,
    clase: 'producto',
    estado: 'finalizada',
    proveedor_id: 10,
    creado_por: 'u1',
    creado_por_nombre: 'Ana Pérez',
    solicitante_id: null,
    solicitante_nombre: 'Carlos Ruiz',
    unidad_solicitante: 'MANTENIMIENTO',
    items: [
      { sku: 'ACE-001', nombre: 'Aceite 15W40', cantidad: 4, precio: 25, unidad: 'GAL' },
    ],
    total: 100,
    moneda: 'USD',
    notas: 'Urgente',
    motivo: null,
    finalidad: 'Cambio de aceite',
    urgente: false,
    imagenes: [],
    historial: [],
    creado_en: '2026-12-02T14:00:00Z',
    actualizado_en: null,
    revisada_almacen_por: null,
    revisada_almacen_por_nombre: null,
    revisada_almacen_en: null,
    nota_almacen: null,
    revision_sedes: null,
    salida_almacen_numero: null,
    aprobada_por: null,
    aprobada_por_nombre: 'Gerente',
    aprobada_en: null,
    rechazada_en: null,
    motivo_rechazo: null,
    cancelada_por_nombre: null,
    cancelada_en: null,
    motivo_cancelacion: null,
    oc_codigo: 'OC-2026-0001',
    oc_creada_por_nombre: 'Ana Pérez',
    oc_creada_en: '2026-12-02T15:00:00Z',
    oc_aprobada_por_nombre: 'Gerente',
    oc_aprobada_en: '2026-12-02T16:00:00Z',
    condiciones_pago: 'contado',
    modalidad_pago: 'bs',
    oc_creada_por: null,
    oc_aprobada_por: null,
    oferta_detalle: null,
    oferta_precio_efectivo: null,
    oferta_precio_bcv: null,
    oferta_motivo: null,
    oferta_motivo_adjuntos: null,
    descuento_obtenido: null,
    iva: 0,
    igtf: 0,
    iva_incluido: false,
    ajuste: 0,
    ajuste_motivo: null,
    pago_en_divisa: false,
    total_divisa: null,
    clasificacion: [],
    anulada_por_nombre: null,
    anulada_en: null,
    motivo_anulacion: null,
    recibida_en: null,
    abonado_total: 0,
    metodo_pago: [{ metodo: 'pago_movil', moneda: 'Bs', monto: 100, datos: { banco: '0134', telefono: '04140000000' } }],
    metodo_pago_por_nombre: null,
    metodo_pago_en: null,
    descuento_pago: 0,
    pago_qr_path: null,
    pago_qr_nombre: null,
    numero_administracion: null,
    comprobante_tipo: null,
    retenciones: [],
    pagada_por: null,
    pagada_por_nombre: null,
    pagada_en: '2026-12-03T10:00:00Z',
    pago_fecha: null,
    pago_referencia: '1234',
    pago_monto: null,
    pago_moneda: null,
    pago_tasa: null,
    pago_monto_usd: null,
    pago_comprobante_path: null,
    pago_comprobante_nombre: null,
    pago_nota: null,
    recibido_total: null,
    recibida_por: null,
    recibida_por_nombre: null,
    nota_recepcion: null,
    sin_inventario: false,
    recepcion_fotos: null,
    factura_path: null,
    factura_nombre: null,
    factura_tipo: null,
    finalizada_por_nombre: null,
    finalizada_en: null,
    ...over,
  }
}

const servicioFixture = (over: Partial<ServicioDirecto> = {}): ServicioDirecto => ({
  id: 5,
  codigo: 'SD-2026-0005',
  descripcion: 'Recarga de gas cocina',
  proveedor_id: 20,
  proveedor_nombre: 'Gas Guayana',
  equipo_id: null,
  equipo_nombre: null,
  cantidad: 2,
  items: [{ servicio_categoria: 'COCINA', descripcion: 'Recarga 43kg', cantidad: 2, gasto: 60 }],
  estado: 'por_pagar',
  moneda: 'USD',
  gasto: 60,
  unidad_solicitante: 'COCINA',
  solicitante_nombre: 'María',
  nota: 'Cilindros vacíos',
  pago_externo: false,
  pago_externo_datos: null,
  facturas: [],
  historial: [],
  creado_por: 'u2',
  creado_por_nombre: 'Pedro',
  creado_en: '2026-12-04T12:00:00Z',
  actualizado_en: null,
  montado_por_nombre: 'Pedro',
  montado_en: null,
  metodo_pago: null,
  metodo_pago_por_nombre: null,
  metodo_pago_en: null,
  comprobante_tipo: null,
  retenciones: [],
  descuento_pago: 0,
  numero_administracion: null,
  pago_qr_path: null,
  pago_qr_nombre: null,
  pagada_por_nombre: null,
  pagada_en: null,
  pago_fecha: null,
  pago_referencia: null,
  pago_monto: null,
  pago_moneda: null,
  pago_tasa: null,
  pago_monto_usd: null,
  pago_comprobante_path: null,
  pago_comprobante_nombre: null,
  pago_nota: null,
  finalizada_en: null,
  ...over,
})

const ctx: ContextoCompras = {
  tasaBcv: 50,
  categoriasPorSku: new Map([['ACE-001', 'Lubricantes']]),
  nombreProveedor: new Map([
    [10, 'Repuestos Orinoco'],
    [20, 'Gas Guayana'],
  ]),
}

describe('Motor del Reporte de Compras (La Cantera)', () => {
  it('normaliza órdenes, servicios, ítems y créditos y calcula el resumen completo', () => {
    const ocPagada = ordenFixture()
    const ocCredito = ordenFixture({
      id: 2,
      codigo: 'SS-2026-0002',
      oc_codigo: 'CS-2026-0002',
      clase: 'servicio',
      estado: 'cuenta_abierta',
      unidad_solicitante: 'GERENCIA',
      total: 300,
      abonado_total: 100,
      pagada_en: null,
    })
    const serv = servicioFixture()

    const filasOrd = [...normalizarOrdenes([ocPagada, ocCredito], ctx), ...normalizarServicios([serv], ctx)]
    const filasItems = normalizarItemsOrdenes([ocPagada, ocCredito], ctx)
    const creditos = normalizarCreditosCompras([ocPagada, ocCredito], ctx)

    expect(filasOrd).toHaveLength(3)
    expect(creditos).toHaveLength(1)
    expect(creditos[0]).toMatchObject({ tipo: 'OS', saldo_usd: 200, abonado_usd: 100 })

    const res = resumenCompras(filasOrd, filasItems, [{ departamento: 'MANTENIMIENTO' }], 50, creditos)
    expect(res.totalCompras).toBe(3)
    expect(res.totalUsd).toBe(460)
    expect(res.finalizadasCount).toBe(1)
    expect(res.pendientesCount).toBe(2)
    expect(res.creditosSaldoUsd).toBe(200)
    expect(res.deptoQueMasGasto).toBe('GERENCIA')

    const agrup = procesarFilasCompras(filasOrd, 'departamento')
    expect(agrup.filas[0].departamento).toBe('GERENCIA')
  })

  it('arma los 3 bloques pendientes por pagar y exporta CSV seguro contra formula injection', () => {
    const ocPend = ordenFixture({ id: 3, estado: 'oc_aprobada', oc_codigo: 'OC-2026-0003', pagada_en: null, total: 150 })
    const serv = servicioFixture()
    const filas = [...normalizarOrdenes([ocPend], ctx), ...normalizarServicios([serv], ctx)]
    const bloques = armarBloquesPendientesPuro(filas, [], 50, {
      ordenesMap: new Map([[3, ocPend]]),
    })
    expect(bloques.ordenes).toHaveLength(1)
    expect(bloques.cuentasPagar).toHaveLength(1)
    expect(bloques.totales.generalUsd).toBe(210)

    const csv = construirPendientesBloquesCsv(bloques)
    expect(csv).toContain('OC-2026-0003')
    expect(csv).toContain('SD-2026-0005')
  })

  it('genera Resumen de OC y servicios (PDF, CSV y WhatsApp) y exportaciones moldeables', async () => {
    const ocPend = ordenFixture({ id: 3, estado: 'oc_aprobada', oc_codigo: 'OC-2026-0003', pagada_en: null, total: 150 })
    const serv = servicioFixture()
    const filas = [...normalizarOrdenes([ocPend], ctx), ...normalizarServicios([serv], ctx)]

    const resOc = resumenOc(filas)
    expect(resOc.ordenes).toHaveLength(1)
    expect(resOc.servicios).toHaveLength(1)

    const pdfOc = await construirResumenOcPdf(filas, 'Pendientes de prueba')
    expect(pdfOc.getNumberOfPages()).toBeGreaterThanOrEqual(1)

    expect(construirResumenOcCsv(filas, 50)).toContain('OC-2026-0003')
    expect(textoWhatsappResumenOc(filas, 'Hoy', 50)).toContain('RESUMEN DE OC Y SERVICIOS')

    const res = resumenCompras(filas, [], [], 50, [])
    expect(textoWhatsappCompras(res, { desde: '2026-12-01', hasta: '2026-12-07', tasaBcv: 50 })).toContain('Reporte de Compras')

    const csvMold = construirComprasCsv(
      [{ ...filas[0], proveedor: '=SUM(1,1)' }],
      ['codigo', 'proveedor', 'monto_usd'],
      { desde: '2026-12-01', hasta: '2026-12-07', ambito: 'ordenes', agrupacion: 'detallado', formato: 'hibrido', mostrarUsd: true, mostrarBs: true, tasaBcv: 50 },
    )
    expect(csvMold).toContain("'=SUM(1,1)")

    const docPdf = await construirComprasPdf(filas, res, ['codigo', 'departamento', 'monto_usd'], {
      desde: '2026-12-01',
      hasta: '2026-12-07',
      ambito: 'ordenes',
      agrupacion: 'departamento',
      formato: 'hibrido',
      mostrarUsd: true,
      mostrarBs: true,
      tasaBcv: 50,
    })
    expect(docPdf.getNumberOfPages()).toBeGreaterThanOrEqual(1)

    const xls = await construirComprasExcel(filas, res, ['codigo', 'departamento', 'monto_usd'], {
      desde: '2026-12-01',
      hasta: '2026-12-07',
      ambito: 'ordenes',
      agrupacion: 'departamento',
      formato: 'hibrido',
      mostrarUsd: true,
      mostrarBs: true,
      tasaBcv: 50,
    })
    expect(xls.byteLength).toBeGreaterThan(1000)
  }, 60000)
})
