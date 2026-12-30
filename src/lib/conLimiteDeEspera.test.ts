import { expect, it, vi } from 'vitest'
import { conLimiteDeEspera } from './conLimiteDeEspera'

it('termina la espera cuando una pantalla nunca responde', async () => {
  vi.useFakeTimers()
  try {
    const resultado = conLimiteDeEspera(new Promise(() => {}), 100, 'Sin respuesta')
    const comprobacion = expect(resultado).rejects.toThrow('Sin respuesta')
    await vi.advanceTimersByTimeAsync(100)
    await comprobacion
    await expect(conLimiteDeEspera(Promise.resolve('lista'), 100, 'Sin respuesta')).resolves.toBe('lista')
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})
