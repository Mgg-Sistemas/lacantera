import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { MODALIDADES_ENTREGA, type ModalidadEntrega } from '@/shared/lib/types'
import { useAlmacenes } from '@/lib/api/inventario'
import { useConfirmarRetiroOc, useReelegirModalidadEntregaOc, type EventoHistorial, type Orden } from '@/lib/api/pedidos'
import { fechaHoraVE, money } from '@/lib/pedidos'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'

export const RETIROS_MOTORIZADO = {
  motocarga: 'MOTOCARGA',
  moto_delivery: 'MOTO DELIVERY',
} as const

export type RetiroMotorizado = keyof typeof RETIROS_MOTORIZADO

export function claveRetiroMotorizado(historial?: EventoHistorial[] | null): RetiroMotorizado | null {
  const ev = historial
    ?.slice()
    .reverse()
    .find((e) => e.evento === 'retiro_confirmado' || e.evento === 'modalidad_cambiada')
  const tipo = (ev as (EventoHistorial & { retiro_motorizado?: string | null }) | undefined)?.retiro_motorizado
  return tipo === 'motocarga' || tipo === 'moto_delivery' ? tipo : null
}

export function etiquetaRetiroMotorizado(historial?: EventoHistorial[] | null): string | undefined {
  const k = claveRetiroMotorizado(historial)
  return k ? RETIROS_MOTORIZADO[k] : undefined
}

export function esperaRetiro(
  o: Pick<Orden, 'estado' | 'clase' | 'oc_codigo' | 'recibida_en' | 'retiro_confirmado_en'>,
): boolean {
  return (
    (o.estado === 'por_recibir' || o.estado === 'pagada') &&
    o.clase !== 'servicio' &&
    !!o.oc_codigo &&
    !o.recibida_en &&
    !o.retiro_confirmado_en
  )
}

export function mensajeConfirmarRetiroWhatsapp(args: {
  orden: Orden
  proveedorNombre: string
  proveedorDireccion?: string | null
  almacenNombre: string
  modalidad: ModalidadEntrega
  empresaNombre: string
  confirmadoPor?: string | null
  retiroMotorizado?: RetiroMotorizado | null
}): string {
  const {
    orden,
    proveedorNombre,
    proveedorDireccion,
    almacenNombre,
    modalidad,
    empresaNombre,
    confirmadoPor,
    retiroMotorizado,
  } = args
  const modLabel = MODALIDADES_ENTREGA.find((x) => x.key === modalidad)?.label ?? 'Delivery'
  const motoLabel =
    modalidad === 'delivery'
      ? retiroMotorizado
        ? RETIROS_MOTORIZADO[retiroMotorizado]
        : etiquetaRetiroMotorizado(orden.historial)
      : undefined
  const deliveryTexto = motoLabel ? `${modLabel} · ${motoLabel}` : modLabel
  const sep = '━━━━━━━━━━━━━━━━━━━━━━━━'
  const L: string[] = [
    `*CONFIRMAR RETIRO - ${deliveryTexto.toUpperCase()}*`,
    sep,
    '',
    `🔹 *ORDEN:* ${orden.oc_codigo ?? orden.codigo}`,
    `🏭 *Proveedor:* ${proveedorNombre || '—'}`,
  ]
  if (proveedorDireccion?.trim()) L.push(`📍 *Dirección:* ${proveedorDireccion.trim()}`)
  L.push(orden.urgente ? '🚨 *Requerimiento:* URGENTE' : '🟢 *Requerimiento:* Normal')
  L.push(`🚚 *Entrega:* ${deliveryTexto}`)
  if (modalidad === 'carga_pesada') L.push('🚛 *CARGA PESADA*')
  const solicita = [orden.solicitante_nombre?.trim(), orden.unidad_solicitante?.trim()].filter(Boolean).join(' · ')
  if (solicita) L.push(`👤 *Solicita:* ${solicita}`)
  if (almacenNombre.trim()) L.push(`🏬 *Entregar en:* ${almacenNombre.trim()}`)
  if (orden.finalidad?.trim() || orden.motivo?.trim()) L.push(`📝 *Detalle:* ${(orden.finalidad || orden.motivo || '').trim()}`)
  if (orden.notas?.trim()) L.push(`📌 *Nota:* ${orden.notas.trim()}`)
  L.push(`💵 *Total:* ${money(orden.total)}`)
  L.push('', '📦 *Productos:* Revise el detalle completo en el sistema.')
  L.push(
    '',
    sep,
    `✅ *Retiro confirmado:* ${confirmadoPor || 'Compras'} · 🕒 ${fechaHoraVE(new Date().toISOString())}`,
    `🏢 *${empresaNombre}* · ${deliveryTexto}`,
  )
  return L.join('\n')
}

function SelectorRetiroMotorizado({
  valor,
  onChange,
  disabled,
}: {
  valor: RetiroMotorizado | null
  onChange: (tipo: RetiroMotorizado) => void
  disabled: boolean
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0 border-0 p-0">
      <legend className="text-ink/75 mb-2 text-sm font-medium">Tipo de Delivery *</legend>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(RETIROS_MOTORIZADO) as RetiroMotorizado[]).map((tipo) => {
          const activo = valor === tipo
          return (
            <button
              key={tipo}
              type="button"
              onClick={() => onChange(tipo)}
              className={cn(
                'rounded-[8px] border p-2.5 text-left text-xs font-semibold transition-colors',
                activo
                  ? 'border-royal-600 bg-royal-600/10 text-ink'
                  : 'border-hairline hover:bg-ink/5 text-ink/75',
              )}
            >
              {tipo === 'motocarga' ? '🛺' : '🏍️'} {RETIROS_MOTORIZADO[tipo]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export function ConfirmarRetiroModal({
  orden,
  proveedorNombre,
  proveedorDireccion,
  empresaNombre,
  onClose,
  onConfirmado,
}: {
  orden: Orden
  proveedorNombre: string
  proveedorDireccion?: string | null
  empresaNombre: string
  onClose: () => void
  onConfirmado: (whatsappTexto: string) => void
}) {
  const { data: almacenes } = useAlmacenes()
  const confirmar = useConfirmarRetiroOc()
  const [modalidad, setModalidad] = useState<ModalidadEntrega>(orden.modalidad_entrega ?? 'delivery')
  const [retiroMotorizado, setRetiroMotorizado] = useState<RetiroMotorizado | null>(() =>
    claveRetiroMotorizado(orden.historial),
  )
  const [almacenId, setAlmacenId] = useState<number | ''>(orden.almacen_entrega_id ?? '')

  const almacenesEntrega = (almacenes ?? []).filter((a) => a.activo)
  const almacenSel = almacenesEntrega.find((a) => a.id === Number(almacenId))
  const almacenNombre = almacenSel?.nombre ?? 'Almacén General'
  const requiereMoto = modalidad === 'delivery' && !retiroMotorizado

  async function guardar() {
    if (requiereMoto) return
    try {
      await confirmar.mutateAsync({
        id: orden.id,
        modalidad,
        almacenId: almacenId === '' ? null : Number(almacenId),
        retiroMotorizado: modalidad === 'delivery' ? retiroMotorizado : null,
      })
      toast(`Retiro confirmado para ${orden.oc_codigo ?? orden.codigo}`, 'success')
      const ws = mensajeConfirmarRetiroWhatsapp({
        orden,
        proveedorNombre,
        proveedorDireccion,
        almacenNombre,
        modalidad,
        empresaNombre,
        retiroMotorizado: modalidad === 'delivery' ? retiroMotorizado : null,
      })
      onConfirmado(ws)
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo confirmar el retiro'), 'error')
    }
  }

  return (
    <Modal
      abierto
      onCerrar={onClose}
      titulo={`🚚 Confirmar retiro · ${orden.oc_codigo ?? orden.codigo}`}
      descripcion="Indica quién retira la mercancía y el almacén destino para habilitar la orden en Delivery o Carga pesada."
      acciones={
        <>
          <Button variant="ghost" onClick={onClose} disabled={confirmar.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => void guardar()} disabled={confirmar.isPending || requiereMoto}>
            {confirmar.isPending ? 'Confirmando…' : '✅ Confirmar retiro'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="border-hairline rounded-[8px] border p-3 text-sm">
          <div className="text-ink/55 text-xs">Proveedor</div>
          <div className="font-semibold">{proveedorNombre || '—'}</div>
          {proveedorDireccion ? <div className="text-ink/60 mt-0.5 text-xs">📍 {proveedorDireccion}</div> : null}
        </div>

        <div>
          <label className="text-ink/75 mb-2 block text-sm font-medium">¿Quién retira / entrega esta OC?</label>
          <div className="grid gap-2 sm:grid-cols-3">
            {MODALIDADES_ENTREGA.map((m) => {
              const activo = modalidad === m.key
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setModalidad(m.key)}
                  className={cn(
                    'rounded-[8px] border p-2.5 text-left text-xs transition-colors',
                    activo
                      ? 'border-royal-600 bg-royal-600/10 text-ink'
                      : 'border-hairline hover:bg-ink/5 text-ink/70',
                  )}
                >
                  <div className="text-sm font-semibold">
                    {m.icono} {m.label}
                  </div>
                  <div className="text-ink/55 mt-0.5">{m.ayuda}</div>
                </button>
              )
            })}
          </div>
        </div>

        {modalidad === 'delivery' ? (
          <SelectorRetiroMotorizado
            valor={retiroMotorizado}
            onChange={setRetiroMotorizado}
            disabled={confirmar.isPending}
          />
        ) : null}

        {almacenesEntrega.length > 0 ? (
          <div>
            <label htmlFor="retiro-almacen" className="text-ink/75 mb-1.5 block text-sm font-medium">
              Almacén destino de recepción
            </label>
            <select
              id="retiro-almacen"
              className="rounded-control border-ink/20 bg-surface h-10 w-full border px-3 text-sm"
              value={almacenId === '' ? '' : String(almacenId)}
              onChange={(e) => setAlmacenId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Almacén General (por defecto)</option>
              {almacenesEntrega.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre} ({a.codigo})
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}

export function ReelegirTransporteModal({
  orden,
  proveedorNombre,
  onClose,
}: {
  orden: Orden
  proveedorNombre: string
  onClose: () => void
}) {
  const { data: almacenes } = useAlmacenes()
  const reelegir = useReelegirModalidadEntregaOc()
  const [modalidad, setModalidad] = useState<ModalidadEntrega>(orden.modalidad_entrega ?? 'delivery')
  const [retiroMotorizado, setRetiroMotorizado] = useState<RetiroMotorizado | null>(() =>
    claveRetiroMotorizado(orden.historial),
  )
  const [almacenId, setAlmacenId] = useState<number | ''>(orden.almacen_entrega_id ?? '')
  const [motivo, setMotivo] = useState('')

  const almacenesEntrega = (almacenes ?? []).filter((a) => a.activo)
  const requiereMoto = modalidad === 'delivery' && !retiroMotorizado

  async function guardar() {
    if (requiereMoto || reelegir.isPending) return
    try {
      await reelegir.mutateAsync({
        id: orden.id,
        modalidad,
        almacenId: almacenId === '' ? null : Number(almacenId),
        motivo: motivo.trim() || null,
        retiroMotorizado: modalidad === 'delivery' ? retiroMotorizado : null,
      })
      const modInfo = MODALIDADES_ENTREGA.find((m) => m.key === modalidad)
      toast(`Transporte actualizado a ${modInfo ? `${modInfo.icono} ${modInfo.label}` : modalidad}`, 'success')
      onClose()
    } catch (e) {
      toast(mensajeDe(e, 'No se pudo reelegir el transporte'), 'error')
    }
  }

  return (
    <Modal
      abierto
      onCerrar={onClose}
      titulo={`🔄 Reelegir transporte · ${orden.oc_codigo ?? orden.codigo}`}
      descripcion="Selecciona cómo se retirará o trasladará esta OC. Si ya estaba tomada en Delivery o Carga pesada, se reubicará automáticamente al nuevo canal."
      acciones={
        <>
          <Button variant="ghost" onClick={onClose} disabled={reelegir.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => void guardar()} disabled={reelegir.isPending || requiereMoto}>
            {reelegir.isPending ? 'Guardando…' : '✅ Guardar nuevo transporte'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="border-hairline rounded-[8px] border p-3 text-sm">
          <div className="text-ink/55 text-xs">Proveedor</div>
          <div className="font-semibold">{proveedorNombre || '—'}</div>
        </div>

        <div>
          <label className="text-ink/75 mb-2 block text-sm font-medium">Nuevo tipo de transporte *</label>
          <div className="grid gap-2 sm:grid-cols-3">
            {MODALIDADES_ENTREGA.map((m) => {
              const activo = modalidad === m.key
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setModalidad(m.key)}
                  className={cn(
                    'rounded-[8px] border p-2.5 text-left text-xs transition-colors',
                    activo
                      ? 'border-royal-600 bg-royal-600/10 text-ink'
                      : 'border-hairline hover:bg-ink/5 text-ink/70',
                  )}
                >
                  <div className="text-sm font-semibold">
                    {m.icono} {m.label}
                  </div>
                  <div className="text-ink/55 mt-0.5">{m.ayuda}</div>
                </button>
              )
            })}
          </div>
        </div>

        {modalidad === 'delivery' ? (
          <SelectorRetiroMotorizado
            valor={retiroMotorizado}
            onChange={setRetiroMotorizado}
            disabled={reelegir.isPending}
          />
        ) : null}

        {almacenesEntrega.length > 0 ? (
          <div>
            <label htmlFor="reelegir-almacen" className="text-ink/75 mb-1.5 block text-sm font-medium">
              Almacén destino de recepción
            </label>
            <select
              id="reelegir-almacen"
              className="rounded-control border-ink/20 bg-surface h-10 w-full border px-3 text-sm"
              value={almacenId === '' ? '' : String(almacenId)}
              onChange={(e) => setAlmacenId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Almacén General (por defecto)</option>
              {almacenesEntrega.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre} ({a.codigo})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div>
          <label htmlFor="reelegir-motivo" className="text-ink/75 mb-1.5 block text-sm font-medium">
            Motivo del cambio (opcional)
          </label>
          <input
            id="reelegir-motivo"
            type="text"
            maxLength={180}
            className="rounded-control border-ink/20 bg-surface h-10 w-full border px-3 text-sm"
            placeholder="Ej. Carga muy pesada para moto, o el proveedor ya no despacha hoy"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  )
}
