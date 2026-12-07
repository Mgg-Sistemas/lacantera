import type { Almacen, Existencia, Propietario } from '@/lib/api/inventario'
import type { Articulo, CategoriaDeInventario } from '@/lib/api/catalogo'
import { detalleDeDueno, esAjeno, LA_CASA } from '@/lib/deQuien'
import { FUERA } from '@/pages/inventario/principal/comun'

export type ModoAgrupacionInventario = 'almacen' | 'dueno' | 'categoria' | 'producto' | 'detallado'
export type AlcancePropiedadInventario = 'propios' | 'terceros' | 'todos'
export type EstadoArticuloInventario = '' | 'activos' | 'inactivos'
export type CondicionStockInventario = 'con_stock' | 'bajo_minimo' | 'sin_stock' | 'todos'
export type OrdenInventario = 'valor_desc' | 'stock_desc' | 'almacen_asc' | 'nombre_asc' | 'sku_asc'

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

export interface CampoReporteInventario {
  clave: string
  etiqueta: string
  anchoPdf: number
  anchoExcel: number
  alineacion: 'left' | 'right'
  formato: 'texto' | 'entero' | 'numero' | 'moneda' | 'porcentaje'
  deDinero?: boolean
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
    modos: ['almacen', 'dueno', 'categoria'],
  },
]

export const CAMPOS_POR_DEFECTO_INVENTARIO: Record<ModoAgrupacionInventario, string[]> = {
  almacen: ['almacen', 'tipo_sitio', 'dueno', 'skus_count', 'stock', 'valor_usd', 'pct_valor'],
  dueno: ['dueno', 'almacenes_count', 'skus_count', 'stock', 'valor_usd', 'pct_valor'],
  categoria: ['categoria', 'skus_count', 'bajo_minimo_count', 'stock', 'valor_usd', 'pct_valor'],
  producto: ['sku', 'producto', 'categoria', 'unidad', 'almacenes_count', 'stock', 'costo_unitario', 'valor_usd'],
  detallado: ['almacen', 'dueno', 'sku', 'producto', 'categoria', 'unidad', 'stock', 'costo_unitario', 'valor_usd'],
}

export function esColumnaAplicableModoInventario(
  clave: string,
  modo: ModoAgrupacionInventario,
  veValor: boolean,
): boolean {
  const c = CAMPOS_REPORTE_INVENTARIO.find((x) => x.clave === clave)
  if (!c) return false
  if (c.deDinero && !veValor) return false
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
}

export interface ResultadoReporteInventario {
  filas: FilaReporteInventario[]
  resumen: {
    totalFilas: number
    totalAlmacenes: number
    totalSkus: number
    totalUnidades: number
    totalValorUsd: number | null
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
  const tieneAlgoSumable = columnas.some((c) => c === 'stock' || c === 'valor_usd' || c === 'pct_valor')
  if (!tieneAlgoSumable) return undefined
  return columnas.map((c, idx) => {
    if (idx === 0) return 'TOTALES'
    if (c === 'stock') return formatearNumeroInventario(resultado.resumen.totalUnidades)
    if (c === 'valor_usd') {
      return resultado.resumen.totalValorUsd != null ? `$ ${dec2.format(resultado.resumen.totalValorUsd)}` : '—'
    }
    if (c === 'pct_valor') return resultado.resumen.totalValorUsd != null && resultado.resumen.totalValorUsd > 0 ? '100,00%' : '—'
    return ''
  })
}
