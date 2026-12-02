import { useEffect, useId, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado'
import { CantidadDeArticulo } from '@/components/CantidadDeArticulo'
import { DeQuienSale } from '@/components/DeQuienSale'
import { ElegirArchivosDeCarga } from '@/components/FotosDeCarga'
import { ListaEditable } from '@/components/ListaEditable'
import { useVehiculos } from '@/lib/api/vehiculos'
import { conSusFormas, useArticulos, useTodasLasPresentaciones } from '@/lib/api/catalogo'
import { useMisPermisos } from '@/lib/api/usuarios'
import { palabraDeVenta, usePedirSalida, usePersonasDeLaEmpresa } from '@/lib/api/salidas'
import type { PersonaDeLaEmpresa } from '@/lib/api/salidas'
import { useMiFirma } from '@/lib/api/firmas'
import { useSubirFotosDeCarga } from '@/lib/api/fotosDeCarga'
import {
  grupoEnCorto,
  useBorrarClaseDeSalida,
  useClasesDeSalida,
  useExistencias,
  useGruposDeSalida,
  useGuardarClaseDeSalida,
  useRegistrarSalidas,
} from '@/lib/api/inventario'
import type { GrupoDeSalida } from '@/lib/api/inventario'
import { cn } from '@/lib/cn'
import { porQueNoSubio } from '@/lib/castellano'
import { CIFRAS_DOCUMENTO, soloDocumento } from '@/lib/formato'

/*
  SACAR MATERIAL, EN EL MÓDULO QUE LE TOCA

  Christopher, 16/09/2026, mirando el módulo nuevo: «¿dónde puedo realizar una
  salida?». Estaba donde había estado siempre —dentro de Existencias, en un
  modal que compartía estado con la entrada, el conteo y el ajuste—, y mandar a
  la gente a otra pantalla a buscarlo es una respuesta mala.

  Así que el formulario vive aquí, como componente propio y con su estado, y
  Existencias se queda con lo que es suyo: enseñar lo que hay. Es el mismo
  reparto que ya tenían el traslado y su modal.

  EL ORDEN ES QUÉ, LUEGO DE DÓNDE. Quien saca material piensa en lo que
  necesita, no en el almacén. Por eso el artículo va primero y el sitio después,
  filtrado a los que de verdad lo tienen: elegir un sitio y descubrir allí que
  no está es hacer el camino dos veces.
*/

const cantidad = (valor: string | number): string =>
  Number(valor).toLocaleString('es-VE', { maximumFractionDigits: 2 })

interface RenglonEnCurso {
  clave: string
  articulo: string
  /** De qué almacén sale ESTE renglón: el aceite puede estar en otro sitio. */
  almacen: string
  /** El TOTAL, que es lo que mide toda la pantalla. Los bultos van aparte. */
  cantidad: string
  presentaciones?: number | null
  presentacion?: string | null
  sueltas?: string
  /** Solo hace falta cuando en ese sitio ese artículo es de varios dueños. */
  propietario?: string
}

let siguienteClave = 0
const renglonVacio = (articulo = '', almacen = ''): RenglonEnCurso => ({
  clave: String(++siguienteClave),
  articulo,
  almacen,
  cantidad: '',
})

/*
  ¿PARA QUIÉN SALE?

  Christopher, con el molde de MGG delante: «puede ser bien de la empresa o bien
  puede ser a un externo (debe indicar el responsable, empresa o persona)». En
  MGG el destino es un interruptor —almacén o persona— y en una salida el
  almacén no se ofrece, porque mandar material a otro almacén es un traslado.

  Aquí lo de dentro es el organigrama de la empresa, y lo de fuera pide dos
  datos. Los dos y no uno: dentro de un año «FERRETERIA OSMAIRA» sin un nombre
  detrás no sirve para reclamarle nada a nadie.

  DENTRO O FUERA, ELEGIDO PRIMERO Y A LA VISTA. Christopher, 16/09/2026, con la
  solicitud delante: «una salida puede ser para alguien dentro de la empresa,
  como literalmente salida del inventario, pero si no es de la empresa debe
  haber un responsable, eso te lo había mencionado». Lo había dicho y estaba
  hecho, pero no se veía: lo de fuera era la última opción de una lista de
  áreas, bajo una ayuda que solo hablaba del organigrama. Quien abría el
  formulario no tenía cómo saber que existía. Ahora son dos opciones con lo que
  pide cada una, igual que las formas del traslado.
*/
export type AmbitoDeSalida = '' | 'EMPRESA' | 'FUERA'

const AMBITOS: { valor: Exclude<AmbitoDeSalida, ''>; titulo: string; explica: string }[] = [
  {
    valor: 'EMPRESA',
    titulo: 'Alguien de la empresa',
    explica: 'Un área o un cargo del organigrama. El material sale del inventario para el trabajo de la casa.',
  },
  {
    valor: 'FUERA',
    titulo: 'Alguien de fuera de la empresa',
    explica: 'Una empresa o una persona. Hace falta quién responde por lo que sale: su nombre va en la nota.',
  },
]

/*
  REUTILIZADA DESDE EL TELÉFONO. `AlmacenPedirSalida.tsx` —pedir salida sin
  pasar por el escritorio— pinta exactamente la misma pregunta: a quién sale,
  con el mismo «de fuera de la empresa». Se exporta para no mantener dos
  veces la misma lógica de para quién va el material.

  AL PEDIR, EL DE DENTRO ES UNA PERSONA DE NÓMINA, NO UN ÁREA.

  Christopher, 03/11/2026, con el reporte de una salida delante: quien recibe
  tiene que quedar con nombre y apellido —«Wilmer Blanco», no «OPERACIONES ›
  PLANTA»—, igual que ya pasa en «Entregar a un trabajador». Es un cambio solo
  para SOLICITAR: la salida directa (`modo="registrar"`) sigue siendo de
  escritorio y sigue cargando a un área o cargo del organigrama, porque ahí sí
  puede no haber una sola persona a quien nombrar —toda la cuadrilla de un
  turno, por ejemplo—.
*/
export function ParaQuienSale({
  modo,
  pregunta,
  ambito,
  onAmbito,
  grupos,
  grupo,
  onGrupo,
  empleados,
  empleado,
  onEmpleado,
  externo,
  onExterno,
  responsable,
  onResponsable,
}: {
  /** Decide si «alguien de la empresa» es una persona de nómina o un área del organigrama. */
  modo: 'pedir' | 'registrar'
  /** Quien solicita habla de lo que va a pasar; quien registra, de lo que pasa. */
  pregunta: string
  ambito: AmbitoDeSalida
  onAmbito: (v: AmbitoDeSalida) => void
  /** Solo hace falta en modo «registrar». */
  grupos?: GrupoDeSalida[] | undefined
  grupo?: string
  onGrupo?: (v: string) => void
  /** Solo hace falta en modo «pedir». */
  empleados?: PersonaDeLaEmpresa[] | undefined
  empleado?: string
  onEmpleado?: (v: string) => void
  externo: string
  onExterno: (v: string) => void
  responsable: string
  onResponsable: (v: string) => void
}) {
  const nombre = useId()

  return (
    <fieldset className="mt-4">
      <legend className="text-ink/80 mb-2 text-sm font-medium">{pregunta}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {AMBITOS.map((a) => (
          <label
            key={a.valor}
            className={cn(
              'border-hairline flex cursor-pointer items-start gap-2.5 rounded-[6px] border p-3 text-sm',
              ambito === a.valor && 'border-royal-600 bg-royal-600/8',
            )}
          >
            <input
              type="radio"
              name={nombre}
              className="accent-royal-600 mt-0.5 size-4 shrink-0"
              checked={ambito === a.valor}
              onChange={() => onAmbito(a.valor)}
            />
            <span>
              <span className="text-ink/85 block font-medium">{a.titulo}</span>
              <span className="text-ink/55 mt-0.5 block text-xs">{a.explica}</span>
            </span>
          </label>
        ))}
      </div>

      {ambito === 'EMPRESA' && modo === 'pedir' ? (
        <SelectBuscable
          className="mt-3"
          label="¿A quién se le entrega?"
          vacio="Busque a la persona"
          hint="Solo personal activo. Si no sale, no está activo en Nómina."
          valor={empleado ?? ''}
          onCambio={(v) => onEmpleado?.(v)}
          opciones={(empleados ?? [])
            .filter((p) => p.activo)
            .map((p) => ({ valor: String(p.id), nombre: p.nombre, detalle: p.cargo ?? undefined }))}
        />
      ) : null}

      {ambito === 'EMPRESA' && modo === 'registrar' ? (
        <Select
          className="mt-3"
          label="¿Qué área o cargo?"
          vacio="Seleccione del organigrama"
          hint="Si no está, lo añade quien lleva el organigrama: desde aquí no se crea."
          value={grupo ?? ''}
          onChange={(e) => onGrupo?.(e.target.value)}
          opciones={(grupos ?? [])
            .filter((g) => g.activo)
            .map((g) => ({ valor: String(g.id), etiqueta: grupoEnCorto(g) }))}
        />
      ) : null}

      {ambito === 'FUERA' ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Input
            label="Destino"
            hint="La empresa o la persona que lo recibe."
            maxLength={120}
            value={externo}
            onChange={(e) => onExterno(e.target.value)}
          />
          <QuienResponde responsable={responsable} onResponsable={onResponsable} />
        </div>
      ) : null}
    </fieldset>
  )
}

const OTRA_PERSONA = 'OTRA'

/*
  QUIÉN RESPONDE: ALGUIEN DE LA EMPRESA, O UN NOMBRE ESCRITO.

  Christopher, 16/09/2026: el campo «puede ser texto libre o bien puede ser
  alguien de la empresa». Lo que sale hacia fuera muchas veces lo lleva un
  trabajador de la casa, y elegirlo de la lista evita que el mismo nombre quede
  escrito de tres maneras. Si no es de la empresa, «Otra persona» abre la casilla
  para escribirlo, como en el pedido de compras.

  Lo que viaja a la base es el nombre en los dos casos: la nota lo imprime igual.
  Un nombre que no está en la lista —escrito a mano, o de alguien que ya no está
  activo— se enseña en su casilla, no se pierde.
*/
function QuienResponde({
  responsable,
  onResponsable,
}: {
  responsable: string
  onResponsable: (v: string) => void
}) {
  const { data: personas } = usePersonasDeLaEmpresa()
  const [escribiendo, setEscribiendo] = useState(false)

  const escrito = responsable.trim().toUpperCase()
  const deLaEmpresa = escrito
    ? (personas ?? []).find((p) => p.nombre.toUpperCase() === escrito)
    : undefined
  const aMano = escribiendo || (escrito !== '' && personas !== undefined && !deLaEmpresa)

  return (
    <div className="space-y-3">
      <SelectBuscable
        label="Responsable"
        vacio="Seleccione a alguien de la empresa u «Otra persona»"
        hint="Firma la nota. Si no es de la empresa, elija «Otra persona» y escriba su nombre."
        valor={aMano ? OTRA_PERSONA : deLaEmpresa ? String(deLaEmpresa.id) : ''}
        onCambio={(v) => {
          if (v === OTRA_PERSONA) {
            setEscribiendo(true)
            onResponsable('')
            return
          }
          setEscribiendo(false)
          onResponsable((personas ?? []).find((p) => String(p.id) === v)?.nombre ?? '')
        }}
        opciones={[
          ...(personas ?? [])
            .filter((p) => p.activo)
            .map((p) => ({
              valor: String(p.id),
              nombre: p.nombre,
              detalle: p.cargo ?? undefined,
            })),
          { valor: OTRA_PERSONA, nombre: 'Otra persona — no es de la empresa' },
        ]}
      />
      {aMano ? (
        <Input
          label="Nombre del responsable"
          hint="La persona que responde por lo que sale."
          solo="letras"
          maxLength={60}
          value={responsable}
          onChange={(e) => onResponsable(e.target.value)}
        />
      ) : null}
    </div>
  )
}

/*
  Lo que viaja a la base: al pedir, la persona o los dos datos de fuera; al
  registrar directo, el grupo del organigrama o los dos datos de fuera. Nunca
  dos a la vez —es justo lo que la base rechaza— y nunca ninguno.
*/
export const paraQuienVa = (
  modo: 'pedir' | 'registrar',
  ambito: AmbitoDeSalida,
  grupoOEmpleado: string,
  externo: string,
  responsable: string,
) =>
  ambito === 'FUERA'
    ? { externo: externo.trim(), responsable: responsable.trim() }
    : modo === 'pedir'
      ? { empleado_id: Number(grupoOEmpleado) }
      : { grupo_id: Number(grupoOEmpleado) }

export function ModalSalida({
  abierto,
  modo = 'registrar',
  articuloInicial,
  almacenInicial,
  onCerrar,
  onRegistrada,
  onAvisoAdjuntos,
}: {
  abierto: boolean
  /*
    SOLICITAR Y REGISTRAR COMPARTEN LOS RENGLONES, NO LAS PREGUNTAS.

    Lo que se solicita es lo que se entrega: los mismos renglones y el mismo
    «quién lo recibe». Eso sigue siendo un solo componente.

    Lo que NO se comparte es la razón. Christopher, al verlo: «¿cómo que pido
    material y me pregunta para quién sale? Y si me pregunta el motivo, me dice
    "se usó" o "se perdió"… ¿por qué pediría merma?». La lista de razones cuenta
    lo que YA salió; quien solicita solo sabe para qué lo necesita. Así que al
    solicitar no hay lista: se escribe para qué, y la entrega sale con la razón
    ENTREGA POR SOLICITUD, que pone la base.

    Y cambian las palabras: las preguntas hablan en futuro. Quien solicita
    elige arriba el almacén de todo, y desde el 17/09/2026 cada renglón puede
    decir otro —«el mismo caso» que el despacho, pidió Christopher—. Aprobar
    sigue siendo responder por lo que sale de un sitio, así que se envía una
    solicitud por almacén.
  */
  modo?: 'registrar' | 'pedir'
  /** Cuando se llega desde una fila de existencias, el primer renglón viene puesto. */
  articuloInicial?: string
  almacenInicial?: string
  onCerrar: () => void
  onRegistrada: (numero: string, motivo: string) => void
  onAvisoAdjuntos?: (aviso: string) => void
}) {
  const { puede: alcanza } = useMisPermisos()
  const salidas = useRegistrarSalidas()
  const pedido = usePedirSalida()
  /*
    LA FIRMA DE QUIEN SOLICITA LA DECIDE ÉL. Christopher: «si el usuario tiene
    firma, ofrecer la opción de usar esa firma digital; si indica que no o no
    tiene, sale en blanco». Sin marcar por defecto: lo que tiene que llevar todo
    papel es la de quien autoriza, y esa se pregunta al aprobar.
  */
  const { data: miFirma } = useMiFirma()
  const [conMiFirma, setConMiFirma] = useState(false)

  /*
    EN QUÉ SE LO LLEVAN Y QUIÉN LO RECIBE — todo detrás de un interruptor.

    Lo pidió el usuario así, y tiene razón: la mayoría de las salidas son dos
    guantes y un casco que alguien se lleva en la mano. Cuatro campos siempre a
    la vista, vacíos en nueve de cada diez salidas, son cuatro campos que la
    gente aprende a saltarse — y el día que hacen falta ya nadie los mira.

    Apagado, el papel sale exactamente como salía: con su raya de «Recibió
    conforme» en blanco.
  */
  const [llevaRecibido, setLlevaRecibido] = useState(false)
  const [vehiculoId, setVehiculoId] = useState('')
  const [vehiculoEscrito, setVehiculoEscrito] = useState('')
  const [recibeNombre, setRecibeNombre] = useState('')
  const [recibeCedula, setRecibeCedula] = useState('')
  const { data: vehiculos } = useVehiculos()
  // Las fotos del vehículo que se lo lleva: suben en cuanto la solicitud tiene número.
  const [archivos, setArchivos] = useState<File[]>([])
  const fotosDeCarga = useSubirFotosDeCarga()
  useEffect(() => {
    if (!abierto) setArchivos([])
  }, [abierto])
  const clases = useClasesDeSalida()
  const todasLasClases = useClasesDeSalida(true)
  const guardarClase = useGuardarClaseDeSalida()
  const borrarClase = useBorrarClaseDeSalida()
  const grupos = useGruposDeSalida()
  const { data: empleados } = usePersonasDeLaEmpresa()
  const { data: articulos } = useArticulos()
  const { data: formasDeContar } = useTodasLasPresentaciones()

  /*
    Todas las existencias, y solo con el formulario abierto: doscientas filas no
    hacen falta para pintar una pantalla que ya tiene las suyas.
  */
  const todas = useExistencias(undefined, abierto)

  const [renglones, setRenglones] = useState<RenglonEnCurso[]>([])
  /** Solo al pedir: el almacén del que sale todo, que es quien decide quién aprueba. */
  const [almacenPedido, setAlmacenPedido] = useState('')
  const [clase, setClase] = useState('')
  const [ambito, setAmbito] = useState<AmbitoDeSalida>('')
  const [grupo, setGrupo] = useState('')
  const [empleado, setEmpleado] = useState('')
  const [externo, setExterno] = useState('')
  const [responsable, setResponsable] = useState('')
  const [motivo, setMotivo] = useState('')
  const [ordenandoClases, setOrdenandoClases] = useState(false)

  /*
    Cada vez que se abre, empieza limpio. Arrastrar lo de la vez anterior es
    como se registra una salida a nombre de quien no era: el formulario se ve
    lleno y nadie vuelve a leerlo.
  */
  useEffect(() => {
    if (!abierto) return
    // Al pedir, un renglón sin almacén propio sale del de arriba.
    setRenglones([renglonVacio(articuloInicial ?? '', modo === 'pedir' ? '' : (almacenInicial ?? ''))])
    setAlmacenPedido(almacenInicial ?? '')
    setAmbito('')
    setGrupo('')
    setEmpleado('')
    setExterno('')
    setResponsable('')
    setMotivo('')
  }, [abierto, modo, articuloInicial, almacenInicial])

  /** El almacén de un renglón: el suyo, o al pedir, el de arriba. */
  const sitioDe = (r: RenglonEnCurso) => r.almacen || (modo === 'pedir' ? almacenPedido : '')

  // La razón se propone sola en cuanto llega la lista, que viene por la red.
  // Solo al registrar: una solicitud no elige razón.
  useEffect(() => {
    if (!abierto || modo === 'pedir' || clase) return
    setClase((clases.data ?? [])[0]?.codigo ?? '')
  }, [abierto, modo, clase, clases.data])

  const claseElegida = (clases.data ?? []).find((c) => c.codigo === clase)

  /** Lo que hay de un artículo en un sitio, para avisar antes y no después. */
  const hayEn = (almacen: string, articulo: string) =>
    Number(
      (todas.data ?? []).find(
        (e) => String(e.almacen_id) === almacen && String(e.articulo_id) === articulo,
      )?.disponibles ?? 0,
    )

  /*
    EL MISMO MATERIAL DOS VECES SE SUMA. Mirando cada renglón por separado, dos
    de dos galones pasan aunque solo haya tres: cada uno ve el saldo entero. La
    base ya lo para y nombra el renglón, pero enterarse al pulsar Registrar es
    tarde.
  */
  const pedidoHasta = (indice: number, almacen: string, articulo: string) =>
    renglones
      .slice(0, indice)
      .filter((x) => sitioDe(x) === almacen && x.articulo === articulo)
      .reduce((total, x) => total + Number(x.cantidad || 0), 0)

  /*
    El artículo se elige de lo que EXISTE, no del catálogo entero: no se puede
    sacar lo que no hay, y ofrecerlo sería dejar que el error salga al guardar
    en vez de al elegir.
  */
  const articulosConExistencia = useMemo(() => {
    const porArticulo = new Map<
      string,
      { codigo: string; nombre: string; unidad: string; total: number; sitios: number }
    >()
    for (const e of todas.data ?? []) {
      if (Number(e.disponibles) <= 0) continue
      const clave = String(e.articulo_id)
      const ya = porArticulo.get(clave)
      if (ya) {
        ya.total += Number(e.disponibles)
        ya.sitios += 1
      } else {
        porArticulo.set(clave, {
          codigo: e.articulo_codigo,
          nombre: e.articulo,
          unidad: e.unidad,
          total: Number(e.disponibles),
          sitios: 1,
        })
      }
    }
    return [...porArticulo.entries()].map(([valor, v]) => ({
      valor,
      codigo: v.codigo,
      nombre: v.nombre,
      detalle: `${cantidad(v.total)} ${v.unidad} · ${v.sitios === 1 ? 'un sitio' : `${v.sitios} sitios`}`,
    }))
  }, [todas.data])

  /** Los sitios que tienen algo, para elegir uno al pedir. */
  const sitiosConMaterial = useMemo(() => {
    const porSitio = new Map<string, { codigo: string; nombre: string; cuantos: number }>()
    for (const e of todas.data ?? []) {
      if (Number(e.disponibles) <= 0) continue
      const clave = String(e.almacen_id)
      const ya = porSitio.get(clave)
      if (ya) ya.cuantos += 1
      else porSitio.set(clave, { codigo: e.almacen_codigo, nombre: e.almacen, cuantos: 1 })
    }
    return [...porSitio.entries()].map(([valor, v]) => ({
      valor,
      codigo: v.codigo,
      nombre: v.nombre,
      detalle: `${v.cuantos} artículo${v.cuantos === 1 ? '' : 's'}`,
    }))
  }, [todas.data])

  /** Los renglones que cuentan: uno a medio escribir no invalida los demás. */
  const buenos = renglones.filter((r) => r.articulo && sitioDe(r) && Number(r.cantidad) > 0)
  /** Al pedir, cuántas solicitudes salen: una por almacén. */
  const solicitudesQueSalen = new Set(buenos.map(sitioDe)).size
  const materialSinAlmacen = renglones.some((r) => r.articulo && !sitioDe(r))

  const enPie =
    buenos.length > 0 &&
    renglones.every(
      (r, i) =>
        !r.articulo ||
        !sitioDe(r) ||
        Number(r.cantidad || 0) <= 0 ||
        Number(r.cantidad) + pedidoHasta(i, sitioDe(r), r.articulo) <= hayEn(sitioDe(r), r.articulo),
    )

  // Al solicitar, «para qué» es lo único que lee quien aprueba: se exige entero.
  const faltaElDetalle =
    modo === 'pedir'
      ? motivo.trim().length < 10
      : claseElegida?.exige_detalle === true && motivo.trim().length < 10
  // Al solicitar, un «para qué» que nombra una venta no se puede enviar.
  const ventaEnElMotivo = modo === 'pedir' ? palabraDeVenta(motivo) : null

  const faltaDecirParaQuien =
    !ambito ||
    (ambito === 'EMPRESA' && modo === 'pedir' && !empleado) ||
    (ambito === 'EMPRESA' && modo === 'registrar' && !grupo) ||
    (ambito === 'FUERA' && (externo.trim().length < 3 || responsable.trim().length < 3))

  const bloqueo = todas.isPending ? 'Cargando existencias…'
    : todas.isError ? 'Reintente la consulta de existencias.'
    : !todas.data?.some((e) => Number(e.disponibles) > 0) ? 'No hay existencias disponibles para esta salida.'
    : modo === 'pedir' && materialSinAlmacen ? 'Seleccione el almacén de cada renglón.'
    : buenos.length === 0 ? 'Agregue un artículo, un almacén y una cantidad mayor que cero.'
    : !enPie ? 'Revise las cantidades. Uno o más renglones superan lo disponible.'
    : modo === 'registrar' && !clase ? 'Seleccione la clase de salida.'
    : faltaDecirParaQuien ? 'Indique quién recibe el material.'
    : ventaEnElMotivo ? 'Revise el motivo de la solicitud.'
    : faltaElDetalle || motivo.trim().length < 4 ? `Escriba un motivo de al menos ${modo === 'pedir' || faltaElDetalle ? 10 : 4} caracteres.`
    : null
  const guardando = salidas.isPending || pedido.isPending

  const pedir = async () => {
    const numeros = (await pedido.mutateAsync({
      renglones: buenos.map((r) => ({
        almacen_id: Number(sitioDe(r)),
        articulo_id: Number(r.articulo),
        cantidad: r.presentaciones ? Number(r.sueltas || 0) : Number(r.cantidad || 0),
        presentaciones: r.presentaciones ?? null,
        presentacion: r.presentacion ?? null,
        propietario: r.propietario || null,
      })),
      motivo,
      ...paraQuienVa('pedir', ambito, empleado, externo, responsable),
      con_firma: miFirma?.usar === true && conMiFirma,
      // Apagado el interruptor, no viaja nada: una salida que no lo usa queda
      // igual de limpia que antes de que esto existiera.
      ...(llevaRecibido
        ? {
            vehiculo_id: vehiculoId ? Number(vehiculoId) : null,
            vehiculo: vehiculoId ? null : vehiculoEscrito,
            recibio_nombre: recibeNombre,
            recibio_cedula: recibeCedula,
            lleva_recibido: true,
          }
        : {}),
    })) as string[]

    const referencia = numeros.join(', ')
    if (archivos.length > 0) {
      void fotosDeCarga.mutateAsync({ origen: 'SALIDA', referencias: numeros, archivos }).catch((e: unknown) => {
        onAvisoAdjuntos?.(`La solicitud ${referencia} quedó guardada, pero no se completó la carga de fotos${porQueNoSubio(e)} Añada las que falten desde su tarjeta.`)
      })
    }
    onRegistrada(referencia, motivo)
  }

  const registrar = async () => {
    const numero = (await salidas.mutateAsync({
      almacen_id: null,
      renglones: buenos.map((r) => ({
        almacen_id: Number(r.almacen),
        articulo_id: Number(r.articulo),
        /*
          A la base van las DOS cifras tecleadas y no el total: con bultos,
          `cantidad` son las sueltas y la suma la hace la base, que de paso
          guarda al lado del asiento lo que la persona contó.
        */
        cantidad: r.presentaciones ? Number(r.sueltas || 0) : Number(r.cantidad || 0),
        presentaciones: r.presentaciones ?? null,
        presentacion: r.presentacion ?? null,
        propietario: r.propietario || null,
      })),
      motivo,
      tipo: clase,
      ...paraQuienVa('registrar', ambito, grupo, externo, responsable),
    })) as string

    onRegistrada(numero, motivo)
  }

  return (
    <>
      {abierto ? (
        <Modal
          abierto
          onCerrar={onCerrar}
          titulo={modo === 'pedir' ? 'Solicitar salida de material' : 'Registrar salida directa'}
          descripcion={
            modo === 'pedir'
              ? 'Pide al almacén que entregue material que ya tiene. No descuenta nada hasta que la aprueba quien responde por el almacén y alguien de almacén la entrega. Para comprar lo que no hay, se hace un pedido en Compras.'
              : 'Descuenta del inventario en este momento, sin solicitud. Todo lo que sale para un mismo trabajo va en un solo papel, y cada renglón dice qué se lleva y de qué sitio.'
          }
          ancho="lg"
          acciones={
            <>
              {bloqueo && !guardando ? <span role="status" className="text-ink/65 mr-auto text-xs">{bloqueo}</span> : null}
              <Button variant="ghost" onClick={onCerrar} disabled={guardando}>
                Cancelar
              </Button>
              <Button
                disabled={Boolean(bloqueo) || guardando}
                onClick={() => void (modo === 'pedir' ? pedir() : registrar()).catch(() => {
                  // La mutación conserva el error para mostrarlo en el formulario.
                })}
              >
                {salidas.isPending || pedido.isPending
                  ? 'Guardando…'
                  : modo === 'pedir'
                    ? solicitudesQueSalen > 1
                      ? `Enviar ${solicitudesQueSalen} solicitudes`
                      : 'Enviar solicitud'
                    : 'Registrar salida'}
              </Button>
            </>
          }
        >
          {todas.isPending ? <Cargando texto="Cargando existencias…" /> : null}
          {todas.isError ? (
            <div className="mb-3">
              <ErrorDeCarga error={todas.error} />
              <Button variant="ghost" onClick={() => void todas.refetch()}>Reintentar existencias</Button>
            </div>
          ) : null}
          {modo === 'pedir' ? (
            <div className="mb-4">
              <SelectBuscable
                label="Almacén predeterminado"
                vacio="Seleccione el sitio"
                valor={almacenPedido}
                onCambio={(v) => setAlmacenPedido(v)}
                opciones={sitiosConMaterial}
              />
              <p className="text-ink/45 mt-1.5 text-xs">
                Es el de todos los renglones que no digan otro. Una solicitud es de un sitio: la
                aprueba quien responde por él. Si algún material sale de otro almacén, se elige en
                su renglón y se envía una solicitud por cada almacén.
              </p>
            </div>
          ) : null}

          <div className="space-y-3">
            {renglones.map((r, i) => {
              const sitios = (todas.data ?? []).filter(
                (e) => String(e.articulo_id) === r.articulo && Number(e.disponibles) > 0,
              )
              const unidad = sitios[0]?.unidad ?? ''
              /*
                El artículo del catálogo, que es quien sabe en qué viene.
                `sitios` sale de las existencias y trae la unidad, pero no la
                presentación: para eso hay que ir al catálogo.
              */
              const artSale = conSusFormas(
                (articulos ?? []).find((a) => String(a.id) === r.articulo),
                formasDeContar,
              )
              const sitio = sitioDe(r)
              const disponible = hayEn(sitio, r.articulo) - pedidoHasta(i, sitio, r.articulo)
              const pasado = Boolean(r.articulo && sitio && Number(r.cantidad) > disponible)
              const sitioElegido = sitios.find((e) => String(e.almacen_id) === sitio)

              return (
                <div key={r.clave} className="border-hairline rounded-card border border-dashed p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-ink/40 text-2xs font-mono tracking-[0.16em] uppercase">
                      Renglón {i + 1}
                    </span>
                    {renglones.length > 1 ? (
                      <button
                        type="button"
                        className="text-ink/40 hover:text-danger text-xs underline underline-offset-2"
                        onClick={() => setRenglones((v) => v.filter((x) => x.clave !== r.clave))}
                      >
                        Quitar
                      </button>
                    ) : null}
                  </div>

                  <SelectBuscable
                    label="Artículo"
                    vacio="Busque el material"
                    valor={r.articulo}
                    onCambio={(v) => {
                      /*
                        Al cambiar de artículo, el sitio elegido puede dejar de
                        tenerlo. Se conserva si lo tiene, y si solo hay un sitio
                        con existencia se pone solo — es la única respuesta
                        posible. Con varios se limpia: elegir por él uno de tres
                        sería decidir de qué almacén sale el costo.
                      */
                      const conEse = (todas.data ?? []).filter(
                        (e) => String(e.articulo_id) === v && Number(e.disponibles) > 0,
                      )
                      const sigueValiendo = conEse.some((e) => String(e.almacen_id) === sitio)
                      setRenglones((lista) =>
                        lista.map((x) =>
                          x.clave === r.clave
                            ? {
                                ...x,
                                articulo: v,
                                // La unidad cambia con el artículo, así que la
                                // cantidad vieja y sus bultos dejan de
                                // significar nada.
                                cantidad: '',
                                presentaciones: null,
                                presentacion: null,
                                sueltas: '',
                                propietario: undefined,
                                almacen: sigueValiendo
                                  ? x.almacen
                                  : conEse.length === 1
                                    ? String(conEse[0].almacen_id)
                                    : '',
                              }
                            : x,
                        ),
                      )
                    }}
                    opciones={articulosConExistencia}
                  />

                  <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                    {/* Al pedir, arranca en el almacén de arriba y se cambia
                        solo si este material sale de otro. */}
                    <SelectBuscable
                      label="Almacén"
                      vacio={r.articulo ? 'Seleccione el sitio' : 'Seleccione antes el material'}
                      valor={sitio}
                      onCambio={(v) =>
                        setRenglones((lista) =>
                          lista.map((x) =>
                            x.clave === r.clave ? { ...x, almacen: v, propietario: undefined } : x,
                          ),
                        )
                      }
                      // Solo los sitios que tienen ese material, con lo que hay
                      // en cada uno: es la información que decide.
                      opciones={sitios.map((e) => ({
                        valor: String(e.almacen_id),
                        codigo: e.almacen_codigo,
                        nombre: e.almacen,
                        detalle: `hay ${cantidad(e.disponibles)} ${e.unidad}`,
                      }))}
                    />

                    {/*
                      LA SALIDA TAMBIÉN SE CUENTA EN BULTOS. Quien mete «3
                      tambores» en la entrada y ve «= 624 L» aprende que el
                      sistema entiende tambores, y al sacar teclea «1» pensando
                      en un tambor. Lo levantó Christopher el 7/09/2026.
                    */}
                    <CantidadDeArticulo
                      key={`cantidad-${r.articulo}`}
                      valor={r.cantidad}
                      onCambiar={(v, cap) =>
                        setRenglones((lista) =>
                          lista.map((x) =>
                            x.clave === r.clave
                              ? {
                                  ...x,
                                  cantidad: v,
                                  presentaciones: cap.presentaciones,
                                  presentacion: cap.unidad,
                                  sueltas: String(cap.sueltas ?? ''),
                                }
                              : x,
                          ),
                        )
                      }
                      articulo={artSale}
                      hintSinArticulo="Seleccione antes de dónde sale"
                      hint={
                        sitio
                          ? pedidoHasta(i, sitio, r.articulo) > 0
                            ? `Quedan ${cantidad(disponible)} ${unidad} tras los renglones de arriba`
                            : `Hay ${cantidad(disponible)} ${unidad}`
                          : 'Seleccione antes de dónde sale'
                      }
                    />
                  </div>

                  {/*
                    DE QUIÉN SALE. Solo aparece cuando en ese sitio ese artículo
                    es de varios dueños: decide a nombre de quién se descuenta.
                    Sacar material de la gobernación cargándolo a la cuenta de
                    la cantera sería regalarle una pérdida al que no la tuvo.
                  */}
                  {sitioElegido?.duenos ? (
                    <div className="mt-3">
                      <DeQuienSale
                        duenos={sitioElegido.duenos}
                        valor={r.propietario ?? ''}
                        onCambio={(v) =>
                          setRenglones((lista) =>
                            lista.map((x) => (x.clave === r.clave ? { ...x, propietario: v } : x)),
                          )
                        }
                        label="Dueño"
                      />
                    </div>
                  ) : null}

                  {pasado ? (
                    <p className="text-danger mt-2 text-xs">
                      {pedidoHasta(i, sitio, r.articulo) > 0
                        ? `Ya lo pidió más arriba: ahí solo quedan ${cantidad(disponible)} ${unidad}.`
                        : `Ahí solo quedan ${cantidad(disponible)} ${unidad}.`}
                    </p>
                  ) : null}
                </div>
              )
            })}
          </div>

          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            icon={<Plus />}
            onClick={() =>
              setRenglones((v) => [...v, renglonVacio()])
            }
          >
            Añadir otro material
          </Button>

          {modo === 'pedir' ? (
            <>
              <ParaQuienSale
                modo="pedir"
                pregunta="¿Quién lo va a recibir?"
                ambito={ambito}
                onAmbito={setAmbito}
                empleados={empleados}
                empleado={empleado}
                onEmpleado={setEmpleado}
                externo={externo}
                onExterno={setExterno}
                responsable={responsable}
                onResponsable={setResponsable}
              />

              <Textarea
                label="Motivo"
                className="mt-4"
                rows={3}
                placeholder="Mascarillas para el turno de cribado"
                maxLength={500}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                hint="Es lo que lee quien la aprueba, y queda en la nota cuando se entregue."
                error={
                  ventaEnElMotivo
                    ? `Dice «${ventaEnElMotivo}»: una venta no se solicita aquí, se registra en Facturación › Notas de despacho. Si no es una venta, dígalo sin esa palabra; quien la aprueba lee el texto entero.`
                    : undefined
                }
              />

              {miFirma?.usar ? (
                <label className="border-hairline mt-4 flex cursor-pointer items-start gap-2.5 rounded-[6px] border p-3 text-sm">
                  <input
                    type="checkbox"
                    className="accent-royal-600 mt-0.5 size-4 shrink-0"
                    checked={conMiFirma}
                    onChange={(e) => setConMiFirma(e.target.checked)}
                  />
                  <span className="text-ink/80">
                    Poner mi firma digital en «Solicitado por»
                    <span className="text-ink/50 mt-0.5 block text-xs">
                      Sin marcar, la raya de la orden sale en blanco con su nombre debajo.
                    </span>
                  </span>
                </label>
              ) : null}

              {/*
                Va junto al otro interruptor de firma y no en otra pestaña: los
                dos deciden lo mismo —qué rayas lleva el papel— y separarlos
                obligaría a buscar en dos sitios para armar una sola hoja.
              */}
              <label className="border-hairline mt-4 flex cursor-pointer items-start gap-2.5 rounded-[6px] border p-3 text-sm">
                <input
                  type="checkbox"
                  className="accent-tierra-600 mt-0.5 size-4 shrink-0"
                  checked={llevaRecibido}
                  onChange={(e) => setLlevaRecibido(e.target.checked)}
                />
                <span className="text-ink/80">
                  Se lo lleva un vehículo y alguien lo recibe
                  <span className="text-ink/50 mt-0.5 block text-xs">
                    El papel sale con «Recibió conforme» y su nombre debajo de la raya. Sin marcar,
                    la raya queda en blanco.
                  </span>
                </span>
              </label>

              {llevaRecibido ? (
                <div className="border-hairline bg-canvas mt-3 grid gap-3 rounded-[6px] border border-dashed p-3 sm:grid-cols-2">
                  {/*
                    De la lista o escrito, como en la nota de despacho. Un almacén
                    despacha lo mismo a un volteo de la flota que al carro de
                    quien vino a buscarlo, y obligar a cargar ese carro para
                    sacar dos sacos es parar el trabajo por una ficha que nadie
                    va a volver a mirar.
                  */}
                  <SelectBuscable
                    label="Vehículo"
                    vacio="No está en la lista"
                    valor={vehiculoId}
                    onCambio={(v) => {
                      setVehiculoId(v)
                      if (v) setVehiculoEscrito('')
                    }}
                    opciones={(vehiculos ?? []).map((v) => ({
                      valor: String(v.id),
                      etiqueta: v.descripcion ? `${v.placa} · ${v.descripcion}` : v.placa,
                    }))}
                  />
                  <Input
                    label="…o escríbalo"
                    placeholder="Placa, o cómo se reconoce"
                    hint={vehiculoId ? 'Ya eligió uno de la lista.' : undefined}
                    disabled={Boolean(vehiculoId)}
                    maxLength={60}
                    value={vehiculoEscrito}
                    onChange={(e) => setVehiculoEscrito(e.target.value)}
                  />
                  <Input
                    label="Recibido por"
                    placeholder="Nombre y apellido"
                    solo="letras"
                    maxLength={60}
                    value={recibeNombre}
                    onChange={(e) => setRecibeNombre(e.target.value)}
                  />
                  <Input
                    label="Cédula"
                    placeholder="V-12345678"
                    hint="Va debajo del nombre, en el papel que firma."
                    value={recibeCedula}
                    onChange={(e) => setRecibeCedula(soloDocumento(e.target.value, CIFRAS_DOCUMENTO.cedula))}
                  />
                </div>
              ) : null}

              <div className="mt-4">
                <ElegirArchivosDeCarga archivos={archivos} onCambiar={setArchivos} />
              </div>
            </>
          ) : (
            <>
              <div className="mt-4">
                <Select
                  /* Decía «¿De qué clase?». Christopher: «falta aclarar un poco,
                     ¿clase de salida? ¿de qué clase... salida?». Era un rótulo
                     escrito por quien ya sabía la respuesta. */
                  label="Motivo"
                  value={clase}
                  onChange={(e) => setClase(e.target.value)}
                  hint={claseElegida?.pista ?? undefined}
                  opciones={(clases.data ?? []).map((c) => ({ valor: c.codigo, etiqueta: c.nombre }))}
                />

                {/* ESCRITURA y no TOTAL: con TOTAL el botón solo lo veían las cuatro
                    cuentas de administrador, y la lista se hizo editable justamente
                    para que no nos llamaran por ella. Va pegado a la razón, que es
                    lo que edita: debajo de «quién lo recibe» parecía de esa lista. */}
                {alcanza('SALIDAS', 'ESCRITURA') ? (
                  <button
                    type="button"
                    className="text-ink/45 hover:text-ink/75 mt-2 text-xs underline underline-offset-2"
                    onClick={() => setOrdenandoClases(true)}
                  >
                    ¿Falta una razón? Editar la lista
                  </button>
                ) : null}
              </div>

              <ParaQuienSale
                modo="registrar"
                pregunta="¿Quién lo recibe?"
                ambito={ambito}
                onAmbito={setAmbito}
                grupos={grupos.data}
                grupo={grupo}
                onGrupo={setGrupo}
                externo={externo}
                onExterno={setExterno}
                responsable={responsable}
                onResponsable={setResponsable}
              />

              <Textarea
                label={
                  /* «Para qué sale» no encaja con una merma: nada se derrama para
                     algo. Cada razón pregunta lo que de verdad se responde. */
                  claseElegida?.tipo === 'SALIDA_CONSUMO' && !claseElegida?.exige_detalle
                    ? 'Para qué sale'
                    : 'Qué pasó'
                }
                className="mt-4"
                rows={3}
                maxLength={500}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                hint="Queda en el libro y no se puede editar después."
              />
            </>
          )}

          {salidas.error ? <ErrorDeCarga error={salidas.error} className="mt-3" /> : null}
          {pedido.error ? <ErrorDeCarga error={pedido.error} className="mt-3" /> : null}
        </Modal>
      ) : null}

      {ordenandoClases ? (
        <Modal
          abierto
          onCerrar={() => setOrdenandoClases(false)}
          titulo="Motivos de salida"
          descripcion="La lista que aparece al sacar material. Si cada razón es consumo o merma no se cambia desde aquí."
          ancho="sm"
          acciones={<Button onClick={() => setOrdenandoClases(false)}>Listo</Button>}
        >
          <ListaEditable
            elementos={(todasLasClases.data ?? []).map((c) => ({
              codigo: c.codigo,
              nombre: c.nombre,
              pista: c.pista,
              activo: c.activa,
            }))}
            onGuardar={(e) =>
              guardarClase.mutateAsync({ codigo: e.codigo, nombre: e.nombre, activa: e.activo })
            }
            onBorrar={(codigo) => borrarClase.mutateAsync(codigo)}
            onAnadir={(nombre) => guardarClase.mutateAsync({ nombre })}
            error={guardarClase.error ?? borrarClase.error}
            guardando={guardarClase.isPending || borrarClase.isPending}
            etiquetaAnadir="Añadir una razón"
            placeholderNuevo="Se prestó a otra obra"
            nota="Una razón ya usada no se borra: se apaga."
          />
        </Modal>
      ) : null}
    </>
  )
}
