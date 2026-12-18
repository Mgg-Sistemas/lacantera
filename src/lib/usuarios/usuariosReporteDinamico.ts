/* ============================================================
   La Cantera · Usuarios y Roles · Reporte Dinámico
   Matriz de usuarios, roles asignados, estado y alcance por módulo
   (Lectura, Escritura, Control total) con exportación PDF/Excel/CSV.
   ============================================================ */

import { supabase } from '@/lib/supabase';
import type { Modulo, Nivel, PermisoRol, RolSistema } from '@/lib/api/usuarios';
import type { ConfigReporteDinamico, FilaDinamica } from '@/shared/lib/reporteDinamicoGenerico';

interface PerfilLite {
  id: string;
  usuario: string;
  nombre: string;
  cargo: string | null;
  cedula: string | null;
  telefono: string | null;
  activo: boolean;
  archivado_en: string | null;
}

const RANK_NIVEL: Record<Nivel, number> = {
  NINGUNO: 0,
  LECTURA: 1,
  ESCRITURA: 2,
  TOTAL: 3,
};

export const CONFIG_REPORTE_USUARIOS: ConfigReporteDinamico = {
  titulo: '📊 Reporte dinámico · Usuarios y Roles',
  subtitulo: 'Matriz de cuentas, roles asignados y alcance de permisos por módulo',
  nombreArchivo: 'usuarios-permisos-dinamico',
  conRangoFechas: false,
  tituloGrupo: 'Rol',
  columnas: [
    { key: 'usuario', label: 'Nombre', defecto: true },
    { key: 'cuenta', label: 'Usuario', defecto: true },
    { key: 'documento', label: 'Cédula / Teléfono', defecto: false },
    { key: 'rol', label: 'Rol', defecto: true },
    { key: 'estado', label: 'Estado', defecto: true },
    { key: 'lectura', label: 'Lectura', defecto: true },
    { key: 'escritura', label: 'Escritura', defecto: true },
    { key: 'total', label: 'Control total', defecto: true },
    { key: 'totalModulos', label: 'Módulos activos', defecto: true, align: 'right' },
  ],
  filtros: [
    { key: 'rol', label: 'Rol', placeholder: 'Todos los roles…' },
    { key: 'estado', label: 'Estado', placeholder: 'Todos los estados…' },
    { key: 'usuario', label: 'Usuario', placeholder: 'Todos los usuarios…' },
  ],
  cargarFilas: async (): Promise<FilaDinamica[]> => {
    const [perfilesRes, asigRes, rolesRes, modulosRes, permisosRes] = await Promise.all([
      supabase
        .from('perfiles')
        .select('id, usuario, nombre, cargo, cedula, telefono, activo, archivado_en')
        .order('nombre')
        .then((r) => (r.error ? [] : (r.data as PerfilLite[]))),
      supabase
        .from('usuarios_roles')
        .select('usuario_id, rol')
        .then((r) => (r.error ? [] : (r.data as Array<{ usuario_id: string; rol: string }>))),
      supabase
        .from('roles')
        .select('codigo, nombre, descripcion, orden, sistema, a_la_medida, solo_telefono')
        .order('orden')
        .then((r) => (r.error ? [] : (r.data as RolSistema[]))),
      supabase
        .from('modulos')
        .select('codigo, nombre, descripcion, orden')
        .order('orden')
        .then((r) => (r.error ? [] : (r.data as Modulo[]))),
      supabase
        .from('rol_permisos')
        .select('rol, modulo, nivel')
        .then((r) => (r.error ? [] : (r.data as PermisoRol[]))),
    ]);

    const rolesPorUsuario = new Map<string, string[]>();
    for (const a of asigRes) {
      const lista = rolesPorUsuario.get(a.usuario_id) ?? [];
      lista.push(a.rol);
      rolesPorUsuario.set(a.usuario_id, lista);
    }

    const rolNombreMap = new Map(rolesRes.map((r) => [r.codigo, r.nombre || r.codigo]));
    const permsPorRol = new Map<string, Map<string, Nivel>>();
    for (const p of permisosRes) {
      const m = permsPorRol.get(p.rol) ?? new Map<string, Nivel>();
      m.set(p.modulo, p.nivel);
      permsPorRol.set(p.rol, m);
    }

    return perfilesRes.map((u) => {
      const rolCodigos = rolesPorUsuario.get(u.id) ?? [];
      const rolesTxt = rolCodigos.length
        ? rolCodigos.map((c) => rolNombreMap.get(c) || c).join(' + ')
        : 'Sin rol';
      const estado = u.archivado_en ? 'Archivado' : u.activo ? 'Activo' : 'Inactivo';
      const esAdmin = rolCodigos.includes('ADMIN');

      const lec: string[] = [];
      const esc: string[] = [];
      const tot: string[] = [];

      if (esAdmin) {
        tot.push('Todos los módulos (Administrador)');
      } else {
        for (const mod of modulosRes) {
          let mejor: Nivel = 'NINGUNO';
          for (const rc of rolCodigos) {
            const n = permsPorRol.get(rc)?.get(mod.codigo) ?? 'NINGUNO';
            if (RANK_NIVEL[n] > RANK_NIVEL[mejor]) mejor = n;
          }
          if (mejor === 'TOTAL') tot.push(mod.nombre);
          else if (mejor === 'ESCRITURA') esc.push(mod.nombre);
          else if (mejor === 'LECTURA') lec.push(mod.nombre);
        }
      }

      const totalActivos = esAdmin ? modulosRes.length : lec.length + esc.length + tot.length;
      const nombreCompleto = (u.nombre || u.usuario || 'Usuario').trim();

      return {
        id: u.id,
        grupo: rolesTxt,
        valores: {
          usuario: nombreCompleto,
          cuenta: u.usuario,
          documento: [u.cedula, u.telefono].filter(Boolean).join(' · ') || '—',
          rol: rolesTxt,
          estado,
          lectura: lec.join(', ') || '—',
          escritura: esc.join(', ') || '—',
          total: tot.join(', ') || '—',
          totalModulos: String(totalActivos),
        },
        filtros: {
          rol: rolesTxt,
          estado,
          usuario: nombreCompleto,
        },
        textoBusqueda: `${u.usuario} ${u.cargo ?? ''} ${u.cedula ?? ''} ${lec.join(' ')} ${esc.join(' ')} ${tot.join(' ')}`,
      };
    });
  },
  resumirKpis: (filas) => {
    const activos = filas.filter((f) => f.filtros?.estado === 'Activo').length;
    const roles = new Set(filas.map((f) => f.filtros?.rol).filter(Boolean)).size;
    return [
      { label: 'Usuarios', value: String(filas.length) },
      { label: 'Activos', value: String(activos) },
      { label: 'Roles distintos', value: String(roles) },
    ];
  },
};
