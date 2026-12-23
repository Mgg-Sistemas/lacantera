import { Cargando } from '@/components/ui/Cargando'
import { useState } from 'react'
import { FileUp, Paperclip, Trash2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { SoltarArchivo } from '@/components/SoltarArchivo'
import { Visor } from '@/components/Visor'
import type { Orden } from '@/lib/api/compras'
import {
  NOMBRE_DE_PAPEL,
  enlaceDelPapel,
  useAdjuntarPapel,
  usePapelesDeCompra,
  useQuitarPapel,
} from '@/lib/api/papelesDeCompra'
import { dinero, fechaHora } from '@/lib/formato'

interface Props {
  abierto: boolean
  onCerrar: () => void
  orden: Orden
  puedeCargar: boolean
  puedeQuitar: boolean
}

/**
 * Carga y consulta rápida de la factura (y demás papeles adjuntos) desde el
 * historial de compras directas, para poder respaldar una compra después de
 * haber cerrado el formulario inicial.
 */
export function ModalFacturaCompraDirecta({
  abierto,
  onCerrar,
  orden,
  puedeCargar,
  puedeQuitar,
}: Props) {
  const { data: papeles, isPending, error } = usePapelesDeCompra(orden.id)
  const adjuntar = useAdjuntarPapel()
  const quitar = useQuitarPapel()

  const [archivo, setArchivo] = useState<File | null>(null)
  const [viendo, setViendo] = useState<{ href: string; nombre: string } | null>(null)
  const [abriendo, setAbriendo] = useState<number | null>(null)

  async function subirFactura() {
    if (!archivo) return
    await adjuntar.mutateAsync({
      orden_id: orden.id,
      tipo: 'FACTURA',
      archivo,
    })
    setArchivo(null)
  }

  const lista = papeles ?? []

  return (
    <>
      <Modal
        abierto={abierto}
        onCerrar={onCerrar}
        titulo={`Factura · ${orden.numero}`}
        descripcion={`${orden.proveedor?.nombre ?? 'Proveedor sin nombre'} · ${dinero('USD', orden.total_usd)}`}
        ancho="md"
        acciones={
          <>
            <Button variant="ghost" onClick={onCerrar} disabled={adjuntar.isPending}>
              Cerrar
            </Button>
            {puedeCargar ? (
              <Button
                icon={<FileUp />}
                onClick={() => void subirFactura()}
                disabled={!archivo || adjuntar.isPending}
              >
                {adjuntar.isPending ? 'Subiendo…' : 'Subir factura'}
              </Button>
            ) : null}
          </>
        }
      >
        <div className="space-y-4">
          {isPending ? (
            <Cargando compacto texto="Cargando documentos…" />
          ) : lista.length > 0 ? (
            <div>
              <p className="text-ink/60 mb-2 text-xs font-medium uppercase tracking-wide">
                Documentos adjuntos
              </p>
              <ul className="space-y-2">
                {lista.map((p) => (
                  <li
                    key={p.id}
                    className="border-hairline flex flex-wrap items-center gap-2 rounded-[6px] border px-3 py-2"
                  >
                    <Chip tone={p.tipo === 'FACTURA' ? 'success' : 'neutral'}>
                      {NOMBRE_DE_PAPEL[p.tipo] ?? p.tipo}
                    </Chip>
                    <span className="text-ink/80 min-w-0 flex-1 truncate text-sm">
                      {p.archivo_nombre}
                    </span>
                    <span className="text-ink/40 hidden text-xs sm:inline">
                      {fechaHora(p.subido_en)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Paperclip />}
                      disabled={abriendo === p.id}
                      onClick={async () => {
                        setAbriendo(p.id)
                        try {
                          const href = await enlaceDelPapel(p.archivo_path)
                          setViendo({ href, nombre: p.archivo_nombre })
                        } finally {
                          setAbriendo(null)
                        }
                      }}
                    >
                      {abriendo === p.id ? 'Abriendo…' : 'Ver'}
                    </Button>
                    {puedeQuitar ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger"
                        icon={<Trash2 />}
                        disabled={quitar.isPending}
                        onClick={() => void quitar.mutateAsync({ id: p.id })}
                      >
                        Quitar
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-ink/55 text-sm">
              Esta compra directa aún no tiene factura ni documentos adjuntos.
            </p>
          )}

          {puedeCargar ? (
            <SoltarArchivo
              valor={archivo}
              onCambio={setArchivo}
              acepta="application/pdf,image/*"
              tope={10 * 1024 * 1024}
              etiqueta="Adjuntar factura del proveedor"
              pista="La fiscal: es la única que da derecho al crédito del IVA. PDF o foto, hasta 10 MB."
              deshabilitado={adjuntar.isPending}
            />
          ) : null}

          {error ? <ErrorDeCarga error={error} /> : null}
          {adjuntar.error ? <ErrorDeCarga error={adjuntar.error} /> : null}
          {quitar.error ? <ErrorDeCarga error={quitar.error} /> : null}
        </div>
      </Modal>

      <Visor
        abierto={viendo !== null}
        onCerrar={() => setViendo(null)}
        href={viendo?.href}
        nombreArchivo={viendo?.nombre ?? 'factura'}
        titulo={`Factura · ${orden.numero}`}
      />
    </>
  )
}
