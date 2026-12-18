/* ============================================================
   La Cantera · Alimentación / Cocina · Reporte Dinámico
   Consulta comidas servidas (desayuno, almuerzo, cena), platos,
   víveres consumidos, costo total/por plato, origen y responsable.
   ============================================================ */

import { supabase } from '@/lib/supabase';
import { type Comida } from '@/lib/api/alimentacion';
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

export const CONFIG_REPORTE_COCINA: ConfigReporteDinamico = {
  titulo: '📊 Reporte dinámico · Alimentación y Cocina',
  subtitulo: 'Comidas servidas, platos, víveres consumidos, origen y costo por plato',
  nombreArchivo: 'alimentacion-cocina-dinamico',
  conRangoFechas: true,
  tituloGrupo: 'Tipo de comida',
  columnas: [
    { key: 'fecha', label: 'Fecha', defecto: true },
    { key: 'numero', label: 'Número', defecto: true },
    { key: 'tipo', label: 'Tipo de comida', defecto: true },
    { key: 'almacen', label: 'Almacén / Cocina', defecto: false },
    { key: 'platos', label: 'Platos', defecto: true, align: 'right' },
    { key: 'viveres', label: 'Víveres / Ítems', defecto: true },
    { key: 'costo', label: 'Valor Total (USD)', defecto: true, align: 'right' },
    { key: 'costoPlato', label: 'Costo / Plato', defecto: true, align: 'right' },
    { key: 'origen', label: 'Origen', defecto: false },
    { key: 'responsable', label: 'Servida por', defecto: true },
    { key: 'estado', label: 'Estado', defecto: true },
  ],
  filtros: [
    { key: 'tipo', label: 'Tipo de comida', placeholder: 'Todos los tipos…' },
    { key: 'almacen', label: 'Almacén / Cocina', placeholder: 'Todos los almacenes…' },
    { key: 'origen', label: 'Origen', placeholder: 'PC o Teléfono…' },
    { key: 'estado', label: 'Estado', placeholder: 'Servida o Anulada…' },
    { key: 'responsable', label: 'Servida por', placeholder: 'Todos los usuarios…' },
  ],
  cargarFilas: async (): Promise<FilaDinamica[]> => {
    const comidas = desenvolver<Comida[]>(
      await supabase
        .from('v_comidas')
        .select('*')
        .order('fecha', { ascending: false })
        .order('id', { ascending: false })
        .limit(1500),
    );

    return comidas.map((c) => {
      const fechaRaw = c.fecha || c.servida_en;
      const tipo = String(c.tipo || 'COMIDA').toUpperCase();
      const origen = c.origen === 'TELEFONO' ? 'Teléfono' : 'PC';
      const responsable = (c.servida_por || 'Usuario').trim();
      const estado = c.estado === 'ANULADA' ? 'Anulada' : 'Servida';
      const almacen = (c.almacen || 'Cocina').trim();
      const itemsTxt = Array.isArray(c.renglones) && c.renglones.length
        ? c.renglones.map((r) => `${r.articulo} (${r.cantidad} ${r.unidad || ''})`.trim()).join(', ')
        : (c.nota || '—');

      return {
        id: c.id,
        fechaDia: fechaDiaVE(fechaRaw),
        grupo: tipo,
        valores: {
          fecha: fechaDisplayVE(fechaRaw),
          numero: c.numero || `#${c.id}`,
          tipo,
          almacen,
          platos: String(c.platos ?? 0),
          viveres: itemsTxt,
          costo: fmtUsd(Number(c.valor_usd || 0)),
          costoPlato: c.costo_por_plato_usd != null ? fmtUsd(Number(c.costo_por_plato_usd)) : '—',
          origen,
          responsable,
          estado,
        },
        filtros: {
          tipo,
          almacen,
          origen,
          estado,
          responsable,
        },
        textoBusqueda: `${c.numero} ${c.nota ?? ''} ${itemsTxt}`,
      };
    });
  },
  resumirKpis: (filas) => {
    const activas = filas.filter((f) => f.filtros?.estado !== 'Anulada');
    const platos = activas.reduce((acc, f) => acc + (Number(f.valores.platos) || 0), 0);
    const tipos = new Set(activas.map((f) => f.filtros?.tipo).filter(Boolean)).size;
    return [
      { label: 'Comidas servidas', value: String(activas.length) },
      { label: 'Total platos', value: platos.toLocaleString('es-VE') },
      { label: 'Tipos', value: String(tipos) },
    ];
  },
};
