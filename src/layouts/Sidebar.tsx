import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { BookOpen, ChevronDown, ClipboardList, X } from 'lucide-react'
import { moduloDeRuta, navigation, PANTALLAS_DE_TELEFONO } from '@/config/navigation'
import type { NavItem, NavSection, NavChild } from '@/config/navigation'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/cn'
import { useSesion } from '@/lib/sesion'
import { useMisAcciones, useMisPermisos, useSoloTelefono } from '@/lib/api/usuarios'
import { useAlmacenes } from '@/lib/api/inventario'
import { esAjeno } from '@/lib/deQuien'
import { almacenesDeInventario, enlaceInventarioActivo, rutaDeAlmacen } from '@/pages/inventario/depositos'
import { useMisRoles } from '@/lib/api/catalogo'
import { puedeVerInversion } from '@/lib/inversionBalance'

interface SidebarProps {
  collapsed: boolean
  /** Estado del cajón en móvil. En escritorio siempre es false. */
  mobileOpen: boolean
  onCloseMobile: () => void
  onNavegarA?: (ruta: string) => void
}

/**
 * El menú de quien está mirando.
 *
 * Un enlace a un módulo sin permiso no es un atajo prohibido: es una pantalla
 * que se abre vacía, porque la base no devuelve las filas. Vale más no
 * ofrecerla. Mientras los permisos no han llegado se muestra el menú entero —
 * un riel vacío durante medio segundo se lee como que el sistema se rompió.
 */
function menuVisible(
  puede: (m: string) => boolean,
  resuelto: boolean,
  esAdmin: boolean,
  veInversion: boolean,
): NavSection[] {
  if (!resuelto) return navigation

  return navigation
    .map((seccion) => ({
      ...seccion,
      items: seccion.items
        .map((item) => ({
          ...item,
          children: item.children?.filter(
            (hijo) =>
              // Una pantalla puede quedar fuera del MVP aunque su módulo entre.
              // Pesa más que cualquier permiso, igual que a nivel de módulo.
              !hijo.fueraDelMvp &&
              // `soloAdmin` va por encima del permiso de módulo: la auditoría no
              // se reparte por módulos, se tiene o no se tiene.
              (hijo.soloAdmin ? esAdmin : true) &&
              (hijo.soloInversion ? veInversion : esAdmin || puede(moduloDeRuta(hijo.to))),
          ),
        }))
        .filter((item) => {
          // Fuera del MVP pesa más que cualquier permiso, y más que ser
          // ADMIN: el MVP se enseña desde una cuenta que puede todo.
          if (item.fueraDelMvp) return false
          // La ayuda del sistema no se reparte por permisos: ver `siempre`.
          if (item.siempre) return true
          return item.children ? item.children.length > 0 : (esAdmin || puede(moduloDeRuta(item.to ?? '/app')))
        }),
    }))
    .filter((seccion) => seccion.items.length > 0)
}

/**
 * El menú de quien solo entra por teléfono.
 *
 * No es `menuVisible` con un filtro más: esta cuenta no tiene ningún módulo
 * de escritorio, así que no hay nada que recorrer en `navigation`. Se ofrece
 * un enlace directo por cada pantalla de teléfono que ya tiene (la misma
 * lista que usa `Entrada.tsx` para aterrizar y `ExigePermiso` para cerrar el
 * resto) y el manual, que se ve siempre.
 */
function seccionesSoloTelefono(puedeAccion: (accion: string) => boolean): NavSection[] {
  const vistas = new Set<string>()
  const pantallas = PANTALLAS_DE_TELEFONO.filter((p) => {
    if (!puedeAccion(p.accion) || vistas.has(p.ruta)) return false
    vistas.add(p.ruta)
    return true
  })

  return [
    {
      items: pantallas.map((p) => ({ label: p.label, icon: p.icon, to: p.ruta })),
    },
    {
      items: [
        // Pedir lo puede cualquiera, también desde el teléfono (06/11/2026).
        { label: 'Solicitudes de pedido', icon: ClipboardList, to: '/app/pedidos', siempre: true },
        { label: 'Manual de usuario', icon: BookOpen, to: '/app/manual', siempre: true },
      ],
    },
  ]
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile, onNavegarA }: SidebarProps) {
  const { pathname } = useLocation()
  const { nombre, usuario, iniciales } = useSesion()
  const { puede, resuelto: permisosResueltos } = useMisPermisos()
  const { puede: tieneRol, roles: misRoles } = useMisRoles()
  /*
    ASISTENCIA TAMBIÉN SE ENSEÑA CON LA CASILLA DE ESCANEAR.
    `ASISTENCIA.ESCANEAR` deja marcar y leer sin el nivel de módulo completo
    —genesis, por ejemplo—; sin este agujero, el menú escondería el módulo
    aunque la reja de la ruta y la base ya la dejaran entrar.
  */
  const { puede: puedeAccion, resuelto: accionesResueltas } = useMisAcciones()
  const esAdmin =
    tieneRol('ADMIN') ||
    usuario === 'admin' ||
    usuario === 'admin_' ||
    (typeof nombre === 'string' && nombre.toLowerCase().includes('administrador'))
  const puedeVerModulo = (m: string) =>
    esAdmin ||
    puede(m) ||
    (m === 'RETENCIONES' && (puede('COMPRAS') || puede('TESORERIA') || esAdmin)) ||
    (m === 'ASISTENCIA' && puedeAccion('ASISTENCIA.ESCANEAR')) ||
    (m === 'COMPRAS' && (puede('TESORERIA') || esAdmin))
  const { soloTelefono, resuelto: telefonoResuelto } = useSoloTelefono()
  const inventarioVisible = (permisosResueltos || esAdmin) && puedeVerModulo('INVENTARIO') && !soloTelefono
  const { data: almacenes } = useAlmacenes(true, false, inventarioVisible)
  const veInversion = puedeVerInversion({
    esAdmin,
    roles: misRoles,
    puedeTesoreria: puede('TESORERIA'),
  })
  const secciones =
    telefonoResuelto && soloTelefono
      ? seccionesSoloTelefono(puedeAccion)
      : menuVisible(
          puedeVerModulo,
          (permisosResueltos || esAdmin) && (accionesResueltas || esAdmin),
          esAdmin,
          veInversion,
        )
          .map((seccion) => ({
            ...seccion,
            items: seccion.items.map((item) => {
              const hijos = item.children
              if (!hijos?.some((hijo) => hijo.to === '/app/inventario')) return item
              const listaSitios = almacenesDeInventario(almacenes ?? []).sort(
                (x, y) =>
                  Number(esAjeno(x.propietario)) - Number(esAjeno(y.propietario)) ||
                  x.nombre.localeCompare(y.nombre, 'es'),
              )
              const enlaces = listaSitios.map((a) => ({
                label: esAjeno(a.propietario) ? `${a.nombre} · Tercero` : a.nombre,
                to: rutaDeAlmacen(a.id),
              }))
              return { ...item, children: hijos.flatMap((hijo) =>
                hijo.to === '/app/inventario' ? [hijo, ...enlaces] : [hijo],
              ) }
            }),
          }))

  // Un grupo abierto a la vez: con ocho módulos, permitir varios abiertos
  // convierte el riel en una lista de cuarenta líneas.
  const [openGroup, setOpenGroup] = useState<string | null>(null)

  const groupContains = (item: NavItem) =>
    item.children?.some((child) => pathname.startsWith(child.to)) ?? false

  // Al navegar, abre el grupo que contiene la ruta actual.
  useEffect(() => {
    const active = navigation
      .flatMap((section) => section.items)
      .find((item) => groupContains(item))
    if (active) setOpenGroup(active.label)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  // Colapsado no puede tener submenús desplegados: no hay ancho para el texto.
  useEffect(() => {
    if (collapsed) setOpenGroup(null)
  }, [collapsed])

  return (
    <>
      {/* Velo en móvil */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={onCloseMobile}
          className="bg-ink/40 fixed inset-0 z-40 lg:hidden"
        />
      )}

      <aside
        className={cn(
          'bg-surface fixed inset-y-0 left-0 z-50 flex flex-col border-r transition-[width,transform] duration-200 ease-out',
          'border-hairline',
          collapsed ? 'w-[72px]' : 'w-[260px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* Cabecera */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center',
            collapsed ? 'justify-center px-3' : 'justify-between pr-3 pl-5',
          )}
        >
          <NavLink
            to="/app"
            onClick={() => {
              onNavegarA?.('/app')
              onCloseMobile()
            }}
          >
            <Logo markOnly={collapsed} />
          </NavLink>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="text-ink/45 hover:bg-ink/6 flex size-8 items-center justify-center rounded-md lg:hidden"
          >
            <X className="size-[18px]" />
          </button>
        </div>

        {/* Navegación */}
        <nav className="scrollbar-none flex-1 overflow-y-auto px-3 pb-4">
          {secciones.map((section, index) => (
            <div key={section.label ?? `seccion-${index}`} className={index > 0 ? 'mt-5' : ''}>
              {section.label ? (
                collapsed ? (
                  <div className="bg-hairline mx-2 my-3 h-px" />
                ) : (
                  <p className="text-ink/40 mb-1.5 px-3 text-2xs font-semibold tracking-wider uppercase">
                    {section.label}
                  </p>
                )
              ) : null}

              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <SidebarItem
                    key={item.label}
                    item={item}
                    collapsed={collapsed}
                    open={openGroup === item.label}
                    onToggle={() =>
                      setOpenGroup((current) => (current === item.label ? null : item.label))
                    }
                    onNavigate={(ruta) => {
                      if (ruta) onNavegarA?.(ruta)
                      onCloseMobile()
                    }}
                  />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Pie: quién está dentro. En un sistema con segregación de
            funciones, el usuario activo debe estar siempre a la vista — es lo
            que evita que alguien registre algo sin darse cuenta de que dejó
            abierta la sesión de otro. */}
        <div className={cn('border-hairline shrink-0 border-t p-3', collapsed && 'px-2')}>
          <div
            className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}
            title={collapsed ? nombre : undefined}
          >
            <span className="bg-royal-600/12 text-royal-700 dark:text-royal-300 flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
              {iniciales}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-ink/85 truncate text-sm font-medium">{nombre}</p>
                <p className="text-ink/45 truncate text-xs">{usuario}</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}

interface SidebarItemProps {
  item: NavItem
  collapsed: boolean
  open: boolean
  onToggle: () => void
  onNavigate: (ruta?: string) => void
}

/*
  UN SOLO HERMANO ENCENDIDO

  `NavLink` marca por prefijo, y en un menú donde las direcciones se anidan
  —`/app/inventario`, `/app/inventario/articulos`,
  `/app/inventario/articulos/carga`— eso enciende tres entradas a la vez.
  Christopher lo vio en una captura: Tablero, Catálogo y Cargar por planilla,
  las tres sombreadas, estando en una sola pantalla.

  Gana la más larga de las que casan, que es la más específica. Así la ficha de
  un artículo sigue encendiendo «Catálogo» —es donde se estaba— y la pantalla
  de carga enciende solo la suya.
*/
function ramaActiva(hijos: NavChild[], pathname: string): string | null {
  let mejor: string | null = null

  for (const h of hijos) {
    // El tablero cuelga de la misma dirección que el módulo entero
    // —«/app/inventario»—, así que por prefijo casaría con todas las pantallas
    // del módulo y quedaría encendido siempre. Quien es prefijo de un hermano
    // solo se enciende exacto.
    const esRaizDeOtro = hijos.some((otro) => otro !== h && otro.to.startsWith(h.to + '/'))
    const casa = esRaizDeOtro ? pathname === h.to : pathname === h.to || pathname.startsWith(h.to + '/')

    if (casa && (mejor === null || h.to.length > mejor.length)) mejor = h.to
  }

  return mejor
}

/*
  A DÓNDE LLEVA UN GRUPO CUANDO SE PULSA ENTERO.

  Al tablero del módulo, que es el hijo cuya dirección es raíz de las de sus
  hermanos: «/app/inventario» frente a «/app/inventario/articulos». Es el mismo
  criterio que ya usa `ramaActiva` para no encender tres entradas a la vez, y por
  eso se reconoce igual — si un día cambia la forma de las direcciones, las dos
  cosas se rompen juntas y se arreglan juntas.

  Sin tablero propio, el primer hijo. Un módulo puede no tener portada, pero
  siempre tiene una primera pantalla, y llevar ahí es mejor que no llevar.
*/
function tableroDelGrupo(hijos: NavChild[]): string | null {
  const raiz = hijos.find((h) => hijos.some((otro) => otro !== h && otro.to.startsWith(h.to + '/')))
  return raiz?.to ?? hijos[0]?.to ?? null
}

function SidebarItem({ item, collapsed, open, onToggle, onNavigate }: SidebarItemProps) {
  const { pathname, search } = useLocation()
  const inventarioActivo = pathname === '/app/inventario' ? enlaceInventarioActivo(search) : null
  const hijoActivo = item.children?.some((hijo) => hijo.to === inventarioActivo)
    ? inventarioActivo : ramaActiva(item.children ?? [], pathname)
  const Icon = item.icon
  const isGroupActive = item.children?.some((child) => pathname.startsWith(child.to)) ?? false
  // 08/11/2026, fase 7: el enlace directo que cubre una rama entera.
  const enSuRama =
    !!item.activoBajo && (pathname === item.activoBajo || pathname.startsWith(item.activoBajo + '/'))

  const baseRow = cn(
    'group relative flex w-full items-center rounded-md transition-colors duration-150',
    collapsed ? 'h-10 justify-center px-0' : 'h-10 gap-3 px-3',
  )

  // --- Enlace directo ---
  if (item.to) {
    return (
      <li>
        <NavLink
          to={item.to}
          end
          onClick={() => onNavigate(item.to)}
          title={collapsed ? item.label : undefined}
          className={({ isActive }) =>
            cn(
              baseRow,
              isActive || enSuRama
                ? 'bg-royal-600 shadow-primary text-white'
                : 'text-ink/70 hover:bg-ink/6 hover:text-ink/90',
            )
          }
        >
          <Icon className="size-[20px] shrink-0" />
          {!collapsed && <span className="truncate text-base">{item.label}</span>}
        </NavLink>
      </li>
    )
  }

  /*
    COLAPSADA, UN GRUPO NO SE ABRE: SE ENTRA.

    Christopher: «hay un problema, la barra reducida no permite ser clickeable
    (por defecto en ese modo debería al tablero)».

    El fallo estaba a la vista una vez dicho: el grupo es un botón que alterna
    `open`, y el submenú solo se dibuja con `!collapsed && open`. Colapsada, el
    clic cambiaba un estado que nadie podía ver — la barra parecía muerta.

    No se arregla enseñando el submenú: en una columna de sesenta píxeles no
    cabe, y desplegarlo encima del contenido sería inventar un menú flotante que
    esta casa no tiene en ningún otro sitio.

    Se arregla yendo a donde el grupo lleva, que es su tablero. Es además lo que
    ya hace el icono grande de la parte de arriba y lo que espera cualquiera:
    pulsar «Inventario» abre inventario.
  */
  const destino = item.children ? tableroDelGrupo(item.children) : null

  if (collapsed && destino) {
    return (
      <li>
        <NavLink
          to={destino}
          onClick={() => onNavigate(destino)}
          title={item.label}
          className={cn(
            baseRow,
            isGroupActive
              ? 'bg-royal-600 shadow-primary text-white'
              : 'text-ink/70 hover:bg-ink/6 hover:text-ink/90',
          )}
        >
          <Icon className="size-[20px] shrink-0" />
          {item.badge ? (
            <span className="bg-danger ring-surface absolute top-1.5 right-1.5 size-2 rounded-full ring-2" />
          ) : null}
        </NavLink>
      </li>
    )
  }

  // --- Grupo con submenú ---
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        title={collapsed ? item.label : undefined}
        aria-expanded={open}
        className={cn(
          baseRow,
          isGroupActive && !open
            ? 'bg-royal-600/10 text-royal-700 dark:text-royal-300'
            : 'text-ink/70 hover:bg-ink/6 hover:text-ink/90',
        )}
      >
        <Icon className="size-[20px] shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 truncate text-left text-base">{item.label}</span>
            {item.badge ? (
              <span className="bg-danger flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-2xs font-semibold text-white">
                {item.badge}
              </span>
            ) : null}
            <ChevronDown
              className={cn(
                'size-4 shrink-0 transition-transform duration-200',
                open && 'rotate-180',
              )}
            />
          </>
        )}
        {/* Colapsado: el badge se reduce a un punto sobre el icono */}
        {collapsed && item.badge ? (
          <span className="bg-danger ring-surface absolute top-1.5 right-1.5 size-2 rounded-full ring-2" />
        ) : null}
      </button>

      {!collapsed && open && item.children ? (
        <ul className="border-hairline mt-0.5 ml-[26px] space-y-0.5 border-l pl-3">
          {item.children.map((child) => (
            <li key={child.to}>
              <NavLink
                to={child.to}
                onClick={() => onNavigate(child.to)}
                className={cn(
                  'block truncate rounded-md px-3 py-2 text-sm transition-colors',
                  hijoActivo === child.to
                    ? 'bg-royal-600/12 text-royal-700 dark:text-royal-300 font-medium'
                    : 'text-ink/60 hover:bg-ink/5 hover:text-ink/90',
                )}
              >
                {child.label}
              </NavLink>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  )
}
