import { Cargando } from '@/components/ui/Cargando'
/* ============================================================
   La Cantera · Delivery · Chat interno compartido con Compras
   La conversación de una orden vive en `compras_mensajes`: lo que escribe
   el repartidor lo ve Compras en la OC y viceversa. Incluye autocompletado de
   menciones `@` y referencias `#` verificadas para la orden actual.
   ============================================================ */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { toast } from '@/shared/ui/Toast';
import { useRealtime } from '@/shared/lib/useRealtime';
import { useSesion } from '@/lib/sesion';
import { fechaHoraVE, type PedidoDelivery } from './delivery';
import { etiquetaChatPedido } from './chatDelivery.utils';
import { type ParticipanteCompras, type ReferenciaDelivery } from './chatDeliveryScope';
import { cargarParticipantesCompras, cargarReferenciasDelivery } from './chatDeliveryScope.repository';
import {
  enviarMensajeDelivery, listMensajesDelivery, marcarLeidoDelivery, noLeidosDeliveryPorOrden,
  type MensajeOrdenDelivery,
} from './ordenChatDelivery';
import './chatDelivery.css';

export function useChatDeliveryNoLeidos(ordenIds: number[]): Map<number, number> {
  const { session } = useSesion();
  const uid = session?.user?.id ?? '';
  const [noLeidos, setNoLeidos] = useState<Map<number, number>>(new Map());
  const clave = ordenIds.join('|');

  const cargar = useCallback(async () => {
    if (!uid || !clave) {
      setNoLeidos(new Map());
      return;
    }
    try {
      setNoLeidos(await noLeidosDeliveryPorOrden(ordenIds, uid));
    } catch { /* sin badge */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, clave]);

  useEffect(() => { void cargar(); }, [cargar]);
  useRealtime(['compras_mensajes'], () => { void cargar(); });

  return noLeidos;
}

export { totalNoLeidos } from './chatDelivery.utils';

export function ChatDeliveryPanel({ ordenId, ordenLabel }: { ordenId: number; ordenLabel?: string }) {
  const { session } = useSesion();
  const uid = session?.user?.id ?? '';
  const [mensajes, setMensajes] = useState<MensajeOrdenDelivery[]>([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [participantes, setParticipantes] = useState<ParticipanteCompras[]>([]);
  const [refs, setRefs] = useState<ReferenciaDelivery[]>([]);
  const cajaRef = useRef<HTMLDivElement>(null);

  const cargar = useCallback(async () => {
    try {
      const lista = await listMensajesDelivery(ordenId);
      setMensajes(lista);
      if (uid && lista.some((m) => m.tipo !== 'evento' && m.autor !== uid && !m.leido_por.includes(uid))) {
        void marcarLeidoDelivery(ordenId);
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo cargar el chat.', 'error');
    } finally {
      setCargando(false);
    }
  }, [ordenId, uid]);

  useEffect(() => { void cargar(); }, [cargar]);
  useRealtime(['compras_mensajes'], () => { void cargar(); });

  useEffect(() => {
    cargarParticipantesCompras(ordenId).then(setParticipantes).catch(() => setParticipantes([]));
    cargarReferenciasDelivery(ordenId).then(setRefs).catch(() => setRefs([]));
  }, [ordenId]);

  useEffect(() => {
    cajaRef.current?.scrollTo({ top: cajaRef.current.scrollHeight });
  }, [mensajes.length]);

  const sugerenciasMencion = useMemo(() => {
    const m = /(?:^|[\s(])@([^\s@#]*)$/.exec(texto);
    if (!m) return [];
    const q = m[1].toLowerCase();
    return participantes
      .filter((p) => !q || p.usuario.nombre.toLowerCase().includes(q) || p.usuario.email.toLowerCase().includes(q))
      .slice(0, 6);
  }, [texto, participantes]);

  const sugerenciasRef = useMemo(() => {
    const m = /(?:^|[\s(])#([^\s@#]*)$/.exec(texto);
    if (!m) return [];
    const q = m[1].toLowerCase();
    return refs
      .filter((r) => !q || r.codigo.toLowerCase().includes(q) || r.label.toLowerCase().includes(q))
      .slice(0, 6);
  }, [texto, refs]);

  function insertarToken(simbolo: '@' | '#', valor: string) {
    setTexto((t) => t.replace(new RegExp(`(^|[\\s(])\\${simbolo}[^\\s@#]*$`), `$1${simbolo}${valor} `));
  }

  async function mandar(e: FormEvent) {
    e.preventDefault();
    if (enviando || !texto.trim()) return;
    setEnviando(true);
    try {
      await enviarMensajeDelivery({ ordenId, ordenLabel, mensaje: texto });
      setTexto('');
      await cargar();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.', 'error');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="orden-chat">
      <div ref={cajaRef} className="orden-chat-mensajes">
        {cargando ? (
          <Cargando compacto texto="Cargando mensajes…" />
        ) : !mensajes.length ? (
          <p className="muted" style={{ padding: '1rem' }}>Sin mensajes todavía. Escribe para coordinar con Compras.</p>
        ) : (
          mensajes.map((m) => {
            if (m.tipo === 'evento') {
              return (
                <div key={m.id} className="dlv-chat-evento">
                  <strong>{m.autor_nombre || 'Sistema · Delivery'}</strong>
                  <span>{m.texto}</span>
                  <small>{fechaHoraVE(m.creado_en)}</small>
                </div>
              );
            }
            const mio = !!uid && m.autor === uid;
            return (
              <div key={m.id} className={`dlv-chat-row ${mio ? 'mio' : ''}`}>
                <div className={`dlv-chat-burbuja ${mio ? 'mio' : ''}`}>
                  <div className="dlv-chat-txt">{m.texto}</div>
                  <div className="dlv-chat-meta">
                    {mio ? 'Tú' : m.autor_nombre || 'Usuario'} · {fechaHoraVE(m.creado_en)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {(sugerenciasMencion.length > 0 || sugerenciasRef.length > 0) && (
        <div className="dlv-chat-sugerencias">
          {sugerenciasMencion.map((p) => (
            <button key={p.usuario.email} type="button" onClick={() => insertarToken('@', p.usuario.email)}>
              <b>@{p.usuario.nombre}</b> <small>{p.usuario.email}</small>
            </button>
          ))}
          {sugerenciasRef.map((r) => (
            <button key={r.codigo} type="button" onClick={() => insertarToken('#', r.codigo)}>
              <b>#{r.codigo}</b> <small>{r.label}</small>
            </button>
          ))}
        </div>
      )}

      <form className="orden-chat-compositor" onSubmit={(e) => void mandar(e)}>
        <textarea
          rows={2}
          value={texto}
          disabled={enviando}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void mandar(e);
            }
          }}
          placeholder="Escribe a Compras… (@ para mencionar, # para referenciar)"
        />
        <button type="submit" className="btn btn-primary" disabled={enviando || !texto.trim()}>
          {enviando ? '…' : 'Enviar'}
        </button>
      </form>
    </div>
  );
}

export function ChatDeliveryModal({ pedido, onClose }: { pedido: PedidoDelivery; onClose: () => void }) {
  const etiqueta = etiquetaChatPedido(pedido);
  return (
    <Modal title={`💬 Compras · ${etiqueta}`} className="dlv-chat-modal" minimizable={false} onClose={onClose}>
      <ChatDeliveryPanel ordenId={pedido.orden_id} ordenLabel={etiqueta} />
    </Modal>
  );
}
