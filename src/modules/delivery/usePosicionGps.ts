/* ============================================================
   La Cantera · Delivery · Hook GPS del dispositivo
   ============================================================ */
import { useCallback, useEffect, useRef, useState } from 'react';
import { distanciaMetros, errorUbicacion } from './deliveryMovil';
import { solicitarGps } from './gpsNavegacion';

export interface PosicionGps {
  lat: number;
  lng: number;
  precision: number | null;
  velocidad: number | null;
  rumbo: number | null;
  t: number;
}

const POS_METROS = 10;
const POS_MS = 15_000;

export function usePosicionGps(activo = true): {
  pos: PosicionGps | null;
  error: string | null;
  actualizar: () => Promise<PosicionGps>;
} {
  const [pos, setPos] = useState<PosicionGps | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ultima = useRef<PosicionGps | null>(null);
  const pendiente = useRef<Promise<PosicionGps> | null>(null);

  useEffect(() => {
    if (!activo) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Este dispositivo o navegador no permite leer la ubicación.');
      return;
    }
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      setError('La ubicación requiere que la aplicación abra bajo HTTPS.');
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (g) => {
        const nueva: PosicionGps = {
          lat: g.coords.latitude,
          lng: g.coords.longitude,
          precision: g.coords.accuracy ?? null,
          velocidad: g.coords.speed ?? null,
          rumbo: g.coords.heading ?? null,
          t: g.timestamp || Date.now(),
        };
        const u = ultima.current;
        setError(null);
        if (u && nueva.t - u.t < POS_MS && distanciaMetros(u, nueva) < POS_METROS) return;
        ultima.current = nueva;
        setPos(nueva);
      },
      (e) => setError(errorUbicacion(e.code)),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [activo]);

  const actualizar = useCallback(() => {
    if (pendiente.current) return pendiente.current;
    if (!activo || typeof navigator === 'undefined') return Promise.reject(new Error('GPS no disponible.'));
    pendiente.current = solicitarGps(navigator.geolocation)
      .then((nueva) => {
        ultima.current = nueva;
        setPos(nueva);
        setError(null);
        return nueva;
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : 'No se pudo leer el GPS.');
        throw e;
      })
      .finally(() => {
        pendiente.current = null;
      });
    return pendiente.current;
  }, [activo]);

  return { pos, error, actualizar };
}
