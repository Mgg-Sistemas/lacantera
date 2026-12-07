import { afterEach, describe, expect, it } from 'vitest';
import {
  configurarPermisosPush,
  estadoPushDispositivo,
  isModuloNotifActivo,
  modulosNotifDisponibles,
  permitePushModulo,
  setModuloNotifActivo,
} from './webpush';

afterEach(() => configurarPermisosPush(null));

describe('avisos según los permisos de La Cantera', () => {
  it('no emite sin una sesión con permisos resueltos', () => {
    configurarPermisosPush(null);
    expect(permitePushModulo('retenciones')).toBe(false);
    expect(permitePushModulo()).toBe(false);
  });

  it('Administración usa COMPRAS y el centro de costo usa COSTOS', () => {
    configurarPermisosPush((modulo) => modulo === 'COMPRAS');
    expect(permitePushModulo('administracion')).toBe(true);
    expect(permitePushModulo('compras')).toBe(true);
    expect(permitePushModulo('acopio')).toBe(false);
    expect(permitePushModulo('retenciones')).toBe(false);
    expect(modulosNotifDisponibles((modulo) => modulo === 'COMPRAS').map((m) => m.key))
      .toEqual(['administracion', 'compras']);
  });

  it('retira el permiso al cerrar la sesión', () => {
    configurarPermisosPush(() => true);
    expect(permitePushModulo('retenciones')).toBe(true);
    configurarPermisosPush(null);
    expect(permitePushModulo('retenciones')).toBe(false);
  });

  it('permite silenciar módulos individualmente y reporta estado sin navegador', async () => {
    setModuloNotifActivo('inventario', false);
    expect(isModuloNotifActivo('inventario')).toBe(false);
    setModuloNotifActivo('inventario', true);
    expect(isModuloNotifActivo('inventario')).toBe(true);

    const estado = await estadoPushDispositivo();
    expect(estado.soportado).toBe(false);
    expect(estado.permiso).toBe('no-soportado');
    expect(estado.swActivo).toBe(false);
  });
});
