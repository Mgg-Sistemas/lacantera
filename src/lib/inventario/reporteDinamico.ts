import type { Almacen, Existencia, Movimiento, Propietario } from '@/lib/api/inventario'
import type { Articulo, CategoriaDeInventario } from '@/lib/api/catalogo'
import { detalleDeDueno, esAjeno, LA_CASA } from '@/lib/deQuien'
import { FUERA } from '@/pages/inventario/principal/comun'

export type AmbitoInventario = 'existencias' | 'movimientos'
export type TipoMovInventario = 'entrada' | 'salida' | 'consumo' | 'traslado' | 'ajuste'

export const ETIQUETA_TIPO_MOV: Record<TipoMovInventario, string> = {
  entrada: 'Entrada',
  salida: 'Salida',
  consumo: 'Consumo',
  traslado: 'Traslado',
  ajuste: 'Ajuste',
}

export type ModoAgrupacionInventario =
  | 'almacen'
  | 'dueno'
  | 'categoria'
  | 'producto'
  | 'tipo'
  | 'dia'
  | 'mes'
  | 'detallado'
export type AlcancePropiedadInventario = 'propios' | 'terceros' | 'todos'
export type EstadoArticuloInventario = '' | 'activos' | 'inactivos'
export type CondicionStockInventario = 'con_stock' | 'bajo_minimo' | 'sin_stock' | 'todos'
export type OrdenInventario = 'valor_desc' | 'stock_desc' | 'almacen_asc' | 'nombre_asc' | 'sku_asc' | 'fecha_desc'

export interface FiltroReporteInventario {
  texto: string
  alcance: AlcancePropiedadInventario
  almacenIds: string[]
  duenos: string[]
  categorias: string[]
  estado: EstadoArticuloInventario
  unidad: string
  condicionStock: CondicionStockInventario
}

export interface FiltroMovimientosInventario {
  texto: string
  alcance: AlcancePropiedadInventario
  almacenIds: string[]
  duenos: string[]
  categorias: string[]
  unidad: string
  tiposMov: TipoMovInventario[]
  desde?: string
  hasta?: string
}

export interface CampoReporteInventario {
  clave: string
  etiqueta: string
  anchoPdf: number
  anchoExcel: number
  alineacion: 'left' | 'right'
  formato: 'texto' | 'entero' | 'numero' | 'moneda' | 'porcentaje'
  deDinero?: boolean
  ambito?: AmbitoInventario | 'ambos'
  modos: ModoAgrupacionInventario[]
}

export const CAMPOS_REPORTE_INVENTARIO: CampoReporteInventario[] = [
  {
    clave: 'almacen',
    etiqueta: 'Almacén / Sitio',
    anchoPdf: 34,
    anchoExcel: 26,
    alineacion: 'left',
    formato: 'texto',
    modos: ['almacen', 'detallado'],
  },
  {
    clave: 'tipo_sitio',
    etiqueta: 'Tipo',
    anchoPdf: 18,
    anchoExcel: 16,
    alineacion: 'left',
    formato: 'texto',
    modos: ['almacen'],
  },
  {
    clave: 'dueno',
    etiqueta: 'Dueño',
    anchoPdf: 24,
    anchoExcel: 20,
    alineacion: 'left',
    formato: 'texto',
    modos: ['almacen', 'dueno', 'detallado'],
  },
  {
    clave: 'almacenes_count',
    etiqueta: 'Almacenes',
    anchoPdf: 16,
    anchoExcel: 13,
    alineacion: 'right',
    formato: 'entero',
    modos: ['dueno', 'producto'],
  },
  {
    clave: 'sku',
    etiqueta: 'SKU',
    anchoPdf: 19,
    anchoExcel: 15,
    alineacion: 'left',
    formato: 'texto',
    modos: ['producto', 'detallado'],
  },
  {
    clave: 'producto',
    etiqueta: 'Producto',
    anchoPdf: 40,
    anchoExcel: 36,
    alineacion: 'left',
    formato: 'texto',
    modos: ['producto', 'detallado'],
  },
  {
    clave: 'categoria',
    etiqueta: 'Categoría',
    anchoPdf: 24,
    anchoExcel: 20,
    alineacion: 'left',
    formato: 'texto',
    modos: ['categoria', 'producto', 'detallado'],
  },
  {
    clave: 'unidad',
    etiqueta: 'Unidad',
    anchoPdf: 14,
    anchoExcel: 12,
    alineacion: 'left',
    formato: 'texto',
    modos: ['producto', 'detallado'],
  },
  {
    clave: 'skus_count',
    etiqueta: 'Productos (SKU)',
    anchoPdf: 18,
    anchoExcel: 15,
    alineacion: 'right',
    formato: 'entero',
    modos: ['almacen', 'dueno', 'categoria'],
  },
  {
    clave: 'bajo_minimo_count',
    etiqueta: 'Bajo mín.',
    anchoPdf: 15,
    anchoExcel: 12,
    alineacion: 'right',
    formato: 'entero',
    modos: ['almacen', 'categoria'],
  },
  {
    clave: 'stock',
    etiqueta: 'Stock',
    anchoPdf: 18,
    anchoExcel: 14,
    alineacion: 'right',
    formato: 'numero',
    modos: ['almacen', 'dueno', 'categoria', 'producto', 'detallado'],
  },
  {
    clave: 'stock_minimo',
    etiqueta: 'Mínimo',
    anchoPdf: 15,
    anchoExcel: 12,
    alineacion: 'right',
    formato: 'numero',
    modos: ['producto', 'detallado'],
  },
  {
    clave: 'disponibles',
    etiqueta: 'Disponible',
    anchoPdf: 17,
    anchoExcel: 14,
    alineacion: 'right',
    formato: 'numero',
    modos: ['producto', 'detallado'],
  },
  {
    clave: 'costo_unitario',
    etiqueta: 'Costo unit.',
    anchoPdf: 18,
    anchoExcel: 15,
    alineacion: 'right',
    formato: 'moneda',
    deDinero: true,
    modos: ['producto', 'detallado'],
  },
  {
    clave: 'valor_usd',
    etiqueta: 'Valor USD',
    anchoPdf: 22,
    anchoExcel: 16,
    alineacion: 'right',
    formato: 'moneda',
    deDinero: true,
    modos: ['almacen', 'dueno', 'categoria', 'producto', 'detallado'],
  },
  {
    clave: 'pct_valor',
    etiqueta: '% Valor',
    anchoPdf: 14,
    anchoExcel: 11,
    alineacion: 'right',
    formato: 'porcentaje',
    deDinero: true,
    ambito: 'ambos',
    modos: ['almacen', 'dueno', 'categoria', 'tipo', 'dia', 'mes'],
  },
  {
    clave: 'fecha',
    etiqueta: 'Fecha',
    anchoPdf: 18,
    anchoExcel: 14,
    alineacion: 'left',
    formato: 'texto',
    ambito: 'movimientos',
    modos: ['dia', 'mes', 'detallado'],
  },
  {
    clave: 'tipo_mov',
    etiqueta: 'Tipo mov.',
    anchoPdf: 18,
    anchoExcel: 16,
    alineacion: 'left',
    formato: 'texto',
    ambito: 'movimientos',
    modos: ['tipo', 'dia', 'detallado'],
  },
  {
    clave: 'movs_count',
    etiqueta: 'Movimientos',
    anchoPdf: 16,
    anchoExcel: 13,
    alineacion: 'right',
    formato: 'entero',
    ambito: 'movimientos',
    modos: ['almacen', 'dueno', 'categoria', 'producto', 'tipo', 'dia', 'mes'],
  },
  {
    clave: 'cantidad',
    etiqueta: 'Cantidad mov.',
    anchoPdf: 18,
    anchoExcel: 15,
    alineacion: 'right',
    formato: 'numero',
    ambito: 'movimientos',
    modos: ['almacen', 'dueno', 'categoria', 'producto', 'tipo', 'dia', 'mes', 'detallado'],
  },
  {
    clave: 'entradas_cant',
    etiqueta: 'Entradas',
    anchoPdf: 16,
    anchoExcel: 14,
    alineacion: 'right',
    formato: 'numero',
    ambito: 'movimientos',
    modos: ['almacen', 'dueno', 'categoria', 'producto', 'dia', 'mes'],
  },
  {
    clave: 'salidas_cant',
    etiqueta: 'Salidas',
    anchoPdf: 16,
    anchoExcel: 14,
    alineacion: 'right',
    formato: 'numero',
    ambito: 'movimientos',
    modos: ['almacen', 'dueno', 'categoria', 'producto', 'dia', 'mes'],
  },
  {
    clave: 'destino',
    etiqueta: 'Destino / Ref.',
    anchoPdf: 28,
    anchoExcel: 26,
    alineacion: 'left',
    formato: 'texto',
    ambito: 'movimientos',
    modos: ['detallado'],
  },
]

export const CAMPOS_POR_DEFECTO_INVENTARIO: Record<ModoAgrupacionInventario, string[]> = {
  almacen: ['almacen', 'tipo_sitio', 'dueno', 'skus_count', 'stock', 'valor_usd', 'pct_valor'],
  dueno: ['dueno', 'almacenes_count', 'skus_count', 'stock', 'valor_usd', 'pct_valor'],
  categoria: ['categoria', 'skus_count', 'bajo_minimo_count', 'stock', 'valor_usd', 'pct_valor'],
  producto: ['sku', 'producto', 'categoria', 'unidad', 'almacenes_count', 'stock', 'costo_unitario', 'valor_usd'],
  tipo: ['tipo_mov', 'movs_count', 'cantidad', 'valor_usd', 'pct_valor'],
  dia: ['fecha', 'movs_count', 'entradas_cant', 'salidas_cant', 'cantidad', 'valor_usd'],
  mes: ['fecha', 'movs_count', 'entradas_cant', 'salidas_cant', 'cantidad', 'valor_usd', 'pct_valor'],
  detallado: ['almacen', 'dueno', 'sku', 'producto', 'categoria', 'unidad', 'stock', 'costo_unitario', 'valor_usd'],
}

export const CAMPOS_POR_DEFECTO_MOVIMIENTOS: Record<ModoAgrupacionInventario, string[]> = {
  almacen: ['almacen', 'dueno', 'movs_count', 'entradas_cant', 'salidas_cant', 'cantidad', 'valor_usd', 'pct_valor'],
  dueno: ['dueno', 'movs_count', 'entradas_cant', 'salidas_cant', 'cantidad', 'valor_usd', 'pct_valor'],
  categoria: ['categoria', 'movs_count', 'entradas_cant', 'salidas_cant', 'cantidad', 'valor_usd', 'pct_valor'],
  producto: ['sku', 'producto', 'categoria', 'unidad', 'movs_count', 'cantidad', 'valor_usd'],
  tipo: ['tipo_mov', 'movs_count', 'cantidad', 'valor_usd', 'pct_valor'],
  dia: ['fecha', 'movs_count', 'entradas_cant', 'salidas_cant', 'cantidad', 'valor_usd'],
  mes: ['fecha', 'movs_count', 'entradas_cant', 'salidas_cant', 'cantidad', 'valor_usd', 'pct_valor'],
  detallado: ['fecha', 'tipo_mov', 'almacen', 'sku', 'producto', 'unidad', 'cantidad', 'costo_unitario', 'valor_usd', 'destino'],
}

const SOLO_EXISTENCIAS = new Set(['skus_count', 'bajo_minimo_count', 'stock', 'stock_minimo', 'disponibles'])

export function esColumnaAplicableModoInventario(
  clave: string,
  modo: ModoAgrupacionInventario,
  veValor: boolean,
  ambito: AmbitoInventario = 'existencias',
): boolean {
  const c = CAMPOS_REPORTE_INVENTARIO.find((x) => x.clave === clave)
  if (!c) return false
  if (c.deDinero && !veValor) return false
  if (ambito === 'existencias' && c.ambito === 'movimientos') return false
  if (ambito === 'movimientos' && SOLO_EXISTENCIAS.has(c.clave)) return false
  return c.modos.includes(modo)
}

export interface FilaReporteInventario {
  almacen?: string
  tipo_sitio?: string
  dueno?: string
  almacenes_count?: number
  sku?: string
  producto?: string
  categoria?: string
  unidad?: string
  skus_count?: number
  bajo_minimo_count?: number
  stock: number
  stock_minimo?: number | null
  disponibles?: number | null
  costo_unitario?: number | null
  valor_usd: number | null
  pct_valor?: number | null
  // Campos de movimientos del período
  fecha?: string
  tipo_mov?: string
  movs_count?: number
  cantidad?: number | null
  entradas_cant?: number | null
  salidas_cant?: number | null
  destino?: string | null
}

export interface ResumenMovimientosInventario {
  totalMovimientos: number
  entradas: number
  salidas: number
  consumo: number
  traslados: number
  ajustes: number
  valorEntradasUsd: number | null
  valorSalidasUsd: number | null
}

export interface ResultadoReporteInventario {
  filas: FilaReporteInventario[]
  resumen: {
    totalFilas: number
    totalAlmacenes: number
    totalSkus: number
    totalUnidades: number
    totalValorUsd: number | null
    movimientos?: ResumenMovimientosInventario
  }
}

const dec2 = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatearNumeroInventario(v: number): string {
  return Number.isInteger(v)
    ? v.toLocaleString('es-VE')
    : v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatearCeldaReporteInventario(fila: FilaReporteInventario, clave: string): string {
  const raw = (fila as unknown as Record<string, unknown>)[clave]
  if (raw == null || raw === '') return '—'
  const campo = CAMPOS_REPORTE_INVENTARIO.find((c) => c.clave === clave)
  if (!campo) return String(raw)
  if (campo.formato === 'entero') return Number(raw).toLocaleString('es-VE')
  if (campo.formato === 'numero') return formatearNumeroInventario(Number(raw))
  if (campo.formato === 'moneda') return `$ ${dec2.format(Number(raw))}`
  if (campo.formato === 'porcentaje') return `${dec2.format(Number(raw))}%`
  return String(raw)
}

function etiquetaTipoSitio(tipo?: string | null): string {
  const t = (tipo ?? '').toUpperCase()
  if (t === 'CONTAINER') return 'Container'
  if (t === 'PRINCIPAL') return 'Principal'
  if (t === 'PATIO') return 'Patio'
  if (t === 'TALLER') return 'Taller'
  if (t === 'PLANTA') return 'Planta'
  return t ? `${t[0]}${t.slice(1).toLowerCase()}` : 'Almacén'
}

function coincideArticuloFiltro(a: Articulo, f: FiltroReporteInventario): boolean {
  if (!a.inventariable || a.categoria === 'COMBUSTIBLE') return false
  if (f.estado === 'activos' && !a.activo) return false
  if (f.estado === 'inactivos' && a.activo) return false
  if (f.categorias.length > 0 && !f.categorias.includes(a.categoria)) return false
  if (f.unidad && a.unidad !== f.unidad) return false
  const tokens = f.texto.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length > 0) {
    const pajar = `${a.codigo} ${a.codigo_anterior ?? ''} ${a.nombre}`.toLowerCase()
    if (!tokens.every((t) => pajar.includes(t))) return false
  }
  return true
}

export function procesarReporteDinamicoInventario(args: {
  existencias: Existencia[]
  articulos: Articulo[]
  almacenes: Almacen[]
  propietarios: Propietario[]
  categorias: CategoriaDeInventario[]
  filtro: FiltroReporteInventario
  modo: ModoAgrupacionInventario
  orden: OrdenInventario
  veValor: boolean
}): ResultadoReporteInventario {
  const { existencias, articulos, almacenes, propietarios, categorias, filtro, modo, orden, veValor } = args

  const catNombre = new Map(categorias.map((c) => [c.codigo, c.etiqueta]))
  const etiquetaCategoria = (codigo: string) => catNombre.get(codigo) ?? codigo

  const propNombre = new Map(propietarios.map((p) => [p.codigo, p.nombre]))
  const etiquetaDueno = (codigo?: string | null): string => {
    const norm = codigo || LA_CASA
    return propNombre.get(norm) ?? detalleDeDueno(norm) ?? norm
  }

  const almacenMap = new Map<number, Almacen>()
  for (const a of almacenes) {
    if (!FUERA.includes(a.tipo) && !a.admite_sin_costo) almacenMap.set(a.id, a)
  }

  const haySeleccionPuntual = filtro.almacenIds.length > 0
  const idsAlmacenSet = new Set(filtro.almacenIds)
  const duenosSet = new Set(filtro.duenos)

  const articuloMap = new Map<number, Articulo>()
  for (const a of articulos) {
    if (coincideArticuloFiltro(a, filtro)) articuloMap.set(a.id, a)
  }

  interface ItemDetallado {
    almacenId: number
    almacen: string
    tipoSitio: string
    duenoCodigo: string
    duenoLabel: string
    articuloId: number
    sku: string
    producto: string
    categoriaCodigo: string
    categoria: string
    unidad: string
    stock: number
    stockMinimo: number
    disponibles: number
    costo: number | null
    valor: number | null
  }

  const items: ItemDetallado[] = []
  const skusEnAlgunSitio = new Set<number>()

  for (const e of existencias) {
    if (FUERA.includes(e.almacen_tipo ?? '')) continue
    const art = articuloMap.get(e.articulo_id)
    if (!art) continue

    const alm = almacenMap.get(e.almacen_id)
    if (alm === undefined && almacenes.length > 0) continue

    const propAlmacen = alm?.propietario || LA_CASA
    const almacenAjeno = esAjeno(propAlmacen)

    if (haySeleccionPuntual && !idsAlmacenSet.has(String(e.almacen_id))) continue

    if (!haySeleccionPuntual) {
      if (filtro.alcance === 'propios' && almacenAjeno) continue
      if (filtro.alcance === 'terceros' && !almacenAjeno && Number(e.existencia_ajena ?? 0) <= 0) continue
    }

    // Qué porción de stock entra en esta fila según dueño/alcance
    let stock = Number(e.existencia) || 0
    if (!haySeleccionPuntual && filtro.alcance === 'propios') {
      stock = Number(e.existencia_propia ?? e.existencia) || 0
    } else if (!haySeleccionPuntual && filtro.alcance === 'terceros' && !almacenAjeno) {
      stock = Number(e.existencia_ajena ?? 0) || 0
    }

    const duenoEfectivo =
      duenosSet.size === 1
        ? [...duenosSet][0]
        : !almacenAjeno && filtro.alcance === 'terceros'
          ? e.duenos?.find((d) => esAjeno(d)) ?? propAlmacen
          : propAlmacen

    if (duenosSet.size > 0) {
      if (duenosSet.has(LA_CASA) && !duenosSet.has(propAlmacen)) {
        if (almacenAjeno) continue
      } else if (!duenosSet.has(propAlmacen)) {
        const duenosFila = (e.duenos ?? []).filter((d) => duenosSet.has(d))
        if (duenosFila.length === 0) continue
      }
      if (duenosSet.size === 1 && duenosSet.has(LA_CASA) && Number(e.existencia_propia ?? 0) > 0) {
        stock = Number(e.existencia_propia ?? 0) || 0
      } else if (duenosSet.size === 1 && !duenosSet.has(LA_CASA) && !almacenAjeno) {
        stock = Number(e.existencia_ajena ?? 0) || 0
      }
    }

    const stockTotalFila = Number(e.existencia) || 0
    const valorRaw = !veValor || e.valor_usd == null ? null : Number(e.valor_usd)
    const valor =
      valorRaw != null && stockTotalFila > 0 && stock !== stockTotalFila
        ? (valorRaw * stock) / stockTotalFila
        : valorRaw
    const costo = !veValor || e.costo_promedio_usd == null ? null : Number(e.costo_promedio_usd)

    const minimo = Number(art.stock_minimo) || 0
    if (filtro.condicionStock === 'con_stock' && stock <= 0) continue
    if (filtro.condicionStock === 'bajo_minimo' && !(minimo > 0 && stock < minimo)) continue
    if (filtro.condicionStock === 'sin_stock' && stock !== 0) continue

    skusEnAlgunSitio.add(art.id)
    const totalPrestadas = Number(e.prestadas ?? 0) || 0
    const disponibles = Math.max(0, stock - totalPrestadas)

    items.push({
      almacenId: e.almacen_id,
      almacen: e.almacen,
      tipoSitio: etiquetaTipoSitio(e.almacen_tipo ?? alm?.tipo),
      duenoCodigo: duenoEfectivo,
      duenoLabel: etiquetaDueno(duenoEfectivo),
      articuloId: art.id,
      sku: art.codigo,
      producto: art.nombre,
      categoriaCodigo: art.categoria,
      categoria: etiquetaCategoria(art.categoria),
      unidad: art.unidad,
      stock,
      stockMinimo: minimo,
      disponibles,
      costo,
      valor,
    })
  }

  // En modo detallado o por producto, si el usuario pide explícitamente sin_stock o todos en alcance propio
  if (
    (filtro.condicionStock === 'sin_stock' || filtro.condicionStock === 'todos') &&
    !haySeleccionPuntual &&
    filtro.alcance !== 'terceros' &&
    duenosSet.size === 0 &&
    (modo === 'producto' || modo === 'detallado')
  ) {
    for (const art of articuloMap.values()) {
      if (skusEnAlgunSitio.has(art.id)) continue
      items.push({
        almacenId: 0,
        almacen: 'Sin existencia',
        tipoSitio: '—',
        duenoCodigo: LA_CASA,
        duenoLabel: etiquetaDueno(LA_CASA),
        articuloId: art.id,
        sku: art.codigo,
        producto: art.nombre,
        categoriaCodigo: art.categoria,
        categoria: etiquetaCategoria(art.categoria),
        unidad: art.unidad,
        stock: 0,
        stockMinimo: Number(art.stock_minimo) || 0,
        disponibles: 0,
        costo: null,
        valor: veValor ? 0 : null,
      })
    }
  }

  const totalValorGlobal = veValor ? items.reduce((s, r) => s + (r.valor ?? 0), 0) : 0
  const pct = (v: number | null) =>
    v == null || totalValorGlobal <= 0 ? null : Math.round(((v / totalValorGlobal) * 100) * 100) / 100

  let filas: FilaReporteInventario[] = []

  if (modo === 'detallado') {
    filas = items.map((r) => ({
      almacen: r.almacen,
      dueno: r.duenoLabel,
      sku: r.sku,
      producto: r.producto,
      categoria: r.categoria,
      unidad: r.unidad,
      stock: r.stock,
      stock_minimo: r.stockMinimo,
      disponibles: r.disponibles,
      costo_unitario: r.costo,
      valor_usd: r.valor,
    }))
  } else if (modo === 'almacen') {
    const map = new Map<
      number,
      {
        almacen: string
        tipo_sitio: string
        dueno: string
        skus: Set<number>
        bajoMin: Set<number>
        stock: number
        valor: number
      }
    >()
    for (const r of items) {
      const g = map.get(r.almacenId) ?? {
        almacen: r.almacen,
        tipo_sitio: r.tipoSitio,
        dueno: r.duenoLabel,
        skus: new Set<number>(),
        bajoMin: new Set<number>(),
        stock: 0,
        valor: 0,
      }
      if (r.stock > 0) g.skus.add(r.articuloId)
      if (r.stockMinimo > 0 && r.stock < r.stockMinimo) g.bajoMin.add(r.articuloId)
      g.stock += r.stock
      g.valor += r.valor ?? 0
      map.set(r.almacenId, g)
    }
    filas = [...map.values()].map((g) => ({
      almacen: g.almacen,
      tipo_sitio: g.tipo_sitio,
      dueno: g.dueno,
      skus_count: g.skus.size,
      bajo_minimo_count: g.bajoMin.size,
      stock: g.stock,
      valor_usd: veValor ? g.valor : null,
      pct_valor: veValor ? pct(g.valor) : null,
    }))
  } else if (modo === 'dueno') {
    const map = new Map<
      string,
      { dueno: string; almacenes: Set<number>; skus: Set<number>; stock: number; valor: number }
    >()
    for (const r of items) {
      const g = map.get(r.duenoCodigo) ?? {
        dueno: r.duenoLabel,
        almacenes: new Set<number>(),
        skus: new Set<number>(),
        stock: 0,
        valor: 0,
      }
      if (r.almacenId > 0) g.almacenes.add(r.almacenId)
      if (r.stock > 0) g.skus.add(r.articuloId)
      g.stock += r.stock
      g.valor += r.valor ?? 0
      map.set(r.duenoCodigo, g)
    }
    filas = [...map.values()].map((g) => ({
      dueno: g.dueno,
      almacenes_count: g.almacenes.size,
      skus_count: g.skus.size,
      stock: g.stock,
      valor_usd: veValor ? g.valor : null,
      pct_valor: veValor ? pct(g.valor) : null,
    }))
  } else if (modo === 'categoria') {
    const map = new Map<
      string,
      { categoria: string; skus: Set<number>; bajoMin: Set<number>; stock: number; valor: number }
    >()
    for (const r of items) {
      const g = map.get(r.categoriaCodigo) ?? {
        categoria: r.categoria,
        skus: new Set<number>(),
        bajoMin: new Set<number>(),
        stock: 0,
        valor: 0,
      }
      if (r.stock > 0) g.skus.add(r.articuloId)
      if (r.stockMinimo > 0 && r.stock < r.stockMinimo) g.bajoMin.add(r.articuloId)
      g.stock += r.stock
      g.valor += r.valor ?? 0
      map.set(r.categoriaCodigo, g)
    }
    filas = [...map.values()].map((g) => ({
      categoria: g.categoria,
      skus_count: g.skus.size,
      bajo_minimo_count: g.bajoMin.size,
      stock: g.stock,
      valor_usd: veValor ? g.valor : null,
      pct_valor: veValor ? pct(g.valor) : null,
    }))
  } else {
    // producto consolidado
    const map = new Map<
      number,
      {
        sku: string
        producto: string
        categoria: string
        unidad: string
        almacenes: Set<number>
        stock: number
        stockMinimo: number
        disponibles: number
        valor: number
      }
    >()
    for (const r of items) {
      const g = map.get(r.articuloId) ?? {
        sku: r.sku,
        producto: r.producto,
        categoria: r.categoria,
        unidad: r.unidad,
        almacenes: new Set<number>(),
        stock: 0,
        stockMinimo: r.stockMinimo,
        disponibles: 0,
        valor: 0,
      }
      if (r.almacenId > 0 && r.stock > 0) g.almacenes.add(r.almacenId)
      g.stock += r.stock
      g.disponibles += r.disponibles
      g.valor += r.valor ?? 0
      map.set(r.articuloId, g)
    }
    filas = [...map.values()].map((g) => ({
      sku: g.sku,
      producto: g.producto,
      categoria: g.categoria,
      unidad: g.unidad,
      almacenes_count: g.almacenes.size,
      stock: g.stock,
      stock_minimo: g.stockMinimo,
      disponibles: g.disponibles,
      costo_unitario: veValor && g.stock > 0 ? g.valor / g.stock : null,
      valor_usd: veValor ? g.valor : null,
    }))
  }

  // Ordenamiento
  const labelNombre = (f: FilaReporteInventario) => f.producto ?? f.almacen ?? f.dueno ?? f.categoria ?? ''
  filas.sort((a, b) => {
    if (orden === 'valor_desc') {
      return (b.valor_usd ?? -1) - (a.valor_usd ?? -1) || b.stock - a.stock || labelNombre(a).localeCompare(labelNombre(b), 'es')
    }
    if (orden === 'stock_desc') {
      return b.stock - a.stock || (b.valor_usd ?? -1) - (a.valor_usd ?? -1) || labelNombre(a).localeCompare(labelNombre(b), 'es')
    }
    if (orden === 'almacen_asc') {
      return (
        Number(a.almacen === 'Sin existencia') - Number(b.almacen === 'Sin existencia') ||
        (a.almacen ?? '').localeCompare(b.almacen ?? '', 'es') ||
        (a.producto ?? '').localeCompare(b.producto ?? '', 'es')
      )
    }
    if (orden === 'sku_asc') {
      return (a.sku ?? '').localeCompare(b.sku ?? '', 'es') || labelNombre(a).localeCompare(labelNombre(b), 'es')
    }
    return labelNombre(a).localeCompare(labelNombre(b), 'es') || (a.almacen ?? '').localeCompare(b.almacen ?? '', 'es')
  })

  return {
    filas,
    resumen: {
      totalFilas: filas.length,
      totalAlmacenes: new Set(items.filter((i) => i.almacenId > 0).map((i) => i.almacenId)).size,
      totalSkus: new Set(items.map((i) => i.articuloId)).size,
      totalUnidades: items.reduce((s, r) => s + r.stock, 0),
      totalValorUsd: veValor ? totalValorGlobal : null,
    },
  }
}

export function filaTotalesInventario(
  columnas: string[],
  resultado: ResultadoReporteInventario,
): string[] | undefined {
  if (resultado.filas.length === 0) return undefined
  const sumables = new Set(['stock', 'cantidad', 'entradas_cant', 'salidas_cant', 'movs_count', 'valor_usd', 'pct_valor'])
  if (!columnas.some((c) => sumables.has(c))) return undefined

  const sumCol = (k: string) =>
    resultado.filas.reduce((s, f) => s + (Number((f as unknown as Record<string, unknown>)[k]) || 0), 0)

  return columnas.map((c, idx) => {
    if (idx === 0) return 'TOTALES'
    if (c === 'stock') return formatearNumeroInventario(resultado.resumen.totalUnidades)
    if (c === 'cantidad') return formatearNumeroInventario(resultado.resumen.totalUnidades)
    if (c === 'entradas_cant' || c === 'salidas_cant') return formatearNumeroInventario(sumCol(c))
    if (c === 'movs_count') return Math.round(sumCol(c)).toLocaleString('es-VE')
    if (c === 'valor_usd') {
      return resultado.resumen.totalValorUsd != null ? `$ ${dec2.format(resultado.resumen.totalValorUsd)}` : '—'
    }
    if (c === 'pct_valor') return resultado.resumen.totalValorUsd != null && resultado.resumen.totalValorUsd > 0 ? '100,00%' : '—'
    return ''
  })
}

/* ───────────── Clasificación y motor para Movimientos del período ───────────── */

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export function clasificarTipoMovInventario(tipoRaw: string, razonSalida?: string | null): TipoMovInventario {
  const t = (tipoRaw || '').toUpperCase()
  if (t.startsWith('TRANSFERENCIA')) return 'traslado'
  if (t.startsWith('AJUSTE') || t === 'REVERSO') return 'ajuste'
  if (t === 'SALIDA_CONSUMO' || (t.startsWith('SALIDA') && (razonSalida || '').toUpperCase().includes('CONSUMO'))) {
    return 'consumo'
  }
  if (t.startsWith('ENTRADA') || t === 'CAMBIO_DUENO_ENTRADA') return 'entrada'
  return 'salida'
}

function etiquetaMesDesdeIso(fechaIso: string): string {
  const [y, m] = (fechaIso || '').split('-')
  const idx = Number(m) - 1
  if (y && idx >= 0 && idx < 12) return `${MESES_CORTOS[idx]} ${y}`
  return fechaIso || 'Sin fecha'
}

function diaIsoDe(v: string | null | undefined): string {
  const s = (v ?? '').trim()
  if (!s) return ''
  return s.slice(0, 10)
}

export function procesarReporteMovimientosInventario(args: {
  movimientos: Movimiento[]
  articulos: Articulo[]
  almacenes: Almacen[]
  propietarios: Propietario[]
  categorias: CategoriaDeInventario[]
  filtro: FiltroMovimientosInventario
  modo: ModoAgrupacionInventario
  orden: OrdenInventario
  veValor: boolean
}): ResultadoReporteInventario {
  const { movimientos, articulos, almacenes, propietarios, categorias, filtro, modo, orden, veValor } = args

  const catNombre = new Map(categorias.map((c) => [c.codigo, c.etiqueta]))
  const etiquetaCategoria = (codigo: string) => catNombre.get(codigo) ?? codigo
  const propNombre = new Map(propietarios.map((p) => [p.codigo, p.nombre]))
  const etiquetaDueno = (codigo?: string | null): string => {
    const norm = codigo || LA_CASA
    return propNombre.get(norm) ?? detalleDeDueno(norm) ?? norm
  }

  const artById = new Map<number, Articulo>(articulos.map((a) => [a.id, a]))
  const almById = new Map<number, Almacen>(almacenes.map((a) => [a.id, a]))

  const haySelAlm = filtro.almacenIds.length > 0
  const idsAlmSet = new Set(filtro.almacenIds)
  const duenosSet = new Set(filtro.duenos)
  const tiposSet = new Set(filtro.tiposMov)
  const tokens = filtro.texto.trim().toLowerCase().split(/\s+/).filter(Boolean)

  interface MovItem {
    almacenId: number
    almacen: string
    duenoCodigo: string
    duenoLabel: string
    articuloId: number
    sku: string
    producto: string
    categoriaCodigo: string
    categoria: string
    unidad: string
    fecha: string
    mesKey: string
    mesLabel: string
    tipoMov: TipoMovInventario
    tipoEtiqueta: string
    signo: number
    cantidad: number
    costo: number | null
    valor: number | null
    destino: string
  }

  const items: MovItem[] = []

  for (const m of movimientos) {
    const art = artById.get(m.articulo_id)
    if (art && (!art.inventariable || art.categoria === 'COMBUSTIBLE')) continue

    const alm = almById.get(m.almacen_id)
    if (alm && (FUERA.includes(alm.tipo) || alm.admite_sin_costo)) continue

    const prop = m.propietario || alm?.propietario || LA_CASA
    const ajeno = esAjeno(prop)
    if (haySelAlm) {
      if (!idsAlmSet.has(String(m.almacen_id))) continue
    } else {
      if (filtro.alcance === 'propios' && ajeno) continue
      if (filtro.alcance === 'terceros' && !ajeno) continue
    }
    if (duenosSet.size > 0 && !duenosSet.has(prop)) continue

    const catCod = art?.categoria ?? 'GENERAL'
    if (filtro.categorias.length > 0 && !filtro.categorias.includes(catCod)) continue
    if (filtro.unidad && (m.unidad || art?.unidad) !== filtro.unidad) continue

    const dia = diaIsoDe(m.fecha)
    if (filtro.desde && (!dia || dia < filtro.desde)) continue
    if (filtro.hasta && (!dia || dia > filtro.hasta)) continue

    const tipoNorm = clasificarTipoMovInventario(m.tipo, m.razon_salida)
    if (tiposSet.size > 0 && !tiposSet.has(tipoNorm)) continue

    const sku = m.articulo?.codigo ?? art?.codigo ?? String(m.articulo_id)
    const prod = m.articulo?.nombre ?? art?.nombre ?? 'Artículo'
    const almNombre = m.almacen?.nombre ?? alm?.nombre ?? `Almacén #${m.almacen_id}`
    const destinoTxt =
      [m.destino_externo, m.razon_salida, m.nota_salida, m.orden?.numero, m.nota]
        .filter(Boolean)
        .join(' · ') || '—'

    if (tokens.length > 0) {
      const pajar = `${sku} ${prod} ${almNombre} ${destinoTxt} ${ETIQUETA_TIPO_MOV[tipoNorm]} ${m.numero}`.toLowerCase()
      if (!tokens.every((t) => pajar.includes(t))) continue
    }

    const cant = Math.abs(Number(m.cantidad) || 0)
    const valorRaw = !veValor || m.valor_usd == null ? null : Math.abs(Number(m.valor_usd) || 0)
    const costoRaw = !veValor || m.costo_usd == null ? null : Number(m.costo_usd) || 0

    items.push({
      almacenId: m.almacen_id,
      almacen: almNombre,
      duenoCodigo: prop,
      duenoLabel: etiquetaDueno(prop),
      articuloId: m.articulo_id,
      sku,
      producto: prod,
      categoriaCodigo: catCod,
      categoria: etiquetaCategoria(catCod),
      unidad: m.unidad || art?.unidad || 'UND',
      fecha: dia || m.fecha,
      mesKey: dia ? dia.slice(0, 7) : 'sin-fecha',
      mesLabel: dia ? etiquetaMesDesdeIso(dia) : 'Sin fecha',
      tipoMov: tipoNorm,
      tipoEtiqueta: ETIQUETA_TIPO_MOV[tipoNorm],
      signo: Number(m.signo) || 0,
      cantidad: cant,
      costo: costoRaw,
      valor: valorRaw,
      destino: destinoTxt,
    })
  }

  let entradas = 0
  let salidas = 0
  let consumo = 0
  let traslados = 0
  let ajustes = 0
  let valorEntradasUsd = 0
  let valorSalidasUsd = 0
  let totalValorGlobal = 0

  for (const r of items) {
    totalValorGlobal += r.valor ?? 0
    if (r.tipoMov === 'entrada') {
      entradas += r.cantidad
      valorEntradasUsd += r.valor ?? 0
    } else if (r.tipoMov === 'salida') {
      salidas += r.cantidad
      valorSalidasUsd += r.valor ?? 0
    } else if (r.tipoMov === 'consumo') {
      consumo += r.cantidad
      valorSalidasUsd += r.valor ?? 0
    } else if (r.tipoMov === 'traslado') {
      traslados += r.cantidad
    } else {
      ajustes += r.cantidad
    }
  }

  const pct = (v: number | null) =>
    v == null || totalValorGlobal <= 0 ? null : Math.round(((v / totalValorGlobal) * 100) * 100) / 100

  let filas: FilaReporteInventario[] = []

  const esEntradaMov = (r: MovItem) => r.tipoMov === 'entrada' || r.signo > 0
  const esSalidaMov = (r: MovItem) => r.tipoMov === 'salida' || r.tipoMov === 'consumo' || r.signo < 0

  if (modo === 'detallado') {
    filas = items.map((r) => ({
      fecha: r.fecha,
      tipo_mov: r.tipoEtiqueta,
      almacen: r.almacen,
      dueno: r.duenoLabel,
      sku: r.sku,
      producto: r.producto,
      categoria: r.categoria,
      unidad: r.unidad,
      stock: r.cantidad,
      cantidad: r.cantidad,
      costo_unitario: r.costo,
      valor_usd: r.valor,
      destino: r.destino,
    }))
  } else if (modo === 'tipo') {
    const map = new Map<TipoMovInventario, { tipo_mov: string; movs: number; cant: number; valor: number }>()
    for (const r of items) {
      const g = map.get(r.tipoMov) ?? { tipo_mov: r.tipoEtiqueta, movs: 0, cant: 0, valor: 0 }
      g.movs += 1
      g.cant += r.cantidad
      g.valor += r.valor ?? 0
      map.set(r.tipoMov, g)
    }
    filas = [...map.values()].map((g) => ({
      tipo_mov: g.tipo_mov,
      movs_count: g.movs,
      stock: g.cant,
      cantidad: g.cant,
      valor_usd: veValor ? g.valor : null,
      pct_valor: veValor ? pct(g.valor) : null,
    }))
  } else if (modo === 'dia' || modo === 'mes') {
    const map = new Map<
      string,
      { label: string; sortKey: string; movs: number; ent: number; sal: number; cant: number; valor: number }
    >()
    for (const r of items) {
      const key = modo === 'mes' ? r.mesKey : r.fecha
      const label = modo === 'mes' ? r.mesLabel : r.fecha
      const g = map.get(key) ?? { label, sortKey: key, movs: 0, ent: 0, sal: 0, cant: 0, valor: 0 }
      g.movs += 1
      if (esEntradaMov(r)) g.ent += r.cantidad
      if (esSalidaMov(r)) g.sal += r.cantidad
      g.cant += r.cantidad
      g.valor += r.valor ?? 0
      map.set(key, g)
    }
    filas = [...map.values()]
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .map((g) => ({
        fecha: g.label,
        movs_count: g.movs,
        entradas_cant: g.ent,
        salidas_cant: g.sal,
        stock: g.cant,
        cantidad: g.cant,
        valor_usd: veValor ? g.valor : null,
        pct_valor: veValor ? pct(g.valor) : null,
      }))
  } else {
    const keyOf = (r: MovItem) => {
      if (modo === 'almacen') return String(r.almacenId)
      if (modo === 'dueno') return r.duenoCodigo
      if (modo === 'categoria') return r.categoriaCodigo
      return String(r.articuloId)
    }
    const map = new Map<
      string,
      {
        base: Partial<FilaReporteInventario>
        movs: number
        ent: number
        sal: number
        cant: number
        valor: number
      }
    >()
    for (const r of items) {
      const key = keyOf(r)
      const g = map.get(key) ?? {
        base:
          modo === 'almacen'
            ? { almacen: r.almacen, dueno: r.duenoLabel }
            : modo === 'dueno'
              ? { dueno: r.duenoLabel }
              : modo === 'categoria'
                ? { categoria: r.categoria }
                : { sku: r.sku, producto: r.producto, categoria: r.categoria, unidad: r.unidad },
        movs: 0,
        ent: 0,
        sal: 0,
        cant: 0,
        valor: 0,
      }
      g.movs += 1
      if (esEntradaMov(r)) g.ent += r.cantidad
      if (esSalidaMov(r)) g.sal += r.cantidad
      g.cant += r.cantidad
      g.valor += r.valor ?? 0
      map.set(key, g)
    }
    filas = [...map.values()].map((g) => ({
      ...g.base,
      movs_count: g.movs,
      entradas_cant: g.ent,
      salidas_cant: g.sal,
      stock: g.cant,
      cantidad: g.cant,
      valor_usd: veValor ? g.valor : null,
      pct_valor: veValor ? pct(g.valor) : null,
    }))
  }

  const labelNombre = (f: FilaReporteInventario) =>
    f.producto ?? f.almacen ?? f.dueno ?? f.categoria ?? f.tipo_mov ?? f.fecha ?? ''

  if (modo !== 'dia' && modo !== 'mes') {
    filas.sort((a, b) => {
      if (orden === 'fecha_desc') return (b.fecha ?? '').localeCompare(a.fecha ?? '')
      if (orden === 'valor_desc') {
        return (b.valor_usd ?? -1) - (a.valor_usd ?? -1) || b.stock - a.stock || labelNombre(a).localeCompare(labelNombre(b), 'es')
      }
      if (orden === 'stock_desc') {
        return b.stock - a.stock || (b.valor_usd ?? -1) - (a.valor_usd ?? -1) || labelNombre(a).localeCompare(labelNombre(b), 'es')
      }
      if (orden === 'sku_asc') return (a.sku ?? '').localeCompare(b.sku ?? '', 'es')
      return labelNombre(a).localeCompare(labelNombre(b), 'es')
    })
  }

  return {
    filas,
    resumen: {
      totalFilas: filas.length,
      totalAlmacenes: new Set(items.map((i) => i.almacenId)).size,
      totalSkus: new Set(items.map((i) => i.articuloId)).size,
      totalUnidades: items.reduce((s, r) => s + r.cantidad, 0),
      totalValorUsd: veValor ? totalValorGlobal : null,
      movimientos: {
        totalMovimientos: items.length,
        entradas,
        salidas,
        consumo,
        traslados,
        ajustes,
        valorEntradasUsd: veValor ? valorEntradasUsd : null,
        valorSalidasUsd: veValor ? valorSalidasUsd : null,
      },
    },
  }
}

/* ───────────── Fichas Ejecutivas y WhatsApp ───────────── */

export interface FichaEjecutivaInventario {
  titulo: string
  subtitulo: string
  badge: string
  metricas: Array<{ etiqueta: string; valor: string; sub?: string }>
}

export function construirFichasEjecutivasInventario(
  filas: FilaReporteInventario[],
  columnasClaves: string[],
  ambito: AmbitoInventario,
): FichaEjecutivaInventario[] {
  return filas.map((f) => {
    const titulo =
      f.producto ?? f.almacen ?? f.dueno ?? f.categoria ?? f.tipo_mov ?? f.fecha ?? 'Registro'
    const subtitulo = [
      f.sku && f.sku !== titulo ? f.sku : null,
      f.categoria && f.categoria !== titulo ? f.categoria : null,
      f.almacen && f.almacen !== titulo ? f.almacen : null,
      f.dueno && f.dueno !== titulo ? f.dueno : null,
      f.fecha && f.fecha !== titulo ? f.fecha : null,
      f.tipo_mov && f.tipo_mov !== titulo ? f.tipo_mov : null,
    ]
      .filter(Boolean)
      .join(' · ') || (ambito === 'movimientos' ? 'Movimiento de inventario' : 'Inventario')

    const metricas: FichaEjecutivaInventario['metricas'] = []

    if (columnasClaves.includes('valor_usd') && f.valor_usd != null) {
      metricas.push({
        etiqueta: 'VALOR USD',
        valor: `$ ${dec2.format(f.valor_usd)}`,
        sub: f.costo_unitario != null ? `Costo unit.: $ ${dec2.format(f.costo_unitario)}` : undefined,
      })
    }

    if (ambito === 'existencias') {
      metricas.push({
        etiqueta: 'EXISTENCIA',
        valor: `${formatearNumeroInventario(f.stock)}${f.unidad ? ` ${f.unidad}` : ''}`,
        sub: f.stock_minimo != null && f.stock_minimo > 0 ? `Mínimo: ${formatearNumeroInventario(f.stock_minimo)}` : undefined,
      })
      if (f.skus_count != null) {
        metricas.push({
          etiqueta: 'PRODUCTOS',
          valor: f.skus_count.toLocaleString('es-VE'),
          sub: f.bajo_minimo_count ? `${f.bajo_minimo_count} bajo mín.` : undefined,
        })
      }
    } else {
      metricas.push({
        etiqueta: 'CANTIDAD MOV.',
        valor: `${formatearNumeroInventario(f.cantidad ?? f.stock)}${f.unidad ? ` ${f.unidad}` : ''}`,
        sub: f.movs_count != null ? `${f.movs_count} movimiento(s)` : f.tipo_mov,
      })
      if (f.entradas_cant != null || f.salidas_cant != null) {
        metricas.push({
          etiqueta: 'FLUJO',
          valor: `+${formatearNumeroInventario(f.entradas_cant ?? 0)} / -${formatearNumeroInventario(f.salidas_cant ?? 0)}`,
          sub: 'Entradas / Salidas',
        })
      }
    }

    if (columnasClaves.includes('pct_valor') && f.pct_valor != null) {
      metricas.push({
        etiqueta: '% PARTICIPACIÓN',
        valor: `${dec2.format(f.pct_valor)}%`,
      })
    }

    const badge =
      f.pct_valor != null
        ? `${dec2.format(f.pct_valor)}%`
        : f.bajo_minimo_count && f.bajo_minimo_count > 0
          ? `${f.bajo_minimo_count} BAJO MÍN.`
          : ambito === 'movimientos'
            ? (f.tipo_mov ?? 'MOV')
            : `${formatearNumeroInventario(f.stock)} u.`

    return { titulo, subtitulo, badge, metricas: metricas.slice(0, 4) }
  })
}

export function construirWhatsappInventario(
  resultado: ResultadoReporteInventario,
  meta: {
    empresa: string
    ambito: AmbitoInventario
    dimensionLabel: string
    alcanceLabel: string
    criterio: string
    actor?: string | null
    desde?: string
    hasta?: string
  },
): string {
  const { resumen, filas } = resultado
  const lineas: string[] = []
  lineas.push(`📦 *${meta.empresa.toUpperCase()}*`)
  lineas.push(
    meta.ambito === 'movimientos'
      ? `🔄 *REPORTE DE MOVIMIENTOS DE INVENTARIO · ${meta.dimensionLabel.toUpperCase()}*`
      : `📊 *REPORTE DE EXISTENCIAS DE INVENTARIO · ${meta.dimensionLabel.toUpperCase()}*`,
  )
  lineas.push(`🏢 *Alcance:* ${meta.alcanceLabel}`)
  if (meta.ambito === 'movimientos' && (meta.desde || meta.hasta)) {
    lineas.push(`📅 *Período:* ${meta.desde || '—'} al ${meta.hasta || '—'}`)
  }
  if (meta.actor) lineas.push(`👤 *Generado por:* ${meta.actor}`)
  if (meta.criterio) lineas.push(`🔎 *Filtros:* ${meta.criterio}`)

  lineas.push('')
  lineas.push('📈 *RESUMEN GENERAL:*')
  lineas.push(`• *Registros / filas:* ${resumen.totalFilas}`)
  lineas.push(`• *Almacenes:* ${resumen.totalAlmacenes} · *SKUs:* ${resumen.totalSkus}`)
  lineas.push(
    `• *${meta.ambito === 'movimientos' ? 'Unidades movilizadas' : 'Unidades en existencia'}:* ${formatearNumeroInventario(resumen.totalUnidades)}`,
  )
  if (resumen.totalValorUsd != null) {
    lineas.push(`• *Valorizado total:* $ ${dec2.format(resumen.totalValorUsd)}`)
  }
  if (resumen.movimientos) {
    const mv = resumen.movimientos
    lineas.push(
      `• *Movimientos (${mv.totalMovimientos}):* Entradas ${formatearNumeroInventario(mv.entradas)} · Salidas ${formatearNumeroInventario(mv.salidas)} · Consumo ${formatearNumeroInventario(mv.consumo)} · Traslados ${formatearNumeroInventario(mv.traslados)}`,
    )
  }

  if (filas.length > 0) {
    lineas.push('')
    lineas.push('🏆 *PRINCIPALES REGISTROS:*')
    filas.slice(0, 12).forEach((f, idx) => {
      const nom = f.producto ?? f.almacen ?? f.dueno ?? f.categoria ?? f.tipo_mov ?? f.fecha ?? 'Registro'
      const cantTxt = `${formatearNumeroInventario(meta.ambito === 'movimientos' ? (f.cantidad ?? f.stock) : f.stock)}${f.unidad ? ` ${f.unidad}` : ' u.'}`
      const valTxt = f.valor_usd != null ? ` · *$ ${dec2.format(f.valor_usd)}*` : ''
      lineas.push(`${idx + 1}. *${nom}* — ${cantTxt}${valTxt}`)
    })
    if (filas.length > 12) {
      lineas.push(`_…y ${filas.length - 12} fila(s) adicional(es) en el reporte adjunto._`)
    }
  }

  return lineas.join('\n')
}
