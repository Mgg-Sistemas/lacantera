import { describe, expect, it } from 'vitest'
import {
  construirWhatsappCombustible,
  esColumnaAplicableModoCombustible,
  obtenerMetricasFicha,
  resolverCabeceraTarjetaCombustible,
  type FilaReporteCombustible,
  type ResumenReporteCombustible,
} from './reporteMoldeable'

const FILA_EJEMPLO: FilaReporteCombustible = {
  id: 'CAT-320',
  equipo: 'Excavadora CAT 320',
  empresa: 'La Cantera',
  tipo: 'Excavadora',
  clase: 'maquinaria',
  ubicacion: 'Mina Peramanal',
  tanque: 'Tanque Principal (T1)',
  mes: 'Dic 2026',
  fecha: '2026-12-05',
  litros: 450,
  usd: 540,
  surtidos: 3,
  horas: 25,
  rendimiento: 18,
  horometro_ini: 1200,
  horometro_fin: 1225,
  kilometraje: null,
  tasa_promedio: 1.2,
  pct_total: 42.5,
  pct_tanque: 60,
  pct_capacidad: 15,
  capacidad_tanque: 3000,
}

const RESUMEN_EJEMPLO: ResumenReporteCombustible = {
  totalLitros: 1058,
  totalUsd: 1269.6,
  totalHoras: 58,
  totalSurtidos: 6,
  rendimientoPromedio: 18.24,
  tasaPromedio: 1.2,
  totalFilas: 1,
  totalEquipos: 1,
  topConsumidores: [{ nombre: 'Excavadora CAT 320', litros: 450, usd: 540, porcentaje: 42.5 }],
}

describe('combustible reporteMoldeable parity', () => {
  it('aplica reglas de columnas por modo incluyendo mes y fecha en detallado', () => {
    expect(esColumnaAplicableModoCombustible('mes', 'mes')).toBe(true)
    expect(esColumnaAplicableModoCombustible('mes', 'detallado')).toBe(false)
    expect(esColumnaAplicableModoCombustible('fecha', 'detallado')).toBe(true)
    expect(esColumnaAplicableModoCombustible('hora', 'equipo')).toBe(false)
  })

  it('genera métricas de ficha ejecutiva respetando conUsd=false', () => {
    const conDinero = obtenerMetricasFicha(FILA_EJEMPLO, ['litros', 'usd', 'horas', 'rendimiento'], true)
    expect(conDinero).toHaveLength(4)
    expect(conDinero.some((m) => m.clave === 'usd')).toBe(true)

    const sinDinero = obtenerMetricasFicha(FILA_EJEMPLO, ['litros', 'usd', 'horas', 'rendimiento'], false)
    expect(sinDinero.some((m) => m.clave === 'usd')).toBe(false)
  })

  it('arma cabecera de tarjeta y texto WhatsApp sin filtrar USD si conUsd=false', () => {
    const cab = resolverCabeceraTarjetaCombustible(FILA_EJEMPLO, 'equipo')
    expect(cab.titulo).toBe('Excavadora CAT 320')
    expect(cab.badge).toContain('42.5%')

    const wspSinUsd = construirWhatsappCombustible([FILA_EJEMPLO], RESUMEN_EJEMPLO, {
      empresa: 'Minería Internacional TS',
      titulo: 'Reporte por Equipo',
      desde: '2026-12-01',
      hasta: '2026-12-07',
      conUsd: false,
    })
    expect(wspSinUsd).toContain('MINERÍA INTERNACIONAL TS')
    expect(wspSinUsd).not.toContain('Valorizado USD')
  })
})
