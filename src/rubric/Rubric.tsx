// src/rubric/Rubric.tsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Progress from '../components/Progress'
import { QUESTIONS } from './questions'
import { calcSimple, calcWeighted } from './model'
import type { Scores } from './model'

type Answers = Record<string, string>

const KEY_ANSWERS = 'el:answers'

export default function Rubric() {
  const nav = useNavigate()

  // load/save answers
  const [answers, setAnswers] = useState<Answers>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY_ANSWERS) || '{}')
    } catch {
      return {}
    }
  })

  // keep email in sessionStorage for webhook usage later
  useEffect(() => {
    const email = (answers['s0_email'] || '').trim()
    if (email) sessionStorage.setItem('el:email', email)
    else sessionStorage.removeItem('el:email')
  }, [answers['s0_email']])

  const [i, setI] = useState(0)
  const q = QUESTIONS[i]
  const total = QUESTIONS.length

  const answeredCount = useMemo(
    () => Object.values(answers).filter(v => (v ?? '').trim().length > 0).length,
    [answers]
  )
  const progress = Math.round((i / total) * 100)

  // autosave
  useEffect(() => {
    localStorage.setItem(KEY_ANSWERS, JSON.stringify(answers))
  }, [answers])

  // focus current input
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | HTMLSelectElement | null>(null)
  useEffect(() => {
    inputRef.current?.focus()
  }, [i])
  const setRef = (el: any) => (inputRef.current = el)

  function next() {
    if (i < total - 1) setI(i + 1)
    else finish()
  }
  function back() {
    if (i > 0) setI(i - 1)
  }

  function finish() {
    const scores: Scores = {}

    // ignore profile questions for scoring
    const IGNORE_STEPS = new Set(['0_profile'])

    QUESTIONS.forEach(qq => {
      const s = qq.interpret(answers[qq.id] ?? '', answers)
      if (s !== null && !IGNORE_STEPS.has(qq.step)) {
        const prev = (scores as any)[qq.step] ?? 0
        ;(scores as any)[qq.step] = Math.max(prev, Math.max(0, Math.min(4, s)))
      }
    })

    const simple = calcSimple(scores)
    const weighted = calcWeighted(scores)

    // persist
    sessionStorage.setItem('el:scores', JSON.stringify({ scores, simple, weighted }))

    // persist profile for results context
    const profile = {
      stage: answers['s0_stage'] || '',
      teamSize: answers['s0_team_size'] || '',
      revenue: answers['s0_revenue'] || '',
    }
    sessionStorage.setItem('el:profile', JSON.stringify(profile))

    nav('/results')
  }

  // keyboard shortcuts
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); next() }
      if ((e.key === 'Enter' && e.shiftKey) || e.key === 'ArrowLeft') { e.preventDefault(); back() }
      if (e.key === 'ArrowRight') { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [i, answers])

  if (!q) return null

  return (
    <div className="container">
      <div className="mt-8 space-y-6">
        {/* top bar */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">{answeredCount}/{total} answered</div>
          <div className="w-2/3"><Progress value={progress} /></div>
        </div>

        {/* question card */}
        <div className="card space-y-4">
          <div className="text-xs text-gray-500">Question {i + 1} of {total}</div>
          <h2 className="text-xl font-semibold">{q.prompt}</h2>

          {/* control */}
          <div>
            {q.type === 'select' || q.type === 'yesno' ? (
              <select
                ref={setRef as any}
                className="select"
                value={answers[q.id] || ''}
                onChange={e => setAnswers(a => ({ ...a, [q.id]: e.target.value }))}
              >
                <option value="">Select…</option>
                {q.type === 'yesno' ? (
                  <>
                    <option>Yes</option>
                    <option>No</option>
                  </>
                ) : (
                  (q.options || []).map(opt => <option key={opt}>{opt}</option>)
                )}
              </select>
            ) : (
              <input
                ref={setRef as any}
                className="input"
                value={answers[q.id] || ''}
                placeholder={q.placeholder || (q.type === 'percent' ? 'e.g., 22%' : 'Type your answer…')}
                onChange={e => setAnswers(a => ({ ...a, [q.id]: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter' && (e as any).metaKey) finish() }}
              />
            )}
          </div>

          {/* nav */}
          <div className="flex items-center gap-3 pt-2">
            <button type="button" className="px-4 py-2 rounded-lg border" onClick={back} disabled={i === 0}>
              Back (⇧Enter)
            </button>
            <button type="button" className="btn" onClick={next}>
              {i < total - 1 ? 'Next (Enter) →' : 'See Results (Enter) →'}
            </button>
          </div>

          <div className="text-xs text-gray-500">
            Tip: Press <kbd>Enter</kbd> to move forward, <kbd>Shift</kbd>+<kbd>Enter</kbd> to go back.
          </div>
        </div>
      </div>
    </div>
  )
}
