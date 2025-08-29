import { Link } from 'react-router-dom'
import { tierLabel } from './model'

export default function Results(){
  const data = JSON.parse(sessionStorage.getItem('el:scores') || '{"scores":{}}')
  const simple = data.simple ?? 0
  const weighted = data.weighted ?? 0
  const scores = (data.scores || {}) as Record<string, number>

  const topGaps = Object.entries(scores)
    .sort((a,b)=> (a[1]??0)-(b[1]??0))
    .slice(0,2)

  return (
    <div style={{maxWidth: 900, margin:'40px auto', padding:16}}>
      <h2>Your Results</h2>
      <p><b>Simple:</b> {simple} — <b>Weighted:</b> {weighted} — <b>Tier:</b> {tierLabel(weighted)}</p>

      <h3>Per-Step Scores</h3>
      <ul>
        {Object.entries(scores).map(([k,v])=> <li key={k}>{k}: {v}/4</li>)}
      </ul>

      <h3>Top Gaps</h3>
      <ul>
        {topGaps.map(([k,v])=> <li key={k}>{k} → {v}/4</li>)}
      </ul>

      <p><Link to="/assess">← Back to assessment</Link></p>
    </div>
  )
}
