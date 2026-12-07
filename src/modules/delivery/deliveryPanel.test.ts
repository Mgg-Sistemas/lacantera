import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  armarFilasHistorial, conteoPorEstado, duracionTxt, escaparHtml, filtrarPorRepartidor,
  mensajeDelPedido, minutosPromedio, minutosTxt, rangoDelivery, rangoDeliveryActivo,
  repartidoresDe, resumenHistorial, sePuedeCancelar, totalesResumen, ubicacionVieja,
} from './deliveryPanel';
import { ALMACEN_RETIRO, UBICACION_VIEJA_MS, type PedidoDelivery } from './delivery';

const pedido = (x: Partial<PedidoDelivery> = {}): PedidoDelivery => ({
  orden_id: 1, oc_codigo: 'OC-2026-0001', codigo: 'SP-1', total: 120, moneda: 'USD', urgente: false, pagada_en: null,
  items: [{ nombre: 'Tornillo', cantidad: 4, unidad: 'und' }], notas: null, motivo: null, finalidad: null,
  almacen_destino: 'General', proveedor_id: 1, proveedor_nombre: 'Ferretería X', proveedor_telefono: null,
  proveedor_direccion: null, proveedor_contacto: null, analista_email: null, analista_nombre: null, analista_telefono: null,
  pedido_id: 'd1', estado: 'aceptado', repartidor_id: 'u1', repartidor_nombre: 'Pedro', aceptado_en: '2026-10-30T12:00:00Z',
  en_ruta_en: null, entregado_en: null, cancelado_en: null, motivo_cancel: null, detalle_cancel: null, almacen_entrega: null,
  nota_entrega: null, fotos_recibo: [], fotos_entrega: [], fotos_factura: [], historial: [], es_mio: false, ...x,
});

describe('rangoDelivery · Hoy / Esta semana / Este mes', () => {
  it('hoy es el mismo día', () => {
    assert.deepEqual(rangoDelivery('hoy', '2026-10-30'), { desde: '2026-10-30', hasta: '2026-10-30' });
  });
  it('la semana arranca el lunes (30-10-2026 es viernes → lunes 26)', () => {
    assert.deepEqual(rangoDelivery('semana', '2026-10-30'), { desde: '2026-10-26', hasta: '2026-10-30' });
  });
  it('un domingo pertenece a la semana que empezó el lunes anterior', () => {
    assert.deepEqual(rangoDelivery('semana', '2026-11-01'), { desde: '2026-10-26', hasta: '2026-11-01' });
  });
  it('un lunes es su propio inicio, aunque cruce de mes', () => {
    assert.deepEqual(rangoDelivery('semana', '2026-11-02'), { desde: '2026-11-02', hasta: '2026-11-02' });
    assert.deepEqual(rangoDelivery('semana', '2026-12-03'), { desde: '2026-11-30', hasta: '2026-12-03' });
  });
  it('el mes desde el día 1', () => {
    assert.deepEqual(rangoDelivery('mes', '2026-10-30'), { desde: '2026-10-01', hasta: '2026-10-30' });
  });
  it('marca el chip activo', () => {
    assert.equal(rangoDeliveryActivo('2026-10-26', '2026-10-30', '2026-10-30'), 'semana');
    assert.equal(rangoDeliveryActivo('2026-10-02', '2026-10-30', '2026-10-30'), null);
  });
});

describe('Tablero', () => {
  it('cuenta por estado', () => {
    const c = conteoPorEstado([{ estado: 'por_tomar' }, { estado: 'por_tomar' }, { estado: 'en_ruta' }, { estado: 'entregado' }]);
    assert.deepEqual(c, { por_tomar: 2, aceptado: 0, en_ruta: 1, entregado: 1, cancelado: 0 });
  });
  it('solo se cancela lo tomado y sin entregar', () => {
    assert.equal(sePuedeCancelar({ estado: 'aceptado', pedido_id: 'd' }), true);
    assert.equal(sePuedeCancelar({ estado: 'en_ruta', pedido_id: 'd' }), true);
    assert.equal(sePuedeCancelar({ estado: 'por_tomar', pedido_id: null }), false);
    assert.equal(sePuedeCancelar({ estado: 'entregado', pedido_id: 'd' }), false);
    assert.equal(sePuedeCancelar({ estado: 'aceptado', pedido_id: null }), false);
  });
  it('arma el mensaje del último paso; sin tomar no hay mensaje', () => {
    assert.ok(mensajeDelPedido(pedido())?.texto.includes('PEDIDO ACEPTADO'));
    assert.ok(mensajeDelPedido(pedido({ estado: 'en_ruta', en_ruta_en: '2026-10-30T12:10:00Z' }))?.texto.includes('EN CAMINO'));
    const e = mensajeDelPedido(pedido({ estado: 'entregado', almacen_entrega: ALMACEN_RETIRO, entregado_en: '2026-10-30T12:45:00Z' }));
    assert.ok(e?.texto.includes(ALMACEN_RETIRO));
    assert.ok(e?.texto.includes('45 min'));
    assert.ok(mensajeDelPedido(pedido({ estado: 'cancelado', motivo_cancel: 'Avería del vehículo' }))?.texto.includes('Avería del vehículo'));
    assert.equal(mensajeDelPedido(pedido({ estado: 'por_tomar', pedido_id: null })), null);
  });
  it('duración legible', () => {
    assert.equal(duracionTxt(null), '—');
    assert.equal(duracionTxt(45), '45 min');
    assert.equal(duracionTxt(65), '1 h 05 min');
  });
});

describe('Mapa', () => {
  it('sin señal reciente pasado el umbral, o sin fecha', () => {
    const ahora = Date.parse('2026-10-30T12:00:00Z');
    assert.equal(ubicacionVieja(new Date(ahora - 60_000).toISOString(), ahora), false);
    assert.equal(ubicacionVieja(new Date(ahora - UBICACION_VIEJA_MS - 1000).toISOString(), ahora), true);
    assert.equal(ubicacionVieja(null, ahora), true);
  });
  it('escapa el HTML del nombre', () => {
    assert.equal(escaparHtml('<b>"Jo" & \'Al\'</b>'), '&lt;b&gt;&quot;Jo&quot; &amp; &#39;Al&#39;&lt;/b&gt;');
    assert.equal(escaparHtml(null), '');
  });
});

describe('Histórico y resumen por delivery', () => {
  const base = {
    repartidor_email: null, en_ruta_en: null, entregado_en: null, cancelado_en: null, motivo_cancel: null, almacen_entrega: null,
  };
  const rows = [
    { ...base, id: 'a', orden_id: 1, estado: 'entregado', repartidor_nombre: 'Pedro', aceptado_en: '2026-10-30T12:00:00Z', entregado_en: '2026-10-30T12:30:00Z', almacen_entrega: ALMACEN_RETIRO, orden: { oc_codigo: 'OC-1', codigo: 'SP-1', total: 10, moneda: 'USD', proveedor_id: 1 } },
    { ...base, id: 'b', orden_id: 2, estado: 'entregado', repartidor_nombre: 'Pedro', aceptado_en: '2026-10-30T13:00:00Z', entregado_en: '2026-10-30T14:00:00Z', orden: { oc_codigo: null, codigo: 'SP-2', total: 5, moneda: 'BS', proveedor_id: 99 } },
    { ...base, id: 'c', orden_id: 3, estado: 'cancelado', repartidor_nombre: 'Ana', aceptado_en: '2026-10-30T09:00:00Z', motivo_cancel: 'Avería del vehículo', orden: null },
    { ...base, id: 'd', orden_id: 3, estado: 'en_ruta', repartidor_nombre: 'Ana', aceptado_en: '2026-10-30T10:00:00Z', orden: null },
  ];
  const filas = armarFilasHistorial(rows, new Map([[1, 'Ferretería X']]));

  it('pone el proveedor, la OC (o el código) y el tiempo de entrega', () => {
    assert.equal(filas[0].oc, 'OC-1');
    assert.equal(filas[0].proveedor, 'Ferretería X');
    assert.equal(filas[0].minutos, 30);
    assert.equal(filas[0].total, 10);
    assert.equal(filas[1].oc, 'SP-2');
    assert.equal(filas[1].proveedor, '—');
    assert.equal(filas[1].minutos, 60);
    assert.equal(filas[2].estado, 'cancelado');
  });

  it('lista y filtra por delivery', () => {
    assert.deepEqual(repartidoresDe(filas), ['Ana', 'Pedro']);
    assert.deepEqual(filtrarPorRepartidor(filas, 'Ana').map((f) => f.id), ['c', 'd']);
    assert.equal(filtrarPorRepartidor(filas, '').length, 4);
  });

  it('resume por delivery: entregados, cancelados, en curso y promedio', () => {
    const r = resumenHistorial(filas);
    assert.deepEqual(r, [
      { repartidor: 'Pedro', entregados: 2, cancelados: 0, enCurso: 0, minutosPromedio: 45 },
      { repartidor: 'Ana', entregados: 0, cancelados: 1, enCurso: 1, minutosPromedio: null },
    ]);
    assert.deepEqual(totalesResumen(r), { entregados: 2, cancelados: 1, enCurso: 1, minutosPromedio: 45 });
  });
});

describe('Delivery PC · tiempo promedio', () => {
  it('promedia solo los entregados con minutos', () => {
    assert.equal(minutosPromedio([
      { estado: 'entregado', minutos: 20 }, { estado: 'entregado', minutos: 23 },
      { estado: 'cancelado', minutos: 90 }, { estado: 'entregado', minutos: null },
    ]), 22);
    assert.equal(minutosPromedio([]), null);
  });
  it('texto en min o h', () => {
    assert.equal(minutosTxt(21), '21 min');
    assert.equal(minutosTxt(65), '1 h 05 min');
    assert.equal(minutosTxt(null), '—');
  });
});
