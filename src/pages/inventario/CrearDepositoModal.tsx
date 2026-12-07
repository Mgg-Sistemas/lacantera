import { useState } from 'react'
import { Landmark, Warehouse } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { useGuardarAlmacen, usePropietarios } from '@/lib/api/inventario'
import type { Almacen } from '@/lib/api/inventario'
import { useEmpleados } from '@/lib/api/nomina'
import { esAjeno } from '@/lib/deQuien'
import { toast } from '@/lib/avisosFlotantes'
import { normalizarSlug } from './depositos'

type TipoDepositoRapido = 'ALMACEN' | 'CONTAINER' | 'PATIO' | 'TALLER'

interface Props {
  abierto: boolean
  onCerrar: () => void
  onCreado: (id: number, nombre: string, tipo: string) => void
  existentes: Almacen[]
  tipoInicial?: TipoDepositoRapido
  almacenEditar?: Almacen | null
}

/**
 * Crear o editar un almacén, patio, taller o container directamente desde Inventario con diseño Tierra
 * y selección explícita del Dueño del material (La Cantera vs Gobernación / terceros).
 */
export function CrearDepositoModal({
  abierto,
  onCerrar,
  onCreado,
  existentes,
  tipoInicial = 'ALMACEN',
  almacenEditar = null,
}: Props) {
  const guardar = useGuardarAlmacen()
  const { data: propietarios } = usePropietarios()
  const { data: empleados } = useEmpleados(true)

  const editando = Boolean(almacenEditar?.id)
  const [codigo, setCodigo] = useState(almacenEditar?.codigo ?? '')
  const [nombre, setNombre] = useState(almacenEditar?.nombre ?? '')
  const [tipo, setTipo] = useState<TipoDepositoRapido>(
    ((almacenEditar?.tipo as TipoDepositoRapido | undefined) ?? tipoInicial),
  )
  const [ubicacion, setUbicacion] = useState(almacenEditar?.ubicacion ?? '')
  const [propietario, setPropietario] = useState(almacenEditar?.propietario ?? 'LACANTERA')
  const [responsableId, setResponsableId] = useState(
    almacenEditar?.responsable_id ? String(almacenEditar.responsable_id) : '',
  )
  const [recibeCompras, setRecibeCompras] = useState(almacenEditar?.recibe_compras ?? false)
  const [activo, setActivo] = useState(almacenEditar?.activo ?? true)
  const [errorLocal, setErrorLocal] = useState<string | null>(null)

  if (!abierto) return null

  const esContainer = tipo === 'CONTAINER'
  const esTercero = esAjeno(propietario)

  async function handleGuardar() {
    const n = nombre.trim()
    if (n.length < 2) {
      setErrorLocal('El nombre del almacén debe tener al menos 2 caracteres.')
      return
    }
    if (editando && codigo.trim().length < 2) {
      setErrorLocal('El código debe tener al menos 2 caracteres.')
      return
    }
    const slug = normalizarSlug(n)
    if (existentes.some((a) => a.id !== almacenEditar?.id && normalizarSlug(a.nombre) === slug)) {
      setErrorLocal(`Ya existe un almacén o container llamado «${n}».`)
      return
    }

    setErrorLocal(null)
    try {
      const id = await guardar.mutateAsync({
        ...(almacenEditar ? { id: almacenEditar.id } : {}),
        codigo: editando ? codigo.trim().toUpperCase() : '',
        nombre: n,
        tipo,
        ubicacion: ubicacion.trim() || null,
        recibe_compras: recibeCompras,
        activo,
        capacidad: null,
        trabajos_a_la_vez: tipo === 'TALLER' ? almacenEditar?.trabajos_a_la_vez ?? null : null,
        propietario: propietario || 'LACANTERA',
        responsable_id: responsableId ? Number(responsableId) : null,
      })
      toast(
        editando
          ? `Sitio «${n}» actualizado.`
          : esTercero
            ? `Sitio «${n}» creado bajo custodia de terceros (independiente de La Cantera).`
            : `Sitio «${n}» creado con éxito.`,
        'success',
      )
      onCreado(almacenEditar?.id ?? id, n, tipo)
      onCerrar()
    } catch {
      // El error de la mutación se muestra abajo con <ErrorDeCarga />.
    }
  }

  return (
    <Modal
      abierto
      ancho="md"
      onCerrar={onCerrar}
      titulo={editando ? `Editar · ${almacenEditar?.nombre ?? 'sitio'}` : 'Nuevo almacén o container'}
      descripcion={
        editando
          ? 'Actualiza nombre, código, tipo, dueño del material o responsable de este sitio.'
          : 'Crea un almacén, patio o container independiente. Asigna el dueño para separar material propio de inventario de terceros (ej. Gobernación).'
      }
      acciones={
        <>
          <Button variant="ghost" onClick={onCerrar} disabled={guardar.isPending}>
            Cancelar
          </Button>
          <Button
            disabled={guardar.isPending || nombre.trim().length < 2 || (editando && codigo.trim().length < 2)}
            onClick={() => void handleGuardar()}
          >
            {guardar.isPending ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear sitio'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errorLocal ? (
          <div className="border-danger/35 bg-danger-soft text-danger rounded-card border px-3.5 py-2.5 text-sm">
            {errorLocal}
          </div>
        ) : null}
        {guardar.error ? <ErrorDeCarga error={guardar.error} /> : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-1.5">
          <span className="text-ink/55 text-xs font-semibold tracking-wide uppercase">
            Tipo de sitio
          </span>
          {!editando ? (
            <span
              className="border-hairline bg-canvas text-ink/70 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs select-none"
              title="El código interno se genera automáticamente al guardar según el tipo."
            >
              <span className="text-ink/45">Código automático:</span>
              <strong className="font-mono text-ink/90">
                {(tipo || 'ALM').slice(0, 3).toUpperCase()}-…
              </strong>
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setTipo((actual) => (actual === 'CONTAINER' ? 'ALMACEN' : actual))
              setErrorLocal(null)
            }}
            className={`rounded-card border px-3.5 py-3 text-left transition-colors ${
              !esContainer
                ? 'border-royal-600 bg-royal-600/8 text-ink/90'
                : 'border-hairline hover:bg-ink/3 text-ink/65'
            }`}
          >
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Warehouse className="text-royal-600 size-4" />
              Almacén / Patio
            </p>
            <p className="text-ink/55 mt-1 text-xs">
              Almacén, patio o taller operativo con su propio stock y responsable.
            </p>
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo('CONTAINER')
              setErrorLocal(null)
            }}
            className={`rounded-card border px-3.5 py-3 text-left transition-colors ${
              esContainer
                ? 'border-royal-600 bg-royal-600/8 text-ink/90'
                : 'border-hairline hover:bg-ink/3 text-ink/65'
            }`}
          >
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Landmark className="text-warning size-4" />
              Container
            </p>
            <p className="text-ink/55 mt-1 text-xs">
              Contenedor físico con stock y reportes propios; aislado si pertenece a terceros.
            </p>
          </button>
        </div>

        <div className={editando ? 'grid gap-3 sm:grid-cols-[10rem_1fr]' : undefined}>
          {editando ? (
            <Input
              label="Código *"
              maxLength={20}
              value={codigo}
              onChange={(e) => {
                setCodigo(e.target.value.toUpperCase())
                setErrorLocal(null)
              }}
            />
          ) : null}
          <Input
            label={esContainer ? 'Nombre del container *' : 'Nombre del almacén *'}
            maxLength={120}
            placeholder={
              esContainer
                ? 'Ej. Container Gobernación, Container Filtros...'
                : 'Ej. Almacén Obra Norte, Patio de Repuestos...'
            }
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value)
              setErrorLocal(null)
            }}
            autoFocus
          />
        </div>

        {!esContainer ? (
          <SelectBuscable
            label="Tipo de sitio"
            valor={tipo}
            onCambio={(v) => setTipo((v || 'ALMACEN') as TipoDepositoRapido)}
            opciones={[
              { valor: 'ALMACEN', etiqueta: 'Almacén / Depósito' },
              { valor: 'PATIO', etiqueta: 'Patio de material' },
              { valor: 'TALLER', etiqueta: 'Taller' },
            ]}
          />
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          {(propietarios ?? []).length > 1 ? (
            <SelectBuscable
              label="Dueño del material"
              valor={propietario}
              onCambio={(v) => setPropietario(v || 'LACANTERA')}
              hint="Elige «Gobernación» para mantener sus ítems e informes aparte."
              opciones={(propietarios ?? []).map((d) => ({
                valor: d.codigo,
                nombre: d.nombre,
                detalle: d.es_la_casa ? 'Propio (La Cantera)' : 'De terceros (independiente)',
              }))}
            />
          ) : null}
          <SelectBuscable
            label="Responsable (opcional)"
            vacio="Sin asignar"
            valor={responsableId}
            onCambio={setResponsableId}
            opciones={(empleados ?? []).map((e) => ({
              valor: String(e.id),
              codigo: e.ficha,
              nombre: `${e.nombres} ${e.apellidos}`,
              detalle: e.cargo,
            }))}
          />
        </div>

        {esTercero ? (
          <div className="border-warning/35 bg-warning-soft text-ink/85 rounded-card border px-3.5 py-2.5 text-xs leading-relaxed">
            <strong>Inventario de terceros:</strong> las existencias, entradas, salidas y reportes de este sitio quedan aislados de los almacenes propios de La Cantera.
          </div>
        ) : null}

        <Input
          label="Ubicación física (opcional)"
          maxLength={120}
          placeholder="Ej. Área Gobernación, Patio Principal..."
          value={ubicacion}
          onChange={(e) => setUbicacion(e.target.value)}
        />

        {editando ? (
          <div className="space-y-2 border-t border-hairline pt-3">
            <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-xs select-none">
              <input
                type="checkbox"
                className="accent-royal-600 size-3.5"
                checked={recibeCompras}
                onChange={(e) => setRecibeCompras(e.target.checked)}
              />
              Es el almacén propuesto al recibir una compra
            </label>
            <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-xs select-none">
              <input
                type="checkbox"
                className="accent-royal-600 size-3.5"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
              />
              Sitio activo
            </label>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}
