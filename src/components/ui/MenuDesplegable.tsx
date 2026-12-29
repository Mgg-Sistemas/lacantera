import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface OpcionMenu {
  etiqueta: string
  icono?: ReactNode
  disabled?: boolean
  /** Traza una línea sutil arriba para separar acciones de distinta familia. */
  separador?: boolean
  /** Número corto al final de la fila (opcional). */
  contador?: number
  onClick: () => void
}

interface MenuDesplegableProps {
  etiqueta: string
  icono?: ReactNode
  opciones: OpcionMenu[]
  /** Número corto junto al rótulo del botón (opcional). */
  contador?: number
  /** Resalta el borde cuando hay algo pendiente dentro del menú. */
  destacar?: boolean
  /** Alineación del panel en pantallas amplias; en teléfono cae desde la izquierda. */
  alineacion?: 'izquierda' | 'derecha'
  disabled?: boolean
}

/**
 * Botón desplegable para agrupar acciones secundarias de una cabecera
 * (`Reportes`, `Gestión`) y evitar filas largas que se corten en pantalla.
 */
export function MenuDesplegable({
  etiqueta,
  icono,
  opciones,
  contador,
  destacar = false,
  alineacion = 'derecha',
  disabled = false,
}: MenuDesplegableProps) {
  const [abierto, setAbierto] = useState(false)
  const contenedorRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!abierto) return
    const alClickFuera = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false)
      }
    }
    const alTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('mousedown', alClickFuera)
    document.addEventListener('keydown', alTeclar)
    return () => {
      document.removeEventListener('mousedown', alClickFuera)
      document.removeEventListener('keydown', alTeclar)
    }
  }, [abierto])

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((prev) => !prev)}
        className={cn(
          'rounded-control inline-flex h-10 cursor-pointer items-center gap-2 border px-4 text-base font-medium whitespace-nowrap transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-50',
          abierto || destacar
            ? 'border-royal-600/70 bg-royal-600/10 text-ink/95'
            : 'border-ink/20 bg-transparent text-ink/85 hover:border-ink/32 hover:bg-ink/4',
        )}
      >
        {icono ? <span className="text-ink/70 [&>svg]:size-[18px]">{icono}</span> : null}
        <span>{etiqueta}</span>
        {contador != null && contador > 0 ? (
          <span className="bg-royal-600/20 text-royal-700 dark:text-royal-300 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold">
            {contador}
          </span>
        ) : null}
        <ChevronDown
          className={cn(
            'text-ink/50 size-4 transition-transform duration-150',
            abierto && 'rotate-180',
          )}
        />
      </button>

      {abierto ? (
        <div
          role="menu"
          className={cn(
            'border-hairline bg-surface absolute z-40 mt-2 min-w-56 rounded-[10px] border p-1.5 shadow-lg',
            alineacion === 'derecha' ? 'left-0 sm:right-0 sm:left-auto' : 'left-0',
          )}
        >
          {opciones.map((o) => (
            <div key={o.etiqueta}>
              {o.separador ? <div className="border-hairline my-1 border-t" /> : null}
              <button
                type="button"
                role="menuitem"
                disabled={o.disabled}
                onClick={() => {
                  setAbierto(false)
                  o.onClick()
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-3 rounded-[7px] px-3 py-2.5 text-left text-sm font-medium transition-colors',
                  o.disabled
                    ? 'text-ink/35 cursor-not-allowed'
                    : 'text-ink/85 hover:bg-ink/6 hover:text-ink',
                )}
              >
                <span className="flex items-center gap-2.5">
                  {o.icono ? <span className="text-ink/60 [&>svg]:size-4">{o.icono}</span> : null}
                  <span>{o.etiqueta}</span>
                </span>
                {o.contador != null && o.contador > 0 ? (
                  <span className="bg-royal-600/20 text-royal-700 dark:text-royal-300 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold">
                    {o.contador}
                  </span>
                ) : null}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
