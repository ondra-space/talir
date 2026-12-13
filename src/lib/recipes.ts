import { supabase } from './supabase'
import type { Ingredient } from './ingredients'

export type Recipe = {
  id: string
  household_id: string
  name: string
  source_url: string | null
  author: string | null
  servings: number | null
  time_min: number | null
  cuisine: string | null
  tags: string[]
  ingredients: Ingredient[]
  nutrition: Record<string, unknown> | null
  rating: number | null
  note: string | null
  created_at: string
  updated_at: string
}

export type NewRecipe = Pick<
  Recipe,
  'name' | 'source_url' | 'author' | 'servings' | 'time_min' | 'cuisine' | 'tags' | 'ingredients' | 'note'
>

const COLUMNS =
  'id, household_id, name, source_url, author, servings, time_min, cuisine, tags, ingredients, nutrition, rating, note, created_at, updated_at'

/** All recipes of the household that are not soft-deleted, newest first. */
export async function listRecipes(householdId: string): Promise<Recipe[]> {
  const { data, error } = await supabase
    .from('recipes')
    .select(COLUMNS)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as Recipe[]
}

export async function createRecipe(householdId: string, recipe: NewRecipe): Promise<Recipe> {
  const { data, error } = await supabase
    .from('recipes')
    .insert({ ...recipe, household_id: householdId })
    .select(COLUMNS)
    .single()
  if (error) throw error
  return data as Recipe
}

/** One recipe, or null if it does not exist, is deleted or is not ours (RLS). */
export async function getRecipe(id: string): Promise<Recipe | null> {
  const { data, error } = await supabase
    .from('recipes')
    .select(COLUMNS)
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle()
  if (error) throw error
  return data as Recipe | null
}

export async function updateRecipe(id: string, changes: Partial<NewRecipe>): Promise<void> {
  const { error, count } = await supabase
    .from('recipes')
    .update(changes, { count: 'exact' })
    .eq('id', id)
    .is('deleted_at', null)
  if (error) throw error
  if (count === 0) throw new Error('Recept už neexistuje.')
}

/** Soft delete: the row stays in the database with deleted_at set. */
export async function softDeleteRecipe(id: string): Promise<void> {
  const { error } = await supabase
    .from('recipes')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

/** 1 porce, 2 porce, 5 porcí */
export function servingsLabel(n: number): string {
  return n >= 2 && n <= 4 ? `${n} porce` : n === 1 ? '1 porce' : `${n} porcí`
}

/** "vege, Rychlé , vege" -> ["vege", "rychlé"] */
export function parseTags(text: string): string[] {
  const tags = text
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  return [...new Set(tags)]
}

/** Keep only http(s) links; anything else is rejected (also by the database). */
export function cleanUrl(text: string): string | null {
  const t = text.trim()
  if (!t) return null
  const withScheme = /^https?:\/\//i.test(t) ? t : 'https://' + t
  try {
    const u = new URL(withScheme)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}
