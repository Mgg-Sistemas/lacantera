import { useMemo, useState } from 'react'
import { Check, CheckCircle2, Clock, RotateCcw, Search, Undo2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import {
  esFechaIso,
  lunesDeSemana,
  sumarDiasIso,
  useAcarreosDiaEntre,
  useMarcarAcarreosPagados,
  type AcarreoDia,
} from '@/lib/api/acarreos'
import { hoyEnCaracas } from '@/lib/api/tasas'
import { useMisAcciones } from '@/lib/api/usuarios'
import { dolares, enteros, fecha as fmtFecha } from '@/lib/formato'

type FiltroEstadoPago = 'TODOS' | 'PENDIENTE' | 'PAGADO' | 'PARCIAL'

const claveFila = (f: AcarreoDia) =>
  `${f.fecha}|${f.transportista}|${f.vehiculo_id ?? ''}|${f.maquina_id ?? ''}|${f.ruta_id ?? f.tramo ?? ''}`

const estadoPagoFila = (f: AcarreoDia): 'PAGADO' | 'PARCIAL' | 'PENDIENTE' => {
  const pag = Number(f.viajes_pagados ?? 0)
  if (f.viajes > 0 && pag >= f.viajes) return 'PAGADO'
  if (pag > 0) return 'PARCIAL'
  return 'PENDIENTE'
}

const inicioDeMes = (iso: string) => `${iso.slice(0, 7)}-01`

function mesAnterior(iso: string): { desde: string; hasta: string } {
  const [y, m] = iso.slice(0, 7).split('-').map(Number)
  const dIni = new Date(Date.UTC(y, m - 2, 1))
  const dFin = new Date(Date.UTC(y, m - 1, 0))
  return {
    desde: dIni.toISOString().slice(0, 10),
    hasta: dFin.toISOString().slice(0, 10),
  }
}

export function PestanaControlPagos() {
  const hoy = hoyEnCaracas()
  const [desde, setDesde] = useState(inicioDeMes(hoy))
  const [hasta, setHasta] = useState(hoy)
  const [empresa, setEmpresa] = useState('')
  const [camion, setCamion] = useState('')
  const [ruta, setRuta] = useState('')
  const [estadoPago, setEstadoPago] = useState<FiltroEstadoPago>('TODOS')
  const [busqueda, setBusqueda] = useState('')
  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(() => new Set())

  const [modalPago, setModalPago] = useState<{
    filas: AcarreoDia[]
    pagado: boolean
    titulo: string
  } | null>(null)
  const [referencia, setReferencia] = useState('')

  const { puede: puedeAccion } = useMisAcciones()
  const puedeGestionarPagos = puedeAccion('EXPLOTACION.VER_PAGO_VIAJES')

  const rangoValido = esFechaIso(desde) && esFechaIso(hasta) && desde <= hasta
  const consulta = useAcarreosDiaEntre(rangoValido ? desde : '', rangoValido ? hasta : '')
  const marcar = useMarcarAcarreosPagados()

  // Solo filas que tengan viajes aprobados/registrados
  const filasConViajes = useMemo(
    () => (consulta.data ?? []).filter((f) => f.viajes > 0),
    [consulta.data],
  )

  const empresas = useMemo(
    () => [...new Set(filasConViajes.map((f) => f.transportista))].sort((a, b) => a.localeCompare(b, 'es')),
    [filasConViajes],
  )

  const camionesDisponibles = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const f of filasConViajes) {
      if (empresa && f.transportista !== empresa) continue
      const key = f.placa || f.vehiculo || ''
      if (!key) continue
      const etiqueta = [f.placa, f.vehiculo, f.chofer ? `(${f.chofer})` : null].filter(Boolean).join(' · ')
      if (!mapa.has(key)) mapa.set(key, etiqueta)
    }
    return [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'))
  }, [filasConViajes, empresa])

  const rutasDisponibles = useMemo(() => {
    const set = new Set<string>()
    for (const f of filasConViajes) {
      if (empresa && f.transportista !== empresa) continue
      if (f.ruta) set.add(f.ruta)
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'es'))
  }, [filasConViajes, empresa])

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return filasConViajes
      .filter((f) => {
        if (empresa && f.transportista !== empresa) return false
        if (camion && (f.placa || f.vehiculo || '') !== camion) return false
        if (ruta && (f.ruta ?? '') !== ruta) return false
        const st = estadoPagoFila(f)
        if (estadoPago !== 'TODOS' && st !== estadoPago) return false
        if (!q) return true
        return (
          f.transportista.toLowerCase().includes(q) ||
          (f.placa ?? '').toLowerCase().includes(q) ||
          (f.vehiculo ?? '').toLowerCase().includes(q) ||
          (f.chofer ?? '').toLowerCase().includes(q) ||
          (f.ruta ?? '').toLowerCase().includes(q) ||
          (f.pago_referencia ?? '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || a.transportista.localeCompare(b.transportista, 'es'))
  }, [filasConViajes, empresa, camion, ruta, estadoPago, busqueda])

  const resumen = useMemo(() => {
    let viajesTotal = 0
    let viajesPagados = 0
    let viajesPendientes = 0
    let montoTotal = 0
    let montoPagado = 0
    let montoPendiente = 0
    const hayDinero = filtradas.some((f) => f.monto_usd !== null)

    for (const f of filtradas) {
      const vp = Number(f.viajes_pagados ?? 0)
      const vPend = f.viajes_pendientes_pago != null ? Number(f.viajes_pendientes_pago) : Math.max(0, f.viajes - vp)
      viajesTotal += f.viajes
      viajesPagados += vp
      viajesPendientes += vPend
      montoTotal += Number(f.monto_usd ?? 0)
      montoPagado += Number(f.monto_pagado_usd ?? 0)
      montoPendiente +=
        f.monto_pendiente_usd != null ? Number(f.monto_pendiente_usd) : Math.max(0, Number(f.monto_usd ?? 0) - Number(f.monto_pagado_usd ?? 0))
    }
    const avance = montoTotal > 0 ? (montoPagado / montoTotal) * 100 : viajesTotal > 0 ? (viajesPagados / viajesTotal) * 100 : 0
    return {
      viajesTotal,
      viajesPagados,
      viajesPendientes,
      montoTotal,
      montoPagado,
      montoPendiente,
      hayDinero,
      avance,
    }
  }, [filtradas])

  const todasMarcadas =
    filtradas.length > 0 && filtradas.every((f) => seleccionadas.has(claveFila(f)))

  const alternarTodas = () => {
    if (todasMarcadas) {
      setSeleccionadas(new Set())
    } else {
      setSeleccionadas(new Set(filtradas.map(claveFila)))
    }
  }

  const alternarFila = (f: AcarreoDia) => {
    const k = claveFila(f)
    setSeleccionadas((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })
  }

  const filasSeleccionadas = useMemo(
    () => filtradas.filter((f) => seleccionadas.has(claveFila(f))),
    [filtradas, seleccionadas],
  )

  const ejecutarAccionModal = async () => {
    if (!modalPago) return
    for (const f of modalPago.filas) {
      await marcar.mutateAsync({
        desde: f.fecha,
        hasta: f.fecha,
        pagado: modalPago.pagado,
        transportista: f.transportista,
        vehiculoId: f.vehiculo_id,
        maquinaId: f.maquina_id,
        rutaId: f.ruta_id,
        referencia: modalPago.pagado ? referencia : null,
      })
    }
    setSeleccionadas(new Set())
    setReferencia('')
    setModalPago(null)
  }

  const abrirModal = (filas: AcarreoDia[], pagado: boolean, titulo: string) => {
    marcar.reset()
    setReferencia('')
    setModalPago({ filas, pagado, titulo })
  }

  const pendientesFiltradas = useMemo(
    () => filtradas.filter((f) => estadoPagoFila(f) !== 'PAGADO'),
    [filtradas],
  )

  return (
    <div className="space-y-4">
      {/* ── Tarjetas KPI ── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-ink/50 text-xs font-semibold tracking-wide uppercase">Total en filtro</p>
          <p className="tabular text-ink/90 mt-1 text-2xl font-semibold">
            {resumen.hayDinero ? dolares(resumen.montoTotal) : `${enteros(resumen.viajesTotal)} viajes`}
          </p>
          <p className="text-ink/50 mt-1 text-xs">{enteros(resumen.viajesTotal)} viajes aprobados</p>
        </Card>
        <Card>
          <p className="text-ink/50 text-xs font-semibold tracking-wide uppercase">Pendiente por pagar</p>
          <p className="tabular text-warning mt-1 text-2xl font-semibold">
            {resumen.hayDinero ? dolares(resumen.montoPendiente) : `${enteros(resumen.viajesPendientes)} viajes`}
          </p>
          <p className="text-ink/50 mt-1 text-xs">{enteros(resumen.viajesPendientes)} viajes sin pagar</p>
        </Card>
        <Card>
          <p className="text-ink/50 text-xs font-semibold tracking-wide uppercase">Ya pagado</p>
          <p className="tabular text-success mt-1 text-2xl font-semibold">
            {resumen.hayDinero ? dolares(resumen.montoPagado) : `${enteros(resumen.viajesPagados)} viajes`}
          </p>
          <p className="text-ink/50 mt-1 text-xs">{enteros(resumen.viajesPagados)} viajes marcados como pagados</p>
        </Card>
        <Card>
          <p className="text-ink/50 text-xs font-semibold tracking-wide uppercase">Avance de pago</p>
          <p className="tabular text-ink/90 mt-1 text-2xl font-semibold">
            {resumen.avance.toLocaleString('es-VE', { maximumFractionDigits: 1 })} %
          </p>
          <div className="bg-ink/10 mt-2 h-1.5 w-full overflow-hidden rounded-full">
            <div
              className="bg-success h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, resumen.avance))}%` }}
            />
          </div>
        </Card>
      </div>

      {/* ── Filtros ── */}
      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            label="Desde"
            type="date"
            value={desde}
            max={hoy}
            onChange={(e) => {
              setDesde(e.target.value)
              setSeleccionadas(new Set())
            }}
          />
          <Input
            label="Hasta"
            type="date"
            value={hasta}
            max={hoy}
            onChange={(e) => {
              setHasta(e.target.value)
              setSeleccionadas(new Set())
            }}
          />
          <Select
            label="Empresa / Compañía"
            value={empresa}
            onChange={(e) => {
              setEmpresa(e.target.value)
              setCamion('')
              setRuta('')
              setSeleccionadas(new Set())
            }}
            opciones={[
              { valor: '', etiqueta: 'Todas las empresas' },
              ...empresas.map((e) => ({ valor: e, etiqueta: e })),
            ]}
          />
          <Select
            label="Camión / Equipo"
            value={camion}
            onChange={(e) => {
              setCamion(e.target.value)
              setSeleccionadas(new Set())
            }}
            opciones={[
              { valor: '', etiqueta: 'Todos los camiones' },
              ...camionesDisponibles.map(([val, etiq]) => ({ valor: val, etiqueta: etiq })),
            ]}
          />
          <Select
            label="Ruta"
            value={ruta}
            onChange={(e) => {
              setRuta(e.target.value)
              setSeleccionadas(new Set())
            }}
            opciones={[
              { valor: '', etiqueta: 'Todas las rutas' },
              ...rutasDisponibles.map((r) => ({ valor: r, etiqueta: r })),
            ]}
          />
          <Select
            label="Estado de pago"
            value={estadoPago}
            onChange={(e) => {
              setEstadoPago(e.target.value as FiltroEstadoPago)
              setSeleccionadas(new Set())
            }}
            opciones={[
              { valor: 'TODOS', etiqueta: 'Todos' },
              { valor: 'PENDIENTE', etiqueta: 'Pendientes por pagar' },
              { valor: 'PAGADO', etiqueta: 'Ya pagados' },
              { valor: 'PARCIAL', etiqueta: 'Pagados parcialmente' },
            ]}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[220px] flex-1 sm:max-w-md">
            <Input
              label="Buscar"
              icon={<Search />}
              placeholder="Buscar por placa, chofer, empresa, ruta o referencia de pago…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-ink/45 mr-1">Atajos:</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDesde(hoy)
                setHasta(hoy)
              }}
            >
              Hoy
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const lun = lunesDeSemana(hoy)
                setDesde(lun)
                setHasta(hoy)
              }}
            >
              Esta semana
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const lunPas = sumarDiasIso(lunesDeSemana(hoy), -7)
                setDesde(lunPas)
                setHasta(sumarDiasIso(lunPas, 6))
              }}
            >
              Semana pasada
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDesde(inicioDeMes(hoy))
                setHasta(hoy)
              }}
            >
              Este mes
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const mp = mesAnterior(hoy)
                setDesde(mp.desde)
                setHasta(mp.hasta)
              }}
            >
              Mes pasado
            </Button>
          </div>
        </div>
      </Card>

      {/* ── Barra de acciones masivas ── */}
      {puedeGestionarPagos && filtradas.length > 0 ? (
        <div className="border-hairline bg-surface flex flex-wrap items-center justify-between gap-2 rounded-[6px] border px-4 py-2.5 text-sm">
          <span className="text-ink/70">
            {filasSeleccionadas.length > 0
              ? `${filasSeleccionadas.length} ${filasSeleccionadas.length === 1 ? 'registro seleccionado' : 'registros seleccionados'}`
              : `${filtradas.length} ${filtradas.length === 1 ? 'registro encontrado' : 'registros encontrados'}`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {filasSeleccionadas.length > 0 ? (
              <>
                <Button
                  size="sm"
                  icon={<Check />}
                  onClick={() =>
                    abrirModal(
                      filasSeleccionadas.filter((f) => estadoPagoFila(f) !== 'PAGADO'),
                      true,
                      `Marcar ${filasSeleccionadas.length} registro(s) como pagados`,
                    )
                  }
                  disabled={filasSeleccionadas.every((f) => estadoPagoFila(f) === 'PAGADO')}
                >
                  Marcar seleccionados como pagados
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Undo2 />}
                  onClick={() =>
                    abrirModal(
                      filasSeleccionadas.filter((f) => estadoPagoFila(f) !== 'PENDIENTE'),
                      false,
                      `Desmarcar ${filasSeleccionadas.length} registro(s) pagados`,
                    )
                  }
                  disabled={filasSeleccionadas.every((f) => estadoPagoFila(f) === 'PENDIENTE')}
                >
                  Desmarcar pagados
                </Button>
              </>
            ) : pendientesFiltradas.length > 0 ? (
              <Button
                size="sm"
                variant="outline"
                icon={<CheckCircle2 />}
                onClick={() =>
                  abrirModal(
                    pendientesFiltradas,
                    true,
                    `Marcar todo el filtro como pagado (${pendientesFiltradas.length} registros)`,
                  )
                }
              >
                Marcar todo lo filtrado como pagado ({pendientesFiltradas.length})
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ── Tabla ── */}
      {consulta.isPending ? <Cargando /> : null}
      {consulta.error ? <ErrorDeCarga error={consulta.error} /> : null}

      {!consulta.isPending && !consulta.error && filtradas.length === 0 ? (
        <Card>
          <Vacio
            icono={<Clock />}
            titulo="Sin acarreos para esos filtros"
            descripcion="Ajusta el rango de fechas, la empresa, el camión o el estado de pago."
          />
        </Card>
      ) : null}

      {filtradas.length > 0 ? (
        <Card flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="text-ink/50 border-hairline border-b text-left text-xs uppercase">
                  {puedeGestionarPagos ? (
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Seleccionar todos"
                        className="accent-royal-600 size-4 cursor-pointer"
                        checked={todasMarcadas}
                        onChange={alternarTodas}
                      />
                    </th>
                  ) : null}
                  <th className="px-3 py-2.5 font-semibold">Fecha</th>
                  <th className="px-3 py-2.5 font-semibold">Empresa</th>
                  <th className="px-3 py-2.5 font-semibold">Camión / Chofer</th>
                  <th className="px-3 py-2.5 font-semibold">Ruta</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Viajes</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Monto ($)</th>
                  <th className="px-3 py-2.5 font-semibold">Estado pago</th>
                  {puedeGestionarPagos ? <th className="px-4 py-2.5 text-right font-semibold">Acción</th> : null}
                </tr>
              </thead>
              <tbody className="divide-hairline divide-y">
                {filtradas.map((f) => {
                  const k = claveFila(f)
                  const st = estadoPagoFila(f)
                  const marcada = seleccionadas.has(k)
                  return (
                    <tr
                      key={k}
                      className={
                        st === 'PAGADO'
                          ? 'bg-success/6 hover:bg-success/10'
                          : marcada
                            ? 'bg-royal-500/8'
                            : 'hover:bg-ink/3'
                      }
                    >
                      {puedeGestionarPagos ? (
                        <td className="px-4 py-3 align-top">
                          <input
                            type="checkbox"
                            aria-label={`Seleccionar ${f.transportista} ${f.fecha}`}
                            className="accent-royal-600 size-4 cursor-pointer"
                            checked={marcada}
                            onChange={() => alternarFila(f)}
                          />
                        </td>
                      ) : null}
                      <td className="text-ink/80 px-3 py-3 align-top whitespace-nowrap">{fmtFecha(f.fecha)}</td>
                      <td className="text-ink/90 px-3 py-3 align-top font-medium">{f.transportista}</td>
                      <td className="px-3 py-3 align-top">
                        <p className="text-ink/85 font-medium">{f.placa ?? f.vehiculo ?? '—'}</p>
                        <p className="text-ink/50 text-xs">
                          {[f.vehiculo && f.vehiculo !== f.placa ? f.vehiculo : null, f.chofer].filter(Boolean).join(' · ') || '—'}
                        </p>
                      </td>
                      <td className="text-ink/75 px-3 py-3 align-top">{f.ruta ?? f.tramo ?? '—'}</td>
                      <td className="tabular text-ink/85 px-3 py-3 text-right align-top">
                        {enteros(f.viajes)}
                        {st === 'PARCIAL' ? (
                          <span className="text-ink/50 block text-xs">
                            {enteros(f.viajes_pagados ?? 0)} pag.
                          </span>
                        ) : null}
                      </td>
                      <td className="tabular text-ink/90 px-3 py-3 text-right align-top font-semibold whitespace-nowrap">
                        {f.monto_usd !== null ? dolares(f.monto_usd) : '—'}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <Chip tone={st === 'PAGADO' ? 'success' : st === 'PARCIAL' ? 'info' : 'warning'}>
                          {st === 'PAGADO' ? 'Pagado' : st === 'PARCIAL' ? 'Parcial' : 'Pendiente'}
                        </Chip>
                        {f.pago_referencia ? (
                          <p className="text-ink/55 mt-1 text-xs">Ref: {f.pago_referencia}</p>
                        ) : null}
                        {f.pagado_por_nombre ? (
                          <p className="text-ink/40 text-[11px]">Por {f.pagado_por_nombre}</p>
                        ) : null}
                      </td>
                      {puedeGestionarPagos ? (
                        <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                          {st !== 'PAGADO' ? (
                            <Button
                              size="sm"
                              variant="soft"
                              icon={<Check />}
                              onClick={() =>
                                abrirModal(
                                  [f],
                                  true,
                                  `Marcar pago · ${f.transportista} (${f.placa ?? f.vehiculo ?? fmtFecha(f.fecha)})`,
                                )
                              }
                            >
                              Marcar pagado
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={<RotateCcw />}
                              onClick={() =>
                                abrirModal(
                                  [f],
                                  false,
                                  `Desmarcar pago · ${f.transportista} (${f.placa ?? f.vehiculo ?? fmtFecha(f.fecha)})`,
                                )
                              }
                            >
                              Desmarcar
                            </Button>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* ── Modal confirmar marcar / desmarcar pago ── */}
      {modalPago ? (
        <Modal
          abierto
          ancho="sm"
          onCerrar={() => setModalPago(null)}
          titulo={modalPago.titulo}
          descripcion={
            modalPago.pagado
              ? 'Los viajes aprobados de estos registros quedarán marcados como pagados.'
              : 'Los viajes volverán a estado pendiente por pagar.'
          }
          acciones={
            <>
              <Button variant="ghost" onClick={() => setModalPago(null)}>
                Cancelar
              </Button>
              <Button
                variant={modalPago.pagado ? 'primary' : 'danger'}
                disabled={marcar.isPending}
                onClick={() => void ejecutarAccionModal()}
              >
                {marcar.isPending
                  ? 'Guardando…'
                  : modalPago.pagado
                    ? 'Confirmar pago hecho'
                    : 'Confirmar desmarcar'}
              </Button>
            </>
          }
        >
          <div className="space-y-3 text-sm">
            <p className="text-ink/75">
              Total afectado:{' '}
              <strong>
                {enteros(modalPago.filas.reduce((s, f) => s + f.viajes, 0))} viajes
              </strong>
              {modalPago.filas.some((f) => f.monto_usd !== null) ? (
                <>
                  {' · '}
                  <strong>
                    {dolares(modalPago.filas.reduce((s, f) => s + Number(f.monto_usd ?? 0), 0))}
                  </strong>
                </>
              ) : null}
            </p>
            {modalPago.pagado ? (
              <Input
                label="Referencia o nota del pago (opcional)"
                placeholder="Ej.: Transferencia #4582 · Pago efectivo · Semana 47"
                maxLength={120}
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
              />
            ) : null}
            {marcar.error ? <ErrorDeCarga error={marcar.error} /> : null}
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
