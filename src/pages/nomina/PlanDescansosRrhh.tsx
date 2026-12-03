import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { useMutation } from '@tanstack/react-query'
import { rpc } from '@/lib/api/rpc'
import type { Empleado } from '@/lib/api/nomina'
import { fecha } from '@/lib/formato'
import { CONFIG_POR_DEFECTO, generarPlan, sumarDias, type DescansoRango } from './descansosPlan'

export function PlanDescansosRrhh({ hoy, personal, fijos, cerrar, aplicado }: {
  hoy: string
  personal: Empleado[]
  fijos: DescansoRango[]
  cerrar: () => void
  aplicado: () => Promise<void>
}) {
  const [desde, setDesde] = useState(hoy)
  const [meses, setMeses] = useState(1)
  const [cfg, setCfg] = useState(CONFIG_POR_DEFECTO)
  const [seleccion, setSeleccion] = useState(() => new Set(personal.map((p) => p.id)))
  const [plan, setPlan] = useState<ReturnType<typeof generarPlan> | null>(null)
  const guardar = useMutation({
    mutationFn: () => rpc('rrhh_aplicar_descansos', {
      p_filas: plan?.descansos.map((d) => ({ empleado_id: Number(d.personal_id), desde: d.desde, hasta: d.hasta })),
    }),
    onSuccess: aplicado,
  })
  const valido = Boolean(desde) && Number.isInteger(meses) && meses >= 1 && meses <= 6
    && Object.values(cfg).every((n) => Number.isInteger(n) && n >= 1 && n <= 90) && seleccion.size > 0
  return <Modal abierto ancho="lg" titulo="Planificar descansos" onCerrar={() => { if (!guardar.isPending) cerrar() }}
    acciones={<>
      <Button variant="ghost" disabled={guardar.isPending} onClick={cerrar}>Cerrar</Button>
      <Button variant="outline" disabled={!valido || guardar.isPending} onClick={() => {
        guardar.reset()
        const personas = [...seleccion].map((id) => ({
          personal_id: String(id),
          ultimoHasta: fijos.filter((r) => r.personal_id === String(id) && r.hasta < desde)
            .reduce((max, r) => r.hasta > max ? r.hasta : max, ''),
        }))
        setPlan(generarPlan({ personas, desde, hasta: sumarDias(desde, meses * 30 - 1), cfg, fijos }))
      }}>Ver propuesta</Button>
      <Button disabled={!plan?.descansos.length || !!plan.choques.length || guardar.isPending}
        onClick={() => guardar.mutate()}>{guardar.isPending ? 'Aplicando…' : 'Aplicar plan'}</Button>
    </>}>
    <div className="grid gap-3 sm:grid-cols-2">
      <Input label="Desde" type="date" value={desde} onChange={(e) => { setDesde(e.target.value); setPlan(null) }} />
      <Input label="Meses a planificar" type="number" min={1} max={6} value={meses}
        onChange={(e) => { setMeses(Number(e.target.value)); setPlan(null) }} />
      {([['dias_trabajo', 'Días de trabajo'], ['dias_descanso', 'Días de descanso'],
        ['max_simultaneos', 'Máximo de descansos simultáneos']] as const).map(([campo, label]) => (
        <Input key={campo} label={label} type="number" min={1} max={90} value={cfg[campo]}
          onChange={(e) => { setCfg({ ...cfg, [campo]: Number(e.target.value) }); setPlan(null) }} />
      ))}
    </div>
    <fieldset className="mt-4 max-h-40 overflow-y-auto">
      <legend className="font-semibold">Personal activo</legend>
      {personal.map((p) => <label key={p.id} className="flex gap-2">
        <input type="checkbox" checked={seleccion.has(p.id)} disabled={guardar.isPending} onChange={(e) => {
          const siguiente = new Set(seleccion)
          if (e.target.checked) siguiente.add(p.id)
          else siguiente.delete(p.id)
          setSeleccion(siguiente)
          setPlan(null)
        }} />
        {p.apellidos}, {p.nombres}
      </label>)}
    </fieldset>
    {plan && <div className="mt-4">
      <p>{plan.descansos.length} descansos propuestos · máximo simultáneo: {plan.pico}</p>
      {!!plan.choques.length && <p role="alert">La propuesta supera el límite en {plan.choques.length} días. Ajuste la selección o el límite.</p>}
      <ul className="mt-2 max-h-48 overflow-y-auto">
        {plan.descansos.map((d) => <li key={`${d.personal_id}-${d.desde}`}>
          {personal.find((p) => String(p.id) === d.personal_id)?.apellidos} · {fecha(d.desde)} a {fecha(d.hasta)}
        </li>)}
      </ul>
    </div>}
    {guardar.error && <ErrorDeCarga error={guardar.error} />}
  </Modal>
}
