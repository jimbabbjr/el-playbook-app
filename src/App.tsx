import { Link } from 'react-router-dom'

export default function App() {
  return (
    <div style={{ maxWidth: 720, margin: '40px auto', padding: 16 }}>
      <h1>EntreLeadership Playbook — Implementation Check</h1>
      <p>Answer ~25 questions to see your implementation score and top gaps.</p>
      <Link to="/assess">Start Assessment →</Link>
    </div>
  )
}
