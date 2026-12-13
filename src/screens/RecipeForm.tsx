import { useRef, useState, type FormEvent } from 'react'
import { amountText, ingredientToText, parseIngredientText, type Ingredient } from '../lib/ingredients'
import { cleanUrl, parseTags, type NewRecipe, type Recipe } from '../lib/recipes'
import { CloseIcon, MicIcon } from '../components/icons'
import { CUISINES } from '../lib/cuisines'
import './RecipeForm.css'

// "" -> null, "abc" / "0" / "-3" -> undefined (invalid), "4" -> 4
function positiveInt(text: string, allowZero = false): number | null | undefined {
  const t = text.trim()
  if (!t) return null
  if (!/^\d+$/.test(t)) return undefined
  const n = Number(t)
  if (n === 0 && !allowZero) return undefined
  return n
}

type Props = {
  title: string
  initial?: Recipe
  submitLabel: string
  onSave: (recipe: NewRecipe) => Promise<void>
  onClose: () => void
}

/** Shared form for adding and editing a recipe. */
export function RecipeForm({ title, initial, submitLabel, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [servings, setServings] = useState(initial ? String(initial.servings ?? '') : '2')
  const [time, setTime] = useState(initial?.time_min != null ? String(initial.time_min) : '')
  const [cuisine, setCuisine] = useState(initial?.cuisine ?? '')
  const [ingredients, setIngredients] = useState<Ingredient[]>(initial?.ingredients ?? [])
  const [draft, setDraft] = useState('')
  const [tags, setTags] = useState(initial?.tags.join(', ') ?? '')
  const [sourceUrl, setSourceUrl] = useState(initial?.source_url ?? '')
  const [author, setAuthor] = useState(initial?.author ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const draftRef = useRef<HTMLTextAreaElement>(null)

  function addDraft(): Ingredient[] {
    const lastGroup = ingredients.at(-1)?.group ?? null
    const all = [...ingredients, ...parseIngredientText(draft, lastGroup)]
    setIngredients(all)
    setDraft('')
    return all
  }

  function removeIngredient(index: number) {
    setIngredients((list) => list.filter((_, i) => i !== index))
  }

  // Tap a line to fix it: it goes back into the text box.
  function editIngredient(index: number) {
    const ing = ingredients[index]
    setDraft((d) => (d.trim() ? d.trimEnd() + '\n' : '') + ingredientToText(ing))
    removeIngredient(index)
    draftRef.current?.focus()
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const servingsN = positiveInt(servings)
    const timeN = positiveInt(time, true)
    const url = cleanUrl(sourceUrl)
    if (!name.trim()) return setError('Vyplň název receptu.')
    if (servingsN === undefined) return setError('Porce musí být celé číslo větší než 0.')
    if (timeN === undefined) return setError('Čas zadej v celých minutách.')
    if (sourceUrl.trim() && !url) return setError('Odkaz na originál nevypadá jako webová adresa.')

    // Ingredients still in the text box count too.
    const allIngredients = draft.trim() ? addDraft() : ingredients

    setBusy(true)
    try {
      await onSave({
        name: name.trim(),
        servings: servingsN,
        time_min: timeN,
        cuisine: cuisine || null,
        ingredients: allIngredients,
        tags: parseTags(tags),
        source_url: url,
        author: author.trim() || null,
        note: note.trim() || null,
      })
    } catch (err) {
      setError('Recept se nepodařilo uložit: ' + (err as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="screen screen-plain">
      <header className="screen-header form-header">
        <h1>{title}</h1>
        <button type="button" className="round-button" aria-label="Zavřít bez uložení" onClick={onClose}>
          <CloseIcon size={18} />
        </button>
      </header>

      <form className="recipe-form" onSubmit={onSubmit} noValidate>
        <label className="field">
          <span className="field-label">Název</span>
          <input
            className="field-input field-input-strong"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Např. Čočkový dhal"
            maxLength={200}
            required
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">Porce</span>
            <input
              className="field-input"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              inputMode="numeric"
              maxLength={3}
            />
          </label>
          <label className="field">
            <span className="field-label">Čas (min)</span>
            <input
              className="field-input"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              inputMode="numeric"
              placeholder="30"
              maxLength={4}
            />
          </label>
          <label className="field field-wide">
            <span className="field-label">Kuchyně</span>
            <select className="field-input" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
              <option value="">vybrat</option>
              {CUISINES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              {/* keep an unknown stored value selectable */}
              {cuisine && !(CUISINES as readonly string[]).includes(cuisine) && (
                <option value={cuisine}>{cuisine}</option>
              )}
            </select>
          </label>
        </div>

        <section className="ingredients" aria-labelledby="ingredients-title">
          <div className="ingredients-head">
            <h2 id="ingredients-title" className="section-label">
              Suroviny
            </h2>
            <button type="button" className="outline-pill" onClick={() => draftRef.current?.focus()}>
              <MicIcon size={16} />
              Diktovat
            </button>
          </div>

          <ul className="ingredient-list">
            {ingredients.map((ing, i) => (
              <li key={i}>
                {ing.group && ing.group !== ingredients[i - 1]?.group && (
                  <div className="ingredient-group">{ing.group}</div>
                )}
                <div className="ingredient-row">
                  <button
                    type="button"
                    className="ingredient-edit"
                    aria-label={`Upravit ${ing.name}`}
                    onClick={() => editIngredient(i)}
                  >
                    <b className={ing.amount === null ? 'ingredient-amount muted' : 'ingredient-amount'}>
                      {amountText(ing)}
                    </b>
                    <span className="ingredient-name">
                      {ing.name}
                      {ing.staple && <span className="ingredient-note"> · základ, nejde do nákupu</span>}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ingredient-remove"
                    aria-label={`Odebrat ${ing.name}`}
                    onClick={() => removeIngredient(i)}
                  >
                    <CloseIcon size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {ingredients.length > 0 && (
            <p className="draft-hint list-hint">Klepnutím na surovinu ji opravíš.</p>
          )}

          <label className="visually-hidden" htmlFor="ingredient-draft">
            Přidat suroviny
          </label>
          <textarea
            id="ingredient-draft"
            ref={draftRef}
            className="ingredient-draft"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            placeholder={'Každou surovinu na nový řádek, např.\n250 g kuřecí maso\n1 lžíce hořčice'}
          />
          <div className="draft-actions">
            <span className="draft-hint">Diktuj mikrofonem na klávesnici.</span>
            <button type="button" className="outline-pill" disabled={!draft.trim()} onClick={addDraft}>
              + Přidat
            </button>
          </div>
        </section>

        <details className="more" open={Boolean(initial && (initial.tags.length || initial.source_url || initial.author || initial.note))}>
          <summary>Další údaje (štítky, odkaz, autor, poznámka)</summary>
          <label className="field">
            <span className="field-label">Štítky, oddělené čárkou</span>
            <input
              className="field-input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="vege, rychlé"
              autoCapitalize="none"
            />
          </label>
          <label className="field">
            <span className="field-label">Odkaz na originál</span>
            <input
              className="field-input"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              type="url"
              inputMode="url"
              autoCapitalize="none"
              placeholder="https://…"
            />
          </label>
          <label className="field">
            <span className="field-label">Autor</span>
            <input className="field-input" value={author} onChange={(e) => setAuthor(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Poznámka</span>
            <textarea
              className="field-input field-textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          </label>
        </details>

        {error && (
          <div className="error-box" role="alert">
            {error}
          </div>
        )}

        <button className="primary-button save-button" type="submit" disabled={busy}>
          {busy ? 'Ukládám…' : submitLabel}
        </button>
      </form>
    </main>
  )
}
