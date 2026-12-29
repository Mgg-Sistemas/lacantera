import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Coins,
  Download,
  FileText,
  Landmark,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { RangoDeFechas } from '@/components/RangoDeFechas'
import type { Rango } from '@/components/rango'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Interruptor } from '@/components/ui/Interruptor'
import { Modal } from '@/components/ui/Modal'
import { Segmento } from '@/components/ui/Segmento'
import { Select } from '@/components/ui/Select'
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado'
import { Visor } from '@/components/Visor'
import { cn } from '@/lib/cn'
import { enCastellano } from '@/lib/castellano'
import { comoNumero, dinero, dolares, dolaresRedondos, fecha } from '@/lib/formato'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { useMiPerfil } from '@/lib/api/usuarios'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { useCuentas } from '@/lib/api/tesoreria'
import { leerLibroDeDinero, leerPendientePorMoneda } from '@/lib/api/tesoreriaReportes'
import { usePorCobrar } from '@/lib/api/facturacion'
import { useNotasEntrega } from '@/lib/api/ventas'
import { traerInformeGastosYVentas, type DocumentoDelInforme } from '@/lib/api/gastos'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import {
  esMovimientoPosibleAporte,
  resumirBalanceInversion,
  type AporteExterno,
  type FilaCruceInversion,
} from '@/lib/inversionBalance'

function inicioDeMes(ymd: string): string {
  return `${ymd.slice(0, 7)}-01`
}

function ultimoDiaDe(anioMes: string): string {
  const [a, m] = anioMes.split('-').map(Number)
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10)
}

function rangoMesPasado(hoy: string): Rango {
  const [a, m] = hoy.split('-').map(Number)
  const am = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`
  return { desde: `${am}-01`, hasta: ultimoDiaDe(am) }
}

function rangoTrimestre(hoy: string): Rango {
  const [a, m] = hoy.split('-').map(Number)
  const ini = Math.floor((m - 1) / 3) * 3 + 1
  return { desde: `${a}-${String(ini).padStart(2, '0')}-01`, hasta: hoy }
}

function rangoAnio(hoy: string): Rango {
  return { desde: `${hoy.slice(0, 4)}-01-01`, hasta: hoy }
}

function aNum(txt: string): number {
  const n = Number(comoNumero(txt))
  return Number.isFinite(n) ? n : 0
}

function escaparCsv(v: string | number): string {
  const s = String(v)
  return `"${s.replace(/"/g, '""')}"`
}

const ETIQUETA_ORIGEN: Record<FilaCruceInversion['origen'], string> = {
  APORTE_CAJA: 'Inversión (caja)',
  APORTE_EXTERNO: 'Inversión (ext.)',
  INGRESO_VENTA: 'Venta cobrada',
  POR_COBRAR: 'Por cobrar',
  COMPRA: 'Compra',
  NOMINA: 'Nómina',
  GASTO: 'Gasto',
}

const TONO_ORIGEN: Record<FilaCruceInversion['origen'], 'warning' | 'success' | 'neutral' | 'info' | 'danger'> = {
  APORTE_CAJA: 'warning',
  APORTE_EXTERNO: 'warning',
  INGRESO_VENTA: 'success',
  POR_COBRAR: 'info',
  COMPRA: 'danger',
  NOMINA: 'danger',
  GASTO: 'neutral',
}

async function leerInformeDisponible(desde: string, hasta: string): Promise<{
  docs: DocumentoDelInforme[]
  aviso: string | null
}> {
  try {
    const docs = await traerInformeGastosYVentas({
      desde,
      hasta,
      conVentas: true,
      conCompras: true,
      conNomina: true,
    })
    return { docs, aviso: null }
  } catch (errCompleto) {
    // Si falta algún permiso parcial (ej. Nómina o Compras), intenta sin él y avisa visiblemente.
    const faltas: string[] = []
    let conVentas = true
    let conCompras = true
    let conNomina = true
    const msg = errCompleto instanceof Error ? errCompleto.message : String(errCompleto)
    if (/nómina|nomina/i.test(msg)) {
      conNomina = false
      faltas.push('Nómina')
    }
    if (/compra/i.test(msg)) {
      conCompras = false
      faltas.push('Compras')
    }
    if (/venta|facturaci/i.test(msg)) {
      conVentas = false
      faltas.push('Ventas')
    }
    if (faltas.length === 0) {
      return {
        docs: [],
        aviso: `No se pudo leer el cruce de Gastos / Compras / Nómina: ${enCastellano(errCompleto)}`,
      }
    }
    try {
      const docs = await traerInformeGastosYVentas({
        desde,
        hasta,
        conVentas,
        conCompras,
        conNomina,
      })
      return {
        docs,
        aviso: `Tu usuario no tiene acceso a ${faltas.join(', ')}; esas filas no se incluyeron en el cruce.`,
      }
    } catch (e2) {
      return {
        docs: [],
        aviso: `No se pudo leer el cruce de Gastos / Compras / Nómina: ${enCastellano(e2)}`,
      }
    }
  }
}

export function Inversion() {
  const hoy = hoyEnCaracas()
  const [rango, setRango] = useState<Rango>(() => ({ desde: inicioDeMes(hoy), hasta: hoy }))
  const [pestana, setPestana] = useState<'resumen' | 'aportes' | 'cruce'>('resumen')

  const [incluirCompras, setIncluirCompras] = useState(true)
  const [incluirNomina, setIncluirNomina] = useState(true)
  const [incluirGastos, setIncluirGastos] = useState(true)

  // Overrides sobre movimientos detectados como posibles aportes en Tesorería
  const [aportesActivados, setAportesActivados] = useState<Set<number>>(() => new Set())
  const [aportesQuitados, setAportesQuitados] = useState<Set<number>>(() => new Set())
  // Exclusiones de documentos en el cruce (para evitar doble conteo)
  const [docsExcluidos, setDocsExcluidos] = useState<Set<string>>(() => new Set())

  // Aportes / transferencias del dueño desde otras empresas (fuera de esta cuenta)
  const [aportesExternos, setAportesExternos] = useState<AporteExterno[]>([])
  const [apFecha, setApFecha] = useState(hoy)
  const [apOrigen, setApOrigen] = useState('')
  const [apConcepto, setApConcepto] = useState('')
  const [apReferencia, setApReferencia] = useState('')
  const [apMoneda, setApMoneda] = useState('USD')
  const [apMonto, setApMonto] = useState('')
  const [apTasa, setApTasa] = useState('')
  const [apError, setApError] = useState<string | null>(null)

  const [buscaCruce, setBuscaCruce] = useState('')
  const [filtroOrigen, setFiltroOrigen] = useState('TODOS')

  const [pidiendoPdf, setPidiendoPdf] = useState(false)
  const [conLogo, setConLogo] = useState(true)
  const [conSaldos, setConSaldos] = useState(true)
  const [conAportesPdf, setConAportesPdf] = useState(true)
  const [conCrucePdf, setConCrucePdf] = useState(true)
  const [armandoPdf, setArmandoPdf] = useState(false)
  const [fallaPdf, setFallaPdf] = useState<string | null>(null)
  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)

  const { data: empresa } = useEmpresa()
  const { data: yo } = useMiPerfil()
  const cuentas = useCuentas()
  const porCobrarFact = usePorCobrar()
  const notasPend = useNotasEntrega({ cobro: 'PENDIENTE' })

  const rangoValido = Boolean(rango.desde && rango.hasta && rango.desde <= rango.hasta)

  const pendiente = useQuery({
    queryKey: ['inversion', 'pendiente'],
    queryFn: leerPendientePorMoneda,
  })

  const libroQ = useQuery({
    queryKey: ['inversion', 'libro', rango.desde, rango.hasta],
    queryFn: () => leerLibroDeDinero({ desde: rango.desde, hasta: rango.hasta }),
    enabled: rangoValido,
  })

  const informeQ = useQuery({
    queryKey: ['inversion', 'informe', rango.desde, rango.hasta],
    queryFn: () => leerInformeDisponible(rango.desde, rango.hasta),
    enabled: rangoValido,
  })

  const idsMovimientosAporte = useMemo(() => {
    const s = new Set<number>()
    for (const m of libroQ.data ?? []) {
      if (m.signo <= 0 || m.tipo === 'TRANSFERENCIA' || m.tipo === 'APERTURA') continue
      const sugerido = esMovimientoPosibleAporte(m)
      if ((sugerido && !aportesQuitados.has(m.id)) || aportesActivados.has(m.id)) {
        s.add(m.id)
      }
    }
    return s
  }, [libroQ.data, aportesActivados, aportesQuitados])

  const porCobrarFacturasUsd = useMemo(
    () => (porCobrarFact.data ?? []).reduce((s, f) => s + Number(f.saldo_usd ?? 0), 0),
    [porCobrarFact.data],
  )
  const porCobrarNotasUsd = useMemo(
    () =>
      (notasPend.data ?? [])
        .filter((n) => n.estado !== 'ANULADA' && n.factura_id === null)
        .reduce((s, n) => s + Number(n.total_usd ?? 0), 0),
    [notasPend.data],
  )

  const resumen = useMemo(
    () =>
      resumirBalanceInversion({
        cuentas: cuentas.data ?? [],
        porCobrarFacturasUsd,
        porCobrarNotasUsd,
        porPagarPorMoneda: pendiente.data?.porPagar ?? null,
        libro: libroQ.data ?? [],
        docsInforme: informeQ.data?.docs ?? [],
        idsMovimientosAporte,
        idsDocsExcluidos: docsExcluidos,
        aportesExternos,
        incluirCompras,
        incluirNomina,
        incluirGastos,
      }),
    [
      cuentas.data,
      porCobrarFacturasUsd,
      porCobrarNotasUsd,
      pendiente.data?.porPagar,
      libroQ.data,
      informeQ.data?.docs,
      idsMovimientosAporte,
      docsExcluidos,
      aportesExternos,
      incluirCompras,
      incluirNomina,
      incluirGastos,
    ],
  )

  const movimientosEntradaCaja = useMemo(
    () =>
      (libroQ.data ?? []).filter(
        (m) => m.signo > 0 && m.tipo !== 'TRANSFERENCIA' && m.tipo !== 'APERTURA',
      ),
    [libroQ.data],
  )

  const filasCruceFiltradas = useMemo(() => {
    const q = buscaCruce.trim().toLowerCase()
    return resumen.filasCruce.filter((f) => {
      if (filtroOrigen !== 'TODOS' && f.origen !== filtroOrigen) return false
      if (!q) return true
      return `${f.referencia} ${f.contraparte} ${f.descripcion}`.toLowerCase().includes(q)
    })
  }, [resumen.filasCruce, buscaCruce, filtroOrigen])

  const alternarAporteCaja = (id: number, sugerido: boolean) => {
    const esta = idsMovimientosAporte.has(id)
    if (esta) {
      if (sugerido) {
        setAportesQuitados((prev) => new Set(prev).add(id))
      }
      setAportesActivados((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    } else {
      setAportesQuitados((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
      if (!sugerido) {
        setAportesActivados((prev) => new Set(prev).add(id))
      }
    }
  }

  const alternarExclusionDoc = (clave: string) => {
    setDocsExcluidos((prev) => {
      const next = new Set(prev)
      if (next.has(clave)) next.delete(clave)
      else next.add(clave)
      return next
    })
  }

  const excluirTodosDuplicados = () => {
    setDocsExcluidos((prev) => {
      const next = new Set(prev)
      for (const f of resumen.filasCruce) {
        if (f.posibleDuplicado) next.add(f.clave)
      }
      return next
    })
  }

  const agregarAporteExterno = () => {
    setApError(null)
    const monto = aNum(apMonto)
    if (!apFecha || !apOrigen.trim() || !apConcepto.trim() || monto <= 0) {
      setApError('Complete fecha, empresa/origen, concepto y un monto mayor a cero.')
      return
    }
    let montoUsd = monto
    if (apMoneda !== 'USD') {
      const tasa = aNum(apTasa)
      if (tasa <= 0) {
        setApError('Indique la tasa de cambio en Bs por USD para convertir este aporte.')
        return
      }
      montoUsd = apMoneda === 'VES' ? monto / tasa : monto * tasa
    }
    setAportesExternos((prev) => [
      {
        id: `${Date.now()}-${prev.length}`,
        fecha: apFecha,
        origen: apOrigen.trim(),
        concepto: apConcepto.trim(),
        referencia: apReferencia.trim() || undefined,
        moneda: apMoneda,
        monto,
        montoUsd: Math.round((montoUsd + Number.EPSILON) * 100) / 100,
      },
      ...prev,
    ])
    setApOrigen('')
    setApConcepto('')
    setApReferencia('')
    setApMonto('')
    setApTasa('')
  }

  const generarPdf = async () => {
    setFallaPdf(null)
    setArmandoPdf(true)
    try {
      const { armarReporteInversionBalance } = await import('@/lib/ficha/inversionBalancePdf')
      setPdf(
        await armarReporteInversionBalance({
          empresa: empresaDelPapel(empresa),
          emitidoPor: yo?.nombre ?? '',
          momento: new Date(),
          desde: rango.desde,
          hasta: rango.hasta,
          resumen,
          conLogo,
          conSaldos,
          conAportes: conAportesPdf,
          conCruce: conCrucePdf,
          incluirCompras,
          incluirNomina,
          incluirGastos,
        }),
      )
      setPidiendoPdf(false)
    } catch (e) {
      setFallaPdf(enCastellano(e))
    } finally {
      setArmandoPdf(false)
    }
  }

  const exportarCsv = () => {
    const encabezados = ['Fecha', 'Origen', 'Referencia', 'Contraparte', 'Detalle', 'Moneda', 'Monto', 'USD', 'Incluida', 'Alerta']
    const lineas = [
      encabezados.map(escaparCsv).join(';'),
      ...resumen.filasCruce.map((f) =>
        [
          f.fecha,
          ETIQUETA_ORIGEN[f.origen],
          f.referencia,
          f.contraparte,
          f.descripcion,
          f.moneda,
          f.monto.toFixed(2).replace('.', ','),
          f.montoUsd.toFixed(2).replace('.', ','),
          f.incluida ? 'SI' : 'NO',
          f.posibleDuplicado ?? '',
        ]
          .map(escaparCsv)
          .join(';'),
      ),
    ]
    const blob = new Blob([`\uFEFF${lineas.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cruce-inversion-${rango.desde}-a-${rango.hasta}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const cargando =
    cuentas.isPending ||
    pendiente.isPending ||
    libroQ.isPending ||
    informeQ.isPending ||
    porCobrarFact.isPending ||
    notasPend.isPending
  const errorBase = cuentas.error || pendiente.error || libroQ.error || informeQ.error

  return (
    <>
      <PageHeader
        eyebrow="Solo administración · tesorería · gerencia"
        title="Inversión y balance"
        description="Cruce consolidado de cuánto hay en caja, cuánto se gastó en compras/nómina/gastos sin repetir, cuánto dinero se ha invertido y cuánto quedó."
        actions={
          <>
            <Button
              variant="outline"
              icon={<Download />}
              disabled={resumen.filasCruce.length === 0}
              onClick={exportarCsv}
            >
              Exportar CSV
            </Button>
            <Button
              icon={<FileText />}
              disabled={!rangoValido || cargando}
              onClick={() => {
                setFallaPdf(null)
                setPidiendoPdf(true)
              }}
            >
              Reporte PDF
            </Button>
          </>
        }
      />

      {/* Filtros de período */}
      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <RangoDeFechas valor={rango} onCambio={setRango} />
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => setRango({ desde: inicioDeMes(hoy), hasta: hoy })}>
              Este mes
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRango(rangoMesPasado(hoy))}>
              Mes pasado
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRango(rangoTrimestre(hoy))}>
              Trimestre
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRango(rangoAnio(hoy))}>
              Este año
            </Button>
          </div>
        </div>
        {!rangoValido ? (
          <p className="text-danger mt-2 text-xs font-medium">
            Indique un rango válido (la fecha final no puede ser anterior a la inicial).
          </p>
        ) : null}
        <div className="border-hairline mt-3 flex flex-wrap gap-4 border-t pt-3">
          <Interruptor encendido={incluirCompras} onCambio={setIncluirCompras} etiqueta="Incluir Compras" />
          <Interruptor encendido={incluirNomina} onCambio={setIncluirNomina} etiqueta="Incluir Nómina" />
          <Interruptor encendido={incluirGastos} onCambio={setIncluirGastos} etiqueta="Incluir Gastos transcritos" />
        </div>
      </Card>

      {errorBase ? <ErrorDeCarga error={errorBase} className="mb-4" /> : null}
      {informeQ.data?.aviso ? (
        <div className="border-warning/40 bg-warning-soft text-ink mb-4 flex items-start gap-2.5 rounded-[8px] border px-4 py-3 text-sm">
          <AlertTriangle className="text-warning mt-0.5 size-4 shrink-0" />
          <span>{informeQ.data.aviso}</span>
        </div>
      ) : null}

      {resumen.duplicadosActivos > 0 ? (
        <div className="border-warning/45 bg-warning-soft text-ink mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-sm">
          <span className="flex items-center gap-2">
            <AlertTriangle className="text-warning size-4 shrink-0" />
            Se detectaron <strong>{resumen.duplicadosActivos}</strong> gasto(s) que podrían repetir una orden de Compra. Revísalos en <strong>Desglose para cruzar</strong> para no contarlos dos veces.
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setPestana('cruce')}>
              Revisar
            </Button>
            <Button size="sm" onClick={excluirTodosDuplicados}>
              Excluir posibles duplicados
            </Button>
          </div>
        </div>
      ) : null}

      {cargando ? <Cargando /> : null}

      {!cargando && rangoValido ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Cuánto hay (caja hoy)"
              value={dolaresRedondos(resumen.saldoCuentasUsd)}
              tone="success"
              icon={<Landmark />}
            />
            <StatCard
              label="Cuánto se gastó (cruce)"
              value={dolaresRedondos(resumen.totalGastadoCruceUsd)}
              tone="danger"
              icon={<ArrowUpRight />}
            />
            <StatCard
              label="Dinero invertido"
              value={dolaresRedondos(resumen.totalInvertidoUsd)}
              tone="warning"
              icon={<Building2 />}
            />
            <StatCard
              label="Cuánto quedó (cobrado − gastado)"
              value={dolaresRedondos(resumen.resultadoCruceUsd)}
              tone={resumen.resultadoCruceUsd >= 0 ? 'royal' : 'danger'}
              icon={<Coins />}
            />
          </div>

          <div className="mt-5 mb-4">
            <Segmento
              valor={pestana}
              onCambio={(v) => setPestana(v as 'resumen' | 'aportes' | 'cruce')}
              opciones={[
                { valor: 'resumen', etiqueta: 'Resumen y balance' },
                { valor: 'aportes', etiqueta: `Inversión / aportes (${aportesExternos.length + idsMovimientosAporte.size})` },
                { valor: 'cruce', etiqueta: `Desglose para cruzar (${resumen.filasCruce.length})` },
              ]}
            />
          </div>

          {pestana === 'resumen' ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="p-5">
                <h2 className="text-ink/90 flex items-center gap-2 text-base font-semibold">
                  <Wallet className="text-success size-4" /> Balance actual (cuánto hay)
                </h2>
                <p className="text-ink/50 mt-0.5 text-xs">
                  Saldos reales en bancos, cajas y billeteras hoy, más cuentas por cobrar menos cuentas por pagar.
                </p>
                <div className="border-hairline mt-4 divide-y rounded-[8px] border">
                  {resumen.saldoPorMoneda.map((m) => (
                    <div key={m.moneda} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                      <span className="text-ink/75">Saldo en cuentas ({m.moneda})</span>
                      <span className="tabular text-ink/90 font-medium">
                        {dinero(m.moneda, m.saldo)} <span className="text-ink/45 text-xs">(≈ {dolares(m.saldoUsd)})</span>
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/75">Por cobrar (facturas + notas sin factura)</span>
                    <span className="tabular text-success font-medium">+ {dolares(resumen.porCobrarTotalUsd)}</span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/75">Por pagar a proveedores (USD)</span>
                    <span className="tabular text-danger font-medium">− {dolares(resumen.porPagarUsd)}</span>
                  </div>
                  <div className="bg-ink/3 flex items-center justify-between px-3.5 py-3 text-sm font-semibold">
                    <span className="text-ink/90">Posición neta estimada</span>
                    <span className="tabular text-ink">{dolares(resumen.posicionNetaUsd)}</span>
                  </div>
                </div>
                {resumen.porPagarOtrasMonedas.length > 0 ? (
                  <p className="text-ink/50 mt-2 text-xs">
                    Por pagar en otras monedas (no sumadas arriba):{' '}
                    {resumen.porPagarOtrasMonedas.map((x) => dinero(x.moneda, x.monto)).join(' · ')}
                  </p>
                ) : null}
              </Card>

              <Card className="p-5">
                <h2 className="text-ink/90 flex items-center gap-2 text-base font-semibold">
                  <ArrowDownLeft className="text-royal-600 size-4" /> Cruce del período ({fecha(rango.desde)} – {fecha(rango.hasta)})
                </h2>
                <p className="text-ink/50 mt-0.5 text-xs">
                  Separado por origen para que nada se cuente dos veces. {resumen.transferenciasInternas > 0 ? `${resumen.transferenciasInternas} traslado(s) interno(s) excluidos.` : ''}
                </p>
                <div className="border-hairline mt-4 divide-y rounded-[8px] border">
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/75">Ventas cobradas (notas despachadas)</span>
                    <span className="tabular text-success font-medium">{dolares(resumen.ventasCobradasUsd)}</span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/55">Referencia: notas por cobrar del período</span>
                    <span className="tabular text-ink/60">{dolares(resumen.ventasPorCobrarPeriodoUsd)}</span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/75">Compras pagadas (órdenes y abonos)</span>
                    <span className="tabular text-danger font-medium">− {dolares(resumen.comprasUsd)}</span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/75">Mano de obra / Nómina (asign. + aportes)</span>
                    <span className="tabular text-danger font-medium">− {dolares(resumen.nominaUsd)}</span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/75">Gastos operativos transcritos</span>
                    <span className="tabular text-danger font-medium">− {dolares(resumen.gastosUsd)}</span>
                  </div>
                  <div className="bg-ink/3 flex items-center justify-between px-3.5 py-2.5 text-sm font-semibold">
                    <span className="text-ink/90">Resultado operativo (cobrado − gastado)</span>
                    <span className={cn('tabular', resumen.resultadoCruceUsd >= 0 ? 'text-success' : 'text-danger')}>
                      {dolares(resumen.resultadoCruceUsd)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-ink/75">Dinero invertido / aportes del dueño</span>
                    <span className="tabular text-warning font-medium">{dolares(resumen.totalInvertidoUsd)}</span>
                  </div>
                  <div className="bg-ink/3 flex items-center justify-between px-3.5 py-3 text-sm font-semibold">
                    <span className="text-ink/90">Cruce: resultado − inversión</span>
                    <span className={cn('tabular', resumen.saldoVsInversionUsd >= 0 ? 'text-success' : 'text-warning')}>
                      {dolares(resumen.saldoVsInversionUsd)}
                    </span>
                  </div>
                </div>
                <p className="text-ink/45 mt-2 text-xs">
                  Flujo real de Tesorería del mismo período (sin traslados ni aportes): entradas {dolares(resumen.entradasCajaUsd)} · salidas {dolares(resumen.salidasCajaUsd)} · neto {dolares(resumen.flujoOperativoCajaUsd)}.
                </p>
              </Card>
            </div>
          ) : null}

          {pestana === 'aportes' ? (
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-ink/90 text-base font-semibold">
                  Entradas en bancos y cajas de Minería TS ({movimientosEntradaCaja.length})
                </h2>
                <p className="text-ink/55 mt-0.5 text-xs">
                  Marca cuáles entradas corresponden a aportes del dueño o transferencias entre sus empresas para contarlas como <strong>Inversión</strong> y no como ventas.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                        <th className="py-2 pr-2 font-medium">Es aporte</th>
                        <th className="py-2 font-medium">Fecha</th>
                        <th className="py-2 font-medium">Cuenta / Concepto</th>
                        <th className="py-2 text-right font-medium">Monto</th>
                        <th className="py-2 text-right font-medium">USD</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movimientosEntradaCaja.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-ink/45 py-6 text-center text-sm">
                            Sin entradas registradas en Tesorería en este período.
                          </td>
                        </tr>
                      ) : (
                        movimientosEntradaCaja.map((m) => {
                          const sugerido = esMovimientoPosibleAporte(m)
                          const marcado = idsMovimientosAporte.has(m.id)
                          return (
                            <tr key={m.id} className="border-hairline border-b last:border-0">
                              <td className="py-2 pr-2">
                                <input
                                  type="checkbox"
                                  checked={marcado}
                                  onChange={() => alternarAporteCaja(m.id, sugerido)}
                                  className="accent-royal-600 size-4 cursor-pointer"
                                  aria-label={`Marcar movimiento ${m.numero} como aporte`}
                                />
                              </td>
                              <td className="text-ink/60 py-2 text-xs">{fecha(m.fecha)}</td>
                              <td className="py-2">
                                <p className="text-ink/85 font-medium">
                                  {m.concepto}
                                  {sugerido ? <Chip tone="warning" className="ml-2">Sugerido</Chip> : null}
                                </p>
                                <p className="text-ink/45 text-xs">
                                  {[m.cuenta, m.contraparte, m.referencia || m.numero].filter(Boolean).join(' · ')}
                                </p>
                              </td>
                              <td className="tabular text-ink/75 py-2 text-right">{dinero(m.moneda, m.monto)}</td>
                              <td className="tabular text-ink/90 py-2 text-right font-medium">
                                {dolares(m.monto_usd ?? 0)}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-ink/90 text-base font-semibold">
                  Transferencias o pagos desde otras empresas del dueño
                </h2>
                <p className="text-ink/55 mt-0.5 text-xs">
                  Para incluir dinero que el dueño envió o pagó desde cuentas de sus otras empresas. <strong>Nota:</strong> mientras no se cree la tabla permanente en Supabase, estos registros son solo de esta sesión para armar el cruce y el PDF.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Input label="Fecha" type="date" value={apFecha} onChange={(e) => setApFecha(e.target.value)} />
                  <Input
                    label="Empresa / origen"
                    value={apOrigen}
                    onChange={(e) => setApOrigen(e.target.value)}
                    placeholder="Ej. Otra empresa del grupo"
                  />
                  <Input
                    label="Referencia (opcional)"
                    sinNormalizar
                    value={apReferencia}
                    onChange={(e) => setApReferencia(e.target.value)}
                    placeholder="N.º transferencia / factura"
                  />
                  <Input
                    label="Concepto"
                    sinNormalizar
                    value={apConcepto}
                    onChange={(e) => setApConcepto(e.target.value)}
                    placeholder="Inyección de capital / pago directo"
                  />
                  <Select
                    label="Moneda"
                    value={apMoneda}
                    onChange={(e) => setApMoneda(e.target.value)}
                    opciones={[
                      { valor: 'USD', etiqueta: 'Dólares (USD)' },
                      { valor: 'VES', etiqueta: 'Bolívares (VES)' },
                      { valor: 'EUR', etiqueta: 'Euros (EUR)' },
                    ]}
                  />
                  <Input
                    label="Monto"
                    type="number"
                    value={apMonto}
                    onChange={(e) => setApMonto(e.target.value)}
                    placeholder="0,00"
                  />
                  {apMoneda !== 'USD' ? (
                    <Input
                      label={apMoneda === 'VES' ? 'Tasa BCV (Bs/USD)' : 'Factor USD'}
                      type="number"
                      value={apTasa}
                      onChange={(e) => setApTasa(e.target.value)}
                      placeholder="Ej. 950,00"
                    />
                  ) : null}
                  <div className="flex items-end">
                    <Button icon={<Plus />} onClick={agregarAporteExterno}>
                      Añadir al cruce
                    </Button>
                  </div>
                </div>
                {apError ? <p className="text-danger mt-2 text-xs font-medium">{apError}</p> : null}

                {aportesExternos.length > 0 ? (
                  <div className="border-hairline mt-4 divide-y rounded-[8px] border">
                    {aportesExternos.map((a) => (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
                        <div>
                          <p className="text-ink/85 font-medium">
                            {a.origen} · {a.concepto}
                          </p>
                          <p className="text-ink/45 text-xs">
                            {fecha(a.fecha)}{a.referencia ? ` · Ref. ${a.referencia}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="tabular font-medium">
                            {dinero(a.moneda, a.monto)}{a.moneda !== 'USD' ? ` (≈ ${dolares(a.montoUsd)})` : ''}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Trash2 />}
                            aria-label="Quitar aporte"
                            onClick={() => setAportesExternos((prev) => prev.filter((x) => x.id !== a.id))}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </Card>
            </div>
          ) : null}

          {pestana === 'cruce' ? (
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-end gap-3">
                <div className="min-w-[220px] flex-1">
                  <Input
                    label="Buscar en el cruce"
                    value={buscaCruce}
                    onChange={(e) => setBuscaCruce(e.target.value)}
                    placeholder="Referencia, proveedor, cliente o detalle"
                  />
                </div>
                <div className="w-52">
                  <Select
                    label="Origen"
                    value={filtroOrigen}
                    onChange={(e) => setFiltroOrigen(e.target.value)}
                    opciones={[
                      { valor: 'TODOS', etiqueta: 'Todos' },
                      { valor: 'APORTE_CAJA', etiqueta: 'Inversión (caja)' },
                      { valor: 'APORTE_EXTERNO', etiqueta: 'Inversión (ext.)' },
                      { valor: 'INGRESO_VENTA', etiqueta: 'Ventas cobradas' },
                      { valor: 'POR_COBRAR', etiqueta: 'Por cobrar' },
                      { valor: 'COMPRA', etiqueta: 'Compras' },
                      { valor: 'NOMINA', etiqueta: 'Nómina' },
                      { valor: 'GASTO', etiqueta: 'Gastos' },
                    ]}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead>
                    <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                      <th className="py-2 pr-2 font-medium">Sumar</th>
                      <th className="py-2 font-medium">Fecha</th>
                      <th className="py-2 font-medium">Origen</th>
                      <th className="py-2 font-medium">Referencia / Detalle</th>
                      <th className="py-2 text-right font-medium">Original</th>
                      <th className="py-2 text-right font-medium">USD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filasCruceFiltradas.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-ink/45 py-8 text-center text-sm">
                          Sin registros para los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      filasCruceFiltradas.map((f) => {
                        const editable = f.origen === 'COMPRA' || f.origen === 'NOMINA' || f.origen === 'GASTO'
                        return (
                          <tr
                            key={f.clave}
                            className={cn(
                              'border-hairline border-b last:border-0',
                              f.posibleDuplicado && f.incluida && 'bg-warning-soft/50',
                              !f.incluida && 'opacity-45',
                            )}
                          >
                            <td className="py-2 pr-2">
                              {editable ? (
                                <input
                                  type="checkbox"
                                  checked={f.incluida}
                                  onChange={() => alternarExclusionDoc(f.clave)}
                                  className="accent-royal-600 size-4 cursor-pointer"
                                  aria-label={`Incluir ${f.referencia}`}
                                />
                              ) : (
                                <span className="text-ink/30">—</span>
                              )}
                            </td>
                            <td className="text-ink/60 py-2 text-xs whitespace-nowrap">{fecha(f.fecha)}</td>
                            <td className="py-2">
                              <Chip tone={TONO_ORIGEN[f.origen]}>{ETIQUETA_ORIGEN[f.origen]}</Chip>
                            </td>
                            <td className="py-2">
                              <p className="text-ink/85 font-medium">
                                {f.referencia} · {f.contraparte}
                              </p>
                              <p className="text-ink/50 text-xs">{f.descripcion}</p>
                              {f.posibleDuplicado ? (
                                <p className="text-warning mt-0.5 text-xs font-medium">
                                  {f.posibleDuplicado}
                                </p>
                              ) : null}
                            </td>
                            <td className="tabular text-ink/70 py-2 text-right whitespace-nowrap">
                              {dinero(f.moneda, f.monto)}
                            </td>
                            <td className="tabular text-ink/90 py-2 text-right font-medium whitespace-nowrap">
                              {dolares(f.montoUsd)}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}
        </>
      ) : null}

      {pidiendoPdf ? (
        <Modal
          abierto
          onCerrar={() => setPidiendoPdf(false)}
          titulo="Reporte PDF de Inversión y Balance"
          descripcion="Elige qué secciones salen en el papel. Lo que apagues no deja rastro en el PDF y queda en el nombre del archivo."
          acciones={
            <>
              <Button variant="ghost" onClick={() => setPidiendoPdf(false)}>
                Cancelar
              </Button>
              <Button icon={<FileText />} disabled={armandoPdf} onClick={() => void generarPdf()}>
                {armandoPdf ? 'Generando…' : 'Generar PDF'}
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <Interruptor encendido={conLogo} onCambio={setConLogo} etiqueta="Mostrar logo de la empresa" />
            <Interruptor encendido={conSaldos} onCambio={setConSaldos} etiqueta="Incluir saldos actuales por cuenta y moneda" />
            <Interruptor encendido={conAportesPdf} onCambio={setConAportesPdf} etiqueta="Incluir bloque de dinero invertido / aportes" />
            <Interruptor encendido={conCrucePdf} onCambio={setConCrucePdf} etiqueta="Incluir hoja de cruce detallada" />
          </div>
          {fallaPdf ? <ErrorDeCarga error={new Error(fallaPdf)} className="mt-3" /> : null}
        </Modal>
      ) : null}

      <Visor
        abierto={pdf !== null}
        onCerrar={() => setPdf(null)}
        blob={pdf?.blob ?? null}
        nombreArchivo={pdf?.nombre ?? ''}
        titulo="Reporte de Inversión y Balance"
      />
    </>
  )
}
