import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { MODALIDADES_ENTREGA, type ModalidadEntrega } from '@/shared/lib/types'
import { useAlmacenes } from '@/lib/api/inventario'
import { useConfirmarRetiroOc, type Orden } from '@/lib/api/pedidos'
import { fechaHoraVE } from '@/lib/pedidos'
import { money } from '@/lib/pedidos'
import { mensajeDe, toast } from '@/lib/avisosFlotantes'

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
}): string {
  const { orden, proveedorNombre, proveedorDireccion, almacenNombre, modalidad, empresaNombre, confirmadoPor } = args
  const modLabel = MODALIDADES_ENTREGA.find((x) => x.key === modalidad)?.label ?? 'Delivery'
  const sep = '━━━━━━━━━━━━━━━━━━━━━━━━'
  const L: string[] = [
    `*CONFIRMAR RETIRO - ${modLabel.toUpperCase()}*`,
    sep,
    '',
    `🔹 *ORDEN:* ${orden.oc_codigo ?? orden.codigo}`,
    `🏭 *Proveedor:* ${proveedorNombre || '—'}`,
  ]
  if (proveedorDireccion?.trim()) L.push(`📍 *Dirección:* ${proveedorDireccion.trim()}`)
  L.push(orden.urgente ? '🚨 *Requerimiento:* URGENTE' : '🟢 *Requerimiento:* Normal')
  L.push(`🚚 *Entrega:* ${modLabel}`)
  if (modalidad === 'carga_pesada') L.push('🚛 *CARGA PESADA*')
  const solicita = [orden.solicitante_nombre?.trim(), orden.unidad_solicitante?.trim()].filter(Boolean).join(' · ')
  if (solicita) L.push(`👤 *Solicita:* ${solicita}`)
  if (almacenNombre.trim()) L.push(`🏬 *Entregar en:* ${almacenNombre.trim()}`)
  if (orden.finalidad?.trim() || orden.motivo?.trim()) L.push(`📝 *Detalle:* ${(orden.finalidad || orden.motivo || '').trim()}`)
  if (orden.notas?.trim()) L.push(`📌 *Nota:* ${orden.notas.trim()}`)
  L.push(`💵 *Total:* ${money(orden.total)}`)
  L.push('', '📦 *Productos:* Revise el detalle completo en el sistema.')
  L.push('', sep, `✅ *Retiro confirmado:* ${confirmadoPor || 'Compras'} · 🕒 ${fechaHoraVE(new Date().toISOString())}`, `🏢 *${empresaNombre}* · ${modLabel}`)
  return L.join('\n')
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
  const [almacenId, setAlmacenId] = useState<number | ''>(orden.almacen_entrega_id ?? '')

  const almacenesEntrega = (almacenes ?? []).filter((a) => a.activo)
  const almacenSel = almacenesEntrega.find((a) => a.id === Number(almacenId))
  const almacenNombre = almacenSel?.nombre ?? 'Almacén General'

  async function guardar() {
    try {
      await confirmar.mutateAsync({
        id: orden.id,
        modalidad,
        almacenId: almacenId === '' ? null : Number(almacenId),
      })
      toast(`Retiro confirmado para ${orden.oc_codigo ?? orden.codigo}`, 'success')
      const ws = mensajeConfirmarRetiroWhatsapp({
        orden,
        proveedorNombre,
        proveedorDireccion,
        almacenNombre,
        modalidad,
        empresaNombre,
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
          <Button onClick={() => void guardar()} disabled={confirmar.isPending}>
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
