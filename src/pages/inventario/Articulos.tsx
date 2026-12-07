import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Boxes, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { ParecidosAEste } from '@/components/ParecidosAEste'
import { ConversionDeCantidad } from '@/components/ConversionDeCantidad'
import { Pestanas } from '@/components/Pestanas'
import { PESTANAS_MATERIAL } from '@/components/pestanasDeModulos'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Interruptor } from '@/components/ui/Interruptor'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { DeQuienEs } from '@/components/DeQuienEs'
import { Textarea } from '@/components/ui/Textarea'
import { OtrasPresentaciones } from '@/components/OtrasPresentaciones'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import {
  MODOS_ENTREGA,
  opcionesDeCategoria,
  useArticulos,
  useCambiarEstadoArticulo,
  useArticulosParecidos,
  useCategoriasDeInventario,
  useCrearCategoriaDeArticulo,
  useEliminarCategoriaDeArticulo,
  useMarcarCategoriaDeCocina,
  useRenumerarArticulo,
  useCrearArticulo,
  useCrearArticuloConExistencia,
  useEditarArticulo,
  usePresentacionesDeArticulo,
  useEliminarArticulo,
  usePresentaciones,
  useUnidades,
} from '@/lib/api/catalogo'
import type { Articulo } from '@/lib/api/catalogo'
import { useMisPermisos } from '@/lib/api/usuarios'
import { useAlmacenes, useMovimientos, useRegistrarEntradas, esContainer } from '@/lib/api/inventario'
import { useGuardarFichaDeArticulo } from '@/lib/api/catalogo'
import { detalleDeDueno, esAjeno } from '@/lib/deQuien'
import { CamposFichaMgg } from './CamposFichaMgg'
import { fichaParaGuardar, fichaVacia, umbralValido } from './fichaMgg'
import { fecha } from '@/lib/formato'
import { densidadEnPalabras, densidadLegible } from '@/lib/medidas'
import { useFiltroEnLaDireccion } from '@/lib/enLaDireccion'
import { ModalEditarArticulo } from './ModalEditarArticulo'

const nuevo = {
  id: 0,
  codigo: '',
  nombre: '',
  categoria: 'REPUESTO',
  unidad: 'UND',
  descripcion: '',
  inventariable: true,
  reparable: false,
  stock_minimo: '0',
  densidad_ton_m3: '',
  /** Solo se pide si cambia una densidad que ya estaba. */
  motivo_densidad: '',
  modo_entrega: 'CONSUMIBLE',
  presentacion: '',
  unidades_por_presentacion: '',
  marca: '',
  numero_parte: '',
  /*
    Alguien vio que ya hay uno que se llama casi igual y dijo que el suyo es
    otra cosa. Vive en el formulario y no en el envío porque la casilla aparece
    en pantalla: es una decisión de quien lo está creando, no un ajuste técnico.
  */
  confirmado: false,
}

/*
  El modo por defecto lo propone la categoría.

  Es lo que acierta más veces —una herramienta vuelve, un repuesto se instala,
  un producto se vende— y se puede cambiar en el mismo formulario. Poner uno
  fijo obligaría a corregirlo casi siempre, que es como se acaba dejando mal.
*/
const modoDe = (categoria: string) =>
  categoria === 'HERRAMIENTA' || categoria === 'EPP'
    ? 'RETORNABLE'
    : categoria === 'PRODUCTO' || categoria === 'SERVICIO'
      ? 'NO'
      : 'CONSUMIBLE'

/**
 * «un bulto», «una paleta» — con su artículo, para que la ayuda se lea.
 *
 * El código no sirve para esto: «Lo que trae BULTO» está escrito para una
 * máquina. Se busca el nombre del catálogo, que ya viene en castellano y con
 * su tilde, y se le pone el artículo mirando la última letra. No es gramática
 * perfecta —«un paleta» no pasaría— pero acierta con todos los de la lista, y
 * la lista es cerrada.
 */
function unNombre(
  lista: { codigo: string; nombre: string }[] | undefined,
  codigo: string,
): string {
  const nombre = lista?.find((p) => p.codigo === codigo)?.nombre ?? codigo
  return `${nombre.trim().toLowerCase().endsWith('a') ? 'una' : 'un'} ${nombre.toLowerCase()}`
}

export function Articulos() {
  const navegar = useNavigate()
  const { data, isPending, error } = useArticulos(false)

  /*
    Las categorías salen de la base desde el 05/10/2026: lo que antes era una
    lista escrita aquí hoy es la tabla `categorias_articulo`, y con control
    total de Inventario se administran desde el botón «Categorías».
  */
  const { puede } = useMisPermisos()
  const categorias = useCategoriasDeInventario()
  const opcionesCategoria = opcionesDeCategoria(categorias.data)
  const etiquetaDeCategoria = (codigo: string) =>
    (categorias.data ?? []).find((c) => c.codigo === codigo)?.etiqueta ?? codigo
  const [gestionando, setGestionando] = useState(false)

  const eliminar = useEliminarArticulo()
  const cambiarEstado = useCambiarEstadoArticulo()

  // En la dirección y no en el estado: así «el catálogo filtrado por aceite»
  // se pega en un mensaje. Ver `enLaDireccion.ts`.
  const [busqueda, setBusqueda] = useFiltroEnLaDireccion()
  const [categoria, setCategoria] = useState('')
  /*
    08/11/2026 · «+ Nuevo producto» y «🗄 PRODUCTOS DESHABILITADOS» de la
    pantalla de inventario nueva (la de MGG, `InventarioPrincipal.tsx`) traen
    aquí `?nuevo=1` y `?desactivados=1`: hasta la fase 4 de MGG no tienen modal
    propio y se usa el formulario y la lista de siempre. Se leen al entrar y se
    borran de la dirección, para que recargar no vuelva a abrir el formulario.
  */
  const [parametros, setParametros] = useSearchParams()
  const [form, setForm] = useState<typeof nuevo | null>(() =>
    parametros.get('nuevo') === '1' ? { ...nuevo } : null,
  )
  useEffect(() => {
    if (!parametros.has('nuevo') && !parametros.has('desactivados')) return
    setParametros(
      (previos) => {
        const siguientes = new URLSearchParams(previos)
        siguientes.delete('nuevo')
        siguientes.delete('desactivados')
        return siguientes
      },
      { replace: true },
    )
  }, [parametros, setParametros])
  /*
    CORREGIR UN ARTÍCULO QUE YA EXISTE VIVE EN SU PROPIO COMPONENTE desde el
    28/10/2026, compartido con el botón «Editar» que Existencias ofrece solo a
    ADMIN (ver `ModalEditarArticulo.tsx`). El `form` de aquí abajo se quedó
    solo para «Nuevo artículo»: con el lápiz nunca más queda con `id` puesto,
    así que todas sus ramas `form.id ? … : …` siguen caminando por el lado de
    crear, como ya hacían.
  */
  const [editando, setEditando] = useState<Articulo | null>(null)

  /*
    LO DESACTIVADO NO SE VE, PERO SE PUEDE TRAER DE VUELTA.

    Christopher, 16/09/2026: «todo producto que sea desactivado, tenga
    movimientos o no, deberá ser ocultado, no obstante, podrá activarlo
    nuevamente; para ambos casos necesitará justificar o dar motivo de la
    acción». La lista normal es la de activos. Los desactivados están detrás de
    su propio botón, con el motivo a la vista, y desde ahí se reactivan. El
    cambio ya no es un clic sobre una etiqueta: abre una ventana que pregunta
    por qué, y la base no lo acepta sin eso.
  */
  const [verDesactivados, setVerDesactivados] = useState(
    () => parametros.get('desactivados') === '1',
  )
  const [cambiando, setCambiando] = useState<Articulo | null>(null)
  /*
    BORRAR PEDÍA CONFIRMACIÓN EN NINGÚN LADO. Un clic sobre la papelera llamaba
    a `eliminar` de una vez — sin esto, de puro apurado o de un dedo torcido se
    borra un artículo entero, y a diferencia de «Desactivar» esto no tiene
    vuelta atrás: `eliminar_articulo` hace un DELETE de verdad, no un apagado.
    Solo lo deja la base si el artículo no tiene ni una fila enganchada en
    ningún otro lado (movimientos, órdenes, documentos…); con algo enganchado,
    la base lo niega y sugiere desactivar — pero eso hay que leerlo ANTES, no
    después de haber ya disparado el borrado.
  */
  const [borrando, setBorrando] = useState<Articulo | null>(null)
  const [motivoEstado, setMotivoEstado] = useState('')
  const desactivados = (data ?? []).filter((a) => !a.activo).length


  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return (data ?? []).filter(
      (a) =>
        a.activo !== verDesactivados &&
        (!categoria || a.categoria === categoria) &&
        (!texto ||
          a.nombre.toLowerCase().includes(texto) ||
          a.codigo.toLowerCase().includes(texto) ||
          // El código de antes también encuentra: once artículos llevaban su
          // propio nombre ahí, y quien lo apuntó en una planilla suya no tiene
          // por qué enterarse de que se renumeraron.
          (a.codigo_anterior ?? '').toLowerCase().includes(texto)),
    )
  }, [data, busqueda, categoria, verDesactivados])

  return (
    <>
      <PageHeader
        title="Catálogo de artículos"
        description="Catálogo de artículos que se solicitan, se compran y se cuentan."
        actions={
          <>
            {/* Dejo de ser entrada del menú y paso a estar donde hago falta:
                quien va a cargar cien artículos de golpe está mirando el
                catálogo, no buscándome en el riel. */}
            <Link to="/app/inventario/articulos/carga">
              <Button variant="outline" icon={<Upload />}>
                Cargar por planilla
              </Button>
            </Link>
            {puede('INVENTARIO', 'TOTAL') ? (
              <Button variant="outline" icon={<Boxes />} onClick={() => setGestionando(true)}>
                Categorías
              </Button>
            ) : null}
            <Button icon={<Plus />} onClick={() => setForm({ ...nuevo })}>
              Nuevo artículo
            </Button>
          </>
        }
      />

      <Pestanas pestanas={PESTANAS_MATERIAL} />

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
          <Input
            maxLength={100}
            label="Buscar"
            icon={<Search />}
            placeholder="Nombre o código"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <Select
            label="Categoría"
            vacio="Todas"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            opciones={opcionesCategoria}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={verDesactivados ? 'ghost' : 'soft'}
            onClick={() => setVerDesactivados(false)}
          >
            Activos
          </Button>
          <Button
            size="sm"
            variant={verDesactivados ? 'soft' : 'ghost'}
            onClick={() => setVerDesactivados(true)}
          >
            Desactivados{data ? ` (${desactivados})` : ''}
          </Button>
          <p className="text-ink/45 text-xs">
            {verDesactivados
              ? 'No aparecen en ningún formulario. Desde aquí se vuelven a activar, diciendo por qué.'
              : 'Solo lo que está en uso. Lo desactivado está en «Desactivados».'}
          </p>
        </div>
      </Card>

      {isPending ? <Cargando /> : null}
      {error ? <ErrorDeCarga error={error} /> : null}

      {data && filtrados.length === 0 ? (
        <Card>
          <Vacio
            icono={<Boxes />}
            titulo={
              data.length === 0
                ? 'El catálogo está vacío'
                : verDesactivados && desactivados === 0
                  ? 'Sin artículos desactivados'
                  : 'Sin resultados'
            }
            descripcion={
              data.length === 0
                ? 'Sin artículos registrados.'
                : undefined
            }
          />
        </Card>
      ) : null}

      {filtrados.length > 0 ? (
        <Card flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                  <th className="px-5 py-3 font-medium">Código</th>
                  <th className="px-3 py-3 font-medium">Artículo</th>
                  <th className="px-3 py-3 font-medium">Categoría</th>
                  <th className="px-3 py-3 font-medium">Unidad</th>
                  <th className="px-3 py-3 font-medium">Al entregarlo</th>
                  <th className="px-3 py-3 text-right font-medium">Mínimo</th>
                  <th className="px-3 py-3 text-right font-medium" />
                  <th className="px-5 py-3 text-right font-medium" />
                </tr>
              </thead>
              <tbody>
                {/* La fila entera lleva a la ficha del artículo. Es donde está su
                    historia, y llegar ahí no debería costar buscar un enlace
                    pequeño al final del renglón. */}
                {filtrados.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => void navegar(`/app/inventario/articulos/${a.id}`)}
                    className="border-hairline hover:bg-ink/3 cursor-pointer border-b transition-colors last:border-0"
                  >
                    <td className="tabular text-ink/60 px-5 py-3 font-mono text-xs">{a.codigo}</td>
                    <td className="px-3 py-3">
                      <p className="text-ink/85 font-medium">{a.nombre}</p>
                      {a.descripcion ? (
                        <p className="text-ink/45 text-xs">{a.descripcion}</p>
                      ) : null}
                      {!a.activo ? (
                        <p className="text-ink/55 mt-0.5 text-xs">
                          {a.motivo_estado
                            ? `Desactivado${a.estado_cambiado_en ? ` el ${fecha(a.estado_cambiado_en)}` : ''}: ${a.motivo_estado}`
                            : 'Sin motivo registrado.'}
                        </p>
                      ) : null}
                    </td>
                    <td className="text-ink/70 px-3 py-3">{etiquetaDeCategoria(a.categoria)}</td>
                    <td className="text-ink/70 px-3 py-3">{a.unidad}</td>
                    <td className="px-3 py-3">
                      <Chip tone={a.modo_entrega === 'RETORNABLE' ? 'royal' : 'neutral'}>
                        {MODOS_ENTREGA.find((m) => m.valor === a.modo_entrega)?.etiqueta ??
                          a.modo_entrega}
                      </Chip>
                    </td>
                    <td className="tabular text-ink/70 px-3 py-3 text-right">
                      {Number(a.stock_minimo) > 0 ? a.stock_minimo : '—'}
                    </td>
                    <td className="px-3 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          cambiarEstado.reset()
                          setMotivoEstado('')
                          setCambiando(a)
                        }}
                      >
                        {a.activo ? 'Desactivar' : 'Volver a activar'}
                      </Button>
                    </td>
                    <td className="px-5 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Pencil />}
                          aria-label={`Editar ${a.nombre}`}
                          onClick={() => setEditando(a)}
                        />
                        {/* Borrar solo sale si nada lo ha tocado todavía. En
                            cuanto aparece en una orden o un movimiento, la base
                            lo impide y el mensaje dice que se desactive. */}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-danger"
                          icon={<Trash2 />}
                          aria-label={`Borrar ${a.nombre}`}
                          onClick={() => {
                            eliminar.reset()
                            setBorrando(a)
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {borrando ? (
        <Modal
          abierto
          ancho="sm"
          onCerrar={() => setBorrando(null)}
          titulo={`Borrar ${borrando.nombre}`}
          descripcion="Se elimina del todo y no se puede deshacer. Con movimientos, órdenes o documentos no se puede eliminar: se desactiva."
          acciones={
            <>
              <Button variant="ghost" onClick={() => setBorrando(null)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                disabled={eliminar.isPending}
                onClick={async () => {
                  await eliminar.mutateAsync({ id: borrando.id })
                  setBorrando(null)
                }}
              >
                {eliminar.isPending ? 'Borrando…' : 'Borrar de verdad'}
              </Button>
            </>
          }
        >
          {eliminar.error ? <ErrorDeCarga error={eliminar.error} /> : null}
        </Modal>
      ) : null}

      {cambiando ? (
        <Modal
          abierto
          onCerrar={() => setCambiando(null)}
          titulo={
            cambiando.activo ? `Desactivar ${cambiando.nombre}` : `Volver a activar ${cambiando.nombre}`
          }
          descripcion={
            cambiando.activo
              ? 'Deja de verse en el catálogo y en los formularios. Su historia no cambia, y se puede volver a activar desde «Desactivados».'
              : 'Vuelve a verse en el catálogo y en los formularios.'
          }
          acciones={
            <>
              <Button variant="ghost" onClick={() => setCambiando(null)}>
                Cancelar
              </Button>
              <Button
                disabled={cambiarEstado.isPending || motivoEstado.trim().length < 10}
                onClick={async () => {
                  await cambiarEstado.mutateAsync({
                    id: cambiando.id,
                    activo: !cambiando.activo,
                    motivo: motivoEstado,
                  })
                  setCambiando(null)
                }}
              >
                {cambiarEstado.isPending
                  ? 'Guardando…'
                  : cambiando.activo
                    ? 'Desactivar'
                    : 'Volver a activar'}
              </Button>
            </>
          }
        >
          {!cambiando.activo ? (
            <p className="text-ink/60 mb-3 text-sm">
              {cambiando.motivo_estado
                ? `Se desactivó porque: ${cambiando.motivo_estado}`
                : 'Sin motivo registrado.'}
            </p>
          ) : null}
          <Textarea
            maxLength={500}
            label="Motivo"
            rows={3}
            value={motivoEstado}
            onChange={(e) => setMotivoEstado(e.target.value)}
            hint="Queda guardado con su nombre y la fecha. Al menos diez letras."
          />
          {/* Desactivar no pasa siempre: con existencia, o dentro de una
              cotización enviada o de un traslado, la base lo niega y dice por
              qué. */}
          {cambiarEstado.error ? (
            <ErrorDeCarga error={cambiarEstado.error} className="mt-3" />
          ) : null}
        </Modal>
      ) : null}

      {form ? <ModalArticuloNuevo onCerrar={() => setForm(null)} /> : null}

      {gestionando ? <Categorias onCerrar={() => setGestionando(false)} /> : null}

      {editando ? (
        <ModalEditarArticulo articulo={editando} onCerrar={() => setEditando(null)} />
      ) : null}
    </>
  )
}

/* ──────────────────────────────────────────────────── las categorías */

/*
  LAS CATEGORÍAS SE CREAN AQUÍ, NO EN UNA MIGRACIÓN.

  Christopher, 05/10/2026: «necesito poder crear nuevas categorías sin
  necesidad de que sea por código». La lista vive en la tabla
  `categorias_articulo`; las marcadas como del sistema no se eliminan
  —el programa las usa por nombre: el combustible se despacha, el producto
  se vende, los víveres se cocinan— y las creadas aquí solo clasifican.
  Una creada por error se puede eliminar mientras ningún artículo la use.
*/
// Exportada el 08/11/2026: «⚙ Categorías» de la pantalla de inventario nueva
// abre esta misma ventana, sin salir de allí.
export function Categorias({ onCerrar }: { onCerrar: () => void }) {
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      ancho="lg"
      titulo="Categorías del catálogo"
      descripcion="Clasifican los artículos y deciden con qué letras empiezan sus códigos. Las del sistema no se eliminan."
      acciones={<Button onClick={onCerrar}>Listo</Button>}
    >
      <GestionDeCategorias />
    </Modal>
  )
}

/*
  EL CONTENIDO DE «CATEGORÍAS», SIN SU VENTANA (08/11/2026).

  Lo usa también «⚙ Categorías y medidas» de la pantalla principal de
  inventario (fase 4 de «Almacén e Inventario como MGG»), dentro de su pestaña
  «Categorías».
*/
export function GestionDeCategorias() {
  const categorias = useCategoriasDeInventario()
  const crearCategoria = useCrearCategoriaDeArticulo()
  const eliminarCategoria = useEliminarCategoriaDeArticulo()
  const marcarCocina = useMarcarCategoriaDeCocina()

  const [etiqueta, setEtiqueta] = useState('')
  const [prefijo, setPrefijo] = useState('')

  // El prefijo que saldría si no se escribe uno: las tres primeras letras,
  // la misma red que usa la base.
  const prefijoPropuesto = etiqueta
    .toUpperCase()
    .replace(/[ÁÉÍÓÚÜÑ]/g, (l) => 'AEIOUUN'['ÁÉÍÓÚÜÑ'.indexOf(l)])
    .replace(/[^A-Z]/g, '')
    .slice(0, 3)

  const crear = async () => {
    await crearCategoria.mutateAsync({
      etiqueta: etiqueta.trim(),
      prefijo: prefijo.trim() || null,
    })
    setEtiqueta('')
    setPrefijo('')
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
        <Input
          maxLength={60}
          label="Nueva categoría"
          placeholder="Material médico"
          value={etiqueta}
          onChange={(e) => setEtiqueta(e.target.value)}
        />
        <Input
          // La base exige de dos a cuatro letras (08/11/2026).
          solo="letras"
          maxLength={4}
          label="Prefijo"
          placeholder={prefijoPropuesto || 'VIV'}
          hint="Con él empiezan sus códigos."
          value={prefijo}
          onChange={(e) => setPrefijo(e.target.value.toUpperCase())}
        />
        <div className="flex items-start pt-6">
          <Button
            icon={<Plus />}
            disabled={etiqueta.trim().length < 3 || crearCategoria.isPending}
            onClick={() => void crear()}
          >
            {crearCategoria.isPending ? 'Creando…' : 'Crear'}
          </Button>
        </div>
      </div>

      {crearCategoria.error ? <ErrorDeCarga error={crearCategoria.error} /> : null}
      {eliminarCategoria.error ? <ErrorDeCarga error={eliminarCategoria.error} /> : null}
      {marcarCocina.error ? <ErrorDeCarga error={marcarCocina.error} /> : null}

      {categorias.isPending ? <Cargando /> : null}
      {categorias.error ? <ErrorDeCarga error={categorias.error} /> : null}

      <ul className="divide-hairline border-hairline divide-y rounded-card border">
        {(categorias.data ?? []).map((c) => (
          <li key={c.codigo} className="flex items-center gap-3 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-ink/85 text-sm">{c.etiqueta}</p>
              <p className="text-ink/40 font-mono text-xs">{c.codigo}</p>
            </div>
            <span className="tabular text-ink/60 font-mono text-xs">{c.prefijo}-…</span>
            {/*
              La casilla que decide qué puede consumir la cocina: con ella
              marcada, los artículos de la categoría entran a Servir comida y
              a la lista del mercado, y la base los acepta (17/10/2026).
            */}
            <Interruptor
              encendido={c.de_cocina}
              deshabilitado={marcarCocina.isPending}
              onCambio={(v) => marcarCocina.mutate({ codigo: c.codigo, de_cocina: v })}
              etiqueta="Cocina"
            />
            {c.de_sistema ? (
              <Chip tone="neutral">Del sistema</Chip>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
                disabled={eliminarCategoria.isPending}
                onClick={() => eliminarCategoria.mutate(c.codigo)}
              >
                Eliminar
              </Button>
            )}
          </li>
        ))}
      </ul>

      <p className="text-ink/45 text-xs">
        La categoría nueva aparece de inmediato en los formularios y en la planilla de carga. Solo se
        elimina la que ningún artículo usa. El interruptor «Cocina» decide si sus artículos se
        pueden servir en comidas y entran a la lista del mercado.
      </p>
    </div>
  )
}

/**
 * «Nuevo artículo», en su propia ventana (09/11/2026).
 *
 * Vivía dentro del Catálogo, y la pantalla de inventario nueva (la de MGG,
 * `InventarioPrincipal.tsx`) mandaba allí con `?nuevo=1`: al cerrar el
 * formulario quedaba en el módulo viejo. Ahora la pantalla que lo pida lo
 * abre encima de sí misma y, al cerrarlo, sigue donde estaba. El Catálogo lo
 * usa igual.
 */
export function ModalArticuloNuevo({
  onCerrar,
  almacenInicialId = null,
}: {
  onCerrar: () => void
  almacenInicialId?: number | null
}) {
  const { data } = useArticulos(false)
  const { data: unidades } = useUnidades()
  const { data: presentaciones } = usePresentaciones()
  const marcasUsadas = useMemo(
    () =>
      [...new Set((data ?? []).map((a) => a.marca).filter((m): m is string => !!m))].sort((x, y) =>
        x.localeCompare(y, 'es'),
      ),
    [data],
  )
  const crear = useCrearArticulo()
  const crearConExistencia = useCrearArticuloConExistencia()
  const editar = useEditarArticulo()
  /*
    ALTA EN 1 PASO (producto + existencia inicial en el almacén elegido):
    Si el usuario está dentro de un almacén o container (ej. Gobernación),
    viene preseleccionado y todo lo que entre hereda el dueño de ese sitio.
  */
  const guardarFicha = useGuardarFichaDeArticulo()
  const entradaInicial = useRegistrarEntradas()
  const { data: almacenesStock } = useAlmacenes()
  const [ficha, setFicha] = useState(fichaVacia)
  const almacenPredef = useMemo(
    () => (almacenInicialId ? (almacenesStock ?? []).find((a) => a.id === almacenInicialId) ?? null : null),
    [almacenesStock, almacenInicialId],
  )
  const [stockIni, setStockIni] = useState(() => ({
    almacen: almacenInicialId ? String(almacenInicialId) : '',
    cantidad: '',
    costo: '',
    comprobado: false,
    sinValor: false,
  }))
  const [avisoStock, setAvisoStock] = useState<string | null>(null)
  const almacenSel = useMemo(
    () => (stockIni.almacen ? (almacenesStock ?? []).find((a) => String(a.id) === stockIni.almacen) ?? null : null),
    [almacenesStock, stockIni.almacen],
  )
  const esTerceroSinCostoAuto = Boolean(almacenSel && (esAjeno(almacenSel.propietario) || almacenSel.admite_sin_costo))
  const sinValorEfectivo = stockIni.sinValor || (esTerceroSinCostoAuto && !(Number(stockIni.costo) > 0))
  const cantIni = Number(stockIni.cantidad) || 0
  const costoIni = Number(stockIni.costo) || 0
  const stockIncompleto =
    cantIni > 0 && (!stockIni.almacen || (!sinValorEfectivo && (!(costoIni > 0) || !stockIni.comprobado)))
  const categorias = useCategoriasDeInventario()
  const opcionesCategoria = opcionesDeCategoria(categorias.data)
  const prefijoDeCategoria = (codigo: string) =>
    (categorias.data ?? []).find((c) => c.codigo === codigo)?.prefijo
  const renumerar = useRenumerarArticulo()
  const [formAbierto, setForm] = useState<typeof nuevo>(() => ({ ...nuevo }))
  // El formulario siempre está abierto mientras exista la ventana; las cuentas
  // de abajo se escribieron para un `form` que podía ser null.
  const form = formAbierto as typeof nuevo | null

  /*
    La unidad con la que está guardado lo que se está corrigiendo, y si ya se
    movió alguna vez. Las dos solo se piden con el formulario abierto: nadie
    necesita doscientos movimientos para pintar el catálogo.
  */
  const unidadDeAntes = (data ?? []).find((a) => a.id === form?.id)?.unidad

  /*
    LA DENSIDAD, UNA POR MATERIAL.

    Christopher, 16/09/2026: «en los formularios al cargar algo en m3, debe pedir
    directamente su densidad y expresar su conversión». Lo que se mide en M3 o en
    TON no se guarda sin ella —la base tampoco lo acepta—, y cambiar la que ya
    tenía pide motivo, porque los papeles convierten con la del día en que se
    imprimen, también los viejos. Ponerla por primera vez no lo pide.
  */
  const articuloAbierto = (data ?? []).find((a) => a.id === form?.id)
  const densidadDeAntes = articuloAbierto?.densidad_ton_m3 ?? null
  const pideDensidad = form?.unidad === 'M3' || form?.unidad === 'TON'
  const densidadEscrita = Number(form?.densidad_ton_m3)
  const cambiaDensidad =
    !!form?.id &&
    densidadDeAntes !== null &&
    densidadEscrita > 0 &&
    densidadEscrita !== Number(densidadDeAntes)
  const movimientosDelArticulo = useMovimientos(
    { articuloId: form?.id ?? undefined },
    Boolean(form?.id),
  )
  const seHaMovido = (movimientosDelArticulo.data?.length ?? 0) > 0
  /*
    LO QUE EL PANEL DE ABAJO YA DECLARO.

    El modal toma una foto del articulo al abrirse. Si desde el panel se anade o
    se cambia una presentacion, la foto se queda vieja — y «Guardar» la manda de
    vuelta, pisando lo que el panel acababa de escribir. Se leyo la lista aqui
    tambien: react-query la comparte por clave con el panel, asi que no cuesta
    una consulta mas.
  */
  const { data: yaDeclaradas } = usePresentacionesDeArticulo(form?.id ?? null)
  const laDeDefecto = (yaDeclaradas ?? []).find((x) => x.activa && x.por_defecto)

  /*
    La misma consulta que hace el aviso de abajo. React-query la comparte por la
    clave, así que preguntarla aquí no cuesta una llamada de más — y lo que gana
    es que el botón no deje chocar contra la reja de la base para enterarse.
  */
  const parecidos = useArticulosParecidos(
    form?.nombre ?? '',
    form?.id || undefined,
    form?.categoria,
  )
  const hayHomonimo = (parecidos.data ?? []).some((p) => p.es_el_mismo)

  /*
    ¿EL CÓDIGO SIGUE DICIENDO LA CATEGORÍA VIEJA?

    Solo para decidir si se ofrece la renumeración. Quien decide de verdad es la
    base, que además comprueba lo que esta pantalla no puede saber: si el
    artículo ya salió en algún papel.
  */
  const desencaja =
    !!form?.id &&
    !!form.codigo &&
    !!prefijoDeCategoria(form.categoria) &&
    form.codigo.split('-')[0] !== prefijoDeCategoria(form.categoria)

  if (!form) return null
  return (
        <Modal
          abierto
          onCerrar={() => onCerrar()}
          titulo={form.id ? `Corregir ${form.codigo}` : 'Nuevo artículo'}
          descripcion={
            form.id
              ? 'El código no se cambia.'
              : 'Obligatorios: nombre, categoría y unidad.'
          }
          acciones={
            <>
              <Button variant="ghost" onClick={() => onCerrar()}>
                Cancelar
              </Button>
              <Button
                disabled={
                  crear.isPending ||
                  crearConExistencia.isPending ||
                  editar.isPending ||
                  guardarFicha.isPending ||
                  entradaInicial.isPending ||
                  !umbralValido(ficha) ||
                  (!form.id && stockIncompleto) ||
                  !form.nombre ||
                  (hayHomonimo && !form.confirmado) ||
                  (pideDensidad && !(densidadEscrita > 0)) ||
                  (cambiaDensidad && form.motivo_densidad.trim().length < 10)
                }
                onClick={async () => {
                  const datos = {
                    ...form,
                    stock_minimo: Number(form.stock_minimo) || 0,
                    presentacion: laDeDefecto
                      ? laDeDefecto.presentacion
                      : form.presentacion || null,
                    marca: form.marca.trim() || null,
                    numero_parte: form.numero_parte.trim() || null,
                    unidades_por_presentacion: laDeDefecto
                      ? Number(laDeDefecto.unidades)
                      : form.presentacion && Number(form.unidades_por_presentacion) > 0
                        ? Number(form.unidades_por_presentacion)
                        : null,
                    densidad_ton_m3: Number(form.densidad_ton_m3) > 0
                      ? Number(form.densidad_ton_m3)
                      : null,
                    motivo_densidad: cambiaDensidad ? form.motivo_densidad.trim() : null,
                  }
                  if (form.id) {
                    await editar.mutateAsync(datos)
                    onCerrar()
                    return
                  }
                  const fichaData = fichaParaGuardar(ficha)
                  const idAlm = cantIni > 0 ? Number(stockIni.almacen) : null
                  const motivoEntrada = sinValorEfectivo
                    ? `Stock inicial sin costo de compra (${detalleDeDueno(almacenSel?.propietario)})`
                    : 'Stock inicial al dar de alta el producto'
                  try {
                    await crearConExistencia.mutateAsync({
                      ...datos,
                      ...fichaData,
                      almacen_id: idAlm,
                      cantidad: cantIni,
                      costo: sinValorEfectivo ? 0 : costoIni,
                      costo_confirmado: stockIni.comprobado || sinValorEfectivo,
                      sin_valor: sinValorEfectivo,
                      motivo_entrada: motivoEntrada,
                    })
                    onCerrar()
                    return
                  } catch (e) {
                    const msg = e instanceof Error ? e.message : String(e)
                    // Respaldo compatible mientras no se ejecute el SQL del RPC atómico.
                    const faltaRpc =
                      msg.includes('crear_articulo_con_existencia') ||
                      msg.includes('Could not find the function') ||
                      msg.includes('PGRST202')
                    if (!faltaRpc) {
                      setAvisoStock(msg)
                      return
                    }
                  }
                  const id = await crear.mutateAsync(datos)
                  await guardarFicha.mutateAsync({ id, ...fichaData })
                  if (cantIni > 0 && idAlm) {
                    try {
                      await entradaInicial.mutateAsync({
                        almacen_id: idAlm,
                        renglones: [
                          {
                            almacen_id: idAlm,
                            articulo_id: id,
                            cantidad: cantIni,
                            costo: sinValorEfectivo ? 0 : costoIni,
                            moneda: 'USD',
                            confirmado: stockIni.comprobado || sinValorEfectivo,
                            sin_valor: sinValorEfectivo,
                            propietario: almacenSel?.propietario ?? 'LACANTERA',
                          },
                        ],
                        motivo: motivoEntrada,
                        referencia: null,
                      })
                    } catch (e) {
                      setAvisoStock(
                        `El producto quedó creado pero sin stock (${e instanceof Error ? e.message : 'error'}). Cárgale la cantidad con «Movimiento › Entrada».`,
                      )
                      return
                    }
                  }
                  onCerrar()
                }}
              >
                {crear.isPending || crearConExistencia.isPending || editar.isPending ? 'Guardando…' : 'Guardar'}
              </Button>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {/* El codigo dejo de ser obligatorio.
                Lo pidio la lider: quien va a cargar cuarenta repuestos de una
                caja tenia que inventarse cuarenta codigos antes de escribir el
                primer nombre, y lo que sale de ahi son codigos inventados a las
                prisas. Ya se nota en los que hay: junto a REP-FILTRO-A conviven
                TAN-250-HQ, sin el prefijo de su categoria, e INS_HOJA_01 con
                guion bajo.

                Sigue pudiendose escribir: quien tiene una nomenclatura la usa.
                Lo que cambia es que dejarlo vacio ya no es un error. */}
            <Input
              // Sin `solo`: hay códigos con guion bajo (INS_HOJA_01) (08/11/2026).
              maxLength={30}
              label="Código"
              placeholder="Se pone solo"
              disabled={Boolean(form.id)}
              hint={
                form.id
                  ? 'No se cambia.'
                  : 'Vacío, se asigna con el prefijo de su categoría.'
              }
              value={form.codigo}
              onChange={(e) => setForm({ ...form, codigo: e.target.value.toUpperCase() })}
            />
            <div>
              <Input
                maxLength={120}
                label="Nombre"
                value={form.nombre}
                onChange={(e) =>
                  /*
                    Al cambiar el nombre se olvida lo confirmado. Confirmar que
                    «Disco de corte 9» no es «Disco de corte 7» no dice nada
                    sobre el nombre que se escriba después.
                  */
                  setForm({ ...form, nombre: e.target.value, confirmado: false })
                }
              />
              <ParecidosAEste
                nombre={form.nombre}
                excluir={form.id || undefined}
                categoria={form.categoria}
                confirmado={form.confirmado}
                onConfirmar={(v) => setForm((f) => (f ? { ...f, confirmado: v } : f))}
              />
            </div>
            <SelectBuscable
              label="Categoría"
              valor={form.categoria}
              onCambio={(val) =>
                setForm({
                  ...form,
                  categoria: val,
                  inventariable: val !== 'SERVICIO',
                  reparable: ['HERRAMIENTA', 'REPUESTO'].includes(val),
                  modo_entrega: form.id ? form.modo_entrega : modoDe(val),
                })
              }
              opciones={opcionesCategoria}
            />
            {/*
              EL CODIGO NO SIGUE A LA CATEGORIA, PERO PUEDE ALCANZARLA.

              Christopher: «he cambiado de categoria, pero el codigo no actualizo
              hacia la nueva categoria». Que no la siga es deliberado —el codigo es
              la identidad, se imprime en ordenes y guias y se escribe en el
              estante, asi que cambiarlo dejaria esos papeles apuntando a un nombre
              que ya no existe— pero esa razon no existe si el articulo no ha salido
              nunca en ninguno.

              Quien decide es la base, mirando: si dejo rastro rechaza y dice donde.
              Aqui solo se ofrece cuando las tres letras del codigo ya no cuadran con
              la categoria, que es cuando la pregunta tiene sentido.
            */}
            {form.id && desencaja ? (
              <div className="border-hairline rounded-card bg-canvas border border-dashed p-3 sm:col-span-2">
                <p className="text-ink/60 text-xs leading-relaxed">
                  El código empieza por <span className="text-ink/85">{form.codigo.split('-')[0]}</span> y
                  la categoría ya es otra. Se puede corregir mientras no figure en ningún papel.
                </p>
                <Button
                  className="mt-2"
                  size="sm"
                  variant="outline"
                  disabled={renumerar.isPending}
                  onClick={async () => {
                    const nuevo = await renumerar.mutateAsync(form.id!)
                    setForm({ ...form, codigo: nuevo })
                  }}
                >
                  {renumerar.isPending ? 'Renumerando…' : 'Ponerle el código que le toca'}
                </Button>
                {renumerar.error ? <ErrorDeCarga error={renumerar.error} className="mt-2" /> : null}
              </div>
            ) : null}
            <SelectBuscable
              label="Unidad"
              valor={form.unidad}
              onCambio={(val) => setForm({ ...form, unidad: val })}
              opciones={(unidades ?? []).map((u) => ({ valor: u.codigo, etiqueta: u.nombre }))}
            />

            {/*
              CAMBIARLE LA UNIDAD A ALGO QUE YA SE MOVIÓ.

              Christopher, 16/09/2026, con ARENA LAVADA delante —entró en UND y
              salió en M3—: «sí, pero solo avisar». El movimiento guarda la
              unidad del día que se escribió y la existencia suma cantidades sin
              mirarla, así que a partir del cambio ese saldo mezcla dos medidas.

              Avisa y deja pasar, que es lo que se pidió: a veces la unidad de
              verdad cambió y lo que toca después es un conteo. La planilla, en
              cambio, lo niega — y ahí sigue, porque una carga de cien filas no
              se lee renglón a renglón.
            */}
            {/*
              LO QUE SE MIDE DE DOS FORMAS.

              Un metro cúbico de piedra son mil cuatrocientas y pico de
              toneladas, y en la cantera se habla de las dos maneras según con
              quién: el cliente pide metros, la romana pesa toneladas. Con este
              número la pantalla enseña la equivalencia al lado de la
              existencia; sin él se calla, que es lo que hacía —la columna
              estaba vacía en todo el catálogo y nadie tenía dónde escribirla,
              porque hasta el 16/09/2026 solo entraba por la planilla.

              Solo aparece donde significa algo: lo que se mide en volumen o en
              peso. Preguntarle su densidad a un par de botas es ruido.

              Y desde el 16/09 por la tarde es obligatoria ahí, y dice en
              palabras lo que significa: un «1,44» suelto no le dice a quien lo
              escribe si puso toneladas por metro o al revés.
            */}
            {pideDensidad ? (
              <div>
                <Input
                  limite={{ maxEnteros: 2, maxDecimales: 4, sinNegativos: true }}
                  label="Densidad, en toneladas por metro cúbico"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  hint={
                    densidadEnPalabras(form.densidad_ton_m3) ??
                    `Obligatoria: sin ella no se puede expresar en ${form.unidad === 'M3' ? 'toneladas' : 'metros cúbicos'}.`
                  }
                  value={form.densidad_ton_m3}
                  onChange={(e) => setForm({ ...form, densidad_ton_m3: e.target.value })}
                />
                {articuloAbierto?.densidad_cambiada_en ? (
                  <p className="text-ink/45 mt-1 text-xs">
                    Se puso o cambió el {fecha(articuloAbierto.densidad_cambiada_en)}
                    {articuloAbierto.densidad_motivo ? `: «${articuloAbierto.densidad_motivo}»` : ''}.
                  </p>
                ) : null}
              </div>
            ) : null}

            {cambiaDensidad ? (
              <div className="sm:col-span-2">
                <Textarea
                  maxLength={500}
                  label="Motivo"
                  rows={2}
                  value={form.motivo_densidad}
                  onChange={(e) => setForm({ ...form, motivo_densidad: e.target.value })}
                  hint={`Era ${densidadLegible(densidadDeAntes ?? 0)} t/m³. Cambiarla cambia la conversión de todo lo que se imprima desde ahora, también de papeles viejos. Queda con su nombre y la fecha; al menos diez letras.`}
                />
              </div>
            ) : null}

            {form.id && unidadDeAntes && form.unidad !== unidadDeAntes && seHaMovido ? (
              <p className="text-warning -mt-2 text-xs leading-relaxed">
                Atención: ya tiene movimientos anotados en {unidadDeAntes}. Esas cantidades seguirán
                diciendo el número que se escribió, así que la existencia quedará sumando{' '}
                {unidadDeAntes} con {form.unidad}.
              </p>
            ) : null}
            <div>
              <Input
                limite={{ maxDecimales: 4, sinNegativos: true }}
                label="Existencia mínima"
                type="number"
                min="0"
                step="0.01"
                hint="Cero significa que no se controla."
                value={form.stock_minimo}
                onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })}
              />
              <ConversionDeCantidad
                cantidad={form.stock_minimo}
                unidad={form.unidad}
                densidad={form.densidad_ton_m3}
              />
            </div>

            {/*
              CÓMO LLEGA, QUE NO ES CÓMO SE USA.

              La unidad de arriba es lo que la empresa **usa**: litros, kilos,
              metros cúbicos. En eso se lleva la existencia y en eso se
              descuenta el consumo, y eso no cambia.

              Esto de aquí es cómo **llega**: un bulto, un bidón de 20 L, una
              paleta. Una barra de acero llega suelta y se queda en blanco —no
              es un dato que falte, es que no lo tiene—.

              Sirve para pedir y para recibir. El almacén cuenta bultos al
              descargar el camión, y el pedido se hace en litros; sin esta
              equivalencia escrita en algún sitio, cada quien la calcula de
              cabeza y se piden seis veces de más.
            */}
            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
              {/*
                De lista y no escrito a mano. Con el campo libre el mismo envase
                acababa como BIDON, BIDOM y BIDON DE 20, y entonces ninguna
                consulta los junta: ni la que dice cuánto se compró en bidones,
                ni la que busca lo que llega en paletas.

                Y la medida no va aquí. «BIDON DE 20 L» sería texto libre otra
                vez, con un desplegable delante: esto dice BIDON y cuántos
                litros trae lo dice el campo de al lado, que es donde se puede
                contar.
              */}
              <Select
                label="Presentación"
                vacio="Suelto, sin empaque"
                /*
                  Cuando el panel de abajo ya lleva las formas, estos dos campos
                  se apagan en vez de competir con el: dos sitios que escriben lo
                  mismo es como se pierde un cambio.
                */
                disabled={Boolean(laDeDefecto)}
                hint={
                  laDeDefecto
                    ? 'Las formas de contarlo se llevan abajo, en «Otras formas de contarlo».'
                    : undefined
                }
                value={laDeDefecto ? laDeDefecto.presentacion : form.presentacion}
                onChange={(e) =>
                  setForm({
                    ...form,
                    presentacion: e.target.value,
                    // Al quitar la presentación se va con ella lo que traía:
                    // «6 por nada» no significa nada, y la base lo rechaza.
                    unidades_por_presentacion: e.target.value
                      ? form.unidades_por_presentacion
                      : '',
                  })
                }
                opciones={(presentaciones ?? []).map((p) => ({
                  valor: p.codigo,
                  etiqueta: p.nombre,
                }))}
              />
              <Input
                limite={{ maxDecimales: 4, sinNegativos: true }}
                label="Unidades por presentación"
                type="number"
                min="0"
                step="0.0001"
                inputMode="decimal"
                disabled={Boolean(laDeDefecto) || !form.presentacion}
                hint={
                  laDeDefecto
                    ? 'Se corrige abajo, en «Otras formas de contarlo».'
                    : form.presentacion
                      ? `Lo que trae ${unNombre(presentaciones, form.presentacion)}.`
                      : 'Primero indique cómo llega.'
                }
                value={
                  laDeDefecto
                    ? String(Number(laDeDefecto.unidades))
                    : form.unidades_por_presentacion
                }
                onChange={(e) =>
                  setForm({ ...form, unidades_por_presentacion: e.target.value })
                }
              />
            </div>

            {/*
              Y LAS DEMAS FORMAS DE CONTARLO, cuando el articulo ya existe.

              Una presentacion cuelga de un articulo, y mientras el articulo no
              existe no hay de donde colgarla. Al crear se declara la primera con
              los dos campos de arriba; desde aqui se anaden las otras.
            */}
            {form.id ? (
              <div className="sm:col-span-2">
                {/*
                  LA UNIDAD QUE SE LE PASA ES LA GUARDADA, NO LA DEL FORMULARIO.

                  El panel escribe contra la base al pulsar «Añadir», sin esperar
                  a que se guarde la ficha. Si arriba se acaba de cambiar la
                  unidad de PAR a UND y no se ha guardado, el rótulo decía
                  «Cuántas UND trae» mientras el factor quedaba almacenado contra
                  PAR — la etiqueta prometiendo una cosa y el dato siendo otra.
                */}
                <OtrasPresentaciones
                  articuloId={form.id}
                  unidad={
                    (data ?? []).find((a) => a.id === form.id)?.unidad ?? form.unidad
                  }
                />
              </div>
            ) : null}

            {/*
              LO QUE IDENTIFICA AL PRODUCTO, Y NO ESTABA EN NINGUNA PARTE.

              Lo pidió Christopher: «no se está apreciando dónde ingresar la
              marca, serial, etc.». Estaba yendo a parar a la descripción, que
              es el cajón de lo que no tiene campo — y de ahí no se puede
              buscar ni comparar.

              La marca es libre pero ofrece las ya usadas: una lista cerrada de
              marcas envejece mal, cada compra puede traer una nueva, pero
              dejarla a pelo produce MOTUL, Motul y Motul S.A.

              El número de parte no tiene lista posible: es distinto en cada
              producto. Es lo que se le dice al proveedor cuando el nombre no
              basta para que mande la pieza correcta.
            */}
            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
              <Input
                maxLength={60}
                label="Marca"
                list="marcas-usadas"
                placeholder="Motul, Komatsu…"
                hint="Se ofrecen las que ya se han usado."
                value={form.marca}
                onChange={(e) => setForm({ ...form, marca: e.target.value })}
              />
              <datalist id="marcas-usadas">
                {marcasUsadas.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
              <Input
                // Sin `solo`: las referencias de fábrica llevan puntos y barras (08/11/2026).
                maxLength={40}
                label="N° de parte o serial"
                placeholder="La referencia del fabricante"
                value={form.numero_parte}
                onChange={(e) => setForm({ ...form, numero_parte: e.target.value })}
              />
            </div>

            {!form.id ? <CamposFichaMgg className="sm:col-span-2" valor={ficha} onCambio={setFicha} /> : null}

            {!form.id ? (
              <div className="sm:col-span-2">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-ink/55 text-xs font-semibold tracking-wide uppercase">
                    Stock inicial (1 solo paso)
                  </span>
                  {almacenSel ? <DeQuienEs propietario={almacenSel.propietario} /> : null}
                </div>
                {almacenPredef && stockIni.almacen === String(almacenPredef.id) ? (
                  <p className="text-ink/65 mb-2 text-xs">
                    Preseleccionado por el sitio activo: <strong>{almacenPredef.nombre}</strong>. Todo lo ingresado aquí
                    pertenecerá a <strong>{detalleDeDueno(almacenPredef.propietario)}</strong>.
                  </p>
                ) : null}
                <div className="grid gap-4 sm:grid-cols-3">
                  <SelectBuscable
                    label="Almacén / Taller / Container"
                    vacio="Elegir…"
                    valor={stockIni.almacen}
                    onCambio={(v) => setStockIni({ ...stockIni, almacen: v, comprobado: false, sinValor: false })}
                    opciones={(almacenesStock ?? []).map((a) => ({
                      valor: String(a.id),
                      codigo: a.codigo,
                      nombre: a.nombre,
                      detalle: [
                        esContainer(a.tipo) ? 'Container' : a.tipo === 'TALLER' ? 'Taller' : null,
                        detalleDeDueno(a.propietario),
                      ]
                        .filter(Boolean)
                        .join(' · '),
                    }))}
                  />
                  <Input
                    limite={{ maxDecimales: 4, sinNegativos: true }}
                    label="¿Cuánto hay?"
                    type="number"
                    inputMode="decimal"
                    placeholder="0"
                    hint="Si no hay nada todavía, déjalo vacío."
                    value={stockIni.cantidad}
                    onChange={(e) => setStockIni({ ...stockIni, cantidad: e.target.value, comprobado: false })}
                  />
                  <Input
                    limite={{ maxDecimales: 4, sinNegativos: true }}
                    label={`Costo c/u (USD)${cantIni > 0 && !sinValorEfectivo ? ' *' : ''}`}
                    type="number"
                    inputMode="decimal"
                    disabled={stockIni.sinValor}
                    placeholder={sinValorEfectivo ? 'Sin costo' : cantIni > 0 ? 'Obligatorio' : '0'}
                    value={stockIni.sinValor ? '' : stockIni.costo}
                    onChange={(e) => setStockIni({ ...stockIni, costo: e.target.value, comprobado: false })}
                  />
                </div>
                {cantIni > 0 && stockIni.almacen ? (
                  <div className="mt-2 space-y-1.5">
                    {almacenSel ? (
                      <p className="text-ink/60 text-xs">
                        Dueño asignado al ingresar:{' '}
                        <strong>{detalleDeDueno(almacenSel.propietario)}</strong>.
                      </p>
                    ) : null}
                    <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        className="accent-royal-600 size-3.5"
                        checked={sinValorEfectivo}
                        onChange={(e) =>
                          setStockIni({
                            ...stockIni,
                            sinValor: e.target.checked,
                            costo: e.target.checked ? '' : stockIni.costo,
                            comprobado: false,
                          })
                        }
                      />
                      Ingresar sin costo de compra (material de tercero, Gobernación o donado)
                    </label>
                    {!sinValorEfectivo && costoIni > 0 ? (
                      <label className="text-ink/70 flex cursor-pointer items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          className="accent-royal-600 size-4"
                          checked={stockIni.comprobado}
                          onChange={(e) => setStockIni({ ...stockIni, comprobado: e.target.checked })}
                        />
                        Comprobé el costo: {cantIni} {form.unidad || ''} a {costoIni} USD c/u. Es la referencia de lo
                        que entre después.
                      </label>
                    ) : null}
                  </div>
                ) : null}
                {avisoStock ? <p className="text-danger mt-2 text-sm">{avisoStock}</p> : null}
              </div>
            ) : null}

            {/* Lo que faltaba: el formulario no decía si esto se le puede
                entregar a alguien, y por eso Asignaciones ofrecía gasolina
                «hasta que la devuelva». */}
            <SelectBuscable
              label="Modo de entrega"
              className="sm:col-span-2"
              hint={MODOS_ENTREGA.find((m) => m.valor === form.modo_entrega)?.ayuda}
              valor={form.modo_entrega}
              onCambio={(val) => setForm({ ...form, modo_entrega: val })}
              opciones={MODOS_ENTREGA.map((m) => ({ valor: m.valor, etiqueta: m.etiqueta }))}
            />
          </div>

          <Textarea
            maxLength={500}
            label="Descripción"
            className="mt-4"
            rows={2}
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          />

          {/*
            LAS DOS CASILLAS DICEN QUÉ PASA EN CADA POSICIÓN, Y NO CAMBIAN AL MARCARLAS.

            Antes la del taller enseñaba un paréntesis que seguía a la casilla:
            apagada, el renglón decía «Se puede mandar al taller (se gasta, no se
            repara)», que afirma y niega en la misma línea, y se leía como la
            definición del rótulo. Y esta no tenía ayuda: «Entra al inventario»,
            dentro de Inventario, no distinguía nada. Lo que de verdad decide es si
            al artículo se le cuentan existencias, y eso es lo que dice ahora —con
            lo que deja de hacer sin ellas, leído en las pantallas y en las funciones
            de la base—.
          */}
          <div className="mt-4">
            <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-sm select-none">
              <input
                type="checkbox"
                className="accent-royal-600 size-4"
                disabled={form.categoria === 'SERVICIO'}
                checked={form.inventariable}
                onChange={(e) => setForm({ ...form, inventariable: e.target.checked })}
              />
              Lleva existencias
            </label>
            <p className="text-ink/50 mt-1 pl-6 text-xs">
              {form.categoria === 'SERVICIO'
                ? 'Un servicio no lleva existencias.'
                : 'Marcada, el sistema cuenta cuánto hay en cada almacén. Sin marcar, se compra y se vende igual, pero no recibe entradas, no se traslada y no se descuenta al despachar.'}
            </p>
          </div>

          {/*
            Lo pidio Christopher viendo el selector del taller lleno de aceite de
            motor y arena lavada: «no podemos mandar al taller a reparar un pote
            de aceite, por lo tanto al crear un articulo se debe especificar si
            es o no apto para enviar al taller».

            Viene marcada sola segun la categoria porque para la mayoria la
            respuesta es evidente, y se puede corregir: la casilla esta para el
            caso raro, no para hacer pensar en cada alta.
          */}
          <div className="mt-3">
            <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-sm select-none">
              <input
                type="checkbox"
                className="accent-royal-600 size-4"
                disabled={!form.inventariable}
                checked={form.reparable}
                onChange={(e) => setForm({ ...form, reparable: e.target.checked })}
              />
              Se puede mandar al taller
            </label>
            <p className="text-ink/50 mt-1 pl-6 text-xs">
              Marcada, va al taller y vuelve arreglado. Sin marcar, se gasta y no se repara.
            </p>
          </div>

          {/*
            DE QUIÉN ES NO SE PREGUNTA AQUÍ, Y HAY QUE DECIRLO.

            Christopher: «lo que sea de la gobernación debe de ser visiblemente
            diferente o diferenciable de lo que pertenezca a la cantera. Así
            mismo en la opción de darle entrada o formulario para crear el item».

            En la entrada sí se decide —el almacén de destino dice de quién será
            lo que entre— pero en el ALTA DEL ARTÍCULO no puede decidirse, y el
            motivo es el que sostiene todo el modelo: veinte sillas pueden ser
            ocho de la gobernación y doce compradas. Un dueño en la ficha del
            artículo obligaría a inventar dos sillas distintas, y a partir de ahí
            nadie podría preguntar cuántas sillas hay.

            Callarlo sería peor que no tenerlo: quien viene buscando el campo se
            va creyendo que el sistema no distingue. Así que se dice dónde está.
          */}
          {form.inventariable ? (
            <p className="border-hairline text-ink/55 mt-4 rounded-lg border border-dashed px-3 py-2 text-xs leading-relaxed">
              <span className="text-ink/75 font-medium">Propiedad ligada al almacén.</span>{' '}
              {cantIni > 0 && almacenSel
                ? `Al guardar, la existencia inicial ingresará a nombre de ${detalleDeDueno(almacenSel.propietario)}.`
                : 'Al ingresar existencia en cualquier almacén o container, el stock hereda automáticamente el dueño de ese sitio.'}{' '}
              <Link
                to="/app/inventario/duenos"
                className="text-royal-700 dark:text-royal-300 underline underline-offset-2"
              >
                Administrar dueños
              </Link>
              .
            </p>
          ) : null}

          {crear.error ? <ErrorDeCarga error={crear.error} className="mt-4" /> : null}
          {/* Corregir también puede fallar —un homónimo, la densidad sin motivo—
              y el mensaje no se enseñaba: el modal se quedaba abierto sin decir
              por qué. */}
          {editar.error ? <ErrorDeCarga error={editar.error} className="mt-4" /> : null}
        </Modal>
  )
}
