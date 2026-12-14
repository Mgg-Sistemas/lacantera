import { describe, expect, it } from 'vitest';
import { armarRecorrido, tieneEvidenciaDelivery } from './recorridoDelivery';
import { ALMACEN_RETIRO, type PedidoDelivery } from './delivery';
import type { LugarDelivery } from './deliveryRutas';

const yo = { lat: 10.6, lng: -66.74 };
const lugares: LugarDelivery[] = [
  { clave: 'alm_gen', nombre: ALMACEN_RETIRO, almacen_id: 9, lat: 10.61, lng: -66.73, actualizado_en: null, actualizado_por: null },
  { clave: 'patio_2', nombre: 'Depósito Planta 2', almacen_id: 10, lat: 10.59, lng: -66.78, actualizado_en: null, actualizado_por: null },
];
const provs = new Map([[1, { lat: 10.601, lng: -66.74 }], [2, { lat: 10.63, lng: -66.74 }]]);
const pedido = (id: number, extra: Partial<PedidoDelivery> = {}) => ({
  orden_id: id,
  pedido_id: `p-${id}`,
  estado: 'en_ruta',
  origen: 'compra',
  proveedor_id: 1,
  proveedor_nombre: 'Proveedor A',
  almacen_destino: 'General',
  almacen_entrega_id: 9,
  fotos_recibo: [],
  fotos_factura: [],
  fotos_entrega: [],
  historial: [],
  ...extra,
} as PedidoDelivery);

describe('Recorrido con varios pedidos', () => {
  it('agrupa recogidas y entrega común sin volver al almacén por cada pedido', () => {
    const r = armarRecorrido([pedido(1), pedido(2), pedido(3, { proveedor_id: 2 })], yo, provs, lugares);
    expect(r.paradas.map((p) => p.tipo)).toEqual(['yo', 'recogida', 'recogida', 'entrega']);
    expect(r.paradas[1].pedidos).toHaveLength(2);
    expect(r.paradas[3].pedidos).toHaveLength(3);
  });

  it('prioriza la recogida urgente y conserva destinos distintos', () => {
    const r = armarRecorrido(
      [pedido(1), pedido(2, { proveedor_id: 2, urgente: true, almacen_entrega_id: 10, almacen_destino: 'Depósito Planta 2' })],
      yo,
      provs,
      lugares,
    );
    expect(r.paradas[1].pedidos[0].orden_id).toBe(2);
    expect(r.paradas.filter((p) => p.tipo === 'entrega').map((p) => p.nombre).sort()).toEqual([ALMACEN_RETIRO, 'Depósito Planta 2']);
  });

  it('al recoger elimina esa recogida, pero conserva su entrega junto a las otras', () => {
    const r = armarRecorrido(
      [pedido(1, { fotos_recibo: [{ path: 'a', filename: 'a' }] }), pedido(2, { proveedor_id: 2 })],
      yo,
      provs,
      lugares,
    );
    expect(r.paradas.filter((p) => p.tipo === 'recogida')).toHaveLength(1);
    expect(r.paradas.at(-1)?.pedidos).toHaveLength(2);
  });

  it('una cancelación retira solo ese pedido; una entrega no reaparece', () => {
    const r = armarRecorrido([pedido(1, { estado: 'cancelado' }), pedido(2), pedido(3, { estado: 'entregado' })], yo, provs, lugares);
    expect(r.paradas.flatMap((p) => p.pedidos.map((x) => x.orden_id))).toEqual([2, 2]);
  });

  it('no inventa destino ni se salta una recogida desconocida', () => {
    const r = armarRecorrido([pedido(1, { proveedor_id: 999 })], yo, provs, lugares);
    expect(r.paradas.map((p) => p.tipo)).toEqual(['yo']);
    expect(r.sinUbicacion).toHaveLength(1);
    expect(armarRecorrido([pedido(2, { almacen_entrega_id: 10, almacen_destino: 'Depósito Planta 2' })], yo, provs, []).sinUbicacion).toHaveLength(1);
  });
});

describe('Protección por evidencia', () => {
  it.each(['fotos_recibo', 'fotos_factura', 'fotos_entrega'] as const)('bloquea con %s', (campo) => {
    expect(tieneEvidenciaDelivery(pedido(1, { [campo]: [{ path: 'a', filename: 'a' }] }))).toBe(true);
  });

  it('permanece bloqueado tras quitar la foto, y también después de entregar', () => {
    expect(tieneEvidenciaDelivery(pedido(1, { evidencia_registrada_en: '2026-12-10' }))).toBe(true);
    expect(tieneEvidenciaDelivery(pedido(1, { estado: 'entregado' }))).toBe(true);
    expect(tieneEvidenciaDelivery(pedido(1))).toBe(false);
  });
});
