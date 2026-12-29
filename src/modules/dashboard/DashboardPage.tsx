import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Banknote,
  Boxes,
  Calculator,
  ChevronDown,
  FileText,
  Presentation,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { QueHacer, type GrupoDeAcciones } from '@/components/QueHacer';
import { Visor } from '@/components/Visor';
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado';
import { moduloDeRuta } from '@/config/navigation';
import { useTablero } from '@/lib/api/compras';
import { useEmpresa } from '@/lib/api/empresa';
import { useTasaVigente } from '@/lib/api/tasas';
import { useResumenPanel, type ResumenPanel } from '@/lib/api/tesoreria';
import { useMisPermisos } from '@/lib/api/usuarios';
import { useResumenDespachosDetalle } from '@/lib/api/ventas';
import { bolivares, dolares, dolaresRedondos, enteros, hace, tasa } from '@/lib/formato';
import { armarInformeDespachos } from '@/lib/ficha/informeDespachosPdf';
import { armarInformeEjecutivoDespachos } from '@/lib/ficha/informeEjecutivoDespachosPdf';
import type { ArchivoArmado } from '@/lib/ficha/armado';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';
import { toast } from '@/shared/ui/Toast';
import {
  cargarLayoutUsuario,
  guardarLayoutUsuario,
  makePreset,
  nivelEfectivo,
  packGrid2D,
  sanitizeSize,
  widgetPermitido,
} from './bentoEngine';
import {
  TIER_RANK,
  VALID_HEIGHTS,
  VALID_WIDTHS,
  type DashboardDensity,
  type DashboardLayout,
  type DashboardWidgetDef,
  type LayoutPresetId,
  type PermTier,
  type TileAlign,
  type TileHeight,
  type TileWidth,
} from './dashboard.types';
import {
  ALL_DASHBOARD_MODULE_KEYS,
  DASHBOARD_WIDGETS,
  MODULOS_QUICK_META,
} from './dashboard.widgets';
import './dashboard.css';

interface AvisoItem {
  id: string;
  tono: 'danger' | 'warning' | 'info';
  titulo: string;
  detalle?: string;
  ruta: string;
  modulo: string;
  ctaEscritura: string;
  ctaLectura: string;
}

interface TanqueRow {
  almacen_id: number;
  almacen: string;
  articulo_id: number;
  articulo: string;
  unidad: string;
  existencia: string;
  stock_minimo: string;
}

const QUE_HACER: GrupoDeAcciones[] = [
  {
    titulo: 'Poner el sistema en marcha',
    detalle: 'Se carga una sola vez.',
    acciones: [
      {
        paso: 1,
        titulo: 'Cargar el catálogo de artículos',
        detalle: 'Desde una planilla de Excel.',
        icono: Boxes,
        a: '/app/inventario/articulos/carga',
        exige: 'ESCRITURA',
      },
      {
        paso: 2,
        titulo: 'Cargar el personal',
        detalle: 'Desde una planilla de Excel: fichas, cargos y sueldos.',
        icono: Users,
        a: '/app/nomina/personal/carga',
        exige: 'ESCRITURA',
      },
      {
        paso: 3,
        titulo: 'Poner la tasa del día',
        detalle: 'Sin tasa registrada no se valoran los documentos.',
        icono: Banknote,
        a: '/app/tasas',
        exige: 'ESCRITURA',
      },
    ],
  },
  {
    titulo: 'Lo del día',
    acciones: [
      {
        titulo: 'Pedir algo que hace falta',
        detalle: 'Un repuesto, combustible, un servicio.',
        icono: ShoppingCart,
        a: '/app/pedidos',
        exige: 'ESCRITURA',
      },
      {
        titulo: 'Ver cómo está el almacén',
        detalle: 'Cuánto hay de cada cosa, dónde está, y qué se está acabando.',
        icono: Boxes,
        a: '/app/inventario',
      },
      {
        titulo: 'Procesar la quincena',
        detalle: 'Novedades, cálculo y recibos, en ese orden.',
        icono: Calculator,
        a: '/app/nomina/asistencia',
        exige: 'ESCRITURA',
      },
    ],
  },
];

function avisosDe(r: ResumenPanel | undefined): AvisoItem[] {
  if (!r) return [];
  const avisos: AvisoItem[] = [];

  if (!r.tasa_de_hoy) {
    avisos.push({
      id: 'tasa-hoy',
      tono: 'danger',
      titulo: 'La tasa de hoy no está cargada',
      detalle: 'Los documentos de hoy se valoran con la última tasa registrada.',
      ruta: '/app/tasas',
      modulo: 'TASAS',
      ctaEscritura: 'Registrar',
      ctaLectura: 'Ver',
    });
  }

  if (r.compras_atrasadas > 0) {
    avisos.push({
      id: 'compras-atrasadas',
      tono: 'danger',
      titulo: `${r.compras_atrasadas} compra${r.compras_atrasadas === 1 ? '' : 's'} pagada${r.compras_atrasadas === 1 ? '' : 's'} sin recibir`,
      detalle: 'Figuran como pagadas y no constan recibidas del todo desde hace más de una semana.',
      ruta: '/app/pedidos',
      modulo: 'COMPRAS',
      ctaEscritura: 'Atender',
      ctaLectura: 'Ver',
    });
  }

  if (r.pago_mas_viejo_dias > 3) {
    avisos.push({
      id: 'pago-viejo',
      tono: 'warning',
      titulo: `Un pago lleva ${r.pago_mas_viejo_dias} días autorizado sin salir`,
      ruta: '/app/tesoreria/pagos',
      modulo: 'COMPRAS',
      ctaEscritura: 'Pagar',
      ctaLectura: 'Ver',
    });
  }

  if (r.compras_por_aprobar > 0) {
    avisos.push({
      id: 'compras-aprobar',
      tono: 'warning',
      titulo: `${r.compras_por_aprobar} compra${r.compras_por_aprobar === 1 ? '' : 's'} esperando al gerente`,
      ruta: '/app/pedidos',
      modulo: 'COMPRAS',
      ctaEscritura: 'Revisar',
      ctaLectura: 'Ver',
    });
  }

  if (r.articulos_bajo_minimo > 0) {
    avisos.push({
      id: 'inv-minimo',
      tono: 'warning',
      titulo: `${r.articulos_bajo_minimo} artículo${r.articulos_bajo_minimo === 1 ? '' : 's'} bajo el mínimo`,
      ruta: '/app/inventario',
      modulo: 'INVENTARIO',
      ctaEscritura: 'Reponer',
      ctaLectura: 'Ver',
    });
  }

  if (Number(r.salidas_por_aprobar) > 0) {
    avisos.push({
      id: 'salidas-aprobar',
      tono: 'warning',
      titulo: `${r.salidas_por_aprobar} salida${r.salidas_por_aprobar === 1 ? '' : 's'} esperando aprobación`,
      ruta: '/app/salidas/solicitudes',
      modulo: 'SALIDAS',
      ctaEscritura: 'Aprobar',
      ctaLectura: 'Ver',
    });
  }

  if (Number(r.despachos_por_aprobar) > 0) {
    avisos.push({
      id: 'despachos-aprobar',
      tono: 'warning',
      titulo: `${r.despachos_por_aprobar} despacho${r.despachos_por_aprobar === 1 ? '' : 's'} pedido${r.despachos_por_aprobar === 1 ? '' : 's'} sin aprobar`,
      detalle: 'Se aprueban desde la nota de despacho.',
      ruta: '/app/facturacion/notas-entrega',
      modulo: 'FACTURACION',
      ctaEscritura: 'Revisar',
      ctaLectura: 'Ver',
    });
  }

  if (Number(r.notas_sin_facturar) > 0) {
    avisos.push({
      id: 'notas-sin-facturar',
      tono: 'warning',
      titulo: `${r.notas_sin_facturar} nota${r.notas_sin_facturar === 1 ? '' : 's'} de entrega sin facturar`,
      ruta: '/app/facturacion/notas-entrega',
      modulo: 'FACTURACION',
      ctaEscritura: 'Facturar',
      ctaLectura: 'Ver',
    });
  }

  if (Number(r.maquinas_fuera) > 0) {
    avisos.push({
      id: 'maquinas-fuera',
      tono: 'warning',
      titulo: `${r.maquinas_fuera} máquina${r.maquinas_fuera === 1 ? '' : 's'} fuera de servicio`,
      detalle: 'No incluye las que están en el taller.',
      ruta: '/app/maquinaria',
      modulo: 'MAQUINARIA',
      ctaEscritura: 'Seguimiento',
      ctaLectura: 'Ver',
    });
  }

  const peso = { danger: 0, warning: 1, info: 2 };
  return avisos.sort((a, b) => peso[a.tono] - peso[b.tono]);
}

function colorDeTono(tono: AvisoItem['tono']): string {
  if (tono === 'danger') return 'var(--danger)';
  if (tono === 'warning') return 'var(--warning)';
  return 'var(--info)';
}

function formatTasaCorta(valor: string | null | undefined): string {
  if (!valor) return '—';
  const n = Number(valor);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return `Bs ${tasa(n)}`;
}

const BUTTON_WIDTHS: readonly TileWidth[] = [3, 4, 6, 8, 12];

export function DashboardPage() {
  const navigate = useNavigate();
  const { session, nombre: yo, iniciales } = useSesion();
  const userId = session?.user?.id ?? session?.user?.email ?? 'anon';
  const { puede } = useMisPermisos();
  const { data: empresa } = useEmpresa();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const bentoRef = useRef<HTMLDivElement | null>(null);
  const flipRectsRef = useRef<Map<string, DOMRect> | null>(null);

  const [containerWidth, setContainerWidth] = useState(1400);
  const [editMode, setEditMode] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [opsTab, setOpsTab] = useState<string>('');
  const [mobTab, setMobTab] = useState<'resumen' | 'accesos'>('resumen');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [saveLabel, setSaveLabel] = useState<'saved' | 'saving'>('saved');

  // Informes de despachos (PDF formal y presentación)
  const [tipoInforme, setTipoInforme] = useState<'formal' | 'presentacion' | null>(null);
  const detalleDespachos = useResumenDespachosDetalle(tipoInforme !== null);
  const [informe, setInforme] = useState<ArchivoArmado | null>(null);

  // Datos principales de La Cantera
  const { data: r, isPending, error } = useResumenPanel();
  const { data: tarjetas } = useTablero();
  const usdBcv = useTasaVigente('USD', 'BCV');
  const eurBcv = useTasaVigente('EUR', 'BCV');
  const usdtPar = useTasaVigente('USDT', 'PARALELO');

  const veCombustible = puede('COMBUSTIBLE');
  const veRetenciones = puede('RETENCIONES');
  const veDelivery = puede('DELIVERY');

  const { data: tanquesDisp = [] } = useQuery({
    queryKey: ['dashboard', 'combustible-tanques'],
    enabled: veCombustible,
    staleTime: 2 * 60_000,
    queryFn: async () => {
      try {
        const { data, error: err } = await supabase
          .from('v_existencias')
          .select('almacen_id, almacen, articulo_id, articulo, unidad, existencia, stock_minimo')
          .eq('categoria', 'COMBUSTIBLE')
          .eq('almacen_tipo', 'COMBUSTIBLE')
          .order('almacen');
        if (err || !data) return [] as TanqueRow[];
        return data as TanqueRow[];
      } catch {
        return [] as TanqueRow[];
      }
    },
  });

  const { data: retCount } = useQuery({
    queryKey: ['dashboard', 'retenciones-resumen'],
    enabled: veRetenciones,
    staleTime: 2 * 60_000,
    queryFn: async () => {
      try {
        const hoy = new Date();
        const mesInicio = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-01`;
        const [totalQ, mesQ] = await Promise.all([
          supabase.from('retenciones').select('id', { count: 'exact', head: true }),
          supabase.from('retenciones').select('id', { count: 'exact', head: true }).gte('created_at', mesInicio),
        ]);
        return {
          total: totalQ.error ? 0 : (totalQ.count ?? 0),
          mes: mesQ.error ? 0 : (mesQ.count ?? 0),
        };
      } catch {
        return { total: 0, mes: 0 };
      }
    },
  });

  const { data: delCount } = useQuery({
    queryKey: ['dashboard', 'delivery-resumen'],
    enabled: veDelivery,
    staleTime: 2 * 60_000,
    queryFn: async () => {
      try {
        const { count, error: err } = await supabase
          .from('delivery_pedidos')
          .select('id', { count: 'exact', head: true })
          .not('estado', 'in', '(entregado,cancelado)');
        if (err) return 0;
        return count ?? 0;
      } catch {
        return 0;
      }
    },
  });

  useEffect(() => {
    if (!tipoInforme || !detalleDespachos.data || !r) return;
    const resumen = {
      movimientos: r.despachos_movimientos ?? 0,
      traslados: r.despachos_traslados ?? 0,
      notasVigentes: r.despachos_notas_vigentes ?? 0,
      totalUsd: r.despachos_total_usd ?? 0,
      totalBs: r.despachos_total_bs ?? 0,
    };
    const datosComunes = {
      resumen,
      detalle: detalleDespachos.data,
      empresa: { razonSocial: empresa?.razon_social ?? '', rif: empresa?.rif ?? '' },
      emitidoPor: yo ?? '',
      momento: new Date(),
    };
    const armar =
      tipoInforme === 'formal'
        ? armarInformeDespachos(datosComunes)
        : armarInformeEjecutivoDespachos(datosComunes);
    void armar.then((archivo) => {
      setInforme(archivo);
      setTipoInforme(null);
    });
  }, [tipoInforme, detalleDespachos.data, r, empresa, yo]);

  // Widgets y accesos estrictamente filtrados por permisos reales de La Cantera
  const allowedWidgets = useMemo(() => {
    return DASHBOARD_WIDGETS.filter((w) => {
      if (!widgetPermitido(w, puede, ALL_DASHBOARD_MODULE_KEYS)) return false;
      // Ocultar los 3 indicadores de v_panel_resumen que vengan en null (sin permiso efectivo en BD)
      if (r) {
        if (w.id === 'kpi.explotacion' && r.acarreos_7d === null) return false;
        if (w.id === 'kpi.maquinaria' && r.maquinas_activas === null) return false;
        if (w.id === 'kpi.nomina' && r.nomina_empleados === null) return false;
        if (w.id === 'kpi.despachos' && r.despachos_movimientos === null) return false;
      }
      return true;
    });
  }, [puede, r]);

  const allowedIds = useMemo(() => new Set(allowedWidgets.map((w) => w.id)), [allowedWidgets]);
  const allowedModsMeta = useMemo(
    () => MODULOS_QUICK_META.filter((m) => puede(m.key, 'LECTURA')),
    [puede],
  );

  const defaultLayout = useMemo(
    () => makePreset('bento', DASHBOARD_WIDGETS, allowedIds, 'comfy'),
    [allowedIds],
  );

  const [layout, setLayout] = useState<DashboardLayout>(() =>
    cargarLayoutUsuario(userId, DASHBOARD_WIDGETS, defaultLayout),
  );

  useEffect(() => {
    setLayout(cargarLayoutUsuario(userId, DASHBOARD_WIDGETS, defaultLayout));
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLayout((prev) => {
      if (prev.presetId === 'custom' || prev.presetId === 'accesos') return prev;
      return {
        ...makePreset(prev.presetId, DASHBOARD_WIDGETS, allowedIds, prev.density, prev.mobile),
        ...(prev.combustibleTanquesIds ? { combustibleTanquesIds: prev.combustibleTanquesIds } : {}),
      };
    });
  }, [allowedIds]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 0) setContainerWidth(Math.round(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const runWithFlip = useCallback((updater: (prev: DashboardLayout) => DashboardLayout) => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && bentoRef.current) {
      const map = new Map<string, DOMRect>();
      bentoRef.current.querySelectorAll<HTMLElement>('.dash-tile[data-tile-id]').forEach((el) => {
        const id = el.dataset.tileId;
        if (id) map.set(id, el.getBoundingClientRect());
      });
      flipRectsRef.current = map;
    }
    setSaveLabel('saving');
    setLayout((prev) => {
      const next = updater(prev);
      guardarLayoutUsuario(userId, next);
      return next;
    });
    window.setTimeout(() => setSaveLabel('saved'), 450);
  }, [userId]);

  useLayoutEffect(() => {
    const firstRects = flipRectsRef.current;
    flipRectsRef.current = null;
    if (!firstRects || !bentoRef.current) return;

    const nodes = bentoRef.current.querySelectorAll<HTMLElement>('.dash-tile[data-tile-id]');
    nodes.forEach((el) => {
      const id = el.dataset.tileId;
      if (!id) return;
      const first = firstRects.get(id);
      if (!first) return;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const sx = last.width > 0 ? first.width / last.width : 1;
      const sy = last.height > 0 ? first.height / last.height : 1;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;

      el.style.transformOrigin = 'top left';
      el.style.transition = 'none';
      el.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
      void el.offsetWidth;
      el.style.transition = 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = '';
      window.setTimeout(() => {
        el.style.transition = '';
        el.style.transformOrigin = '';
      }, 370);
    });
  }, [layout]);

  const visibles = useMemo(() => {
    const byId = new Map(DASHBOARD_WIDGETS.map((w) => [w.id, w]));
    return layout.orden
      .map((id) => byId.get(id))
      .filter((w): w is DashboardWidgetDef => Boolean(w && allowedIds.has(w.id) && !layout.ocultos.includes(w.id)));
  }, [layout.orden, layout.ocultos, allowedIds]);

  const principalWidget = useMemo(() => {
    return (
      visibles.find((w) => w.id === layout.principalId && w.canPrincipal) ??
      visibles.find((w) => w.canPrincipal) ??
      null
    );
  }, [visibles, layout.principalId]);

  const heroWidget = layout.mobile.showHero ? principalWidget : null;

  const bentoVisibles = useMemo(
    () => (heroWidget && visibles.length > 0 ? visibles.filter((w) => w.id !== heroWidget.id) : visibles),
    [visibles, heroWidget],
  );

  const { placed, gaps } = useMemo(
    () => packGrid2D(bentoVisibles, layout.sizes, containerWidth),
    [bentoVisibles, layout.sizes, containerWidth],
  );

  // Compras esperando aprobación del gerente (ordenadas de la más antigua a la más reciente)
  const porAprobar = useMemo(
    () =>
      (tarjetas ?? [])
        .filter((t) => t.columna === 'GERENTE')
        .sort((a, b) => a.creada_en.localeCompare(b.creada_en)),
    [tarjetas],
  );

  const masVieja = useMemo(() => {
    const primera = porAprobar[0]?.creada_en;
    if (!primera) return null;
    return Math.floor((Date.now() - new Date(primera).getTime()) / 86_400_000);
  }, [porAprobar]);

  // Avisos filtrados estrictamente por el módulo de destino
  const avisos = useMemo(
    () => avisosDe(r).filter((a) => puede(moduloDeRuta(a.ruta))),
    [r, puede],
  );

  // Tanques seleccionados para la tarjeta de combustible
  const activeTanqueIds = useMemo(() => {
    const validos = new Set(tanquesDisp.map((t) => `${t.almacen_id}:${t.articulo_id}`));
    const saved = layout.combustibleTanquesIds?.filter((id) => validos.has(id)) ?? [];
    if (saved.length > 0) return saved;
    return tanquesDisp.slice(0, 3).map((t) => `${t.almacen_id}:${t.articulo_id}`);
  }, [tanquesDisp, layout.combustibleTanquesIds]);

  const combustibleSel = useMemo(() => {
    const set = new Set(activeTanqueIds);
    const lista = tanquesDisp.filter((t) => set.has(`${t.almacen_id}:${t.articulo_id}`));
    const elegidos = lista.length > 0 ? lista : tanquesDisp;
    const totalLitros = elegidos.reduce((s, t) => s + Number(t.existencia || 0), 0);
    const bajos = elegidos.filter((t) => Number(t.stock_minimo || 0) > 0 && Number(t.existencia || 0) < Number(t.stock_minimo || 0)).length;
    return { lista: elegidos, totalLitros, bajos, count: elegidos.length };
  }, [tanquesDisp, activeTanqueIds]);

  const toggleTanqueComb = (id: string) => {
    runWithFlip((prev) => {
      const exists = activeTanqueIds.includes(id);
      if (exists && activeTanqueIds.length <= 1) return prev;
      const next = exists ? activeTanqueIds.filter((x) => x !== id) : [...activeTanqueIds, id];
      return { ...prev, combustibleTanquesIds: next };
    });
  };

  // Spread USDT vs USD BCV
  const spreadBcv = useMemo(() => {
    const bcv = Number(usdBcv.data?.tasa ?? 0);
    const usdt = Number(usdtPar.data?.tasa ?? 0);
    if (!Number.isFinite(bcv) || !Number.isFinite(usdt) || bcv <= 0 || usdt <= 0) return null;
    return ((usdt / bcv) - 1) * 100;
  }, [usdBcv.data?.tasa, usdtPar.data?.tasa]);

  // Acciones de personalización
  const applyPreset = (kind: Exclude<LayoutPresetId, 'custom'>) => {
    runWithFlip((prev) => ({
      ...makePreset(kind, DASHBOARD_WIDGETS, allowedIds, prev.density, prev.mobile),
      ...(prev.combustibleTanquesIds ? { combustibleTanquesIds: prev.combustibleTanquesIds } : {}),
    }));
    const names: Record<Exclude<LayoutPresetId, 'custom'>, string> = {
      bento: 'Panel ideal',
      tres: '3 por fila',
      dos: '2 por fila',
      procesos: 'Enfoque procesos',
      accesos: 'Accesos rápidos',
    };
    toast(`Vista "${names[kind]}" ajustada a tus permisos`, 'info');
  };

  const setDensity = (density: DashboardDensity) => {
    runWithFlip((prev) => ({ ...prev, density }));
  };

  const updateMobilePrefs = (patch: Partial<DashboardLayout['mobile']>) => {
    runWithFlip((prev) => ({ ...prev, mobile: { ...prev.mobile, ...patch } }));
  };

  const setTileSize = (id: string, w: TileWidth | null, h: TileHeight | null) => {
    runWithFlip((prev) => {
      const cur = sanitizeSize(prev.sizes[id], { w: 4, h: 1, align: 'left' });
      return { ...prev, presetId: 'custom', sizes: { ...prev.sizes, [id]: { w: w ?? cur.w, h: h ?? cur.h, align: cur.align } } };
    });
  };

  const setTileAlign = (id: string, align: TileAlign) => {
    runWithFlip((prev) => {
      const cur = sanitizeSize(prev.sizes[id], { w: 6, h: 1, align: 'left' });
      return { ...prev, presetId: 'custom', sizes: { ...prev.sizes, [id]: { ...cur, align } } };
    });
  };

  const moveTile = (id: string, dir: -1 | 1) => {
    const idx = bentoVisibles.findIndex((w) => w.id === id);
    const swap = bentoVisibles[idx + dir];
    if (!swap) return;
    runWithFlip((prev) => {
      const arr = [...prev.orden];
      const a = arr.indexOf(id);
      const b = arr.indexOf(swap.id);
      if (a < 0 || b < 0) return prev;
      [arr[a], arr[b]] = [arr[b], arr[a]];
      return { ...prev, presetId: 'custom', orden: arr };
    });
  };

  const setPrincipal = (id: string) => {
    runWithFlip((prev) => {
      const cur = sanitizeSize(prev.sizes[id], { w: 6, h: 1, align: 'left' });
      const orden = [id, ...prev.orden.filter((x) => x !== id)];
      return {
        ...prev,
        presetId: 'custom',
        principalId: id,
        orden,
        sizes: { ...prev.sizes, [id]: { ...cur, w: cur.w < 6 ? 6 : cur.w, align: 'left' } },
      };
    });
  };

  const hideTile = (id: string) => {
    runWithFlip((prev) => ({
      ...prev,
      presetId: 'custom',
      ocultos: prev.ocultos.includes(id) ? prev.ocultos : [...prev.ocultos, id],
    }));
  };

  const toggleTileVis = (id: string) => {
    runWithFlip((prev) => ({
      ...prev,
      presetId: 'custom',
      ocultos: prev.ocultos.includes(id) ? prev.ocultos.filter((x) => x !== id) : [...prev.ocultos, id],
    }));
  };

  const dropOnTile = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const moving = draggedId;
    setDraggedId(null);
    runWithFlip((prev) => {
      const arr = [...prev.orden];
      const from = arr.indexOf(moving);
      const to = arr.indexOf(targetId);
      if (from < 0 || to < 0) return prev;
      const [item] = arr.splice(from, 1);
      arr.splice(to, 0, item);
      return { ...prev, presetId: 'custom', orden: arr };
    });
  };

  const dropInGap = (refId: string | null, side: 'left' | 'right') => {
    if (!draggedId) return;
    const moving = draggedId;
    setDraggedId(null);
    runWithFlip((prev) => {
      const arr = prev.orden.filter((x) => x !== moving);
      if (!refId) return { ...prev, presetId: 'custom', orden: [...arr, moving] };
      const idx = arr.indexOf(refId);
      if (idx < 0) return { ...prev, presetId: 'custom', orden: [...arr, moving] };
      arr.splice(side === 'left' ? idx : idx + 1, 0, moving);
      return { ...prev, presetId: 'custom', orden: arr };
    });
  };

  const expandHorizontal = (tileId: string, span: number) => {
    runWithFlip((prev) => {
      const cur = sanitizeSize(prev.sizes[tileId], { w: 6, h: 1, align: 'left' });
      const sum = cur.w + span;
      if (!BUTTON_WIDTHS.includes(sum as TileWidth)) return prev;
      return { ...prev, presetId: 'custom', sizes: { ...prev.sizes, [tileId]: { ...cur, w: sum as TileWidth, align: 'left' } } };
    });
  };

  const growVertical = (tileId: string) => {
    runWithFlip((prev) => {
      const cur = sanitizeSize(prev.sizes[tileId], { w: 4, h: 1, align: 'left' });
      const nextH = Math.min(3, cur.h + 1) as TileHeight;
      return { ...prev, presetId: 'custom', sizes: { ...prev.sizes, [tileId]: { ...cur, h: nextH } } };
    });
  };

  const nivelWidget = (w: DashboardWidgetDef): PermTier => {
    if (w.modulo === 'ANY_TASK' || w.modulo === 'ANY_OPS') return 'lectura';
    if (w.modulo === 'DESPACHOS_OR_FACTURACION') {
      if (puede('SALIDAS', 'TOTAL') || puede('FACTURACION', 'TOTAL')) return 'full';
      if (puede('SALIDAS', 'ESCRITURA') || puede('FACTURACION', 'ESCRITURA')) return 'escritura';
      return 'lectura';
    }
    return nivelEfectivo(puede, w.modulo);
  };

  const hoyTexto = new Date().toLocaleDateString('es-VE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const userName = (yo || 'Usuario').split(' ')[0] || 'Hola';
  const nombreEmpresa = empresa?.razon_social || 'La Cantera';

  const despachosButtons = (compact = false) => (
    <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap' }}>
      <button
        type="button"
        className={`btn ${compact ? 'btn-xs' : 'btn-sm'} btn-ghost`}
        disabled={tipoInforme !== null}
        onClick={() => setTipoInforme('formal')}
      >
        <FileText size={14} />
        {tipoInforme === 'formal' ? 'Generando…' : 'Generar informe'}
      </button>
      <button
        type="button"
        className={`btn ${compact ? 'btn-xs' : 'btn-sm'} btn-ghost`}
        disabled={tipoInforme !== null}
        onClick={() => setTipoInforme('presentacion')}
      >
        <Presentation size={14} />
        {tipoInforme === 'presentacion' ? 'Generando…' : 'Presentación'}
      </button>
    </div>
  );

  // Franja Hero dedicada para el bloque Principal
  const renderHeroBand = (w: DashboardWidgetDef): ReactNode => {
    const lvl = nivelWidget(w);
    const canWrite = TIER_RANK[lvl] >= 2;
    const isFull = lvl === 'full';

    let kpiVal = '—';
    let badgeText = '';
    let badgeCls = 'badge';
    let subText = w.descripcion;
    let chips: Array<{ l: string; v: string }> = [];
    let primaryBtn: { label: string; ruta: string } = { label: `Abrir ${w.labelModulo} →`, ruta: w.ruta };
    let secondaryBtn: { label: string; ruta: string } | null = null;
    let rightTitle = 'Contexto operativo';
    let rightContent: ReactNode = null;

    if (!r) {
      rightContent = <div className="muted" style={{ fontSize: '.78rem' }}>Cargando datos…</div>;
    } else if (w.id === 'kpi.compras') {
      kpiVal = enteros(porAprobar.length);
      badgeText = porAprobar.length === 0
        ? 'Al día'
        : masVieja === null || masVieja === 0
          ? 'Por aprobar hoy'
          : `Más vieja: ${masVieja} día${masVieja === 1 ? '' : 's'}`;
      badgeCls = `badge ${porAprobar.length > 0 ? 'warning' : 'success'}`;
      subText = 'Compras esperando aprobación de la gerencia';
      chips = [
        { l: 'Pedido', v: enteros(r.compras_pedido) },
        { l: 'Cotizando', v: enteros(r.compras_cotizando) },
        { l: 'Por pagar', v: enteros(r.compras_aprobadas) },
        { l: 'En camino', v: enteros(r.compras_pagadas_sin_recibir) },
      ];
      primaryBtn = {
        label: isFull ? 'Revisar y aprobar →' : canWrite ? 'Ir a Pedidos / Compras →' : 'Consultar compras →',
        ruta: '/app/pedidos',
      };
      if (puede('TESORERIA')) {
        secondaryBtn = { label: 'Pagos por hacer', ruta: '/app/tesoreria/pagos' };
      }
      rightTitle = `Esperan aprobación (${porAprobar.length})`;
      rightContent = porAprobar.length === 0 ? (
        <div className="dash-empty-calm">
          <span className="dash-empty-check">✓</span>
          <div><strong>Sin Compras por Autorizar</strong><div className="muted" style={{ fontSize: '.74rem' }}>No hay órdenes esperando firma del gerente.</div></div>
        </div>
      ) : (
        <div className="dash-task-list">
          {porAprobar.slice(0, 4).map((t) => (
            <div
              key={t.solicitud_id}
              className="dash-task-item"
              style={{ gridTemplateColumns: 'minmax(0,1fr) auto', cursor: 'pointer' }}
              onClick={() => navigate(`/app/compras/${t.solicitud_id}`)}
            >
              <div style={{ minWidth: 0 }}>
                <div className="dash-task-title">
                  <span className="mono muted" style={{ fontSize: '.72rem', marginRight: '.35rem' }}>{t.numero}</span>
                  {t.titulo}
                </div>
                <div className="dash-task-sub">
                  {t.solicitante ?? 'Sin solicitante'} · {t.proveedor ?? 'sin proveedor'} · {hace(t.creada_en)}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem' }}>
                {t.prioridad === 'URGENTE' && <span className="badge danger">Urgente</span>}
                <span className="badge mono">{t.total_usd ? dolares(t.total_usd) : '—'}</span>
              </div>
            </div>
          ))}
        </div>
      );
    } else if (w.id === 'kpi.tesoreria') {
      kpiVal = dolaresRedondos(r.por_pagar_usd);
      badgeText = r.por_pagar_n === 0 ? 'Sin pendientes' : `${r.por_pagar_n} autorizado${r.por_pagar_n === 1 ? '' : 's'}`;
      badgeCls = `badge ${r.pago_mas_viejo_dias > 7 ? 'warning' : 'info'}`;
      subText = `Por pagar a proveedores · Pagado sin recibir: ${dolaresRedondos(r.pagado_sin_recibir_usd)}`;
      chips = [
        { l: 'En camino', v: `${r.compras_pagadas_sin_recibir} orden(es)` },
        { l: 'USD BCV', v: formatTasaCorta(usdBcv.data?.tasa) },
        { l: 'USDT', v: formatTasaCorta(usdtPar.data?.tasa) },
      ];
      primaryBtn = { label: 'Pagos por hacer →', ruta: '/app/tesoreria/pagos' };
      secondaryBtn = { label: 'Tasas de cambio', ruta: '/app/tasas' };
      rightTitle = 'Obligaciones y referencia cambiaria';
      rightContent = (
        <div className="dash-subgrid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div className="dash-subbox" style={{ cursor: 'pointer' }} onClick={() => navigate('/app/compras/recepciones')}>
            <div className="sl">Pagado sin recibir</div>
            <div className="sv" style={{ color: r.compras_atrasadas > 0 ? 'var(--warning)' : 'var(--success)' }}>
              {dolaresRedondos(r.pagado_sin_recibir_usd)}
            </div>
          </div>
          <div className="dash-subbox" style={{ cursor: 'pointer' }} onClick={() => navigate('/app/tasas')}>
            <div className="sl">USD · BCV {usdBcv.data?.esFinDeSemana ? `(valor ${usdBcv.data.diaValorNombre})` : ''}</div>
            <div className="sv" style={{ color: 'var(--primary)' }}>{formatTasaCorta(usdBcv.data?.tasa)}</div>
          </div>
          <div className="dash-subbox" style={{ cursor: 'pointer' }} onClick={() => navigate('/app/tasas')}>
            <div className="sl">EUR · BCV</div>
            <div className="sv">{formatTasaCorta(eurBcv.data?.tasa)}</div>
          </div>
          <div className="dash-subbox" style={{ cursor: 'pointer' }} onClick={() => navigate('/app/tasas')}>
            <div className="sl">USDT · Binance {spreadBcv != null ? `(${spreadBcv >= 0 ? '+' : ''}${spreadBcv.toFixed(1)}%)` : ''}</div>
            <div className="sv">{formatTasaCorta(usdtPar.data?.tasa)}</div>
          </div>
        </div>
      );
    } else if (w.id === 'kpi.inventario') {
      const hayAjeno = Number(r.inventario_ajeno_usd) > 0;
      kpiVal = dolaresRedondos(r.inventario_total_usd);
      badgeText = r.articulos_bajo_minimo > 0 ? `${r.articulos_bajo_minimo} bajo mínimo` : 'Stock OK';
      badgeCls = `badge ${r.articulos_bajo_minimo > 0 ? 'warning' : 'success'}`;
      subText = hayAjeno
        ? `${dolaresRedondos(r.inventario_usd)} de La Cantera · ${dolaresRedondos(r.inventario_ajeno_usd)} de terceros`
        : 'Valorización total del almacén';
      chips = [
        { l: 'La Cantera', v: dolaresRedondos(r.inventario_usd) },
        ...(hayAjeno ? [{ l: 'Terceros', v: dolaresRedondos(r.inventario_ajeno_usd) }] : []),
        { l: 'Bajo mínimo', v: enteros(r.articulos_bajo_minimo) },
      ];
      primaryBtn = { label: 'Abrir Inventario →', ruta: '/app/inventario' };
      secondaryBtn = { label: 'Almacenes y sitios', ruta: '/app/inventario/almacenes' };
      rightTitle = 'Distribución del patrimonio';
      rightContent = (
        <div className="dash-subgrid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div className="dash-subbox"><div className="sl">De La Cantera</div><div className="sv">{dolaresRedondos(r.inventario_usd)}</div></div>
          <div className="dash-subbox"><div className="sl">En custodia (otros)</div><div className="sv">{dolaresRedondos(r.inventario_ajeno_usd)}</div></div>
          <div className="dash-subbox"><div className="sl">Total asegurado</div><div className="sv">{dolaresRedondos(r.inventario_total_usd)}</div></div>
          <div className="dash-subbox"><div className="sl">Bajo mínimo</div><div className="sv" style={{ color: r.articulos_bajo_minimo > 0 ? 'var(--warning)' : 'var(--success)' }}>{enteros(r.articulos_bajo_minimo)}</div></div>
        </div>
      );
    } else if (w.id === 'kpi.combustible') {
      kpiVal = `${enteros(Math.round(combustibleSel.totalLitros))} L`;
      badgeText = combustibleSel.bajos > 0 ? `${combustibleSel.bajos} bajo mínimo` : 'Nivel normal';
      badgeCls = `badge ${combustibleSel.bajos > 0 ? 'danger' : 'success'}`;
      subText = combustibleSel.lista.map((t) => `${t.almacen} (${t.articulo})`).join(' · ') || 'Sin tanques activos';
      primaryBtn = { label: 'Abrir Combustible →', ruta: '/app/combustible' };
      rightTitle = `Tanques seleccionados (${combustibleSel.count})`;
      rightContent = combustibleSel.lista.length === 0 ? (
        <div className="muted" style={{ fontSize: '.78rem' }}>Sin registros de tanques disponibles.</div>
      ) : (
        <div className="dash-task-list">
          {combustibleSel.lista.slice(0, 4).map((t) => {
            const exist = Number(t.existencia || 0);
            const min = Number(t.stock_minimo || 0);
            const bajo = min > 0 && exist < min;
            return (
              <div key={`${t.almacen_id}:${t.articulo_id}`} className="dash-task-item" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                <div style={{ minWidth: 0 }}>
                  <div className="dash-task-title">{t.almacen}</div>
                  <div className="dash-task-sub">{t.articulo}{min > 0 ? ` · Mín. ${enteros(min)} ${t.unidad}` : ''}</div>
                </div>
                <span className={`badge mono ${bajo ? 'danger' : 'success'}`}>{enteros(Math.round(exist))} {t.unidad}</span>
              </div>
            );
          })}
        </div>
      );
    } else if (w.id === 'kpi.explotacion') {
      kpiVal = `${enteros(Number(r.acarreos_m3_7d ?? 0))} m³`;
      badgeText = `${enteros(r.acarreos_7d ?? 0)} viajes`;
      badgeCls = 'badge info';
      subText = 'Acarreo interno de los últimos 7 días';
      primaryBtn = { label: 'Ver acarreos →', ruta: '/app/explotacion/viajes' };
      rightContent = <div className="dash-empty-calm"><span className="dash-empty-check">⛰️</span><div><strong>Explotación activa</strong><div className="muted" style={{ fontSize: '.74rem' }}>{enteros(r.acarreos_7d ?? 0)} viaje(s) registrados esta semana.</div></div></div>;
    } else if (w.id === 'kpi.maquinaria') {
      const fuera = Number(r.maquinas_fuera ?? 0);
      const taller = Number(r.maquinas_en_taller ?? 0);
      kpiVal = enteros(r.maquinas_activas ?? 0);
      badgeText = fuera > 0 ? `${fuera} fuera de servicio` : taller > 0 ? `${taller} en taller` : 'Flota operativa';
      badgeCls = `badge ${fuera > 0 ? 'warning' : 'success'}`;
      subText = 'Maquinaria disponible en operación';
      primaryBtn = { label: 'Ver equipos →', ruta: '/app/maquinaria' };
      secondaryBtn = { label: 'Historial de taller', ruta: '/app/maquinaria/mantenimientos' };
      rightContent = (
        <div className="dash-subgrid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <div className="dash-subbox"><div className="sl">Activas</div><div className="sv">{enteros(r.maquinas_activas ?? 0)}</div></div>
          <div className="dash-subbox"><div className="sl">En taller</div><div className="sv">{enteros(taller)}</div></div>
          <div className="dash-subbox"><div className="sl">Fuera serv.</div><div className="sv" style={{ color: fuera > 0 ? 'var(--warning)' : undefined }}>{enteros(fuera)}</div></div>
        </div>
      );
    } else if (w.id === 'kpi.nomina') {
      const abiertos = Number(r.nomina_periodos_abiertos ?? 0);
      kpiVal = enteros(r.nomina_empleados ?? 0);
      badgeText = abiertos > 0 ? `${abiertos} período(s) abierto(s)` : 'Al día';
      badgeCls = `badge ${abiertos > 0 ? 'info' : 'success'}`;
      subText = 'Trabajadores activos en nómina';
      primaryBtn = { label: 'Ver personal →', ruta: '/app/nomina/personal' };
      secondaryBtn = { label: 'Asistencia', ruta: '/app/nomina/asistencia' };
      rightContent = <div className="dash-empty-calm"><span className="dash-empty-check">👥</span><div><strong>RRHH / Nómina</strong><div className="muted" style={{ fontSize: '.74rem' }}>{abiertos === 0 ? 'Sin períodos abiertos pendientes de pago.' : `${abiertos} período(s) abierto(s) sin pagar.`}</div></div></div>;
    } else if (w.id === 'kpi.despachos') {
      kpiVal = dolares(r.despachos_total_usd ?? 0);
      badgeText = `${enteros(r.despachos_notas_vigentes ?? 0)} nota(s)`;
      badgeCls = 'badge info';
      subText = `${bolivares(r.despachos_total_bs ?? 0)} · ${enteros(r.despachos_movimientos ?? 0)} movimiento(s) de salida`;
      primaryBtn = { label: 'Notas de despacho →', ruta: '/app/facturacion/notas-entrega' };
      rightTitle = 'Informes de despachos y ventas';
      rightContent = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
          <div className="dash-subgrid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <div className="dash-subbox"><div className="sl">Total USD</div><div className="sv">{dolares(r.despachos_total_usd ?? 0)}</div></div>
            <div className="dash-subbox"><div className="sl">Total Bs</div><div className="sv">{bolivares(r.despachos_total_bs ?? 0)}</div></div>
          </div>
          {despachosButtons(false)}
        </div>
      );
    }

    return (
      <section className="dash-hero-band" style={{ '--tile-accent': w.accent } as CSSProperties}>
        <span className="dash-p-watermark" aria-hidden="true">{w.icon}</span>
        <div className="dash-hero-left">
          <div className="dash-t-meta">
            <span className="dash-p-pill">★ Principal</span>
            <span className="dash-mod-tag">{w.icon} {w.labelModulo}</span>
          </div>
          <h2 className="dash-hero-title">{w.titulo}</h2>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '.6rem', flexWrap: 'wrap' }}>
            <span className="dash-hero-kpi">{kpiVal}</span>
            {badgeText && <span className={badgeCls}>{badgeText}</span>}
          </div>
          <div className="muted" style={{ fontSize: '.78rem' }}>{subText}</div>
          {chips.length > 0 && (
            <div className="dash-inline-stats">
              {chips.map((c) => (
                <span key={c.l} className="dash-inline-chip">{c.l}: <b>{c.v}</b></span>
              ))}
            </div>
          )}
          <div className="dash-hero-actions">
            <button type="button" className="dash-hero-cta" onClick={() => navigate(primaryBtn.ruta)}>
              {primaryBtn.label}
            </button>
            {secondaryBtn && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigate(secondaryBtn.ruta)}>
                {secondaryBtn.label}
              </button>
            )}
            {editMode && (
              <button type="button" className="btn btn-xs btn-ghost" onClick={() => hideTile(w.id)} style={{ marginLeft: 'auto' }}>
                ✕ Ocultar tarjeta
              </button>
            )}
          </div>
        </div>
        <div className="dash-hero-right">
          <div className="dash-hero-rhead">
            <span>{rightTitle}</span>
            <span className="muted" style={{ fontSize: '.62rem', textTransform: 'none', letterSpacing: 0 }}>Cambia con ☆ Destacar</span>
          </div>
          {rightContent}
        </div>
      </section>
    );
  };

  // Renderizado del cuerpo de cada widget
  const renderWidgetBody = (w: DashboardWidgetDef, effectiveW: TileWidth, h: TileHeight): ReactNode => {
    const lvl = nivelWidget(w);
    const canWrite = TIER_RANK[lvl] >= 2;
    const isWide = effectiveW >= 6;
    const isTall = h >= 2;
    const showSubgrid = isTall;
    const showInlineStats = isWide && !isTall;
    const listCap = !isTall ? 0 : isWide ? (h >= 3 ? 6 : 4) : h >= 3 ? 5 : 3;

    if (!r) {
      return (
        <>
          <div className="dash-skel" style={{ height: 34, width: '48%' }} />
          <div className="dash-skel" style={{ height: 12, width: '75%' }} />
        </>
      );
    }

    switch (w.id) {
      case 'kpi.compras': {
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num" style={{ color: porAprobar.length > 0 ? 'var(--warning)' : 'var(--success)' }}>
                {enteros(porAprobar.length)}
              </div>
              <span className={`badge ${porAprobar.length > 0 ? 'warning' : 'success'}`}>
                {porAprobar.length === 0
                  ? 'Sin detenidas'
                  : masVieja === null || masVieja === 0
                    ? 'Pendientes'
                    : `${masVieja} d la más vieja`}
              </span>
            </div>
            <div className="muted" style={{ fontSize: '.74rem' }}>
              {enteros(r.compras_pedido + r.compras_cotizando + r.compras_por_aprobar + r.compras_aprobadas + r.compras_pagadas_sin_recibir)} compras en curso
            </div>
            {showInlineStats && (
              <div className="dash-inline-stats">
                <span className="dash-inline-chip">Pedido: <b>{enteros(r.compras_pedido)}</b></span>
                <span className="dash-inline-chip">Cotizando: <b>{enteros(r.compras_cotizando)}</b></span>
                <span className="dash-inline-chip">Por pagar: <b>{enteros(r.compras_aprobadas)}</b></span>
              </div>
            )}
            {showSubgrid && (
              <div className="dash-subgrid">
                <div className="dash-subbox"><div className="sl">Pedidos</div><div className="sv">{enteros(r.compras_pedido)}</div></div>
                <div className="dash-subbox"><div className="sl">Cotizando</div><div className="sv">{enteros(r.compras_cotizando)}</div></div>
                <div className="dash-subbox"><div className="sl">Por pagar</div><div className="sv">{enteros(r.compras_aprobadas)}</div></div>
                <div className="dash-subbox"><div className="sl">En camino</div><div className="sv">{enteros(r.compras_pagadas_sin_recibir)}</div></div>
              </div>
            )}
            {listCap > 0 && porAprobar.length > 0 && (
              <div className="dash-task-list">
                {porAprobar.slice(0, listCap).map((t) => (
                  <div
                    key={t.solicitud_id}
                    className={`dash-task-item${isWide ? '' : ' is-narrow'}`}
                    style={{ gridTemplateColumns: isWide ? 'minmax(0,1fr) auto' : undefined, cursor: 'pointer' }}
                    onClick={() => navigate(`/app/compras/${t.solicitud_id}`)}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="dash-task-title">{t.numero} · {t.titulo}</div>
                      <div className="dash-task-sub">{t.proveedor ?? 'sin proveedor'} · {hace(t.creada_en)}</div>
                    </div>
                    <span className="badge mono">{t.total_usd ? dolares(t.total_usd) : '—'}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                {canWrite ? 'Ver Pedidos / Compras →' : 'Consultar →'}
              </button>
            </div>
          </>
        );
      }

      case 'kpi.tesoreria': {
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num" style={{ color: r.pago_mas_viejo_dias > 7 ? 'var(--warning)' : 'var(--text)' }}>
                {dolaresRedondos(r.por_pagar_usd)}
              </div>
              <span className={`badge ${r.por_pagar_n > 0 ? 'info' : 'success'}`}>
                {r.por_pagar_n === 0 ? 'Sin pendientes' : `${r.por_pagar_n} pago(s)`}
              </span>
            </div>
            <div className="muted" style={{ fontSize: '.74rem' }}>
              Pagado sin recibir: <b className="mono">{dolaresRedondos(r.pagado_sin_recibir_usd)}</b>
            </div>
            {showInlineStats && (
              <div className="dash-inline-stats">
                <span className="dash-inline-chip">BCV: <b>{formatTasaCorta(usdBcv.data?.tasa)}</b></span>
                <span className="dash-inline-chip">USDT: <b>{formatTasaCorta(usdtPar.data?.tasa)}</b></span>
                {spreadBcv != null && (
                  <span className="dash-inline-chip">Brecha: <b>{spreadBcv >= 0 ? '+' : ''}{spreadBcv.toFixed(1)}%</b></span>
                )}
              </div>
            )}
            {showSubgrid && (
              <div className="dash-subgrid">
                <div className="dash-subbox"><div className="sl">USD · BCV</div><div className="sv">{formatTasaCorta(usdBcv.data?.tasa)}</div></div>
                <div className="dash-subbox"><div className="sl">EUR · BCV</div><div className="sv">{formatTasaCorta(eurBcv.data?.tasa)}</div></div>
                <div className="dash-subbox"><div className="sl">USDT · Binance</div><div className="sv">{formatTasaCorta(usdtPar.data?.tasa)}</div></div>
                <div className="dash-subbox"><div className="sl">En camino</div><div className="sv">{enteros(r.compras_pagadas_sin_recibir)}</div></div>
              </div>
            )}
            <div className="dash-t-foot">
              <span className="muted mono" style={{ fontSize: '.68rem' }}>
                BCV {formatTasaCorta(usdBcv.data?.tasa)}
              </span>
              <div style={{ display: 'flex', gap: '.3rem' }}>
                <button type="button" className="btn btn-xs btn-ghost" onClick={() => navigate('/app/tasas')}>Tasas</button>
                <button type="button" className="btn btn-xs btn-ghost" onClick={() => navigate('/app/tesoreria/pagos')}>Pagos →</button>
              </div>
            </div>
          </>
        );
      }

      case 'kpi.inventario': {
        const hayAjeno = Number(r.inventario_ajeno_usd) > 0;
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num">{dolaresRedondos(r.inventario_total_usd)}</div>
              <span className={`badge ${r.articulos_bajo_minimo > 0 ? 'warning' : 'success'}`}>
                {r.articulos_bajo_minimo > 0 ? `${r.articulos_bajo_minimo} bajo mín.` : 'Stock OK'}
              </span>
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>
              {hayAjeno
                ? `${dolaresRedondos(r.inventario_usd)} de La Cantera · ${dolaresRedondos(r.inventario_ajeno_usd)} de otros`
                : 'Valorización total de almacenes'}
            </div>
            {showInlineStats && hayAjeno && (
              <div className="dash-inline-stats">
                <span className="dash-inline-chip">Propio: <b>{dolaresRedondos(r.inventario_usd)}</b></span>
                <span className="dash-inline-chip">Terceros: <b>{dolaresRedondos(r.inventario_ajeno_usd)}</b></span>
              </div>
            )}
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                Ver Inventario →
              </button>
            </div>
          </>
        );
      }

      case 'kpi.combustible': {
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num" style={{ color: combustibleSel.bajos > 0 ? 'var(--danger)' : 'var(--text)' }}>
                {enteros(Math.round(combustibleSel.totalLitros))} L
              </div>
              <span className={`badge ${combustibleSel.bajos > 0 ? 'danger' : 'success'}`}>
                {combustibleSel.bajos > 0 ? `${combustibleSel.bajos} bajo mín.` : 'Normal'}
              </span>
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>
              {combustibleSel.lista.map((t) => t.almacen).join(' · ') || 'Sin tanques'}
            </div>
            {(showInlineStats || showSubgrid) && combustibleSel.lista.length > 0 && (
              <div className="dash-inline-stats">
                {combustibleSel.lista.map((t) => (
                  <span key={`${t.almacen_id}:${t.articulo_id}`} className="dash-inline-chip">
                    {t.almacen}: <b>{enteros(Math.round(Number(t.existencia || 0)))} {t.unidad}</b>
                  </span>
                ))}
              </div>
            )}
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                Combustible →
              </button>
            </div>
          </>
        );
      }

      case 'kpi.explotacion': {
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num">{enteros(Number(r.acarreos_m3_7d ?? 0))} m³</div>
              <span className="badge info">{enteros(r.acarreos_7d ?? 0)} viajes</span>
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>Acarreado en los últimos 7 días</div>
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                Ver acarreos →
              </button>
            </div>
          </>
        );
      }

      case 'kpi.maquinaria': {
        const fuera = Number(r.maquinas_fuera ?? 0);
        const taller = Number(r.maquinas_en_taller ?? 0);
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num" style={{ color: fuera > 0 ? 'var(--warning)' : 'var(--text)' }}>
                {enteros(r.maquinas_activas ?? 0)}
              </div>
              {(fuera > 0 || taller > 0) && (
                <span className={`badge ${fuera > 0 ? 'warning' : 'info'}`}>
                  {[fuera > 0 ? `${fuera} fuera` : null, taller > 0 ? `${taller} taller` : null].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>
              {fuera === 0 && taller === 0 ? 'Ninguna máquina parada' : 'Equipos operativos actuales'}
            </div>
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                Ver equipos →
              </button>
            </div>
          </>
        );
      }

      case 'kpi.nomina': {
        const abiertos = Number(r.nomina_periodos_abiertos ?? 0);
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num">{enteros(r.nomina_empleados ?? 0)}</div>
              <span className={`badge ${abiertos > 0 ? 'info' : 'success'}`}>
                {abiertos === 0 ? 'Sin período abierto' : `${abiertos} sin pagar`}
              </span>
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>Trabajadores activos en nómina</div>
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                Ver personal →
              </button>
            </div>
          </>
        );
      }

      case 'kpi.despachos': {
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num">{dolares(r.despachos_total_usd ?? 0)}</div>
              <span className="badge info">{enteros(r.despachos_notas_vigentes ?? 0)} nota(s)</span>
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>
              {bolivares(r.despachos_total_bs ?? 0)} · {enteros(r.despachos_movimientos ?? 0)} salida(s)
              {(r.despachos_traslados ?? 0) > 0 ? ` · ${enteros(r.despachos_traslados ?? 0)} traslado(s)` : ''}
            </div>
            <div className="dash-t-foot">
              {despachosButtons(true)}
            </div>
          </>
        );
      }

      case 'kpi.retenciones': {
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num">{enteros(retCount?.mes ?? 0)}</div>
              <span className="badge info">Este mes</span>
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>
              Comprobantes registrados · {enteros(retCount?.total ?? 0)} histórico
            </div>
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                Abrir Retenciones →
              </button>
            </div>
          </>
        );
      }

      case 'kpi.delivery': {
        const act = delCount ?? 0;
        return (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap' }}>
              <div className="dash-kpi-num" style={{ color: act > 0 ? 'var(--primary)' : 'var(--text)' }}>
                {enteros(act)}
              </div>
              <span className={`badge ${act > 0 ? 'info' : 'success'}`}>
                {act > 0 ? 'En curso' : 'Sin activos'}
              </span>
            </div>
            <div className="muted" style={{ fontSize: '.73rem' }}>Pedidos pendientes de entrega o en ruta</div>
            <div className="dash-t-foot">
              <button type="button" className="btn btn-xs btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => navigate(w.ruta)}>
                Panel Delivery →
              </button>
            </div>
          </>
        );
      }

      case 'act.cola': {
        if (avisos.length === 0) {
          return (
            <div className="dash-empty-calm">
              <span className="dash-empty-check">✓</span>
              <div>
                <strong style={{ fontSize: '.88rem' }}>Sin pendientes detenidos</strong>
                <div className="muted" style={{ fontSize: '.74rem' }}>
                  Sin compras atrasadas, pagos en espera ni artículos bajo el mínimo.
                </div>
              </div>
            </div>
          );
        }
        const max = h >= 3 ? 10 : h === 2 ? 6 : 3;
        return (
          <div className="dash-task-list">
            {avisos.slice(0, max).map((a) => {
              const wr = puede(a.modulo, 'ESCRITURA');
              return (
                <div key={a.id} className="dash-task-item">
                  <div className="dash-task-bar" style={{ background: colorDeTono(a.tono) }} />
                  <div style={{ minWidth: 0 }}>
                    <div className="dash-task-title">{a.titulo}</div>
                    {a.detalle && <div className="dash-task-sub">{a.detalle}</div>}
                  </div>
                  <button
                    type="button"
                    className={`btn btn-xs ${wr ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => navigate(a.ruta)}
                  >
                    {wr ? a.ctaEscritura : a.ctaLectura}
                  </button>
                </div>
              );
            })}
            {avisos.length > max && (
              <div className="muted" style={{ fontSize: '.7rem' }}>
                +{avisos.length - max} asunto(s) más · usa <b>{h === 1 ? '2x' : '3x'}</b> alto para verlos todos.
              </div>
            )}
          </div>
        );
      }

      case 'ops.tabla': {
        const tabs: Array<{ id: string; label: string }> = [];
        if (puede('COMPRAS')) {
          tabs.push({ id: 'aprobaciones', label: `Esperando aprobación (${porAprobar.length})` });
          tabs.push({ id: 'etapas', label: 'Compras en curso' });
        }
        if (veCombustible && tanquesDisp.length > 0) {
          tabs.push({ id: 'tanques', label: `Tanques (${tanquesDisp.length})` });
        }
        if (tabs.length === 0) {
          return (
            <div className="dash-empty-calm">
              <span className="dash-empty-check">✓</span>
              <div><strong>Sin tablas disponibles</strong><div className="muted" style={{ fontSize: '.74rem' }}>Tus módulos ya están resumidos en las tarjetas superiores.</div></div>
            </div>
          );
        }
        const activeId = tabs.some((t) => t.id === opsTab) ? opsTab : tabs[0].id;
        return (
          <>
            <div style={{ display: 'flex', gap: '.35rem', flexWrap: 'wrap', marginBottom: '.35rem' }}>
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`dash-preset-pill${activeId === t.id ? ' active' : ''}`}
                  onClick={() => setOpsTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {activeId === 'aprobaciones' && (
              porAprobar.length === 0 ? (
                <div className="dash-empty-calm"><span className="dash-empty-check">✓</span><div><strong>Sin compras esperando aprobación</strong></div></div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Número</th>
                        <th>Título</th>
                        <th>Solicitante</th>
                        <th>Proveedor</th>
                        <th>Antigüedad</th>
                        <th style={{ textAlign: 'right' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {porAprobar.map((t) => (
                        <tr key={t.solicitud_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/app/compras/${t.solicitud_id}`)}>
                          <td className="mono">{t.numero}</td>
                          <td>
                            {t.prioridad === 'URGENTE' && <span className="badge danger" style={{ marginRight: '.35rem' }}>Urgente</span>}
                            {t.titulo}
                          </td>
                          <td>{t.solicitante ?? '—'}</td>
                          <td>{t.proveedor ?? '—'}</td>
                          <td className="muted">{hace(t.creada_en)}</td>
                          <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>{t.total_usd ? dolares(t.total_usd) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
            {activeId === 'etapas' && (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Etapa</th><th style={{ textAlign: 'right' }}>Cantidad</th></tr></thead>
                  <tbody>
                    {[
                      ['Pedidos por confirmar', r.compras_pedido],
                      ['Buscando precios', r.compras_cotizando],
                      ['Esperando al gerente', r.compras_por_aprobar],
                      ['Por indicar el pago', r.compras_aprobadas],
                      ['Pagadas, por recibir', r.compras_pagadas_sin_recibir],
                    ].map(([etiqueta, n]) => (
                      <tr key={etiqueta as string} style={{ cursor: 'pointer' }} onClick={() => navigate('/app/pedidos')}>
                        <td>{etiqueta}</td>
                        <td className="mono" style={{ textAlign: 'right', fontWeight: Number(n) > 0 ? 700 : 400 }}>{enteros(Number(n))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {activeId === 'tanques' && (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Tanque</th><th>Combustible</th><th style={{ textAlign: 'right' }}>Existencia</th><th style={{ textAlign: 'right' }}>Mínimo</th></tr></thead>
                  <tbody>
                    {tanquesDisp.map((t) => {
                      const exist = Number(t.existencia || 0);
                      const min = Number(t.stock_minimo || 0);
                      return (
                        <tr key={`${t.almacen_id}:${t.articulo_id}`} style={{ cursor: 'pointer' }} onClick={() => navigate('/app/combustible')}>
                          <td>{t.almacen}</td>
                          <td>{t.articulo}</td>
                          <td className="mono" style={{ textAlign: 'right', color: min > 0 && exist < min ? 'var(--danger)' : undefined }}>
                            {enteros(Math.round(exist))} {t.unidad}
                          </td>
                          <td className="mono muted" style={{ textAlign: 'right' }}>{min > 0 ? `${enteros(min)} ${t.unidad}` : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        );
      }

      default:
        return null;
    }
  };

  // Indicadores compactos para la vista móvil
  const mobileKpiChips = useMemo(() => {
    if (!r) return [];
    const out: Array<{ id: string; modulo: string; icon: string; accent: string; label: string; value: string; ruta: string }> = [];
    if (puede('COMPRAS')) out.push({ id: 'kpi.compras', modulo: 'COMPRAS', icon: '🛒', accent: '#f59e0b', label: 'Por aprobar', value: enteros(porAprobar.length), ruta: '/app/pedidos' });
    if (puede('TESORERIA')) out.push({ id: 'kpi.tesoreria', modulo: 'TESORERIA', icon: '💱', accent: '#38bdf8', label: 'Por pagar', value: dolaresRedondos(r.por_pagar_usd), ruta: '/app/tesoreria/pagos' });
    if (puede('INVENTARIO')) out.push({ id: 'kpi.inventario', modulo: 'INVENTARIO', icon: '📦', accent: '#10b981', label: 'Inventario', value: dolaresRedondos(r.inventario_total_usd), ruta: '/app/inventario' });
    if (veCombustible) out.push({ id: 'kpi.combustible', modulo: 'COMBUSTIBLE', icon: '⛽', accent: '#f43f5e', label: 'Combustible', value: `${enteros(Math.round(combustibleSel.totalLitros))} L`, ruta: '/app/combustible' });
    if (r.acarreos_7d !== null) out.push({ id: 'kpi.explotacion', modulo: 'EXPLOTACION', icon: '⛰️', accent: '#14b8a6', label: 'Acarreo 7d', value: `${enteros(Number(r.acarreos_m3_7d ?? 0))} m³`, ruta: '/app/explotacion/viajes' });
    if (r.maquinas_activas !== null) out.push({ id: 'kpi.maquinaria', modulo: 'MAQUINARIA', icon: '🚜', accent: '#eab308', label: 'Máquinas act.', value: enteros(r.maquinas_activas), ruta: '/app/maquinaria' });
    if (r.nomina_empleados !== null) out.push({ id: 'kpi.nomina', modulo: 'NOMINA', icon: '👥', accent: '#f472b6', label: 'Trabajadores', value: enteros(r.nomina_empleados), ruta: '/app/nomina/personal' });
    if ((puede('SALIDAS') || puede('FACTURACION')) && r.despachos_movimientos !== null) {
      out.push({ id: 'kpi.despachos', modulo: 'FACTURACION', icon: '🚚', accent: '#fb923c', label: 'Despachos', value: dolaresRedondos(r.despachos_total_usd ?? 0), ruta: '/app/facturacion/notas-entrega' });
    }
    if (veRetenciones) out.push({ id: 'kpi.retenciones', modulo: 'RETENCIONES', icon: '🧾', accent: '#a78bfa', label: 'Retenc. mes', value: enteros(retCount?.mes ?? 0), ruta: '/app/retenciones' });
    if (veDelivery) out.push({ id: 'kpi.delivery', modulo: 'DELIVERY', icon: '🛵', accent: '#0ea5e9', label: 'Delivery', value: enteros(delCount ?? 0), ruta: '/app/delivery' });
    return out;
  }, [r, puede, porAprobar.length, veCombustible, combustibleSel.totalLitros, veRetenciones, retCount?.mes, veDelivery, delCount]);

  const catalogByMod = useMemo(() => {
    const map = new Map<string, DashboardWidgetDef[]>();
    for (const w of allowedWidgets) {
      const list = map.get(w.labelModulo) ?? [];
      list.push(w);
      map.set(w.labelModulo, list);
    }
    return Array.from(map.entries());
  }, [allowedWidgets]);

  if (isPending) return <Cargando />;
  if (error) return <ErrorDeCarga error={error} />;

  return (
    <div ref={rootRef} className={`dash-root${layout.density === 'compact' ? ' density-compact' : ''}`}>
      {/* ══════════════ VISTA PC · BENTO GRID 2D ══════════════ */}
      <div className="dash-pc" style={{ display: 'flex', flexDirection: 'column', width: '100%', minWidth: 0, gap: layout.density === 'compact' ? '.65rem' : '1rem' }}>
        <header className="dash-head">
          <div>
            <div className="dash-eyebrow">
              {nombreEmpresa} · Operación de {hoyTexto} · {allowedModsMeta.length} módulos con acceso
            </div>
            <h1>Panel</h1>
          </div>
          <div className="dash-head-actions">
            {editMode && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setCatalogOpen(true)}>
                + Bloques
              </button>
            )}
            <button
              type="button"
              className={`btn btn-sm${editMode ? ' btn-primary' : ''}`}
              onClick={() => setEditMode((v) => !v)}
            >
              {editMode ? '✓ Listo' : 'Personalizar'}
            </button>
            {puede('COMPRAS', 'ESCRITURA') && (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => navigate('/app/pedidos')}>
                + Pedidos / Compras
              </button>
            )}
          </div>
        </header>

        {editMode && (
          <div className="dash-toolbar">
            <div className="dash-toolbar-group">
              <span className="muted" style={{ fontSize: '.69rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', marginRight: '.2rem' }}>
                Vistas:
              </span>
              {([
                ['bento', 'Panel ideal'],
                ['tres', '3 por fila'],
                ['dos', '2 por fila'],
                ['procesos', 'Enfoque procesos'],
                ['accesos', 'Accesos rápidos'],
              ] as Array<[Exclude<LayoutPresetId, 'custom'>, string]>).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  className={`dash-preset-pill${layout.presetId === id ? ' active' : ''}`}
                  onClick={() => applyPreset(id)}
                >
                  {lbl}
                </button>
              ))}
              {layout.presetId === 'custom' && <span className="badge">Personalizado</span>}
            </div>

            <div className="dash-toolbar-group">
              <div className="dash-seg" title="Densidad visual del panel">
                <button type="button" className={layout.density === 'comfy' ? 'active' : ''} onClick={() => setDensity('comfy')}>Cómodo</button>
                <button type="button" className={layout.density === 'compact' ? 'active' : ''} onClick={() => setDensity('compact')}>Compacto</button>
              </div>
              <span className="dash-save-pill">{saveLabel === 'saving' ? '● Guardando…' : '✓ Guardado'}</span>
              <button type="button" className="btn btn-xs btn-ghost" onClick={() => applyPreset('bento')} title="Volver a la vista recomendada">
                ↺ Restablecer
              </button>
            </div>
          </div>
        )}

        {editMode && (
          <div className="dash-edit-banner">
            <span>
              <strong>Modo edición:</strong> arrastra desde <b>⠿ Mover</b> (incluso a un <b>Espacio libre</b>), cambia ancho (<b>1/4 · 1/3 · 1/2 · 2/3 · Full</b>), alto vertical (<b>1x · 2x · 3x</b>) o usa <b>↔ / ↕</b> en los huecos.
            </span>
            <button type="button" className="btn btn-xs btn-primary" onClick={() => setEditMode(false)}>✓ Guardar y salir</button>
          </div>
        )}

        {visibles.length === 0 ? (
          <section className="dash-hub">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <div className="dash-eyebrow" style={{ color: 'var(--primary)' }}>Inicio limpio · Accesos rápidos</div>
                <h2 style={{ margin: 0 }}>Listo para operar</h2>
                <p className="muted" style={{ margin: '.25rem 0 0', fontSize: '.82rem' }}>
                  Accede directamente a los módulos disponibles según tus permisos en {nombreEmpresa}.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '.45rem', flexWrap: 'wrap' }}>
                {allowedWidgets.length > 0 && (
                  <>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setCatalogOpen(true)}>+ Añadir bloques</button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => applyPreset('bento')}>Aplicar Panel ideal</button>
                  </>
                )}
              </div>
            </div>

            <div className="dash-hub-grid">
              {allowedModsMeta.map((m) => (
                <div key={`${m.key}:${m.label}`} className="dash-mod-card" style={{ '--m-accent': m.accent } as CSSProperties}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem' }}>
                    <span className="dash-mod-icon">{m.icon}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '.9rem' }}>{m.label}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.35rem', marginTop: 'auto' }}>
                    {m.accionRuta && m.accionRuta !== m.ruta && (
                      <button type="button" className="dash-mod-action-btn" onClick={() => navigate(m.accionRuta!)}>
                        <span>⚡ {m.accionLabel}</span>
                        <span style={{ fontSize: '.66rem', opacity: 0.78 }}>Directo</span>
                      </button>
                    )}
                    <button type="button" className="dash-mod-open-btn" onClick={() => navigate(m.ruta)}>
                      <span>↗ Ir a {m.label}</span>
                      <span style={{ fontSize: '.66rem' }}>Módulo</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            {heroWidget && renderHeroBand(heroWidget)}
            <main ref={bentoRef} className="dash-bento">
              {placed.map(({ widget: w, size, effectiveW, row, col, canAlign }) => {
                const visIdx = bentoVisibles.findIndex((x) => x.id === w.id);
                return (
                  <article
                    key={w.id}
                    data-tile-id={w.id}
                    className={`dash-tile${editMode ? ' is-editing' : ''}`}
                    style={{
                      gridColumn: `${col + 1} / span ${effectiveW}`,
                      gridRow: `${row + 1} / span ${containerWidth < 740 ? 1 : size.h}`,
                      '--tile-accent': w.accent,
                    } as CSSProperties}
                    onDragOver={(e) => { if (editMode && draggedId && draggedId !== w.id) e.preventDefault(); }}
                    onDrop={(e) => { e.preventDefault(); dropOnTile(w.id); }}
                  >
                    {editMode && (
                      <div className="dash-tile-edit">
                        <div className="dash-edit-row">
                          <div className="dash-edit-grp">
                            <span
                              className="dash-drag-handle"
                              draggable
                              onDragStart={() => setDraggedId(w.id)}
                              onDragEnd={() => setDraggedId(null)}
                            >
                              ⠿ Mover
                            </span>
                            <button type="button" className="dash-mc" disabled={visIdx <= 0} onClick={() => moveTile(w.id, -1)}>◀</button>
                            <button type="button" className="dash-mc" disabled={visIdx >= bentoVisibles.length - 1} onClick={() => moveTile(w.id, 1)}>▶</button>
                          </div>
                          <div className="dash-edit-grp">
                            {w.canPrincipal && (
                              <button type="button" className="dash-mc" onClick={() => setPrincipal(w.id)} title="Destacar como Principal">★</button>
                            )}
                            <button type="button" className="dash-mc del" onClick={() => hideTile(w.id)} title="Ocultar bloque">✕</button>
                          </div>
                        </div>
                        <div className="dash-edit-row">
                          <div className="dash-edit-grp">
                            <span className="dash-dim-lbl">Ancho:</span>
                            {VALID_WIDTHS.filter((v) => v !== 9).map((vw) => (
                              <button
                                key={vw}
                                type="button"
                                className={`dash-mc${size.w === vw ? ' active' : ''}`}
                                onClick={() => setTileSize(w.id, vw, null)}
                              >
                                {vw === 3 ? '1/4' : vw === 4 ? '1/3' : vw === 6 ? '1/2' : vw === 8 ? '2/3' : 'Full'}
                              </button>
                            ))}
                          </div>
                          <div className="dash-edit-grp">
                            <span className="dash-dim-lbl">Alto:</span>
                            {VALID_HEIGHTS.map((vh) => (
                              <button
                                key={vh}
                                type="button"
                                className={`dash-mc${size.h === vh ? ' active' : ''}`}
                                onClick={() => setTileSize(w.id, null, vh)}
                              >
                                {vh}x
                              </button>
                            ))}
                          </div>
                          {canAlign && (
                            <div className="dash-edit-grp">
                              <span className="dash-dim-lbl">Posición:</span>
                              {(['left', 'center', 'right'] as TileAlign[]).map((a) => (
                                <button key={a} type="button" className={`dash-mc${size.align === a ? ' active' : ''}`} onClick={() => setTileAlign(w.id, a)}>
                                  {a === 'left' ? 'Izq' : a === 'center' ? 'Centro' : 'Der'}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="dash-t-head">
                      <div style={{ minWidth: 0 }}>
                        <div className="dash-t-meta">
                          <span className="dash-mod-tag">{w.icon} {w.labelModulo}</span>
                          <span className="dash-t-kicker">{w.kicker}</span>
                        </div>
                        <div className="dash-t-title">{w.titulo}</div>
                      </div>
                      {w.canPrincipal && !editMode && (
                        <button type="button" className="dash-pin-btn" onClick={() => setPrincipal(w.id)}>
                          ☆ Destacar
                        </button>
                      )}
                    </div>

                    <div className="dash-t-body">
                      {renderWidgetBody(w, effectiveW, size.h)}
                    </div>
                  </article>
                );
              })}

              {editMode && gaps.map((g, i) => {
                const left = g.leftId ? placed.find((p) => p.widget.id === g.leftId) : null;
                const above = g.aboveId ? placed.find((p) => p.widget.id === g.aboveId) : null;
                const isNarrowGap = g.span <= 2;
                const canExpH = Boolean(left && BUTTON_WIDTHS.includes((left.size.w + g.span) as TileWidth));
                const canExpV = Boolean(
                  above &&
                  above.size.h < 3 &&
                  above.col === g.col &&
                  above.effectiveW <= g.span &&
                  (g.span - above.effectiveW === 0 || g.span - above.effectiveW >= 3),
                );
                return (
                  <div
                    key={`gap-${g.row}-${g.col}-${i}`}
                    className={`dash-empty-slot${isNarrowGap ? ' is-narrow' : ''}`}
                    style={{ gridColumn: `${g.col + 1} / span ${g.span}`, gridRow: `${g.row + 1} / span 1` }}
                    title={isNarrowGap ? `Espacio libre (${g.span}/12)` : undefined}
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
                    onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('drag-over');
                      dropInGap(g.leftId, g.leftId ? 'right' : 'left');
                    }}
                  >
                    <strong style={{ fontSize: isNarrowGap ? '.66rem' : '.74rem', color: 'var(--text-muted)' }}>
                      {isNarrowGap ? `${g.span}/12` : `Espacio libre (${g.span}/12)`}
                    </strong>
                    <div style={{ display: 'flex', gap: '.3rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                      <button type="button" className="btn btn-xs btn-ghost" onClick={() => setCatalogOpen(true)} title="Añadir bloque">
                        {isNarrowGap ? '+' : '+ Añadir'}
                      </button>
                      {canExpH && left && (
                        <button type="button" className="btn btn-xs btn-primary" onClick={() => expandHorizontal(left.widget.id, g.span)} title="Expandir bloque izquierdo">
                          {isNarrowGap ? '↔' : '↔ Expandir'}
                        </button>
                      )}
                      {canExpV && above && (
                        <button type="button" className="btn btn-xs btn-primary" onClick={() => growVertical(above.widget.id)}>
                          ↕ Crecer arriba
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </main>
          </>
        )}

        <details className="dash-guide-details">
          <summary>
            <span>Guía rápida · Poner el sistema en marcha y tareas del día</span>
            <ChevronDown size={15} />
          </summary>
          <div style={{ marginTop: '.75rem' }}>
            <QueHacer grupos={QUE_HACER} />
          </div>
        </details>
      </div>

      {/* ══════════════ APP MÓVIL NATIVA CON PERSONALIDAD ══════════════ */}
      <div className="dash-mob">
        <div className="dash-mob-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '.7rem' }}>
            <span className="dash-mob-avatar">{iniciales || 'LC'}</span>
            <div>
              <div className="dash-eyebrow" style={{ marginBottom: 0 }}>{hoyTexto}</div>
              <h1 style={{ margin: 0, fontSize: '1.28rem', fontFamily: 'var(--font-titular, var(--font-sans))' }}>{userName}</h1>
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setCatalogOpen(true)} style={{ minHeight: 40 }} title="Personalizar bloques y orden">
            ✎
          </button>
        </div>

        <div className="dash-mob-seg" role="tablist">
          <button
            type="button"
            role="tab"
            className={`dash-mob-seg-btn${mobTab === 'resumen' ? ' active' : ''}`}
            onClick={() => setMobTab('resumen')}
          >
            <span>Resumen</span>
            {avisos.length > 0 && <span className="dash-mob-pill-cnt">{avisos.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            className={`dash-mob-seg-btn${mobTab === 'accesos' ? ' active' : ''}`}
            onClick={() => setMobTab('accesos')}
          >
            <span>Accesos ({allowedModsMeta.length})</span>
          </button>
        </div>

        {mobTab === 'resumen' && (
          <>
            {layout.mobile.showHero && (() => {
              const heroChip = mobileKpiChips.find((c) => c.id === principalWidget?.id) ?? mobileKpiChips[0];
              if (!heroChip) return null;
              return (
                <section className="dash-mob-hero" style={{ '--tile-accent': heroChip.accent } as CSSProperties}>
                  <div className="dash-mob-hero-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
                      <span className="dash-mob-app-icon" style={{ '--m-accent': heroChip.accent } as CSSProperties}>{heroChip.icon}</span>
                      <div style={{ fontSize: '.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--primary)' }}>
                        ★ Principal · {heroChip.label}
                      </div>
                    </div>
                  </div>
                  <div className="dash-mob-hero-val">{heroChip.value}</div>
                  <button
                    type="button"
                    className="dash-mob-hero-cta"
                    onClick={() => navigate(heroChip.ruta)}
                  >
                    Abrir {heroChip.label} →
                  </button>
                </section>
              );
            })()}

            {mobileKpiChips.length > 0 && (() => {
              const heroChipId = layout.mobile.showHero
                ? (mobileKpiChips.find((c) => c.id === principalWidget?.id) ?? mobileKpiChips[0])?.id
                : null;
              const ordenados = layout.orden
                .map((id) => mobileKpiChips.find((c) => c.id === id))
                .filter((c): c is NonNullable<typeof c> => Boolean(c && !layout.ocultos.includes(c.id) && c.id !== heroChipId));
              const visiblesMob = layout.mobile.maxKpis > 0 ? ordenados.slice(0, layout.mobile.maxKpis) : ordenados;
              if (visiblesMob.length === 0) return null;
              return (
                <section>
                  <div className="dash-mob-sec-title">
                    <span>Indicadores ({visiblesMob.length}{ordenados.length > visiblesMob.length ? ` de ${ordenados.length}` : ''})</span>
                    <button type="button" className="btn btn-xs btn-ghost" onClick={() => setCatalogOpen(true)}>Editar</button>
                  </div>
                  <div className={`dash-mob-strip${layout.mobile.kpiLayout === 'list' ? ' is-list' : ''}`}>
                    {visiblesMob.map((c) => (
                      <div
                        key={c.id}
                        className={`dash-mob-kpi${principalWidget?.id === c.id ? ' active' : ''}`}
                        style={{ '--m-accent': c.accent } as CSSProperties}
                        onClick={() => navigate(c.ruta)}
                      >
                        {layout.mobile.kpiLayout === 'list' ? (
                          <>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', minWidth: 0 }}>
                              <span className="dash-mob-kpi-icon">{c.icon}</span>
                              <div className="muted" style={{ fontSize: '.82rem', fontWeight: 600 }}>{c.label}</div>
                            </div>
                            <div className="dash-mob-kpi-val" style={{ fontSize: '1.1rem' }}>{c.value}</div>
                          </>
                        ) : (
                          <>
                            <span className="dash-mob-kpi-icon">{c.icon}</span>
                            <div className="dash-mob-kpi-val">{c.value}</div>
                            <div className="muted" style={{ fontSize: '.73rem' }}>{c.label}</div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })()}

            {layout.mobile.showTasks && (
              <section>
                <div className="dash-mob-sec-title"><span>Por hacer ahora</span><span>{avisos.length}</span></div>
                {avisos.length === 0 ? (
                  <div className="dash-mob-card">
                    <div className="dash-empty-calm" style={{ padding: '.3rem 0' }}>
                      <span className="dash-empty-check">✓</span>
                      <div><strong>Todo al día</strong><div className="muted" style={{ fontSize: '.76rem' }}>Sin pendientes detenidos en tus módulos.</div></div>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
                    {avisos.map((a) => {
                      const wr = puede(a.modulo, 'ESCRITURA');
                      const col = colorDeTono(a.tono);
                      return (
                        <div key={a.id} className="dash-mob-card" style={{ borderLeft: `4px solid ${col}`, '--m-accent': col } as CSSProperties}>
                          <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{a.titulo}</div>
                          {a.detalle && <div className="muted" style={{ fontSize: '.76rem' }}>{a.detalle}</div>}
                          <button type="button" className={`dash-mob-card-btn${wr ? '' : ' read'}`} onClick={() => navigate(a.ruta)}>
                            {wr ? a.ctaEscritura : a.ctaLectura}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {layout.mobile.showRecords && porAprobar.length > 0 && puede('COMPRAS') && (
              <section>
                <div className="dash-mob-sec-title"><span>Esperando aprobación</span><span>{porAprobar.length}</span></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '.55rem' }}>
                  {porAprobar.slice(0, 4).map((t) => (
                    <div key={t.solicitud_id} className="dash-mob-card" onClick={() => navigate(`/app/compras/${t.solicitud_id}`)} style={{ cursor: 'pointer', padding: '.78rem .88rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.4rem' }}>
                        <span className="mono muted" style={{ fontSize: '.72rem' }}>{t.numero}</span>
                        {t.prioridad === 'URGENTE' ? <span className="badge danger">Urgente</span> : <span className="badge mono">{t.total_usd ? dolares(t.total_usd) : '—'}</span>}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{t.titulo}</div>
                      <div className="muted" style={{ fontSize: '.74rem' }}>{t.proveedor ?? 'sin proveedor'} · {hace(t.creada_en)}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {mobTab === 'accesos' && (
          <section>
            <div className="dash-mob-sec-title"><span>Accesos por módulo</span><span>{allowedModsMeta.length}</span></div>
            <div className="dash-mob-appgrid">
              {allowedModsMeta.map((m) => (
                <div key={`${m.key}:${m.label}`} className="dash-mob-app" style={{ '--m-accent': m.accent } as CSSProperties}>
                  <div className="dash-mob-app-head">
                    <span className="dash-mob-app-icon">{m.icon}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '.86rem', lineHeight: 1.2 }}>{m.label}</div>
                  <div className="dash-mob-app-actions">
                    {m.accionRuta && m.accionRuta !== m.ruta && (
                      <button type="button" className="dash-mob-app-btn act" onClick={() => navigate(m.accionRuta!)}>
                        {m.accionLabel}
                      </button>
                    )}
                    <button type="button" className="dash-mob-app-btn" onClick={() => navigate(m.ruta)}>
                      {m.accionRuta && m.accionRuta !== m.ruta ? 'Ver' : 'Abrir'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ══════════════ DRAWER / HOJA INFERIOR "AJUSTAR INICIO" ══════════════ */}
      {typeof document !== 'undefined' && createPortal(
      <div
        className={`dash-drawer-backdrop${catalogOpen ? ' open' : ''}`}
        aria-hidden={!catalogOpen}
        onClick={() => setCatalogOpen(false)}
      >
        <div className="dash-drawer" onClick={(e) => e.stopPropagation()}>
          <div className="dash-sheet-grab" aria-hidden="true" />
          <div className="dash-drawer-head">
            <strong style={{ fontSize: '1.02rem' }}>Ajustar inicio</strong>
            <button type="button" className="btn btn-xs btn-ghost" onClick={() => applyPreset('bento')}>↺ Restablecer</button>
          </div>

          <div className="dash-drawer-scroll">
            <div>
              <div className="dash-pref-label">Qué mostrar</div>
              <div className="dash-pref-card">
                <div className="dash-pref-row">
                  <span>Tarjeta destacada</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={layout.mobile.showHero}
                    className={`dash-switch${layout.mobile.showHero ? ' on' : ''}`}
                    onClick={() => updateMobilePrefs({ showHero: !layout.mobile.showHero })}
                  />
                </div>
                <div className="dash-pref-row">
                  <span>Tareas pendientes</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={layout.mobile.showTasks}
                    className={`dash-switch${layout.mobile.showTasks ? ' on' : ''}`}
                    onClick={() => updateMobilePrefs({ showTasks: !layout.mobile.showTasks })}
                  />
                </div>
                <div className="dash-pref-row">
                  <span>Registros recientes (móvil)</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={layout.mobile.showRecords}
                    className={`dash-switch${layout.mobile.showRecords ? ' on' : ''}`}
                    onClick={() => updateMobilePrefs({ showRecords: !layout.mobile.showRecords })}
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="dash-pref-label">Vista rápida</div>
              <div className="dash-pref-card">
                <div className="dash-pref-row" style={{ flexWrap: 'wrap' }}>
                  <span>Modo</span>
                  <div className="dash-seg">
                    <button type="button" className={layout.presetId !== 'accesos' ? 'active' : ''} onClick={() => applyPreset('bento')}>Panel ideal</button>
                    <button type="button" className={layout.presetId === 'accesos' ? 'active' : ''} onClick={() => applyPreset('accesos')}>Accesos rápidos</button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="dash-pref-label">Indicadores en móvil</div>
              <div className="dash-pref-card">
                <div className="dash-pref-row" style={{ flexWrap: 'wrap' }}>
                  <span>Cantidad</span>
                  <div className="dash-seg">
                    {([2, 4, 6, 0] as const).map((n) => (
                      <button key={n} type="button" className={layout.mobile.maxKpis === n ? 'active' : ''} onClick={() => updateMobilePrefs({ maxKpis: n })}>
                        {n === 0 ? 'Todos' : n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="dash-pref-row" style={{ flexWrap: 'wrap' }}>
                  <span>Vista</span>
                  <div className="dash-seg">
                    <button type="button" className={layout.mobile.kpiLayout === 'grid2' ? 'active' : ''} onClick={() => updateMobilePrefs({ kpiLayout: 'grid2' })}>2 por fila</button>
                    <button type="button" className={layout.mobile.kpiLayout === 'list' ? 'active' : ''} onClick={() => updateMobilePrefs({ kpiLayout: 'list' })}>Lista</button>
                  </div>
                </div>
              </div>
            </div>

            {tanquesDisp.length > 0 && (
              <div>
                <div className="dash-pref-label">Tanques en tarjeta Combustible</div>
                <div className="dash-pref-card">
                  <div className="dash-pref-row" style={{ flexWrap: 'wrap', justifyContent: 'flex-start', gap: '.4rem' }}>
                    {tanquesDisp.map((t) => {
                      const key = `${t.almacen_id}:${t.articulo_id}`;
                      const on = activeTanqueIds.includes(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`dash-preset-pill${on ? ' active' : ''}`}
                          onClick={() => toggleTanqueComb(key)}
                        >
                          {on ? '✓ ' : ''}{t.almacen}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {catalogByMod.map(([label, list]) => (
              <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
                <div className="dash-pref-label" style={{ color: 'var(--primary)', marginBottom: 0 }}>
                  {label}
                </div>
                {list.map((w) => {
                  const vis = !layout.ocultos.includes(w.id);
                  const isP = principalWidget?.id === w.id && w.canPrincipal;
                  return (
                    <div key={w.id} className="dash-blk-card" style={{ opacity: vis ? 1 : 0.72 }}>
                      <div className="dash-blk-top">
                        <div className="dash-blk-name">
                          <span>{w.icon}</span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.titulo}</span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={vis}
                          aria-label={`${vis ? 'Ocultar' : 'Mostrar'} ${w.titulo}`}
                          className={`dash-switch${vis ? ' on' : ''}`}
                          onClick={() => toggleTileVis(w.id)}
                        />
                      </div>
                      {vis && (
                        <div className="dash-blk-actions">
                          {w.canPrincipal ? (
                            <button
                              type="button"
                              className={`btn btn-xs${isP ? ' btn-primary' : ' btn-ghost'}`}
                              onClick={() => setPrincipal(w.id)}
                            >
                              {isP ? '★ Principal' : '☆ Destacar'}
                            </button>
                          ) : (
                            <span className="muted" style={{ fontSize: '.72rem', alignSelf: 'center' }}>Orden</span>
                          )}
                          <button type="button" className="btn btn-xs btn-ghost" onClick={() => moveTile(w.id, -1)} aria-label="Subir">↑ Subir</button>
                          <button type="button" className="btn btn-xs btn-ghost" onClick={() => moveTile(w.id, 1)} aria-label="Bajar">↓ Bajar</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="dash-drawer-foot">
            <button type="button" className="btn btn-primary" style={{ width: '100%', minHeight: 44, fontSize: '.9rem' }} onClick={() => setCatalogOpen(false)}>
              ✓ Listo
            </button>
          </div>
        </div>
      </div>,
      document.body,
      )}

      <Visor
        abierto={informe !== null}
        onCerrar={() => setInforme(null)}
        blob={informe?.blob ?? null}
        nombreArchivo={informe?.nombre ?? ''}
        titulo={
          informe?.nombre.startsWith('informe-general')
            ? 'Informe General de Despachos, Traslados y Notas de Despacho'
            : 'Informe de despachos y ventas'
        }
      />
    </div>
  );
}
