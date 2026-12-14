import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ getUser: vi.fn(), perfilSingle: vi.fn(), insert: vi.fn(), single: vi.fn() }));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { getUser: db.getUser },
    from: (table: string) =>
      table === 'perfiles'
        ? { select: () => ({ eq: () => ({ maybeSingle: db.perfilSingle }) }) }
        : { insert: db.insert },
  },
}));
vi.mock('@/shared/lib/useRealtime', () => ({ useRealtime: vi.fn() }));

import { crearAtencion, editarAtencion, responderAtencion } from './atenciones.repository';

const a = { id: 1, ordenId: 101, punto: { lat: 10.6, lng: -66.74 }, nota: 'Puerta lateral', vence: '', autor: 'Analista', vistos: [] };

beforeEach(() => {
  vi.clearAllMocks();
  db.getUser.mockResolvedValue({
    data: { user: { id: 'u-analista', email: 'analista@demo.test', user_metadata: { nombre: 'Analista' } } },
    error: null,
  });
  db.perfilSingle.mockResolvedValue({ data: { nombre: 'Analista', usuario: 'analista' }, error: null });
  db.single.mockResolvedValue({ data: { id: 1 }, error: null });
  db.insert.mockReturnValue({ select: () => ({ single: db.single }) });
});

describe('persistencia de Atención en compras_mensajes', () => {
  it('guarda el autor autenticado y coordenadas sin modificar el pedido', async () => {
    await crearAtencion(101, a.punto, ' Puerta lateral ', 60);
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({
      orden_id: 101,
      tipo: 'evento',
      evento: 'delivery_atencion',
      autor: 'u-analista',
      meta: expect.objectContaining({ nota: 'Puerta lateral', lat: 10.6, lng: -66.74 }),
    }));
  });

  it('rechaza entradas inválidas antes de escribir', async () => {
    await expect(crearAtencion(101, a.punto, 'a'.repeat(301), 60)).rejects.toThrow();
    await expect(crearAtencion(101, a.punto, 'nota', 0)).rejects.toThrow();
    await expect(crearAtencion(101, a.punto, 'nota', 86401)).rejects.toThrow();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it('crea varios avisos sin nota con 15 segundos por defecto', async () => {
    const inicio = Date.now();
    await Promise.all([crearAtencion(101, a.punto), crearAtencion(101, a.punto)]);
    expect(db.insert).toHaveBeenCalledTimes(2);
    for (const [ev] of db.insert.mock.calls) {
      expect(ev.meta.nota).toBe('');
      expect(Date.parse(ev.meta.vence) - inicio).toBeGreaterThanOrEqual(15000);
      expect(Date.parse(ev.meta.vence) - inicio).toBeLessThan(16000);
    }
  });

  it('editar prolonga el aviso desde ahora sin reemplazar el historial', async () => {
    const inicio = Date.now();
    await editarAtencion(a, '', 300);
    const ev = db.insert.mock.calls[0][0];
    expect(ev).toMatchObject({ orden_id: 101, evento: 'delivery_atencion_editada', meta: { atencion_id: 1, nota: '' } });
    expect(Date.parse(ev.meta.vence) - inicio).toBeGreaterThanOrEqual(300000);
  });

  it('no muestra éxito cuando falla la escritura o la sesión', async () => {
    db.single.mockResolvedValue({ error: { message: 'denegado' } });
    await expect(crearAtencion(101, a.punto, 'nota', 60)).rejects.toThrow('denegado');
    db.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(crearAtencion(101, a.punto, 'nota', 60)).rejects.toThrow('sesión');
    expect(db.insert).toHaveBeenCalledTimes(1);
  });

  it('Vista y Retirada agregan eventos referenciados al mismo pedido', async () => {
    await responderAtencion(a, 'vista');
    await responderAtencion(a, 'retirada');
    expect(db.insert).toHaveBeenNthCalledWith(1, expect.objectContaining({
      orden_id: 101,
      evento: 'delivery_atencion_vista',
      meta: { version: 1, atencion_id: 1 },
    }));
    expect(db.insert).toHaveBeenNthCalledWith(2, expect.objectContaining({
      orden_id: 101,
      evento: 'delivery_atencion_retirada',
    }));
  });
});
