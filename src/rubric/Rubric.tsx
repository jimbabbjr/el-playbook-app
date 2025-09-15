import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Progress from '../components/Progress'
import { QUESTIONS } from './questions'
import { calcSimple, calcWeighted } from './model'
import type { Scores } from './model'

type Answers = Record<string, string>
const KEY = 'el:answers'
const EMAIL_ANSWER_ID = 's0_email'
const KEY_EMAIL = 'el:email'

export default function Rubric() {
  const nav = useNavigate()

  // answers per question id
  const [answers, setAnswers] = useState<Answers>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
  })

  // one-time: if el:email is empty, try to pull it from preloaded answers (handles pre-populated sessions)
  useEffect(() => {
    const existing = (sessionStorage.getItem(KEY_EMAIL) || localStorage.getItem(KEY_EMAIL) || '').trim()
    if (!existing) {
      try {
        const a = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, string>
        const fromKnown = (a[EMAIL_ANSWER_ID] || '').trim()
        const fromAny = fromKnown || Object.values(a || {}).find(v => /\S+@\S+\.\S+/.test((v || '').trim())) || ''
        if (fromAny) {
          const email = (fromAny as string).trim()
          localStorage.setItem(KEY_EMAIL, email)
          sessionStorage.setItem(KEY_EMAIL, email)
        }
      } catch {}
    } else {
      // Normalize both stores if either already had the value
      localStorage.setItem(KEY_EMAIL, existing)
      sessionStorage.setItem(KEY_EMAIL, existing)
    }
  }, [])

  // index of current question
  const [i, setI] = useState(0)
  const q = QUESTIONS[i]
  const total = QUESTIONS.length

  const answeredCount = useMemo(
    () => Object.values(answers).filter(v => (v ?? '').trim().length > 0).length,
    [answers]
  )
  const progress = Math.round((i / Math.max(1, total)) * 100)

  // autosave + mirror email for later webhooks
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(answers));
    const email = (answers[EMAIL_ANSWER_ID] || '').trim();
    if (email) {
      localStorage.setItem(KEY_EMAIL, email);
      sessionStorage.setItem(KEY_EMAIL, email);
    }
  }, [answers])

  // focus input on question change
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null)
  useEffect(() => { inputRef.current?.focus() }, [i])
  const setRef = (el: any) => { inputRef.current = el }

  function next() {
    if (i < total - 1) setI(i + 1)
    else finish()
  }
  function back() { if (i > 0) setI(i - 1) }

  function finish() {
    const scores: Scores = {}
    QUESTIONS.forEach(q => {
      const s = q.interpret(answers[q.id] ?? '', answers)
      if (s !== null) {
        const prev = (scores as any)[q.step] ?? 0
        ;(scores as any)[q.step] = Math.max(prev, Math.max(0, Math.min(4, s)))
      }
    })
    const simple = calcSimple(scores)
    const weighted = calcWeighted(scores)

    // ensure email is present in sessionStorage for webhooks
    const finalEmail = (answers[EMAIL_ANSWER_ID] || localStorage.getItem(KEY_EMAIL) || '').trim()
    if (finalEmail) sessionStorage.setItem(KEY_EMAIL, finalEmail)

    // persist profile for results/recs
    const profile = {
      stage: answers['s0_stage'] || '',
      teamSize: answers['s0_team_size'] || '',
      revenue: answers['s0_revenue'] || ''
    }

    sessionStorage.setItem('el:scores', JSON.stringify({ scores, simple, weighted }))
    sessionStorage.setItem('el:profile', JSON.stringify(profile))
    nav('/results')
  }

  // keyboard nav
  useEffect(() => {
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
        {/* top bar: answered + progress */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">{answeredCount}/{total} answered</div>
          <div className="w-2/3"><Progress value={progress} /></div>
        </div>

        {/* question card */}
        <div className="card space-y-4">
          <div className="text-xs text-gray-500">Question {i + 1} of {total}</div>
          <h2 className="text-xl font-semibold">{q.prompt}</h2>

          {/* input control */}
          <div>
            {(q.type === 'yesno' || q.type === 'select') ? (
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
                  q.options?.map(opt => <option key={opt}>{opt}</option>)
                )}
              </select>
            ) : (
              <input
                ref={setRef as any}
                className="input"
                value={answers[q.id] || ''}
                placeholder={q.type === 'percent' ? 'e.g., 22%' : 'Give a concrete answer (avoid “not sure”).'}
                onChange={e => {
                  const v = e.target.value;
                  setAnswers(a => ({ ...a, [q.id]: v }));
                  if (q.id === EMAIL_ANSWER_ID) {
                    const email = v.trim();
                    if (email) {
                      localStorage.setItem(KEY_EMAIL, email);
                      sessionStorage.setItem(KEY_EMAIL, email);
                    }
                  }
                }}
                onKeyDown={e => { if (e.key === 'Enter' && (e as any).metaKey) finish() }}
              />
            )}
          </div>

          {/* nav buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button type="button" className="px-4 py-2 rounded-lg border" onClick={back} disabled={i === 0}>
              Back (⇧Enter)
            </button>
            <button type="button" className="btn" onClick={next}>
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
