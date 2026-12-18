/* ============================================================
   La Cantera · Motor Genérico de Reportes Dinámicos
   Estándar moldeable unificado (fechas VE, filtros multiselect,
   búsqueda libre sin acentos, agrupación dinámica y CSV/Excel/PDF).
   ============================================================ */

import { norm } from '@/shared/lib/texto';

export interface ColumnaDinamica {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  /** Incluida por defecto al abrir el constructor (default: true). */
  defecto?: boolean;
}

export interface FiltroSelectDinamico {
  key: string;
  label: string;
  placeholder?: string;
}

export interface FilaDinamica {
  id: string | number;
  /** Día YYYY-MM-DD (America/Caracas) si aplica para filtro por rango de fechas. */
  fechaDia?: string;
  /** Etiqueta de agrupación (ej. conductor, unidad, proveedor, empleado, etc.). */
  grupo?: string;
  /** Valores ya formateados listos para tabla, PDF, Excel y CSV. */
  valores: Record<string, string>;
  /** Valores crudos usados por cada filtro configurado en `filtros`. */
  filtros?: Record<string, string>;
  /** Texto adicional indexado para búsqueda libre. */
  textoBusqueda?: string;
}

export interface ConfigReporteDinamico {
  titulo: string;
  subtitulo?: string;
  nombreArchivo: string;
  conRangoFechas?: boolean;
  tituloGrupo?: string;
  columnas: ColumnaDinamica[];
  filtros: FiltroSelectDinamico[];
  cargarFilas: () => Promise<FilaDinamica[]>;
  resumirKpis?: (filas: FilaDinamica[]) => Array<{ label: string; value: string }>;
}

export interface EstadoFiltroDinamico {
  desde?: string;
  hasta?: string;
  seleccion?: Record<string, string[]>;
  texto?: string;
}

export function fechaDiaVE(iso?: string | null): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas' }).format(dt);
  } catch {
    return '';
  }
}

export function fechaDisplayVE(iso?: string | null): string {
  if (!iso) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '—';
    return dt.toLocaleString('es-VE', {
      timeZone: 'America/Caracas',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function filtrarFilasDinamicas(
  filas: FilaDinamica[],
  filtro: EstadoFiltroDinamico,
): FilaDinamica[] {
  const q = norm(filtro.texto);
  const desde = (filtro.desde ?? '').trim();
  const hasta = (filtro.hasta ?? '').trim();
  const sel = filtro.seleccion ?? {};

  return filas.filter((f) => {
    if (desde && (!f.fechaDia || f.fechaDia < desde)) return false;
    if (hasta && (!f.fechaDia || f.fechaDia > hasta)) return false;

    for (const [k, elegidos] of Object.entries(sel)) {
      if (!elegidos || elegidos.length === 0) continue;
      const v = (f.filtros?.[k] ?? '').trim();
      if (!elegidos.includes(v)) return false;
    }

    if (q) {
      const hay = norm(
        `${f.grupo ?? ''} ${Object.values(f.valores).join(' ')} ${f.textoBusqueda ?? ''}`,
      );
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export function agruparFilasDinamicas(filas: FilaDinamica[]): Array<{ grupo: string; items: FilaDinamica[] }> {
  const map = new Map<string, FilaDinamica[]>();
  for (const f of filas) {
    const k = (f.grupo || 'General').trim();
    const arr = map.get(k) ?? [];
    arr.push(f);
    map.set(k, arr);
  }
  return Array.from(map.entries()).map(([grupo, items]) => ({ grupo, items }));
}

export function exportarFilasDinamicasCsv(
  filas: FilaDinamica[],
  columnas: ColumnaDinamica[],
): string {
  const esc = (v: string) => {
    const s = String(v ?? '').replace(/\r?\n/g, ' ');
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columnas.map((c) => esc(c.label)).join(';');
  const body = filas.map((r) => columnas.map((c) => esc(r.valores[c.key] ?? '')).join(';'));
  return `\uFEFF${[header, ...body].join('\n')}`;
}
