import { supabase } from '@/lib/supabase';
import type { Usuario } from '@/shared/lib/types';

export type { Usuario };

export async function listUsuarios(): Promise<Usuario[]> {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, usuario, nombre, cargo, activo, creado_en')
    .eq('activo', true)
    .order('nombre');
  if (error) {
    console.warn('Error al listar perfiles:', error);
    return [];
  }
  return (data ?? []).map((u: { id: string; usuario: string; nombre: string; cargo?: string | null; activo?: boolean; creado_en?: string }) => ({
    id: u.id,
    nombre: u.nombre || u.usuario || 'Usuario',
    email: u.usuario.includes('@') ? u.usuario : `${u.usuario}@lacantera.local`,
    role: u.cargo || 'OPERATIVO',
    departamento: u.cargo ?? null,
    estado: u.activo !== false ? ('activo' as const) : ('inactivo' as const),
    created_at: u.creado_en || new Date().toISOString(),
  }));
}
