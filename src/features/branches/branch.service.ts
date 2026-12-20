import { createClient } from '@/lib/supabase/client';
import type { Branch, BranchFormValues } from './branch.types';

export async function listBranches(): Promise<Branch[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('branches')
    .select('*')
    .order('cr_code', { ascending: true });

  if (error) {
    throw new Error(`Error al cargar sucursales: ${error.message}`);
  }

  return data ?? [];
}

export async function getBranchByCrCode(crCode: string): Promise<Branch | null> {
  const normalized = crCode.trim().toUpperCase();
  if (!normalized) return null;

  const supabase = createClient();
  const { data, error } = await supabase
    .from('branches')
    .select('*')
    .eq('cr_code', normalized)
    .maybeSingle();

  if (error) {
    throw new Error(`Error al buscar CR ${normalized}: ${error.message}`);
  }

  return data;
}


export async function createBranch(values: BranchFormValues): Promise<Branch> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Sesión no activa.');
  }

  const payload = {
    cr_code: values.cr_code.trim().toUpperCase(),
    name: values.name.trim().toUpperCase(),
    client: values.client.trim().toUpperCase() || 'BBVA',
    city: values.city.trim().toUpperCase() || 'CANCÚN',
    maps_url: values.maps_url.trim(),
    access_notes: values.access_notes.trim() || null,
    created_by: user.id,
  };

  const { data, error } = await supabase
    .from('branches')
    .insert(payload)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`El CR ${payload.cr_code} ya existe en el directorio.`);
    }
    throw new Error(`Error al registrar sucursal: ${error.message}`);
  }

  return data;
}

export async function updateBranch(
  id: string,
  values: BranchFormValues
): Promise<Branch> {
  const supabase = createClient();

  const payload = {
    cr_code: values.cr_code.trim().toUpperCase(),
    name: values.name.trim().toUpperCase(),
    client: values.client.trim().toUpperCase() || 'BBVA',
    city: values.city.trim().toUpperCase() || 'CANCÚN',
    maps_url: values.maps_url.trim(),
    access_notes: values.access_notes.trim() || null,
  };

  const { data, error } = await supabase
    .from('branches')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`El CR ${payload.cr_code} ya está asignado a otra sucursal.`);
    }
    throw new Error(`Error al actualizar sucursal: ${error.message}`);
  }

  return data;
}
