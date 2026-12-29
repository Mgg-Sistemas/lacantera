import { Link, Outlet, useLocation } from 'react-router'
import { Lock } from 'lucide-react'
import {
  esRutaInversion,
  esRutaPropia,
  esRutaSoloAdmin,
  esRutaFueraDelMvp,
  moduloDeRuta,
  rutaPermitidaSoloTelefono,
} from '@/config/navigation'
import { puedeVerInversion } from '@/lib/inversionBalance'
import { Card } from '@/components/ui/Card'
import { Cargando } from '@/components/ui/Estado'
import { EnConstruccion } from '@/components/EnConstruccion'
import { useMisAcciones, useMisPermisos, useModulos, useSoloTelefono } from '@/lib/api/usuarios'
import { useMisRoles } from '@/lib/api/catalogo'
import { useSesion } from '@/lib/sesion'

/**
 * La reja, en la pantalla.
 *
 * Esconder el enlace del menú no basta: la dirección se escribe a mano, llega
 * en un mensaje o queda en el historial del navegador. Sin esto, quien entrara
 * a /app/nomina/personal sin permiso no vería un "no", vería una tabla vacía —
 * y una tabla vacía se lee como "no hay nadie contratado", que es peor que un
 * "no".
 *
 * Esto tampoco es la seguridad. La seguridad está en la base, que no devuelve
 * las filas. Esto es decirlo con palabras.
 */
export function ExigePermiso() {
  const { pathname } = useLocation()
  const { nombre: sesionNombre, usuario: sesionUsuario } = useSesion()
  const { puede, resuelto, isPending } = useMisPermisos()
  const { puede: tieneRol, roles: misRoles, isPending: rolesPendientes } = useMisRoles()
  const { puede: puedeAccion, isPending: accionesPendientes } = useMisAcciones()
  const { soloTelefono, isPending: telefonoPendiente } = useSoloTelefono()
  const { data: modulos } = useModulos()

  if (esRutaPropia(pathname)) return <Outlet />

  /*
    El cartel de obra va antes que el permiso, y a propósito.

    Un módulo fuera del MVP no está fuera del alcance de nadie: está sin
    terminar. Decirle a quien entra «tu rol no llega aquí» sería mandarle a
    pedir un permiso que no le va a servir de nada, y de paso hacerle pensar
    que la culpa es suya.
  */
  if (esRutaFueraDelMvp(pathname)) {
    return (
      <EnConstruccion>
        <Outlet />
      </EnConstruccion>
    )
  }

  const codigo = moduloDeRuta(pathname)

  if (isPending || telefonoPendiente) return <Cargando />

  /*
    ASISTENCIA TAMBIÉN SE ABRE CON LA CASILLA DE ESCANEAR.
    `ASISTENCIA.ESCANEAR` deja marcar y leer sin el nivel de módulo completo
    —genesis, por ejemplo—; sin este agujero, la reja de aquí la pararía antes
    de llegar a la pantalla, aunque la base ya le dejara leer las jornadas.
  */
  if (codigo === 'ASISTENCIA' && accionesPendientes) return <Cargando />

  /*
    QUIEN SOLO ENTRA POR TELÉFONO, NO SALE DE SUS PANTALLAS.

    Antes que el permiso del módulo: esta cuenta puede tener escritura real en
    Inventario, Salidas, Asignaciones o lectura en Nómina —el rol
    ALMACEN_TELEFONO (20/10/2026) y VE_PERSONAL (20/10/2026) reparten
    permisos de verdad, no de cosmética— y aun así no le toca ver el Tablero
    de escritorio, Existencias ni el módulo de Nómina: solo la pantalla de
    teléfono de la que ya tiene la casilla de aterrizaje.
  */
  if (soloTelefono) {
    if (accionesPendientes) return <Cargando />
    if (!rutaPermitidaSoloTelefono(pathname, puedeAccion)) {
      return (
        <Card className="mx-auto mt-10 max-w-lg text-center">
          <div className="bg-ink/6 text-ink/45 mx-auto flex size-12 items-center justify-center rounded-full">
            <Lock className="size-6" />
          </div>
          <h2 className="text-ink/90 mt-4 text-lg font-semibold">Esta cuenta entra por el teléfono</h2>
          <p className="text-ink/55 mt-2 text-sm">
            Esta pantalla es de escritorio. Esta cuenta solo ve las suyas de teléfono.
          </p>
          <Link
            to="/app"
            className="text-royal-600 hover:text-royal-700 dark:text-royal-300 mt-5 inline-block text-sm font-medium"
          >
            Volver a mi pantalla
          </Link>
        </Card>
      )
    }
  }

  /*
    Las rutas de solo administrador se comprueban antes que el módulo.

    Auditoría cuelga de Configuración en el menú, así que por módulo la
    alcanzaría cualquiera con permiso de Configuración. No es lo que se pidió:
    ese registro lo lee la administración y nadie más. La base ya lo impide y
    devolvería cero filas, pero una tabla vacía se lee como "no ha pasado nada",
    que en un registro de auditoría es exactamente la mentira que no puede
    contar.
  */
  if (esRutaSoloAdmin(pathname)) {
    if (rolesPendientes) return <Cargando />
    if (tieneRol('ADMIN')) return <Outlet />

    return (
      <Card className="mx-auto mt-10 max-w-lg text-center">
        <div className="bg-ink/6 text-ink/45 mx-auto flex size-12 items-center justify-center rounded-full">
          <Lock className="size-6" />
        </div>
        <h2 className="text-ink/90 mt-4 text-lg font-semibold">Esto lo ve la administración</h2>
        <p className="text-ink/55 mt-2 text-sm">
          Solo para el rol de administrador.
        </p>
        <Link
          to="/app"
          className="text-royal-600 hover:text-royal-700 dark:text-royal-300 mt-5 inline-block text-sm font-medium"
        >
          Volver al panel
        </Link>
      </Card>
    )
  }

  /*
    ADMINISTRADOR: ACCESO TOTAL A TODOS LOS MÓDULOS.
    Una cuenta con rol de Administrador gobierna el sistema y tiene acceso
    irrestricto a todos los módulos funcionales del sistema.
  */
  const esAdmin =
    tieneRol('ADMIN') ||
    sesionUsuario === 'admin' ||
    sesionUsuario === 'admin_' ||
    (typeof sesionNombre === 'string' && sesionNombre.toLowerCase().includes('administrador'))

  if (esRutaInversion(pathname)) {
    if (rolesPendientes) return <Cargando />
    if (
      puedeVerInversion({
        esAdmin,
        roles: misRoles,
        puedeTesoreria: puede('TESORERIA'),
      })
    ) {
      return <Outlet />
    }
    return (
      <Card className="mx-auto mt-10 max-w-lg text-center">
        <div className="bg-ink/6 text-ink/45 mx-auto flex size-12 items-center justify-center rounded-full">
          <Lock className="size-6" />
        </div>
        <h2 className="text-ink/90 mt-4 text-lg font-semibold">
          Inversión y balance es restringido
        </h2>
        <p className="text-ink/55 mt-2 text-sm">
          Solo para administración, tesorería y gerencia.
        </p>
        <Link
          to="/app"
          className="text-royal-600 hover:text-royal-700 dark:text-royal-300 mt-5 inline-block text-sm font-medium"
        >
          Volver al panel
        </Link>
      </Card>
    )
  }

  if (esAdmin) return <Outlet />
  if (rolesPendientes) return <Cargando />

  if (
    !resuelto ||
    puede(codigo) ||
    (codigo === 'RETENCIONES' && (puede('COMPRAS') || puede('TESORERIA') || esAdmin)) ||
    (codigo === 'ASISTENCIA' && puedeAccion('ASISTENCIA.ESCANEAR'))
  ) {
    return <Outlet />
  }

  const nombre = modulos?.find((m) => m.codigo === codigo)?.nombre ?? codigo

  return (
    <Card className="mx-auto mt-10 max-w-lg text-center">
      <div className="bg-ink/6 text-ink/45 mx-auto flex size-12 items-center justify-center rounded-full">
        <Lock className="size-6" />
      </div>
      <h2 className="text-ink/90 mt-4 text-lg font-semibold">{nombre} no está a su alcance</h2>
      <p className="text-ink/55 mt-2 text-sm">
        Su rol no tiene acceso a este módulo. Solicítelo a la administración.
      </p>
      <Link
        to="/app"
        className="text-royal-600 hover:text-royal-700 dark:text-royal-300 mt-5 inline-block text-sm font-medium"
      >
        Volver al panel
      </Link>
    </Card>
  )
}
