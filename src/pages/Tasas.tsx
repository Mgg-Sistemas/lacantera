import { useEffect, useState } from 'react'
import { Banknote, CircleCheck, TriangleAlert } from 'lucide-react'
import { Conversor } from '@/components/Conversor'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { cn } from '@/lib/cn'
import { resolverDiaValorBcv } from '@/lib/calendarioBancario'
import { CalendarioBancarioView } from '@/components/CalendarioBancarioView'
import { useTasaEnVivo } from '@/lib/tasaBcv'
import {
  hoyEnCaracas,
  useAjustarTasaManual,
  useMonedasConTasa,
  useTasaDeHoy,
  useTasaVigente,
  useTasasRegistradas,
  useTomarTasaAhora,
} from '@/lib/api/tasas'
import { parsearMontoTasa } from '@/lib/tasasParse'
import { useMisPermisos } from '@/lib/api/usuarios'
import { tasa as fmtTasa } from '@/lib/formato'

/** La hora de la cantera, para decir cuándo la tomó el sistema. */
function hora(iso: string): string {
  return new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

function fecha(iso: string): string {
  return new Intl.DateTimeFormat('es-VE', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${iso}T12:00:00`))
}

export function Tasas() {
  const monedas = useMonedasConTasa()

  /*
    EL DÓLAR ABRE, PERO NO ES LA ÚNICA

    La cantera cobra en dólares, en euros y en USDT —hay cuenta de Binance—, y
    esta pantalla solo dejaba registrar el dólar. Las otras dos existían en el
    catálogo sin una sola tasa, así que elegirlas en cualquier formulario
    terminaba en «no hay tasa de X a bolívares» después de llenarlo entero.

    El dólar sigue abriendo porque es con lo que se mide todo el sistema; las
    demás están a un clic. Lo que no hay es una lista escrita a mano: son las
    monedas activas del catálogo, así que el día que entre otra aparece sola.
  */
  const [codigo, setCodigo] = useState('USD')
  const elegida = monedas.data?.find((m) => m.codigo === codigo)

  const enVivo = useTasaEnVivo(elegida)
  const vigente = useTasaVigente(codigo, elegida?.fuente_tasa ?? 'BCV')
  const historial = useTasasRegistradas(60, codigo)
  const ajustarManual = useAjustarTasaManual()

  const deHoy = useTasaDeHoy(codigo, elegida?.fuente_tasa ?? 'BCV')
  const tomarAhora = useTomarTasaAhora()
  const laTomoElSistema = deHoy.data?.automatica === true

  /*
    Cargar la tasa dejó de estar al alcance de cualquiera que entre. Es con lo
    que se valora todo el sistema y, como las tasas no se corrigen, un valor
    mal tecleado se queda. Quien solo la consulta ve la pantalla completa —el
    historial, la del BCV— pero no el formulario: un botón que siempre rebota
    enseña a ignorar los errores.
  */
  const { puede } = useMisPermisos()
  const puedeRegistrar = puede('TASAS', 'ESCRITURA')

  const hoy = hoyEnCaracas()
  const infoBancario = resolverDiaValorBcv(hoy)
  const esNoHabil = infoBancario.esBancario || infoBancario.esFinDeSemana
  const [tab, setTab] = useState<'tasas' | 'calendario'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search)
      if (p.get('tab') === 'calendario') return 'calendario'
    }
    return 'tasas'
  })
  const [valor, setValor] = useState('')
  const [dia, setDia] = useState(() => (esNoHabil ? infoBancario.fechaValor : hoy))

  // Cambiar de moneda vacía el campo: un número tecleado para el euro no debe
  // quedarse esperando en el formulario del dólar.
  useEffect(() => setValor(''), [codigo])

  const yaRegistradaHoy =
    vigente.data?.fecha === hoy ||
    (esNoHabil && vigente.data?.fecha === infoBancario.fechaValor) ||
    Boolean(vigente.data?.fecha && vigente.data.fecha > hoy)

  /*
    Las tres tienen fuente, pero no la misma.

    El BCV publica el dólar y el euro —dos endpoints hermanos del mismo
    agregador— y el USDT no lo publica ningún organismo: sale de la mediana del
    libro P2P de Binance, por la función `tasa-usdt`, porque esa consulta el
    navegador no la puede hacer.

    Se mira el símbolo y no el código: el Tether entró como `UST` mientras
    `monedas.codigo` medía tres, y pasó a `USDT` al ensancharse. El símbolo dice
    lo mismo en los dos casos.
  */
  const porBinance = elegida?.simbolo === 'USDT'
  const conFuentePublica = codigo === 'USD' || codigo === 'EUR' || porBinance
  const quienPublica = porBinance ? 'la mediana del P2P de Binance' : 'el BCV'
  const unidad = elegida?.simbolo ?? codigo

  return (
    <>
      <PageHeader
        title="Tasas de cambio"
        description="Tasa de cambio aplicada a los documentos y calendario bancario oficial SUDEBAN."
      />

      {/* Pestañas: Tasas de cambio vs Calendario bancario (SUDEBAN) */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-hairline bg-surface p-1 max-w-fit">
        <button
          type="button"
          onClick={() => setTab('tasas')}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all',
            tab === 'tasas'
              ? 'bg-amber-500 text-stone-950 shadow-sm'
              : 'text-ink/65 hover:text-ink hover:bg-surface-subtle'
          )}
        >
          <span>💵</span>
          <span>Tasas de cambio</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('calendario')}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all',
            tab === 'calendario'
              ? 'bg-amber-500 text-stone-950 shadow-sm'
              : 'text-ink/65 hover:text-ink hover:bg-surface-subtle'
          )}
        >
          <span>📅</span>
          <span>Calendario bancario (SUDEBAN)</span>
        </button>
      </div>

      {tab === 'calendario' ? (
        <CalendarioBancarioView fechaHoy={hoy} />
      ) : (
        <>

      {monedas.data && monedas.data.length > 1 ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {monedas.data.map((m) => (
            <button
              key={m.codigo}
              type="button"
              onClick={() => setCodigo(m.codigo)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-sm transition-colors',
                m.codigo === codigo
                  ? 'border-royal-600 bg-royal-600/12 text-ink/90 font-medium'
                  : 'border-hairline bg-surface text-ink/60 hover:text-ink/85',
              )}
            >
              {m.nombre}
              <span className="text-ink/40 ml-1.5 font-mono text-xs">{m.simbolo}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={puedeRegistrar ? `Registrar la tasa del día · ${unidad}` : `La tasa del día · ${unidad}`}
            subtitle={
              puedeRegistrar
                ? 'Se registra automáticamente varias veces al día: dólar y euro del BCV, USDT de Binance. Aquí se revisa, se corrige la de hoy y se cargan las monedas sin fuente pública.'
                : `Se registra automáticamente, ${porBinance ? 'de Binance' : 'del BCV'}.`
            }
          />

          {esNoHabil ? (
            <div className="border-warning/30 bg-warning-soft mt-4 flex items-start justify-between gap-3 rounded-[6px] border p-3.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <Banknote className="text-warning mt-px size-[18px] shrink-0" />
                <div className="min-w-0">
                  <p className="text-ink/80 text-sm font-medium">
                    {infoBancario.esBancario
                      ? `Hoy es feriado bancario en Venezuela (${infoBancario.infoFeriado?.motivo}).`
                      : 'Fin de semana bancario en Venezuela.'}
                  </p>
                  <p className="text-ink/65 mt-0.5 text-xs leading-relaxed">
                    El BCV publica con fecha valor del próximo día hábil: el sistema aplica la tasa oficial del día{' '}
                    <strong className="font-semibold">{infoBancario.diaValorNombre} ({fecha(infoBancario.fechaValor)})</strong>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTab('calendario')}
                className="shrink-0 text-xs font-semibold text-amber-500 hover:underline"
              >
                Ver calendario →
              </button>
            </div>
          ) : null}

          {yaRegistradaHoy ? (
            <div className="border-success/25 bg-success-soft mt-4 flex items-start gap-2.5 rounded-[6px] border p-3.5">
              <CircleCheck className="text-success mt-px size-[18px] shrink-0" />
              <p className="text-ink/80 text-sm">
                {esNoHabil ? (
                  <>
                    {infoBancario.esBancario
                      ? `Feriado bancario (${infoBancario.infoFeriado?.motivo ?? 'SUDEBAN'})`
                      : 'Fin de semana'}
                    . Tasa activa (fecha valor {fecha(vigente.data?.fecha ?? infoBancario.fechaValor)} · {infoBancario.diaValorNombre}):{' '}
                  </>
                ) : (
                  <>La tasa de hoy ya está registrada: </>
                )}
                <span className="tabular font-semibold">Bs {fmtTasa(vigente.data!.tasa)}</span> por{' '}
                {unidad}. Los documentos que se emitan hoy en {unidad} se valoran con esta
                {vigente.data?.esManual ? ' (ajuste manual activo).' : '.'}
                {laTomoElSistema && deHoy.data && !vigente.data?.esManual ? (
                  <>
                    {' '}
                    Registrada automáticamente a las {hora(deHoy.data.registrado_en)},{' '}
                    {porBinance ? 'de Binance' : 'del BCV'}. Puedes ajustarla manualmente abajo.
                  </>
                ) : null}
              </p>
            </div>
          ) : (
            <div className="border-warning/30 bg-warning-soft mt-4 flex items-start gap-2.5 rounded-[6px] border p-3.5">
              <TriangleAlert className="text-warning mt-px size-[18px] shrink-0" />
              <div className="min-w-0">
                <p className="text-ink/80 text-sm">
                  Todavía no se ha registrado la tasa {esNoHabil ? `valor ${infoBancario.diaValorNombre}` : 'de hoy'} en {unidad}.{' '}
                  {vigente.data
                    ? `Los documentos se están valorando con la del ${fecha(vigente.data.fecha)}.`
                    : `Sin ninguna tasa registrada no se puede emitir nada en ${unidad}.`}
                </p>

                {puedeRegistrar && conFuentePublica ? (
                  <Button
                    variant="outline"
                    className="mt-3"
                    disabled={tomarAhora.isPending}
                    onClick={() => tomarAhora.mutate(codigo)}
                  >
                    {tomarAhora.isPending
                      ? porBinance
                        ? 'Consultando a Binance…'
                        : 'Consultando al BCV…'
                      : porBinance
                        ? 'Tomarla de Binance ahora'
                        : 'Tomarla del BCV ahora'}
                  </Button>
                ) : null}
              </div>
            </div>
          )}

          {tomarAhora.error ? <ErrorDeCarga error={tomarAhora.error} className="mt-2" /> : null}

          {!puedeRegistrar ? null : (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Input
                    label="Fecha (o fecha valor)"
                    type="date"
                    max={esNoHabil ? infoBancario.fechaValor : hoy}
                    value={dia}
                    onChange={(e) => setDia(e.target.value)}
                  />
                  {esNoHabil && dia !== infoBancario.fechaValor ? (
                    <button
                      type="button"
                      className="text-royal-600 mt-1 text-xs font-medium hover:underline"
                      onClick={() => setDia(infoBancario.fechaValor)}
                    >
                      Aplicar a {infoBancario.diaValorNombre} ({infoBancario.fechaValor})
                    </button>
                  ) : null}
                </div>

                <Input
                  label={`Bolívares por ${unidad}`}
                  type="text"
                  inputMode="decimal"
                  placeholder={conFuentePublica && enVivo.data ? fmtTasa(enVivo.data.valor) : '947,40'}
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  hint={
                    !conFuentePublica
                      ? `Se registra como ${elegida?.fuente_tasa ?? 'PARALELO'}: no hay fuente pública que consultar.`
                      : enVivo.data
                        ? `Según ${quienPublica}${esNoHabil ? ` (valor ${enVivo.data.diaValorNombre ?? infoBancario.diaValorNombre})` : ''}: Bs ${fmtTasa(enVivo.data.valor)}${enVivo.data.vigente ? '' : ' (no es de hoy)'}`
                        : `No se pudo consultar ${quienPublica}; escriba el valor a mano (ej. 947,40).`
                  }
                />
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                {conFuentePublica && enVivo.data ? (
                  <Button variant="outline" onClick={() => setValor(String(enVivo.data.valor).replace('.', ','))}>
                    {porBinance ? 'Usar la de Binance' : 'Usar la del BCV'}
                  </Button>
                ) : null}
                <Button
                  disabled={!Number.isFinite(parsearMontoTasa(valor)) || ajustarManual.isPending}
                  onClick={async () => {
                    const monto = parsearMontoTasa(valor)
                    if (!Number.isFinite(monto)) return
                    await ajustarManual.mutateAsync({
                      origen: codigo,
                      fecha: dia,
                      tasa: monto,
                      fuente: elegida?.fuente_tasa ?? 'BCV',
                    })
                    setValor('')
                  }}
                >
                  {ajustarManual.isPending
                    ? 'Guardando…'
                    : yaRegistradaHoy && dia >= hoy
                      ? 'Guardar ajuste manual'
                      : 'Registrar tasa manual'}
                </Button>
              </div>
            </>
          )}

          {ajustarManual.error ? <ErrorDeCarga error={ajustarManual.error} className="mt-2" /> : null}
        </Card>

        <Card>
          <CardHeader title="Ahora mismo" />
          <div className="mt-4 space-y-4">
            {conFuentePublica ? (
              <div>
                <p className="text-ink/50 text-xs">
                  {porBinance ? 'Mediana del P2P de Binance' : 'Publicada por el BCV'}
                </p>
                <p className="text-ink/90 tabular text-3xl font-semibold">
                  {enVivo.data ? fmtTasa(enVivo.data.valor) : '—'}
                </p>
                {enVivo.data ? (
                  <Chip
                    tone={enVivo.data.esBancario ? 'royal' : enVivo.data.vigente ? 'success' : 'warning'}
                    className="mt-1.5"
                  >
                    {porBinance
                      ? 'De ahora mismo'
                      : enVivo.data.esBancario
                        ? `Rige ${enVivo.data.diaValorNombre ?? 'Martes'}`
                        : enVivo.data.vigente
                          ? 'De hoy'
                          : 'De un día anterior'}
                  </Chip>
                ) : null}
              </div>
            ) : (
              <div>
                <p className="text-ink/50 text-xs">Fuente</p>
                <p className="text-ink/85 text-lg font-medium">{elegida?.fuente_tasa}</p>
                <p className="text-ink/45 mt-1 text-xs">
                  Sin fuente oficial: se carga a mano.
                </p>
              </div>
            )}

            <div className={cn(conFuentePublica && 'border-hairline border-t pt-4')}>
              <p className="text-ink/50 text-xs">Con la que valora el sistema</p>
              <p className="text-ink/90 tabular text-3xl font-semibold">
                {vigente.data ? fmtTasa(vigente.data.tasa) : '—'}
              </p>
              {vigente.data ? (
                <p className="text-ink/45 mt-1 text-xs">
                  Registrada el {fecha(vigente.data.fecha)}
                  {vigente.data.arrastrada ? ' · arrastrada' : ''}
                </p>
              ) : (
                <p className="text-ink/45 mt-1 text-xs">Sin registros.</p>
              )}
            </div>
          </div>

          <div className="border-hairline mt-5 border-t pt-5">
            <Conversor />
          </div>
        </Card>
      </div>

      <Card flush className="mt-4">
        <div className="px-5 pt-5">
          <CardHeader title="Historial" subtitle={`Últimas tasas registradas en ${unidad}.`} />
        </div>

        {historial.isPending ? <Cargando /> : null}
        {historial.error ? (
          <div className="p-5">
            <ErrorDeCarga error={historial.error} />
          </div>
        ) : null}

        {historial.data && historial.data.length === 0 ? (
          <Vacio icono={<Banknote />} titulo={`Sin tasas registradas en ${unidad}`} />
        ) : null}

        {historial.data && historial.data.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="text-ink/45 border-hairline border-y text-left text-xs">
                  <th className="px-5 py-3 font-medium">Fecha</th>
                  <th className="px-3 py-3 text-right font-medium">Bs por {unidad}</th>
                  <th className="px-5 py-3 text-right font-medium">Fuente</th>
                </tr>
              </thead>
              <tbody>
                {historial.data.map((t) => (
                  <tr key={t.id} className="border-hairline border-b last:border-0">
                    <td className="text-ink/80 px-5 py-2.5">{fecha(t.fecha)}</td>
                    <td className="tabular text-ink/85 px-3 py-2.5 text-right font-medium">
                      {fmtTasa(t.tasa)}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <span className="inline-flex items-center justify-end gap-1.5">
                        <Chip tone={t.automatica === false ? 'warning' : 'neutral'}>
                          {t.automatica === false ? 'Manual' : 'Auto'}
                        </Chip>
                        <Chip tone={t.fuente === 'BCV' ? 'royal' : 'neutral'}>{t.fuente}</Chip>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>
        </>
      )}
    </>
  )
}
