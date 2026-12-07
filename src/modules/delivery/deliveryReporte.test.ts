import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EMPRESA } from '@/lib/empresa';
import { ALMACEN_RETIRO, type PedidoDelivery } from './delivery';
import { armarFilasHistorial, filtrarPorOrigen } from './deliveryPanel';
import {
  ESTADOS_FILTRO, MAX_PEDIDOS_WHATSAPP, ORIGENES_FILTRO, detallePedido, filtrarHistorial,
  resumenReporte, textoFiltros, textoReporteGeneral, textoReportePedido,
} from './deliveryReporte';

const pedido = (x: Partial<PedidoDelivery> = {}): PedidoDelivery => ({
  orden_id: 1, oc_codigo: 'OC-2026-0181', codigo: 'SP-2026-0300', total: 120, moneda: 'USD', urgente: true,
  pagada_en: '2026-10-31T12:00:00Z',
  items: [{ nombre: 'RODAMIENTO 6205', cantidad: 4, unidad: 'und' }, { nombre: 'GUANTES', cantidad: 2, comprar: false }],
  notas: null, motivo: null, finalidad: null, almacen_destino: 'General',
  proveedor_id: 1, proveedor_nombre: 'FERRETERÍA CARONÍ', proveedor_telefono: '0414-892.11 02',
  proveedor_direccion: 'Ciudad Guayana', proveedor_contacto: null,
  analista_email: 'analista@lacantera.local', analista_nombre: 'Nazaret Salazar', analista_telefono: null,
  pedido_id: 'd1', estado: 'entregado', repartidor_id: 'u1', repartidor_nombre: 'carlos@x.com',
  aceptado_en: '2026-10-31T13:00:00Z', en_ruta_en: '2026-10-31T13:20:00Z', entregado_en: '2026-10-31T14:05:00Z',
  cancelado_en: null, motivo_cancel: null, detalle_cancel: null, almacen_entrega: 'General', nota_entrega: 'Completo',
  fotos_recibo: [{ path: 'd1/recibo-1', filename: 'a.jpg' }],
  fotos_entrega: [{ path: 'd1/entrega-1', filename: 'b.jpg' }, { path: 'd1/entrega-2', filename: 'c.jpg' }],
  fotos_factura: [],
  historial: [], es_mio: true, ...x,
});

const nombres = (g: string | null | undefined) => (g === 'carlos@x.com' ? 'Carlos Mendoza' : (g ?? ''));
const sinSelector = (t: string) => assert.ok(!t.includes('️'));

describe('Reporte de un pedido', () => {
  it('detalle: motorizado, pasos con hora, almacén, nota, fotos y solo lo que se compra', () => {
    const d = detallePedido(pedido(), nombres);
    assert.equal(d.motorizado, 'Carlos Mendoza');
    assert.deepEqual(d.pasos.map((x) => x.paso), ['Pagada / Confirmada para retiro', 'Tomada por el repartidor', 'En camino', 'Entregada en almacén']);
    assert.equal(d.tiempo, '1 h 05 min');
    assert.equal(d.almacen, 'General');
    assert.equal(d.nota, 'Completo');
    assert.deepEqual([d.fotosRecibo, d.fotosEntrega], [1, 2]);
    assert.deepEqual(d.productos, [{ nombre: 'RODAMIENTO 6205', cantidad: '4 und' }]);
  });

  it('cancelado: motivo y detalle; sin tiempo de entrega', () => {
    const d = detallePedido(pedido({
      estado: 'cancelado', entregado_en: null, cancelado_en: '2026-10-31T13:30:00Z', motivo_cancel: 'Avería del vehículo', detalle_cancel: 'Se pinchó',
    }));
    assert.equal(d.motivoCancel, 'Avería del vehículo · Se pinchó');
    assert.equal(d.tiempo, '—');
    assert.equal(d.pasos.at(-1)?.paso, 'Cancelada');
  });

  it('por tomar: sin delivery ni pasos de toma', () => {
    const d = detallePedido(pedido({ estado: 'por_tomar', pedido_id: null, repartidor_id: null, repartidor_nombre: null, aceptado_en: null, en_ruta_en: null, entregado_en: null }));
    assert.equal(d.motorizado, '—');
    assert.equal(d.pasos.length, 1);
  });

  it('WhatsApp del pedido', () => {
    const t = textoReportePedido(pedido(), nombres, '31/10/2026 10:00');
    assert.ok(t.includes('📋 *REPORTE DE DELIVERY*'));
    assert.ok(t.includes('🔹 *Orden:* OC-2026-0181 · 🚨 URGENTE'));
    assert.ok(t.includes('👤 *Delivery:* Carlos Mendoza'));
    assert.ok(t.includes('🏬 *Almacén de entrega:* General'));
    assert.ok(t.includes('• En camino:'));
    assert.ok(t.includes('⏳ *Tiempo de entrega:* 1 h 05 min'));
    assert.ok(t.includes('📝 *Nota:* Completo'));
    assert.ok(t.includes('📷 *Fotos:* 1 al recibir · 0 factura · 2 entrega'));
    assert.ok(!t.includes('GUANTES'));
    assert.ok(t.includes(EMPRESA.razonSocial));
    sinSelector(t);
  });
});

describe('Reporte general', () => {
  const base = { repartidor_email: null, en_ruta_en: null, entregado_en: null, cancelado_en: null, motivo_cancel: null, almacen_entrega: null };
  const rows = [
    { ...base, id: 'a', orden_id: 1, estado: 'entregado', repartidor_nombre: 'Pedro', aceptado_en: '2026-10-30T12:00:00Z', entregado_en: '2026-10-30T12:30:00Z', almacen_entrega: 'General', nota_entrega: 'ok', fotos_recibo: [{}], fotos_entrega: [{}, {}], orden: { oc_codigo: 'OC-1', codigo: 'SP-1', total: 10, moneda: 'USD', proveedor_id: 1 } },
    { ...base, id: 'b', orden_id: 2, estado: 'entregado', repartidor_nombre: 'Pedro', aceptado_en: '2026-10-30T13:00:00Z', entregado_en: '2026-10-30T14:00:00Z', orden: { oc_codigo: 'OC-2', codigo: 'SP-2', total: 5, moneda: 'Bs', proveedor_id: 1 } },
    { ...base, id: 'c', orden_id: 3, estado: 'cancelado', repartidor_nombre: 'Ana', aceptado_en: '2026-10-30T09:00:00Z', cancelado_en: '2026-10-30T09:10:00Z', motivo_cancel: 'Avería del vehículo', orden: null },
    { ...base, id: 'd', orden_id: 3, estado: 'en_ruta', repartidor_nombre: 'Ana', aceptado_en: '2026-10-30T10:00:00Z', orden: null },
  ];
  const filas = armarFilasHistorial(rows, new Map([[1, 'Ferretería X']]));

  it('las filas traen nota y cantidad de fotos', () => {
    assert.equal(filas[0].nota_entrega, 'ok');
    assert.equal(filas[0].fotos, 3);
    assert.equal(filas[1].nota_entrega, null);
    assert.equal(filas[1].fotos, 0);
  });

  it('filtra por estado y por delivery', () => {
    assert.deepEqual(filtrarHistorial(filas, { estado: 'entregado' }).map((f) => f.id), ['a', 'b']);
    assert.deepEqual(filtrarHistorial(filas, { repartidor: 'Ana' }).map((f) => f.id), ['c', 'd']);
    assert.deepEqual(filtrarHistorial(filas, { estado: 'cancelado', repartidor: 'Pedro' }), []);
    assert.equal(filtrarHistorial(filas, {}).length, 4);
    assert.deepEqual(ESTADOS_FILTRO.map((e) => e.valor), ['', 'aceptado', 'en_ruta', 'entregado', 'cancelado']);
  });

  it('totales por estado, por delivery y promedio', () => {
    const r = resumenReporte(filas);
    assert.equal(r.total, 4);
    assert.deepEqual(r.porEstado, { aceptado: 0, en_ruta: 1, entregado: 2, cancelado: 1 });
    assert.deepEqual(r.porDelivery.map((x) => x.repartidor), ['Pedro', 'Ana']);
    assert.equal(r.minutosPromedio, 45);
  });

  it('texto de los filtros', () => {
    assert.equal(textoFiltros({ desde: '2026-10-26', hasta: '2026-10-31' }), 'Del 26/10/2026 al 31/10/2026');
    assert.equal(
      textoFiltros({ desde: '2026-10-31', hasta: '2026-10-31', estado: 'entregado', repartidor: 'Ana' }),
      'Día 31/10/2026 · Estado: Entregado en almacén · Delivery: Ana',
    );
  });

  it('WhatsApp general: resumen, por delivery y la lista', () => {
    const t = textoReporteGeneral({ desde: '2026-10-26', hasta: '2026-10-31', filas, generado: 'x' });
    assert.ok(t.includes('📊 *REPORTE DE DELIVERY*'));
    assert.ok(t.includes('📦 *Pedidos tomados:* 4'));
    assert.ok(t.includes('✅ Entregados: 2'));
    assert.ok(t.includes('⛔ Cancelados: 1'));
    assert.ok(t.includes('⏳ *Tiempo promedio de entrega:* 45 min'));
    assert.ok(t.includes('• Pedro: 2 entregado(s), 0 cancelado(s), 0 en curso · 45 min'));
    assert.ok(t.includes('OC-1 · Ferretería X · Pedro'));
    assert.ok(t.includes('Avería del vehículo'));
    sinSelector(t);
  });

  it('WhatsApp general: sin pedidos y con más de los que caben', () => {
    assert.ok(textoReporteGeneral({ desde: '2026-10-31', hasta: '2026-10-31', filas: [] }).includes('No hay pedidos tomados con esos filtros.'));
    const muchas = Array.from({ length: MAX_PEDIDOS_WHATSAPP + 3 }, (_, i) => ({ ...filas[0], id: `x${i}` }));
    assert.ok(textoReporteGeneral({ desde: '2026-10-31', hasta: '2026-10-31', filas: muchas }).includes('… y 3 más (ver el PDF).'));
  });
});

describe('Retiro en Almacén General y toma cerrada por Almacén', () => {
  const retiro = pedido({
    origen: 'almacen', oc_codigo: null, codigo: 'SP-2026-0391', pagada_en: null, revisada_en: '2026-11-02T12:00:00Z', total: 0,
    proveedor_id: null, proveedor_nombre: ALMACEN_RETIRO, proveedor_direccion: null, proveedor_telefono: null,
    almacen_destino: null, almacen_entrega: 'PRODUCCION · ENDER MEJIA', unidad_solicitante: 'PRODUCCION', solicitante_nombre: 'ENDER MEJIA',
    analista_nombre: 'ISNER ORENCE',
  });

  it('detalle y WhatsApp del retiro', () => {
    const d = detallePedido(retiro, nombres);
    assert.equal(d.origen, 'almacen');
    assert.equal(d.oc, 'SP-2026-0391');
    assert.equal(d.monto, '—');
    assert.equal(d.proveedor, ALMACEN_RETIRO);
    assert.equal(d.almacen, 'PRODUCCION · ENDER MEJIA');
    const t = textoReportePedido(retiro, nombres, 'x');
    assert.ok(t.includes('📋 *REPORTE DE DELIVERY · RETIRO EN ALMACÉN*'));
    assert.ok(!t.includes('Monto'));
    assert.ok(t.includes('1 al retirar en Almacén'));
    sinSelector(t);
  });

  it('filas del retiro, filtro por origen y toma cerrada por recepción', () => {
    const base = { repartidor_email: null, en_ruta_en: null, entregado_en: null, cancelado_en: null, motivo_cancel: null, almacen_entrega: null };
    const filas = armarFilasHistorial([
      { ...base, id: 'a', orden_id: 1, estado: 'entregado', repartidor_nombre: 'Pedro', aceptado_en: '2026-11-02T12:00:00Z', orden: { oc_codigo: 'OC-1', codigo: 'SP-1', total: 10, moneda: 'USD', proveedor_id: 1 } },
      { ...base, id: 'b', orden_id: 1, origen: 'almacen', estado: 'entregado', repartidor_nombre: 'Ana', aceptado_en: '2026-11-02T10:00:00Z', almacen_entrega: 'PRODUCCION', orden: { oc_codigo: 'OC-1', codigo: 'SP-1', total: 10, moneda: 'USD', proveedor_id: 1 } },
      { ...base, id: 'c', orden_id: 2, estado: 'en_ruta', repartidor_nombre: 'Pedro', aceptado_en: '2026-11-02T12:00:00Z', orden: { oc_codigo: 'OC-2', codigo: 'SP-2', total: 10, moneda: 'USD', proveedor_id: null, recibida_en: '2026-11-02T13:00:00Z' } },
    ], new Map([[1, 'Ferretería X']]));
    assert.equal(filas[1].origen, 'almacen');
    assert.equal(filas[1].proveedor, ALMACEN_RETIRO);
    assert.equal(filas[2].motivo_cancel, 'Recibida por Almacén');
    assert.deepEqual(filtrarPorOrigen(filas, 'almacen').map((f) => f.id), ['b']);
    assert.deepEqual(ORIGENES_FILTRO.map((o) => o.valor), ['', 'compra', 'almacen']);
  });
});
