import { describe, expect, it } from 'vitest'
import type { Orden, PorRecibir } from '@/lib/api/pedidos'
import {
  AVISO_WHATSAPP_POR_DEFECTO,
  calcularTotalesPendientes,
  construirWhatsappDetallePendiente,
  construirWhatsappPendientesRecepcion,
  filtrarPendientesRecepcion,
  normalizarPendientesRecepcion,
} from './pendientesRecepcionReporte'

function ordenMock(overrides: Partial<Orden> = {}): Orden {
  return {
    id: 1,
    codigo: 'SP-2026-0010',
    parent_orden_id: 9,
    clase: 'producto',
    estado: 'por_recibir',
    proveedor_id: 5,
    creado_por: 'u1',
    creado_por_nombre: 'Ana Pérez',
    solicitante_id: 'u2',
    solicitante_nombre: 'Carlos Rojas',
    unidad_solicitante: 'MINA',
    items: [
      {
        sku: 'REP-001',
        nombre: 'Filtro hidráulico',
        cantidad: 4,
        cantidad_recibida: 1,
        precio: 25,
        unidad: 'UND',
      },
      {
        sku: 'REP-002',
        nombre: 'Solo almacén',
        cantidad: 2,
        precio: 10,
        comprar: false,
      },
    ],
    total: 100,
    moneda: 'USD',
    notas: null,
    motivo: null,
    finalidad: 'Mantenimiento',
    urgente: true,
    imagenes: [],
    historial: [],
    creado_en: '2026-12-01T14:00:00Z',
    actualizado_en: null,
    revisada_almacen_por: null,
    revisada_almacen_por_nombre: null,
    revisada_almacen_en: null,
    nota_almacen: null,
    revision_sedes: null,
    salida_almacen_numero: null,
    aprobada_por: null,
    aprobada_por_nombre: null,
    aprobada_en: null,
    rechazada_en: null,
    motivo_rechazo: null,
    cancelada_por_nombre: null,
    cancelada_en: null,
    motivo_cancelacion: null,
    oc_codigo: 'OC-2026-0044',
    oc_creada_por_nombre: 'María Gómez',
    oc_creada_en: '2026-12-02T15:00:00Z',
    oc_aprobada_por_nombre: null,
    oc_aprobada_en: '2026-12-03T15:00:00Z',
    condiciones_pago: 'contado',
    modalidad_pago: 'usd',
    oc_creada_por: 'u3',
    oc_aprobada_por: 'u4',
    oferta_detalle: null,
    oferta_precio_efectivo: null,
    oferta_precio_bcv: null,
    oferta_motivo: null,
    oferta_motivo_adjuntos: null,
    descuento_obtenido: null,
    iva: null,
    igtf: null,
    iva_incluido: false,
    ajuste: null,
    ajuste_motivo: null,
    pago_en_divisa: null,
    total_divisa: null,
    clasificacion: [],
    anulada_por_nombre: null,
    anulada_en: null,
    motivo_anulacion: null,
    recibida_en: null,
    abonado_total: 0,
    metodo_pago: null,
    metodo_pago_por_nombre: null,
    metodo_pago_en: null,
    descuento_pago: null,
    pago_qr_path: null,
    pago_qr_nombre: null,
    numero_administracion: null,
    comprobante_tipo: null,
    retenciones: [],
    pagada_por: null,
    pagada_por_nombre: null,
    pagada_en: '2026-12-04T15:00:00Z',
    pago_fecha: null,
    pago_referencia: null,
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
    ...overrides,
  }
}

describe('pendientesRecepcionReporte', () => {
  it('normaliza ordenes OC/CS respetando cantidades pendientes reales y excluyendo no comprados', () => {
    const porRecibir: PorRecibir[] = [
      { orden: ordenMock(), proveedor: 'Repuestos Caroní', proveedor_rif: 'J-12345678-9', recepciones: 1 },
      {
        orden: ordenMock({
          id: 2,
          clase: 'servicio',
          oc_codigo: 'CS-2026-0008',
          urgente: false,
          pagada_en: null,
          condiciones_pago: 'credito',
          total: 350,
          items: [{ sku: 'SRV-1', nombre: 'Reparación bomba', cantidad: 1, precio: 350, unidad: 'SRV' }],
        }),
        proveedor: 'Taller Delta',
        proveedor_rif: null,
        recepciones: 0,
      },
    ]

    const filas = normalizarPendientesRecepcion({
      filas: porRecibir,
      ahoraMs: new Date('2026-12-06T15:00:00Z').getTime(),
    })

    expect(filas).toHaveLength(2)
    expect(filas[0].origenCorto).toBe('OC')
    expect(filas[0].items).toHaveLength(1)
    expect(filas[0].totalUnidades).toBe(3)
    expect(filas[0].parcial).toBe(true)
    expect(filas[0].diasPendiente).toBe(2)

    expect(filas[1].origenCorto).toBe('CS')
    expect(filas[1].fechaPagoFmt).toContain('Crédito')
    expect(filas[1].urgente).toBe(false)
  })

  it('filtra por texto sin tildes, urgentes, excluidos y calcula totales', () => {
    const filas = normalizarPendientesRecepcion({
      filas: [
        { orden: ordenMock(), proveedor: 'Repuestos Caroní', proveedor_rif: null, recepciones: 0 },
        {
          orden: ordenMock({ id: 2, oc_codigo: 'CS-2026-0008', clase: 'servicio', urgente: false }),
          proveedor: 'Taller Delta',
          proveedor_rif: null,
          recepciones: 0,
        },
      ],
    })

    const urgentes = filtrarPendientesRecepcion(filas, { soloUrgentes: true, texto: 'caroni' })
    expect(urgentes).toHaveLength(1)
    expect(urgentes[0].codigo).toBe('OC-2026-0044')

    const sinPrimero = filtrarPendientesRecepcion(filas, { uidsExcluidos: ['orden:1'] })
    const tot = calcularTotalesPendientes(sinPrimero)
    expect(tot.totalRegistros).toBe(1)
    expect(tot.totalCs).toBe(1)
  })

  it('genera mensajes de WhatsApp con el nombre de empresa de La Cantera y el aviso obligatorio', () => {
    const [fila] = normalizarPendientesRecepcion({
      filas: [{ orden: ordenMock(), proveedor: 'Repuestos Caroní', proveedor_rif: null, recepciones: 0 }],
    })

    const wspGeneral = construirWhatsappPendientesRecepcion([fila], {}, { empresa: 'La Cantera Minera', actor: 'Luis' })
    expect(wspGeneral).toContain('LA CANTERA MINERA')
    expect(wspGeneral).toContain(AVISO_WHATSAPP_POR_DEFECTO)
    expect(wspGeneral).toContain('OC-2026-0044')

    const wspIndividual = construirWhatsappDetallePendiente(fila, { empresa: 'La Cantera Minera' })
    expect(wspIndividual).toContain('Filtro hidráulico')
    expect(wspIndividual).toContain(AVISO_WHATSAPP_POR_DEFECTO)
  })
})
