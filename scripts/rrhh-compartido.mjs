import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const lock = JSON.parse(readFileSync(new URL('../product-line.cuentas-rrhh.lock.json', import.meta.url), 'utf8'))
const [accion, origen] = process.argv.slice(2)

for (const [nombre, esperado] of Object.entries(lock.assets)) {
  if (!/^(?:(?:reporteCuentasBancarias|SelectorTasaCsv|SelectorColumnasRrhh)\.tsx|archivoAbonosNomina\.ts)$/.test(nombre)) throw new Error(`Activo inválido: ${nombre}`)
  const destino = new URL(`../src/pages/nomina/${nombre}`, import.meta.url)
  const texto = accion === '--sync' && origen
    ? execFileSync('git', ['-C', origen, 'show', `${lock.commit}:src/modules/rrhh/${nombre}`], { encoding: 'utf8' })
    : readFileSync(destino, 'utf8')
  const contenido = Buffer.from(texto.replace(/\r\n/g, '\n'))
  const huella = createHash('sha1').update(`blob ${contenido.length}\0`).update(contenido).digest('hex')
  if (huella !== esperado) throw new Error(`${nombre} difiere de ${lock.source}@${lock.commit}`)
  if (accion === '--sync' && origen) writeFileSync(destino, contenido)
}
