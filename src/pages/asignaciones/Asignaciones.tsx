import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { HandHelping, PackagePlus, Search, TriangleAlert, Wrench , Printer } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Textarea } from '@/components/ui/Textarea'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { RangoDeFechas } from '@/components/RangoDeFechas'
import type { Rango } from '@/components/rango'
import { useAlmacenes } from '@/lib/api/inventario'
import { useEmpleados } from '@/lib/api/nomina'
import {
  useAsignables,
  useAsignaciones,
  useAsignar,
  useDevolver,
  useReportarIncidencia,
  type Asignable,
  type Asignacion,
  type TipoIncidencia,
} from '@/lib/api/asignaciones'
import { useMisRoles } from '@/lib/api/catalogo'
import { useEmpresa } from '@/lib/api/empresa'
import { useSesion } from '@/lib/sesion'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { dolares, fecha } from '@/lib/formato'
import { Visor } from '@/components/Visor'
import { armarConstanciaDeEntrega } from '@/lib/ficha/entregaPdf'
import { armarInformeAsignaciones } from '@/lib/ficha/asignacionesPdf'
import { CONFIG_REPORTE_ASIGNACIONES } from '@/lib/asignaciones/asignacionesReporteDinamico'
import { ReporteDinamicoGenericoModal } from '@/shared/ui/ReporteDinamicoGenericoModal'
import { EMPRESA } from '@/lib/empresa'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { cn } from '@/lib/cn'

function cantidad(valor: string | number): string {
  const n = Number(valor)
  return Number.isInteger(n) ? String(n) : n.toLocaleString('es-VE', { maximumFractionDigits: 2 })
}

/**
 * Quién tiene qué.
 *
 * LA PANTALLA ABRE POR LAS QUE ESTÁN FUERA, NO POR EL CATÁLOGO
 *
 * El pedido era trazabilidad y responsabilidad individual, y eso no se
 * responde con una lista de artículos: se responde con una lista de personas y
 * lo que tienen. El stock de cada artículo está debajo, que es donde hace
 * falta cuando alguien viene a pedir una.
 *
 * EXISTENCIA NO ES LO MISMO QUE DISPONIBLE
 *
 * Asignar no descuenta: la llave sigue siendo de la empresa. Con tres llaves y
 * tres prestadas, Existencias seguiría diciendo «hay 3» y estaría en lo cierto
 * — pero quien está en el mostrador necesita el otro número. Por eso cada fila
 * enseña los dos.
 */
export function Asignaciones() {
  const { data: almacenes } = useAlmacenes()
  const [almacenId, setAlmacenId] = useState('')
  const stock = useAsignables({ almacenId: almacenId ? Number(almacenId) : undefined })
  const fuera = useAsignaciones({ estado: 'ASIGNADA' })
  const perdidas = useAsignaciones({ estado: 'PERDIDA' })
  const { puede } = useMisRoles()
  const { data: empresa } = useEmpresa()
  const { nombre: yo } = useSesion()
  const hoy = hoyEnCaracas()

  const [busqueda, setBusqueda] = useState('')
  const [entregando, setEntregando] = useState<Asignable | null | undefined>(undefined)
  const [cerrando, setCerrando] = useState<{
    a: Asignacion
    como: 'devolver' | 'incidencia'
  } | null>(null)

  /*
    EL INFORME DE ENTRADAS Y SALIDAS, POR RANGO DE FECHAS.

    Christopher, 20/10/2026: hermano del de Alimentación. No hace falta otra
    consulta aparte de la que ya trae la pantalla: `useAsignaciones` se
    extendió con `desde`/`hasta` y aquí se pide sin filtrar por estado, para
    que el informe cuente también lo ya devuelto y lo perdido del período.
  */
  const [generandoInforme, setGenerandoInforme] = useState(false)
  const [reporteDinamicoOpen, setReporteDinamicoOpen] = useState(false)
  const [rangoInforme, setRangoInforme] = useState<Rango>({ desde: `${hoy.slice(0, 7)}-01`, hasta: hoy })
  const paraInforme = useAsignaciones({
    desde: rangoInforme.desde || undefined,
    hasta: rangoInforme.hasta || undefined,
  })
  const [pdfInforme, setPdfInforme] = useState<ArchivoArmado | null>(null)

  const generarInforme = async () => {
    const desde = rangoInforme.desde || hoy
    const hasta = rangoInforme.hasta || hoy
    setPdfInforme(
      await armarInformeAsignaciones({
        desde,
        hasta,
        asignaciones: (paraInforme.data ?? []).map((a) => ({
          numero: a.numero,
          fechaEntrega: a.fecha_entrega,
          trabajador: a.empleado,
          articulo: a.articulo,
          unidad: a.unidad,
          cantidad: a.cantidad,
          clase: a.clase,
          estado: a.estado,
          fechaDevolucion: a.fecha_devolucion,
        })),
        empresa: { razonSocial: empresa?.razon_social ?? '', rif: empresa?.rif ?? '' },
        emitidoPor: yo ?? '',
        momento: new Date(),
      }),
    )
    setGenerandoInforme(false)
  }

  const puedeMover = puede('ALMACEN')

  const asignadas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    if (!texto) return fuera.data ?? []
    return (fuera.data ?? []).filter(
      (a) =>
        a.empleado.toLowerCase().includes(texto) ||
        a.articulo.toLowerCase().includes(texto) ||
        a.ficha.toLowerCase().includes(texto) ||
        a.cedula.toLowerCase().includes(texto),
    )
  }, [fuera.data, busqueda])

  // Agrupadas por persona: la pregunta es «qué tiene fulano», no «quién tiene
  // el destornillador número 4».
  const porPersona = useMemo(() => {
    const mapa = new Map<number, { nombre: string; ficha: string; cargo: string | null; filas: Asignacion[] }>()
    for (const a of asignadas) {
      const acc = mapa.get(a.empleado_id) ?? {
        nombre: a.empleado,
        ficha: a.ficha,
        cargo: a.cargo,
        filas: [],
      }
      acc.filas.push(a)
      mapa.set(a.empleado_id, acc)
    }
    return [...mapa.values()].sort((x, y) => x.nombre.localeCompare(y.nombre))
  }, [asignadas])

  const sinSaldar = perdidas.data ?? []

  /*
    LA CONSTANCIA SE ARMA POR PERSONA, NO POR HERRAMIENTA

    Lo pidió la líder: que la entrega salga en papel y la firme el trabajador,
    como el recibo de nómina. Se firma lo que alguien tiene en la mano, y quien
    recibe cuatro cosas firma una vez: cuatro papeles con una línea cada uno son
    cuatro que archivar y tres que perder.
  */
  const [papel, setPapel] = useState<ArchivoArmado | null>(null)
  const [armando, setArmando] = useState<string | null>(null)
  const [falloPapel, setFalloPapel] = useState<unknown>(null)

  const imprimirConstancia = async (filas: Asignacion[]) => {
    const primera = filas[0]
    if (!primera) return

    setArmando(primera.ficha)
    setFalloPapel(null)
    try {
      setPapel(
        await armarConstanciaDeEntrega({
          trabajador: {
            nombre: primera.empleado,
            ficha: primera.ficha,
            cedula: primera.cedula,
            cargo: primera.cargo,
            departamento: primera.departamento,
          },
          renglones: filas.map((a) => ({
            codigo: a.articulo_codigo,
            articulo: a.articulo,
            cantidad: a.cantidad,
            unidad: a.unidad,
            fechaLimite: a.fecha_limite ? fecha(a.fecha_limite) : null,
          })),
          almacen: primera.almacen,
          fecha: fecha(primera.fecha_entrega),
          entregadoPor: null,
          empresa: {
            razonSocial: EMPRESA.razonSocial,
            rif: EMPRESA.rif,
            actividad: EMPRESA.actividad,
          },
          momento: new Date(),
        }),
      )
    } catch (e) {
      setFalloPapel(e)
    } finally {
      setArmando(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Asignaciones"
        description="Bienes asignados a cada persona, con su fecha de entrega y lo pendiente por entregar. Los retornables no descuentan del almacén: siguen siendo de la empresa."
        actions={
          <>
            <Button variant="outline" onClick={() => setReporteDinamicoOpen(true)}>
              📊 Reporte dinámico
            </Button>
            <Button variant="outline" icon={<Printer />} onClick={() => setGenerandoInforme(true)}>
              Informe PDF
            </Button>
            {puede('ALMACEN', 'RRHH', 'ADMIN') ? (
              <Link to="/app/asignaciones/entregar">
                <Button icon={<PackagePlus />}>Entregar a un trabajador</Button>
              </Link>
            ) : null}
          </>
        }
      />

      {sinSaldar.length > 0 ? (
        <div className="border-warning/30 bg-warning-soft mb-4 flex items-start gap-2.5 rounded-[6px] border p-3.5">
          <TriangleAlert className="text-warning mt-px size-[18px] shrink-0" />
          <p className="text-ink/80 text-sm">
            <strong className="font-semibold">
              {sinSaldar.length} bien{sinSaldar.length === 1 ? '' : 'es'} con incidencia
            </strong>
            . Están sin resolver: falta decidir si se reponen, se descuentan o no se cobran.
          </p>
        </div>
      ) : null}

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_240px]">
          <Input
            label="Buscar"
            icon={<Search />}
            placeholder="Trabajador, ficha, cédula o artículo"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <SelectBuscable
            label="Almacén"
            vacio="Todos"
            valor={almacenId}
            onCambio={(v) => setAlmacenId(v)}
            opciones={(almacenes ?? []).map((a) => ({
              valor: String(a.id),
              etiqueta: `${a.nombre}${a.tipo === 'TALLER' ? ' · taller' : ''}`,
            }))}
          />
        </div>
      </Card>

      {/* ------------------------------------------------ quién tiene qué */}
      <h2 className="text-ink/80 mb-1 text-sm font-semibold">En manos de alguien</h2>
      <p className="text-ink/50 mb-3 text-xs">
        {asignadas.length} entrega{asignadas.length === 1 ? '' : 's'} sin cerrar.
      </p>

      {fuera.isPending ? <Cargando /> : null}
      {fuera.error ? <ErrorDeCarga error={fuera.error} /> : null}

      {!fuera.isPending && porPersona.length === 0 ? (
        <Card className="mb-6">
          <Vacio
            icono={<HandHelping />}
            titulo={
              (fuera.data ?? []).length === 0
                ? 'Sin bienes asignados'
                : 'Sin resultados'
            }
            descripcion={
              (fuera.data ?? []).length === 0
                ? 'Los bienes entregados aparecen aquí a nombre de quien los tiene.'
                : undefined
            }
          />
        </Card>
      ) : null}

      <div className="mb-6 grid gap-3 lg:grid-cols-2">
        {porPersona.map((p) => (
          <Card key={p.ficha} className="flex h-full flex-col">
            <div className="flex items-start gap-2">
              <div className="min-w-0 grow">
                <p className="text-ink/90 text-sm font-semibold">{p.nombre}</p>
                <p className="text-ink/45 text-xs">
                  Ficha {p.ficha}
                  {p.cargo ? ` · ${p.cargo}` : ''}
                </p>
              </div>

              {/*
                El papel se imprime y se firma a mano. Es la misma instrucción
                que se dio para el recibo de nómina: no se usa la firma digital
                salvo que se indique lo contrario.
              */}
              <Button
                size="sm"
                variant="outline"
                icon={<Printer />}
                disabled={armando !== null}
                onClick={() => void imprimirConstancia(p.filas)}
              >
                {armando === p.ficha ? 'Armando…' : 'Constancia'}
              </Button>
            </div>

            <ul className="divide-hairline mt-3 divide-y">
              {p.filas.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <div className="min-w-0 grow">
                    <p className="text-ink/85 text-sm">
                      <span className="tabular font-medium">{cantidad(a.cantidad)}</span>{' '}
                      {a.articulo}
                    </p>
                    <p className="text-ink/45 text-xs">
                      Desde el {fecha(a.fecha_entrega)}
                      {a.dias_fuera > 0 ? ` · ${a.dias_fuera} día${a.dias_fuera === 1 ? '' : 's'}` : ''}
                      {a.almacen ? ` · ${a.almacen}` : ''}
                    </p>
                    {/*
                      El retraso va en su propio renglón y teñido.

                      Metido entre los días fuera y el almacén se perdía: son
                      dos números de días seguidos y el que importa es el de
                      atrás. Aquí es lo único rojo de la fila.
                    */}
                    {a.dias_vencida !== null && a.dias_vencida > 0 ? (
                      <p className="text-danger mt-0.5 text-xs font-medium">
                        Debió volver el {fecha(a.fecha_limite!)} ·{' '}
                        {a.dias_vencida} día{a.dias_vencida === 1 ? '' : 's'} de retraso
                      </p>
                    ) : a.fecha_limite ? (
                      <p className="text-ink/45 text-xs">Vuelve el {fecha(a.fecha_limite)}</p>
                    ) : null}
                  </div>

                  {puedeMover ? (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCerrando({ a, como: 'devolver' })}
                      >
                        Devolvió
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCerrando({ a, como: 'incidencia' })}
                      >
                        Pasó algo
                      </Button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      {/* ------------------------------------------------------- el stock */}
      <h2 className="text-ink/80 mb-1 text-sm font-semibold">Existencias</h2>
      <p className="text-ink/50 mb-3 text-xs leading-relaxed">
        La existencia cuenta todas, prestadas incluidas: siguen siendo de la empresa. Lo que se
        puede entregar hoy es la columna de disponibles.
      </p>

      {stock.isPending ? <Cargando /> : null}
      {stock.error ? <ErrorDeCarga error={stock.error} /> : null}

      {!stock.isPending && (stock.data ?? []).length === 0 ? (
        <Card>
          <Vacio
            icono={<Wrench />}
            titulo="Sin bienes disponibles para asignar"
            descripcion="Los bienes se registran en el catálogo e ingresan al almacén por compra recibida o traslado. Desde el almacén se asignan."
          />
        </Card>
      ) : null}

      {(stock.data ?? []).length > 0 ? (
        <Card flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                  <th className="px-5 py-3 font-medium">Artículo</th>
                  <th className="px-3 py-3 font-medium">Almacén</th>
                  <th className="px-3 py-3 text-right font-medium">Existencia</th>
                  <th className="px-3 py-3 text-right font-medium">Entregadas</th>
                  <th className="px-3 py-3 text-right font-medium">Disponibles</th>
                  <th className="px-5 py-3 text-right font-medium" />
                </tr>
              </thead>
              <tbody>
                {(stock.data ?? []).map((h) => {
                  const libres = Number(h.disponibles)
                  return (
                    <tr
                      key={`${h.almacen_id}-${h.articulo_id}`}
                      className="border-hairline border-b last:border-0"
                    >
                      <td className="px-5 py-3">
                        <p className="text-ink/85 font-medium">{h.articulo}</p>
                        <p className="text-ink/45 text-2xs font-mono">{h.articulo_codigo}</p>
                      </td>
                      <td className="text-ink/65 px-3 py-3">{h.almacen}</td>
                      <td className="tabular text-ink/85 px-3 py-3 text-right">
                        {cantidad(h.existencia)}
                      </td>
                      <td className="tabular text-ink/65 px-3 py-3 text-right">
                        {cantidad(h.asignadas)}
                        {h.personas > 0 ? (
                          <span className="text-ink/40 ml-1 text-xs">
                            · {h.personas} persona{h.personas === 1 ? '' : 's'}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span
                          className={cn(
                            'tabular font-semibold',
                            libres <= 0 ? 'text-warning' : 'text-ink/85',
                          )}
                        >
                          {cantidad(h.disponibles)}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        {puedeMover ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<HandHelping />}
                            disabled={libres <= 0}
                            onClick={() => setEntregando(h)}
                          >
                            Entregar
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {falloPapel ? <ErrorDeCarga error={falloPapel} className="mt-3" /> : null}

      <Visor
        abierto={papel !== null}
        onCerrar={() => setPapel(null)}
        blob={papel?.blob ?? null}
        nombreArchivo={papel?.nombre ?? 'constancia.pdf'}
        titulo="Constancia de entrega"
        descripcion="Se imprime y la firma el trabajador. La raya sale en blanco: no lleva firma digital."
      />

      {generandoInforme ? (
        <Modal
          abierto
          ancho="sm"
          onCerrar={() => setGenerandoInforme(false)}
          titulo="Informe de asignaciones"
          descripcion="Entregas, devoluciones y pérdidas del período elegido."
          acciones={
            <>
              <Button variant="ghost" onClick={() => setGenerandoInforme(false)}>
                Cancelar
              </Button>
              <Button disabled={paraInforme.isPending} onClick={() => void generarInforme()}>
                {paraInforme.isPending ? 'Cargando…' : 'Generar PDF'}
              </Button>
            </>
          }
        >
          <RangoDeFechas valor={rangoInforme} onCambio={setRangoInforme} />
        </Modal>
      ) : null}

      <Visor
        abierto={pdfInforme !== null}
        onCerrar={() => setPdfInforme(null)}
        blob={pdfInforme?.blob ?? null}
        nombreArchivo={pdfInforme?.nombre ?? ''}
        titulo="Informe de asignaciones"
      />

      <ModalEntrega
        bien={entregando ?? null}
        abierto={entregando !== undefined && entregando !== null}
        onCerrar={() => setEntregando(undefined)}
      />
      <ModalCierre cierre={cerrando} onCerrar={() => setCerrando(null)} />

      {reporteDinamicoOpen && (
        <ReporteDinamicoGenericoModal
          config={CONFIG_REPORTE_ASIGNACIONES}
          onClose={() => setReporteDinamicoOpen(false)}
        />
      )}
    </>
  )
}

/**
 * La unidad como se dice al contar.
 *
 * El catálogo guarda el código —UND, L, PAR— porque es lo que viaja en los
 * documentos. Preguntar «cuántas UND» es hablarle a alguien en el idioma de la
 * base de datos.
 */
function unidadEnPlural(codigo: string): string {
  const dicho: Record<string, string> = {
    UND: 'unidades',
    PAR: 'pares',
    JGO: 'juegos',
    L: 'litros',
    GAL: 'galones',
    KG: 'kilos',
    M: 'metros',
    M3: 'metros cúbicos',
    TON: 'toneladas',
    SACO: 'sacos',
    CAJA: 'cajas',
    ROLLO: 'rollos',
    HORA: 'horas',
  }
  return dicho[codigo] ?? codigo.toLowerCase()
}

/**
 * Entregar un bien.
 *
 * El trabajador es obligatorio y no hay opción de «sin asignar»: el módulo
 * existe para saber quién lo tiene. Una entrega sin responsable es una salida
 * de almacén, y para eso ya está Existencias.
 */
function ModalEntrega({
  bien,
  abierto,
  onCerrar,
}: {
  bien: Asignable | null
  abierto: boolean
  onCerrar: () => void
}) {
  const asignar = useAsignar()
  const { data: empleados } = useEmpleados()

  const hoy = new Date().toLocaleDateString('en-CA')
  const [empleado, setEmpleado] = useState('')
  const [cuantas, setCuantas] = useState('1')
  const [dia, setDia] = useState(hoy)
  const [limite, setLimite] = useState('')
  const [nota, setNota] = useState('')

  if (!bien) return null

  const libres = Number(bien.disponibles)
  const pedidas = Number(cuantas)
  const excede = pedidas > libres
  const valido = empleado !== '' && pedidas > 0 && !excede

  const enviar = async () => {
    await asignar.mutateAsync({
      articulo_id: bien.articulo_id,
      almacen_id: bien.almacen_id,
      empleado_id: Number(empleado),
      cantidad: pedidas,
      fecha: dia,
      nota: nota.trim() || null,
      fecha_limite: limite || null,
    })
    setEmpleado('')
    setCuantas('1')
    setLimite('')
    setNota('')
    onCerrar()
  }

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={`Entregar ${bien.articulo}`}
      descripcion={`Quedan ${cantidad(bien.disponibles)} sin prestar en ${bien.almacen}.`}
      acciones={
        <>
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button onClick={() => void enviar()} disabled={!valido || asignar.isPending}>
            {asignar.isPending ? 'Guardando…' : 'Entregar'}
          </Button>
        </>
      }
    >
      <SelectBuscable
        label="Trabajador"
        vacio="Elegir trabajador"
        valor={empleado}
        onCambio={(v) => setEmpleado(v)}
        opciones={(empleados ?? []).map((e) => ({
          valor: String(e.id),
          etiqueta: `${e.nombres} ${e.apellidos} · ficha ${e.ficha}`,
        }))}
        hint="Queda a su nombre hasta que la devuelva."
      />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {/*
          «Cuántas» a secas dejaba la pregunta a medias: ¿cuántas qué? El
          artículo ya trae su unidad, así que la etiqueta la dice —«Cuántas
          unidades», «Cuántos litros»— y de paso recuerda en qué se mide lo que
          se está entregando.
        */}
        <Input
          label={`Cantidad (${unidadEnPlural(bien.unidad)})`}
          type="number"
          min="1"
          step="1"
          limite={{ maxDecimales: 2, sinNegativos: true }}
          value={cuantas}
          onChange={(e) => setCuantas(e.target.value)}
          error={excede ? `Solo quedan ${cantidad(bien.disponibles)}` : undefined}
        />
        <Input label="Fecha" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
      </div>

      {/*
        La fecha de vuelta es opcional, y el rótulo lo dice.

        Hay préstamos de una mañana y hay dotación que no vuelve nunca. Si el
        campo se pidiera siempre, se rellenaría con cualquier cosa y el aviso de
        vencidas acabaría siendo ruido — que es como muere un aviso.
      */}
      <div className="mt-4">
        <Input
          label="Fecha límite"
          type="date"
          min={dia}
          value={limite}
          onChange={(e) => setLimite(e.target.value)}
          hint="Si se indica, se avisa al día siguiente de pasarse."
        />
      </div>

      <div className="mt-4">
        <Textarea label="Nota" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
      </div>

      <p className="border-hairline text-ink/60 mt-4 rounded-[6px] border border-dashed p-3 text-sm leading-relaxed">
        Entregar no descuenta del almacén: el bien sigue siendo de la empresa. Lo que baja es
        cuántos quedan por entregar.
      </p>

      {asignar.error ? <ErrorDeCarga error={asignar.error} className="mt-3" /> : null}
    </Modal>
  )
}

/**
 * Cerrar una entrega: o volvió, o no volvió.
 *
 * Las dos salidas viven en el mismo modal porque son la misma pregunta hecha
 * en el mismo momento —cuando alguien viene a entregar la bien o a
 * decir que no la tiene—, y separarlas en dos pantallas obligaría a elegir
 * antes de saber.
 */
/**
 * Cerrar una entrega: o volvió bien, o pasó algo.
 *
 * TRES SALIDAS, PERO DOS PREGUNTAS
 *
 * Primero: ¿volvió o no? Y si algo pasó, ¿no aparece o apareció rota? Son dos
 * cosas distintas y la segunda decide lo que ocurre con el inventario. Una
 * llave que no aparece sale del libro; una silla con una pata partida sigue
 * ahí, y darla de baja dejaría el inventario diciendo que no existe algo que
 * se puede ver y tocar.
 *
 * Por eso la baja se pregunta. Llega marcada según lo normal en cada caso
 * —perdido sí, dañado no— y quien reporta la cambia cuando el caso es el otro:
 * una llave que se sabe dónde está, o una silla que no tiene arreglo.
 */
function ModalCierre({
  cierre,
  onCerrar,
}: {
  cierre: { a: Asignacion; como: 'devolver' | 'incidencia' } | null
  onCerrar: () => void
}) {
  const devolver = useDevolver()
  const reportar = useReportarIncidencia()

  const hoy = new Date().toLocaleDateString('en-CA')
  const [dia, setDia] = useState(hoy)
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState<TipoIncidencia>('PERDIDA')
  const [deBaja, setDeBaja] = useState(true)

  if (!cierre) return null

  const { a, como } = cierre
  const incidencia = como === 'incidencia'
  const valido = incidencia ? texto.trim().length >= 4 : true
  const trabajando = devolver.isPending || reportar.isPending

  const elegirTipo = (t: TipoIncidencia) => {
    setTipo(t)
    // Lo perdido sale del libro, lo dañado se queda. Es lo que pasa casi
    // siempre en cada caso; sigue siendo cambiable.
    setDeBaja(t === 'PERDIDA')
  }

  const enviar = async () => {
    if (incidencia) {
      await reportar.mutateAsync({ id: a.id, tipo, motivo: texto.trim(), deBaja, fecha: dia })
    } else {
      await devolver.mutateAsync({ id: a.id, fecha: dia, nota: texto.trim() || null })
    }
    setTexto('')
    onCerrar()
  }

  const tipos = [
    { valor: 'PERDIDA' as const, titulo: 'Pérdida', detalle: 'Se perdió o no la devolvió.' },
    { valor: 'DANO' as const, titulo: 'Daño', detalle: 'Volvió rota o dejó de servir.' },
  ]

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      ancho="sm"
      titulo={incidencia ? 'Incidencia' : 'Devolución'}
      descripcion={`${cantidad(a.cantidad)} ${a.articulo} · ${a.empleado}`}
      acciones={
        <>
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button onClick={() => void enviar()} disabled={!valido || trabajando}>
            {trabajando ? 'Guardando…' : incidencia ? 'Reportar' : 'Registrar la devolución'}
          </Button>
        </>
      }
    >
      {incidencia ? (
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          {tipos.map((t) => (
            <button
              key={t.valor}
              type="button"
              onClick={() => elegirTipo(t.valor)}
              className={cn(
                'rounded-card border p-3 text-left transition-colors',
                tipo === t.valor
                  ? 'border-royal-600 bg-royal-600/5'
                  : 'border-hairline hover:border-royal-300',
              )}
            >
              <p className="text-ink/90 text-sm font-medium">{t.titulo}</p>
              <p className="text-ink/50 mt-0.5 text-xs leading-relaxed">{t.detalle}</p>
            </button>
          ))}
        </div>
      ) : null}

      <Input label="Fecha" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />

      <div className="mt-4">
        <Textarea
          label={incidencia ? 'Motivo' : 'Nota'}
          rows={3}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          hint={
            incidencia
              ? 'Indique si fue un descuido o un accidente de trabajo.'
              : undefined
          }
        />
      </div>

      {incidencia ? (
        <>
          <label className="border-hairline mt-4 flex cursor-pointer items-start gap-2.5 rounded-[6px] border p-3">
            <input
              type="checkbox"
              checked={deBaja}
              onChange={(e) => setDeBaja(e.target.checked)}
              className="accent-royal-600 mt-0.5 size-4 shrink-0"
            />
            <span>
              <span className="text-ink/85 text-sm font-medium">Sale del inventario</span>
              <span className="text-ink/50 mt-0.5 block text-xs leading-relaxed">
                {deBaja
                  ? `La existencia baja de verdad: se registra una merma en ${a.almacen}.`
                  : 'Sigue contando en el inventario. El bien está, aunque no sirva ahora mismo.'}
              </span>
            </span>
          </label>

          <div className="border-warning/30 bg-warning-soft mt-4 rounded-[6px] border p-3">
            <p className="text-ink/80 text-sm leading-relaxed">
              Queda anotado a nombre de {a.empleado}, con lo que costaba, hasta que alguien decida
              si se repone, se descuenta o no se cobra.
            </p>
            {a.costo_usd ? (
              <p className="text-ink/60 mt-1 text-xs">Valor aproximado: {dolares(a.costo_usd)}.</p>
            ) : null}
          </div>
        </>
      ) : null}

      {devolver.error ? <ErrorDeCarga error={devolver.error} className="mt-3" /> : null}
      {reportar.error ? <ErrorDeCarga error={reportar.error} className="mt-3" /> : null}
    </Modal>
  )
}


export function ChipAsignacion({ estado }: { estado: Asignacion['estado'] }) {
  const tono =
    estado === 'ASIGNADA'
      ? 'neutral'
      : estado === 'DEVUELTA'
        ? 'success'
        : estado === 'PERDIDA'
          ? 'danger'
          : 'neutral'
  const texto =
    estado === 'ASIGNADA'
      ? 'En sus manos'
      : estado === 'DEVUELTA'
        ? 'Devuelta'
        : estado === 'PERDIDA'
          ? 'Sin devolver'
          : 'Saldada'

  return <Chip tone={tono as 'neutral' | 'success' | 'danger'}>{texto}</Chip>
}
