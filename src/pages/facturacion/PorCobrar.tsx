import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Building2, ChevronDown, Coins, FileText } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { StatCard } from '@/components/StatCard'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { cn } from '@/lib/cn'
import { dinero, documento, dolares, dolaresRedondos, fecha } from '@/lib/formato'
import {
  usePorCobrar,
  usePorCobrarAProveedores,
  type PorCobrarAProveedor,
} from '@/lib/api/facturacion'
import { useNotasEntrega } from '@/lib/api/ventas'

/**
 * Lo que deben los clientes.
 *
 * Se agrupa por cliente y no por factura porque así es como se cobra: no se
 * llama por "la factura 31", se llama a Constructora del Sur, que tiene tres
 * facturas pendientes.
 *
 * SIN VENCIMIENTO NI MORA (11/11/2026). Pedido: «que las cuentas por cobrar no
 * tengan fecha de vencimiento, solo que queden en status pendiente por cobrar;
 * quitar el estado vencido y los días de mora». Ya no hay columna «Vence» ni
 * «Antigüedad», ni total vencido: cada documento está «Por cobrar» hasta que
 * se cobra, y el orden es de quien más debe a quien menos.
 *
 * LAS NOTAS DE DESPACHO PENDIENTES POR COBRAR ENTRAN AL GRUPO DE SU CLIENTE
 * (20/10/2026). Christopher: «las notas de despacho que son cuentas por cobrar
 * debería poder verlas también desde cuentas por cobrar». Nacieron el 12/10
 * como recordatorio aparte, y separadas esta pantalla mentía: decía que un
 * cliente debía dos facturas cuando también se llevó tres gandolas sin
 * facturar. Entran las que siguen vivas, sin cobrar y SIN factura — la que ya
 * se facturó cobra por su factura, que ya está aquí, y sumarla dos veces
 * sería inventarse la deuda.
 */

/** Una factura con saldo o una nota de despacho pendiente, ya igualadas. */
interface RenglonPorCobrar {
  clave: string
  tipo: 'FACTURA' | 'NOTA'
  numero: string
  /** El número de control de la factura; la nota no tiene y lo dice. */
  detalle: string
  emitida: string
  moneda: string
  total: string
  saldoUsd: number
}

interface Grupo {
  cliente: string
  rif: string
  renglones: RenglonPorCobrar[]
  facturas: number
  notas: number
  usd: number
}

export function PorCobrar() {
  const { data, isPending, error } = usePorCobrar()
  const proveedores = usePorCobrarAProveedores()
  // Las notas marcadas pendientes y aún sin cobrar; lo demás se filtra abajo.
  const notas = useNotasEntrega({ cobro: 'PENDIENTE' })
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set())
  const alternar = (clave: string) =>
    setAbiertos((prev) => {
      const next = new Set(prev)
      if (next.has(clave)) next.delete(clave)
      else next.add(clave)
      return next
    })

  /*
    LOS PROVEEDORES QUE DEBEN VAN APARTE Y EN SU MONEDA.

    Nacen en Compras: un pago con material que valió más que la orden y se
    dejó «por cobrar». No son facturas, no tienen vencimiento y el saldo está
    en la moneda de la orden, sin tasa congelada; convertirlo con la de hoy
    sería inventar. Por eso se listan aparte, cada uno en su moneda, y al
    total en dólares solo suman los que ya están en dólares.
  */
  const deProveedores = useMemo(() => {
    const porProveedor = new Map<string, { proveedor: string; rif: string; saldos: PorCobrarAProveedor[] }>()
    for (const s of proveedores.data ?? []) {
      const g = porProveedor.get(s.rif) ?? { proveedor: s.proveedor, rif: s.rif, saldos: [] }
      g.saldos.push(s)
      porProveedor.set(s.rif, g)
    }
    return [...porProveedor.values()]
  }, [proveedores.data])
  const proveedoresUsd = (proveedores.data ?? [])
    .filter((s) => s.moneda === 'USD')
    .reduce((s, x) => s + Number(x.pendiente), 0)
  const proveedoresOtraMoneda = (proveedores.data ?? []).some((s) => s.moneda !== 'USD')

  const grupos = useMemo<Grupo[]>(() => {
    const mapa = new Map<string, Grupo>()
    const grupoDe = (cliente: string, rif: string): Grupo => {
      const g = mapa.get(cliente) ?? {
        cliente,
        rif,
        renglones: [],
        facturas: 0,
        notas: 0,
        usd: 0,
      }
      mapa.set(cliente, g)
      return g
    }
    const anotar = (g: Grupo, r: RenglonPorCobrar) => {
      g.renglones.push(r)
      g.usd += r.saldoUsd
    }

    for (const f of data ?? []) {
      const g = grupoDe(f.cliente, f.cliente_rif)
      g.facturas += 1
      anotar(g, {
        clave: `F-${f.factura_id}`,
        tipo: 'FACTURA',
        numero: f.numero,
        detalle: f.numero_control,
        emitida: f.fecha,
        moneda: f.moneda,
        total: f.total,
        saldoUsd: Number(f.saldo_usd),
      })
    }

    for (const n of notas.data ?? []) {
      if (!n.cliente || n.estado === 'ANULADA' || n.factura_id !== null) continue
      const g = grupoDe(n.cliente, n.cliente_rif ?? '')
      g.notas += 1
      anotar(g, {
        clave: `N-${n.id}`,
        tipo: 'NOTA',
        numero: n.numero,
        detalle: 'Nota de despacho',
        emitida: n.fecha,
        moneda: n.moneda,
        total: n.total,
        saldoUsd: Number(n.total_usd),
      })
    }

    // Dentro del cliente, lo más viejo primero; entre clientes, quien más debe.
    for (const g of mapa.values()) {
      g.renglones.sort((a, b) => a.emitida.localeCompare(b.emitida) || b.saldoUsd - a.saldoUsd)
    }
    return [...mapa.values()].sort((a, b) => b.usd - a.usd)
  }, [data, notas.data])

  const total = grupos.reduce((s, g) => s + g.usd, 0) + proveedoresUsd
  const documentos = grupos.reduce((s, g) => s + g.renglones.length, 0)
  const hayAlgo = grupos.length > 0 || deProveedores.length > 0

  return (
    <>
      <PageHeader
        title="Cuentas por cobrar"
        description="Facturas con saldo pendiente y notas de despacho pendientes por cobrar, agrupadas por cliente. El saldo se expresa en dólares."
      />

      {isPending ? <Cargando /> : null}
      {error ? <ErrorDeCarga error={error} /> : null}

      {data && !proveedores.isPending && !notas.isPending && !hayAlgo ? (
        <Card>
          <Vacio
            icono={<Coins />}
            titulo="Sin saldos por cobrar"
            descripcion="Todas las facturas están cobradas, ninguna nota de despacho espera su pago y ningún proveedor adeuda diferencias. Aparecen aquí las facturas a crédito o con saldo, las notas de despacho marcadas pendientes por cobrar y los pagos con material que dejan un monto por cobrar."
          />
        </Card>
      ) : null}

      {data && !notas.isPending && hayAlgo ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Por cobrar"
              value={dolaresRedondos(total)}
              tone="royal"
              icon={<Coins />}
            />
            <StatCard
              label="Documentos por cobrar"
              value={String(documentos)}
              tone="warning"
              icon={<FileText />}
            />
            <StatCard
              label="Clientes con saldo"
              value={String(grupos.length)}
              tone="info"
              icon={<Building2 />}
            />
          </div>

          <div className="mt-4 space-y-3">
            {grupos.map((g) => {
              const clave = `C:${g.cliente}`
              const desplegado = abiertos.has(clave)
              return (
                <Card key={g.cliente} flush>
                  <button
                    type="button"
                    aria-expanded={desplegado}
                    onClick={() => alternar(clave)}
                    className="hover:bg-ink/3 flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 p-5 text-left transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ChevronDown
                        className={cn(
                          'text-ink/45 size-4 shrink-0 transition-transform duration-150',
                          desplegado && 'rotate-180',
                        )}
                      />
                      <div className="min-w-0">
                        <p className="text-ink/90 truncate text-base font-semibold">{g.cliente}</p>
                        <p className="text-ink/50 mt-0.5 text-xs">
                          {[
                            documento(g.rif),
                            g.facturas > 0 ? `${g.facturas} factura(s)` : null,
                            g.notas > 0 ? `${g.notas} nota(s) de despacho` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="tabular text-ink/90 text-lg font-semibold">{dolares(g.usd)}</p>
                      <Chip tone="warning">Por cobrar</Chip>
                    </div>
                  </button>

                  {desplegado ? (
                    <div className="border-hairline overflow-x-auto border-t px-5 pt-3 pb-5">
                      <table className="w-full min-w-[600px] text-sm">
                        <thead>
                          <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                            <th className="py-2 font-medium">Documento</th>
                            <th className="py-2 font-medium">Emitida</th>
                            <th className="py-2 text-right font-medium">Total</th>
                            <th className="py-2 text-right font-medium">Saldo</th>
                            <th className="py-2 text-right font-medium">Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {g.renglones.map((r) => (
                            <tr key={r.clave} className="border-hairline border-b last:border-0">
                              <td className="tabular text-ink/85 py-2 font-medium">
                                {r.numero}
                                <span className="text-ink/40 block text-xs">{r.detalle}</span>
                              </td>
                              <td className="text-ink/60 py-2 text-xs">{fecha(r.emitida)}</td>
                              <td className="tabular text-ink/70 py-2 text-right">
                                {dinero(r.moneda, r.total)}
                              </td>
                              <td className="tabular text-ink/90 py-2 text-right font-medium">
                                {dolares(r.saldoUsd)}
                              </td>
                              <td className="py-2 text-right">
                                <Chip tone="warning">Por cobrar</Chip>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </Card>
              )
            })}
          </div>

          {deProveedores.length > 0 ? (
            <>
              <h2 className="text-ink/60 mt-8 mb-1 text-sm font-semibold">Proveedores con saldo</h2>
              <p className="text-ink/45 mb-3 text-xs">
                Pagaron una compra con material que valía más que la orden, y la diferencia quedó
                por cobrarles en dinero. Cada saldo va en la moneda de su orden
                {proveedoresOtraMoneda ? '; al total de arriba solo suman los que están en dólares' : ''}.
              </p>
              <div className="space-y-3">
                {deProveedores.map((g) => {
                  const clave = `P:${g.rif}`
                  const desplegado = abiertos.has(clave)
                  return (
                    <Card key={g.rif} flush>
                      <button
                        type="button"
                        aria-expanded={desplegado}
                        onClick={() => alternar(clave)}
                        className="hover:bg-ink/3 flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 p-5 text-left transition-colors"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <ChevronDown
                            className={cn(
                              'text-ink/45 size-4 shrink-0 transition-transform duration-150',
                              desplegado && 'rotate-180',
                            )}
                          />
                          <div className="min-w-0">
                            <p className="text-ink/90 truncate text-base font-semibold">{g.proveedor}</p>
                            <p className="text-ink/50 mt-0.5 text-xs">
                              {`${documento(g.rif)} · ${g.saldos.length} saldo(s)`}
                            </p>
                          </div>
                        </div>
                        <div className="ml-auto">
                          <Chip tone="warning">Por cobrar</Chip>
                        </div>
                      </button>
                      {desplegado ? (
                        <div className="border-hairline overflow-x-auto border-t px-5 pt-3 pb-5">
                          <table className="w-full min-w-[600px] text-sm">
                            <thead>
                              <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                                <th className="py-2 font-medium">Saldo</th>
                                <th className="py-2 font-medium">Compra</th>
                                <th className="py-2 font-medium">Desde</th>
                                <th className="py-2 text-right font-medium">Original</th>
                                <th className="py-2 text-right font-medium">Pendiente</th>
                                <th className="py-2 text-right font-medium">Estado</th>
                              </tr>
                            </thead>
                            <tbody>
                              {g.saldos.map((s) => (
                                <tr key={s.saldo_id} className="border-hairline border-b last:border-0">
                                  <td className="tabular text-ink/85 py-2 font-medium">
                                    {s.numero}
                                    <span className="text-ink/40 block text-xs">{s.motivo}</span>
                                  </td>
                                  <td className="text-ink/60 py-2 text-xs">{s.orden ?? '—'}</td>
                                  <td className="text-ink/60 py-2 text-xs">{fecha(s.desde)}</td>
                                  <td className="tabular text-ink/70 py-2 text-right">{dinero(s.moneda, s.monto)}</td>
                                  <td className="tabular text-ink/90 py-2 text-right font-medium">
                                    {dinero(s.moneda, s.pendiente)}
                                  </td>
                                  <td className="py-2 text-right">
                                    <Chip tone="warning">Por cobrar</Chip>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null}
                    </Card>
                  )
                })}
              </div>
            </>
          ) : null}

          <p className="text-ink/45 mt-4 text-center text-xs">
            Los cobros de facturas se registran desde{' '}
            <Link to="/app/facturacion" className="text-royal-600 underline">
              Facturación › Facturas
            </Link>
            , abriendo la factura. Una nota de despacho se marca cobrada desde{' '}
            <Link to="/app/facturacion/notas-entrega" className="text-royal-600 underline">
              Facturación › Notas de despacho
            </Link>
            . Lo que debe un proveedor se cobra desde{' '}
            <Link to="/app/compras/proveedores" className="text-royal-600 underline">
              Compras › Proveedores
            </Link>
            , en sus saldos.
          </p>
        </>
      ) : null}
    </>
  )
}
