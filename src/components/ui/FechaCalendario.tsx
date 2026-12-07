import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/cn'

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
]

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function hoyYmdCaracas(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const y = parts.find((p) => p.type === 'year')?.value ?? String(new Date().getFullYear())
  const m = parts.find((p) => p.type === 'month')?.value ?? pad2(new Date().getMonth() + 1)
  const d = parts.find((p) => p.type === 'day')?.value ?? pad2(new Date().getDate())
  return `${y}-${m}-${d}`
}

function sumarDiasIso(iso: string, dias: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  const dt = new Date(Date.UTC(y, m - 1, d + dias))
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`
}

function isoADmy(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

function textoAIso(raw: string): string | null {
  const limpio = raw.trim()
  if (!limpio) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpio)) {
    const [y, m, d] = limpio.split('-').map(Number)
    const dt = new Date(Date.UTC(y, m - 1, d))
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d) {
      return limpio
    }
    return null
  }
  const mDmy = limpio.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
  if (!mDmy) return null
  const d = Number(mDmy[1])
  const m = Number(mDmy[2])
  const y = Number(mDmy[3])
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== m || dt.getUTCDate() !== d) {
    return null
  }
  return `${y}-${pad2(m)}-${pad2(d)}`
}

interface CeldaDia {
  iso: string
  dia: number
  enMes: boolean
  deshabilitado: boolean
}

function construirCuadricula(
  anio: number,
  mes: number,
  min?: string,
  max?: string,
): CeldaDia[] {
  const primero = new Date(Date.UTC(anio, mes, 1))
  const diaSem = (primero.getUTCDay() + 6) % 7 // 0 = Lunes .. 6 = Domingo
  const inicio = new Date(Date.UTC(anio, mes, 1 - diaSem))
  const celdas: CeldaDia[] = []

  for (let i = 0; i < 42; i++) {
    const dt = new Date(inicio.getTime() + i * 86_400_000)
    const y = dt.getUTCFullYear()
    const m = dt.getUTCMonth()
    const d = dt.getUTCDate()
    const iso = `${y}-${pad2(m + 1)}-${pad2(d)}`
    const fueraMin = Boolean(min && iso < min)
    const fueraMax = Boolean(max && iso > max)
    celdas.push({
      iso,
      dia: d,
      enMes: m === mes && y === anio,
      deshabilitado: fueraMin || fueraMax,
    })
  }
  return celdas
}

interface FechaCalendarioProps {
  label: string
  valor: string
  onCambio: (iso: string) => void
  placeholder?: string
  min?: string
  max?: string
  hint?: string
  error?: string
  disabled?: boolean
  ocultarEtiqueta?: boolean
  permitirLimpiar?: boolean
  className?: string
}

/**
 * Selector de fecha con calendario desplegable propio de La Cantera (paleta Tierra).
 * Muestra y acepta formato DD-MM-AAAA mientras emite ISO YYYY-MM-DD.
 */
export function FechaCalendario({
  label,
  valor,
  onCambio,
  placeholder = 'dd-mm-aaaa',
  min,
  max,
  hint,
  error,
  disabled,
  ocultarEtiqueta,
  permitirLimpiar = true,
  className,
}: FechaCalendarioProps) {
  const id = useId()
  const hoyIso = useMemo(() => hoyYmdCaracas(), [])
  const [abierto, setAbierto] = useState(false)
  const [vista, setVista] = useState<'dias' | 'meses' | 'anios'>('dias')
  const [texto, setTexto] = useState(() => isoADmy(valor))
  const [caja, setCaja] = useState<{ x: number; y: number; arriba: boolean } | null>(null)

  const baseIso = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : hoyIso
  const [anioVista, setAnioVista] = useState<number>(() => Number(baseIso.slice(0, 4)) || 2026)
  const [mesVista, setMesVista] = useState<number>(() => (Number(baseIso.slice(5, 7)) || 1) - 1)

  const anclaRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setTexto(isoADmy(valor))
  }, [valor])

  useEffect(() => {
    if (!abierto) {
      setVista('dias')
      return
    }
    const refIso = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : hoyIso
    setAnioVista(Number(refIso.slice(0, 4)) || 2026)
    setMesVista((Number(refIso.slice(5, 7)) || 1) - 1)
  }, [abierto, valor, hoyIso])

  const recalcularCaja = () => {
    const el = anclaRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const espacioAbajo = window.innerHeight - r.bottom
    const arriba = espacioAbajo < 340 && r.top > espacioAbajo
    const anchoPopover = 304
    const maxLeft = Math.max(8, window.innerWidth - anchoPopover - 8)
    const x = Math.min(r.left, maxLeft)
    setCaja({
      x,
      y: arriba ? window.innerHeight - r.top + 6 : r.bottom + 6,
      arriba,
    })
  }

  useLayoutEffect(() => {
    if (!abierto) return
    recalcularCaja()
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    const onResizeScroll = () => recalcularCaja()
    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (anclaRef.current?.contains(t) || popoverRef.current?.contains(t)) return
      setAbierto(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    window.addEventListener('resize', onResizeScroll)
    window.addEventListener('scroll', onResizeScroll, true)
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('resize', onResizeScroll)
      window.removeEventListener('scroll', onResizeScroll, true)
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto])

  const celdas = useMemo(
    () => construirCuadricula(anioVista, mesVista, min, max),
    [anioVista, mesVista, min, max],
  )

  const anioBaseDecada = Math.floor(anioVista / 12) * 12

  const elegirIso = (iso: string) => {
    if (min && iso && iso < min) return
    if (max && iso && iso > max) return
    onCambio(iso)
    setTexto(isoADmy(iso))
    setAbierto(false)
  }

  const confirmarTexto = () => {
    const parsed = textoAIso(texto)
    if (parsed === null) {
      setTexto(isoADmy(valor))
      return
    }
    if (parsed === '') {
      if (permitirLimpiar) onCambio('')
      else setTexto(isoADmy(valor))
      return
    }
    if ((min && parsed < min) || (max && parsed > max)) {
      setTexto(isoADmy(valor))
      return
    }
    onCambio(parsed)
    setTexto(isoADmy(parsed))
  }

  const moverMes = (delta: number) => {
    let m = mesVista + delta
    let a = anioVista
    if (m < 0) {
      m = 11
      a -= 1
    } else if (m > 11) {
      m = 0
      a += 1
    }
    setMesVista(m)
    setAnioVista(a)
  }

  const describedById = `${id}-desc`

  return (
    <div className={cn('w-full min-w-0', className)}>
      <label
        htmlFor={id}
        className={
          ocultarEtiqueta
            ? 'sr-only'
            : 'text-ink/75 mb-1.5 block text-sm font-medium'
        }
      >
        {label}
      </label>

      <div ref={anclaRef} className="relative flex items-center">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={texto}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? describedById : undefined}
          onChange={(e) => {
            const val = e.target.value
            setTexto(val)
            const parsed = textoAIso(val)
            if (parsed && (!min || parsed >= min) && (!max || parsed <= max)) {
              onCambio(parsed)
            } else if (val.trim() === '' && permitirLimpiar) {
              onCambio('')
            }
          }}
          onBlur={confirmarTexto}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              confirmarTexto()
            } else if (e.key === 'ArrowDown' && !abierto) {
              e.preventDefault()
              setAbierto(true)
            }
          }}
          className={cn(
            'rounded-control bg-surface text-ink/90 placeholder:text-ink/35 h-10 w-full border pr-16 pl-3.5 text-base font-normal tabular-nums',
            'transition-[border-color,box-shadow] duration-150 focus:outline-none',
            'disabled:cursor-not-allowed disabled:opacity-55',
            error
              ? 'border-danger focus:border-danger focus:ring-danger/20 focus:ring-2'
              : abierto
                ? 'border-tierra-600 ring-tierra-600/20 ring-2'
                : 'border-ink/20 hover:border-ink/32 focus:border-tierra-600 focus:ring-tierra-600/20 focus:ring-2',
          )}
        />

        <div className="absolute inset-y-0 right-1.5 flex items-center gap-0.5">
          {permitirLimpiar && valor && !disabled ? (
            <button
              type="button"
              onClick={() => elegirIso('')}
              aria-label={`Limpiar ${label}`}
              className="text-ink/40 hover:bg-ink/8 hover:text-ink/75 flex size-7 items-center justify-center rounded-md transition-colors"
            >
              <X className="size-3.5" />
            </button>
          ) : null}

          <button
            type="button"
            disabled={disabled}
            onClick={() => setAbierto((v) => !v)}
            aria-label={`Abrir calendario de ${label}`}
            aria-expanded={abierto}
            className={cn(
              'flex size-7 items-center justify-center rounded-md transition-colors',
              abierto
                ? 'bg-tierra-600/15 text-tierra-700 dark:text-tierra-300'
                : 'text-ink/50 hover:bg-ink/8 hover:text-ink/85',
            )}
          >
            <CalendarIcon className="size-4" />
          </button>
        </div>
      </div>

      {error || hint ? (
        <p
          id={describedById}
          className={cn('mt-1.5 text-xs', error ? 'text-danger' : 'text-ink/50')}
        >
          {error ?? hint}
        </p>
      ) : null}

      {abierto && caja
        ? createPortal(
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={`Calendario para ${label}`}
              style={{
                left: caja.x,
                width: 304,
                ...(caja.arriba ? { bottom: caja.y } : { top: caja.y }),
              }}
              className="border-ink/15 bg-surface fixed z-[75] rounded-xl border p-3 shadow-[var(--shadow-popover)]"
            >
              {/* Encabezado mes/año */}
              <div className="mb-2.5 flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (vista === 'anios') setAnioVista((a) => a - 12)
                    else if (vista === 'meses') setAnioVista((a) => a - 1)
                    else moverMes(-1)
                  }}
                  aria-label="Anterior"
                  className="text-ink/65 hover:bg-ink/8 hover:text-ink flex size-8 items-center justify-center rounded-lg transition-colors"
                >
                  <ChevronLeft className="size-4" />
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setVista((v) => (v === 'meses' ? 'dias' : 'meses'))}
                    className={cn(
                      'rounded-md px-2 py-1 text-sm font-semibold transition-colors',
                      vista === 'meses'
                        ? 'bg-tierra-600/12 text-tierra-700 dark:text-tierra-300'
                        : 'text-ink hover:bg-ink/6',
                    )}
                  >
                    {MESES[mesVista]}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVista((v) => (v === 'anios' ? 'dias' : 'anios'))}
                    className={cn(
                      'rounded-md px-2 py-1 text-sm font-semibold tabular-nums transition-colors',
                      vista === 'anios'
                        ? 'bg-tierra-600/12 text-tierra-700 dark:text-tierra-300'
                        : 'text-ink hover:bg-ink/6',
                    )}
                  >
                    {anioVista}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (vista === 'anios') setAnioVista((a) => a + 12)
                    else if (vista === 'meses') setAnioVista((a) => a + 1)
                    else moverMes(1)
                  }}
                  aria-label="Siguiente"
                  className="text-ink/65 hover:bg-ink/8 hover:text-ink flex size-8 items-center justify-center rounded-lg transition-colors"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              {vista === 'dias' ? (
                <>
                  <div className="mb-1 grid grid-cols-7 text-center">
                    {DIAS_SEMANA.map((d) => (
                      <span
                        key={d}
                        className="text-ink/45 py-1 text-[11px] font-semibold uppercase"
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-0.5">
                    {celdas.map((c) => {
                      const seleccionada = c.iso === valor
                      const esHoy = c.iso === hoyIso
                      return (
                        <button
                          key={c.iso}
                          type="button"
                          disabled={c.deshabilitado}
                          onClick={() => elegirIso(c.iso)}
                          className={cn(
                            'flex h-8 w-full items-center justify-center rounded-lg text-xs tabular-nums transition-colors',
                            c.deshabilitado && 'pointer-events-none opacity-30',
                            seleccionada
                              ? 'bg-tierra-600 hover:bg-tierra-700 font-semibold text-white shadow-xs'
                              : esHoy
                                ? 'ring-tierra-500/70 text-tierra-700 dark:text-tierra-300 bg-tierra-500/10 font-semibold ring-1 hover:bg-tierra-500/18'
                                : c.enMes
                                  ? 'text-ink/85 hover:bg-ink/8'
                                  : 'text-ink/30 hover:bg-ink/5',
                          )}
                        >
                          {c.dia}
                        </button>
                      )
                    })}
                  </div>
                </>
              ) : vista === 'meses' ? (
                <div className="grid grid-cols-3 gap-1.5 py-2">
                  {MESES_CORTOS.map((m, idx) => {
                    const actual = idx === mesVista
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMesVista(idx)
                          setVista('dias')
                        }}
                        className={cn(
                          'rounded-lg py-2 text-sm font-medium transition-colors',
                          actual
                            ? 'bg-tierra-600 text-white'
                            : 'text-ink/80 hover:bg-ink/8',
                        )}
                      >
                        {m}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 py-2">
                  {Array.from({ length: 12 }, (_, i) => anioBaseDecada + i).map((a) => {
                    const actual = a === anioVista
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => {
                          setAnioVista(a)
                          setVista('dias')
                        }}
                        className={cn(
                          'rounded-lg py-2 text-sm font-medium tabular-nums transition-colors',
                          actual
                            ? 'bg-tierra-600 text-white'
                            : 'text-ink/80 hover:bg-ink/8',
                        )}
                      >
                        {a}
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Atajos rápidos */}
              <div className="border-hairline mt-2.5 flex items-center justify-between border-t pt-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => elegirIso(sumarDiasIso(hoyIso, -1))}
                    className="text-ink/65 hover:bg-ink/6 hover:text-ink rounded-md px-2 py-1 text-xs font-medium transition-colors"
                  >
                    Ayer
                  </button>
                  <button
                    type="button"
                    onClick={() => elegirIso(hoyIso)}
                    className="text-tierra-700 dark:text-tierra-300 bg-tierra-600/10 hover:bg-tierra-600/18 rounded-md px-2 py-1 text-xs font-semibold transition-colors"
                  >
                    Hoy
                  </button>
                </div>

                {permitirLimpiar && valor ? (
                  <button
                    type="button"
                    onClick={() => elegirIso('')}
                    className="text-ink/50 hover:bg-ink/6 hover:text-danger rounded-md px-2 py-1 text-xs font-medium transition-colors"
                  >
                    Limpiar
                  </button>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
