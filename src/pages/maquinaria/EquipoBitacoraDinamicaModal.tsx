/* ============================================================
   La Cantera · Maquinaria · Reporte Dinámico de Bitácora por Equipo
   Portado desde Golden Touch (`EquipoMovimientosModal.tsx`)
   ============================================================ */

import { useMemo, useState } from 'react'
import { FileSpreadsheet, FileText, MessageCircle, RotateCcw, Search } from 'lucide-react'
import type { HechoDeFicha } from '@/components/Historial'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { FechaCalendario } from '@/components/ui/FechaCalendario'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Segmento } from '@/components/ui/Segmento'
import { Visor } from '@/components/Visor'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import type { Maquina } from '@/lib/api/maquinaria'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { useSesion } from '@/lib/sesion'
import { bajarArchivo } from '@/lib/xlsx'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarBitacoraDinamicaEquipoPdf } from '@/lib/ficha/maquinariaDinamicoPdf'
import {
  construirWhatsappBitacoraMaquina,
  filtrarBitacoraMaquina,
} from '@/lib/maquinaria/reporteFlotaDinamico'
import { ModalWhatsappCompra } from '@/pages/compras/ModalWhatsappCompra'

interface Props {
  abierto: boolean
  onCerrar: () => void
  maquina: Maquina
  hechos: HechoDeFicha[]
  cargando?: boolean
}

export function EquipoBitacoraDinamicaModal({ abierto, onCerrar, maquina, hechos, cargando = false }: Props) {
  const { nombre: yo } = useSesion()
  const { data: empresa } = useEmpresa()
  const papelEmpresa = useMemo(() => empresaDelPapel(empresa), [empresa])

  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [clase, setClase] = useState('')
  const [texto, setTexto] = useState('')
  const [ascendente, setAscendente] = useState(false)
  const [formato, setFormato] = useState<'tabla' | 'ficha'>('tabla')

  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)
  const [generando, setGenerando] = useState<'pdf' | 'excel' | null>(null)
  const [verWhatsapp, setVerWhatsapp] = useState(false)

  const clasesDisponibles = useMemo(() => {
    const s = new Set<string>()
    for (const h of hechos) if (h.clase) s.add(h.clase)
    return Array.from(s)
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map((c) => ({ valor: c, etiqueta: c }))
  }, [hechos])

  const filtrados = useMemo(
    () => filtrarBitacoraMaquina(hechos, { desde, hasta, clase, texto, ascendente }),
    [hechos, desde, hasta, clase, texto, ascendente],
  )

  if (!abierto) return null

  const rangoRapido = (tipo: 'hoy' | 'mes' | '30d' | 'todo') => {
    const hoy = hoyEnCaracas()
    if (tipo === 'todo') {
      setDesde('')
      setHasta('')
    } else if (tipo === 'hoy') {
      setDesde(hoy)
      setHasta(hoy)
    } else if (tipo === 'mes') {
      setDesde(`${hoy.slice(0, 8)}01`)
      setHasta(hoy)
    } else {
      const dt = new Date(`${hoy}T12:00:00Z`)
      dt.setUTCDate(dt.getUTCDate() - 30)
      setDesde(dt.toISOString().slice(0, 10))
      setHasta(hoy)
    }
  }

  const criterio = [
    desde || hasta ? `Fechas: ${desde || '—'} al ${hasta || '—'}` : null,
    clase ? `Clase: ${clase}` : null,
    texto.trim() ? `Búsqueda: «${texto.trim()}»` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const generarPdf = async () => {
    setGenerando('pdf')
    try {
      setPdf(
        await armarBitacoraDinamicaEquipoPdf({
          maquina,
          hechos: filtrados,
          formato,
          desde,
          hasta,
          criterio,
          empresa: papelEmpresa,
          emitidoPor: yo ?? '',
        }),
      )
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo generar el PDF de bitácora'), 'error')
    } finally {
      setGenerando(null)
    }
  }

  const generarExcel = async () => {
    if (!filtrados.length) return toast('No hay movimientos para exportar.', 'warning')
    setGenerando('excel')
    try {
      const ExcelJS = await import('exceljs')
      const wb = new ExcelJS.Workbook()
      wb.creator = papelEmpresa.razonSocial
      const wsEq = wb.addWorksheet('Equipo')
      wsEq.columns = [{ width: 22 }, { width: 38 }]
      wsEq.addRow(['Código', maquina.codigo])
      wsEq.addRow(['Nombre', maquina.nombre])
      wsEq.addRow(['Tipo', maquina.tipo])
      wsEq.addRow(['Marca / Modelo', [maquina.marca, maquina.modelo].filter(Boolean).join(' ') || '—'])
      wsEq.addRow(['Horómetro actual', maquina.horometro_actual ?? '—'])
      wsEq.addRow(['Movimientos exportados', filtrados.length])

      const wsMov = wb.addWorksheet('Bitácora')
      wsMov.columns = [
        { header: 'Fecha', key: 'fecha', width: 14 },
        { header: 'Tipo', key: 'clase', width: 20 },
        { header: 'Evento', key: 'titulo', width: 28 },
        { header: 'Detalle', key: 'detalle', width: 40 },
        { header: 'Cantidad', key: 'cantidad', width: 12 },
        { header: 'Unidad', key: 'unidad', width: 10 },
        { header: 'Lugar', key: 'lugar', width: 22 },
        { header: 'Persona', key: 'persona', width: 22 },
        { header: 'Documento', key: 'doc', width: 18 },
      ]
      const h = wsMov.getRow(1)
      h.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C2F1F' } }
      for (const r of filtrados) {
        wsMov.addRow({
          fecha: r.fecha,
          clase: r.clase,
          titulo: r.titulo,
          detalle: r.detalle ?? '',
          cantidad: r.cantidad ?? '',
          unidad: r.unidad ?? '',
          lugar: r.lugar ?? '',
          persona: r.persona ?? '',
          doc: r.documento ?? '',
        })
      }
      const buf = await wb.xlsx.writeBuffer()
      bajarArchivo(
        new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `Bitacora_${maquina.codigo.replace(/[^A-Za-z0-9_-]/g, '_')}.xlsx`,
      )
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo exportar Excel'), 'error')
    } finally {
      setGenerando(null)
    }
  }

  const generarCsv = () => {
    if (!filtrados.length) return toast('No hay movimientos para exportar.', 'warning')
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const header = ['Fecha', 'Clase', 'Título', 'Detalle', 'Cantidad', 'Unidad', 'Lugar', 'Persona', 'Documento']
      .map(esc)
      .join(',')
    const rows = filtrados.map((r) =>
      [r.fecha, r.clase, r.titulo, r.detalle ?? '', r.cantidad ?? '', r.unidad ?? '', r.lugar ?? '', r.persona ?? '', r.documento ?? '']
        .map(esc)
        .join(','),
    )
    bajarArchivo(
      new Blob(['\uFEFF' + [header, ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8;' }),
      `Bitacora_${maquina.codigo.replace(/[^A-Za-z0-9_-]/g, '_')}.csv`,
    )
  }

  return (
    <>
      <Modal
        abierto={abierto}
        onCerrar={onCerrar}
        ancho="xl"
        titulo={`📊 Bitácora Dinámica · ${maquina.codigo} ${maquina.nombre}`}
        descripcion="Filtra los movimientos, lecturas de horómetro, combustible y pasos por taller de este equipo."
        acciones={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="text-ink/55 text-xs">
              {cargando ? 'Cargando…' : `${filtrados.length} de ${hechos.length} registro(s)`}
            </span>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={onCerrar}>
                Cerrar
              </Button>
              <Button
                variant="outline"
                icon={<MessageCircle className="h-4 w-4" />}
                disabled={!filtrados.length}
                onClick={() => setVerWhatsapp(true)}
              >
                WhatsApp
              </Button>
              <Button variant="outline" disabled={!filtrados.length} onClick={generarCsv}>
                CSV
              </Button>
              <Button
                variant="outline"
                icon={<FileSpreadsheet className="h-4 w-4" />}
                disabled={generando === 'excel' || !filtrados.length}
                onClick={() => void generarExcel()}
              >
                {generando === 'excel' ? 'Generando…' : 'Excel'}
              </Button>
              <Button
                icon={<FileText className="h-4 w-4" />}
                disabled={generando === 'pdf' || cargando}
                onClick={() => void generarPdf()}
              >
                {generando === 'pdf' ? 'Generando…' : 'PDF'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="border-ink/12 bg-surface-2 flex flex-wrap items-end justify-between gap-2.5 rounded-lg border p-3">
            <div className="flex flex-wrap items-end gap-2">
              <FechaCalendario label="Desde" valor={desde} onCambio={setDesde} className="w-40" />
              <FechaCalendario label="Hasta" valor={hasta} onCambio={setHasta} className="w-40" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={() => rangoRapido('hoy')}>Hoy</Button>
              <Button size="sm" variant="outline" onClick={() => rangoRapido('mes')}>Este mes</Button>
              <Button size="sm" variant="outline" onClick={() => rangoRapido('30d')}>30 días</Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => {
                  setDesde('')
                  setHasta('')
                  setClase('')
                  setTexto('')
                }}
              >
                Limpiar
              </Button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <Input
              label="Buscar"
              sinNormalizar
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Título, detalle, documento…"
              icon={<Search className="h-4 w-4" />}
            />
            <Select
              label="Tipo de hecho"
              vacio="Todos"
              value={clase}
              onChange={(e) => setClase(e.target.value)}
              opciones={clasesDisponibles}
            />
            <div>
              <span className="text-ink/75 mb-1.5 block text-sm font-medium">Vista PDF</span>
              <Segmento
                valor={formato}
                onCambio={(v) => setFormato(v as 'tabla' | 'ficha')}
                opciones={[
                  { valor: 'tabla', etiqueta: 'Tabla' },
                  { valor: 'ficha', etiqueta: 'Ficha técnica' },
                ]}
              />
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              className="text-tierra-600 text-xs hover:underline"
              onClick={() => setAscendente((v) => !v)}
            >
              Orden: {ascendente ? 'Más antiguos primero ↑' : 'Más recientes primero ↓'}
            </button>
          </div>

          <div className="border-ink/12 max-h-[45vh] overflow-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-2 text-ink/70 sticky top-0 border-b uppercase">
                <tr>
                  <th className="px-2.5 py-2">Fecha</th>
                  <th className="px-2.5 py-2">Tipo</th>
                  <th className="px-2.5 py-2">Evento</th>
                  <th className="px-2.5 py-2">Detalle</th>
                  <th className="px-2.5 py-2 text-right">Cantidad</th>
                  <th className="px-2.5 py-2">Lugar / Persona</th>
                </tr>
              </thead>
              <tbody className="divide-ink/10 divide-y">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-ink/50 px-4 py-8 text-center">
                      No hay hechos que coincidan con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((h, i) => (
                    <tr key={`${h.cuando}-${i}`} className="hover:bg-ink/3">
                      <td className="px-2.5 py-2 whitespace-nowrap font-mono">{h.fecha}</td>
                      <td className="px-2.5 py-2">{h.clase}</td>
                      <td className="px-2.5 py-2 font-medium">{h.titulo}</td>
                      <td className="px-2.5 py-2 text-ink/75">{h.detalle || '—'}</td>
                      <td className="px-2.5 py-2 text-right font-mono">
                        {h.cantidad != null ? `${Number(h.cantidad).toLocaleString('es-VE')} ${h.unidad ?? ''}`.trim() : '—'}
                      </td>
                      <td className="px-2.5 py-2 text-ink/70">
                        {[h.lugar, h.persona].filter(Boolean).join(' · ') || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <Visor
        abierto={pdf !== null}
        onCerrar={() => setPdf(null)}
        blob={pdf?.blob ?? null}
        nombreArchivo={pdf?.nombre ?? `Bitacora_${maquina.codigo}.pdf`}
        titulo={`Bitácora · ${maquina.codigo}`}
      />

      {verWhatsapp ? (
        <ModalWhatsappCompra
          titulo={`Bitácora ${maquina.codigo} · WhatsApp`}
          texto={construirWhatsappBitacoraMaquina(
            maquina,
            filtrados,
            { desde, hasta, clase, texto, ascendente },
            { empresa: papelEmpresa.razonSocial, actor: yo },
          )}
          onCerrar={() => setVerWhatsapp(false)}
        />
      ) : null}
    </>
  )
}
