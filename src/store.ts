import { lang } from './lang'

type Item = { ch: string }

export type Mode = 'class' | 'names' | 'speak' | 'tones' | 'vowels' | 'split' | 'vocab' | 'vocabrev' | 'sent' | 'sentrev' | 'drill' | 'learn' | 'failed' | 'gen' | 'genlisten'
/** Round-based modes shown as cards on the home screen; 'drill' has its own button. */
export const MODES: Mode[] = lang === 'km' ? ['split'] : ['class', 'names', 'speak', 'tones', 'vowels', 'split', 'learn', 'vocab', 'vocabrev', 'failed', 'sent', 'sentrev', 'gen', 'genlisten']
export const BOXES = 5

type Progress = Record<Mode, Record<string, number>> // letter -> box (1..5)
const KEY = lang === 'km' ? 'khmer-progress' : 'thai-consonants-progress'

const load = (): Progress => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '')
    if (p && typeof p === 'object') return { ...empty(), ...p }
  } catch { /* fresh */ }
  return empty()
}
const empty = (): Progress => ({ class: {}, names: {}, speak: {}, tones: {}, vowels: {}, split: {}, vocab: {}, vocabrev: {}, sent: {}, sentrev: {}, drill: {}, learn: {}, failed: {}, gen: {}, genlisten: {} })

let progress = load()

/** Answer counts per item, kept apart from the boxes: a miss resets the box but adds up here. */
type Stats = Partial<Record<Mode, Record<string, [seen: number, missed: number]>>>
const SKEY = KEY + '-stats'
const loadStats = (): Stats => {
  try {
    const s = JSON.parse(localStorage.getItem(SKEY) ?? '')
    if (s && typeof s === 'object') return s
  } catch { /* fresh */ }
  return {}
}
let stats = loadStats()

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress))
    localStorage.setItem(SKEY, JSON.stringify(stats))
  } catch { /* no storage (private mode, tests) */ }
}

export const getBox = (mode: Mode, ch: string) => progress[mode][ch] ?? 1

export function record(mode: Mode, ch: string, ok: boolean) {
  progress[mode][ch] = ok ? Math.min(BOXES, getBox(mode, ch) + 1) : 1
  const s = ((stats[mode] ??= {})[ch] ??= [0, 0])
  s[0]++
  if (!ok) s[1]++
  save()
}

/** [times answered, times missed] */
export const stat = (mode: Mode, ch: string) => stats[mode]?.[ch] ?? [0, 0]

/** A word's answers summed over the vocabulary exercises, so each word has one miss rate: [times answered, times missed]. */
const WORD_MODES: Mode[] = ['learn', 'vocab', 'vocabrev', 'failed']
export const wordStat = (ch: string) =>
  WORD_MODES.reduce<[number, number]>(([n, x], m) => [n + stat(m, ch)[0], x + stat(m, ch)[1]], [0, 0])

/** Items missed at least once, highest miss rate first; on a tie the one missed more often. */
const byMissRate = <T extends Item>(pool: T[], st: (ch: string) => [number, number]) =>
  pool
    .map((l) => [l, ...st(l.ch)] as const)
    .filter(([, , x]) => x > 0)
    .sort(([, an, ax], [, bn, bx]) => bx / bn - ax / an || bx - ax)
    .map(([l]) => l)

/** Words missed in any vocabulary exercise, worst first. */
export const failedWords = <T extends Item>(pool: T[]) => byMissRate(pool, wordStat)

/** One exercise's worst items, by its own answers; an item drops out once it is known again (box 4). */
export const worst = <T extends Item>(mode: Mode, pool: T[], n = 50) =>
  byMissRate(pool.filter((l) => getBox(mode, l.ch) < 4), (ch) => stat(mode, ch)).slice(0, n)

/** Cards reported for a bad translation, by Thai text. Feedback, not progress: a reset leaves them. */
const RKEY = KEY + '-reported'
let reported: string[] = (() => {
  try {
    const r = JSON.parse(localStorage.getItem(RKEY) ?? '')
    if (Array.isArray(r)) return r
  } catch { /* fresh */ }
  return []
})()
export const isReported = (ch: string) => reported.includes(ch)
export function toggleReport(ch: string) {
  reported = isReported(ch) ? reported.filter((x) => x !== ch) : [...reported, ch]
  try { localStorage.setItem(RKEY, JSON.stringify(reported)) } catch { /* no storage */ }
}

/** Forget one exercise's boxes, answer counts and in-memory spacing history. */
export function resetMode(mode: Mode) {
  progress[mode] = {}
  delete stats[mode]
  delete lastSeen[mode]
  save()
}

export function reset() {
  progress = empty()
  lastSeen = {}
  stats = {}
  try { localStorage.removeItem(KEY); localStorage.removeItem(SKEY) } catch { /* no storage */ }
}

/** Weighted draw without replacement: box 1 is 16x more likely than box 5. */
export function drawRound<T extends Item>(mode: Mode, pool: T[]): T[] {
  const rest = pool.map((l) => ({ l, w: 2 ** (BOXES - getBox(mode, l.ch)) }))
  const out: T[] = []
  while (rest.length) {
    const total = rest.reduce((s, r) => s + r.w, 0)
    let r = Math.random() * total
    const i = rest.findIndex((x) => (r -= x.w) < 0)
    out.push(rest.splice(i === -1 ? rest.length - 1 : i, 1)[0].l)
  }
  return out
}

/** Items already introduced in a progressive mode ('drill' = letters, 'learn' = vocabulary). */
export const inPlay = <T extends Item>(pool: T[], mode: Mode = 'drill') => pool.filter((l) => l.ch in progress[mode])

/** Progressive modes: turn each item was last shown, in memory only (a reload starts everyone at turn 0). */
let lastSeen: Partial<Record<Mode, Record<string, number>>> = {}
let turn = 0
/** Cards to wait before an item is due again: 2, 6, 18, 54, 162 by box. */
export const gap = (box: number) => 2 * 3 ** (box - 1)

/**
 * Progressive drill: items enter one at a time, in pool order (`start` to begin, the next one
 * once fewer than `maxWeak` items in play are below box 3); otherwise the most overdue item in
 * play comes up, so known ones wait longer each time; no immediate repeats.
 */
export function drillNext<T extends Item>(pool: T[], prev?: T, { mode = 'drill' as Mode, start = 3, maxWeak = 1 } = {}): T {
  const seen = (lastSeen[mode] ??= {})
  turn++
  const active = inPlay(pool, mode)
  const fresh = pool.find((l) => !(l.ch in progress[mode]))
  let next: T
  if (fresh && (active.length < start || active.filter((l) => getBox(mode, l.ch) < 3).length < maxWeak)) {
    progress[mode][fresh.ch] = 1
    save()
    next = fresh
  } else {
    const candidates = active.length > 1 ? active.filter((l) => l !== prev) : active
    const overdue = (l: T) => turn - (seen[l.ch] ?? 0) - gap(getBox(mode, l.ch)) + Math.random() // random breaks ties
    next = candidates.reduce((a, b) => (overdue(b) > overdue(a) ? b : a))
  }
  seen[next.ch] = turn
  return next
}

export const shuffle = <T,>(xs: T[]) => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const senses = (eng: string) => eng.toLowerCase().replace(/\([^)]*\)/g, '').split(/[;,/]/).map((s) => s.replace(/^\s*(to|a|an|the)\s+/, '').trim()).filter(Boolean)
/**
 * The word and 3 wrong answers, shuffled. Wrong answers come from the same deck and, where possible, the same
 * category (General words: the same tier), so they are plausible; none shares an English sense with the word.
 */
export function choicesFor<T extends Item & { meaning: string; category?: string; tier?: number }>(w: T, deck: T[]): T[] {
  const mine = senses(w.meaning)
  const ok = deck.filter((d) => d !== w && !senses(d.meaning).some((s) => mine.includes(s)))
  const near = ok.filter((d) => d.category === w.category && (!!w.category || d.tier === w.tier))
  return shuffle([w, ...[...new Set([...shuffle(near), ...shuffle(ok)])].slice(0, 3)])
}
