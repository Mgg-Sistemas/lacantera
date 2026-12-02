import { supabase } from '@/shared/lib/supabase';

/**
 * Datos de pago guardados del proveedor (tabla `proveedor_datos_pago`).
 *
 * Es información sensible de Compras: solo se carga cuando quien exporta lo pide
 * explícitamente. La forma del JSON `datos` varía por método; aquí se lee de forma
 * defensiva para no romper el reporte si falta un campo o llega una clave nueva.
 */
export interface CuentaPagoProveedor {
  id?: number | string;
  proveedor_id: number | string;
  metodo: string;
  datos: unknown;
}

export type MapaDatosPagoProveedor = Map<string, CuentaPagoProveedor[]>;

const METODOS: Record<string, string> = {
  pago_movil: 'Pago móvil',
  transferencia: 'Transferencia',
  zelle: 'Zelle',
  binance_usdt: 'Binance / USDT',
  efectivo: 'Efectivo',
  otro: 'Otro',
};

const txt = (v: unknown) => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim();

const primera = (obj: Record<string, unknown>, claves: string[]) => {
  for (const k of claves) {
    const v = txt(obj[k]);
    if (v) return v;
  }
  return '';
};

/** Nombre legible de un método de pago. */
export function etiquetaMetodoPago(codigo: string | null | undefined, catalogo?: Record<string, string>): string {
  const cod = txt(codigo);
  if (!cod) return '';
  return catalogo?.[cod] ?? METODOS[cod] ?? cod.replace(/_/g, ' ');
}

/** Convierte el JSONB `datos` de una cuenta en texto legible, sin asumir forma perfecta. */
export function descripcionDatosPago(cuenta: CuentaPagoProveedor, catalogo?: Record<string, string>): string {
  const metodo = etiquetaMetodoPago(cuenta.metodo, catalogo) || 'Método';
  const d =
    cuenta.datos && typeof cuenta.datos === 'object' && !Array.isArray(cuenta.datos)
      ? (cuenta.datos as Record<string, unknown>)
      : null;

  if (!d) return metodo;

  const banco = primera(d, ['banco', 'banco_nombre', 'entidad']);
  const telefono = primera(d, ['telefono', 'telefono_pago', 'celular']);
  const cuentaNum = primera(d, ['cuenta', 'numero_cuenta', 'nro_cuenta', 'cuenta_bancaria']);
  const titular = primera(d, ['titular', 'nombre', 'beneficiario', 'razon_social']);
  const doc = primera(d, ['ci_rif', 'documento', 'cedula', 'rif', 'ci']);
  const correo = primera(d, ['correo', 'email', 'correo_binance', 'email_o_id', 'id_binance']);

  let partes: string[] = [];
  switch (txt(cuenta.metodo)) {
    case 'pago_movil':
      partes = [banco, telefono, doc, titular];
      break;
    case 'transferencia':
      partes = [banco, cuentaNum, titular, doc];
      break;
    case 'zelle':
      partes = [correo, titular, doc];
      break;
    case 'binance_usdt':
      partes = [correo, titular];
      break;
    default:
      partes = [banco, cuentaNum, telefono, correo, titular, doc];
      break;
  }

  // Si el método no cayó en un caso conocido, o faltaron piezas, agrega lo útil que haya.
  const vistos = new Set(partes.filter(Boolean));
  for (const v of [banco, cuentaNum, telefono, correo, titular, doc]) {
    if (v && !vistos.has(v)) {
      vistos.add(v);
      partes.push(v);
    }
  }

  const detalle = partes.filter(Boolean).join(' | ');
  return detalle ? `${metodo}: ${detalle}` : metodo;
}

/** Carga los datos de pago de varios proveedores. Solo lectura. */
export async function cargarDatosPagoProveedores(ids: Array<string | number>): Promise<MapaDatosPagoProveedor> {
  const numeros = Array.from(new Set(ids.map((id) => Number(id)).filter((n) => Number.isFinite(n))));
  const mapa: MapaDatosPagoProveedor = new Map();
  if (numeros.length === 0) return mapa;

  const LOTE = 100;
  for (let i = 0; i < numeros.length; i += LOTE) {
    const parte = numeros.slice(i, i + LOTE);
    const { data, error } = await supabase
      .from('proveedor_datos_pago')
      .select('id, proveedor_id, metodo, datos')
      .in('proveedor_id', parte)
      .order('actualizado_en', { ascending: false });
    if (error) throw new Error(error.message || 'No se pudieron cargar los datos de pago de los proveedores.');
    for (const fila of (data ?? []) as CuentaPagoProveedor[]) {
      const clave = String(fila.proveedor_id);
      const lista = mapa.get(clave) ?? [];
      lista.push(fila);
      mapa.set(clave, lista);
    }
  }
  return mapa;
}
