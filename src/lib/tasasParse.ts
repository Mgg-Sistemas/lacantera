/* ============================================================
   La Cantera · Helpers puros de Tasas Cambiarias
   - Parseo de decimales venezolanos (947,40 / 1.234,56 / 947.40)
   - Resolución de tasa vigente en fines de semana y feriados:
     1) Prioriza correcciones manuales (automatica === false) del día o fecha valor
     2) En fines de semana/feriados prioriza la fecha valor del próximo hábil (lunes)
        y garantiza conservar el mayor valor frente a filas automáticas previas
     3) En días hábiles prioriza la fila del día antes que arrastres previos
   ============================================================ */

export interface FilaTasaCambioSimple {
  tasa: number | string;
  fecha: string;
  fuente: string;
  automatica?: boolean | null;
}

export interface ResultadoEleccionTasa {
  tasa: string;
  valor: number;
  fecha: string;
  fuente: string;
  arrastrada: boolean;
  esManual: boolean;
}

/** Convierte entrada libre con coma o punto decimal ("947,40", "1.234,56", "947.40") a número positivo o NaN. */
export function parsearMontoTasa(raw: string): number {
  const limpio = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!limpio) return Number.NaN;
  const normalizado = limpio.includes(',')
    ? limpio.replace(/\./g, '').replace(',', '.')
    : limpio;
  const n = Number(normalizado);
  return Number.isFinite(n) && n > 0 ? n : Number.NaN;
}

/**
 * Elige la fila vigente desde `tasas_cambio` respetando:
 * - Prioridad absoluta de ajuste manual (`automatica === false`) vigente en `[hoy, fechaValor]`
 * - En fin de semana / feriado bancario (`esNoHabil`), prioriza `fechaValor` (lunes/próximo hábil)
 *   y toma el mayor valor entre filas automáticas de `fechaValor` y `hoy` para no degradar al viernes.
 * - En día hábil, `hoy` manda y una fila previa marca `arrastrada = true`.
 */
export function elegirFilaTasaVigente(
  filas: FilaTasaCambioSimple[],
  opts: { hoy: string; fechaValor: string; esNoHabil: boolean },
): ResultadoEleccionTasa | null {
  const validas = filas
    .map((r) => ({ ...r, valor: Number(r.tasa) }))
    .filter((r) => Number.isFinite(r.valor) && r.valor > 0);
  if (validas.length === 0) return null;

  const ordenadas = [...validas].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const { hoy, fechaValor, esNoHabil } = opts;
  const limite = fechaValor > hoy ? fechaValor : hoy;
  const vigentes = ordenadas.filter((r) => r.fecha <= limite);
  if (vigentes.length === 0) return null;

  // 1. Corrección manual activa (automatica === false) para fechaValor u hoy.
  //    Entre varias manuales recientes (>= hoy), manda la de fecha valor / mayor fecha.
  const manualValor = vigentes.find((r) => r.automatica === false && r.fecha === fechaValor);
  const manualHoyOFuturo = manualValor ?? vigentes.find((r) => r.automatica === false && r.fecha >= hoy);
  if (manualHoyOFuturo) {
    return {
      tasa: String(manualHoyOFuturo.tasa),
      valor: manualHoyOFuturo.valor,
      fecha: manualHoyOFuturo.fecha,
      fuente: manualHoyOFuturo.fuente,
      arrastrada: false,
      esManual: true,
    };
  }

  // 2. Fin de semana o feriado bancario: priorizar tasa del próximo hábil (fechaValor / > hoy)
  //    y garantizar el mayor valor entre hoy/previas y fechaValor para no quedar en viernes.
  if (esNoHabil) {
    const futura = vigentes.find((r) => r.fecha === fechaValor) ?? vigentes.find((r) => r.fecha > hoy);
    const hoyOReciente = vigentes.find((r) => r.fecha === hoy) ?? vigentes[0];
    if (futura) {
      const usarHoySiMayor = hoyOReciente && hoyOReciente.fecha >= hoy && hoyOReciente.valor > futura.valor;
      const ganadora = usarHoySiMayor ? hoyOReciente : futura;
      return {
        tasa: String(ganadora.tasa),
        valor: ganadora.valor,
        fecha: futura.fecha,
        fuente: ganadora.fuente,
        arrastrada: false,
        esManual: ganadora.automatica === false,
      };
    }
    if (hoyOReciente) {
      return {
        tasa: String(hoyOReciente.tasa),
        valor: hoyOReciente.valor,
        fecha: hoyOReciente.fecha,
        fuente: hoyOReciente.fuente,
        arrastrada: hoyOReciente.fecha < hoy,
        esManual: hoyOReciente.automatica === false,
      };
    }
  }

  // 3. Día hábil bancario: la fila más reciente hasta hoy (si < hoy, va arrastrada).
  const delDia = vigentes.find((r) => r.fecha === hoy);
  const elegida = delDia ?? vigentes[0];
  return {
    tasa: String(elegida.tasa),
    valor: elegida.valor,
    fecha: elegida.fecha,
    fuente: elegida.fuente,
    arrastrada: elegida.fecha < hoy,
    esManual: elegida.automatica === false,
  };
}
