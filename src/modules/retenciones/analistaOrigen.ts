/* ============================================================
   La Cantera · Retenciones · Resolución del analista a cargo
   Muestra SIEMPRE Nombre y Apellido (nunca correo electrónico).
   ============================================================ */
import type { OrigenSeleccionableRegistro } from './colaPorHacer';

type ItemAnalista = Pick<
  OrigenSeleccionableRegistro,
  'docKind' | 'ordenItem' | 'facturaOrigen' | 'analistaRaw'
>;

function derivarNombreDesdeCorreo(correo: string): string {
  const usuario = correo.split('@')[0]?.trim() ?? '';
  if (!usuario) return '';
  const sinDigitos = usuario.replace(/\d+$/, '').trim() || usuario;
  const palabras = sinDigitos.split(/[._\-+]+/).map((p) => p.trim()).filter(Boolean);
  return palabras.length ? palabras.map((p) => p.toUpperCase()).join(' ') : usuario.toUpperCase();
}

export function resolverAnalistaOrigen(
  item: ItemAnalista,
  resolverQuienFn?: (guardado: string | null | undefined, correo?: string | null) => string,
): string {
  const limpiar = (raw?: string | null): string => {
    const valor = (raw ?? '').trim();
    if (!valor || valor === '—' || valor === '-') return '';
    const resuelto = resolverQuienFn
      ? (valor.includes('@') ? resolverQuienFn(null, valor) : resolverQuienFn(valor, null)).trim()
      : valor;
    if (!resuelto || resuelto === '—' || resuelto === '-') return '';
    if (resuelto.includes('@')) return derivarNombreDesdeCorreo(resuelto);
    return resuelto.toUpperCase();
  };

  if (item.docKind === 'oc' && item.ordenItem?.orden) {
    const o = item.ordenItem.orden as unknown as {
      oc_creada_por?: string | null;
      oc_emitida_por?: string | null;
      metodo_pago_por?: string | null;
      solicitante_email?: string | null;
    };
    return limpiar(
      o.oc_creada_por
        || o.oc_emitida_por
        || o.metodo_pago_por
        || o.solicitante_email
        || item.facturaOrigen?.subidoPor
        || item.analistaRaw,
    );
  }

  return limpiar(item.analistaRaw || item.facturaOrigen?.subidoPor);
}
