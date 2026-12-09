import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AlertTriangle, ClipboardList, FileText, Landmark, Printer } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Pestanas } from '@/components/Pestanas'
import { PESTANAS_PERIODO } from '@/components/pestanasDeModulos'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Interruptor } from '@/components/ui/Interruptor'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import {
  ESTADOS_PERIODO,
  useEmpleadosDelPeriodo,
  useFirmaRrhh,
  usePeriodos,
  useRecibos,
} from '@/lib/api/nomina'
import type { Periodo, Recibo } from '@/lib/api/nomina'
import { useFirmas } from '@/lib/api/firmas'
import { useMisPermisos } from '@/lib/api/usuarios'
import { useSesion } from '@/lib/sesion'
import { armarRecibo, armarRecibos, salariosDelRecibo } from '@/lib/ficha/reciboPdf'
import { armarInformeDePersonal } from '@/lib/ficha/informePersonalPdf'
import type { PersonaDelInforme } from '@/lib/ficha/informePersonalPdf'
import type { DatosRecibo, FirmaEmpresa, PdfArmado } from '@/lib/ficha/reciboPdf'
import type { EmpresaPapel } from '@/lib/ficha/papel'
import { Visor } from '@/components/Visor'
import { ModalPagoBancario } from './ModalPagoBancario'
import { bolivares, dolares, fecha } from '@/lib/formato'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'

/**
 * De lo que hay en pantalla a lo que va al papel.
 *
 * El PDF no recibe el registro tal cual: recibe lo que se imprime. Así el
 * documento no depende de cómo esté hecha la consulta hoy, y el día que cambie
 * un nombre de columna se corrige aquí y no dentro del dibujo del recibo.
 */
function paraImprimir(
  r: Recibo,
  periodo: Periodo,
  firma: FirmaEmpresa,
  emitidoPor: string,
  // Las firmas guardadas, por empleado. Las apagadas no llegan hasta aquí: se
  // filtran al leerlas, para que ningún papel tenga que acordarse de mirarlo.
  firmasGuardadas: Record<number, string> = {},
  empresa: EmpresaPapel,
  mostrarUsd = true,
  soloUsd = false,
): DatosRecibo {
  return {
    empresa,
    periodo: periodo.numero,
    desde: periodo.desde,
    hasta: periodo.hasta,
    diasPagados: r.dias_pagados,
    diasFacturados: r.dias_facturados,
    diasLaborados: r.dias_laborados,
    egresadoEn: r.egresado_en,

    numero: r.numero,
    ficha: r.empleado?.ficha ?? '—',
    cedula: r.empleado?.cedula ?? '—',
    nombreCompleto: `${r.empleado?.nombres ?? ''} ${r.empleado?.apellidos ?? ''}`.trim(),
    cargo: r.empleado?.cargo ?? '—',

    salarioBasicoDiario: r.salario_basico_diario,
    salarioNormalDiario: r.salario_normal_diario,
    salarioIntegralDiario: r.salario_integral_diario,
    conceptosDeLey: periodo.conceptos_de_ley,

    lineas: r.lineas.map((l) => ({
      descripcion: l.descripcion,
      cantidad: l.cantidad,
      monto: l.monto,
      tipo: l.tipo,
      orden: l.orden,
    })),
    totalAsignaciones: r.total_asignaciones,
    totalDeducciones: r.total_deducciones,
    neto: r.neto,
    netoUsd: r.neto_usd,
    // La del período, no la de hoy: un recibo dice lo que valía el día que se
    // emitió. Es la misma con la que se calculó cada línea.
    tasaUsd: periodo.tasa_usd,
    mostrarUsd,
    soloUsd,

    formaPago: r.empleado?.forma_pago ?? 'EFECTIVO',
    banco: r.empleado?.banco ?? null,
    numeroCuenta: r.empleado?.numero_cuenta ?? null,

    firma,
    emitidoPor,
    firmaTrabajador: firmasGuardadas[r.empleado_id] ?? null,
  }
}

/** Los salarios diarios del recibo abierto: solo los que usaron sus conceptos de ley. */
function SalariosDiarios({
  recibo,
  conceptos,
}: {
  recibo: Recibo
  conceptos: readonly string[] | undefined
}) {
  const s = salariosDelRecibo(conceptos)
  const cifras: [string, string][] = [[s.basico, recibo.salario_basico_diario]]
  if (s.normal) cifras.push(['Salario normal diario', recibo.salario_normal_diario])
  if (s.integral) cifras.push(['Salario integral diario', recibo.salario_integral_diario])

  return (
    <>
      <dl
        className={`border-hairline bg-canvas rounded-card grid gap-3 border p-3 text-xs ${
          cifras.length === 3 ? 'sm:grid-cols-3' : cifras.length === 2 ? 'sm:grid-cols-2' : ''
        }`}
      >
        {cifras.map(([clave, valor]) => (
          <div key={clave}>
            <dt className="text-ink/45">{clave}</dt>
            <dd className="text-ink/80 tabular">{bolivares(valor)}</dd>
          </div>
        ))}
      </dl>

      {/*
        Sin esta línea, un básico más chico que el sueldo de la ficha parece un error.
        No lo es: el sueldo de la ficha es lo que la persona recibe, y de ahí salen el
        beneficio de alimentación y las retenciones que se calculen.
      */}
      {s.despejado ? (
        <p className="text-ink/45 -mt-3 text-xs">
          El sueldo de la ficha es lo que recibe. El básico es lo que queda al descontarle
          lo que se calcula aparte —beneficio de alimentación y retenciones de ley—, y es el
          que cuenta para prestaciones, vacaciones y utilidades.
        </p>
      ) : null}
    </>
  )
}

/**
 * Del recibo a la fila del informe de cierre.
 *
 * La salida se lee de `egresado_en` del RECIBO y no de la ficha, a propósito.
 * El recibo congela esa fecha el día que se calcula, y este informe certifica
 * un período: si mañana reincorporan a alguien, el informe de agosto tiene que
 * seguir diciendo que en agosto se fue. La ficha, para entonces, ya diría otra
 * cosa.
 *
 * El motivo sí sale de la ficha, que es donde vive y donde no cambia.
 */
/*
  LA TASA SE DEDUCE DEL PROPIO RECIBO, NO SE TOMA LA DE HOY.

  `neto_usd` viene sellado: es lo que se le pagó a esa persona. Dividir su neto
  entre ese dólar devuelve la tasa EXACTA con que se calculó su recibo, aunque
  el período se haya recalculado después o la tasa haya cambiado veinte veces
  desde entonces.

  Y con esa misma tasa se convierten las asignaciones y las deducciones, para
  que las tres cifras de la fila cuadren entre sí: asignaciones menos
  deducciones tiene que dar el neto también en dólares, o el papel se
  contradice solo.
*/
function tasaDelRecibo(r: Recibo, periodo: Periodo): number {
  const neto = Number(r.neto)
  const netoUsd = Number(r.neto_usd)
  if (neto > 0 && netoUsd > 0) return neto / netoUsd
  return Number(periodo.tasa_usd ?? 0)
}

function comoFilaDelInforme(r: Recibo, periodo: Periodo): PersonaDelInforme {
  const tasa = tasaDelRecibo(r, periodo)
  const enUsd = (bs: string | number) => (tasa > 0 ? Number(bs) / tasa : 0)

  return {
    ficha: r.empleado?.ficha ?? '—',
    nombre: `${r.empleado?.nombres ?? ''} ${r.empleado?.apellidos ?? ''}`.trim() || '—',
    cedula: r.empleado?.cedula ?? '—',
    cargo: r.empleado?.cargo ?? '—',
    departamento: r.empleado?.departamento ?? null,
    fechaIngreso: r.empleado?.fecha_ingreso ?? '',
    fechaEgreso: r.egresado_en,
    motivoEgreso: r.empleado?.motivo_egreso ?? null,
    telefono: null,
    pago: {
      dias: r.dias_pagados,
      netoUsd: r.neto_usd,
      asignacionesUsd: enUsd(r.total_asignaciones),
      deduccionesUsd: enUsd(r.total_deducciones),
      asignaciones: r.total_asignaciones,
      deducciones: r.total_deducciones,
      neto: r.neto,
    },
  }
}

export function Recibos() {
  const [params, setParams] = useSearchParams()
  const { data: periodos } = usePeriodos()
  const { firma } = useFirmaRrhh()
  const { data: firmas } = useFirmas()
  const { nombre } = useSesion()
  const { puede } = useMisPermisos()
  const puedeRRHH = puede('NOMINA', 'ESCRITURA')
  const { data: empresa } = useEmpresa()

  const periodoId = params.get('periodo') ? Number(params.get('periodo')) : undefined
  const periodo = (periodos ?? []).find((p) => p.id === periodoId)

  const { data, isPending, error } = useRecibos(periodoId)
  const [abierto, setAbierto] = useState<Recibo | null>(null)
  const [abiertoBanco, setAbiertoBanco] = useState(false)
  const [imprimiendo, setImprimiendo] = useState(false)
  /*
    Encendido de salida, que es lo que el recibo venía haciendo siempre.

    La casilla existe para poder APAGARLO —hay quien prefiere no repartir la
    conversión renglón a renglón—, no para tener que acordarse de encenderlo.
    Un papel no cambia de contenido porque se añada un interruptor.

    No se guarda: se decide por tanda, que es como se imprime.
  */
  const [conDolares, setConDolares] = useState(true)
  const [soloDivisas, setSoloDivisas] = useState(false)
  // Se enseña antes de descargarlo: un recibo con la firma sin llenar o el
  // periodo equivocado se ve en dos segundos y no llega al papel.
  const [vista, setVista] = useState<
    | (PdfArmado & {
        cuantos?: number
        informe?: boolean
        titulo?: string
        descripcion?: string
      })
    | null
  >(null)

  const ordenados = [...(data ?? [])].sort((a, b) =>
    `${a.empleado?.apellidos}`.localeCompare(`${b.empleado?.apellidos}`),
  )

  /*
    QUIÉN PERTENECÍA AL PERÍODO Y NO TIENE RECIBO.

    Christopher: «hay un desincorporado, Cortez Hernán, que hay que quitarle un
    día». Al quitárselo se queda sin días que pagar, y el motor lo salta sin
    emitir recibo. Eso está bien —no trabajó, no cobra— y así se decidió dejarlo,
    pero el silencio no: la lista pasaba de veintisiete a veintiséis y nada decía
    quién faltaba ni por qué.

    Se calcula aquí y no en la base porque la pantalla ya tiene las dos listas:
    quién pertenece al período por fechas, y quién tiene recibo. La diferencia es
    exactamente lo que hay que nombrar, y no cuesta ni una consulta nueva.
  */
  const { data: delPeriodo } = useEmpleadosDelPeriodo(periodo?.desde, periodo?.hasta)

  const sinRecibo = (delPeriodo ?? []).filter(
    (e) => !(data ?? []).some((r) => r.empleado_id === e.id),
  )

  const papelDeEmpresa = empresaDelPapel(empresa)

  /*
    EL INFORME DEL PERIODO.

    Lo pidió Jesmary: «al final de cuadrar nómina necesita también un informe de
    personal como el primero pero que este sí refleje lo que cobraron». Es un
    papel distinto de los recibos: los recibos son veintidós hojas que se
    reparten, y esto es una que se archiva y se enseña.

    Recibe una lista, así que la misma función saca el del período entero y el
    de una sola persona — que es lo que se pidió después: «debe poder imprimirse
    tanto individual como en lote».
  */
  const sacarInforme = async (recibos: Recibo[]) => {
    if (!periodo) return
    setImprimiendo(true)
    try {
      const pdf = await armarInformeDePersonal({
        conMontos: true,
        periodo: { numero: periodo.numero, desde: periodo.desde, hasta: periodo.hasta },
        personas: recibos.map((r) => comoFilaDelInforme(r, periodo)),
        // Se dice de dónde salió la lista. Un informe de una sola persona que
        // no lo diga se lee como si en la quincena hubiera cobrado una sola.
        filtro:
          recibos.length === ordenados.length
            ? 'Todo el personal con recibo en el período'
            : `Solo ${recibos.length} de ${ordenados.length} recibos del período`,
        // El mismo interruptor que gobierna los recibos. Estaba encendido y
        // el informe salía solo en bolívares: dos papeles del mismo cierre
        // diciendo cosas distintas.
        tasaUsd: periodo.tasa_usd,
        mostrarUsd: conDolares,
        empresa: papelDeEmpresa,
        emitidoPor: nombre,
        momento: new Date(),
      })
      setVista({ ...pdf, cuantos: recibos.length, informe: true })
    } finally {
      setImprimiendo(false)
    }
  }

  const sacar = async (recibos: Recibo[]) => {
    if (!periodo) return
    setImprimiendo(true)
    try {
      const hojas = recibos.map((r) =>
        paraImprimir(
          r,
          periodo,
          firma,
          nombre,
          firmas?.porEmpleado ?? {},
          papelDeEmpresa,
          conDolares,
          soloDivisas,
        ),
      )
      const pdf =
        hojas.length === 1 ? await armarRecibo(hojas[0]) : await armarRecibos(hojas, periodo.numero)
      setVista({ ...pdf, cuantos: hojas.length })
    } finally {
      setImprimiendo(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Recibos de pago"
        description="Recibos de pago de nómina. Son la prueba legal del pago: sin recibo, en un juicio se presume cierto lo que alegue el trabajador."
      />

      <Pestanas pestanas={PESTANAS_PERIODO} />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 sm:max-w-md">
            <Select
              label="Período"
              vacio="Seleccione el período"
              value={periodoId ? String(periodoId) : ''}
              onChange={(e) => setParams(e.target.value ? { periodo: e.target.value } : {})}
              opciones={(periodos ?? [])
                .filter((p) => Number(p.recibos ?? 0) > 0)
                .map((p) => ({
                  valor: String(p.id),
                  etiqueta: `${p.numero} · ${fecha(p.desde)} al ${fecha(p.hasta)}`,
                }))}
            />
          </div>
          {periodo ? (
            <Chip tone={ESTADOS_PERIODO[periodo.estado].tono}>
              {ESTADOS_PERIODO[periodo.estado].texto}
            </Chip>
          ) : null}
        </div>
      </Card>

      {!periodo ? (
        <Card>
          <Vacio
            icono={<FileText />}
            titulo="Seleccione un período"
            descripcion="Los recibos aparecen cuando la nómina está calculada."
          />
        </Card>
      ) : null}

      {isPending && periodoId ? <Cargando /> : null}
      {error ? <ErrorDeCarga error={error} /> : null}

      {/*
        Se avisa antes de imprimir, no después: un lote de cuarenta recibos con
        el renglón de la firma vacío se reparte igual, y el error se descubre
        cuando ya están repartidos.

        Antes este aviso decía «Nómina → Parámetros → RRHH_FIRMA_NOMBRE». Dos
        cosas iban mal. La ruta ya no existe —Parámetros es hoy una pestaña
        dentro de Prestaciones—, así que mandaba a un sitio que no está; y
        `RRHH_FIRMA_NOMBRE` es el nombre que el dato tiene por dentro, no algo
        que nadie vaya a buscar. Enseñar la llave interna a quien solo quiere
        arreglarlo es pedirle que traduzca.

        Ahora lleva. Un aviso que dice qué hacer y no cómo llegar es medio
        aviso.
      */}
      {ordenados.length > 0 && !firma.nombre ? (
        <Card className="border-warning/40 bg-warning-soft mb-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <AlertTriangle className="text-warning size-[18px] shrink-0" />
            <p className="text-ink/75 min-w-0 flex-1 text-sm">
              Falta decir <strong className="font-medium">quién firma por la empresa</strong>.
              Los recibos saldrían con ese renglón en blanco.
            </p>
            <Link to="/app/nomina/parametros">
              <Button size="sm" variant="outline">
                Ponerlo ahora
              </Button>
            </Link>
          </div>
        </Card>
      ) : null}

      {ordenados.length > 0 ? (
        <Card flush>
          <div className="border-hairline flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
            {/* Se dice qué sale, no cuántas hojas: si el recibo trae muchos
                conceptos la copia se va a una hoja aparte, y prometer "dos por
                hoja" sería mentira la mitad de las veces. */}
            <p className="text-ink/55 text-sm">
              {ordenados.length} {ordenados.length === 1 ? 'recibo' : 'recibos'} · solo original,
              para firmar a mano
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {/* Solo si el período trae tasa: sin ella no hay nada que
                  convertir y el interruptor no gobernaría nada. La tasa del pie
                  no depende de esto — esa se imprime siempre que la haya. */}
              {Number(periodo?.tasa_usd ?? 0) > 0 ||
              ordenados.some((r) => Number(r.neto_usd) > 0) ? (
                <>
                  <Interruptor
                    encendido={conDolares && !soloDivisas}
                    onCambio={setConDolares}
                    deshabilitado={soloDivisas}
                    etiqueta="Equivalencia en dólares"
                    className="mr-1"
                  />
                  <label className="text-ink/80 mr-2 flex cursor-pointer items-center gap-2 text-sm select-none">
                    <input
                      type="checkbox"
                      className="accent-royal-600 size-4"
                      checked={soloDivisas}
                      onChange={(e) => setSoloDivisas(e.target.checked)}
                    />
                    Solo en divisa (sin Bs)
                  </label>
                </>
              ) : null}

              {puedeRRHH ? (
                <Button
                  variant="outline"
                  icon={<Landmark />}
                  disabled={imprimiendo}
                  onClick={() => setAbiertoBanco(true)}
                >
                  Pago bancario
                </Button>
              ) : null}

              {/* El informe va primero porque es lo que se mira al cuadrar; los
                  recibos se imprimen cuando ya se cuadró. */}
              <Button
                variant="outline"
                icon={<ClipboardList />}
                disabled={imprimiendo}
                onClick={() => void sacarInforme(ordenados)}
              >
                Informe del período
              </Button>
              <Button
                variant="outline"
                icon={<Printer />}
                disabled={imprimiendo}
                onClick={() => void sacar(ordenados)}
              >
                {imprimiendo ? 'Preparando…' : 'Imprimir todos'}
              </Button>
            </div>
          </div>

          {sinRecibo.length > 0 ? (
            <p className="border-warning/40 bg-warning-soft text-warning mx-5 mb-4 rounded-[6px] border p-3 text-xs">
              {sinRecibo.length === 1
                ? 'Una persona del período no tiene recibo, porque no le quedaron días que pagar: '
                : `${sinRecibo.length} personas del período no tienen recibo, porque no les quedaron días que pagar: `}
              <span className="font-medium">
                {sinRecibo.map((e) => `${e.apellidos}, ${e.nombres}`).join(' · ')}
              </span>
              . Se revisa en Novedades, marcando o quitando los días.
            </p>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead>
                <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                  <th className="px-5 py-3 font-medium">Trabajador</th>
                  <th className="px-3 py-3 text-right font-medium">Días</th>
                  <th className="px-3 py-3 text-right font-medium">Asignaciones</th>
                  <th className="px-3 py-3 text-right font-medium">Deducciones</th>
                  <th className="px-3 py-3 text-right font-medium">Neto</th>
                  <th className="px-5 py-3 font-medium">
                    <span className="sr-only">Recibo</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {ordenados.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setAbierto(r)}
                    className="border-hairline hover:bg-ink/3 cursor-pointer border-b transition-colors last:border-0"
                  >
                    <td className="px-5 py-3">
                      <p className="text-ink/85 font-medium">
                        {r.empleado?.apellidos}, {r.empleado?.nombres}
                      </p>
                      <p className="text-ink/45 text-xs">
                        {r.empleado?.cedula} · {r.empleado?.cargo}
                      </p>
                    </td>
                    <td className="text-ink/70 tabular px-3 py-3 text-right">{r.dias_pagados}</td>
                    <td className="text-ink/70 tabular px-3 py-3 text-right">
                      {bolivares(r.total_asignaciones)}
                    </td>
                    <td className="text-ink/70 tabular px-3 py-3 text-right">
                      {bolivares(r.total_deducciones)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="text-ink/90 tabular font-semibold whitespace-nowrap">
                        {bolivares(r.neto)}
                      </span>
                      <span className="text-ink/40 tabular block text-xs">
                        {dolares(r.neto_usd)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        title={`Recibo de ${r.empleado?.nombres} ${r.empleado?.apellidos}`}
                        aria-label={`Imprimir el recibo de ${r.empleado?.nombres} ${r.empleado?.apellidos}`}
                        disabled={imprimiendo}
                        // El clic de la fila abre el detalle; este saca el papel
                        // directamente. Sin detenerlo aquí, haría las dos cosas.
                        onClick={(e) => {
                          e.stopPropagation()
                          void sacar([r])
                        }}
                        className="text-ink/45 hover:bg-ink/8 hover:text-royal-600 rounded-[6px] p-1.5 transition-colors disabled:opacity-40"
                      >
                        <Printer className="size-[17px]" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* ---------------------------- Recibo ---------------------------- */}
      {abierto ? (
        <Modal
          abierto
          onCerrar={() => setAbierto(null)}
          titulo={`${abierto.empleado?.nombres} ${abierto.empleado?.apellidos}`}
          descripcion={`${periodo?.numero} · ${fecha(periodo?.desde ?? null)} al ${fecha(periodo?.hasta ?? null)} · ${abierto.dias_pagados} días`}
          ancho="md"
          acciones={
            <>
              <Button variant="ghost" onClick={() => setAbierto(null)}>
                Cerrar
              </Button>
              {/*
                El informe de una sola persona sirve sobre todo para quien se
                fue: es la hoja que dice qué cobró y que ya no sigue, sin tener
                que entregar el listado entero de la nómina.
              */}
              <Button
                variant="outline"
                icon={<ClipboardList />}
                disabled={imprimiendo}
                onClick={() => void sacarInforme([abierto])}
              >
                Informe
              </Button>
              <Button
                icon={<Printer />}
                disabled={imprimiendo}
                onClick={() => void sacar([abierto])}
              >
                {imprimiendo ? 'Preparando…' : 'Imprimir recibo'}
              </Button>
            </>
          }
        >
          <div className="space-y-5">
            <SalariosDiarios recibo={abierto} conceptos={periodo?.conceptos_de_ley} />

            {(['ASIGNACION', 'DEDUCCION', 'APORTE', 'PROVISION'] as const).map((tipo) => {
              const lineas = abierto.lineas
                .filter((l) => l.tipo === tipo)
                .sort((a, b) => a.orden - b.orden)
              if (lineas.length === 0) return null

              const titulos = {
                ASIGNACION: 'Lo que se gana',
                DEDUCCION: 'Lo que se descuenta',
                APORTE: 'Aportes del patrono',
                PROVISION: 'Se aparta para prestaciones',
              }

              const notas = {
                ASIGNACION: null,
                DEDUCCION: null,
                APORTE: 'No se le descuentan al trabajador: son costo de la empresa.',
                PROVISION: 'Se acumula a su favor. No sale de su pago.',
              }

              return (
                <div key={tipo}>
                  <h3 className="text-ink/75 text-sm font-semibold">{titulos[tipo]}</h3>
                  {notas[tipo] ? (
                    <p className="text-ink/45 mb-1 text-xs">{notas[tipo]}</p>
                  ) : null}
                  <ul className="mt-1.5 divide-y divide-[color:var(--color-hairline,rgba(0,0,0,.08))]">
                    {lineas.map((l) => (
                      <li key={l.id} className="flex items-baseline justify-between gap-3 py-1.5">
                        <span className="text-ink/70 min-w-0 text-sm">
                          {l.descripcion}
                          {l.cantidad ? (
                            <span className="text-ink/40 text-xs"> · {Number(l.cantidad)}</span>
                          ) : null}
                        </span>
                        {/*
                          EL BOLÍVAR ES LA CIFRA; EL DÓLAR, LA REFERENCIA.

                          Los sueldos se estipulan en dólares y la gente piensa
                          en dólares, pero se paga por transferencia en
                          bolívares y el recibo es un documento en bolívares. Sin
                          la referencia, el cestaticket se lee «16.649,77» y
                          nadie lo ata con los 20 $ que es: por eso nadie
                          entendió de dónde salían los 17,17 $ de más.
                        */}
                        <span className="shrink-0 text-right">
                          <span className="text-ink/85 tabular block text-sm">
                            {bolivares(l.monto)}
                          </span>
                          {periodo?.tasa_usd && Number(periodo.tasa_usd) > 0 ? (
                            <span className="text-ink/40 tabular text-2xs block">
                              {dolares(Number(l.monto) / Number(periodo.tasa_usd))}
                            </span>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}

            <div className="border-hairline flex items-baseline justify-between border-t pt-3">
              <span className="text-ink/80 font-medium">Neto a cobrar</span>
              <div className="text-right">
                <p className="text-safety tabular text-xl font-semibold">
                  {bolivares(abierto.neto)}
                </p>
                <p className="text-ink/40 tabular text-xs">{dolares(abierto.neto_usd)}</p>
              </div>
            </div>

            <p className="text-ink/40 text-xs">
              {abierto.empleado?.forma_pago === 'TRANSFERENCIA' && abierto.empleado?.banco
                ? `Se le paga por transferencia a ${abierto.empleado.banco} · ${abierto.empleado.numero_cuenta ?? ''}`
                : `Forma de pago: ${abierto.empleado?.forma_pago?.toLowerCase()}`}
            </p>
          </div>
        </Modal>
      ) : null}
      <ModalPagoBancario
        abierto={abiertoBanco}
        onCerrar={() => setAbiertoBanco(false)}
        periodoInicialId={periodo?.id ?? null}
        onVerPdf={(pdf) => setVista(pdf)}
      />

      <Visor
        abierto={vista !== null}
        onCerrar={() => setVista(null)}
        blob={vista?.blob ?? null}
        nombreArchivo={vista?.nombre ?? 'recibo.pdf'}
        titulo={
          vista?.titulo
            ? vista.titulo
            : vista?.informe
              ? `Informe de nómina · ${periodo?.numero ?? ''}`
              : vista && (vista.cuantos ?? 0) > 1
                ? `Recibos del periodo ${periodo?.numero ?? ''}`
                : 'Recibo de pago'
        }
        descripcion={
          vista?.descripcion
            ? vista.descripcion
            : vista?.informe
              ? // El informe no se firma dos veces ni se reparte: se archiva. La
                // descripción del recibo aquí mentiría.
                `${vista.cuantos} ${vista.cuantos === 1 ? 'persona' : 'personas'} · con lo que cobraron y quién quedó desincorporado`
              : vista
                ? `${vista.cuantos} recibo${vista.cuantos === 1 ? '' : 's'} · solo original, para firmar a mano`
                : undefined
        }
      />

    </>
  )
}
