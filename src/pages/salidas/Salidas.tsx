import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { FileText, PackageMinus, Printer, Trash2, Truck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/PageHeader'
import { RangoDeFechas } from '@/components/RangoDeFechas'
import { SIN_RANGO } from '@/components/rango'
import type { Rango } from '@/components/rango'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Textarea } from '@/components/ui/Textarea'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { Visor } from '@/components/Visor'
import { enCastellano } from '@/lib/castellano'
import { useEmpresa } from '@/lib/api/empresa'
import { useSesion } from '@/lib/sesion'
import { useArticulos, useMisRoles, usePerfiles } from '@/lib/api/catalogo'
import {
  grupoEnCorto,
  nombreDeMovimiento,
  paraQuienSalio,
  puertaEnPalabras,
  useAlmacenes,
  useGruposDeSalida,
  useMovimientos,
} from '@/lib/api/inventario'
import { fecha, fechaHora } from '@/lib/formato'
import {
  leerMotivoDeLaSalida,
  useEliminarSalidaEntregada,
  useNotasDeEntregaDeSalidas,
  useSolicitudesDeSalida,
  type SolicitudDeSalida,
} from '@/lib/api/salidas'
import type { Movimiento } from '@/lib/api/inventario'
import type { NotaEntrega } from '@/lib/api/ventas'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { armarReporteSalidas } from '@/lib/ficha/historialSalidasPdf'
import { useNotaDeSalida } from './NotaDeSalida'
import { useNotaDeTraslado } from './NotaDeTraslado'
import { CabeceraSalidas } from './CabeceraSalidas'
import { ModalFormatoSalidaAutorizada } from './ModalFormatoSalidaAutorizada'
import { ModalFormatoEntradaAutorizada } from './ModalFormatoEntradaAutorizada'
import { CONFIG_REPORTE_SALIDAS } from '@/lib/salidas/salidasReporteDinamico'
import { ReporteDinamicoGenericoModal } from '@/shared/ui/ReporteDinamicoGenericoModal'

/*
  LO QUE SALIÓ Y LO QUE SE MOVIÓ, EN UNA SOLA PANTALLA

  Christopher, 16/09/2026: «nos solicitan querer ver las salidas y los traslados
  en una misma pantalla… además de poder responder a preguntas tales como:
  ¿cuántos X ítems ha dado salida o enviado X almacenista para X unidad en N
  rango de tiempo?».

  Las dos cosas ya estaban en el libro de movimientos, pero mezcladas con las
  entradas, los ajustes y los reversos, y sin forma de cruzarlas con el
  artículo, con quien las registró ni con el grupo que las recibió. El libro
  contesta «qué pasó en el almacén»; esta pantalla contesta «qué se entregó, a
  quién y cuánto», que es otra pregunta y la hace otra gente.

  AQUÍ SOLO SE CONSULTA. Unas horas tuvo el botón de sacar material, porque fue
  lo primero que se preguntó al verla. Luego Christopher preguntó qué atendía
  exactamente la pestaña de solicitudes, y la respuesta ordenó el módulo:
  «Salidas» tiene pedir y la salida directa, «Traslados» tiene sus tres formas,
  y esta es el historial de lo que ya movió existencia. Un botón de acción en
  una consulta vuelve a dejar la duda de dónde se hace cada cosa.
*/

interface Vista {
  etiqueta: string
  tipos: string[]
}

const SALIDAS = ['SALIDA_CONSUMO', 'SALIDA_MERMA', 'SALIDA_BAJA', 'SALIDA_DESPACHO', 'SALIDA_INTERCAMBIO']
const TRASLADOS = ['TRANSFERENCIA_SALIDA', 'TRANSFERENCIA_ENTRADA']

const VISTAS: Record<string, Vista> = {
  TODO: { etiqueta: 'Salidas y traslados', tipos: [...SALIDAS, ...TRASLADOS] },
  SALIDAS: { etiqueta: 'Solo salidas', tipos: SALIDAS },
  TRASLADOS: { etiqueta: 'Solo traslados', tipos: TRASLADOS },
}

const numeroLegible = (v: string | number): string =>
  Number(v).toLocaleString('es-VE', { maximumFractionDigits: 2 })

export function Salidas() {
  /*
    «📜 HISTORIAL» DE LA CABECERA COMO MGG (FASE 5), 08/11/2026. Desde
    «↘ Salidas» llega con `?ver=SALIDAS` y desde «↔ Traslados» con
    `?ver=TRASLADOS`; el menú («Historial») llega sin nada y enseña las dos
    cosas juntas, como siempre. «Ver» cambia la dirección, así la cabecera
    marca lo mismo que el filtro.
  */
  const [parametros, setParametros] = useSearchParams()
  const verPedido = parametros.get('ver') ?? ''
  const vista = verPedido === 'SALIDAS' || verPedido === 'TRASLADOS' ? verPedido : 'TODO'
  const setVista = (v: string) =>
    setParametros(
      (prev) => {
        const q = new URLSearchParams(prev)
        if (v === 'TODO') q.delete('ver')
        else q.set('ver', v)
        return q
      },
      { replace: true },
    )
  const [almacenId, setAlmacenId] = useState('')
  const [articuloId, setArticuloId] = useState('')
  const [quien, setQuien] = useState('')
  const [grupoId, setGrupoId] = useState('')
  const [nota, setNota] = useState('')
  const [rango, setRango] = useState<Rango>(SIN_RANGO)
  const [reporte, setReporte] = useState<ArchivoArmado | null>(null)
  const [abriendoFormato, setAbriendoFormato] = useState(false)
  const [abriendoFormatoEntrada, setAbriendoFormatoEntrada] = useState(false)
  const [reporteDinamicoOpen, setReporteDinamicoOpen] = useState(false)
  const [eliminandoSalida, setEliminandoSalida] = useState<{
    notaSalida: string
    ordenNumero: string | null
    resumen: string
  } | null>(null)
  const [motivoEliminar, setMotivoEliminar] = useState('')
  const [falloEliminar, setFalloEliminar] = useState<string | null>(null)

  const { data: almacenes } = useAlmacenes()
  const { data: articulos } = useArticulos()
  const { data: perfiles } = usePerfiles()
  const { puede: tieneRol } = useMisRoles()
  const esAdmin = tieneRol('ADMIN')
  const eliminarSalida = useEliminarSalidaEntregada()
  const { data: empresa } = useEmpresa()
  const { nombre: yo } = useSesion()
  const grupos = useGruposDeSalida()
  const notaDeSalida = useNotaDeSalida()
  const notaDeTraslado = useNotaDeTraslado()
  // La orden de cada nota, para enseñar las dos con su número en la fila.
  const { data: ordenes } = useSolicitudesDeSalida()
  const ordenPorNota = new Map(
    (ordenes ?? []).filter((o) => o.nota_salida).map((o) => [o.nota_salida!, o]),
  )

  const { data, isPending, error } = useMovimientos({
    tipos: (VISTAS[vista] ?? VISTAS.TODO).tipos,
    ...(almacenId ? { almacenId: Number(almacenId) } : {}),
    ...(articuloId ? { articuloId: Number(articuloId) } : {}),
    ...(quien ? { registradoPor: quien } : {}),
    ...(grupoId ? { grupoId: Number(grupoId) } : {}),
    ...(nota.trim() ? { nota: nota.trim() } : {}),
    ...(rango.desde ? { desde: rango.desde } : {}),
    ...(rango.hasta ? { hasta: rango.hasta } : {}),
  })

  const numerosSalidasExternas = useMemo(
    () =>
      (data ?? [])
        .filter((m) => m.signo < 0 && m.nota_salida && m.destino_externo && m.tipo !== 'SALIDA_INTERCAMBIO')
        .map((m) => m.nota_salida!),
    [data],
  )
  const { data: notasEntregaPorSalida } = useNotasDeEntregaDeSalidas(numerosSalidasExternas)

  /*
    Un enlace viejo que traiga `?sacar=` —guardado, o de antes de ordenar las
    pestañas— sigue abriendo el formulario en «Salidas», que es donde vive. Desde
    el 16/09/2026 abre la solicitud: la salida directa está apagada.
  */
  const navegar = useNavigate()
  useEffect(() => {
    if (parametros.has('sacar')) {
      void navegar(`/app/salidas/solicitudes?${parametros.toString()}`, { replace: true })
    }
  }, [parametros, navegar])

  /*
    UN ENLACE QUE TRAE `?nota=NS-2026-0012` ABRE ESA NOTA DE SALIDA. Es como
    llega quien toca el número en Control de despacho. El parámetro se quita al
    abrir: cerrar el visor no debe volver a abrirlo.
  */
  const notaPedida = parametros.get('nota')
  const abrirNota = notaDeSalida.abrir
  useEffect(() => {
    if (!notaPedida) return
    void navegar('/app/salidas', { replace: true })
    void leerMotivoDeLaSalida(notaPedida)
      .catch(() => '')
      .then((motivo) => abrirNota(notaPedida, motivo))
    // Solo cuando cambia la nota pedida: `abrir` se rehace en cada pintada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notaPedida])

  const nombreDe = (uid: string | null) =>
    (uid && perfiles?.find((p) => p.id === uid)?.nombre) || '—'

  /*
    EL TOTAL, SOLO CON UN ARTÍCULO ELEGIDO.

    Sumar cantidades de artículos distintos es sumar litros con pares de botas:
    el número saldría y no querría decir nada. Con un artículo elegido, la suma
    ES la respuesta —«cuántas mascarillas»—, y por eso aparece justo entonces.

    Va aparte de `resumen` porque el reporte en PDF la necesita sin el
    «N movimientos» delante — ahí ese conteo ya sale en «Alcance».
  */
  const totalTexto = useMemo(() => {
    const filas = data ?? []
    if (!articuloId || filas.length === 0) return null

    const unidad = filas[0]?.unidad ?? ''
    const salieron = filas
      .filter((m) => m.signo < 0)
      .reduce((total, m) => total + Number(m.cantidad), 0)
    const entraron = filas
      .filter((m) => m.signo > 0)
      .reduce((total, m) => total + Number(m.cantidad), 0)

    return (
      [
        salieron ? `${numeroLegible(salieron)} ${unidad} salieron` : null,
        entraron ? `${numeroLegible(entraron)} ${unidad} entraron` : null,
      ]
        .filter(Boolean)
        .join(' · ') || null
    )
  }, [data, articuloId])

  const resumen = useMemo(() => {
    const filas = data ?? []
    if (filas.length === 0) return null
    const cuantos = `${filas.length} movimiento${filas.length === 1 ? '' : 's'}`
    return totalTexto ? `${cuantos} · ${totalTexto}` : cuantos
  }, [data, totalTexto])

  /*
    EL REPORTE SE ARMA CON LO QUE SE ESTÁ VIENDO, IGUAL QUE EL ACTA DE
    EXISTENCIAS: lo que la pantalla ya filtró, no una consulta nueva. Pedir
    «Arena integral, solo salidas» y que el papel traiga también los
    traslados de otro artículo sería un reporte que miente sobre su propio
    filtro.
  */
  const imprimirReporte = async () => {
    const grupoFiltrado = grupoId ? (grupos.data ?? []).find((g) => String(g.id) === grupoId) : undefined

    const alcance: Array<[string, string | null | undefined]> = [
      ['Vista', (VISTAS[vista] ?? VISTAS.TODO).etiqueta],
      [
        'Rango',
        rango.desde || rango.hasta
          ? `${rango.desde ? fecha(rango.desde) : 'sin inicio'} — ${rango.hasta ? fecha(rango.hasta) : 'hoy'}`
          : 'Todo el historial',
      ],
      [
        'Artículo',
        articuloId
          ? (articulos ?? []).find((a) => String(a.id) === articuloId)?.nombre
          : 'Todos',
      ],
      [
        'Almacén',
        almacenId ? (almacenes ?? []).find((a) => String(a.id) === almacenId)?.nombre : 'Todos',
      ],
      ['Registrado por', quien ? nombreDe(quien) : 'Todos'],
      ['Destino', grupoId ? (grupoFiltrado ? grupoEnCorto(grupoFiltrado) : '—') : 'Todos'],
      ...(nota.trim() ? ([['Nota buscada', nota.trim()]] as [string, string][]) : []),
    ]

    setReporte(
      await armarReporteSalidas({
        alcance,
        renglones: (data ?? []).map((m) => ({
          numero: m.numero,
          fecha: fechaHora(m.registrado_en),
          movimiento: nombreDeMovimiento(m),
          articulo: m.articulo?.nombre ?? '—',
          almacen: m.almacen?.nombre ?? '—',
          paraQuien: paraQuienSalio(m, grupos.data) ?? '—',
          registradoPor: nombreDe(m.registrado_por),
          /*
            UN GUION SIMPLE, NO EL SIGNO MENOS TIPOGRÁFICO.
            El PDF usa las tipografías base de jsPDF, que no tienen el glyph
            «−» (U+2212): sale como un carácter roto. En pantalla ese signo
            se ve bien porque el navegador sí lo tiene.
          */
          cantidad: `${m.signo > 0 ? '+' : '-'}${numeroLegible(m.cantidad)} ${m.unidad}`,
        })),
        totalTexto,
        empresa: {
          razonSocial: empresa?.razon_social ?? '',
          rif: empresa?.rif ?? '',
        },
        emitidoPor: yo ?? '',
        momento: new Date(),
      }),
    )
  }

  const hayFiltros = Boolean(
    almacenId || articuloId || quien || grupoId || nota.trim() || rango.desde || rango.hasta,
  )

  return (
    <>
      <PageHeader
        title="Historial de salidas y traslados"
        description="Consulta de salidas del inventario y traslados entre almacenes. Para registrar o solicitar una salida, vaya a «Salidas»; para trasladar material, a «Traslados»."
        actions={
          <>
            <Button variant="outline" icon={<FileText />} onClick={() => setAbriendoFormatoEntrada(true)}>
              Formato de entrada
            </Button>
            <Button variant="outline" icon={<FileText />} onClick={() => setAbriendoFormato(true)}>
              Formato de salida
            </Button>
            <Button variant="outline" onClick={() => setReporteDinamicoOpen(true)}>
              📊 Reporte dinámico
            </Button>
            <Button
              variant="outline"
              icon={<Printer />}
              disabled={!data || data.length === 0}
              onClick={() => void imprimirReporte()}
            >
              Reporte en PDF
            </Button>
          </>
        }
      />

      <CabeceraSalidas
        alcance={vista === 'SALIDAS' ? 'salidas' : vista === 'TRASLADOS' ? 'traslados' : null}
        vista="historial"
      />

      <Card className="mb-4">
        {/*
          BUSCAR UNA NOTA ES OTRA COSA QUE ACOTAR UNA CONSULTA.

          Christopher, 28/09/2026: «en las notas de salida y de entrega poder
          buscar una nota en específico». Quien llega con un NS escrito no está
          explorando: tiene el número y quiere esa nota. Por eso el campo va
          solo y arriba, antes de los selectores, y busca en la base: si la nota
          es de hace meses no está entre los 200 movimientos recientes, y
          filtrar en la pantalla diría «no hay nada» sobre algo que sí existe.
        */}
        <Input
          label="Buscar una nota"
          maxLength={100}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="NS-2026-0012, o el número del movimiento"
          hint="Trae la nota entera, con todos sus renglones, aunque sea vieja."
        />

        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,14rem)_1fr]">
          <Select
            label="Ver"
            value={vista}
            onChange={(e) => setVista(e.target.value)}
            opciones={Object.entries(VISTAS).map(([clave, v]) => ({
              valor: clave,
              etiqueta: v.etiqueta,
            }))}
          />
          <RangoDeFechas valor={rango} onCambio={setRango} />
        </div>

        {/*
          LAS TRES PREGUNTAS QUE SE HACEN JUNTAS.

          «¿Cuántas mascarillas se le han dado al personal de cribado?» es
          artículo + para quién + fechas. «¿En agosto el almacenista X dio algún
          insumo a los operadores?» es quién + para quién + fechas. Por eso van
          en la misma fila y no repartidas por la pantalla.
        */}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SelectBuscable
            label="Artículo"
            vacio="Todos"
            valor={articuloId}
            onCambio={(v) => setArticuloId(v)}
            opciones={(articulos ?? []).map((a) => ({
              valor: String(a.id),
              etiqueta: `${a.codigo} · ${a.nombre}`,
            }))}
          />
          <SelectBuscable
            label="Almacén"
            vacio="Todos"
            valor={almacenId}
            onCambio={(v) => setAlmacenId(v)}
            opciones={(almacenes ?? []).map((a) => ({ valor: String(a.id), etiqueta: a.nombre }))}
          />
          <SelectBuscable
            label="Registrado por"
            vacio="Todos"
            valor={quien}
            onCambio={(v) => setQuien(v)}
            opciones={(perfiles ?? []).map((p) => ({
              valor: p.id,
              etiqueta: p.nombre ?? p.usuario,
            }))}
          />
          <SelectBuscable
            label="Destino"
            vacio="Todos"
            valor={grupoId}
            onCambio={(v) => setGrupoId(v)}
            opciones={(grupos.data ?? []).map((g) => ({
              valor: String(g.id),
              etiqueta: grupoEnCorto(g),
            }))}
          />
        </div>

        <p className="text-ink/45 mt-3 text-xs">
          Solo aparece lo que ya movió existencia. Una solicitud de salida sin entregar o un
          traslado pedido sin enviar todavía no está aquí: se ven en su pestaña.
        </p>

        {resumen ? (
          <p className="text-ink/50 mt-2 text-xs">
            {resumen}
            {(data ?? []).length === 200
              ? ' · el libro trae los 200 más recientes: acote las fechas para ver más atrás'
              : ''}
          </p>
        ) : null}
      </Card>

      {isPending ? <Cargando /> : null}
      {error ? <ErrorDeCarga error={error} /> : null}

      {data && data.length === 0 ? (
        <Card>
          <Vacio
            icono={<PackageMinus />}
            titulo={hayFiltros ? 'Sin resultados' : 'Sin salidas registradas'}
            descripcion={
              hayFiltros
                ? nota.trim()
                  ? 'Sin notas con ese número. Verifique el número completo: formato NS-2026-0012, con año y cuatro dígitos.'
                  : 'Amplíe las fechas o quite el artículo o el grupo.'
                : 'El primer registro corresponde a la primera salida de material.'
            }
          />
        </Card>
      ) : null}

      {data && data.length > 0 ? (
        <Card flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                  <th className="min-w-60 px-5 py-3 font-medium">Movimiento</th>
                  <th className="px-3 py-3 font-medium">Artículo</th>
                  <th className="px-3 py-3 font-medium">Almacén</th>
                  <th className="px-3 py-3 font-medium">Destino</th>
                  <th className="px-3 py-3 text-right font-medium">Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {data.map((m) => (
                  <tr key={m.id} className="border-hairline border-b align-top last:border-0">
                    <td className="px-5 py-3">
                      <p className="text-ink/45 font-mono text-2xs">{m.numero}</p>
                      <p className="text-ink/85 font-medium">{nombreDeMovimiento(m)}</p>
                      <p className="text-ink/45 text-xs">
                        {fechaHora(m.registrado_en)} · {nombreDe(m.registrado_por)}
                        {puertaEnPalabras(m.hecho_con)
                          ? ` · por ${puertaEnPalabras(m.hecho_con)}`
                          : ''}
                      </p>
                      {/* Recortada a dos renglones y sin «ver más»: el relato
                          entero se lee en el detalle del libro, que es donde
                          está el resto del movimiento. */}
                      {m.nota ? (
                        <p className="text-ink/55 mt-0.5 line-clamp-2 max-w-xs text-xs italic">
                          {m.nota}
                        </p>
                      ) : null}

                      {/*
                        LOS PAPELES, AQUÍ MISMO. Christopher, 16/09/2026: «aquí no
                        hay pdf tampoco, y se necesita», y con SS-2026-0001 y
                        NS-2026-0010 delante: «no se está apreciando su
                        correlación». Cada salida saca su nota, y si salió de una
                        orden, la orden también, con los dos números a la vista.
                      */}
                      <PapelesDelMovimiento
                        m={m}
                        orden={ordenPorNota.get(m.nota_salida ?? '')}
                        notaEntrega={m.nota_salida ? notasEntregaPorSalida?.get(m.nota_salida) : undefined}
                        notaDeSalida={notaDeSalida}
                        notaDeTraslado={notaDeTraslado}
                        esAdmin={esAdmin}
                        onEliminarSalida={(notaSalida, ordenNumero) => {
                          setFalloEliminar(null)
                          setMotivoEliminar('')
                          setEliminandoSalida({
                            notaSalida,
                            ordenNumero,
                            resumen: `${numeroLegible(m.cantidad)} ${m.unidad} de ${m.articulo?.nombre ?? 'material'} (${m.almacen?.nombre ?? 'almacén'})`,
                          })
                        }}
                      />
                    </td>

                    <td className="text-ink/75 px-3 py-3">{m.articulo?.nombre ?? '—'}</td>
                    <td className="text-ink/65 px-3 py-3">{m.almacen?.nombre ?? '—'}</td>
                    <td className="text-ink/65 px-3 py-3">
                      {paraQuienSalio(m, grupos.data) ?? '—'}
                    </td>
                    <td className="tabular text-ink/85 px-3 py-3 text-right whitespace-nowrap">
                      {m.signo > 0 ? '+' : '−'}
                      {numeroLegible(m.cantidad)} {m.unidad}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* El detalle entero de un movimiento vive en el libro. Los papeles ya no:
          se sacan desde cada fila, con el mismo gancho que usa el libro. */}
      <p className="text-ink/40 mt-4 text-xs">
        ¿Hace falta el detalle completo de un movimiento?{' '}
        <Link className="underline underline-offset-2" to="/app/inventario/movimientos">
          Está en el libro de movimientos
        </Link>
        .
      </p>

      {notaDeSalida.visor}
      {notaDeTraslado.visor}

      <ModalFormatoSalidaAutorizada
        abierto={abriendoFormato}
        onCerrar={() => setAbriendoFormato(false)}
      />

      <ModalFormatoEntradaAutorizada
        abierto={abriendoFormatoEntrada}
        onCerrar={() => setAbriendoFormatoEntrada(false)}
      />

      <Visor
        abierto={reporte !== null}
        onCerrar={() => setReporte(null)}
        blob={reporte?.blob ?? null}
        nombreArchivo={reporte?.nombre ?? ''}
        titulo="Historial de salidas y traslados"
      />

      {eliminandoSalida ? (
        <Modal
          abierto
          onCerrar={() => {
            if (!eliminarSalida.isPending) setEliminandoSalida(null)
          }}
          titulo={`Eliminar salida ${eliminandoSalida.notaSalida}`}
          descripcion={`Se eliminará ${eliminandoSalida.ordenNumero ? `la orden ${eliminandoSalida.ordenNumero} y ` : ''}la nota ${eliminandoSalida.notaSalida}, devolviendo ${eliminandoSalida.resumen} a su almacén de origen.`}
          ancho="sm"
          acciones={
            <>
              <Button
                variant="ghost"
                disabled={eliminarSalida.isPending}
                onClick={() => setEliminandoSalida(null)}
              >
                Cancelar
              </Button>
              <Button
                variant="danger"
                icon={<Trash2 />}
                disabled={motivoEliminar.trim().length < 4 || eliminarSalida.isPending}
                onClick={async () => {
                  setFalloEliminar(null)
                  try {
                    await eliminarSalida.mutateAsync({
                      nota_salida: eliminandoSalida.notaSalida,
                      motivo: motivoEliminar.trim(),
                    })
                    setEliminandoSalida(null)
                  } catch (e) {
                    setFalloEliminar(enCastellano(e))
                  }
                }}
              >
                {eliminarSalida.isPending ? 'Eliminando…' : 'Eliminar y devolver material'}
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            {falloEliminar ? (
              <p className="text-danger bg-danger/10 border-danger/25 rounded-[6px] border px-3 py-2 text-xs">
                {falloEliminar}
              </p>
            ) : null}
            <Textarea
              label="Motivo de la eliminación"
              placeholder="Ej.: Cantidad errónea (eran 32 m³ de piedra); se registrará de nuevo."
              rows={3}
              autoFocus
              maxLength={500}
              value={motivoEliminar}
              onChange={(e) => setMotivoEliminar(e.target.value)}
            />
          </div>
        </Modal>
      ) : null}

      {reporteDinamicoOpen && (
        <ReporteDinamicoGenericoModal
          config={CONFIG_REPORTE_SALIDAS}
          onClose={() => setReporteDinamicoOpen(false)}
        />
      )}
    </>
  )
}

/**
 * Los papeles de una fila: la nota de salida, la orden de la que salió, o la
 * nota del traslado.
 *
 * Se dicen con su número —«Orden SS-2026-0001 · Nota NS-2026-0010»— y no con un
 * icono solo: la correlación es justo lo que se echaba de menos, y un botón sin
 * número no la enseña.
 */
function PapelesDelMovimiento({
  m,
  orden,
  notaEntrega,
  notaDeSalida,
  notaDeTraslado,
  esAdmin,
  onEliminarSalida,
}: {
  m: Movimiento
  orden: SolicitudDeSalida | undefined
  notaEntrega: NotaEntrega | undefined
  notaDeSalida: ReturnType<typeof useNotaDeSalida>
  notaDeTraslado: ReturnType<typeof useNotaDeTraslado>
  esAdmin: boolean
  onEliminarSalida: (notaSalida: string, ordenNumero: string | null) => void
}) {
  const esSalida = m.signo < 0 && SALIDAS.includes(m.tipo)
  const esTraslado = m.tipo === 'TRANSFERENCIA_SALIDA'
  const puedeDejarNotaEntrega =
    esSalida && Boolean(m.nota_salida) && Boolean(m.destino_externo) && m.tipo !== 'SALIDA_INTERCAMBIO'
  const puedeEliminarSalida =
    esAdmin &&
    esSalida &&
    Boolean(m.nota_salida) &&
    m.tipo !== 'SALIDA_INTERCAMBIO' &&
    (!notaEntrega || notaEntrega.estado === 'ANULADA')
  if (!esSalida && !esTraslado) return null

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {orden ? (
        <Button size="sm" variant="ghost" icon={<FileText />} onClick={() => void notaDeSalida.abrirOrden(orden)}>
          Orden {orden.numero}
        </Button>
      ) : null}
      {esSalida ? (
        <Button
          size="sm"
          variant="ghost"
          icon={<FileText />}
          disabled={notaDeSalida.armando === m.id}
          onClick={() => void notaDeSalida.abrirMovimiento(m)}
        >
          {notaDeSalida.armando === m.id ? 'Armando…' : `Nota ${m.nota_salida ?? m.numero}`}
        </Button>
      ) : null}
      {puedeDejarNotaEntrega ? (
        notaEntrega ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              icon={<FileText />}
              disabled={notaDeSalida.armandoEntregaId === notaEntrega.id}
              onClick={() => void notaDeSalida.verNotaDeEntrega(notaEntrega)}
            >
              {notaDeSalida.armandoEntregaId === notaEntrega.id ? 'Armando…' : `Entrega ${notaEntrega.numero}`}
            </Button>
            {notaEntrega.estado === 'PENDIENTE' ? (
              <Chip tone="warning">Pendiente</Chip>
            ) : !notaEntrega.facturable ? (
              <Chip tone="neutral">Solo respaldo</Chip>
            ) : null}
            {notaEntrega.estado !== 'ANULADA' && notaDeSalida.puedoGenerarNotaEntrega ? (
              <Button
                size="sm"
                variant="ghost"
                icon={<Truck />}
                onClick={() => notaDeSalida.editarCamionesNotaDeEntrega(notaEntrega)}
              >
                Camiones{notaEntrega.camiones?.length ? ` (${notaEntrega.camiones.length})` : ''}
              </Button>
            ) : null}
          </>
        ) : notaDeSalida.puedoGenerarNotaEntrega ? (
          <label className="border-hairline hover:border-royal-600/50 bg-surface text-ink/85 inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-semibold transition-colors">
            <input
              type="checkbox"
              className="accent-royal-600 size-3.5 shrink-0"
              checked={notaDeSalida.notaEnCurso === m.nota_salida}
              onChange={(e) => {
                if (e.target.checked && m.nota_salida && m.destino_externo) {
                  void notaDeSalida.pedirNotaDeEntrega(m.nota_salida, m.destino_externo)
                }
              }}
            />
            Generar nota de despacho
          </label>
        ) : null
      ) : null}
      {puedeEliminarSalida && m.nota_salida ? (
        <Button
          size="sm"
          variant="ghost"
          className="text-danger hover:text-danger"
          icon={<Trash2 />}
          onClick={() => onEliminarSalida(m.nota_salida!, orden?.numero ?? null)}
        >
          Eliminar salida
        </Button>
      ) : null}
      {esTraslado ? (
        <Button
          size="sm"
          variant="ghost"
          icon={<FileText />}
          disabled={notaDeTraslado.armando === m.id}
          onClick={() => void notaDeTraslado.abrir(m.id)}
        >
          {notaDeTraslado.armando === m.id ? 'Armando…' : 'Nota de traslado'}
        </Button>
      ) : null}
    </div>
  )
}
