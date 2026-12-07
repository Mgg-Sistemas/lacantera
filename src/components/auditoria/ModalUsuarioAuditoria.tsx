import { useState } from 'react'
import {
  Activity,
  ChevronRight,
  Clock,
  FileText,
  LogIn,
  LogOut,
  Monitor,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Modal } from '@/components/ui/Modal'
import { TONO, VERBOS, type Movimiento } from '@/lib/api/auditoria'
import {
  etiquetaMotivoFin,
  fmtDuracionCorta,
  interpretarMovimientoHumano,
  type ResumenUsuarioAuditoria,
  type SesionConEventos,
} from '@/lib/api/auditoriaAnalitica'
import { fechaHora } from '@/lib/formato'
import { cn } from '@/lib/cn'

export function ModalUsuarioAuditoria({
  usuario,
  sesiones,
  eventos,
  desde,
  hasta,
  onCerrar,
  onVerMovimiento,
  onAbrirPdf,
  generandoPdf,
}: {
  usuario: ResumenUsuarioAuditoria | null
  sesiones: SesionConEventos[]
  eventos: Movimiento[]
  desde: string
  hasta: string
  onCerrar: () => void
  onVerMovimiento: (m: Movimiento) => void
  onAbrirPdf: (u: ResumenUsuarioAuditoria) => void
  generandoPdf?: boolean
}) {
  const [pestana, setPestana] = useState<'sesiones' | 'movimientos'>('sesiones')
  const [sesionAbierta, setSesionAbierta] = useState<string | null>(null)

  if (!usuario) return null

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={usuario.nombre}
      descripcion={`@${usuario.usuario}${usuario.cargo ? ` · ${usuario.cargo}` : ''} · Período ${desde} al ${hasta}`}
      ancho="xl"
      acciones={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            variant="soft"
            size="sm"
            icon={<FileText className="size-4" />}
            disabled={generandoPdf}
            onClick={() => onAbrirPdf(usuario)}
          >
            {generandoPdf ? 'Armando PDF…' : 'Vista previa PDF del usuario'}
          </Button>
          <Button onClick={onCerrar}>Cerrar</Button>
        </div>
      }
    >
      {/* KPIs del usuario */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border-hairline bg-canvas/50 rounded-xl border p-3.5">
          <div className="text-ink/50 flex items-center gap-1.5 text-xs font-medium">
            <Clock className="size-3.5" />
            Tiempo conectado
          </div>
          <div className="text-ink mt-1 text-xl font-bold tabular-nums">
            {fmtDuracionCorta(usuario.duracionSeg)}
          </div>
          <div className="text-ink/45 text-xs">
            {usuario.sesiones} {usuario.sesiones === 1 ? 'sesión' : 'sesiones'}
          </div>
        </div>

        <div className="border-hairline bg-canvas/50 rounded-xl border p-3.5">
          <div className="text-ink/50 flex items-center gap-1.5 text-xs font-medium">
            <LogIn className="size-3.5" />
            Entradas / Salidas
          </div>
          <div className="text-ink mt-1 text-xl font-bold tabular-nums">
            {usuario.accesos} / {usuario.desconexiones}
          </div>
          <div className="text-ink/45 text-xs">
            {usuario.enLinea ? 'En línea ahora mismo' : 'Desconectado ahora'}
          </div>
        </div>

        <div className="border-hairline bg-canvas/50 rounded-xl border p-3.5">
          <div className="text-ink/50 flex items-center gap-1.5 text-xs font-medium">
            <Activity className="size-3.5" />
            Acciones totales
          </div>
          <div className="text-ink mt-1 text-xl font-bold tabular-nums">
            {usuario.acciones}
          </div>
          <div className="text-ink/45 text-xs">
            {usuario.inserts} altas · {usuario.updates} cambios · {usuario.deletes} bajas
          </div>
        </div>

        <div className="border-hairline bg-canvas/50 rounded-xl border p-3.5">
          <div className="text-ink/50 flex items-center gap-1.5 text-xs font-medium">
            <Monitor className="size-3.5" />
            Módulo principal
          </div>
          <div className="text-ink mt-1 truncate text-base font-bold">
            {usuario.modulosTop[0]?.modulo ?? 'Solo lectura'}
          </div>
          <div className="text-ink/45 truncate text-xs">
            {usuario.modulosTop[0]
              ? `${usuario.modulosTop[0].cantidad} acciones en el período`
              : 'Sin escrituras guardadas'}
          </div>
        </div>
      </div>

      {/* Selector de subvista dentro del modal */}
      <div className="border-hairline mb-4 flex items-center gap-2 border-b pb-3">
        <button
          type="button"
          onClick={() => setPestana('sesiones')}
          className={cn(
            'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
            pestana === 'sesiones'
              ? 'bg-tierra-600 text-white'
              : 'text-ink/65 hover:bg-ink/6',
          )}
        >
          Sesiones ({sesiones.length})
        </button>
        <button
          type="button"
          onClick={() => setPestana('movimientos')}
          className={cn(
            'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
            pestana === 'movimientos'
              ? 'bg-tierra-600 text-white'
              : 'text-ink/65 hover:bg-ink/6',
          )}
        >
          Línea de actividad ({eventos.length})
        </button>
      </div>

      {pestana === 'sesiones' ? (
        sesiones.length === 0 ? (
          <p className="text-ink/45 py-10 text-center text-sm">
            No se encontraron sesiones para este usuario en el rango seleccionado.
          </p>
        ) : (
          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {sesiones.map((s) => {
              const abierta = sesionAbierta === s.id
              return (
                <div
                  key={s.id}
                  className="border-hairline bg-surface rounded-xl border p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => setSesionAbierta(abierta ? null : s.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ChevronRight
                        className={cn(
                          'text-ink/45 size-4 shrink-0 transition-transform',
                          abierta && 'rotate-90',
                        )}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-ink text-sm font-semibold">
                            {fechaHora(s.inicio_en)}
                          </span>
                          {s.estado === 'en_linea' ? (
                            <Chip tone="success">En línea</Chip>
                          ) : s.estado === 'inferida' ? (
                            <Chip tone="neutral">Reconstruida</Chip>
                          ) : (
                            <Chip tone="info">
                              {etiquetaMotivoFin(s.motivo_fin)}
                            </Chip>
                          )}
                        </div>
                        <p className="text-ink/55 mt-0.5 text-xs">
                          {s.resumenActividad}
                        </p>
                      </div>
                    </div>

                    <div className="text-right text-xs">
                      <div className="text-ink font-semibold tabular-nums">
                        {fmtDuracionCorta(s.duracion_segundos)}
                      </div>
                      <div className="text-ink/45">
                        {s.acciones_count} acciones
                      </div>
                    </div>
                  </button>

                  {abierta ? (
                    <div className="border-hairline mt-3 space-y-1.5 border-t pt-3">
                      <div className="text-ink/55 mb-2 flex flex-wrap gap-4 text-xs">
                        <span className="flex items-center gap-1">
                          <LogIn className="size-3.5 text-success" />
                          Entrada: {fechaHora(s.inicio_en)}
                        </span>
                        <span className="flex items-center gap-1">
                          <LogOut className="size-3.5 text-info" />
                          {s.estado === 'en_linea'
                            ? `Último latido: ${fechaHora(s.ultimo_latido)}`
                            : `Salida: ${fechaHora(s.fin_en ?? s.ultimo_latido)}`}
                        </span>
                        {s.ip ? <span className="font-mono">IP {s.ip}</span> : null}
                      </div>

                      {s.eventos.length === 0 ? (
                        <p className="text-ink/45 text-xs">
                          Sesión de solo consulta (no modificó registros).
                        </p>
                      ) : (
                        s.eventos.map((ev) => {
                          const interp = interpretarMovimientoHumano(ev, undefined)
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => onVerMovimiento(ev)}
                              className="hover:bg-ink/4 border-hairline flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <Chip tone={TONO[ev.operacion]}>
                                    {VERBOS[ev.operacion]}
                                  </Chip>
                                  <span className="text-ink truncate text-xs font-medium">
                                    {interp.frasePrincipal}
                                  </span>
                                </div>
                              </div>
                              <span className="text-ink/45 shrink-0 text-[11px] tabular-nums">
                                {fechaHora(ev.ocurrido_en)}
                              </span>
                            </button>
                          )
                        })
                      )}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        )
      ) : eventos.length === 0 ? (
        <p className="text-ink/45 py-10 text-center text-sm">
          Sin movimientos detallados en este rango.
        </p>
      ) : (
        <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
          {eventos.slice(0, 120).map((ev) => {
            const interp = interpretarMovimientoHumano(ev, undefined)
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onVerMovimiento(ev)}
                className="border-hairline hover:bg-ink/4 flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex flex-wrap items-center gap-2">
                    <Chip tone={TONO[ev.operacion]}>{VERBOS[ev.operacion]}</Chip>
                    <span className="text-ink/55 text-xs">
                      {ev.modulo ?? 'Sistema'}
                    </span>
                  </div>
                  <p className="text-ink text-sm font-medium">
                    {interp.frasePrincipal}
                  </p>
                </div>
                <span className="text-ink/45 shrink-0 text-xs tabular-nums">
                  {fechaHora(ev.ocurrido_en)}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
