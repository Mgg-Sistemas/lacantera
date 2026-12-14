import { describe, expect, it } from 'vitest';
import { etiquetaChatPedido, totalNoLeidos } from './chatDelivery.utils';

describe('Delivery · chat interno con Compras', () => {
  it('rotula la OC pagada con su código de compra y el retiro con su SP', () => {
    expect(etiquetaChatPedido({ origen: 'compra', codigo: 'SP-2026-0300', oc_codigo: 'OC-2026-0219' })).toBe('OC-2026-0219');
    expect(etiquetaChatPedido({ origen: 'almacen', codigo: 'SP-2026-0300', oc_codigo: 'OC-2026-0219' })).toBe('SP-2026-0300');
    expect(etiquetaChatPedido({ origen: 'compra', codigo: 'SP-2026-0300', oc_codigo: null })).toBe('SP-2026-0300');
  });

  it('suma los mensajes sin leer de todas las órdenes visibles', () => {
    expect(totalNoLeidos(new Map())).toBe(0);
    expect(totalNoLeidos(new Map([[1, 2], [2, 3]]))).toBe(5);
  });
});
