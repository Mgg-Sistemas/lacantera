import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();
const subidas: string[] = [];

vi.mock('@/shared/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpc(...args),
    storage: { from: () => ({ upload: async (path: string) => { subidas.push(path); return { error: null }; } }) },
  },
}));

import { finalizarRetencion } from './retenciones.repository';
import type { Orden } from '@/shared/lib/types';

// Datos inventados.
const orden = { id: '1' } as unknown as Orden;
const pdf = () => new File(['x'], 'comprobante.pdf', { type: 'application/pdf' });

beforeEach(() => { rpc.mockReset().mockResolvedValue({ data: 1, error: null }); subidas.length = 0; });

describe('finalizar la retención de una OC', () => {
  it('envía el comprobante a la RPC de finalización', async () => {
    await finalizarRetencion({ orden, archivos: { iva: pdf() }, actor: 'prueba@ejemplo.com' });
    expect(subidas).toHaveLength(1);
    expect(rpc).toHaveBeenCalledWith('retencion_finalizar_orden', {
      p_orden_id: 1, p_comprobantes: { iva: { nombre: 'comprobante.pdf', path: subidas[0] } },
    });
  });

  it('propaga el rechazo cuando el rol no tiene permiso', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: new Error('Se requiere permiso de Retenciones para finalizar.') });
    await expect(finalizarRetencion({ orden, archivos: { iva: pdf() }, actor: 'prueba@ejemplo.com' }))
      .rejects.toThrow('Se requiere permiso de Retenciones');
  });

  it('un error de la base se propaga', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: new Error('fallo de red') });
    await expect(finalizarRetencion({ orden, archivos: { iva: pdf() }, actor: 'prueba@ejemplo.com' })).rejects.toThrow('fallo de red');
  });

  it('sin comprobantes no toca la base', async () => {
    await expect(finalizarRetencion({ orden, archivos: {}, actor: 'prueba@ejemplo.com' })).rejects.toThrow('al menos un comprobante');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('permite finalizar sin subir archivos cuando los impuestos ya están resueltos en el Libro Fiscal', async () => {
    await finalizarRetencion({ orden, archivos: {}, actor: 'prueba@ejemplo.com', permitirSinArchivo: true });
    expect(subidas).toHaveLength(0);
    expect(rpc).toHaveBeenCalledWith('retencion_finalizar_orden', { p_orden_id: 1, p_comprobantes: {} });
  });
});
