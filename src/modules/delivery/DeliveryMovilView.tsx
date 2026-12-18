/* ============================================================
   La Cantera · Delivery Móvil · Cabina operativa de conducción
   Mapa fullscreen con OpenStreetMap / Satelital, modo conducción
   giro a giro, planificación de recorridos múltiples, atenciones
   del controlador, gestión de vehículo, evidencias, chat y bitácora.
   ============================================================ */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useSesion } from '@/lib/sesion';
import { useMisRoles } from '@/lib/api/catalogo';
import { useMisAcciones, useMisPermisos, useSoloTelefono } from '@/lib/api/usuarios';
import { useRealtime } from '@/shared/lib/useRealtime';
import { hoyVenezuela } from '@/shared/lib/rangosFecha';
import { toast } from '@/shared/ui/Toast';
import { ConfirmDialog, Modal } from '@/shared/ui/Modal';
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
  cancelarPedido, compartirUbicacion, listAlmacenesEntrega, listHistorialDelivery,
  listPedidosDelivery, listProveedoresMapa, listRechazosDelivery, marcarEnRuta,
  marcarEntregado, rechazarPedido, tomarPedido, ubicarProveedorDesdeDelivery,
  useUbicacionesRuta, type AlmacenEntrega,
} from './delivery.repository';
import {
  RANGOS_DELIVERY, armarFilasHistorial, minutosPromedio, minutosTxt,
  rangoDelivery, rangoDeliveryActivo, type FilaHistorialDelivery,
} from './deliveryPanel';
import { ComprobantePagoCuerpo } from './ComprobantePagoDelivery';
import { EditarFotosDeliveryModal, subirFotoDirectaDelivery } from './EditarFotosDelivery';
import { ChatDeliveryModal, useChatDeliveryNoLeidos } from './ChatDelivery';
import { CambiarVehiculoModal, RegistrosVehiculo } from './VehiculosPanel';
import { avisoCompatibilidad, etiquetaVehiculo } from './vehiculos';
import { registrarEventoChatDelivery, useVehiculosDelivery } from './vehiculos.repository';
import {
  armarFeed, debeEnviarUbicacion, distanciaMetros, fueCanceladoPreviamente,
  rechazadosPor, telHref, type ChipDelivery, type EnvioGps,
} from './deliveryMovil';
import {
  LUGAR_ALMACEN_GENERAL, RECALCULAR_RUTA_M, calcularMejorRuta, claveRuta, distanciaTxt,
  tiempoRutaTxt as duracionTxt, ordenarDisponibles, paradasRuta, puntoLugar,
  puntoRecogida, siguienteParada, urlNavegacionDestino, type PuntoMapa, type RutaCalculada,
} from './deliveryRutas';
import { MapaMotorizado, type DestinoMapa } from './MapaMotorizado';
import { ModoConduccion } from './ModoConduccion';
import { usePosicionGps, type PosicionGps } from './usePosicionGps';
import { useAtencionesDelivery } from './atenciones.repository';
import type { AtencionDelivery } from './atenciones';
import { AtencionesDelivery } from './AtencionesDelivery';
import { armarRecorrido, etiquetaPedidoRecorrido, tieneEvidenciaDelivery } from './recorridoDelivery';
import { PlanificarRecorrido } from './PlanificarRecorrido';
import { LiberarPedidoAdmin } from './LiberarPedidoAdmin';
import './deliveryMovil.css';

export const RUTA_DELIVERY_TELEFONO = '/app/delivery/telefono';

const nombreAlmacenVisible = (a: string | null | undefined) => (a ?? '').trim() || '—';
const GPS_VIGENTE_MS = 2 * 60 * 1000;
const errMsg = (err: unknown, defecto: string) => (err instanceof Error ? err.message : defecto);

export function DeliveryMovilView({ canal = 'delivery' }: { canal?: CanalDelivery }) {
  const { session, nombre: nombreSesion } = useSesion();
  const user = session?.user;
  const uid = user?.id ?? null;
  const actor = user?.email ?? 'anon';
  const actorName = nombreSesion?.trim() || (user?.user_metadata?.nombre as string | undefined);
  const quien = actorName?.trim() || actor;

  const cfgCanal = CANALES_DELIVERY[canal] ?? CANALES_DELIVERY.delivery;
  const mod = cfgCanal.modulo;
  const { roles } = useMisRoles();
  const isAdmin = roles.includes('ADMIN');
  const { puede } = useMisPermisos();
  const acciones = useMisAcciones();
  const soloTelefono = useSoloTelefono();

  const esSupervisor = isAdmin || puede(mod, 'TOTAL') || acciones.puede(`${mod}.CONTROL`);
  const canWrite =
    isAdmin
    || puede(mod, 'ESCRITURA')
    || puede(mod, 'TOTAL')
    || acciones.puede(`${mod}.OPERAR`)
    || acciones.puede(`${mod}.TELEFONO`)
    || acciones.puede(`${mod}.CONTROL`);

  const [activos, setActivos] = useState<PedidoDelivery[]>([]);
  const [cerrados, setCerrados] = useState<PedidoDelivery[]>([]);
  const [rechazos, setRechazos] = useState<RechazoDelivery[]>([]);
  const [almacenes, setAlmacenes] = useState<AlmacenEntrega[]>([]);
  const [loading, setLoading] = useState(true);

  const turno = useRef(0);
  const prevPedidosRef = useRef<Set<string> | null>(null);

  const reload = useCallback(async () => {
    const mio = ++turno.current;
    try {
      const [a, c] = await Promise.all([
        listPedidosDelivery(false, canal),
        listPedidosDelivery(true, canal).catch(() => [] as PedidoDelivery[]),
      ]);
      const r = await listRechazosDelivery(
        a.filter((p) => p.estado === 'por_tomar' || p.estado === 'cancelado').map((p) => p.orden_id),
      ).catch(() => [] as RechazoDelivery[]);
      if (mio !== turno.current) return;

      const porTomarActuales = a.filter((p) => p.estado === 'por_tomar');
      if (prevPedidosRef.current !== null) {
        const nuevos = porTomarActuales.filter((p) => !prevPedidosRef.current!.has(claveDelivery(p)));
        if (nuevos.length > 0) {
          const primer = nuevos[0];
          const ordenTxt = primer.codigo || `Orden #${primer.orden_id}`;
          const titulo = canal === 'carga_pesada'
            ? '🚚 Carga Pesada: Nuevo pedido disponible'
            : '🛵 Delivery: Nuevo pedido disponible';
          const cuerpo = nuevos.length === 1
            ? `Hay 1 nuevo pedido por tomar: ${ordenTxt}. Toca para abrir.`
            : `Hay ${nuevos.length} nuevos pedidos disponibles para entrega.`;

          try { playNotificationSound(); } catch { /* ignore */ }
          void emitirWebPush({
            modulo: 'delivery',
            titulo,
            cuerpo,
            url: cfgCanal.rutaTelefono,
            tag: `lacantera-delivery-${claveDelivery(primer).replace(/[^a-zA-Z0-9_-]/g, '_')}`,
            vibrar: true,
          });
          toast(cuerpo, 'info');
        }
      }
      prevPedidosRef.current = new Set(porTomarActuales.map((p) => claveDelivery(p)));

      setActivos(a);
      setCerrados(c);
      setRechazos(r);
    } catch (e) {
      toast(errMsg(e, 'No se pudieron cargar los pedidos'), 'error');
    } finally {
      if (mio === turno.current) setLoading(false);
    }
  }, [canal, cfgCanal.rutaTelefono]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    listAlmacenesEntrega().then(setAlmacenes).catch(() => { /* fallback a opciones base */ });
  }, []);

  const debounceRealtimeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useRealtime(
    ['delivery_pedidos', 'delivery_rechazos', 'compras_ordenes', 'solicitudes_pedido', 'delivery_vehiculos'],
    () => {
      if (debounceRealtimeRef.current) clearTimeout(debounceRealtimeRef.current);
      debounceRealtimeRef.current = setTimeout(() => {
        void reload();
      }, 450);
    },
  );
  useEffect(() => () => {
    if (debounceRealtimeRef.current) clearTimeout(debounceRealtimeRef.current);
  }, []);

  const feedBase = useMemo(
    () => armarFeed(activos, cerrados, rechazadosPor(rechazos, uid)),
    [activos, cerrados, rechazos, uid],
  );

  const gps = usePosicionGps(true);
  const yo = gps.pos;
  const [ubicacionSolicitada, setUbicacionSolicitada] = useState<PosicionGps | null>(null);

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

  const propios = useMemo(
    () => feed.filter((f) => !f.disponible && f.p.es_mio && (f.p.estado === 'aceptado' || f.p.estado === 'en_ruta')).map((f) => f.p),
    [feed],
  );
  const [pedidoActivoId, setPedidoActivoId] = useState<string | null>(null);
  const enCurso = propios.find((p) => p.pedido_id === pedidoActivoId) ?? propios[0] ?? null;
  const [planificando, setPlanificando] = useState(false);

  const recorrido = useMemo(() => armarRecorrido(propios, yo, provs, lugares), [propios, yo, provs, lugares]);
  const proximaParada = recorrido.paradas.find((p) => p.tipo !== 'yo');
  const pedidoNavegacion = proximaParada?.pedidos[0] ?? enCurso;
  const proximaPedidoId = proximaParada?.pedidos[0]?.pedido_id;
  useEffect(() => {
    if (proximaPedidoId) setPedidoActivoId(proximaPedidoId);
  }, [proximaPedidoId]);

  // Enviar posición GPS al centro de control
  const ultimoEnvioRef = useRef<EnvioGps | null>(null);
  useEffect(() => {
    if (!canWrite || !yo) return;
    const ahora: EnvioGps = { lat: yo.lat, lng: yo.lng, t: Date.now() };
    if (!debeEnviarUbicacion(ultimoEnvioRef.current, ahora)) return;
    ultimoEnvioRef.current = ahora;
    void compartirUbicacion(
      { lat: yo.lat, lng: yo.lng, precision: yo.precision, velocidad: yo.velocidad, rumbo: yo.rumbo },
      enCurso?.pedido_id ?? null,
    ).catch(() => { /* silencioso en segundo plano */ });
  }, [canWrite, yo, enCurso?.pedido_id]);

  type SnapState = 'peek' | 'mid' | 'full';
  type TabMovil = 'en_curso' | 'por_tomar' | 'entregados';

  const [tab, setTab] = useState<TabMovil>(enCurso ? 'en_curso' : 'por_tomar');
  const [snap, setSnap] = useState<SnapState>('mid');

  useEffect(() => {
    if (enCurso) {
      setTab('en_curso');
      setSnap('mid');
    } else if (tab === 'en_curso') {
      setTab('por_tomar');
    }
  }, [enCurso?.pedido_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const touchStartY = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const diff = e.changedTouches[0].clientY - touchStartY.current;
    touchStartY.current = null;
    if (diff > 45) setSnap((curr) => (curr === 'full' ? 'mid' : 'peek'));
    else if (diff < -45) setSnap((curr) => (curr === 'peek' ? 'mid' : 'full'));
  };
  const toggleSnap = () => {
    setSnap((curr) => (curr === 'peek' ? 'mid' : curr === 'mid' ? 'full' : 'mid'));
  };

  // Modales y acciones rápidas
  const [accion, setAccion] = useState<{ tipo: 'cancelar' | 'entregar' | 'no_disponible'; clave: string } | null>(null);
  const [listo, setListo] = useState<{ titulo: string; texto: string } | null>(null);
  const [fotosModalDe, setFotosModalDe] = useState<PedidoDelivery | null>(null);
  const [fotosGrupoInicial, setFotosGrupoInicial] = useState<TipoFotoDelivery | null>(null);
  const abrirFotos = (p: PedidoDelivery, grupo: TipoFotoDelivery | null = null) => {
    setFotosGrupoInicial(grupo);
    setFotosModalDe(p);
  };
  const cerrarFotos = () => {
    setFotosModalDe(null);
    setFotosGrupoInicial(null);
  };
  const [comprobanteDe, setComprobanteDe] = useState<PedidoDelivery | null>(null);
  const [chatDe, setChatDe] = useState<PedidoDelivery | null>(null);
  const [confirmarToma, setConfirmarToma] = useState<PedidoDelivery | null>(null);
  const tomandoRef = useRef(false);
  const [cambiarVehiculoDe, setCambiarVehiculoDe] = useState<PedidoDelivery | null>(null);
  const [incidenciaDe, setIncidenciaDe] = useState<PedidoDelivery | null>(null);
  const [kmDe, setKmDe] = useState<PedidoDelivery | null>(null);
  const [modoConduccion, setModoConduccion] = useState(false);
  useEffect(() => { if (!enCurso) setModoConduccion(false); }, [enCurso]);
  const [rutaConduccion, setRutaConduccion] = useState<RutaCalculada | null>(null);
  const [modalLlamar, setModalLlamar] = useState(false);
  const [modalGpsInfo, setModalGpsInfo] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [subiendoFotoRapida, setSubiendoFotoRapida] = useState(false);
  const [fijandoProveedor, setFijandoProveedor] = useState(false);

  // Flota y vehículo habitual
  const { vehiculos: vehiculosCatalogo } = useVehiculosDelivery(canal);
  const miVehiculoHabitual = useMemo(() => {
    const em = (actor ?? '').trim().toLowerCase();
    return vehiculosCatalogo.find((v) => v.activo && (v.conductor_habitual_email ?? '').trim().toLowerCase() === em) ?? null;
  }, [vehiculosCatalogo, actor]);

  // Historial por fecha y búsqueda por producto en teléfono
  const hoy = useMemo(hoyVenezuela, []);
  const [histDesde, setHistDesde] = useState(() => rangoDelivery('semana', hoy).desde);
  const [histHasta, setHistHasta] = useState(hoy);
  const [histBuscar, setHistBuscar] = useState('');
  const [histFilas, setHistFilas] = useState<FilaHistorialDelivery[]>([]);
  const [cargandoHist, setCargandoHist] = useState(false);
  const [provsNombre, setProvsNombre] = useState<Map<number, string>>(new Map());

  useEffect(() => {
    listProveedoresMapa().then(setProvsNombre).catch(() => { /* sin nombres */ });
  }, []);

  // Atenciones del controlador
  const avisos = useAtencionesDelivery(useMemo(() => propios.map((p) => p.orden_id), [propios]));
  const [atencionEnfocar, setAtencionEnfocar] = useState<AtencionDelivery | null>(null);

  // Ruta seleccionada en el mapa
  const [rutaClave, setRutaClave] = useState<string | null>(null);
  const claveRutaActiva = rutaClave ?? (enCurso ? claveDelivery(enCurso) : null);
  const feedRuta = claveRutaActiva ? feed.find((f) => claveDelivery(f.p) === claveRutaActiva) ?? null : null;
  const pedidoRuta = feedRuta && (feedRuta.disponible || feedRuta.p.estado === 'aceptado' || feedRuta.p.estado === 'en_ruta') ? feedRuta.p : null;

  const [yoRuta, setYoRuta] = useState<PuntoMapa | null>(null);
  useEffect(() => {
    if (!yo) return;
    setYoRuta((prev) => (!prev || distanciaMetros(prev, yo) > RECALCULAR_RUTA_M ? { lat: yo.lat, lng: yo.lng } : prev));
  }, [yo]);

  const paradas = useMemo(
    () => (propios.length > 1 && (!pedidoRuta || pedidoRuta.es_mio)
      ? armarRecorrido(propios, yoRuta, provs, lugares).paradas
      : pedidoRuta ? paradasRuta(pedidoRuta, yoRuta, provs, almacenGeneral) : []),
    [propios, pedidoRuta, yoRuta, provs, lugares, almacenGeneral],
  );
  const claveParadas = claveRuta(paradas.map((x) => x.punto));
  const paradasRef = useRef(paradas);
  useEffect(() => { paradasRef.current = paradas; });

  const [rutaCalc, setRutaCalc] = useState<{ clave: string; ruta: RutaCalculada } | null>(null);
  useEffect(() => {
    const ps = paradasRef.current;
    if (ps.length < 2) return;
    let vivo = true;
    void calcularMejorRuta(ps.map((x) => x.punto)).then((r) => {
      if (vivo) setRutaCalc({ clave: claveParadas, ruta: r });
    });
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
  }), [feed]);

  const pedidosDisponibles = useMemo(() => feed.filter((f) => f.disponible), [feed]);
  const tomadosPorOtro = useMemo(
    () => feed.filter((f) => !f.disponible && !f.p.es_mio && (f.p.estado === 'aceptado' || f.p.estado === 'en_ruta')).length,
    [feed],
  );

  useEffect(() => {
    if (tab !== 'entregados' || !histDesde || !histHasta || histDesde > histHasta) return;
    let vivo = true;
    setCargandoHist(true);
    listHistorialDelivery(histDesde, histHasta, canal)
      .then((rows) => {
        if (!vivo) return;
        const em = (actor ?? '').trim().toLowerCase();
        const nom = (actorName ?? '').trim().toLowerCase();
        const filas = armarFilasHistorial(rows, provsNombre).filter((f) => {
          if (uid && f.repartidor_id) return f.repartidor_id === uid;
          const r = (f.repartidor ?? '').trim().toLowerCase();
          return !em || r === em || (nom && r === nom) || r.includes(em);
        });
        setHistFilas(filas);
      })
      .catch(() => { if (vivo) setHistFilas([]); })
      .finally(() => { if (vivo) setCargandoHist(false); });
    return () => { vivo = false; };
  }, [tab, histDesde, histHasta, canal, provsNombre, actor, actorName, uid]);

  const histFiltrado = useMemo(() => {
    const q = histBuscar.trim().toLowerCase();
    if (!q) return histFilas;
    return histFilas.filter((f) => [f.oc, f.proveedor, f.almacen_entrega, f.productos].some((x) => (x ?? '').toLowerCase().includes(q)));
  }, [histFilas, histBuscar]);

  const vehiculoKmActual = useMemo(() => {
    if (!kmDe) return null;
    if (kmDe.vehiculo_id) {
      return vehiculosCatalogo.find((v) => v.id === kmDe.vehiculo_id) ?? null;
    }
    return miVehiculoHabitual ?? vehiculosCatalogo.find((v) => v.activo) ?? null;
  }, [kmDe, vehiculosCatalogo, miVehiculoHabitual]);

  const ordenIdsChat = useMemo(() => Array.from(new Set(feed.map((f) => f.p.orden_id))), [feed]);
  const noLeidosChat = useChatDeliveryNoLeidos(ordenIdsChat);

  async function tomar(p: PedidoDelivery) {
    if (tomandoRef.current) return;
    tomandoRef.current = true;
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
      tomandoRef.current = false;
      setOcupado(null);
    }
  }

  async function enRuta(p: PedidoDelivery) {
    if (!p.pedido_id) return;
    if ((p.fotos_recibo?.length ?? 0) === 0) {
      toast('📸 Es obligatorio subir al menos 1 foto al recibir (remisión/paquetes) antes de iniciar retorno.', 'error');
      abrirFotos(p);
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

  async function subirFotoRapida(p: PedidoDelivery, tipo: TipoFotoDelivery, archivo: File) {
    if (!p.pedido_id) return;
    const existentes = tipo === 'recibo' ? p.fotos_recibo : tipo === 'factura' ? p.fotos_factura : p.fotos_entrega;
    setSubiendoFotoRapida(true);
    try {
      await subirFotoDirectaDelivery(p.pedido_id, tipo, archivo, p.estado, existentes);
      toast('Foto subida correctamente.', 'success');
      void reload();
    } catch (err) {
      toast(errMsg(err, 'No se pudo subir la foto'), 'error');
    } finally {
      setSubiendoFotoRapida(false);
    }
  }

  async function fijarUbicacionProveedorActual(p: PedidoDelivery) {
    if (!p.proveedor_id || !yo || fijandoProveedor) return;
    setFijandoProveedor(true);
    try {
      await ubicarProveedorDesdeDelivery(p.proveedor_id, { lat: yo.lat, lng: yo.lng });
      toast('Ubicación del proveedor guardada con tu GPS actual.', 'success');
      recargarUbicaciones();
    } catch (err) {
      toast(errMsg(err, 'No se pudo guardar la ubicación del proveedor'), 'error');
    } finally {
      setFijandoProveedor(false);
    }
  }

  function volver() { setAccion(null); setListo(null); }
  function hecho(titulo: string, texto: string) { setAccion(null); setListo({ titulo, texto }); void reload(); }

  const siguiente = proximaParada ?? (enCurso ? siguienteParada(enCurso, provs, almacenGeneral) : null);

  const handleNavegar = () => {
    if (siguiente?.punto) {
      const url = urlNavegacionDestino(siguiente.punto, yo);
      if (url) window.location.assign(url);
    } else if (enCurso) {
      toast('Falta la ubicación de la próxima parada para abrir Google Maps.', 'warning');
      setRutaClave(claveDelivery(enCurso));
    }
  };

  const gpsActivo = !!yo && Date.now() - yo.t < GPS_VIGENTE_MS;
  const pedidoAccion = accion ? feed.find((f) => claveDelivery(f.p) === accion.clave)?.p ?? null : null;
  const iconoConductor = enCurso?.vehiculo_icono || miVehiculoHabitual?.icono || cfgCanal.icono;

  return (
    <div className={`dlv-app-viewport ${snap === 'peek' ? 'solo-mapa' : ''} ${modoConduccion && enCurso ? 'conduciendo' : ''}`}>
      {/* 1. LIENZO DE MAPA DE FONDO */}
      <div className="dlv-map-stage">
        <MapaMotorizado
          yo={yo}
          destinos={destinosMapa}
          almacenGeneral={almacenGeneral}
          lugares={lugares}
          ruta={modoConduccion && enCurso && rutaConduccion ? { ruta: rutaConduccion, paradas: rutaMapa?.paradas ?? [] } : rutaMapa}
          iconoVehiculo={iconoConductor}
          atenciones={avisos.atenciones}
          atencionEnfocar={atencionEnfocar}
          ubicacionSolicitada={ubicacionSolicitada}
          onElegir={(clave) => {
            setRutaClave(clave);
            setSnap('mid');
          }}
        />
      </div>

      {/* 2. TOP BAR FLOTANTE */}
      <header className="dlv-topbar-glass">
        <div className="dlv-conductor-mini">
          <div className="dlv-avatar-mini" title={quien}>{iconoConductor}</div>
          <div className="dlv-conductor-textos">
            <span className="dlv-conductor-nombre">{quien}</span>
            <span className="dlv-conductor-flota">{canal === 'carga_pesada' ? 'Chofer Carga Pesada' : 'Motorizado Delivery'}</span>
          </div>
        </div>

        <div className="dlv-topbar-pills">
          {gpsActivo ? (
            <span className="dlv-pill-status" title="GPS conectado y enviando posición">
              <span className="dlv-dot-live" /> En línea
            </span>
          ) : (
            <button
              type="button"
              className="dlv-pill-gps-warn"
              onClick={() => setModalGpsInfo(true)}
              title="Permiso de ubicación necesario"
            >
              ⚠️ Sin GPS
            </button>
          )}

          <button
            type="button"
            className="dlv-btn-icon-top"
            onClick={() => {
              void gps.actualizar()
                .then((pos) => setUbicacionSolicitada({ ...pos, t: Date.now() }))
                .catch(() => setModalGpsInfo(true));
            }}
            title="Centrar en mi ubicación actual"
          >
            📍
          </button>

          <button
            type="button"
            className="dlv-btn-icon-top"
            onClick={() => setModalLlamar(true)}
            title="Llamar al analista o contacto rápido"
          >
            📞
          </button>

          {enCurso && (
            <button
              type="button"
              className={`dlv-btn-icon-top ${modoConduccion ? 'dlv-nav-toggle-activo' : ''}`}
              onClick={() => setModoConduccion((v) => !v)}
              title={modoConduccion ? 'Salir de guía paso a paso' : 'Navegación giro a paso por voz'}
              aria-pressed={modoConduccion}
            >
              🧭
            </button>
          )}

          <button
            type="button"
            className="dlv-btn-icon-top"
            onClick={() => void reload()}
            title="Recargar pedidos"
          >
            ↻
          </button>

          {!soloTelefono && (
            <Link to={cfgCanal.ruta} className="dlv-btn-icon-top" title="Volver al centro de control">
              🖥
            </Link>
          )}
        </div>
      </header>

      {/* 1.5 HUD DE NAVEGACIÓN ACTIVA EN RUTA (estilo MGG/GT) */}
      {!modoConduccion && enCurso && siguiente && (
        <div className="dlv-nav-hud-top">
          <div className="dlv-nav-hud-icono">
            {siguiente.tipo === 'entrega' ? '🏬' : '📦'}
          </div>
          <div className="dlv-nav-hud-info">
            <div className="dlv-nav-hud-paso">
              {siguiente.tipo === 'entrega' ? 'Retorno a Almacén' : 'Recogida en Proveedor'}
            </div>
            <div className="dlv-nav-hud-destino">{siguiente.nombre}</div>
            {rutaMapa?.ruta && (
              <div className="dlv-nav-hud-meta">
                🧭 {distanciaTxt(rutaMapa.ruta.metros)} {rutaMapa.ruta.segundos != null ? `· ${duracionTxt(rutaMapa.ruta.segundos)}` : ''}
              </div>
            )}
          </div>
          <button
            type="button"
            className="dlv-nav-hud-btn-gmaps"
            style={{ background: 'var(--primary)', color: '#1a0e00', borderColor: 'transparent', fontWeight: 800 }}
            onClick={() => setModoConduccion(true)}
            title="Iniciar navegación giro a giro con voz en la app"
          >
            🧭 Navegar
          </button>
          <button type="button" className="dlv-nav-hud-btn-gmaps" onClick={handleNavegar} title="Abrir navegación en Google Maps">
            🗺 Maps
          </button>
        </div>
      )}

      {/* Indicaciones enviadas por el controlador */}
      {avisos.atenciones.length > 0 && (
        <details key={avisos.atenciones.map((a) => a.id).join(',')} open className="dlv-conductor-atenciones">
          <summary>⚠ {avisos.atenciones.length} indicación(es) del analista</summary>
          <AtencionesDelivery
            atenciones={avisos.atenciones}
            usuarioId={canWrite ? uid : undefined}
            controlador={esSupervisor}
            onEnfocar={setAtencionEnfocar}
            onRecargar={() => void avisos.recargar()}
          />
        </details>
      )}

      {/* Modo conducción giro a giro */}
      {modoConduccion && enCurso && (
        <ModoConduccion
          pedido={pedidoNavegacion ?? enCurso}
          yo={yo}
          provs={provs}
          almacenGeneral={almacenGeneral}
          destinoRecorrido={proximaParada}
          onRuta={setRutaConduccion}
          onSalir={() => setModoConduccion(false)}
          onAbrirGoogleMaps={handleNavegar}
          onActualizarGps={gps.actualizar}
        />
      )}

      {/* 3. BOTTOM SHEET DESLIZABLE */}
      <div className={`dlv-bottom-sheet snap-${snap}`} style={modoConduccion ? { display: 'none' } : undefined}>
        <div
          className="dlv-sheet-handle-wrap"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={toggleSnap}
          role="button"
          tabIndex={0}
          aria-label="Deslizar panel de entrega"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleSnap(); }}
        >
          <div className="dlv-sheet-handle-bar" />

          {snap === 'peek' && (
            <div className="dlv-sheet-peek-bar">
              <div className="dlv-sheet-peek-info">
                {enCurso ? (
                  <>
                    <span className="dlv-dot-live" />
                    <span>
                      {esRetiroAlmacen(enCurso) ? enCurso.codigo : ocDe(enCurso)} ·{' '}
                      {enCurso.fotos_recibo.length === 0 ? 'Ir al origen' : `Hacia ${nombreAlmacenVisible(enCurso.almacen_entrega)}`}
                    </span>
                  </>
                ) : (
                  <>
                    <span>🛵</span>
                    <span>
                      {cuenta.por_tomar > 0
                        ? `${cuenta.por_tomar} pedido(s) esperando motorizado`
                        : 'En línea · Esperando pedidos'}
                    </span>
                  </>
                )}
              </div>
              <span className="dlv-sheet-peek-hint">Toca para subir ↑</span>
            </div>
          )}
        </div>

        {snap !== 'peek' && (
          <div className="dlv-sheet-body">
            {/* Pestañas y atajo al mapa */}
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
                  onClick={() => setTab('por_tomar')}
                >
                  <span>📦 Disponibles</span>
                  <span className="dlv-tab-badge">{cuenta.por_tomar}</span>
                </button>

                <button
                  type="button"
                  className={`dlv-tab-btn ${tab === 'entregados' ? 'activo' : ''}`}
                  onClick={() => setTab('entregados')}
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

            {/* CASO A: Formularios de Cancelar / Entregar / No Disponible */}
            {accion?.tipo === 'cancelar' && pedidoAccion && (
              <FormCancelar p={pedidoAccion} quien={quien} onCancel={volver} onHecho={hecho} />
            )}
            {accion?.tipo === 'entregar' && pedidoAccion && (
              <FormEntregar
                p={pedidoAccion}
                quien={quien}
                almacenes={almacenes}
                subiendoFoto={subiendoFotoRapida}
                onSubirFotoRapida={(tipo, file) => void subirFotoRapida(pedidoAccion, tipo, file)}
                onAbrirFotos={() => abrirFotos(pedidoAccion)}
                onCancel={volver}
                onHecho={hecho}
              />
            )}
            {accion?.tipo === 'no_disponible' && pedidoAccion && (
              <NoDisponibleModal p={pedidoAccion} quien={quien} onCancel={volver} onHecho={hecho} />
            )}

            {/* CASO B: Mensaje de acción completada + WhatsApp */}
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

            {/* CASO C: Contenido según pestaña */}
            {!accion && !listo && (
              <>
                {canWrite && tab !== 'entregados' && (
                  <button type="button" className="btn btn-primary dlv-plan-abrir" onClick={() => setPlanificando(true)}>
                    🧭 Armar recorrido · {propios.length} a mi cargo
                  </button>
                )}

                {tab === 'en_curso' && propios.length > 1 && (
                  <label className="dlv-plan-selector">
                    Pedido a gestionar
                    <select className="input" value={enCurso?.pedido_id ?? ''} onChange={(e) => setPedidoActivoId(e.target.value)}>
                      {propios.map((p) => (
                        <option key={p.pedido_id} value={p.pedido_id ?? ''}>{etiquetaPedidoRecorrido(p)}</option>
                      ))}
                    </select>
                    <small>Próxima parada: {proximaParada?.nombre ?? 'Ubicación pendiente'}</small>
                  </label>
                )}

                {/* PESTAÑA 1: COCKPIT DEL PEDIDO EN CURSO */}
                {tab === 'en_curso' && enCurso && (
                  <div className="dlv-cockpit">
                    <div className="dlv-cockpit-bar">
                      <span className="dlv-cockpit-tag">
                        {enCurso.fotos_recibo.length === 0
                          ? esRetornoPendiente(enCurso)
                            ? '📸 FOTO CARGADA · RETORNO PRELIMINAR'
                            : '🚀 FASE 1: RETIRO EN CURSO'
                          : '🚚 FASE 2: RETORNO A SEDE'}
                      </span>
                      <span className="dlv-cockpit-eta">
                        {distDe(enCurso) != null ? distanciaTxt(distDe(enCurso)) : ''} {duracionTxt(rutaVigente?.segundos)}
                      </span>
                    </div>

                    {/* Vehículo actual del viaje */}
                    <div className="dlv-vehiculo-actual">
                      <span
                        className="dlv-vehiculo-ico"
                        style={{
                          background: `${enCurso.vehiculo_color ?? '#94a3b8'}22`,
                          borderColor: `${enCurso.vehiculo_color ?? '#94a3b8'}66`,
                        }}
                        aria-hidden="true"
                      >
                        {enCurso.vehiculo_icono || cfgCanal.icono}
                      </span>
                      <div className="dlv-vehiculo-tx">
                        <b>{enCurso.vehiculo_etiqueta || 'Sin vehículo asignado'}</b>
                        <span>
                          {[enCurso.tipo_vehiculo_nombre, enCurso.vehiculo_placa].filter(Boolean).join(' · ')
                            || 'Toca para elegir un vehículo disponible'}
                        </span>
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          className="dlv-btn-subtle"
                          style={{ color: 'var(--primary-3, #de7331)', flex: '0 0 auto', padding: '0 .25rem' }}
                          onClick={() => setCambiarVehiculoDe(enCurso)}
                        >
                          🔁 Cambiar
                        </button>
                      )}
                    </div>

                    {/* Sugerencia de mejor ruta */}
                    {rutaVigente && (
                      <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.6rem',
                        padding: '.55rem .7rem', borderRadius: 12,
                        background: 'color-mix(in srgb, var(--primary) 12%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--primary) 40%, transparent)',
                      }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: '.74rem', fontWeight: 800, color: 'var(--primary-2)' }}>
                            {rutaVigente.fuente === 'osrm' ? '🧭 Recorrido sugerido' : '⚠ Línea aproximada · sin ruta vial'}
                            {rutaVigente.alternativasEvaluadas ? ` (${rutaVigente.alternativasEvaluadas} opciones)` : ''}
                          </div>
                          <div style={{ fontSize: '.76rem', color: 'var(--text)', whiteSpace: 'normal' }}>
                            {distanciaTxt(rutaVigente.metros)} {duracionTxt(rutaVigente.segundos)}
                            {rutaVigente.resumenVia ? ` · Vía ${rutaVigente.resumenVia}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ flexShrink: 0 }}
                          onClick={() => setModoConduccion(true)}
                        >
                          🧭 Seguir ruta
                        </button>
                      </div>
                    )}

                    {rutaVigente?.segundos != null && (
                      <details style={{ fontSize: '.8rem', padding: '.4rem .7rem' }}>
                        <summary>ⓘ Tiempo estimado</summary>
                        <p style={{ margin: '.35rem 0 0', color: '#94a3b8' }}>
                          *Con tráfico: escenario orientativo de 50 % más de tiempo, no congestión medida. Estos tiempos no son el tiempo transcurrido del pedido.
                        </p>
                      </details>
                    )}

                    {/* Trazado y paradas de la carrera */}
                    <div className="dlv-trip-card" style={{ cursor: 'default' }}>
                      <div className="dlv-trip-header">
                        <span className="dlv-trip-codigo">{esRetiroAlmacen(enCurso) ? enCurso.codigo : ocDe(enCurso)}</span>
                        <span className="dlv-trip-dist">{esRetiroAlmacen(enCurso) ? 'Retiro de Almacén' : 'Compra con Proveedor'}</span>
                      </div>

                      <div className="dlv-route-timeline">
                        <div className="dlv-route-point">
                          <span className="dlv-route-dot origen">1</span>
                          <span className="dlv-route-label">
                            {esRetiroAlmacen(enCurso) ? 'Retiro en' : 'Recogida / Retiro'}
                          </span>
                          <div className="dlv-route-name">
                            {esRetiroAlmacen(enCurso) ? ALMACEN_RETIRO : (enCurso.proveedor_nombre ?? 'Proveedor')}
                          </div>
                          {enCurso.proveedor_direccion && (
                            <small style={{ color: '#94a3b8' }}>{enCurso.proveedor_direccion}</small>
                          )}
                        </div>

                        <div className="dlv-route-point">
                          <span className="dlv-route-dot destino">2</span>
                          <span className="dlv-route-label">Entrega en Destino</span>
                          <div className="dlv-route-name">
                            Almacén {nombreAlmacenVisible(enCurso.almacen_entrega ?? enCurso.almacen_destino)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Navegación rápida y Contacto */}
                    <div className="dlv-quick-nav-row" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
                      <button type="button" className="dlv-btn-nav-gmaps" onClick={handleNavegar} title="Abrir ruta en Google Maps">
                        <span>🧭 Abrir en Google Maps</span>
                      </button>
                      <button type="button" className="dlv-btn-call" onClick={() => setModalLlamar(true)} title="Llamar al analista">
                        <span>📞 Llamar</span>
                      </button>
                    </div>

                    {/* Guardar ubicación GPS del proveedor si aún no existe */}
                    {canWrite && !esRetiroAlmacen(enCurso) && enCurso.proveedor_id && !provs.has(enCurso.proveedor_id) && yo && (
                      <button
                        type="button"
                        className="dlv-cockpit-photo-chip"
                        disabled={fijandoProveedor}
                        onClick={() => void fijarUbicacionProveedorActual(enCurso)}
                      >
                        <span>📍 Proveedor sin pin en el mapa</span>
                        <span className="dlv-chip-cta">{fijandoProveedor ? 'Guardando…' : 'Fijar aquí'}</span>
                      </button>
                    )}

                    {/* Evidencias obligatorias / rápidas */}
                    {canWrite && (
                      <div style={{ display: 'grid', gap: 8 }}>
                        <div className="dlv-cockpit-photo-chip" onClick={() => abrirFotos(enCurso)} role="button" tabIndex={0}>
                          <span>
                            📸 Evidencias ({enCurso.fotos_recibo.length} recibo{!esRetiroAlmacen(enCurso) && ` · ${enCurso.fotos_factura.length} factura`} · {enCurso.fotos_entrega.length} entrega)
                          </span>
                          <span className="dlv-chip-cta">Tomar / Ver →</span>
                        </div>

                        {enCurso.fotos_recibo.length === 0 && (
                          <label className="dlv-btn-hero dlv-btn-hero-amber" style={{ cursor: 'pointer', minHeight: 46 }}>
                            {subiendoFotoRapida ? 'Subiendo foto…' : '📸 Tomar Foto al Recibir (0/6) · Obligatoria'}
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              disabled={subiendoFotoRapida}
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void subirFotoRapida(enCurso, 'recibo', f);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                      </div>
                    )}

                    {/* Chat interno y acceso directo a factura */}
                    <button
                      type="button"
                      className="dlv-btn-subtle"
                      style={{ color: 'var(--primary-3, #de7331)', alignSelf: 'center' }}
                      onClick={() => setChatDe(enCurso)}
                    >
                      💬 Chat con Compras
                      {(noLeidosChat.get(enCurso.orden_id) ?? 0) > 0 && (
                        <span style={{ marginLeft: 6, background: '#ef4444', color: '#fff', borderRadius: 10, padding: '0 7px', fontWeight: 700, fontSize: '.72rem' }}>
                          {noLeidosChat.get(enCurso.orden_id)}
                        </span>
                      )}
                    </button>

                    {canWrite && !esRetiroAlmacen(enCurso) && (
                      <button
                        type="button"
                        className="dlv-btn-subtle"
                        style={{ color: '#fbbf24', alignSelf: 'center' }}
                        onClick={() => abrirFotos(enCurso, 'factura')}
                      >
                        🧾 {(enCurso.fotos_factura?.length ?? 0) > 0
                          ? `Ver / Agregar factura (${enCurso.fotos_factura.length})`
                          : 'Tomar foto de la factura'}
                      </button>
                    )}

                    {/* Botón Principal de Fase */}
                    {canWrite && enCurso.estado === 'aceptado' && enCurso.fotos_recibo.length > 0 && (
                      <>
                        <div className="dlv-phase-badge-ok" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                            <span>✓ Foto recibida ({enCurso.fotos_recibo.length} foto/s cargada/s)</span>
                            <button type="button" className="dlv-btn-link" onClick={() => abrirFotos(enCurso)}>
                              Ver / Agregar
                            </button>
                          </div>
                          <span style={{ fontSize: '.72rem', color: '#93c5fd', fontWeight: 500 }}>
                            ℹ️ Retorno preliminar: confirma cuando inicies el viaje o registra entrega si ya estás en almacén.
                          </span>
                        </div>
                        <button
                          type="button"
                          className="dlv-btn-hero dlv-btn-hero-blue"
                          disabled={!!ocupado}
                          onClick={() => void enRuta(enCurso)}
                        >
                          {ocupado === claveDelivery(enCurso) ? 'Iniciando…' : '🚚 Iniciar Retorno a Sede'}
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

                    {canWrite && enCurso.estado === 'aceptado' && enCurso.fotos_recibo.length === 0 && (
                      <>
                        <div className="dlv-hero-subtext">
                          Sube foto de la remisión o los paquetes para habilitar el retorno. La factura se carga aparte.
                        </div>
                        <button
                          type="button"
                          className="dlv-btn-hero dlv-btn-hero-blue"
                          disabled={!!ocupado}
                          onClick={() => void enRuta(enCurso)}
                        >
                          {ocupado === claveDelivery(enCurso) ? 'Actualizando…' : '🚚 Iniciar Retorno a Sede'}
                        </button>
                      </>
                    )}

                    {canWrite && enCurso.estado === 'en_ruta' && (
                      <>
                        {enCurso.fotos_recibo.length > 0 && (
                          <div className="dlv-phase-badge-ok">
                            <span>✓ Recogida registrada · Entrega pendiente</span>
                          </div>
                        )}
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

                    {/* Lista rápida de ítems del pedido */}
                    {enCurso.items.length > 0 && (
                      <details style={{ fontSize: '.8rem', color: '#cbd5e1', background: 'rgba(255,255,255,0.03)', padding: '.55rem .75rem', borderRadius: 10 }}>
                        <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#e2e8f0' }}>
                          📦 Productos de la orden ({enCurso.items.length})
                        </summary>
                        <ul style={{ margin: '.45rem 0 0', paddingLeft: '1.1rem', display: 'grid', gap: '.25rem' }}>
                          {enCurso.items.map((it, idx) => (
                            <li key={`${it.nombre}-${idx}`}>
                              {it.cantidad}{it.unidad ? ` ${it.unidad}` : ''} · {it.nombre}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}

                    {/* Acciones secundarias limpias */}
                    <div className="dlv-secondary-actions">
                      <button
                        type="button"
                        className="dlv-btn-subtle"
                        style={{ color: 'var(--primary)', fontWeight: 700 }}
                        onClick={() => setModoConduccion(true)}
                      >
                        🧭 Modo Conducción
                      </button>

                      {canWrite && (
                        <button type="button" className="dlv-btn-subtle" style={{ color: 'var(--warning)' }} onClick={() => setIncidenciaDe(enCurso)}>
                          ⚠️ Incidencia
                        </button>
                      )}

                      {canWrite && (
                        <button type="button" className="dlv-btn-subtle" style={{ color: 'var(--success)' }} onClick={() => setKmDe(enCurso)}>
                          ⛽ Km / Combustible
                        </button>
                      )}

                      {canWrite && !tieneEvidenciaDelivery(enCurso) && (
                        <button
                          type="button"
                          className="dlv-btn-subtle dlv-btn-subtle-danger"
                          onClick={() => setAccion({ tipo: 'cancelar', clave: claveDelivery(enCurso) })}
                        >
                          ✕ Desasignar / Cancelar
                        </button>
                      )}

                      {!esRetiroAlmacen(enCurso) && (
                        <button type="button" className="dlv-btn-subtle" onClick={() => setComprobanteDe(enCurso)}>
                          🧾 Ver Comprobante
                        </button>
                      )}
                    </div>

                    {tieneEvidenciaDelivery(enCurso) && <small style={{ color: '#94a3b8' }}>Pedido con evidencias registradas.</small>}
                    <LiberarPedidoAdmin pedido={enCurso} onHecho={() => void reload()} />
                  </div>
                )}

                {tab === 'en_curso' && !enCurso && (
                  <div className="dlv-radar-empty">
                    <div className="dlv-radar-icon">🛣</div>
                    <h3>No tienes un pedido activo</h3>
                    <p>Revisa la pestaña «Disponibles» para tomar la próxima entrega o armar tu recorrido.</p>
                  </div>
                )}

                {/* PESTAÑA 2: DISPONIBLES */}
                {tab === 'por_tomar' && (
                  <>
                    {loading && <p style={{ textAlign: 'center', color: '#94a3b8' }}>Cargando pedidos…</p>}

                    {!loading && pedidosDisponibles.length === 0 && (
                      <div className="dlv-radar-empty">
                        <div className="dlv-radar-icon">📡</div>
                        <h3>Esperando pedidos</h3>
                        <p>En cuanto Compras o Almacén asigne una orden, aparecerá aquí automáticamente en tiempo real.</p>
                      </div>
                    )}

                    {tomadosPorOtro > 0 && (
                      <div style={{
                        padding: '.5rem .75rem', borderRadius: 10, marginBottom: '.6rem',
                        background: 'color-mix(in srgb, var(--info) 12%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--info) 35%, transparent)',
                        fontSize: '.78rem', color: 'var(--text)',
                      }}>
                        ℹ️ Hay {tomadosPorOtro} pedido(s) en curso tomado(s) por otro conductor.
                      </div>
                    )}

                    {!loading && pedidosDisponibles.map((f) => {
                      const p = f.p;
                      const k = claveDelivery(p);
                      const sel = claveRutaActiva === k;
                      const m = distDe(p);
                      const retiro = esRetiroAlmacen(p);
                      const canceladoPrev = fueCanceladoPreviamente(p);
                      const avisoComp = miVehiculoHabitual ? avisoCompatibilidad(p.tipo_requerido_nombre, miVehiculoHabitual) : null;

                      return (
                        <div
                          key={k}
                          className={`dlv-trip-card ${sel ? 'sel' : ''}`}
                          onClick={() => setRutaClave(k)}
                        >
                          {sel && (
                            <div className="dlv-oferta-ruta" role="status">
                              {rutaVigente ? (
                                rutaVigente.fuente === 'osrm'
                                  ? `🧭 ${distanciaTxt(rutaVigente.metros)} · ${duracionTxt(rutaVigente.segundos)} · ruta más rápida disponible`
                                  : '⚠ Sin ruta vial disponible · distancia aproximada'
                              ) : (
                                paradas.length >= 2 ? 'Calculando ruta…' : 'Faltan coordenadas para calcular la ruta.'
                              )}
                            </div>
                          )}

                          <div className="dlv-trip-header">
                            <span className="dlv-trip-codigo">{retiro ? p.codigo : ocDe(p)}</span>
                            {p.tipo_requerido_nombre && (
                              <span style={{
                                fontSize: '.7rem', padding: '2px 7px', borderRadius: 999,
                                background: 'color-mix(in srgb, var(--info) 15%, transparent)',
                                color: 'var(--info)', fontWeight: 700,
                              }}>
                                🚚 {p.tipo_requerido_nombre}
                              </span>
                            )}
                            {p.urgente ? (
                              <span className="dlv-trip-urgente">🚨 Urgente</span>
                            ) : (
                              <span className="dlv-trip-dist">{distanciaTxt(m)}</span>
                            )}
                          </div>

                          {avisoComp && (
                            <div style={{ fontSize: '.72rem', color: 'var(--warning)', marginBottom: 4 }}>
                              ⚠️ {avisoComp} ({etiquetaVehiculo(miVehiculoHabitual!)})
                            </div>
                          )}

                          {canceladoPrev && (
                            <div className="dlv-trip-cancel-alert">
                              <div className="dlv-trip-cancel-tag">⚠️ Liberado tras cancelación</div>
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

                          <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <button
                              type="button"
                              className="dlv-chat-oferta"
                              onClick={(e) => { e.stopPropagation(); setChatDe(p); }}
                            >
                              💬 Chat con Compras
                              {(noLeidosChat.get(p.orden_id) ?? 0) > 0 && (
                                <span style={{
                                  marginLeft: 6, background: '#ef4444', color: '#fff',
                                  borderRadius: 10, padding: '0 7px', fontWeight: 700, fontSize: '.72rem',
                                }}>
                                  {noLeidosChat.get(p.orden_id)}
                                </span>
                              )}
                            </button>

                            {canWrite && (
                              <button
                                type="button"
                                className="dlv-btn-subtle"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAccion({ tipo: 'no_disponible', clave: k });
                                }}
                              >
                                ✕ No disponible
                              </button>
                            )}
                          </div>

                          <div className="dlv-route-timeline">
                            <div className="dlv-route-point">
                              <span className="dlv-route-dot origen">●</span>
                              <span className="dlv-route-label">Recoger en</span>
                              <div className="dlv-route-name">{retiro ? ALMACEN_RETIRO : (p.proveedor_nombre ?? 'Proveedor')}</div>
                            </div>

                            <div className="dlv-route-point">
                              <span className="dlv-route-dot destino">●</span>
                              <span className="dlv-route-label">Entregar en</span>
                              <div className="dlv-route-name">Almacén {nombreAlmacenVisible(p.almacen_entrega ?? p.almacen_destino)}</div>
                            </div>
                          </div>

                          {canWrite && (
                            <button
                              type="button"
                              className="dlv-btn-tomar-viaje"
                              disabled={!!ocupado}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmarToma(p);
                              }}
                            >
                              <span>{ocupado === k ? 'Aceptando…' : 'Aceptar pedido…'}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}

                {/* PESTAÑA 3: HISTORIAL DEL CONDUCTOR */}
                {tab === 'entregados' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
                    <div style={{ display: 'flex', gap: '.35rem', flexWrap: 'wrap' }}>
                      {RANGOS_DELIVERY.map((r) => {
                        const activo = rangoDeliveryActivo(histDesde, histHasta, hoy) === r.valor;
                        return (
                          <button
                            key={r.valor}
                            type="button"
                            className={`dlv-tab-btn ${activo ? 'activo' : ''}`}
                            style={{ padding: '.3rem .65rem', fontSize: '.76rem' }}
                            onClick={() => {
                              const x = rangoDelivery(r.valor, hoy);
                              setHistDesde(x.desde);
                              setHistHasta(x.hasta);
                            }}
                          >
                            {r.label}
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem' }}>
                      <input type="date" className="input" style={{ height: 34, fontSize: '.78rem' }} value={histDesde} onChange={(e) => setHistDesde(e.target.value)} />
                      <input type="date" className="input" style={{ height: 34, fontSize: '.78rem' }} value={histHasta} onChange={(e) => setHistHasta(e.target.value)} />
                    </div>

                    <input
                      type="search"
                      className="input"
                      style={{ height: 36, fontSize: '.82rem' }}
                      value={histBuscar}
                      onChange={(e) => setHistBuscar(e.target.value)}
                      placeholder="🔎 Buscar pedido, proveedor o producto…"
                    />

                    <div style={{
                      display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '.4rem',
                      padding: '.45rem .6rem', borderRadius: 10, background: 'var(--surface-2)',
                      border: '1px solid var(--border)', textAlign: 'center', fontSize: '.74rem',
                    }}>
                      <div>
                        <strong style={{ display: 'block', color: 'var(--success)', fontFamily: 'var(--font-mono)', fontSize: '.95rem' }}>
                          {histFiltrado.filter((x) => x.estado === 'entregado').length}
                        </strong>
                        Entregas
                      </div>
                      <div>
                        <strong style={{ display: 'block', color: 'var(--danger)', fontFamily: 'var(--font-mono)', fontSize: '.95rem' }}>
                          {histFiltrado.filter((x) => x.estado === 'cancelado').length}
                        </strong>
                        Cancelados
                      </div>
                      <div>
                        <strong style={{ display: 'block', color: 'var(--primary)', fontFamily: 'var(--font-mono)', fontSize: '.95rem' }}>
                          {minutosTxt(minutosPromedio(histFiltrado))}
                        </strong>
                        Prom.
                      </div>
                    </div>

                    {cargandoHist ? (
                      <p style={{ textAlign: 'center', color: '#94a3b8' }}>Cargando historial…</p>
                    ) : histFiltrado.length === 0 ? (
                      <div className="dlv-radar-empty">
                        <div className="dlv-radar-icon">📦</div>
                        <h3>Sin entregas en este rango</h3>
                        <p>Ajusta las fechas o la búsqueda para ver tus viajes.</p>
                      </div>
                    ) : (
                      histFiltrado.map((f) => {
                        const pMatch = feed.find((x) => x.p.pedido_id === f.id)?.p;
                        return (
                          <div key={f.id} className="dlv-trip-card" style={{ cursor: 'default' }}>
                            <div className="dlv-trip-header">
                              <span className="dlv-trip-codigo">{f.oc}</span>
                              <span style={{ color: f.estado === 'entregado' ? 'var(--success)' : 'var(--danger)', fontWeight: 700, fontSize: '.8rem' }}>
                                {f.estado === 'entregado' ? '✅ Entregado' : '⛔ Cancelado'}
                              </span>
                            </div>
                            <div style={{ fontSize: '.82rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <div>🏭 {f.proveedor}{f.almacen_entrega ? ` → 🏬 ${f.almacen_entrega}` : ''}</div>
                              {f.productos && <div style={{ color: '#94a3b8', fontSize: '.76rem' }}>📦 {f.productos}</div>}
                              <div style={{ color: '#94a3b8', fontSize: '.74rem' }}>
                                ⏱ {f.minutos != null ? `${f.minutos} min` : '—'} · {fechaHoraVE(f.entregado_en ?? f.cancelado_en ?? f.fecha)}
                              </div>
                            </div>
                            {pMatch && (
                              <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                                {pMatch.pedido_id && (
                                  <button type="button" className="dlv-btn-subtle" style={{ color: 'var(--primary-3, #de7331)' }} onClick={() => abrirFotos(pMatch)}>
                                    ✏ Ver / Editar fotos
                                  </button>
                                )}
                                <button type="button" className="dlv-btn-subtle" style={{ color: 'var(--primary-3, #de7331)' }} onClick={() => setChatDe(pMatch)}>
                                  💬 Chat
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* MODALES Y SOPORTE */}
      {modalGpsInfo && (
        <Modal title="Permisos de Ubicación (GPS)" compact onClose={() => setModalGpsInfo(false)}>
          <div style={{ display: 'grid', gap: '1rem', color: '#f8fafc' }}>
            <p style={{ margin: 0, fontSize: '.92rem' }}>
              Para mostrar tu posición en el mapa en vivo y calcular distancias hacia los proveedores, la página necesita permiso de geolocalización.
            </p>
            <ol style={{ paddingLeft: '1.2rem', margin: 0, fontSize: '.88rem', lineHeight: '1.6' }}>
              <li>Toca el candado 🔒 junto a la barra de direcciones del navegador.</li>
              <li>Entra en <strong>Permisos</strong> &gt; <strong>Ubicación</strong> &gt; <strong>Permitir</strong>.</li>
              <li>Asegúrate de tener el GPS encendido en el teléfono y recarga la página.</li>
            </ol>
            {gps.error && <p className="dlv-gps-error" style={{ color: '#f87171', margin: 0 }}>{gps.error}</p>}
            <button type="button" className="btn btn-primary" onClick={() => setModalGpsInfo(false)}>Entendido</button>
          </div>
        </Modal>
      )}

      {modalLlamar && <ModalLlamarRapido pedido={enCurso} onClose={() => setModalLlamar(false)} />}

      {fotosModalDe?.pedido_id && (
        <EditarFotosDeliveryModal
          pedidoId={fotosModalDe.pedido_id}
          estado={fotosModalDe.estado}
          origen={fotosModalDe.origen}
          titulo={esRetiroAlmacen(fotosModalDe) ? `Fotos de ${fotosModalDe.codigo}` : `Fotos de ${ocDe(fotosModalDe)}`}
          fotosRecibo={fotosModalDe.fotos_recibo}
          fotosEntrega={fotosModalDe.fotos_entrega}
          fotosFactura={fotosModalDe.fotos_factura}
          permitirFacturaAbierta={!esRetiroAlmacen(fotosModalDe)}
          grupoInicial={fotosGrupoInicial}
          onClose={cerrarFotos}
          onGuardado={() => { cerrarFotos(); void reload(); }}
        />
      )}

      {comprobanteDe && <ComprobantePago p={comprobanteDe} onClose={() => setComprobanteDe(null)} />}
      {chatDe && <ChatDeliveryModal pedido={chatDe} onClose={() => setChatDe(null)} />}

      {confirmarToma && (
        <ConfirmDialog
          title={`Aceptar ${esRetiroAlmacen(confirmarToma) ? confirmarToma.codigo : ocDe(confirmarToma)}`}
          message={`¿Confirmas tomar este viaje desde ${esRetiroAlmacen(confirmarToma) ? ALMACEN_RETIRO : (confirmarToma.proveedor_nombre ?? 'Proveedor')} hacia Almacén ${nombreAlmacenVisible(confirmarToma.almacen_entrega ?? confirmarToma.almacen_destino)}?`}
          confirmText="Sí, aceptar viaje"
          success
          onCancel={() => setConfirmarToma(null)}
          onConfirm={() => {
            const p = confirmarToma;
            setConfirmarToma(null);
            void tomar(p);
          }}
        />
      )}

      {cambiarVehiculoDe && (
        <CambiarVehiculoModal
          pedido={cambiarVehiculoDe}
          canal={canal}
          canWrite={canWrite}
          onClose={() => setCambiarVehiculoDe(null)}
          onCambio={() => void reload()}
        />
      )}

      {incidenciaDe && (
        <ModalIncidencia
          pedido={incidenciaDe}
          onClose={() => setIncidenciaDe(null)}
          onEnviado={() => { setIncidenciaDe(null); void reload(); }}
        />
      )}

      {kmDe && vehiculoKmActual && (
        <Modal title="⛽ Kilometraje y Combustible" compact onClose={() => setKmDe(null)}>
          <RegistrosVehiculo vehiculo={vehiculoKmActual} pedidoId={kmDe.pedido_id} onClose={() => setKmDe(null)} />
        </Modal>
      )}
      {kmDe && !vehiculoKmActual && (
        <Modal title="⛽ Kilometraje y Combustible" compact onClose={() => setKmDe(null)}>
          <div style={{ display: 'grid', gap: '.75rem', color: '#f8fafc' }}>
            <p style={{ margin: 0, fontSize: '.9rem' }}>
              Asigna un vehículo a este pedido o registra un vehículo activo en el catálogo para poder anotar kilometraje y combustible.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setKmDe(null)}>Entendido</button>
          </div>
        </Modal>
      )}

      {planificando && (
        <PlanificarRecorrido
          disponibles={pedidosDisponibles.map((f) => f.p)}
          propios={propios}
          yo={yo}
          provs={provs}
          lugares={lugares}
          onClose={() => setPlanificando(false)}
          onHecho={() => { setPlanificando(false); void reload(); }}
          onUbicar={gps.actualizar}
        />
      )}
    </div>
  );
}

export function CargaPesadaMovilView() {
  return <DeliveryMovilView canal="carga_pesada" />;
}

/* ── Formulario de Cancelación en Cabina ── */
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
    if (tieneEvidenciaDelivery(p)) { toast('Este pedido tiene evidencias registradas y no se puede cancelar.', 'error'); return; }
    if (!motivo) { toast('Elige el motivo.', 'error'); return; }
    if (esOtro && !detalle.trim()) { toast('Escribe cuál es el motivo.', 'error'); return; }
    setGuardando(true);
    try {
      await cancelarPedido(p.pedido_id, motivo, detalle.trim() || null);
      toast(`Liberaste ${esRetiroAlmacen(p) ? `el retiro ${p.codigo}` : `la orden ${ocDe(p)}`}. Queda disponible para otro compañero.`, 'success');
      onHecho(esRetiroAlmacen(p) ? 'Retiro liberado' : 'Pedido liberado', mensajeCancelado(p, quien, motivo, detalle.trim() || null));
    } catch (err) {
      toast(errMsg(err, 'No se pudo cancelar el pedido'), 'error');
    } finally { setGuardando(false); }
  }

  return (
    <form className="dlv-cockpit" onSubmit={(e) => void guardar(e)}>
      <div className="dlv-cockpit-bar" style={{ background: 'rgba(239, 68, 68, 0.14)', borderColor: '#ef4444' }}>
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
              background: motivo === m ? 'var(--surface-3, #372d25)' : 'var(--surface-2, #2c231d)',
              border: motivo === m ? '1.5px solid var(--primary, #cc3f00)' : '1px solid var(--border, #3a2e26)',
              color: motivo === m ? 'var(--text, #f0e8e2)' : 'var(--text-muted, #9a9a9a)',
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
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={guardando}>← Volver</button>
        <button type="submit" className="btn btn-peligro" disabled={guardando || !motivo}>
          {guardando ? 'Guardando…' : 'Confirmar'}
        </button>
      </div>
    </form>
  );
}

/* ── Formulario de Entrega en Almacén ── */
function FormEntregar({
  p, quien, almacenes, subiendoFoto, onSubirFotoRapida, onAbrirFotos, onCancel, onHecho,
}: {
  p: PedidoDelivery;
  quien: string;
  almacenes: AlmacenEntrega[];
  subiendoFoto: boolean;
  onSubirFotoRapida: (tipo: TipoFotoDelivery, f: File) => void;
  onAbrirFotos: () => void;
  onCancel: () => void;
  onHecho: (titulo: string, texto: string) => void;
}) {
  const [almacen, setAlmacen] = useState(p.almacen_entrega || p.almacen_destino || ALMACEN_RETIRO);
  const [recibidoPor, setRecibidoPor] = useState('');
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!p.pedido_id) return;
    if (!tieneEvidenciaDelivery(p)) {
      toast('📸 Sube al menos 1 foto (recibo, factura o entrega) antes de confirmar la entrega.', 'error');
      return;
    }
    const quienRecibe = recibidoPor.trim();
    if (!quienRecibe) {
      toast('Indica quién recibe el material en el almacén.', 'error');
      return;
    }
    const destinoFinal = almacen.trim() || ALMACEN_RETIRO;
    const notaCompleta = [`Recibido por: ${quienRecibe}`, nota.trim()].filter(Boolean).join(' · ');
    setGuardando(true);
    try {
      await marcarEntregado(p.pedido_id, destinoFinal, notaCompleta || null);
      toast('¡Entrega registrada correctamente!', 'success');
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
                : '📸 Foto de entrega en almacén (Obligatoria)'}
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
        <select className="input surt-input" value={almacen} onChange={(e) => setAlmacen(e.target.value)}>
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
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={guardando}>← Volver</button>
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
              background: motivo === m ? 'var(--surface-3, #372d25)' : 'var(--surface-2, #2c231d)',
              border: motivo === m ? '1.5px solid var(--primary, #cc3f00)' : '1px solid var(--border, #3a2e26)',
              color: motivo === m ? 'var(--text, #f0e8e2)' : 'var(--text-muted, #9a9a9a)',
              padding: '10px 14px',
            }}
            onClick={() => setMotivo(m)}
          >
            <span>{motivo === m ? '●' : '○'}</span> {m}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={guardando}>← Volver</button>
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', color: '#f8fafc' }}>
        {pedido ? (
          <>
            <p style={{ margin: 0, fontSize: '.88rem', color: '#94a3b8' }}>
              Contactos autorizados para coordinar la entrega en curso:
            </p>
            {(pedido.analista_nombre || pedido.analista_email) && (
              <div style={{ fontSize: '.8rem', color: '#cbd5e1' }}>
                Responsable: <Quien nombre={pedido.analista_nombre} correo={pedido.analista_email} />
              </div>
            )}
            {telAnalista && (
              <a
                href={telAnalista}
                className="dlv-btn-nav-gmaps"
                style={{ textDecoration: 'none', background: 'var(--primary, #cc3f00)', borderColor: 'var(--primary-2, #ff4f00)', color: '#fff' }}
              >
                📞 Llamar al Analista ({pedido.analista_nombre || 'Compras'} · {pedido.analista_telefono})
              </a>
            )}
            {telSolicitante && (
              <a
                href={telSolicitante}
                className="dlv-btn-nav-gmaps"
                style={{ textDecoration: 'none', background: 'var(--surface-2, #2c231d)', borderColor: 'var(--border-strong, #574538)', color: 'var(--text, #f0e8e2)' }}
              >
                📞 Llamar al Solicitante ({pedido.solicitante_nombre || 'Mina'} · {pedido.solicitante_telefono})
              </a>
            )}
            {!telAnalista && !telSolicitante && (
              <p style={{ color: '#fca5a5' }}>No hay teléfonos registrados para esta orden.</p>
            )}
          </>
        ) : (
          <p style={{ margin: 0, fontSize: '.88rem', color: '#94a3b8' }}>
            Acepta un pedido para comunicarte con su analista responsable.
          </p>
        )}
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cerrar</button>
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

/* ── Modal Reportar Incidencia ── */
const INCIDENCIAS_RAPIDAS = [
  'Tráfico / retraso en vía',
  'Proveedor cerrado o sin respuesta',
  'Esperando despacho en proveedor',
  'Vehículo con falla mecánica',
  'Cambio de punto de entrega',
];

function ModalIncidencia({ pedido, onClose, onEnviado }: {
  pedido: PedidoDelivery;
  onClose: () => void;
  onEnviado: () => void;
}) {
  const [motivo, setMotivo] = useState(INCIDENCIAS_RAPIDAS[0]);
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const texto = [motivo, nota.trim()].filter(Boolean).join(' · ');
    if (!texto) return;
    setEnviando(true);
    try {
      await registrarEventoChatDelivery(pedido.orden_id, 'incidencia', `Incidencia: ${texto}`, {
        pedido_id: pedido.pedido_id,
        motivo,
        nota: nota.trim() || null,
      });
      toast('Incidencia registrada en el chat del pedido.', 'success');
      onEnviado();
    } catch (err) {
      toast(errMsg(err, 'No se pudo registrar la incidencia.'), 'error');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal title={`⚠️ Incidencia · ${esRetiroAlmacen(pedido) ? pedido.codigo : ocDe(pedido)}`} compact onClose={onClose}>
      <form onSubmit={(e) => void enviar(e)} style={{ display: 'grid', gap: '.75rem', color: '#f8fafc' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.35rem' }}>
          {INCIDENCIAS_RAPIDAS.map((m) => (
            <button
              key={m}
              type="button"
              className={`dlv-tab-btn ${motivo === m ? 'activo' : ''}`}
              style={{ fontSize: '.76rem', padding: '.3rem .6rem' }}
              onClick={() => setMotivo(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <textarea
          className="input"
          rows={3}
          placeholder="Detalle opcional para Compras y el controlador…"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
        <div style={{ display: 'flex', gap: '.5rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Registrar en chat'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
