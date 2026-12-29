import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, CheckCircle2, FileText, Image as ImageIcon, X } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Interruptor } from '@/components/ui/Interruptor'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { enCastellano } from '@/lib/castellano'
import { comoNumero, dinero, fecha } from '@/lib/formato'
import { fechaCaracas } from '@/lib/cuentasPagadasDeNotas'
import {
  editarNotaEntregaLote,
  leerTodasNotasConvenio,
  type NotaEntrega,
} from '@/lib/api/ventas'
import { useConveniosCierreConfig, useEmpresasGrupo } from '@/lib/api/empresa'
import type { EmpresaPapel } from '@/lib/ficha/papel'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import type { MaterialDespachado } from '@/lib/ficha/notasDeEntregaReportePdf'
import {
  MAX_IMAGENES_SOPORTE,
  agruparNotasConvenioPorCliente,
  agregarMarcaCierre,
  calcularEquivalenciaPorUnidad,
  calcularResumenFinancieroCierre,
  clasificarSoportePresupuesto,
  construirMarcaCierre,
  estaCerradaPorCompensacion,
  filtrarNotasParaCierre,
  resumirNotasParaCierre,
  validarSoportesPresupuesto,
} from '@/lib/cierreCompensacion'

const CLAVE_EMPRESA_GRUPO = 'lacantera:cierre-empresa-grupo'
const PREFIJO_BORRADOR = 'lacantera:cierre-borrador:'

interface EmpresaGrupoGuardada {
  nombre: string
  rif: string
  domicilio: string
}

interface BorradorCierreGuardado {
  referencia: string
  fechaPresupuesto: string
  obraServicio: string
  moneda: string
  subtotalTexto: string
  ivaPctTexto: string
  incluirIva: boolean
  precioRefTexto: string
  unidadRef: string
  hastaFechaNotas?: string
  excluidasIds?: number[]
  notaExcluidasTexto?: string
}

function leerEmpresaGrupoLocal(): EmpresaGrupoGuardada {
  try {
    const raw = localStorage.getItem(CLAVE_EMPRESA_GRUPO)
    if (!raw) return { nombre: '', rif: '', domicilio: '' }
    const d = JSON.parse(raw) as Partial<EmpresaGrupoGuardada>
    return {
      nombre: typeof d.nombre === 'string' ? d.nombre : '',
      rif: typeof d.rif === 'string' ? d.rif : '',
      domicilio: typeof d.domicilio === 'string' ? d.domicilio : '',
    }
  } catch {
    return { nombre: '', rif: '', domicilio: '' }
  }
}

function leerBorradorLocal(claveGrupo: string): BorradorCierreGuardado | null {
  try {
    const raw = localStorage.getItem(`${PREFIJO_BORRADOR}${claveGrupo}`)
    if (!raw) return null
    return JSON.parse(raw) as BorradorCierreGuardado
  } catch {
    return null
  }
}

const formatoTamanoArchivo = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

function MiniaturaSoporte({
  archivo,
  onQuitar,
}: {
  archivo: File
  onQuitar: () => void
}) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    const creada = URL.createObjectURL(archivo)
    setUrl(creada)
    return () => {
      URL.revokeObjectURL(creada)
    }
  }, [archivo])

  return (
    <div
      className="border-hairline bg-ink/4 relative overflow-hidden rounded-[6px] border"
      title={`${archivo.name} (${formatoTamanoArchivo(archivo.size)})`}
    >
      {url ? (
        <img src={url} alt={archivo.name} className="aspect-square w-full object-cover" />
      ) : (
        <div className="flex aspect-square w-full items-center justify-center">
          <ImageIcon className="text-ink/35 size-5" />
        </div>
      )}
      <button
        type="button"
        aria-label={`Quitar ${archivo.name}`}
        onClick={onQuitar}
        className="bg-ink/80 hover:bg-danger absolute top-1 right-1 rounded-full p-0.5 text-white transition-colors"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}

interface ResultadoLote {
  cerradas: number
  yaCerradas: number
  omitidasSinCliente: string[]
  fallidas: Array<{ numero: string; error: string }>
  pdf: ArchivoArmado
}

function esNotaDeConvenio(n: NotaEntrega): boolean {
  if (n.estado === 'ANULADA') return false
  return !n.facturable || (Boolean(n.nota_salida) && (n.total_usd == null || Number(n.total_usd) === 0))
}

function numeroDeTexto(valor: string): number {
  const canonico = comoNumero(valor)
  const n = Number(canonico)
  return Number.isFinite(n) ? n : 0
}

function textoConceptoSugerido(d: {
  empresaNombre: string
  empresaGrupo: string
  destinatario: string
  referencia: string
  cantidadNotas: number
  obraServicio: string
  equivalenciaTexto?: string
  excluidasResumen?: string
}): string {
  const grupo = d.empresaGrupo.trim() || 'la empresa del mismo grupo'
  const dest = d.destinatario.trim() || 'el destinatario / contratista'
  const ref = d.referencia.trim() ? ` (referencia ${d.referencia.trim()})` : ''
  const obra = d.obraServicio.trim() ? ` correspondiente a «${d.obraServicio.trim()}»` : ''
  const equiv = d.equivalenciaTexto ? ` (${d.equivalenciaTexto})` : ''
  const extraExcl = d.excluidasResumen ? ` ${d.excluidasResumen}` : ''
  return (
    `Por medio de la presente acta se deja constancia de que las ${d.cantidadNotas} notas de despacho ` +
    `emitidas como respaldo de salida / convenio por ${d.empresaNombre} a favor de ${dest} quedan ` +
    `administrativamente cerradas y saldadas mediante compensación triangular de cuentas, en virtud ` +
    `de la obra o servicio ejecutado por ${dest}${obra}${ref}${equiv} y de la obligación asumida por ${grupo} ` +
    `(mismo grupo empresarial). En consecuencia, el saldo pendiente entre las partes por este convenio queda en $ 0,00.${extraExcl}`
  )
}

export function ModalCierreCompensacion({
  abierto,
  onCerrar,
  notas,
  empresa,
  emitidoPor,
  monedas,
  cargarMateriales,
  esAdmin,
  onListoPdf,
}: {
  abierto: boolean
  onCerrar: () => void
  notas: NotaEntrega[]
  empresa: EmpresaPapel
  emitidoPor: string
  monedas: Array<{ valor: string; etiqueta: string }>
  cargarMateriales: (notasElegidas: NotaEntrega[]) => Promise<MaterialDespachado[]>
  esAdmin: boolean
  onListoPdf: (archivo: ArchivoArmado, aviso: string | null) => void
}) {
  const qc = useQueryClient()
  const hoyCaracas = fechaCaracas(new Date().toISOString()) ?? new Date().toISOString().slice(0, 10)

  const hayConvenioPantalla = useMemo(() => notas.some(esNotaDeConvenio), [notas])
  const [soloConvenio, setSoloConvenio] = useState(true)

  // Carga completa desde la base sin el tope de 200 filas de la pantalla principal
  const todasConvenioQ = useQuery({
    queryKey: ['ventas', 'notas-convenio-todas'],
    queryFn: leerTodasNotasConvenio,
    enabled: abierto,
    staleTime: 60_000,
  })

  const gruposConvenio = useMemo(
    () => agruparNotasConvenioPorCliente(todasConvenioQ.data ?? []),
    [todasConvenioQ.data],
  )

  const [grupoElegido, setGrupoElegido] = useState<string>('')
  const [grupoInicializado, setGrupoInicializado] = useState(false)

  // Selecciona automáticamente el cliente si viene filtrado en pantalla; si no, el de más notas
  useEffect(() => {
    if (grupoInicializado || gruposConvenio.length === 0) return
    const conveniosPantalla = notas.filter(esNotaDeConvenio)
    const idsUnicos = new Set(conveniosPantalla.map((n) => n.cliente_id).filter((x) => x != null))
    if (idsUnicos.size === 1) {
      const unicoId = [...idsUnicos][0]
      const match = gruposConvenio.find((g) => g.clienteId === unicoId)
      if (match) {
        setGrupoElegido(match.clave)
        setGrupoInicializado(true)
        return
      }
    }
    const primeroConCliente = gruposConvenio.find((g) => g.clienteId !== null) ?? gruposConvenio[0]
    if (primeroConCliente) {
      setGrupoElegido(primeroConCliente.clave)
      setGrupoInicializado(true)
    }
  }, [gruposConvenio, grupoInicializado, notas])

  const [hastaFechaNotas, setHastaFechaNotas] = useState('')
  const [excluidasIds, setExcluidasIds] = useState<number[]>([])
  const [notaExcluidasTexto, setNotaExcluidasTexto] = useState('')
  const [mostrarListaNotas, setMostrarListaNotas] = useState(false)
  const [buscaNotaLista, setBuscaNotaLista] = useState('')

  const notasBase = useMemo(() => {
    if (grupoElegido && grupoElegido !== 'PANTALLA') {
      const g = gruposConvenio.find((x) => x.clave === grupoElegido)
      if (g) return g.notas
    }
    const vigentes = notas.filter((n) => n.estado !== 'ANULADA')
    return soloConvenio && hayConvenioPantalla ? vigentes.filter(esNotaDeConvenio) : vigentes
  }, [grupoElegido, gruposConvenio, notas, soloConvenio, hayConvenioPantalla])

  const excluidasSet = useMemo(() => new Set(excluidasIds), [excluidasIds])

  const { incluidas: notasElegidas, excluidas: notasExcluidas } = useMemo(
    () =>
      filtrarNotasParaCierre(notasBase, {
        excluidasIds: excluidasSet,
        hastaFecha: hastaFechaNotas,
      }),
    [notasBase, excluidasSet, hastaFechaNotas],
  )

  const notasBaseOrdenadas = useMemo(
    () =>
      [...notasBase].sort(
        (a, b) =>
          b.fecha.localeCompare(a.fecha) ||
          b.numero.localeCompare(a.numero, 'es', { numeric: true }),
      ),
    [notasBase],
  )

  const notasListaFiltradas = useMemo(() => {
    const q = buscaNotaLista.trim().toLowerCase()
    if (!q) return notasBaseOrdenadas
    return notasBaseOrdenadas.filter((n) =>
      `${n.numero} ${n.nota_salida ?? ''} ${n.fecha}`.toLowerCase().includes(q),
    )
  }, [notasBaseOrdenadas, buscaNotaLista])

  const empresasGrupoQ = useEmpresasGrupo(abierto)
  const empresasGrupoLista = useMemo(() => empresasGrupoQ.data ?? [], [empresasGrupoQ.data])
  const conveniosConfigQ = useConveniosCierreConfig(abierto)
  const conveniosConfigLista = useMemo(() => conveniosConfigQ.data ?? [], [conveniosConfigQ.data])
  const [configAplicadaClave, setConfigAplicadaClave] = useState('')
  const [configDeBase, setConfigDeBase] = useState(false)
  const [empresaGrupoElegida, setEmpresaGrupoElegida] = useState<string>('')
  const [empresaGrupoEditadaManual, setEmpresaGrupoEditadaManual] = useState(false)
  const [empresaGrupoDeBase, setEmpresaGrupoDeBase] = useState(false)

  const empresaGuardada = useMemo(() => leerEmpresaGrupoLocal(), [])
  const primeraNota = notasElegidas[0]
  const [destinatario, setDestinatario] = useState(primeraNota?.cliente ?? '')
  const [destinatarioRif, setDestinatarioRif] = useState(primeraNota?.cliente_rif ?? '')
  const [empresaGrupo, setEmpresaGrupo] = useState(empresaGuardada.nombre)
  const [empresaGrupoRif, setEmpresaGrupoRif] = useState(empresaGuardada.rif)
  const [empresaGrupoDomicilio, setEmpresaGrupoDomicilio] = useState(empresaGuardada.domicilio)
  const [referencia, setReferencia] = useState('')
  const [fechaPresupuesto, setFechaPresupuesto] = useState('')
  const [obraServicio, setObraServicio] = useState('')
  const [moneda, setMoneda] = useState('USD')
  const [subtotalTexto, setSubtotalTexto] = useState('')
  const [ivaPctTexto, setIvaPctTexto] = useState('16')
  const [incluirIva, setIncluirIva] = useState(true)
  const [precioRefTexto, setPrecioRefTexto] = useState('')
  const [unidadRef, setUnidadRef] = useState('M3')
  const [fechaCierre, setFechaCierre] = useState(hoyCaracas)
  const [conceptoEditadoManual, setConceptoEditadoManual] = useState(false)
  const [concepto, setConcepto] = useState('')

  // Precarga automática de la empresa del grupo desde Supabase si aún no se editó en esta sesión
  useEffect(() => {
    if (empresaGrupoEditadaManual || empresasGrupoLista.length === 0) return
    const elegida =
      (empresaGrupoElegida
        ? empresasGrupoLista.find((x) => String(x.id) === empresaGrupoElegida)
        : null) ??
      empresasGrupoLista.find((x) => x.predeterminada) ??
      empresasGrupoLista[0]
    if (!elegida) return
    if (!empresaGrupoElegida) setEmpresaGrupoElegida(String(elegida.id))
    setEmpresaGrupo(elegida.razon_social)
    setEmpresaGrupoRif(elegida.rif)
    setEmpresaGrupoDomicilio(elegida.domicilio_fiscal ?? '')
    setEmpresaGrupoDeBase(true)
  }, [empresasGrupoLista, empresaGrupoElegida, empresaGrupoEditadaManual])

  // Al cambiar de destinatario, rellena nombre, RIF y precarga desde base de datos (o borrador local)
  useEffect(() => {
    if (!grupoElegido || grupoElegido === 'PANTALLA') return
    const g = gruposConvenio.find((x) => x.clave === grupoElegido)
    if (!g) return
    setDestinatario(g.clienteId !== null ? g.nombre : '')
    setDestinatarioRif(g.rif ?? '')

    const configBase =
      g.clienteId !== null
        ? conveniosConfigLista.find((c) => c.cliente_id === g.clienteId) ?? null
        : null
    const firmaAplicacion = `${grupoElegido}:${configBase?.id ?? 'local'}`
    if (configAplicadaClave === firmaAplicacion) return

    if (configBase) {
      setReferencia(configBase.referencia ?? '')
      setFechaPresupuesto(configBase.fecha_presupuesto ?? '')
      setObraServicio(configBase.obra_servicio ?? '')
      setMoneda(configBase.moneda || 'USD')
      setSubtotalTexto(
        configBase.subtotal != null ? String(configBase.subtotal).replace('.', ',') : '',
      )
      setIvaPctTexto(
        configBase.iva_pct != null ? String(configBase.iva_pct).replace('.', ',') : '16',
      )
      setIncluirIva(configBase.incluir_iva ?? true)
      setPrecioRefTexto(
        configBase.precio_ref_unidad != null
          ? String(configBase.precio_ref_unidad).replace('.', ',')
          : '',
      )
      setUnidadRef(configBase.unidad_ref || 'M3')
      setHastaFechaNotas(configBase.hasta_fecha_notas ?? '')
      const numsExcl = new Set(
        (configBase.excluidas_numeros ?? [])
          .map((x) => x.trim().toUpperCase())
          .filter(Boolean),
      )
      setExcluidasIds(
        numsExcl.size > 0
          ? g.notas
              .filter((n) => numsExcl.has(n.numero.trim().toUpperCase()))
              .map((n) => n.id)
          : [],
      )
      setNotaExcluidasTexto(configBase.nota_excluidas_texto ?? '')
      setConfigDeBase(true)
      setConfigAplicadaClave(firmaAplicacion)
      setConfirmandoCierre(false)
      return
    }

    setConfigDeBase(false)
    const borrador = leerBorradorLocal(grupoElegido)
    if (borrador) {
      setReferencia(borrador.referencia ?? '')
      setFechaPresupuesto(borrador.fechaPresupuesto ?? '')
      setObraServicio(borrador.obraServicio ?? '')
      setMoneda(borrador.moneda || 'USD')
      setSubtotalTexto(borrador.subtotalTexto ?? '')
      setIvaPctTexto(borrador.ivaPctTexto || '16')
      setIncluirIva(borrador.incluirIva ?? true)
      setPrecioRefTexto(borrador.precioRefTexto ?? '')
      setUnidadRef(borrador.unidadRef || 'M3')
      setHastaFechaNotas(borrador.hastaFechaNotas ?? '')
      setExcluidasIds(Array.isArray(borrador.excluidasIds) ? borrador.excluidasIds : [])
      setNotaExcluidasTexto(borrador.notaExcluidasTexto ?? '')
    } else {
      setHastaFechaNotas('')
      setExcluidasIds([])
      setNotaExcluidasTexto('')
    }
    setConfigAplicadaClave(firmaAplicacion)
    setConfirmandoCierre(false)
  }, [grupoElegido, gruposConvenio, conveniosConfigLista, configAplicadaClave])

  // Recordar automáticamente los datos de la empresa del grupo en este navegador
  useEffect(() => {
    if (!empresaGrupo.trim() && !empresaGrupoRif.trim() && !empresaGrupoDomicilio.trim()) return
    try {
      localStorage.setItem(
        CLAVE_EMPRESA_GRUPO,
        JSON.stringify({
          nombre: empresaGrupo,
          rif: empresaGrupoRif,
          domicilio: empresaGrupoDomicilio,
        }),
      )
    } catch {
      // Sin almacenamiento disponible; no bloquea el cierre.
    }
  }, [empresaGrupo, empresaGrupoRif, empresaGrupoDomicilio])

  // Auto-guardar borrador por destinatario para reimprimir sin reescribir
  useEffect(() => {
    if (!grupoElegido || grupoElegido === 'PANTALLA') return
    try {
      const borrador: BorradorCierreGuardado = {
        referencia,
        fechaPresupuesto,
        obraServicio,
        moneda,
        subtotalTexto,
        ivaPctTexto,
        incluirIva,
        precioRefTexto,
        unidadRef,
        hastaFechaNotas,
        excluidasIds,
        notaExcluidasTexto,
      }
      localStorage.setItem(`${PREFIJO_BORRADOR}${grupoElegido}`, JSON.stringify(borrador))
    } catch {
      // Ignora cuotas de almacenamiento.
    }
  }, [
    grupoElegido,
    referencia,
    fechaPresupuesto,
    obraServicio,
    moneda,
    subtotalTexto,
    ivaPctTexto,
    incluirIva,
    precioRefTexto,
    unidadRef,
    hastaFechaNotas,
    excluidasIds,
    notaExcluidasTexto,
  ])

  const hayConvenio = hayConvenioPantalla || gruposConvenio.length > 0

  const [soportes, setSoportes] = useState<File[]>([])
  const [errorSoporte, setErrorSoporte] = useState<string | null>(null)
  const inputPdfRef = useRef<HTMLInputElement>(null)
  const inputGaleriaRef = useRef<HTMLInputElement>(null)
  const inputCamaraRef = useRef<HTMLInputElement>(null)

  const tipoSoporte = useMemo(
    () =>
      soportes.length > 0
        ? clasificarSoportePresupuesto({ nombre: soportes[0].name, tipo: soportes[0].type })
        : null,
    [soportes],
  )

  const agregarSoportes = (lista: FileList | null) => {
    if (!lista || lista.length === 0) return
    const actuales = soportes.map((archivo) => ({
      archivo,
      nombre: archivo.name,
      tipo: archivo.type,
      tamano: archivo.size,
    }))
    const nuevos = Array.from(lista).map((archivo) => ({
      archivo,
      nombre: archivo.name,
      tipo: archivo.type,
      tamano: archivo.size,
    }))
    const res = validarSoportesPresupuesto(actuales, nuevos)
    setSoportes(res.aceptados.map((x) => x.archivo))
    setErrorSoporte(res.error)
  }

  const quitarSoporte = (indice: number) => {
    setSoportes((prev) => prev.filter((_, i) => i !== indice))
    setErrorSoporte(null)
  }

  const [conLogo, setConLogo] = useState(true)
  const [conMateriales, setConMateriales] = useState(true)
  const [conPresupuesto, setConPresupuesto] = useState(true)
  const [conFirmas, setConFirmas] = useState(true)
  const [conAnexo, setConAnexo] = useState(true)

  const [confirmandoCierre, setConfirmandoCierre] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [progreso, setProgreso] = useState<{ hecho: number; total: number } | null>(null)
  const [falla, setFalla] = useState<string | null>(null)
  const [resultadoLote, setResultadoLote] = useState<ResultadoLote | null>(null)

  const resumen = useMemo(() => resumirNotasParaCierre(notasElegidas), [notasElegidas])

  const resumenFin = useMemo(
    () =>
      calcularResumenFinancieroCierre({
        subtotal: numeroDeTexto(subtotalTexto),
        ivaPct: numeroDeTexto(ivaPctTexto),
        incluirIva,
      }),
    [subtotalTexto, ivaPctTexto, incluirIva],
  )

  const precioRefNumerico = numeroDeTexto(precioRefTexto)
  const equivalencia = useMemo(
    () =>
      calcularEquivalenciaPorUnidad({
        montoReferencia: resumenFin.subtotal,
        precioUnitario: precioRefNumerico,
        volumenDespachado: 0,
      }),
    [resumenFin.subtotal, precioRefNumerico],
  )

  const equivalenciaTextoAuto = equivalencia
    ? `equivalente referencial ${dinero(moneda, equivalencia.montoReferencia)} ÷ ${dinero(moneda, equivalencia.precioUnitario)}/${(unidadRef || 'M3').toUpperCase()} = ${equivalencia.volumenEquivalente.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${(unidadRef || 'M3').toUpperCase()}`
    : ''

  const textoTratamientoExcluidas =
    notaExcluidasTexto.trim() ||
    `Imputadas al prepago del destinatario hacia ${empresa.razonSocial} (no entran en el convenio).`

  const excluidasResumenAuto = useMemo(() => {
    if (notasExcluidas.length === 0) return ''
    const nums = [...notasExcluidas]
      .sort((a, b) => a.numero.localeCompare(b.numero, 'es', { numeric: true }))
      .map((n) => n.numero)
      .slice(0, 8)
      .join(', ')
    const mas = notasExcluidas.length > 8 ? ` y ${notasExcluidas.length - 8} más` : ''
    return `Las ${notasExcluidas.length} nota${notasExcluidas.length === 1 ? '' : 's'} excluida${notasExcluidas.length === 1 ? '' : 's'} (${nums}${mas}) no entra${notasExcluidas.length === 1 ? '' : 'n'} en este convenio: ${textoTratamientoExcluidas}`
  }, [notasExcluidas, textoTratamientoExcluidas])

  // Redacción automática en vivo mientras el usuario no la edite manualmente
  useEffect(() => {
    if (conceptoEditadoManual) return
    setConcepto(
      textoConceptoSugerido({
        empresaNombre: empresa.razonSocial,
        empresaGrupo,
        destinatario,
        referencia,
        cantidadNotas: notasElegidas.length,
        obraServicio,
        equivalenciaTexto: equivalenciaTextoAuto,
        excluidasResumen: excluidasResumenAuto,
      }),
    )
  }, [
    conceptoEditadoManual,
    empresa.razonSocial,
    empresaGrupo,
    destinatario,
    referencia,
    notasElegidas.length,
    obraServicio,
    equivalenciaTextoAuto,
    excluidasResumenAuto,
  ])

  const notasAbiertas = useMemo(
    () => notasElegidas.filter((n) => !estaCerradaPorCompensacion(n) && n.cliente_id != null),
    [notasElegidas],
  )

  const opcionesMoneda = useMemo(() => {
    if (monedas.length > 0) return monedas
    return [
      { valor: 'USD', etiqueta: 'Dólares (USD)' },
      { valor: 'VES', etiqueta: 'Bolívares (VES)' },
    ]
  }, [monedas])

  const construirPdf = async (notasParaPdf: NotaEntrega[]): Promise<ArchivoArmado> => {
    const materiales = conMateriales ? await cargarMateriales(notasParaPdf) : []
    const { armarActaCierreCompensacion } = await import('@/lib/ficha/cierreCompensacionPdf')
    return armarActaCierreCompensacion({
      empresa,
      emitidoPor,
      momento: new Date(),
      notas: notasParaPdf,
      notasExcluidas,
      notaExcluidasTexto: textoTratamientoExcluidas,
      materiales,
      destinatario: destinatario.trim() || 'Por indicar',
      destinatarioRif: destinatarioRif.trim(),
      empresaGrupo: empresaGrupo.trim() || 'Por indicar',
      empresaGrupoRif: empresaGrupoRif.trim(),
      empresaGrupoDomicilio: empresaGrupoDomicilio.trim(),
      referencia: referencia.trim(),
      fechaPresupuesto: fechaPresupuesto || undefined,
      obraServicio: obraServicio.trim(),
      moneda,
      subtotal: resumenFin.subtotal,
      ivaPct: resumenFin.ivaPct,
      incluirIva,
      precioReferenciaUnidad: precioRefNumerico > 0 ? precioRefNumerico : undefined,
      unidadReferencia: unidadRef.trim() || 'M3',
      soportePresupuesto: soportes,
      fechaCierre,
      concepto: concepto.trim(),
      conLogo,
      conMateriales,
      conPresupuesto,
      conFirmas,
      conAnexo,
    })
  }

  const soloGenerarPdf = async () => {
    setFalla(null)
    setProcesando(true)
    try {
      const pdf = await construirPdf(notasElegidas)
      onListoPdf(pdf, null)
    } catch (e) {
      setFalla(enCastellano(e))
    } finally {
      setProcesando(false)
    }
  }

  const cerrarNotasYGenerarPdf = async () => {
    setFalla(null)
    setConfirmandoCierre(false)
    setProcesando(true)
    setResultadoLote(null)

    const marca = construirMarcaCierre({
      referencia: referencia.trim(),
      fechaCierre,
      empresaGrupo: empresaGrupo.trim(),
      saldoTexto: dinero(moneda, 0).replace(/\s+/g, ''),
    })
    const motivo = `Cierre contable por compensación${referencia.trim() ? ` (${referencia.trim()})` : ` (${fechaCierre})`}`

    const omitidasSinCliente: string[] = []
    const fallidas: Array<{ numero: string; error: string }> = []
    let cerradas = 0
    let yaCerradas = 0
    const notasActualizadas: NotaEntrega[] = []

    const aCerrar = notasElegidas.filter((n) => !estaCerradaPorCompensacion(n) && n.cliente_id != null)
    let hechas = 0
    setProgreso({ hecho: 0, total: aCerrar.length })

    try {
      for (const n of notasElegidas) {
        if (estaCerradaPorCompensacion(n)) {
          yaCerradas += 1
          notasActualizadas.push(n)
          continue
        }
        if (n.cliente_id == null) {
          omitidasSinCliente.push(n.numero)
          notasActualizadas.push(n)
          continue
        }

        const nuevaObs = agregarMarcaCierre(n.observacion, marca)
        try {
          await editarNotaEntregaLote({
            id: n.id,
            motivo,
            cliente_id: n.cliente_id,
            almacen_id: n.almacen_id,
            fecha: n.fecha.slice(0, 10),
            moneda: n.moneda,
            vehiculo: n.vehiculo,
            chofer: n.chofer,
            cedula_chofer: n.cedula_chofer,
            peso_bruto: n.peso_bruto ? Number(n.peso_bruto) : null,
            peso_tara: n.peso_tara ? Number(n.peso_tara) : null,
            ticket_romana: n.ticket_romana,
            flete: Number(n.flete) || 0,
            descuento: Number(n.descuento) || 0,
            observacion: nuevaObs,
          })
          cerradas += 1
          notasActualizadas.push({ ...n, observacion: nuevaObs })
        } catch (e) {
          fallidas.push({ numero: n.numero, error: enCastellano(e) })
          notasActualizadas.push(n)
        } finally {
          hechas += 1
          setProgreso({ hecho: hechas, total: aCerrar.length })
        }
      }

      if (cerradas > 0) {
        await qc.invalidateQueries({ queryKey: ['ventas'] })
      }

      const pdf = await construirPdf(notasActualizadas)

      if (omitidasSinCliente.length > 0 || fallidas.length > 0) {
        setResultadoLote({
          cerradas,
          yaCerradas,
          omitidasSinCliente,
          fallidas,
          pdf,
        })
      } else {
        const aviso =
          cerradas > 0
            ? `Se cerraron por compensación ${cerradas} nota${cerradas === 1 ? '' : 's'}${yaCerradas > 0 ? ` (${yaCerradas} ya estaban cerradas)` : ''}.`
            : `Las ${yaCerradas} notas ya estaban marcadas como cerradas por compensación.`
        onListoPdf(pdf, aviso)
      }
    } catch (e) {
      setFalla(enCastellano(e))
    } finally {
      setProcesando(false)
      setProgreso(null)
    }
  }

  return (
    <Modal
      abierto={abierto}
      ancho="lg"
      onCerrar={() => {
        if (!procesando) onCerrar()
      }}
      titulo="Cierre contable por compensación"
      descripcion="Genera el acta PDF de cierre y, si eres administrador, sella las notas como cerradas y compensadas sin inventar precios ni alterar inventario."
      acciones={
        resultadoLote ? (
          <>
            <Button variant="ghost" onClick={onCerrar}>
              Cerrar ventana
            </Button>
            <Button
              icon={<FileText />}
              onClick={() => onListoPdf(resultadoLote.pdf, null)}
            >
              Ver PDF generado
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" disabled={procesando} onClick={onCerrar}>
              Cancelar
            </Button>
            <Button
              variant="outline"
              icon={<FileText />}
              disabled={procesando || notasElegidas.length === 0 || !fechaCierre}
              onClick={() => void soloGenerarPdf()}
            >
              {procesando && !progreso ? 'Generando…' : 'Solo generar PDF'}
            </Button>
            {esAdmin && !confirmandoCierre ? (
              <Button
                icon={<CheckCircle2 />}
                disabled={procesando || notasElegidas.length === 0 || notasAbiertas.length === 0 || !fechaCierre}
                onClick={() => setConfirmandoCierre(true)}
              >
                {notasAbiertas.length === 0
                  ? 'Ya están cerradas'
                  : `Cerrar ${notasAbiertas.length} nota${notasAbiertas.length === 1 ? '' : 's'} y generar PDF`}
              </Button>
            ) : null}
          </>
        )
      }
    >
      {resultadoLote ? (
        <div className="space-y-4">
          <div className="border-warning/40 bg-warning-soft rounded-[8px] border p-4 text-sm">
            <p className="text-ink font-semibold">El cierre terminó con observaciones</p>
            <ul className="text-ink/80 mt-2 list-disc space-y-1 pl-5">
              <li>Cerradas ahora: {resultadoLote.cerradas}</li>
              {resultadoLote.yaCerradas > 0 ? (
                <li>Ya estaban cerradas previamente: {resultadoLote.yaCerradas}</li>
              ) : null}
              {resultadoLote.omitidasSinCliente.length > 0 ? (
                <li>
                  Omitidas por no tener cliente asignado ({resultadoLote.omitidasSinCliente.length}):{' '}
                  {resultadoLote.omitidasSinCliente.slice(0, 10).join(', ')}
                  {resultadoLote.omitidasSinCliente.length > 10 ? '…' : ''}
                </li>
              ) : null}
              {resultadoLote.fallidas.length > 0 ? (
                <li>
                  No se pudieron cerrar ({resultadoLote.fallidas.length}):{' '}
                  {resultadoLote.fallidas
                    .slice(0, 5)
                    .map((f) => `${f.numero} (${f.error})`)
                    .join('; ')}
                  {resultadoLote.fallidas.length > 5 ? '…' : ''}
                </li>
              ) : null}
            </ul>
            <p className="text-ink/70 mt-3 text-xs">
              El acta PDF ya está lista para revisar; puedes reintentar luego las notas omitidas o con error.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Selector automático de destinatario sin tope de 200 */}
          <div className="border-hairline bg-ink/2 space-y-3 rounded-[8px] border p-3.5 text-sm">
            {gruposConvenio.length > 0 ? (
              <Select
                label="Destinatario / Convenio"
                value={grupoElegido}
                onChange={(e) => setGrupoElegido(e.target.value)}
                opciones={[
                  ...gruposConvenio.map((g) => ({
                    valor: g.clave,
                    etiqueta: `${g.nombre} (${g.notas.length} nota${g.notas.length === 1 ? '' : 's'})`,
                  })),
                  { valor: 'PANTALLA', etiqueta: `Solo las notas filtradas en pantalla (${notas.length})` },
                ]}
              />
            ) : todasConvenioQ.isPending ? (
              <p className="text-ink/60 text-xs">Cargando historial completo de notas de convenio…</p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-ink/85 font-medium">
                  {notasElegidas.length} nota{notasElegidas.length === 1 ? '' : 's'} vigente
                  {notasElegidas.length === 1 ? '' : 's'} en el alcance
                  {resumen.primeraNota && resumen.ultimaNota
                    ? ` (${resumen.primeraNota} a ${resumen.ultimaNota})`
                    : ''}
                  {notasExcluidas.length > 0
                    ? ` · ${notasExcluidas.length} excluida${notasExcluidas.length === 1 ? '' : 's'}`
                    : ''}
                </p>
                <p className="text-ink/60 text-xs">
                  {resumen.cerradas} cerrada{resumen.cerradas === 1 ? '' : 's'} · {notasAbiertas.length} por cerrar
                  {resumen.sinCliente > 0 ? ` · ${resumen.sinCliente} sin cliente` : ''}
                </p>
                {configDeBase ? (
                  <p className="text-ink/50 mt-0.5 text-xs">
                    Datos y corte del convenio cargados automáticamente desde la base de datos.
                  </p>
                ) : conveniosConfigQ.error ? (
                  <p className="text-warning mt-0.5 text-xs">
                    No se pudo leer la configuración guardada del convenio: {enCastellano(conveniosConfigQ.error)}.
                  </p>
                ) : null}
              </div>
              {notasBase.length > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMostrarListaNotas((v) => !v)}
                >
                  {mostrarListaNotas ? 'Ocultar lista' : 'Ajustar notas'}
                </Button>
              ) : null}
            </div>

            {mostrarListaNotas ? (
              <div className="border-hairline bg-surface space-y-2.5 rounded-[8px] border p-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Input
                    label="Hasta fecha (opcional)"
                    type="date"
                    value={hastaFechaNotas}
                    onChange={(e) => {
                      setHastaFechaNotas(e.target.value)
                      setConfirmandoCierre(false)
                    }}
                  />
                  <Input
                    label="Buscar nota o NS"
                    value={buscaNotaLista}
                    onChange={(e) => setBuscaNotaLista(e.target.value)}
                    placeholder="Ej. NE-2026-0525"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-ink/55">
                    Desmarca las notas que no entran en este convenio (ej. las imputadas a prepago; las más recientes salen primero).
                  </span>
                  {notasExcluidas.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setHastaFechaNotas('')
                        setExcluidasIds([])
                        setConfirmandoCierre(false)
                      }}
                    >
                      Incluir todas ({notasBase.length})
                    </Button>
                  ) : null}
                </div>
                <div className="border-hairline max-h-56 overflow-y-auto rounded-[6px] border">
                  {notasListaFiltradas.length === 0 ? (
                    <p className="text-ink/45 py-4 text-center text-xs">
                      Ninguna nota coincide con la búsqueda.
                    </p>
                  ) : (
                    <table className="w-full text-xs">
                      <tbody>
                        {notasListaFiltradas.map((n) => {
                          const fueraPorFecha =
                            Boolean(hastaFechaNotas) && n.fecha.slice(0, 10) > hastaFechaNotas
                          const marcada = !excluidasSet.has(n.id) && !fueraPorFecha
                          return (
                            <tr
                              key={n.id}
                              className="border-hairline hover:bg-ink/2 border-b last:border-0"
                            >
                              <td className="w-9 py-1.5 pl-2.5">
                                <input
                                  type="checkbox"
                                  checked={marcada}
                                  disabled={fueraPorFecha}
                                  onChange={() => {
                                    setExcluidasIds((prev) =>
                                      prev.includes(n.id)
                                        ? prev.filter((x) => x !== n.id)
                                        : [...prev, n.id],
                                    )
                                    setConfirmandoCierre(false)
                                  }}
                                  aria-label={`Incluir ${n.numero}`}
                                  className="accent-royal-600 size-4 cursor-pointer disabled:cursor-not-allowed"
                                />
                              </td>
                              <td className="py-1.5 font-medium">{n.numero}</td>
                              <td className="text-ink/60 py-1.5">{n.nota_salida ?? '—'}</td>
                              <td className="text-ink/60 py-1.5 whitespace-nowrap">
                                {fecha(n.fecha)}
                              </td>
                              <td className="py-1.5 pr-2.5 text-right whitespace-nowrap">
                                {fueraPorFecha ? (
                                  <span className="text-warning font-medium">Después del corte</span>
                                ) : excluidasSet.has(n.id) ? (
                                  <span className="text-warning font-medium">Excluida</span>
                                ) : estaCerradaPorCompensacion(n) ? (
                                  <span className="text-success font-medium">Cerrada</span>
                                ) : (
                                  <span className="text-ink/45">Incluida</span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
                {notasExcluidas.length > 0 ? (
                  <Input
                    label={`Tratamiento de las ${notasExcluidas.length} nota${notasExcluidas.length === 1 ? '' : 's'} excluida${notasExcluidas.length === 1 ? '' : 's'} (sale aparte en el PDF)`}
                    sinNormalizar
                    value={notaExcluidasTexto}
                    onChange={(e) => setNotaExcluidasTexto(e.target.value)}
                    placeholder={`Ej. Entran en el prepago del destinatario hacia ${empresa.razonSocial}.`}
                  />
                ) : null}
              </div>
            ) : null}
            {hayConvenio && grupoElegido === 'PANTALLA' ? (
              <Interruptor
                encendido={soloConvenio}
                onCambio={(v) => {
                  setSoloConvenio(v)
                  setConfirmandoCierre(false)
                }}
                etiqueta="Solo notas de convenio / respaldo (no facturables)"
                detalle="Deja fuera notas comerciales facturables para no mezclarlas con el cierre del convenio."
              />
            ) : null}
            {!esAdmin ? (
              <p className="text-warning text-xs font-medium">
                Tu usuario puede generar el acta PDF, pero solo un administrador (ADMIN) puede marcar las notas como cerradas en la base.
              </p>
            ) : null}
          </div>

          {/* Partes y datos del cierre */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            {empresasGrupoLista.length > 1 ? (
              <div className="sm:col-span-2">
                <Select
                  label="Empresa del grupo guardada"
                  value={empresaGrupoElegida}
                  onChange={(e) => {
                    const id = e.target.value
                    setEmpresaGrupoElegida(id)
                    setEmpresaGrupoEditadaManual(false)
                    const elegida = empresasGrupoLista.find((x) => String(x.id) === id)
                    if (elegida) {
                      setEmpresaGrupo(elegida.razon_social)
                      setEmpresaGrupoRif(elegida.rif)
                      setEmpresaGrupoDomicilio(elegida.domicilio_fiscal ?? '')
                      setEmpresaGrupoDeBase(true)
                    }
                  }}
                  opciones={empresasGrupoLista.map((x) => ({
                    valor: String(x.id),
                    etiqueta: `${x.razon_social} (${x.rif})`,
                  }))}
                />
              </div>
            ) : null}
            <Input
              label="Contratista / Destinatario"
              value={destinatario}
              onChange={(e) => setDestinatario(e.target.value)}
              placeholder="Ej. Nombre de la empresa o destinatario"
            />
            <Input
              label="RIF del destinatario"
              value={destinatarioRif}
              onChange={(e) => setDestinatarioRif(e.target.value)}
              placeholder="Ej. J-00000000-0"
            />
            <Input
              label="Empresa del grupo (mismo dueño)"
              value={empresaGrupo}
              onChange={(e) => {
                setEmpresaGrupoEditadaManual(true)
                setEmpresaGrupoDeBase(false)
                setEmpresaGrupo(e.target.value)
              }}
              placeholder="Empresa que compensa la deuda"
            />
            <Input
              label="RIF empresa del grupo"
              value={empresaGrupoRif}
              onChange={(e) => {
                setEmpresaGrupoEditadaManual(true)
                setEmpresaGrupoDeBase(false)
                setEmpresaGrupoRif(e.target.value)
              }}
              placeholder="Ej. J-00000000-0"
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Domicilio fiscal empresa del grupo (opcional)"
                sinNormalizar
                rows={2}
                value={empresaGrupoDomicilio}
                onChange={(e) => {
                  setEmpresaGrupoEditadaManual(true)
                  setEmpresaGrupoDeBase(false)
                  setEmpresaGrupoDomicilio(e.target.value)
                }}
                placeholder="Dirección fiscal según el comprobante RIF."
              />
              {empresaGrupoDeBase ? (
                <p className="text-ink/55 mt-1 text-xs">
                  Datos cargados automáticamente desde el registro de empresas del grupo.
                </p>
              ) : empresasGrupoQ.error ? (
                <p className="text-warning mt-1 text-xs">
                  No se pudo consultar el registro de empresas del grupo: {enCastellano(empresasGrupoQ.error)}. Puedes escribir los datos manualmente.
                </p>
              ) : null}
            </div>
            <Input
              label="Código presupuesto / referencia"
              sinNormalizar
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              placeholder="Ej. PPTO-2026-001"
            />
            <Input
              label="Fecha de cierre"
              type="date"
              value={fechaCierre}
              onChange={(e) => setFechaCierre(e.target.value)}
            />
            <Input
              label="Fecha del presupuesto (opcional)"
              type="date"
              value={fechaPresupuesto}
              onChange={(e) => setFechaPresupuesto(e.target.value)}
            />
            <Select
              label="Moneda del soporte"
              value={moneda}
              onChange={(e) => setMoneda(e.target.value)}
              opciones={opcionesMoneda}
            />
          </div>

          <Textarea
            label="Obra o servicio compensado"
            sinNormalizar
            rows={2}
            value={obraServicio}
            onChange={(e) => setObraServicio(e.target.value)}
            placeholder="Describe brevemente el trabajo, servicio u obra que respalda la compensación."
          />

          {/* Montos */}
          <div className="border-hairline rounded-[8px] border p-3.5">
            <p className="text-ink/80 mb-3 text-sm font-medium">Referencia económica (opcional)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Sub-total base"
                type="number"
                value={subtotalTexto}
                onChange={(e) => setSubtotalTexto(e.target.value)}
                placeholder="0,00"
                hint="Acepta punto o coma decimal."
              />
              <Input
                label="IVA (%)"
                type="number"
                value={ivaPctTexto}
                onChange={(e) => setIvaPctTexto(e.target.value)}
                placeholder="16"
              />
            </div>
            <div className="mt-3">
              <Interruptor
                encendido={incluirIva}
                onCambio={setIncluirIva}
                etiqueta="Incluir IVA en el monto total compensado"
                detalle={
                  resumenFin.subtotal > 0
                    ? `Sub-total: ${dinero(moneda, resumenFin.subtotal)} · IVA: ${dinero(moneda, resumenFin.ivaMonto)} · Total: ${dinero(moneda, resumenFin.total)}`
                    : 'Puedes dejar el monto vacío si el cierre es únicamente descriptivo.'
                }
              />
            </div>

            <div className="border-hairline mt-4 grid gap-3 border-t pt-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Input
                  label="Precio referencial por unidad (opcional)"
                  type="number"
                  value={precioRefTexto}
                  onChange={(e) => setPrecioRefTexto(e.target.value)}
                  placeholder="Ej. 25,00"
                  hint="Divide el sub-total base (sin IVA) para mostrar el volumen equivalente en el acta."
                />
              </div>
              <Input
                label="Unidad"
                value={unidadRef}
                onChange={(e) => setUnidadRef(e.target.value)}
                placeholder="M3"
              />
              {equivalencia ? (
                <p className="text-ink/80 sm:col-span-3 text-xs font-medium">
                  Equivalencia: {dinero(moneda, equivalencia.montoReferencia)} ÷{' '}
                  {dinero(moneda, equivalencia.precioUnitario)}/{(unidadRef || 'M3').toUpperCase()} ={' '}
                  {equivalencia.volumenEquivalente.toLocaleString('es-VE', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{' '}
                  {(unidadRef || 'M3').toUpperCase()}
                </p>
              ) : null}
            </div>

            {/* Soporte del presupuesto: 1 PDF o máx. 6 imágenes */}
            <div className="border-hairline mt-4 border-t pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-ink/80 text-xs font-medium">
                    Soporte del presupuesto (opcional)
                  </p>
                  <p className="text-ink/50 text-xs">
                    {tipoSoporte === 'pdf'
                      ? '1 PDF adjunto · Quítalo si prefieres subir imágenes.'
                      : tipoSoporte === 'imagen'
                        ? `${soportes.length} de ${MAX_IMAGENES_SOPORTE} imágenes · Se anexan al acta PDF.`
                        : `1 archivo PDF (máx. 20 MB) o hasta ${MAX_IMAGENES_SOPORTE} imágenes (máx. 10 MB c/u).`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<FileText />}
                    disabled={tipoSoporte === 'pdf' || tipoSoporte === 'imagen'}
                    onClick={() => inputPdfRef.current?.click()}
                  >
                    Subir PDF
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<ImageIcon />}
                    disabled={tipoSoporte === 'pdf' || soportes.length >= MAX_IMAGENES_SOPORTE}
                    onClick={() => inputGaleriaRef.current?.click()}
                  >
                    Galería
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Camera />}
                    disabled={tipoSoporte === 'pdf' || soportes.length >= MAX_IMAGENES_SOPORTE}
                    onClick={() => inputCamaraRef.current?.click()}
                  >
                    Cámara
                  </Button>
                </div>
              </div>

              <input
                ref={inputPdfRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  agregarSoportes(e.target.files)
                  e.target.value = ''
                }}
              />
              <input
                ref={inputGaleriaRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/*"
                className="hidden"
                onChange={(e) => {
                  agregarSoportes(e.target.files)
                  e.target.value = ''
                }}
              />
              <input
                ref={inputCamaraRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  agregarSoportes(e.target.files)
                  e.target.value = ''
                }}
              />

              {tipoSoporte === 'pdf' && soportes[0] ? (
                <div className="border-hairline bg-ink/3 mt-3 flex items-center justify-between gap-3 rounded-[6px] border px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="text-royal-600 size-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-ink/85 truncate text-xs font-medium">{soportes[0].name}</p>
                      <p className="text-ink/50 text-xs">
                        {formatoTamanoArchivo(soportes[0].size)} · Se anexará completo al final del acta PDF
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Quitar PDF de soporte"
                    onClick={() => quitarSoporte(0)}
                    className="text-ink/50 hover:text-danger shrink-0 rounded p-1"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : null}

              {tipoSoporte === 'imagen' && soportes.length > 0 ? (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {soportes.map((archivo, idx) => (
                    <MiniaturaSoporte
                      key={`${archivo.name}-${archivo.lastModified}-${idx}`}
                      archivo={archivo}
                      onQuitar={() => quitarSoporte(idx)}
                    />
                  ))}
                </div>
              ) : null}

              {errorSoporte ? <p className="text-danger mt-2 text-xs font-medium">{errorSoporte}</p> : null}
            </div>
          </div>

          {/* Declaración */}
          <div className="space-y-1.5">
            <Textarea
              label="Declaración contable / observación"
              sinNormalizar
              rows={4}
              value={concepto}
              onChange={(e) => {
                setConceptoEditadoManual(true)
                setConcepto(e.target.value)
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink/45 text-xs">
                {conceptoEditadoManual
                  ? 'Texto editado manualmente.'
                  : 'Se actualiza automáticamente al cambiar cualquier dato.'}
              </span>
              <div className="flex gap-2">
                {grupoElegido && grupoElegido !== 'PANTALLA' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      try {
                        localStorage.removeItem(`${PREFIJO_BORRADOR}${grupoElegido}`)
                      } catch {
                        // Sin acceso al almacenamiento.
                      }
                      setReferencia('')
                      setFechaPresupuesto('')
                      setObraServicio('')
                      setSubtotalTexto('')
                      setPrecioRefTexto('')
                      setHastaFechaNotas('')
                      setExcluidasIds([])
                      setNotaExcluidasTexto('')
                      setConceptoEditadoManual(false)
                    }}
                  >
                    Limpiar borrador
                  </Button>
                ) : null}
                {conceptoEditadoManual ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConceptoEditadoManual(false)}
                  >
                    Restaurar texto automático
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Opciones de qué sale en el papel */}
          <div className="border-hairline space-y-2.5 rounded-[8px] border p-3.5">
            <p className="text-ink/80 text-sm font-medium">Qué mostrar en el acta PDF</p>
            <Interruptor encendido={conLogo} onCambio={setConLogo} etiqueta="Mostrar logo de la empresa" />
            <Interruptor
              encendido={conMateriales}
              onCambio={setConMateriales}
              etiqueta="Incluir desglose de materiales despachados"
              detalle="Muestra las cantidades consolidadas (sin inventar precios unitarios)."
            />
            <Interruptor
              encendido={conPresupuesto}
              onCambio={setConPresupuesto}
              etiqueta="Incluir obra / presupuesto y soporte"
              detalle="Si se apaga, el acta omite el bloque de presupuesto, montos y archivo adjunto."
            />
            <Interruptor
              encendido={conFirmas}
              onCambio={setConFirmas}
              etiqueta="Incluir bloque de firmas (4 partes)"
            />
            <Interruptor
              encendido={conAnexo}
              onCambio={setConAnexo}
              etiqueta="Incluir anexo detallado de notas"
            />
          </div>

          {/* Confirmación explícita antes del cierre masivo */}
          {confirmandoCierre && !procesando ? (
            <div className="border-warning/45 bg-warning-soft rounded-[8px] border p-3.5 text-sm">
              <p className="text-ink font-semibold">
                ¿Confirmar el cierre de {notasAbiertas.length} nota{notasAbiertas.length === 1 ? '' : 's'}?
              </p>
              <p className="text-ink/75 mt-1 text-xs">
                Se añadirá el sello de cierre por compensación en la observación de cada nota (sin borrar
                texto previo, sin cambiar precios, renglones ni inventario). Queda registrado en bitácora.
              </p>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setConfirmandoCierre(false)}>
                  Volver
                </Button>
                <Button
                  size="sm"
                  icon={<CheckCircle2 />}
                  onClick={() => void cerrarNotasYGenerarPdf()}
                >
                  Sí, cerrar {notasAbiertas.length} y generar PDF
                </Button>
              </div>
            </div>
          ) : null}

          {progreso ? (
            <p className="text-ink/80 text-sm font-medium">
              Cerrando notas en la base… {progreso.hecho} / {progreso.total}
            </p>
          ) : null}

          {falla ? <ErrorDeCarga error={new Error(falla)} /> : null}
        </div>
      )}
    </Modal>
  )
}
