import { describe, expect, it } from 'vitest';
import { elegirFilaTasaVigente, parsearMontoTasa } from './tasasParse';
import { resolverDiaValorBcv } from './calendarioBancario';

describe('tasasParse · fin de semana (lunes) y ajuste manual', () => {
  it('parsea montos con coma o punto decimal estilo venezolano', () => {
    expect(parsearMontoTasa('947,40')).toBe(947.4);
    expect(parsearMontoTasa('1.234,56')).toBe(1234.56);
    expect(parsearMontoTasa('947.4028')).toBe(947.4028);
    expect(parsearMontoTasa('')).toBeNaN();
    expect(parsearMontoTasa('-5')).toBeNaN();
  });

  it('el sábado 2026-12-19 resuelve fechaValor al lunes 2026-12-21', () => {
    const info = resolverDiaValorBcv('2026-12-19');
    expect(info.esFinDeSemana).toBe(true);
    expect(info.fechaValor).toBe('2026-12-21');
    expect(info.diaValorNombre).toBe('Lunes');
  });

  it('en fin de semana prioriza la tasa del lunes y conserva el mayor valor frente a una lectura del sábado', () => {
    const res = elegirFilaTasaVigente(
      [
        { fecha: '2026-12-21', tasa: '947.4028', fuente: 'BCV', automatica: true },
        { fecha: '2026-12-19', tasa: '940.7704', fuente: 'BCV', automatica: true },
        { fecha: '2026-12-18', tasa: '940.7704', fuente: 'BCV', automatica: true },
      ],
      { hoy: '2026-12-19', fechaValor: '2026-12-21', esNoHabil: true },
    );

    expect(res?.valor).toBe(947.4028);
    expect(res?.fecha).toBe('2026-12-21');
    expect(res?.arrastrada).toBe(false);
  });

  it('en fin de semana respeta siempre el ajuste manual sobre filas automáticas', () => {
    const res = elegirFilaTasaVigente(
      [
        { fecha: '2026-12-21', tasa: '947.40', fuente: 'BCV', automatica: true },
        { fecha: '2026-12-19', tasa: '960.50', fuente: 'BCV', automatica: false },
      ],
      { hoy: '2026-12-19', fechaValor: '2026-12-21', esNoHabil: true },
    );

    expect(res?.valor).toBe(960.5);
    expect(res?.esManual).toBe(true);
    expect(res?.arrastrada).toBe(false);
  });

  it('en día hábil devuelve arrastrada=true si solo hay tasa de un día anterior', () => {
    const res = elegirFilaTasaVigente(
      [{ fecha: '2026-12-15', tasa: '935.10', fuente: 'BCV', automatica: true }],
      { hoy: '2026-12-16', fechaValor: '2026-12-16', esNoHabil: false },
    );

    expect(res?.valor).toBe(935.1);
    expect(res?.arrastrada).toBe(true);
  });
});
