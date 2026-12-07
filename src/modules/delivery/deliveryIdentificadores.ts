/* ============================================================
   La Cantera · Delivery · Identificadores y Diferenciadores de Flota
   Código único (M-01 / C-01), color distintivo y alias personalizado.
   ============================================================ */
import type { CanalDelivery } from './delivery';

export interface DiferenciadorRepartidor {
  id: string;
  codigo: string;
  alias: string | null;
  color: string;
  icono: string;
  nombreVisible: string;
}

const STORAGE_KEY = 'lacantera_delivery_repartidores_aliases_v1';

export const PALETA_FLOTA = [
  '#2563eb',
  '#db2777',
  '#059669',
  '#7c3aed',
  '#d97706',
  '#0891b2',
  '#dc2626',
  '#4d7c0f',
  '#ea580c',
  '#4f46e5',
];

export function leerAliasesGuardados(): Record<string, string> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function guardarAliasRepartidor(id: string, alias: string | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const map = leerAliasesGuardados();
    const limpio = alias?.trim();
    if (limpio) map[id] = limpio;
    else delete map[id];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function hashCadena(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function obtenerDiferenciador(
  id: string,
  nombre: string | null | undefined,
  canal: CanalDelivery = 'delivery',
  indiceSugerido?: number,
): DiferenciadorRepartidor {
  const clave = id || nombre || 'anonimo';
  const aliases = leerAliasesGuardados();
  const alias = aliases[id] || aliases[clave] || null;

  const prefijo = canal === 'carga_pesada' ? 'C' : 'M';
  const idx = indiceSugerido != null && indiceSugerido >= 0
    ? indiceSugerido
    : hashCadena(clave) % PALETA_FLOTA.length;

  const num = (idx % 99) + 1;
  const codigo = `${prefijo}-${String(num).padStart(2, '0')}`;
  const color = PALETA_FLOTA[idx % PALETA_FLOTA.length];
  const icono = canal === 'carga_pesada' ? '🚚' : '🛵';

  let nombreVisible = alias;
  if (!nombreVisible) {
    const n = (nombre || '').trim();
    if (n.includes('@')) {
      nombreVisible = n.split('@')[0];
    } else if (n) {
      const partes = n.split(/\s+/);
      nombreVisible = partes.length > 1 ? `${partes[0]} ${partes[1][0]}.` : partes[0];
    } else {
      nombreVisible = codigo;
    }
  }

  return { id: clave, codigo, alias, color, icono, nombreVisible };
}
