/* ============================================================
   La Cantera · Delivery / Carga Pesada Móvil (Teléfono)
   Lienzo nocturno con mapa protagonista, navegación giro a giro,
   fases claras con fotos obligatorias y ergonomía a un pulgar.
   ============================================================ */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useSesion } from '@/lib/sesion';
import { useMisRoles } from '@/lib/api/catalogo';
import { useMisAcciones, useMisPermisos, useSoloTelefono } from '@/lib/api/usuarios';
import { useRealtime } from '@/shared/lib/useRealtime';
import { toast } from '@/shared/ui/Toast';
import { Modal } from '@/shared/ui/Modal';
import { CompartirWhatsapp } from '@/shared/ui/CompartirWhatsapp';
import { Quien } from '@/shared/ui/Quien';
import { playNotificationSound } from '@/shared/lib/sound';
import { emitirWebPush } from '@/shared/lib/webpush';
import {
  ALMACEN_RETIRO, CANALES_DELIVERY, MOTIVOS_CANCELACION, MOTIVOS_NO_DISPONIBLE,
  claveDelivery, esRetiroAlmacen, esRetornoPendiente, fechaHoraVE,
  mensajeCancelado, mensajeEntregado, mensajeNoDisponible, ocDe,
  type CanalDelivery, type PedidoDelivery, type RechazoDelivery, type TipoFotoDelivery,
} from './delivery';
import {
  cancelarPedido, compartirUbicacion, listAlmacenesEntrega, listPedidosDelivery,
  listRechazosDelivery, marcarEnRuta, marcarEntregado, rechazarPedido, tomarPedido,
  ubicarProveedorDesdeDelivery, useUbicacionesRuta, type AlmacenEntrega,
} from './delivery.repository';
import { ComprobantePagoCuerpo } from './ComprobantePagoDelivery';
import { EditarFotosDeliveryModal, subirFotoDirectaDelivery } from './EditarFotosDelivery';
import {
  armarFeed, debeEnviarUbicacion, distanciaMetros, fueCanceladoPreviamente, rechazadosPor, telHref,
  type ChipDelivery, type EnvioGps,
} from './deliveryMovil';
import {
  LUGAR_ALMACEN_GENERAL, RECALCULAR_RUTA_M, calcularRuta, claveRuta, distanciaTxt, duracionTxt,
  ordenarDisponibles, paradasRuta, puntoEntrega, puntoLugar, puntoRecogida, siguienteParada,
  urlNavegacionDestino, type PuntoMapa, type RutaCalculada,
} from './deliveryRutas';
import { MapaMotorizado, type DestinoMapa } from './MapaMotorizado';
import { usePosicionGps, type PosicionGps } from './usePosicionGps';
import './deliveryMovil.css';

const nombreAlmacenVisible = (a: string | null | undefined) => (a ?? '').trim() || ALMACEN_RETIRO;
export const RUTA_DELIVERY_TELEFONO = '/app/delivery/telefono';

const GPS_KEY = 'lacantera_delivery_gps_activo';
const leerGps = () => { try { return localStorage.getItem(GPS_KEY) !== '0'; } catch { return true; } };
const GPS_VIGENTE_MS = 2 * 60 * 1000;
const errMsg = (err: unknown, defecto: string) => (err instanceof Error ? err.message : defecto);

export function DeliveryMovilView({ canal = 'delivery' }: { canal?: CanalDelivery }) {
  const { session, usuario, nombre } = useSesion();
  const { roles } = useMisRoles();
  const isAdmin = roles.includes('ADMIN');
  const { puede } = useMisPermisos();
  const acciones = useMisAcciones();
  const { soloTelefono } = useSoloTelefono();

  const actor = usuario ?? 'anon';
  const actorName = nombre?.trim() || actor;
  const cfgCanal = CANALES_DELIVERY[canal] ?? CANALES_DELIVERY.delivery;
  const canWrite =
    isAdmin
    || puede(cfgCanal.modulo, 'ESCRITURA')
    || acciones.puede(`${cfgCanal.modulo}.OPERAR`)
    || acciones.puede(`${cfgCanal.modulo}.TELEFONO`)
    || acciones.puede(`${cfgCanal.modulo}.CONTROL`);

  const [activos, setActivos] = useState<PedidoDelivery[]>([]);
  const [cerrados, setCerrados] = useState<PedidoDelivery[]>([]);
  const [rechazos, setRechazos] = useState<RechazoDelivery[]>([]);
  const [almacenes, setAlmacenes] = useState<AlmacenEntrega[]>([]);
  const [loading, setLoading] = useState(true);

  const turno = useRef(0);
  const prevPedidosRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    listAlmacenesEntrega().then(setAlmacenes).catch(() => {});
  }, []);

  const reload = useCallback(async () => {
    const mio = ++turno.current;
    try {
      const a = await listPedidosDelivery(false, canal);
      if (mio !== turno.current) return;
      setActivos(a);
      setLoading(false);

      const ordenesActivas = a.filter((p) => p.estado === 'por_tomar' || p.estado === 'cancelado').map((p) => p.orden_id);
      if (ordenesActivas.length > 0) {
        void listRechazosDelivery(ordenesActivas)
          .then((r) => { if (mio === turno.current) setRechazos(r); })
          .catch(() => {});
      } else {
        setRechazos([]);
      }

      void listPedidosDelivery(true, canal)
        .then((c) => { if (mio === turno.current) setCerrados(c); })
        .catch(() => {});

      const porTomarActuales = a.filter((p) => p.estado === 'por_tomar');
      if (prevPedidosRef.current !== null) {
        const nuevos = porTomarActuales.filter((p) => !prevPedidosRef.current!.has(claveDelivery(p)));
        if (nuevos.length > 0) {
          const primer = nuevos[0];
          const ordenTxt = primer.codigo || `Orden #${primer.orden_id}`;
          const titulo = canal === 'carga_pesada'
            ? '🚛 Carga Pesada: Nuevo pedido disponible'
            : '🛵 Delivery: Nuevo pedido disponible';
          const cuerpo = nuevos.length === 1
            ? `Hay 1 nuevo pedido por tomar: ${ordenTxt}. Toca para abrir.`
            : `Hay ${nuevos.length} nuevos pedidos disponibles para entrega.`;

          try { playNotificationSound(); } catch { /* ignore */ }
          void emitirWebPush({
            modulo: 'delivery',
            titulo,
            cuerpo,
            url: canal === 'carga_pesada' ? '/app/carga-pesada/telefono' : '/app/delivery/telefono',
            tag: `lacantera-delivery-${claveDelivery(primer).replace(/[^a-zA-Z0-9_-]/g, '_')}`,
            vibrar: true,
          });
          toast(cuerpo, 'info');
        }
      }
      prevPedidosRef.current = new Set(porTomarActuales.map((p) => claveDelivery(p)));
    } catch (e) {
      toast(errMsg(e, 'No se pudieron cargar los pedidos'), 'error');
    } finally {
      if (mio === turno.current) setLoading(false);
    }
  }, [canal]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const debounceRealtimeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useRealtime(['delivery_pedidos', 'delivery_rechazos', 'compras_ordenes', 'solicitudes_pedido'], () => {
    if (debounceRealtimeRef.current) clearTimeout(debounceRealtimeRef.current);
    debounceRealtimeRef.current = setTimeout(() => {
      void reload();
    }, 450);
  });

  const uid = session?.user?.id ?? null;
  const feedBase = useMemo(() => armarFeed(activos, cerrados, rechazadosPor(rechazos, uid)), [activos, cerrados, rechazos, uid]);

  const gps = usePosicionGps(true);
  const yo = gps.pos;

  const idsProveedores = useMemo(() => activos.map((p) => p.proveedor_id), [activos]);
  const { provs, lugares, recargar: recargarUbicaciones } = useUbicacionesRuta(idsProveedores);
  const almacenGeneral = useMemo(() => puntoLugar(lugares, LUGAR_ALMACEN_GENERAL), [lugares]);

  const distDe = useCallback((p: PedidoDelivery) => {
    if (!yo) return null;
    const pt = puntoRecogida(p, provs, almacenGeneral);
    return pt ? distanciaMetros(yo, pt) : null;
  }, [yo, provs, almacenGeneral]);

  const feed = useMemo(() => {
    const orden = ordenarDisponibles(feedBase.filter((f) => f.disponible), (f) => distDe(f.p));
    let i = 0;
    return feedBase.map((f) => (f.disponible ? orden[i++] : f));
  }, [feedBase, distDe]);

  const enCurso = useMemo(
    () => feed.find((f) => !f.disponible && f.p.es_mio && (f.p.estado === 'aceptado' || f.p.estado === 'en_ruta'))?.p ?? null,
    [feed],
  );

  type SnapState = 'peek' | 'mid' | 'full';
  type TabMovil = 'en_curso' | 'por_tomar' | 'entregados';

  const [tab, setTab] = useState<TabMovil>(enCurso ? 'en_curso' : 'por_tomar');
  const [snap, setSnap] = useState<SnapState>('mid');

  const enCursoId = enCurso?.pedido_id ?? null;
  useEffect(() => {
    if (enCursoId) {
      setTab('en_curso');
      setSnap('mid');
    }
  }, [enCursoId]);

  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const endY = e.changedTouches[0].clientY;
    const diff = endY - touchStartY.current;
    touchStartY.current = null;
    if (diff > 45) {
      setSnap((curr) => (curr === 'full' ? 'mid' : 'peek'));
    } else if (diff < -45) {
      setSnap((curr) => (curr === 'peek' ? 'mid' : 'full'));
    }
  };

  const toggleSnap = () => {
    setSnap((curr) => (curr === 'peek' ? 'mid' : curr === 'mid' ? 'full' : 'mid'));
  };

  const [accion, setAccion] = useState<{ tipo: 'cancelar' | 'entregar' | 'no_disponible'; clave: string } | null>(null);
  const [listo, setListo] = useState<{ titulo: string; texto: string } | null>(null);
  const [fotosModalDe, setFotosModalDe] = useState<PedidoDelivery | null>(null);
  const [comprobanteDe, setComprobanteDe] = useState<PedidoDelivery | null>(null);
  const [modalLlamar, setModalLlamar] = useState(false);
  const [modalGpsInfo, setModalGpsInfo] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [fijandoProveedor, setFijandoProveedor] = useState(false);

  const [rutaClave, setRutaClave] = useState<string | null>(null);
  const claveRutaActiva = rutaClave ?? (enCurso ? claveDelivery(enCurso) : null);
  const feedRuta = claveRutaActiva ? feed.find((f) => claveDelivery(f.p) === claveRutaActiva) ?? null : null;
  const pedidoRuta = feedRuta && (feedRuta.disponible || feedRuta.p.estado === 'aceptado' || feedRuta.p.estado === 'en_ruta') ? feedRuta.p : null;

  const [yoRuta, setYoRuta] = useState<PuntoMapa | null>(null);
  useEffect(() => {
    if (!yo) return;
    setYoRuta((prev) => (!prev || distanciaMetros(prev, yo) > RECALCULAR_RUTA_M ? { lat: yo.lat, lng: yo.lng } : prev));
  }, [yo]);

  const paradas = useMemo(() => (pedidoRuta ? paradasRuta(pedidoRuta, yoRuta, provs, almacenGeneral) : []), [pedidoRuta, yoRuta, provs, almacenGeneral]);
  const claveParadas = claveRuta(paradas.map((x) => x.punto));
  const paradasRef = useRef(paradas);
  useEffect(() => { paradasRef.current = paradas; });

  const [rutaCalc, setRutaCalc] = useState<{ clave: string; ruta: RutaCalculada } | null>(null);
  useEffect(() => {
    const ps = paradasRef.current;
    if (ps.length < 2) return;
    let vivo = true;
    void calcularRuta(ps.map((x) => x.punto)).then((r) => { if (vivo && r) setRutaCalc({ clave: claveParadas, ruta: r }); });
    return () => { vivo = false; };
  }, [claveParadas]);

  const rutaVigente = rutaCalc && rutaCalc.clave === claveParadas && paradas.length >= 2 ? rutaCalc.ruta : null;
  const rutaMapa = useMemo(() => (pedidoRuta ? { ruta: rutaVigente, paradas } : null), [pedidoRuta, rutaVigente, paradas]);

  const destinosMapa = useMemo<DestinoMapa[]>(() => {
    const out: DestinoMapa[] = [];
    for (const f of feed) {
      if (!f.disponible) continue;
      const pt = puntoRecogida(f.p, provs, almacenGeneral);
      if (!pt) continue;
      const m = yo ? distanciaMetros(yo, pt) : null;
      out.push({
        clave: claveDelivery(f.p),
        nombre: esRetiroAlmacen(f.p) ? ALMACEN_RETIRO : (f.p.proveedor_nombre ?? 'Proveedor'),
        punto: pt,
        metros: m,
        cercano: false,
      });
    }
    return out;
  }, [feed, provs, almacenGeneral, yo]);

  const cuenta = useMemo<Record<ChipDelivery, number>>(() => ({
    todos: feed.length,
    por_tomar: feed.filter((f) => f.disponible).length,
    en_ruta: feed.filter((f) => !f.disponible && f.p.es_mio && (f.p.estado === 'aceptado' || f.p.estado === 'en_ruta')).length,
    entregados: feed.filter((f) => f.p.estado === 'entregado').length,
    cancelados: feed.filter((f) => f.p.estado === 'cancelado').length,
  }), [feed]);

  const pedidosDisponibles = useMemo(() => feed.filter((f) => f.disponible), [feed]);
  const pedidosEntregados = useMemo(() => feed.filter((f) => f.p.estado === 'entregado'), [feed]);

  async function tomar(p: PedidoDelivery) {
    setOcupado(claveDelivery(p));
    try {
      await tomarPedido(p.orden_id, p.origen ?? 'compra');
      toast(`Aceptaste ${esRetiroAlmacen(p) ? `el retiro ${p.codigo}` : `la orden ${ocDe(p)}`}: va en camino.`, 'success');
      setRutaClave(claveDelivery(p));
      void reload();
    } catch (e) {
      toast(errMsg(e, 'No se pudo aceptar el pedido'), 'error');
      void reload();
    } finally {
      setOcupado(null);
    }
  }

  async function enRuta(p: PedidoDelivery) {
    if (!p.pedido_id) return;
    const totalFotosPrevias = (p.fotos_recibo?.length ?? 0) + (p.fotos_factura?.length ?? 0);
    if (totalFotosPrevias === 0) {
      toast('📸 Toma al menos 1 foto del material o la factura antes de iniciar retorno.', 'error');
      setFotosModalDe(p);
      return;
    }
    setOcupado(claveDelivery(p));
    try {
      await marcarEnRuta(p.pedido_id);
      toast('Iniciado retorno a la sede.', 'success');
      void reload();
    } catch (e) {
      toast(errMsg(e, 'No se pudo iniciar retorno'), 'error');
    } finally {
      setOcupado(null);
    }
  }

  async function marcarUbicacionProveedorAqui(p: PedidoDelivery) {
    if (!p.proveedor_id || !yo || fijandoProveedor) return;
    setFijandoProveedor(true);
    try {
      await ubicarProveedorDesdeDelivery(p.proveedor_id, { lat: yo.lat, lng: yo.lng });
      toast(`Ubicación de ${p.proveedor_nombre ?? 'proveedor'} guardada con tu GPS actual.`, 'success');
      recargarUbicaciones();
    } catch (e) {
      toast(errMsg(e, 'No se pudo guardar la ubicación del proveedor.'), 'error');
    } finally {
      setFijandoProveedor(false);
    }
  }

  function volver() { setAccion(null); setListo(null); }
  function hecho(titulo: string, texto: string) { setAccion(null); setListo({ titulo, texto }); void reload(); }

  const siguiente = useMemo(() => (enCurso ? siguienteParada(enCurso, provs, almacenGeneral) : null), [enCurso, provs, almacenGeneral]);

  const siguienteDestino = useMemo(() => {
    if (!enCurso) return null;
    if (siguiente) return siguiente;
    if (enCurso.estado === 'aceptado') {
      return {
        tipo: 'recogida' as const,
        nombre: esRetiroAlmacen(enCurso) ? ALMACEN_RETIRO : (enCurso.proveedor_nombre?.trim() || 'Proveedor'),
        direccion: esRetiroAlmacen(enCurso) ? ALMACEN_RETIRO : (enCurso.proveedor_direccion?.trim() || null),
        punto: puntoRecogida(enCurso, provs, almacenGeneral),
      };
    }
    return {
      tipo: 'entrega' as const,
      nombre: nombreAlmacenVisible(enCurso.almacen_entrega ?? enCurso.almacen_destino),
      direccion: nombreAlmacenVisible(enCurso.almacen_entrega ?? enCurso.almacen_destino),
      punto: puntoEntrega(enCurso, almacenGeneral),
    };
  }, [enCurso, siguiente, provs, almacenGeneral]);

  const handleNavegar = () => {
    if (!enCurso) return;
    const destinoPunto = siguienteDestino?.punto ?? siguiente?.punto ?? null;
    const destinoTexto = siguienteDestino?.direccion || siguienteDestino?.nombre || enCurso.proveedor_direccion || enCurso.proveedor_nombre;
    const url = urlNavegacionDestino(destinoPunto, yo, destinoTexto);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      toast('El almacén o proveedor aún no tiene coordenadas en el mapa.', 'warning');
      setRutaClave(claveDelivery(enCurso));
    }
  };

  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const handleSubirFotoRapida = async (p: PedidoDelivery, tipo: TipoFotoDelivery, archivo: File) => {
    if (!p.pedido_id) return;
    setSubiendoFoto(true);
    toast('📸 Procesando y subiendo foto…', 'info');
    try {
      const existentes = tipo === 'recibo' ? p.fotos_recibo : tipo === 'factura' ? p.fotos_factura : p.fotos_entrega;
      await subirFotoDirectaDelivery(p.pedido_id, tipo, archivo, p.estado, existentes);
      toast('Foto guardada correctamente.', 'success');
      void reload();
    } catch (err) {
      toast(errMsg(err, 'No se pudo subir la foto'), 'error');
    } finally {
      setSubiendoFoto(false);
    }
  };

  const pedidoAccion = accion ? feed.find((f) => claveDelivery(f.p) === accion.clave)?.p ?? null : null;

  return (
    <div className="dlv-app-viewport">
      <div className="dlv-map-stage">
        <MapaMotorizado
          yo={yo}
          destinos={destinosMapa}
          almacenGeneral={almacenGeneral}
          ruta={rutaMapa}
          iconoVehiculo={cfgCanal.icono}
          onElegir={(clave) => setRutaClave(clave)}
        />
      </div>

      <header className="dlv-topbar-glass">
        <div className="dlv-conductor-mini">
          <div className="dlv-avatar-mini" aria-hidden>{cfgCanal.icono}</div>
          <div className="dlv-conductor-textos">
            <span className="dlv-conductor-nombre"><Quien nombre={nombre} correo={actor} vacio={actorName} /></span>
            <span className="dlv-conductor-flota">{canal === 'carga_pesada' ? 'Chofer Carga Pesada' : 'Motorizado Delivery'}</span>
          </div>
        </div>

        <div className="dlv-topbar-pills">
          {yo ? (
            <div className="dlv-pill-status">
              <span className="dlv-dot-live" />
              <span>En línea</span>
            </div>
          ) : (
            <button type="button" className="dlv-pill-gps-warn" onClick={() => setModalGpsInfo(true)} title="Ver ayuda de GPS">
              <span>⚠️ Sin GPS</span>
            </button>
          )}

          {canWrite && <CompartirUbicacion pedido={enCurso} gps={gps} canWrite={canWrite} />}
          {!soloTelefono && (
            <Link to={cfgCanal.ruta} className="dlv-btn-icon-top" title="Abrir módulo completo en PC">
              🖥
            </Link>
          )}
          <button type="button" className="dlv-btn-icon-top" onClick={() => void reload()} title="Recargar pedidos">
            🔄
          </button>
        </div>
      </header>

      {enCurso && siguienteDestino && (
        <div className="dlv-nav-hud-top">
          <div className="dlv-nav-hud-icono">
            {siguienteDestino.tipo === 'entrega' ? '🏬' : '📦'}
          </div>
          <div className="dlv-nav-hud-info">
            <div className="dlv-nav-hud-paso">
              {siguienteDestino.tipo === 'entrega' ? 'Retorno a Almacén' : 'Recogida en Proveedor'}
            </div>
            <div className="dlv-nav-hud-destino">{siguienteDestino.nombre}</div>
            {siguienteDestino.direccion && (
              <div style={{ fontSize: '.72rem', color: '#cbd5e1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
                📍 {siguienteDestino.direccion}
              </div>
            )}
            {rutaMapa?.ruta && (
              <div className="dlv-nav-hud-meta">
                🧭 {distanciaTxt(rutaMapa.ruta.metros)} {rutaMapa.ruta.segundos != null ? `· ${duracionTxt(rutaMapa.ruta.segundos)}` : ''}
              </div>
            )}
          </div>
          <button type="button" className="dlv-nav-hud-btn-gmaps" onClick={handleNavegar} title="Abrir navegación en Google Maps">
            🗺 Google Maps
          </button>
        </div>
      )}

      <div className={`dlv-bottom-sheet snap-${snap}`}>
        <div
          className="dlv-sheet-handle-wrap"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={toggleSnap}
        >
          <div className="dlv-sheet-handle-bar" />
          {snap === 'peek' && (
            <div className="dlv-sheet-peek-bar">
              <div className="dlv-sheet-peek-info">
                {enCurso ? (
                  <>
                    <span className="dlv-dot-live" />
                    <span>
                      {enCurso.estado === 'aceptado'
                        ? esRetornoPendiente(enCurso)
                          ? '📸 Retorno preliminar'
                          : 'Recogiendo'
                        : 'En retorno'}: {esRetiroAlmacen(enCurso) ? enCurso.codigo : ocDe(enCurso)} · {nombreAlmacenVisible(enCurso.almacen_entrega ?? enCurso.almacen_destino)}
                    </span>
                  </>
                ) : (
                  <span>📦 {cuenta.por_tomar} pedido(s) disponible(s)</span>
                )}
              </div>
              <span className="dlv-sheet-peek-hint">▲ Desliza para abrir</span>
            </div>
          )}
        </div>

        {snap !== 'peek' && (
          <div className="dlv-sheet-body">
            <div className="dlv-sheet-subbar">
              <div className="dlv-tabs-ridery">
                {enCurso && (
                  <button
                    type="button"
                    className={`dlv-tab-btn ${tab === 'en_curso' ? 'activo' : ''}`}
                    onClick={() => { setTab('en_curso'); setSnap('mid'); }}
                  >
                    <span className="dlv-dot-live" />
                    <span>En Ruta</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`dlv-tab-btn ${tab === 'por_tomar' ? 'activo' : ''}`}
                  onClick={() => { setTab('por_tomar'); }}
                >
                  <span>📦 Disponibles</span>
                  <span className="dlv-tab-badge">{cuenta.por_tomar}</span>
                </button>

                <button
                  type="button"
                  className={`dlv-tab-btn ${tab === 'entregados' ? 'activo' : ''}`}
                  onClick={() => { setTab('entregados'); }}
                >
                  <span>✅ Entregas</span>
                  <span className="dlv-tab-badge">{cuenta.entregados}</span>
                </button>
              </div>

              <button
                type="button"
                className="dlv-btn-mapa-shortcut"
                onClick={() => setSnap(enCurso ? 'mid' : 'peek')}
                title="Minimizar panel para ver mapa completo"
              >
                🗺 Mapa
              </button>
            </div>

            {accion?.tipo === 'cancelar' && pedidoAccion && (
              <FormCancelar p={pedidoAccion} quien={actorName} onCancel={volver} onHecho={hecho} />
            )}
            {accion?.tipo === 'entregar' && pedidoAccion && (
              <FormEntregar
                p={pedidoAccion}
                quien={actorName}
                almacenes={almacenes}
                onCancel={volver}
                onHecho={hecho}
                onAbrirFotos={() => setFotosModalDe(pedidoAccion)}
                onSubirFotoRapida={(tipo, archivo) => void handleSubirFotoRapida(pedidoAccion, tipo, archivo)}
                subiendoFoto={subiendoFoto}
              />
            )}
            {accion?.tipo === 'no_disponible' && pedidoAccion && (
              <NoDisponibleModal p={pedidoAccion} quien={actorName} onCancel={volver} onHecho={hecho} />
            )}

            {listo && !accion && (
              <div className="dlv-cockpit">
                <div className="dlv-cockpit-bar" style={{ background: 'rgba(16, 185, 129, 0.15)', borderColor: '#10b981' }}>
                  <span className="dlv-cockpit-tag" style={{ color: '#34d399' }}>✅ {listo.titulo}</span>
                </div>
                <CompartirWhatsapp texto={listo.texto} />
                <button type="button" className="btn btn-primary dlv-btn-hero dlv-btn-hero-green" onClick={volver}>
                  ← Volver a la Ruta
                </button>
              </div>
            )}

            {!accion && !listo && (
              <>
                {tab === 'en_curso' && enCurso && (
                  <div className="dlv-cockpit">
                    <div className="dlv-cockpit-bar">
                      <span className="dlv-cockpit-tag">
                        {enCurso.estado === 'aceptado'
                          ? esRetornoPendiente(enCurso)
                            ? '📸 FOTO CARGADA · RETORNO PRELIMINAR'
                            : '🚀 FASE 1: RETIRO EN CURSO'
                          : '🚚 FASE 2: RETORNO A SEDE'}
                      </span>
                      <span className="dlv-cockpit-eta">
                        {distDe(enCurso) != null ? distanciaTxt(distDe(enCurso)) : ''} {duracionTxt(rutaVigente?.segundos)}
                      </span>
                    </div>

                    <div className="dlv-trip-card" style={{ cursor: 'default' }}>
                      <div className="dlv-trip-header">
                        <span className="dlv-trip-codigo">{esRetiroAlmacen(enCurso) ? enCurso.codigo : ocDe(enCurso)}</span>
                        <span className="dlv-trip-dist">{esRetiroAlmacen(enCurso) ? 'Retiro de Almacén' : 'Compra con Proveedor'}</span>
                      </div>

                      <div className="dlv-route-timeline">
                        <div className="dlv-route-point">
                          <span className="dlv-route-dot origen">1</span>
                          <span className="dlv-route-label">Recogida / Retiro</span>
                          <div className="dlv-route-name">{esRetiroAlmacen(enCurso) ? ALMACEN_RETIRO : (enCurso.proveedor_nombre ?? 'Proveedor')}</div>
                          {enCurso.proveedor_direccion && <small style={{ color: '#94a3b8' }}>{enCurso.proveedor_direccion}</small>}
                        </div>

                        <div className="dlv-route-point">
                          <span className="dlv-route-dot destino">2</span>
                          <span className="dlv-route-label">Entrega en Destino</span>
                          <div className="dlv-route-name">{nombreAlmacenVisible(enCurso.almacen_entrega ?? enCurso.almacen_destino)}</div>
                        </div>
                      </div>

                      {!esRetiroAlmacen(enCurso) && enCurso.proveedor_id && yo && canWrite && !provs.has(enCurso.proveedor_id) && (
                        <button
                          type="button"
                          className="dlv-btn-subtle"
                          style={{ marginTop: 8, color: '#fbbf24', borderColor: 'rgba(251, 191, 36, 0.35)' }}
                          disabled={fijandoProveedor}
                          onClick={() => void marcarUbicacionProveedorAqui(enCurso)}
                        >
                          {fijandoProveedor ? 'Guardando ubicación…' : '📍 Marcar ubicación del proveedor aquí'}
                        </button>
                      )}
                    </div>

                    <div className="dlv-quick-nav-row" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
                      <button type="button" className="dlv-btn-nav-gmaps" onClick={handleNavegar} title="Abrir ruta en Google Maps">
                        <span>🧭 Abrir en Google Maps</span>
                      </button>
                      <button type="button" className="dlv-btn-call" onClick={() => setModalLlamar(true)} title="Llamar al analista o solicitante">
                        <span>📞 Llamar</span>
                      </button>
                    </div>

                    <div
                      className="dlv-cockpit-photo-chip"
                      onClick={() => setFotosModalDe(enCurso)}
                      title="Administrar fotos de esta orden"
                    >
                      <span>
                        📸 Evidencias ({enCurso.fotos_recibo.length} recibo{!esRetiroAlmacen(enCurso) ? ` · ${enCurso.fotos_factura.length} factura` : ''} · {enCurso.fotos_entrega.length} entrega)
                      </span>
                      <span className="dlv-chip-cta">Tomar / Ver →</span>
                    </div>

                    {enCurso.estado === 'aceptado' && (() => {
                      const totalFotosRecogida = (enCurso.fotos_recibo?.length ?? 0) + (enCurso.fotos_factura?.length ?? 0);
                      return (
                        <>
                          {totalFotosRecogida === 0 ? (
                            <>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'stretch' }}>
                                <label
                                  className="btn btn-primary dlv-btn-hero dlv-btn-hero-amber"
                                  style={{ cursor: 'pointer', margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                                >
                                  {subiendoFoto ? 'Subiendo foto…' : '📸 Tomar Foto al Recibir (Cámara)'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    disabled={subiendoFoto}
                                    style={{ display: 'none' }}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) void handleSubirFotoRapida(enCurso, 'recibo', f);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  style={{ padding: '0 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.15)', fontSize: '.85rem' }}
                                  title="Abrir selector de fotos o archivos guardados"
                                  onClick={() => setFotosModalDe(enCurso)}
                                >
                                  📁 Galería
                                </button>
                              </div>
                              <div className="dlv-hero-subtext">
                                Toma foto de la remisión, factura física o paquetes para habilitar el retorno a sede.
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="dlv-phase-badge-ok" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                                  <span>✓ Evidencia lista ({totalFotosRecogida} foto/s cargada/s)</span>
                                  <button type="button" className="dlv-btn-link" onClick={() => setFotosModalDe(enCurso)}>
                                    Ver / Agregar
                                  </button>
                                </div>
                                <span style={{ fontSize: '.72rem', color: '#93c5fd', fontWeight: 500 }}>
                                  ℹ️ Inicia el retorno a sede o registra la entrega si ya estás en el almacén.
                                </span>
                              </div>
                              <button
                                type="button"
                                className="dlv-btn-hero dlv-btn-hero-blue"
                                disabled={!!ocupado}
                                onClick={() => void enRuta(enCurso)}
                              >
                                {ocupado ? 'Iniciando…' : '🚚 Iniciar Retorno a Sede'}
                              </button>
                              <button
                                type="button"
                                className="dlv-btn-subtle"
                                style={{ color: '#34d399', alignSelf: 'center', marginTop: -4 }}
                                onClick={() => setAccion({ tipo: 'entregar', clave: claveDelivery(enCurso) })}
                              >
                                📦 ¿Ya llegaste a Almacén? Registrar Entrega Directa
                              </button>
                            </>
                          )}
                        </>
                      );
                    })()}

                    {enCurso.estado === 'en_ruta' && (
                      <>
                        <div className="dlv-phase-badge-ok">
                          <span>✓ Fase 1 completada · En camino al almacén de recepción</span>
                        </div>
                        <button
                          type="button"
                          className="dlv-btn-hero dlv-btn-hero-green"
                          disabled={!!ocupado}
                          onClick={() => setAccion({ tipo: 'entregar', clave: claveDelivery(enCurso) })}
                        >
                          📦 Registrar Entrega Final
                        </button>
                      </>
                    )}

                    <div className="dlv-secondary-actions">
                      <button
                        type="button"
                        className="dlv-btn-subtle dlv-btn-subtle-danger"
                        onClick={() => setAccion({ tipo: 'cancelar', clave: claveDelivery(enCurso) })}
                      >
                        ✕ Desasignar / Cancelar
                      </button>

                      {!esRetiroAlmacen(enCurso) && (
                        <button
                          type="button"
                          className="dlv-btn-subtle"
                          onClick={() => setComprobanteDe(enCurso)}
                        >
                          🧾 Ver Comprobante
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {tab === 'por_tomar' && (
                  <>
                    {loading && <p style={{ textAlign: 'center', color: '#94a3b8' }}>Actualizando mapa y pedidos…</p>}

                    {!loading && pedidosDisponibles.length === 0 && (
                      <div className="dlv-radar-empty">
                        <div className="dlv-radar-icon">📡</div>
                        <h3>Esperando pedidos</h3>
                        <p>En cuanto Compras confirme el retiro o Almacén asigne una orden, aparecerá aquí automáticamente en tiempo real.</p>
                      </div>
                    )}

                    {!loading && pedidosDisponibles.map((f) => {
                      const p = f.p;
                      const k = claveDelivery(p);
                      const sel = claveRutaActiva === k;
                      const m = distDe(p);
                      const retiro = esRetiroAlmacen(p);
                      const canceladoPrev = fueCanceladoPreviamente(p);

                      return (
                        <div
                          key={k}
                          className={`dlv-trip-card ${sel ? 'sel' : ''}`}
                          onClick={() => { setRutaClave(k); }}
                        >
                          <div className="dlv-trip-header">
                            <span className="dlv-trip-codigo">{retiro ? p.codigo : ocDe(p)}</span>
                            {p.urgente ? (
                              <span className="dlv-trip-urgente">🚨 Urgente</span>
                            ) : (
                              <span className="dlv-trip-dist">{distanciaTxt(m)}</span>
                            )}
                          </div>

                          {canceladoPrev && (
                            <div className="dlv-trip-cancel-alert">
                              <div className="dlv-trip-cancel-tag">
                                ⚠️ Liberado tras cancelación
                              </div>
                              <div className="dlv-trip-cancel-body">
                                <div className="dlv-trip-cancel-row">
                                  <strong>Motivo:</strong> {p.motivo_cancel || 'Desasignado / Liberado'}
                                </div>
                                {p.detalle_cancel && (
                                  <div className="dlv-trip-cancel-det">{p.detalle_cancel}</div>
                                )}
                                <div className="dlv-trip-cancel-meta">
                                  Motorizado previo: {p.repartidor_nombre || 'No registrado'}
                                  {p.cancelado_en && <span> · {fechaHoraVE(p.cancelado_en)}</span>}
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="dlv-route-timeline">
                            <div className="dlv-route-point">
                              <span className="dlv-route-dot origen">●</span>
                              <span className="dlv-route-label">Recoger en</span>
                              <div className="dlv-route-name">{retiro ? ALMACEN_RETIRO : (p.proveedor_nombre ?? 'Proveedor')}</div>
                            </div>

                            <div className="dlv-route-point">
                              <span className="dlv-route-dot destino">●</span>
                              <span className="dlv-route-label">Entregar en</span>
                              <div className="dlv-route-name">{nombreAlmacenVisible(p.almacen_entrega ?? p.almacen_destino)}</div>
                            </div>
                          </div>

                          {canWrite && (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, marginTop: 10 }}>
                              <button
                                type="button"
                                className="dlv-btn-tomar-viaje"
                                style={{ marginTop: 0 }}
                                disabled={!!ocupado || (!!enCurso && enCurso.pedido_id !== p.pedido_id)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (enCurso && enCurso.pedido_id !== p.pedido_id) {
                                    toast('Tienes un pedido activo. Finaliza o desasigna tu carrera actual antes de tomar otro.', 'warning');
                                    return;
                                  }
                                  void tomar(p);
                                }}
                              >
                                <span>
                                  {enCurso && enCurso.pedido_id !== p.pedido_id
                                    ? '⚠️ Carrera activa en curso'
                                    : '✓ Aceptar Pedido y En Camino'}
                                </span>
                              </button>
                              <button
                                type="button"
                                className="dlv-btn-subtle"
                                style={{ padding: '0 10px' }}
                                title="Reportar que no puedes tomar este pedido"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAccion({ tipo: 'no_disponible', clave: k });
                                }}
                              >
                                ✕ No disp.
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}

                {tab === 'entregados' && (
                  <>
                    {pedidosEntregados.length === 0 ? (
                      <div className="dlv-radar-empty">
                        <div className="dlv-radar-icon">📦</div>
                        <h3>Sin entregas registradas</h3>
                        <p>Tus entregas completadas de la jornada aparecerán en este historial.</p>
                      </div>
                    ) : (
                      pedidosEntregados.map((f) => {
                        const p = f.p;
                        const k = claveDelivery(p);
                        const retiro = esRetiroAlmacen(p);
                        return (
                          <div key={k} className="dlv-trip-card" style={{ cursor: 'default' }}>
                            <div className="dlv-trip-header">
                              <span className="dlv-trip-codigo">{retiro ? p.codigo : ocDe(p)}</span>
                              <span style={{ color: '#34d399', fontWeight: 700, fontSize: '.8rem' }}>
                                ✅ Entregado
                              </span>
                            </div>
                            <div style={{ fontSize: '.85rem', color: '#cbd5e1' }}>
                              <div>🏬 Recibido en: {nombreAlmacenVisible(p.almacen_entrega ?? p.almacen_destino)}</div>
                              <div style={{ color: '#94a3b8', fontSize: '.78rem', marginTop: 4 }}>
                                📷 {p.fotos_recibo.length + p.fotos_factura.length + p.fotos_entrega.length} fotos guardadas
                              </div>
                            </div>
                            {p.pedido_id && (
                              <button
                                type="button"
                                className="dlv-btn-subtle"
                                style={{ alignSelf: 'flex-start', color: '#38bdf8' }}
                                onClick={() => setFotosModalDe(p)}
                              >
                                ✏ Ver / Editar fotos
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {modalGpsInfo && (
        <Modal title="Permisos de Ubicación (GPS)" compact onClose={() => setModalGpsInfo(false)}>
          <div style={{ display: 'grid', gap: '1rem', color: 'var(--text)' }}>
            <p style={{ margin: 0, fontSize: '.92rem' }}>
              Para mostrar tu posición en el mapa en vivo y calcular distancias hacia los proveedores, la página necesita permiso de geolocalización.
            </p>
            <ol style={{ paddingLeft: '1.2rem', margin: 0, fontSize: '.88rem', lineHeight: '1.6' }}>
              <li>Toca el candado 🔒 junto a la barra de direcciones del navegador.</li>
              <li>Entra en <strong>Permisos</strong> &gt; <strong>Ubicación</strong> &gt; <strong>Permitir</strong>.</li>
              <li>Asegúrate de tener el GPS encendido en el teléfono y recarga la página.</li>
            </ol>
            <button type="button" className="btn btn-primary" onClick={() => setModalGpsInfo(false)}>
              Entendido
            </button>
          </div>
        </Modal>
      )}

      {modalLlamar && (
        <ModalLlamarRapido
          pedido={enCurso}
          onClose={() => setModalLlamar(false)}
        />
      )}

      {fotosModalDe && fotosModalDe.pedido_id && (() => {
        const pedidoVivo = feed.find((f) => f.p.pedido_id === fotosModalDe.pedido_id)?.p ?? fotosModalDe;
        if (!pedidoVivo.pedido_id) return null;
        return (
          <EditarFotosDeliveryModal
            pedidoId={pedidoVivo.pedido_id}
            estado={pedidoVivo.estado}
            origen={pedidoVivo.origen}
            titulo={esRetiroAlmacen(pedidoVivo) ? `Fotos de ${pedidoVivo.codigo}` : `Fotos de ${ocDe(pedidoVivo)}`}
            fotosRecibo={pedidoVivo.fotos_recibo}
            fotosEntrega={pedidoVivo.fotos_entrega}
            fotosFactura={pedidoVivo.fotos_factura}
            onClose={() => setFotosModalDe(null)}
            onGuardado={() => { setFotosModalDe(null); void reload(); }}
          />
        );
      })()}

      {comprobanteDe && <ComprobantePago p={comprobanteDe} onClose={() => setComprobanteDe(null)} />}
    </div>
  );
}

/* ── Formulario de Desasignación / Cancelación ── */
function FormCancelar({ p, quien, onCancel, onHecho }: {
  p: PedidoDelivery; quien: string; onCancel: () => void; onHecho: (titulo: string, texto: string) => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [detalle, setDetalle] = useState('');
  const [guardando, setGuardando] = useState(false);
  const esOtro = motivo === MOTIVOS_CANCELACION[MOTIVOS_CANCELACION.length - 1];

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!p.pedido_id) return;
    if (!motivo) { toast('Elige el motivo.', 'error'); return; }
    if (esOtro && !detalle.trim()) { toast('Escribe cuál es el motivo.', 'error'); return; }
    setGuardando(true);
    try {
      await cancelarPedido(p.pedido_id, motivo, detalle.trim() || null);
      toast(`Liberaste ${esRetiroAlmacen(p) ? `el retiro ${p.codigo}` : `la orden ${ocDe(p)}`}. Queda disponible para otro compañero.`, 'success');
      onHecho(esRetiroAlmacen(p) ? 'Retiro liberado' : 'Pedido liberado', mensajeCancelado(p, quien, motivo, detalle));
    } catch (err) {
      toast(errMsg(err, 'No se pudo cancelar el pedido'), 'error');
    } finally { setGuardando(false); }
  }

  return (
    <form className="dlv-cockpit" onSubmit={(e) => void guardar(e)}>
      <div className="dlv-cockpit-bar" style={{ borderColor: '#ef4444' }}>
        <span className="dlv-cockpit-tag" style={{ color: '#f87171' }}>⛔ Desasignar Pedido</span>
        <span style={{ fontSize: '.85rem', color: '#94a3b8' }}>{esRetiroAlmacen(p) ? p.codigo : ocDe(p)}</span>
      </div>
      <p style={{ margin: 0, fontSize: '.85rem', color: '#94a3b8' }}>
        El pedido volverá a quedar disponible para toda la flota. Selecciona el motivo:
      </p>
      <div style={{ display: 'grid', gap: '8px' }}>
        {MOTIVOS_CANCELACION.map((m) => (
          <button
            key={m}
            type="button"
            className="dlv-tab-btn"
            style={{
              justifyContent: 'flex-start',
              background: motivo === m ? '#1e293b' : 'rgba(255, 255, 255, 0.05)',
              border: motivo === m ? '1.5px solid #f59e0b' : '1px solid transparent',
              color: motivo === m ? '#f8fafc' : '#cbd5e1',
              padding: '10px 14px',
            }}
            onClick={() => setMotivo(m)}
          >
            <span>{motivo === m ? '●' : '○'}</span> {m}
          </button>
        ))}
      </div>
      {esOtro && (
        <textarea
          className="input surt-input"
          rows={3}
          value={detalle}
          placeholder="Escribe el motivo aquí…"
          onChange={(e) => setDetalle(e.target.value)}
        />
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={guardando}>
          ← Volver
        </button>
        <button type="submit" className="btn btn-peligro" disabled={guardando || !motivo}>
          {guardando ? 'Guardando…' : 'Confirmar'}
        </button>
      </div>
    </form>
  );
}

/* ── Formulario de Entrega ── */
function FormEntregar({ p, quien, almacenes, onCancel, onHecho, onAbrirFotos, onSubirFotoRapida, subiendoFoto }: {
  p: PedidoDelivery;
  quien: string;
  almacenes: AlmacenEntrega[];
  onCancel: () => void;
  onHecho: (titulo: string, texto: string) => void;
  onAbrirFotos: () => void;
  onSubirFotoRapida: (tipo: TipoFotoDelivery, archivo: File) => void;
  subiendoFoto?: boolean;
}) {
  const [recibidoPor, setRecibidoPor] = useState('');
  const [almacen, setAlmacen] = useState(() => nombreAlmacenVisible(p.almacen_entrega ?? p.almacen_destino));
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!p.pedido_id) return;
    if (!recibidoPor.trim()) { toast('Escribe el nombre de quien recibe.', 'error'); return; }
    setGuardando(true);
    const destinoFinal = almacen.trim() || ALMACEN_RETIRO;
    const notaCompleta = [
      `Recibido por: ${recibidoPor.trim()}`,
      nota.trim() || '',
    ].filter(Boolean).join(' · ');
    try {
      if (p.estado === 'aceptado') {
        await marcarEnRuta(p.pedido_id);
      }
      await marcarEntregado(p.pedido_id, destinoFinal, notaCompleta || null);
      toast('Entrega registrada correctamente.', 'success');
      onHecho('Entrega finalizada', mensajeEntregado(p, quien, destinoFinal, notaCompleta || null));
    } catch (err) {
      toast(errMsg(err, 'No se pudo registrar la entrega'), 'error');
    } finally { setGuardando(false); }
  }

  const tieneFotoEntrega = (p.fotos_entrega?.length ?? 0) > 0;
  const tieneEvidenciaPrevia = (p.fotos_recibo?.length ?? 0) > 0 || (p.fotos_factura?.length ?? 0) > 0;
  const opcionesAlmacen = useMemo(() => {
    const nombres = new Set<string>([ALMACEN_RETIRO, ...almacenes.map((a) => a.nombre)]);
    if (almacen.trim()) nombres.add(almacen.trim());
    return [...nombres];
  }, [almacenes, almacen]);

  return (
    <form className="dlv-cockpit" onSubmit={(e) => void guardar(e)}>
      <div className="dlv-cockpit-bar" style={{ borderColor: '#10b981' }}>
        <span className="dlv-cockpit-tag" style={{ color: '#34d399' }}>📦 Finalizar Entrega</span>
        <span style={{ fontSize: '.85rem', color: '#94a3b8' }}>{esRetiroAlmacen(p) ? p.codigo : ocDe(p)}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'stretch' }}>
        <label
          className={`btn ${tieneFotoEntrega ? 'btn-ghost' : 'btn-primary'}`}
          style={{
            cursor: 'pointer', margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flex: 1,
            background: tieneFotoEntrega ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.08)',
            borderColor: tieneFotoEntrega ? '#22c55e' : 'rgba(255, 255, 255, 0.2)',
            color: tieneFotoEntrega ? '#86efac' : '#cbd5e1',
          }}
        >
          {subiendoFoto
            ? 'Subiendo foto…'
            : tieneFotoEntrega
              ? `✓ Foto de entrega lista (${p.fotos_entrega.length}) · Agregar otra`
              : tieneEvidenciaPrevia
                ? '📸 Foto de entrega / guía (Opcional)'
                : '📸 Foto de entrega en almacén (Opcional)'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={subiendoFoto || guardando}
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onSubirFotoRapida('entrega', f);
              e.target.value = '';
            }}
          />
        </label>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '0 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', fontSize: '.8rem' }}
          onClick={onAbrirFotos}
          title="Ver o seleccionar fotos desde galería"
        >
          📁 Ver / Galería
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label style={{ fontSize: '.82rem', color: '#94a3b8' }}>Almacén / Sede de entrega</label>
        <select
          className="input surt-input"
          value={almacen}
          onChange={(e) => setAlmacen(e.target.value)}
        >
          {opcionesAlmacen.map((nombreOpt) => (
            <option key={nombreOpt} value={nombreOpt} style={{ color: '#0f172a' }}>{nombreOpt}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label style={{ fontSize: '.82rem', color: '#94a3b8' }}>¿Quién recibe el material?</label>
        <input
          className="input surt-input"
          value={recibidoPor}
          placeholder="Nombre y apellido de quien firma / recibe"
          required
          onChange={(e) => setRecibidoPor(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label style={{ fontSize: '.82rem', color: '#94a3b8' }}>Nota u observaciones (opcional)</label>
        <textarea
          className="input surt-input"
          rows={2}
          value={nota}
          placeholder="Detalles de la entrega o descarga…"
          onChange={(e) => setNota(e.target.value)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={guardando}>
          ← Volver
        </button>
        <button type="submit" className="btn btn-primary dlv-btn-hero-green" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Confirmar Entrega'}
        </button>
      </div>
    </form>
  );
}

/* ── Modal No Disponible ── */
function NoDisponibleModal({ p, quien, onCancel, onHecho }: {
  p: PedidoDelivery; quien: string; onCancel: () => void; onHecho: (titulo: string, texto: string) => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    if (!motivo) { toast('Elige un motivo.', 'error'); return; }
    setGuardando(true);
    try {
      await rechazarPedido(p.orden_id, p.origen ?? 'compra', motivo);
      toast('Marcado como no disponible para ti.', 'info');
      onHecho('No disponible', mensajeNoDisponible(p, quien, motivo));
    } catch (e) {
      toast(errMsg(e, 'No se pudo guardar el reporte'), 'error');
    } finally { setGuardando(false); }
  }

  return (
    <div className="dlv-cockpit">
      <div className="dlv-cockpit-bar" style={{ borderColor: '#f59e0b' }}>
        <span className="dlv-cockpit-tag">✕ No puedo tomar este pedido</span>
      </div>
      <div style={{ display: 'grid', gap: '8px' }}>
        {MOTIVOS_NO_DISPONIBLE.map((m) => (
          <button
            key={m}
            type="button"
            className="dlv-tab-btn"
            style={{
              justifyContent: 'flex-start',
              background: motivo === m ? '#1e293b' : 'rgba(255, 255, 255, 0.05)',
              border: motivo === m ? '1.5px solid #f59e0b' : '1px solid transparent',
              color: motivo === m ? '#f8fafc' : '#cbd5e1',
              padding: '10px 14px',
            }}
            onClick={() => setMotivo(m)}
          >
            <span>{motivo === m ? '●' : '○'}</span> {m}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={guardando}>
          ← Volver
        </button>
        <button type="button" className="btn btn-primary" onClick={() => void guardar()} disabled={guardando || !motivo}>
          {guardando ? 'Guardando…' : 'Confirmar'}
        </button>
      </div>
    </div>
  );
}

/* ── Modal de Contacto Rápido ── */
function ModalLlamarRapido({ pedido, onClose }: {
  pedido: PedidoDelivery | null;
  onClose: () => void;
}) {
  const telAnalista = pedido ? telHref(pedido.analista_telefono) : null;
  const telSolicitante = pedido ? telHref(pedido.solicitante_telefono) : null;

  return (
    <Modal title="Contactos de Despacho" compact onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', color: 'var(--text)' }}>
        {pedido ? (
          <>
            <p style={{ margin: 0, fontSize: '.88rem', color: 'var(--text-muted)' }}>
              Contactos autorizados para coordinar la entrega en curso:
            </p>
            {telAnalista && (
              <a
                href={telAnalista}
                className="dlv-btn-nav-gmaps"
                style={{ textDecoration: 'none', background: '#0284c7', borderColor: '#38bdf8', color: '#fff' }}
              >
                📞 Llamar al Analista ({pedido.analista_nombre || 'Compras'} · {pedido.analista_telefono})
              </a>
            )}
            {telSolicitante && (
              <a
                href={telSolicitante}
                className="dlv-btn-nav-gmaps"
                style={{ textDecoration: 'none', background: '#1e293b', borderColor: '#64748b', color: '#f8fafc' }}
              >
                📞 Llamar al Solicitante ({pedido.solicitante_nombre || 'Operaciones'} · {pedido.solicitante_telefono})
              </a>
            )}
            {!telAnalista && !telSolicitante && (
              <p style={{ color: 'var(--danger)' }}>No hay teléfonos registrados para esta orden.</p>
            )}
          </>
        ) : (
          <p style={{ margin: 0, fontSize: '.88rem', color: 'var(--text-muted)' }}>
            Acepta un pedido para comunicarte con su analista responsable.
          </p>
        )}
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </Modal>
  );
}

/* ── Modal Comprobante de Pago ── */
function ComprobantePago({ p, onClose }: { p: PedidoDelivery; onClose: () => void }) {
  return (
    <Modal title={`Comprobante de ${ocDe(p)}`} onClose={onClose}>
      <ComprobantePagoCuerpo pedido={p} />
    </Modal>
  );
}

/* ── Compartir Ubicación al Backend en Background ── */
function CompartirUbicacion({ pedido, gps, canWrite }: {
  pedido: PedidoDelivery | null;
  gps: { pos: PosicionGps | null; error: string | null };
  canWrite: boolean;
}) {
  const quiere = leerGps();
  const activo = quiere && canWrite;
  const pedidoId = useRef<string | null>(null);
  useEffect(() => { pedidoId.current = pedido?.pedido_id ?? null; }, [pedido?.pedido_id]);
  const ultimo = useRef<EnvioGps | null>(null);
  const enviando = useRef(false);
  const posRef = useRef<PosicionGps | null>(gps.pos);
  useEffect(() => { posRef.current = gps.pos; }, [gps.pos]);

  const enviar = useCallback((pos: PosicionGps, forzarHora = false) => {
    const punto: EnvioGps = { lat: pos.lat, lng: pos.lng, t: forzarHora ? Date.now() : pos.t };
    if (enviando.current || !debeEnviarUbicacion(ultimo.current, punto)) return;
    enviando.current = true;
    ultimo.current = punto;
    compartirUbicacion({ lat: pos.lat, lng: pos.lng, precision: pos.precision, velocidad: pos.velocidad, rumbo: pos.rumbo }, pedidoId.current)
      .finally(() => { enviando.current = false; });
  }, []);

  useEffect(() => {
    if (activo && gps.pos) enviar(gps.pos);
  }, [activo, gps.pos, enviar]);

  useEffect(() => {
    if (!activo) { ultimo.current = null; return; }
    const t = setInterval(() => {
      const p = posRef.current;
      if (p && Date.now() - p.t < GPS_VIGENTE_MS) enviar(p, true);
    }, 30_000);
    return () => clearInterval(t);
  }, [activo, enviar]);

  return null;
}
