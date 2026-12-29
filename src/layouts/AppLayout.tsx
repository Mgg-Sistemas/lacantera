import { Component, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { NavegacionRrhh } from '@/pages/nomina/NavegacionRrhh'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { useTiempoReal } from '@/lib/tiempoReal'
import { useLatido } from '@/lib/api/usuarios'
import { bloquearScroll } from '@/lib/bloqueoDeScroll'
import { useNotificacionesGlobalesPush } from '@/shared/ui/useNotificacionesGlobalesPush'

const CLAVE_COLAPSADO = 'lacantera:sidebar-colapsado'

/**
 * Red de seguridad del área de contenido: si una pantalla lanza una excepción
 * inesperada al dibujarse, conserva puestos el menú lateral y la barra superior
 * y muestra el fallo con opción de volver o reintentar, en vez de desmontar
 * toda la aplicación a un fondo vacío.
 */
class FronteraDePantalla extends Component<
  { children: ReactNode },
  { error: unknown }
> {
  state: { error: unknown } = { error: null }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  componentDidCatch(error: unknown) {
    console.error('Fallo al mostrar la pantalla:', error)
  }

  render() {
    if (this.state.error !== null) {
      return (
        <Card className="mx-auto mt-8 max-w-xl">
          <h2 className="text-ink/90 text-lg font-semibold">
            No se pudo mostrar esta pantalla
          </h2>
          <p className="text-ink/55 mt-1 text-sm">
            Sus datos siguen intactos. Puede volver atrás o intentar abrirla de nuevo.
          </p>
          <ErrorDeCarga error={this.state.error} className="mt-4" />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => window.history.back()}>
              Volver
            </Button>
            <Button size="sm" onClick={() => this.setState({ error: null })}>
              Reintentar
            </Button>
          </div>
        </Card>
      )
    }
    return this.props.children
  }
}

export function AppLayout() {
  /*
    La señal de vida, una sola para toda la aplicacion.

    Va aqui y no en la pantalla que enseña los conectados, porque lo que hay
    que saber es quien esta usando el sistema, no quien esta mirando la lista.
  */
  useLatido()
  useNotificacionesGlobalesPush()

  // Se recuerda entre sesiones: quien trabaja todo el día en tablas anchas
  // deja el menú contraído y no quiere volver a hacerlo cada mañana.
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(CLAVE_COLAPSADO) === 'true',
  )
  const [mobileOpen, setMobileOpen] = useState(false)

  // La ruta actual, para reiniciar la entrada del contenido en cada pantalla.
  const { pathname, search } = useLocation()
  const [rutaPendiente, setRutaPendiente] = useState<string | null>(null)
  const rutaActual = `${pathname}${search}`

  useEffect(() => {
    setRutaPendiente(null)
  }, [pathname, search])

  const navegando = rutaPendiente !== null && rutaPendiente !== rutaActual

  // Contraer es una decisión de escritorio. En un teléfono el menú es un cajón
  // que tapa la pantalla: mostrarlo en modo icono deja al usuario adivinando
  // qué significa cada símbolo, sin ganar nada de espacio a cambio.
  const esEscritorio = useMediaQuery('(min-width: 1024px)')
  const contraido = esEscritorio && collapsed

  // El enlace en vivo se abre una sola vez para toda la aplicación. Uno por
  // pantalla multiplicaría las conexiones sin ganar nada: lo que cambia no es
  // lo que se está mirando, es la base.
  const tiempoReal = useTiempoReal()

  const esTelefonoDelivery =
    pathname === '/app/delivery/telefono' ||
    pathname === '/app/carga-pesada/telefono'

  useEffect(() => {
    localStorage.setItem(CLAVE_COLAPSADO, String(collapsed))
  }, [collapsed])

  // Bloquea el scroll del fondo mientras el cajón móvil está abierto. Con
  // contador: ver `bloqueoDeScroll.ts` — un modal abierto a la vez que el
  // cajón no deja el scroll trabado al cerrar cualquiera de los dos.
  useEffect(() => {
    if (!mobileOpen) return
    const liberar = bloquearScroll()
    return liberar
  }, [mobileOpen])

  if (esTelefonoDelivery) {
    return (
      <div className="bg-canvas min-h-svh">
        <Suspense fallback={<Cargando />}>
          <FronteraDePantalla>
            <Outlet />
          </FronteraDePantalla>
        </Suspense>
      </div>
    )
  }

  return (
    <div className="bg-canvas min-h-svh">
      {navegando ? (
        <div
          aria-hidden="true"
          className="bg-royal-600/20 fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden"
        >
          <div className="via-royal-500 to-royal-600 h-full w-full bg-[linear-gradient(90deg,transparent_0%,currentColor_50%,transparent_100%)] text-royal-600 bg-[length:220%_100%] motion-safe:animate-[comprasShimmer_1.1s_ease-in-out_infinite]" />
        </div>
      ) : null}
      <Sidebar
        collapsed={contraido}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onNavegarA={(ruta) => {
          if (ruta !== rutaActual) setRutaPendiente(ruta)
        }}
      />

      <div
        className={cn(
          'transition-[padding] duration-200 ease-out',
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]',
        )}
      >
        <Topbar
          collapsed={collapsed}
          tiempoReal={tiempoReal}
          onToggleCollapsed={() => setCollapsed((v) => !v)}
          onOpenMobile={() => setMobileOpen(true)}
        />

        {/* Cada pantalla llega en su propio archivo y se pide al entrar en
            ella. La espera va aquí dentro, no encima de todo: el menú y la
            barra siguen puestos, así que se ve una pantalla cargando y no la
            aplicación reiniciándose. */}
        <main className="px-4 pb-10 sm:px-6">
          <Suspense fallback={<Cargando />}>
            {/*
              Cada pantalla entra, no aparece de golpe.

              Es el mismo gesto del acceso y de la portada, y aquí hace un
              trabajo además de estético: el menú y la barra no se mueven al
              navegar, así que sin nada que cambie visiblemente cuesta saber si
              el clic surtió efecto. Que el contenido suba un poco al llegar lo
              confirma sin decir nada.

              La `key` es la ruta: React vuelve a montar el bloque al cambiar de
              pantalla y la animación se repite. Va dentro del Suspense y no
              fuera, porque envolviéndolo cada navegación remontaría también la
              espera y se vería el "cargando" parpadear en pantallas que ya
              estaban descargadas.

              400 ms y no los 800 de la portada: allí la entrada es el
              espectáculo y aquí es un acuse de recibo. Las guías de UX cortan
              las transiciones de pantalla en 400 ms, y con razón — esto se
              repite decenas de veces al día.
            */}
            <div key={pathname} className="anim-surgir [animation-duration:400ms]">
              <FronteraDePantalla>
                {(pathname === '/app/nomina' || pathname.startsWith('/app/nomina/')) && <NavegacionRrhh />}
                <Outlet />
              </FronteraDePantalla>
            </div>
          </Suspense>
        </main>
      </div>
    </div>
  )
}
