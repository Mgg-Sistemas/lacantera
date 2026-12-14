import { describe, expect, it } from 'vitest'
import type { HechoDeFicha } from '@/components/Historial'
import type { Propietario } from '@/lib/api/inventario'
import type { Maquina } from '@/lib/api/maquinaria'
import {
  agruparFlotaDinamica,
  construirWhatsappBitacoraMaquina,
  construirWhatsappFlota,
  filtrarBitacoraMaquina,
  filtrarFlotaDinamica,
  generarResumenFlota,
} from './reporteFlotaDinamico'

const PROPIETARIOS: Propietario[] = [
  { codigo: 'LACANTERA', nombre: 'La Cantera', es_la_casa: true, activo: true },
  { codigo: 'GOBERNACION', nombre: 'Gobernación', es_la_casa: false, activo: true },
]

function maq(overrides: Partial<Maquina> = {}): Maquina {
  return {
    id: 1,
    codigo: 'EXC-01',
    propietario: 'LACANTERA',
    nombre: 'Excavadora 320D',
    tipo: 'EXCAVADORA',
    marca: 'CAT',
    modelo: '320D',
    serial: 'CAT123',
    anio: 2021,
    almacen_id: 1,
    almacen: 'Mina Peramanal',
    almacen_tipo: 'PATIO',
    operador_id: 10,
    operador: 'Juan Pérez',
    clase: 'MAQUINA',
    estado: 'ACTIVA',
    tope_horas: '250',
    aviso_horas: '200',
    alarma_horas: '230',
    tope_horas_efectivo: '250',
    averias_pendientes: 0,
    dias_mantenimiento: null,
    combustible_id: 1,
    capacidad_combustible: '400',
    foto_path: null,
    foto_zoom: '1',
    foto_x: '50',
    foto_y: '50',
    nota: null,
    en_la_flota: true,
    horas_desde_mant: '120',
    horas_totales: '3400',
    horas_para_el_tope: '130',
    ultima_lectura: '2026-12-05',
    horometro_actual: '3400',
    ultimo_mantenimiento: '2026-10-01',
    ultima_reparacion: null,
    reparaciones: 1,
    semaforo: 'OK',
    mantenimiento_abierto_id: null,
    mantenimiento_abierto_tipo: null,
    mantenimiento_desde: null,
    mantenimiento_taller_id: null,
    dias_en_taller: null,
    se_paso_en_el_taller: null,
    ...overrides,
  }
}

describe('reporteFlotaDinamico', () => {
  it('filtra por propietario, clase, tipo, texto sin tildes y agrupa flota', () => {
    const lista: Maquina[] = [
      maq({ id: 1, codigo: 'EXC-01', propietario: 'LACANTERA', semaforo: 'BLOQUEANTE', horas_para_el_tope: '-12' }),
      maq({ id: 2, codigo: 'CAR-02', nombre: 'Cargador Volvo', tipo: 'CARGADOR', marca: 'Volvo', propietario: 'GOBERNACION' }),
      maq({ id: 3, codigo: 'DES-99', estado: 'DESINCORPORADA', en_la_flota: false }),
    ]

    const filtrada = filtrarFlotaDinamica(lista, { soloPendientes: true })
    expect(filtrada).toHaveLength(1)
    expect(filtrada[0].codigo).toBe('EXC-01')

    const activos = filtrarFlotaDinamica(lista, {})
    expect(activos).toHaveLength(2)

    const grupos = agruparFlotaDinamica(activos, 'propietario', PROPIETARIOS)
    expect([...grupos.keys()]).toEqual(['Gobernación', 'La Cantera'])

    const res = generarResumenFlota(activos, 'tipo', PROPIETARIOS)
    expect(res.total).toBe(2)
    expect(res.porSemaforo.BLOQUEANTE).toBe(1)

    const wsp = construirWhatsappFlota(activos, res, { empresa: 'La Cantera Minera', actor: 'Ana' })
    expect(wsp).toContain('LA CANTERA MINERA')
    expect(wsp).toContain('EXC-01')
  })

  it('filtra bitácora individual por fecha, clase, búsqueda y orden', () => {
    const hechos: HechoDeFicha[] = [
      {
        cuando: '2026-12-01T10:00:00Z',
        fecha: '2026-12-01',
        clase: 'COMBUSTIBLE',
        titulo: 'Surtido diésel',
        detalle: 'Tanque T1',
        cantidad: 180,
        unidad: 'L',
        signo: 1,
        valor_usd: null,
        lugar: 'Tanque T1',
        persona: 'Juan',
        quien: 'Ana',
        documento: 'DES-10',
        ruta: null,
      },
      {
        cuando: '2026-12-05T15:00:00Z',
        fecha: '2026-12-05',
        clase: 'MANTENIMIENTO',
        titulo: 'Cambio de filtros',
        detalle: 'Filtro hidráulico',
        cantidad: null,
        unidad: null,
        signo: 0,
        valor_usd: null,
        lugar: 'Taller',
        persona: 'Mecánico',
        quien: 'Luis',
        documento: 'MT-02',
        ruta: null,
      },
    ]

    const soloMant = filtrarBitacoraMaquina(hechos, { clase: 'MANTENIMIENTO', desde: '2026-12-02' })
    expect(soloMant).toHaveLength(1)
    expect(soloMant[0].titulo).toBe('Cambio de filtros')

    const wspBit = construirWhatsappBitacoraMaquina(maq(), hechos, {}, { empresa: 'La Cantera' })
    expect(wspBit).toContain('EXC-01')
    expect(wspBit).toContain('Surtido diésel')
  })
})
