import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from './supabase'

const STORAGE_SESION_KEY = 'lacantera:auditoria_sesion_key'

function generarUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `ses-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function obtenerClaveSesionActual(): string {
  try {
    const existente = sessionStorage.getItem(STORAGE_SESION_KEY)
    if (existente && existente.trim()) return existente
    const nueva = generarUuid()
    sessionStorage.setItem(STORAGE_SESION_KEY, nueva)
    return nueva
  } catch {
    return generarUuid()
  }
}

export function rotarClaveSesionActual(): string {
  const nueva = generarUuid()
  try {
    sessionStorage.setItem(STORAGE_SESION_KEY, nueva)
  } catch {
    // Modo privado o almacenamiento deshabilitado: se usa la clave en memoria
  }
  return nueva
}

export function resumenDispositivo(): string {
  if (typeof navigator === 'undefined') return 'Navegador web'
  const ua = navigator.userAgent || ''
  let nav = 'Navegador'
  if (/Edg\//.test(ua)) nav = 'Edge'
  else if (/OPR\/|Opera/.test(ua)) nav = 'Opera'
  else if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) nav = 'Chrome'
  else if (/Firefox\//.test(ua)) nav = 'Firefox'
  else if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) nav = 'Safari'

  let os = 'Equipo'
  if (/Windows/.test(ua)) os = 'Windows'
  else if (/Android/.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS'
  else if (/Mac OS X/.test(ua)) os = 'macOS'
  else if (/Linux/.test(ua)) os = 'Linux'

  const ancho = typeof window !== 'undefined' && window.innerWidth <= 768 ? ' · Móvil' : ''
  return `${nav} · ${os}${ancho}`.slice(0, 140)
}

export async function registrarInicioSesionWeb(): Promise<void> {
  try {
    await supabase.rpc('auditoria_registrar_sesion_inicio', {
      p_sesion_key: obtenerClaveSesionActual(),
      p_dispositivo: resumenDispositivo(),
    })
  } catch {
    // Silencioso: si la migración SQL aún no corre o hay corte momentáneo, nunca bloquea entrar
  }
}

export async function registrarLatidoSesionWeb(): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('auditoria_latido_sesion', {
      p_sesion_key: obtenerClaveSesionActual(),
      p_dispositivo: resumenDispositivo(),
    })
    return !error
  } catch {
    return false
  }
}

export type MotivoFinSesion =
  | 'salida_voluntaria'
  | 'pestana_cerrada'
  | 'expirada'
  | 'inactiva'

export async function registrarDesconexionWeb(
  motivo: MotivoFinSesion = 'salida_voluntaria',
): Promise<void> {
  try {
    const llamada = supabase.rpc('auditoria_registrar_sesion_fin', {
      p_sesion_key: obtenerClaveSesionActual(),
      p_motivo: motivo,
    })
    // Tope breve para nunca retrasar el cierre de sesión si falla la red
    await Promise.race([
      llamada,
      new Promise((resolve) => setTimeout(resolve, 900)),
    ])
  } catch {
    // Nunca impide cerrar sesión
  } finally {
    if (motivo === 'salida_voluntaria') {
      rotarClaveSesionActual()
    }
  }
}

export function enviarDesconexionKeepalive(
  accessToken: string | undefined,
  motivo: MotivoFinSesion = 'pestana_cerrada',
): void {
  if (!accessToken) return
  try {
    void fetch(`${SUPABASE_URL}/rest/v1/rpc/auditoria_registrar_sesion_fin`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_sesion_key: obtenerClaveSesionActual(),
        p_motivo: motivo,
      }),
    }).catch(() => {})
  } catch {
    // Ignorar errores al cerrar pestaña
  }
}
