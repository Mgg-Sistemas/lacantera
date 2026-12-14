import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Download, Plus, Search, Truck, Upload } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Pestanas } from '@/components/Pestanas'
import { PESTANAS_PROVEEDORES } from '@/components/pestanasDeModulos'
import { Card } from '@/components/ui/Card'
import { ExportarProveedoresModal } from '@/modules/proveedores/ExportarProveedoresModal'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { CampoDocumento } from '@/components/CampoDocumento'
import { CampoTelefono } from '@/components/CampoTelefono'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Cargando, ErrorDeCarga, Vacio } from '@/components/ui/Estado'
import { CONDICIONES_PAGO, useGuardarProveedor, useGuardarUbicacionProveedor, useProveedores } from '@/lib/api/catalogo'
import { SelectorUbicacionMapa } from '@/modules/proveedores/SelectorUbicacionMapa'
import { coordsTxt, puntoValido } from '@/modules/proveedores/ubicacionProveedor'
import type { Proveedor } from '@/lib/api/catalogo'
import { useMonedasUsables } from '@/lib/api/tasas'
import { useMetodosPago } from '@/lib/api/metodosPago'
import { useResumenProveedores } from '@/lib/api/proveedorFicha'
import { useFiltroEnLaDireccion } from '@/lib/enLaDireccion'
import { enMayuscula } from '@/lib/texto'
import { useMisPermisos } from '@/lib/api/usuarios'
import { documento, dolares, telefono } from '@/lib/formato'
import { PerfilFiscalProveedorModal, usePerfilFiscalProveedor } from '@/modules/proveedores/PerfilFiscalProveedorModal'

const vacio = {
  rif: '',
  nombre: '',
  nombre_comercial: '',
  contacto: '',
  telefono: '',
  correo: '',
  direccion: '',
  condicion_pago: 'CONTADO',
  moneda_preferida: 'USD',
  metodo_pago_preferido: null as string | null,
  notas: '',
  lat: null as number | null,
  lng: null as number | null,
  activo: true,
}

export function Proveedores() {
  const navegar = useNavigate()
  const { data, isPending, error } = useProveedores(false)

  /*
    VEINTISIETE PROVEEDORES SIN DÓNDE BUSCAR.

    La pantalla los listaba todos y no ofrecía filtro ninguno, así que dar con
    uno era recorrer la tabla con la vista. Entra con el arreglo del buscador
    global del 24/09/2026 —que ahora lleva a la ficha, no aquí— pero se justifica
    sola: la lista solo crece.

    Se compara en mayúscula y sin tildes porque así lo guarda la base, y porque
    quien escribe «minería» quiere encontrar «MINERIA».
  */
  const [busqueda, setBusqueda] = useFiltroEnLaDireccion()
  const filtrados = useMemo(() => {
    const aguja = enMayuscula(busqueda.trim())
    if (!aguja) return data ?? []
    return (data ?? []).filter((p) =>
      [p.nombre, p.rif, p.contacto].some((c) => enMayuscula(c ?? '').includes(aguja)),
    )
  }, [data, busqueda])
  const { data: resumen } = useResumenProveedores()
  const { puede } = useMisPermisos()
  const puedeEscribir = puede('COMPRAS', 'ESCRITURA')
  const { data: monedas } = useMonedasUsables()
  const { data: metodos } = useMetodosPago()
  const guardar = useGuardarProveedor()
  const guardarUbicacion = useGuardarUbicacionProveedor()
  const [edicion, setEdicion] = useState<(typeof vacio & { id?: number }) | null>(null)
  const [modalDescarga, setModalDescarga] = useState(false)
  const [verPerfilFiscal, setVerPerfilFiscal] = useState(false)
  const perfilFiscal = usePerfilFiscalProveedor(edicion?.id != null ? String(edicion.id) : null)
  const nActFiscal = perfilFiscal.actividades.filter((a) => a.activa !== false).length

  const abrir = (p?: Proveedor) => {
    setVerPerfilFiscal(false)
    setEdicion(
      p
        ? {
            id: p.id,
            rif: p.rif,
            nombre: p.nombre,
            nombre_comercial: p.nombre_comercial ?? '',
            contacto: p.contacto ?? '',
            telefono: p.telefono ?? '',
            correo: p.correo ?? '',
            direccion: p.direccion ?? '',
            condicion_pago: p.condicion_pago,
            metodo_pago_preferido: p.metodo_pago_preferido,
            moneda_preferida: p.moneda_preferida,
            notas: p.notas ?? '',
            lat: p.lat ?? null,
            lng: p.lng ?? null,
            activo: p.activo,
          }
        : { ...vacio },
    )
  }

  const cambiar = (c: Partial<typeof vacio>) => setEdicion((e) => (e ? { ...e, ...c } : e))

  return (
    <>
      <PageHeader
        title="Proveedores"
        description="Registro de proveedores. El RIF y la condición de pago se usan al emitir la orden de compra."
        actions={
          <div className="flex flex-wrap gap-2">
            {data && data.length > 0 ? (
              <Button variant="outline" icon={<Download />} onClick={() => setModalDescarga(true)}>
                Descargar datos
              </Button>
            ) : null}
            {puedeEscribir ? (
              <>
                {/* La carga por planilla vive donde se necesita, no en el menú:
                    quien va a dar de alta a treinta personas está mirando esta
                    lista, no buscándola en el riel. */}
                <Link to="/app/compras/proveedores/carga">
                  <Button variant="outline" icon={<Upload />}>
                    Cargar por planilla
                  </Button>
                </Link>
                <Button icon={<Plus />} onClick={() => abrir()}>
                  Nuevo proveedor
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <Pestanas pestanas={PESTANAS_PROVEEDORES} />

      {isPending ? <Cargando /> : null}
      {error ? <ErrorDeCarga error={error} /> : null}

      {data && data.length === 0 ? (
        <Card>
          <Vacio
            icono={<Truck />}
            titulo="Sin proveedores registrados"
            descripcion="Sin proveedores no se pueden registrar cotizaciones."
            accion={puedeEscribir ? (
              <Button icon={<Plus />} onClick={() => abrir()}>
                Registrar el primero
              </Button>
            ) : undefined}
          />
        </Card>
      ) : null}

      {data && data.length > 0 ? (
        <Card className="mb-4">
          <Input
            label="Buscar"
            icon={<Search />}
            placeholder="Nombre, RIF o contacto"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full sm:w-80"
          />
        </Card>
      ) : null}

      {data && data.length > 0 && filtrados.length === 0 ? (
        <Card>
          <Vacio
            icono={<Search />}
            titulo="Sin resultados"
            descripcion="Busque por parte del nombre o por el RIF sin guiones."
          />
        </Card>
      ) : null}

      {filtrados.length > 0 ? (
        <Card flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-ink/45 border-hairline border-b text-left text-xs">
                  <th className="px-5 py-3 font-medium">Proveedor</th>
                  <th className="px-3 py-3 font-medium">RIF</th>
                  <th className="px-3 py-3 font-medium">Contacto</th>
                  <th className="px-3 py-3 font-medium">Condición</th>
                  {/*
                    LAS CIFRAS, EN LA LISTA

                    La líder pregunta «cuánto se le ha comprado a cada uno».
                    Ponerlo solo en la ficha obligaría a entrar en los quince
                    proveedores para comparar dos. Aquí se ve de un vistazo, y
                    la ficha es para el detalle.
                  */}
                  <th className="px-3 py-3 text-right font-medium">Invertido</th>
                  <th className="px-3 py-3 text-right font-medium">Este mes</th>
                  <th className="px-5 py-3 text-right font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((p) => {
                  const r = resumen?.find((x) => x.proveedor_id === p.id)
                  return (
                  <tr
                    key={p.id}
                    // La fila lleva a la ficha, como en Inventario y en Nómina:
                    // lo que se hace más veces con un proveedor es consultarlo,
                    // no corregir su RIF. Editar tiene su botón.
                    onClick={() => navegar(`/app/compras/proveedores/${p.id}`)}
                    className="border-hairline hover:bg-ink/3 cursor-pointer border-b transition-colors last:border-0"
                  >
                    <td className="px-5 py-3">
                      <p className="text-ink/85 font-medium">{p.nombre}</p>
                      {p.nombre_comercial ? (
                        <p className="text-ink/45 text-xs">{p.nombre_comercial}</p>
                      ) : null}
                      {puntoValido(p.lat, p.lng) ? (
                        <span className="text-royal-600 dark:text-royal-300 mt-0.5 inline-block text-[11px] font-medium">
                          📍 Ubicado en mapa ({coordsTxt({ lat: Number(p.lat), lng: Number(p.lng) })})
                        </span>
                      ) : null}
                    </td>
                    <td className="tabular text-ink/70 px-3 py-3">{documento(p.rif)}</td>
                    <td className="text-ink/70 px-3 py-3">
                      {p.contacto ?? '—'}
                      {p.telefono ? (
                        <span className="text-ink/45 block text-xs">{telefono(p.telefono)}</span>
                      ) : null}
                    </td>
                    <td className="text-ink/70 px-3 py-3">
                      {CONDICIONES_PAGO.find((c) => c.valor === p.condicion_pago)?.etiqueta}
                    </td>
                    <td className="text-ink/85 tabular px-3 py-3 text-right font-medium">
                      {r && Number(r.invertido_usd) > 0 ? dolares(r.invertido_usd) : '—'}
                    </td>
                    <td className="text-ink/70 tabular px-3 py-3 text-right">
                      {r && Number(r.invertido_mes_usd) > 0 ? dolares(r.invertido_mes_usd) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <Chip tone={p.activo ? 'success' : 'neutral'}>
                        {p.activo ? 'Activo' : 'Inactivo'}
                      </Chip>
                      {puedeEscribir ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="ml-2"
                          onClick={(e) => {
                            e.stopPropagation()
                            abrir(p)
                          }}
                        >
                          Editar
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {modalDescarga && data ? (
        <ExportarProveedoresModal
          proveedores={filtrados.map((p) => ({
            ...p,
            razon_social: p.nombre,
            categorias: (p as { categorias?: string[] }).categorias ?? [],
            origen: 'LA_CANTERA',
            estado: p.activo ? 'ACTIVO' : 'INACTIVO',
            created_at: '',
          })) as never}
          total={data.length}
          filtro={busqueda.trim() ? `Búsqueda: ${busqueda.trim()}` : undefined}
          onClose={() => setModalDescarga(false)}
        />
      ) : null}

      {edicion ? (
        <Modal
          abierto
          onCerrar={() => {
            setVerPerfilFiscal(false)
            setEdicion(null)
          }}
          titulo={edicion.id ? 'Editar proveedor' : 'Nuevo proveedor'}
          descripcion="El RIF se guarda normalizado: J-12345678-9."
          acciones={
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div>
                {edicion.id != null && (
                  perfilFiscal.tienePerfil ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setVerPerfilFiscal(true)}
                      title="Ver perfil fiscal y actividades de Ordenanza ISAE registradas en Retenciones (solo lectura)"
                    >
                      🏛️ Ver perfil fiscal{nActFiscal > 0 ? ` (${nActFiscal} act.)` : ''}
                    </Button>
                  ) : (
                    <span className="text-ink/50 text-xs">
                      Sin perfil fiscal en Retenciones
                    </span>
                  )
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setVerPerfilFiscal(false)
                    setEdicion(null)
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  disabled={guardar.isPending || guardarUbicacion.isPending}
                  onClick={async () => {
                    const id = await guardar.mutateAsync(edicion)
                    const pid = edicion.id ?? id
                    if (pid) {
                      await guardarUbicacion.mutateAsync({
                        proveedorId: pid,
                        lat: edicion.lat,
                        lng: edicion.lng,
                      })
                    }
                    setVerPerfilFiscal(false)
                    setEdicion(null)
                  }}
                >
                  {guardar.isPending || guardarUbicacion.isPending ? 'Guardando…' : 'Guardar'}
                </Button>
              </div>
            </div>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoDocumento
              label="RIF"
              tipo="rif"
              valor={edicion.rif}
              onCambiar={(v) => cambiar({ rif: v })}
              required
            />
            <Input
              label="Razón social"
              maxLength={150}
              value={edicion.nombre}
              onChange={(e) => cambiar({ nombre: e.target.value })}
              required
            />
            <Input
              label="Nombre comercial"
              maxLength={150}
              value={edicion.nombre_comercial}
              onChange={(e) => cambiar({ nombre_comercial: e.target.value })}
            />
            <Input
              label="Persona de contacto"
              solo="letras"
              maxLength={80}
              value={edicion.contacto}
              onChange={(e) => cambiar({ contacto: e.target.value })}
            />
            <CampoTelefono
              valor={edicion.telefono}
              onCambiar={(v) => cambiar({ telefono: v })}
            />
            <Input
              label="Correo"
              type="email"
              maxLength={120}
              value={edicion.correo}
              onChange={(e) => cambiar({ correo: e.target.value })}
            />
            <Select
              label="Condición de pago"
              value={edicion.condicion_pago}
              onChange={(e) => cambiar({ condicion_pago: e.target.value })}
              opciones={CONDICIONES_PAGO}
            />
            <Select
              label="Moneda preferida"
              value={edicion.moneda_preferida}
              onChange={(e) => cambiar({ moneda_preferida: e.target.value })}
              opciones={monedas ?? []}
            />

            {/* Cómo cobra. Vivía en la cabeza de quien paga; ahora se propone
                solo al momento de pagarle, y se puede cambiar: el que siempre
                cobra por transferencia un día pide efectivo. */}
            <Select
              label="Método de pago preferido"
              vacio="Sin definir"
              value={edicion.metodo_pago_preferido ?? ''}
              onChange={(e) => cambiar({ metodo_pago_preferido: e.target.value || null })}
              opciones={(metodos ?? [])
                .filter((m) => m.activo)
                .map((m) => ({ valor: m.codigo, etiqueta: m.nombre }))}
              hint="Se propone al pagarle. No obliga."
            />
          </div>

          <Input
            label="Dirección"
            className="mt-4"
            maxLength={200}
            value={edicion.direccion}
            onChange={(e) => cambiar({ direccion: e.target.value })}
          />

          <div className="mt-4">
            <label className="text-ink/75 mb-1.5 block text-sm font-medium">
              Ubicación en el mapa (para Delivery / Carga pesada)
            </label>
            <SelectorUbicacionMapa
              value={puntoValido(edicion.lat, edicion.lng)}
              onChange={(pt) => cambiar({ lat: pt?.lat ?? null, lng: pt?.lng ?? null })}
              direccion={edicion.direccion}
            />
          </div>

          <Textarea
            label="Notas"
            className="mt-4"
            rows={2}
            value={edicion.notas}
            onChange={(e) => cambiar({ notas: e.target.value })}
          />

          <div className="mt-4">
            <label className="text-ink/75 flex cursor-pointer items-center gap-2 text-sm select-none">
              <input
                type="checkbox"
                className="accent-royal-600 size-4"
                checked={edicion.activo}
                onChange={(e) => cambiar({ activo: e.target.checked })}
              />
              Activo — aparece al cargar cotizaciones
            </label>
          </div>

          {guardar.error ? <ErrorDeCarga error={guardar.error} className="mt-4" /> : null}
        </Modal>
      ) : null}

      {verPerfilFiscal && edicion?.id != null ? (
        <PerfilFiscalProveedorModal
          razonSocial={edicion.nombre || 'Proveedor'}
          rif={edicion.rif}
          estado={perfilFiscal}
          onClose={() => setVerPerfilFiscal(false)}
        />
      ) : null}
    </>
  )
}
