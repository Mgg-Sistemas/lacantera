import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Select } from '@/components/ui/Select'
import { Card } from '@/components/ui/Card'
import { Cargando, ErrorDeCarga } from '@/components/ui/Estado'
import { useMisRoles } from '@/lib/api/catalogo'
import { conceptosDeLeyEn, useEmpleados, useEmpleadosDelPeriodo, useParametros, usePeriodos } from '@/lib/api/nomina'
import { fecha } from '@/lib/formato'
import { PrestamosDelTrabajador } from './PrestamosDelTrabajador'
import { VacacionesDelPeriodo } from './VacacionesDelPeriodo'

export function AnticiposRrhh() {
  const [id, setId] = useState('')
  const empleados = useEmpleados(false)
  const { puede } = useMisRoles()
  const empleado = empleados.data?.find((e) => String(e.id) === id)

  return (
    <>
      <PageHeader title="Anticipos / Préstamos" />
      <Card>
        {empleados.isPending ? <Cargando /> : empleados.error ? <ErrorDeCarga error={empleados.error} /> :
          <Select label="Trabajador" vacio="Seleccione un trabajador" value={id}
            onChange={(e) => setId(e.target.value)}
            opciones={(empleados.data ?? []).map((p) => ({
              valor: String(p.id), etiqueta: `${p.apellidos}, ${p.nombres} · ${p.cedula}`,
            }))} />}
      </Card>
      {empleado && <PrestamosDelTrabajador key={empleado.id} empleadoId={empleado.id}
        empleado={empleado} puedeEditar={puede('RRHH')} />}
    </>
  )
}

export function VacacionesRrhh() {
  const [id, setId] = useState('')
  const periodos = usePeriodos()
  const parametros = useParametros()
  const { puede } = useMisRoles()
  const periodo = id ? periodos.data?.find((p) => String(p.id) === id) : periodos.data?.[0]
  const empleados = useEmpleadosDelPeriodo(periodo?.desde, periodo?.hasta)
  const habilitado = periodo && conceptosDeLeyEn(parametros.data ?? [], periodo.hasta).includes('VACACIONES')

  return (
    <>
      <PageHeader title="Vacaciones" />
      <Card>
        {periodos.isPending ? <Cargando /> : periodos.error ? <ErrorDeCarga error={periodos.error} /> :
          <Select label="Período de nómina" vacio="Sin períodos" value={periodo ? String(periodo.id) : ''}
            onChange={(e) => setId(e.target.value)}
            opciones={(periodos.data ?? []).map((p) => ({
              valor: String(p.id), etiqueta: `${fecha(p.desde)} — ${fecha(p.hasta)} · ${p.estado}`,
            }))} />}
      </Card>
      {periodo && (parametros.isPending || empleados.isPending) && <Cargando />}
      {parametros.error && <ErrorDeCarga error={parametros.error} />}
      {empleados.error && periodo && <ErrorDeCarga error={empleados.error} />}
      {periodo && parametros.isSuccess && empleados.isSuccess && (habilitado ? (
        <VacacionesDelPeriodo key={periodo.id} periodoId={periodo.id} empleados={empleados.data}
          puedeEditar={puede('RRHH')} abierto={['BORRADOR', 'CALCULADA'].includes(periodo.estado)} />
      ) : <p className="text-ink/65 mt-4">El concepto de vacaciones está deshabilitado en este período.</p>)}
    </>
  )
}
