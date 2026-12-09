/*
  Prueba de normalización de MIME y Blobs para fotos de empleados.
  Lógica pura, sin red:

      node scripts/test-foto-empleado.mjs
*/
import assert from 'node:assert/strict'
import { mimeDesdeRuta, normalizarBlobImagen } from '../src/lib/fotoEmpleado.ts'

// 1. Respeta MIME válido de imagen
assert.equal(mimeDesdeRuta('12/foto.png', 'image/png'), 'image/png')
assert.equal(mimeDesdeRuta('12/foto.webp', 'image/webp'), 'image/webp')

// 2. Corrige MIME vacío o application/octet-stream según extensión (causa de fallo en Safari/WebKit)
assert.equal(mimeDesdeRuta('12/foto.png', ''), 'image/png')
assert.equal(mimeDesdeRuta('12/foto.jpg', 'application/octet-stream'), 'image/jpeg')
assert.equal(mimeDesdeRuta('12/foto.jpeg', null), 'image/jpeg')
assert.equal(mimeDesdeRuta('12/foto.webp', 'application/octet-stream'), 'image/webp')
assert.equal(mimeDesdeRuta('12/sinext', ''), 'image/jpeg')

// 3. normalizarBlobImagen re-tipa Blobs sin MIME válido
const rawBlob = new Blob(['fake-bytes'], { type: 'application/octet-stream' })
const fixedBlob = normalizarBlobImagen(rawBlob, '45/1700000000.png')
assert.equal(fixedBlob.type, 'image/png')
assert.equal(fixedBlob.size, rawBlob.size)

const validBlob = new Blob(['fake-bytes'], { type: 'image/webp' })
assert.equal(normalizarBlobImagen(validBlob, '45/1700000000.webp'), validBlob)

console.log('✓ Todas las pruebas de compatibilidad de fotos pasaron limpias.')
