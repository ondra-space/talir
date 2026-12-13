import { supabase } from './supabase'

export type Household = { id: string; name: string }

/** The household of the logged-in user (RLS returns only their own). */
export async function loadHousehold(): Promise<Household | null> {
  const { data, error } = await supabase
    .from('households')
    .select('id, name')
    .order('created_at')
    .limit(1)
  if (error) throw error
  return data[0] ?? null
}
