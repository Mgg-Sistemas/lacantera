import { describe, expect, it } from 'vitest';
import type { Usuario } from '@/shared/lib/types';
import { participaCompras, referenciasDelivery, validarTextoDelivery } from './chatDeliveryScope';

const u = {
  id: 'u1',
  nombre: 'Ana',
  apellido: 'López',
  email: 'ana@demo.test',
  role: 'COMPRADOR',
  estado: 'activo',
  departamento: 'Abastecimiento',
} as Usuario;

const orden = {
  codigo: 'SP-2026-001',
  oc_codigo: 'OC-2026-001',
  items: [{ nombre: 'Tornillo' }],
  proveedor_id: 1,
  almacen_destino_nombre: 'Almacén General',
};
const refs = referenciasDelivery(orden, { nombre: 'Proveedor de prueba', direccion: 'Calle 1' });
const personas = [{ usuario: u, link: '#/app/compras/1' }];

describe('alcance exclusivo del chat desde Delivery', () => {
  it('usa permisos de Compras y no el nombre del departamento', () => {
    expect(participaCompras(u, 'ESCRITURA', false, false)).toBe(true);
    expect(participaCompras({ ...u, departamento: 'Transporte' }, 'TOTAL', false, false)).toBe(true);
    expect(participaCompras({ ...u, departamento: 'Compras' }, 'NINGUNO', false, false)).toBe(false);
  });

  it('excluye solo lectura, inactivos y roles solo_telefono', () => {
    expect(participaCompras(u, 'LECTURA', false, false)).toBe(false);
    expect(participaCompras(u, 'ESCRITURA', false, true)).toBe(false);
    expect(participaCompras({ ...u, estado: 'inactivo' }, 'ESCRITURA', false, false)).toBe(false);
  });

  it('respeta al administrador activo', () => {
    expect(participaCompras(u, 'NINGUNO', true, true)).toBe(true);
  });

  it('solo construye referencias de esta orden', () => {
    expect(refs.map((r) => r.codigo)).toEqual(['OC-2026-001', 'SP-2026-001', 'ITEM-1', 'PROVEEDOR', 'UBICACION']);
    expect(refs.find((r) => r.codigo === 'ITEM-1')?.textoInsercion).toContain('Tornillo');
    expect(referenciasDelivery({ ...orden, items: [], proveedor_id: null, almacen_destino_nombre: null })).toHaveLength(2);
  });

  it('resuelve únicamente nombres completos o correos verificados', () => {
    expect(validarTextoDelivery('@Ana López revisa #ITEM-1. @ana@demo.test', personas, refs)).toEqual(personas);
  });

  it('rechaza menciones manuales fuera del flujo y prefijos de correo', () => {
    for (const mensaje of ['@tesoreria@demo.test revisa', '@Desconocido revisa', '@ana@demo.test.evil revisa', '@Ana Perez revisa']) {
      expect(() => validarTextoDelivery(mensaje, personas, refs)).toThrow('Compras');
    }
  });

  it('rechaza nombres homónimos y permite identificar por correo', () => {
    const duplicados = [...personas, { usuario: { ...u, id: 'u2', email: 'otra@demo.test' }, link: '#/app/compras/1' }];
    expect(() => validarTextoDelivery('@Ana López hola', duplicados, refs)).toThrow('Compras');
    expect(validarTextoDelivery('@ana@demo.test hola', duplicados, refs)).toEqual(personas);
  });

  it('no admite órdenes ajenas ni ítems inexistentes escritos a mano', () => {
    for (const texto of ['ver #OC-2026-002', 'ver #ITEM-2', 'ver #OC-']) {
      expect(() => validarTextoDelivery(texto, personas, refs)).toThrow('Solo puedes');
    }
    expect(validarTextoDelivery('Ver #PROVEEDOR y #UBICACION de #OC-2026-001', personas, refs)).toEqual([]);
  });

  it('sin participantes no admite ninguna mención', () => {
    expect(() => validarTextoDelivery('@ana@demo.test', [], refs)).toThrow('Compras');
  });
});
