import { useMemo, useState } from 'react'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { Visor } from '@/components/Visor'
import { Button } from '@/components/ui/Button'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'
import { useReporteDeStock } from '@/lib/api/almacenTelefono'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { esContainer, type Almacen as Sitio, type Existencia } from '@/lib/api/inventario'
import { detalleDeDueno, esAjeno } from '@/lib/deQuien'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { mensajeStock } from '@/lib/ficha/inventarioWhatsapp'
import { armarReporteAlmacen, hojaReporteAlmacen } from '@/lib/ficha/reporteAlmacen'
import { bajarArchivo, escribirXlsx } from '@/lib/xlsx'
import { renglonesDeReporte } from '../almacenes/comun'
import { fechasMal, rangoDe } from './comun'
import { CabeceraDePaso, CompartirWhatsapp, RangoDeFechas } from './piezas'

/*
  REPORTE DE STOCK DEL ALMACÉN (móvil / tablet)

  Incluye:
  - Resumen por fechas listo para WhatsApp (`reporte_de_stock`), y
  - Reporte propio del almacén en PDF y Excel (`armarReporteAlmacen` / `hojaReporteAlmacen`).
*/

export function ReporteStock({
  almacen,
  existencias = [],
  quien,
  empresa,
  etiquetaCategoria,
  onVolver,
}: {
  almacen: Sitio
  existencias?: Existencia[]
  quien: string
  empresa: string
  etiquetaCategoria: (codigo: string) => string
  onVolver: () => void
}) {
  const [rango, setRango] = useState(() => rangoDe('mes'))
  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)
  const [armando, setArmando] = useState(false)
  const { data: empresaObj } = useEmpresa()

  const mal = fechasMal(rango.desde, rango.hasta)
  const reporte = useReporteDeStock(almacen.id, rango.desde, rango.hasta, !mal)

  const renglones = useMemo(
    () => renglonesDeReporte(existencias.filter((e) => e.almacen_id === almacen.id), etiquetaCategoria),
    [existencias, almacen.id, etiquetaCategoria],
  )

  const texto = useMemo(() => {
    if (!reporte.data) return ''
    const filas = reporte.data
      .map((f) => ({
        nombre: f.nombre,
        categoria: etiquetaCategoria(f.categoria),
        unidad: f.unidad,
        cierre: Number(f.cierre) || 0,
        entradas: Number(f.entradas) || 0,
        salidas: Number(f.salidas) || 0,
      }))
      .sort((a, b) => a.categoria.localeCompare(b.categoria, 'es') || a.nombre.localeCompare(b.nombre, 'es'))
    return mensajeStock({ almacen: almacen.nombre, empresa, desde: rango.desde, hasta: rango.hasta, filas, quien })
  }, [reporte.data, etiquetaCategoria, almacen.nombre, empresa, rango, quien])

  const abrirPdfAlmacen = async () => {
    if (renglones.length === 0) return toast('Este almacén no tiene productos con existencia', 'warning')
    setArmando(true)
    try {
      setPdf(
        await armarReporteAlmacen({
          almacen: almacen.nombre,
          codigoAlmacen: almacen.codigo,
          propietario: esAjeno(almacen.propietario) ? detalleDeDueno(almacen.propietario) : 'La Cantera',
          esIndependiente: esAjeno(almacen.propietario) || esContainer(almacen.tipo),
          renglones,
          empresa: empresaDelPapel(empresaObj),
          emitidoPor: quien,
          momento: new Date(),
        }),
      )
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo armar el PDF'), 'error')
    } finally {
      setArmando(false)
    }
  }

  const bajarExcelAlmacen = () => {
    if (renglones.length === 0) return toast('Este almacén no tiene productos con existencia', 'warning')
    bajarArchivo(
      escribirXlsx(hojaReporteAlmacen(almacen.nombre, renglones)),
      `almacen-${almacen.codigo.toLowerCase()}.xlsx`,
    )
  }

  return (
    <>
      <section className="bg-surface shadow-card mt-4 space-y-4 rounded-[10px] p-4">
        <CabeceraDePaso icono="📋" titulo={`Reporte de stock · ${almacen.nombre}`} onVolver={onVolver} />

        <div className="border-hairline bg-ink/2 rounded-lg border p-3">
          <p className="text-ink/80 mb-2 text-xs font-semibold">Reporte formal de este almacén</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              disabled={renglones.length === 0}
              onClick={bajarExcelAlmacen}
            >
              <FileSpreadsheet className="mr-1.5 size-4" />
              Excel
            </Button>
            <Button
              disabled={renglones.length === 0 || armando}
              onClick={() => void abrirPdfAlmacen()}
            >
              <FileText className="mr-1.5 size-4" />
              {armando ? 'Generando…' : 'PDF'}
            </Button>
          </div>
        </div>

        <RangoDeFechas
          atajos={['hoy', 'mes', 'mesPasado']}
          desde={rango.desde}
          hasta={rango.hasta}
          onCambiar={(desde, hasta) => setRango({ desde, hasta })}
        />
        <p className="text-ink/55 text-xs">
          Resumen por fechas de lo que había al cierre del «hasta» y lo que entró y salió en esas fechas.
        </p>
        {!mal && reporte.isPending ? <p className="text-ink/50 text-sm">Armando el reporte…</p> : null}
        {reporte.error ? <p className="text-danger text-sm">{mensajeDe(reporte.error, 'No se pudo armar')}</p> : null}
        {!mal && texto ? <CompartirWhatsapp texto={texto} /> : null}
        <Button block size="lg" variant="ghost" onClick={onVolver}>
          ← Volver
        </Button>
      </section>

      <Visor
        abierto={pdf !== null}
        onCerrar={() => setPdf(null)}
        blob={pdf?.blob ?? null}
        nombreArchivo={pdf?.nombre ?? ''}
        titulo={`Reporte · ${almacen.nombre}`}
      />
    </>
  )
}
