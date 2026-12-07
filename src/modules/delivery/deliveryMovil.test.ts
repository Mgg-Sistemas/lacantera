import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { PedidoDelivery } from './delivery';
import {
  armarFeed, debeEnviarUbicacion, distanciaMetros, enChip, errorUbicacion, estadoTarjeta,
  fueCanceladoPreviamente, mapaHref, mensajeDeEstado, productosTxt, rechazadosPor,
  telHref, trabajoEnCurso, tramoEnCurso,
} from './deliveryMovil';

const base: PedidoDelivery = {
  orden_id: 1, oc_codigo: 'OC-2026-0219', codigo: 'SP-2026-0300', total: 120, moneda: 'USD', urgente: false,
  pagada_en: '2026-10-29T20:43:00Z', items: [{ nombre: 'RODAMIENTO 6205', cantidad: 4, unidad: 'und' }],
  notas: null, motivo: null, finalidad: null, almacen_destino: 'General',
  proveedor_id: 10, proveedor_nombre: 'FERRETERÍA CARONÍ', proveedor_telefono: '0414-892.11 02',
  proveedor_direccion: 'Av. Las Américas, Puerto Ordaz', proveedor_contacto: null,
  analista_email: 'a@x.com', analista_nombre: 'JAVIER', analista_telefono: '04120000000',
  pedido_id: null, estado: 'por_tomar', repartidor_id: null, repartidor_nombre: null,
  aceptado_en: null, en_ruta_en: null, entregado_en: null, cancelado_en: null,
  motivo_cancel: null, detalle_cancel: null, almacen_entrega: null, nota_entrega: null,
  fotos_recibo: [], fotos_entrega: [], fotos_factura: [], historial: [], es_mio: false,
};
const P = (o: Partial<PedidoDelivery>): PedidoDelivery => ({ ...base, ...o });

describe('Delivery teléfono · ubicación', () => {
  const po = { lat: 8.2869, lng: -62.7467 };

  it('distancia: ~111 m por milésima de grado de latitud', () => {
    assert.equal(distanciaMetros(po, po), 0);
    const d = distanciaMetros(po, { lat: po.lat + 0.001, lng: po.lng });
    assert.ok(d > 110 && d < 112);
  });

  it('manda la primera, cada 30 s, o al moverse más de 50 m (no más de una cada 5 s)', () => {
    const t0 = 1_000_000;
    assert.equal(debeEnviarUbicacion(null, { ...po, t: t0 }), true);
    const ult = { ...po, t: t0 };
    assert.equal(debeEnviarUbicacion(ult, { ...po, t: t0 + 10_000 }), false);
    assert.equal(debeEnviarUbicacion(ult, { ...po, t: t0 + 30_000 }), true);
    const lejos = { lat: po.lat + 0.001, lng: po.lng };
    assert.equal(debeEnviarUbicacion(ult, { ...lejos, t: t0 + 6_000 }), true);
    assert.equal(debeEnviarUbicacion(ult, { ...lejos, t: t0 + 2_000 }), false);
    const cerca = { lat: po.lat + 0.0002, lng: po.lng };
    assert.equal(debeEnviarUbicacion(ult, { ...cerca, t: t0 + 20_000 }), false);
  });

  it('explica el permiso negado', () => {
    assert.match(errorUbicacion(1), /Permitir/);
    assert.match(errorUbicacion(2), /GPS/);
    assert.match(errorUbicacion(undefined), /No se pudo/);
  });
});

describe('Delivery teléfono · enlaces', () => {
  it('tel: con solo dígitos y el + inicial', () => {
    assert.equal(telHref('0414-892.11 02'), 'tel:04148921102');
    assert.equal(telHref('+58 414 892 1102'), 'tel:+584148921102');
    assert.equal(telHref('123'), null);
    assert.equal(telHref(null), null);
  });

  it('mapa con la dirección codificada', () => {
    assert.equal(
      mapaHref('Av. Las Américas, Puerto Ordaz'),
      'https://www.google.com/maps/search/?api=1&query=Av.%20Las%20Am%C3%A9ricas%2C%20Puerto%20Ordaz',
    );
    assert.equal(mapaHref('  '), null);
  });
});

describe('Delivery teléfono · listado', () => {
  const activos = [
    P({ orden_id: 1 }),
    P({ orden_id: 2, estado: 'en_ruta', pedido_id: 'd2', repartidor_nombre: 'ANA' }),
    P({ orden_id: 3, estado: 'aceptado', pedido_id: 'd3', es_mio: true }),
    P({ orden_id: 4, estado: 'en_ruta', pedido_id: 'd4', es_mio: true }),
    P({ orden_id: 5, estado: 'cancelado', pedido_id: 'd5', motivo_cancel: 'Avería del vehículo' }),
  ];
  const cerrados = [
    ...activos,
    P({ orden_id: 6, estado: 'entregado', pedido_id: 'd6', entregado_en: '2026-10-28T10:00:00Z', es_mio: true }),
    P({ orden_id: 7, estado: 'entregado', pedido_id: 'd7', entregado_en: '2026-10-30T10:00:00Z', es_mio: true }),
    P({ orden_id: 9, estado: 'entregado', pedido_id: 'd9', entregado_en: '2026-10-31T10:00:00Z' }),
    P({ orden_id: 8, estado: 'cancelado', pedido_id: 'd8' }),
  ];

  it('lo mío en curso primero, luego por tomar y mis entregados nuevos; lo de otros NO sale', () => {
    const f = armarFeed(activos, cerrados);
    assert.deepEqual(f.map((x) => x.p.orden_id), [4, 3, 1, 5, 7, 6]);
    assert.equal(f.find((x) => x.p.orden_id === 5)?.disponible, true);
    assert.equal(f.some((x) => x.p.orden_id === 2 || x.p.orden_id === 9), false);
  });

  it('chips', () => {
    const f = armarFeed(activos, cerrados);
    const ids = (c: Parameters<typeof enChip>[1]) => f.filter((x) => enChip(x, c)).map((x) => x.p.orden_id);
    assert.deepEqual(ids('por_tomar'), [1, 5]);
    assert.deepEqual(ids('en_ruta'), [4, 3]);
    assert.deepEqual(ids('entregados'), [7, 6]);
    assert.equal(ids('todos').length, 6);
  });

  it('lo marcado «No disponible» ya no me sale (a los demás sí)', () => {
    const rech = [{ orden_id: 1, origen: 'compra' as const, repartidor_id: 'yo' }];
    assert.ok(!armarFeed(activos, [], rechazadosPor(rech, 'yo')).map((x) => x.p.orden_id).includes(1));
    assert.ok(armarFeed(activos, [], rechazadosPor(rech, 'otro')).map((x) => x.p.orden_id).includes(1));
    assert.equal(rechazadosPor(rech, null).size, 0);
  });

  it('la misma SP con su retiro de Almacén y su OC son dos tarjetas', () => {
    const f = armarFeed([P({ orden_id: 90 }), P({ orden_id: 90, origen: 'almacen', oc_codigo: null })], []);
    assert.equal(f.length, 2);
    const g = armarFeed(
      [P({ orden_id: 90 }), P({ orden_id: 90, origen: 'almacen' })],
      [],
      rechazadosPor([{ orden_id: 90, origen: 'almacen', repartidor_id: 'yo' }], 'yo'),
    );
    assert.deepEqual(g.map((x) => x.p.origen ?? 'compra'), ['compra']);
  });

  it('cantidad de productos de la tarjeta', () => {
    assert.equal(productosTxt(1), '📦 1 producto');
    assert.equal(productosTxt(17), '📦 17 productos');
    assert.equal(productosTxt(0), '📦 0 productos');
  });

  it('trabajo en curso: el mío en ruta', () => {
    assert.equal(trabajoEnCurso(armarFeed(activos, []))?.orden_id, 4);
    assert.equal(trabajoEnCurso(armarFeed([activos[0], activos[1]], [])), null);
  });
});

describe('Delivery teléfono · mensaje, franja y tramo', () => {
  it('usa el nombre guardado, el almacén visible y las horas guardadas', () => {
    const m = mensajeDeEstado(
      P({ estado: 'entregado', repartidor_nombre: 'CARLOS', almacen_entrega: 'General', aceptado_en: '2026-10-30T13:00:00Z', entregado_en: '2026-10-30T13:20:00Z' }),
      'OTRO',
      (a) => (a === 'General' ? 'Almacén General' : a),
    );
    assert.ok(m?.texto.includes('👤 *Delivery:* CARLOS'));
    assert.ok(m?.texto.includes('🏬 *Almacén:* Almacén General'));
    assert.ok(m?.texto.includes('20 min'));
    assert.ok(mensajeDeEstado(P({ estado: 'cancelado', motivo_cancel: 'Falta de combustible' }), 'YO')?.texto.includes('Falta de combustible'));
    assert.equal(mensajeDeEstado(base, 'YO'), null);
  });

  it('la franja sigue el estado de la tarjeta y el tramo cambia con fotos al recibir', () => {
    assert.equal(estadoTarjeta({ p: P({}), disponible: true }), 'por_tomar');
    assert.equal(estadoTarjeta({ p: P({ estado: 'en_ruta' }), disponible: false }), 'en_camino');
    assert.equal(estadoTarjeta({ p: P({ estado: 'aceptado' }), disponible: false }), 'en_camino');
    assert.equal(estadoTarjeta({ p: P({ estado: 'entregado' }), disponible: false }), 'entregado');
    assert.equal(estadoTarjeta({ p: P({ estado: 'cancelado' }), disponible: false }), 'cancelado');
    assert.equal(tramoEnCurso(P({})), 1);
    assert.equal(tramoEnCurso(P({ fotos_recibo: [{ path: 'a', filename: 'a.jpg' }] })), 2);
    assert.equal(fueCanceladoPreviamente(P({ estado: 'cancelado', motivo_cancel: 'El proveedor no tiene el pedido listo' })), true);
    assert.equal(fueCanceladoPreviamente(P({ estado: 'por_tomar', motivo_cancel: null })), false);
  });
});
