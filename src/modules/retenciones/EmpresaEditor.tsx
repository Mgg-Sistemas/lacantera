/* ============================================================
   La Cantera · Retenciones · Editor ÚNICO de Empresa Receptora
   MINERIA INTERNACIONAL TS, C.A. (RIF: J-50209170-0)

   Tres modos para tres contextos, un solo guardado (guardarEmpresaReceptora):
   - 'rapido': nombre + RIF + activo (alta/edición mínima del teléfono).
   - 'identidad': ficha identidad + contacto (buzón PC).
   - 'fiscal': lo por-empresa del comprobante (alícuota municipal, licencia, original y copia).
   - 'completo': editor integral con identidad, contacto y ficha fiscal para PC.
   ============================================================ */
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from '@/shared/ui/Toast';
import { completarRif, formatearRif } from '@/shared/lib/rif';
import {
  faltaEnEmpresa, guardarEmpresaReceptora,
  type EmpresaReceptora, type EmpresaReceptoraInput,
} from './empresasReceptoras.repository';
import { esEmpresaGt } from './empresaActual';
import { guardarConfigRetencion, type ConfigRetencion } from '@/modules/libroFiscal/retencionesFiscal.repository';
import {
  aplicarRegimenMaestro,
  impuestosVigentesDeCondiciones,
  listCondiciones,
  IMPUESTOS_CONFIG_EMPRESA,
  type ImpuestosEmpresaMap,
} from '@/modules/libroFiscal/agenteCondiciones.repository';
import { hoyVenezuela } from '@/shared/lib/rangosFecha';

const COLOR_POR_DEFECTO = '#d97706';
const esColorValido = (c: string | null | undefined) => /^#[0-9a-fA-F]{6}$/.test(String(c ?? ''));

/** 'rapido' = alta/edición mínima del teléfono · 'identidad' = ficha identidad+contacto (buzón PC)
 *  · 'fiscal' = lo por-empresa del comprobante (alícuota municipal, licencia, original y copia)
 *  · 'completo' = editor integral con identidad, contacto y ficha fiscal para PC. */
export type ModoEmpresaEditor = 'rapido' | 'identidad' | 'fiscal' | 'completo';

export function EmpresaEditor({ empresa, modo, onGuardada, onClose, idForm, configGt }: {
  /** undefined = crear; definida = editar. El modo 'fiscal' siempre es edición. */
  empresa?: EmpresaReceptora;
  modo: ModoEmpresaEditor;
  onGuardada: (emp: EmpresaReceptora) => void;
  /** Lo pasa el llamador-modal para ofrecer «Cancelar»; inline lo omite. */
  onClose?: () => void;
  /** Id opcional del <form> (para un botón de guardar externo si el llamador lo necesita). */
  idForm?: string;
  configGt?: ConfigRetencion | null;
}) {
  const esBase = empresa ? esEmpresaGt(empresa) : false;
  const esEdicion = !!empresa;
  const verContacto = modo === 'identidad' || modo === 'completo';
  const verFiscal = modo === 'fiscal' || modo === 'completo';
  const esModoCompleto = modo === 'completo';

  const [nombre, setNombre] = useState(empresa?.nombre ?? '');
  const [nombreCorto, setNombreCorto] = useState(empresa?.nombreCorto ?? '');
  const [rif, setRif] = useState(empresa?.rif ?? '');
  const [colorBadge, setColorBadge] = useState(esColorValido(empresa?.colorBadge) ? (empresa!.colorBadge) : COLOR_POR_DEFECTO);
  const [activo, setActivo] = useState(empresa?.activo ?? true);
  const [email, setEmail] = useState(empresa?.email ?? '');
  const [telefono, setTelefono] = useState(empresa?.telefono ?? '');
  const [direccionFiscal, setDireccionFiscal] = useState(empresa?.direccionFiscal ?? '');
  const [municipio, setMunicipio] = useState(empresa?.municipio ?? '');
  const [estado, setEstado] = useState(empresa?.estado ?? '');
  const [alicuotaMunicipal, setAlicuotaMunicipal] = useState<string>(empresa?.alicuotaMunicipal != null ? String(empresa.alicuotaMunicipal) : '');
  const [licenciaMunicipal, setLicenciaMunicipal] = useState(empresa?.licenciaMunicipal ?? '');
  const [imprimirOriginalYCopia, setImprimirOriginalYCopia] = useState(empresa?.imprimirOriginalYCopia === true);
  const [esContribuyenteEspecial, setEsContribuyenteEspecial] = useState(empresa?.esContribuyenteEspecial === true);
  const [impuestosActivosEmp, setImpuestosActivosEmp] = useState<ImpuestosEmpresaMap>(() => ({
    ISLR: true,
    MUNICIPAL: empresa?.esContribuyenteEspecial === true || (esBase && configGt?.retieneMunicipal === true) || (empresa?.alicuotaMunicipal != null && empresa.alicuotaMunicipal > 0),
    IVA: empresa?.esContribuyenteEspecial === true,
    IGTF: empresa?.esContribuyenteEspecial === true,
    ESTADAL: false,
  }));

  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!verFiscal || !empresa?.id) return;
    let vivo = true;
    const hoy = hoyVenezuela();
    listCondiciones(esBase ? null : empresa.id)
      .then((todas) => {
        if (!vivo) return;
        const propias = esBase ? todas.filter((c) => !c.empresaId || esEmpresaGt({ id: c.empresaId })) : todas;
        setImpuestosActivosEmp(
          impuestosVigentesDeCondiciones(propias, empresa.esContribuyenteEspecial === true, hoy, esBase && configGt ? {
            ISLR: configGt.retieneIslr !== false,
            MUNICIPAL: configGt.retieneMunicipal === true,
            IVA: configGt.esContribuyenteEspecial === true,
            IGTF: configGt.esContribuyenteEspecial === true,
            ESTADAL: configGt.retieneEstadal === true,
          } : undefined),
        );
      })
      .catch(() => { /* conserva iniciales */ });
    return () => { vivo = false; };
  }, [verFiscal, empresa?.id, empresa?.esContribuyenteEspecial, esBase, configGt]);

  const revisarRif = () => {
    const escrito = rif.trim();
    if (!escrito) return;
    const completo = completarRif(escrito);
    if (completo) setRif(formatearRif(completo));
  };

  function construirInput(): EmpresaReceptoraInput {
    // Pick EXPLÍCITO (nada de `...empresa`): el editor único arma SOLO identidad/contacto y lo
    // por-empresa del comprobante (alícuota municipal, licencia, original/copia). NUNCA el
    // RÉGIMEN (qué retiene) ni los % nacionales: su fuente es Parámetros → Régimen (L6) y
    // Parámetros → Valores (R3), no esta ficha. Los campos que el modo no edita se conservan
    // de la empresa para no blanquearlos al guardar.
    const prev = empresa;

    if (esModoCompleto) {
      return {
        id: prev?.id,
        clave: prev?.clave,
        orden: prev?.orden,
        nombre: nombre.trim(),
        nombreCorto: nombreCorto.trim() || undefined,
        rif: rif.trim(),
        colorBadge: colorBadge,
        activo: activo,
        email: email.trim() || undefined,
        telefono: telefono.trim() || undefined,
        direccionFiscal: direccionFiscal.trim() || undefined,
        municipio: municipio.trim() || undefined,
        estado: estado.trim() || undefined,
        licenciaMunicipal: licenciaMunicipal.trim() || undefined,
        alicuotaMunicipal: alicuotaMunicipal.trim() === '' ? undefined : Number(alicuotaMunicipal),
        imprimirOriginalYCopia,
        esContribuyenteEspecial,
      };
    }

    if (verFiscal) {
      // Modo fiscal: edita alícuota municipal, licencia y original/copia; la identidad se
      // conserva tal cual de la empresa.
      const e = prev as EmpresaReceptora;
      return {
        id: e.id, clave: e.clave, orden: e.orden,
        nombre: e.nombre, nombreCorto: e.nombreCorto, rif: e.rif,
        colorBadge: e.colorBadge, activo: e.activo,
        email: e.email, telefono: e.telefono, direccionFiscal: e.direccionFiscal,
        municipio: e.municipio, estado: e.estado,
        licenciaMunicipal: licenciaMunicipal.trim() || undefined,
        alicuotaMunicipal: alicuotaMunicipal.trim() === '' ? undefined : Number(alicuotaMunicipal),
        imprimirOriginalYCopia,
        esContribuyenteEspecial,
      };
    }

    // Rápido e identidad. Base: claves de fila (en edición) y lo que este modo no edita,
    // conservado de la empresa. La alícuota municipal y original/copia quedan FUERA del input
    // → el presence-gate del repo no los pisa.
    const base: EmpresaReceptoraInput = {
      id: prev?.id, clave: prev?.clave, orden: prev?.orden,
      nombre: nombre.trim(),
      nombreCorto: nombreCorto.trim() || undefined,
      rif: rif.trim(),
      colorBadge: prev?.colorBadge ?? COLOR_POR_DEFECTO,
      activo: prev?.activo ?? true,
      email: prev?.email,
      telefono: prev?.telefono,
      direccionFiscal: prev?.direccionFiscal,
      municipio: prev?.municipio,
      estado: prev?.estado,
      licenciaMunicipal: prev?.licenciaMunicipal,
    };
    if (verContacto) {
      base.colorBadge = colorBadge;
      base.activo = activo;
      base.email = email.trim() || undefined;
      base.telefono = telefono.trim() || undefined;
      base.direccionFiscal = direccionFiscal.trim() || undefined;
      base.municipio = municipio.trim() || undefined;
      base.estado = estado.trim() || undefined;
    }
    return base;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (guardando) return;
    const input = construirInput();
    const falta = (verContacto && !esColorValido(colorBadge)) ? 'Elige el color de la empresa.' : faltaEnEmpresa(input);
    if (falta) { setError(falta); return; }
    setError(null); setGuardando(true);
    try {
      const emp = await guardarEmpresaReceptora(input);
      if (verFiscal || !esEdicion) {
        try {
          await aplicarRegimenMaestro({
            empresaId: esBase ? 'empresa-mits' : emp.id,
            esEspecial: verFiscal ? esContribuyenteEspecial : emp.esContribuyenteEspecial === true,
            desde: verFiscal ? hoyVenezuela() : '2026-10-01',
            motivo: (verFiscal ? esContribuyenteEspecial : emp.esContribuyenteEspecial === true)
              ? `Ficha fiscal: Contribuyente Especial (${emp.nombreCorto || emp.nombre})`
              : `Ficha fiscal: Contribuyente Ordinario (${emp.nombreCorto || emp.nombre})`,
            fuente: (verFiscal ? esContribuyenteEspecial : emp.esContribuyenteEspecial === true) ? 'Ficha fiscal · Contribuyente Especial' : null,
            impuestos: verFiscal ? impuestosActivosEmp : {
              ISLR: true,
              MUNICIPAL: true,
              IVA: emp.esContribuyenteEspecial === true,
              IGTF: emp.esContribuyenteEspecial === true,
              ESTADAL: false,
            },
          });
        } catch {
          /* si falta columna empresa_id en retencion_agente_condiciones, la ficha básica se guardó */
        }
      }
      if (esBase && configGt) {
        try {
          await guardarConfigRetencion({
            ...configGt,
            razonSocial: emp.nombre || configGt.razonSocial,
            rif: emp.rif || configGt.rif,
            email: emp.email ?? configGt.email,
            direccionFiscal: emp.direccionFiscal ?? configGt.direccionFiscal,
            municipio: emp.municipio ?? configGt.municipio,
            estado: emp.estado ?? configGt.estado,
            imprimirOriginalYCopia: emp.imprimirOriginalYCopia === true,
            licenciaMunicipal: emp.licenciaMunicipal ?? configGt.licenciaMunicipal,
            alicuotaMunicipal: emp.alicuotaMunicipal,
            esContribuyenteEspecial: verFiscal ? esContribuyenteEspecial : configGt.esContribuyenteEspecial,
            esAgenteRetencionIva: verFiscal ? impuestosActivosEmp.IVA : configGt.esAgenteRetencionIva,
            retieneIslr: verFiscal ? impuestosActivosEmp.ISLR : configGt.retieneIslr,
            retieneMunicipal: verFiscal ? impuestosActivosEmp.MUNICIPAL : configGt.retieneMunicipal,
            retieneEstadal: verFiscal ? impuestosActivosEmp.ESTADAL : configGt.retieneEstadal,
          });
        } catch { /* best effort */ }
      }
      onGuardada(emp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la empresa.');
      toast(err instanceof Error ? err.message : 'No se pudo guardar la empresa.', 'error');
    } finally {
      setGuardando(false);
    }
  }

  const etq: React.CSSProperties = { display: 'block', fontSize: '.8rem', fontWeight: 700, marginBottom: '.2rem' };

  return (
    <form id={idForm} onSubmit={submit} style={{ display: 'grid', gap: '.7rem' }}>
      {verFiscal && !esModoCompleto && empresa && (
        <div style={{ fontWeight: 700 }}>{empresa.nombreCorto || empresa.nombre} <span className="muted mono" style={{ fontWeight: 400 }}>· {empresa.rif}</span></div>
      )}

      {(!verFiscal || esModoCompleto) && (
        <>
          <div className="surt-grid2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }}>
            <div>
              <label style={etq}>Razón social *</label>
              <input className="input" style={{ width: '100%' }} value={nombre} maxLength={200} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Inversiones El Roble C.A." required autoFocus={!esEdicion} />
            </div>
            <div>
              <label style={etq}>Nombre corto</label>
              <input className="input" style={{ width: '100%' }} value={nombreCorto} maxLength={60} onChange={(e) => setNombreCorto(e.target.value)} placeholder="Ej. El Roble" />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: verContacto ? '1fr 1fr' : '1fr', gap: '.6rem' }}>
            <div>
              <label style={etq}>RIF *</label>
              <input className="input mono" style={{ width: '100%' }} value={rif} onChange={(e) => setRif(e.target.value)} onBlur={revisarRif} autoCapitalize="characters" placeholder="J-XXXXXXXX-X" required />
            </div>
            {verContacto && (
              <div style={{ display: 'flex', gap: '.8rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer' }}>
                  <span style={etq}>Color</span>
                  <input type="color" value={colorBadge} onChange={(e) => setColorBadge(e.target.value)} />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
                  <span>Activa (aparece al cargar facturas)</span>
                </label>
              </div>
            )}
          </div>
        </>
      )}

      {verContacto && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }}>
            <div><label style={etq}>Correo</label><input className="input" style={{ width: '100%' }} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><label style={etq}>Teléfono</label><input className="input" style={{ width: '100%' }} value={telefono} onChange={(e) => setTelefono(e.target.value)} /></div>
          </div>
          <div><label style={etq}>Dirección fiscal</label><input className="input" style={{ width: '100%' }} value={direccionFiscal} onChange={(e) => setDireccionFiscal(e.target.value)} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }}>
            <div><label style={etq}>Municipio</label><input className="input" style={{ width: '100%' }} value={municipio} onChange={(e) => setMunicipio(e.target.value)} placeholder="Ej. Piar" /></div>
            <div><label style={etq}>Estado</label><input className="input" style={{ width: '100%' }} value={estado} onChange={(e) => setEstado(e.target.value)} placeholder="Ej. Bolívar" /></div>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '.78rem' }}>El régimen y los % de cada empresa se editan en Parámetros → Régimen y Config fiscal por empresa.</p>
        </>
      )}

      {verFiscal && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }}>
          {/* Selector de Régimen SENIAT */}
          <div style={{ gridColumn: '1 / -1', background: 'rgba(255, 255, 255, 0.03)', padding: '.75rem', borderRadius: '6px', border: '1px solid var(--border)' }}>
            <label style={etq}>Régimen Tributario ante el SENIAT</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '.5rem', marginTop: '.35rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.55rem .75rem', borderRadius: '6px', border: `1.5px solid ${!esContribuyenteEspecial ? 'var(--primary, #d97706)' : 'var(--border)'}`, background: !esContribuyenteEspecial ? 'rgba(217, 119, 6, 0.08)' : 'transparent', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="regimen_seniat"
                  checked={!esContribuyenteEspecial}
                  onChange={() => {
                    setEsContribuyenteEspecial(false);
                    setImpuestosActivosEmp((prev) => ({ ...prev, IVA: false, IGTF: false }));
                  }}
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '.84rem', color: 'var(--text)' }}>🏢 Contribuyente Ordinario</div>
                  <div className="muted" style={{ fontSize: '.74rem' }}>Por defecto no retiene IVA ni percibe IGTF. Impuestos configurables abajo.</div>
                </div>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.55rem .75rem', borderRadius: '6px', border: `1.5px solid ${esContribuyenteEspecial ? '#fbbf24' : 'var(--border)'}`, background: esContribuyenteEspecial ? 'rgba(251, 191, 36, 0.1)' : 'transparent', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="regimen_seniat"
                  checked={esContribuyenteEspecial}
                  onChange={() => {
                    setEsContribuyenteEspecial(true);
                    setImpuestosActivosEmp((prev) => ({ ...prev, IVA: true, IGTF: true, ISLR: true, MUNICIPAL: true }));
                  }}
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '.84rem', color: '#fbbf24' }}>⭐ Contribuyente Especial</div>
                  <div className="muted" style={{ fontSize: '.74rem' }}>Designada por SENIAT. Retiene IVA (75/100%) y percibe IGTF.</div>
                </div>
              </label>
            </div>
          </div>

          {/* Impuestos activos que practica esta empresa */}
          <div style={{ gridColumn: '1 / -1', background: 'rgba(255, 255, 255, 0.025)', padding: '.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <label style={etq}>🎛️ Impuestos activos que practica esta empresa</label>
            <p className="muted" style={{ margin: '0 0 .5rem', fontSize: '.74rem' }}>
              Permite diferenciar exactamente qué tributos retiene esta empresa en Control de Retenciones y formularios (incluso entre empresas ordinarias).
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '.45rem' }}>
              {IMPUESTOS_CONFIG_EMPRESA.map((imp) => {
                const marcado = impuestosActivosEmp[imp.clave];
                const avisoOrd = !esContribuyenteEspecial && imp.requiereEspecialHabitual && marcado;
                return (
                  <label
                    key={imp.clave}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '.45rem',
                      padding: '.45rem .6rem',
                      borderRadius: 6,
                      cursor: 'pointer',
                      border: `1px solid ${avisoOrd ? '#f59e0b' : marcado ? 'rgba(16, 185, 129, 0.4)' : 'var(--border)'}`,
                      background: avisoOrd ? 'rgba(245, 158, 11, 0.08)' : marcado ? 'rgba(16, 185, 129, 0.06)' : 'transparent',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={marcado}
                      onChange={(e) => setImpuestosActivosEmp((p) => ({ ...p, [imp.clave]: e.target.checked }))}
                      style={{ marginTop: '.15rem' }}
                    />
                    <span style={{ fontSize: '.78rem', lineHeight: 1.3 }}>
                      <strong style={{ display: 'block', color: 'var(--text)' }}>{imp.corto}</strong>
                      <span className="muted" style={{ fontSize: '.7rem' }}>{imp.titulo}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label style={etq}>Alícuota del ISAE / Impuesto Municipal (%)</label>
            <input className="input mono" type="number" min={0} max={100} step="any" value={alicuotaMunicipal} onChange={(e) => setAlicuotaMunicipal(e.target.value)} placeholder="la del municipio" />
          </div>
          <div>
            <label style={etq}>Licencia municipal (RIM)</label>
            <input className="input" type="text" maxLength={60} value={licenciaMunicipal} onChange={(e) => setLicenciaMunicipal(e.target.value)} placeholder="N° de licencia de actividad económica" />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'grid', gap: '.25rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '.5rem', cursor: 'pointer', fontSize: '.86rem' }}>
              <input type="checkbox" checked={imprimirOriginalYCopia} onChange={(e) => setImprimirOriginalYCopia(e.target.checked)} />
              <span>Imprimir el comprobante en Original y Copia (Página 1: Sujeto Retenido · Página 2: Agente)</span>
            </label>
            {!imprimirOriginalYCopia ? (
              <div className="muted" style={{ fontSize: '.76rem', marginLeft: '1.45rem', color: 'var(--primary, #d97706)' }}>
                ℹ️ Modalidad configurada: <strong>Solo Original</strong> (emite 1 página estándar sin duplicado).
              </div>
            ) : (
              <div className="muted" style={{ fontSize: '.76rem', marginLeft: '1.45rem' }}>
                ℹ️ Modalidad estándar: emite 2 páginas (Original para el proveedor + Copia para el archivo del agente).
              </div>
            )}
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '.78rem', gridColumn: '1 / -1' }}>Los % nacionales (IVA 75/100, alícuota del IVA, IGTF) se configuran en Parámetros → Valores; el régimen, en Parámetros → Régimen.</p>
        </div>
      )}

      {error && <div className="aviso error sm"><span className="aviso-icono">⚠️</span><div>{error}</div></div>}

      <div style={{ display: 'flex', gap: '.5rem', justifyContent: 'flex-end' }}>
        {onClose && <button type="button" className="btn" onClick={onClose} disabled={guardando}>Cancelar</button>}
        <button type="submit" className="btn btn-primary" disabled={guardando}>
          {guardando ? 'Guardando…' : (esEdicion ? 'Guardar' : 'Crear empresa')}
        </button>
      </div>
    </form>
  );
}
