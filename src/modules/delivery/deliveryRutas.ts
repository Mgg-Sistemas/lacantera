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

export function urlOsrm(
  puntos: PuntoMapa[],
  base = OSRM_BASE,
  conPasos = false,
  conAlternativas = false,
): string | null {
  if (puntos.length < 2) return null;
  const coords = puntos.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  return `${base}/route/v1/driving/${coords}?overview=full&geometries=geojson&alternatives=${conAlternativas ? 'true' : 'false'}&steps=${conPasos ? 'true' : 'false'}`;
}

export interface PasoNavegacion {
  instruccion: string;
  icono: string;
  calle: string;
  distanciaM: number;
  duracionS: number;
  punto: PuntoMapa;
  tipo: string;
  giro?: string;
  salida?: PuntoMapa;
}

export interface RutaCalculada {
  metros: number;
  segundos: number | null;
  linea: [number, number][];
  fuente: 'osrm' | 'recta';
  pasos?: PasoNavegacion[];
  resumenVia?: string;
  alternativasEvaluadas?: number;
}

export function traducirManiobraOsrm(
  tipo: string,
  giro?: string,
  calle?: string,
): { icono: string; instruccion: string } {
  const c = (calle ?? '').trim();
  const hacia = c ? ` hacia ${c}` : '';
  if (tipo === 'arrive') return { icono: '🏁', instruccion: c ? `Llegaste a ${c}` : 'Llegaste a tu destino' };
  if (tipo === 'depart') return { icono: '🚀', instruccion: c ? `Sal por ${c}` : 'Inicia el recorrido' };
  if (tipo === 'roundabout' || tipo === 'rotary') {
    return { icono: '🔄', instruccion: c ? `En la rotonda, toma la salida${hacia}` : 'Toma la salida en la rotonda' };
  }
  switch (giro) {
    case 'left': return { icono: '⬅️', instruccion: `Gira a la izquierda${hacia}` };
    case 'right': return { icono: '➡️', instruccion: `Gira a la derecha${hacia}` };
    case 'slight left': return { icono: '↖️', instruccion: `Mantente a la izquierda${hacia}` };
    case 'slight right': return { icono: '↗️', instruccion: `Mantente a la derecha${hacia}` };
    case 'sharp left': return { icono: '↙️', instruccion: `Giro cerrado a la izquierda${hacia}` };
    case 'sharp right': return { icono: '↘️', instruccion: `Giro cerrado a la derecha${hacia}` };
    case 'uturn': return { icono: '↩️', instruccion: `Da vuelta en U${hacia}` };
    default: return { icono: '⬆️', instruccion: c ? `Continúa por ${c}` : 'Continúa recto' };
  }
}

export function parsearOsrm(json: unknown): RutaCalculada | null {
  const j = json as {
    code?: string;
    routes?: Array<{
      distance?: number;
      duration?: number;
      geometry?: { coordinates?: unknown };
      legs?: Array<{
        summary?: string;
        steps?: Array<{
          distance?: number;
          duration?: number;
          name?: string;
          geometry?: { coordinates?: unknown };
          maneuver?: { type?: string; modifier?: string; location?: unknown };
        }>;
      }>;
    }>;
  } | null;
  if (!j || j.code !== 'Ok' || !Array.isArray(j.routes) || !j.routes.length) return null;
  const candidatas = j.routes
    .filter((rt) => Array.isArray(rt.geometry?.coordinates) && (rt.geometry?.coordinates as unknown[]).length >= 2 && Number.isFinite(Number(rt.distance)))
    .sort((a, b) => (Number(a.duration) || Infinity) - (Number(b.duration) || Infinity) || (Number(a.distance) || Infinity) - (Number(b.distance) || Infinity));
  if (!candidatas.length) return null;
  const r = candidatas[0];
  const coords = Array.isArray(r.geometry?.coordinates) ? (r.geometry?.coordinates as unknown[]) : [];
  const linea: [number, number][] = [];
  for (const c of coords) {
    if (!Array.isArray(c) || c.length < 2) continue;
    const p = puntoValido(c[1], c[0]);
    if (p) linea.push([p.lat, p.lng]);
  }
  const metros = Number(r.distance);
  if (linea.length < 2 || !Number.isFinite(metros)) return null;
  const s = Number(r.duration);

  const pasos: PasoNavegacion[] = [];
  const resumenes: string[] = [];
  if (Array.isArray(r.legs)) {
    for (const leg of r.legs) {
      if (leg.summary?.trim()) resumenes.push(leg.summary.trim());
      for (const st of leg.steps ?? []) {
        const loc = Array.isArray(st.maneuver?.location) ? st.maneuver?.location : null;
        const pt = loc && loc.length >= 2 ? puntoValido(loc[1], loc[0]) : null;
        if (!pt) continue;
        const tipo = st.maneuver?.type ?? 'continue';
        const giro = st.maneuver?.modifier;
        const calle = (st.name ?? '').trim();
        const tr = traducirManiobraOsrm(tipo, giro, calle);
        pasos.push({
          icono: tr.icono,
          instruccion: tr.instruccion,
          calle,
          distanciaM: Math.max(0, Math.round(Number(st.distance) || 0)),
          duracionS: Math.max(0, Math.round(Number(st.duration) || 0)),
          punto: pt,
          tipo,
          giro,
          salida: Array.isArray(st.geometry?.coordinates)
            ? st.geometry.coordinates
              .map((c: unknown) => (Array.isArray(c) ? puntoValido(c[1], c[0]) : null))
              .find((p: PuntoMapa | null) => p && distanciaMetros(pt, p) >= 25) ?? undefined
            : undefined,
        });
      }
    }
  }
  const viaMasLarga = pasos.slice().sort((a, b) => b.distanciaM - a.distanciaM).find((x) => x.calle)?.calle;
  const resumenVia = resumenes.join(' → ') || viaMasLarga || undefined;

  return {
    metros,
    segundos: Number.isFinite(s) ? s : null,
    linea,
    fuente: 'osrm',
    ...(pasos.length ? { pasos } : {}),
    ...(resumenVia ? { resumenVia } : {}),
    ...(candidatas.length > 1 ? { alternativasEvaluadas: candidatas.length } : {}),
  };
}

export const leerRespuestaOsrm = parsearOsrm;

export function rutaRecta(puntos: PuntoMapa[]): RutaCalculada {
  const ps = puntos.filter((p) => puntoValido(p?.lat, p?.lng));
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

export const RECALCULAR_RUTA_M = 400;
export const DESVIO_RUTA_M = 65;

const OSRM_MIN_MS = 1_100;
const OSRM_TIMEOUT_MS = 8_000;
const CACHE_MAX = 40;
const cacheRutas = new Map<string, RutaCalculada>();
let ultimoPedidoOsrm = 0;
let colaOsrm: Promise<unknown> = Promise.resolve();

export function calcularRuta(
  puntos: PuntoMapa[],
  fetcher: typeof fetch = fetch,
  conPasos = false,
  conAlternativas = false,
  forzar = false,
): Promise<RutaCalculada> {
  if (puntos.length < 2) return Promise.resolve(rutaRecta(puntos));
  const k = `${claveRuta(puntos)}${conPasos ? ':steps' : ''}${conAlternativas ? ':alt' : ''}`;
  const hit = cacheRutas.get(k);
  if (hit && !forzar) return Promise.resolve(hit);
  const url = urlOsrm(puntos, OSRM_BASE, conPasos, conAlternativas);
  const tarea = colaOsrm.then(async (): Promise<RutaCalculada> => {
    const otra = cacheRutas.get(k);
    if (otra && !forzar) return otra;
    if (!url || typeof fetcher === 'undefined') return rutaRecta(puntos);
    const espera = OSRM_MIN_MS - (Date.now() - ultimoPedidoOsrm);
    if (espera > 0) await new Promise((r) => setTimeout(r, espera));
    ultimoPedidoOsrm = Date.now();
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimeout(() => ctrl?.abort(), OSRM_TIMEOUT_MS);
    try {
      const res = await fetcher(url, { signal: ctrl?.signal });
      const r = res.ok ? parsearOsrm(await res.json()) : null;
      if (!r) return rutaRecta(puntos);
      if (cacheRutas.size >= CACHE_MAX) cacheRutas.delete(cacheRutas.keys().next().value as string);
      cacheRutas.set(k, r);
      return r;
    } catch {
      return rutaRecta(puntos);
    } finally {
      clearTimeout(t);
    }
  });
  colaOsrm = tarea.catch(() => undefined);
  return tarea;
}

export function calcularMejorRuta(puntos: PuntoMapa[], fetcher: typeof fetch = fetch, forzar = false): Promise<RutaCalculada> {
  return calcularRuta(puntos, fetcher, true, true, forzar);
}

export function desviadoDeRuta(yo: PuntoMapa | null, linea: Array<[number, number]>, umbralM = DESVIO_RUTA_M): boolean {
  if (!yo || linea.length < 2) return false;
  const escalaY = 111_320;
  const escalaX = escalaY * Math.cos((yo.lat * Math.PI) / 180);
  for (let i = 1; i < linea.length; i++) {
    const ax = (linea[i - 1][1] - yo.lng) * escalaX;
    const ay = (linea[i - 1][0] - yo.lat) * escalaY;
    const bx = (linea[i][1] - yo.lng) * escalaX;
    const by = (linea[i][0] - yo.lat) * escalaY;
    const dx = bx - ax;
    const dy = by - ay;
    const largo2 = dx * dx + dy * dy;
    const t = largo2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / largo2)) : 0;
    if (Math.hypot(ax + t * dx, ay + t * dy) <= umbralM) return false;
  }
  return true;
}

export function pasoActivo(
  pasos: PasoNavegacion[] | undefined,
  yo: PuntoMapa | null,
): { actual: PasoNavegacion; siguiente: PasoNavegacion | null; metrosHastaManiobra: number | null; indice: number } | null {
  if (!pasos?.length) return null;
  if (!yo) {
    return {
      actual: pasos[0],
      siguiente: pasos[1] ?? null,
      metrosHastaManiobra: pasos[0].distanciaM,
      indice: 0,
    };
  }
  let idx = 0;
  for (let i = 0; i < pasos.length; i++) {
    const d = distanciaMetros(yo, pasos[i].punto);
    if (i === 0 && pasos[i].tipo === 'depart' && pasos.length > 1 && d < 60) {
      idx = 1;
      continue;
    }
    idx = i;
    if (d > 28 || i === pasos.length - 1) break;
  }
  const actual = pasos[idx];
  const siguiente = pasos[idx + 1] ?? null;
  return {
    actual,
    siguiente,
    metrosHastaManiobra: Math.round(distanciaMetros(yo, actual.punto)),
    indice: idx,
  };
}

export function tiempoRutaTxt(segundos: number | null | undefined): string {
  const tiempo = duracionTxt(segundos);
  return tiempo ? `Sin tráfico: ${tiempo} · Con tráfico: ${duracionTxt((segundos as number) * 1.5)}*` : '';
}
