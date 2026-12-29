import { useMemo, useState } from 'react'
import { Download, FileSpreadsheet, FileText, Landmark, PackageOpen, Search, Warehouse } from 'lucide-react'
import { DeQuienEs } from '@/components/DeQuienEs'
import { Visor } from '@/components/Visor'
import { Button } from '@/components/ui/Button'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { esContainer, type Almacen, type Existencia } from '@/lib/api/inventario'
import { detalleDeDueno, esAjeno } from '@/lib/deQuien'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarReporteAlmacen, hojaReporteAlmacen } from '@/lib/ficha/reporteAlmacen'
import { dolares, enteros } from '@/lib/formato'
import { useSesion } from '@/lib/sesion'
import { bajarArchivo, escribirXlsx } from '@/lib/xlsx'
import { productos, renglonesDeReporte } from './comun'

/*
  REPORTE INDIVIDUAL DE ALMACÉN

  Cada almacén o container (propio de La Cantera o de Gobernación / terceros)
  genera su propio reporte independiente en CSV, Excel o PDF sin afectar ni
  mezclarse con ningún otro almacén.
*/

export function ModalReporteAlmacen({
  almacen,
  filas,
  etiquetaDeCategoria,
  onCerrar,
}: {
  almacen: Almacen
  /** Las filas de `v_existencias` de este almacén. */
  filas: Existencia[]
  etiquetaDeCategoria: (codigo: string) => string
  onCerrar: () => void
}) {
  const { data: empresa } = useEmpresa()
  const { nombre: yo } = useSesion()
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState('')
  const [incluirCero, setIncluirCero] = useState(false)
  const [pdf, setPdf] = useState<ArchivoArmado | null>(null)
  const [armando, setArmando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const categoriasDisponibles = useMemo(
    () =>
      [...new Set(filas.map((f) => f.categoria).filter(Boolean))].sort((a, b) =>
        etiquetaDeCategoria(a).localeCompare(etiquetaDeCategoria(b), 'es'),
      ),
    [filas, etiquetaDeCategoria],
  )

  const filasFiltradas = useMemo(() => {
    const q = texto.trim().toLowerCase()
    return filas.filter((f) => {
      if (!incluirCero && Number(f.existencia) <= 0) return false
      if (categoria && f.categoria !== categoria) return false
      if (q && !`${f.articulo_codigo} ${f.articulo}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [filas, incluirCero, categoria, texto])

  const renglones = useMemo(() => {
    if (!incluirCero) return renglonesDeReporte(filasFiltradas, etiquetaDeCategoria)
    return filasFiltradas
      .map((f) => ({
        codigo: f.articulo_codigo,
        producto: f.articulo,
        categoria: etiquetaDeCategoria(f.categoria),
        unidad: f.unidad,
        stock: Number(f.existencia) || 0,
        costo: f.costo_promedio_usd != null ? Number(f.costo_promedio_usd) : null,
        valor: f.valor_usd != null ? Number(f.valor_usd) : null,
      }))
      .sort((a, b) => (b.valor ?? -1) - (a.valor ?? -1) || a.producto.localeCompare(b.producto, 'es'))
  }, [filasFiltradas, etiquetaDeCategoria, incluirCero])

  const veValor = renglones.some((r) => r.valor !== null)
  const valor = renglones.reduce((s, r) => s + (r.valor ?? 0), 0)
  const unidadesTotal = renglones.reduce((s, r) => s + r.stock, 0)

  const filtroAplicado =
    [
      texto.trim() ? `Búsqueda: «${texto.trim()}»` : null,
      categoria ? `Categoría: ${etiquetaDeCategoria(categoria)}` : null,
      incluirCero ? 'Incluye productos en stock 0' : null,
    ]
      .filter(Boolean)
      .join(' · ') || null

  const verPdf = async () => {
    setArmando(true)
    setError(null)
    try {
      const esIndep = esAjeno(almacen.propietario) || esContainer(almacen.tipo)
      const custodia = esAjeno(almacen.propietario) ? detalleDeDueno(almacen.propietario) : 'La Cantera'
      setPdf(
        await armarReporteAlmacen({
          almacen: almacen.nombre,
          codigoAlmacen: almacen.codigo,
          propietario: custodia,
          esIndependiente: esIndep,
          filtro: filtroAplicado,
          renglones,
          empresa: empresaDelPapel(empresa),
          emitidoPor: yo ?? '',
          momento: new Date(),
        }),
      )
    } catch (e) {
      setError(e)
    } finally {
      setArmando(false)
    }
  }

  const bajarExcel = () =>
    bajarArchivo(
      escribirXlsx(hojaReporteAlmacen(almacen.nombre, renglones)),
      `almacen-${almacen.codigo.toLowerCase()}.xlsx`,
    )

  const bajarCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
    const cabecera = [
      'Código',
      'Producto',
      'Categoría',
      'Unidad',
      'Stock',
      ...(veValor ? ['Costo unit.', 'Valor USD'] : []),
    ]
    const cuerpo = renglones.map((r) => [
      r.codigo,
      r.producto,
      r.categoria,
      r.unidad,
      String(r.stock),
      ...(veValor ? [String(r.costo ?? 0), String(r.valor ?? 0)] : []),
    ])
    const csv = [cabecera, ...cuerpo].map((row) => row.map(esc).join(',')).join('\n')
    bajarArchivo(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }), `almacen-${almacen.codigo.toLowerCase()}.csv`)
  }

  return (
    <>
      <Modal
        abierto
        onCerrar={onCerrar}
        titulo={`Reporte · ${almacen.nombre}`}
        ancho="md"
        acciones={
          <>
            <Button variant="ghost" onClick={onCerrar}>
              Cerrar
            </Button>
            <Button variant="outline" disabled={renglones.length === 0} onClick={bajarCsv}>
              <Download className="mr-1.5 size-4" />
              CSV
            </Button>
            <Button variant="outline" disabled={renglones.length === 0} onClick={bajarExcel}>
              <FileSpreadsheet className="mr-1.5 size-4" />
              Excel
            </Button>
            <Button disabled={renglones.length === 0 || armando} onClick={() => void verPdf()}>
              <FileText className="mr-1.5 size-4" />
              {armando ? 'Generando…' : 'PDF'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="border-hairline bg-ink/2 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              {esAjeno(almacen.propietario) ? (
                <Landmark className="text-warning size-4 shrink-0" />
              ) : esContainer(almacen.tipo) ? (
                <PackageOpen className="text-royal-600 size-4 shrink-0" />
              ) : (
                <Warehouse className="text-ink/55 size-4 shrink-0" />
              )}
              <span>{almacen.nombre}</span>
              <DeQuienEs propietario={almacen.propietario} />
            </div>
            <span className="text-ink/55 text-xs">
              {esAjeno(almacen.propietario)
                ? `Stock independiente de ${detalleDeDueno(almacen.propietario)}`
                : esContainer(almacen.tipo)
                  ? 'Container independiente'
                  : 'Almacén propio'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              maxLength={80}
              label="Buscar en este almacén"
              icon={<Search />}
              placeholder="Código o producto"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            <SelectBuscable
              label="Categoría"
              vacio="Todas"
              valor={categoria}
              onCambio={setCategoria}
              opciones={categoriasDisponibles.map((c) => ({ valor: c, etiqueta: etiquetaDeCategoria(c) }))}
            />
          </div>

          <label className="text-ink/70 flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              className="accent-royal-600 size-3.5"
              checked={incluirCero}
              onChange={(e) => setIncluirCero(e.target.checked)}
            />
            Incluir productos registrados en este almacén con stock 0
          </label>

          {renglones.length === 0 ? (
            <p className="text-ink/60 text-sm">Este almacén no tiene productos que coincidan con el filtro.</p>
          ) : (
            <p className="text-ink/80 text-sm">
              <strong>{productos(renglones.length)}</strong> ·{' '}
              <strong className="tabular">{enteros(Math.round(unidadesTotal))}</strong> und.
              {veValor ? (
                <>
                  {' · '}
                  valor <strong className="tabular">{dolares(valor)}</strong>
                </>
              ) : null}
              .
              <br />
              <span className="text-ink/50 text-xs">
                El reporte incluye únicamente el stock de este sitio. El PDF abre en vista previa.
              </span>
            </p>
          )}
          {error ? <ErrorDeCarga error={error} /> : null}
        </div>
      </Modal>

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
