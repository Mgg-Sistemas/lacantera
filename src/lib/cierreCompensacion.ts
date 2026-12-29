/*
  CIERRE CONTABLE POR COMPENSACIÓN DE CONVENIO

  Lógica pura, sin red ni PDF, para registrar y mostrar el cierre contable de
  notas de despacho emitidas como respaldo de salida / convenio (no
  facturables) cuando la obligación queda saldada mediante compensación
  triangular con una empresa del mismo grupo.

  Se prueba directamente con `node`:
      node scripts/test-cierre-compensacion.mjs

  Nota de diseño: la base actual restringe `notas_entrega.estado` a
  ('PENDIENTE', 'DESPACHADA', 'FACTURADA', 'ANULADA') y no permite marcar una
  nota no facturable como FACTURADA ni completar sin precios positivos. Por eso
  el cierre se guarda de forma trazable en `observacion` mediante la RPC
  existente `editar_nota_entrega` (solo ADMIN, con motivo en bitácora y sin
  tocar precios, renglones ni inventario).
*/

export const MARCA_CIERRE_COMPENSACION = 'CERRADA POR COMPENSACIÓN'
export const MAX_IMAGENES_SOPORTE = 6
export const MAX_BYTES_SOPORTE_PDF = 20 * 1024 * 1024
export const MAX_BYTES_SOPORTE_IMAGEN = 10 * 1024 * 1024

export type TipoSoportePresupuesto = 'pdf' | 'imagen'

export interface ArchivoSoporteMinimo {
  nombre: string
  tipo: string
  tamano: number
}

export interface ResultadoValidacionSoporte<T extends ArchivoSoporteMinimo = ArchivoSoporteMinimo> {
  aceptados: T[]
  tipoActual: TipoSoportePresupuesto | null
  error: string | null
}

export interface DatosCierreDeNota {
  referencia: string | null
  fechaCierre: string | null
  empresaGrupo: string | null
  saldoTexto: string | null
  textoCrudo: string
}

export interface PartidaPresupuestoCierre {
  descripcion: string
  cantidad: number
  unidad: string
  precioUnitario: number
}

export interface NotaParaCierreMinima {
  id?: number
  numero: string
  cliente_id?: number | null
  nota_salida?: string | null
  estado: string
  observacion?: string | null
  vehiculo?: string | null
  chofer?: string | null
  camiones?: ReadonlyArray<unknown> | null
}

export interface MaterialResumenCierre {
  articulo: string
  unidad: string
  cantidad: number
}

export interface ResumenNotasCierre {
  totalVigentes: number
  cerradas: number
  abiertas: number
  sinCliente: number
  anuladas: number
  primeraNota: string | null
  ultimaNota: string | null
  salidas: string[]
  primeraSalida: string | null
  ultimaSalida: string | null
  totalViajes: number
  volumenes: Array<{ unidad: string; cantidad: number }>
  materialesOrdenados: MaterialResumenCierre[]
}

export interface ResumenFinancieroCierre {
  subtotal: number
  ivaPct: number
  ivaMonto: number
  total: number
  incluirIva: boolean
  montoCierre: number
}

export interface OpcionesNombreArchivoCierre {
  destinatario?: string
  referencia?: string
  fechaCierre: string
  conLogo: boolean
  conMateriales: boolean
  conPresupuesto: boolean
  conFirmas: boolean
  conAnexo: boolean
  conSoporte?: boolean
}

const REGEX_BLOQUE_CIERRE = /\[CERRADA POR COMPENSACI[OÓ]N\s*·\s*([^\]]+)\]/i
const REGEX_FECHA_YMD = /^\d{4}-\d{2}-\d{2}$/
const REGEX_FECHA_DMY = /^\d{2}\/\d{2}\/\d{4}$/

function redondear2(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function normalizarClave(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function limpiarTextoMarca(texto: string): string {
  return texto.replace(/[[\]·\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function slugSeguro(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

/**
 * Extrae los datos del sello de cierre por compensación si existe en
 * `observacion`. Acepta variantes con o sin tilde porque el sistema puede
 * normalizar mayúsculas y tildes al guardar texto.
 */
export function datosDeCierre(
  observacion: string | null | undefined,
): DatosCierreDeNota | null {
  if (!observacion) return null
  const coincidencia = REGEX_BLOQUE_CIERRE.exec(observacion)
  if (!coincidencia) return null

  const contenido = coincidencia[1] ?? ''
  const partes = contenido
    .split('·')
    .map((p) => p.trim())
    .filter(Boolean)

  let referencia: string | null = null
  let fechaCierre: string | null = null
  let empresaGrupo: string | null = null
  let saldoTexto: string | null = null

  for (const parte of partes) {
    const norm = normalizarClave(parte)
    if (norm.startsWith('REF:')) {
      referencia = parte.slice(parte.indexOf(':') + 1).trim() || null
    } else if (norm.startsWith('VIA:')) {
      empresaGrupo = parte.slice(parte.indexOf(':') + 1).trim() || null
    } else if (norm.startsWith('SALDO')) {
      saldoTexto = parte.replace(/^saldo\s*:?\s*/i, '').trim() || null
    } else if (REGEX_FECHA_YMD.test(parte) || REGEX_FECHA_DMY.test(parte)) {
      fechaCierre = parte
    }
  }

  return {
    referencia,
    fechaCierre,
    empresaGrupo,
    saldoTexto,
    textoCrudo: coincidencia[0],
  }
}

/** Devuelve `true` si una nota vigente ya lleva el sello de cierre por compensación. */
export function estaCerradaPorCompensacion(nota: {
  estado?: string | null
  observacion?: string | null
}): boolean {
  if (nota.estado === 'ANULADA') return false
  return datosDeCierre(nota.observacion) !== null
}

/** Construye la línea estructurada que se añade a la observación de cada nota. */
export function construirMarcaCierre(entrada: {
  referencia: string
  fechaCierre: string
  empresaGrupo?: string
  saldoTexto?: string
}): string {
  const partes = [MARCA_CIERRE_COMPENSACION]
  const ref = limpiarTextoMarca(entrada.referencia)
  if (ref) partes.push(`REF: ${ref}`)
  const fecha = limpiarTextoMarca(entrada.fechaCierre)
  if (fecha) partes.push(fecha)
  const grupo = limpiarTextoMarca(entrada.empresaGrupo ?? '')
  if (grupo) partes.push(`Vía: ${grupo}`)
  const saldo = limpiarTextoMarca(entrada.saldoTexto ?? '$0,00')
  partes.push(`Saldo ${saldo || '$0,00'}`)
  return `[${partes.join(' · ')}]`
}

/**
 * Añade el sello de cierre conservando la observación previa. Es idempotente:
 * si ya existe un sello con la misma referencia (o ambos sin referencia), no lo
 * duplica.
 */
export function agregarMarcaCierre(
  observacionActual: string | null | undefined,
  marca: string,
): string {
  const actual = (observacionActual ?? '').trim()
  const marcaLimpia = marca.trim()
  if (!actual) return marcaLimpia

  const previo = datosDeCierre(actual)
  const nuevo = datosDeCierre(marcaLimpia)
  if (previo && nuevo) {
    const refPrevia = normalizarClave(previo.referencia ?? '')
    const refNueva = normalizarClave(nuevo.referencia ?? '')
    if (refPrevia === refNueva) return actual
  }
  if (normalizarClave(actual).includes(normalizarClave(marcaLimpia))) {
    return actual
  }
  return `${actual}\n${marcaLimpia}`
}

function viajesDeNota(nota: NotaParaCierreMinima): number {
  const cantidadCamiones = nota.camiones?.length ?? 0
  if (cantidadCamiones > 0) return cantidadCamiones
  if (nota.vehiculo?.trim() || nota.chofer?.trim()) return 1
  return 0
}

/** Consolida conteos, rangos de NE/NS, viajes y volúmenes por unidad. */
export function resumirNotasParaCierre(
  notas: ReadonlyArray<NotaParaCierreMinima>,
  materiales: ReadonlyArray<MaterialResumenCierre> = [],
): ResumenNotasCierre {
  const vigentes = notas.filter((n) => n.estado !== 'ANULADA')
  const anuladas = notas.length - vigentes.length

  let cerradas = 0
  let sinCliente = 0
  let totalViajes = 0
  const salidasSet = new Set<string>()
  const numeros = vigentes
    .map((n) => n.numero.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))

  for (const n of vigentes) {
    if (estaCerradaPorCompensacion(n)) cerradas += 1
    if (n.cliente_id == null) sinCliente += 1
    totalViajes += viajesDeNota(n)
    const ns = n.nota_salida?.trim()
    if (ns) salidasSet.add(ns)
  }

  const salidas = [...salidasSet].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))

  const mapaUnidades = new Map<string, number>()
  const mapaArticulos = new Map<string, MaterialResumenCierre>()
  for (const m of materiales) {
    const unidad = (m.unidad || 'UND').trim().toUpperCase()
    const cantidad = Number(m.cantidad) || 0
    if (cantidad <= 0) continue
    mapaUnidades.set(unidad, redondear2((mapaUnidades.get(unidad) ?? 0) + cantidad))
    const clave = `${normalizarClave(m.articulo)}··${unidad}`
    const previo = mapaArticulos.get(clave)
    mapaArticulos.set(clave, {
      articulo: m.articulo.trim(),
      unidad,
      cantidad: redondear2((previo?.cantidad ?? 0) + cantidad),
    })
  }

  return {
    totalVigentes: vigentes.length,
    cerradas,
    abiertas: vigentes.length - cerradas,
    sinCliente,
    anuladas,
    primeraNota: numeros[0] ?? null,
    ultimaNota: numeros.length > 0 ? numeros[numeros.length - 1] : null,
    salidas,
    primeraSalida: salidas[0] ?? null,
    ultimaSalida: salidas.length > 0 ? salidas[salidas.length - 1] : null,
    totalViajes,
    volumenes: [...mapaUnidades.entries()]
      .map(([unidad, cantidad]) => ({ unidad, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad),
    materialesOrdenados: [...mapaArticulos.values()].sort((a, b) => b.cantidad - a.cantidad),
  }
}

/** Calcula sub-total, impuesto y monto final aplicado al cierre contable. */
export function calcularResumenFinancieroCierre(entrada: {
  subtotal: number
  ivaPct: number
  incluirIva: boolean
}): ResumenFinancieroCierre {
  const subtotal = Math.max(0, redondear2(Number(entrada.subtotal) || 0))
  const ivaPct = Math.max(0, Math.min(100, redondear2(Number(entrada.ivaPct) || 0)))
  const ivaMonto = redondear2((subtotal * ivaPct) / 100)
  const total = redondear2(subtotal + ivaMonto)
  return {
    subtotal,
    ivaPct,
    ivaMonto,
    total,
    incluirIva: entrada.incluirIva,
    montoCierre: entrada.incluirIva ? total : subtotal,
  }
}

export interface EquivalenciaVolumenCierre {
  montoReferencia: number
  precioUnitario: number
  volumenEquivalente: number
  volumenDespachado: number
  diferenciaVolumen: number
  diferenciaMonto: number
}

/**
 * Calcula cuántos m³ (u otra unidad) equivalen a un monto de referencia dado
 * un precio referencial global por unidad, y lo compara contra el volumen real
 * despachado. No asigna precios a las notas ni modifica sus renglones.
 */
export function calcularEquivalenciaPorUnidad(entrada: {
  montoReferencia: number
  precioUnitario: number
  volumenDespachado: number
}): EquivalenciaVolumenCierre | null {
  const montoReferencia = Math.max(0, redondear2(Number(entrada.montoReferencia) || 0))
  const precioUnitario = Math.max(0, redondear2(Number(entrada.precioUnitario) || 0))
  if (montoReferencia <= 0 || precioUnitario <= 0) return null

  const volumenDespachado = Math.max(0, redondear2(Number(entrada.volumenDespachado) || 0))
  const volumenEquivalente = redondear2(montoReferencia / precioUnitario)
  const diferenciaVolumen = redondear2(volumenDespachado - volumenEquivalente)
  const diferenciaMonto = redondear2(diferenciaVolumen * precioUnitario)

  return {
    montoReferencia,
    precioUnitario,
    volumenEquivalente,
    volumenDespachado,
    diferenciaVolumen,
    diferenciaMonto,
  }
}

/** Suma el importe de las partidas detalladas de un presupuesto u obra. */
export function calcularTotalPartidas(
  partidas: ReadonlyArray<PartidaPresupuestoCierre>,
): number {
  let total = 0
  for (const p of partidas) {
    const cant = Number(p.cantidad) || 0
    const precio = Number(p.precioUnitario) || 0
    if (cant > 0 && precio > 0) total += redondear2(cant * precio)
  }
  return redondear2(total)
}

export interface DatosPresupuestoExtraidos {
  referencia: string | null
  fechaPresupuesto: string | null
  obraServicio: string | null
  subtotal: number | null
  ivaPct: number | null
  rif: string | null
}

function parsearMontoFlexible(bruto: string): number | null {
  let s = bruto.replace(/[^0-9.,]/g, '')
  if (!s) return null
  const ultimo = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))
  if (ultimo !== -1) {
    const decimales = s.slice(ultimo + 1)
    if (decimales.length <= 2) {
      s = `${s.slice(0, ultimo).replace(/[.,]/g, '')}.${decimales}`
    } else {
      s = s.replace(/[.,]/g, '')
    }
  }
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? redondear2(n) : null
}

/**
 * Extrae datos comunes (código, fecha, obra, RIF, sub-total e IVA %) desde un
 * texto copiado y pegado de un presupuesto o correo. No requiere dependencias.
 */
export function extraerDatosPresupuesto(texto: string): DatosPresupuestoExtraidos {
  const limpio = (texto ?? '').replace(/\r/g, '\n')

  const refMatch =
    /(?:COD\.?\s*PRES(?:UPUESTO)?|C[ÓO]DIGO(?:\s*PRESUPUESTO)?|PRESUPUESTO\s*(?:N[°º.]?)?|REF(?:ERENCIA)?\.?)\s*[:#]?\s*([A-Z0-9][A-Z0-9/_-]{3,})/i.exec(
      limpio,
    )
  const referencia = refMatch?.[1]?.trim() || null

  const fechaMatch = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(limpio)
  let fechaPresupuesto: string | null = null
  if (fechaMatch) {
    const dia = Number(fechaMatch[1])
    const mes = Number(fechaMatch[2])
    const anio = Number(fechaMatch[3])
    if (dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12 && anio >= 2000 && anio <= 2100) {
      fechaPresupuesto = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
    }
  }

  const obraMatch =
    /OBRA\s*:\s*([^\n]+(?:\n(?!\s*(?:SUB[- ]?TOTAL|IVA|TOTAL|[A-ZÁÉÍÓÚÑ\s]{3,}:))[^\n]+){0,2})/i.exec(
      limpio,
    )
  const obraServicio = obraMatch?.[1]?.replace(/\s+/g, ' ').trim() || null

  const subMatch = /SUB[- ]?TOTAL(?:\s*[$USDVESBS]+)?\s*[: ]*\s*([0-9][0-9.,]*)/i.exec(limpio)
  const subtotal = subMatch?.[1] ? parsearMontoFlexible(subMatch[1]) : null

  const ivaMatch = /IVA\s*([0-9]{1,2}(?:[.,][0-9]{1,2})?)\s*%/i.exec(limpio)
  const ivaPct = ivaMatch?.[1] ? parsearMontoFlexible(ivaMatch[1]) : null

  const rifMatch = /\b([VEJG])-?([0-9]{2}\.?[0-9]{3}\.?[0-9]{3}|[0-9]{8})-?([0-9])\b/i.exec(limpio)
  const rif = rifMatch
    ? `${rifMatch[1].toUpperCase()}-${rifMatch[2].replace(/\./g, '')}-${rifMatch[3]}`
    : null

  return { referencia, fechaPresupuesto, obraServicio, subtotal, ivaPct, rif }
}

export interface GrupoConvenioCliente<T extends NotaParaCierreMinima = NotaParaCierreMinima> {
  clave: string
  clienteId: number | null
  nombre: string
  rif: string | null
  notas: T[]
}

/** Agrupa notas vigentes de convenio por destinatario, ordenadas por mayor volumen. */
export function agruparNotasConvenioPorCliente<
  T extends NotaParaCierreMinima & { cliente?: string | null; cliente_rif?: string | null },
>(notas: ReadonlyArray<T>): GrupoConvenioCliente<T>[] {
  const mapa = new Map<string, GrupoConvenioCliente<T>>()
  for (const n of notas) {
    if (n.estado === 'ANULADA') continue
    const clave = n.cliente_id != null ? `ID:${n.cliente_id}` : 'SIN_CLIENTE'
    const actual = mapa.get(clave) ?? {
      clave,
      clienteId: n.cliente_id ?? null,
      nombre: n.cliente?.trim() || 'Sin cliente asignado',
      rif: n.cliente_rif ?? null,
      notas: [],
    }
    if (!actual.rif && n.cliente_rif) actual.rif = n.cliente_rif
    actual.notas.push(n)
    mapa.set(clave, actual)
  }
  return [...mapa.values()].sort(
    (a, b) => b.notas.length - a.notas.length || a.nombre.localeCompare(b.nombre, 'es'),
  )
}

/** Identifica si un archivo de soporte es un PDF o una imagen admitida. */
export function clasificarSoportePresupuesto(
  archivo: Pick<ArchivoSoporteMinimo, 'nombre' | 'tipo'>,
): TipoSoportePresupuesto | null {
  const tipo = (archivo.tipo || '').toLowerCase()
  const nombre = (archivo.nombre || '').toLowerCase()
  if (tipo === 'application/pdf' || nombre.endsWith('.pdf')) return 'pdf'
  if (
    tipo.startsWith('image/') ||
    nombre.endsWith('.jpg') ||
    nombre.endsWith('.jpeg') ||
    nombre.endsWith('.png') ||
    nombre.endsWith('.webp')
  ) {
    return 'imagen'
  }
  return null
}

/**
 * Valida la selección de soporte del presupuesto: exactamente 1 archivo PDF
 * (máx. 20 MB) O hasta 6 imágenes (máx. 10 MB cada una).
 */
export function validarSoportesPresupuesto<T extends ArchivoSoporteMinimo>(
  actuales: ReadonlyArray<T>,
  nuevos: ReadonlyArray<T>,
): ResultadoValidacionSoporte<T> {
  const tipoExistente: TipoSoportePresupuesto | null =
    actuales.length > 0 ? clasificarSoportePresupuesto(actuales[0]) : null

  if (nuevos.length === 0) {
    return { aceptados: [...actuales], tipoActual: tipoExistente, error: null }
  }

  let tienePdfNuevo = false
  let tieneImgNueva = false
  const clasificados: Array<{ item: T; clase: TipoSoportePresupuesto }> = []
  let error: string | null = null

  for (const item of nuevos) {
    const clase = clasificarSoportePresupuesto(item)
    if (!clase) {
      error = error ?? `«${item.nombre}» no es un archivo PDF ni una imagen (JPG, PNG o WebP).`
      continue
    }
    if (clase === 'pdf' && item.tamano > MAX_BYTES_SOPORTE_PDF) {
      error = error ?? `«${item.nombre}» supera el límite de 20 MB para PDF.`
      continue
    }
    if (clase === 'imagen' && item.tamano > MAX_BYTES_SOPORTE_IMAGEN) {
      error = error ?? `«${item.nombre}» supera el límite de 10 MB por imagen.`
      continue
    }
    if (clase === 'pdf') tienePdfNuevo = true
    if (clase === 'imagen') tieneImgNueva = true
    clasificados.push({ item, clase })
  }

  if (clasificados.length === 0) {
    return { aceptados: [...actuales], tipoActual: tipoExistente, error }
  }

  if (tienePdfNuevo && tieneImgNueva) {
    return {
      aceptados: [...actuales],
      tipoActual: tipoExistente,
      error: 'Adjunta 1 archivo PDF o imágenes (hasta 6), no ambos a la vez.',
    }
  }

  if (tienePdfNuevo) {
    if (tipoExistente === 'imagen') {
      return {
        aceptados: [...actuales],
        tipoActual: tipoExistente,
        error: 'Ya tienes imágenes adjuntas. Quítalas primero si prefieres subir un PDF.',
      }
    }
    if (tipoExistente === 'pdf') {
      return {
        aceptados: [...actuales],
        tipoActual: 'pdf',
        error: 'Solo se permite 1 archivo PDF de soporte. Quita el actual para reemplazarlo.',
      }
    }
    const pdfs = clasificados.filter((x) => x.clase === 'pdf').map((x) => x.item)
    if (pdfs.length > 1) {
      error = error ?? 'Solo se permite 1 archivo PDF de soporte: se tomó el primero.'
    }
    return { aceptados: [pdfs[0]], tipoActual: 'pdf', error }
  }

  // Caso imágenes
  if (tipoExistente === 'pdf') {
    return {
      aceptados: [...actuales],
      tipoActual: 'pdf',
      error: 'Ya tienes un PDF adjunto. Quítalo primero si prefieres subir imágenes.',
    }
  }

  const imgsNuevas = clasificados.filter((x) => x.clase === 'imagen').map((x) => x.item)
  const juntos = [...actuales, ...imgsNuevas]
  if (juntos.length > MAX_IMAGENES_SOPORTE) {
    error = error ?? `Máximo ${MAX_IMAGENES_SOPORTE} imágenes de soporte: se conservaron las primeras ${MAX_IMAGENES_SOPORTE}.`
  }
  return {
    aceptados: juntos.slice(0, MAX_IMAGENES_SOPORTE),
    tipoActual: 'imagen',
    error,
  }
}

/**
 * Filtra las notas incluidas en el cierre según fecha de corte opcional y/o
 * exclusiones puntuales elegidas por la persona (por ejemplo, cuando entran
 * notas nuevas posteriores al convenio).
 */
export function filtrarNotasParaCierre<T extends { id?: number; numero?: string | null; fecha?: string | null }>(
  notas: ReadonlyArray<T>,
  opciones: {
    excluidasIds?: ReadonlySet<number>
    excluidasNumeros?: ReadonlySet<string>
    hastaFecha?: string | null
  },
): { incluidas: T[]; excluidas: T[] } {
  const hasta = (opciones.hastaFecha ?? '').trim().slice(0, 10)
  const hayHasta = REGEX_FECHA_YMD.test(hasta)
  const idsExcl = opciones.excluidasIds
  const numsExcl = opciones.excluidasNumeros
  const incluidas: T[] = []
  const excluidas: T[] = []

  for (const n of notas) {
    const porId = n.id != null && Boolean(idsExcl?.has(n.id))
    const numNorm = (n.numero ?? '').trim().toUpperCase()
    const porNumero = Boolean(numNorm && numsExcl?.has(numNorm))
    const fechaNota = (n.fecha ?? '').slice(0, 10)
    const porFecha = hayHasta && REGEX_FECHA_YMD.test(fechaNota) && fechaNota > hasta
    if (porId || porNumero || porFecha) excluidas.push(n)
    else incluidas.push(n)
  }

  return { incluidas, excluidas }
}

/** Construye un nombre de archivo legible que refleja los filtros y opciones apagadas. */
export function nombreArchivoCierre(o: OpcionesNombreArchivoCierre): string {
  const partes = ['acta-cierre-compensacion']
  const dest = slugSeguro(o.destinatario ?? '')
  if (dest) partes.push(dest)
  const ref = slugSeguro(o.referencia ?? '')
  if (ref) partes.push(`ref-${ref}`)
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(o.fechaCierre)
    ? o.fechaCierre
    : new Date().toISOString().slice(0, 10)
  partes.push(fecha)

  if (!o.conLogo) partes.push('sin-logo')
  if (!o.conMateriales) partes.push('sin-materiales')
  if (!o.conPresupuesto) partes.push('sin-presupuesto')
  else if (o.conSoporte) partes.push('con-soporte')
  if (!o.conFirmas) partes.push('sin-firmas')
  if (!o.conAnexo) partes.push('sin-anexo')

  return `${partes.join('-')}.pdf`
}
