/*
  Verifica el formato visual de `documento`:
  - RIF (J/G, dígito verificador o 9 cifras): sin puntos de separación (SENIAT).
  - Cédula (V/E/P sin dígito verificador, menos de 9 cifras): con puntos de millar.

      node scripts/test-documento-rif.mjs
*/
import assert from 'node:assert/strict'
import { documento } from '../src/lib/formato.ts'

// RIF sin puntos de separación
assert.equal(documento('J-12345678-9'), 'J-12345678-9')
assert.equal(documento('J-12.345.678-9'), 'J-12345678-9')
assert.equal(documento('j123456789'), 'J-12345678-9')
assert.equal(documento('G-20.000.000-1'), 'G-20000000-1')
assert.equal(documento('V-12.345.678-9'), 'V-12345678-9')
assert.equal(documento('V-123456789'), 'V-12345678-9')
assert.equal(documento('E-12.345.678-1'), 'E-12345678-1')

// Cédulas conservan puntos de millar
assert.equal(documento('V-12345678'), 'V-12.345.678')
assert.equal(documento('e1234567'), 'E-1.234.567')
assert.equal(documento('P-12345678'), 'P-12.345.678')

// Vacíos y formatos no reconocidos
assert.equal(documento(''), '')
assert.equal(documento(null), '')
assert.equal(documento('SIN-RIF'), 'SIN-RIF')

console.log('✓ Todas las pruebas de formato de RIF y cédula pasaron limpias.')
