import { createContext, use, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { olvidarSalida, salioAProposito } from './auth'
import { renovarPaseGuardado } from './huella'
import {
  enviarDesconexionKeepalive,
  obtenerClaveSesionActual,
  registrarInicioSesionWeb,
} from './sesionAuditor'

interface EstadoSesion {
  session: Session | null
  /** Nombre de usuario con el que entró. */
  usuario: string
  /** Nombre para mostrar. Cae al usuario si no hay nombre cargado. */
  nombre: string
  /** Iniciales para el avatar. */
  iniciales: string
  /** `true` mientras se resuelve la sesión inicial desde el almacenamiento. */
  cargando: boolean
}

const ContextoSesion = createContext<EstadoSesion | null>(null)

function calcularIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
}

export function SesionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [cargando, setCargando] = useState(true)
  const registradaRef = useRef<string | null>(null)

  useEffect(() => {
    let vigente = true

    // Sesión inicial: puede venir de localStorage, así que no es instantánea.
    void supabase.auth.getSession().then(({ data }) => {
      if (!vigente) return
      setSession(data.session)
      setCargando(false)
    })

    // Cubre inicio de sesión, cierre, refresco de token y expiración.
    const { data: suscripcion } = supabase.auth.onAuthStateChange((evento, nueva) => {
      setSession(nueva)
      setCargando(false)

      // Entrar borra el recuerdo de la salida anterior: a partir de aquí, si la
      // sesión se pierde, se perdió sola y el acceso debe decirlo.
      if (nueva) olvidarSalida()

      /*
        El pase guardado para la huella sigue al de la sesión.

        Supabase lo rota al refrescar y anula el anterior. Si el que quedó
        cifrado en el equipo no se actualiza, se muere solo y a la mañana
        siguiente el botón de la huella falla sin decir por qué. Se hace en
        silencio y sin pedir el dedo: guardar no es entrar.

        Va aquí y no en la pantalla de acceso porque el refresco ocurre mientras
        alguien trabaja, con el acceso cerrado hace rato.
      */
      if (nueva?.refresh_token && (evento === 'TOKEN_REFRESHED' || evento === 'SIGNED_IN')) {
        void renovarPaseGuardado(nueva.refresh_token).catch(() => {
          // Que no se pueda renovar no debe tumbar la sesión: como mucho,
          // la próxima vez habrá que entrar con la clave.
        })
      }
    })

    return () => {
      vigente = false
      suscripcion.subscription.unsubscribe()
    }
  }, [])

  // Registro de acceso y desconexión por cierre de pestaña sin duplicar recargas ni refrescos
  useEffect(() => {
    const uid = session?.user?.id
    const token = session?.access_token
    if (!uid || !token) {
      registradaRef.current = null
      return
    }

    const firma = `${uid}:${obtenerClaveSesionActual()}`
    if (registradaRef.current !== firma) {
      registradaRef.current = firma
      void registrarInicioSesionWeb()
    }

    const alCerrarPestana = () => {
      if (salioAProposito()) return
      enviarDesconexionKeepalive(token, 'pestana_cerrada')
    }

    window.addEventListener('pagehide', alCerrarPestana)
    return () => {
      window.removeEventListener('pagehide', alCerrarPestana)
    }
  }, [session?.user?.id, session?.access_token])

  const metadatos = session?.user.user_metadata ?? {}
  const usuario = typeof metadatos.usuario === 'string' ? metadatos.usuario : ''
  const nombre = typeof metadatos.nombre === 'string' && metadatos.nombre ? metadatos.nombre : usuario

  return (
    <ContextoSesion
      value={{
        session,
        usuario,
        nombre,
        iniciales: calcularIniciales(nombre),
        cargando,
      }}
    >
      {children}
    </ContextoSesion>
  )
}

export function useSesion(): EstadoSesion {
  const contexto = use(ContextoSesion)
  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de <SesionProvider>.')
  }
  return contexto
}
