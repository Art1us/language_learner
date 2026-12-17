// Writes src/gen-sentences.json: 300 different sentences from the templates in src/gen.ts, for the Random sentences modes.
// Re-run after changing the templates or slot lists, then `npm run audio` for the new clips (old clips stay, unused).
import { writeFileSync } from 'node:fs'
import { sentences } from '../src/gen.ts'

const xs = sentences(300).map((s) => ({ thai: s.ch, eng: s.meaning }))
writeFileSync('src/gen-sentences.json', JSON.stringify(xs, null, 2) + '\n')
console.log(xs.length + ' sentences')
