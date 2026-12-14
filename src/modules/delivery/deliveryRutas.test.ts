import { describe, it, vi } from 'vitest';
import assert from 'node:assert/strict';
import { ALMACEN_RETIRO, type PedidoDelivery } from './delivery';
import {
  calcularMejorRuta, calcularRuta, claveRuta, desviadoDeRuta, distanciaTxt, duracionTxt,
  entregaEnAlmacenPrincipal, leerRespuestaOsrm, masCercano, ordenarDisponibles, ordenarPorCercania,
  paradasRuta, parsearOsrm, pasoActivo, puntoLugar, puntoRecogida, rutaRecta, siguienteParada,
  tiempoRutaTxt, traducirManiobraOsrm, urlGoogleMapsRuta, urlOsrm, urlWaze, yaRecogido,
  type UbicacionesProveedores,
} from './deliveryRutas';

const yo = { lat: 8.2869, lng: -62.7467 };
const provA = { lat: 8.2969, lng: -62.7467 }; // ~1,1 km al norte
const provB = { lat: 8.3269, lng: -62.7467 }; // ~4,4 km al norte
const alm = { lat: 8.2700, lng: -62.7600 };
const provs: UbicacionesProveedores = new Map([[1, provA], [2, provB]]);

const P = (o: Partial<PedidoDelivery>) => ({
  origen: 'compra' as const, proveedor_id: 1, proveedor_nombre: 'FERRETERÍA A', almacen_destino: 'General', fotos_recibo: [], urgente: false, ...o,
});

describe('Delivery rutas · textos', () => {
  it('distancia en m / km con coma decimal', () => {
    assert.equal(distanciaTxt(null), '—');
    assert.equal(distanciaTxt(3), '10 m');
    assert.equal(distanciaTxt(846), '850 m');
    assert.equal(distanciaTxt(2430), '2,4 km');
    assert.equal(distanciaTxt(12_400), '12 km');
  });
  it('duración', () => {
    assert.equal(duracionTxt(null), '');
    assert.equal(duracionTxt(20), '≈ 1 min');
    assert.equal(duracionTxt(12 * 60), '≈ 12 min');
    assert.equal(duracionTxt(65 * 60), '≈ 1 h 05 min');
  });
});

describe('Delivery rutas · paradas', () => {
  it('lugar fijo sin marcar = null', () => {
    assert.equal(puntoLugar([{ clave: 'alm_gen', nombre: ALMACEN_RETIRO, lat: null, lng: null, actualizado_en: null, actualizado_por: null }], 'alm_gen'), null);
    assert.deepEqual(
      puntoLugar([{ clave: 'alm_gen', nombre: ALMACEN_RETIRO, lat: 8.27, lng: -62.76, actualizado_en: null, actualizado_por: null }], 'alm_gen'),
      { lat: 8.27, lng: -62.76 },
    );
  });

  it('recogida: proveedor en compras, Almacén General en retiros', () => {
    assert.deepEqual(puntoRecogida(P({}), provs, alm), provA);
    assert.equal(puntoRecogida(P({ proveedor_id: 999 }), provs, alm), null);
    assert.deepEqual(puntoRecogida(P({ origen: 'almacen' }), provs, alm), alm);
  });

  it('General se entrega en Almacén principal; otro destino no tiene punto fijo', () => {
    assert.equal(entregaEnAlmacenPrincipal({ almacen_destino: null }), true);
    assert.equal(entregaEnAlmacenPrincipal({ almacen_destino: 'General' }), true);
    assert.equal(entregaEnAlmacenPrincipal({ almacen_destino: ALMACEN_RETIRO }), true);
    assert.equal(entregaEnAlmacenPrincipal({ almacen_destino: 'Depósito Planta 2' }), false);
  });

  it('OC: yo → proveedor → almacén; ya recogida: yo → almacén', () => {
    assert.deepEqual(paradasRuta(P({}), yo, provs, alm).map((x) => x.tipo), ['yo', 'recogida', 'entrega']);
    assert.equal(paradasRuta(P({}), yo, provs, alm)[1].nombre, 'FERRETERÍA A');
    const recogida = P({ fotos_recibo: [{ path: 'x', filename: 'x' }] });
    assert.equal(yaRecogido(recogida), true);
    assert.deepEqual(paradasRuta(recogida, yo, provs, alm).map((x) => x.tipo), ['yo', 'entrega']);
  });

  it('retiro: yo → Almacén General; sin almacén marcado solo queda yo', () => {
    const r = paradasRuta(P({ origen: 'almacen' }), yo, provs, alm);
    assert.deepEqual(r.map((x) => [x.tipo, x.nombre]), [['yo', 'Tú'], ['recogida', ALMACEN_RETIRO]]);
    assert.deepEqual(paradasRuta(P({ origen: 'almacen' }), yo, provs, null).map((x) => x.tipo), ['yo']);
  });

  it('sin GPS no hay «yo»; proveedor sin punto se salta', () => {
    assert.deepEqual(paradasRuta(P({}), null, provs, alm).map((x) => x.tipo), ['recogida', 'entrega']);
    assert.deepEqual(paradasRuta(P({ proveedor_id: 999 }), yo, provs, alm).map((x) => x.tipo), ['yo', 'entrega']);
  });

  it('proveedor en el mismo sitio que el almacén: una sola parada', () => {
    const m: UbicacionesProveedores = new Map([[1, { lat: alm.lat + 0.0001, lng: alm.lng }]]);
    assert.deepEqual(paradasRuta(P({}), yo, m, alm).map((x) => x.tipo), ['yo', 'recogida']);
  });
});

describe('Delivery rutas · cercanía', () => {
  const items = [{ id: 'lejos', prov: 2 }, { id: 'sin', prov: 999 }, { id: 'cerca', prov: 1 }];
  const punto = (x: { prov: number }) => provs.get(x.prov) ?? null;

  it('ordena del más cercano al más lejano, sin punto al final', () => {
    const r = ordenarPorCercania(items, punto, yo);
    assert.deepEqual(r.map((x) => x.item.id), ['cerca', 'lejos', 'sin']);
    assert.ok((r[0].metros ?? 0) > 1000);
    assert.ok((r[0].metros ?? 0) < 1200);
    assert.equal(r[2].metros, null);
    assert.equal(masCercano(r)?.item.id, 'cerca');
  });

  it('sin mi ubicación queda el orden original y no hay más cercano', () => {
    const r = ordenarPorCercania(items, punto, null);
    assert.deepEqual(r.map((x) => x.item.id), ['lejos', 'sin', 'cerca']);
    assert.equal(masCercano(r), null);
  });

  it('por tomar: urgentes primero y, dentro, por distancia', () => {
    const f = (id: string, urgente: boolean, d: number | null) => ({ id, d, p: { urgente } });
    const lista = [f('n-lejos', false, 5000), f('u-lejos', true, 9000), f('n-sin', false, null), f('n-cerca', false, 100), f('u-cerca', true, 200)];
    assert.deepEqual(ordenarDisponibles(lista, (x) => x.d).map((x) => x.id), ['u-cerca', 'u-lejos', 'n-cerca', 'n-lejos', 'n-sin']);
  });
});

describe('Delivery rutas · enlaces y OSRM', () => {
  it('Google Maps: origen, destino y paradas intermedias', () => {
    const u = urlGoogleMapsRuta([yo, provA, alm]) as string;
    assert.ok(u.startsWith('https://www.google.com/maps/dir/?api=1&'));
    const q = new URL(u).searchParams;
    assert.equal(q.get('origin'), '8.286900,-62.746700');
    assert.equal(q.get('destination'), '8.270000,-62.760000');
    assert.equal(q.get('waypoints'), '8.296900,-62.746700');
    assert.equal(q.get('travelmode'), 'driving');
    assert.equal(urlGoogleMapsRuta([yo]), null);
    const sin = new URL(urlGoogleMapsRuta([provA], false) as string).searchParams;
    assert.equal(sin.get('origin'), null);
    assert.equal(sin.get('destination'), '8.296900,-62.746700');
  });

  it('URL de OSRM en lng,lat', () => {
    assert.equal(urlOsrm([yo]), null);
    assert.equal(
      urlOsrm([yo, provA]),
      'https://router.project-osrm.org/route/v1/driving/-62.746700,8.286900;-62.746700,8.296900?overview=full&geometries=geojson&alternatives=false&steps=false',
    );
  });

  it('lee la respuesta de OSRM (y descarta la que no sirve)', () => {
    const ok = { code: 'Ok', routes: [{ distance: 1520.4, duration: 260.1, geometry: { coordinates: [[-62.7467, 8.2869], [-62.7460, 8.2900], [-62.7467, 8.2969]] } }] };
    const r = parsearOsrm(ok);
    assert.equal(r?.fuente, 'osrm');
    assert.ok(Math.abs((r?.metros ?? 0) - 1520.4) < 0.01);
    assert.ok(Math.abs((r?.segundos ?? 0) - 260.1) < 0.01);
    assert.deepEqual(r?.linea[0], [8.2869, -62.7467]);
    assert.equal(leerRespuestaOsrm(ok)?.fuente, 'osrm');
    assert.equal(parsearOsrm({ code: 'NoRoute', routes: [] }), null);
    assert.equal(parsearOsrm(null), null);
    assert.equal(parsearOsrm({ code: 'Ok', routes: [{ distance: 1, geometry: { coordinates: [[1, 2]] } }] }), null);
  });

  it('línea recta = suma de tramos, sin tiempo', () => {
    const r = rutaRecta([yo, provA, provB]);
    assert.ok(r !== null);
    assert.equal(r.fuente, 'recta');
    assert.equal(r.segundos, null);
    assert.ok(r.metros > 4300 && r.metros < 4500);
    assert.equal(r.linea.length, 3);
  });

  it('clave de caché a 4 decimales', () => {
    assert.equal(claveRuta([yo, provA]), '8.2869,-62.7467|8.2969,-62.7467');
    assert.equal(claveRuta([{ lat: 8.28691, lng: -62.74671 }]), claveRuta([{ lat: 8.28689, lng: -62.74669 }]));
  });
});

describe('Delivery rutas · Waze y siguiente parada', () => {
  it('Waze navega al punto; sin punto válido no hay enlace', () => {
    assert.equal(urlWaze(provA), 'https://waze.com/ul?ll=8.296900,-62.746700&navigate=yes');
    assert.equal(urlWaze(null), null);
    assert.equal(urlWaze({ lat: Number.NaN, lng: 1 }), null);
  });
  it('sin recoger, la siguiente parada es el proveedor; ya recogido, el almacén', () => {
    assert.equal(siguienteParada(P({}), provs, alm)?.tipo, 'recogida');
    const recogido = siguienteParada(P({ fotos_recibo: [{ path: 'x', filename: 'x.jpg' }] }), provs, alm);
    assert.equal(recogido?.tipo, 'entrega');
    assert.equal(siguienteParada(P({ proveedor_id: 999 }), provs, null), null);
  });
});

describe('Delivery rutas · modo conducción y caché', () => {
  it('calcularRuta usa OSRM, cachea y ante fallo cae a recta', async () => {
    const ok = { code: 'Ok', routes: [{ distance: 2000, duration: 300, geometry: { coordinates: [[-62.70, 8.20], [-62.71, 8.21]] } }] };
    const f1 = vi.fn(async () => new Response(JSON.stringify(ok), { status: 200 }));
    const a = { lat: 8.2, lng: -62.7 };
    const b = { lat: 8.21, lng: -62.71 };
    const r1 = await calcularRuta([a, b], f1 as unknown as typeof fetch);
    assert.equal(r1.fuente, 'osrm');
    const r2 = await calcularRuta([a, b], f1 as unknown as typeof fetch);
    assert.equal(r2, r1);
    assert.equal(f1.mock.calls.length, 1);
    const falla = vi.fn(async () => { throw new Error('sin red'); });
    const r3 = await calcularRuta([a, { lat: 8.3, lng: -62.8 }], falla as unknown as typeof fetch);
    assert.equal(r3.fuente, 'recta');
  });

  it('traduce maniobras de OSRM y detecta desvíos por tramo', () => {
    assert.deepEqual(traducirManiobraOsrm('turn', 'right', 'Av. Principal'), {
      icono: '➡️',
      instruccion: 'Gira a la derecha hacia Av. Principal',
    });
    const linea: Array<[number, number]> = [[8.28, -62.75], [8.30, -62.75]];
    assert.equal(desviadoDeRuta({ lat: 8.29, lng: -62.75 }, linea), false);
    assert.equal(desviadoDeRuta({ lat: 8.29, lng: -62.748 }, linea), true);
  });

  it('pasoActivo, tiempoRutaTxt y recalcular forzado funcionan correctamente', async () => {
    const r = parsearOsrm({
      code: 'Ok',
      routes: [{
        distance: 1200,
        duration: 180,
        geometry: { coordinates: [[-62.7467, 8.2869], [-62.7467, 8.2969]] },
        legs: [{
          steps: [
            { distance: 150, duration: 20, name: 'Calle 1', maneuver: { type: 'depart', location: [-62.7467, 8.2869] } },
            { distance: 900, duration: 120, name: 'Av. Las Américas', maneuver: { type: 'turn', modifier: 'left', location: [-62.7467, 8.2900] } },
            { distance: 0, duration: 0, name: 'Destino', maneuver: { type: 'arrive', location: [-62.7467, 8.2969] } },
          ],
        }],
      }],
    });
    assert.equal(pasoActivo(r?.pasos, yo)?.indice, 1);
    assert.equal(tiempoRutaTxt(420), 'Sin tráfico: ≈ 7 min · Con tráfico: ≈ 11 min*');
    const puntos = [{ lat: 8.31, lng: -62.71 }, { lat: 8.32, lng: -62.72 }];
    const f = vi.fn(async () => new Response(JSON.stringify({ code: 'Ok', routes: [{ distance: 2000, duration: 300, geometry: { coordinates: [[-62.71, 8.31], [-62.72, 8.32]] } }] })));
    await calcularMejorRuta(puntos, f as unknown as typeof fetch);
    await calcularMejorRuta(puntos, f as unknown as typeof fetch);
    assert.equal(f.mock.calls.length, 1);
    await calcularMejorRuta(puntos, f as unknown as typeof fetch, true);
    assert.equal(f.mock.calls.length, 2);
  });
});
