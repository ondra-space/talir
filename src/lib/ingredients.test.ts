import { describe, expect, it } from 'vitest'
import {
  amountText,
  formatAmount,
  ingredientToText,
  parseIngredientLine,
  parseIngredientText,
  scaleAmount,
} from './ingredients'

const p = (s: string) => {
  const r = parseIngredientLine(s)!
  return { amount: r.amount, unit: r.unit, name: r.name, staple: r.staple }
}

describe('parseIngredientLine', () => {
  it('reads amount, unit and name', () => {
    expect(p('250 g kuřecí maso')).toEqual({ amount: 250, unit: 'g', name: 'kuřecí maso', staple: false })
    expect(p('1 lžíce plnotučná hořčice')).toEqual({ amount: 1, unit: 'lžíce', name: 'plnotučná hořčice', staple: false })
  })

  it('handles no space, decimals and fractions', () => {
    expect(p('250g mouky')).toMatchObject({ amount: 250, unit: 'g', name: 'mouky' })
    expect(p('1,5 l mléka')).toMatchObject({ amount: 1.5, unit: 'l', name: 'mléka' })
    expect(p('1/2 cibule')).toMatchObject({ amount: 0.5, unit: null, name: 'cibule' })
    expect(p('1 1/2 hrnku rýže')).toMatchObject({ amount: 1.5, unit: 'hrnek', name: 'rýže' })
    expect(p('½ citronu')).toMatchObject({ amount: 0.5, name: 'citronu' })
    expect(p('2-3 stroužky česneku')).toMatchObject({ amount: 3, unit: 'stroužek', name: 'česneku' })
  })

  it('understands dictated words', () => {
    expect(p('dvě vejce')).toMatchObject({ amount: 2, unit: null, name: 'vejce' })
    expect(p('půl kila brambor')).toMatchObject({ amount: 0.5, unit: 'kg', name: 'brambor' })
    expect(p('200 gramů rýže')).toMatchObject({ amount: 200, unit: 'g', name: 'rýže' })
    expect(p('3 lžičky cukru')).toMatchObject({ amount: 3, unit: 'lžička', name: 'cukru' })
  })

  it('keeps only the name when there is no number', () => {
    expect(p('avokádový olej')).toEqual({ amount: null, unit: null, name: 'avokádový olej', staple: false })
    expect(p('limetka')).toMatchObject({ amount: null, unit: null, name: 'limetka' })
  })

  it('marks basics and pinches as staple', () => {
    expect(p('špetka pepře')).toMatchObject({ amount: 1, unit: 'špetka', name: 'pepře', staple: true })
    expect(p('sůl')).toMatchObject({ staple: true })
    expect(p('sůl a pepř')).toMatchObject({ staple: true })
    expect(p('1 l vody')).toMatchObject({ staple: true })
    expect(p('500 g sušených rajčat')).toMatchObject({ staple: false })
  })

  it('keeps the original text and strips bullets', () => {
    const r = parseIngredientLine('- 2 ks mrkev')!
    expect(r.raw).toBe('- 2 ks mrkev')
    expect(r).toMatchObject({ amount: 2, unit: 'ks', name: 'mrkev' })
  })

  it('returns null for empty lines', () => {
    expect(parseIngredientLine('   ')).toBeNull()
  })
})

describe('parseIngredientText', () => {
  it('splits lines and commas, keeps decimal commas, tracks groups', () => {
    const r = parseIngredientText('Těsto:\n250 g mouky, 2 vejce\n1,5 dl mléka\n\nNáplň:\nšpetka soli')
    expect(r.map((i) => [i.amount, i.unit, i.name, i.group])).toEqual([
      [250, 'g', 'mouky', 'Těsto'],
      [2, null, 'vejce', 'Těsto'],
      [1.5, 'dl', 'mléka', 'Těsto'],
      [1, 'špetka', 'soli', 'Náplň'],
    ])
  })
})

describe('scaleAmount', () => {
  it('keeps amounts when servings do not change', () => {
    expect(scaleAmount(133, 1)).toBe(133)
    expect(scaleAmount(null, 2)).toBeNull()
  })
  it('rounds to measurable amounts', () => {
    expect(scaleAmount(200, 4 / 6)).toBe(135) // 133.3 g
    expect(scaleAmount(250, 2)).toBe(500)
    expect(scaleAmount(30, 1.5)).toBe(45)
    expect(scaleAmount(2, 2 / 3)).toBe(1.25) // 1.33 eggs
    expect(scaleAmount(1, 0.25)).toBe(0.25)
    expect(scaleAmount(1, 0.1)).toBe(0.25) // never shows 0
  })
})

describe('amountText and ingredientToText', () => {
  it('formats a line and turns it back into editable text', () => {
    const ing = parseIngredientLine('1,5 dl smetany')!
    expect(amountText(ing)).toBe('1½ dl')
    expect(amountText(ing, 2)).toBe('3 dl')
    expect(ingredientToText(ing)).toBe('1,5 dl smetany')
    expect(parseIngredientLine(ingredientToText(ing))).toMatchObject({ amount: 1.5, unit: 'dl', name: 'smetany' })
    expect(amountText(parseIngredientLine('limetka')!)).toBe('')
  })
})

describe('formatAmount', () => {
  it('formats for Czech display', () => {
    expect(formatAmount(null)).toBe('')
    expect(formatAmount(250)).toBe('250')
    expect(formatAmount(1.5)).toBe('1½')
    expect(formatAmount(0.5)).toBe('½')
    expect(formatAmount(0.3333)).toBe('0,33')
    expect(formatAmount(2.4)).toBe('2,4')
  })
})
