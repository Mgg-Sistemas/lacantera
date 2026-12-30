import { ajustar } from '@/lib/ficha/hoja'
import { logoComoImagen } from '@/lib/ficha/logo'
import {
  FILA_ALTERNA,
  GRIS,
  HAIRLINE,
  MARCA,
  ROTULO,
  TINTA,
  fechaLarga,
  type EmpresaPapel,
} from '@/lib/ficha/papel'
import {
  AZUL_INV,
  FONDO_CHIP,
  FONDO_CHIP_GOB,
  FONDO_TOTAL,
  FONDO_ZEBRA,
  NARANJA_INV,
  TEXTO_CHIP_GOB,
  VERDE_INV,
  cabeceraEjecutivaInventario,
  encabezadoSeccionInventario,
  filaTarjetasKpi,
  geometriaDe,
  pieEjecutivoInventario,
  tituloBloqueInventario,
  type TarjetaKpiInventario,
} from '@/lib/ficha/inventarioPdfEjecutivo'
import { celdaCuentaCsvExcel } from './reporteCuentasBancarias'

export type ValorReporte = string | number
export interface ColumnaReporte {
  clave: string
  titulo: string
  sensible?: boolean
}
export interface FilaReporte {
  grupo: string
  valores: Record<string, ValorReporte>
}

export interface KpiReportePersonal {
  etiqueta: string
  valor: string
  sub: string
  tono?: 'marca' | 'naranja' | 'verde' | 'azul' | 'rotulo'
}

export function textoDelimitado(columnas: ColumnaReporte[], filas: FilaReporte[], separador: string) {
  const campo = (valor: ValorReporte = '') => {
    const texto = String(valor)
    const seguro = typeof valor === 'string' && /^[\s\u0000-\u001f]*[=+@-]/.test(texto) ? "'" + texto : texto
    return '"' + seguro.replaceAll('"', '""') + '"'
  }
  return [
    columnas.map((c) => campo(c.titulo)),
    ...filas.map((f) => columnas.map((c) => {
      const valor = f.valores[c.clave]
      const cuenta = separador === ';' && c.clave === 'numero_cuenta' && typeof valor === 'string'
        ? celdaCuentaCsvExcel(valor) : null
      return cuenta ?? campo(valor)
    })),
  ]
    .map((fila) => fila.join(separador))
    .join('\r\n')
}

/** Pesos relativos por clave de columna para evitar saltos feos (especialmente en N° de cuenta de 20 dígitos). */
const PESO_COLUMNA: Record<string, number> = {
  ficha: 13,
  persona: 44,
  cedula: 22,
  rif: 23,
  empresa: 28,
  cargo: 34,
  departamento: 26,
  estado: 16,
  ingreso: 20,
  antiguedad: 18,
  sueldo: 21,
  bs20: 21,
  bs80: 21,
  bs100: 22,
  familia: 14,
  dependientes: 15,
  edad: 11,
  genero: 16,
  civil: 18,
  instruccion: 24,
  nacionalidad: 20,
  alergias: 26,
  telefono: 23,
  telefono_pago: 24,
  correo: 34,
  direccion: 42,
  pago: 22,
  banco: 32,
  tipo_cuenta: 18,
  numero_cuenta: 38,
  nombre: 30,
  alias: 24,
  id: 24,
  trc20: 46,
  fecha: 24,
  anterior: 26,
  nuevo: 26,
  motivo: 36,
  registrado: 26,
}

const COLUMNAS_DERECHA = new Set(['sueldo', 'bs20', 'bs80', 'bs100', 'familia', 'dependientes', 'edad'])
const COLUMNAS_CENTRO = new Set(['ficha', 'estado', 'tipo_cuenta', 'ingreso'])
const COLUMNAS_DESTACADAS = new Set(['numero_cuenta', 'sueldo', 'bs100'])
const COLUMNAS_TEXTO_EXACTO = new Set(['ficha', 'cedula', 'rif', 'numero_cuenta', 'telefono', 'telefono_pago', 'id'])

const colorKpi = (tono?: KpiReportePersonal['tono']) =>
  tono === 'verde'
    ? VERDE_INV
    : tono === 'naranja'
      ? NARANJA_INV
      : tono === 'azul'
        ? AZUL_INV
        : tono === 'rotulo'
          ? ROTULO
          : MARCA

const textoCelda = (v: ValorReporte | undefined): string => {
  if (v === undefined || v === null) return '—'
  const s = String(v).trim()
  return s === '' ? '—' : s
}

export async function exportarReportePersonal({
  columnas,
  filas,
  titulo,
  empresa,
  empresaDetalle,
  emitidoPor,
  momento = new Date(),
  dimensionLabel,
  filtrosResumen,
  resumenKpis,
  formato,
  horizontal,
  fichas,
}: {
  columnas: ColumnaReporte[]
  filas: FilaReporte[]
  titulo: string
  empresa: string
  empresaDetalle?: EmpresaPapel
  emitidoPor?: string
  momento?: Date
  dimensionLabel?: string
  filtrosResumen?: string | null
  resumenKpis?: KpiReportePersonal[]
  formato: 'pdf' | 'xlsx' | 'csv' | 'txt'
  horizontal: boolean
  fichas: boolean
}): Promise<Blob> {
  const agrupado = filas.some((f) => f.grupo)
  const campos = agrupado ? [{ clave: '__grupo', titulo: 'Grupo' }, ...columnas] : columnas
  const datos: FilaReporte[] = agrupado
    ? filas.map((f) => ({ ...f, valores: { ...f.valores, __grupo: f.grupo } }))
    : filas

  if (formato === 'csv' || formato === 'txt') {
    return new Blob(['\uFEFF', textoDelimitado(campos, datos, formato === 'csv' ? ';' : '\t')], {
      type: 'text/plain;charset=utf-8',
    })
  }

  if (formato === 'xlsx') {
    const { default: ExcelJS } = await import('exceljs')
    const libro = new ExcelJS.Workbook()
    const hoja = libro.addWorksheet('Personal', { views: [{ state: 'frozen', ySplit: 1 }] })
    hoja.columns = campos.map((c) => ({
      key: c.clave,
      header: c.titulo,
      width: c.clave === 'numero_cuenta' ? 24 : c.clave === 'persona' ? 32 : Math.max(18, c.titulo.length + 4),
    }))
    const headerRow = hoja.getRow(1)
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }
    headerRow.alignment = { vertical: 'middle' }

    for (const fila of datos) {
      const valoresLimpios: Record<string, ValorReporte> = {}
      for (const c of campos) {
        const val = fila.valores[c.clave]
        // Preservar cuentas de 20 dígitos, fichas y teléfonos como texto exacto (evita notación científica en Excel).
        valoresLimpios[c.clave] =
          COLUMNAS_TEXTO_EXACTO.has(c.clave) && val !== undefined && val !== null ? String(val) : (val ?? '')
      }
      const row = hoja.addRow(valoresLimpios)
      campos.forEach((c, idx) => {
        if (COLUMNAS_TEXTO_EXACTO.has(c.clave)) {
          row.getCell(idx + 1).numFmt = '@'
        }
      })
    }
    return new Blob([(await libro.xlsx.writeBuffer()) as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
  }

  // ── PDF EJECUTIVO CORPORATIVO ─────────────────────────────────────────────
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const logo = typeof document !== 'undefined' ? await logoComoImagen(600, false).catch(() => '') : ''
  const pdf = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: horizontal ? 'landscape' : 'portrait',
    compress: true,
  })
  const geo = geometriaDe(horizontal)
  const empresaInfo: EmpresaPapel = empresaDetalle ?? {
    razonSocial: empresa || 'MINERÍA INTERNACIONAL TS, C.A.',
    rif: '',
  }

  let y = cabeceraEjecutivaInventario(pdf, logo, {
    empresa: empresaInfo,
    etiquetaTarjeta: 'REPORTE DE PERSONAL',
    filasTarjeta: [
      { etiqueta: 'REGISTROS', valor: filas.length.toLocaleString('es-VE'), destacado: true },
      { etiqueta: 'GENERADO', valor: fechaLarga(momento), sep: 'solid' },
      ...(emitidoPor ? [{ etiqueta: 'EMITIDO POR', valor: emitidoPor, sep: 'dashed' as const }] : []),
      ...(dimensionLabel ? [{ etiqueta: 'AGRUPACIÓN', valor: dimensionLabel, sep: 'dashed' as const }] : []),
    ],
    geo,
  })

  const incluyeCuenta = columnas.some((c) => c.clave === 'numero_cuenta' || c.clave === 'banco')
  const badgeTitulo = incluyeCuenta ? 'DATOS Y CUENTAS BANCARIAS' : dimensionLabel || 'RRHH · NÓMINA'

  y = tituloBloqueInventario(pdf, y, geo, {
    titulo,
    badge: badgeTitulo,
    badgeTono: incluyeCuenta ? 'gob' : 'marca',
    subtitulo: incluyeCuenta
      ? 'Relación oficial del personal con información de identificación, cargo y datos bancarios registrados.'
      : 'Reporte consolidado de fichas de personal emitido desde el módulo de RRHH / Nómina.',
    filtro: filtrosResumen,
  })

  // Tarjetas KPI ejecutivas
  const kpis: TarjetaKpiInventario[] =
    resumenKpis && resumenKpis.length > 0
      ? resumenKpis.slice(0, 4).map((k) => ({
          color: colorKpi(k.tono),
          etiqueta: k.etiqueta,
          valor: k.valor,
          sub: k.sub,
        }))
      : [
          {
            color: MARCA,
            etiqueta: 'Total registros',
            valor: filas.length.toLocaleString('es-VE'),
            sub: agrupado ? 'Agrupados por dimensión' : 'Listado detallado',
          },
          {
            color: ROTULO,
            etiqueta: 'Datos incluidos',
            valor: `${columnas.length} col.`,
            sub: fichas ? 'Presentación en fichas' : horizontal ? 'Tabla horizontal' : 'Tabla vertical',
          },
        ]

  y = filaTarjetasKpi(pdf, y, geo, kpis)

  if (fichas) {
    // ── MODO FICHAS EJECUTIVAS (2 tarjetas por fila) ────────────────────────
    y = encabezadoSeccionInventario(
      pdf,
      y,
      geo,
      'Fichas de personal',
      `${filas.length.toLocaleString('es-VE')} ${filas.length === 1 ? 'registro' : 'registros'}`,
    )
    const gap = 4
    const numColsCard = horizontal ? 2 : 1
    const cardW = (geo.anchoUtil - gap * (numColsCard - 1)) / numColsCard
    const camposFicha = columnas.filter((c) => c.clave !== 'persona' && c.clave !== 'ficha' && c.clave !== 'estado')
    const paresPorFila = horizontal ? 2 : 2
    const filasPares = Math.max(1, Math.ceil(camposFicha.length / paresPorFila))
    const cardH = Math.max(28, 15.5 + filasPares * 8.6 + 2.5)
    const abajo = geo.altoHoja - 17
    let colIdx = 0
    let cy = y

    for (const f of filas) {
      if (colIdx === 0 && cy + cardH > abajo) {
        pdf.addPage()
        cy = 15
      }
      const cx = geo.margen + colIdx * (cardW + gap)

      pdf.setFillColor('#FFFFFF').setDrawColor(HAIRLINE).setLineWidth(0.3)
      pdf.roundedRect(cx, cy, cardW, cardH, 1.8, 1.8, 'FD')
      pdf.setFillColor(MARCA)
      pdf.roundedRect(cx, cy, 2.2, cardH, 0.8, 0.8, 'F')

      const nombre = textoCelda(f.valores.persona ?? f.valores[columnas[0]?.clave ?? ''])
      const fichaNum = f.valores.ficha ? `Ficha ${f.valores.ficha}` : ''
      const est = f.valores.estado ? String(f.valores.estado) : ''
      const badgeTxt = [fichaNum, est].filter(Boolean).join(' · ') || f.grupo || ''

      let bw = 0
      if (badgeTxt) {
        pdf.setFont('helvetica', 'bold').setFontSize(6.5)
        bw = Math.min(cardW * 0.36, pdf.getTextWidth(badgeTxt) + 5.5)
        const esInactivo = est.toLowerCase() === 'inactivo'
        pdf.setFillColor(esInactivo ? FONDO_CHIP_GOB : FONDO_CHIP)
        pdf.roundedRect(cx + cardW - bw - 3, cy + 2.4, bw, 5, 1, 1, 'F')
        pdf.setTextColor(esInactivo ? TEXTO_CHIP_GOB : MARCA)
        pdf.text(ajustar(pdf, badgeTxt, bw - 2.5), cx + cardW - bw / 2 - 3, cy + 5.7, { align: 'center' })
      }

      pdf.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(TINTA)
      pdf.text(ajustar(pdf, nombre.toUpperCase(), cardW - bw - 10), cx + 4.8, cy + 6.4)

      if (f.grupo) {
        pdf.setFont('helvetica', 'normal').setFontSize(6.6).setTextColor(GRIS)
        pdf.text(ajustar(pdf, f.grupo, cardW - 9), cx + 4.8, cy + 10.6)
      }

      const yDiv = f.grupo ? cy + 12.6 : cy + 9.8
      pdf.setDrawColor(HAIRLINE).setLineWidth(0.2)
      pdf.line(cx + 4.2, yDiv, cx + cardW - 3.5, yDiv)

      const mW = (cardW - 9) / paresPorFila
      camposFicha.forEach((c, ci) => {
        const mx = cx + 4.8 + (ci % paresPorFila) * mW
        const my = yDiv + 4.2 + Math.floor(ci / paresPorFila) * 8.4
        pdf.setFont('helvetica', 'bold').setFontSize(5.7).setTextColor(GRIS)
        pdf.text(ajustar(pdf, c.titulo.toUpperCase(), mW - 2.5), mx, my)

        const esDest = COLUMNAS_DESTACADAS.has(c.clave)
        pdf.setFont('helvetica', esDest ? 'bold' : 'normal').setFontSize(7.4).setTextColor(esDest ? MARCA : TINTA)
        pdf.text(ajustar(pdf, textoCelda(f.valores[c.clave]), mW - 2.5), mx, my + 3.6)
      })

      if (colIdx === numColsCard - 1) {
        colIdx = 0
        cy += cardH + gap
      } else {
        colIdx++
      }
    }
  } else {
    // ── MODO TABLA TABULAR EJECUTIVA (con grupos visuales y bloques si hay muchas cols) ──
    const maximo = horizontal ? 10 : 6
    const identidad = columnas.find((c) => c.clave === 'persona')
    const restantes = columnas.filter((c) => c !== identidad)
    const porBloque = Math.max(1, maximo - Number(Boolean(identidad)))
    const bloques: ColumnaReporte[][] = []
    for (let i = 0; i < Math.max(1, restantes.length); i += porBloque) {
      bloques.push([...(identidad ? [identidad] : []), ...restantes.slice(i, i + porBloque)])
    }

    // Construir secuencia agrupada (si hay grupos) manteniendo orden
    const gruposOrdenados: Array<{ nombre: string; items: FilaReporte[] }> = []
    if (agrupado) {
      const mapa = new Map<string, FilaReporte[]>()
      for (const f of filas) {
        const k = f.grupo || 'Sin grupo'
        const arr = mapa.get(k) ?? []
        arr.push(f)
        mapa.set(k, arr)
      }
      for (const [nombre, items] of mapa.entries()) gruposOrdenados.push({ nombre, items })
    } else {
      gruposOrdenados.push({ nombre: '', items: filas })
    }

    bloques.forEach((bloque, bIdx) => {
      if (bIdx > 0) {
        pdf.addPage()
        y = 15
      }
      const subBloque =
        bloques.length > 1
          ? `Bloque ${bIdx + 1} de ${bloques.length} · ${filas.length.toLocaleString('es-VE')} registros`
          : `${filas.length.toLocaleString('es-VE')} ${filas.length === 1 ? 'registro' : 'registros'}`

      y = encabezadoSeccionInventario(pdf, y, geo, 'Detalle del personal', subBloque)

      const anchoIdx = 8.5
      const anchoRest = geo.anchoUtil - anchoIdx
      const pesos = bloque.map((c) => PESO_COLUMNA[c.clave] ?? 24)
      const sumaPesos = pesos.reduce((a, b) => a + b, 0) || 1
      const anchos = pesos.map((p) => (p / sumaPesos) * anchoRest)

      const columnStyles: Record<number, Record<string, unknown>> = {
        0: { cellWidth: anchoIdx, halign: 'center', textColor: GRIS },
      }
      bloque.forEach((c, idx) => {
        const colN = idx + 1
        columnStyles[colN] = {
          cellWidth: anchos[idx],
          halign: COLUMNAS_DERECHA.has(c.clave)
            ? 'right'
            : COLUMNAS_CENTRO.has(c.clave)
              ? 'center'
              : 'left',
          ...(c.clave === 'ficha' || c.clave === 'persona'
            ? { fontStyle: 'bold', textColor: c.clave === 'ficha' ? ROTULO : TINTA }
            : {}),
          ...(COLUMNAS_DESTACADAS.has(c.clave) ? { fontStyle: 'bold', textColor: MARCA } : {}),
        }
      })

      type RowInput = Array<string | { content: string; colSpan?: number; styles?: Record<string, unknown> }>
      const body: RowInput[] = []
      let correlativo = 0

      for (const g of gruposOrdenados) {
        if (agrupado && g.nombre) {
          body.push([
            {
              content: `${g.nombre.toUpperCase()}  ·  ${g.items.length} ${g.items.length === 1 ? 'persona' : 'personas'}`,
              colSpan: bloque.length + 1,
              styles: {
                fillColor: FONDO_TOTAL,
                textColor: ROTULO,
                fontStyle: 'bold',
                fontSize: 7.3,
                halign: 'left',
                cellPadding: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
              },
            },
          ])
        }
        for (const f of g.items) {
          correlativo++
          body.push([String(correlativo), ...bloque.map((c) => textoCelda(f.valores[c.clave]))])
        }
      }

      autoTable(pdf, {
        startY: y,
        margin: { left: geo.margen, right: geo.margen, top: 14, bottom: geo.margenInferiorTabla },
        head: [['#', ...bloque.map((c) => c.titulo.toUpperCase())]],
        body,
        showHead: 'everyPage',
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: horizontal ? 7.2 : 7.0,
          cellPadding: { top: 1.75, right: 1.8, bottom: 1.75, left: 1.8 },
          textColor: TINTA,
          lineColor: HAIRLINE,
          lineWidth: 0.2,
          valign: 'middle',
          overflow: 'linebreak',
        },
        headStyles: {
          fillColor: MARCA,
          textColor: '#FFFFFF',
          fontStyle: 'bold',
          fontSize: 6.9,
          cellPadding: { top: 2.2, right: 1.8, bottom: 2.2, left: 1.8 },
          lineColor: MARCA,
          lineWidth: 0.2,
        },
        alternateRowStyles: {
          fillColor: FONDO_ZEBRA,
        },
        columnStyles,
        didParseCell: (data) => {
          if (data.section === 'head') {
            if (data.column.index === 0) data.cell.styles.halign = 'center'
            else {
              const col = bloque[data.column.index - 1]
              if (col && COLUMNAS_DERECHA.has(col.clave)) data.cell.styles.halign = 'right'
              else if (col && COLUMNAS_CENTRO.has(col.clave)) data.cell.styles.halign = 'center'
            }
          }
          if (data.section === 'body' && data.column.index > 0) {
            const col = bloque[data.column.index - 1]
            if (col?.clave === 'estado') {
              const val = String(data.cell.raw ?? '').toLowerCase()
              if (val === 'activo') {
                data.cell.styles.textColor = VERDE_INV
                data.cell.styles.fontStyle = 'bold'
              } else if (val === 'inactivo') {
                data.cell.styles.textColor = TEXTO_CHIP_GOB
                data.cell.styles.fontStyle = 'bold'
              }
            }
            if (col?.clave === 'numero_cuenta' && String(data.cell.raw ?? '') === '—') {
              data.cell.styles.textColor = GRIS
              data.cell.styles.fontStyle = 'normal'
            }
          }
        },
      })
    })
  }

  // Usar FILA_ALTERNA en un comentario/referencia o limpiar si no se usa — evitamos unused import
  void FILA_ALTERNA

  pieEjecutivoInventario(pdf, geo, {
    empresa: empresaInfo.razonSocial || 'MINERÍA INTERNACIONAL TS, C.A.',
    documento: titulo,
    emitidoPor,
    momento,
  })
  pdf.setProperties({ title: titulo })
  return pdf.output('blob')
}
