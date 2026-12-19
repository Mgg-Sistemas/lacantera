import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { desenvolver, rpc } from './rpc'
import { diaSiguienteVE, resolverDiaValorBcv } from '@/lib/calendarioBancario'
import { elegirFilaTasaVigente } from '@/lib/tasasParse'
import { bustTasasCache } from '@/modules/tesoreria/tasas.repository'

export interface TasaRegistrada {
  id: number
  moneda_origen: string
  moneda_destino: string
  fecha: string
  tasa: string
  fuente: string
  registrado_en: string
  /** Cierto si la tomo sola la tarea diaria en vez de teclearla una persona. */
  automatica: boolean
}

export interface Moneda {
  codigo: string
  nombre: string
  simbolo: string
  decimales: number
  es_curso_legal: boolean
  /** De dónde sale su tasa: BCV, PARALELO, INTERNA o CONTRACTUAL. */
  fuente_tasa: string
}

/** Fecha de hoy en Venezuela, en formato AAAA-MM-DD. */
export function hoyEnCaracas(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/*
  EL CATÁLOGO MANDA, Y NO UNA LISTA ESCRITA A MANO

  La pantalla de tasas solo dejaba registrar el dólar porque el front mandaba
  `p_origen: 'USD'` fijo, no porque la base lo impidiera. Y las monedas estaban
  escritas a mano en siete sitios distintos, así que añadir una obligaba a
  acordarse de los siete.

  Ahora sale de `monedas`. El día que entre otra —o que el USDT deje de llamarse
  `UST` cuando se ensanche el código—, la pantalla se entera sola.
*/
export function useMonedas() {
  return useQuery({
    queryKey: ['monedas'],
    staleTime: 10 * 60_000,
    queryFn: async () =>
      desenvolver<Moneda[]>(
        await supabase
          .from('monedas')
          .select('codigo, nombre, simbolo, decimales, es_curso_legal, fuente_tasa')
          .eq('activa', true)
          .order('es_curso_legal', { ascending: false })
          .order('codigo'),
      ),
  })
}

/**
 * Las monedas a las que se les puede registrar una tasa.
 *
 * El bolívar queda fuera: es la moneda contra la que se mide todo lo demás, y
 * su tasa contra sí mismo es 1 por definición. Registrarla no significaría
 * nada.
 */
export function useMonedasConTasa() {
  const monedas = useMonedas()
  return {
    ...monedas,
    data: monedas.data?.filter((m) => m.codigo !== 'VES'),
  }
}

export function useTasasRegistradas(limite = 60, origen?: string) {
  return useQuery({
    queryKey: ['tasas', limite, origen ?? 'todas'],
    queryFn: async () => {
      let consulta = supabase
        .from('tasas_cambio')
        .select('*')
        .order('fecha', { ascending: false })
        .order('id', { ascending: false })
        .limit(limite)

      if (origen) consulta = consulta.eq('moneda_origen', origen)

      return desenvolver<TasaRegistrada[]>(await consulta)
    },
  })
}

export interface TasaVigente {
  tasa: string
  fecha: string
  fuente: string
  arrastrada: boolean
  esManual?: boolean
  esFeriadoBancario?: boolean
  motivoFeriado?: string | null
  esBancario?: boolean
  esFinDeSemana?: boolean
  motivoBancario?: string | null
  diaValorNombre?: string
  fechaValor?: string
}

export async function resolverTasaVigenteDesdeDb(origen = 'USD', fuente = 'BCV'): Promise<TasaVigente | null> {
  const hoy = hoyEnCaracas()
  const info = resolverDiaValorBcv(hoy)
  const esNoHabil = info.esBancario || info.esFinDeSemana
  const limiteSuperior = info.fechaValor > hoy ? info.fechaValor : hoy

  // 1. Lectura directa en tasas_cambio ordenando hasta la fecha valor del próximo hábil
  try {
    const { data: filas } = await supabase
      .from('tasas_cambio')
      .select('tasa, fecha, fuente, automatica')
      .eq('moneda_origen', origen)
      .eq('moneda_destino', 'VES')
      .eq('fuente', fuente)
      .lte('fecha', limiteSuperior)
      .order('fecha', { ascending: false })
      .order('id', { ascending: false })
      .limit(12)

    if (filas && filas.length > 0) {
      const elegida = elegirFilaTasaVigente(filas, {
        hoy,
        fechaValor: info.fechaValor,
        esNoHabil,
      })
      if (elegida) {
        return {
          tasa: elegida.tasa,
          fecha: elegida.fecha,
          fuente: elegida.fuente,
          arrastrada: elegida.arrastrada,
          esManual: elegida.esManual,
          esFeriadoBancario: info.esBancario,
          motivoFeriado: info.infoFeriado?.motivo ?? null,
          esBancario: info.esBancario,
          esFinDeSemana: info.esFinDeSemana,
          motivoBancario: info.infoFeriado?.motivo ?? (info.esFinDeSemana ? 'Fin de semana' : null),
          diaValorNombre: info.diaValorNombre,
          fechaValor: info.fechaValor,
        }
      }
    }
  } catch {
    // Continúa por RPC en caso de error puntual
  }

  // 2. Consulta estándar por RPC usando fecha valor efectiva cuando no es día hábil
  const fechaConsulta = esNoHabil ? info.fechaValor : hoy
  const filas = await rpc<TasaVigente[]>('obtener_tasa', {
    p_origen: origen,
    p_destino: 'VES',
    p_fecha: fechaConsulta,
    p_fuente: fuente,
  })

  const resultado = filas?.[0] ?? null
  if (resultado) {
    return {
      ...resultado,
      esFeriadoBancario: info.esBancario,
      motivoFeriado: info.infoFeriado?.motivo ?? null,
      esBancario: info.esBancario,
      esFinDeSemana: info.esFinDeSemana,
      motivoBancario: info.infoFeriado?.motivo ?? (info.esFinDeSemana ? 'Fin de semana' : null),
      diaValorNombre: info.diaValorNombre,
      fechaValor: info.fechaValor,
      arrastrada: esNoHabil ? false : resultado.arrastrada,
    }
  }

  return null
}

/**
 * La tasa con la que la base valora los documentos de hoy.
 * Prioriza ajustes manuales (`automatica = false`) y, en fines de semana/feriados,
 * la tasa del próximo día hábil (fechaValor, ej. lunes).
 */
export function useTasaVigente(origen = 'USD', fuente = 'BCV') {
  return useQuery({
    queryKey: ['tasa-vigente', origen, fuente],
    queryFn: () => resolverTasaVigenteDesdeDb(origen, fuente),
    staleTime: 5 * 60_000,
  })
}

/**
 * La tasa de un día concreto, para enseñarla antes de comprometerla.
 * Si la fecha cae fin de semana o feriado, resuelve la tasa efectiva del próximo hábil.
 */
export function useTasaDeFecha(fecha: string | undefined, origen = 'USD', fuente = 'BCV') {
  return useQuery({
    enabled: Boolean(fecha),
    queryKey: ['tasa-de-fecha', origen, fuente, fecha],
    queryFn: async () => {
      const f = fecha!
      const info = resolverDiaValorBcv(f)
      const esNoHabil = info.esBancario || info.esFinDeSemana
      const limiteSuperior = esNoHabil && info.fechaValor > f ? info.fechaValor : f

      try {
        const { data: rows } = await supabase
          .from('tasas_cambio')
          .select('tasa, fecha, fuente, automatica')
          .eq('moneda_origen', origen)
          .eq('moneda_destino', 'VES')
          .eq('fuente', fuente)
          .lte('fecha', limiteSuperior)
          .order('fecha', { ascending: false })
          .order('id', { ascending: false })
          .limit(10)

        if (rows && rows.length > 0) {
          const elegida = elegirFilaTasaVigente(rows, {
            hoy: f,
            fechaValor: info.fechaValor,
            esNoHabil,
          })
          if (elegida) {
            return {
              tasa: elegida.tasa,
              fecha: elegida.fecha,
              fuente: elegida.fuente,
              arrastrada: elegida.arrastrada,
              esManual: elegida.esManual,
              esFeriadoBancario: info.esBancario,
              esFinDeSemana: info.esFinDeSemana,
              diaValorNombre: info.diaValorNombre,
              fechaValor: info.fechaValor,
            } satisfies TasaVigente
          }
        }
      } catch {
        /* fallback a RPC */
      }

      const filas = await rpc<TasaVigente[]>('obtener_tasa', {
        p_origen: origen,
        p_destino: 'VES',
        p_fecha: esNoHabil ? info.fechaValor : f,
        p_fuente: fuente,
      })

      return filas?.[0] ?? null
    },
    staleTime: 5 * 60_000,
  })
}

/**
 * La tasa vigente de varias monedas a la vez.
 */
export function useTasasVigentes(monedas: Moneda[] | undefined, activo: boolean) {
  return useQueries({
    queries: (monedas ?? []).map((m) => ({
      queryKey: ['tasa-vigente', m.codigo, m.fuente_tasa],
      queryFn: () => resolverTasaVigenteDesdeDb(m.codigo, m.fuente_tasa),
      staleTime: 5 * 60_000,
      enabled: activo,
    })),
    combine: (resultados) => ({
      datos: (monedas ?? []).map((m, i) => ({ moneda: m, tasa: resultados[i]?.data ?? null })),
      cargando: resultados.some((r) => r.isPending && r.fetchStatus !== 'idle'),
    }),
  })
}

export function useRegistrarTasa() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (t: { origen: string; fecha: string; tasa: number; fuente: string }) =>
      rpc<number>('registrar_tasa', {
        p_origen: t.origen,
        p_destino: 'VES',
        p_fecha: t.fecha,
        p_tasa: t.tasa,
        p_fuente: t.fuente,
      }),
    onSuccess: () => {
      bustTasasCache()
      void qc.invalidateQueries({ queryKey: ['tasas'] })
      void qc.invalidateQueries({ queryKey: ['tasa-vigente'] })
      void qc.invalidateQueries({ queryKey: ['tasa-de-hoy'] })
      void qc.invalidateQueries({ queryKey: ['tasa-de-fecha'] })
      void qc.invalidateQueries({ queryKey: ['monedas-usables'] })
    },
  })
}

/**
 * Las monedas con las que de verdad se puede operar.
 *
 * POR QUÉ NO ES UNA LISTA FIJA
 *
 * Dos pantallas ofrecían euros en un desplegable escrito a mano. Elegirlo no
 * hacía nada malo —la base rechaza el documento con «No hay tasa BCV de EUR a
 * bolívares»— pero ofrecer algo que siempre falla es peor que no ofrecerlo:
 * quien lo elige descubre el problema después de llenar el formulario entero.
 *
 * Una moneda se puede usar cuando hay con qué convertirla. El bolívar y el
 * dólar siempre están —el sistema se mide en dólares y la tasa BCV es la del
 * par USD/VES—; cualquier otra aparece el día que se le registre una tasa, y
 * desaparece sola si nunca se le registra.
 */
export type MonedaUsable = { valor: string; etiqueta: string; simbolo: string }

/**
 * La misma lista, dicha en símbolos.
 *
 * Para los sitios donde la moneda comparte fila con un monto y no hay ancho
 * para «Dólar estadounidense»: el sueldo del tabulador, el salario de una
 * ficha, el monto de una novedad. Es una función y no otro gancho a propósito
 * — la consulta ya está hecha, esto solo elige qué columna se pinta.
 */
export function enSimbolos(lista: MonedaUsable[] | undefined) {
  return (lista ?? []).map((m) => ({ valor: m.valor, etiqueta: m.simbolo }))
}

export function useMonedasUsables() {
  return useQuery({
    queryKey: ['monedas-usables'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const [conTasa, catalogo] = await Promise.all([
        supabase.from('tasas_cambio').select('moneda_origen'),
        supabase.from('monedas').select('codigo, nombre, simbolo').eq('activa', true),
      ])

      const filas = desenvolver<Array<{ moneda_origen: string }>>(conTasa)
      const monedas = desenvolver<Array<{ codigo: string; nombre: string; simbolo: string }>>(
        catalogo,
      )

      // El nombre sale del catálogo y no de un mapa aquí dentro: cuando el
      // USDT deje de llamarse `UST`, esta lista no hay que tocarla.
      const porCodigo = new Map(monedas.map((m) => [m.codigo, m]))
      const codigos = ['USD', 'VES', ...filas.map((f) => f.moneda_origen)]

      /*
        Viaja el nombre y el símbolo, y elige quien pinta.

        En un desplegable ancho cabe «Dólar estadounidense» y se lee mejor. En
        una columna estrecha —el sueldo del tabulador, el monto de una novedad—
        ese nombre parte la etiqueta de al lado en dos líneas y descuadra la
        fila entera. Ahí manda el símbolo.
      */
      return [...new Set(codigos)].map((c): MonedaUsable => ({
        valor: c,
        etiqueta: porCodigo.get(c)?.nombre ?? c,
        simbolo: porCodigo.get(c)?.simbolo ?? c,
      }))
    },
  })
}

/*
  LA TASA SE TOMA SOLA, Y AQUÍ SE VE QUIÉN LA PUSO

  La líder pidió que el sistema tomara la tasa del BCV en vez de esperar a que
  alguien la registrara. Lo hace una tarea de la base cuatro veces al día.

  Estos tres hooks son lo que la pantalla necesita para acompañar eso: saber si
  la de hoy la puso una persona o la máquina, pedirla en el momento sin esperar
  al reloj, y enmendarla si la máquina leyó mal.
*/

/**
 * La fila de hoy tal cual está guardada.
 *
 * Se consulta aparte de `useTasaVigente` porque esa arrastra la del último día
 * que haya y no dice de dónde salió. Para saber si la tasa de hoy es de hoy
 * —y quién la puso— hace falta mirar la fila.
 */
export function useTasaDeHoy(origen: string, fuente = 'BCV') {
  return useQuery({
    queryKey: ['tasa-de-hoy', origen, fuente],
    queryFn: async () => {
      const hoy = hoyEnCaracas()
      const manana = diaSiguienteVE(hoy)
      const info = resolverDiaValorBcv(hoy)
      const fechas = Array.from(new Set([info.fechaValor, manana, hoy]))

      const res = await supabase
        .from('tasas_cambio')
        .select('*')
        .eq('moneda_origen', origen)
        .eq('moneda_destino', 'VES')
        .eq('fuente', fuente)
        .in('fecha', fechas)
        .order('fecha', { ascending: false })

      const filas = desenvolver<TasaRegistrada[]>(res) ?? []
      return filas[0] ?? null
    },
  })
}

function useAccionTasa<A>(fn: (a: A) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      bustTasasCache()
      void qc.invalidateQueries({ queryKey: ['tasas'] })
      void qc.invalidateQueries({ queryKey: ['tasa-vigente'] })
      void qc.invalidateQueries({ queryKey: ['tasa-de-hoy'] })
      void qc.invalidateQueries({ queryKey: ['tasa-de-fecha'] })
      void qc.invalidateQueries({ queryKey: ['tasa-en-vivo'] })
      void qc.invalidateQueries({ queryKey: ['monedas-usables'] })
    },
  })
}

/**
 * Guardar o ajustar manualmente la tasa (funciona tanto para crear como para re-ajustar
 * la fila de hoy o de la fecha valor del próximo día hábil en fines de semana/feriados).
 */
export function useAjustarTasaManual() {
  return useAccionTasa(async (t: { origen: string; fecha: string; tasa: number; fuente: string }) => {
    try {
      return await rpc<number>('ajustar_tasa_manual', {
        p_origen: t.origen,
        p_destino: 'VES',
        p_fecha: t.fecha,
        p_tasa: t.tasa,
        p_fuente: t.fuente,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err ?? '')
      const codigo = (err as { code?: string } | null)?.code ?? ''
      const faltaRpc = codigo === '42883' || codigo === 'PGRST202' || /ajustar_tasa_manual/i.test(msg)
      if (!faltaRpc) throw err

      // Respaldo compatible si la migración SQL aún no se aplica en la base:
      const hoy = hoyEnCaracas()
      if (t.fecha === hoy) {
        try {
          return await rpc<number>('corregir_tasa_automatica', {
            p_origen: t.origen,
            p_tasa: t.tasa,
          })
        } catch {
          /* intenta registrar_tasa abajo */
        }
      }
      return await rpc<number>('registrar_tasa', {
        p_origen: t.origen,
        p_destino: 'VES',
        p_fecha: t.fecha,
        p_tasa: t.tasa,
        p_fuente: t.fuente,
      })
    }
  })
}

/**
 * Pedir la tasa del día ahora mismo.
 *
 * La lee el servidor de la fuente oficial: el navegador no manda el número, solo
 * pide que se tome. Es la diferencia entre registrar una tasa y elegirla.
 */
export function useTomarTasaAhora() {
  return useAccionTasa((origen: string) =>
    rpc<number | null>('tomar_tasa_ahora', { p_origen: origen }),
  )
}

/**
 * Enmendar la que tomó el sistema hoy.
 *
 * Solo funciona sobre una fila automática y del día. Las que registró una
 * persona siguen siendo inmutables, como han sido siempre.
 */
export function useCorregirTasaAutomatica() {
  return useAccionTasa((t: { origen: string; tasa: number }) =>
    rpc<number>('corregir_tasa_automatica', { p_origen: t.origen, p_tasa: t.tasa }),
  )
}
