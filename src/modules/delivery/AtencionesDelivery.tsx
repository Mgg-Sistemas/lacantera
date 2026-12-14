import { useEffect, useState } from 'react';
import { toast } from '@/shared/ui/Toast';
import { duracionRestante, yaVista, type AtencionDelivery } from './atenciones';
import { responderAtencion } from './atenciones.repository';
import './atenciones.css';

export function AtencionesDelivery({
  atenciones,
  usuarioId,
  controlador,
  onEnfocar,
  onRecargar,
}: {
  atenciones: AtencionDelivery[];
  usuarioId?: string | null;
  controlador?: boolean;
  onEnfocar: (a: AtencionDelivery) => void;
  onRecargar: () => void;
}) {
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [ahora, setAhora] = useState(Date.now);

  useEffect(() => {
    if (!atenciones.length) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [atenciones.length]);

  if (!atenciones.length) return null;

  async function responder(a: AtencionDelivery, accion: 'vista' | 'retirada') {
    setOcupado(a.id);
    try {
      await responderAtencion(a, accion);
      onRecargar();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo responder la indicación.', 'error');
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className="dlv-atenciones" role="region" aria-label="Indicaciones en el mapa">
      {atenciones.map((a) => {
        const vista = yaVista(a, usuarioId);
        return (
          <div key={a.id} className="dlv-atencion">
            <div>
              <strong><span className="dlv-atencion-pulso">⚠</span> Atención en el mapa · {duracionRestante(a.vence, ahora)}</strong>
            </div>
            {a.nota && <p>{a.nota}</p>}
            <small>
              {a.autor} · {a.punto.lat.toFixed(5)}, {a.punto.lng.toFixed(5)}
              {a.vistos.length > 0 ? ` · Vista por ${a.vistos.map((v) => v.nombre).join(', ')}` : ''}
            </small>
            <div>
              <button type="button" className="btn btn-ghost" onClick={() => onEnfocar(a)}>Ver en mapa</button>
              {usuarioId && !vista && (
                <button type="button" className="btn btn-primary" disabled={ocupado === a.id} onClick={() => void responder(a, 'vista')}>
                  Entendido
                </button>
              )}
              {controlador && (
                <button type="button" className="btn btn-ghost" disabled={ocupado === a.id} onClick={() => void responder(a, 'retirada')}>
                  Retirar
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
