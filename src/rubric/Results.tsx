// src/results/Results.tsx
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { getRecommendations, type Profile } from './recommend'


type ScoresPayload = {
  scores: Record<string, number>
  simple: number
  weighted: number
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
          <p className="text-sm text-gray-500 mb-4">Take the assessment to see your score and recommendations.</p>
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


  return (
    <div className="container">
      <div className="space-y-6">
        {/* headline */}
        <div className="card">
          <h1 className="text-2xl font-bold mb-1">Your Results</h1>
          <div className="text-sm text-gray-300">Simple: {simple} — Weighted: {weighted}</div>
        </div>

        {/* profile context */}
        {(profile.stage || profile.teamSize || profile.revenue) && (
          <div className="card">
            <div className="text-sm text-gray-400 mb-2">Context</div>
            <div className="text-sm text-gray-200 grid grid-cols-1 md:grid-cols-3 gap-2 leading-relaxed">
              {profile.stage && <div><b>Stage:</b> {profile.stage}</div>}
              {profile.teamSize && <div><b>Team size:</b> {profile.teamSize}</div>}
              {profile.revenue && <div><b>Revenue:</b> {profile.revenue}</div>}
            </div>
          </div>
        )}

        <div className="card space-y-4">
  <div className="font-semibold text-gray-100">Top Recommendations</div>
  {recs.length === 0 ? (
    <div className="text-sm text-gray-300">Nice work — your fundamentals look strong. Review quarterly and keep building.</div>
  ) : (
    <ol className="list-decimal pl-6 space-y-4">
      {recs.map(r => (
        <li key={r.step} className="pb-3 border-b border-gray-800 last:border-b-0">
          <div className="font-medium">{r.title}</div>
          <div className="text-sm text-gray-300 leading-relaxed">{r.why}</div>

          {Array.isArray((r as any).actions) && (r as any).actions.length > 0 && (
            <details className="mt-1">
              <summary className="text-sm text-gray-200 cursor-pointer select-none hover:text-gray-100">Suggested actions</summary>
              <ul className="list-disc pl-5 mt-2 text-sm text-gray-300 space-y-1">
                {(r as any).actions.map((a: string, i: number) => (
                  <li key={i}>{a}</li>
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
          <h2 className="text-lg font-semibold mb-3 text-gray-100">Step Breakdown</h2>
          <div className="space-y-2">
            {steps.map(([k, v]) => (
              <div key={k}>
                <div className="flex items-center justify-between text-sm">
                  <div className="font-medium">{labelFor(k)}</div>
                  <div className="text-gray-300">{v}/4</div>
                </div>
                <div className="h-2 bg-gray-700 rounded">
                  <div className="h-2 rounded" style={{ width: `${(v/4)*100}%`, background: 'var(--accent)' }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <Link to="/assess" className="btn">← Back to assessment</Link>
          </div>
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
