import { Cargando } from '@/components/ui/Cargando'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Landmark } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorDeCarga } from '@/components/ui/Estado'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Visor } from '@/components/Visor'
import { edadEnAnios, type Empleado, type CargasDeEmpleado } from '@/lib/api/nomina'
import { useTasaDeHoy } from '@/lib/api/tasas'
import { rpc, desenvolver } from '@/lib/api/rpc'
import type { EmpresaPapel } from '@/lib/ficha/papel'
import { dinero, fecha, fechaHora } from '@/lib/formato'
import { supabase } from '@/lib/supabase'
import { extraerDatosBinance, leerCuentas, type CuentaPago } from './datosBancarios'
import { cuentasReporteEmpleado } from './cuentasReporteEmpleado'
import { COLUMNAS_CUENTAS_BANCARIAS, columnasDeCuentas, coincideBusquedaCuentas } from './reporteCuentasBancarias'
import { SelectorColumnasRrhh } from './SelectorColumnasRrhh'
import { ModalPagoBancario } from './ModalPagoBancario'
import {
  exportarReportePersonal,
  type ColumnaReporte,
  type FilaReporte,
  type KpiReportePersonal,
} from './reportePersonal'

const columnasDirectorio: ColumnaReporte[] = [
  { clave: 'ficha', titulo: 'Ficha N°' },
  { clave: 'persona', titulo: 'Nombres y apellidos' },
  { clave: 'cedula', titulo: 'Cédula' },
  { clave: 'rif', titulo: 'RIF' },
  { clave: 'empresa', titulo: 'Empresa / Nómina' },
  { clave: 'cargo', titulo: 'Cargo' },
  { clave: 'departamento', titulo: 'Departamento' },
  { clave: 'estado', titulo: 'Estado' },
  { clave: 'ingreso', titulo: 'Fecha de ingreso' },
  { clave: 'antiguedad', titulo: 'Antigüedad' },
  { clave: 'sueldo', titulo: 'Sueldo base', sensible: true },
  { clave: 'bs20', titulo: 'Sueldo mensual 20% (Bs)', sensible: true },
  { clave: 'bs80', titulo: 'Sueldo mensual 80% (Bs)', sensible: true },
  { clave: 'bs100', titulo: 'Sueldo mensual 100% (Bs)', sensible: true },
  { clave: 'familia', titulo: 'Carga familiar' },
  { clave: 'dependientes', titulo: 'Dependientes' },
  { clave: 'edad', titulo: 'Edad' },
  { clave: 'genero', titulo: 'Género' },
  { clave: 'civil', titulo: 'Estado civil' },
  { clave: 'instruccion', titulo: 'Grado de instrucción' },
  { clave: 'nacionalidad', titulo: 'Nacionalidad' },
  { clave: 'alergias', titulo: 'Alergias', sensible: true },
  { clave: 'telefono', titulo: 'Teléfono', sensible: true },
  { clave: 'correo', titulo: 'Correo', sensible: true },
  { clave: 'direccion', titulo: 'Dirección', sensible: true },
  { clave: 'pago', titulo: 'Método de pago', sensible: true },
  { clave: 'banco', titulo: 'Banco', sensible: true },
  { clave: 'tipo_cuenta', titulo: 'Tipo de cuenta', sensible: true },
  { clave: 'numero_cuenta', titulo: 'Número de cuenta', sensible: true },
  { clave: 'titular_cuenta', titulo: 'Titular de la cuenta', sensible: true },
  { clave: 'telefono_pago', titulo: 'Pago Móvil', sensible: true },
]

const principales = ['persona', 'cedula', 'rif', 'cargo', 'estado', 'antiguedad', 'sueldo', 'familia']
const clavesBancarias = new Set<string>(COLUMNAS_CUENTAS_BANCARIAS.map((c) => c.clave === 'banco_cuenta' ? 'banco' : c.clave))
const presetBancario = ['ficha', 'persona', 'cedula', 'cargo', 'departamento', 'estado', ...clavesBancarias]
const estiloControlesReporte = '[--border:var(--color-hairline)] [&_input.input]:w-full [&_input.input]:rounded-lg [&_input.input]:border [&_input.input]:border-hairline [&_input.input]:px-3 [&_input.input]:py-2'

const columnasBinance = [
  { clave: 'persona', titulo: 'Trabajador' },
  { clave: 'nombre', titulo: 'Nombre (Binance)' },
  { clave: 'correo', titulo: 'Correo (Binance)' },
  { clave: 'alias', titulo: 'Alias (Binance)' },
  { clave: 'id', titulo: 'ID de Binance' },
  { clave: 'trc20', titulo: 'TRC20' },
]

const columnasHistorial = [
  { clave: 'persona', titulo: 'Trabajador' },
  { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'anterior', titulo: 'Anterior' },
  { clave: 'nuevo', titulo: 'Nuevo' },
  { clave: 'motivo', titulo: 'Motivo' },
  { clave: 'registrado', titulo: 'Registrado por' },
]

const ambitos = [
  { id: 'directorio', label: 'Directorio activo' },
  { id: 'binance', label: 'Datos Binance' },
  { id: 'salarios', label: 'Histórico salarial' },
  { id: 'cargos', label: 'Histórico de cargos' },
] as const
type Ambito = (typeof ambitos)[number]['id']

interface Cambio {
  empleado_id: number
  fecha: string
  anterior: string | null
  nuevo: string | null
  motivo: string | null
  registrado_por: string | null
  departamento?: string | null
}

const dimensiones = [
  { valor: '', etiqueta: 'Detallado' },
  { valor: 'departamento', etiqueta: 'Por departamento' },
  { valor: 'cargo', etiqueta: 'Por cargo' },
  { valor: 'empresa', etiqueta: 'Por empresa' },
  { valor: 'estado', etiqueta: 'Por estado' },
  { valor: 'genero', etiqueta: 'Por género' },
  { valor: 'familia', etiqueta: 'Por carga familiar' },
  { valor: 'antiguedad', etiqueta: 'Por antigüedad' },
  { valor: 'instruccion', etiqueta: 'Por instrucción' },
]

const opciones = (valores: (string | null)[]) =>
  [...new Set(valores.filter((v): v is string => Boolean(v)))]
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map((valor) => ({ valor, etiqueta: valor }))

export function ReporteDinamicoPersonal({
  personal,
  total,
  cargas,
  empresa,
  empresaDetalle,
  emitidoPor,
  puedeRRHH,
  cerrar,
  abrirCarga,
}: {
  personal: Empleado[]
  total: number
  cargas: Map<number, CargasDeEmpleado>
  empresa: string
  empresaDetalle?: EmpresaPapel
  emitidoPor?: string
  puedeRRHH: boolean
  cerrar: () => void
  abrirCarga: () => void
}) {
  const tasa = useTasaDeHoy('USD')
  const [ambito, setAmbito] = useState<Ambito>('directorio')
  const [grupo, setGrupo] = useState('departamento')
  const [orden, setOrden] = useState('nombre')
  const [departamento, setDepartamento] = useState('')
  const [cargo, setCargo] = useState('')
  const [estado, setEstado] = useState('activo')
  const [genero, setGenero] = useState('')
  const [familia, setFamilia] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [marcadas, setMarcadas] = useState(principales)
  const [fichas, setFichas] = useState(false)
  const [horizontal, setHorizontal] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [pdf, setPdf] = useState<Blob | null>(null)
  const [verAbonos, setVerAbonos] = useState(false)

  const genteBase = personal.filter(
    (p) =>
      (!departamento || p.departamento === departamento) &&
      (!cargo || p.cargo === cargo) &&
      (!estado || p.activo === (estado === 'activo')) &&
      (!genero || (p.genero ?? 'SIN') === genero) &&
      (!familia || Boolean(cargas.get(p.id)?.tiene_carga_familiar) === (familia === 'si')),
  )
  genteBase.sort(
    (a, b) =>
      (orden === 'sueldo' && a.moneda_salario === b.moneda_salario
        ? Number(b.salario_base) - Number(a.salario_base)
        : orden === 'sueldo'
          ? a.moneda_salario.localeCompare(b.moneda_salario)
          : orden === 'ingreso'
            ? a.fecha_ingreso.localeCompare(b.fecha_ingreso)
            : 0) ||
      a.apellidos.localeCompare(b.apellidos, 'es') ||
      a.nombres.localeCompare(b.nombres, 'es'),
  )
  const ids = genteBase.map((p) => p.id)
  const mostrarDatosBancarios = puedeRRHH && ambito === 'directorio'
  const texto = ambito === 'directorio' ? busqueda.trim().toLowerCase() : ''

  // Cargar cuentas adicionales de pago cuando el usuario tiene permiso RRHH (aplica a Directorio y Binance).
  const cuentasPagoQ = useQuery({
    queryKey: ['nomina', 'reporte-dinamico', 'cuentas-pago', ids],
    enabled: puedeRRHH && ids.length > 0 && (ambito === 'directorio' || ambito === 'binance'),
    queryFn: async () => {
      const mapa = new Map<number, CuentaPago[]>()
      for (let i = 0; i < ids.length; i += 100) {
        const datos = desenvolver<{ empleado_id: number; cuentas: unknown }[]>(
          await supabase
            .from('empleado_cuentas_pago')
            .select('empleado_id,cuentas')
            .in('empleado_id', ids.slice(i, i + 100)),
        )
        for (const r of datos) mapa.set(r.empleado_id, leerCuentas({ cuentas: r.cuentas }))
      }
      return mapa
    },
  })
  const datosBancarios = mostrarDatosBancarios
    ? new Map(genteBase.map((p) => [p.id, cuentasReporteEmpleado(p, cuentasPagoQ.data?.get(p.id))]))
    : new Map<number, ReturnType<typeof cuentasReporteEmpleado>>()
  const gente = texto
    ? genteBase.filter((p) => [`${p.nombres} ${p.apellidos}`, p.cedula, p.cargo].some((dato) => dato.toLowerCase().includes(texto)) ||
        coincideBusquedaCuentas(datosBancarios.get(p.id)?.cuentas ?? [], texto))
    : genteBase

  const extra = useQuery({
    queryKey: ['nomina', 'reporte-dinamico', ambito, ids],
    enabled: (ambito === 'salarios' || ambito === 'cargos') && ids.length > 0,
    queryFn: async (): Promise<FilaReporte[]> => {
      const cambios = await rpc<Cambio[]>(
        ambito === 'salarios' ? 'rrhh_historico_salarial' : 'rrhh_historico_cargos',
        { p_ids: ids },
      )
      return cambios.map((c) => {
        const p = gente.find((x) => x.id === c.empleado_id)!
        return {
          grupo: '',
          valores: {
            persona: p.nombres + ' ' + p.apellidos,
            fecha: fechaHora(c.fecha),
            anterior: c.anterior ?? '',
            nuevo: c.nuevo ?? '',
            motivo: c.motivo ?? 'Sin motivo registrado',
            registrado: c.registrado_por ?? '',
            departamento: c.departamento ?? '',
          },
        }
      })
    },
  })

  const disponibles =
    ambito === 'directorio'
      ? columnasDirectorio.filter((c) => puedeRRHH || !c.sensible)
      : ambito === 'binance'
        ? columnasBinance
        : ambito === 'cargos'
          ? [...columnasHistorial, { clave: 'departamento', titulo: 'Departamento' }]
          : columnasHistorial
  const columnas = disponibles.filter((c) => marcadas.includes(c.clave))

  const filasBinance: FilaReporte[] =
    ambito === 'binance'
      ? gente.flatMap((p) => {
          const cuentas = cuentasPagoQ.data?.get(p.id) ?? []
          const cuenta = extraerDatosBinance({ cuentas })
          if (!Object.values(cuenta).some(Boolean)) return []
          return [{ grupo: '', valores: { persona: p.nombres + ' ' + p.apellidos, ...cuenta } }]
        })
      : []

  const filasDirectorio: FilaReporte[] =
    ambito === 'directorio'
      ? gente
          .map((p) => {
            const mensualBs =
              p.base_estipulacion !== 'MENSUAL'
                ? null
                : p.moneda_salario === 'VES'
                  ? Number(p.salario_base)
                  : p.moneda_salario === 'USD' && Number(tasa.data?.tasa) > 0
                    ? Number(p.salario_base) * Number(tasa.data?.tasa)
                    : null
            const c = cargas.get(p.id)
            const bank = datosBancarios.get(p.id)
            const { banco_cuenta, ...valoresCuenta } = columnasDeCuentas(bank?.cuentas ?? [])
            const valores = {
              ficha: p.ficha,
              persona: p.nombres + ' ' + p.apellidos,
              cedula: p.cedula,
              rif: p.rif ?? '',
              empresa,
              cargo: p.cargo,
              departamento: p.departamento ?? 'Sin departamento',
              estado: p.activo ? 'Activo' : 'Inactivo',
              ingreso: fecha(p.fecha_ingreso),
              antiguedad: p.fecha_ingreso_confirmada
                ? Math.max(
                    0,
                    Math.floor(
                      ((p.fecha_egreso ? Date.parse(p.fecha_egreso) : Date.now()) - Date.parse(p.fecha_ingreso)) /
                        31557600000,
                    ),
                  ) + ' años'
                : 'Por confirmar',
              sueldo: dinero(p.moneda_salario, p.salario_base),
              familia: c?.familiares ?? 0,
              bs20: mensualBs === null ? '' : dinero('VES', mensualBs * 0.2),
              bs80: mensualBs === null ? '' : dinero('VES', mensualBs * 0.8),
              bs100: mensualBs === null ? '' : dinero('VES', mensualBs),
              dependientes: c?.dependientes ?? 0,
              edad: edadEnAnios(p.fecha_nacimiento) ?? '',
              genero: p.genero ?? 'Sin indicar',
              civil: p.estado_civil ?? '',
              instruccion: p.grado_instruccion ?? '',
              nacionalidad: p.nacionalidad ?? '',
              alergias:
                p.tiene_alergias == null ? 'Sin indicar' : p.tiene_alergias ? p.alergias_detalle || 'Sí' : 'No',
              telefono: p.telefono ?? '',
              correo: p.correo ?? '',
              direccion: p.direccion ?? '',
              pago: p.forma_pago,
              ...valoresCuenta,
              banco: banco_cuenta,
              telefono_pago: bank?.telefonoPago ?? '',
            }
            return {
              grupo:
                grupo === 'familia'
                  ? valores.familia
                    ? 'Con carga familiar'
                    : 'Sin carga familiar'
                  : grupo
                    ? String(valores[grupo as keyof typeof valores] || 'Sin indicar')
                    : '',
              valores,
            }
          })
          .sort((a, b) => a.grupo.localeCompare(b.grupo, 'es', { numeric: true }))
      : []

  const filas: FilaReporte[] =
    ambito === 'directorio' ? filasDirectorio : ambito === 'binance' ? filasBinance : ids.length ? (extra.data ?? []) : []

  const incluyeCuenta = columnas.some((c) => clavesBancarias.has(c.clave))
  const tituloBase = ambitos.find((a) => a.id === ambito)?.label ?? 'Reporte de personal'
  const titulo =
    ambito === 'directorio' && incluyeCuenta ? 'Directorio de Personal y Cuentas Bancarias' : tituloBase
  const dimensionLabel =
    ambito === 'directorio'
      ? (dimensiones.find((d) => d.valor === grupo)?.etiqueta ?? 'Detallado')
      : tituloBase

  const filtrosResumen =
    [
      departamento ? `Depto: ${departamento}` : null,
      cargo ? `Cargo: ${cargo}` : null,
      estado ? `Estado: ${estado === 'activo' ? 'Solo activos' : 'Solo inactivos'}` : null,
      genero ? `Género: ${genero === 'SIN' ? 'Sin indicar' : genero}` : null,
      familia ? `Carga familiar: ${familia === 'si' ? 'Con carga' : 'Sin carga'}` : null,
      texto ? 'Búsqueda aplicada' : null,
    ]
      .filter(Boolean)
      .join(' · ') || null

  const activosCount = gente.filter((p) => p.activo).length
  const inactivosCount = gente.length - activosCount
  const conCuentaCount = filasDirectorio.filter((f) => Boolean(f.valores.numero_cuenta)).length
  const sinCuentaCount = Math.max(0, filasDirectorio.length - conCuentaCount)
  const deptosUnicos = new Set(gente.map((p) => p.departamento || 'Sin departamento')).size

  const resumenKpis: KpiReportePersonal[] =
    ambito === 'directorio'
      ? [
          {
            etiqueta: 'Personal listado',
            valor: gente.length.toLocaleString('es-VE'),
            sub: `De ${total.toLocaleString('es-VE')} en nómina`,
            tono: 'marca',
          },
          {
            etiqueta: 'Activos / Inactivos',
            valor: `${activosCount} / ${inactivosCount}`,
            sub: `${deptosUnicos} ${deptosUnicos === 1 ? 'departamento' : 'departamentos'}`,
            tono: 'verde',
          },
          ...(puedeRRHH && incluyeCuenta
            ? [
                {
                  etiqueta: 'Con N° de cuenta',
                  valor: conCuentaCount.toLocaleString('es-VE'),
                  sub: sinCuentaCount > 0 ? `${sinCuentaCount} sin cuenta registrada` : '100% con cuenta cargada',
                  tono: (sinCuentaCount > 0 ? 'naranja' : 'azul') as KpiReportePersonal['tono'],
                },
              ]
            : []),
          {
            etiqueta: 'Presentación',
            valor: `${columnas.length} datos`,
            sub: `${dimensionLabel} · ${fichas ? 'Fichas' : horizontal ? 'Horizontal' : 'Vertical'}`,
            tono: 'rotulo',
          },
        ]
      : [
          {
            etiqueta: 'Registros',
            valor: filas.length.toLocaleString('es-VE'),
            sub: `${gente.length} personas evaluadas`,
            tono: 'marca',
          },
          {
            etiqueta: 'Columnas',
            valor: String(columnas.length),
            sub: fichas ? 'Fichas ejecutivas' : horizontal ? 'Tabla horizontal' : 'Tabla vertical',
            tono: 'rotulo',
          },
        ]

  const requiereCuentas = ambito === 'binance' || (mostrarDatosBancarios && Boolean(texto)) ||
    columnas.some((c) => clavesBancarias.has(c.clave) || c.clave === 'telefono_pago')
  const cargandoDatos = extra.isFetching || (requiereCuentas && cuentasPagoQ.isFetching)

  async function exportar(formato: 'pdf' | 'xlsx' | 'csv' | 'txt', directorio = false) {
    if (incluyeCuenta && !directorio && formato !== 'pdf') {
      setVerAbonos(true)
      return
    }
    setError(null)
    setOcupado(true)
    try {
      const blob = await exportarReportePersonal({
        columnas,
        filas,
        titulo,
        empresa,
        empresaDetalle,
        emitidoPor,
        momento: new Date(),
        dimensionLabel,
        filtrosResumen,
        resumenKpis,
        formato,
        horizontal,
        fichas,
      })
      if (formato === 'pdf') setPdf(blob)
      else {
        const url = URL.createObjectURL(blob)
        const enlace = document.createElement('a')
        enlace.href = url
        enlace.download = (incluyeCuenta ? 'directorio-personal-cuentas.' : 'reporte-personal.') + formato
        enlace.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <Modal
        abierto
        ancho="xl"
        titulo="Personal · Nómina La Cantera"
        onCerrar={cerrar}
        acciones={
          <>
            <span className="mr-auto text-sm">
              {cargandoDatos ? 'Cargando datos…' : `${filas.length} registros · ${gente.length} de ${total} personas`}
            </span>
            <Button variant="ghost" onClick={cerrar}>
              Cerrar
            </Button>
            {incluyeCuenta && (
              <Button variant="ghost" disabled={ocupado || !filas.length || cargandoDatos}
                onClick={() => void exportar('csv', true)}>CSV del directorio para Excel</Button>
            )}
            {(['txt', 'csv', 'xlsx', 'pdf'] as const).map((f) => (
              <Button
                key={f}
                variant={f === 'pdf' ? 'primary' : 'outline'}
                disabled={ocupado || !columnas.length || !filas.length || cargandoDatos || (requiereCuentas && cuentasPagoQ.isError)}
                onClick={() => void exportar(f)}
              >
                {f === 'xlsx' ? 'Excel' : f.toUpperCase()}
              </Button>
            ))}
          </>
        }
      >
        <div className="grid gap-3">
          <Card className="flex flex-wrap items-center gap-2">
            <strong>Ámbito</strong>
            {ambitos
              .filter((a) => puedeRRHH || a.id === 'directorio' || a.id === 'cargos')
              .map((a) => (
                <Button
                  key={a.id}
                  size="sm"
                  variant={ambito === a.id ? 'primary' : 'outline'}
                  onClick={() => {
                    setAmbito(a.id)
                    setMarcadas(
                      a.id === 'directorio'
                        ? principales
                        : (a.id === 'binance' ? columnasBinance : columnasHistorial).map((c) => c.clave),
                    )
                  }}
                >
                  {a.label}
                </Button>
              ))}
            {puedeRRHH && (
              <Button size="sm" variant="outline" onClick={abrirCarga}>
                Carga masiva · Nómina
              </Button>
            )}
          </Card>
          {ambito === 'directorio' && (
            <Card className="grid gap-2">
              <strong>Dimensión principal</strong>
              <div className="flex flex-wrap gap-2">
                {dimensiones.map((d) => (
                  <Button
                    key={d.valor}
                    size="sm"
                    variant={grupo === d.valor ? 'primary' : 'outline'}
                    onClick={() => setGrupo(d.valor)}
                  >
                    {d.etiqueta}
                  </Button>
                ))}
              </div>
            </Card>
          )}
          <Card className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <p className="text-sm">
              <strong>Empresa / Nómina</strong>
              <br />
              {empresa}
            </p>
            <Select
              label="Departamento"
              vacio="Todos"
              value={departamento}
              onChange={(e) => setDepartamento(e.target.value)}
              opciones={opciones(personal.map((p) => p.departamento))}
            />
            <Select
              label="Cargo"
              vacio="Todos"
              value={cargo}
              onChange={(e) => setCargo(e.target.value)}
              opciones={opciones(personal.map((p) => p.cargo))}
            />
            <Select
              label="Estado"
              vacio="Todos"
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              opciones={[
                { valor: 'activo', etiqueta: 'Activo' },
                { valor: 'inactivo', etiqueta: 'Inactivo' },
              ]}
            />
            <Select
              label="Género"
              vacio="Todos"
              value={genero}
              onChange={(e) => setGenero(e.target.value)}
              opciones={[
                { valor: 'MASCULINO', etiqueta: 'Masculino' },
                { valor: 'FEMENINO', etiqueta: 'Femenino' },
                { valor: 'SIN', etiqueta: 'Sin indicar' },
              ]}
            />
            <Select
              label="Carga familiar"
              vacio="Todos"
              value={familia}
              onChange={(e) => setFamilia(e.target.value)}
              opciones={[
                { valor: 'si', etiqueta: 'Con carga' },
                { valor: 'no', etiqueta: 'Sin carga' },
              ]}
            />
            {ambito === 'directorio' && <Input type="search" label="Buscar personal" sinNormalizar
              placeholder={puedeRRHH ? 'Nombre, cédula, banco o cuenta…' : 'Nombre, cédula o cargo…'}
              value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} />}
          </Card>
          <Card className={`grid gap-3 ${estiloControlesReporte}`}>
            <div className="flex flex-wrap items-center gap-2">
              <strong className="mr-auto">Columnas y datos a mostrar ({columnas.length})</strong>
              {ambito === 'directorio' && (
                <>
                  <Button size="sm" variant="outline" onClick={() => setMarcadas(principales)}>
                    Principales
                  </Button>
                  {puedeRRHH && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Landmark />}
                      onClick={() => {
                        setMarcadas(presetBancario)
                        setHorizontal(true)
                      }}
                    >
                      Datos bancarios
                    </Button>
                  )}
                </>
              )}
              <Button size="sm" variant="outline" onClick={() => setMarcadas(disponibles.map((c) => c.clave))}>
                Todas
              </Button>
              <Button size="sm" variant="outline" onClick={() => setMarcadas([])}>
                Ninguna
              </Button>
            </div>
            {ambito === 'directorio' && puedeRRHH && (
              <p className="text-ink/60 text-xs">
                {tasa.data
                  ? `Conversión de sueldo mensual en USD · BCV ${fecha(tasa.data.fecha)} · ${dinero('VES', tasa.data.tasa)} por USD`
                  : 'Sin tasa BCV disponible para convertir sueldos en USD.'}
                {incluyeCuenta && !cargandoDatos && !cuentasPagoQ.isError ? ` · ${conCuentaCount} de ${gente.length} personas con N° de cuenta registrado.` : ''}
              </p>
            )}
            <SelectorColumnasRrhh
              key={ambito}
              columnas={disponibles.map(({ clave, titulo }) => ({ clave, etiqueta: titulo }))}
              seleccionadas={marcadas}
              alternar={(clave) => setMarcadas((actual) =>
                actual.includes(clave) ? actual.filter((c) => c !== clave) : [...actual, clave])}
            />
          </Card>
          <Card className="flex flex-wrap items-end gap-3">
            <Select
              label="Formato PDF"
              value={fichas ? 'fichas' : 'tabla'}
              onChange={(e) => setFichas(e.target.value === 'fichas')}
              opciones={[
                { valor: 'tabla', etiqueta: 'Tabla tabular' },
                { valor: 'fichas', etiqueta: 'Fichas ejecutivas' },
              ]}
            />
            <Select
              label="Orientación PDF"
              value={horizontal ? 'h' : 'v'}
              onChange={(e) => setHorizontal(e.target.value === 'h')}
              opciones={[
                { valor: 'h', etiqueta: 'Horizontal' },
                { valor: 'v', etiqueta: 'Vertical' },
              ]}
            />
            <Select
              label="Ordenar por"
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
              opciones={[
                { valor: 'nombre', etiqueta: 'Apellido' },
                { valor: 'ingreso', etiqueta: 'Fecha de ingreso' },
                ...(puedeRRHH ? [{ valor: 'sueldo', etiqueta: 'Sueldo base por moneda' }] : []),
              ]}
            />
          </Card>
          {error && <ErrorDeCarga error={error} />}
          {extra.error && <ErrorDeCarga error={extra.error} />}
          {cuentasPagoQ.error && <ErrorDeCarga error={cuentasPagoQ.error} />}
          {cargandoDatos ? (
            <Cargando compacto texto="Cargando datos…" />
          ) : (
            columnas.length > 0 && (
              <Card className="overflow-x-auto">
                <h3 className="mb-2 font-semibold">Vista previa</h3>
                {filas.length ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        {grupo && ambito === 'directorio' && <th className="p-2 text-left">Grupo</th>}
                        {columnas.map((c) => (
                          <th key={c.clave} className="p-2 text-left">
                            {c.titulo}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filas.slice(0, 8).map((f, i) => (
                        <tr key={i} className="border-hairline border-t">
                          {grupo && ambito === 'directorio' && <td className="p-2">{f.grupo}</td>}
                          {columnas.map((c) => (
                            <td key={c.clave} className="p-2">
                              {f.valores[c.clave] || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p>Sin registros para estos filtros.</p>
                )}
              </Card>
            )
          )}
        </div>
      </Modal>
      {verAbonos && <ModalPagoBancario abierto soloFormatoAbonos empleadosIncluidos={gente.map(persona => persona.id)}
        onCerrar={() => setVerAbonos(false)} onVerPdf={(vista) => setPdf(vista.blob)} />}
      {pdf && (
        <Visor
          abierto
          onCerrar={() => setPdf(null)}
          blob={pdf}
          nombreArchivo={incluyeCuenta ? 'directorio-personal-cuentas.pdf' : 'reporte-personal.pdf'}
          titulo={titulo}
        />
      )}
    </>
  )
}
