import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Copy,
  FilePlus2,
  KeyRound,
  LogIn,
  LogOut,
  Pencil,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Modal } from '@/components/ui/Modal'
import {
  TONO,
  VERBOS,
  copiarEvento,
  jsonDeEvento,
  nombreApuntado,
  nombreDeCampo,
  nombreDeTabla,
  textoDeEvento,
  useNombresDeAuditoria,
  useOperacionCompleta,
  type Movimiento,
} from '@/lib/api/auditoria'
import {
  interpretarMovimientoHumano,
  type InterpretacionHumana,
} from '@/lib/api/auditoriaAnalitica'
import { fechaHora } from '@/lib/formato'
import { cn } from '@/lib/cn'

const ESTILO_SEVERIDAD: Record<
  InterpretacionHumana['severidad'],
  { caja: string; badgeTone: 'royal' | 'info' | 'success' | 'warning' | 'danger' }
> = {
  entrada: {
    caja: 'border-tierra-500/25 bg-tierra-500/8',
    badgeTone: 'royal',
  },
  salida: {
    caja: 'border-ink/15 bg-info-soft',
    badgeTone: 'info',
  },
  creacion: {
    caja: 'border-success/25 bg-success-soft',
    badgeTone: 'success',
  },
  edicion: {
    caja: 'border-tierra-600/25 bg-tierra-50/70 dark:bg-tierra-950/35',
    badgeTone: 'royal',
  },
  baja: {
    caja: 'border-danger/25 bg-danger-soft',
    badgeTone: 'danger',
  },
  seguridad: {
    caja: 'border-warning/30 bg-warning-soft',
    badgeTone: 'warning',
  },
}

function IconoSeveridad({ tipo }: { tipo: InterpretacionHumana['severidad'] }) {
  const cls = 'size-5 shrink-0'
  switch (tipo) {
    case 'entrada':
      return <LogIn className={cn(cls, 'text-tierra-600 dark:text-tierra-300')} />
    case 'salida':
      return <LogOut className={cn(cls, 'text-info')} />
    case 'creacion':
      return <FilePlus2 className={cn(cls, 'text-success')} />
    case 'baja':
      return <Trash2 className={cn(cls, 'text-danger')} />
    case 'seguridad':
      return <KeyRound className={cn(cls, 'text-warning')} />
    default:
      return <Pencil className={cn(cls, 'text-tierra-600 dark:text-tierra-300')} />
  }
}

export function ModalInterpretacion({
  movimiento,
  onCerrar,
  onIrASesion,
}: {
  movimiento: Movimiento | null
  onCerrar: () => void
  onIrASesion?: (sesionId: string) => void
}) {
  const nombres = useNombresDeAuditoria(movimiento?.id ?? null)
  const completa = useOperacionCompleta(movimiento)
  const [copiado, setCopiado] = useState(false)

  if (!movimiento) return null

  const interp = interpretarMovimientoHumano(movimiento, nombres.data)
  const estilo = ESTILO_SEVERIDAD[interp.severidad]
  const persona = movimiento.nombre?.trim() || movimiento.usuario

  const copiarResumen = async () => {
    const textoPlano = textoDeEvento(movimiento, {
      frase: interp.titulo,
      nombreDeTabla,
      nombreDeCampo,
      nombreApuntado: (campo, valor) => nombreApuntado(nombres.data, campo, valor),
    })
    const ok = await copiarEvento(`${interp.frasePrincipal}\n\n${textoPlano}`)
    setCopiado(ok)
    if (ok) setTimeout(() => setCopiado(false), 2200)
  }

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={interp.titulo}
      descripcion={`${persona} · ${fechaHora(movimiento.ocurrido_en)}`}
      ancho="lg"
      acciones={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<Copy className="size-3.5" />}
              onClick={() => void copiarResumen()}
            >
              {copiado ? 'Resumen copiado' : 'Copiar interpretación'}
            </Button>
            {movimiento.sesion_id && onIrASesion ? (
              <Button
                variant="soft"
                size="sm"
                onClick={() => {
                  const sid = movimiento.sesion_id
                  onCerrar()
                  if (sid) onIrASesion(sid)
                }}
              >
                Ver sesión completa
              </Button>
            ) : null}
          </div>
          <Button onClick={onCerrar}>Cerrar</Button>
        </div>
      }
    >
      {/* 1. Banner de interpretación humana */}
      <div className={cn('mb-5 rounded-xl border p-4', estilo.caja)}>
        <div className="flex items-start gap-3">
          <div className="bg-surface/90 border-hairline mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border shadow-xs">
            <IconoSeveridad tipo={interp.severidad} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Chip tone={TONO[movimiento.operacion]}>
                {VERBOS[movimiento.operacion] ?? movimiento.operacion}
              </Chip>
              <span className="text-ink/55 text-xs font-medium">
                {interp.subtitulo}
              </span>
            </div>
            <p className="text-ink text-base leading-relaxed font-medium">
              {interp.frasePrincipal}
            </p>
            {movimiento.motivo ? (
              <p className="text-ink/80 bg-surface/80 border-hairline mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed">
                <span className="text-ink/50 font-semibold uppercase">Motivo: </span>
                {movimiento.motivo}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* 2. Ficha contextual rápida */}
      <dl className="border-hairline bg-canvas/50 mb-5 grid gap-x-6 gap-y-3 rounded-xl border p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-ink/45 text-xs font-medium">Responsable</dt>
          <dd className="text-ink mt-0.5 font-medium">
            {persona}
            {movimiento.nombre ? (
              <span className="text-ink/45 ml-1.5 font-mono text-xs">
                ({movimiento.usuario})
              </span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-ink/45 text-xs font-medium">Módulo y entidad</dt>
          <dd className="text-ink/85 mt-0.5">
            {movimiento.modulo ?? 'Sistema'} · {nombreDeTabla(movimiento.tabla)}
          </dd>
        </div>
        <div>
          <dt className="text-ink/45 text-xs font-medium">Identificador / Asiento</dt>
          <dd className="text-ink/75 mt-0.5 font-mono text-xs tabular-nums">
            #{movimiento.id}
            {movimiento.fila_id ? ` · ${movimiento.fila_id.slice(0, 18)}` : ''}
          </dd>
        </div>
        {movimiento.etiqueta ? (
          <div className="sm:col-span-2">
            <dt className="text-ink/45 text-xs font-medium">Referencia legible</dt>
            <dd className="text-ink/90 mt-0.5 font-medium">{movimiento.etiqueta}</dd>
          </div>
        ) : null}
        {(movimiento.ip || interp.origenLegible) ? (
          <div>
            <dt className="text-ink/45 text-xs font-medium">Origen técnico</dt>
            <dd className="text-ink/70 mt-0.5 text-xs">
              {[interp.origenLegible, movimiento.ip].filter(Boolean).join(' · ')}
            </dd>
          </div>
        ) : null}
      </dl>

      {/* 3. Comparativa Antes vs Después (UPDATE) */}
      {interp.diferencias.length > 0 ? (
        <div className="mb-5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-ink/80 text-xs font-semibold tracking-wider uppercase">
              Qué valores cambiaron ({interp.diferencias.length})
            </h3>
            {interp.camposSinCambiarCount > 0 ? (
              <span className="text-ink/45 text-xs">
                {interp.camposSinCambiarCount} campos permanecieron igual
              </span>
            ) : null}
          </div>

          <div className="space-y-2">
            {interp.diferencias.map((d) => (
              <div
                key={d.campo}
                className="border-hairline bg-surface grid items-center gap-2 rounded-xl border p-3 text-sm sm:grid-cols-[1fr_auto_1fr]"
              >
                <div className="min-w-0">
                  <div className="text-ink/50 text-[11px] font-semibold uppercase">
                    {d.etiqueta} (Antes)
                  </div>
                  <div className="text-ink/60 mt-0.5 break-words line-through decoration-ink/30">
                    {d.antes}
                  </div>
                </div>

                <ArrowRight className="text-tierra-600 hidden size-4 shrink-0 sm:block" />

                <div className="min-w-0 sm:text-right">
                  <div className="text-tierra-700 dark:text-tierra-300 text-[11px] font-semibold uppercase">
                    Nuevo valor
                  </div>
                  <div className="text-ink mt-0.5 font-semibold break-words">
                    {d.despues}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 4. Datos guardados en altas / bajas / sesiones */}
      {interp.datosRelevantes.length > 0 ? (
        <div className="mb-4">
          <h3 className="text-ink/80 mb-2.5 text-xs font-semibold tracking-wider uppercase">
            {movimiento.operacion === 'DELETE'
              ? 'Datos que tenía antes de borrarse'
              : 'Detalle principal registrado'}
          </h3>
          <dl className="border-hairline divide-hairline divide-y rounded-xl border">
            {interp.datosRelevantes.map((d) => (
              <div
                key={d.campo}
                className="flex flex-wrap items-baseline justify-between gap-2 px-3.5 py-2.5 text-sm"
              >
                <dt className="text-ink/55 text-xs font-medium">{d.etiqueta}</dt>
                <dd className="text-ink text-right font-medium break-words">
                  {d.valor}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {/* 5. Aviso de respaldo por correo si aplica */}
      {movimiento.tabla === 'respaldo' && movimiento.envio_correo ? (
        <div className="border-hairline bg-canvas/60 mb-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs">
          <ShieldAlert className="text-tierra-600 mt-0.5 size-4 shrink-0" />
          <div className="text-ink/75">
            Estado de envío del respaldo:{' '}
            <strong className="text-ink">{movimiento.envio_correo}</strong>
            {movimiento.envio_motivo ? ` — ${movimiento.envio_motivo}` : ''}
          </div>
        </div>
      ) : null}

      {/* 6. Movimientos hermanos en la misma transacción */}
      {completa.data && completa.data.length > 1 ? (
        <Plegable
          cuantos={completa.data.length - 1}
          abrir={`Esta acción también tocó otras ${completa.data.length - 1} filas en la misma operación`}
          cerrar="Ocultar filas relacionadas"
        >
          <div className="space-y-1.5">
            {completa.data
              .filter((h) => h.id !== movimiento.id)
              .map((h) => (
                <div
                  key={h.id}
                  className="border-hairline flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="text-ink font-medium">
                      {VERBOS[h.operacion] ?? h.operacion}
                    </span>{' '}
                    <span className="text-ink/60">
                      {nombreDeTabla(h.tabla)}
                      {h.etiqueta ? ` · ${h.etiqueta}` : ''}
                    </span>
                  </div>
                  <span className="text-ink/40 font-mono">#{h.id}</span>
                </div>
              ))}
          </div>
        </Plegable>
      ) : null}

      {/* 7. Asiento técnico en JSON (plegado por defecto) */}
      <EnCrudo movimiento={movimiento} />
    </Modal>
  )
}

function Plegable({
  cuantos,
  abrir,
  cerrar,
  children,
}: {
  cuantos: number
  abrir: string
  cerrar: string
  children: ReactNode
}) {
  const [visible, setVisible] = useState(false)
  if (cuantos === 0) return null

  return (
    <div className="border-hairline mt-4 border-t pt-3">
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="text-ink/60 hover:text-ink flex items-center gap-1.5 text-xs font-medium"
      >
        <ChevronRight
          className={cn('size-3.5 transition-transform', visible && 'rotate-90')}
        />
        {visible ? cerrar : abrir}
      </button>
      {visible ? <div className="mt-3">{children}</div> : null}
    </div>
  )
}

function EnCrudo({ movimiento }: { movimiento: Movimiento }) {
  const [visible, setVisible] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const texto = jsonDeEvento(movimiento)

  return (
    <div className="border-hairline mt-4 border-t pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="text-ink/55 hover:text-ink/90 flex items-center gap-1.5 text-xs font-medium"
        >
          <ChevronRight
            className={cn('size-3.5 transition-transform', visible && 'rotate-90')}
          />
          {visible
            ? 'Ocultar asiento técnico (JSON)'
            : 'Ver asiento técnico crudo (JSON)'}
        </button>
        {visible ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await copiarEvento(texto)
              setCopiado(ok)
              if (ok) setTimeout(() => setCopiado(false), 2000)
            }}
            className="text-ink/55 hover:text-ink flex items-center gap-1.5 text-xs"
          >
            <Copy className="size-3.5" />
            {copiado ? 'JSON copiado' : 'Copiar JSON'}
          </button>
        ) : null}
      </div>

      {visible ? (
        <pre className="border-hairline bg-ink/4 text-ink/75 mt-3 max-h-72 overflow-auto rounded-lg border p-3 font-mono text-2xs leading-relaxed">
          {texto}
        </pre>
      ) : null}
    </div>
  )
}
