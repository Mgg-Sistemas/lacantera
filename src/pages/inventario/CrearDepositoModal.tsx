import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { SelectBuscable } from '@/components/ui/SelectBuscable'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { useGuardarAlmacen, usePropietarios } from '@/lib/api/inventario'
import type { Almacen } from '@/lib/api/inventario'
import { useEmpleados } from '@/lib/api/nomina'
import { toast } from '@/lib/avisosFlotantes'
import { iconoDeposito, normalizarSlug } from './depositos'

type TipoDepositoRapido = 'ALMACEN' | 'CONTAINER' | 'PATIO' | 'TALLER'

interface Props {
  abierto: boolean
  onCerrar: () => void
  onCreado: (id: number, nombre: string, tipo: string) => void
  existentes: Almacen[]
  tipoInicial?: TipoDepositoRapido
}

/**
 * Crear depósito o Container directamente desde Inventario (estilo Golden Touch).
 *
 * Permite crear un depósito operativo (Almacén, Patio, Taller) o un CONTAINER.
 * Los Containers operan como depósitos independientes (entradas, salidas,
 * traslados y vista de teléfono), pero NO suman al valor $ del inventario general.
 */
export function CrearDepositoModal({
  abierto,
  onCerrar,
  onCreado,
  existentes,
  tipoInicial = 'ALMACEN',
}: Props) {
  const guardar = useGuardarAlmacen()
  const { data: propietarios } = usePropietarios()
  const { data: empleados } = useEmpleados(true)

  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState<TipoDepositoRapido>(tipoInicial)
  const [ubicacion, setUbicacion] = useState('')
  const [propietario, setPropietario] = useState('LACANTERA')
  const [responsableId, setResponsableId] = useState('')
  const [errorLocal, setErrorLocal] = useState<string | null>(null)

  if (!abierto) return null

  const esContainer = tipo === 'CONTAINER'
  const icono = iconoDeposito(nombre || (esContainer ? 'container' : 'deposito'), tipo)

  async function handleGuardar() {
    const n = nombre.trim()
    if (n.length < 2) {
      setErrorLocal('El nombre del depósito debe tener al menos 2 caracteres.')
      return
    }
    const slug = normalizarSlug(n)
    if (existentes.some((a) => normalizarSlug(a.nombre) === slug)) {
      setErrorLocal(`Ya existe un depósito o container llamado «${n}».`)
      return
    }

    setErrorLocal(null)
    try {
      const id = await guardar.mutateAsync({
        codigo: '',
        nombre: n,
        tipo,
        ubicacion: ubicacion.trim() || null,
        recibe_compras: false,
        activo: true,
        propietario: propietario || 'LACANTERA',
        responsable_id: responsableId ? Number(responsableId) : null,
      })
      toast(
        esContainer
          ? `Container «${n}» creado (no suma al valor $ del inventario general).`
          : `Depósito «${n}» creado con éxito.`,
        'success',
      )
      onCreado(id, n, tipo)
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
      titulo={esContainer ? '🚢 Crear nuevo Container' : '➕ Crear nuevo depósito'}
      descripcion={
        esContainer
          ? 'Un Container funciona como depósito independiente con su propio stock, traslados y vista para teléfono, pero NO suma al valor $ del inventario general.'
          : 'Crea un depósito independiente con su propio stock, existencias, traslados y vista para teléfono.'
      }
      acciones={
        <>
          <Button variant="ghost" onClick={onCerrar} disabled={guardar.isPending}>
            Cancelar
          </Button>
          <Button disabled={guardar.isPending || nombre.trim().length < 2} onClick={() => void handleGuardar()}>
            {guardar.isPending ? 'Creando…' : esContainer ? 'Crear Container' : 'Crear depósito'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errorLocal ? (
          <div className="border-danger/35 bg-danger-soft text-danger rounded-card border px-3.5 py-2.5 text-sm">
            ⚠ {errorLocal}
          </div>
        ) : null}
        {guardar.error ? <ErrorDeCarga error={guardar.error} /> : null}

        {/* Selector rápido Depósito vs Container */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setTipo('ALMACEN')
              setErrorLocal(null)
            }}
            className={`rounded-card border px-3.5 py-3 text-left transition-colors ${
              !esContainer
                ? 'border-royal-600 bg-royal-600/8 text-ink/90'
                : 'border-hairline hover:bg-ink/3 text-ink/65'
            }`}
          >
            <p className="text-sm font-semibold">📦 Depósito general</p>
            <p className="text-ink/55 mt-0.5 text-xs">Almacén, patio o taller. Suma al valor $ del inventario general.</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo('CONTAINER')
              setErrorLocal(null)
            }}
            className={`rounded-card border px-3.5 py-3 text-left transition-colors ${
              esContainer
                ? 'border-warning bg-warning-soft text-ink/90'
                : 'border-hairline hover:bg-ink/3 text-ink/65'
            }`}
          >
            <p className="text-sm font-semibold">🚢 Container</p>
            <p className="text-ink/60 mt-0.5 text-xs">Stock independiente. NO suma al valor $ del inventario general.</p>
          </button>
        </div>

        {esContainer ? (
          <div className="border-warning/40 bg-warning-soft text-ink/80 rounded-card border px-3.5 py-2.5 text-xs">
            <strong>Regla de Container:</strong> sus entradas, existencias y valor se consultan dentro del propio
            Container, pero <strong>quedan excluidos del valor $ del inventario general</strong>, del tablero y del panel.
          </div>
        ) : null}

        <div className="flex items-end gap-2.5">
          <span className="pb-2 text-2xl leading-none" aria-hidden>
            {icono}
          </span>
          <div className="flex-1">
            <Input
              label={esContainer ? 'Nombre del Container *' : 'Nombre del depósito *'}
              maxLength={120}
              placeholder={
                esContainer
                  ? 'Ej. Container 1, Container Repuestos, Container Obra...'
                  : 'Ej. Depósito Mina, Depósito Reutilizables, Depósito Herramientas...'
              }
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value)
                setErrorLocal(null)
              }}
              autoFocus
            />
          </div>
        </div>

        {!esContainer ? (
          <Select
            label="Tipo de depósito"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoDepositoRapido)}
            opciones={[
              { valor: 'ALMACEN', etiqueta: 'Almacén / Depósito' },
              { valor: 'PATIO', etiqueta: 'Patio de material' },
              { valor: 'TALLER', etiqueta: 'Taller' },
            ]}
          />
        ) : null}

        <Input
          label="Ubicación física (opcional)"
          maxLength={120}
          placeholder={esContainer ? 'Ej. Patio Norte, Zona de Carga, Container #2...' : 'Ej. Galpón 2, Patio Principal...'}
          value={ubicacion}
          onChange={(e) => setUbicacion(e.target.value)}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          {(propietarios ?? []).length > 1 ? (
            <Select
              label="Dueño"
              value={propietario}
              onChange={(e) => setPropietario(e.target.value)}
              opciones={(propietarios ?? []).map((d) => ({ valor: d.codigo, etiqueta: d.nombre }))}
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
      </div>
    </Modal>
  )
}
