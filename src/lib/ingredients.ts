// Rule-based parser for ingredient lines: "250 g kuřecí maso" -> {amount, unit, name}.
// Works for typed text, dictation and (later) imported recipeIngredient strings.

export type Ingredient = {
  amount: number | null
  unit: string | null
  name: string
  raw: string // original text, always kept
  group: string | null // e.g. "Na omáčku"
  staple: boolean // basics like salt, pepper, a pinch: never go to shopping
}

// Spoken / written forms -> one canonical unit. Longer forms first is not needed:
// we match the whole word.
const UNIT_FORMS: Record<string, string[]> = {
  g: ['g', 'gr', 'gram', 'gramy', 'gramů', 'gramu'],
  kg: ['kg', 'kilo', 'kila', 'kil', 'kilogram', 'kilogramy', 'kilogramů', 'kilogramu'],
  ml: ['ml', 'mililitr', 'mililitry', 'mililitrů', 'mililitru'],
  dl: ['dl', 'decilitr', 'decilitry', 'decilitrů', 'decilitru', 'deci'],
  l: ['l', 'litr', 'litry', 'litrů', 'litru'],
  ks: ['ks', 'kus', 'kusy', 'kusů', 'kusu'],
  lžíce: ['lžíce', 'lžic', 'lžící', 'lžíci', 'pl', 'pol.l.', 'polévková lžíce'],
  lžička: ['lžička', 'lžičky', 'lžiček', 'lžičku', 'čl', 'kl', 'kávová lžička'],
  hrnek: ['hrnek', 'hrnky', 'hrnků', 'hrnku', 'šálek', 'šálky', 'šálku'],
  stroužek: ['stroužek', 'stroužky', 'stroužků', 'stroužku'],
  plátek: ['plátek', 'plátky', 'plátků', 'plátku'],
  plechovka: ['plechovka', 'plechovky', 'plechovek', 'plechovku', 'konzerva', 'konzervy', 'konzerv', 'konzervu'],
  balení: ['balení', 'bal', 'bal.', 'sáček', 'sáčky', 'sáčků', 'sáčku'],
  hrst: ['hrst', 'hrsti', 'hrstí'],
  svazek: ['svazek', 'svazky', 'svazků', 'svazku'],
  špetka: ['špetka', 'špetky', 'špetku', 'špetek'],
}

const UNIT_LOOKUP = new Map<string, string>()
for (const [unit, forms] of Object.entries(UNIT_FORMS))
  for (const f of forms) UNIT_LOOKUP.set(f, unit)
// Multi-word units, longest first.
const MULTI_WORD_UNITS = [...UNIT_LOOKUP.keys()]
  .filter((f) => f.includes(' '))
  .sort((a, b) => b.length - a.length)

const NUMBER_WORDS: Record<string, number> = {
  půl: 0.5, čtvrt: 0.25, jeden: 1, jedna: 1, jedno: 1, jednu: 1, dva: 2, dvě: 2,
  tři: 3, čtyři: 4, pět: 5, šest: 6, sedm: 7, osm: 8, devět: 9, deset: 10,
}

const UNICODE_FRACTIONS: Record<string, number> = {
  '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3,
}

// Names (any form) that are basics and never need buying.
const STAPLE_WORDS = ['sůl', 'soli', 'solí', 'pepř', 'pepře', 'pepřem', 'voda', 'vody', 'vodu', 'vodou']

function parseNumber(token: string): number | null {
  const t = token.toLowerCase()
  if (t in NUMBER_WORDS) return NUMBER_WORDS[t]
  if (t in UNICODE_FRACTIONS) return UNICODE_FRACTIONS[t]
  // "1½"
  const mixedUnicode = t.match(/^(\d+)([½¼¾⅓⅔])$/)
  if (mixedUnicode) return Number(mixedUnicode[1]) + UNICODE_FRACTIONS[mixedUnicode[2]]
  const frac = t.match(/^(\d+)\/(\d+)$/)
  if (frac && Number(frac[2]) !== 0) return Number(frac[1]) / Number(frac[2])
  // "2-3" or "2–3": take the larger, enough for shopping
  const range = t.match(/^(\d+(?:[.,]\d+)?)[-–](\d+(?:[.,]\d+)?)$/)
  if (range) return Number(range[2].replace(',', '.'))
  if (/^\d+(?:[.,]\d+)?$/.test(t)) return Number(t.replace(',', '.'))
  return null
}

function isStaple(name: string, unit: string | null): boolean {
  if (unit === 'špetka') return true
  const words = name.toLowerCase().split(/[\s,]+/)
  // only short names like "sůl", "mletý pepř", "sůl a pepř"
  return words.length <= 4 && words.some((w) => STAPLE_WORDS.includes(w))
}

/** Parse one ingredient line. Returns null for empty lines. */
export function parseIngredientLine(line: string, group: string | null = null): Ingredient | null {
  const raw = line.trim().replace(/\s+/g, ' ')
  if (!raw) return null

  // Strip list bullets: "- ", "• ", "* "
  let rest = raw.replace(/^[-•*–]\s*/, '')
  // "250g" -> "250 g"
  rest = rest.replace(/^(\d+(?:[.,]\d+)?)([a-zA-Zžščřďťňáéíóúůý]+)/, '$1 $2')

  let amount: number | null = null
  let unit: string | null = null
  const tokens = rest.split(' ')

  // amount: "1 1/2", "1½", "2-3", "půl", "dvě"...
  const first = parseNumber(tokens[0])
  if (first !== null) {
    amount = first
    tokens.shift()
    const second = tokens[0] ? tokens[0].match(/^(\d+)\/(\d+)$/) : null
    if (second && Number.isInteger(first)) {
      amount = first + Number(second[1]) / Number(second[2])
      tokens.shift()
    }
  }

  // unit: multi-word first ("polévková lžíce"), then single word
  const remaining = tokens.join(' ')
  const lower = remaining.toLowerCase()
  const multi = MULTI_WORD_UNITS.find((f) => lower === f || lower.startsWith(f + ' '))
  let nameText: string
  if (multi) {
    unit = UNIT_LOOKUP.get(multi)!
    nameText = remaining.slice(multi.length)
  } else {
    const word = (tokens[0] ?? '').toLowerCase()
    const u = UNIT_LOOKUP.get(word) ?? UNIT_LOOKUP.get(word.replace(/\.$/, ''))
    // A bare "l" or "g" counts only after a number ("l" alone could be a name).
    if (u && (amount !== null || word.length > 2)) {
      unit = u
      tokens.shift()
    }
    nameText = tokens.join(' ')
  }

  // "špetka soli" without a number still means one pinch
  if (unit === 'špetka' && amount === null) amount = 1

  const name = nameText.replace(/^\s*(of|z|ze)\s+/i, '').trim() || raw
  return { amount, unit, name, raw, group, staple: isStaple(name, unit) }
}

/**
 * Parse a block of text: one ingredient per line. Commas also split
 * (dictation often gives "250 g mouky, 2 vejce"), but not decimal commas.
 * A line ending with ":" starts a group ("Na omáčku:").
 */
export function parseIngredientText(text: string, startGroup: string | null = null): Ingredient[] {
  const out: Ingredient[] = []
  let group = startGroup
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    if (trimmed.endsWith(':')) {
      group = trimmed.slice(0, -1).trim() || null
      continue
    }
    for (const part of trimmed.split(/,\s+(?!\d+\s*(?:%|procent))/)) {
      const ing = parseIngredientLine(part, group)
      if (ing) out.push(ing)
    }
  }
  return out
}

/**
 * Scale an amount from the recipe's servings to the chosen servings and round
 * it to something you can measure: 133.3 g -> 135 g, 1.33 ks -> 1¼ ks.
 */
export function scaleAmount(amount: number | null, factor: number): number | null {
  if (amount === null) return null
  const v = amount * factor
  if (factor === 1) return amount
  if (v >= 100) return Math.round(v / 5) * 5
  if (v >= 10) return Math.round(v)
  return Math.max(0.25, Math.round(v * 4) / 4)
}

/** Text for an ingredient line: "250 g", "1½ lžíce", "" */
export function amountText(ing: Pick<Ingredient, 'amount' | 'unit'>, factor = 1): string {
  return [formatAmount(scaleAmount(ing.amount, factor)), ing.amount === null && ing.unit !== 'špetka' ? null : ing.unit]
    .filter(Boolean)
    .join(' ')
}

/** Back to editable text: {250, g, mouka} -> "250 g mouka" */
export function ingredientToText(ing: Ingredient): string {
  const amount = ing.amount === null ? '' : String(ing.amount).replace('.', ',')
  return [amount, ing.unit, ing.name].filter(Boolean).join(' ')
}

/** "1.5" -> "1,5", 0.5 -> "½" for display in Czech. */
export function formatAmount(amount: number | null): string {
  if (amount === null) return ''
  const fractions: [number, string][] = [[0.25, '¼'], [0.5, '½'], [0.75, '¾']]
  const whole = Math.floor(amount)
  const rest = amount - whole
  const f = fractions.find(([v]) => Math.abs(v - rest) < 0.01)
  if (f && whole < 10) return (whole ? String(whole) : '') + f[1]
  const rounded = Math.round(amount * 100) / 100
  return String(rounded).replace('.', ',')
}
