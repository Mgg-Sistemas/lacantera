/*
  Prueba de resolución de permisos de Nómina desde la matriz (roles y acciones).
  Lógica pura, sin red:

      node scripts/test-permisos-nomina.mjs
*/
import assert from 'node:assert/strict'
import { resolverPermisosNomina } from '../src/lib/permisosNomina.ts'

const ORDEN = { NINGUNO: 0, LECTURA: 1, ESCRITURA: 2, TOTAL: 3 }

const ACCIONES_NOMINA = {
  'NOMINA.EDITAR_EMPLEADO': 'ESCRITURA',
  'NOMINA.DESINCORPORAR_EMPLEADO': 'ESCRITURA',
  'NOMINA.CARGAR_PERSONAL_LOTE': 'ESCRITURA',
  'NOMINA.PONER_FOTO_EMPLEADO': 'ESCRITURA',
  'NOMINA.GUARDAR_FIRMA_EMPLEADO': 'ESCRITURA',
  'NOMINA.EDITAR_TABULADOR': 'ESCRITURA',
  'NOMINA.APLICAR_TABULADOR': 'ESCRITURA',
  'NOMINA.EDITAR_PARAMETROS': 'ESCRITURA',
  'NOMINA.CARGAR_NOVEDADES': 'ESCRITURA',
}

function simularRolPorModulo(nivelNomina) {
  return resolverPermisosNomina({
    puedeModulo: (modulo, minimo = 'LECTURA') =>
      modulo === 'NOMINA' && ORDEN[nivelNomina] >= ORDEN[minimo],
    puedeAccion: (accion) => {
      const eq = ACCIONES_NOMINA[accion]
      return eq ? ORDEN[nivelNomina] >= ORDEN[eq] : false
    },
  })
}

// 1. Asistente Administrativa con Control Total (TOTAL) en NOMINA (sin rol RRHH ni ADMIN)
const asistenteTotal = simularRolPorModulo('TOTAL')
assert.equal(asistenteTotal.puedeDirectorioFotos, true, 'Full control en NOMINA debe ver Directorio con fotos')
assert.equal(asistenteTotal.puedeEditarEmpleado, true, 'Full control en NOMINA debe poder ingresar/editar personal')
assert.equal(asistenteTotal.puedeCargarPersonalLote, true, 'Full control en NOMINA debe poder cargar por planilla')
assert.equal(asistenteTotal.puedeDesincorporarEmpleado, true, 'Full control en NOMINA debe poder desincorporar')
assert.equal(asistenteTotal.puedeGestionarNomina, true, 'Full control en NOMINA debe ver gestión bancaria')
assert.equal(asistenteTotal.puedePonerFotoEmpleado, true, 'Full control en NOMINA debe poder gestionar fotos')

// 2. Usuario con ESCRITURA en NOMINA (sin TOTAL)
const escritura = simularRolPorModulo('ESCRITURA')
assert.equal(escritura.puedeDirectorioFotos, false, 'Solo ESCRITURA no debe ver Directorio con fotos')
assert.equal(escritura.puedeEditarEmpleado, true, 'ESCRITURA debe poder ingresar/editar personal')
assert.equal(escritura.puedeCargarPersonalLote, true, 'ESCRITURA debe poder cargar por planilla')

// 3. Usuario con solo LECTURA en NOMINA
const lectura = simularRolPorModulo('LECTURA')
assert.equal(lectura.puedeDirectorioFotos, false)
assert.equal(lectura.puedeEditarEmpleado, false)
assert.equal(lectura.puedeCargarPersonalLote, false)
assert.equal(lectura.puedeDesincorporarEmpleado, false)
assert.equal(lectura.puedeGestionarNomina, false)

// 4. Rol detallado que solo tiene marcada carga por planilla
const detallado = resolverPermisosNomina({
  puedeModulo: () => false,
  puedeAccion: (a) => a === 'NOMINA.CARGAR_PERSONAL_LOTE',
})
assert.equal(detallado.puedeCargarPersonalLote, true)
assert.equal(detallado.puedeEditarEmpleado, false)
assert.equal(detallado.puedeDirectorioFotos, false)

console.log('✓ Todas las pruebas de permisos de Nómina pasaron limpias.')
