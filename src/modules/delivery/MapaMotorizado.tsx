/* ============================================================
   La Cantera · Delivery · Mapa del Conductor / Repartidor
   Lienzo completo interactivo con OpenStreetMap y Esri Satelital.
   ============================================================ */
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ALMACEN_RETIRO, CENTRO_MAPA_DEFECTO } from './delivery';
import { escaparHtml } from './deliveryPanel';
import {
  LUGAR_ALMACEN_GENERAL, distanciaTxt, puntoLugar,
  type LugarDelivery, type ParadaRuta, type PuntoMapa, type RutaCalculada,
} from './deliveryRutas';
import type { AtencionDelivery } from './atenciones';
import type { PosicionGps } from './usePosicionGps';

export interface DestinoMapa {
  clave: string;
  nombre: string;
  punto: PuntoMapa;
  metros: number | null;
  cercano: boolean;
}

function iconoConductor(icono = '🛵', rumbo?: number | null): L.DivIcon {
  const tieneRumbo = rumbo != null && Number.isFinite(rumbo);
  const rotacion = tieneRumbo ? `transform: rotate(${Math.round(rumbo)}deg);` : '';
  const html = `
    <div class="dlv-yo-wrap">
      <div class="dlv-yo-radar"></div>
      <div class="dlv-yo-pin" style="${rotacion}">
        ${tieneRumbo ? '<div class="dlv-yo-rumbo"></div>' : ''}
        ${icono}
      </div>
    </div>
  `;
  return L.divIcon({ html, className: 'dlv-yo-divicon', iconSize: [44, 44], iconAnchor: [22, 22] });
}

function chipDestino(html: string, fondo: string, borde: string): L.DivIcon {
  const h = `<div class="dlv-map-chip" style="background:${fondo};border-color:${borde};">${html}</div>`;
  return L.divIcon({ html: h, className: 'dlv-chip-wrap', iconSize: [0, 0], iconAnchor: [0, 0], popupAnchor: [0, -16] });
}

const corto = (s: string, n = 24) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function MapaMotorizado({
  yo,
  destinos,
  almacenGeneral,
  lugares = [],
  ruta,
  iconoVehiculo = '🛵',
  atenciones = [],
  atencionEnfocar,
  ubicacionSolicitada,
  onElegir,
}: {
  yo: PosicionGps | null;
  destinos: DestinoMapa[];
  almacenGeneral: PuntoMapa | null;
  lugares?: LugarDelivery[];
  ruta: { ruta: RutaCalculada | null; paradas: ParadaRuta[] } | null;
  iconoVehiculo?: string;
  atenciones?: AtencionDelivery[];
  atencionEnfocar?: AtencionDelivery | null;
  ubicacionSolicitada?: PosicionGps | null;
  onElegir?: (clave: string) => void;
}) {
  const contenedor = useRef<HTMLDivElement | null>(null);
  const mapa = useRef<L.Map | null>(null);
  const capaDestinos = useRef<L.LayerGroup | null>(null);
  const capaLugares = useRef<L.LayerGroup | null>(null);
  const capaYo = useRef<L.LayerGroup | null>(null);
  const capaAtenciones = useRef<L.LayerGroup | null>(null);
  const capaRuta = useRef<L.LayerGroup | null>(null);
  const capaBaliza = useRef<L.LayerGroup | null>(null);
  const yoMarker = useRef<L.Marker | null>(null);
  const yoCirculo = useRef<L.Circle | null>(null);
  const centrado = useRef(false);
  const [autoSeguir, setAutoSeguir] = useState(true);

  useEffect(() => {
    if (!ubicacionSolicitada || !mapa.current) return;
    setAutoSeguir(true);
    mapa.current.setView([ubicacionSolicitada.lat, ubicacionSolicitada.lng], Math.max(16, mapa.current.getZoom()), { animate: true });
  }, [ubicacionSolicitada]);

  const elegir = useRef(onElegir);
  useEffect(() => { elegir.current = onElegir; }, [onElegir]);

  useEffect(() => {
    if (!contenedor.current || mapa.current) return;
    const centroInicial: [number, number] = almacenGeneral
      ? [almacenGeneral.lat, almacenGeneral.lng]
      : CENTRO_MAPA_DEFECTO;
    const m = L.map(contenedor.current, {
      center: centroInicial,
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
    });

    const calles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    });
    const satelital = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Imágenes &copy; Esri',
    });
    calles.addTo(m);

    capaRuta.current = L.layerGroup().addTo(m);
    capaBaliza.current = L.layerGroup().addTo(m);
    capaDestinos.current = L.layerGroup().addTo(m);
    capaLugares.current = L.layerGroup().addTo(m);
    capaYo.current = L.layerGroup().addTo(m);
    capaAtenciones.current = L.layerGroup().addTo(m);

    L.control.layers({ Calles: calles, Satelital: satelital }, {
      Atención: capaAtenciones.current,
      Proveedores: capaDestinos.current,
      'Puntos de interés': capaLugares.current,
      'Mi vehículo': capaYo.current,
      Ruta: capaRuta.current,
    }, { position: 'topright' }).addTo(m);

    const resize = new ResizeObserver(() => m.invalidateSize());
    resize.observe(contenedor.current);
    mapa.current = m;
    m.on('dragstart', () => setAutoSeguir(false));

    const t = setTimeout(() => m.invalidateSize(), 200);
    return () => {
      resize.disconnect();
      clearTimeout(t);
      m.remove();
      mapa.current = null;
      capaDestinos.current = null;
      capaLugares.current = null;
      capaYo.current = null;
      capaAtenciones.current = null;
      capaRuta.current = null;
      capaBaliza.current = null;
      yoMarker.current = null;
      yoCirculo.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = mapa.current;
    if (!m || !yo || !capaYo.current) return;
    const ll = L.latLng(yo.lat, yo.lng);
    const radio = Math.min(Math.max(yo.precision ?? 0, 8), 600);

    if (!yoMarker.current) {
      yoCirculo.current = L.circle(ll, {
        radius: radio,
        color: '#0284c7',
        weight: 1,
        fillColor: '#38bdf8',
        fillOpacity: 0.14,
        interactive: false,
      }).addTo(capaYo.current);

      yoMarker.current = L.marker(ll, {
        icon: iconoConductor(iconoVehiculo, yo.rumbo),
        zIndexOffset: 1200,
      }).addTo(capaYo.current);
    } else {
      yoMarker.current.setLatLng(ll);
      yoMarker.current.setIcon(iconoConductor(iconoVehiculo, yo.rumbo));
      yoCirculo.current?.setLatLng(ll).setRadius(radio);
    }

    if (autoSeguir) {
      const zoomActual = m.getZoom();
      const zoomObjetivo = Math.max(zoomActual, 16);
      if (!centrado.current) {
        centrado.current = true;
        m.setView(ll, zoomObjetivo, { animate: true });
      } else {
        m.panTo(ll, { animate: true, duration: 0.8 });
      }
    }
  }, [yo, autoSeguir, iconoVehiculo]);

  const claveDestinos = destinos.map((d) => `${d.clave}:${d.punto.lat},${d.punto.lng}:${d.cercano ? 1 : 0}:${Math.round((d.metros ?? -1) / 50)}`).join('|')
    + `|alm:${almacenGeneral ? `${almacenGeneral.lat},${almacenGeneral.lng}` : '-'}`;
  const destinosRef = useRef(destinos);
  useEffect(() => { destinosRef.current = destinos; });

  useEffect(() => {
    const g = capaDestinos.current;
    const gl = capaLugares.current;
    if (!g || !gl) return;
    g.clearLayers();
    gl.clearLayers();

    for (const d of destinosRef.current) {
      const dist = d.metros != null ? ` · ${distanciaTxt(d.metros)}` : '';
      const txt = `<span class="dlv-chip-icon">🏭</span><strong>${escaparHtml(corto(d.nombre))}</strong><span class="dlv-chip-dist">${escaparHtml(dist)}</span>`;
      const fondo = d.cercano ? 'rgba(5, 150, 105, 0.95)' : 'rgba(30, 41, 59, 0.92)';
      const borde = d.cercano ? '#10b981' : '#f59e0b';

      L.marker([d.punto.lat, d.punto.lng], {
        icon: chipDestino(txt, fondo, borde),
        zIndexOffset: d.cercano ? 950 : 800,
      })
        .on('click', () => elegir.current?.(d.clave))
        .addTo(g);
    }

    if (almacenGeneral) {
      const txtAlm = `<span class="dlv-chip-icon">🏬</span><strong>${escaparHtml(ALMACEN_RETIRO)}</strong>`;
      L.marker([almacenGeneral.lat, almacenGeneral.lng], {
        icon: chipDestino(txtAlm, 'rgba(109, 40, 217, 0.92)', '#8b5cf6'),
        zIndexOffset: 700,
      }).addTo(gl);
    }

    for (const lugar of lugares) {
      if (lugar.clave === LUGAR_ALMACEN_GENERAL) continue;
      const pt = puntoLugar(lugares, lugar.clave);
      if (pt) {
        L.marker([pt.lat, pt.lng], {
          icon: chipDestino(`📍 ${escaparHtml(lugar.nombre)}`, '#334155', '#94a3b8'),
        }).addTo(gl);
      }
    }
  }, [claveDestinos, almacenGeneral, lugares]);

  useEffect(() => {
    const g = capaRuta.current;
    const gb = capaBaliza.current;
    const m = mapa.current;
    if (!g || !m) return;
    g.clearLayers();
    gb?.clearLayers();
    if (!ruta?.ruta || ruta.ruta.linea.length < 2) return;

    const recta = ruta.ruta.fuente === 'recta';

    L.polyline(ruta.ruta.linea, {
      color: recta ? '#64748b' : '#0284c7',
      weight: 8,
      opacity: 0.35,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(g);

    const linea = L.polyline(ruta.ruta.linea, {
      color: recta ? '#94a3b8' : '#38bdf8',
      weight: 5,
      opacity: 0.95,
      className: recta ? undefined : 'dlv-ruta-navegacion-animada',
      dashArray: recta ? '8 8' : undefined,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(g);

    ruta.paradas.forEach((p, i) => {
      if (p.tipo === 'yo') return;
      const esEntrega = p.tipo === 'entrega';
      const icono = esEntrega ? '🏬' : '📦';
      const colorBorde = esEntrega ? '#10b981' : '#38bdf8';
      const colorFondo = esEntrega ? 'rgba(6, 78, 59, 0.95)' : 'rgba(15, 23, 42, 0.95)';
      const rotulo = `<span class="dlv-chip-step">${i}</span><span>${icono} ${escaparHtml(corto(p.nombre))}</span>`;

      L.marker([p.punto.lat, p.punto.lng], {
        icon: chipDestino(rotulo, colorFondo, colorBorde),
        zIndexOffset: 1000,
      }).addTo(g);
    });

    if (!autoSeguir) {
      m.fitBounds(linea.getBounds(), { padding: [60, 60], maxZoom: 16 });
    }
  }, [ruta, autoSeguir]);

  useEffect(() => {
    const g = capaAtenciones.current;
    if (!g) return;
    g.clearLayers();
    for (const a of atenciones) {
      L.marker([a.punto.lat, a.punto.lng], {
        icon: chipDestino('<span class="dlv-atencion-pulso">⚠ ATENCIÓN</span>', '#92400e', '#fbbf24'),
        zIndexOffset: 2200,
      }).bindPopup(`<div style="color:#1f2937"><b>⚠ ${escaparHtml(a.autor)}</b><p>${escaparHtml(a.nota)}</p></div>`).addTo(g);
    }
  }, [atenciones]);

  useEffect(() => {
    if (!atencionEnfocar || !mapa.current || !capaAtenciones.current) return;
    setAutoSeguir(false);
    capaAtenciones.current.addTo(mapa.current);
    mapa.current.setView([atencionEnfocar.punto.lat, atencionEnfocar.punto.lng], 17);
  }, [atencionEnfocar]);

  const centrarEnMi = () => {
    setAutoSeguir(true);
    if (mapa.current && yo) {
      mapa.current.setView([yo.lat, yo.lng], Math.max(mapa.current.getZoom(), 16), { animate: true });
    }
  };

  const verTodo = () => {
    setAutoSeguir(false);
    const m = mapa.current;
    if (!m) return;
    const pts: L.LatLngExpression[] = destinos.map((d) => [d.punto.lat, d.punto.lng]);
    if (yo) pts.push([yo.lat, yo.lng]);
    if (almacenGeneral) pts.push([almacenGeneral.lat, almacenGeneral.lng]);
    if (ruta?.ruta) pts.push(...ruta.ruta.linea);
    if (pts.length) {
      m.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 16 });
    }
  };

  return (
    <div className="dlv-mapa-canvas-root">
      <div ref={contenedor} className="dlv-mapa-lienzo-full" />
      <div className="dlv-mapa-flotantes">
        <button
          type="button"
          className={`dlv-btn-mapa-flotante ${autoSeguir ? 'activo' : ''}`}
          onClick={centrarEnMi}
          title={autoSeguir ? 'Modo Navegación activo (centrado en vehículo)' : 'Reanudar seguimiento en vivo'}
          disabled={!yo}
          style={autoSeguir ? { borderColor: '#38bdf8', color: '#38bdf8' } : undefined}
        >
          🧭
        </button>
        <button
          type="button"
          className="dlv-btn-mapa-flotante"
          onClick={verTodo}
          title="Ver ruta completa"
        >
          🗺
        </button>
      </div>
    </div>
  );
}
