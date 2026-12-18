/* ============================================================
   La Cantera · Salidas y Traslados · Reporte Dinámico
   Unifica solicitudes de salida, traslados y movimientos del libro
   de inventario con filtros por tipo, estado, almacén, área y actor.
   ============================================================ */

import { supabase } from '@/lib/supabase';
import {
  grupoEnCorto,
  type GrupoDeSalida,
  type Movimiento,
  type Traslado,
} from '@/lib/api/inventario';
import {
  ESTADO_DE_SOLICITUD,
  TIPOS_DE_SALIDA,
  type SolicitudDeSalida,
} from '@/lib/api/salidas';
import { rpc } from '@/lib/api/rpc';
import {
  fechaDiaVE,
  fechaDisplayVE,
  type ConfigReporteDinamico,
  type FilaDinamica,
} from '@/shared/lib/reporteDinamicoGenerico';

const TIPOS_MOVIMIENTO = [...TIPOS_DE_SALIDA, 'TRANSFERENCIA_SALIDA', 'TRANSFERENCIA_ENTRADA'];

function nombrePersona(id: string | null | undefined, perfilesMap: Map<string, string>): string {
  if (!id) return 'Sistema';
  return perfilesMap.get(id) || 'Usuario';
}

function etiquetaDestinoSolicitud(s: SolicitudDeSalida, gruposMap: Map<number, string>): string {
  if (s.destino_externo?.trim()) return s.destino_externo.trim();
  if (s.grupo_id != null && gruposMap.has(s.grupo_id)) return gruposMap.get(s.grupo_id)!;
  return s.almacen?.nombre || 'Sin destino';
}

function etiquetaDestinoMovimiento(m: Movimiento, gruposMap: Map<number, string>): string {
  const gId = (m as Movimiento & { grupo_id?: number | null }).grupo_id;
  const ext = (m as Movimiento & { destino_externo?: string | null }).destino_externo;
  if (ext?.trim()) return ext.trim();
  if (gId != null && gruposMap.has(gId)) return gruposMap.get(gId)!;
  return m.almacen?.nombre || 'Almacén';
}

export const CONFIG_REPORTE_SALIDAS: ConfigReporteDinamico = {
  titulo: '📊 Reporte dinámico · Salidas y Traslados',
  subtitulo: 'Solicitudes de salida, traslados entre almacenes y movimientos ejecutados',
  nombreArchivo: 'salidas-traslados-dinamico',
  conRangoFechas: true,
  tituloGrupo: 'Unidad / Destino',
  columnas: [
    { key: 'fecha', label: 'Fecha', defecto: true },
    { key: 'tipo', label: 'Tipo', defecto: true },
    { key: 'codigo', label: 'Código / Nota', defecto: true },
    { key: 'material', label: 'Material / Detalle', defecto: true },
    { key: 'cantidad', label: 'Cantidad', defecto: true, align: 'right' },
    { key: 'unidad', label: 'Unidad / Destino', defecto: true },
    { key: 'almacen', label: 'Almacén', defecto: false },
    { key: 'solicitante', label: 'Solicitante / Actor', defecto: true },
    { key: 'estado', label: 'Estado', defecto: true },
  ],
  filtros: [
    { key: 'tipo', label: 'Tipo de operación', placeholder: 'Todos los tipos…' },
    { key: 'estado', label: 'Estado', placeholder: 'Todos los estados…' },
    { key: 'unidad', label: 'Unidad / Destino', placeholder: 'Todas las unidades…' },
    { key: 'solicitante', label: 'Solicitante / Actor', placeholder: 'Todos los usuarios…' },
  ],
  cargarFilas: async (): Promise<FilaDinamica[]> => {
    const [solsRes, trasRes, movsRes, gruposRes, perfRes] = await Promise.all([
      supabase
        .from('solicitudes_salida')
        .select('*, almacen:almacenes(nombre), renglones:solicitud_salida_renglones(*, articulo:articulos(codigo, nombre, unidad))')
        .order('pedida_en', { ascending: false })
        .limit(1000)
        .then((r) => (r.error ? [] : (r.data as SolicitudDeSalida[]))),
      supabase
        .from('v_traslados')
        .select('*')
        .order('solicitado_en', { ascending: false })
        .limit(1000)
        .then((r) => (r.error ? [] : (r.data as Traslado[]))),
      supabase
        .from('inventario_movimientos')
        .select('*, almacen:almacenes(nombre), articulo:articulos(codigo, nombre)')
        .in('tipo', TIPOS_MOVIMIENTO)
        .order('registrado_en', { ascending: false })
        .limit(1000)
        .then((r) => (r.error ? [] : (r.data as Movimiento[]))),
      rpc<GrupoDeSalida[]>('grupos_de_salida', {}).catch(() => [] as GrupoDeSalida[]),
      supabase
        .from('perfiles')
        .select('id, nombre')
        .then((r) => (r.error ? [] : (r.data as Array<{ id: string; nombre: string }>))),
    ]);

    const gruposMap = new Map<number, string>(gruposRes.map((g) => [g.id, grupoEnCorto(g)]));
    const perfilesMap = new Map<string, string>(perfRes.map((p) => [p.id, p.nombre]));
    const rows: FilaDinamica[] = [];

    for (const s of solsRes) {
      const unidad = etiquetaDestinoSolicitud(s, gruposMap);
      const solicitante = nombrePersona(s.pedida_por, perfilesMap);
      const estadoTxt = ESTADO_DE_SOLICITUD[s.estado]?.texto ?? s.estado;
      const renglones = s.renglones ?? [];
      const itemsTxt = renglones.length
        ? renglones.map((r) => `${r.articulo?.nombre || 'Ítem'} (${r.cantidad} ${r.articulo?.unidad || ''})`.trim()).join(', ')
        : (s.motivo || '—');
      const totalCant = renglones.reduce((acc, r) => acc + (Number(r.cantidad) || 0), 0);

      rows.push({
        id: `sol-${s.id}`,
        fechaDia: fechaDiaVE(s.pedida_en),
        grupo: unidad,
        valores: {
          fecha: fechaDisplayVE(s.pedida_en),
          tipo: 'Solicitud Salida',
          codigo: s.nota_salida ? `${s.numero} · ${s.nota_salida}` : s.numero,
          material: itemsTxt,
          cantidad: totalCant ? totalCant.toLocaleString('es-VE', { maximumFractionDigits: 2 }) : '—',
          unidad,
          almacen: s.almacen?.nombre || '—',
          solicitante,
          estado: estadoTxt,
        },
        filtros: {
          tipo: 'Solicitud Salida',
          estado: estadoTxt,
          unidad,
          solicitante,
        },
        textoBusqueda: `${s.numero} ${s.nota_salida ?? ''} ${s.motivo ?? ''} ${itemsTxt}`,
      });
    }

    for (const t of trasRes) {
      const unidad = t.destino || 'Sin destino';
      const solicitante = (t.solicitado_por_nombre || 'Usuario').trim();
      const artTxt = t.articulo_codigo ? `${t.articulo || 'Artículo'} (${t.articulo_codigo})` : (t.articulo || 'Artículo');
      const cant = Number(t.cantidad) || 0;

      rows.push({
        id: `tras-${t.id}`,
        fechaDia: fechaDiaVE(t.solicitado_en || t.fecha),
        grupo: unidad,
        valores: {
          fecha: fechaDisplayVE(t.solicitado_en || t.fecha),
          tipo: 'Traslado',
          codigo: t.numero,
          material: artTxt,
          cantidad: `${cant.toLocaleString('es-VE', { maximumFractionDigits: 2 })}${t.unidad ? ` ${t.unidad}` : ''}`,
          unidad,
          almacen: t.origen ? `${t.origen} → ${unidad}` : unidad,
          solicitante,
          estado: t.estado,
        },
        filtros: {
          tipo: 'Traslado',
          estado: t.estado,
          unidad,
          solicitante,
        },
        textoBusqueda: `${t.numero} ${t.motivo ?? ''} ${artTxt}`,
      });
    }

    for (const m of movsRes) {
      const esTraslado = m.tipo.startsWith('TRANSFERENCIA');
      const tipo = esTraslado ? 'Movimiento Traslado' : 'Salida Material';
      const unidad = etiquetaDestinoMovimiento(m, gruposMap);
      const solicitante = nombrePersona(m.registrado_por, perfilesMap);
      const prod = m.articulo
        ? `${m.articulo.nombre}${m.articulo.codigo ? ` (${m.articulo.codigo})` : ''}`
        : 'Artículo';
      const cant = Math.abs(Number(m.cantidad) || 0);

      rows.push({
        id: `mov-${m.id}`,
        fechaDia: fechaDiaVE(m.registrado_en || m.fecha),
        grupo: unidad,
        valores: {
          fecha: fechaDisplayVE(m.registrado_en || m.fecha),
          tipo,
          codigo: m.nota_salida || m.numero,
          material: prod,
          cantidad: `${cant.toLocaleString('es-VE', { maximumFractionDigits: 2 })}${m.unidad ? ` ${m.unidad}` : ''}`,
          unidad,
          almacen: m.almacen?.nombre || '—',
          solicitante,
          estado: 'Ejecutado',
        },
        filtros: {
          tipo,
          estado: 'Ejecutado',
          unidad,
          solicitante,
        },
        textoBusqueda: `${m.numero} ${m.nota_salida ?? ''} ${m.nota ?? ''} ${prod}`,
      });
    }

    rows.sort((a, b) => (b.fechaDia || '').localeCompare(a.fechaDia || ''));
    return rows;
  },
  resumirKpis: (filas) => {
    const sols = filas.filter((f) => f.filtros?.tipo === 'Solicitud Salida').length;
    const tras = filas.filter((f) => (f.filtros?.tipo ?? '').includes('Traslado')).length;
    const unidades = new Set(filas.map((f) => f.filtros?.unidad).filter(Boolean)).size;
    return [
      { label: 'Total registros', value: String(filas.length) },
      { label: 'Solicitudes', value: String(sols) },
      { label: 'Traslados', value: String(tras) },
      { label: 'Unidades / Destinos', value: String(unidades) },
    ];
  },
};
