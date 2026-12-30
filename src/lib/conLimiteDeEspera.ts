export async function conLimiteDeEspera<T>(tarea: Promise<T>, ms: number, mensaje: string): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      tarea,
      new Promise<never>((_, rechazar) => {
        reloj = setTimeout(() => rechazar(new Error(mensaje)), ms)
      }),
    ])
  } finally {
    clearTimeout(reloj)
  }
}
