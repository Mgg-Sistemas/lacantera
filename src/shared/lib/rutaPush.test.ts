import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { normalizarRutaPush } from './rutaPush';

describe('enlaces PWA de GT adaptados a BrowserRouter', () => {
  const rutas = [
    ['', '/app'], ['/', '/app'], ['/retenciones', '/app/retenciones'],
    ['/#/app/administracion?tab=documentos', '/app/administracion?tab=documentos'],
    ['#/retenciones', '/app/retenciones'], ['/app/cuenta', '/app/cuenta'],
    ['/v/documento', '/v/documento'], ['/entrar', '/entrar'],
    ['https://otro.example/app', '/app'], ['//otro.example', '/app'],
    ['javascript:alert(1)', '/app'], ['/app\\otro', '/app'],
  ];
  it.each(rutas)('normaliza %s como %s en cliente y service worker', (entrada, esperado) => {
    const contexto: Record<string, unknown> = { self: { addEventListener() {} } };
    runInNewContext(readFileSync('public/sw.js', 'utf8') + '\nthis.normalizar = normalizarDestino;', contexto);
    expect(normalizarRutaPush(entrada)).toBe(esperado);
    expect((contexto.normalizar as (s: string) => string)(entrada)).toBe(esperado);
  });

  it('acepta push con JSON null sin perder la notificación', async () => {
    const handlers: Record<string, (event: unknown) => void> = {};
    const avisos: string[] = [];
    const self = {
      addEventListener: (tipo: string, handler: (event: unknown) => void) => { handlers[tipo] = handler; },
      registration: { showNotification: async (titulo: string) => { avisos.push(titulo); } },
    };
    runInNewContext(readFileSync('public/sw.js', 'utf8'), { self });
    const esperas: Promise<unknown>[] = [];
    handlers.push({ data: { json: () => null }, waitUntil: (p: Promise<unknown>) => esperas.push(p) });
    await Promise.all(esperas);
    expect(avisos).toEqual(['Minería Internacional TS · La Cantera']);
  });
});
