import type { Nivel } from '@/lib/api/usuarios'

export interface EvaluadorPermisosNomina {
  puedeModulo: (modulo: string, minimo?: Nivel) => boolean
  puedeAccion: (accion: string) => boolean
}

/**
 * Resuelve qué botones y acciones de Nómina / Personal ve quien está mirando,
 * leyendo la matriz de permisos (`useMisPermisos` + `useMisAcciones`) en lugar
 * de preguntar por nombres fijos de rol (`RRHH`, `ADMIN`).
 *
 * Así, cualquier rol con Control Total (`TOTAL`) en `NOMINA` (como Asistente
 * Administrativa) ve el Directorio con fotos y los botones de ingresar/editar
 * personal, sin depender de tener el rol literal `RRHH` o `ADMIN`.
 */
export function resolverPermisosNomina({
  puedeModulo,
  puedeAccion,
}: EvaluadorPermisosNomina) {
  return {
    puedeDirectorioFotos: puedeModulo('NOMINA', 'TOTAL'),
    puedeGestionarNomina: puedeModulo('NOMINA', 'ESCRITURA'),
    puedeEditarEmpleado: puedeAccion('NOMINA.EDITAR_EMPLEADO'),
    puedeDesincorporarEmpleado: puedeAccion('NOMINA.DESINCORPORAR_EMPLEADO'),
    puedeCargarPersonalLote: puedeAccion('NOMINA.CARGAR_PERSONAL_LOTE'),
    puedePonerFotoEmpleado: puedeAccion('NOMINA.PONER_FOTO_EMPLEADO'),
    puedeGuardarFirmaEmpleado: puedeAccion('NOMINA.GUARDAR_FIRMA_EMPLEADO'),
    puedeEditarTabulador: puedeAccion('NOMINA.EDITAR_TABULADOR'),
    puedeAplicarTabulador: puedeAccion('NOMINA.APLICAR_TABULADOR'),
    puedeEditarParametros: puedeAccion('NOMINA.EDITAR_PARAMETROS'),
    puedeCargarNovedades: puedeAccion('NOMINA.CARGAR_NOVEDADES'),
  }
}
