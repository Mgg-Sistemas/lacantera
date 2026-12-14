import { supabase } from '@/lib/supabase';
import { listUsuarios } from '@/modules/usuarios/usuarios.repository';
import type { Nivel } from '@/lib/api/usuarios';
import { participaCompras, referenciasDelivery, type ParticipanteCompras } from './chatDeliveryScope';

/** Sin listas históricas ni destinatarios no verificables en caso de error. */
export async function cargarParticipantesCompras(ordenId: number): Promise<ParticipanteCompras[]> {
  const [usuarios, urRes, rpRes, rolesRes] = await Promise.all([
    listUsuarios(),
    supabase.from('usuarios_roles').select('usuario_id, rol'),
    supabase.from('rol_permisos').select('rol, modulo, nivel').eq('modulo', 'COMPRAS'),
    supabase.from('roles').select('codigo, solo_telefono'),
  ]);

  const rolesDeUsuario = new Map<string, string[]>();
  for (const r of (urRes.data ?? []) as Array<{ usuario_id: string; rol: string }>) {
    rolesDeUsuario.set(r.usuario_id, [...(rolesDeUsuario.get(r.usuario_id) ?? []), r.rol]);
  }
  const nivelPorRol = new Map<string, Nivel>();
  for (const p of (rpRes.data ?? []) as Array<{ rol: string; nivel: Nivel }>) {
    nivelPorRol.set(p.rol, p.nivel);
  }
  const soloTelPorRol = new Map<string, boolean>();
  for (const r of (rolesRes.data ?? []) as Array<{ codigo: string; solo_telefono?: boolean }>) {
    soloTelPorRol.set(r.codigo, r.solo_telefono === true);
  }

  const ordenRang: Record<Nivel, number> = { NINGUNO: 0, LECTURA: 1, ESCRITURA: 2, TOTAL: 3 };
  return usuarios
    .filter((u) => {
      const rs = rolesDeUsuario.get(u.id) ?? [];
      const esAdmin = rs.includes('ADMIN');
      const soloTel = rs.length > 0 && rs.every((r) => soloTelPorRol.get(r) === true);
      let mejor: Nivel = 'NINGUNO';
      for (const r of rs) {
        const nv = nivelPorRol.get(r) ?? 'NINGUNO';
        if (ordenRang[nv] > ordenRang[mejor]) mejor = nv;
      }
      return participaCompras(u, mejor, esAdmin, soloTel);
    })
    .map((usuario) => ({ usuario, link: `#/app/compras/${ordenId}` }));
}

/** Consulta únicamente la orden del hilo, nunca el catálogo de otras órdenes. */
export async function cargarReferenciasDelivery(ordenId: number) {
  const { data, error } = await supabase
    .from('compras_ordenes')
    .select('codigo, oc_codigo, items, proveedor_id, almacen_destino_id')
    .eq('id', ordenId)
    .single();
  if (error || !data) throw new Error('No se pudieron verificar las referencias de esta orden. Reintenta.');

  let proveedor: { nombre?: string | null; direccion?: string | null } | null = null;
  if (data.proveedor_id) {
    const r = await supabase.from('proveedores').select('razon_social, direccion').eq('id', data.proveedor_id).maybeSingle();
    if (!r.error && r.data) proveedor = { nombre: r.data.razon_social, direccion: r.data.direccion };
  }

  let almacenNombre: string | null = null;
  if (data.almacen_destino_id) {
    const a = await supabase.from('almacenes').select('nombre').eq('id', data.almacen_destino_id).maybeSingle();
    if (!a.error && a.data) almacenNombre = a.data.nombre;
  }

  return referenciasDelivery(
    {
      codigo: data.codigo,
      oc_codigo: data.oc_codigo,
      items: Array.isArray(data.items) ? (data.items as Array<{ nombre?: string; descripcion?: string }>) : [],
      proveedor_id: data.proveedor_id == null ? null : Number(data.proveedor_id),
      almacen_destino_nombre: almacenNombre,
    },
    proveedor,
  );
}

export async function verificarEmisorDelivery(): Promise<{ uid: string; email: string; nombre: string }> {
  const { data: sesion, error } = await supabase.auth.getUser();
  if (error || !sesion.user?.id) throw new Error('La sesión no está disponible. Vuelve a ingresar.');

  const uid = sesion.user.id;
  const { data: perfil, error: pErr } = await supabase
    .from('perfiles')
    .select('usuario, nombre, activo')
    .eq('id', uid)
    .single();
  if (pErr || !perfil || perfil.activo === false) {
    throw new Error('No tienes acceso activo para enviar desde Delivery.');
  }

  const { data: ur } = await supabase.from('usuarios_roles').select('rol').eq('usuario_id', uid);
  const roles = ((ur ?? []) as Array<{ rol: string }>).map((r) => r.rol);
  if (!roles.includes('ADMIN')) {
    const [rp, ra] = await Promise.all([
      supabase.from('rol_permisos').select('modulo, nivel').in('rol', roles).in('modulo', ['DELIVERY', 'CARGA_PESADA']),
      supabase.from('rol_acciones').select('accion').in('rol', roles).in('accion', ['DELIVERY.OPERAR', 'DELIVERY.TELEFONO', 'DELIVERY.CONTROL', 'CARGA_PESADA.OPERAR', 'CARGA_PESADA.TELEFONO', 'CARGA_PESADA.CONTROL']),
    ]);
    const okPerm = ((rp.data ?? []) as Array<{ nivel: string }>).some((x) => x.nivel === 'ESCRITURA' || x.nivel === 'TOTAL');
    const okAcc = (ra.data ?? []).length > 0;
    if (!okPerm && !okAcc) {
      throw new Error('No tienes permiso para enviar desde Delivery.');
    }
  }

  return {
    uid,
    email: sesion.user.email || perfil.usuario || 'usuario',
    nombre: perfil.nombre || sesion.user.email || perfil.usuario || 'Delivery',
  };
}
