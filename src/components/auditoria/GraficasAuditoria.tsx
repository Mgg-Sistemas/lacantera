import { useMemo } from 'react'
import { cn } from '@/lib/cn'

export interface PuntoGrafica {
  clave?: string
  etiqueta: string
  valor: number
  detalle?: string
  subetiqueta?: string
}

function construirTicks(max: number, cantidad = 4): number[] {
  if (max <= 0) return [0, 1]
  const paso = max / cantidad
  const mag = Math.pow(10, Math.floor(Math.log10(paso)))
  const norm = paso / mag
  const pasoLimpio =
    (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag
  const ticks: number[] = []
  for (let i = 0; i <= cantidad + 1; i++) {
    const t = pasoLimpio * i
    ticks.push(t)
    if (t >= max) break
  }
  return ticks
}

export function BarraHorizontalTierra({
  datos,
  limite = 10,
  formatear = String,
  colorBarra = 'var(--color-tierra-600)',
  vacio = 'Sin actividad registrada en el período.',
  onClic,
}: {
  datos: PuntoGrafica[]
  limite?: number
  formatear?: (v: number) => string
  colorBarra?: string
  vacio?: string
  onClic?: (punto: PuntoGrafica, indice: number) => void
}) {
  const filas = useMemo(() => datos.slice(0, limite), [datos, limite])
  const maximo = useMemo(
    () => Math.max(1, ...filas.map((f) => f.valor)),
    [filas],
  )

  if (filas.length === 0) {
    return (
      <div className="text-ink/45 flex min-h-[160px] items-center justify-center rounded-lg border border-dashed border-hairline px-4 py-8 text-center text-sm">
        {vacio}
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      {filas.map((fila, idx) => {
        const pct = Math.max(3, Math.round((fila.valor / maximo) * 100))
        const interactivo = Boolean(onClic)
        return (
          <button
            key={fila.clave ?? `${fila.etiqueta}-${idx}`}
            type="button"
            disabled={!interactivo}
            onClick={interactivo ? () => onClic?.(fila, idx) : undefined}
            title={fila.detalle ?? `${fila.etiqueta}: ${formatear(fila.valor)}`}
            className={cn(
              'group block w-full rounded-lg px-2 py-1.5 text-left transition-colors',
              interactivo
                ? 'hover:bg-ink/4 cursor-pointer'
                : 'cursor-default',
            )}
          >
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <span className="text-ink/85 group-hover:text-ink block truncate text-xs font-medium">
                  {fila.etiqueta}
                </span>
                {fila.subetiqueta ? (
                  <span className="text-ink/45 block truncate text-[11px]">
                    {fila.subetiqueta}
                  </span>
                ) : null}
              </div>
              <span className="text-ink shrink-0 text-xs font-semibold tabular-nums">
                {formatear(fila.valor)}
              </span>
            </div>
            <div className="bg-ink/8 h-2 w-full overflow-hidden rounded-full">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{ width: `${pct}%`, backgroundColor: colorBarra }}
              />
            </div>
          </button>
        )
      })}
    </div>
  )
}

export function LineaActividadTierra({
  datos,
  altura = 210,
  color = 'var(--color-tierra-600)',
  formatearY = String,
  vacio = 'Sin actividad registrada para graficar en este lapso.',
  onPuntoClick,
}: {
  datos: PuntoGrafica[]
  altura?: number
  color?: string
  formatearY?: (v: number) => string
  vacio?: string
  onPuntoClick?: (punto: PuntoGrafica, indice: number) => void
}) {
  const ancho = 720
  const pad = { top: 14, right: 16, bottom: 38 }

  const { camino, puntos, ticks, max, padIzq } = useMemo(() => {
    const innerH = altura - pad.top - pad.bottom
    if (!datos.length) {
      return {
        camino: '',
        puntos: [] as Array<{ x: number; y: number; pt: PuntoGrafica }>,
        ticks: [0],
        max: 1,
        padIzq: 44,
      }
    }
    const maxV = Math.max(1, ...datos.map((d) => d.valor))
    const tk = construirTicks(maxV)
    const scaledMax = Math.max(maxV, tk[tk.length - 1])
    const largoEtiqueta = tk.reduce(
      (m, t) => Math.max(m, formatearY(t).length),
      3,
    )
    const pl = Math.min(110, Math.max(40, Math.round(largoEtiqueta * 7 + 12)))
    const innerW = ancho - pl - pad.right
    const pasoX = datos.length === 1 ? 0 : innerW / (datos.length - 1)
    const pts = datos.map((pt, i) => ({
      x: pl + (datos.length === 1 ? innerW / 2 : i * pasoX),
      y: pad.top + innerH - (pt.valor / scaledMax) * innerH,
      pt,
    }))
    const path = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
    return { camino: path, puntos: pts, ticks: tk, max: scaledMax, padIzq: pl }
  }, [datos, altura, formatearY, pad.top, pad.bottom, pad.right])

  if (!datos.length) {
    return (
      <div className="text-ink/45 flex min-h-[180px] items-center justify-center rounded-lg border border-dashed border-hairline px-4 py-8 text-center text-sm">
        {vacio}
      </div>
    )
  }

  const innerH = altura - pad.top - pad.bottom
  const cadaCuanto = Math.max(1, Math.ceil(datos.length / 9))

  return (
    <svg
      viewBox={`0 0 ${ancho} ${altura}`}
      className="text-ink block h-auto w-full"
      role="img"
      aria-label="Actividad en el tiempo"
    >
      {ticks.map((t) => {
        const y = pad.top + innerH - (t / max) * innerH
        return (
          <g key={t}>
            <line
              x1={padIzq}
              y1={y}
              x2={ancho - pad.right}
              y2={y}
              stroke="currentColor"
              strokeOpacity={0.1}
              strokeDasharray="3,3"
            />
            <text
              x={padIzq - 8}
              y={y + 4}
              fontSize="11"
              fontWeight="600"
              textAnchor="end"
              fill="currentColor"
              fillOpacity={0.55}
            >
              {formatearY(t)}
            </text>
          </g>
        )
      })}

      <path
        d={`${camino} L ${puntos[puntos.length - 1].x.toFixed(1)} ${pad.top + innerH} L ${puntos[0].x.toFixed(1)} ${pad.top + innerH} Z`}
        fill={color}
        fillOpacity={0.12}
      />
      <path
        d={camino}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {puntos.map((p, i) => (
        <g key={p.pt.clave ?? `${p.pt.etiqueta}-${i}`}>
          <circle
            cx={p.x}
            cy={p.y}
            r={onPuntoClick ? 4.5 : 3.5}
            fill={color}
            className={onPuntoClick ? 'cursor-pointer' : undefined}
            onClick={onPuntoClick ? () => onPuntoClick(p.pt, i) : undefined}
          />
          <title>{p.pt.detalle ?? `${p.pt.etiqueta}: ${formatearY(p.pt.valor)}`}</title>
        </g>
      ))}

      {puntos.map(
        (p, i) =>
          (i % cadaCuanto === 0 || i === puntos.length - 1) && (
            <text
              key={`${p.pt.etiqueta}-lbl-${i}`}
              x={p.x}
              y={altura - 12}
              fontSize="10.5"
              fontWeight="600"
              textAnchor="middle"
              fill="currentColor"
              fillOpacity={0.55}
            >
              {p.pt.etiqueta}
            </text>
          ),
      )}
    </svg>
  )
}
