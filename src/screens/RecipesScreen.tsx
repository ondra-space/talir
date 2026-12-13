import { useEffect, useMemo, useState } from 'react'
import type { Household } from '../lib/household'
import { listRecipes, servingsLabel, type Recipe } from '../lib/recipes'
import { navigate } from '../lib/router'
import { supabase } from '../lib/supabase'
import { CuisineIllustration, PlusIcon, SearchIcon } from '../components/icons'
import { PlateMascot } from '../PlateMascot'
import './RecipesScreen.css'

type Filter = 'vse' | 'vege' | 'rychle' | 'top'
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'vse', label: 'vše' },
  { id: 'vege', label: 'vege' },
  { id: 'rychle', label: 'rychlé' },
  { id: 'top', label: '★ 4+' },
]
const QUICK_MINUTES = 30

// Lowercase and drop diacritics, so "cocka" finds "čočka".
const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function matches(recipe: Recipe, query: string, filter: Filter): boolean {
  if (filter === 'vege' && !recipe.tags.includes('vege')) return false
  if (filter === 'rychle' && !(recipe.time_min !== null && recipe.time_min <= QUICK_MINUTES))
    return false
  if (filter === 'top' && !((recipe.rating ?? 0) >= 4)) return false
  const q = fold(query.trim())
  if (!q) return true
  const haystack = [recipe.name, ...recipe.ingredients.map((i) => i.name)].map(fold)
  return haystack.some((h) => h.includes(q))
}

function czechCount(n: number): string {
  if (n === 1) return '1 uložený'
  if (n >= 2 && n <= 4) return `${n} uložené`
  return `${n} uložených`
}

export function RecipesScreen({ household, email }: { household: Household; email: string }) {
  const [recipes, setRecipes] = useState<Recipe[] | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('vse')

  useEffect(() => {
    listRecipes(household.id)
      .then(setRecipes)
      .catch((e: Error) => setError(e.message))
  }, [household.id])

  const shown = useMemo(
    () => (recipes ?? []).filter((r) => matches(r, query, filter)),
    [recipes, query, filter],
  )

  return (
    <main className="screen">
      <header className="screen-header">
        <h1>Recepty</h1>
        {recipes && <div className="screen-header-meta">{czechCount(recipes.length)}</div>}
      </header>

      <label className="search">
        <SearchIcon size={20} />
        <span className="visually-hidden">Hledat</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hledat recept nebo surovinu"
          enterKeyHint="search"
        />
      </label>

      <div className="chips" role="group" aria-label="Filtr">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            className={f.id === filter ? 'chip chip-active' : 'chip'}
            aria-pressed={f.id === filter}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <div className="error-box">Recepty se nepodařilo načíst: {error}</div>}

      {recipes?.length === 0 && (
        <div className="empty-card">
          <span className="empty-mascot">
            <PlateMascot size={72} />
          </span>
          <p className="empty-title">Zatím tu nic není</p>
          <p className="empty-text">Přidejte svůj první recept.</p>
        </div>
      )}

      {recipes && recipes.length > 0 && shown.length === 0 && (
        <p className="no-results">Nic takového jsme nenašli.</p>
      )}

      <ul className="recipe-list">
        {shown.map((r) => (
          <li key={r.id}>
            <a className="recipe-card" href={'#/recepty/' + r.id}>
            <span className="recipe-art">
              <CuisineIllustration cuisine={r.cuisine} />
            </span>
            <div className="recipe-text">
              <div className="recipe-name">{r.name}</div>
              <div className="recipe-meta">
                {[
                  r.cuisine,
                  r.tags.includes('vege') ? 'vege' : null,
                  r.time_min ? `${r.time_min} min` : null,
                  r.servings ? servingsLabel(r.servings) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>
            {r.rating && <div className="recipe-rating">★ {r.rating}</div>}
            </a>
          </li>
        ))}
      </ul>

      <button className="primary-button" onClick={() => navigate({ name: 'novy-recept' })}>
        <PlusIcon size={20} />
        Přidat recept
      </button>

      <p className="account-line">
        {email} · {household.name} ·{' '}
        <button className="inline-link" onClick={() => supabase.auth.signOut()}>
          Odhlásit se
        </button>
      </p>
    </main>
  )
}
