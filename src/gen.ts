import type { Vocab } from './VocabMode'

/**
 * Random sentences built from vocabulary words: a template with slots, each slot a hand-picked list of
 * [Thai word from vocabulary.json, English as it reads in the sentence]. Vocabulary has no parts of speech,
 * so the lists keep every fill grammatical; gen.test.ts checks each Thai word is in the vocabulary.
 */
export const SLOTS: Record<string, [string, string][]> = {
  eat: [['ข้าวผัด', 'fried rice'], ['ผัดไทย', 'pad thai'], ['ส้มตำ', 'papaya salad'], ['ข้าว', 'rice'], ['ไก่', 'chicken'], ['ปลา', 'fish'], ['หมู', 'pork'], ['กุ้ง', 'shrimp'], ['ก๋วยเตี๋ยว', 'noodle soup'], ['มะม่วง', 'mango'], ['ขนมปัง', 'bread']],
  drink: [['น้ำ', 'water'], ['กาแฟ', 'coffee'], ['ชา', 'tea'], ['เบียร์', 'beer'], ['น้ำผลไม้', 'fruit juice'], ['ไวน์', 'wine']],
  kin: [['แม่', 'my mother'], ['พ่อ', 'my father'], ['พี่ชาย', 'my older brother'], ['น้องสาว', 'my younger sister'], ['น้องชาย', 'my younger brother'], ['เพื่อน', 'my friend'], ['แฟน', 'my partner']],
  job: [['ครู', 'a teacher'], ['หมอ', 'a doctor'], ['พยาบาล', 'a nurse'], ['นักเรียน', 'a student'], ['ตำรวจ', 'a police officer'], ['ทหาร', 'a soldier'], ['นักร้อง', 'a singer']],
  place: [['ญี่ปุ่น', 'Japan'], ['เชียงใหม่', 'Chiang Mai'], ['กรุงเทพฯ', 'Bangkok'], ['พัทยา', 'Pattaya'], ['ลาว', 'Laos'], ['ตลาด', 'the market'], ['โรงพยาบาล', 'the hospital'], ['ทะเล', 'the sea'], ['ร้านอาหาร', 'the restaurant'], ['สนามบิน', 'the airport'], ['วัด', 'the temple']],
  vehicle: [['รถไฟ', 'train'], ['รถเมล์', 'bus'], ['เครื่องบิน', 'plane'], ['แท็กซี่', 'taxi'], ['เรือ', 'boat']],
  when: [['พรุ่งนี้', 'tomorrow'], ['วันจันทร์', 'on Monday'], ['วันอังคาร', 'on Tuesday'], ['วันพุธ', 'on Wednesday'], ['วันศุกร์', 'on Friday'], ['วันอาทิตย์', 'on Sunday']],
  body: [['หัว', 'head'], ['ฟัน', 'tooth'], ['ขา', 'leg'], ['หลัง', 'back'], ['ตา', 'eye'], ['หู', 'ear'], ['มือ', 'hand'], ['คอ', 'neck']],
  thing: [['เสื้อ', 'shirt'], ['กระเป๋า', 'bag'], ['หมวก', 'hat'], ['รถ', 'car'], ['ร่ม', 'umbrella']],
  colour: [['สีแดง', 'red'], ['สีดำ', 'black'], ['สีขาว', 'white'], ['สีเขียว', 'green'], ['สีฟ้า', 'blue'], ['สีเหลือง', 'yellow'], ['สีชมพู', 'pink']],
  adj: [['อร่อย', 'delicious'], ['แพง', 'expensive'], ['ถูก', 'cheap'], ['เผ็ด', 'spicy']],
  lang: [['ภาษาไทย', 'Thai'], ['ภาษาอังกฤษ', 'English'], ['ภาษาญี่ปุ่น', 'Japanese'], ['ภาษาลาว', 'Lao'], ['ภาษาสเปน', 'Spanish']],
  animal: [['แมว', 'cats'], ['หมา', 'dogs'], ['ช้าง', 'elephants'], ['ม้า', 'horses'], ['นก', 'birds'], ['เสือ', 'tigers'], ['วัว', 'cows']],
}

/** [Thai, English]; {slot} is filled with the same word on both sides. "I" is ผม (male) to match the male voice of the clips. */
export const TEMPLATES: [string, string][] = [
  ['ผมอยากกิน{eat}', 'I want to eat {eat}.'],
  ['ผมไม่ชอบ{eat}', "I don't like {eat}."],
  ['{kin}ชอบดื่ม{drink}', '{kin} likes to drink {drink}.'],
  ['{kin}เป็น{job}', '{kin} is {job}.'],
  ['ผมนั่ง{vehicle}ไป{place}', 'I go to {place} by {vehicle}.'],
  ['{when}{kin}จะไป{place}', '{when} {kin} will go to {place}.'],
  ['ผมปวด{body}', 'My {body} hurts.'],
  ['ผมอยากซื้อ{thing}{colour}', 'I want to buy a {colour} {thing}.'],
  ['{eat}ที่นี่{adj}มาก', 'The {eat} here is very {adj}.'],
  ['{kin}พูด{lang}ได้', '{kin} can speak {lang}.'],
  ['ผมชอบ{animal}', 'I like {animal}.'],
]

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

/** One random sentence as a flashcard. */
export function sentence(): Vocab {
  const [th, en] = pick(TEMPLATES)
  const fill: Record<string, [string, string]> = {}
  const sub = (s: string, side: 0 | 1) => s.replace(/\{(\w+)\}/g, (_, k: string) => (fill[k] ??= pick(SLOTS[k]))[side])
  const meaning = sub(en, 1)
  return { ch: sub(th, 0), meaning: meaning[0].toUpperCase() + meaning.slice(1) }
}

/** `n` different random sentences (fewer only if the draws keep repeating). */
export function sentences(n: number): Vocab[] {
  const out = new Map<string, Vocab>()
  for (let i = 0; out.size < n && i < n * 10; i++) {
    const s = sentence()
    out.set(s.ch, s)
  }
  return [...out.values()]
}
