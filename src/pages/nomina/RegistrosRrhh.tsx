import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useMisRoles } from '@/lib/api/catalogo'
import { useEmpleados } from '@/lib/api/nomina'
import { desenvolver, rpc } from '@/lib/api/rpc'
import { fecha } from '@/lib/formato'
import { supabase } from '@/lib/supabase'

import { PlanDescansosRrhh } from './PlanDescansosRrhh'

const secciones = {
  descansos: { titulo: 'Descansos', nuevo: 'Programar descanso', tipos: { descanso: 'Descanso' } },
  administrativo: {
    titulo: 'Administrativo', nuevo: 'Registrar novedad',
    tipos: { vacacion: 'Vacaciones', permiso: 'Permiso', utilidad: 'Utilidad / Aguinaldo', nota: 'Nota / Historial' },
  },
  minutas: { titulo: 'Minutas', nuevo: 'Nueva minuta', tipos: { borrador: 'Borrador', cerrada: 'Cerrada' } },
}
type Seccion = keyof typeof secciones
interface Acuerdo { actividad: string; responsable: string; compromiso: string; cumplido: boolean }
interface Datos { hora?: string; lugar?: string; asistentes?: string; acuerdos?: Acuerdo[] }
interface Registro {
  id: number
  empleado_id: number | null
  tipo: string
  desde: string
  hasta: string | null
  titulo: string
  detalle: string
  datos: Datos
  monto: number | null
}
const acuerdoVacio: Acuerdo = { actividad: '', responsable: '', compromiso: '', cumplido: false }

function RegistrosRrhh({ seccion }: { seccion: Seccion }) {
  const { titulo, nuevo, tipos } = secciones[seccion]
  const opciones = Object.entries(tipos).map(([valor, etiqueta]) => ({ valor, etiqueta }))
  const minuta = seccion === 'minutas'
  const descanso = seccion === 'descansos'
  const { puede } = useMisRoles()
  const escribe = puede('RRHH')
  const qc = useQueryClient()
  const empleados = useEmpleados(false)
  const [planificar, setPlanificar] = useState(false)
  const [form, setForm] = useState<Registro | null>(null)
  const [quitar, setQuitar] = useState<Registro | null>(null)
  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const queryKey = ['nomina', 'registros-rrhh', seccion]
  const lista = useQuery({
    queryKey,
    queryFn: async () => {
      const filas: Registro[] = []
      for (let offset = 0; ; offset += 500) {
        const lote = desenvolver<Registro[]>(await supabase.from('rrhh_registros').select('*')
          .eq('seccion', seccion).order('desde', { ascending: false }).order('id', { ascending: false })
          .range(offset, offset + 499))
        filas.push(...lote)
        if (lote.length < 500) return filas
      }
    },
  })
  const guardar = useMutation({
    mutationFn: (registro: Registro) => {
      const { id, ...fila } = registro
      return rpc('rrhh_guardar_registro', { p_id: id || null, p_fila: { ...fila, seccion } })
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey }); setForm(null) },
  })
  const eliminar = useMutation({
    mutationFn: (id: number) => rpc('rrhh_quitar_registro', { p_id: id }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey }); setQuitar(null) },
  })
  const nombre = (id: number | null) => {
    const persona = empleados.data?.find((p) => p.id === id)
    return persona ? `${persona.apellidos}, ${persona.nombres}` : '—'
  }
  const mostrar = (r: Registro) => (opciones.find((o) => o.valor === r.tipo)?.etiqueta ?? r.tipo)
  const cambia = (parcial: Partial<Registro>) => setForm((r) => r && ({ ...r, ...parcial }))
  const requiereHasta = descanso || form?.tipo === 'vacacion' || form?.tipo === 'permiso'
  const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' }).format(new Date())
  const filtrados = (lista.data ?? []).filter((r) => (!filtroTipo || r.tipo === filtroTipo)
    && (!desde || (r.hasta ?? r.desde) >= desde) && (!hasta || r.desde <= hasta)
    && `${r.titulo} ${r.detalle} ${nombre(r.empleado_id)}`.toLowerCase().includes(busca.trim().toLowerCase()))
  const acuerdos = form?.datos.acuerdos ?? []
  const cambiaAcuerdos = (nuevos: Acuerdo[]) => form && cambia({ datos: { ...form.datos, acuerdos: nuevos } })

  return (
    <>
      <PageHeader title={titulo} actions={escribe && <>
        {descanso && <Button variant="outline" disabled={!lista.isSuccess || !empleados.isSuccess}
          onClick={() => setPlanificar(true)}>Planificar descansos</Button>}
        <Button onClick={() => {
        guardar.reset()
        setForm({ id: 0, empleado_id: null, tipo: opciones[0].valor, desde: hoy, hasta: null,
          titulo: descanso ? 'Descanso' : '', detalle: '', datos: {}, monto: null })
      }}>{nuevo}</Button></>} />
      {planificar && <PlanDescansosRrhh hoy={hoy} personal={(empleados.data ?? []).filter((p) => p.activo)}
        fijos={(lista.data ?? []).map((r) => ({ personal_id: String(r.empleado_id), desde: r.desde, hasta: r.hasta ?? r.desde }))}
        cerrar={() => setPlanificar(false)} aplicado={async () => {
          await qc.invalidateQueries({ queryKey }); setPlanificar(false)
        }} />}
      <Card className="mb-4 flex flex-wrap items-end gap-3">
        <Input label="Buscar" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {!descanso && <Select label={minuta ? 'Estado' : 'Tipo'} vacio="Todos"
          opciones={opciones} value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} />}
        <Input label="Desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        <Input label="Hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
      </Card>
      {(lista.isPending || (!minuta && empleados.isPending)) && <Cargando />}
      {lista.error && <ErrorDeCarga error={lista.error} />}
      {!minuta && empleados.error && <ErrorDeCarga error={empleados.error} />}
      {lista.isSuccess && !filtrados.length && <Card>No hay registros para estos filtros.</Card>}
      <div className="grid gap-3">
        {filtrados.map((r) => <Card key={r.id} className="grid gap-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">{r.titulo}</h2>
              <p className="text-ink/65 text-sm">{mostrar(r)} · {fecha(r.desde)}{r.hasta && ` al ${fecha(r.hasta)}`}
                {!minuta && ` · ${nombre(r.empleado_id)}`}</p>
            </div>
            {escribe && <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => { guardar.reset(); setForm(r) }}>Editar</Button>
              <Button size="sm" variant="ghost" onClick={() => { eliminar.reset(); setQuitar(r) }}>Quitar</Button>
            </div>}
          </div>
          {r.monto != null && <p>Monto registrado: {Number(r.monto).toLocaleString('es-VE', { minimumFractionDigits: 2 })}</p>}
          {r.detalle && <p className="whitespace-pre-wrap">{r.detalle}</p>}
          {minuta && <>
            {(r.datos.hora || r.datos.lugar) && <p>{[r.datos.hora, r.datos.lugar].filter(Boolean).join(' · ')}</p>}
            {r.datos.asistentes && <p>Asistentes: {r.datos.asistentes}</p>}
            {!!r.datos.acuerdos?.length && <ul className="list-disc pl-5">
              {r.datos.acuerdos.map((a, i) => <li key={i}>{a.actividad} · {a.responsable || 'Sin responsable'}
                {a.compromiso && ` · ${fecha(a.compromiso)}`} · {a.cumplido ? 'Cumplido' : a.compromiso && a.compromiso < hoy ? 'Vencido' : 'Pendiente'}</li>)}
            </ul>}
          </>}
        </Card>)}
      </div>
      {form && <Modal abierto ancho="lg" titulo={form.id ? `Editar · ${titulo}` : nuevo}
        onCerrar={() => { if (!guardar.isPending) setForm(null) }}
        acciones={<>
          <Button variant="ghost" disabled={guardar.isPending} onClick={() => setForm(null)}>Cancelar</Button>
          <Button disabled={guardar.isPending || !form.desde || !form.titulo.trim()
            || (!minuta && !form.empleado_id) || (requiereHasta && (!form.hasta || form.hasta < form.desde))
            || (form.tipo === 'utilidad' && !(Number(form.monto) > 0))
            || acuerdos.some((a) => !a.actividad.trim())}
            onClick={() => guardar.mutate(form)}>{guardar.isPending ? 'Guardando…' : 'Guardar'}</Button>
        </>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {!minuta && <Select label="Trabajador" vacio="Seleccione" value={String(form.empleado_id ?? '')}
            onChange={(e) => cambia({ empleado_id: Number(e.target.value) || null })}
            opciones={(empleados.data ?? []).map((p) => ({ valor: String(p.id), etiqueta: nombre(p.id) }))} />}
          {!descanso && <Select label={minuta ? 'Estado' : 'Tipo'} opciones={opciones} value={form.tipo}
            onChange={(e) => cambia({ tipo: e.target.value, hasta: null, monto: null })} />}
          <Input label={minuta ? 'Fecha' : 'Desde'} type="date" value={form.desde} onChange={(e) => cambia({ desde: e.target.value })} />
          {requiereHasta && <Input label="Hasta" type="date" min={form.desde} value={form.hasta ?? ''}
            onChange={(e) => cambia({ hasta: e.target.value || null })} />}
          <Input label={minuta ? 'Objetivo de la reunión' : 'Título'} maxLength={240}
            value={form.titulo} onChange={(e) => cambia({ titulo: e.target.value })} />
          {form.tipo === 'utilidad' && <Input label="Monto" type="number" min="0.01" step="0.01"
            value={form.monto ?? ''} onChange={(e) => cambia({ monto: Number(e.target.value) || null })} />}
          {minuta && <>
            <Input label="Hora de inicio" type="time" value={form.datos.hora ?? ''}
              onChange={(e) => cambia({ datos: { ...form.datos, hora: e.target.value } })} />
            <Input label="Lugar" value={form.datos.lugar ?? ''}
              onChange={(e) => cambia({ datos: { ...form.datos, lugar: e.target.value } })} />
            <Input label="Asistentes" value={form.datos.asistentes ?? ''}
              onChange={(e) => cambia({ datos: { ...form.datos, asistentes: e.target.value } })} />
          </>}
        </div>
        <div className="mt-3"><Textarea label={minuta ? 'Temas tratados y observaciones' : 'Observaciones'}
          value={form.detalle} maxLength={10000} onChange={(e) => cambia({ detalle: e.target.value })} /></div>
        {minuta && <div className="mt-4 grid gap-3">
          <h3 className="font-semibold">Acuerdos</h3>
          {acuerdos.map((a, i) => {
            const editar = (parcial: Partial<Acuerdo>) => cambiaAcuerdos(acuerdos.map((x, j) => i === j ? { ...x, ...parcial } : x))
            return <div key={i} className="border-hairline grid gap-2 rounded border p-3 sm:grid-cols-2">
              <Input label="Acuerdo" value={a.actividad} onChange={(e) => editar({ actividad: e.target.value })} />
              <Input label="Responsable" value={a.responsable} onChange={(e) => editar({ responsable: e.target.value })} />
              <Input label="Fecha de compromiso" type="date" value={a.compromiso} onChange={(e) => editar({ compromiso: e.target.value })} />
              <label className="flex items-center gap-2"><input type="checkbox" checked={a.cumplido}
                onChange={(e) => editar({ cumplido: e.target.checked })} />Cumplido</label>
              <Button variant="ghost" size="sm" onClick={() => cambiaAcuerdos(acuerdos.filter((_, j) => i !== j))}>Quitar acuerdo</Button>
            </div>
          })}
          <Button variant="outline" onClick={() => cambiaAcuerdos([...acuerdos, { ...acuerdoVacio }])}>Agregar acuerdo</Button>
        </div>}
        {guardar.error && <ErrorDeCarga error={guardar.error} />}
      </Modal>}
      {quitar && <Modal abierto titulo="Quitar registro" onCerrar={() => { if (!eliminar.isPending) setQuitar(null) }}
        acciones={<>
          <Button variant="ghost" disabled={eliminar.isPending} onClick={() => setQuitar(null)}>Cancelar</Button>
          <Button variant="danger" disabled={eliminar.isPending} onClick={() => eliminar.mutate(quitar.id)}>Quitar</Button>
        </>}>
        <p>¿Quitar «{quitar.titulo}» del {fecha(quitar.desde)}?</p>
        {eliminar.error && <ErrorDeCarga error={eliminar.error} />}
      </Modal>}
    </>
  )
}

export const DescansosRrhh = () => <RegistrosRrhh seccion="descansos" />
export const AdministrativoRrhh = () => <RegistrosRrhh seccion="administrativo" />
export const MinutasRrhh = () => <RegistrosRrhh seccion="minutas" />
