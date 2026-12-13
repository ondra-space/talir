import { useEffect, useState } from 'react'
import { amountText } from '../lib/ingredients'
import { getRecipe, servingsLabel, softDeleteRecipe, type Recipe } from '../lib/recipes'
import { navigate } from '../lib/router'
import { BackIcon, CuisineIllustration, ExternalIcon, MinusIcon, PlusIcon } from '../components/icons'
import './RecipeDetailScreen.css'

const MAX_SERVINGS = 20

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

// Nutrition comes from the recipe source, per serving; shown as stored, never invented.
const NUTRITION_LABELS: Record<string, string> = {
  calories: 'Energie',
  proteinContent: 'Bílkoviny',
  carbohydrateContent: 'Sacharidy',
  sugarContent: 'Cukry',
  fatContent: 'Tuky',
  saturatedFatContent: 'Nasycené tuky',
  fiberContent: 'Vláknina',
  sodiumContent: 'Sodík',
}

export function RecipeDetailScreen({ id }: { id: string }) {
  // undefined = loading, null = not found
  const [recipe, setRecipe] = useState<Recipe | null | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [servings, setServings] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    getRecipe(id)
      .then((r) => {
        setRecipe(r)
        setServings(r?.servings ?? null)
      })
      .catch((e: Error) => setError(e.message))
  }, [id])

  const back = () => navigate({ name: 'recepty' })

  async function onDelete() {
    if (!recipe) return
    if (!window.confirm(`Smazat recept „${recipe.name}“? Zmizí ze seznamu.`)) return
    setDeleting(true)
    try {
      await softDeleteRecipe(recipe.id)
      navigate({ name: 'recepty' }, { replace: true })
    } catch (e) {
      setError('Recept se nepodařilo smazat: ' + (e as Error).message)
      setDeleting(false)
    }
  }

  const header = (title: string) => (
    <header className="detail-header">
      <button className="round-button" aria-label="Zpět na recepty" onClick={back}>
        <BackIcon size={20} />
      </button>
      <h1>{title}</h1>
    </header>
  )

  if (error && !recipe) {
    return (
      <main className="screen">
        {header('Recept')}
        <div className="error-box">Recept se nepodařilo načíst: {error}</div>
      </main>
    )
  }
  if (recipe === undefined) return <main className="screen">{header('')}</main>
  if (recipe === null) {
    return (
      <main className="screen">
        {header('Recept')}
        <div className="empty-card">
          <p className="empty-title">Recept nenalezen</p>
          <p className="empty-text">Možná byl smazán.</p>
        </div>
      </main>
    )
  }

  const factor = recipe.servings && servings ? servings / recipe.servings : 1
  const nutrition = recipe.nutrition
    ? Object.entries(recipe.nutrition).filter(
        ([k, v]) => k in NUTRITION_LABELS && (typeof v === 'string' || typeof v === 'number'),
      )
    : []
  const meta = [
    recipe.cuisine,
    recipe.time_min ? `${recipe.time_min} min` : null,
    recipe.rating ? `★ ${recipe.rating}` : null,
  ].filter(Boolean)

  return (
    <main className="screen">
      {header(recipe.name)}

      <section className="detail-card">
        <div className="detail-top">
          <span className="detail-art">
            <CuisineIllustration cuisine={recipe.cuisine} size={64} />
          </span>
          <div className="detail-top-text">
            {meta.length > 0 && <div className="detail-meta">{meta.join(' · ')}</div>}
            {recipe.tags.length > 0 && (
              <div className="detail-tags">
                {recipe.tags.map((t) => (
                  <span key={t} className="tag">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {servings !== null ? (
          <div className="servings">
            <span className="servings-label">Porce</span>
            <div className="stepper">
              <button
                className="stepper-button"
                aria-label="Méně porcí"
                disabled={servings <= 1}
                onClick={() => setServings(servings - 1)}
              >
                <MinusIcon size={18} />
              </button>
              <output className="stepper-value" aria-live="polite">
                {servingsLabel(servings)}
              </output>
              <button
                className="stepper-button"
                aria-label="Více porcí"
                disabled={servings >= MAX_SERVINGS}
                onClick={() => setServings(servings + 1)}
              >
                <PlusIcon size={18} />
              </button>
            </div>
          </div>
        ) : (
          <p className="servings-unknown">Počet porcí není zadaný, množství nejde přepočítat.</p>
        )}
        {factor !== 1 && (
          <p className="servings-note">
            Přepočteno z {servingsLabel(recipe.servings!)}, zaokrouhleno.
          </p>
        )}
      </section>

      <section>
        <h2 className="section-label detail-section-title">Suroviny</h2>
        {recipe.ingredients.length === 0 ? (
          <p className="detail-muted">Bez surovin.</p>
        ) : (
          <ul className="detail-ingredients">
            {recipe.ingredients.map((ing, i) => (
              <li key={i}>
                {ing.group && ing.group !== recipe.ingredients[i - 1]?.group && (
                  <div className="ingredient-group">{ing.group}</div>
                )}
                <div className="detail-ingredient">
                  <b className="detail-amount">{amountText(ing, factor)}</b>
                  <span className="detail-name">
                    {ing.name}
                    {ing.staple && <span className="detail-staple"> · základ</span>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {nutrition.length > 0 && (
        <section>
          <h2 className="section-label detail-section-title">Výživa na porci (podle zdroje)</h2>
          <dl className="nutrition">
            {nutrition.map(([k, v]) => (
              <div key={k}>
                <dt>{NUTRITION_LABELS[k]}</dt>
                <dd>{String(v)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {recipe.note && (
        <section>
          <h2 className="section-label detail-section-title">Poznámka</h2>
          <p className="detail-note">{recipe.note}</p>
        </section>
      )}

      {(recipe.source_url || recipe.author) && (
        <section className="source">
          {recipe.author && <div className="detail-muted">Autor: {recipe.author}</div>}
          {recipe.source_url && (
            <a
              className="source-link"
              href={recipe.source_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalIcon size={18} />
              Otevřít originál · {hostOf(recipe.source_url)}
            </a>
          )}
        </section>
      )}

      {error && <div className="error-box">{error}</div>}

      <div className="detail-actions">
        <button
          className="primary-button"
          onClick={() => navigate({ name: 'upravit-recept', id: recipe.id })}
        >
          Upravit recept
        </button>
        <button className="danger-link" onClick={onDelete} disabled={deleting}>
          {deleting ? 'Mažu…' : 'Smazat recept'}
        </button>
      </div>
    </main>
  )
}
