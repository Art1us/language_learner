import { expect, it } from 'vitest'
import words from './vocabulary.json'
import { choicesFor } from './store'

const VOCAB = words.map((w) => ({ ch: w.thai, meaning: w.eng, tier: w.tier, category: w.category }))

it('choicesFor gives the word and 3 different-meaning options, from its category when it has one', () => {
  const w = VOCAB.find((v) => v.ch === 'สีเหลือง')!
  for (let i = 0; i < 20; i++) {
    const c = choicesFor(w, VOCAB)
    expect(c).toHaveLength(4)
    expect(new Set(c).size).toBe(4)
    expect(c).toContain(w)
    expect(c.every((o) => o.category === 'colour')).toBe(true)
    expect(c.filter((o) => o.meaning.includes('yellow'))).toEqual([w])
  }
})

it('every word has an example sentence that uses it', () => {
  expect(words.filter((w) => !w.ex || w.ex.length !== 2 || !w.ex[0].includes(w.thai)).map((w) => w.thai)).toEqual([])
})
