/* ============================================================
   La Cantera · Delivery · Rutas, cercanía y OSRM
   Las coordenadas reales del almacén viven en Supabase (`delivery_lugares`),
   nunca quemadas en el repositorio público.
   ============================================================ */
import { puntoValido, type PuntoMapa } from '@/modules/proveedores/ubicacionProveedor';
import { ALMACEN_RETIRO, almacenRecepcion, esRetiroAlmacen, type PedidoDelivery } from './delivery';
import { distanciaMetros } from './deliveryMovil';

export { puntoValido };
export type { PuntoMapa };

export const LUGAR_ALMACEN_GENERAL = 'alm_gen';

export interface LugarDelivery {
  clave: string;
  nombre: string;
  almacen_id?: number | null;
  lat: number | null;
  lng: number | null;
  actualizado_en: string | null;
  actualizado_por: string | null;
}

export type UbicacionesProveedores = Map<number, PuntoMapa>;

export function puntoLugar(lugares: LugarDelivery[], clave: string): PuntoMapa | null {
  const l = lugares.find((x) => x.clave === clave);
  return l ? puntoValido(l.lat, l.lng) : null;
}

export function distanciaTxt(metros: number | null | undefined): string {
  if (metros == null || !Number.isFinite(metros) || metros < 0) return '—';
  if (metros < 1000) return `${Math.max(10, Math.round(metros / 10) * 10)} m`;
  const km = metros / 1000;
  return `${km.toLocaleString('es-VE', { minimumFractionDigits: km < 10 ? 1 : 0, maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

export function duracionTxt(segundos: number | null | undefined): string {
  if (segundos == null || !Number.isFinite(segundos) || segundos < 0) return '';
  const min = Math.max(1, Math.round(segundos / 60));
  if (min < 60) return `≈ ${min} min`;
  return `≈ ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

export function yaRecogido(p: Pick<PedidoDelivery, 'fotos_recibo'>): boolean {
  return (p.fotos_recibo?.length ?? 0) > 0;
}

export function entregaEnAlmacenPrincipal(p: Pick<PedidoDelivery, 'almacen_destino'>): boolean {
  const a = almacenRecepcion(p);
  return !a || /general/i.test(a) || a === ALMACEN_RETIRO;
}

export function puntoRecogida(
  p: Pick<PedidoDelivery, 'origen' | 'proveedor_id'>,
  provs: UbicacionesProveedores,
  almacenPrincipal: PuntoMapa | null,
): PuntoMapa | null {
  if (esRetiroAlmacen(p)) return almacenPrincipal;
  return p.proveedor_id != null ? provs.get(p.proveedor_id) ?? null : null;
}

export function puntoEntrega(
  p: Pick<PedidoDelivery, 'origen' | 'almacen_destino'>,
  almacenPrincipal: PuntoMapa | null,
): PuntoMapa | null {
  if (esRetiroAlmacen(p)) return null;
  return entregaEnAlmacenPrincipal(p) ? almacenPrincipal : null;
}

export interface ParadaRuta {
  tipo: 'yo' | 'recogida' | 'entrega';
  nombre: string;
  direccion?: string | null;
  punto: PuntoMapa;
}

const MISMO_LUGAR_M = 30;

export function paradasRuta(
  p: Pick<PedidoDelivery, 'origen' | 'proveedor_id' | 'proveedor_nombre' | 'almacen_destino' | 'fotos_recibo'>,
  yo: PuntoMapa | null,
  provs: UbicacionesProveedores,
  almacenPrincipal: PuntoMapa | null,
): ParadaRuta[] {
  const out: ParadaRuta[] = [];
  if (yo) out.push({ tipo: 'yo', nombre: 'Tú', punto: yo });
  const recogida = yaRecogido(p) ? null : puntoRecogida(p, provs, almacenPrincipal);
  if (recogida) {
    const dir = 'proveedor_direccion' in p && typeof (p as { proveedor_direccion?: string | null }).proveedor_direccion === 'string'
      ? (p as { proveedor_direccion?: string | null }).proveedor_direccion
      : null;
    out.push({
      tipo: 'recogida',
      nombre: esRetiroAlmacen(p) ? ALMACEN_RETIRO : (p.proveedor_nombre?.trim() || 'Proveedor'),
      direccion: esRetiroAlmacen(p) ? ALMACEN_RETIRO : dir,
      punto: recogida,
    });
  }
  const entrega = puntoEntrega(p, almacenPrincipal);
  if (entrega && !(recogida && distanciaMetros(recogida, entrega) < MISMO_LUGAR_M)) {
    out.push({
      tipo: 'entrega',
      nombre: p.almacen_destino?.trim() || ALMACEN_RETIRO,
      direccion: p.almacen_destino?.trim() || ALMACEN_RETIRO,
      punto: entrega,
    });
  }
  return out;
}

export interface ConDistancia<T> {
  item: T;
  metros: number | null;
}

export function ordenarPorCercania<T>(items: T[], punto: (x: T) => PuntoMapa | null, desde: PuntoMapa | null): ConDistancia<T>[] {
  const con = items.map((item, i) => {
    const p = desde ? punto(item) : null;
    return { item, metros: desde && p ? distanciaMetros(desde, p) : null, i };
  });
  con.sort((a, b) => {
    if (a.metros == null && b.metros == null) return a.i - b.i;
    if (a.metros == null) return 1;
    if (b.metros == null) return -1;
    return a.metros - b.metros || a.i - b.i;
  });
  return con.map(({ item, metros }) => ({ item, metros }));
}

export function masCercano<T>(lista: ConDistancia<T>[]): ConDistancia<T> | null {
  let mejor: ConDistancia<T> | null = null;
  for (const x of lista) if (x.metros != null && (mejor == null || x.metros < (mejor.metros as number))) mejor = x;
  return mejor;
}

export function ordenarDisponibles<T extends { p: Pick<PedidoDelivery, 'urgente'> }>(
  items: T[],
  distancia: (x: T) => number | null,
): T[] {
  return items.map((x, i) => ({ x, i, d: distancia(x) })).sort((a, b) => {
    const u = (b.x.p.urgente ? 1 : 0) - (a.x.p.urgente ? 1 : 0);
    if (u) return u;
    if (a.d == null && b.d == null) return a.i - b.i;
    if (a.d == null) return 1;
    if (b.d == null) return -1;
    return a.d - b.d || a.i - b.i;
  }).map((y) => y.x);
}

const ll = (p: PuntoMapa) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

export function urlGoogleMapsRuta(paradas: PuntoMapa[], conOrigen = true): string | null {
  const ps = paradas.filter((p) => puntoValido(p?.lat, p?.lng));
  if (!ps.length || (conOrigen && ps.length < 2)) return null;
  const origen = conOrigen ? ps[0] : null;
  const resto = conOrigen ? ps.slice(1) : ps;
  const destino = resto[resto.length - 1];
  const intermedios = resto.slice(0, -1);
  const q = new URLSearchParams({ api: '1' });
  if (origen) q.set('origin', ll(origen));
  q.set('destination', ll(destino));
  if (intermedios.length) q.set('waypoints', intermedios.map(ll).join('|'));
  q.set('travelmode', 'driving');
  return `https://www.google.com/maps/dir/?${q.toString()}`;
}

export function urlWaze(p: PuntoMapa | null | undefined): string | null {
  if (!p || !puntoValido(p.lat, p.lng)) return null;
  return `https://waze.com/ul?ll=${ll(p)}&navigate=yes`;
}

export function urlNavegacionDestino(
  destino: PuntoMapa | null | undefined,
  yo: PuntoMapa | null | undefined,
  direccionTexto?: string | null,
): string | null {
  const q = new URLSearchParams({ api: '1', travelmode: 'driving' });
  if (yo && puntoValido(yo.lat, yo.lng)) q.set('origin', ll(yo));
  if (destino && puntoValido(destino.lat, destino.lng)) {
    q.set('destination', ll(destino));
    return `https://www.google.com/maps/dir/?${q.toString()}`;
  }
  if (direccionTexto?.trim()) {
    q.set('destination', `${direccionTexto.trim()}, Venezuela`);
    return `https://www.google.com/maps/dir/?${q.toString()}`;
  }
  return null;
}

export function siguienteParada(
  p: Pick<PedidoDelivery, 'origen' | 'proveedor_id' | 'proveedor_nombre' | 'almacen_destino' | 'fotos_recibo'>,
  provs: UbicacionesProveedores,
  almacenPrincipal: PuntoMapa | null,
): ParadaRuta | null {
  return paradasRuta(p, null, provs, almacenPrincipal)[0] ?? null;
}

export const OSRM_BASE = 'https://router.project-osrm.org';

export function urlOsrm(puntos: PuntoMapa[], base = OSRM_BASE): string | null {
  if (puntos.length < 2) return null;
  const coords = puntos.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  return `${base}/route/v1/driving/${coords}?overview=full&geometries=geojson&alternatives=false&steps=false`;
}

export interface RutaCalculada {
  metros: number;
  segundos: number | null;
  linea: [number, number][];
  fuente: 'calle' | 'recta';
}

export function leerRespuestaOsrm(json: unknown): RutaCalculada | null {
  const r = (json as { routes?: Array<{ distance?: number; duration?: number; geometry?: { coordinates?: unknown[] } }> })?.routes?.[0];
  if (!r) return null;
  const coords = r.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const linea: [number, number][] = [];
  for (const c of coords) {
    if (Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number') {
      linea.push([c[1], c[0]]);
    }
  }
  if (linea.length < 2 || typeof r.distance !== 'number') return null;
  return {
    metros: r.distance,
    segundos: typeof r.duration === 'number' ? r.duration : null,
    linea,
    fuente: 'calle',
  };
}

export function rutaRecta(puntos: PuntoMapa[]): RutaCalculada | null {
  const ps = puntos.filter((p) => puntoValido(p?.lat, p?.lng));
  if (ps.length < 2) return null;
  let metros = 0;
  for (let i = 1; i < ps.length; i++) metros += distanciaMetros(ps[i - 1], ps[i]);
  return {
    metros,
    segundos: null,
    linea: ps.map((p) => [p.lat, p.lng]),
    fuente: 'recta',
  };
}

export function claveRuta(puntos: PuntoMapa[]): string {
  return puntos.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
}

export const RECALCULAR_RUTA_M = 80;

const cacheRutas = new Map<string, RutaCalculada>();
let ultimoPedidoOsrm = 0;
let colaOsrm = Promise.resolve();

export async function calcularRuta(puntos: PuntoMapa[]): Promise<RutaCalculada | null> {
  const recta = rutaRecta(puntos);
  if (!recta) return null;
  const k = claveRuta(puntos);
  const hit = cacheRutas.get(k);
  if (hit) return hit;
  const url = urlOsrm(puntos);
  if (!url || typeof fetch === 'undefined') return recta;
  return new Promise((resolve) => {
    colaOsrm = colaOsrm.then(async () => {
      const espera = Math.max(0, 1100 - (Date.now() - ultimoPedidoOsrm));
      if (espera) await new Promise((r) => setTimeout(r, espera));
      ultimoPedidoOsrm = Date.now();
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const r = leerRespuestaOsrm(await res.json());
        if (r) {
          cacheRutas.set(k, r);
          resolve(r);
          return;
        }
      } catch {
        // fallback a línea recta
      }
      resolve(recta);
    });
  });
}
