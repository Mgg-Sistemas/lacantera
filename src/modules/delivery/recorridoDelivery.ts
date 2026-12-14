import { ALMACEN_RETIRO, claveDelivery, esRetiroAlmacen, ocDe, type PedidoDelivery } from './delivery';
import { distanciaMetros } from './deliveryMovil';
import {
  entregaEnAlmacenPrincipal, LUGAR_ALMACEN_GENERAL, puntoLugar, puntoRecogida, yaRecogido,
  type LugarDelivery, type ParadaRuta, type PuntoMapa, type UbicacionesProveedores,
} from './deliveryRutas';

export function tieneEvidenciaDelivery(p: PedidoDelivery): boolean {
  return !!p.evidencia_registrada_en
    || p.estado === 'entregado'
    || !!p.entregado_en
    || [p.fotos_factura, p.fotos_recibo, p.fotos_entrega].some((fs) => !!fs?.length)
    || p.historial?.some((h) => ['fotos_factura', 'entregado', 'evidencia_registrada'].includes(h.evento));
}

export interface ParadaRecorrido extends ParadaRuta {
  pedidos: PedidoDelivery[];
}

export interface RecorridoDelivery {
  paradas: ParadaRecorrido[];
  sinUbicacion: PedidoDelivery[];
}

function lugarEntregaPedido(p: PedidoDelivery, lugares: LugarDelivery[]): { clave: string; nombre: string; punto: PuntoMapa } | null {
  if (esRetiroAlmacen(p)) return null;
  if (p.almacen_entrega_id != null) {
    const porId = lugares.find((l) => l.almacen_id === p.almacen_entrega_id);
    if (porId && porId.lat != null && porId.lng != null && Number.isFinite(porId.lat) && Number.isFinite(porId.lng)) {
      return { clave: porId.clave, nombre: porId.nombre, punto: { lat: porId.lat, lng: porId.lng } };
    }
  }
  const dest = (p.almacen_destino ?? '').trim();
  if (dest) {
    const porNombre = lugares.find((l) => l.nombre.trim().toLowerCase() === dest.toLowerCase());
    if (porNombre && porNombre.lat != null && porNombre.lng != null && Number.isFinite(porNombre.lat) && Number.isFinite(porNombre.lng)) {
      return { clave: porNombre.clave, nombre: porNombre.nombre, punto: { lat: porNombre.lat, lng: porNombre.lng } };
    }
  }
  if (entregaEnAlmacenPrincipal(p)) {
    const pt = puntoLugar(lugares, LUGAR_ALMACEN_GENERAL);
    if (!pt) return null;
    const nombre = lugares.find((l) => l.clave === LUGAR_ALMACEN_GENERAL)?.nombre || ALMACEN_RETIRO;
    return { clave: LUGAR_ALMACEN_GENERAL, nombre, punto: pt };
  }
  return null;
}

/** Recogidas primero, luego almacenes. Orden sugerido por cercanía, urgentes primero. */
export function armarRecorrido(
  pedidos: PedidoDelivery[],
  yo: PuntoMapa | null,
  provs: UbicacionesProveedores,
  lugares: LugarDelivery[],
): RecorridoDelivery {
  const pendientes = [...new Map(
    pedidos.filter((p) => !['cancelado', 'entregado'].includes(p.estado)).map((p) => [claveDelivery(p), p]),
  ).values()];

  const recogidas: ParadaRecorrido[] = [];
  const entregas: ParadaRecorrido[] = [];
  const sinUbicacion: PedidoDelivery[] = [];
  const almGen = puntoLugar(lugares, LUGAR_ALMACEN_GENERAL);

  function agrupar(lista: ParadaRecorrido[], tipo: 'recogida' | 'entrega', nombre: string, punto: PuntoMapa, p: PedidoDelivery) {
    const misma = lista.find((x) => distanciaMetros(x.punto, punto) < 30);
    if (misma) misma.pedidos.push(p);
    else lista.push({ tipo, nombre, punto, pedidos: [p] });
  }

  for (const p of pendientes) {
    const recogida = yaRecogido(p) ? null : puntoRecogida(p, provs, almGen);
    const entrega = lugarEntregaPedido(p, lugares);
    if ((!yaRecogido(p) && !recogida) || (!esRetiroAlmacen(p) && !entrega)) sinUbicacion.push(p);
    if (!yaRecogido(p) && !recogida) continue;
    if (recogida) {
      agrupar(recogidas, 'recogida', esRetiroAlmacen(p) ? ALMACEN_RETIRO : p.proveedor_nombre || 'Proveedor', recogida, p);
    }
    if (entrega) {
      agrupar(entregas, 'entrega', entrega.nombre, entrega.punto, p);
    }
  }

  let desde = yo;
  const paradas: ParadaRecorrido[] = yo ? [{ tipo: 'yo', nombre: 'Tú', punto: yo, pedidos: [] }] : [];
  for (const lista of [recogidas, entregas]) {
    while (lista.length) {
      lista.sort((a, b) =>
        Number(b.pedidos.some((p) => p.urgente)) - Number(a.pedidos.some((p) => p.urgente))
        || (desde ? distanciaMetros(desde, a.punto) - distanciaMetros(desde, b.punto) : 0)
        || claveDelivery(a.pedidos[0]).localeCompare(claveDelivery(b.pedidos[0])),
      );
      const parada = lista.shift()!;
      paradas.push(parada);
      desde = parada.punto;
    }
  }
  return { paradas, sinUbicacion };
}

export const etiquetaPedidoRecorrido = (p: PedidoDelivery) => (esRetiroAlmacen(p) ? p.codigo : ocDe(p));
