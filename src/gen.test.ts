import { expect, it } from 'vitest'
import words from './vocabulary.json'
import { SLOTS, TEMPLATES, sentence, sentences } from './gen'

it('every slot word is in the vocabulary', () => {
  const vocab = new Set(words.map((w) => w.thai))
  expect(Object.values(SLOTS).flat().map(([th]) => th).filter((th) => !vocab.has(th))).toEqual([])
})

it('every template slot exists and appears on both sides', () => {
  for (const [th, en] of TEMPLATES) {
    expect(th).not.toContain('ฉัน') // the clips use a male voice: ผม
    const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
    expect(slots(th)).toEqual(slots(en))
    for (const k of slots(th)) expect(SLOTS[k]).toBeDefined()
  }
})

it('fills every slot and capitalizes the English', () => {
  for (let i = 0; i < 200; i++) {
    const s = sentence()
    expect(s.ch + s.meaning).not.toMatch(/[{}]/)
    expect(s.meaning[0]).toBe(s.meaning[0].toUpperCase())
  }
  const xs = sentences(30)
  expect(new Set(xs.map((s) => s.ch)).size).toBe(30)
})
