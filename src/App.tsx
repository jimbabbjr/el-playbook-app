import { Link } from 'react-router-dom'

export default function App() {
  return (
    <div className="container">
      <div className="space-y-4">
        <h1 className="h1">EntreLeadership Playbook — Implementation Check</h1>
        </div>
        <div className="space-y-4">
  <p className="subtitle">Answer quick, plain-English questions to see your score and top gaps.</p>
  <Link to="/assess" className="btn primary">Start Assessment →</Link>
</div>
    </div>    
  )
}
