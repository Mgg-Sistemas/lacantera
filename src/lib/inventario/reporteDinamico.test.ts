import { describe, expect, it } from 'vitest'
import type { Articulo, CategoriaDeInventario } from '@/lib/api/catalogo'
import type { Almacen, Existencia, Movimiento, Propietario } from '@/lib/api/inventario'
import {
  construirFichasEjecutivasInventario,
  construirWhatsappInventario,
  procesarReporteDinamicoInventario,
  procesarReporteMovimientosInventario,
} from './reporteDinamico'

const ALMACENES: Almacen[] = [
  {
    id: 1,
    codigo: 'ALM-GEN',
    nombre: 'Almacén General',
    tipo: 'PRINCIPAL',
    ubicacion: null,
    recibe_compras: true,
    activo: true,
    propietario: 'LACANTERA',
  },
  {
    id: 2,
    codigo: 'CONT-01',
    nombre: 'Container Planta',
    tipo: 'CONTAINER',
    ubicacion: null,
    recibe_compras: false,
    activo: true,
    propietario: 'LACANTERA',
  },
  {
    id: 3,
    codigo: 'GOB-01',
    nombre: 'Container Gobernación',
    tipo: 'CONTAINER',
    ubicacion: null,
    recibe_compras: false,
    activo: true,
    propietario: 'GOBERNACION',
  },
]

const PROPIETARIOS: Propietario[] = [
  { codigo: 'LACANTERA', nombre: 'La Cantera', es_la_casa: true, activo: true },
  { codigo: 'GOBERNACION', nombre: 'Gobernación', es_la_casa: false, activo: true },
]

const CATEGORIAS: CategoriaDeInventario[] = [
  { codigo: 'REPUESTOS', etiqueta: 'Repuestos', orden: 1, es_consumible: false, activo: true, en_uso: true },
]

const ARTICULOS: Articulo[] = [
  {
    id: 10,
    codigo: 'SKU-10',
    codigo_anterior: null,
    nombre: 'Filtro hidráulico',
    descripcion: null,
    categoria: 'REPUESTOS',
    unidad: 'UND',
    densidad_ton_m3: null,
    inventariable: true,
    reparable: false,
    stock_minimo: '5',
    activo: true,
    motivo_estado: null,
    estado_cambiado_por: null,
    estado_cambiado_en: null,
    modo_entrega: 'CONSUMIBLE',
    presentacion: null,
    unidades_por_presentacion: null,
    nota: null,
    creado_por: null,
    creado_en: null,
  } as Articulo,
]

const EXISTENCIAS: Existencia[] = [
  {
    almacen_id: 1,
    almacen_codigo: 'ALM-GEN',
    almacen: 'Almacén General',
    almacen_tipo: 'PRINCIPAL',
    articulo_id: 10,
    articulo_codigo: 'SKU-10',
    articulo: 'Filtro hidráulico',
    categoria: 'REPUESTOS',
    unidad: 'UND',
    stock_minimo: '5',
    existencia: '10',
    prestadas: '0',
    disponibles: '10',
    valor_usd: '100',
    costo_promedio_usd: '10',
    ultimo_movimiento: null,
    existencia_propia: '10',
    existencia_ajena: '0',
    duenos: ['LACANTERA'],
    existencia_sin_valorar: '0',
  },
  {
    almacen_id: 2,
    almacen_codigo: 'CONT-01',
    almacen: 'Container Planta',
    almacen_tipo: 'CONTAINER',
    articulo_id: 10,
    articulo_codigo: 'SKU-10',
    articulo: 'Filtro hidráulico',
    categoria: 'REPUESTOS',
    unidad: 'UND',
    stock_minimo: '5',
    existencia: '4',
    prestadas: '0',
    disponibles: '4',
    valor_usd: '40',
    costo_promedio_usd: '10',
    ultimo_movimiento: null,
    existencia_propia: '4',
    existencia_ajena: '0',
    duenos: ['LACANTERA'],
    existencia_sin_valorar: '0',
  },
  {
    almacen_id: 3,
    almacen_codigo: 'GOB-01',
    almacen: 'Container Gobernación',
    almacen_tipo: 'CONTAINER',
    articulo_id: 10,
    articulo_codigo: 'SKU-10',
    articulo: 'Filtro hidráulico',
    categoria: 'REPUESTOS',
    unidad: 'UND',
    stock_minimo: '5',
    existencia: '8',
    prestadas: '0',
    disponibles: '8',
    valor_usd: '80',
    costo_promedio_usd: '10',
    ultimo_movimiento: null,
    existencia_propia: '0',
    existencia_ajena: '8',
    duenos: ['GOBERNACION'],
    existencia_sin_valorar: '0',
  },
]

describe('procesarReporteDinamicoInventario', () => {
  it('en alcance propios incluye container propio y excluye terceros (Gobernación)', () => {
    const res = procesarReporteDinamicoInventario({
      existencias: EXISTENCIAS,
      articulos: ARTICULOS,
      almacenes: ALMACENES,
      propietarios: PROPIETARIOS,
      categorias: CATEGORIAS,
      filtro: {
        texto: '',
        alcance: 'propios',
        almacenIds: [],
        duenos: [],
        categorias: [],
        estado: 'activos',
        unidad: '',
        condicionStock: 'con_stock',
      },
      modo: 'almacen',
      orden: 'valor_desc',
      veValor: true,
    })

    expect(res.filas).toHaveLength(2)
    expect(res.filas.map((f) => f.almacen)).not.toContain('Container Gobernación')
    expect(res.resumen.totalUnidades).toBe(14)
    expect(res.resumen.totalValorUsd).toBe(140)
  })

  it('en alcance terceros aísla solo los almacenes y stock de Gobernación', () => {
    const res = procesarReporteDinamicoInventario({
      existencias: EXISTENCIAS,
      articulos: ARTICULOS,
      almacenes: ALMACENES,
      propietarios: PROPIETARIOS,
      categorias: CATEGORIAS,
      filtro: {
        texto: '',
        alcance: 'terceros',
        almacenIds: [],
        duenos: [],
        categorias: [],
        estado: 'activos',
        unidad: '',
        condicionStock: 'con_stock',
      },
      modo: 'almacen',
      orden: 'valor_desc',
      veValor: true,
    })

    expect(res.filas).toHaveLength(1)
    expect(res.filas[0].almacen).toBe('Container Gobernación')
    expect(res.filas[0].dueno).toBe('Gobernación')
    expect(res.resumen.totalUnidades).toBe(8)
    expect(res.resumen.totalValorUsd).toBe(80)
  })

  it('en alcance todos consolida todos los almacenes (propios, containers y terceros)', () => {
    const res = procesarReporteDinamicoInventario({
      existencias: EXISTENCIAS,
      articulos: ARTICULOS,
      almacenes: ALMACENES,
      propietarios: PROPIETARIOS,
      categorias: CATEGORIAS,
      filtro: {
        texto: '',
        alcance: 'todos',
        almacenIds: [],
        duenos: [],
        categorias: [],
        estado: 'activos',
        unidad: '',
        condicionStock: 'con_stock',
      },
      modo: 'almacen',
      orden: 'valor_desc',
      veValor: true,
    })

    expect(res.filas).toHaveLength(3)
    expect(res.resumen.totalAlmacenes).toBe(3)
    expect(res.resumen.totalUnidades).toBe(22)
    expect(res.resumen.totalValorUsd).toBe(220)
  })

  it('procesa movimientos del período por tipo, construye fichas ejecutivas y oculta dinero sin permiso', () => {
    const movimientos: Movimiento[] = [
      {
        id: 1,
        numero: 'MOV-1',
        fecha: '2026-12-02',
        tipo: 'ENTRADA_COMPRA',
        signo: 1,
        almacen_id: 1,
        articulo_id: 10,
        cantidad: '5',
        unidad: 'UND',
        costo_usd: '10',
        valor_usd: '50',
        orden_id: null,
        nota: null,
        nota_salida: null,
        registrado_por: 'Ana',
        registrado_en: '2026-12-02T10:00:00Z',
        almacen: { nombre: 'Almacén General' },
        articulo: { codigo: 'SKU-10', nombre: 'Filtro hidráulico' },
        orden: null,
        aviso_costo: null,
        cantidad_capturada: null,
        unidad_capturada: null,
        suelto_capturado: null,
        propietario: 'LACANTERA',
      },
      {
        id: 2,
        numero: 'MOV-2',
        fecha: '2026-12-03',
        tipo: 'SALIDA_CONSUMO',
        signo: -1,
        almacen_id: 1,
        articulo_id: 10,
        cantidad: '2',
        unidad: 'UND',
        costo_usd: '10',
        valor_usd: '20',
        orden_id: null,
        nota: 'Excavadora 01',
        nota_salida: 'NS-10',
        registrado_por: 'Ana',
        registrado_en: '2026-12-03T11:00:00Z',
        almacen: { nombre: 'Almacén General' },
        articulo: { codigo: 'SKU-10', nombre: 'Filtro hidráulico' },
        orden: null,
        aviso_costo: null,
        cantidad_capturada: null,
        unidad_capturada: null,
        suelto_capturado: null,
        propietario: 'LACANTERA',
      },
    ]

    const resMov = procesarReporteMovimientosInventario({
      movimientos,
      articulos: ARTICULOS,
      almacenes: ALMACENES,
      propietarios: PROPIETARIOS,
      categorias: CATEGORIAS,
      filtro: {
        texto: '',
        alcance: 'propios',
        almacenIds: [],
        duenos: [],
        categorias: [],
        unidad: '',
        tiposMov: [],
        desde: '2026-12-01',
        hasta: '2026-12-08',
      },
      modo: 'tipo',
      orden: 'valor_desc',
      veValor: false,
    })

    expect(resMov.filas).toHaveLength(2)
    expect(resMov.resumen.movimientos?.entradas).toBe(5)
    expect(resMov.resumen.movimientos?.consumo).toBe(2)
    expect(resMov.resumen.totalValorUsd).toBeNull()

    const fichas = construirFichasEjecutivasInventario(resMov.filas, ['tipo_mov', 'cantidad', 'valor_usd'], 'movimientos')
    expect(fichas).toHaveLength(2)
    expect(fichas[0].metricas.some((m) => m.etiqueta === 'VALOR USD')).toBe(false)

    const wsp = construirWhatsappInventario(resMov, {
      empresa: 'La Cantera',
      ambito: 'movimientos',
      dimensionLabel: 'Por Tipo',
      alcanceLabel: 'La Cantera',
      criterio: 'Todos',
      desde: '2026-12-01',
      hasta: '2026-12-08',
    })
    expect(wsp).toContain('MOVIMIENTOS DE INVENTARIO')
    expect(wsp).not.toContain('Valorizado total')
  })
})
