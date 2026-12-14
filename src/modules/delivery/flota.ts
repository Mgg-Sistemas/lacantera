/* ============================================================
   La Cantera · Delivery · la flota que se está viendo
   Delivery (motorizados) y Carga pesada comparten el módulo: mismo flujo,
   otra flota y otro rol.
   ============================================================ */
import { createContext, useContext } from 'react';
import type { CanalDelivery } from './delivery';

export type Flota = CanalDelivery;

export const FlotaContext = createContext<Flota>('delivery');
export const useFlota = (): Flota => useContext(FlotaContext);

/** El módulo de permisos de cada flota. */
export const MODULO_FLOTA: Record<Flota, 'DELIVERY' | 'CARGA_PESADA'> = {
  delivery: 'DELIVERY',
  carga_pesada: 'CARGA_PESADA',
};

export const TITULO_FLOTA: Record<Flota, string> = {
  delivery: '🛵 Delivery',
  carga_pesada: '🚚 Carga pesada',
};

/** La pantalla de teléfono de cada flota. */
export const RUTA_TELEFONO_FLOTA: Record<Flota, string> = {
  delivery: '/app/delivery/telefono',
  carga_pesada: '/app/carga-pesada/telefono',
};
