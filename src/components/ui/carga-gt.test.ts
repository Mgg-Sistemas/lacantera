import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import lock from './carga-gt.lock.json'

it('conserva los fotogramas de carga de la versión fijada de GT', () => {
  const origen = readFileSync(new URL('./carga-gt.css', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  expect(createHash('sha256').update(origen).digest('hex')).toBe(lock.sha256)
})
