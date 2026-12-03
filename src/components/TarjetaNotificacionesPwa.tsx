import { useMisPermisos } from '@/lib/api/usuarios'
import { useState } from 'react'
import { Bell, BellOff, BellRing, CheckCircle2, Smartphone, TriangleAlert } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { usePwaInstall } from '@/shared/hooks/usePwaInstall'
import {
  modulosNotifDisponibles,
  estadoPermisoNotif,
  getModulosNotifActivos,
  isPushHabilitado,
  probarNotificacionPush,
  setModuloNotifActivo,
  soportaPush,
  togglePushHabilitado,
  type ModuloNotifKey,
} from '@/shared/lib/webpush'

/**
 * Notificaciones Push y aplicación instalable (PWA) en este dispositivo.
 */
export function TarjetaNotificacionesPwa() {
  const { isInstallable, isInstalled, promptInstall } = usePwaInstall()
  const { puede, resuelto } = useMisPermisos()
  const modulosDisponibles = modulosNotifDisponibles((modulo) => resuelto && puede(modulo, 'LECTURA'))
  const soportado = soportaPush()
  const [permiso, setPermiso] = useState(() => estadoPermisoNotif())
  const [pushActivo, setPushActivo] = useState(() => isPushHabilitado())
  const [modulos, setModulos] = useState(() => getModulosNotifActivos())
  const [trabajando, setTrabajando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [fallo, setFallo] = useState('')

  const alternarPush = async (habilitar: boolean) => {
    setAviso('')
    setFallo('')
    setTrabajando(true)
    try {
      const res = await togglePushHabilitado(habilitar)
      setPermiso(estadoPermisoNotif())
      setPushActivo(isPushHabilitado())
      if (!res.ok) {
        setFallo(res.motivo ?? 'No se pudo cambiar el estado de las notificaciones.')
      } else {
        setAviso(
          habilitar
            ? 'Notificaciones push activadas en este equipo.'
            : 'Notificaciones push pausadas en este equipo.',
        )
      }
    } finally {
      setTrabajando(false)
    }
  }

  const enviarPrueba = async () => {
    setAviso('')
    setFallo('')
    setTrabajando(true)
    try {
      const res = await probarNotificacionPush()
      setPermiso(estadoPermisoNotif())
      setPushActivo(isPushHabilitado())
      if (!res.ok) {
        setFallo(res.motivo ?? 'No se pudo mostrar la notificación de prueba.')
      } else {
        setAviso('Notificación de prueba enviada al sistema operativo.')
      }
    } finally {
      setTrabajando(false)
    }
  }

  const alternarModulo = (key: ModuloNotifKey) => {
    const siguiente = !(modulos[key] ?? true)
    const actualizados = setModuloNotifActivo(key, siguiente)
    setModulos({ ...actualizados })
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="App instalable (PWA) y notificaciones push"
        subtitle="Reciba alertas del navegador y del sistema operativo incluso cuando cambie de pestaña."
        action={
          isInstalled ? (
            <Chip tone="success">
              <CheckCircle2 className="size-3.5" />
              App instalada
            </Chip>
          ) : isInstallable ? (
            <Button size="sm" variant="primary" onClick={() => void promptInstall()}>
              <Smartphone className="size-4" />
              Instalar aplicación
            </Button>
          ) : (
            <Chip tone="neutral">Navegador web</Chip>
          )
        }
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-hairline px-3.5 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {pushActivo ? (
              <BellRing className="size-4 text-emerald-500" />
            ) : (
              <BellOff className="size-4 text-ink/45" />
            )}
            <span className="text-sm font-medium text-ink/90">
              {!soportado
                ? 'Este navegador no soporta Web Push'
                : permiso === 'denied'
                  ? 'Permiso bloqueado en el navegador'
                  : pushActivo
                    ? 'Alertas push activas en este dispositivo'
                    : 'Alertas push desactivadas'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink/55">
            {permiso === 'denied'
              ? 'Para activarlas, habilite las notificaciones para este sitio desde el candado de la barra de direcciones.'
              : 'La configuración aplica por dispositivo y se combina con la suscripción del navegador.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {soportado && permiso !== 'denied' ? (
            <Button
              size="sm"
              variant={pushActivo ? 'outline' : 'primary'}
              disabled={trabajando}
              onClick={() => void alternarPush(!pushActivo)}
            >
              <Bell className="size-4" />
              {pushActivo ? 'Pausar push' : 'Activar push'}
            </Button>
          ) : null}

          {soportado && permiso !== 'denied' ? (
            <Button
              size="sm"
              variant="outline"
              disabled={trabajando}
              onClick={() => void enviarPrueba()}
            >
              Enviar prueba
            </Button>
          ) : null}
        </div>
      </div>

      {fallo ? (
        <div className="border-danger/30 bg-danger-soft text-danger mt-3 flex items-start gap-2 rounded-[6px] border p-2.5 text-xs">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{fallo}</span>
        </div>
      ) : null}

      {aviso ? (
        <div className="border-success/30 bg-success/12 text-success mt-3 flex items-start gap-2 rounded-[6px] border p-2.5 text-xs">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>{aviso}</span>
        </div>
      ) : null}

      <div className="mt-4">
        <p className="text-ink/55 mb-2 text-xs font-medium">
          Módulos habilitados para avisos push en este equipo
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {modulosDisponibles.map((m) => {
            const activo = modulos[m.key] ?? true
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => alternarModulo(m.key)}
                aria-pressed={activo}
                className="flex items-start justify-between gap-2 rounded-[6px] border border-hairline px-3 py-2 text-left transition-colors hover:bg-ink/5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-medium text-ink/85">
                    <span>{m.icono}</span>
                    <span className="truncate">{m.label}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink/50">{m.hint}</p>
                </div>
                <Chip tone={activo ? 'success' : 'neutral'}>
                  {activo ? 'Activo' : 'Silenciado'}
                </Chip>
              </button>
            )
          })}
        </div>
      </div>
    </Card>
  )
}
