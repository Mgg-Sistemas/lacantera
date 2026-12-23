import { cn } from '@/lib/cn'
import './carga-gt.css'

const onda = 'bg-ink/5 rounded-full bg-[linear-gradient(90deg,transparent_25%,color-mix(in_srgb,currentColor_8%,transparent)_50%,transparent_75%)] bg-[length:220%_100%] text-ink motion-safe:animate-[comprasShimmer_1.35s_ease-in-out_infinite]'

export function Cargando({ texto = 'Cargando…', vista = 'tabla', compacto = false }: {
  texto?: string
  vista?: 'tabla' | 'kanban'
  compacto?: boolean
}) {
  return (
    <div role="status" className="my-3 min-w-0">
      <span className="sr-only">{texto}</span>
      {vista === 'kanban' ? (
        <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[3, 2, 3, 2].map((cantidad, columna) => (
            <div key={columna} className="border-hairline bg-surface/40 space-y-3 rounded-xl border p-3">
              <div className={cn(onda, 'h-5 w-3/5')} />
              {Array.from({ length: cantidad }, (_, tarjeta) => (
                <div key={tarjeta} className="border-hairline bg-surface space-y-2 rounded-xl border p-3">
                  <div className={cn(onda, 'h-4 w-[44%]')} />
                  <div className={cn(onda, 'h-5 w-[86%]')} />
                  <div className={cn(onda, 'h-3.5 w-[62%]')} />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className="border-hairline bg-surface divide-hairline divide-y rounded-xl border px-4">
          {Array.from({ length: compacto ? 2 : 5 }, (_, fila) => (
            <div key={fila} className="grid grid-cols-[1fr_2fr_1fr] items-center gap-4 py-3 sm:grid-cols-[1fr_2fr_1fr_1fr]">
              <div className={cn(onda, 'h-3.5 w-4/5')} />
              <div className={cn(onda, 'h-4 w-4/5')} />
              <div className={cn(onda, 'h-3.5 w-3/4')} />
              <div className={cn(onda, 'hidden h-4 w-3/5 sm:block')} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
