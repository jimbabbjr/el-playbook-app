import { Link } from 'react-router-dom'

export default function App() {
  return (
    <div className="container">
      <div className="space-y-4">
        <h1 className="h1">EntreLeadership Business Health Check</h1>
      </div>
      <div className="space-y-4">
        <p className="subtitle">
          This quick assessment helps you see how the EntreLeadership system shows up in your business today. You’ll answer plain‑English questions about your team, rhythms, and clarity. In just a few minutes, you’ll see where you’re strong, where you’re stuck, and the best place to focus next.
        </p>
        <Link to="/assess" className="btn primary">Start Assessment →</Link>
      </div>
    </div>    
  )
}
