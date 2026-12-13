import { useEffect, useState } from 'react'
import type { Household } from '../lib/household'
import { createRecipe, getRecipe, updateRecipe, type Recipe } from '../lib/recipes'
import { navigate } from '../lib/router'
import { RecipeForm } from './RecipeForm'

export function NewRecipeScreen({ household }: { household: Household }) {
  return (
    <RecipeForm
      title="Nový recept"
      submitLabel="Uložit recept"
      onClose={() => navigate({ name: 'recepty' }, { replace: true })}
      onSave={async (r) => {
        const saved = await createRecipe(household.id, r)
        navigate({ name: 'recept', id: saved.id }, { replace: true })
      }}
    />
  )
}

export function EditRecipeScreen({ id }: { id: string }) {
  const [recipe, setRecipe] = useState<Recipe | null | undefined>()
  const [error, setError] = useState<string | null>(null)
  const back = () => navigate({ name: 'recept', id }, { replace: true })

  useEffect(() => {
    getRecipe(id)
      .then(setRecipe)
      .catch((e: Error) => setError(e.message))
  }, [id])

  if (error || recipe === null) {
    return (
      <main className="screen screen-plain">
        <div className="error-box">{error ?? 'Recept nenalezen. Možná byl smazán.'}</div>
        <button className="primary-button" onClick={() => navigate({ name: 'recepty' })}>
          Zpět na recepty
        </button>
      </main>
    )
  }
  if (recipe === undefined) return <main className="screen screen-plain" />

  return (
    <RecipeForm
      title="Upravit recept"
      submitLabel="Uložit změny"
      initial={recipe}
      onClose={back}
      onSave={async (r) => {
        await updateRecipe(id, r)
        back()
      }}
    />
  )
}
