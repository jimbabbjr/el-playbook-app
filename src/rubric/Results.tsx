// src/results/Results.tsx
import { useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getRecommendations, type Profile } from './recommend'

const KEY_ANSWERS = 'el:answers'

type ScoresPayload = {
  scores: Record<string, number>
  simple: number
  weighted: number
}

type StoredNBA = {
  step: string
  title: string
  action: string
  createdAt: string
  doneAt?: string
}

// Resolve email from multiple sources (localStorage mirror, known answer id, or any answer value that looks like an email)
function getEmail(): string {
  const direct = (localStorage.getItem('el:email') || '').trim()
  if (direct) return direct
  try {
    const a = JSON.parse(localStorage.getItem('el:answers') || '{}') as Record<string, string>
    const fromKnown = (a['s0_email'] || '').trim()
    if (fromKnown) {
      localStorage.setItem('el:email', fromKnown)
      return fromKnown
    }
    const fromAny = Object.values(a || {}).find(v => /\S+@\S+\.\S+/.test((v || '').trim())) || ''
    if (fromAny) {
      const e = (fromAny as string).trim()
      localStorage.setItem('el:email', e)
      return e
    }
  } catch {}
  return ''
}

export default function Results() {
  const data = useMemo<ScoresPayload | null>(() => {
    try { return JSON.parse(sessionStorage.getItem('el:scores') || 'null') } catch { return null }
  }, [])

  if (!data) {
    return (
      <div className="container">
        <div className="card">
          <h2 className="text-xl font-semibold mb-2">No results yet</h2>
          <p className="text-sm text-gray-500 mb-4">Take the quick assessment to uncover where your business is strong and where to focus next.</p>
          <Link to="/assess" className="btn">Start Assessment →</Link>
        </div>
      </div>
    )
  }

  const saved = JSON.parse(sessionStorage.getItem('el:scores') || '{}')
  const profile: Profile = JSON.parse(sessionStorage.getItem('el:profile') || '{"stage":"","teamSize":"","revenue":""}')
  const { scores, simple, weighted } = saved
  const steps: Array<[string, number]> = Object.entries(scores)
  const recs = useMemo(() => getRecommendations(scores, profile, 3), [scores, profile])

  const topRec = recs[0] || null
  const otherRecs = useMemo(() => recs.slice(1), [recs])

  // Next Best Action (persisted locally)
  const [nba, setNba] = useState<StoredNBA | null>(null)
  useEffect(() => {
    try {
      const existing = localStorage.getItem('el:nba')
      if (existing) setNba(JSON.parse(existing))
    } catch {}
  }, [])

  const candidateAction = useMemo(() => {
    if (!topRec) return null
    const first = (topRec as any).actions?.[0] as string | undefined
    return first ? { step: topRec.step, title: topRec.title, action: first } : null
  }, [topRec])

  async function saveNba(a: { step: string; title: string; action: string }) {
    const payload: StoredNBA = { ...a, createdAt: new Date().toISOString() }
    setNba(payload)
    localStorage.setItem('el:nba', JSON.stringify(payload))

    // Build webhook payload for Zapier via Netlify function
    try {
      const answers: Record<string, string> = JSON.parse(localStorage.getItem(KEY_ANSWERS) || '{}')
      const email = getEmail()

      if (!email || !/\S+@\S+\.\S+/.test(email)) {
        console.warn('submitNextAction: no valid email resolved. answers=', answers)
        // Non-fatal: keep local selection, but inform the user
        alert('To save your next step, add your email on the first screen and retake the assessment.')
        return
      }

      const body = {
        email,
        action: a.action,
        stepKey: a.step,
        stepTitle: a.title,
        scores,
        simple,
        weighted,
        answers,
        profile
      }

      const resp = await fetch('/.netlify/functions/submitNextAction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (!resp.ok) {
        // Non-fatal: still keep local selection
        console.warn('submitNextAction failed', resp.status)
      }
    } catch (err) {
      console.warn('submitNextAction error', err)
    }
  }
  function markDone() {
    if (!nba) return
    const updated = { ...nba, doneAt: new Date().toISOString() }
    setNba(updated)
    localStorage.setItem('el:nba', JSON.stringify(updated))
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text) } catch {}
  }


  return (
    <div className="container">
      <div className="space-y-6">
        {/* headline */}
        <div className="card">
          <h1 className="text-2xl font-bold mb-1">Your Assessment Results</h1>
          <p className="text-sm text-gray-300">Here’s the single best place to focus first.</p>
        </div>

        {recs.length > 0 && (
          <div className="card space-y-3">
            <div className="text-sm text-gray-400">Your Top Focus Right Now</div>
            <div className="text-lg font-semibold text-gray-100">{recs[0].title}</div>
            <div className="text-sm text-gray-300 leading-relaxed">
              {recs[0].why}
            </div>

            {(() => {
              // Prefer an already locked Next Best Action if it matches this top step; otherwise use the first suggested action.
              const primary = (nba && nba.step === recs[0].step)
                ? { step: nba.step, title: nba.title, action: nba.action }
                : (Array.isArray((recs[0] as any).actions) && (recs[0] as any).actions[0]
                    ? { step: recs[0].step, title: recs[0].title, action: (recs[0] as any).actions[0] as string }
                    : null)

              if (!primary) return null

              return (
                <div className="mt-2">
                  <div className="text-sm text-gray-200 mb-1">Start here:</div>
                  <div className="text-sm text-gray-300 leading-relaxed">{primary.action}</div>
                  <div className="flex gap-2 pt-2 flex-wrap">
                    {!nba && (
                      <button className="btn" onClick={() => saveNba(primary)}>Make this my next step</button>
                    )}
                    <button className="btn" onClick={() => copy(primary.action)}>Copy to clipboard</button>
                    {nba && nba.step === recs[0].step && !nba.doneAt && (
                      <button className="btn" onClick={markDone}>I’ve completed this</button>
                    )}
                    {nba && nba.step === recs[0].step && nba.doneAt && (
                      <span className="text-xs text-green-500">Completed</span>
                    )}
                  </div>
                </div>
              )
            })()}
          </div>
        )}

        <div className="card space-y-4">
          <div className="font-semibold text-gray-100">Other areas to strengthen</div>
          {otherRecs.length === 0 ? (
            <div className="text-sm text-gray-300">Great job — your foundation is strong. Revisit this assessment every quarter to stay sharp.</div>
          ) : (
            <ol className="list-decimal pl-6 space-y-4">
              {otherRecs.map(r => (
                <li key={r.step} className="pb-3 border-b border-gray-800 last:border-b-0">
                  <div className="font-medium">{r.title}</div>
                  <div className="text-sm text-gray-300 leading-relaxed"><b>Why it matters:</b> {r.why}</div>

                  {Array.isArray((r as any).actions) && (r as any).actions.length > 0 && (
                    <details className="mt-1">
                      <summary className="text-sm text-gray-200 cursor-pointer select-none hover:text-gray-100">See practical actions</summary>
                      <ul className="list-disc pl-5 mt-2 text-sm text-gray-300 space-y-1">
                        {(r as any).actions.map((a: string, i: number) => (
                          <li key={i}>
                            <div className="flex items-start gap-2">
                              <span className="flex-1">{a}</span>
                              <button
                                type="button"
                                className="btn"
                                onClick={() => saveNba({ step: r.step, title: r.title, action: a })}
                              >
                                Set as my next step
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* step breakdown */}
        <div className="card">
          <details>
            <summary className="cursor-pointer select-none text-gray-200 hover:text-gray-100 font-medium mb-2">See step-by-step breakdown</summary>
            <div className="space-y-2 mt-2">
              {steps.map(([k, v]) => (
                <div key={k}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="font-medium">{labelFor(k)}</div>
                    {/* remove explicit numeric label to reduce cognitive load */}
                  </div>
                  <div className="h-2 bg-gray-700 rounded">
                    <div className="h-2 rounded" style={{ width: `${(v/4)*100}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="text-xs text-gray-400 mt-3">Bars show relative strength for each step. Start at the top focus and work down.</div>
            <div className="mt-5">
              <Link to="/assess" className="btn">← Retake the assessment</Link>
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}

// map internal keys to friendly labels
function labelFor(k: string): string {
  const map: Record<string,string> = {
    '0_profile': 'Profile',
    '1_time': 'Protecting Time ON the Business',
    '2_mission': 'Mission & Vision',
    '3_strategy': 'Strategy (Customer • Promise • Delivery • Difference)',
    '4_desired': '12-Month Objectives',
    '5_values': 'Core Values',
    '6_kra': 'Clear Roles (KRAs)',
    '7_leadership': 'Weekly Leadership Meeting',
    '8_1on1': "Weekly 1:1s & Team Feedback",
    '9_finance': 'Monthly Finance Rhythm',
    '10_quarterly': 'Quarterly Reviews',
  }
  return map[k] ?? k
}
