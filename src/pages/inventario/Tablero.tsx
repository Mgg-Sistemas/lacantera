import { Link } from 'react-router'
import {
  ArrowLeftRight,
  Upload,
  Boxes,
  ClipboardList,
  PackageMinus,
  PackagePlus,
  TriangleAlert,
  Warehouse,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { PrimeraVez } from '@/components/tablero/PrimeraVez'
import { QueHacer } from '@/components/QueHacer'
import { MaterialPorRecibir } from './MaterialPorRecibir'
import type { GrupoDeAcciones } from '@/components/QueHacer'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado'
import {
  esContainer,
  useAlmacenes,
  useExistencias,
  useInventarioPorDueno,
  useMovimientos,
} from '@/lib/api/inventario'
import { esAjeno } from '@/lib/deQuien'
import { dolares, enteros } from '@/lib/formato'
import { cn } from '@/lib/cn'

/**
 * Por dónde se empieza en el inventario.
 *
 * POR QUÉ NO SE COPIA EL TABLERO DE COMPRAS TAL CUAL
 *
 * Compras y ventas son cadenas: se pide, se cotiza, se aprueba, se paga, se
 * recibe. Cada cosa va detrás de la anterior y por eso sus tableros van
 * numerados — el número dice qué toca después.
 *
 * El inventario no es una cadena. Es un estado —lo que hay en el patio ahora
 * mismo— y unos movimientos que lo cambian. Ponerle «paso I, paso II» seria
 * inventarle un orden que no tiene, que es exactamente el adorno prestado que
 * se descartó en la portada.
 *
 * Lo que sí tiene es una estructura, y está en la base: cada movimiento entra,
 * sale o traslada. La columna `signo` lo dice literalmente. Así que el tablero
 * se organiza como se organiza el trabajo: primero cómo está el patio, después
 * lo que lo hace entrar, lo que lo hace salir y lo que lo mueve de sitio.
 *
 * LO QUE NO SE PUEDE HACER, NO SE OFRECE
 *
 * Quien tiene el inventario en lectura ve el estado y no ve los botones de
 * registrar. Enseñar una acción que va a rebotar contra un permiso es peor que
 * no enseñarla: manda a alguien a intentarlo para que el sistema le diga que
 * no.
 */


/*
  DE UN ALMACÉN VACÍO A UN ALMACÉN QUE SE MUEVE

  Los grupos van en el orden en que hacen falta, no por naturaleza. Antes se
  repartían en «entra / sale / se mueve», que es como lo ve quien construyó el
  sistema; quien abre el tablero viene con una tarea, y la primera de todas
  —cuando el almacén arranca— es que exista el catálogo.

  Los tres primeros van numerados porque hay un orden real: sin artículos no
  hay qué recibir, y sin existencia no hay qué mover. Los del día a día no se
  numeran: se hacen cuando toca y en cualquier orden.
*/
function QUE_HACER(faltantes: number): GrupoDeAcciones[] {
  return [
    {
      titulo: 'Poner el almacén en marcha',
      detalle: 'Tres pasos para poner en marcha el inventario.',
      acciones: [
        {
          paso: 1,
          titulo: 'Cargar el catálogo',
          detalle:
            'Los artículos que la empresa maneja. Desde una planilla de Excel.',
          icono: Upload,
          a: '/app/inventario/articulos/carga',
          exige: 'ESCRITURA',
        },
        {
          paso: 2,
          titulo: 'Abrir los almacenes',
          detalle: 'Dónde se guarda cada cosa: patios, depósitos y talleres.',
          icono: Warehouse,
          a: '/app/inventario/almacenes',
          exige: 'ESCRITURA',
        },
        {
          paso: 3,
          titulo: 'Cargar el saldo inicial',
          detalle:
            'Lo que hay hoy en cada sitio, con su costo.',
          icono: PackagePlus,
          a: '/app/inventario?accion=entrada',
          exige: 'ESCRITURA',
        },
      ],
    },
    {
      titulo: 'El día a día',
      acciones: [
        {
          titulo: 'Llegó una compra',
          detalle: 'Recibir contra la orden. El material entra al almacén y la compra se cierra.',
          icono: PackagePlus,
          a: '/app/compras/recepciones',
          exige: 'ESCRITURA',
        },
        {
          titulo: 'Sacar material',
          detalle: 'En Salidas y traslados, pestaña «Salidas»: se solicita, y sale cuando la aprueba quien responde por el almacén.',
          icono: PackageMinus,
          a: '/app/salidas/solicitudes',
          exige: 'ESCRITURA',
        },
        {
          titulo: 'Trasladar a otro almacén',
          detalle: 'No cambia cuánto hay, cambia dónde está.',
          icono: ArrowLeftRight,
          a: '/app/salidas/traslados',
          exige: 'ESCRITURA',
        },
      ],
    },
    {
      titulo: 'Revisar y cuadrar',
      acciones: [
        {
          titulo: 'Contar el almacén',
          detalle:
            'Se imprime el acta con lo registrado, se cuenta a mano y la diferencia se anota como ajuste.',
          icono: ClipboardList,
          a: '/app/inventario',
        },
        {
          titulo:
            faltantes > 0
              ? `Reponer lo que falta (${faltantes})`
              : 'Ver lo que está por debajo del mínimo',
          detalle:
            faltantes > 0
              ? 'Hay artículos en el mínimo o por debajo.'
              : 'Ahora mismo no hay nada por reponer.',
          icono: TriangleAlert,
          a: '/app/inventario',
        },
        {
          titulo: 'Ver qué le pasó a un artículo',
          detalle:
            'Su historia entera desde que se creó: entradas, salidas, traslados y a quién se le entregó.',
          icono: Boxes,
          a: '/app/inventario/articulos',
        },
      ],
    },
  ]
}


/*
  LOS ATAJOS A LO QUE HOY NO SE OFRECE NO SE PINTAN

  Este tablero es un mapa de por dónde entra y por dónde sale el material, y
  dos de sus caminos —el parte de turno de Explotación y la nota de despacho de
  Ventas— llevan hoy al cartel de obra. Un mapa que enseña calles cortadas se
  deja de leer.

  Se filtra con la misma función que usan el riel y la lupa, y no con una lista
  aparte: cuando un módulo vuelva al menú, su atajo reaparece aquí solo. Una
  lista propia sería la que nadie se acuerda de tocar ese día.
*/

/*
  08/11/2026 · «QUÉ HACER» Y «PRIMERA VEZ», APARTE DEL TABLERO.

  La dueña decidió que `/app/inventario` pase a ser la pantalla de MGG
  (`InventarioPrincipal.tsx`) y que esta ayuda quede plegada al final de
  ella, sin borrarse. Por eso vive en su propio componente: la usan el
  Tablero de siempre y la pantalla nueva, y no se escribe dos veces.
*/
export function QueHacerDelInventario({ faltantes }: { faltantes: number }) {
  return (
    <>
      <QueHacer grupos={QUE_HACER(faltantes)} />

      <PrimeraVez className="mt-8">
        <p>
          La existencia es la suma del libro de movimientos: cada cosa que entra, sale o se
          traslada deja su renglón.
        </p>
        <p className="text-ink/50">
          Lo que llega con una orden entra al recibir la compra; lo demás, con «Registrar
          entrada» en Inventario. Las salidas y los traslados están en Salidas y traslados.
        </p>
        <p className="text-ink/50">
          Si el conteo no cuadra con el sistema, se corrige con un ajuste, que queda anotado con
          su motivo y con quién lo hizo.
        </p>
      </PrimeraVez>
    </>
  )
}

export function TableroInventario() {
  const { data: existencias, isPending, error } = useExistencias()
  const { data: movimientos } = useMovimientos()
  const { data: almacenes } = useAlmacenes()
  const { data: duenos } = useInventarioPorDueno()


  // Los CONTAINER son independientes y no suman al inventario general.
  const filas = (existencias ?? []).filter((e) => !esContainer(e.almacen_tipo))

  // Solo cuenta lo que tiene existencia: un catálogo de veintiocho artículos
  // con cero en todos no son «28 artículos en el patio».
  const conExistencia = filas.filter((e) => Number(e.existencia) > 0)

  /*
    LAS TRES PREGUNTAS DEL VALOR, Y NINGUNA SOBRA.

    Esta tarjeta sumaba TODOS los almacenes, y desde que hay dueños eso incluye
    lo de la gobernación: un número grande bajo «Valor del inventario» se lee
    como patrimonio, y las sillas prestadas no lo son.

    Al partirlo me pasé de frenada y dejé sin responder cuánto vale todo.
    Christopher: «no podemos omitir la pregunta de ¿cuánto vale todo el
    inventario? ¿cuánto vale lo de la cantera o lo de la gobernación por
    separado?». Son tres cosas distintas —lo que se custodia, lo que es
    patrimonio, lo que hay que devolver— y aquí, que hay sitio, se enseñan las
    tres.

    El reparto sale de `v_inventario_por_dueno` y no de contar aquí: una fila por
    dueño aguanta el tercero y el cuarto sin tocar nada, y ya se sabe que van a
    aparecer.
  */
  const porDueno = (duenos ?? []).filter((d) => Number(d.valor_usd) > 0)
  const valorNuestro = (duenos ?? [])
    .filter((d) => d.es_la_casa)
    .reduce((s, d) => s + Number(d.valor_usd), 0)
  const valorAjeno = (duenos ?? [])
    .filter((d) => !d.es_la_casa)
    .reduce((s, d) => s + Number(d.valor_usd), 0)
  const valorTodo = valorNuestro + valorAjeno

  /* Para «bajo el mínimo», que es una señal de compra y solo se compra lo
     propio. Ver más abajo. */
  const deAjenos = new Set(
    (almacenes ?? []).filter((a) => esAjeno(a.propietario)).map((a) => a.id),
  )

  /*
    Bajo mínimo es la única cifra que pide acción.

    Se compara contra el mínimo del artículo y solo cuando hay mínimo puesto:
    un artículo sin punto de pedido no está «bajo mínimo», está sin configurar,
    y contarlo como alerta llenaría la pantalla de avisos que nadie puede
    resolver.
  */
  const bajoMinimo = filas.filter(
    (e) =>
      Number(e.stock_minimo) > 0 &&
      Number(e.existencia) < Number(e.stock_minimo) &&
      /*
        Y SOLO LO NUESTRO. «Bajo el mínimo» es una señal de COMPRA, y solo se
        compra lo propio: dos sillas de la gobernación por debajo del mínimo del
        artículo encenderían la alerta y el panel pediría comprar sillas para
        reponer las de otro.
      */
      !deAjenos.has(e.almacen_id),
  )

  const movimientosHoy = (movimientos ?? []).filter(
    (m) => m.fecha === new Date().toLocaleDateString('en-CA'),
  ).length

  return (
    <>
      <PageHeader
        title="Inventario"
        description="Estado actual del patio y las entradas y salidas de material."
        actions={
          <Link to="/app/inventario">
            <Button icon={<Boxes />}>Ver existencias</Button>
          </Link>
        }
      />

      {isPending ? <Cargando /> : null}
      {error ? <ErrorDeCarga error={error} /> : null}

      {/* Lo que un cliente trae para pagar una factura. Va arriba porque es
          lo único del tablero que alguien más está esperando: la factura no
          baja hasta que almacén lo confirme aquí. */}
      <MaterialPorRecibir />

      {!isPending && !error ? (
        <>
          {/* ---------- Cómo está el patio ---------- */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <p className="text-ink/45 text-2xs font-mono tracking-[0.16em] uppercase">
                Artículos con existencia
              </p>
              <p className="text-ink/90 tabular mt-3 text-3xl font-light">
                {enteros(conExistencia.length)}
              </p>
              <p className="text-ink/45 mt-2 text-xs">de {enteros(filas.length)} en el catálogo</p>
            </Card>

            <Card>
              <p className="text-ink/45 text-2xs font-mono tracking-[0.16em] uppercase">
                {porDueno.length > 1 ? 'Valor del inventario, todo' : 'Valor del inventario'}
              </p>
              <p className="text-ink/90 tabular mt-3 text-3xl font-light">
                {dolares(valorTodo)}
              </p>
              <p className="text-ink/45 mt-2 text-xs">A costo promedio, no a precio de venta</p>

              {/*
                EL REPARTO, UNA LÍNEA POR DUEÑO.

                Solo cuando hay más de uno con material: repartir un total que es
                todo nuestro sería decir dos veces lo mismo. Lo de la casa lleva
                la palabra «suyo» porque es la única de las cifras que va al
                balance; lo demás se custodia y se devuelve.
              */}
              {porDueno.length > 1 ? (
                <ul className="border-hairline mt-3 space-y-1 border-t pt-3">
                  {porDueno.map((d) => (
                    <li key={d.propietario} className="flex items-baseline justify-between gap-3">
                      <span className={d.es_la_casa ? 'text-ink/70 text-xs' : 'text-warning text-xs'}>
                        {d.nombre}
                        {d.es_la_casa ? ' (suyo)' : ''}
                      </span>
                      <span
                        className={
                          d.es_la_casa
                            ? 'text-ink/80 tabular text-xs font-medium'
                            : 'text-warning tabular text-xs font-medium'
                        }
                      >
                        {dolares(Number(d.valor_usd))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </Card>

            {/* La única tarjeta que se enciende, y solo cuando hay algo que
                atender. Lo demás informa; esto reclama. */}
            <Card className={cn('relative overflow-hidden', bajoMinimo.length > 0 && 'border-warning/40 border')}>
              {bajoMinimo.length > 0 ? (
                <span className="bg-warning absolute inset-x-0 top-0 h-[3px]" aria-hidden="true" />
              ) : null}
              <div className="flex items-start justify-between gap-3">
                <p className="text-ink/45 text-2xs font-mono tracking-[0.16em] uppercase">
                  Bajo el mínimo
                </p>
                <TriangleAlert
                  className={cn(
                    'size-[18px] shrink-0',
                    bajoMinimo.length > 0 ? 'text-warning' : 'text-ink/25',
                  )}
                  aria-hidden="true"
                />
              </div>
              <p
                className={cn(
                  'tabular mt-3 text-3xl font-light',
                  bajoMinimo.length > 0 ? 'text-ink/90' : 'text-ink/25',
                )}
              >
                {enteros(bajoMinimo.length)}
              </p>
              <p className="text-ink/45 mt-2 text-xs">
                {bajoMinimo.length === 0
                  ? 'Sin artículos por reponer'
                  : 'En el mínimo o por debajo'}
              </p>
            </Card>

            <Card>
              <p className="text-ink/45 text-2xs font-mono tracking-[0.16em] uppercase">
                Movimientos de hoy
              </p>
              <p className="text-ink/90 tabular mt-3 text-3xl font-light">
                {enteros(movimientosHoy)}
              </p>
              <p className="text-ink/45 mt-2 text-xs">Entradas, salidas y traslados</p>
            </Card>
          </div>

          <QueHacerDelInventario faltantes={bajoMinimo.length} />

        </>
      ) : null}
    </>
  )
}
