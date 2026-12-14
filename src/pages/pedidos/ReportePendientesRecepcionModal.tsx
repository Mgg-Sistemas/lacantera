/* ============================================================
   La Cantera · Almacén / Pedidos · Modal Reporte Dinámico de Pendientes por Recepcionar
   Portado y adaptado desde Golden Touch (`ReportePendientesRecepcionModal.tsx`)
   ============================================================ */

import { useMemo, useState } from 'react'
import { FileSpreadsheet, FileText, MessageCircle, RotateCcw, Search } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { FechaCalendario } from '@/components/ui/FechaCalendario'
import { Visor } from '@/components/Visor'
import { cn } from '@/lib/cn'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import type { EntregaDeliveryPorRecepcionar, PorRecibir } from '@/lib/api/pedidos'
import { useSesion } from '@/lib/sesion'
import { bajarArchivo } from '@/lib/xlsx'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import { fmtCant, money } from '@/lib/pedidos'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarReportePendientesRecepcionPdf } from '@/lib/ficha/pendientesRecepcionPdf'
import { ModalWhatsappCompra } from '@/pages/compras/ModalWhatsappCompra'
import {
  AVISO_WHATSAPP_POR_DEFECTO,
  calcularTotalesPendientes,
  construirWhatsappDetallePendiente,
  construirWhatsappPendientesRecepcion,
  filtrarPendientesRecepcion,
  isoADiaVE,
  normalizarPendientesRecepcion,
  type CriterioFechaPendientes,
  type FilaPendienteRecepcion,
  type FiltrosReportePendientes,
  type TipoFiltroRecepcion,
} from './pendientesRecepcionReporte'

interface Props {
  abierto: boolean
  onCerrar: () => void
  filasOrigen: PorRecibir[]
  deliveryPorOrden?: Map<number, EntregaDeliveryPorRecepcionar>
  ordenIndividualId?: number | null
}

function rangoMesVE(offsetMeses: number): { desde: string; hasta: string } {
  const hoy = isoADiaVE(new Date().toISOString())
  const [yStr, mStr] = hoy.split('-')
  const y0 = Number(yStr) || new Date().getFullYear()
  const m0 = (Number(mStr) || 1) - 1 + offsetMeses
  const inicio = new Date(Date.UTC(y0, m0, 1))
  const fin = new Date(Date.UTC(y0, m0 + 1, 0))
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
  return { desde: fmt(inicio), hasta: offsetMeses === 0 ? hoy : fmt(fin) }
}

async function descargarPendientesExcel(
  filas: FilaPendienteRecepcion[],
  empresaNombre: string,
  actor?: string | null,
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = empresaNombre
  wb.created = new Date()

  const totales = calcularTotalesPendientes(filas)
  const wsRes = wb.addWorksheet('Resumen')
  wsRes.columns = [{ width: 32 }, { width: 38 }]
  wsRes.addRow([empresaNombre.toUpperCase(), 'PENDIENTES POR RECEPCIONAR'])
  wsRes.getRow(1).font = { bold: true, color: { argb: 'FF8C2F1F' }, size: 12 }
  wsRes.addRow(['Alerta operativa', AVISO_WHATSAPP_POR_DEFECTO])
  if (actor) wsRes.addRow(['Generado por', actor])
  wsRes.addRow(['Órdenes mostradas', totales.totalRegistros])
  wsRes.addRow(['Órdenes de Compra (OC)', totales.totalOc])
  wsRes.addRow(['Controles de Servicio (CS)', totales.totalCs])
  wsRes.addRow(['Urgentes', totales.totalUrgentes])
  wsRes.addRow(['Con Delivery / Carga pesada', totales.totalDelivery])
  wsRes.addRow(['Total ítems', totales.totalItems])
  wsRes.addRow(['Unidades pendientes', totales.totalUnidades])
  wsRes.addRow(['Monto USD', totales.totalUsd])
  wsRes.addRow(['Monto Bs', totales.totalBs])

  const wsDet = wb.addWorksheet('Pendientes')
  wsDet.columns = [
    { header: '#', key: 'n', width: 6 },
    { header: 'Código', key: 'codigo', width: 16 },
    { header: 'Tipo', key: 'tipo', width: 8 },
    { header: 'Solicitud', key: 'sp', width: 16 },
    { header: 'Estado', key: 'estado', width: 22 },
    { header: 'Urgente', key: 'urgente', width: 10 },
    { header: 'Fecha montada', key: 'montada', width: 15 },
    { header: 'Pago', key: 'pago', width: 18 },
    { header: 'Días pend.', key: 'dias', width: 11 },
    { header: 'Analista', key: 'analista', width: 22 },
    { header: 'Solicitante', key: 'solicitante', width: 22 },
    { header: 'Proveedor', key: 'proveedor', width: 28 },
    { header: 'Destino / Delivery', key: 'destino', width: 26 },
    { header: 'Ítems', key: 'items', width: 9 },
    { header: 'Unidades', key: 'unidades', width: 11 },
    { header: 'Moneda', key: 'moneda', width: 9 },
    { header: 'Monto', key: 'monto', width: 14 },
    { header: 'Materiales pendientes', key: 'detalle', width: 48 },
  ]
  const headerRow = wsDet.getRow(1)
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }

  filas.forEach((f, idx) => {
    wsDet.addRow({
      n: idx + 1,
      codigo: f.codigo,
      tipo: f.origenCorto,
      sp: f.codigoSolicitud ?? '—',
      estado: f.estadoLabel,
      urgente: f.urgente ? 'SÍ' : 'No',
      montada: f.fechaMontadaFmt,
      pago: f.fechaPagoFmt,
      dias: f.diasPendiente,
      analista: f.analista,
      solicitante: f.solicitante,
      proveedor: f.proveedor,
      destino: f.deliveryEstado ? `${f.almacenDestino} · ${f.deliveryEstado}` : f.almacenDestino,
      items: f.numItems,
      unidades: f.totalUnidades,
      moneda: f.moneda,
      monto: f.montoNativo,
      detalle: f.itemsResumen,
    })
  })

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const hoy = isoADiaVE(new Date().toISOString())
  bajarArchivo(blob, `Pendientes_Recepcion_${hoy}.xlsx`)
}

export function ReportePendientesRecepcionModal({
  abierto,
  onCerrar,
  filasOrigen,
  deliveryPorOrden,
  ordenIndividualId = null,
}: Props) {
  const { nombre: miNombre, usuario: miUsuario } = useSesion()
  const actor = miNombre || miUsuario || null
  const { data: empresa } = useEmpresa()
  const papelEmpresa = useMemo(() => empresaDelPapel(empresa), [empresa])

  const filasNormalizadas = useMemo(
    () => normalizarPendientesRecepcion({ filas: filasOrigen, deliveryPorOrden }),
    [filasOrigen, deliveryPorOrden],
  )

  const ordenBase = useMemo(
    () => (ordenIndividualId != null ? filasNormalizadas.find((f) => f.id === ordenIndividualId) ?? null : null),
    [filasNormalizadas, ordenIndividualId],
  )
  const esModoIndividual = ordenBase !== null

  const [busquedaItemsOrden, setBusquedaItemsOrden] = useState('')
  const [texto, setTexto] = useState('')
  const [analista, setAnalista] = useState('')
  const [tipo, setTipo] = useState<TipoFiltroRecepcion>('todos')
  const [soloUrgentes, setSoloUrgentes] = useState(false)
  const [soloDelivery, setSoloDelivery] = useState(false)
  const [criterioFecha, setCriterioFecha] = useState<CriterioFechaPendientes>('montada')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [presetFecha, setPresetFecha] = useState<'todos' | 'hoy' | 'mes' | 'mesPasado'>('todos')
  const [uidsExcluidos, setUidsExcluidos] = useState<string[]>([])

  const [pdfVisor, setPdfVisor] = useState<ArchivoArmado | null>(null)
  const [generandoPdf, setGenerandoPdf] = useState(false)
  const [wspModal, setWspModal] = useState<{ titulo: string; texto: string } | null>(null)

  const ordenIndividualDinamica = useMemo<FilaPendienteRecepcion | null>(() => {
    if (!ordenBase) return null
    const q = busquedaItemsOrden.trim().toLowerCase()
    if (!q) return ordenBase
    const itemsFiltrados = ordenBase.items.filter(
      (it) =>
        it.nombre.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q) ||
        it.unidad.toLowerCase().includes(q),
    )
    const totalUnidades = itemsFiltrados.reduce((acc, it) => acc + it.cantidadPendiente, 0)
    const sumaSubUsd = Math.round(itemsFiltrados.reduce((acc, it) => acc + it.subtotalUsd, 0) * 100) / 100
    const montoDinamico = ordenBase.moneda === 'USD' && sumaSubUsd > 0 ? sumaSubUsd : ordenBase.montoNativo
    return {
      ...ordenBase,
      items: itemsFiltrados,
      numItems: itemsFiltrados.length,
      totalUnidades,
      montoNativo: montoDinamico,
      montoUsd: ordenBase.moneda === 'USD' ? montoDinamico : ordenBase.montoUsd,
    }
  }, [ordenBase, busquedaItemsOrden])

  const filtrosActuales = useMemo<FiltrosReportePendientes>(
    () => ({
      texto,
      analista,
      tipo,
      soloUrgentes,
      soloDelivery,
      criterioFecha,
      desde,
      hasta,
      uidsExcluidos,
    }),
    [texto, analista, tipo, soloUrgentes, soloDelivery, criterioFecha, desde, hasta, uidsExcluidos],
  )

  // Filas visibles en tabla (sin aplicar uidsExcluidos para que puedan desmarcarse/reactivarse)
  const filasConFiltrosBase = useMemo(
    () =>
      esModoIndividual && ordenIndividualDinamica
        ? [ordenIndividualDinamica]
        : filtrarPendientesRecepcion(filasNormalizadas, { ...filtrosActuales, uidsExcluidos: [] }),
    [esModoIndividual, ordenIndividualDinamica, filasNormalizadas, filtrosActuales],
  )

  const filasActivas = useMemo(() => {
    if (esModoIndividual && ordenIndividualDinamica) return [ordenIndividualDinamica]
    const exc = new Set(uidsExcluidos)
    return filasConFiltrosBase.filter((f) => !exc.has(f.uid))
  }, [esModoIndividual, ordenIndividualDinamica, filasConFiltrosBase, uidsExcluidos])

  const totales = useMemo(() => calcularTotalesPendientes(filasActivas), [filasActivas])

  const analistasDisponibles = useMemo(() => {
    const s = new Set<string>()
    for (const f of filasNormalizadas) {
      if (f.analista && f.analista !== '—') s.add(f.analista)
    }
    return Array.from(s)
      .sort((a, b) => a.localeCompare(b, 'es-VE'))
      .map((a) => ({ valor: a, etiqueta: a }))
  }, [filasNormalizadas])

  if (!abierto) return null

  function aplicarPreset(p: 'todos' | 'hoy' | 'mes' | 'mesPasado') {
    setPresetFecha(p)
    if (p === 'todos') {
      setDesde('')
      setHasta('')
    } else if (p === 'hoy') {
      const h = isoADiaVE(new Date().toISOString())
      setDesde(h)
      setHasta(h)
    } else if (p === 'mes') {
      const r = rangoMesVE(0)
      setDesde(r.desde)
      setHasta(r.hasta)
    } else {
      const r = rangoMesVE(-1)
      setDesde(r.desde)
      setHasta(r.hasta)
    }
  }

  function limpiarFiltros() {
    setTexto('')
    setAnalista('')
    setTipo('todos')
    setSoloUrgentes(false)
    setSoloDelivery(false)
    setCriterioFecha('montada')
    setDesde('')
    setHasta('')
    setPresetFecha('todos')
    setUidsExcluidos([])
    setBusquedaItemsOrden('')
  }

  function toggleExcluido(uid: string) {
    setUidsExcluidos((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]))
  }

  async function abrirPdf(filasParaPdf: FilaPendienteRecepcion[]) {
    if (!filasParaPdf.length) {
      toast('No hay órdenes seleccionadas para generar el PDF.', 'warning')
      return
    }
    try {
      setGenerandoPdf(true)
      const archivo = await armarReportePendientesRecepcionPdf(filasParaPdf, papelEmpresa, filtrosActuales, actor)
      setPdfVisor(archivo)
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo generar el PDF de pendientes'), 'error')
    } finally {
      setGenerandoPdf(false)
    }
  }

  async function handleExcel() {
    if (!filasActivas.length) {
      toast('No hay órdenes seleccionadas para exportar.', 'warning')
      return
    }
    try {
      await descargarPendientesExcel(filasActivas, papelEmpresa.razonSocial, actor)
      toast('Excel de pendientes por recepcionar descargado.', 'success')
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo exportar Excel'), 'error')
    }
  }

  function abrirWhatsappGeneral() {
    const txt =
      esModoIndividual && ordenIndividualDinamica
        ? construirWhatsappDetallePendiente(ordenIndividualDinamica, { empresa: papelEmpresa.razonSocial, actor })
        : construirWhatsappPendientesRecepcion(filasActivas, filtrosActuales, {
            empresa: papelEmpresa.razonSocial,
            actor,
          })
    setWspModal({
      titulo: esModoIndividual && ordenBase ? `Pendiente ${ordenBase.codigo} · WhatsApp` : 'Pendientes por recepcionar · WhatsApp',
      texto: txt,
    })
  }

  return (
    <>
      <Modal
        abierto={abierto}
        onCerrar={onCerrar}
        ancho="xl"
        titulo={
          esModoIndividual && ordenBase
            ? `📦 Reporte de Pendiente por Recepcionar · ${ordenBase.codigo}`
            : '📦 Reporte Dinámico de Pendientes por Recepcionar'
        }
        descripcion={AVISO_WHATSAPP_POR_DEFECTO}
        acciones={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="text-ink/55 text-xs">
              {esModoIndividual && ordenIndividualDinamica && ordenBase ? (
                <>
                  Orden <strong>{ordenBase.codigo}</strong> · Mostrando <strong>{ordenIndividualDinamica.numItems}</strong> de{' '}
                  <strong>{ordenBase.numItems}</strong> ítem(s)
                </>
              ) : (
                <>
                  Incluyendo <strong>{filasActivas.length}</strong> de <strong>{filasNormalizadas.length}</strong> orden(es)
                  {uidsExcluidos.length > 0 ? ` · ${uidsExcluidos.length} excluida(s)` : ''}
                </>
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" onClick={onCerrar}>
                Cerrar
              </Button>
              <Button
                variant="outline"
                icon={<MessageCircle className="h-4 w-4" />}
                disabled={!filasActivas.length}
                onClick={abrirWhatsappGeneral}
              >
                WhatsApp
              </Button>
              <Button
                variant="outline"
                icon={<FileSpreadsheet className="h-4 w-4" />}
                disabled={!filasActivas.length}
                onClick={() => void handleExcel()}
              >
                Excel
              </Button>
              <Button
                icon={<FileText className="h-4 w-4" />}
                disabled={generandoPdf || !filasActivas.length}
                onClick={() => void abrirPdf(filasActivas)}
              >
                {generandoPdf ? 'Generando…' : 'PDF'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="border-ink/12 bg-surface-2 rounded-control border p-3">
              <div className="text-ink/55 text-[11px] font-semibold uppercase">Órdenes pendientes</div>
              <div className="text-ink mt-1 text-lg font-bold">{totales.totalRegistros}</div>
              <div className="text-ink/55 text-xs">
                {totales.totalOc} OC {totales.totalCs > 0 ? `· ${totales.totalCs} CS` : ''}
              </div>
            </div>
            <div className="border-ink/12 bg-surface-2 rounded-control border p-3">
              <div className="text-ink/55 text-[11px] font-semibold uppercase">Ítems y unidades</div>
              <div className="text-ink mt-1 text-lg font-bold">{totales.totalItems} ítems</div>
              <div className="text-ink/55 text-xs">{fmtCant(totales.totalUnidades)} und. por recibir</div>
            </div>
            <div className="border-ink/12 bg-surface-2 rounded-control border p-3">
              <div className="text-ink/55 text-[11px] font-semibold uppercase">Prioridad / Logística</div>
              <div className="text-ink mt-1 text-lg font-bold">{totales.totalUrgentes} urg.</div>
              <div className="text-ink/55 text-xs">{totales.totalDelivery} con Delivery / Carga pesada</div>
            </div>
            <div className="border-ink/12 bg-surface-2 rounded-control border p-3">
              <div className="text-ink/55 text-[11px] font-semibold uppercase">Monto total</div>
              <div className="text-tierra-600 dark:text-tierra-400 mt-1 font-mono text-lg font-bold">
                {totales.totalUsd > 0 ? money(totales.totalUsd) : totales.totalBs > 0 ? `Bs ${fmtCant(totales.totalBs)}` : '$ 0,00'}
              </div>
              {totales.totalUsd > 0 && totales.totalBs > 0 ? (
                <div className="text-ink/55 text-xs">+ Bs {fmtCant(totales.totalBs)}</div>
              ) : null}
            </div>
          </div>

          {esModoIndividual && ordenBase ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  label="Filtrar materiales de esta orden"
                  ocultarEtiqueta
                  sinNormalizar
                  value={busquedaItemsOrden}
                  onChange={(e) => setBusquedaItemsOrden(e.target.value)}
                  placeholder="Buscar por nombre, SKU o unidad…"
                  icon={<Search className="h-4 w-4" />}
                  className="max-w-sm flex-1"
                />
                {busquedaItemsOrden ? (
                  <Button variant="ghost" size="sm" onClick={() => setBusquedaItemsOrden('')}>
                    Limpiar
                  </Button>
                ) : null}
              </div>

              <div className="border-ink/12 overflow-hidden rounded-lg border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-ink/5 text-ink/70 uppercase">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Material / Servicio</th>
                      <th className="px-3 py-2 text-right">Pedido</th>
                      <th className="px-3 py-2 text-right">Recibido</th>
                      <th className="px-3 py-2 text-right">Por recibir</th>
                      <th className="px-3 py-2">Unidad</th>
                      <th className="px-3 py-2 text-right">Subtotal Est.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-ink/10 divide-y">
                    {(ordenIndividualDinamica?.items ?? []).map((it, idx) => (
                      <tr key={`${it.sku}-${idx}`} className="hover:bg-ink/3">
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2 font-mono">{it.sku}</td>
                        <td className="px-3 py-2 font-medium">{it.nombre}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmtCant(it.cantidadPedida)}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmtCant(it.cantidadRecibida)}</td>
                        <td className="text-tierra-600 dark:text-tierra-400 px-3 py-2 text-right font-mono font-bold">
                          {fmtCant(it.cantidadPendiente)}
                        </td>
                        <td className="px-3 py-2">{it.unidad || 'UND'}</td>
                        <td className="px-3 py-2 text-right font-mono">
                          {it.subtotalUsd > 0 ? money(it.subtotalUsd) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <>
              {/* Panel de filtros */}
              <div className="border-ink/12 bg-surface-2 space-y-3 rounded-lg border p-3">
                <div className="flex flex-wrap items-end gap-2.5">
                  <Input
                    label="Buscar"
                    sinNormalizar
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder="Código, proveedor, analista o material…"
                    icon={<Search className="h-4 w-4" />}
                    className="min-w-[210px] flex-1"
                  />
                  <Select
                    label="Tipo"
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as TipoFiltroRecepcion)}
                    opciones={[
                      { valor: 'todos', etiqueta: 'Todos (OC + CS)' },
                      { valor: 'oc', etiqueta: 'Solo Órdenes de Compra (OC)' },
                      { valor: 'cs', etiqueta: 'Solo Servicios (CS)' },
                    ]}
                    className="w-48"
                  />
                  <Select
                    label="Analista"
                    value={analista}
                    onChange={(e) => setAnalista(e.target.value)}
                    vacio="Todos los analistas"
                    opciones={analistasDisponibles}
                    className="w-48"
                  />
                  <div className="flex flex-wrap items-center gap-2 pb-1">
                    <button
                      type="button"
                      onClick={() => setSoloUrgentes((v) => !v)}
                      className={cn(
                        'rounded-control border px-2.5 py-1.5 text-xs font-medium transition',
                        soloUrgentes
                          ? 'border-danger bg-danger/15 text-danger'
                          : 'border-ink/15 text-ink/70 hover:border-ink/30',
                      )}
                    >
                      🚨 Solo urgentes
                    </button>
                    <button
                      type="button"
                      onClick={() => setSoloDelivery((v) => !v)}
                      className={cn(
                        'rounded-control border px-2.5 py-1.5 text-xs font-medium transition',
                        soloDelivery
                          ? 'border-tierra-500 bg-tierra-500/15 text-tierra-700 dark:text-tierra-300'
                          : 'border-ink/15 text-ink/70 hover:border-ink/30',
                      )}
                    >
                      🛵 Con Delivery / Carga
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-2.5 border-t border-black/5 pt-2.5 dark:border-white/10">
                  <div className="flex flex-wrap items-end gap-2">
                    <Select
                      label="Fecha por"
                      value={criterioFecha}
                      onChange={(e) => setCriterioFecha(e.target.value as CriterioFechaPendientes)}
                      opciones={[
                        { valor: 'montada', etiqueta: 'Fecha montada' },
                        { valor: 'pago', etiqueta: 'Fecha de pago' },
                      ]}
                      className="w-40"
                    />
                    <FechaCalendario label="Desde" valor={desde} onCambio={(iso) => { setDesde(iso); setPresetFecha('todos') }} className="w-40" />
                    <FechaCalendario label="Hasta" valor={hasta} onCambio={(iso) => { setHasta(iso); setPresetFecha('todos') }} className="w-40" />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {([
                      ['todos', 'Todas'],
                      ['hoy', 'Hoy'],
                      ['mes', 'Este mes'],
                      ['mesPasado', 'Mes pasado'],
                    ] as const).map(([k, lbl]) => (
                      <Button
                        key={k}
                        size="sm"
                        variant={presetFecha === k ? 'primary' : 'outline'}
                        onClick={() => aplicarPreset(k)}
                      >
                        {lbl}
                      </Button>
                    ))}
                    <Button size="sm" variant="ghost" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={limpiarFiltros}>
                      Limpiar
                    </Button>
                  </div>
                </div>
              </div>

              {/* Tabla interactiva */}
              <div className="border-ink/12 max-h-[46vh] overflow-auto rounded-lg border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-2 text-ink/70 sticky top-0 z-10 border-b uppercase">
                    <tr>
                      <th className="px-2.5 py-2 text-center">Inc.</th>
                      <th className="px-2.5 py-2">Orden</th>
                      <th className="px-2.5 py-2">Montada / Pago</th>
                      <th className="px-2.5 py-2">Analista</th>
                      <th className="px-2.5 py-2">Proveedor</th>
                      <th className="px-2.5 py-2">Ítems</th>
                      <th className="px-2.5 py-2 text-right">Monto</th>
                      <th className="px-2.5 py-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-ink/10 divide-y">
                    {filasConFiltrosBase.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-ink/50 px-4 py-8 text-center">
                          No hay órdenes pendientes con los filtros aplicados.
                        </td>
                      </tr>
                    ) : (
                      filasConFiltrosBase.map((f) => {
                        const incluida = !uidsExcluidos.includes(f.uid)
                        return (
                          <tr key={f.uid} className={cn('hover:bg-ink/3 transition', !incluida && 'opacity-45')}>
                            <td className="px-2.5 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={incluida}
                                onChange={() => toggleExcluido(f.uid)}
                                aria-label={`Incluir ${f.codigo}`}
                              />
                            </td>
                            <td className="px-2.5 py-2">
                              <div className="flex items-center gap-1.5 font-mono font-semibold">
                                <span>{f.codigo}</span>
                                <Chip tone={f.origenCorto === 'CS' ? 'royal' : 'neutral'}>{f.origenCorto}</Chip>
                                {f.urgente ? <Chip tone="danger">Urgente</Chip> : null}
                              </div>
                              <div className="text-ink/55 mt-0.5 text-[11px]">{f.estadoLabel}</div>
                            </td>
                            <td className="px-2.5 py-2">
                              <div>{f.fechaMontadaFmt}</div>
                              <div className="text-ink/55 text-[11px]">
                                {f.fechaPagoFmt} · {f.diasPendiente}d
                              </div>
                            </td>
                            <td className="px-2.5 py-2">{f.analista}</td>
                            <td className="px-2.5 py-2">
                              <div className="max-w-[180px] truncate font-medium" title={f.proveedor}>
                                {f.proveedor}
                              </div>
                              {f.deliveryEstado ? (
                                <div className="text-royal-700 dark:text-royal-300 text-[11px]">{f.deliveryEstado}</div>
                              ) : null}
                            </td>
                            <td className="px-2.5 py-2">
                              <div>
                                {f.numItems} ítem(s) · {fmtCant(f.totalUnidades)} und.
                              </div>
                              <div className="text-ink/55 max-w-[200px] truncate text-[11px]" title={f.itemsResumen}>
                                {f.itemsResumen}
                              </div>
                            </td>
                            <td className="px-2.5 py-2 text-right font-mono font-semibold whitespace-nowrap">
                              {f.moneda === 'Bs' ? `Bs ${fmtCant(f.montoNativo)}` : money(f.montoNativo)}
                            </td>
                            <td className="px-2.5 py-2 text-right whitespace-nowrap">
                              <div className="inline-flex gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  title="Ver PDF individual"
                                  onClick={() => void abrirPdf([f])}
                                >
                                  PDF
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  title="Mensaje WhatsApp individual"
                                  onClick={() =>
                                    setWspModal({
                                      titulo: `Pendiente ${f.codigo} · WhatsApp`,
                                      texto: construirWhatsappDetallePendiente(f, {
                                        empresa: papelEmpresa.razonSocial,
                                        actor,
                                      }),
                                    })
                                  }
                                >
                                  WSP
                                </Button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Visor
        abierto={pdfVisor !== null}
        onCerrar={() => setPdfVisor(null)}
        blob={pdfVisor?.blob ?? null}
        nombreArchivo={pdfVisor?.nombre ?? 'pendientes_recepcion.pdf'}
        titulo="Pendientes por Recepcionar"
      />

      {wspModal ? (
        <ModalWhatsappCompra titulo={wspModal.titulo} texto={wspModal.texto} onCerrar={() => setWspModal(null)} />
      ) : null}
    </>
  )
}
