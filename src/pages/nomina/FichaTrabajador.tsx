import { useEffect, useState } from 'react'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { Link, useParams } from 'react-router'
import {
  ArrowLeft,
  ClipboardList,
  FileText,
  Pencil,
  ScrollText,
  TriangleAlert,
  UserCheck,
  UserX,
} from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { MOTIVOS_EGRESO } from '@/lib/api/prestaciones'
import { Textarea } from '@/components/ui/Textarea'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { Interruptor } from '@/components/ui/Interruptor'
import { EncuadreFoto } from '@/components/EncuadreFoto'
import { useEntregadoATrabajador } from '@/lib/api/asignaciones'
import { Visor } from '@/components/Visor'
import {
  BASES_SALARIO,
  ESTADOS_CIVILES,
  FRECUENCIAS,
  GENEROS,
  JORNADAS,
  useEmpleado,
  useFirmaRrhh,
  useFoto,
  useGuardarEncuadre,
  useMarcarEventual,
  useReincorporarEmpleado,
  useEmpleados,
  useIncidencias,
  useRegistrarIncidencia,
  TIPOS_INCIDENCIA,
  MOMENTOS_INCIDENCIA,
  useQuitarFoto,
  useSubirFoto,
  useVincularCuenta,
  useCuentasSinFicha,
  fichaDelInforme,
  useACargoDe,
  GRADOS_INSTRUCCION,
  TIPOS_CUENTA,
  rolesDeCuentaEmpleado,
} from '@/lib/api/nomina'
import type { Empleado } from '@/lib/api/nomina'
import { TarjetaFirma } from '@/components/TarjetaFirma'
import { useMisAcciones, useMisPermisos, useRoles } from '@/lib/api/usuarios'
import { resolverPermisosNomina } from '@/lib/permisosNomina'
import { PapelesDelTrabajador } from './PapelesDelTrabajador'
import { DatosBancariosPersona } from './DatosBancariosPersona'
import { CargaFamiliarYSalud } from './CargaFamiliarYSalud'
import { PrestamosDelTrabajador } from './PrestamosDelTrabajador'
import { useMisAcciones, useMisPermisos, useRoles } from '@/lib/api/usuarios'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { useSesion } from '@/lib/sesion'
import { armarCarnet, armarCarnetPdf } from '@/lib/ficha/carnet'
import { TarjetaCarnet } from './TarjetaCarnet'
import { fotoParaVerificar, urlDeVerificacion, useCarnetVigente } from '@/lib/api/carnets'
import { armarFicha, type Seccion } from '@/lib/ficha/fichaPdf'
import { armarConstancia } from '@/lib/ficha/constanciaPdf'
import { armarInformeDePersonal } from '@/lib/ficha/informePersonalPdf'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { ENCUADRE_CENTRADO, type Encuadre } from '@/lib/ficha/encuadre'
import { dinero, fecha } from '@/lib/formato'
import { useMetodosPago, nombreDe } from '@/lib/api/metodosPago'
import type { MetodoPago } from '@/lib/api/metodosPago'
import { combinarEmpleadoConExtras, useConfigBancoTesoro } from '@/lib/api/bancoTesoro'
import { nombreAgenciaBt } from '@/lib/bancoTesoro/catalogos'

/** Años y meses de servicio: es lo que decide bono vacacional y prestaciones. */
function antiguedad(desde: string | null | undefined, hasta: string | null): string {
  if (!desde) return '—'
  const inicio = new Date(`${desde}T12:00:00`)
  const fin = hasta ? new Date(`${hasta}T12:00:00`) : new Date()
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return '—'

  const meses = Math.max(
    0,
    (fin.getFullYear() - inicio.getFullYear()) * 12 + (fin.getMonth() - inicio.getMonth()),
  )
  const anios = Math.floor(meses / 12)
  const resto = meses % 12

  if (anios === 0) return `${resto} ${resto === 1 ? 'mes' : 'meses'}`
  if (resto === 0) return `${anios} ${anios === 1 ? 'año' : 'años'}`
  return `${anios} años y ${resto} ${resto === 1 ? 'mes' : 'meses'}`
}

function edad(nacimiento: string | null): string {
  if (!nacimiento) return '—'
  const n = new Date(`${nacimiento}T12:00:00`)
  if (Number.isNaN(n.getTime())) return '—'
  const hoy = new Date()
  let a = hoy.getFullYear() - n.getFullYear()
  const m = hoy.getMonth() - n.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < n.getDate())) a -= 1
  return `${a} años`
}

/** Lo que sabe sacar el botón de exportar. Cada uno acaba en el visor. */
type Exportable = 'pdf' | 'frente' | 'reverso' | 'carnet-pdf'

const etiqueta = (lista: Array<{ valor: string; etiqueta: string }>, v: string | null) =>
  lista.find((o) => o.valor === v)?.etiqueta ?? '—'

/** Como la de arriba, pero calla si no hay valor: para lo que se une con puntos. */
const etiquetaSiHay = (lista: Array<{ valor: string; etiqueta: string }>, v: string | null) =>
  v ? (lista.find((o) => o.valor === v)?.etiqueta ?? null) : null

/** Las secciones de la ficha. Las mismas en pantalla y en el PDF: si se
 *  escribieran dos veces, tarde o temprano dirían cosas distintas. */
/*
  Recibe el catalogo en vez de pedirlo.

  No es un componente: es una funcion que arma la ficha, y las funciones
  normales no pueden usar hooks. Pasarlo por parametro tambien la deja
  probable sin montar nada.
*/
function seccionesDe(e: Empleado, metodos: MetodoPago[] | undefined): Seccion[] {
  const secciones: Seccion[] = [
    {
      titulo: 'Identificación',
      campos: [
        { clave: 'Cédula', valor: e.cedula },
        { clave: 'RIF', valor: e.rif ?? '—' },
        { clave: 'Fecha de nacimiento', valor: e.fecha_nacimiento ? fecha(e.fecha_nacimiento) : '—' },
        { clave: 'Edad', valor: edad(e.fecha_nacimiento) },
        { clave: 'Grupo sanguíneo', valor: e.grupo_sanguineo ?? '—' },
        { clave: 'Género', valor: etiqueta(GENEROS, e.genero) },
        { clave: 'Nacionalidad', valor: e.nacionalidad ?? '—' },
        { clave: 'Estado civil', valor: etiqueta(ESTADOS_CIVILES, e.estado_civil) },
      ],
    },
    {
      titulo: 'Contacto',
      campos: [
        { clave: 'Teléfono', valor: e.telefono ?? '—' },
        ...(e.telefono_local ? [{ clave: 'Teléfono local', valor: e.telefono_local }] : []),
        ...(e.correo ? [{ clave: 'Correo electrónico', valor: e.correo }] : []),
        // A ancho completo: un nombre con parentesco y un número no caben al
        // lado de su etiqueta en media columna, y recortarlo con puntos
        // suspensivos deja justo el dato que hace falta en una emergencia.
        {
          clave: 'Contacto de emergencia',
          valor: [e.contacto_emergencia, e.telefono_emergencia].filter(Boolean).join(' · ') || '—',
          ancho: true,
        },
        { clave: 'Dirección', valor: e.direccion ?? '—', ancho: true },
      ],
    },
    {
      titulo: 'Datos laborales',
      campos: [
        { clave: 'Cargo', valor: e.cargo },
        { clave: 'Departamento', valor: e.departamento ?? '—' },
        { clave: 'Fecha de ingreso', valor: fecha(e.fecha_ingreso) },
        { clave: 'Antigüedad', valor: antiguedad(e.fecha_ingreso, e.fecha_egreso) },
        { clave: 'Jornada', valor: etiqueta(JORNADAS, e.tipo_jornada) },
        {
          clave: 'Utilidades',
          valor: e.dias_utilidades ? `${Number(e.dias_utilidades)} días al año` : '30 días (mínimo legal)',
        },
      ],
    },
    {
      titulo: 'Remuneración',
      campos: [
        {
          clave: 'Salario',
          valor: `${dinero(e.moneda_salario, e.salario_base)} ${etiqueta(BASES_SALARIO, e.base_estipulacion).toLowerCase()}`,
        },
        { clave: 'Frecuencia', valor: etiqueta(FRECUENCIAS, e.frecuencia) },
      ],
    },
    {
      titulo: 'Datos bancarios',
      campos: [
        { clave: 'Forma de pago', valor: nombreDe(metodos, e.forma_pago) },
        ...(e.forma_pago === 'TRANSFERENCIA' || e.forma_pago === 'PAGO_MOVIL'
          ? [{ clave: 'Banco', valor: e.banco ?? 'Sin indicar' }]
          : []),
        ...(e.forma_pago === 'TRANSFERENCIA'
          ? [
              { clave: 'Número de cuenta', valor: e.numero_cuenta ?? 'Sin indicar' },
              { clave: 'Tipo de cuenta', valor: etiquetaSiHay(TIPOS_CUENTA, e.tipo_cuenta) ?? 'Sin indicar' },
            ]
          : []),
        ...(e.forma_pago === 'PAGO_MOVIL'
          ? [{ clave: 'Teléfono del pago móvil', valor: e.telefono_pago ?? 'Sin indicar' }]
          : []),
      ],
    },
  ]

  if (e.fecha_egreso) {
    secciones.push({
      titulo: 'Egreso',
      campos: [
        { clave: 'Último día trabajado', valor: fecha(e.fecha_egreso) },
        { clave: 'Motivo', valor: e.motivo_egreso ?? '—', ancho: true },
      ],
    })
  }

  /*
    CON QUÉ LLEGA — y solo si consta algo.

    Se añade con un if, como las de egreso y observaciones, en vez de ir fija
    entre las de arriba. De las fichas que ya existen ninguna tiene esto: una
    sección fija enseñaría cinco renglones con una raya cada uno, y cinco rayas
    seguidas no se leen como «no se sabe» sino como que la pantalla está rota.

    Va antes de las observaciones para que la nota siga siendo lo último.
  */
  const traeDeAntes = [
    e.grado_instruccion,
    e.experiencia_empresa,
    e.experiencia_cargo,
    e.experiencia_tiempo,
    e.experiencia_motivo_retiro,
  ].some(Boolean)

  if (traeDeAntes) {
    secciones.push({
      titulo: 'Formación y experiencia',
      campos: [
        { clave: 'Grado de instrucción', valor: etiqueta(GRADOS_INSTRUCCION, e.grado_instruccion) },
        { clave: 'Última empresa', valor: e.experiencia_empresa ?? '—' },
        { clave: 'Cargo desempeñado', valor: e.experiencia_cargo ?? '—' },
        { clave: 'Tiempo en el cargo', valor: e.experiencia_tiempo ?? '—' },
        { clave: 'Motivo de retiro', valor: e.experiencia_motivo_retiro ?? '—', ancho: true },
      ],
    })
  }

  const traeDatosAperturaBt = [
    e.bt_agencia,
    e.bt_tipo_cuenta,
    e.bt_profesion,
    e.bt_tipo_cargo,
    e.zona_postal,
    e.calle_avenida,
  ].some(Boolean)

  if (traeDatosAperturaBt) {
    secciones.push({
      titulo: 'Apertura bancaria (Banco del Tesoro)',
      campos: [
        ...(e.bt_agencia
          ? [{ clave: 'Agencia asignada', valor: `${e.bt_agencia} · ${nombreAgenciaBt(e.bt_agencia)}` }]
          : []),
        ...(e.bt_tipo_cuenta ? [{ clave: 'Tipo cuenta nómina', valor: e.bt_tipo_cuenta }] : []),
        ...(e.bt_tipo_cargo ? [{ clave: 'Código cargo banco', valor: e.bt_tipo_cargo }] : []),
        ...(e.bt_profesion ? [{ clave: 'Código profesión', valor: e.bt_profesion }] : []),
        ...(e.zona_postal ? [{ clave: 'Zona postal', valor: e.zona_postal }] : []),
        ...(e.calle_avenida
          ? [
              {
                clave: 'Domicilio desglosado',
                valor: [e.calle_avenida, e.casa_edificio, e.piso_nivel, e.apto_local, e.referencia_domicilio]
                  .filter(Boolean)
                  .join(' · '),
                ancho: true,
              },
            ]
          : []),
      ],
    })
  }

  if (e.nota) {
    secciones.push({ titulo: 'Observaciones', campos: [{ clave: '', valor: e.nota, ancho: true }] })
  }

  return secciones
}

export function FichaTrabajador() {
  const { data: metodos } = useMetodosPago()
  const configBt = useConfigBancoTesoro()
  const { id } = useParams()
  const { data: eBase, isPending, error } = useEmpleado(id ? Number(id) : undefined)
  const e = eBase ? combinarEmpleadoConExtras(eBase, configBt.extrasPorEmpleado) : eBase
  const { puede: puedeModulo } = useMisPermisos()
  const { puede: alcanza } = useMisAcciones()
  const puedeVincular = alcanza('NOMINA.VINCULAR_CUENTA')

  const [atandoCuenta, setAtandoCuenta] = useState(false)
  const [cuentaElegida, setCuentaElegida] = useState('')
  const vincular = useVincularCuenta()
  const cuentasLibres = useCuentasSinFicha(atandoCuenta ? e?.id : undefined)
  const rolesDelSistema = useRoles()
  const etiquetaDeRol = (codigo: string) =>
    rolesDelSistema.data?.find((r) => r.codigo === codigo)?.nombre ?? codigo
  const { nombre } = useSesion()

  const foto = useFoto(e?.foto_path)
  const subir = useSubirFoto()
  const guardarEncuadre = useGuardarEncuadre()
  const quitar = useQuitarFoto()
  const marcarEventual = useMarcarEventual()

  const [encuadre, setEncuadre] = useState<Encuadre>(ENCUADRE_CENTRADO)
  const [exportando, setExportando] = useState<Exportable | null>(null)
  const [falloExportar, setFalloExportar] = useState<Error | null>(null)

  // Reincorporar: el camino de vuelta de «Desincorporar». Un solo motivo, sin
  // fecha —la antigüedad sigue contando desde el ingreso de siempre—.
  const [reincorporando, setReincorporando] = useState(false)
  const [motivoReincorporo, setMotivoReincorporo] = useState('')
  const reincorporar = useReincorporarEmpleado()

  // La constancia
  const empresa = useEmpresa()
  const { firma } = useFirmaRrhh()
  const [pidiendo, setPidiendo] = useState(false)
  const [conSueldo, setConSueldo] = useState(true)
  /*
    QUE PAPEL SE PIDE.

    «Constancia de trabajo» acredita que alguien trabaja —o trabajo— aqui.
    «Constancia de cese» acredita que la relacion laboral termino, y es la que
    pidio la lider. No son el mismo papel con otro titulo: se piden para cosas
    distintas, y de un desincorporado se pueden querer las dos —la de trabajo
    para un empleo nuevo, la de cese para un tramite—.

    Solo se elige cuando hay algo que elegir: a quien sigue activo no se le
    puede certificar un cese, asi que ahi no se pregunta nada.
  */
  const [tipoConstancia, setTipoConstancia] = useState<'TRABAJO' | 'CESE'>('TRABAJO')
  const [conMotivo, setConMotivo] = useState(false)
  const [armando, setArmando] = useState(false)

  // La dotación

  // Lo suyo: lo que tiene prestado y lo que se dio por perdido o dañado. Sin
  // filtrar por estado, porque una incidencia importa tanto como un préstamo
  // abierto — sobre todo al liquidar.
  /*
    EL CARNET EMITIDO, PARA QUE EL DIBUJO SEPA QUÉ QR PONER.

    Si no hay ninguno, el reverso sale como salía antes: sin QR. A quien no se
    le ha emitido carnet no se le puede imprimir un código que no existe, y un
    QR que lleva a «este carnet no existe» es peor que no tener QR.

    VA AQUÍ ARRIBA Y NO JUNTO A `exportar`, que es donde se usa. Lo puse ahí
    primero y era un hook DESPUÉS de los `return` tempranos de más abajo: en
    cuanto la ficha termina de cargar cambia el número de hooks entre un render
    y el siguiente, y React tumba la pantalla entera. No lo ve el compilador.
  */
  const { data: carnetVigente } = useCarnetVigente(e?.id)

  /* De qué responde esta persona: los almacenes que lleva y las máquinas que
     tiene asignadas. `undefined` mientras carga, para poder distinguir «todavía
     no se sabe» de «no lleva nada» — que en una ficha no es lo mismo. */
  const cargos = useACargoDe()
  const aCargo = cargos.isPending
    ? undefined
    : ((cargos.data ?? []).find((x) => x.empleado_id === e?.id) ?? null)

  const entregado = useEntregadoATrabajador(e?.id)
  const incidencias = useIncidencias(e?.id)
  const [anotando, setAnotando] = useState(false)
  const registrarIncidencia = useRegistrarIncidencia()
  const { data: companeros } = useEmpleados(true)

  const incidenciaVacia = {
    fecha: hoyEnCaracas(),
    tipo: 'AUSENCIA_JUSTIFICADA',
    lugar: '',
    momento: 'TODO_EL_DIA',
    dias_reposo: '',
    motivo: '',
    participantes: [] as number[],
  }
  const [inc, setInc] = useState(incidenciaVacia)

  /*
    Lo que se le entrega a una persona lo dice el catálogo, no la categoría.

    Antes era una lista de tres categorías —EPP, HERRAMIENTA, INSUMO— y eso
    dejaba fuera cosas que sí se entregan y metía cosas que no. Ahora entra lo
    que tenga un modo de entrega: `modo_entrega` distinto de `NO`. Media
    tonelada de granzón sigue sin aparecer, pero porque el catálogo lo dice, no
    porque alguien acertara la lista.
  */


  /*
    Los tres papeles salen por la misma puerta.

    La ficha, el carnet y la constancia se arman distinto y se guardan distinto
    —dos PDF y una imagen—, pero lo que se hace con ellos es lo mismo: mirarlos
    y decidir. Un solo estado con su título evita tres visores casi iguales que
    con el tiempo dejarían de parecerse.
  */
  const [vista, setVista] = useState<
    { archivo: ArchivoArmado; titulo: string; descripcion: string } | null
  >(null)

  /*
    El encuadre en pantalla arranca del guardado, pero solo se rehace cuando el
    guardado de verdad cambia.

    Cualquier acción de nómina invalida estas consultas y esta pantalla vuelve a
    pedir el empleado. Si el encuadre se reiniciara con cada respuesta, a quien
    esté centrando una cara se le movería sola a mitad del arrastre. Comparar
    los valores —y no la identidad del objeto— es lo que lo evita.
  */
  const clave = e ? `${e.id}|${e.foto_path ?? ''}|${e.foto_zoom}|${e.foto_x}|${e.foto_y}` : ''

  useEffect(() => {
    if (!e || !clave) return
    const z = Number(e.foto_zoom)
    const x = Number(e.foto_x)
    const y = Number(e.foto_y)
    setEncuadre({
      zoom: Number.isFinite(z) && z >= 1 ? z : 1,
      x: Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0.5,
      y: Number.isFinite(y) ? Math.min(1, Math.max(0, y)) : 0.5,
    })
    // Solo se sincroniza cuando cambia la combinación guardada en base.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])

  const {
    puedeGestionarNomina,
    puedeEditarEmpleado,
    puedePonerFotoEmpleado,
    puedeGuardarFirmaEmpleado,
  } = resolverPermisosNomina({ puedeModulo, puedeAccion: alcanza })
  const puedeEntregar = puedeModulo('ASIGNACIONES', 'ESCRITURA') || puedeGestionarNomina

  if (isPending) return <Cargando />
  if (error) return <ErrorDeCarga error={error} />
  // Una ficha que no existe se dice, no se deja en blanco: quien llega por un
  // enlace viejo tiene que saber si se equivocó de número o si el sistema falló.
  if (!e)
    return (
      <Card>
        <Vacio
          icono={<UserX />}
          titulo="Ficha no encontrada"
          descripcion="El trabajador no existe o el enlace es incorrecto."
          accion={
            <Link to="/app/nomina/personal">
              <Button variant="outline">Ver el personal</Button>
            </Link>
          }
        />
      </Card>
    )

  const secciones = seccionesDe(e, metodos)

  /** La foto ya cargada como elemento, que es lo que saben pintar el lienzo y el PDF. */
  async function imagenLista(): Promise<HTMLImageElement | null> {
    if (!foto) return null
    const img = new Image()
    img.src = foto
    await img.decode()
    return img
  }

  /*
    La foto que se guarda con la emisión.

    Se saca en el momento de emitir y no antes: cargarla cuesta, y la mayoría de
    las veces que se abre una ficha no se emite ningún carnet.
  */
  const fotoParaEmitir = async (): Promise<string | null> => {
    const img = await imagenLista()
    return img ? fotoParaVerificar(img, encuadre) : null
  }

  /*
    `codigoRecien` llega solo justo despues de emitir.

    Sin el, emitir y pedir el PDF seguido daria un carnet SIN QR: la consulta
    del carnet vigente se invalida al emitir, pero refrescar es asincrono y esta
    funcion ya corrio con el valor viejo.
  */
  async function exportar(tipo: Exportable, codigoRecien?: string) {
    if (!e) return
    setExportando(tipo)
    setFalloExportar(null)

    try {
      // El reverso es solo la marca: no lleva foto y no hace falta esperarla.
      const img = tipo === 'reverso' ? null : await imagenLista()

      const datosCarnet = {
        ficha: e.ficha,
        nombres: e.nombres,
        apellidos: e.apellidos,
        cedula: e.cedula,
        cargo: e.cargo,
        departamento: e.departamento,
        fecha_ingreso: e.fecha_ingreso,
        grupo_sanguineo: e.grupo_sanguineo,
        foto: img,
        encuadre,
        verificacion: (() => {
          const codigo = codigoRecien ?? carnetVigente?.codigo
          return codigo ? { codigo, url: urlDeVerificacion(codigo) } : null
        })(),
      }

      if (tipo === 'carnet-pdf') {
        setVista({
          archivo: await armarCarnetPdf(datosCarnet),
          titulo: `Carnet de ${e.nombres} ${e.apellidos} — para la imprenta`,
          descripcion:
            'Dos páginas de 54 × 86 mm: el frente y el reverso. La medida va dentro del archivo, así que la imprenta no tiene que ajustar nada.',
        })
      } else if (tipo === 'frente' || tipo === 'reverso') {
        setVista({
          archivo: await armarCarnet(datosCarnet, tipo),
          titulo:
            tipo === 'frente'
              ? `Carnet de ${e.nombres} ${e.apellidos} — frente`
              : 'Carnet — reverso',
          descripcion:
            tipo === 'frente'
              ? '54 × 86 mm a 300 dpi.'
              : 'La marca, la razón social y el RIF. Es igual para todos: se imprime una vez y sirve para todos los carnets.',
        })
      } else {
        setVista({
          archivo: await armarFicha({
            ficha: e.ficha,
            nombreCompleto: `${e.nombres} ${e.apellidos}`,
            cargo: e.cargo,
            departamento: e.departamento,
            estado: e.activo
              ? `Activo desde el ${fecha(e.fecha_ingreso)}`
              : `Desincorporado el ${fecha(e.fecha_egreso)}`,
            activo: e.activo,
            secciones,
            foto: img,
            encuadre,
            emitidaPor: nombre,
            empresa: empresaDelPapel(empresa.data),
          }),
          titulo: `Ficha ${e.ficha} — ${e.nombres} ${e.apellidos}`,
          descripcion: 'Todos los datos del trabajador en una hoja A4.',
        })
      }
    } catch (err) {
      setFalloExportar(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setExportando(null)
    }
  }

  async function emitirConstancia() {
    if (!e) return
    setArmando(true)
    setFalloExportar(null)

    try {
      const pdf = await armarConstancia({
        tipo: tipoConstancia,
        /*
          El motivo solo si se pidio a proposito. Va apagado por omision porque
          este papel se lo lleva la persona: «despido justificado» escrito en
          algo que va a ensenar en su proxima entrevista le hace un dano que la
          empresa no necesita hacerle, y la fecha de salida ya acredita el cese.
        */
        motivoEgreso:
          tipoConstancia === 'CESE' && conMotivo
            ? (MOTIVOS_EGRESO.find((m) => m.valor === e.motivo_egreso)?.etiqueta ??
              e.motivo_egreso)
            : null,
        nombreCompleto: `${e.nombres} ${e.apellidos}`,
        cedula: e.cedula,
        ficha: e.ficha,
        cargo: e.cargo,
        departamento: e.departamento,
        fechaIngreso: e.fecha_ingreso,
        fechaEgreso: e.fecha_egreso,
        activo: e.activo,
        genero: e.genero,
        // `base_estipulacion` y no `frecuencia`: aquí se estipula mensual y se
        // paga quincenal. Poner la frecuencia diría «salario quincenal de 310»
        // cuando la quincena son 155.
        sueldo: conSueldo
          ? { monto: e.salario_base, moneda: e.moneda_salario, base: e.base_estipulacion }
          : null,
        // Dónde se expide sale de los datos de la empresa, no de una constante
        // escrita aquí: si la empresa se muda, la carta lo dice sola.
        ciudad: empresa.data?.ciudad || empresa.data?.estado || 'Ciudad Bolívar',
        empresa: empresaDelPapel(empresa.data),
        firma,
        emitidaPor: nombre,
      })
      setVista({
        archivo: pdf,
        titulo:
          tipoConstancia === 'CESE'
            ? 'Constancia de cese de actividades laborales'
            : 'Constancia de trabajo',
        descripcion: 'La firma va a mano.',
      })
      setPidiendo(false)
    } catch (err) {
      setFalloExportar(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setArmando(false)
    }
  }

  /*
    El informe de esta persona: la misma hoja del lote, con una fila.

    No lleva `filtro` con el nombre porque el papel ya trae el nombre en la
    fila; repetirlo arriba diría dos veces lo mismo y de paso haría creer que
    hubo una búsqueda.
  */
  async function emitirInforme() {
    if (!e) return
    setArmando(true)
    setFalloExportar(null)

    try {
      const pdf = await armarInformeDePersonal({
        conMontos: false,
        personas: [fichaDelInforme(e)],
        filtro: 'Una sola persona',
        empresa: empresaDelPapel(empresa.data),
        emitidoPor: nombre,
        momento: new Date(),
      })
      setVista({
        archivo: pdf,
        titulo: 'Informe de personal',
        descripcion: `Situación de ${e.nombres} ${e.apellidos}. Sin montos ni datos personales.`,
      })
    } catch (err) {
      setFalloExportar(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setArmando(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 py-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/app/nomina/personal"
            className="text-ink/50 hover:text-ink/80 rounded-control hover:bg-ink/6 -ml-1 grid size-8 place-items-center transition-colors"
            aria-label="Volver a Personal"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-ink/90 truncate text-2xl font-semibold tracking-tight">
              {e.nombres} {e.apellidos}
            </h1>
            <p className="text-ink/55 text-base">
              Ficha {e.ficha} · {e.cargo}
              {e.departamento ? ` · ${e.departamento}` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {/* La misma etiqueta y el mismo color que en la lista: si aquí
              dijera "Egresado" en gris y allá "Desincorporado" en rojo,
              parecerían dos estados distintos de la misma persona. */}
          <Chip tone={e.activo ? 'success' : 'danger'}>
            {e.activo ? 'Activo' : 'Desincorporado'}
          </Chip>
          {/* Al lado del estado y no escondido en la ficha: que alguien sea
              eventual cambia si cobra en el ciclo, así que se ve de entrada. */}
          {e.eventual ? <Chip tone="warning">Eventual</Chip> : null}
          {puedeEditarEmpleado && !e.activo ? (
            <Button
              size="sm"
              variant="outline"
              icon={<UserCheck />}
              onClick={() => {
                setMotivoReincorporo('')
                setReincorporando(true)
              }}
            >
              Reincorporar
            </Button>
          ) : null}
          {puedeEditarEmpleado ? (
            <Link to={`/app/nomina/personal/${e.id}/editar`}>
              <Button size="sm" variant="outline" icon={<Pencil />}>
                Editar datos
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {reincorporando ? (
        <Modal
          abierto
          ancho="sm"
          onCerrar={() => setReincorporando(false)}
          titulo={`Reincorporar a ${e.nombres} ${e.apellidos}`}
          descripcion="Vuelve a entrar en las nóminas siguientes. La antigüedad sigue contando desde su ingreso de siempre."
          acciones={
            <>
              <Button variant="ghost" onClick={() => setReincorporando(false)}>
                Cancelar
              </Button>
              <Button
                disabled={reincorporar.isPending || motivoReincorporo.trim().length < 4}
                onClick={async () => {
                  await reincorporar.mutateAsync({ id: e.id, motivo: motivoReincorporo })
                  setReincorporando(false)
                }}
              >
                {reincorporar.isPending ? 'Guardando…' : 'Reincorporar'}
              </Button>
            </>
          }
        >
          <Textarea
            label="Motivo"
            rows={3}
            placeholder="Vuelve a trabajar, egreso cargado por error…"
            hint="Queda en la auditoría."
            value={motivoReincorporo}
            onChange={(ev) => setMotivoReincorporo(ev.target.value)}
          />
          {reincorporar.error ? <ErrorDeCarga error={reincorporar.error} className="mt-3" /> : null}
        </Modal>
      ) : null}

      <nav aria-label="Secciones de la ficha" className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <a className="underline" href="#datos-bancarios">Datos bancarios</a>
        <a className="underline" href="#carga-familiar">Carga familiar</a>
        <a className="underline" href="#alergias">Alergias y salud</a>
      </nav>

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* ------------------------------- Foto ------------------------------- */}
        <Card>
          <EncuadreFoto
            url={foto}
            encuadre={encuadre}
            editable={puedePonerFotoEmpleado}
            guardando={subir.isPending || quitar.isPending}
            onEncuadre={setEncuadre}
            onArchivo={(archivo) => subir.mutate({ empleado_id: e.id, archivo })}
            onQuitar={() => quitar.mutate({ empleado_id: e.id })}
          />

          {puedePonerFotoEmpleado && foto ? (
            <div className="mt-4 flex justify-center">
              <Button
                size="sm"
                variant="soft"
                disabled={guardarEncuadre.isPending}
                onClick={() =>
                  guardarEncuadre.mutate({
                    empleado_id: e.id,
                    zoom: encuadre.zoom,
                    x: encuadre.x,
                    y: encuadre.y,
                  })
                }
              >
                {guardarEncuadre.isPending ? 'Guardando…' : 'Guardar el encuadre'}
              </Button>
            </div>
          ) : null}

          {subir.error ? <ErrorDeCarga error={subir.error} className="mt-3" /> : null}
          {quitar.error ? <ErrorDeCarga error={quitar.error} className="mt-3" /> : null}
          {guardarEncuadre.error ? (
            <ErrorDeCarga error={guardarEncuadre.error} className="mt-3" />
          ) : null}
        </Card>

        {/* ------------------------------ Datos ------------------------------ */}
        <div className="grid min-w-0 gap-4">
          {secciones.map((s) => (
            <Card key={s.titulo} id={s.titulo === 'Datos bancarios' ? 'datos-bancarios' : undefined} className="scroll-mt-24">
              <h2 className="text-royal-600 dark:text-royal-300 border-royal-600 dark:border-royal-300 mb-3 border-b pb-1.5 text-xs font-bold tracking-wider uppercase">
                {s.titulo}
              </h2>
              <dl className="grid gap-x-8 sm:grid-cols-2">
                {s.campos.map((c) => (
                  <div
                    key={c.clave || c.valor}
                    className={
                      c.ancho
                        ? 'border-hairline flex flex-wrap justify-between gap-x-6 gap-y-1 border-b py-2 last:border-0 sm:col-span-2'
                        : 'border-hairline flex flex-wrap justify-between gap-x-6 gap-y-1 border-b py-2'
                    }
                  >
                    {c.clave ? <dt className="text-ink/45 text-sm">{c.clave}</dt> : null}
                    <dd
                      className={
                        c.clave
                          ? 'text-ink/85 ml-auto text-sm font-medium'
                          : 'text-ink/75 text-sm'
                      }
                    >
                      {c.valor}
                    </dd>
                  </div>
                ))}
              </dl>
              {s.titulo === 'Datos bancarios' && (
                <div className="mt-4">
                  <DatosBancariosPersona key={e.id} personalId={e.id} canWrite={puedeRRHH} />
                </div>
              )}
            </Card>
          ))}

          {/*
            LA FIRMA DEL TRABAJADOR

            Christopher: «tanto usuarios como empleados deben tener la
            posibilidad de registrar su firma digital». Un obrero de la cantera
            no entra al sistema —no tiene usuario ni clave— así que la carga
            quien lleva el personal, con él delante o con el papel que firmó.

            Va aquí, entre sus datos y sus descargas, porque es un dato suyo
            más: sale impresa en el recibo de pago que se le entrega.
          */}
          <TarjetaFirma
            nombre={`${e.nombres} ${e.apellidos}`}
            de={{ tipo: 'empleado', id: e.id, puedeEditar: puedeGuardarFirmaEmpleado }}
          />

          <TarjetaCarnet
            empleadoId={e.id}
            nombre={`${e.nombres} ${e.apellidos}`}
            puedeEmitir={puedeGestionarNomina}
            trabajaAqui={e.fecha_egreso === null}
            fotoParaEmitir={fotoParaEmitir}
            descargar={(cara, codigo) => void exportar(cara, codigo)}
            descargando={exportando}
          />

          <Card>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Button
                  block
                  icon={<FileText />}
                  disabled={exportando !== null}
                  onClick={() => void exportar('pdf')}
                >
                  {exportando === 'pdf' ? 'Armando el PDF…' : 'Ficha completa (PDF)'}
                </Button>
              </div>
              {/*
                Los tres botones del carnet se fueron a la tarjeta del carnet.

                Estaban aquí, y al añadir aquella el carnet aparecía en dos
                sitios de la misma pantalla: uno para emitirlo y otro para
                bajarlo. Es un solo objeto y va en un solo sitio. Aquí se queda
                lo que no es carnet.
              */}
              <Button
                block
                variant="outline"
                icon={<ScrollText />}
                disabled={armando}
                onClick={() => setPidiendo(true)}
              >
                Constancia de trabajo
              </Button>
              {/*
                El informe de una sola persona es la misma hoja que sale de la
                lista de personal, con una fila. Sirve para lo que no sirve la
                ficha completa: enseñar la situación de alguien —dónde está,
                desde cuándo, si sigue— sin repartir de paso su dirección, su
                teléfono y su grupo sanguíneo.
              */}
              <Button
                block
                variant="outline"
                icon={<ClipboardList />}
                disabled={armando}
                onClick={() => void emitirInforme()}
              >
                Informe de personal
              </Button>
            </div>

            <p className="text-ink/40 mt-3 text-center text-xs">
              Los tres se abren en pantalla antes de guardarse. La ficha trae todos los datos en
              A4; la constancia es la carta que se entrega a un banco o a quien la pida; el
              informe es el resumen sin datos personales ni montos. El carnet se emite y se
              imprime más arriba.
            </p>

            {falloExportar ? <ErrorDeCarga error={falloExportar} className="mt-3" /> : null}
          </Card>

        </div>
      </div>

      {/*
        LA CUENTA DEL SISTEMA, Y EL SILENCIO CUANDO NO LA HAY

        La líder lo pidió con estas palabras: «Si tiene usuario asignado: mostrar
        de forma explícita la fecha de creación, el nombre de usuario y el rol
        asignado. Si NO tiene usuario asignado: el sistema debe actuar de manera
        silenciosa, sin mostrar ningún indicador o mención al respecto».

        El silencio importa y no es un capricho de diseño: de veintidós
        trabajadores solo unos pocos entran al sistema. Un «sin cuenta» en las
        otras dieciocho fichas se leería como una carencia, como algo que falta
        por hacer, y no lo es — la mayoría de la gente de una cantera no necesita
        entrar a un sistema.

        La única grieta al silencio es para quien puede atarla: sin un sitio
        desde donde hacerlo, la función no existiría. Es un botón discreto y solo
        lo ve quien tiene la casilla, no todo el que abra la ficha.
      */}
      {e.cuenta || puedeVincular ? (
        <Card className="mt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <CardHeader
              title="Cuenta del sistema"
              subtitle={
                e.cuenta
                  ? 'Con qué usuario entra esta persona y qué puede hacer dentro.'
                  : 'Esta persona todavía no tiene cuenta atada a su ficha.'
              }
            />
            {puedeVincular ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCuentaElegida(e.perfil_id ?? '')
                  setAtandoCuenta(true)
                }}
              >
                {e.cuenta ? 'Cambiar' : 'Atar una cuenta'}
              </Button>
            ) : null}
          </div>

          {e.cuenta ? (
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink/50 shrink-0">Usuario</dt>
                <dd className="text-ink/85 tabular truncate text-right font-medium">
                  {e.cuenta.usuario}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink/50 shrink-0">Cuenta creada</dt>
                <dd className="text-ink/80 truncate text-right">{fecha(e.cuenta.creado_en)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink/50 shrink-0">Rol</dt>
                <dd className="flex flex-wrap justify-end gap-1.5 text-right">
                  {rolesDeCuentaEmpleado(e.cuenta).length === 0 ? (
                    <span className="text-ink/45">Sin roles: entra pero no alcanza nada</span>
                  ) : (
                    rolesDeCuentaEmpleado(e.cuenta).map((r) => (
                      <Chip key={r.rol} tone="royal">
                        {etiquetaDeRol(r.rol)}
                      </Chip>
                    ))
                  )}
                </dd>
              </div>

              {/* Una cuenta desactivada sigue atada, y hay que decirlo: si no,
                  la ficha promete un acceso que ya no existe. */}
              {!e.cuenta.activo ? (
                <p className="text-warning border-warning/30 bg-warning-soft mt-3 rounded-[6px] border p-2.5 text-xs">
                  Esta cuenta está desactivada. La persona no alcanza nada del sistema, aunque la
                  ficha siga atada a ella.
                </p>
              ) : null}
            </dl>
          ) : null}
        </Card>
      ) : null}

      {/* ---------------- Atar la cuenta ---------------- */}
      <Modal
        abierto={atandoCuenta}
        onCerrar={() => setAtandoCuenta(false)}
        titulo="Atar una cuenta a esta ficha"
        descripcion="Deja dicho que el trabajador de esta ficha y ese usuario del sistema son la misma persona. No le da ni le quita ningún permiso."
        acciones={
          <>
            <Button variant="ghost" onClick={() => setAtandoCuenta(false)}>
              Cancelar
            </Button>
            {e.perfil_id ? (
              <Button
                variant="outline"
                className="text-danger border-danger/30"
                disabled={vincular.isPending}
                onClick={() =>
                  vincular.mutate(
                    { empleado_id: e.id, perfil_id: null },
                    { onSuccess: () => setAtandoCuenta(false) },
                  )
                }
              >
                Desatar
              </Button>
            ) : null}
            <Button
              disabled={vincular.isPending || !cuentaElegida || cuentaElegida === e.perfil_id}
              onClick={() =>
                vincular.mutate(
                  { empleado_id: e.id, perfil_id: cuentaElegida },
                  { onSuccess: () => setAtandoCuenta(false) },
                )
              }
            >
              Atar
            </Button>
          </>
        }
      >
        <SelectBuscable
          label="Usuario"
          opciones={(cuentasLibres.data ?? []).map((c: { id: string; usuario: string; nombre: string; cargo: string | null }) => ({
            valor: c.id,
            nombre: c.nombre,
            codigo: c.usuario,
            detalle: c.cargo ?? undefined,
          }))}
          valor={cuentaElegida}
          onCambio={(v: string) => setCuentaElegida(v)}
          vacio="Busque por nombre o por usuario"
          hint="Solo salen las cuentas que no son de nadie todavía. Una cuenta es de una sola persona."
        />

        {vincular.error ? <ErrorDeCarga error={vincular.error} className="mt-3" /> : null}
      </Modal>

      {/*
        QUÉ TIENE EN LA MANO, EN SU PROPIA FICHA

        La entrega se hacía desde aquí y lo entregado no se veía desde aquí: había
        que ir a Asignaciones y buscar por persona. Quien firma una entrega o
        cierra un egreso necesita saber en la misma pantalla qué queda pendiente
        de devolver y qué se dio por perdido.
      */}
      {/*
        TRES COSAS DISTINTAS, TRES SECCIONES

        Se parecen en que se le dieron a la misma persona, y en nada más.

        DOTACIÓN es lo que necesita por su rol, mientras trabaje. ASIGNACIÓN es
        lo que se le dio para una faena concreta y hay que recuperar cuando
        acabe. La diferencia no es si vuelve —una laptop es dotación y vuelve—
        sino para qué se le dio.

        INCIDENCIA no es una cosa, es un hecho: se enfermó, se lesionó, faltó,
        tuvo un altercado. Antes no tenía dónde vivir.
      */}

      {/*
        DE QUÉ RESPONDE, ANTES DE LO QUE SE LE ENTREGÓ.

        Christopher: «se debe indicar si la persona tiene o no algún almacén,
        área o proceso a su cargo».

        Va delante de la dotación porque es de otro peso. Un casco entregado se
        devuelve en una bolsa; un almacén a cargo hay que entregarlo con un
        conteo delante. Cuando alguien renuncia, esto es lo primero que hay que
        mirar y lo último que se puede improvisar.

        Aquí SÍ se dice cuando no lleva nada, al contrario que en la lista: allí
        escribirlo en veinticuatro filas sería ruido, y aquí la pregunta se está
        haciendo sobre esta persona concreta. «No aparece» y «no tiene» se
        distinguen mal en una ficha.
      */}
      {/*
        LOS PAPELES VAN ANTES QUE «DE QUÉ RESPONDE» porque son de la persona y
        lo otro es de su puesto: quien abre una ficha buscando la cédula de
        alguien no debería pasar por los almacenes que tiene a cargo.
      */}
      <PapelesDelTrabajador empleadoId={e.id} puedeEditar={puedeEditarEmpleado} />

      {/*
        LA CONDICIÓN DE EVENTUAL, EN SU PROPIA TARJETA.

        No está en «Editar datos» a propósito: decide si esta persona cobra en
        la quincena, y eso no puede cambiarse de refilón mientras se corrige un
        teléfono. Aquí es un gesto deliberado y con su aviso delante.
      */}
      {puedeEditarEmpleado ? (
        <Card className="mt-4">
          <CardHeader
            title="Condición de contratación"
            subtitle="Quien es eventual no entra en las nóminas que corren solas. Se le paga abriendo un período especial."
          />
          <div className="mt-4">
            <Interruptor
              encendido={e.eventual}
              deshabilitado={marcarEventual.isPending}
              onCambio={(v) => marcarEventual.mutate({ id: e.id, eventual: v })}
              etiqueta="Eventual"
              detalle={
                e.eventual
                  ? 'Ahora mismo NO entra en la nómina semanal, quincenal ni mensual.'
                  : 'Ahora mismo entra en la nómina de su frecuencia, como todos.'
              }
            />
          </div>
          {marcarEventual.error ? (
            <ErrorDeCarga error={marcarEventual.error} className="mt-3" />
          ) : null}
        </Card>
      ) : null}

      {/* Van detrás de los papeles y delante de «de qué responde», por lo
          mismo que dice el comentario de arriba: la carga familiar y la salud
          son de la PERSONA, y lo de más abajo es de su puesto. */}
      <CargaFamiliarYSalud empleadoId={e.id} puedeEditar={puedeEditarEmpleado}
        tieneAlergias={e.tiene_alergias ?? null} detalleAlergias={e.alergias_detalle ?? ''} />

      <PrestamosDelTrabajador empleadoId={e.id} puedeEditar={puedeEditarEmpleado} empleado={e} />

      <Card className="mt-4">
        <CardHeader
          title="A su cargo"
          subtitle="Los sitios y las máquinas que tiene a su cargo. Al irse, esto es lo que hay que entregar."
        />
        {aCargo === undefined ? (
          <Cargando />
        ) : aCargo === null || (aCargo.almacenes === 0 && aCargo.maquinas === 0) ? (
          <p className="text-ink/45 mt-4 text-sm">No tiene ningún almacén ni máquina a su cargo.</p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              {aCargo.almacenes > 0 ? (
                <Chip tone="royal">
                  {aCargo.almacenes} almacén{aCargo.almacenes === 1 ? '' : 'es'}
                </Chip>
              ) : null}
              {aCargo.maquinas > 0 ? (
                <Chip tone="royal">
                  {aCargo.maquinas} máquina{aCargo.maquinas === 1 ? '' : 's'}
                </Chip>
              ) : null}
            </div>
            <p className="text-ink/60 mt-3 text-sm leading-relaxed">{aCargo.detalle}</p>
          </>
        )}
      </Card>

      {[
        {
          clase: 'DOTACION' as const,
          titulo: 'Dotación',
          subtitulo: 'Lo que necesita por su rol: casco, botas, uniforme, equipo.',
          vacio: 'Sin dotación entregada.',
        },
        {
          clase: 'ASIGNACION' as const,
          titulo: 'Asignación',
          subtitulo: 'Lo que se le dio para una faena concreta y hay que recuperar.',
          vacio: 'No tiene nada asignado.',
        },
      ].map((seccion) => {
        const filas = (entregado.data ?? []).filter((x) => x.clase === seccion.clase)

        return (
          <Card flush key={seccion.clase} className="mt-4">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
              <CardHeader title={seccion.titulo} subtitle={seccion.subtitulo} />
              {puedeEntregar ? (
                <Link to={`/app/asignaciones/entregar?empleado=${e.id}`}>
                  <Button size="sm" variant="outline">
                    Entregar
                  </Button>
                </Link>
              ) : null}
            </div>

            {entregado.isPending ? <Cargando /> : null}

            {!entregado.isPending && filas.length === 0 ? (
              <p className="text-ink/45 px-5 pt-3 pb-5 text-sm">{seccion.vacio}</p>
            ) : null}

            {filas.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] text-sm">
                  <thead>
                    <tr className="text-ink/45 border-hairline border-y text-left text-xs">
                      <th className="px-5 py-3 font-medium">Artículo</th>
                      <th className="px-3 py-3 text-right font-medium">Cantidad</th>
                      <th className="px-3 py-3 font-medium">Fecha</th>
                      <th className="px-5 py-3 text-right font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((x) => (
                      <tr key={`${x.origen}-${x.id}`} className="border-hairline border-b last:border-0">
                        <td className="px-5 py-2.5">
                          <p className="text-ink/85 font-medium">{x.articulo}</p>
                          <p className="text-ink/40 text-2xs font-mono">
                            {x.articulo_codigo} · {x.numero}
                          </p>
                        </td>
                        <td className="tabular text-ink/70 px-3 py-2.5 text-right">
                          {x.cantidad} {x.unidad}
                        </td>
                        <td className="text-ink/60 px-3 py-2.5 text-xs">{fecha(x.fecha)}</td>
                        <td className="px-5 py-2.5 text-right">
                          {/* Lo que se gasta no tiene estado que seguir: salió
                              del almacén y se acabó. Decir «entregado» es más
                              honesto que dejar la celda vacía. */}
                          {!x.vuelve ? (
                            <Chip tone="neutral">Entregado</Chip>
                          ) : (
                            <Chip
                              tone={
                                x.estado === 'ASIGNADA'
                                  ? 'royal'
                                  : x.estado === 'PERDIDA'
                                    ? 'danger'
                                    : x.estado === 'DANADA'
                                      ? 'warning'
                                      : 'neutral'
                              }
                            >
                              {x.estado === 'ASIGNADA'
                                ? 'Asignada'
                                : x.estado === 'DEVUELTA'
                                  ? 'Devuelta'
                                  : x.estado === 'PERDIDA'
                                    ? 'Perdida'
                                    : x.estado === 'DANADA'
                                      ? 'Dañada'
                                      : x.estado === 'REPUESTA'
                                        ? 'Repuesta'
                                        : (x.estado ?? '—')}
                            </Chip>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Card>
        )
      })}

      {/* ---------------------------- Incidencias ---------------------------- */}
      <Card flush className="mt-4">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
          <CardHeader
            title="Incidencias"
            subtitle="Lo que le pasó: enfermedad, lesión en labores, ausencia, conflicto."
          />
          {puedeEditarEmpleado ? (
            <Button size="sm" variant="outline" onClick={() => setAnotando(true)}>
              Anotar una
            </Button>
          ) : null}
        </div>

        {incidencias.isPending ? <Cargando /> : null}

        {!incidencias.isPending && (incidencias.data ?? []).length === 0 ? (
          <p className="text-ink/45 px-5 pt-3 pb-5 text-sm">Sin registros.</p>
        ) : null}

        {(incidencias.data ?? []).length > 0 ? (
          <ul className="mt-4">
            {(incidencias.data ?? []).map((i) => (
              <li key={i.id} className="border-hairline border-t px-5 py-3">
                {/* La línea sigue el orden en que se cuenta en voz alta: cuándo,
                    qué, dónde, cuánto duró, con quién. */}
                <p className="text-ink/85 text-sm">
                  <span className="tabular">{fecha(i.fecha)}</span>
                  {' · '}
                  <span className="font-medium">
                    {TIPOS_INCIDENCIA.find((t) => t.valor === i.tipo)?.etiqueta ?? i.tipo}
                  </span>
                  {i.lugar ? ` · ${i.lugar}` : ''}
                  {' · '}
                  {MOMENTOS_INCIDENCIA.find((m) => m.valor === i.momento)?.etiqueta ?? i.momento}
                  {i.dias_reposo ? ` (${i.dias_reposo} d de reposo)` : ''}
                  {' · '}
                  {Array.isArray(i.participantes) && i.participantes.length > 0
                    ? i.participantes.join(', ')
                    : 'Individual'}
                </p>

                <p className="text-ink/55 mt-0.5 text-xs">Motivo: {i.motivo}</p>

                {/* En la ficha de quien solo participó, «se enfermó» sería
                    falso: se dice de quién es. */}
                {i.empleado_id !== e.id ? (
                  <p className="text-ink/40 text-2xs mt-0.5">
                    Anotada en la ficha de {i.empleado}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      {/* --------------------- Constancia de trabajo --------------------- */}
      {pidiendo ? (
        <Modal
          abierto
          onCerrar={() => setPidiendo(false)}
          titulo={e.activo ? 'Constancia de trabajo' : 'Constancia'}
          descripcion={`Para ${e.nombres} ${e.apellidos}`}
          ancho="sm"
          acciones={
            <>
              <Button variant="ghost" onClick={() => setPidiendo(false)}>
                Cancelar
              </Button>
              <Button
                disabled={armando || !e.fecha_ingreso_confirmada}
                onClick={() => void emitirConstancia()}
              >
                {armando ? 'Armando…' : 'Emitir'}
              </Button>
            </>
          }
        >
          {/*
            La fecha de ingreso sin confirmar detiene la emisión, no la avisa.

            La constancia dice desde cuándo trabaja aquí esta persona, y sale
            firmada por la empresa. Las fichas que se cargaron del libro de
            nómina traen una fecha puesta por el sistema porque el archivo no la
            tenía; firmar esa fecha es afirmar como cierto algo que nadie ha
            comprobado. Un aviso que se puede saltar con un clic se salta.
          */}
          {!e.fecha_ingreso_confirmada ? (
            <div className="border-warning/30 bg-warning/8 flex items-start gap-2.5 rounded-[6px] border p-3">
              <TriangleAlert className="text-warning mt-0.5 size-4 shrink-0" />
              <div className="text-sm">
                <p className="text-ink/80 leading-relaxed">
                  Falta confirmar la fecha de ingreso. La constancia declara desde cuándo trabaja
                  aquí y sale firmada por la empresa: no se puede emitir con una fecha que nadie ha
                  revisado.
                </p>
                <Link
                  to={`/app/nomina/personal?editar=${e.id}`}
                  className="text-royal-600 hover:text-royal-700 dark:text-royal-300 mt-2 inline-block font-medium"
                >
                  Corregir la fecha de ingreso
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/*
                La eleccion solo aparece si hay algo que elegir: a quien sigue
                activo no se le puede certificar un cese.
              */}
              {!e.activo ? (
                <Select
                  label="Tipo"
                  value={tipoConstancia}
                  onChange={(ev) => setTipoConstancia(ev.target.value as 'TRABAJO' | 'CESE')}
                  opciones={[
                    { valor: 'TRABAJO', etiqueta: 'Constancia de trabajo' },
                    { valor: 'CESE', etiqueta: 'Constancia de cese de actividades laborales' },
                  ]}
                  hint={
                    tipoConstancia === 'CESE'
                      ? 'Acredita que la relación laboral terminó. Para trámites.'
                      : 'Acredita que trabajó aquí. Para un empleo nuevo, un banco.'
                  }
                />
              ) : null}

              <p className="text-ink/70 text-sm leading-relaxed">
                Va en papel de la empresa, con el logo, y declara que{' '}
                <strong className="text-ink/90 font-medium">
                  {e.activo ? 'presta sus servicios' : 'prestó sus servicios'}
                </strong>{' '}
                desde el {fecha(e.fecha_ingreso)}
                {e.activo ? '' : ` hasta el ${fecha(e.fecha_egreso)}`} como {e.cargo}.
                {tipoConstancia === 'CESE' && !e.activo
                  ? ' Y que la relación laboral culminó en esa fecha.'
                  : ''}
              </p>

              {/*
                El motivo, apagado por omision y con el porque a la vista. No es
                una preferencia de formato: es lo que decide si la persona sale
                de aqui con «despido justificado» escrito en un papel que va a
                ensenar en su proxima entrevista.
              */}
              {tipoConstancia === 'CESE' && !e.activo && e.motivo_egreso ? (
                <label className="text-ink/75 flex cursor-pointer items-start gap-2.5 text-sm select-none">
                  <input
                    type="checkbox"
                    className="accent-royal-600 mt-0.5 size-4"
                    checked={conMotivo}
                    onChange={(ev) => setConMotivo(ev.target.checked)}
                  />
                  <span>
                    Decir el motivo de la salida
                    <span className="text-ink/45 block text-xs">
                      {conMotivo
                        ? `Dirá «por ${(
                            MOTIVOS_EGRESO.find((m) => m.valor === e.motivo_egreso)?.etiqueta ??
                            e.motivo_egreso
                          ).toLowerCase()}». Piénselo: el papel se lo lleva la persona.`
                        : 'La carta dirá cuándo terminó, no por qué.'}
                    </span>
                  </span>
                </label>
              ) : null}

              <label className="text-ink/75 flex cursor-pointer items-start gap-2.5 text-sm select-none">
                <input
                  type="checkbox"
                  className="accent-royal-600 mt-0.5 size-4"
                  checked={conSueldo}
                  onChange={(ev) => setConSueldo(ev.target.checked)}
                />
                <span>
                  Incluir el sueldo
                  <span className="text-ink/45 block text-xs">
                    {conSueldo
                      ? `Dirá ${dinero(e.moneda_salario, e.salario_base)} ${
                          BASES_SALARIO.find(
                            (b) => b.valor === e.base_estipulacion,
                          )?.etiqueta.toLowerCase() ?? 'mensual'
                        }. El banco lo exige; un arrendador no tiene por qué verlo.`
                      : 'La carta no dirá cuánto gana.'}
                  </span>
                </span>
              </label>

              {!firma.nombre ? (
                <p className="text-ink/45 text-xs leading-relaxed">
                  Sin firmante de Recursos humanos: el renglón de la firma sale con el cargo y sin
                  nombre. Se configura en Parámetros de nómina.
                </p>
              ) : null}
            </div>
          )}

          {falloExportar ? <ErrorDeCarga error={falloExportar} className="mt-4" /> : null}
        </Modal>
      ) : null}

      <Visor
        abierto={vista !== null}
        onCerrar={() => setVista(null)}
        blob={vista?.archivo.blob ?? null}
        nombreArchivo={vista?.archivo.nombre ?? 'documento.pdf'}
        titulo={vista?.titulo ?? ''}
        descripcion={vista?.descripcion}
      />

      {/* ------------------------ Anotar una incidencia ----------------------- */}
      {anotando ? (
        <Modal
          abierto
          ancho="lg"
          onCerrar={() => setAnotando(false)}
          titulo={`Anotar una incidencia de ${e.nombres}`}
          descripcion="Lo que pasó, cuándo y por qué. Queda en su ficha y en la de quien haya participado."
          acciones={
            <>
              <Button variant="ghost" onClick={() => setAnotando(false)}>
                Cancelar
              </Button>
              <Button
                disabled={inc.motivo.trim().length < 5 || registrarIncidencia.isPending}
                onClick={async () => {
                  await registrarIncidencia.mutateAsync({
                    empleado_id: e.id,
                    fecha: inc.fecha,
                    tipo: inc.tipo,
                    motivo: inc.motivo,
                    lugar: inc.lugar || null,
                    momento: inc.momento,
                    dias_reposo: inc.dias_reposo ? Number(inc.dias_reposo) : null,
                    participantes: inc.participantes,
                  })
                  setInc(incidenciaVacia)
                  setAnotando(false)
                }}
              >
                {registrarIncidencia.isPending ? 'Guardando…' : 'Anotar'}
              </Button>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Fecha"
              type="date"
              max={hoyEnCaracas()}
              value={inc.fecha}
              onChange={(ev) => setInc({ ...inc, fecha: ev.target.value })}
            />

            <Select
              label="Tipo"
              value={inc.tipo}
              onChange={(ev) => setInc({ ...inc, tipo: ev.target.value })}
              opciones={TIPOS_INCIDENCIA.map((t) => ({ valor: t.valor, etiqueta: t.etiqueta }))}
            />

            <Input
              label="Lugar"
              placeholder="Planta 01"
              maxLength={80}
              value={inc.lugar}
              onChange={(ev) => setInc({ ...inc, lugar: ev.target.value.toUpperCase() })}
            />

            <Select
              label="Momento"
              value={inc.momento}
              onChange={(ev) => setInc({ ...inc, momento: ev.target.value })}
              opciones={MOMENTOS_INCIDENCIA}
            />

            {/* El reposo solo aparece donde tiene sentido: nadie reposa de una
                discusión, y un campo vacío que no aplica se llena por inercia. */}
            {TIPOS_INCIDENCIA.find((t) => t.valor === inc.tipo)?.reposo ? (
              <Input
                label="Días de reposo"
                type="number"
                min="0"
                step="0.5"
                hint={
                  inc.momento === 'VARIOS_DIAS'
                    ? 'Obligatorio si duró varios días.'
                    : 'Vacío si no hubo reposo.'
                }
                limite={{ maxEnteros: 3, maxDecimales: 1, sinNegativos: true }}
                value={inc.dias_reposo}
                onChange={(ev) => setInc({ ...inc, dias_reposo: ev.target.value })}
              />
            ) : null}
          </div>

          {/* Quién más estuvo. Sin nadie, la incidencia es individual — que es
              exactamente lo que quiere decir esa palabra en el papel. */}
          <div className="mt-4">
            <p className="text-ink/75 mb-1.5 text-sm font-medium">Quién más estuvo</p>

            <div className="border-hairline max-h-40 overflow-y-auto rounded-[8px] border p-2">
              {(companeros ?? [])
                .filter((c) => c.id !== e.id)
                .map((c) => {
                  const puesto = inc.participantes.includes(c.id)
                  return (
                    <label
                      key={c.id}
                      className="hover:bg-ink/4 flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={puesto}
                        onChange={() =>
                          setInc({
                            ...inc,
                            participantes: puesto
                              ? inc.participantes.filter((x) => x !== c.id)
                              : [...inc.participantes, c.id],
                          })
                        }
                      />
                      <span className="text-ink/80">
                        {c.nombres} {c.apellidos}
                      </span>
                      <span className="text-ink/40 text-xs">ficha {c.ficha}</span>
                    </label>
                  )
                })}
            </div>

            <p className="text-ink/45 mt-1.5 text-xs">
              {inc.participantes.length === 0
                ? 'Sin nadie marcado queda como individual.'
                : `Saldrá también en la ficha de ${inc.participantes.length} persona${inc.participantes.length === 1 ? '' : 's'}.`}
            </p>
          </div>

          <div className="mt-4">
            <Textarea
              label="Motivo"
              rows={3}
              placeholder="Desacuerdo por uso de maquinaria"
              value={inc.motivo}
              onChange={(ev) => setInc({ ...inc, motivo: ev.target.value })}
            />
          </div>

          {registrarIncidencia.error ? (
            <ErrorDeCarga error={registrarIncidencia.error} className="mt-4" />
          ) : null}
        </Modal>
      ) : null}
    </>
  )
}
