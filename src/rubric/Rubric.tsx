import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Progress from '../components/Progress'
import { QUESTIONS } from './questions'
import { calcSimple, calcWeighted } from './model'
import type { Scores } from './model'

type Answers = Record<string,string>
const KEY = 'el:answers'

export default function Rubric(){
  const nav = useNavigate()
  const [answers,setAnswers] = useState<Answers>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
  })
  const [i,setI] = useState(0)
  const q = QUESTIONS[i]
  const total = QUESTIONS.length
  const answeredCount = useMemo(()=>Object.values(answers).filter(Boolean).length,[answers])
  const progress = Math.round((i / total) * 100)

  // autosave
  useEffect(()=>{ localStorage.setItem(KEY, JSON.stringify(answers)) }, [answers])

  // focus the input when question changes
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null)
  useEffect(()=>{ inputRef.current?.focus() }, [i])
  const setRef = (el: any) => { inputRef.current = el }

  function next() {
    if (i < total - 1) setI(i+1)
    else finish()
  }
  function back() { if (i > 0) setI(i-1) }

  function finish() {
    const scores: Scores = {}
    QUESTIONS.forEach(q=>{
      const s = q.interpret(answers[q.id] ?? '', answers)
      if (s!==null) {
        const prev = (scores as any)[q.step] ?? 0
        ;(scores as any)[q.step] = Math.max(prev, Math.max(0, Math.min(4, s)))
      }
    })
    const simple = calcSimple(scores)
    const weighted = calcWeighted(scores)
    sessionStorage.setItem('el:scores', JSON.stringify({scores,simple,weighted}))
    nav('/results')
  }

  // keyboard nav
  useEffect(()=>{
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); next() }
      if ((e.key === 'Enter' && e.shiftKey) || e.key === 'ArrowLeft') { e.preventDefault(); back() }
      if (e.key === 'ArrowRight') { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [i, answers])

  return (
    <div className="container">
      <div className="mt-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">{answeredCount}/{total} answered</div>
          <div className="w-2/3"><Progress value={progress} /></div>
        </div>

        <div className="card space-y-4">
          <div className="text-xs text-gray-500">Question {i+1} of {total}</div>
          <h2 className="h2">{q.prompt}</h2>
          <div>
            {/* bind the ref for auto-focus */}
            {q.type==='yesno' || q.type==='select' ? (
              <select
                ref={setRef as any}
                className="select"
                value={answers[q.id] || ''}
                onChange={e=>setAnswers(a=>({...a,[q.id]: e.target.value}))}
              >
                <option value="">Select…</option>
                {q.type==='yesno' ? (<>
                  <option>Yes</option><option>No</option>
                </>) : q.options?.map(o=><option key={o}>{o}</option>)}
              </select>
            ) : (
              <input
                ref={setRef as any}
                className="input"
                value={answers[q.id] || ''}
                placeholder={q.type==='percent' ? 'e.g., 22%' : ''}
                onChange={e=>setAnswers(a=>({...a,[q.id]: e.target.value}))}
                onKeyDown={(e)=>{ if(e.key==='Enter' && e.metaKey) finish() }}
              />
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
  <button type="button" className="btn ghost" onClick={back} disabled={i===0}>
    Back (⇧Enter)
  </button>
  <button type="button" className="btn primary" onClick={next}>
    {i < total - 1 ? 'Next (Enter) →' : 'See Results (Enter) →'}
  </button>
</div>
        </div>

        <div className="text-xs text-gray-500">
          Tip: Press <kbd>Enter</kbd> to move forward, <kbd>Shift</kbd>+<kbd>Enter</kbd> to go back.
        </div>
      </div>
    </div>
  )
}
