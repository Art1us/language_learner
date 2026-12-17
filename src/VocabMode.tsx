import { useEffect, useRef, useState } from 'react'
import words from './vocabulary.json'
import phrases from './phrases.json'
import generated from './gen-sentences.json'
import { playClip, preloadClip } from './speech'
import { useKeys } from './ui'
import { choicesFor, isReported, toggleReport } from './store'

/** `ex`: an example sentence using the word, [Thai, English]. */
export type Vocab = { ch: string; meaning: string; tier?: number; complexity?: number; category?: string; ex?: string[] }
const toCards = (xs: { thai: string; eng: string; tier?: number; complexity?: number; category?: string; ex?: string[] }[]): Vocab[] =>
  xs.map((w) => ({ ch: w.thai, meaning: w.eng, tier: w.tier, complexity: w.complexity, category: w.category, ex: w.ex }))
export const VOCAB = toCards(words)
export const PHRASES = toCards(phrases)
/** Random sentences, made in advance by `npm run sentences` (templates in gen.ts) so each has an audio clip. */
export const GENERATED = toCards(generated)

const Buttons = ({ onDone }: { onDone: (ok: boolean) => void }) => (
  <div className="row">
    <button className="btn primary" onClick={() => onDone(true)}>Remember <kbd>1</kbd></button>
    <button className="btn" onClick={() => onDone(false)}>Don't remember <kbd>2</kbd></button>
  </div>
)

/**
 * Flashcard. Thai → English: reveal the meaning, then Remember / Don't remember.
 * English → Thai: answer Remember / Don't remember first, then the Thai is shown; Enter goes on.
 * `listen`: Thai → English by ear: the clip plays and the Thai stays hidden until revealed.
 * `choice`: "Don't know" before the answer is shown falls back to picking from 4 options, wrong ones from `deck`; counts as a miss either way.
 */
export function VocabMode({ word: w, deck, reverse, listen, choice, onDone }: { word: Vocab; deck: Vocab[]; reverse: boolean; listen?: boolean; choice?: boolean; onDone: (ok: boolean) => void }) {
  const [shown, setShown] = useState(false)
  const [answer, setAnswer] = useState<boolean>()
  const [opting, setOpting] = useState(false) // fell back to multiple choice
  const [picked, setPicked] = useState<Vocab>()
  const [opts] = useState(() => (choice ? choicesFor(w, deck) : []))
  const play = () => playClip(w.ch, w.ch)
  const thaiShown = listen ? shown || !!picked : !reverse || answer !== undefined || !!picked
  const canPlay = listen || thaiShown
  const bothShown = opting ? !!picked : reverse ? thaiShown : shown // the translation can be judged only once both sides are up
  const [flagged, setFlagged] = useState(() => isReported(w.ch))
  const dlg = useRef<HTMLDialogElement>(null)
  const report = () => { toggleReport(w.ch); setFlagged(!flagged); dlg.current?.close() }
  useEffect(() => { if (listen) playClip(w.ch, w.ch); else preloadClip(w.ch) }, [w.ch, listen])
  const dontKnow = () => (choice ? setOpting(true) : setAnswer(false))

  useKeys((k, e) => {
    if (dlg.current?.open) return // the dialog handles its own keys
    if (k === 'Space') { e.preventDefault(); if (canPlay) play() }
    else if (k === 'R') { if (bothShown) dlg.current?.showModal() }
    else if (opting) {
      if (picked) { if (k === 'Enter') onDone(false) }
      else if (opts[Number(k) - 1]) setPicked(opts[Number(k) - 1])
    }
    else if (reverse) {
      if (answer === undefined) { if (k === '1') setAnswer(true); else if (k === '2') dontKnow() }
      else if (k === 'Enter') onDone(answer)
      else if (k === '2' && answer) onDone(false)
    }
    else if (!shown) { if (k === 'Enter') setShown(true); else if (k === '2' && choice) setOpting(true) }
    else if (k === '1') onDone(true)
    else if (k === '2') onDone(false)
  })

  return (
    <div className="card">
      {bothShown && (
        <button className="btn subtle flag" aria-label={flagged ? 'Reported as a bad translation' : 'Report a bad translation'} aria-pressed={flagged} onClick={() => dlg.current?.showModal()}>
          {/* drawn, not the ⚑ character: that one depends on the device having a font for it */}
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M5 2h2v2h12l-3 5 3 5H7v8H5z" /></svg>
        </button>
      )}
      <dialog ref={dlg} className="modal">
        <p>{flagged ? 'Reported as a bad translation' : 'Report a bad translation?'}</p>
        <p><span className="thai">{w.ch}</span> <span className="muted">{w.meaning}</span></p>
        <div className="row">
          <button className="btn primary" onClick={report}>{flagged ? 'Remove report' : 'Report'}</button>
          <button className="btn" onClick={() => dlg.current?.close()}>Cancel</button>
        </div>
      </dialog>
      <div className="prompt-name">
        {reverse && <div className="info-name">{w.meaning}</div>}
        {thaiShown && <div className={`thai tone-word ${w.ch.length > 12 ? 'long' : ''}`}>{w.ch}</div>}
        {!reverse && shown && <div className="info-name">{w.meaning}</div>}
        {listen && !thaiShown && <div className="info-name muted">Listen</div>}
        {canPlay && <button className="btn icon" aria-label="Play word" onClick={play}>🔊 <kbd>␣</kbd></button>}
      </div>
      {bothShown && w.ex && (
        <p className="example">
          <span className="thai">{w.ex[0].split(w.ch).flatMap((part, i) => (i ? [<mark key={i}>{w.ch}</mark>, part] : [part]))}</span>
          <span className="muted">{w.ex[1]}</span>
        </p>
      )}
      {opting ? (
        <>
          <div className="options">
            {opts.map((o, i) => (
              <button key={o.ch} className={`btn option ${picked ? (o === w ? 'right' : o === picked ? 'wrong' : 'dim') : ''}`} disabled={!!picked} onClick={() => setPicked(o)}>
                <kbd>{i + 1}</kbd>
                {reverse ? <span className="thai">{o.ch}</span> : o.meaning}
              </button>
            ))}
          </div>
          {picked && <button className="btn primary wide" onClick={() => onDone(false)}>Next <kbd>↵</kbd></button>}
        </>
      ) : reverse ? (
        answer === undefined ? <Buttons onDone={(ok) => (ok ? setAnswer(true) : dontKnow())} /> : (
          <div className="row">
            {answer && <button className="btn" onClick={() => onDone(false)}>Mistake <kbd>2</kbd></button>}
            <button className="btn primary" onClick={() => onDone(answer)}>Next <kbd>↵</kbd></button>
          </div>
        )
      ) : shown ? <Buttons onDone={onDone} /> : choice ? (
        <div className="row">
          <button className="btn primary" onClick={() => setShown(true)}>Show meaning <kbd>↵</kbd></button>
          <button className="btn" onClick={() => setOpting(true)}>Don't know <kbd>2</kbd></button>
        </div>
      ) : (
        <button className="btn primary wide" onClick={() => setShown(true)}>Show meaning <kbd>↵</kbd></button>
      )}
    </div>
  )
}
