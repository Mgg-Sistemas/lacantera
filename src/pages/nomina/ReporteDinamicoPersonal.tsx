import { Cargando } from '@/components/ui/Cargando'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Visor } from '@/components/Visor'
import { edadEnAnios, type Empleado, type CargasDeEmpleado } from '@/lib/api/nomina'
import { useTasaDeHoy } from '@/lib/api/tasas'
import { rpc, desenvolver } from '@/lib/api/rpc'
import { dinero, fecha, fechaHora } from '@/lib/formato'
import { supabase } from '@/lib/supabase'
import { extraerDatosBinance } from './datosBancarios'
import { exportarReportePersonal, type ColumnaReporte, type FilaReporte } from './reportePersonal'

const columnasDirectorio: ColumnaReporte[] = [
  { clave: 'ficha', titulo: 'Ficha N°' }, { clave: 'persona', titulo: 'Nombres y apellidos' },
  { clave: 'cedula', titulo: 'Cédula' }, { clave: 'rif', titulo: 'RIF' },
  { clave: 'empresa', titulo: 'Empresa / Nómina' }, { clave: 'cargo', titulo: 'Cargo' },
  { clave: 'departamento', titulo: 'Departamento' }, { clave: 'estado', titulo: 'Estado' },
  { clave: 'ingreso', titulo: 'Fecha de ingreso' }, { clave: 'antiguedad', titulo: 'Antigüedad' },
  { clave: 'sueldo', titulo: 'Sueldo base', sensible: true },
  { clave: 'bs20', titulo: 'Sueldo mensual 20% (Bs)', sensible: true },
  { clave: 'bs80', titulo: 'Sueldo mensual 80% (Bs)', sensible: true },
  { clave: 'bs100', titulo: 'Sueldo mensual 100% (Bs)', sensible: true }, { clave: 'familia', titulo: 'Carga familiar' },
  { clave: 'dependientes', titulo: 'Dependientes' }, { clave: 'edad', titulo: 'Edad' },
  { clave: 'genero', titulo: 'Género' }, { clave: 'civil', titulo: 'Estado civil' },
  { clave: 'instruccion', titulo: 'Grado de instrucción' }, { clave: 'nacionalidad', titulo: 'Nacionalidad' },
  { clave: 'alergias', titulo: 'Alergias', sensible: true }, { clave: 'telefono', titulo: 'Teléfono', sensible: true },
  { clave: 'correo', titulo: 'Correo', sensible: true }, { clave: 'direccion', titulo: 'Dirección', sensible: true },
  { clave: 'pago', titulo: 'Método de pago', sensible: true },
]
const principales = ['persona', 'cedula', 'rif', 'cargo', 'estado', 'antiguedad', 'sueldo', 'familia']
const columnasBinance = [
  { clave: 'persona', titulo: 'Trabajador' }, { clave: 'nombre', titulo: 'Nombre (Binance)' },
  { clave: 'correo', titulo: 'Correo (Binance)' }, { clave: 'alias', titulo: 'Alias (Binance)' },
  { clave: 'id', titulo: 'ID de Binance' }, { clave: 'trc20', titulo: 'TRC20' },
]
const columnasHistorial = [
  { clave: 'persona', titulo: 'Trabajador' }, { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'anterior', titulo: 'Anterior' }, { clave: 'nuevo', titulo: 'Nuevo' },
  { clave: 'motivo', titulo: 'Motivo' }, { clave: 'registrado', titulo: 'Registrado por' },
]
const ambitos = [
  { id: 'directorio', label: 'Directorio activo' }, { id: 'binance', label: 'Datos Binance' },
  { id: 'salarios', label: 'Histórico salarial' }, { id: 'cargos', label: 'Histórico de cargos' },
] as const
type Ambito = typeof ambitos[number]['id']
interface Cambio {
  empleado_id: number; fecha: string; anterior: string | null; nuevo: string | null
  motivo: string | null; registrado_por: string | null; departamento?: string | null
}
const dimensiones = [
  { valor: '', etiqueta: 'Detallado' }, { valor: 'departamento', etiqueta: 'Por departamento' },
  { valor: 'cargo', etiqueta: 'Por cargo' }, { valor: 'empresa', etiqueta: 'Por empresa' },
  { valor: 'estado', etiqueta: 'Por estado' }, { valor: 'genero', etiqueta: 'Por género' },
  { valor: 'familia', etiqueta: 'Por carga familiar' }, { valor: 'antiguedad', etiqueta: 'Por antigüedad' },
  { valor: 'instruccion', etiqueta: 'Por instrucción' },
]
const opciones = (valores: (string | null)[]) =>
  [...new Set(valores.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'es'))
    .map((valor) => ({ valor, etiqueta: valor }))

export function ReporteDinamicoPersonal({ personal, total, cargas, empresa, puedeRRHH, cerrar, abrirCarga }: {
  personal: Empleado[]; total: number; cargas: Map<number, CargasDeEmpleado>; empresa: string
  puedeRRHH: boolean; cerrar: () => void; abrirCarga: () => void
}) {
  const tasa = useTasaDeHoy('USD')
  const [ambito, setAmbito] = useState<Ambito>('directorio')
  const [grupo, setGrupo] = useState('departamento')
  const [orden, setOrden] = useState('nombre')
  const [departamento, setDepartamento] = useState('')
  const [cargo, setCargo] = useState('')
  const [estado, setEstado] = useState('')
  const [genero, setGenero] = useState('')
  const [familia, setFamilia] = useState('')
  const [marcadas, setMarcadas] = useState(principales)
  const [fichas, setFichas] = useState(false)
  const [horizontal, setHorizontal] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [pdf, setPdf] = useState<Blob | null>(null)

  const gente = personal.filter((p) => (!departamento || p.departamento === departamento)
    && (!cargo || p.cargo === cargo) && (!estado || p.activo === (estado === 'activo'))
    && (!genero || (p.genero ?? 'SIN') === genero)
    && (!familia || Boolean(cargas.get(p.id)?.tiene_carga_familiar) === (familia === 'si')))
  gente.sort((a, b) => (orden === 'sueldo' && a.moneda_salario === b.moneda_salario
    ? Number(b.salario_base) - Number(a.salario_base) : orden === 'sueldo'
      ? a.moneda_salario.localeCompare(b.moneda_salario)
      : orden === 'ingreso' ? a.fecha_ingreso.localeCompare(b.fecha_ingreso) : 0)
    || a.apellidos.localeCompare(b.apellidos, 'es') || a.nombres.localeCompare(b.nombres, 'es'))
  const ids = gente.map((p) => p.id)
  const extra = useQuery({
    queryKey: ['nomina', 'reporte-dinamico', ambito, ids],
    enabled: ambito !== 'directorio' && ids.length > 0,
    queryFn: async (): Promise<FilaReporte[]> => {
      if (ambito === 'binance') {
        const filas: FilaReporte[] = []
        for (let i = 0; i < ids.length; i += 100) {
          const datos = desenvolver<{ empleado_id: number; cuentas: unknown }[]>(await supabase
            .from('empleado_cuentas_pago').select('empleado_id,cuentas').in('empleado_id', ids.slice(i, i + 100)))
          for (const r of datos) {
            const cuenta = extraerDatosBinance({ cuentas: r.cuentas })
            if (!Object.values(cuenta).some(Boolean)) continue
            const p = gente.find((x) => x.id === r.empleado_id)!
            filas.push({ grupo: '', valores: { persona: p.nombres + ' ' + p.apellidos, ...cuenta } })
          }
        }
        return filas
      }
      const cambios = await rpc<Cambio[]>(ambito === 'salarios' ? 'rrhh_historico_salarial' : 'rrhh_historico_cargos', { p_ids: ids })
      return cambios.map((c) => {
        const p = gente.find((x) => x.id === c.empleado_id)!
        return { grupo: '', valores: { persona: p.nombres + ' ' + p.apellidos, fecha: fechaHora(c.fecha),
          anterior: c.anterior ?? '', nuevo: c.nuevo ?? '', motivo: c.motivo ?? 'Sin motivo registrado',
          registrado: c.registrado_por ?? '', departamento: c.departamento ?? '' } }
      })
    },
  })
  const disponibles = ambito === 'directorio' ? columnasDirectorio.filter((c) => puedeRRHH || !c.sensible)
    : ambito === 'binance' ? columnasBinance
      : ambito === 'cargos' ? [...columnasHistorial, { clave: 'departamento', titulo: 'Departamento' }] : columnasHistorial
  const columnas = disponibles.filter((c) => marcadas.includes(c.clave))
  const filas: FilaReporte[] = ambito === 'directorio' ? gente.map((p) => {
    const mensualBs = p.base_estipulacion !== 'MENSUAL' ? null
      : p.moneda_salario === 'VES' ? Number(p.salario_base)
        : p.moneda_salario === 'USD' && Number(tasa.data?.tasa) > 0
          ? Number(p.salario_base) * Number(tasa.data?.tasa) : null
    const c = cargas.get(p.id)
    const valores = {
      ficha: p.ficha, persona: p.nombres + ' ' + p.apellidos, cedula: p.cedula, rif: p.rif ?? '',
      empresa, cargo: p.cargo, departamento: p.departamento ?? 'Sin departamento', estado: p.activo ? 'Activo' : 'Inactivo',
      ingreso: fecha(p.fecha_ingreso), antiguedad: p.fecha_ingreso_confirmada
        ? Math.max(0, Math.floor(((p.fecha_egreso ? Date.parse(p.fecha_egreso) : Date.now()) - Date.parse(p.fecha_ingreso)) / 31557600000)) + ' años'
        : 'Por confirmar', sueldo: dinero(p.moneda_salario, p.salario_base), familia: c?.familiares ?? 0,
      bs20: mensualBs === null ? '' : dinero('VES', mensualBs * 0.2),
      bs80: mensualBs === null ? '' : dinero('VES', mensualBs * 0.8),
      bs100: mensualBs === null ? '' : dinero('VES', mensualBs),
      dependientes: c?.dependientes ?? 0, edad: edadEnAnios(p.fecha_nacimiento) ?? '',
      genero: p.genero ?? 'Sin indicar', civil: p.estado_civil ?? '', instruccion: p.grado_instruccion ?? '',
      nacionalidad: p.nacionalidad ?? '', alergias: p.tiene_alergias == null ? 'Sin indicar'
        : p.tiene_alergias ? p.alergias_detalle || 'Sí' : 'No',
      telefono: p.telefono ?? '', correo: p.correo ?? '', direccion: p.direccion ?? '', pago: p.forma_pago,
    }
    return { grupo: grupo === 'familia' ? (valores.familia ? 'Con carga familiar' : 'Sin carga familiar')
      : grupo ? String(valores[grupo as keyof typeof valores] || 'Sin indicar') : '', valores }
  }).sort((a, b) => a.grupo.localeCompare(b.grupo, 'es', { numeric: true })) : ids.length ? extra.data ?? [] : []
  const titulo = ambitos.find((a) => a.id === ambito)?.label ?? 'Reporte de personal'

  async function exportar(formato: 'pdf' | 'xlsx' | 'csv' | 'txt') {
    setError(null)
    setOcupado(true)
    try {
      const blob = await exportarReportePersonal({ columnas, filas, titulo, empresa, formato, horizontal, fichas })
      if (formato === 'pdf') setPdf(blob)
      else {
        const url = URL.createObjectURL(blob)
        const enlace = document.createElement('a')
        enlace.href = url
        enlace.download = 'reporte-personal.' + formato
        enlace.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)))
    } finally { setOcupado(false) }
  }

  return <>
    <Modal abierto ancho="xl" titulo="Personal · Nómina La Cantera" onCerrar={cerrar}
      acciones={<>
        <span className="mr-auto text-sm">{filas.length} registros · {gente.length} de {total} personas</span>
        <Button variant="ghost" onClick={cerrar}>Cerrar</Button>
        {(['txt', 'csv', 'xlsx', 'pdf'] as const).map((f) => (
          <Button key={f} variant={f === 'pdf' ? 'primary' : 'outline'}
            disabled={ocupado || !columnas.length || !filas.length || extra.isFetching}
            onClick={() => void exportar(f)}>{f === 'xlsx' ? 'Excel' : f.toUpperCase()}</Button>
        ))}
      </>}>
      <div className="grid gap-3">
        <Card className="flex flex-wrap items-center gap-2">
          <strong>Ámbito</strong>
          {ambitos.filter((a) => puedeRRHH || a.id === 'directorio' || a.id === 'cargos').map((a) => (
            <Button key={a.id} size="sm" variant={ambito === a.id ? 'primary' : 'outline'}
              onClick={() => {
                setAmbito(a.id)
                setMarcadas(a.id === 'directorio' ? principales : (a.id === 'binance' ? columnasBinance : columnasHistorial).map((c) => c.clave))
              }}>{a.label}</Button>
          ))}
          {puedeRRHH && <Button size="sm" variant="outline" onClick={abrirCarga}>Carga masiva · Nómina</Button>}
        </Card>
        {ambito === 'directorio' && <Card className="grid gap-2">
          <strong>Dimensión principal</strong>
          <div className="flex flex-wrap gap-2">
            {dimensiones.map((d) => <Button key={d.valor} size="sm" variant={grupo === d.valor ? 'primary' : 'outline'}
              onClick={() => setGrupo(d.valor)}>{d.etiqueta}</Button>)}
          </div>
        </Card>}
        <Card className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <p className="text-sm"><strong>Empresa / Nómina</strong><br />{empresa}</p>
          <Select label="Departamento" vacio="Todos" value={departamento} onChange={(e) => setDepartamento(e.target.value)}
            opciones={opciones(personal.map((p) => p.departamento))} />
          <Select label="Cargo" vacio="Todos" value={cargo} onChange={(e) => setCargo(e.target.value)}
            opciones={opciones(personal.map((p) => p.cargo))} />
          <Select label="Estado" vacio="Todos" value={estado} onChange={(e) => setEstado(e.target.value)}
            opciones={[{ valor: 'activo', etiqueta: 'Activo' }, { valor: 'inactivo', etiqueta: 'Inactivo' }]} />
          <Select label="Género" vacio="Todos" value={genero} onChange={(e) => setGenero(e.target.value)}
            opciones={[{ valor: 'MASCULINO', etiqueta: 'Masculino' }, { valor: 'FEMENINO', etiqueta: 'Femenino' }, { valor: 'SIN', etiqueta: 'Sin indicar' }]} />
          <Select label="Carga familiar" vacio="Todos" value={familia} onChange={(e) => setFamilia(e.target.value)}
            opciones={[{ valor: 'si', etiqueta: 'Con carga' }, { valor: 'no', etiqueta: 'Sin carga' }]} />
        </Card>
        <Card className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="mr-auto">Columnas y datos a mostrar ({columnas.length})</strong>
            {ambito === 'directorio' && <Button size="sm" variant="outline" onClick={() => setMarcadas(principales)}>Principales</Button>}
            <Button size="sm" variant="outline" onClick={() => setMarcadas(disponibles.map((c) => c.clave))}>Todas</Button>
            <Button size="sm" variant="outline" onClick={() => setMarcadas([])}>Ninguna</Button>
          </div>
          {ambito === 'directorio' && puedeRRHH && <p className="text-ink/60 text-xs">
            {tasa.data ? `Conversión de sueldo mensual en USD · BCV ${fecha(tasa.data.fecha)} · ${dinero('VES', tasa.data.tasa)} por USD`
              : 'Sin tasa BCV disponible para convertir sueldos en USD.'}
          </p>}
          <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {disponibles.map((c) => <label key={c.clave} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={marcadas.includes(c.clave)}
                onChange={() => setMarcadas((a) => a.includes(c.clave) ? a.filter((k) => k !== c.clave) : [...a, c.clave])} />{c.titulo}
            </label>)}
          </div>
        </Card>
        <Card className="flex flex-wrap items-end gap-3">
          <Select label="Formato PDF" value={fichas ? 'fichas' : 'tabla'} onChange={(e) => setFichas(e.target.value === 'fichas')}
            opciones={[{ valor: 'tabla', etiqueta: 'Tabla tabular' }, { valor: 'fichas', etiqueta: 'Fichas ejecutivas' }]} />
          <Select label="Orientación PDF" value={horizontal ? 'h' : 'v'} onChange={(e) => setHorizontal(e.target.value === 'h')}
            opciones={[{ valor: 'h', etiqueta: 'Horizontal' }, { valor: 'v', etiqueta: 'Vertical' }]} />
          <Select label="Ordenar por" value={orden} onChange={(e) => setOrden(e.target.value)}
            opciones={[{ valor: 'nombre', etiqueta: 'Apellido' }, { valor: 'ingreso', etiqueta: 'Fecha de ingreso' },
              ...(puedeRRHH ? [{ valor: 'sueldo', etiqueta: 'Sueldo base por moneda' }] : [])]} />
        </Card>
        {error && <ErrorDeCarga error={error} />}
        {extra.error && <ErrorDeCarga error={extra.error} />}
        {extra.isFetching ? <Cargando compacto texto="Cargando datos…" /> : columnas.length > 0 && (
          <Card className="overflow-x-auto">
            <h3 className="mb-2 font-semibold">Vista previa</h3>
            {filas.length ? <table className="w-full text-sm">
              <thead><tr>{grupo && ambito === 'directorio' && <th className="p-2 text-left">Grupo</th>}
                {columnas.map((c) => <th key={c.clave} className="p-2 text-left">{c.titulo}</th>)}</tr></thead>
              <tbody>{filas.slice(0, 8).map((f, i) => <tr key={i} className="border-hairline border-t">
                {grupo && ambito === 'directorio' && <td className="p-2">{f.grupo}</td>}
                {columnas.map((c) => <td key={c.clave} className="p-2">{f.valores[c.clave] ?? '—'}</td>)}
              </tr>)}</tbody>
            </table> : <p>Sin registros para estos filtros.</p>}
          </Card>
        )}
      </div>
    </Modal>
    {pdf && <Visor abierto onCerrar={() => setPdf(null)} blob={pdf} nombreArchivo="reporte-personal.pdf" titulo={titulo} />}
  </>
}
