/* ============================================================
   La Cantera · Delivery · Chat interno · Utilidades puras
   ============================================================ */
import { esRetiroAlmacen, ocDe, type PedidoDelivery } from './delivery';

/** Etiqueta del pedido que se muestra en el hilo (OC / SP). */
export function etiquetaChatPedido(p: Pick<PedidoDelivery, 'origen' | 'codigo' | 'oc_codigo'>): string {
  return esRetiroAlmacen(p) ? p.codigo : ocDe(p);
}

/** Suma de mensajes sin leer (badge del botón). */
export function totalNoLeidos(mapa: Map<number, number>): number {
  let total = 0;
  for (const n of mapa.values()) total += n;
  return total;
}
