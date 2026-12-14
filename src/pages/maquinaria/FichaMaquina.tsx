import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AlertTriangle, ArrowLeft, FileDown, Save, ToggleLeft } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Visor } from '@/components/Visor'
import { Card, CardHeader } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { Textarea } from '@/components/ui/Textarea'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { useAlmacenes, usePropietarios } from '@/lib/api/inventario'
import { useEmpleados } from '@/lib/api/nomina'
import { DeQuienEs } from '@/components/DeQuienEs'
import { detalleDeDueno } from '@/lib/deQuien'
import { FotosDeLaMaquina, FOTOS_MINIMAS } from '@/components/FotosDeLaMaquina'
import { QueLlevaEncima } from './QueLlevaEncima'
import { FotosDelRegistro } from './FotosDelRegistro'
import { useCombustibles } from '@/lib/api/combustible'
import {
  ETIQUETA_ESTADO,
  ESTADOS_MAQUINA,
  CLASES_DE_MAQUINA,
  TIPOS_MAQUINA,
  useGuardarMaquina,
  useSubirFotosDeAlta,
  useMaquinaria,
  useHistorialMaquina,
} from '@/lib/api/maquinaria'
import { useMisPermisos } from '@/lib/api/usuarios'
import { Historial } from '@/components/Historial'
import { ModalEstado } from './ModalEstado'
import { ModalAveria } from './ModalAveria'
import { empresaDelPapel, useEmpresa } from '@/lib/api/empresa'
import { useSesion } from '@/lib/sesion'
import { armarFichaDeMaquina } from '@/lib/ficha/maquinariaPdf'
import type { ArchivoArmado } from '@/lib/ficha/armado'
import { EquipoBitacoraDinamicaModal } from './EquipoBitacoraDinamicaModal'

/*
  LA FICHA DE UNA MÁQUINA

  La líder: «no usar el formulario en el modal, y permitir subir una imagen
  referencial de la máquina».

  POR QUÉ EL MODAL NO DABA MÁS DE SÍ

  Eran catorce campos en una caja con desplazamiento propio: en la captura que
  mandó Christopher, «Dónde vive» quedaba cortado por el borde inferior. Y un
  modal no puede alojar una foto —hace falta sitio para verla y para
  encuadrarla— sin convertirse en una ventana dentro de otra.

  Es el mismo camino que ya hizo la ficha del trabajador, y por los mismos
  motivos: una pantalla tiene dirección propia, botón de atrás y se puede pasar
  por enlace. Un modal largo no gana nada por serlo.

  LA FOTO SOLO APARECE CUANDO LA MÁQUINA EXISTE

  El archivo se guarda en una carpeta con el número de la máquina, así que hasta
  que no hay número no hay dónde ponerlo. En vez de esconder eso, se dice: la
  tarjeta está desde el principio y explica que primero se guarda. Es la misma
  restricción que tiene la foto del personal.

  «GUARDAR Y CREAR OTRA»

  Hoy hay cero máquinas cargadas y hay que meter la flota entera. Volver a la
  lista y pulsar «Nueva» entre equipo y equipo son dos clics de más por máquina,
  y son los que hacen que alguien deje la carga a medias.
*/

const vacio = {
  codigo: '',
  nombre: '',
  tipo: 'OTRO',
  propietario: 'LACANTERA',
  clase: 'MAQUINA',
  operador_id: '',
  // La respuesta segura: ver el comentario de ESTADOS_MAQUINA.
  estado: 'EN_ESPERA',
  marca: '',
  modelo: '',
  serial: '',
  anio: '',
  almacen_id: '',
  combustible_id: '',
  capacidad_combustible: '',
  tope_horas: '250',
  aviso_horas: '200',
  alarma_horas: '220',
  dias_mantenimiento: '',
  nota: '',
}

export function FichaMaquina() {
  const { id } = useParams()
  const navegar = useNavigate()
  const esNueva = !id

  const { data, isPending } = useMaquinaria(false)
  // Con los sitios que no guardan material: un patio de máquinas es
  // justamente donde se resguarda una máquina.
  const { data: almacenes } = useAlmacenes(true, true)
  const combustibles = useCombustibles()
  const guardar = useGuardarMaquina()
  const { data: propietarios } = usePropietarios()
  const { data: empleados } = useEmpleados(true)
  const subirFotos = useSubirFotosDeAlta()
  /* Dos huecos abiertos desde el principio: el minimo se ve antes de empezar. */
  const [fotos, setFotos] = useState<(File | null)[]>([null, null])

  const { puede } = useMisPermisos()
  const editable = puede('MAQUINARIA', 'ESCRITURA')

  const maquina = esNueva ? undefined : data?.find((m) => m.id === Number(id))

  const [f, setF] = useState(vacio)
  const [cargado, setCargado] = useState(false)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)
  const [viendoAverias, setViendoAverias] = useState(false)

  /*
    LA FICHA TÉCNICA EN PAPEL.

    Maquinaria era el último módulo grande que no imprimía nada: se veía todo
    en pantalla y no se podía sacar nada de ahí. La ficha técnica es lo que
    acompaña a un equipo que se presta, que entra al taller o que hay que
    enseñarle a su dueño, y hasta hoy se copiaba a mano.

    Sale del mismo sitio que el resto de los papeles —el visor— para que se
    revise antes de quedársela, como la ficha del trabajador.
  */
  const empresa = useEmpresa()
  const { nombre: quienEmite } = useSesion()
  const [armando, setArmando] = useState(false)
  const [vista, setVista] = useState<ArchivoArmado | null>(null)
  const [bitacoraAbierta, setBitacoraAbierta] = useState(false)

  async function emitirFichaTecnica() {
    if (!maquina) return
    setArmando(true)
    try {
      const combustible =
        combustibles.data?.find((c) => c.id === maquina.combustible_id)?.nombre ?? null

      setVista(
        await armarFichaDeMaquina({
          codigo: maquina.codigo,
          nombre: maquina.nombre,
          queEs: [
            CLASES_DE_MAQUINA.find((c) => c.valor === maquina.clase)?.etiqueta,
            TIPOS_MAQUINA.find((t) => t.valor === maquina.tipo)?.etiqueta,
          ]
            .filter(Boolean)
            .join(' · '),
          estado: ETIQUETA_ESTADO[maquina.estado],
          secciones: [
            {
              titulo: 'Identificación',
              filas: [
                ['Código', maquina.codigo],
                ['Nombre', maquina.nombre],
                ['Marca', maquina.marca],
                ['Modelo', maquina.modelo],
                ['Año', maquina.anio === null ? null : String(maquina.anio)],
                ['Serial', maquina.serial],
              ],
            },
            {
              titulo: 'Situación',
              filas: [
                ['Estado', ETIQUETA_ESTADO[maquina.estado]],
                ['Propietario', maquina.propietario ?? null],
                ['Operador o responsable', maquina.operador ?? null],
                ['Dónde vive', maquina.almacen],
              ],
            },
            {
              titulo: 'Horómetro y mantenimiento',
              filas: [
                ['Horómetro actual', maquina.horometro_actual],
                ['Horas trabajadas', maquina.horas_totales],
                ['Desde el último mantenimiento', maquina.horas_desde_mant],
                ['Tope de horas', maquina.tope_horas_efectivo],
                ['Le faltan', maquina.horas_para_el_tope],
                ['Última lectura', maquina.ultima_lectura],
                ['Último mantenimiento', maquina.ultimo_mantenimiento],
                ['Última reparación', maquina.ultima_reparacion],
                ['Reparaciones', String(maquina.reparaciones)],
              ],
            },
            {
              titulo: 'Combustible',
              filas: [
                ['Qué quema', combustible],
                ['Capacidad del tanque', maquina.capacidad_combustible],
              ],
            },
          ],
          nota: maquina.nota,
          emitidaPor: quienEmite,
          momento: new Date(),
          empresa: empresaDelPapel(empresa.data),
        }),
      )
    } finally {
      setArmando(false)
    }
  }

  /*
    La ficha era hasta hoy un formulario y nada más: decía qué ES la máquina y
    ni una palabra de lo que le había pasado. El combustible vivía en
    Combustible, las horas en un modal de la lista y el taller en Mantenimientos.

    Va con el id de la URL y no con `maquina.id`, que llega un pintado más tarde;
    y solo cuando la máquina existe, porque en «Nueva máquina» no hay id que
    preguntar y pediría el historial de NaN.
  */
  const historial = useHistorialMaquina(esNueva ? null : Number(id))

  // Se rellena una sola vez, cuando llega la máquina. Sin el pestillo, cada
  // refresco de la lista pisaría lo que se está escribiendo.
  useEffect(() => {
    if (esNueva || !maquina || cargado) return
    setF({
      codigo: maquina.codigo,
      nombre: maquina.nombre,
      tipo: maquina.tipo,
      propietario: maquina.propietario ?? 'LACANTERA',
      clase: maquina.clase ?? 'MAQUINA',
      operador_id: maquina.operador_id ? String(maquina.operador_id) : '',
      // Se rellena para que el formulario cuadre; al corregir no viaja.
      estado: maquina.estado,
      marca: maquina.marca ?? '',
      modelo: maquina.modelo ?? '',
      serial: maquina.serial ?? '',
      anio: maquina.anio ? String(maquina.anio) : '',
      almacen_id: maquina.almacen_id ? String(maquina.almacen_id) : '',
      combustible_id: maquina.combustible_id ? String(maquina.combustible_id) : '',
      capacidad_combustible: maquina.capacidad_combustible ?? '',
      tope_horas: maquina.tope_horas,
      aviso_horas: maquina.aviso_horas,
      alarma_horas: maquina.alarma_horas,
      dias_mantenimiento: maquina.dias_mantenimiento ? String(maquina.dias_mantenimiento) : '',
      nota: maquina.nota ?? '',
    })
    setCargado(true)
  }, [esNueva, maquina, cargado])

  const cambiar = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))

  const aviso = Number(f.aviso_horas)
  const alarma = Number(f.alarma_horas)
  const tope = Number(f.tope_horas)
  const umbralesEnOrden = aviso <= alarma && alarma <= tope
  /* La base no deja nacer una máquina con menos de dos: aquí se dice antes. */
  const faltanFotos = !maquina && fotos.filter(Boolean).length < FOTOS_MINIMAS

  const listo = Boolean(
    f.codigo.trim() && f.nombre.trim() && tope > 0 && umbralesEnOrden && !faltanFotos,
  )

  if (!esNueva && isPending) return <Cargando />

  if (!esNueva && !maquina) {
    return (
      <Card>
        <Vacio
          titulo="Máquina no encontrada"
          descripcion="La máquina no existe o el enlace es incorrecto."
          accion={
            <Link to="/app/maquinaria">
              <Button variant="outline">Ver los equipos</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const enviar = async (seguirCargando: boolean) => {
    /*
      LAS FOTOS PRIMERO, Y SOLO EN EL ALTA.

      La base cuenta las rutas que le llegan y no deja nacer una maquina con
      menos de dos, asi que tienen que estar subidas ANTES de crearla. Si el alta
      falla despues, quedan ficheros sueltos en la carpeta temporal: es el lado
      bueno del que equivocarse, porque un fichero huerfano no le miente a nadie
      y una maquina sin registro fotografico si.
    */
    const rutas = maquina
      ? null
      : await subirFotos.mutateAsync({ archivos: fotos.filter((x): x is File => x !== null) })

    const guardado = await guardar.mutateAsync({
      id: maquina?.id ?? null,
      codigo: f.codigo.trim(),
      nombre: f.nombre.trim(),
      tipo: f.tipo,
      propietario: f.propietario,
      clase: f.clase,
      // Tal cual, sin coalesce: dejarlo en nadie es una decisión, y si vacío
      // significara «déjalo como está» no habría manera de soltar el puesto.
      operador_id: f.operador_id ? Number(f.operador_id) : null,
      marca: f.marca.trim() || null,
      modelo: f.modelo.trim() || null,
      serial: f.serial.trim() || null,
      anio: f.anio ? Number(f.anio) : null,
      almacen_id: f.almacen_id ? Number(f.almacen_id) : null,
      combustible_id: f.combustible_id ? Number(f.combustible_id) : null,
      capacidad_combustible: f.capacidad_combustible ? Number(f.capacidad_combustible) : null,
      tope_horas: Number(f.tope_horas),
      aviso_horas: Number(f.aviso_horas),
      alarma_horas: Number(f.alarma_horas),
      dias_mantenimiento: f.dias_mantenimiento ? Number(f.dias_mantenimiento) : null,
      nota: f.nota.trim() || null,
      // Solo al nacer: la base ignora los dos en la correccion.
      estado: maquina ? null : f.estado,
      fotos: rutas,
    })

    if (seguirCargando) {
      // Se queda en la misma pantalla, en blanco y con el foco arriba. Cargar
      // una flota es teclear lo mismo veinte veces: cada viaje a la lista y
      // vuelta son dos clics que no aportan nada.
      setF(vacio)
      window.scrollTo({ top: 0 })
      setFotos([null, null])
      return
    }

    void navegar(`/app/maquinaria/${esNueva ? guardado : id}`)
  }

  return (
    <>
      <PageHeader
        title={esNueva ? 'Nueva máquina' : (maquina?.nombre ?? '')}
        description={
          esNueva
            ? 'El código la identifica en todo el sistema.'
            : 'Los cambios se reflejan en la lista de equipos al guardar.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/*
              EL ESTADO SE VE AQUÍ PERO NO SE EDITA CON LOS DEMÁS CAMPOS

              Cambiar la marca de una máquina no puede ser también la vía para
              sacarla de servicio: son decisiones de peso muy distinto y una se
              guarda sin mirar. El estado va por su propia puerta, que avisa de
              lo que arrastra cada paso.

              Pero tiene que VERSE: una ficha que no dice si la máquina está
              trabajando o averiada obliga a volver a la lista para saberlo.
            */}
            {!esNueva && maquina ? (
              <>
                <Chip
                  tone={
                    maquina.estado === 'ACTIVA'
                      ? 'success'
                      : maquina.estado === 'FUERA_DE_SERVICIO'
                        ? 'danger'
                        : maquina.estado === 'EN_MANTENIMIENTO'
                          ? 'warning'
                          : 'neutral'
                  }
                >
                  {ETIQUETA_ESTADO[maquina.estado]}
                </Chip>

                {/* Y de quién es, al lado del estado, con la misma marca que en
                    los almacenes: un chuto de la gobernación tiene que
                    distinguirse de uno nuestro sin abrir el formulario. */}
                <DeQuienEs propietario={maquina.propietario} />

                {editable ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<ToggleLeft />}
                    onClick={() => setCambiandoEstado(true)}
                  >
                    Cambiar estado
                  </Button>
                ) : null}

                <Button
                  variant="ghost"
                  size="sm"
                  icon={<AlertTriangle />}
                  onClick={() => setViendoAverias(true)}
                >
                  Averías
                </Button>

                {/* La ficha técnica la saca cualquiera que pueda ver el
                    equipo: es lo que ya tiene delante, en una hoja. */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBitacoraAbierta(true)}
                >
                  📊 Bitácora dinámica
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<FileDown />}
                  disabled={armando}
                  onClick={() => void emitirFichaTecnica()}
                >
                  {armando ? 'Armando…' : 'Ficha técnica'}
                </Button>
              </>
            ) : null}

            <Link to="/app/maquinaria">
              <Button variant="outline" size="sm" icon={<ArrowLeft />}>
                A los equipos
              </Button>
            </Link>
          </div>
        }
      />

      <ModalEstado
        abierto={cambiandoEstado}
        maquina={maquina ?? null}
        onCerrar={() => setCambiandoEstado(false)}
      />
      <ModalAveria
        abierto={viendoAverias}
        maquina={maquina ?? null}
        puedeEscribir={editable}
        onCerrar={() => setViendoAverias(false)}
      />

      <Visor
        abierto={vista !== null}
        onCerrar={() => setVista(null)}
        blob={vista?.blob ?? null}
        nombreArchivo={vista?.nombre ?? 'ficha-tecnica.pdf'}
        titulo={maquina ? `Ficha técnica ${maquina.codigo} — ${maquina.nombre}` : ''}
        descripcion="Todo lo que el sistema sabe del equipo, en una hoja A4."
      />

      {!esNueva && maquina ? (
        <EquipoBitacoraDinamicaModal
          abierto={bitacoraAbierta}
          onCerrar={() => setBitacoraAbierta(false)}
          maquina={maquina}
          hechos={historial.data ?? []}
          cargando={historial.isPending}
        />
      ) : null}

      {/*
        LAS FOTOS PRIMERO, Y SIN TARJETA DE PERFIL.

        Christopher: «el problema persiste acá, por tanto eliminaremos este
        elemento y adaptaremos el "Fotos del equipo", pues la imagen es una de
        las primeras cosas que desean ver en el detalle».

        La tarjeta de «Foto» era una foto de perfil recortada que NO SE VEÍA EN
        NINGUNA OTRA PANTALLA — comprobado buscando quién leía `foto_path`: solo
        esta ficha. O sea que pedía recortar y encuadrar una imagen para
        enseñarla exactamente donde ya se estaba. Y encima salía vacía encima de
        un registro fotográfico completo, que es lo que él venía señalando.

        Se va, y las fotos del registro suben a su sitio: arriba del todo y a
        todo el ancho, porque es lo primero que se quiere ver y porque en una
        columna de 260 píxeles no se aprecia una raya en la carrocería.

        (La columna estrecha desaparece con ella. Al dar de alta no había nada a
        la izquierda de todos modos.)
      */}
      <div className="grid gap-4">
        {!esNueva && maquina ? (
          <FotosDelRegistro maquinaId={maquina.id} editable={editable} />
        ) : null}

        <div className="grid gap-4">
          {/* ------------------------------ Cuál es ------------------------------ */}
          <Card>
            <CardHeader
              title="Identificación"
              subtitle="El código es con el que se la nombra en el patio y en todos los papeles."
            />

            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Input
                label="Código"
                placeholder="EXC-01"
                solo="alfanumerico"
                maxLength={20}
                value={f.codigo}
                onChange={(e) => cambiar('codigo', e.target.value)}
              />
              <Input
                label="Nombre"
                placeholder="Excavadora del frente norte"
                maxLength={80}
                value={f.nombre}
                onChange={(e) => cambiar('nombre', e.target.value)}
              />
              {/*
                QUÉ CLASE DE COSA ES, ANTES QUE DE QUÉ TIPO.

                Christopher: «segmentar si es una maquinaria (ej. volvo, chuto,
                retroexcavadora) o vehículo (ej. camioneta)».

                Va delante del tipo porque es la pregunta más gruesa, y no se
                deduce de él: un chuto es un camión y para él es maquinaria; una
                camioneta también es un camión y es vehículo. El corte no es
                «tiene ruedas», es para qué está la cosa.
              */}
              <Select
                label="Clase"
                value={f.clase}
                onChange={(e) => cambiar('clase', e.target.value)}
                hint={CLASES_DE_MAQUINA.find((c) => c.valor === f.clase)?.pista}
                opciones={CLASES_DE_MAQUINA.map((c) => ({
                  valor: c.valor,
                  etiqueta: c.etiqueta,
                }))}
              />
              <Select
                label="Tipo"
                value={f.tipo}
                onChange={(e) => cambiar('tipo', e.target.value)}
                opciones={TIPOS_MAQUINA}
              />

              {/*
                DE QUIÉN ES LA MÁQUINA.

                Christopher: «este mismo aspecto se aplica también para las
                máquinas (ej. algún volvo, chuto con volqueta)». Va en la ficha
                de la máquina, que es donde vive el activo, y no en el vehículo:
                allí `propio` contesta otra cosa —si la placa de una guía es de
                la casa o de un transportista contratado— y un chuto de la
                gobernación conducido por la cantera no es un transportista
                contratado.
              */}
              <Select
                label="Dueño"
                value={f.propietario}
                onChange={(e) => cambiar('propietario', e.target.value)}
                opciones={(propietarios ?? []).map((d) => ({
                  valor: d.codigo,
                  etiqueta: d.nombre,
                }))}
              />

              {/*
                CÓMO LLEGA, Y SOLO AL DARLA DE ALTA.

                Christopher: «se desean registrar máquinas que no están activas o
                que directamente están en mantenimiento en algún taller». Antes
                toda máquina nacía ACTIVA, así que una que llegó rota había que
                darla de alta como buena y corregirla después — y en medio el
                sistema decía que estaba disponible.

                Al corregir no aparece: cambiar el estado es un hecho que se
                explica con un motivo, y para eso está el botón de la ficha. Y
                «en mantenimiento» no está en la lista a propósito: eso lo pone
                el mantenimiento al abrirse, que además dice en qué taller.
              */}
              {!maquina ? (
                <Select
                  label="Estado"
                  value={f.estado}
                  onChange={(e) => cambiar('estado', e.target.value)}
                  hint="Después se cambia desde la ficha, explicando por qué."
                  opciones={ESTADOS_MAQUINA}
                />
              ) : null}

              {/*
                LAS DOS FOTOS, SOLO AL DAR DE ALTA.

                Christopher: «al registrar una máquina, debe incluir como mínimo
                y obligatorio 2 fotos o imágenes de ese vehículo». Al corregir no
                se piden: la única máquina que hay se registró antes de esta
                regla, y bloquear su ficha por una foto que nadie le pidió sería
                castigarla por haber llegado primero.
              */}
              {!maquina ? (
                <FotosDeLaMaquina
                  fotos={fotos}
                  onCambiar={setFotos}
                  deshabilitado={guardar.isPending || subirFotos.isPending}
                />
              ) : null}
              <Input
                label="Marca"
                maxLength={40}
                value={f.marca}
                onChange={(e) => cambiar('marca', e.target.value)}
              />
              <Input
                label="Modelo"
                maxLength={40}
                value={f.modelo}
                onChange={(e) => cambiar('modelo', e.target.value)}
              />
              <Input
                label="Serial"
                solo="alfanumerico"
                maxLength={30}
                value={f.serial}
                onChange={(e) => cambiar('serial', e.target.value)}
              />
              <Input
                label="Año"
                type="number"
                min="1950"
                max="2100"
                limite={{ maxEnteros: 4, maxDecimales: 0, sinNegativos: true }}
                value={f.anio}
                onChange={(e) => cambiar('anio', e.target.value)}
              />
              {/*
                QUIÉN LA LLEVA.

                Christopher: «una máquina necesita de un conductor, operador o
                responsable para funcionar o trasladarse». Y en el mismo mensaje:
                «una máquina no necesariamente tiene un único sitio de resguardo,
                puede estar en constante exploración o traslado y viajes».

                Las dos cosas dicen lo mismo: lo que ata una máquina no es un
                sitio, es una persona. Por eso este campo va ANTES que el del
                resguardo, que pasa a ser el opcional de los dos.

                Es un cargo, no el turno de ayer: quién la condujo un día
                concreto ya se anota en la lectura del horómetro y en el
                despacho. Puede quedar en nadie —una máquina en espera, que
                todavía no ha llegado, no tiene a quién asignarle— y exigirlo
                solo conseguiría que se pusiera a cualquiera.
              */}
              <div className="sm:col-span-2">
                <SelectBuscable
                  label="Operador"
                  vacio="Sin asignar"
                  valor={f.operador_id}
                  onCambio={(v) => cambiar('operador_id', v)}
                  hint="Quien responde por ella para funcionar o trasladarse."
                  opciones={(empleados ?? []).map((e) => ({
                    valor: String(e.id),
                    codigo: e.ficha,
                    nombre: `${e.nombres} ${e.apellidos}`,
                    detalle: e.cargo,
                  }))}
                />
              </div>

              <div className="sm:col-span-2">
                <SelectBuscable
                  label="Almacén"
                  vacio="No tiene sitio fijo"
                  valor={f.almacen_id}
                  onCambio={(v) => cambiar('almacen_id', v)}
                  opciones={(almacenes ?? []).map((a) => ({
                    valor: String(a.id),
                    etiqueta: `${a.nombre}${a.tipo === 'TALLER' ? ' (taller)' : ''}`,
                    /* De quién es el sitio, porque no cabe una pastilla dentro
                       de la lista. Guardar una máquina nuestra en un almacén de
                       la gobernación se puede hacer, pero se ve. */
                    detalle: detalleDeDueno(
                      a.propietario,
                      (propietarios ?? []).find((d) => d.codigo === a.propietario)?.nombre,
                    ),
                  }))}
                />
              </div>
            </div>
          </Card>

          {/* --------------------------- Qué combustible --------------------------- */}
          <Card>
            <CardHeader
              title="Combustible"
              subtitle="El vale de combustible comprueba el tipo y la capacidad."
            />

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Select
                label="Combustible"
                vacio="No se sabe todavía"
                value={f.combustible_id}
                onChange={(e) => cambiar('combustible_id', e.target.value)}
                opciones={(combustibles.data ?? []).map((c) => ({
                  valor: String(c.id),
                  etiqueta: c.nombre,
                }))}
                hint="Sin este dato no se comprueba el tipo de combustible."
              />
              <Input
                label="Capacidad del tanque"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="Litros"
                limite={{ maxEnteros: 6, maxDecimales: 2, sinNegativos: true }}
                value={f.capacidad_combustible}
                onChange={(e) => cambiar('capacidad_combustible', e.target.value)}
                hint="No se podrán despachar más litros de los que caben."
              />
            </div>
          </Card>

          {/* ----------------------------- Cuándo avisa ----------------------------- */}
          <Card>
            <CardHeader
              title="Umbrales de mantenimiento"
              subtitle="Horas desde el último mantenimiento. Los tres van en orden: primero el aviso, después la alarma, y el tope al final."
            />

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Input
                label="Aviso"
                type="number"
                min="1"
                step="1"
                limite={{ maxEnteros: 6, maxDecimales: 0, sinNegativos: true }}
                value={f.aviso_horas}
                onChange={(e) => cambiar('aviso_horas', e.target.value)}
              />
              <Input
                label="Alarma"
                type="number"
                min="1"
                step="1"
                limite={{ maxEnteros: 6, maxDecimales: 0, sinNegativos: true }}
                value={f.alarma_horas}
                onChange={(e) => cambiar('alarma_horas', e.target.value)}
              />
              <Input
                label="Tope"
                type="number"
                min="1"
                step="1"
                limite={{ maxEnteros: 6, maxDecimales: 0, sinNegativos: true }}
                value={f.tope_horas}
                onChange={(e) => cambiar('tope_horas', e.target.value)}
              />
            </div>

            {!umbralesEnOrden ? (
              <p className="text-danger mt-3 text-sm">
                El aviso tiene que ser menor o igual que la alarma, y la alarma menor o igual que
                el tope.
              </p>
            ) : null}

            <div className="mt-4 max-w-sm">
              <Input
                label="Duración estimada del mantenimiento (días)"
                type="number"
                min="1"
                step="1"
                limite={{ maxEnteros: 3, maxDecimales: 0, sinNegativos: true }}
                value={f.dias_mantenimiento}
                onChange={(e) => cambiar('dias_mantenimiento', e.target.value)}
                hint="Se avisa cuando la máquina pasa en el taller más días de los previstos."
              />
            </div>

          </Card>

          {/* ------------------------- Observaciones ------------------------- */}
          {/*
            LA NOTA ERA DE LA MÁQUINA Y PARECÍA DEL HORÓMETRO.

            Christopher: «las máquinas requieren de un campo llamado nota, u
            observación de la máquina (el campo nota que existe es del
            horómetro)».

            En la base nunca fue del horómetro: `maquinaria.nota` es de la
            máquina y siempre lo fue. Lo que engañaba era dónde estaba puesta —al
            final de la tarjeta «Cuándo avisar», debajo de tres umbrales de horas
            y de los días de taller—, y una etiqueta que dice «Nota» ahí solo
            puede leerse como una nota sobre eso.

            Por eso NO se añade una segunda columna. Habría dos sitios donde
            escribir lo mismo, y la observación de una máquina acabaría repartida
            entre las dos sin que nadie supiera cuál mirar. Se saca a su propia
            tarjeta y se dice qué es, que es lo que faltaba.
          */}
          <Card>
            <CardHeader
              title="Observaciones"
              subtitle="Datos de la máquina que no tienen campo propio."
            />
            <div className="mt-4">
              <Textarea
                label="Observación de la máquina"
                rows={4}
                placeholder="Llegó con el vidrio lateral partido. La bomba hidráulica es reconstruida."
                value={f.nota}
                onChange={(e) => cambiar('nota', e.target.value)}
              />
            </div>
          </Card>

          {guardar.error ? <ErrorDeCarga error={guardar.error} /> : null}

          {/*
            QUÉ LLEVA ENCIMA, ENTRE EL FORMULARIO Y LA HISTORIA.

            Christopher: «debemos permitir que las máquinas puedan modificarse
            (añadir elementos o incluir características adicionales, ej. antenas
            Starlink, cauchos especiales, etc), eso estará incluido en el
            historial de la máquina».

            Va aquí y no dentro del formulario porque no es un campo de la
            máquina: es una lista que crece con el tiempo, y meterla entre el
            serial y el año la convertiría en algo que se guarda con el botón de
            abajo — cuando cada apunte se guarda solo, con su fecha.

            Y va ENCIMA de la historia porque contesta el presente: «qué lleva
            ahora». La historia, debajo, contesta el pasado.

            En una máquina nueva no aparece: todavía no existe a qué montarle
            nada.
          */}
          {!esNueva && maquina ? (
            <QueLlevaEncima maquinaId={maquina.id} editable={editable} />
          ) : null}

          {/* Debajo del formulario y no encima: quien entra a corregir un campo
              lo tiene a la vista, y quien entra a mirar qué le pasó baja una
              vez. En una máquina nueva no hay historia que contar todavía. */}
          {!esNueva ? (
            <Historial
              titulo="Historial"
              subtitulo="Combustible, horas trabajadas, pasos por el taller, repuestos, modificaciones y cambios de estado, de lo más reciente a lo más viejo."
              hechos={historial.data}
              cargando={historial.isPending}
              error={historial.error}
              vacio="Sin mantenimientos registrados"
            />
          ) : null}

          {/* Los botones abajo, no arriba: después de llenar catorce campos, subir
              a buscar el de guardar es el único paso del formulario que no
              adelanta nada. */}
          {editable ? (
            <div className="flex flex-wrap justify-end gap-2 pb-2">
              <Link to="/app/maquinaria">
                <Button variant="ghost">Cancelar</Button>
              </Link>

              {esNueva ? (
                <Button
                  variant="outline"
                  disabled={!listo || guardar.isPending || subirFotos.isPending}
                  onClick={() => void enviar(true)}
                >
                  Guardar y crear otra
                </Button>
              ) : null}

              <Button
                icon={<Save />}
                disabled={!listo || guardar.isPending || subirFotos.isPending}
                onClick={() => void enviar(false)}
              >
                {subirFotos.isPending
                  ? 'Subiendo las fotos…'
                  : guardar.isPending
                    ? 'Guardando…'
                    : 'Guardar'}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
