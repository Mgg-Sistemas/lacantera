import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EMPRESA } from '@/lib/empresa';
import {
  ALMACEN_RETIRO, CANALES_DELIVERY, MOTIVO_RECIBIDA_ALMACEN, almacenRecepcion, almacenVisible,
  cerradoPorRecepcion, claveDelivery, destinoDe, destinoRetiro, esDelCanal, esRetiroAlmacen,
  etiquetaEstado, mensajeAceptado, mensajeCancelado, mensajeEnRuta, mensajeEntregado,
  mensajeNoDisponible, minutosEntre, motivoNoDisponible, origenTxt, rechazosDe,
  resumenPorDelivery, rotuloFotos, rpcFotosParaEstado, tituloPantallaCanal,
  type PedidoDelivery,
} from './delivery';

const base: PedidoDelivery = {
  orden_id: 1, oc_codigo: 'OC-2026-0219', codigo: 'SP-2026-0300', total: 120, moneda: 'USD', urgente: true,
  pagada_en: '2026-10-29T20:43:00Z',
  items: [{ nombre: 'RODAMIENTO 6205', cantidad: 4, unidad: 'und' }, { nombre: 'GUANTES', cantidad: 2, unidad: 'PAR', comprar: false }],
  notas: null, motivo: null, finalidad: null, almacen_destino: 'General',
  proveedor_id: 10, proveedor_nombre: 'FERRETERÍA CARONÍ', proveedor_telefono: '04148921102',
  proveedor_direccion: 'Ciudad Guayana', proveedor_contacto: null,
  analista_email: 'analista@lacantera.local', analista_nombre: 'JAVIER LEIVA', analista_telefono: '04120000000',
  pedido_id: 'd1', estado: 'aceptado', repartidor_id: 'u1', repartidor_nombre: 'CARLOS MENDOZA',
  aceptado_en: '2026-10-30T13:00:00Z', en_ruta_en: null, entregado_en: null, cancelado_en: null,
  motivo_cancel: null, detalle_cancel: null, almacen_entrega: null, nota_entrega: null,
  fotos_recibo: [{ path: 'a', filename: 'a.jpg' }], fotos_entrega: [], fotos_factura: [], historial: [], es_mio: true,
};

const sinSelector = (t: string) => assert.ok(!t.includes('️'));

describe('Delivery · mensajes de WhatsApp', () => {
  it('aceptado: orden, urgencia, proveedor, destino y solo lo que se compra', () => {
    const t = mensajeAceptado(base, 'CARLOS MENDOZA');
    assert.ok(t.includes('🚚 *EN CAMINO · PEDIDO ACEPTADO POR DELIVERY*'));
    assert.ok(t.includes('🔹 *Orden:* OC-2026-0219'));
    assert.ok(t.includes('🚨 *Requerimiento:* URGENTE'));
    assert.ok(t.includes('🏬 *Entregar en:* General'));
    assert.ok(t.includes('• RODAMIENTO 6205 — 4 und'));
    assert.ok(!t.includes('GUANTES'));
    assert.ok(t.includes(`🏢 *${EMPRESA.razonSocial}* · Delivery`));
    sinSelector(t);
  });

  it('cancelado: motivo, detalle y que la orden queda libre', () => {
    const t = mensajeCancelado(base, 'CARLOS MENDOZA', 'Proveedor cerrado o no atiende', 'Vuelvo mañana');
    assert.ok(t.includes('❌ *Motivo:* Proveedor cerrado o no atiende'));
    assert.ok(t.includes('📝 *Detalle:* Vuelvo mañana'));
    assert.ok(t.includes('queda disponible para otro delivery'));
    sinSelector(t);
  });

  it('en ruta y entregado', () => {
    assert.ok(mensajeEnRuta(base, 'CARLOS').includes('📷 *Fotos al recibir:* 1'));
    const t = mensajeEntregado(base, 'CARLOS', ALMACEN_RETIRO, 'Completo', '2026-10-30T13:45:00Z');
    assert.ok(t.includes('✅ *PEDIDO ENTREGADO EN ALMACÉN*'));
    assert.ok(t.includes('*Tiempo desde que lo tomó:* 45 min'));
    sinSelector(t);
  });
});

describe('Delivery · retiro en Almacén General', () => {
  const retiro: PedidoDelivery = {
    ...base, origen: 'almacen', oc_codigo: null, codigo: 'SP-2026-0391', proveedor_id: null, proveedor_nombre: ALMACEN_RETIRO,
    proveedor_direccion: null, almacen_destino: null, unidad_solicitante: 'PRODUCCION', solicitante_nombre: 'ENDER MEJIA',
    items: [{ nombre: 'GUANTES DE CARNAZA', cantidad: 4, unidad: 'und' }, { nombre: 'ACEITE 68', cantidad: 1, unidad: 'und' }],
  };

  it('origen, destino, clave y estado', () => {
    assert.equal(esRetiroAlmacen(retiro), true);
    assert.equal(esRetiroAlmacen(base), false);
    assert.equal(claveDelivery(retiro), '1:almacen');
    assert.equal(claveDelivery(base), '1:compra');
    assert.equal(destinoRetiro(retiro), 'PRODUCCION · ENDER MEJIA');
    assert.equal(destinoDe(retiro), 'PRODUCCION · ENDER MEJIA');
    assert.equal(destinoDe({ ...retiro, almacen_entrega: 'Jefe de turno' }), 'Jefe de turno');
    assert.equal(destinoDe(base), 'General');
    assert.equal(origenTxt(retiro), `📦 Retiro en ${ALMACEN_RETIRO}`);
    assert.equal(etiquetaEstado('entregado', 'almacen'), 'Entregado');
    assert.equal(etiquetaEstado('entregado', 'compra'), 'Entregado en almacén');
    assert.equal(etiquetaEstado('en_ruta'), 'En camino');
    assert.equal(rotuloFotos('almacen', 'recibo'), 'Al retirar en Almacén');
    assert.equal(rotuloFotos('compra', 'recibo'), 'Fotos del producto (al recibir del proveedor)');
  });

  it('mensajes: SP, «Retirar en», «Entregar a» / «Entregado a»', () => {
    const a = mensajeAceptado(retiro, 'CARLOS');
    assert.ok(a.includes('🚚 *EN CAMINO · RETIRO EN ALMACÉN GENERAL*'));
    assert.ok(a.includes('🔹 *Solicitud:* SP-2026-0391'));
    assert.ok(a.includes(`📦 *Retirar en:* ${ALMACEN_RETIRO}`));
    assert.ok(a.includes('🏬 *Entregar a:* PRODUCCION · ENDER MEJIA'));
    assert.ok(!a.includes('Proveedor'));
    assert.ok(mensajeEnRuta(retiro, 'CARLOS').includes('📷 *Fotos al retirar en Almacén:* 1'));
    const e = mensajeEntregado(retiro, 'CARLOS', 'PRODUCCION · ENDER MEJIA', null, '2026-10-30T13:45:00Z');
    assert.ok(e.includes('✅ *RETIRO DE ALMACÉN ENTREGADO*'));
    assert.ok(e.includes('🏬 *Entregado a:* PRODUCCION · ENDER MEJIA'));
    assert.ok(mensajeCancelado(retiro, 'CARLOS', 'Avería del vehículo').includes('El retiro queda disponible'));
    sinSelector(a); sinSelector(e);
  });

  it('No disponible: mensaje, motivo armado y rechazos del pedido', () => {
    const t = mensajeNoDisponible(base, 'CARLOS', 'Estoy en otra entrega');
    assert.ok(t.includes('🛵 *DELIVERY NO DISPONIBLE*'));
    assert.ok(t.includes('🔹 *Orden:* OC-2026-0219'));
    assert.ok(t.includes('🏭 *Proveedor:* FERRETERÍA CARONÍ'));
    assert.ok(t.includes('👤 *Delivery:* CARLOS'));
    assert.ok(t.includes('📝 *Motivo:* Estoy en otra entrega'));
    assert.ok(mensajeNoDisponible(retiro, 'CARLOS', 'x').includes('🔹 *Solicitud:* SP-2026-0391'));
    sinSelector(t);
    assert.equal(motivoNoDisponible('Avería del vehículo', ''), 'Avería del vehículo');
    assert.equal(motivoNoDisponible('Avería del vehículo', 'caucho'), 'Avería del vehículo · caucho');
    assert.equal(motivoNoDisponible('Otro motivo', ' voy al banco '), 'voy al banco');
    assert.equal(motivoNoDisponible('Otro motivo', ''), '');
    const r = (id: string, origen: 'compra' | 'almacen', at: string) => ({
      id, orden_id: 1, origen, repartidor_id: 'u', repartidor_email: null, repartidor_nombre: 'X', motivo: 'm', created_at: at,
    });
    const lista = [r('a', 'compra', '2026-11-02T10:00:00Z'), r('b', 'almacen', '2026-11-02T11:00:00Z'), r('c', 'compra', '2026-11-02T12:00:00Z')];
    assert.deepEqual(rechazosDe(base, lista).map((x) => x.id), ['c', 'a']);
    assert.deepEqual(rechazosDe(retiro, lista).map((x) => x.id), ['b']);
  });
});

describe('Delivery · resumen por delivery', () => {
  it('cuenta entregados, cancelados y en curso, con tiempo promedio', () => {
    const r = resumenPorDelivery([
      { ...base, estado: 'entregado', entregado_en: '2026-10-30T13:30:00Z' },
      { ...base, estado: 'entregado', entregado_en: '2026-10-30T14:30:00Z' },
      { ...base, estado: 'cancelado' },
      { ...base, estado: 'en_ruta', repartidor_nombre: 'ANA' },
      { ...base, estado: 'por_tomar', repartidor_nombre: null },
    ]);
    assert.deepEqual(r[0], { repartidor: 'CARLOS MENDOZA', entregados: 2, cancelados: 1, enCurso: 0, minutosPromedio: 60 });
    assert.equal(r[1].repartidor, 'ANA');
    assert.equal(r[1].enCurso, 1);
    assert.equal(minutosEntre(null, '2026-10-30T13:00:00Z'), null);
  });
});

describe('Delivery · recepción en Inventario', () => {
  it('«Recibida por Almacén»: etiqueta, no cuenta como cancelación del motorizado', () => {
    const cerrado = { ...base, estado: 'cancelado' as const, motivo_cancel: MOTIVO_RECIBIDA_ALMACEN };
    assert.equal(cerradoPorRecepcion(cerrado), true);
    assert.equal(cerradoPorRecepcion({ ...base, estado: 'cancelado', motivo_cancel: 'Avería del vehículo' }), false);
    assert.equal(etiquetaEstado('cancelado', 'compra', MOTIVO_RECIBIDA_ALMACEN), 'Recibida por Almacén');
    assert.equal(etiquetaEstado('cancelado', 'compra', 'Avería'), 'Cancelado');
    const r = resumenPorDelivery([cerrado, { ...base, estado: 'cancelado', motivo_cancel: 'Avería' }]);
    assert.equal(r[0].cancelados, 1);
  });

  it('almacén de la recepción: el de la OC, si no Almacén General', () => {
    assert.equal(almacenRecepcion({ almacen_destino: null }), ALMACEN_RETIRO);
    assert.equal(almacenRecepcion({ almacen_destino: ' Viveres ' }), 'Viveres');
    assert.equal(almacenVisible('Depósito Mina'), 'Depósito Mina');
    assert.equal(almacenVisible(''), ALMACEN_RETIRO);
  });

  it('el WhatsApp de la OC entregada dice que quedó por recepcionar en Inventario (el retiro no)', () => {
    assert.ok(mensajeEntregado(base, 'CARLOS', ALMACEN_RETIRO).includes('📥 *Por recepcionar en almacén*'));
    assert.ok(!mensajeEntregado({ ...base, origen: 'almacen' }, 'CARLOS', 'PRODUCCION').includes('Por recepcionar'));
  });
});

describe('Canales Delivery / Carga pesada', () => {
  it('cada canal ve lo suyo; «proveedor» no es de carga pesada y sin dato es Delivery', () => {
    assert.equal(esDelCanal(null, 'delivery'), true);
    assert.equal(esDelCanal('delivery', 'carga_pesada'), false);
    assert.equal(esDelCanal('carga_pesada', 'carga_pesada'), true);
    assert.equal(esDelCanal('carga_pesada', 'delivery'), false);
    assert.equal(esDelCanal('proveedor', 'carga_pesada'), false);
    assert.equal(CANALES_DELIVERY.carga_pesada.rutaTelefono, '/app/carga-pesada/telefono');
  });

  it('el título de la pantalla: «CARGA PESADA» en Carga pesada y «Delivery» en Delivery', () => {
    assert.equal(tituloPantallaCanal('carga_pesada'), 'CARGA PESADA');
    assert.equal(tituloPantallaCanal('delivery'), 'Delivery');
  });

  it('elige delivery_fotos mientras el pedido está en curso y delivery_editar_fotos cuando ya fue entregado', () => {
    assert.equal(rpcFotosParaEstado('aceptado'), 'delivery_fotos');
    assert.equal(rpcFotosParaEstado('en_ruta'), 'delivery_fotos');
    assert.equal(rpcFotosParaEstado('entregado'), 'delivery_editar_fotos');
    assert.equal(rpcFotosParaEstado(undefined), 'delivery_editar_fotos');
  });
});
