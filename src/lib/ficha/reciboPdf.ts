/**
 * El recibo de pago, en papel.
 *
 * No es un resumen bonito de lo que ya se ve en pantalla: es la prueba de que
 * se pagó. Sin recibo firmado, en un reclamo laboral se presume cierto lo que
 * alegue el trabajador, así que el papel tiene que decir tres cosas sin lugar a
 * duda — cuánto se ganó, qué se descontó y por qué, y quién recibió qué.
 *
 * De ahí las decisiones de este archivo:
 *
 * - Cada concepto va con su renglón, no agregado. "Deducciones: 1.240" no
 *   sirve de prueba de nada; "IVSS 4% sobre 5 salarios: 620" sí.
 * - Los aportes del patrono y las provisiones salen aparte y rotulados, porque
 *   no se le descuentan a nadie. Mezclados con las deducciones convierten un
 *   recibo correcto en una discusión.
 * - Las dos firmas van al pie, en blanco. Se firman a mano al imprimir: una
 *   firma dibujada por el sistema no prueba que la persona estuvo delante.
 * - Dos copias por hoja, con línea de corte. Una se la lleva el trabajador y la
 *   otra se archiva firmada, que es la que vale.
 *
 * La tipografía es Helvetica por lo mismo que en la ficha: la trae cualquier
 * lector de PDF y no engorda el archivo.
 */

import { logoComoImagen } from './logo'
import { ABAJO, ajustar, ANCHO_UTIL, ARRIBA, DER, IZQ } from './hoja'
import type { ArchivoArmado } from './armado'
import {
  chip,
  type EmpresaPapel,
  GRIS,
  MARCA,
  GRIS_SUAVE,
  HAIRLINE,
  membrete,
  TINTA,
  tituloDocumento,
} from './papel'

/**
 * Qué salarios diarios enseña un recibo, según los conceptos de ley con que se calculó.
 *
 * El normal y el integral son medidas de ley: el normal manda en el seguro social y
 * el régimen de empleo, y el integral —con las alícuotas— en el FAOV y las
 * prestaciones. Si no se calculó ninguno de los que los usan, no sirven para nada y,
 * con comisión, saldrían por encima del básico como si contaran: no se pintan. Y si
 * al sueldo de la ficha no se le sacó nada, el básico es ese sueldo por día y se
 * llama así, salario diario.
 */
export function salariosDelRecibo(conceptos: readonly string[] | undefined) {
  const c = conceptos ?? ['CESTATICKET', 'IVSS', 'RPE', 'FAOV', 'RECARGOS', 'PRESTACIONES']
  const hay = (...xs: string[]) => xs.some((x) => c.includes(x))
  const normal = hay('IVSS', 'RPE', 'FAOV', 'PRESTACIONES')
  const despejado = hay('CESTATICKET', 'IVSS', 'RPE', 'FAOV')
  return {
    basico: normal || despejado ? 'Salario básico diario' : 'Salario diario',
    normal,
    integral: hay('FAOV', 'PRESTACIONES'),
    /** Al sueldo de la ficha se le sacó algo: el básico es más chico que él. */
    despejado,
  }
}

const ROJO = '#C0392B'

/** Donde arranca la columna de subtotales: el último tercio del ancho útil. */
const COL_TOTAL = IZQ + ANCHO_UTIL * 0.62

type Doc = import('jspdf').jsPDF

export interface LineaImpresa {
  descripcion: string
  cantidad: string | null
  monto: string
  tipo: 'ASIGNACION' | 'DEDUCCION' | 'APORTE' | 'PROVISION'
  orden: number
}

export interface FirmaEmpresa {
  nombre: string
  cargo: string
  cedula: string
  /** Su firma guardada, si la tiene y la tiene encendida. */
  imagen?: string | null
}

export interface DatosRecibo {
  /** Del período, para que el papel diga qué se está pagando. */
  periodo: string
  desde: string
  hasta: string
  diasPagados: string
  /** Lo que paga el periodo. Nulo en los recibos anteriores a que se guardara. */
  diasFacturados?: string | null
  /** Facturados menos TODAS las faltas: lo que de verdad estuvo. */
  diasLaborados?: string | null
  /** La fecha en que salio, si salio dentro de este periodo. Congelada al calcular. */
  egresadoEn?: string | null

  /**
   * `REC-AAAA-NNNN`. Es por lo que se busca un recibo en una carpeta.
   *
   * Nulo en los emitidos antes de que existiera la numeración; entonces la
   * cabecera simplemente no lo pone, en vez de escribir un hueco.
   */
  numero?: string | null

  ficha: string
  cedula: string
  nombreCompleto: string
  cargo: string

  salarioBasicoDiario: string
  salarioNormalDiario: string
  salarioIntegralDiario: string
  /**
   * Los conceptos de ley con que se calculó la quincena. Deciden qué salarios
   * diarios se enseñan (`salariosDelRecibo`). Sin lista, los tres.
   */
  conceptosDeLey?: readonly string[]

  lineas: LineaImpresa[]
  totalAsignaciones: string
  totalDeducciones: string
  neto: string
  netoUsd: string
  /**
   * La tasa del período, para poner cada renglón también en dólares.
   *
   * El bolívar es la cifra del documento —así se paga y así se declara—, pero
   * los sueldos se estipulan en divisas y nadie ata «16.649,77 Bs» con los 20 $
   * del cestaticket sin dividir a mano. Nula en los recibos viejos, y entonces
   * simplemente no se pinta la referencia.
   */
  tasaUsd?: string | null
  /**
   * Si el recibo enseña además cada cifra en dólares.
   *
   * La tasa del pie NO depende de esto: se imprime siempre que la haya, porque
   * es con la que se calculó la quincena y sin ella nadie puede rehacer la
   * cuenta. Lo que este interruptor apaga es la conversión renglón a renglón,
   * que es lo que algunos prefieren no repartir.
   *
   * Sin decir nada, se enseña — que es lo que venía haciendo el recibo desde
   * siempre. Un papel no cambia de contenido porque se añada una casilla.
   */
  mostrarUsd?: boolean
  /**
   * Si es `true`, imprime el recibo únicamente en divisas ($), omitiendo por
   * completo los montos en bolívares y la leyenda de tasa en Bs al pie.
   */
  soloUsd?: boolean

  formaPago: string
  banco: string | null
  numeroCuenta: string | null

  firma: FirmaEmpresa
  emitidoPor: string

  /*
    La firma del trabajador, si la guardó.

    Sin ella el recibo sale como siempre, con la raya en blanco para firmar a
    mano — que sigue siendo el caso de casi todos y no puede parecer un fallo.
  */
  firmaTrabajador?: string | null

  empresa: EmpresaPapel
}

// --- Formato --------------------------------------------------------------
// El PDF no hereda los formateadores de la interfaz: allí `bolivares()` mete
// el símbolo y aquí la columna ya lleva su encabezado. Repetirlo en cada
// renglón roba ancho y ensucia la lectura de una columna de cifras.

const cifra = (v: string | number) =>
  new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(v),
  )

const redondear2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/**
 * Tasa exacta con la que se selló el recibo (`neto / netoUsd`), con respaldo a
 * `tasaUsd` del período cuando el neto es cero. Garantiza que asignaciones menos
 * deducciones cuadren al céntimo con `netoUsd`.
 */
function tasaConversionRecibo(d: DatosRecibo): number {
  const neto = Number(d.neto)
  const netoUsd = Number(d.netoUsd)
  if (neto > 0 && netoUsd > 0) return neto / netoUsd
  return Number(d.tasaUsd ?? 0)
}

const dia = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

// --- Piezas ---------------------------------------------------------------

function trabajador(doc: Doc, d: DatosRecibo, y: number): number {
  doc.setTextColor(TINTA).setFont('helvetica', 'bold').setFontSize(12)
  doc.text(ajustar(doc, d.nombreCompleto, ANCHO_UTIL * 0.58), IZQ, y)

  doc.setTextColor(GRIS).setFont('helvetica', 'normal').setFontSize(7.5)
  doc.text(
    ajustar(doc, `C.I. ${d.cedula} · Ficha ${d.ficha} · ${d.cargo}`, ANCHO_UTIL * 0.62),
    IZQ,
    y + 5,
  )

  // El período y los días, a la derecha: es lo que se comprueba primero cuando
  // alguien reclama que le pagaron de menos.
  doc.setTextColor(GRIS).setFontSize(7.5)
  doc.text(`Del ${dia(d.desde)} al ${dia(d.hasta)}`, DER, y - 1, { align: 'right' })
  /*
    LOS TRES NUMEROS, QUE ES LO QUE PIDIO LA LIDER

    «QUE SE REFLEJE EN EL RECIBO DE PAGO DIAS FACTURADOS, DIAS LABORADOS, DIAS A
    PAGAR». Van los tres juntos y en ese orden porque asi se lee la resta: de
    quince que paga la quincena, trabajo trece, y se le pagan catorce porque una
    de las dos faltas estaba justificada.

    Con un solo numero —«14 dias pagados»— quien lo recibia no podia saber si le
    habian descontado, ni cuanto, ni por que. Que es exactamente lo que se
    discute cuando se discute un recibo.

    Los recibos calculados antes de esto no traen los otros dos: entonces sale
    la linea de siempre, que no es un fallo sino un recibo mas viejo.
  */
  doc.setTextColor(TINTA).setFont('helvetica', 'bold').setFontSize(9)

  if (d.diasFacturados != null && d.diasLaborados != null) {
    doc.text(
      `${Number(d.diasFacturados)} facturados · ${Number(d.diasLaborados)} laborados · ${Number(d.diasPagados)} a pagar`,
      DER,
      y + 5,
      { align: 'right' },
    )
  } else {
    doc.text(`${Number(d.diasPagados)} días pagados`, DER, y + 5, { align: 'right' })
  }

  /*
    DESINCORPORADO, Y SIN DECIR «PENDIENTE» DE NADA.

    Lo pidio Christopher: que el recibo lo indique. Y puso el limite en el mismo
    sitio en que hay que ponerlo — nada de marcar el bono como «pendiente de
    pago», «pues al ser un papel, no se actualizara a pagado y puede ser un aval
    de doble filo». Tiene razon: un papel impreso no cambia de estado, asi que
    solo puede decir hechos que no caducan.

    «Desincorporado el 26/08/2026» es un hecho de ese periodo y lo sigue siendo
    dentro de diez anos. Es tambien la constancia que se pedia: quien archive
    este recibo ve que esa persona ya no sigue en nomina.

    En rojo y no en gris porque es lo unico de la cabecera que cambia el sentido
    de todo el papel.

    Y EL BLOQUE CRECE CUATRO MILIMETROS, solo cuando hay egreso. Primero se
    intento meterlo en el hueco que ya existia entre la linea de la cedula
    (y + 5) y la regla de `salarios()` (y + 11) sin tocar el alto. Se genero el
    PDF y se midieron las coordenadas: la pastilla quedaba a **0,1 mm** de la
    regla, o sea pegada. Entre el pie de la cedula y esa regla solo hay 5,4 mm
    y la pastilla mide 4,8: no cabe con aire.

    Creciendo, queda a 2,2 mm por arriba y 2,4 por abajo. Cuesta 4 mm por copia
    y solo en los recibos que llevan egreso, que son pocos y son justo los que
    hay que leer con cuidado. `copia()` encadena `y = pieza(...)` y `hoja()`
    recalcula si la segunda copia cabe, asi que todo lo de abajo se corre solo.

    Las dos copias lo heredan sin hacer nada: `copia()` pinta esta misma pieza
    dos veces con el mismo objeto.
  */
  if (d.egresadoEn) {
    chip(doc, IZQ, y + 11, `Desincorporado el ${dia(d.egresadoEn)}`, ROJO)
    return y + 15
  }

  return y + 11
}

function salarios(doc: Doc, d: DatosRecibo, y: number): number {
  doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
  doc.line(IZQ, y, DER, y)

  const tasa = tasaConversionRecibo(d)
  const soloEnUsd = Boolean(d.soloUsd) && tasa > 0
  const fmtSalario = (bs: string) =>
    soloEnUsd ? `$ ${cifra(Number(bs) / tasa)}` : `Bs ${cifra(bs)}`

  // Solo los salarios que usaron los conceptos de ley de la quincena.
  const s = salariosDelRecibo(d.conceptosDeLey)
  const campos: [string, string][] = [[s.basico, fmtSalario(d.salarioBasicoDiario)]]
  if (s.normal) campos.push(['Salario normal diario', fmtSalario(d.salarioNormalDiario)])
  if (s.integral) campos.push(['Salario integral diario', fmtSalario(d.salarioIntegralDiario)])

  const ancho = (DER - IZQ) / 3
  for (const [i, [clave, valor]] of campos.entries()) {
    const x = IZQ + i * ancho
    doc.setTextColor(GRIS).setFont('helvetica', 'normal').setFontSize(6.5)
    doc.text(clave.toUpperCase(), x, y + 4.5)
    doc.setTextColor(TINTA).setFont('helvetica', 'bold').setFontSize(8.5)
    doc.text(valor, x, y + 9)
  }

  doc.line(IZQ, y + 12, DER, y + 12)
  return y + 17
}

const TITULOS = {
  ASIGNACION: 'LO QUE SE GANA',
  DEDUCCION: 'LO QUE SE DESCUENTA',
  APORTE: 'APORTES DEL PATRONO — NO SE LE DESCUENTAN',
  PROVISION: 'SE APARTA A SU FAVOR — NO SALE DE SU PAGO',
} as const

function bloque(doc: Doc, d: DatosRecibo, tipo: LineaImpresa['tipo'], y: number): number {
  const lineas = d.lineas.filter((l) => l.tipo === tipo).sort((a, b) => a.orden - b.orden)
  if (lineas.length === 0) return y

  doc.setTextColor(MARCA).setFont('helvetica', 'bold').setFontSize(6.5)
  doc.text(TITULOS[tipo], IZQ, y)

  const tasaConv = tasaConversionRecibo(d)
  const soloEnUsd = Boolean(d.soloUsd) && tasaConv > 0
  const tasaRef = !soloEnUsd && d.mostrarUsd !== false ? Number(d.tasaUsd ?? 0) || tasaConv : 0

  // En modo solo divisa, cuadrar la suma de líneas al céntimo con el subtotal del bloque
  const netoObjetivoUsd =
    Number(d.netoUsd) > 0 ? redondear2(Number(d.netoUsd)) : tasaConv > 0 ? redondear2(Number(d.neto) / tasaConv) : 0
  const deducObjetivoUsd = tasaConv > 0 ? redondear2(Number(d.totalDeducciones) / tasaConv) : 0
  const asigObjetivoUsd = redondear2(netoObjetivoUsd + deducObjetivoUsd)

  const montosUsdLinea = soloEnUsd
    ? (() => {
        const base = lineas.map((l) => redondear2(Number(l.monto) / tasaConv))
        if ((tipo === 'ASIGNACION' || tipo === 'DEDUCCION') && base.length > 0) {
          const objetivo = tipo === 'ASIGNACION' ? asigObjetivoUsd : deducObjetivoUsd
          const suma = redondear2(base.reduce((s, v) => s + v, 0))
          const diff = redondear2(objetivo - suma)
          if (diff !== 0 && Math.abs(diff) <= 0.05) {
            let idxMayor = 0
            for (let i = 1; i < base.length; i++) {
              if (base[i] > base[idxMayor]) idxMayor = i
            }
            base[idxMayor] = redondear2(base[idxMayor] + diff)
          }
        }
        return base
      })()
    : []

  let fila = y + 4
  for (const [idx, l] of lineas.entries()) {
    doc.setTextColor(TINTA).setFont('helvetica', 'normal').setFontSize(8)
    const etiqueta = l.cantidad ? `${l.descripcion}  (${Number(l.cantidad)})` : l.descripcion
    // Hasta donde empieza la columna de cifras, menos un respiro. Antes era un
    // 140 fijo que con el ancho nuevo dejaba la descripción encima del monto.
    doc.text(ajustar(doc, etiqueta, COL_TOTAL - IZQ - 6), IZQ + 2, fila)
    doc.text(
      soloEnUsd ? `$ ${cifra(montosUsdLinea[idx] ?? 0)}` : cifra(l.monto),
      DER,
      fila,
      { align: 'right' },
    )

    /*
      La referencia en divisas, a la izquierda de la cifra y en gris pequeño.

      Va en la misma fila y no debajo a propósito: debajo crecería el bloque
      unos veinte milímetros y las dos copias por hoja dejarían de caber. Y va
      sin rótulo por línea porque el rótulo ya está en el neto —«referencia»—,
      que es donde alguien podría confundirlo con una deuda en divisas.
    */
    if (tasaRef > 0) {
      doc.setTextColor(GRIS_SUAVE).setFontSize(6.5)
      doc.text(`$ ${cifra(String(Number(l.monto) / tasaRef))}`, DER - 34, fila, { align: 'right' })
    }

    fila += 4.4
  }

  // El subtotal solo donde significa algo. Los aportes y las provisiones no
  // suman ni restan al neto: darles un total invita a restarlos.
  if (tipo === 'ASIGNACION' || tipo === 'DEDUCCION') {
    doc.setDrawColor(HAIRLINE).setLineWidth(0.2)
    doc.line(COL_TOTAL, fila - 2.6, DER, fila - 2.6)
    doc.setTextColor(GRIS).setFont('helvetica', 'bold').setFontSize(7.5)
    doc.text(
      tipo === 'ASIGNACION' ? 'Total asignaciones' : 'Total deducciones',
      COL_TOTAL,
      fila + 1,
    )
    doc.setTextColor(TINTA).setFontSize(8.5)
    const subtotalTexto = soloEnUsd
      ? `$ ${cifra(tipo === 'ASIGNACION' ? asigObjetivoUsd : deducObjetivoUsd)}`
      : cifra(tipo === 'ASIGNACION' ? d.totalAsignaciones : d.totalDeducciones)
    doc.text(subtotalTexto, DER, fila + 1, { align: 'right' })
    fila += 5
  }

  return fila + 3
}

function neto(doc: Doc, d: DatosRecibo, y: number): number {
  doc.setFillColor('#F7F3F1')
  doc.rect(IZQ, y, DER - IZQ, 13, 'F')

  doc.setTextColor(TINTA).setFont('helvetica', 'bold').setFontSize(9)
  doc.text('NETO A COBRAR', IZQ + 4, y + 8)

  const tasaConv = tasaConversionRecibo(d)
  const soloEnUsd = Boolean(d.soloUsd) && (Number(d.netoUsd) > 0 || tasaConv > 0)
  const valorNetoUsd =
    Number(d.netoUsd) > 0 ? Number(d.netoUsd) : tasaConv > 0 ? Number(d.neto) / tasaConv : 0

  doc.setTextColor(MARCA).setFontSize(13)
  doc.text(
    soloEnUsd ? `$ ${cifra(valorNetoUsd)}` : `Bs ${cifra(d.neto)}`,
    DER - 4,
    y + 8.5,
    { align: 'right' },
  )

  // La referencia en dólares no es lo que se paga: es lo que valía ese día.
  // Sin el rótulo, un recibo viejo parece una deuda en divisas.
  if (!soloEnUsd && d.mostrarUsd !== false && Number(d.netoUsd) > 0) {
    doc.setTextColor(GRIS).setFont('helvetica', 'normal').setFontSize(6.5)
    doc.text(`referencia: $ ${cifra(d.netoUsd)}`, DER - 4, y + 12, { align: 'right' })
  }

  /*
    En presente y no en pasado. El recibo se imprime a menudo antes de que el
    dinero salga del banco, y un papel que afirma "pagado" cuando todavía no lo
    está es exactamente lo que no se quiere firmar.
  */
  const forma =
    d.formaPago === 'TRANSFERENCIA' && d.banco
      ? `Se paga por transferencia a ${d.banco}${d.numeroCuenta ? ` · ${d.numeroCuenta}` : ''}`
      : `Forma de pago: ${d.formaPago.toLowerCase()}`

  doc.setTextColor(GRIS).setFont('helvetica', 'normal').setFontSize(7)
  doc.text(ajustar(doc, forma, ANCHO_UTIL), IZQ, y + 18)

  return y + 22
}

function firmas(doc: Doc, d: DatosRecibo, y: number) {
  // 16 mm de separación en vez de 24: con 150 mm de ancho, dos columnas de 63
  // dejaban los nombres largos recortados en mitad del apellido.
  const SEPARA = 16
  const ancho = (DER - IZQ - SEPARA) / 2

  /*
    La declaración va encima de la firma del trabajador y no en el pie.
    Firmar debajo de una frase que dice qué se está aceptando es lo que
    convierte el papel en prueba; una nota al final se firma sin leerla.
  */
  doc.setTextColor(GRIS).setFont('helvetica', 'normal').setFontSize(6.5)
  doc.text('Recibí conforme la cantidad indicada y estoy de acuerdo con', IZQ, y - 8)
  doc.text('los conceptos detallados.', IZQ, y - 5)

  /*
    La fecha de recibido, en blanco y en el mismo renglón de la declaración.

    Va aquí y no bajo la firma porque ahí chocaría con el pie, y porque bajarla
    obligaría a alargar cada copia lo justo para que dejaran de caber dos por
    hoja. Es distinta de la del pie: esa dice cuándo se imprimió el papel, y
    entre imprimirlo y entregarlo pueden pasar días. En un reclamo lo que se
    discute es cuándo lo recibió el trabajador.
  */
  doc.setDrawColor(GRIS).setLineWidth(0.3)
  doc.line(DER - 26, y - 3.5, DER, y - 3.5)
  doc.text('Fecha de recibido:', DER - 28, y - 4, { align: 'right' })

  /*
    Las firmas guardadas van SOBRE la raya, no encima del hueco.

    Alto fijo y ancho por proporción, con tope al de la columna: la imagen ya
    viene recortada al trazo, y una rúbrica alargada invadiría la de al lado.
    El recibo lleva dos copias por hoja, así que 10 mm es lo que cabe sin
    empujar la segunda fuera de la página.
  */
  const estampar = (imagen: string | null | undefined, x: number) => {
    if (!imagen) return
    const ALTO = 10
    try {
      const props = doc.getImageProperties(imagen)
      const anchoFirma = Math.min(ancho - 4, (props.width / props.height) * ALTO)
      doc.addImage(imagen, 'PNG', x + (ancho - anchoFirma) / 2, y + 8 - ALTO - 0.5, anchoFirma, ALTO)
    } catch {
      // Una imagen que jsPDF no sabe leer no puede tumbar la nómina entera: el
      // recibo sale con la raya en blanco, que es firmable.
    }
  }

  estampar(d.firmaTrabajador, IZQ)
  estampar(d.firma.imagen, IZQ + ancho + SEPARA)

  doc.setDrawColor(TINTA).setLineWidth(0.4)
  doc.line(IZQ, y + 8, IZQ + ancho, y + 8)
  doc.line(IZQ + ancho + SEPARA, y + 8, DER, y + 8)

  const rotulo = (x: number, lineas: string[], negrita = 0) => {
    let fila = y + 12
    for (const [i, texto] of lineas.entries()) {
      doc.setFont('helvetica', i < negrita ? 'bold' : 'normal').setFontSize(i < negrita ? 8 : 6.5)
      doc.setTextColor(i < negrita ? TINTA : GRIS)
      doc.text(ajustar(doc, texto, ancho), x + ancho / 2, fila, { align: 'center' })
      fila += i < negrita ? 4 : 3.4
    }
  }

  rotulo(IZQ, [d.nombreCompleto, `C.I. ${d.cedula}`, 'Firma del trabajador'], 1)

  // Solo se imprime lo que Recursos Humanos llenó. Un renglón en blanco se
  // completa a mano; un nombre inventado por el sistema no se detecta.
  const empresa = d.firma.nombre
    ? [d.firma.nombre, d.firma.cargo, d.firma.cedula ? `C.I. ${d.firma.cedula}` : ''].filter(
        Boolean,
      )
    : [d.firma.cargo || 'Por la empresa']
  rotulo(IZQ + ancho + SEPARA, empresa, d.firma.nombre ? 1 : 0)
}

function pie(doc: Doc, d: DatosRecibo, y: number) {
  const hoy = new Date().toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

  doc.setTextColor(GRIS_SUAVE).setFont('helvetica', 'normal').setFontSize(6.5)
  doc.text(ajustar(doc, `Emitido el ${hoy} por ${d.emitidoPor}`, ANCHO_UTIL * 0.35), IZQ, y)
  doc.text(`RIF ${d.empresa.rif}`, DER, y, { align: 'right' })

  /*
    LA TASA CON LA QUE SE CALCULÓ, EN EL PIE Y SIN PROTAGONISMO.

    El recibo se paga en bolívares y esa es su cifra. Pero hasta ahora la tasa
    se usaba solo como divisor —cada renglón salía también en dólares— y no se
    escribía en ninguna parte. Un papel que enseña cifras en divisas sin decir a
    qué tasa las convirtió no se puede verificar: quien lo recibe no puede
    rehacer la cuenta, y quien lo archiva no sabe con qué se hizo.

    Va aquí, en gris pequeño y entre el emisor y el RIF, por eso mismo: es un
    dato de procedencia, como ellos, no una cifra del documento.

    SE NOMBRA EL DÍA, Y NO «EL PERÍODO».

    La primera versión decía «Tasa BCV del período», y era engañoso: hacía
    entender que 832,49 fue la tasa durante los quince días, y eso es falso —en
    quince días el bolívar se mueve—. Lo que de verdad guarda el período es
    UNA tasa, la de un solo día: `abrir_periodo` la congela con
    `private.tasas_del_dia('USD', p_hasta)`, o sea la del día de cierre.

    Así que el papel dice esa fecha. Una cifra fechada se puede comprobar
    contra el BCV; una cifra que se atribuye a una quincena entera, no.

    Y es la del período, no la de hoy: un recibo reimpreso dentro de tres meses
    tiene que seguir diciendo la suya, o deja de cuadrar con el original que ya
    se firmó.

    Se imprime aunque la conversión por renglón esté apagada: apagar el dólar
    oculta una comodidad, no la procedencia de lo calculado.
  */
  const tasa = Number(d.tasaUsd ?? 0)
  if (tasa > 0 && !d.soloUsd) {
    doc.text(
      `Tasa BCV del ${dia(d.hasta)} · 1 $ = Bs ${cifra(String(tasa))}`,
      IZQ + ANCHO_UTIL / 2,
      y,
      { align: 'center' },
    )
  }
}

/**
 * Una copia completa, empezando en `y0`. Devuelve dónde terminó.
 *
 * `pisoDelPie` es hasta dónde puede estirarse: la firma y el pie se bajan hasta
 * ahí en vez de quedarse pegados al neto. Sin él, la copia ocupa lo que ocupa.
 *
 * POR QUÉ HACE FALTA ESTIRAR
 *
 * Medido el 22/09/2026: una copia mide entre 139 y 173 mm según los conceptos
 * que lleve, y el alto útil de la hoja son 237. Como dos copias no caben nunca
 * —ver `hoja()`—, cada una va sola y sobraban casi cien milímetros al final.
 * El papel salía «cortado a la mitad», con media hoja en blanco debajo de la
 * firma, y parecía un fallo de impresión.
 *
 * Con la firma y el pie abajo, la hoja se lee entera y deliberada: los
 * conceptos arriba, la firma donde se firma. Es como está maquetado cualquier
 * documento que se firma a mano.
 */
function copia(
  doc: Doc,
  d: DatosRecibo,
  y0: number,
  rotulo: string,
  logo: string,
  pisoDelPie?: number,
): number {
  /*
    EL EJEMPLAR VA EN LA CABECERA, no suelto debajo de ella.

    Antes era un renglón pequeño metido dentro de la banda de color. Ahora es un
    dato más de los de la derecha, junto al período, y por eso se lee: quien
    archiva una carpeta de recibos necesita distinguir el ejemplar de la empresa
    del del trabajador sin leer el papel entero.
  */
  let y = tituloDocumento(
    doc,
    membrete(doc, logo, {
      empresa: d.empresa,
      /* El número va PRIMERO de los tres: es el dato por el que se busca este
         papel dentro de una carpeta. El período dice de cuándo es y el
         ejemplar de quién es, pero ninguno de los dos lo identifica. */
      datos: [
        ...(d.numero ? ([['RECIBO', d.numero]] as [string, string][]) : []),
        ['PERÍODO', d.periodo],
        ['EJEMPLAR', rotulo],
      ],
      desde: y0,
    }),
    'Recibo de pago',
  )

  y = trabajador(doc, d, y)
  y = salarios(doc, d, y)
  for (const tipo of ['ASIGNACION', 'DEDUCCION', 'APORTE', 'PROVISION'] as const) {
    y = bloque(doc, d, tipo, y)
  }
  y = neto(doc, d, y)

  /*
    La cola —declaración, firmas y pie— mide 38 mm y va junta: bajarla es
    moverle el ancla, no separar sus piezas. Nunca sube por encima de su sitio
    natural, así que un recibo largo se comporta exactamente como antes.
  */
  const COLA = 38
  const base = pisoDelPie === undefined ? y : Math.max(y, pisoDelPie - COLA)

  firmas(doc, d, base + 8)
  pie(doc, d, base + 34)

  return base + COLA
}

/**
 * Siempre dos copias: una se la lleva el trabajador, la otra se archiva firmada.
 *
 * Van en la misma hoja cuando caben, con línea de corte; si no, la segunda va
 * en su propia hoja. Lo que no puede pasar es que desaparezca: si el número de
 * copias dependiera del largo del recibo, unos trabajadores se quedarían sin su
 * papel y nadie lo notaría hasta el reclamo.
 *
 * Con el margen de 3 cm el reparto cambió de hecho. Antes cabían dos copias
 * cuando el recibo era corto; ahora el alto útil son 237 mm y una copia ronda
 * los 145, así que casi siempre son dos hojas. La regla no se toca —sigue
 * midiendo y decidiendo— pero el resultado habitual es otro, y se imprime el
 * doble de papel. Es el precio del margen, no un fallo.
 */
function hoja(doc: Doc, d: DatosRecibo, logo: string, alto: number) {
  // Lo que mide una copia, más el corte, más otra igual: ¿cabe antes del
  // margen de abajo? Se pregunta ANTES de dibujar, porque de la respuesta
  // depende dónde va la firma de la primera.
  const cabenDos = alto + 4 + 4 + alto <= ABAJO - ARRIBA

  if (cabenDos) {
    const fin = copia(doc, d, ARRIBA, 'Original — para la empresa', logo)
    const corte = fin + 4

    doc.setDrawColor(ROJO).setLineWidth(0.2).setLineDashPattern([1.5, 1.5], 0)
    doc.line(IZQ, corte, DER, corte)
    doc.setLineDashPattern([], 0)

    doc.setTextColor(ROJO).setFont('helvetica', 'normal').setFontSize(5.5)
    doc.text('corte aquí', IZQ, corte - 1.5)

    copia(doc, d, corte + 4, 'Copia — para el trabajador', logo)
    return
  }

  /*
    Una por hoja, y cada una ocupando la hoja entera.

    `ABAJO` como piso del pie es lo que quita la media hoja en blanco: sin él,
    la firma se quedaba justo debajo del neto y sobraban ~98 mm de papel vacío
    en cada una de las dos páginas.
  */
  copia(doc, d, ARRIBA, 'Original — para la empresa', logo, ABAJO)
  doc.addPage()
  copia(doc, d, ARRIBA, 'Copia — para el trabajador', logo, ABAJO)
}

/**
 * El PDF armado, sin guardarlo.
 *
 * Es el mismo `ArchivoArmado` que devuelven el carnet y la ficha: un blob y el
 * nombre con el que debe guardarse. Se conserva el nombre viejo porque media
 * docena de pantallas lo llaman así y renombrarlo no arreglaría nada.
 */
export type PdfArmado = ArchivoArmado

/**
 * Cuánto mide una copia, sin ensuciar el documento de verdad.
 *
 * Se dibuja entera en un jsPDF de usar y tirar y se mide lo que ocupó. Se
 * intentó deducirlo sumando alturas y no sale: el membrete y los rótulos
 * dependen de cuánto texto quepa, y eso solo lo sabe el motor de tipografía.
 *
 * Dibujar dos veces cuesta poco —un recibo son 7 kB— y evita la alternativa,
 * que era añadir y borrar páginas del documento bueno para medir en él.
 */
function altoDeUnaCopia(Constructor: typeof import('jspdf').jsPDF, d: DatosRecibo, logo: string) {
  const regla = new Constructor({ unit: 'mm', format: 'a4' })
  return copia(regla, d, ARRIBA, 'Original — para la empresa', logo) - ARRIBA
}

export async function armarRecibo(d: DatosRecibo): Promise<PdfArmado> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  const logo = await logoComoImagen()
  hoja(doc, d, logo, altoDeUnaCopia(jsPDF, d, logo))

  doc.setProperties({
    title: `Recibo ${d.periodo} — ${d.nombreCompleto}`,
    subject: 'Recibo de pago',
    author: d.empresa.razonSocial,
  })

  const apellido = d.nombreCompleto.split(' ').pop()?.toLowerCase() ?? ''
  return {
    blob: doc.output('blob'),
    // El número delante cuando lo hay: así la carpeta de descargas se ordena
    // sola en el mismo orden en que se archivan los papeles.
    nombre: d.numero
      ? `${d.numero}-${d.ficha}-${apellido}.pdf`
      : `recibo-${d.periodo}-${d.ficha}-${apellido}.pdf`,
  }
}

/** Todos los del período, uno por hoja, para repartir de una sentada. */
export async function armarRecibos(
  recibos: DatosRecibo[],
  periodo: string,
): Promise<PdfArmado> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  // Una sola carga para todo el lote: cincuenta recibos seguidos no pueden
  // convertir el PNG cincuenta veces.
  const logo = await logoComoImagen()

  // Se mide cada uno: dos recibos del mismo período pueden llevar distinto
  // número de conceptos, así que no sirve medir el primero y aplicarlo a todos.
  for (const [i, d] of recibos.entries()) {
    if (i > 0) doc.addPage()
    hoja(doc, d, logo, altoDeUnaCopia(jsPDF, d, logo))
  }

  doc.setProperties({
    title: `Recibos de pago — período ${periodo}`,
    subject: 'Recibos de pago',
    author: recibos[0]?.empresa.razonSocial ?? '',
  })

  return { blob: doc.output('blob'), nombre: `recibos-${periodo}.pdf` }
}
