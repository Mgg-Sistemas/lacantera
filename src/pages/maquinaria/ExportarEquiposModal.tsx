/* ============================================================
   La Cantera · Maquinaria · Modal Reporte Dinámico de Flota y Equipos
   Portado y adaptado desde Golden Touch (`ExportarEquiposModal.tsx`)
   ============================================================ */

import { useMemo, useState } from 'react'
import { FileSpreadsheet, FileText, LayoutGrid, MessageCircle, RotateCcw, Search, Table2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Visor } from '@/components/Visor'
import { cn } from '@/lib/cn'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import type { Propietario } from '@/lib/api/inventario'
import type { Maquina, Semaforo } from '@/lib/api/maquinaria'
import { useSesion } from '@/lib/sesion'
import { bajarArchivo } from '@/lib/xlsx'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import { LA_CASA } from '@/lib/deQuien'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarReporteFlotaDinamicoPdf } from '@/lib/ficha/maquinariaDinamicoPdf'
import {
  AGRUPACIONES_RESUMEN_FLOTA,
  CAMPOS_EQUIPO_LC,
  CAMPOS_POR_DEFECTO_EQUIPOS,
  agruparFlotaDinamica,
  camposElegidosEquipos,
  construirWhatsappFlota,
  etiquetaClaseMaquina,
  etiquetaEstadoMaquina,
  etiquetaTipoMaquina,
  filtrarFlotaDinamica,
  generarResumenFlota,
  orientacionFinalFlota,
  resolverNombreDuenoFn,
  type AgrupacionResumenFlota,
  type ModoAgrupacionEquipos,
  type OrientacionHojaFlota,
} from '@/lib/maquinaria/reporteFlotaDinamico'
import { ModalWhatsappCompra } from '@/pages/compras/ModalWhatsappCompra'

interface Props {
  abierto: boolean
  onCerrar: () => void
  maquinas: Maquina[]
  propietarios: Propietario[]
}

function MultiFiltroChips({
  titulo,
  opciones,
  seleccion,
  onCambio,
}: {
  titulo: string
  opciones: Array<{ valor: string; etiqueta: string; cant: number }>
  seleccion: string[]
  onCambio: (v: string[]) => void
}) {
  const [busq, setBusq] = useState('')
  const filtradas = useMemo(() => {
    const q = busq.trim().toLowerCase()
    return q ? opciones.filter((o) => o.etiqueta.toLowerCase().includes(q)) : opciones
  }, [opciones, busq])

  const toggle = (v: string) => {
    onCambio(seleccion.includes(v) ? seleccion.filter((x) => x !== v) : [...seleccion, v])
  }

  return (
    <div className="border-ink/12 bg-surface rounded-lg border p-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-ink/75 text-xs font-semibold">{titulo}</span>
        {seleccion.length > 0 ? (
          <button type="button" className="text-tierra-600 text-[11px] hover:underline" onClick={() => onCambio([])}>
            Todos ({opciones.length})
          </button>
        ) : (
          <span className="text-ink/45 text-[11px]">Todos ({opciones.length})</span>
        )}
      </div>
      {opciones.length > 6 ? (
        <input
          type="search"
          value={busq}
          onChange={(e) => setBusq(e.target.value)}
          placeholder="Buscar…"
          className="border-ink/15 bg-canvas text-ink mb-1.5 w-full rounded border px-2 py-1 text-xs focus:outline-none"
        />
      ) : null}
      <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
        {filtradas.map((o) => {
          const act = seleccion.includes(o.valor)
          return (
            <button
              key={o.valor}
              type="button"
              onClick={() => toggle(o.valor)}
              className={cn(
                'rounded-md border px-2 py-0.5 text-[11px] font-medium transition',
                act
                  ? 'border-tierra-500 bg-tierra-500/15 text-tierra-700 dark:text-tierra-300'
                  : 'border-ink/12 text-ink/70 hover:bg-ink/5',
              )}
            >
              {o.etiqueta} ({o.cant})
            </button>
          )
        })}
      </div>
    </div>
  )
}

async function descargarEquiposExcel(args: {
  maquinas: Maquina[]
  columnas: string[]
  agruparPor: ModoAgrupacionEquipos
  resumenActivo: boolean
  resumenPor: AgrupacionResumenFlota
  soloResumen: boolean
  propietarios: Propietario[]
  empresaNombre: string
}): Promise<void> {
  const ExcelJS = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = args.empresaNombre
  wb.created = new Date()

  const nombreDueno = resolverNombreDuenoFn(args.propietarios)

  if (args.resumenActivo) {
    const res = generarResumenFlota(args.maquinas, args.resumenPor, args.propietarios)
    const wsRes = wb.addWorksheet('Resumen de Flota')
    wsRes.columns = [{ width: 32 }, { width: 14 }, { width: 14 }, { width: 42 }]
    wsRes.addRow([args.empresaNombre.toUpperCase(), 'RESUMEN EJECUTIVO DE FLOTA'])
    wsRes.getRow(1).font = { bold: true, color: { argb: 'FF8C2F1F' }, size: 12 }
    wsRes.addRow(['Total equipos', res.total, '', `Agrupado por ${res.etiquetaAgrupacion}`])
    wsRes.addRow([
      'Semáforo mantenimiento',
      `Bloq: ${res.porSemaforo.BLOQUEANTE}`,
      `Alarma: ${res.porSemaforo.ALARMA}`,
      `Aviso: ${res.porSemaforo.AVISO} · OK: ${res.porSemaforo.OK}`,
    ])
    wsRes.addRow([])
    const h = wsRes.addRow([res.etiquetaAgrupacion, 'Cantidad', '% Flota', 'Desglose'])
    h.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }
    for (const g of res.grupos) {
      wsRes.addRow([
        g.etiqueta,
        g.cantidad,
        `${g.porcentaje}%`,
        g.desglose.map((d) => `${d.etiqueta} (${d.cantidad})`).join(' · '),
      ])
    }
  }

  if (!args.soloResumen) {
    const campos = camposElegidosEquipos(args.columnas)
    const grupos = agruparFlotaDinamica(args.maquinas, args.agruparPor, args.propietarios)
    const ws = wb.addWorksheet('Equipos')
    ws.columns = [
      { header: '#', key: '_n', width: 6 },
      ...campos.map((c) => ({ header: c.etiqueta, key: c.clave, width: Math.max(12, c.anchoExcel) })),
    ]
    const h = ws.getRow(1)
    h.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }

    let rowIdx = 1
    for (const [grupoNombre, lista] of grupos) {
      if (args.agruparPor !== 'ninguno' && grupos.size > 1) {
        const gr = ws.addRow([grupoNombre, `${lista.length} equipo(s)`])
        gr.font = { bold: true, color: { argb: 'FF4F3A2C' } }
        gr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F4F1' } }
      }
      for (const m of lista) {
        const obj: Record<string, unknown> = { _n: rowIdx++ }
        for (const c of campos) obj[c.clave] = c.valor(m, { nombreDueno })
        ws.addRow(obj)
      }
    }
  }

  const buf = await wb.xlsx.writeBuffer()
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' })
  bajarArchivo(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `Flota_Maquinaria_${hoy}.xlsx`,
  )
}

export function ExportarEquiposModal({ abierto, onCerrar, maquinas, propietarios }: Props) {
  const { nombre: yo } = useSesion()
  const { data: empresa } = useEmpresa()
  const papelEmpresa = useMemo(() => empresaDelPapel(empresa), [empresa])
  const nombreDueno = useMemo(() => resolverNombreDuenoFn(propietarios), [propietarios])

  const [texto, setTexto] = useState('')
  const [duenosSel, setDuenosSel] = useState<string[]>([])
  const [clasesSel, setClasesSel] = useState<string[]>([])
  const [tiposSel, setTiposSel] = useState<string[]>([])
  const [estadosSel, setEstadosSel] = useState<string[]>([])
  const [semaforosSel, setSemaforosSel] = useState<Semaforo[]>([])
  const [almacenesSel, setAlmacenesSel] = useState<string[]>([])
  const [incluirDesincorporadas, setIncluirDesincorporadas] = useState(false)
  const [soloPendientes, setSoloPendientes] = useState(false)

  const [agruparPor, setAgruparPor] = useState<ModoAgrupacionEquipos>('propietario')
  const [columnas, setColumnas] = useState<string[]>(CAMPOS_POR_DEFECTO_EQUIPOS)
  const [formatoPresentacion, setFormatoPresentacion] = useState<'tabla' | 'fichas'>('tabla')
  const [orientacion, setOrientacion] = useState<OrientacionHojaFlota>('auto')

  const [resumenActivo, setResumenActivo] = useState(true)
  const [resumenPor, setResumenPor] = useState<AgrupacionResumenFlota>('tipo')
  const [soloResumen, setSoloResumen] = useState(false)

  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)
  const [generando, setGenerando] = useState<'pdf' | 'excel' | null>(null)
  const [verWhatsapp, setVerWhatsapp] = useState(false)

  const catalogos = useMemo(() => {
    const contar = (xs: string[]) => {
      const m = new Map<string, number>()
      for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
      return [...m.entries()].sort((a, b) => b[1] - a[1])
    }
    const base = incluirDesincorporadas ? maquinas : maquinas.filter((m) => m.en_la_flota)
    return {
      duenos: contar(base.map((m) => m.propietario ?? LA_CASA)).map(([v, cant]) => ({
        valor: v,
        etiqueta: nombreDueno(v),
        cant,
      })),
      clases: contar(base.map((m) => m.clase ?? 'MAQUINA')).map(([v, cant]) => ({
        valor: v,
        etiqueta: etiquetaClaseMaquina(v as Maquina['clase']),
        cant,
      })),
      tipos: contar(base.map((m) => m.tipo)).map(([v, cant]) => ({
        valor: v,
        etiqueta: etiquetaTipoMaquina(v),
        cant,
      })),
      estados: contar(maquinas.map((m) => m.estado)).map(([v, cant]) => ({
        valor: v,
        etiqueta: etiquetaEstadoMaquina(v as Maquina['estado']),
        cant,
      })),
      almacenes: contar(base.map((m) => (m.almacen ?? '').trim() || 'SIN UBICACIÓN')).map(([v, cant]) => ({
        valor: v,
        etiqueta: v,
        cant,
      })),
    }
  }, [maquinas, incluirDesincorporadas, nombreDueno])

  const filtradas = useMemo(
    () =>
      filtrarFlotaDinamica(maquinas, {
        texto,
        duenosSel,
        clasesSel,
        tiposSel,
        estadosSel,
        semaforosSel,
        almacenesSel,
        incluirDesincorporadas,
        soloPendientes,
      }),
    [
      maquinas,
      texto,
      duenosSel,
      clasesSel,
      tiposSel,
      estadosSel,
      semaforosSel,
      almacenesSel,
      incluirDesincorporadas,
      soloPendientes,
    ],
  )

  const resumen = useMemo(
    () => generarResumenFlota(filtradas, resumenPor, propietarios),
    [filtradas, resumenPor, propietarios],
  )

  if (!abierto) return null

  const criterioEnPalabras = () => {
    const p: string[] = []
    if (duenosSel.length) p.push(`Propietarios (${duenosSel.length})`)
    if (clasesSel.length) p.push(`Clases (${clasesSel.length})`)
    if (tiposSel.length) p.push(`Tipos (${tiposSel.length})`)
    if (estadosSel.length) p.push(`Estados (${estadosSel.length})`)
    if (almacenesSel.length) p.push(`Ubicaciones (${almacenesSel.length})`)
    if (semaforosSel.length) p.push(`Semáforo: ${semaforosSel.join(', ')}`)
    if (soloPendientes) p.push('Solo con alertas/averías')
    if (texto.trim()) p.push(`Búsqueda: «${texto.trim()}»`)
    return p.join(' · ') || 'Toda la flota activa'
  }

  const toggleCol = (clave: string) => {
    setColumnas((prev) =>
      prev.includes(clave) ? (prev.length > 1 ? prev.filter((x) => x !== clave) : prev) : [...prev, clave],
    )
  }

  const restablecer = () => {
    setTexto('')
    setDuenosSel([])
    setClasesSel([])
    setTiposSel([])
    setEstadosSel([])
    setSemaforosSel([])
    setAlmacenesSel([])
    setIncluirDesincorporadas(false)
    setSoloPendientes(false)
    setAgruparPor('propietario')
    setColumnas(CAMPOS_POR_DEFECTO_EQUIPOS)
    setFormatoPresentacion('tabla')
    setOrientacion('auto')
    setResumenActivo(true)
    setResumenPor('tipo')
    setSoloResumen(false)
  }

  const generarPdf = async () => {
    if (!filtradas.length) return toast('No hay equipos que coincidan con los filtros.', 'warning')
    setGenerando('pdf')
    try {
      const archivo = await armarReporteFlotaDinamicoPdf({
        maquinas: filtradas,
        columnasClaves: columnas,
        agruparPor,
        orientacion,
        formatoPresentacion,
        resumen: { activo: resumenActivo, agruparPor: resumenPor, soloResumen },
        propietarios,
        criterio: criterioEnPalabras(),
        empresa: papelEmpresa,
        emitidoPor: yo ?? '',
      })
      setPdf(archivo)
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo generar el PDF de flota'), 'error')
    } finally {
      setGenerando(null)
    }
  }

  const generarExcel = async () => {
    if (!filtradas.length) return toast('No hay equipos que coincidan con los filtros.', 'warning')
    setGenerando('excel')
    try {
      await descargarEquiposExcel({
        maquinas: filtradas,
        columnas,
        agruparPor,
        resumenActivo,
        resumenPor,
        soloResumen,
        propietarios,
        empresaNombre: papelEmpresa.razonSocial,
      })
      toast('Excel de flota descargado.', 'success')
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo generar el Excel'), 'error')
    } finally {
      setGenerando(null)
    }
  }

  const generarCsv = () => {
    if (!filtradas.length) return toast('No hay equipos que coincidan con los filtros.', 'warning')
    const campos = camposElegidosEquipos(columnas)
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const header = campos.map((c) => esc(c.etiqueta)).join(',')
    const rows = filtradas.map((m) => campos.map((c) => esc(c.valor(m, { nombreDueno }))).join(','))
    const blob = new Blob(['\uFEFF' + [header, ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8;' })
    const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' })
    bajarArchivo(blob, `Flota_Maquinaria_${hoy}.csv`)
  }

  const camposVista = camposElegidosEquipos(columnas)

  return (
    <>
      <Modal
        abierto={abierto}
        onCerrar={onCerrar}
        ancho="xl"
        titulo="🚜 Reporte Dinámico de Maquinaria y Flota"
        descripcion="Combina múltiples filtros por propietario, clase, tipo puntual, estado o ubicación y arma resúmenes ejecutivos, tablas o fichas."
        acciones={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="text-ink/60 text-xs">
              <strong>{filtradas.length}</strong> de <strong>{maquinas.length}</strong> equipo(s) ·{' '}
              {orientacionFinalFlota(columnas, orientacion) === 'landscape' ? 'PDF Horizontal' : 'PDF Vertical'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" onClick={onCerrar}>
                Cerrar
              </Button>
              <Button
                variant="outline"
                icon={<MessageCircle className="h-4 w-4" />}
                disabled={!filtradas.length}
                onClick={() => setVerWhatsapp(true)}
              >
                WhatsApp
              </Button>
              <Button variant="outline" disabled={!filtradas.length} onClick={generarCsv}>
                CSV
              </Button>
              <Button
                variant="outline"
                icon={<FileSpreadsheet className="h-4 w-4" />}
                disabled={generando === 'excel' || !filtradas.length}
                onClick={() => void generarExcel()}
              >
                {generando === 'excel' ? 'Generando…' : 'Excel'}
              </Button>
              <Button
                icon={<FileText className="h-4 w-4" />}
                disabled={generando === 'pdf' || !filtradas.length}
                onClick={() => void generarPdf()}
              >
                {generando === 'pdf' ? 'Generando…' : 'PDF'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Búsqueda y filtros rápidos */}
          <div className="border-ink/12 bg-surface-2 space-y-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <Input
                label="Buscar equipo"
                sinNormalizar
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Código, nombre, marca, modelo, serial o operador…"
                icon={<Search className="h-4 w-4" />}
                className="min-w-[240px] flex-1"
              />
              <div className="flex flex-wrap items-center gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => setSoloPendientes((v) => !v)}
                  className={cn(
                    'rounded-control border px-2.5 py-1.5 text-xs font-medium',
                    soloPendientes
                      ? 'border-danger bg-danger/15 text-danger'
                      : 'border-ink/15 text-ink/70 hover:bg-ink/5',
                  )}
                >
                  🚨 Solo alertas / averías
                </button>
                <button
                  type="button"
                  onClick={() => setIncluirDesincorporadas((v) => !v)}
                  className={cn(
                    'rounded-control border px-2.5 py-1.5 text-xs font-medium',
                    incluirDesincorporadas
                      ? 'border-tierra-500 bg-tierra-500/15 text-tierra-700 dark:text-tierra-300'
                      : 'border-ink/15 text-ink/70 hover:bg-ink/5',
                  )}
                >
                  Incluir desincorporadas
                </button>
                <Button size="sm" variant="ghost" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={restablecer}>
                  Limpiar
                </Button>
              </div>
            </div>

            <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              <MultiFiltroChips titulo="Propietario" opciones={catalogos.duenos} seleccion={duenosSel} onCambio={setDuenosSel} />
              <MultiFiltroChips titulo="Clase" opciones={catalogos.clases} seleccion={clasesSel} onCambio={setClasesSel} />
              <MultiFiltroChips titulo="Tipo puntual" opciones={catalogos.tipos} seleccion={tiposSel} onCambio={setTiposSel} />
              <MultiFiltroChips titulo="Estado" opciones={catalogos.estados} seleccion={estadosSel} onCambio={setEstadosSel} />
              <MultiFiltroChips titulo="Ubicación / Almacén" opciones={catalogos.almacenes} seleccion={almacenesSel} onCambio={setAlmacenesSel} />
              <div className="border-ink/12 bg-surface rounded-lg border p-2.5">
                <span className="text-ink/75 mb-1.5 block text-xs font-semibold">Semáforo de mantenimiento</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['BLOQUEANTE', 'ALARMA', 'AVISO', 'OK'] as Semaforo[]).map((sem) => {
                    const act = semaforosSel.includes(sem)
                    return (
                      <button
                        key={sem}
                        type="button"
                        onClick={() =>
                          setSemaforosSel((prev) => (act ? prev.filter((x) => x !== sem) : [...prev, sem]))
                        }
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                          act
                            ? 'border-tierra-500 bg-tierra-500/15 text-tierra-700 dark:text-tierra-300'
                            : 'border-ink/12 text-ink/70 hover:bg-ink/5',
                        )}
                      >
                        {sem}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Resumen de flota y presentación */}
          <div className="border-ink/12 bg-surface-2 grid gap-3 rounded-lg border p-3 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-ink/85 flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={resumenActivo}
                    onChange={(e) => setResumenActivo(e.target.checked)}
                  />
                  Incluir tarjetas de Resumen de Flota (PDF / Excel)
                </label>
                {resumenActivo ? (
                  <label className="text-ink/65 flex cursor-pointer items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={soloResumen}
                      onChange={(e) => setSoloResumen(e.target.checked)}
                    />
                    Solo resumen
                  </label>
                ) : null}
              </div>
              {resumenActivo ? (
                <Select
                  label="Agrupar resumen por"
                  value={resumenPor}
                  onChange={(e) => setResumenPor(e.target.value as AgrupacionResumenFlota)}
                  opciones={AGRUPACIONES_RESUMEN_FLOTA.map((g) => ({ valor: g.id, etiqueta: g.label }))}
                />
              ) : null}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <Select
                label="Agrupar listado por"
                value={agruparPor}
                onChange={(e) => setAgruparPor(e.target.value as ModoAgrupacionEquipos)}
                opciones={[
                  { valor: 'propietario', etiqueta: 'Propietario' },
                  { valor: 'almacen', etiqueta: 'Ubicación / Almacén' },
                  { valor: 'clase', etiqueta: 'Clase' },
                  { valor: 'estado', etiqueta: 'Estado' },
                  { valor: 'ninguno', etiqueta: 'Lista continua' },
                ]}
              />
              <Select
                label="Orientación PDF"
                value={orientacion}
                onChange={(e) => setOrientacion(e.target.value as OrientacionHojaFlota)}
                opciones={[
                  { valor: 'auto', etiqueta: 'Automática' },
                  { valor: 'landscape', etiqueta: 'Horizontal' },
                  { valor: 'portrait', etiqueta: 'Vertical' },
                ]}
              />
            </div>
          </div>

          {/* Tarjetas rápidas de resumen vivo */}
          {resumenActivo ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {resumen.grupos.slice(0, 4).map((g) => (
                <div key={g.clave} className="border-ink/12 bg-surface rounded-lg border p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-ink truncate text-xs font-bold">{g.etiqueta}</span>
                    <span className="text-tierra-600 dark:text-tierra-400 font-mono text-xs font-bold">
                      {g.cantidad}
                    </span>
                  </div>
                  <div className="text-ink/55 mt-1 truncate text-[11px]">
                    {g.desglose.slice(0, 3).map((d) => `${d.etiqueta} (${d.cantidad})`).join(' · ') || '—'}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Columnas y formato */}
          {!soloResumen ? (
            <div className="border-ink/12 rounded-lg border p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink/80 text-xs font-semibold">Columnas y formato del listado</span>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="border-ink/15 inline-flex overflow-hidden rounded-md border text-xs">
                    <button
                      type="button"
                      onClick={() => setFormatoPresentacion('tabla')}
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 font-medium',
                        formatoPresentacion === 'tabla' ? 'bg-tierra-600 text-white' : 'text-ink/70 hover:bg-ink/5',
                      )}
                    >
                      <Table2 className="size-3.5" />
                      Tabla
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormatoPresentacion('fichas')}
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 font-medium',
                        formatoPresentacion === 'fichas' ? 'bg-tierra-600 text-white' : 'text-ink/70 hover:bg-ink/5',
                      )}
                    >
                      <LayoutGrid className="size-3.5" />
                      Fichas
                    </button>
                  </div>
                  <button
                    type="button"
                    className="text-tierra-600 text-xs hover:underline"
                    onClick={() => setColumnas(CAMPOS_POR_DEFECTO_EQUIPOS)}
                  >
                    Principales
                  </button>
                  <button
                    type="button"
                    className="text-ink/60 text-xs hover:underline"
                    onClick={() => setColumnas(CAMPOS_EQUIPO_LC.map((c) => c.clave))}
                  >
                    Todas
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CAMPOS_EQUIPO_LC.map((c) => {
                  const act = columnas.includes(c.clave)
                  return (
                    <button
                      key={c.clave}
                      type="button"
                      onClick={() => toggleCol(c.clave)}
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-xs',
                        act
                          ? 'border-tierra-500 bg-tierra-500/15 text-tierra-700 dark:text-tierra-300 font-medium'
                          : 'border-ink/12 text-ink/55 hover:bg-ink/5',
                      )}
                    >
                      {act ? '✓ ' : ''}
                      {c.etiqueta}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {/* Vista previa rápida */}
          {!soloResumen && filtradas.length > 0 ? (
            <div className="border-ink/12 max-h-56 overflow-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-2 text-ink/65 sticky top-0 border-b uppercase">
                  <tr>
                    {camposVista.map((c) => (
                      <th key={c.clave} className={cn('px-2.5 py-1.5 font-semibold', c.alineacion === 'right' && 'text-right')}>
                        {c.etiqueta}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-ink/10 divide-y">
                  {filtradas.slice(0, 8).map((m) => (
                    <tr key={m.id}>
                      {camposVista.map((c) => (
                        <td key={c.clave} className={cn('px-2.5 py-1.5', c.alineacion === 'right' && 'text-right font-mono')}>
                          {String(c.valor(m, { nombreDueno }))}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtradas.length > 8 ? (
                <div className="text-ink/50 border-t px-2.5 py-1 text-[11px]">
                  Mostrando 8 de {filtradas.length} equipos en la vista previa.
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </Modal>

      <Visor
        abierto={pdf !== null}
        onCerrar={() => setPdf(null)}
        blob={pdf?.blob ?? null}
        nombreArchivo={pdf?.nombre ?? 'Flota_Maquinaria.pdf'}
        titulo="Flota de Maquinaria"
      />

      {verWhatsapp ? (
        <ModalWhatsappCompra
          titulo="Resumen de Flota · WhatsApp"
          texto={construirWhatsappFlota(filtradas, resumen, {
            empresa: papelEmpresa.razonSocial,
            actor: yo,
            criterio: criterioEnPalabras(),
          })}
          onCerrar={() => setVerWhatsapp(false)}
        />
      ) : null}
    </>
  )
}
