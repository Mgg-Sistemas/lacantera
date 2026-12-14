import { describe, expect, it } from 'vitest';
import type { MensajeOrdenDelivery } from './ordenChatDelivery';
import { atencionesVigentes } from './atenciones';

const ahora = Date.parse('2026-12-10T12:00:00Z');
const base: MensajeOrdenDelivery = {
  id: 1,
  orden_id: 101,
  autor: 'u-analista',
  autor_nombre: 'Analista',
  texto: 'Atención',
  leido_por: ['u-analista'],
  creado_en: '2026-12-10T11:50:00Z',
  tipo: 'evento',
  evento: 'delivery_atencion',
  meta: { version: 1, lat: 10.60, lng: -66.74, nota: 'Usar puerta lateral', vence: '2026-12-10T12:50:00Z' },
};

const respuesta = (evento: string, extra: Partial<MensajeOrdenDelivery> = {}): MensajeOrdenDelivery => ({
  ...base,
  id: 2,
  autor: 'u-conductor',
  autor_nombre: 'Conductor',
  creado_en: '2026-12-10T11:55:00Z',
  evento,
  meta: { atencion_id: 1 },
  ...extra,
});

describe('Indicaciones compartidas de Delivery', () => {
  it('admite avisos sin texto y puntos repetidos que caducan a los 15 segundos', () => {
    const corto = {
      ...base,
      creado_en: new Date(ahora).toISOString(),
      meta: { ...base.meta, nota: '', vence: new Date(ahora + 15000).toISOString() },
    };
    expect(atencionesVigentes([corto, { ...corto, id: 2 }], ahora + 14999)).toHaveLength(2);
    expect(atencionesVigentes([corto], ahora + 15000)).toEqual([]);
  });

  it('aplica edición antes de caducar y no resucita un marcador retirado', () => {
    const corto = { ...base, meta: { ...base.meta, vence: '2026-12-10T11:50:15Z' } };
    const edicion = respuesta('delivery_atencion_editada', {
      meta: { version: 1, atencion_id: 1, nota: '', vence: '2026-12-10T12:50:00Z' },
    });
    expect(atencionesVigentes([corto, edicion], ahora)).toMatchObject([{ nota: '', vence: '2026-12-10T12:50:00Z' }]);
    expect(atencionesVigentes([corto, respuesta('delivery_atencion_retirada', { creado_en: '2026-12-10T11:51:00Z' }), edicion], ahora)).toEqual([]);
    expect(atencionesVigentes([corto, { ...edicion, orden_id: 999 }], ahora)).toEqual([]);
  });

  it('conserva punto, nota y autor de una indicación vigente', () => {
    const [a] = atencionesVigentes([base], ahora);
    expect(a.punto).toEqual({ lat: 10.60, lng: -66.74 });
    expect(a.nota).toBe('Usar puerta lateral');
    expect(a.autor).toBe('Analista');
  });

  it('oculta al caducar sin modificar mensajes originales', () => {
    expect(atencionesVigentes([base], Date.parse('2026-12-10T12:50:00Z'))).toEqual([]);
    expect(base.meta?.nota).toBe('Usar puerta lateral');
  });

  it('muestra confirmaciones individuales sin duplicados', () => {
    const visto = respuesta('delivery_atencion_vista');
    const [a] = atencionesVigentes([visto, base, { ...visto, id: 3 }], ahora);
    expect(a.vistos).toEqual([{ actor: 'u-conductor', nombre: 'Conductor' }]);
  });

  it('retirar deja de mostrar el marcador aunque luego llegue una confirmación', () => {
    expect(atencionesVigentes([base, respuesta('delivery_atencion_retirada'), respuesta('delivery_atencion_vista', { id: 3 })], ahora)).toEqual([]);
  });

  it('una respuesta de otra orden no retira ni confirma el marcador', () => {
    const [a] = atencionesVigentes(
      [base, respuesta('delivery_atencion_retirada', { orden_id: 202 }), respuesta('delivery_atencion_vista', { orden_id: 202 })],
      ahora,
    );
    expect(a.vistos).toEqual([]);
  });

  it('descarta coordenadas inválidas y caducidades excesivas', () => {
    expect(atencionesVigentes([{ ...base, meta: { ...base.meta, lat: 100 } }], ahora)).toEqual([]);
    expect(atencionesVigentes([{ ...base, meta: { ...base.meta, vence: '2026-12-15T12:50:00Z' } }], ahora)).toEqual([]);
  });

  it('no interpreta mensajes comunes ni versiones desconocidas como marcadores', () => {
    expect(atencionesVigentes([{ ...base, evento: null }, { ...base, meta: { ...base.meta, version: 2 } }], ahora)).toEqual([]);
  });
});
