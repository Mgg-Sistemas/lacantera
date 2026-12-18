/* ============================================================
   La Cantera · Asignaciones · Reporte Dinámico
   Consulta herramientas, equipos y dotación asignados por
   trabajador, departamento, categoría, almacén y estado.
   ============================================================ */

import { supabase } from '@/lib/supabase';
import { type Asignacion } from '@/lib/api/asignaciones';
import { desenvolver } from '@/lib/api/rpc';
import {
  fechaDiaVE,
  fechaDisplayVE,
  type ConfigReporteDinamico,
  type FilaDinamica,
} from '@/shared/lib/reporteDinamicoGenerico';

function fmtUsd(n: number): string {
  return `$ ${Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function etiquetaEstadoAsignacion(estado: Asignacion['estado']): string {
  const mapa: Record<Asignacion['estado'], string> = {
    ASIGNADA: 'Vigente / Asignada',
    DEVUELTA: 'Devuelta',
    PERDIDA: 'Perdida',
    DANADA: 'Dañada',
    REPUESTA: 'Repuesta',
  };
  return mapa[estado] ?? estado;
}

export const CONFIG_REPORTE_ASIGNACIONES: ConfigReporteDinamico = {
  titulo: '📊 Reporte dinámico · Asignaciones',
  subtitulo: 'Herramientas, equipos y dotación entregada por trabajador, departamento y estado',
  nombreArchivo: 'asignaciones-dinamico',
  conRangoFechas: true,
  tituloGrupo: 'Trabajador',
  columnas: [
    { key: 'fecha', label: 'Fecha entrega', defecto: true },
    { key: 'numero', label: 'Nro.', defecto: true },
    { key: 'empleado', label: 'Trabajador', defecto: true },
    { key: 'departamento', label: 'Departamento / Cargo', defecto: true },
    { key: 'clase', label: 'Tipo', defecto: true },
    { key: 'categoria', label: 'Categoría', defecto: true },
    { key: 'articulo', label: 'Artículo', defecto: true },
    { key: 'almacen', label: 'Almacén', defecto: false },
    { key: 'cantidad', label: 'Cant.', defecto: true, align: 'right' },
    { key: 'costo', label: 'Costo (USD)', defecto: false, align: 'right' },
    { key: 'estado', label: 'Estado', defecto: true },
  ],
  filtros: [
    { key: 'empleado', label: 'Trabajador', placeholder: 'Todos los trabajadores…' },
    { key: 'departamento', label: 'Departamento', placeholder: 'Todos los departamentos…' },
    { key: 'clase', label: 'Tipo (Dotación / Asignación)', placeholder: 'Todos…' },
    { key: 'categoria', label: 'Categoría', placeholder: 'Todas las categorías…' },
    { key: 'estado', label: 'Estado', placeholder: 'Todos los estados…' },
  ],
  cargarFilas: async (): Promise<FilaDinamica[]> => {
    const asigs = desenvolver<Asignacion[]>(
      await supabase
        .from('v_asignaciones_herramienta')
        .select('*')
        .order('fecha_entrega', { ascending: false })
        .limit(1500),
    );

    return asigs.map((a) => {
      const empNombre = (a.empleado || 'Sin trabajador').trim();
      const dept = (a.departamento || a.cargo || 'Sin departamento').trim();
      const clase = a.clase === 'DOTACION' ? 'Dotación' : 'Asignación / Préstamo';
      const estado = etiquetaEstadoAsignacion(a.estado);
      const cat = (a.categoria || 'Sin categoría').trim();
      const cant = Number(a.cantidad) || 0;
      const costoTotal = cant * (Number(a.costo_usd) || 0);
      const art = a.articulo_codigo ? `${a.articulo} (${a.articulo_codigo})` : a.articulo;

      return {
        id: a.id,
        fechaDia: fechaDiaVE(a.fecha_entrega),
        grupo: empNombre,
        valores: {
          fecha: fechaDisplayVE(a.fecha_entrega),
          numero: a.numero || `#${a.id}`,
          empleado: empNombre,
          departamento: dept,
          clase,
          categoria: cat,
          articulo: art || '—',
          almacen: a.almacen || '—',
          cantidad: `${cant.toLocaleString('es-VE', { maximumFractionDigits: 2 })}${a.unidad ? ` ${a.unidad}` : ''}`,
          costo: a.costo_usd != null ? fmtUsd(costoTotal) : '—',
          estado,
        },
        filtros: {
          empleado: empNombre,
          departamento: dept,
          clase,
          categoria: cat,
          estado,
        },
        textoBusqueda: `${a.ficha ?? ''} ${a.cedula ?? ''} ${a.nota ?? ''} ${a.motivo ?? ''} ${a.almacen ?? ''}`,
      };
    });
  },
  resumirKpis: (filas) => {
    const vigentes = filas.filter((f) => f.filtros?.estado === 'Vigente / Asignada').length;
    const devueltas = filas.filter((f) => f.filtros?.estado === 'Devuelta').length;
    const trabajadores = new Set(filas.map((f) => f.filtros?.empleado).filter(Boolean)).size;
    return [
      { label: 'Asignaciones', value: String(filas.length) },
      { label: 'Vigentes', value: String(vigentes) },
      { label: 'Devueltas', value: String(devueltas) },
      { label: 'Trabajadores', value: String(trabajadores) },
    ];
  },
};
