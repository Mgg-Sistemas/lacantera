import { useMemo } from 'react'
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FilePlus2,
  KeyRound,
  LogIn,
  LogOut,
  Pencil,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { POR_PAGINA, TONO, VERBOS, nombreDeTabla, type Movimiento } from '@/lib/api/auditoria'
import {
  claveLapso,
  interpretarMovimientoHumano,
  resumirAntesDespuesInline,
  type ChipAntesDespues,
} from '@/lib/api/auditoriaAnalitica'
import { fechaHora, hace } from '@/lib/formato'
import { cn } from '@/lib/cn'

function horaCortaCaracas(iso: string): string {
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  return new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(dt)
}

function IconoTimeline({ m }: { m: Movimiento }) {
  const cls = 'size-3.5'
  if (m.operacion === 'ACCESO') return <LogIn className={cls} />
  if (m.operacion === 'DESCONEXION') return <LogOut className={cls} />
  if (m.operacion === 'INSERT') return <FilePlus2 className={cls} />
  if (m.operacion === 'DELETE') return <Trash2 className={cls} />
  if (m.operacion === 'CLAVE') return <KeyRound className={cls} />
  return <Pencil className={cls} />
}

function colorNodoTimeline(m: Movimiento): string {
  switch (m.operacion) {
    case 'INSERT':
      return 'bg-success-soft text-success border-success/40'
    case 'DELETE':
      return 'bg-danger-soft text-danger border-danger/40'
    case 'ACCESO':
      return 'bg-tierra-600/15 text-tierra-700 dark:text-tierra-300 border-tierra-600/40'
    case 'DESCONEXION':
      return 'bg-info-soft text-info border-ink/25'
    case 'CLAVE':
      return 'bg-warning-soft text-warning border-warning/40'
    default:
      return 'bg-tierra-50 dark:bg-tierra-950/50 text-tierra-700 dark:text-tierra-300 border-tierra-500/40'
  }
}

export function ChipsAntesDespues({
  chips,
  restantes,
  compacto = false,
}: {
  chips: ChipAntesDespues[]
  restantes: number
  compacto?: boolean
}) {
  if (chips.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((c, idx) => (
        <span
          key={`${c.campo}-${idx}`}
          className={cn(
            'inline-flex max-w-full flex-wrap items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] leading-tight',
            c.tipo === 'cambio'
              ? 'border-tierra-500/30 bg-tierra-50/70 dark:bg-tierra-950/40 text-ink'
              : c.tipo === 'alta'
                ? 'border-success/30 bg-success-soft/70 text-ink'
                : c.tipo === 'baja'
                  ? 'border-danger/30 bg-danger-soft/70 text-ink'
                  : 'border-hairline bg-canvas text-ink/75',
          )}
        >
          <span className="text-ink/65 font-semibold">{c.campo}:</span>
          {c.tipo === 'cambio' && c.antes !== undefined ? (
            <>
              <span className="text-ink/55 break-words line-through decoration-ink/35">
                {c.antes}
              </span>
              <ArrowRight className="text-tierra-600 size-3 shrink-0" />
              <span className="text-ink break-words font-semibold">
                {c.despues}
              </span>
            </>
          ) : (
            <span className={cn('break-words', !compacto && 'font-medium')}>
              {c.despues}
            </span>
          )}
        </span>
      ))}
      {restantes > 0 ? (
        <span className="text-ink/45 text-[11px] font-medium">
          +{restantes} más
        </span>
      ) : null}
    </div>
  )
}

export function VistaTimelineYTabla({
  filas,
  total,
  pagina,
  onCambiarPagina,
  modo,
  onSeleccionarMovimiento,
}: {
  filas: Movimiento[]
  total: number
  pagina: number
  onCambiarPagina: (p: number) => void
  modo: 'timeline' | 'tabla'
  onSeleccionarMovimiento: (m: Movimiento) => void
}) {
  const ultimaPagina = Math.max(0, Math.ceil(total / POR_PAGINA) - 1)

  const gruposPorDia = useMemo(() => {
    const map = new Map<string, { etiqueta: string; orden: number; items: Movimiento[] }>()
    for (const m of filas) {
      const info = claveLapso(m.ocurrido_en, 'dia')
      const cur = map.get(info.clave) ?? {
        etiqueta: info.etiqueta,
        orden: info.orden,
        items: [],
      }
      cur.items.push(m)
      map.set(info.clave, cur)
    }
    return [...map.entries()]
      .map(([clave, v]) => ({ clave, ...v }))
      .sort((a, b) => b.orden - a.orden)
  }, [filas])

  return (
    <div className="space-y-4">
      {modo === 'timeline' ? (
        <div className="space-y-5">
          {gruposPorDia.map((dia) => (
            <div key={dia.clave} className="space-y-3">
              {/* Cabecera del día */}
              <div className="border-hairline bg-canvas/85 sticky top-2 z-10 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 backdrop-blur-xs">
                <div className="flex items-center gap-2">
                  <Calendar className="text-tierra-600 size-4" />
                  <span className="text-ink text-sm font-bold">{dia.etiqueta}</span>
                </div>
                <Chip tone="neutral">
                  {dia.items.length} {dia.items.length === 1 ? 'evento' : 'eventos'}
                </Chip>
              </div>

              {/* Riel vertical cronológico visible y continuo */}
              <div className="relative pl-10 space-y-3.5">
                <span
                  aria-hidden="true"
                  className="bg-tierra-500/50 dark:bg-tierra-400/45 pointer-events-none absolute top-4 bottom-4 left-[15px] w-[2.5px] rounded-full"
                />
                {dia.items.map((m) => {
                  const interp = interpretarMovimientoHumano(m, undefined)
                  const inline = resumirAntesDespuesInline(m, 4)
                  const persona = m.nombre?.trim() || m.usuario
                  return (
                    <div key={m.id} className="relative">
                      {/* Conector horizontal desde el riel hacia la ficha */}
                      <span
                        aria-hidden="true"
                        className="bg-tierra-500/45 dark:bg-tierra-400/40 pointer-events-none absolute -left-[12px] top-[26px] h-[2px] w-3"
                      />
                      {/* Nodo en el riel */}
                      <span
                        className={cn(
                          'ring-canvas absolute -left-[37px] top-3.5 flex size-7 items-center justify-center rounded-full border-2 shadow-xs ring-4',
                          colorNodoTimeline(m),
                        )}
                      >
                        <IconoTimeline m={m} />
                      </span>

                      <button
                        type="button"
                        onClick={() => onSeleccionarMovimiento(m)}
                        className="border-hairline bg-surface hover:border-tierra-500/55 w-full rounded-xl border p-3.5 text-left shadow-2xs transition-colors"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-ink inline-flex items-center gap-1 text-xs font-bold tabular-nums">
                              <Clock className="text-ink/45 size-3.5" />
                              {horaCortaCaracas(m.ocurrido_en)}
                            </span>
                            <Chip tone={TONO[m.operacion]}>
                              {VERBOS[m.operacion] ?? m.operacion}
                            </Chip>
                            <span className="text-ink text-xs font-semibold">
                              {persona}
                            </span>
                            <span className="text-ink/45 text-xs">
                              · {m.modulo ?? nombreDeTabla(m.tabla)} ({nombreDeTabla(m.tabla)})
                            </span>
                          </div>
                          <span className="text-tierra-700 dark:text-tierra-300 text-xs font-semibold">
                            Interpretar →
                          </span>
                        </div>

                        <p className="text-ink/90 mb-2 text-sm leading-snug font-medium">
                          {interp.frasePrincipal}
                        </p>

                        <ChipsAntesDespues
                          chips={inline.chips}
                          restantes={inline.restantes}
                        />

                        {m.motivo ? (
                          <p className="text-ink/65 mt-2 text-xs italic">
                            Motivo: «{m.motivo}»
                          </p>
                        ) : null}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-hairline bg-surface">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-hairline bg-canvas/60 text-ink/55 border-b text-xs uppercase">
              <tr>
                <th className="w-[140px] px-3.5 py-3 font-semibold">Fecha y hora</th>
                <th className="w-[170px] px-3.5 py-3 font-semibold">Usuario</th>
                <th className="w-[175px] px-3.5 py-3 font-semibold">Acción · Módulo</th>
                <th className="px-3.5 py-3 font-semibold">Qué ocurrió y Antes → Después</th>
                <th className="w-[110px] px-3.5 py-3 text-right font-semibold">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-hairline divide-y">
              {filas.map((m) => {
                const interp = interpretarMovimientoHumano(m, undefined)
                const inline = resumirAntesDespuesInline(m, 4)
                return (
                  <tr
                    key={m.id}
                    onClick={() => onSeleccionarMovimiento(m)}
                    className="hover:bg-ink/3 cursor-pointer transition-colors"
                  >
                    <td className="text-ink/70 px-3.5 py-3 align-top whitespace-nowrap tabular-nums">
                      <div className="text-xs font-medium">{fechaHora(m.ocurrido_en)}</div>
                      <div className="text-ink/40 text-[11px]">{hace(m.ocurrido_en)}</div>
                    </td>
                    <td className="px-3.5 py-3 align-top">
                      <div className="text-ink break-words font-medium leading-snug">
                        {m.nombre?.trim() || m.usuario}
                      </div>
                      {m.nombre ? (
                        <div className="text-ink/45 break-all font-mono text-[11px]">
                          @{m.usuario}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3.5 py-3 align-top">
                      <div className="mb-1">
                        <Chip tone={TONO[m.operacion]}>
                          {VERBOS[m.operacion] ?? m.operacion}
                        </Chip>
                      </div>
                      <div className="text-ink/80 break-words text-xs font-semibold">
                        {m.modulo ?? '—'}
                      </div>
                      <div className="text-ink/50 break-words text-xs">
                        {nombreDeTabla(m.tabla)}
                      </div>
                    </td>
                    <td className="min-w-[260px] px-3.5 py-3 align-top">
                      <p className="text-ink/90 mb-1.5 break-words text-xs leading-relaxed font-medium">
                        {interp.frasePrincipal}
                      </p>
                      <ChipsAntesDespues
                        chips={inline.chips}
                        restantes={inline.restantes}
                        compacto
                      />
                      {m.motivo ? (
                        <p className="text-ink/60 mt-1.5 break-words text-[11px] italic">
                          Motivo: «{m.motivo}»
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSeleccionarMovimiento(m)
                        }}
                      >
                        Interpretar
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginación */}
      <div className="border-hairline bg-canvas/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs">
        <span className="text-ink/60 tabular-nums">
          Mostrando {pagina * POR_PAGINA + 1}–
          {Math.min((pagina + 1) * POR_PAGINA, total)} de{' '}
          {total.toLocaleString('es-VE')} asientos
        </span>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagina === 0}
            icon={<ChevronLeft className="size-4" />}
            onClick={() => onCambiarPagina(Math.max(0, pagina - 1))}
          >
            Anterior
          </Button>
          <span className="text-ink/70 font-medium tabular-nums">
            Página {pagina + 1} de {ultimaPagina + 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={pagina >= ultimaPagina}
            onClick={() => onCambiarPagina(Math.min(ultimaPagina, pagina + 1))}
          >
            Siguiente
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
