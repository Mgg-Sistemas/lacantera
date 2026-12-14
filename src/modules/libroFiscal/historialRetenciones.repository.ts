/* ============================================================
   Golden Touch · Retenciones · Auditoría = LECTOR del log append-only

   La auditoría del módulo es un LECTOR de una sola fuente: el log
   append-only `retencion_historial`. No reconstruye el estado actual;
   muestra CADA acción tal como quedó registrada (quién, qué, cuándo,
   antes/después, motivo).

   Hoy el log trae los cambios de Parámetros, Impuestos, Reglas, etc. Cuando
   BD aplique el paquete R-LOG, traerá TODAS las acciones del módulo
   (retenciones, buzón, empresas, régimen…). Degradación segura: se muestra
   lo que haya, sin romperse si el log aún es parcial.

   La columna es append-only: aquí SOLO se lee. El «quién anuló» de una
   retención sale del jsonb «después» (anulada_por) cuando R-LOG lo escriba;
   no se cablea aparte, aparece solo en el detalle.
   ============================================================ */
import { supabase } from '@/shared/lib/supabase';
import { tablaDisponible } from './disponibilidad';
import { errorRetencion } from './erroresRetencion';

const T_HISTORIAL = 'retencion_historial';

/** ¿Está el log de auditoría en la base? Sin él, la pantalla lo dice y no consulta. */
export async function historialDisponible(): Promise<boolean> {
  if (await tablaDisponible(T_HISTORIAL).catch(() => false)) return true;
  return tablaDisponible('retenciones').catch(() => false);
}

/** Qué tipo de acción fue, según lo que trae el log (append-only, sin columna de acción). */
export type AccionHistorial = 'alta' | 'cambio' | 'baja';

/** Tipo de objeto del módulo al que pertenece la fila (para el filtro). */
export type CategoriaHistorial =
  | 'retenciones' | 'impuestos' | 'parametros' | 'regimen' | 'buzon' | 'empresas'
  | 'reglas' | 'clasificaciones' | 'tarifas' | 'supuestos' | 'formatos' | 'periodos' | 'otros';

export interface FilaHistorial {
  id: number;
  tabla: string;
  clave: string | null;
  categoria: CategoriaHistorial;
  categoriaLabel: string;
  accion: AccionHistorial;
  antes: Record<string, unknown> | null;
  despues: Record<string, unknown> | null;
  motivo: string | null;
  actor: string | null;
  at: string;
}

/** Rótulo (en palabras, sin siglas sueltas) de cada categoría. */
export const LABEL_CATEGORIA: Record<CategoriaHistorial, string> = {
  retenciones: 'Retenciones',
  impuestos: 'Impuestos',
  parametros: 'Parámetros (valores)',
  regimen: 'Régimen (quién retiene)',
  buzon: 'Buzón de facturas',
  empresas: 'Empresas',
  reglas: 'Reglas',
  clasificaciones: 'Clasificaciones',
  tarifas: 'Tarifas',
  supuestos: 'Supuestos del IVA',
  formatos: 'Formatos de comprobante',
  periodos: 'Períodos',
  otros: 'Otros',
};

/** A qué categoría pertenece cada tabla del log. Lo que no se reconoce cae en «otros». */
const TABLA_A_CATEGORIA: Record<string, CategoriaHistorial> = {
  retenciones: 'retenciones',
  retencion_documentos: 'retenciones',
  retencion_numeros: 'retenciones',
  retencion_impuestos: 'impuestos',
  retencion_impuesto_versiones: 'impuestos',
  retencion_parametros: 'parametros',
  retencion_parametro_claves: 'parametros',
  retencion_agente_condiciones: 'regimen',
  retencion_facturas_externas: 'buzon',
  retencion_empresas_receptoras: 'empresas',
  retencion_reglas: 'reglas',
  retencion_regla_pasos: 'reglas',
  retencion_regla_condiciones: 'reglas',
  retencion_clasificaciones: 'clasificaciones',
  retencion_clasificacion_codigos: 'clasificaciones',
  retencion_clasificacion_valores: 'clasificaciones',
  retencion_tarifas: 'tarifas',
  retencion_supuestos: 'supuestos',
  retencion_formatos: 'formatos',
  retencion_periodos: 'periodos',
};

/** La categoría (tipo de objeto) de una tabla del log. */
export function categoriaDeTabla(tabla: string): CategoriaHistorial {
  return TABLA_A_CATEGORIA[tabla] ?? 'otros';
}

/** Qué acción fue: sin «antes» es un alta; sin «después», una baja; con ambos, un cambio. */
export function accionDeFila(antes: unknown, despues: unknown): AccionHistorial {
  const hayAntes = antes != null;
  const hayDespues = despues != null;
  if (!hayAntes && hayDespues) return 'alta';
  if (hayAntes && !hayDespues) return 'baja';
  return 'cambio';
}

/** Los campos que cambiaron entre «antes» y «después» (para el detalle). Pura y testeable. */
export interface CampoCambiado { campo: string; antes: unknown; despues: unknown; }
export function diffHistorial(
  antes: Record<string, unknown> | null,
  despues: Record<string, unknown> | null,
): CampoCambiado[] {
  const a = antes ?? {};
  const d = despues ?? {};
  const campos = Array.from(new Set([...Object.keys(a), ...Object.keys(d)])).sort();
  const igual = (x: unknown, y: unknown) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null);
  return campos
    .filter((c) => !igual(a[c], d[c]))
    .map((c) => ({ campo: c, antes: a[c] ?? null, despues: d[c] ?? null }));
}

const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const texto = (v: unknown): string | null => (v == null || v === '' ? null : String(v));

function mapearFila(r: Record<string, unknown>): FilaHistorial {
  const tabla = String(r.tabla ?? '');
  const categoria = categoriaDeTabla(tabla);
  const antes = obj(r.antes);
  const despues = obj(r.despues);
  return {
    id: Number(r.id),
    tabla,
    clave: texto(r.clave),
    categoria,
    categoriaLabel: LABEL_CATEGORIA[categoria],
    accion: accionDeFila(antes, despues),
    antes,
    despues,
    motivo: texto(r.motivo),
    actor: texto(r.actor),
    at: String(r.at ?? r.created_at ?? ''),
  };
}

function dentroDeRangoFecha(iso: string, desde?: string, hasta?: string): boolean {
  if (!iso) return false;
  if (desde && iso < `${desde}T00:00:00`) return false;
  if (hasta && iso > `${hasta}T23:59:59.999`) return false;
  return true;
}

async function safeSelect(tabla: string, orderCol: string, limit: number): Promise<Record<string, unknown>[]> {
  try {
    if (!(await tablaDisponible(tabla))) return [];
    const { data, error } = await supabase.from(tabla).select('*').order(orderCol, { ascending: false }).limit(limit);
    if (!error && Array.isArray(data)) return data as Record<string, unknown>[];
    if (error && (error.code === '42703' || /column .* does not exist/i.test(error.message ?? ''))) {
      const fb = await supabase.from(tabla).select('*').limit(limit);
      return !fb.error && Array.isArray(fb.data) ? (fb.data as Record<string, unknown>[]) : [];
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Traza automática desde las tablas vivas del módulo cuando `retencion_historial`
 * no está instalado o aún no tiene disparadores activos.
 */
async function cargarHistorialDesdeTablas(filtro: FiltroHistorial = {}): Promise<FilaHistorial[]> {
  const topePorTabla = Math.min(filtro.limite ?? 500, 200);
  const eventos: FilaHistorial[] = [];
  let seq = 1;
  const push = (e: Omit<FilaHistorial, 'id' | 'categoria' | 'categoriaLabel'>) => {
    if (!e.at) return;
    if (filtro.tablas?.length && !filtro.tablas.includes(e.tabla)) return;
    if (!dentroDeRangoFecha(e.at, filtro.desde, filtro.hasta)) return;
    const categoria = categoriaDeTabla(e.tabla);
    eventos.push({ id: seq++, categoria, categoriaLabel: LABEL_CATEGORIA[categoria], ...e });
  };

  const [rets, buzon, formatos, reintegros, regimen, periodos] = await Promise.all([
    safeSelect('retenciones', 'created_at', topePorTabla),
    safeSelect('retencion_facturas_externas', 'created_at', topePorTabla),
    safeSelect('retencion_formatos', 'desde', 80),
    safeSelect('retencion_reintegros', 'registrado_en', 150),
    safeSelect('retencion_agente_condiciones', 'desde', 80),
    safeSelect('retencion_periodos', 'periodo', 120),
  ]);

  for (const r of rets) {
    const tipo = String(r.tipo ?? '').toUpperCase();
    const nroComp = texto(r.comprobante_nro ?? r.numero_comprobante);
    const nroFac = texto(r.factura_nro ?? r.factura_numero);
    const clave = [tipo, nroComp || nroFac].filter(Boolean).join(' · ') || texto(r.id);
    const actorAlta = texto(r.actor_name ?? r.created_by ?? r.actor);
    const createdAt = texto(r.created_at) ?? texto(r.fecha ? `${String(r.fecha).slice(0, 10)}T12:00:00Z` : null);
    if (createdAt) {
      push({
        tabla: 'retenciones',
        clave,
        accion: 'alta',
        antes: null,
        despues: {
          tipo: r.tipo ?? null,
          rol: r.rol ?? r.direccion ?? null,
          estado: r.estado ?? null,
          factura_nro: nroFac,
          comprobante_nro: nroComp,
          contraparte: texto(r.razon_social ?? r.contraparte_nombre),
          base: r.base ?? r.base_imponible ?? null,
          iva_monto: r.iva_monto ?? r.impuesto ?? null,
          porcentaje: r.porcentaje ?? null,
          monto: r.monto ?? r.monto_retenido ?? null,
        },
        motivo: texto(r.descripcion ?? r.observacion),
        actor: actorAlta,
        at: createdAt,
      });
    }
    const anuladaAt = texto(r.anulada_en ?? r.anulada_at);
    if ((r.estado === 'anulada' || r.anulada === true) && anuladaAt) {
      push({
        tabla: 'retenciones',
        clave,
        accion: 'baja',
        antes: { estado: 'registrada' },
        despues: { estado: 'anulada', anulada_motivo: texto(r.anulada_motivo ?? r.motivo_anulacion) },
        motivo: texto(r.anulada_motivo ?? r.motivo_anulacion) ?? 'Retención anulada',
        actor: texto(r.anulada_por) ?? actorAlta,
        at: anuladaAt,
      });
    }
    const declaradaAt = texto(r.declarada_en ?? r.declarada_at);
    if (declaradaAt) {
      push({
        tabla: 'retenciones',
        clave,
        accion: 'cambio',
        antes: { estado: 'registrada' },
        despues: { estado: 'declarada' },
        motivo: 'Período declarado',
        actor: texto(r.declarada_por) ?? actorAlta,
        at: declaradaAt,
      });
    }
  }

  for (const b of buzon) {
    const createdAt = texto(b.created_at);
    if (!createdAt) continue;
    push({
      tabla: 'retencion_facturas_externas',
      clave: texto(b.factura_nro ?? b.factura_numero) ?? texto(b.razon_social ?? b.proveedor_nombre) ?? texto(b.id),
      accion: 'alta',
      antes: null,
      despues: {
        estatus: b.estatus ?? null,
        proveedor: texto(b.razon_social ?? b.proveedor_nombre),
        factura_nro: texto(b.factura_nro ?? b.factura_numero),
        monto_total: b.factura_total ?? b.monto_total ?? null,
        moneda: b.moneda ?? null,
      },
      motivo: texto(b.nota ?? b.observacion),
      actor: texto(b.cargado_por_nombre ?? b.cargado_por ?? b.subido_por_nombre ?? b.created_by),
      at: createdAt,
    });
  }

  for (const f of formatos) {
    const at = texto(f.actualizado_en ?? f.created_at) ?? (texto(f.desde ?? f.vigente_desde) ? `${String(f.desde ?? f.vigente_desde).slice(0, 10)}T00:00:00Z` : null);
    if (!at) continue;
    push({
      tabla: 'retencion_formatos',
      clave: [texto(f.impuesto_clave ?? f.impuesto), texto(f.desde ?? f.vigente_desde)].filter(Boolean).join(' · ') || texto(f.id),
      accion: f.actualizado_en ? 'cambio' : 'alta',
      antes: null,
      despues: {
        impuesto: f.impuesto_clave ?? f.impuesto ?? null,
        desde: f.desde ?? f.vigente_desde ?? null,
        de_fabrica: Boolean(f.de_fabrica),
      },
      motivo: texto(f.motivo),
      actor: texto(f.actualizado_por),
      at,
    });
  }

  for (const r of reintegros) {
    const datos = obj(r.datos) ?? {};
    const clave = texto(datos.numeroComprobante) ?? texto(datos.codigoOc) ?? texto(r.id);
    const createdAt = texto(r.registrado_en ?? r.created_at);
    if (createdAt) {
      push({
        tabla: 'retencion_reintegros',
        clave,
        accion: 'alta',
        antes: null,
        despues: { estado: r.movimiento_id ? 'reintegrado' : 'esperando_reintegro', monto_bs: r.monto_bs ?? null, proveedor: texto(datos.proveedor) },
        motivo: texto(r.observacion),
        actor: texto(r.registrado_por),
        at: createdAt,
      });
    }
    const reintAt = texto(r.fecha_reintegro);
    if (r.movimiento_id && reintAt) {
      push({
        tabla: 'retencion_reintegros',
        clave,
        accion: 'cambio',
        antes: { estado: 'esperando_reintegro' },
        despues: { estado: 'reintegrado', referencia: texto(r.referencia) },
        motivo: 'Cobro de reintegro registrado',
        actor: texto(r.registrado_por),
        at: `${reintAt.slice(0, 10)}T12:00:00Z`,
      });
    }
  }

  for (const c of regimen) {
    const at = texto(c.actualizado_en ?? c.created_at) ?? (texto(c.desde) ? `${String(c.desde).slice(0, 10)}T00:00:00Z` : null);
    if (!at) continue;
    push({
      tabla: 'retencion_agente_condiciones',
      clave: [texto(c.impuesto_clave), texto(c.condicion), texto(c.desde)].filter(Boolean).join(' · ') || texto(c.id),
      accion: 'alta',
      antes: null,
      despues: { condicion: c.condicion ?? null, valor: c.valor ?? null, desde: c.desde ?? null },
      motivo: texto(c.motivo),
      actor: texto(c.actualizado_por ?? c.actor),
      at,
    });
  }

  for (const p of periodos) {
    const clave = [texto(p.tipo), texto(p.periodo)].filter(Boolean).join(' · ') || texto(p.id);
    const declAt = texto(p.declarado_en);
    if (declAt) {
      push({
        tabla: 'retencion_periodos',
        clave,
        accion: 'cambio',
        antes: { estado: 'abierto' },
        despues: { estado: 'declarado' },
        motivo: 'Declaración de período fiscal',
        actor: texto(p.declarado_por),
        at: declAt,
      });
    }
    const reabAt = texto(p.reabierto_en);
    if (reabAt) {
      push({
        tabla: 'retencion_periodos',
        clave,
        accion: 'cambio',
        antes: { estado: 'declarado' },
        despues: { estado: 'abierto' },
        motivo: texto(p.reabierto_motivo) ?? 'Período reabierto',
        actor: texto(p.reabierto_por),
        at: reabAt,
      });
    }
  }

  eventos.sort((a, b) => b.at.localeCompare(a.at));
  return eventos.slice(0, filtro.limite ?? 500);
}

export interface FiltroHistorial {
  /** Solo filas de estas tablas (p. ej. las de una categoría). */
  tablas?: string[];
  desde?: string;
  hasta?: string;
  limite?: number;
}

/**
 * Lee el log, el más nuevo primero. Append-only: solo lectura. El filtro fino
 * (categoría, texto) se hace en pantalla sobre lo leído; aquí solo acotamos por
 * fecha/tablas y el tope, para no traer el log entero.
 */
export async function listHistorial(filtro: FiltroHistorial = {}): Promise<FilaHistorial[]> {
  const tieneTabla = await tablaDisponible(T_HISTORIAL).catch(() => false);
  if (tieneTabla) {
    try {
      let q = supabase.from(T_HISTORIAL).select('*').order('at', { ascending: false });
      if (filtro.tablas?.length) q = q.in('tabla', filtro.tablas);
      if (filtro.desde) q = q.gte('at', `${filtro.desde}T00:00:00`);
      if (filtro.hasta) q = q.lte('at', `${filtro.hasta}T23:59:59.999`);
      q = q.limit(filtro.limite ?? 500);
      const { data, error } = await q;
      if (!error && data && data.length > 0) {
        return data.map((r) => mapearFila(r as Record<string, unknown>));
      }
      if (error && !/does not exist|PGRST205|42P01|42703/i.test(error.message ?? '')) {
        throw errorRetencion(error, 'No se pudo leer el log de auditoría.');
      }
    } catch (e) {
      if (e instanceof Error && !/does not exist|column|schema cache/i.test(e.message)) {
        throw e;
      }
    }
  }
  return cargarHistorialDesdeTablas(filtro);
}

/**
 * Una celda para CSV: entre comillas y, si el texto empieza por un carácter que
 * Excel/Sheets interpretarían como fórmula (= + - @ o tab/retorno), se le antepone
 * una comilla simple para que quede como TEXTO (anti «CSV formula injection»). El
 * actor/motivo/clave son texto libre que pudo escribir cualquiera, así que se blindan.
 */
export function celdaCsvSegura(valor: string | null | undefined): string {
  const s = String(valor ?? '');
  const seguro = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${seguro.replace(/"/g, '""')}"`;
}

export interface ResumenHistorial { total: number; altas: number; cambios: number; bajas: number; }

/** Conteo por tipo de acción, para las tarjetas. */
export function resumenHistorial(filas: FilaHistorial[]): ResumenHistorial {
  let altas = 0, cambios = 0, bajas = 0;
  for (const f of filas) {
    if (f.accion === 'alta') altas += 1;
    else if (f.accion === 'baja') bajas += 1;
    else cambios += 1;
  }
  return { total: filas.length, altas, cambios, bajas };
}
