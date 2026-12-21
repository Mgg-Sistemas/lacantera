import { describe, expect, it } from 'vitest';
import { makePreset, packGrid2D, sanitizeLayout, widgetPermitido } from './bentoEngine';
import type { DashboardWidgetDef } from './dashboard.types';

const WIDGETS: DashboardWidgetDef[] = [
  {
    id: 'kpi.compras',
    modulo: 'COMPRAS',
    labelModulo: 'Compras',
    icon: '🛒',
    accent: '#f59e0b',
    tier: 1,
    kicker: 'KPI Crítico',
    titulo: 'Esperan aprobación',
    descripcion: 'Compras',
    minNivel: 'lectura',
    canPrincipal: true,
    defW: 6,
    defH: 1,
    ruta: '/app/pedidos',
  },
  {
    id: 'kpi.inventario',
    modulo: 'INVENTARIO',
    labelModulo: 'Inventario',
    icon: '📦',
    accent: '#10b981',
    tier: 1,
    kicker: 'KPI Crítico',
    titulo: 'Inventario',
    descripcion: 'Inventario',
    minNivel: 'lectura',
    canPrincipal: true,
    defW: 4,
    defH: 1,
    ruta: '/app/inventario',
  },
  {
    id: 'act.cola',
    modulo: 'ANY_TASK',
    labelModulo: 'Alertas',
    icon: '⚡',
    accent: '#cc3f00',
    tier: 2,
    kicker: 'Acciones',
    titulo: 'Requiere atención',
    descripcion: 'Cola',
    minNivel: 'lectura',
    canPrincipal: false,
    defW: 6,
    defH: 2,
    ruta: '/app',
  },
  {
    id: 'kpi.despachos',
    modulo: 'DESPACHOS_OR_FACTURACION',
    labelModulo: 'Despachos',
    icon: '🚚',
    accent: '#fb923c',
    tier: 2,
    kicker: 'Salidas',
    titulo: 'Despachos y ventas',
    descripcion: 'Despachos',
    minNivel: 'lectura',
    canPrincipal: true,
    defW: 6,
    defH: 1,
    ruta: '/app/facturacion/notas-entrega',
  },
];

describe('bentoEngine (La Cantera)', () => {
  it('filtra widgets estrictamente por permisos efectivos', () => {
    const puedeSoloInv = (m: string) => m === 'INVENTARIO';
    expect(widgetPermitido(WIDGETS[0], puedeSoloInv, ['INVENTARIO'])).toBe(false);
    expect(widgetPermitido(WIDGETS[1], puedeSoloInv, ['INVENTARIO'])).toBe(true);
    expect(widgetPermitido(WIDGETS[2], puedeSoloInv, ['INVENTARIO'])).toBe(true);
    expect(widgetPermitido(WIDGETS[3], puedeSoloInv, ['INVENTARIO'])).toBe(false);

    const puedeFact = (m: string) => m === 'FACTURACION';
    expect(widgetPermitido(WIDGETS[3], puedeFact, ['FACTURACION'])).toBe(true);
  });

  it('genera preset bento balanceado y empaqueta sin solapamientos', () => {
    const allowed = new Set(WIDGETS.map((w) => w.id));
    const layout = makePreset('bento', WIDGETS, allowed);
    expect(layout.principalId).toBe('kpi.compras');

    const { placed } = packGrid2D(
      WIDGETS.filter((w) => w.id !== layout.principalId),
      layout.sizes,
      1400,
    );
    expect(placed).toHaveLength(3);
    for (const p of placed) {
      expect(p.col + p.effectiveW).toBeLessThanOrEqual(12);
    }
  });

  it('sanitiza layouts corruptos conservando nuevos widgets', () => {
    const allowed = new Set(WIDGETS.map((w) => w.id));
    const fallback = makePreset('bento', WIDGETS, allowed);
    const result = sanitizeLayout({ orden: ['inexistente'], sizes: { 'kpi.compras': { w: 99, h: 9 } } }, WIDGETS, fallback);
    expect(result.orden).toHaveLength(WIDGETS.length);
    expect(result.sizes['kpi.compras'].w).toBe(fallback.sizes['kpi.compras'].w);
    expect(result.sizes['kpi.compras'].h).toBe(fallback.sizes['kpi.compras'].h);
  });

  it('colapsa todos los bloques a 12 columnas en pantallas móviles', () => {
    const allowed = new Set(WIDGETS.map((w) => w.id));
    const layout = makePreset('tres', WIDGETS, allowed);
    const { placed } = packGrid2D(WIDGETS, layout.sizes, 480);
    for (const p of placed) {
      expect(p.effectiveW).toBe(12);
    }
  });
});
