/* ============================================================
   La Cantera · Retenciones · Devoluciones Pendientes (Reintegros Post-Pago)
   MINERIA INTERNACIONAL TS, C.A. (RIF: J-50209170-0)

   Módulo dedicado al seguimiento y cobranza de retenciones emitidas
   sobre compras u órdenes que ya fueron canceladas al 100% al proveedor.
   El proveedor debe reembolsar el monto retenido a banco o caja.
   ============================================================ */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/shared/lib/supabase';
import { Modal } from '@/shared/ui/Modal';
import { toast } from '@/shared/ui/Toast';
import { EMPRESA_NOMBRE } from '@/shared/lib/empresa';
import { todasLasFilas } from '@/shared/lib/todasLasFilas';
import { useRealtime } from '@/shared/lib/useRealtime';
import { RegistrarAvisoReintegroProveedor, VerAvisoReintegroProveedor, type AvisoReintegroProveedor } from './AvisoReintegroProveedor';
import { MensajeCobroReintegroModal } from './MensajeCobroReintegroModal';
import { descargarCsv, reporteExcel, type CabeceraReporte } from './reportesRetencionesArchivos';
import type { TablaReporte } from './reportesRetenciones';

export const bs = (n: number) =>
  'Bs ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const usd = (n: number) =>
  '$ ' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function calcularDiasEspera(fechaStr?: string | null): number {
  if (!fechaStr || typeof fechaStr !== 'string') return 0;
  const limpio = fechaStr.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpio)) return 0;
  const anio = parseInt(limpio.slice(0, 4), 10);
  if (anio < 2020 || anio > 2050) return 0;
  const fechaMs = new Date(limpio + 'T12:00:00Z').getTime();
  if (isNaN(fechaMs)) return 0;
  const hoyMs = Date.now();
  if (fechaMs > hoyMs) return 0;
  return Math.floor((hoyMs - fechaMs) / 86400000);
}

export interface ReintegroItemFila {
  id: string;
  ordenId?: string | null;
  codigoOc?: string | null;
  numeroComprobante?: string | null;
  proveedor: string;
  proveedorRif?: string | null;
  proveedorTelefono?: string | null;
  facturas: string[];
  fechaEmision: string;
  fechaReintegro?: string | null;
  moneda: string;
  montoBs: number;
  montoUsd?: number | null;
  tipoRetencion: string;
  estado: 'esperando_reintegro' | 'reintegrado';
  aviso?: AvisoReintegroProveedor | null;
  diasEspera: number;
  empresaId?: string | null;
}

export interface ReintegrosPendientesViewProps {
  empresaId?: string | null;
  empresaNombre?: string;
  canWrite: boolean;
  actorName?: string | null;
  desdeCompras?: boolean;
  modoReporte?: boolean;
}

export function ReintegrosPendientesView({
  empresaId,
  empresaNombre,
  canWrite,
  desdeCompras = false,
  modoReporte = false,
}: ReintegrosPendientesViewProps) {
  const [cargando, setCargando] = useState(true);
  const [filas, setFilas] = useState<ReintegroItemFila[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'esperando_reintegro' | 'reintegrado' | 'todas'>(modoReporte ? 'todas' : 'esperando_reintegro');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  // Modal para registrar reintegro
  const [detalleId, setDetalleId] = useState<string | null>(null);
  const detalleItem = filas.find((r) => r.id === detalleId) ?? null;
  const [modalItem, setModalItem] = useState<ReintegroItemFila | null>(null);
  const [cobroItem, setCobroItem] = useState<ReintegroItemFila | null>(null);
  const [errorCarga, setErrorCarga] = useState('');
  const [exportando, setExportando] = useState(false);

  const esMits = !empresaId || empresaId === 'empresa-mits' || empresaId === 'empresa-lacantera' || empresaId === 'empresa-golden-touch';

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      setErrorCarga('');
      const reintegros = await todasLasFilas<{ registro: {
        id: string; datos: Partial<ReintegroItemFila>; monto_bs: number;
        fecha_reintegro: string | null; aviso_compras: AvisoReintegroProveedor | null;
      } }>((inicio, fin) => supabase.rpc('listar_seguimiento_reintegros', { p_desde_compras: desdeCompras })
        .order('registrado_en', { ascending: false }).order('id').range(inicio, fin));
      setFilas(reintegros.map(({ registro: item }): ReintegroItemFila => {
        const datos = item.datos as Partial<ReintegroItemFila>;
        return {
          ...datos,
          id: item.id,
          proveedor: datos.proveedor || 'Proveedor',
          facturas: (datos.facturas ?? []).filter(Boolean),
          fechaEmision: datos.fechaEmision ?? '',
          moneda: datos.moneda ?? 'Bs',
          tipoRetencion: datos.tipoRetencion ?? 'Retención',
          montoBs: Number(item.monto_bs),
          fechaReintegro: item.fecha_reintegro,
          aviso: item.aviso_compras,
          diasEspera: calcularDiasEspera(datos.fechaEmision),
          estado: item.fecha_reintegro ? 'reintegrado' : 'esperando_reintegro',
        };
      }));
    } catch (e) {
      setErrorCarga(e instanceof Error ? e.message : 'No se pudieron consultar los reintegros.');
    } finally {
      setCargando(false);
    }
  }, [desdeCompras]);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);
  useRealtime(['retencion_reintegros'], () => { void cargarDatos(); });

  // Filtrado por empresa actual + filtros de cabecera
  const coincidencias = useMemo(() => {
    return filas.filter((f) => {
      if (esMits) {
        if (f.empresaId && f.empresaId !== 'empresa-mits' && f.empresaId !== 'empresa-lacantera' && f.empresaId !== 'empresa-golden-touch') {
          return false;
        }
      } else {
        if (f.empresaId !== empresaId) {
          return false;
        }
      }

      if (desde && f.fechaEmision && f.fechaEmision < desde) return false;
      if (hasta && f.fechaEmision && f.fechaEmision > hasta) return false;

      if (busqueda.trim()) {
        const q = busqueda.trim().toLowerCase();
        const enOc = (f.codigoOc ?? '').toLowerCase().includes(q);
        const enComp = (f.numeroComprobante ?? '').toLowerCase().includes(q);
        const enProv = f.proveedor.toLowerCase().includes(q);
        const enRif = (f.proveedorRif ?? '').toLowerCase().includes(q);
        const enFact = f.facturas.some((x) => x.toLowerCase().includes(q));
        if (!enOc && !enComp && !enProv && !enRif && !enFact) return false;
      }

      return true;
    });
  }, [filas, esMits, empresaId, desde, hasta, busqueda]);
  const filtradas = coincidencias.filter((fila) => filtroEstado === 'todas' || fila.estado === filtroEstado);

  // Indicadores de resumen
  const kpis = useMemo(() => {
    const pendientes = coincidencias.filter((f) => f.estado === 'esperando_reintegro');
    const reintegradas = coincidencias.filter((f) => f.estado === 'reintegrado');

    const totalBsPendiente = pendientes.reduce((acc, f) => acc + (f.montoBs || 0), 0);
    const totalUsdPendiente = pendientes.reduce((acc, f) => acc + (f.montoUsd || 0), 0);

    const totalBsCobrado = reintegradas.reduce((acc, f) => acc + (f.montoBs || 0), 0);
    const totalUsdCobrado = reintegradas.reduce((acc, f) => acc + (f.montoUsd || 0), 0);

    const promedioDias = pendientes.length
      ? Math.round(pendientes.reduce((acc, f) => acc + f.diasEspera, 0) / pendientes.length)
      : 0;

    return {
      pendientesCount: pendientes.length,
      totalBsPendiente,
      totalUsdPendiente,
      reintegradasCount: reintegradas.length,
      totalBsCobrado,
      totalUsdCobrado,
      promedioDias,
    };
  }, [coincidencias]);

  async function exportar(tipo: 'pdf' | 'excel' | 'csv') {
    setExportando(true);
    try {
      const tabla: TablaReporte = {
        encabezados: ['OC / SV', 'Comprobante', 'Proveedor', 'RIF / CI', 'Factura', 'Emisión', 'Recepción', 'Monto (Bs)', 'Estatus'],
        filas: filtradas.map((r) => [
          r.codigoOc || 'S/N', r.numeroComprobante || '—', r.proveedor, r.proveedorRif || '—',
          r.facturas.join(', ') || '—', r.fechaEmision || '—', r.fechaReintegro || '—',
          r.montoBs, r.estado === 'reintegrado' ? 'Reintegrado' : r.aviso?.recibido === false ? 'No recibido' : 'Pendiente',
        ]),
        numeros: [7], totales: [],
      };
      const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' }).format(new Date());
      const nombreEmpresa = empresaNombre || EMPRESA_NOMBRE;
      const pendiente = filtradas.filter((fila) => fila.estado === 'esperando_reintegro');
      const recibido = filtradas.filter((fila) => fila.estado === 'reintegrado');
      const saldoPendiente = pendiente.reduce((total, fila) => total + fila.montoBs, 0);
      const saldoRecibido = recibido.reduce((total, fila) => total + fila.montoBs, 0);
      const cabecera: CabeceraReporte = {
        orientacion: 'horizontal',
        titulo: filtroEstado === 'reintegrado' ? 'Histórico de reintegros' : 'Reintegro de proveedores',
        rango: { desde, hasta },
        filtros: [filtroEstado === 'todas' ? 'Todos los estados' : filtroEstado === 'reintegrado' ? 'Reintegrados' : 'Pendientes', busqueda.trim()].filter(Boolean).join(' · '),
        registros: filtradas.length,
        totales: { retenidoBs: saldoPendiente + saldoRecibido, sinTasa: 0, porMoneda: [] },
      };
      if (tipo === 'excel') await reporteExcel(tabla, cabecera);
      else if (tipo === 'csv') descargarCsv(tabla, cabecera);
      else {
        const { abrirPdfReintegros } = await import('./reintegrosProveedoresPdf');
        await abrirPdfReintegros({
          tabla, idxStatus: 8,
          titulo: `${cabecera.titulo} · ${nombreEmpresa}`,
          subtitulo: [desde && `Desde ${desde}`, hasta && `Hasta ${hasta}`, `${filtradas.length} registro(s)`, cabecera.filtros].filter(Boolean).join(' · '),
          archivo: `reintegros-por-proveedores-${hoy}.pdf`,
          totales: {
            cantidad: filtradas.length, pendiente: pendiente.length, reintegrada: recibido.length,
            total: bs(saldoPendiente + saldoRecibido), saldoPendiente: bs(saldoPendiente), saldoReintegrado: bs(saldoRecibido),
          },
        });
      }
    } catch {
      toast('No se pudo generar el reporte de reintegros.', 'error');
    } finally {
      setExportando(false);
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {/* ── Banner explicativo normativo / operativo (Paleta Tierra) ── */}
      <div
        style={{
          display: 'flex',
          gap: '.85rem',
          alignItems: 'flex-start',
          padding: '1rem 1.25rem',
          borderRadius: '6px',
          background: 'rgba(217, 119, 6, 0.08)',
          border: '1.5px solid rgba(217, 119, 6, 0.35)',
        }}
      >
        <div style={{ fontSize: '1.4rem', lineHeight: 1 }}>⚠️</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '.92rem', color: '#fbbf24', marginBottom: '.25rem' }}>
            Devoluciones pendientes de proveedores (Reintegros post-pago)
          </div>
          <div style={{ fontSize: '.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>
            Retenciones emitidas después de pagar la compra o servicio. Registra la recepción y sus soportes para dejar constancia en el historial.
          </div>
        </div>
      </div>

      {/* ── KPI Cards de Gestión ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '.75rem',
        }}
      >
        <div className="card" style={{ padding: '.85rem 1rem', borderLeft: '4px solid #d97706', borderRadius: '6px' }}>
          <div className="muted" style={{ fontSize: '.76rem', fontWeight: 600, textTransform: 'uppercase' }}>
            Por Recuperar (Pendientes)
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f59e0b', marginTop: '.2rem' }}>
            {bs(kpis.totalBsPendiente)}
          </div>
          <div style={{ fontSize: '.74rem', color: '#94a3b8', marginTop: '.15rem' }}>
            {kpis.pendientesCount} comprobante(s) en espera {kpis.totalUsdPendiente > 0 && `· ${usd(kpis.totalUsdPendiente)}`}
          </div>
        </div>

        <div className="card" style={{ padding: '.85rem 1rem', borderLeft: '4px solid #22c55e', borderRadius: '6px' }}>
          <div className="muted" style={{ fontSize: '.76rem', fontWeight: 600, textTransform: 'uppercase' }}>
            Reintegrados
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#22c55e', marginTop: '.2rem' }}>
            {bs(kpis.totalBsCobrado)}
          </div>
          <div style={{ fontSize: '.74rem', color: '#94a3b8', marginTop: '.15rem' }}>
            {kpis.reintegradasCount} reembolso(s) registrados
          </div>
        </div>

        <div className="card" style={{ padding: '.85rem 1rem', borderLeft: '4px solid #b45309', borderRadius: '6px' }}>
          <div className="muted" style={{ fontSize: '.76rem', fontWeight: 600, textTransform: 'uppercase' }}>
            Tiempo Promedio en Espera
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fbbf24', marginTop: '.2rem' }}>
            {kpis.promedioDias} {kpis.promedioDias === 1 ? 'día' : 'días'}
          </div>
          <div style={{ fontSize: '.74rem', color: '#94a3b8', marginTop: '.15rem' }}>
            Desde la emisión de la orden o comprobante
          </div>
        </div>
      </div>

      {/* ── Barra de filtros y búsqueda ── */}
      <div
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '.6rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '.65rem .85rem',
          borderRadius: '6px',
        }}
      >
        <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap', flex: '1 1 320px' }}>
          <input
            className="input"
            style={{ minWidth: '220px', flex: 1, borderRadius: '6px' }}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por OC, comprobante, proveedor o factura…"
          />

          <div className="view-toggle" style={{ margin: 0 }}>
            <button
              type="button"
              className={filtroEstado === 'esperando_reintegro' ? 'active' : ''}
              onClick={() => setFiltroEstado('esperando_reintegro')}
            >
              Pendientes ({kpis.pendientesCount})
            </button>
            <button
              type="button"
              className={filtroEstado === 'reintegrado' ? 'active' : ''}
              onClick={() => setFiltroEstado('reintegrado')}
            >
              Histórico de reintegrados ({kpis.reintegradasCount})
            </button>
            <button
              type="button"
              className={filtroEstado === 'todas' ? 'active' : ''}
              onClick={() => setFiltroEstado('todas')}
            >
              Todos ({filas.length})
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'nowrap' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '.35rem',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              padding: '4px 8px',
            }}
          >
            <span style={{ fontSize: '.76rem', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>
              📅 Rango:
            </span>
            <input
              type="date"
              className="input sm"
              style={{
                width: '130px',
                padding: '2px 6px',
                fontSize: '.78rem',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                background: 'rgba(0, 0, 0, 0.25)',
                borderRadius: '4px',
              }}
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              title="Fecha inicial de emisión"
              aria-label="Desde fecha de emisión"
            />
            <span style={{ fontSize: '.76rem', color: 'var(--text-muted)' }}>–</span>
            <input
              type="date"
              className="input sm"
              style={{
                width: '130px',
                padding: '2px 6px',
                fontSize: '.78rem',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                background: 'rgba(0, 0, 0, 0.25)',
                borderRadius: '4px',
              }}
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              title="Fecha final de emisión"
              aria-label="Hasta fecha de emisión"
            />
            {(desde || hasta) && (
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={() => { setDesde(''); setHasta(''); }}
                title="Limpiar rango de fechas"
                style={{ padding: '2px 6px', fontSize: '.72rem', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            )}
          </div>
          {busqueda && (
            <button
              type="button"
              className="btn btn-xs btn-ghost"
              onClick={() => setBusqueda('')}
              title="Limpiar búsqueda"
              style={{ fontSize: '.74rem' }}
            >
              Limpiar búsqueda
            </button>
          )}
        </div>
      </div>

      {/* ── Tabla de Reintegros ── */}
      {errorCarga && <p role="alert">{errorCarga} <button type="button" className="btn btn-ghost" onClick={() => void cargarDatos()}>Reintentar</button></p>}
      {!cargando && !errorCarga && (modoReporte || filtroEstado === 'reintegrado') && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem', justifyContent: 'flex-end' }}>
          {(modoReporte ? ['pdf', 'excel', 'csv'] as const : ['pdf'] as const).map((tipo) => <button key={tipo}
            type="button" className="btn btn-primary" onClick={() => void exportar(tipo)} disabled={exportando}>
            {exportando ? 'Generando…' : tipo === 'pdf' && filtroEstado === 'reintegrado' ? 'PDF del histórico' : tipo.toUpperCase()}
          </button>)}
        </div>
      )}
      {cargando ? (
        <div className="card text-center" style={{ padding: '2.5rem', borderRadius: '6px' }}>
          <p className="muted">Consultando reintegros de retenciones post-pago…</p>
        </div>
      ) : filtradas.length === 0 ? (
        <div
          className="card text-center"
          style={{
            padding: '3rem 1.5rem',
            border: '1.5px dashed var(--border)',
            background: 'rgba(255, 255, 255, 0.01)',
            borderRadius: '6px',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '.6rem' }}>✅</div>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#f8fafc' }}>
            No hay reintegros {filtroEstado === 'esperando_reintegro' ? 'pendientes de cobro' : 'para mostrar'}
          </div>
          <p className="muted" style={{ maxWidth: '420px', margin: '.4rem auto 0', fontSize: '.82rem' }}>
            {filtroEstado === 'esperando_reintegro'
              ? 'Todos los proveedores con retenciones emitidas post-pago han devuelto los importes correspondientes.'
              : 'No se encontraron registros con los filtros seleccionados.'}
          </p>
        </div>
      ) : (
        <div className="table-responsive card" style={{ padding: 0, overflow: 'hidden', borderRadius: '6px' }}>
          <table className="table" style={{ margin: 0, width: '100%', fontSize: '.82rem' }}>
            <thead style={{ background: 'rgba(255, 255, 255, 0.03)', borderBottom: '1px solid var(--border)' }}>
              <tr>
                <th style={{ padding: '.65rem .85rem' }}>Comprobante / OC</th>
                <th style={{ padding: '.65rem .85rem' }}>Proveedor / Contacto</th>
                <th style={{ padding: '.65rem .85rem' }}>Factura</th>
                <th style={{ padding: '.65rem .85rem' }}>Emisión</th>
                <th style={{ padding: '.65rem .85rem', textAlign: 'right' }}>Por Reintegrar</th>
                <th style={{ padding: '.65rem .85rem', textAlign: 'center' }}>Espera</th>
                <th style={{ padding: '.65rem .85rem', textAlign: 'center' }}>Estatus</th>
                <th style={{ padding: '.65rem .85rem', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map((item) => {
                const esPendiente = item.estado === 'esperando_reintegro';
                const badgeColor = item.diasEspera >= 15 ? '#ef4444' : item.diasEspera >= 7 ? '#d97706' : '#22c55e';
                const badgeBg = item.diasEspera >= 15 ? 'rgba(239, 68, 68, 0.15)' : item.diasEspera >= 7 ? 'rgba(217, 119, 6, 0.15)' : 'rgba(34, 197, 94, 0.15)';

                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)', background: !esPendiente ? 'rgba(34, 197, 94, 0.02)' : 'transparent' }}>
                    <td style={{ padding: '.65rem .85rem', verticalAlign: 'middle' }}>
                      <div className="mono font-semibold" style={{ color: 'var(--text)' }}>
                        {item.ordenId && item.codigoOc ? <a href={`#/app/pedidos?detalle=${encodeURIComponent(item.ordenId)}`} target="_blank" rel="noopener noreferrer">{item.codigoOc}</a> : item.codigoOc || 'S/N'}
                      </div>
                      {item.numeroComprobante && (
                        <div style={{ fontSize: '.72rem', color: '#94a3b8' }}>
                          Comp: <span className="mono">{item.numeroComprobante}</span>
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '.65rem .85rem', verticalAlign: 'middle' }}>
                      <div style={{ fontWeight: 600, color: '#f8fafc' }}>{item.proveedor}</div>
                      {item.proveedorRif && (
                        <div className="muted mono" style={{ fontSize: '.74rem' }}>{item.proveedorRif}</div>
                      )}
                    </td>

                    <td style={{ padding: '.65rem .85rem', verticalAlign: 'middle' }}>
                      {item.facturas.length ? (
                        item.facturas.map((fc) => (
                          <span key={fc} className="mono" style={{ fontSize: '.76rem', background: 'rgba(255,255,255,0.04)', padding: '2px 5px', borderRadius: '4px', marginRight: '4px' }}>
                            {fc}
                          </span>
                        ))
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>

                    <td style={{ padding: '.65rem .85rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                      <span className="muted">{item.fechaEmision}</span>
                    </td>

                    <td style={{ padding: '.65rem .85rem', textAlign: 'right', verticalAlign: 'middle' }}>
                      <div style={{ fontWeight: 700, color: esPendiente ? '#d97706' : '#22c55e', fontSize: '.9rem' }}>
                        {bs(item.montoBs)}
                      </div>
                      {item.montoUsd != null && item.montoUsd > 0 && (
                        <div style={{ fontSize: '.72rem', color: '#94a3b8' }}>
                          {usd(item.montoUsd)}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '.65rem .85rem', textAlign: 'center', verticalAlign: 'middle' }}>
                      {esPendiente ? (
                        <span
                          style={{
                            fontSize: '.72rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            color: badgeColor,
                            background: badgeBg,
                            border: `1px solid ${badgeColor}`,
                          }}
                        >
                          {item.diasEspera} {item.diasEspera === 1 ? 'día' : 'días'}
                        </span>
                      ) : (
                        <span className="muted" style={{ fontSize: '.74rem' }}>—</span>
                      )}
                    </td>

                    <td style={{ padding: '.65rem .85rem', textAlign: 'center', verticalAlign: 'middle' }}>
                      {esPendiente ? (
                        <span style={{ fontSize: '.74rem', color: '#d97706', background: 'rgba(217, 119, 6, 0.1)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                          {item.aviso?.recibido === false ? 'No recibido' : 'Esperando'}
                        </span>
                      ) : (
                        <div>
                          <span style={{ fontSize: '.74rem', color: '#22c55e', background: 'rgba(34, 197, 94, 0.1)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                            Reintegrado
                          </span>
                          {item.fechaReintegro && <small className="muted">{item.fechaReintegro}</small>}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '.65rem .85rem', textAlign: 'right', verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', gap: '.35rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        {item.aviso && <VerAvisoReintegroProveedor aviso={item.aviso} />}
                        {!modoReporte && canWrite && esPendiente && (
                          <button
                            type="button"
                            className="btn btn-xs btn-primary"
                            onClick={() => setModalItem(item)}
                            title="Registrar recepción del reintegro"
                          >
                            Registrar recepción
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-xs btn-ghost"
                          onClick={() => setDetalleId(item.id)}
                        >
                          Ver detalle del reintegro
                        </button>

                        <button
                          type="button"
                          className="btn btn-xs btn-ghost"
                          onClick={() => setCobroItem(item)}
                          disabled={!esPendiente || modoReporte}
                          title="Vista previa del mensaje de cobro"
                        >
                          💬 Cobro
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {detalleItem && (
        <Modal
          title={`Reintegro · ${detalleItem.codigoOc || detalleItem.facturas.join(', ') || detalleItem.proveedor}`}
          onClose={() => setDetalleId(null)}
          footer={<button type="button" className="btn btn-ghost" onClick={() => setDetalleId(null)}>Cerrar</button>}
        >
          <p><strong>{detalleItem.proveedor}</strong> {detalleItem.proveedorRif}</p>
          <dl style={{ display: 'grid', gridTemplateColumns: 'minmax(100px, 1fr) 2fr', gap: '.65rem' }}>
            <dt>Estado</dt><dd>{detalleItem.estado === 'reintegrado' ? 'Reintegro recibido' : 'Pendiente de recibir reintegro'}</dd>
            <dt>Factura(s)</dt><dd>{detalleItem.facturas.join(', ') || 'Sin número'}</dd>
            <dt>Comprobante fiscal</dt><dd>{detalleItem.numeroComprobante || 'Sin número'}</dd>
            <dt>Emisión</dt><dd>{detalleItem.fechaEmision || '—'}</dd>
            <dt>Importe por recuperar</dt><dd>{bs(detalleItem.montoBs)}{detalleItem.montoUsd ? ` · ${usd(detalleItem.montoUsd)}` : ''}</dd>
            <dt>Fecha del ingreso</dt><dd>{detalleItem.fechaReintegro || 'Todavía sin ingreso confirmado'}</dd>
          </dl>
          {detalleItem.aviso && <VerAvisoReintegroProveedor aviso={detalleItem.aviso} />}
        </Modal>
      )}

      {modalItem && <RegistrarAvisoReintegroProveedor
        id={modalItem.id} proveedor={modalItem.proveedor} monto={bs(modalItem.montoBs)}
        onClose={() => setModalItem(null)} onSaved={() => { setModalItem(null); void cargarDatos(); }} />}
      {cobroItem && <MensajeCobroReintegroModal
        cobro={{ empresa: empresaNombre || EMPRESA_NOMBRE, empresaIdFiscal: esMits ? 'empresa-mits' : cobroItem.empresaId, proveedor: cobroItem.proveedor,
          codigoOc: cobroItem.codigoOc, numeroComprobante: cobroItem.numeroComprobante, facturas: cobroItem.facturas,
          monto: bs(cobroItem.montoBs), diasEspera: cobroItem.diasEspera }}
        onClose={() => setCobroItem(null)} />}
    </div>
  );
}
