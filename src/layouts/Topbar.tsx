import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  BellOff,
  BellRing,
  ChevronDown,
  LogOut,
  Menu,
  Monitor,
  Moon,
  PanelLeft,
  Smartphone,
  Sun,
  UserRound,
  WifiOff,
} from 'lucide-react'
import { Conversor } from '@/components/Conversor'
import { Notificaciones } from '@/components/Notificaciones'
import { Buscador } from '@/components/Buscador'
import { cn } from '@/lib/cn'
import { useSesion } from '@/lib/sesion'
import { cerrarSesion } from '@/lib/auth'
import { useTema } from '@/lib/tema'
import type { Tema } from '@/lib/tema'
import { useTasaBcv } from '@/lib/tasaBcv'
import { useMonedasConTasa, useTasaVigente, useTasasVigentes } from '@/lib/api/tasas'
import type { EstadoTiempoReal } from '@/lib/tiempoReal'
import { tasa as formatearTasa } from '@/lib/formato'
import { usePwaInstall } from '@/shared/hooks/usePwaInstall'
import {
  isPushHabilitado,
  soportaPush,
  suscribirCambioPush,
  togglePushHabilitado,
} from '@/shared/lib/webpush'
import { toast } from '@/shared/ui/Toast'

interface TopbarProps {
  onToggleCollapsed: () => void
  onOpenMobile: () => void
  collapsed: boolean
  tiempoReal: EstadoTiempoReal
}

/**
 * Aviso de que la pantalla dejó de actualizarse sola.
 *
 * Solo aparece cuando el enlace en vivo se cayó. Un distintivo permanente que
 * dijera "en vivo" sería ruido: lo normal no hace falta anunciarlo. Lo que sí
 * hay que decir es lo contrario, porque una pantalla quieta se ve exactamente
 * igual que una pantalla al día, y sobre esos números se paga y se despacha.
 */
function IndicadorEnVivo({ estado }: { estado: EstadoTiempoReal }) {
  if (estado !== 'sin-conexion') return null

  const explicacion =
    'Se perdió el enlace con el servidor. Recargue la página para actualizar los datos.'

  return (
    <span
      role="status"
      title={explicacion}
      aria-label={`Sin conexión en vivo. ${explicacion}`}
      // Visible también en el teléfono, solo que reducido al icono. Esconderlo
      // en pantallas chicas sería esconderlo justo donde la señal se cae: en el
      // patio y en los frentes, no en la oficina.
      className="border-warning/40 bg-warning-soft text-warning mr-1 flex shrink-0 items-center gap-1.5 rounded-full border py-1.5 pr-2.5 pl-2.5 text-xs font-medium sm:pr-3"
    >
      <WifiOff className="size-3.5 shrink-0" />
      <span className="hidden sm:inline">Sin conexión en vivo</span>
    </span>
  )
}

const opcionesTema: { valor: Tema; etiqueta: string; icono: typeof Sun }[] = [
  { valor: 'claro', etiqueta: 'Claro', icono: Sun },
  { valor: 'oscuro', etiqueta: 'Oscuro', icono: Moon },
  { valor: 'sistema', etiqueta: 'Sistema', icono: Monitor },
]

/**
 * Tasa del día.
 *
 * No es un adorno: cada documento que se emita hoy se congela a esta tasa. Por
 * eso el estado importa tanto como el número — una tasa de ayer mostrada como
 * si fuera de hoy hace que todo lo registrado quede mal valorado, y eso no se
 * descubre hasta el cierre del mes.
 *
 * ENSEÑA DOS COSAS PORQUE SON DOS COSAS
 *
 * Lo que el BCV publica y lo que el sistema tiene registrado no son lo mismo.
 * Las tasas no se registran solas a propósito: una vez guardadas no se
 * corrigen, así que alguien tiene que confirmarlas.
 *
 * Este indicador enseñaba solo la publicada, con su punto verde y su «hoy», y
 * eso era un problema: el día que el BCV publica y nadie la carga, arriba se
 * lee la nueva mientras los documentos salen con la de ayer. Quien mira la
 * barra cree que está todo bien. Christopher lo vio de frente —dos números
 * distintos en la misma pantalla— y tenía razón en preguntar.
 *
 * Ahora el punto verde significa una sola cosa: lo que ves es lo que se va a
 * usar. Si no coinciden, el indicador se pone ámbar y lleva a arreglarlo.
 */
function IndicadorTasa() {
  const { data, isPending, isError } = useTasaBcv()
  const registrada = useTasaVigente()

  /*
    LA PRINCIPAL SE VE; LAS DEMÁS SE DESPLIEGAN

    La barra enseña el dólar porque es con lo que se mide el sistema, pero la
    cantera también cobra en euros y en USDT. Ponerlas las tres una al lado de
    otra llenaría la barra y no escalaría a la cuarta.

    Las demás se piden solo al abrir. Consultarlas en cada carga de página sería
    una llamada por moneda para un dato que casi nadie mira.
  */
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const monedas = useMonedasConTasa()
  const otras = useTasasVigentes(
    monedas.data?.filter((m) => m.codigo !== 'USD'),
    abierto,
  )

  useEffect(() => {
    if (!abierto) return

    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false)
    }
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)

    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', escape)
    }
  }, [abierto])

  if (isPending) {
    return (
      <div className="border-hairline bg-surface mr-1 hidden items-center gap-2.5 rounded-full border py-1.5 pr-3 pl-3 sm:flex">
        <span className="bg-ink/20 size-1.5 shrink-0 animate-pulse rounded-full" />
        <div className="leading-tight">
          <span className="text-ink/45 text-2xs block">Tasa BCV</span>
          <span className="bg-ink/10 mt-0.5 block h-3 w-20 animate-pulse rounded" />
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div
        title="No se pudo consultar la tasa. Verifique la conexión antes de emitir documentos."
        className="border-danger/30 bg-danger-soft mr-1 hidden items-center gap-2.5 rounded-full border py-1.5 pr-3 pl-3 sm:flex"
      >
        <span className="bg-danger size-1.5 shrink-0 rounded-full" />
        <div className="leading-tight">
          <span className="text-ink/45 text-2xs block">Tasa BCV</span>
          <span className="text-danger block text-sm font-semibold">No disponible</span>
        </div>
      </div>
    )
  }

  const fechaCorta = data.fecha.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })
  const esNoHabil = Boolean(data.esBancario || data.esFinDeSemana)

  // La publicada de hoy está, pero el sistema todavía valora con una anterior
  // —o con ninguna—. En feriado bancario o fin de semana no se marca como sin registrar
  // si el sistema ya tomó la tasa vigente/efectiva (o una corrección manual).
  const sinRegistrar =
    data.vigente &&
    !registrada.isPending &&
    (!registrada.data ||
      (registrada.data.arrastrada && !registrada.data.esFeriadoBancario && !registrada.data.esFinDeSemana))

  const valorMostrar =
    registrada.data &&
    (registrada.data.esManual || (!registrada.data.arrastrada && Number(registrada.data.tasa) > data.valor))
      ? Number(registrada.data.tasa)
      : data.valor

  const enCalma = data.vigente && !sinRegistrar

  const etiquetaDia = esNoHabil
    ? data.diaValorNombre ?? 'Lunes'
    : data.vigente
      ? 'hoy'
      : fechaCorta

  const contenido = (
    <>
      <span
        className={cn('size-1.5 shrink-0 rounded-full', enCalma ? 'bg-success' : 'bg-warning')}
      />
      <div className="leading-tight">
        <span className="text-ink/45 text-2xs block">
          Tasa BCV · {etiquetaDia}
          {data.esBancario ? ' · Bancario' : data.esFinDeSemana ? ' · Fin de semana' : ''}
          {registrada.data?.esManual ? ' · Manual' : ''}
          {sinRegistrar ? ' · sin registrar' : ''}
        </span>
        <span className="text-ink/90 tabular block text-sm font-semibold">
          Bs {formatearTasa(valorMostrar)}
        </span>
      </div>
    </>
  )

  const clases = cn(
    'mr-1 hidden items-center gap-2.5 rounded-full border py-1.5 pr-3 pl-3 sm:flex',
    enCalma ? 'border-hairline bg-surface' : 'border-warning/40 bg-warning-soft',
  )

  return (
    <div ref={caja} className="relative mr-1 hidden sm:block">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        title={
          data.esBancario
            ? `Feriado bancario (${data.motivoBancario ?? 'SUDEBAN'}): Rige la tasa oficial BCV del día ${data.diaValorNombre ?? 'Martes'} (${data.fechaValor}).`
            : data.esFinDeSemana
              ? `Fin de semana: Rige la tasa oficial BCV del ${data.diaValorNombre ?? 'Lunes'} (${data.fechaValor}).`
              : sinRegistrar
                ? 'El BCV ya publicó la tasa de hoy y el sistema todavía valora con otra. Abra para arreglarlo.'
                : data.vigente
                  ? 'Tasa publicada hoy y registrada en el sistema. Abra para ver las demás monedas y convertir.'
                  : `La última tasa publicada es del ${fechaCorta}. Confirme antes de emitir documentos.`
        }
        className={cn(clases, 'flex transition-colors', sinRegistrar && 'hover:border-warning/60')}
      >
        {contenido}
        <ChevronDown
          className={cn('text-ink/35 ml-0.5 size-3.5 transition-transform', abierto && 'rotate-180')}
        />
      </button>

      {abierto ? (
        <div className="border-ink/15 bg-surface absolute top-full right-0 z-50 mt-2 w-80 rounded-[10px] border p-4 shadow-xl">
          {/* Feriado bancario o fin de semana aviso informativo */}
          {esNoHabil ? (
            <Link
              to="/app/tasas?tab=calendario"
              onClick={() => setAbierto(false)}
              className="border-amber-500/30 bg-amber-500/10 mb-3 block rounded-[6px] border p-2.5 text-xs text-ink"
            >
              <div className="flex items-center gap-1.5 font-semibold text-amber-400">
                <span>🏦</span>
                <span>
                  {data.esBancario
                    ? `Hoy es feriado bancario (${data.motivoBancario ?? 'SUDEBAN'})`
                    : 'Fin de semana · calendario bancario'}
                </span>
              </div>
              <p className="text-ink/75 mt-0.5 text-2xs leading-relaxed">
                Rige la tasa oficial BCV del día {data.diaValorNombre ?? 'Lunes'} ({data.fechaValor}). Ver calendario →
              </p>
            </Link>
          ) : null}

          {/* Lo que hay que arreglar va primero: si el sistema valora con una
              tasa vieja, eso importa más que cualquier conversión. */}
          {sinRegistrar ? (
            <Link
              to="/app/tasas"
              onClick={() => setAbierto(false)}
              className="border-warning/30 bg-warning-soft mb-3 block rounded-[6px] border p-2.5"
            >
              <p className="text-ink/85 text-xs font-medium">La tasa de hoy no está registrada</p>
              <p className="text-ink/60 mt-0.5 text-2xs leading-relaxed">
                {registrada.data
                  ? `El sistema valora con la del ${new Date(`${registrada.data.fecha}T12:00:00`).toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })}. Regístrela antes de emitir.`
                  : 'Sin ninguna tasa registrada no se puede emitir nada.'}
              </p>
            </Link>
          ) : null}

          <p className="text-ink/45 text-2xs mb-2 font-medium tracking-wide uppercase">
            Con lo que valora el sistema
          </p>

          <ul className="space-y-1.5">
            <li className="flex items-baseline justify-between gap-3">
              <span className="text-ink/70 text-sm">Dólar</span>
              <span className="tabular text-ink/90 text-sm font-semibold">
                {registrada.data ? `Bs ${formatearTasa(registrada.data.tasa)}` : 'sin registrar'}
              </span>
            </li>

            {otras.datos.map(({ moneda, tasa }) => (
              <li key={moneda.codigo} className="flex items-baseline justify-between gap-3">
                <span className="text-ink/70 text-sm">{moneda.nombre}</span>
                <span
                  className={cn(
                    'tabular text-sm',
                    tasa ? 'text-ink/90 font-semibold' : 'text-ink/35',
                  )}
                >
                  {tasa ? `Bs ${formatearTasa(tasa.tasa)}` : 'sin registrar'}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-hairline mt-3 border-t pt-3">
            <Conversor compacto />
          </div>

          <div className="mt-3 flex items-center justify-between border-hairline border-t pt-3 text-xs">
            <Link
              to="/app/tasas?tab=tasas"
              onClick={() => setAbierto(false)}
              className="text-royal-600 hover:underline"
            >
              Ver y registrar tasas →
            </Link>
            <Link
              to="/app/tasas?tab=calendario"
              onClick={() => setAbierto(false)}
              className="text-amber-500 font-medium hover:underline inline-flex items-center gap-1"
            >
              <span>📅</span>
              <span>Calendario bancario</span>
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function Topbar({
  onToggleCollapsed,
  onOpenMobile,
  collapsed,
  tiempoReal,
}: TopbarProps) {
  const { nombre, usuario, iniciales } = useSesion()
  const { tema, setTema } = useTema()
  const { isInstallable, promptInstall } = usePwaInstall()
  const [pushActivo, setPushActivo] = useState(() => isPushHabilitado())
  const [menuAbierto, setMenuAbierto] = useState(false)
  const contenedorMenu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return suscribirCambioPush(() => setPushActivo(isPushHabilitado()))
  }, [])

  // Cierra al pulsar fuera o con Escape. Un menú que solo cierra pulsando de
  // nuevo su botón se queda abierto tapando contenido.
  useEffect(() => {
    if (!menuAbierto) return

    const alPulsarFuera = (evento: MouseEvent) => {
      if (!contenedorMenu.current?.contains(evento.target as Node)) setMenuAbierto(false)
    }
    const alPulsarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setMenuAbierto(false)
    }

    document.addEventListener('mousedown', alPulsarFuera)
    document.addEventListener('keydown', alPulsarTecla)
    return () => {
      document.removeEventListener('mousedown', alPulsarFuera)
      document.removeEventListener('keydown', alPulsarTecla)
    }
  }, [menuAbierto])

  return (
    <header className="bg-canvas/85 sticky top-0 z-30 backdrop-blur-md">
      <div className="flex h-16 items-center gap-2 px-4 sm:px-6">
        {/* Abrir cajón en móvil */}
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Abrir menú"
          className="text-ink/60 hover:bg-ink/6 hover:text-ink/90 flex size-9 items-center justify-center rounded-md transition-colors lg:hidden"
        >
          <Menu className="size-5" />
        </button>

        {/* Contraer / expandir en escritorio */}
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
          className="text-ink/60 hover:bg-ink/6 hover:text-ink/90 hidden size-9 items-center justify-center rounded-md transition-colors lg:flex"
        >
          <PanelLeft className={cn('size-5 transition-transform', collapsed && 'rotate-180')} />
        </button>

        {/* Búsqueda. Llevaba puesta desde el principio sin `onClick`: un botón
            con su atajo dibujado al lado que no hacía nada. */}
        <Buscador />

        <div className="flex-1" />

        <IndicadorEnVivo estado={tiempoReal} />

        <IndicadorTasa />

        {isInstallable ? (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="text-ink/75 hover:bg-ink/6 hover:text-ink/95 border-hairline hidden items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors sm:inline-flex"
            title="Instalar La Cantera como aplicación (PWA)"
          >
            <Smartphone className="size-3.5" />
            <span>Instalar app</span>
          </button>
        ) : null}

        <Notificaciones />

        {/* Usuario */}
        <div className="relative ml-1" ref={contenedorMenu}>
          <button
            type="button"
            onClick={() => setMenuAbierto((v) => !v)}
            aria-expanded={menuAbierto}
            aria-haspopup="menu"
            className="hover:bg-ink/6 flex items-center gap-2 rounded-md py-1 pr-2 pl-1 transition-colors"
          >
            <span className="bg-royal-600 flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">
              {iniciales}
            </span>
            <span className="text-ink/80 hidden max-w-[140px] truncate text-sm font-medium md:inline">
              {nombre}
            </span>
            <ChevronDown
              className={cn(
                'text-ink/45 hidden size-4 transition-transform md:inline',
                menuAbierto && 'rotate-180',
              )}
            />
          </button>

          {menuAbierto ? (
            <div
              role="menu"
              className="bg-surface shadow-popover rounded-card border-hairline absolute right-0 mt-2 w-60 overflow-hidden border py-1"
            >
              <div className="border-hairline border-b px-3 py-2.5">
                <p className="text-ink/85 truncate text-sm font-medium">{nombre}</p>
                <p className="text-ink/45 truncate text-xs">{usuario}</p>
              </div>

              {/* Tema: los tres estados a la vista. Un botón que rota entre
                  modos obliga a pulsarlo para descubrir qué opciones hay. */}
              <div className="border-hairline border-b px-3 py-2.5">
                <p className="text-ink/45 mb-1.5 text-2xs font-semibold tracking-wider uppercase">
                  Apariencia
                </p>
                <div className="bg-ink/6 flex gap-0.5 rounded-md p-0.5">
                  {opcionesTema.map(({ valor, etiqueta, icono: Icono }) => (
                    <button
                      key={valor}
                      type="button"
                      onClick={() => setTema(valor)}
                      aria-pressed={tema === valor}
                      className={cn(
                        'flex flex-1 flex-col items-center gap-1 rounded px-1 py-1.5 text-2xs font-medium transition-colors',
                        tema === valor
                          ? 'bg-surface text-ink/90 shadow-control'
                          : 'text-ink/55 hover:text-ink/80',
                      )}
                    >
                      <Icono className="size-4" />
                      {etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              <Link
                to="/app/cuenta"
                role="menuitem"
                onClick={() => setMenuAbierto(false)}
                className="text-ink/75 hover:bg-ink/6 hover:text-ink/90 flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors"
              >
                <UserRound className="size-[18px]" />
                Mi cuenta
              </Link>

              {soportaPush() ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const siguiente = !pushActivo
                    void togglePushHabilitado(siguiente).then((res) => {
                      setPushActivo(isPushHabilitado())
                      if (!res.ok) {
                        toast(res.motivo ?? 'No se pudo cambiar el estado push.', 'warning')
                      } else {
                        toast(
                          siguiente ? 'Notificaciones push activadas.' : 'Notificaciones push pausadas.',
                          'success',
                        )
                      }
                    })
                  }}
                  className="text-ink/75 hover:bg-ink/6 hover:text-ink/90 flex w-full items-center justify-between gap-2.5 px-3 py-2.5 text-left text-sm transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    {pushActivo ? (
                      <BellRing className="size-[18px] text-emerald-500" />
                    ) : (
                      <BellOff className="size-[18px]" />
                    )}
                    Push {pushActivo ? 'activo' : 'pausado'}
                  </span>
                </button>
              ) : null}

              {isInstallable ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAbierto(false)
                    void promptInstall()
                  }}
                  className="text-ink/75 hover:bg-ink/6 hover:text-ink/90 flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors"
                >
                  <Smartphone className="size-[18px]" />
                  Instalar aplicación
                </button>
              ) : null}

              <button
                type="button"
                role="menuitem"
                onClick={() => void cerrarSesion()}
                className="text-ink/75 hover:bg-ink/6 hover:text-ink/90 flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors"
              >
                <LogOut className="size-[18px]" />
                Cerrar sesión
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
