import { Link } from 'react-router-dom'

export default function App() {
  return (
    <div className="container">
      <div className="space-y-4">
        <h1 className="h1">EntreLeadership Business Health Check</h1>
        </div>
        <div className="space-y-4">
  <p className="subtitle">
    EntreLeadership has a proven system and philosophy for leading and growing a business. 
    This assessment shows how well those principles are showing up in your business today. 
    You’ll answer plain-English questions about your team, rhythms, and clarity. 
    At the end, you’ll see where you’re strong, where you’re stuck, and the best places to focus next.
  </p>
  <label className="block text-sm font-medium text-gray-700">Your Email</label>
  <input 
    type="email" 
    className="input w-full" 
    placeholder="Enter your email…" 
  />
  <Link to="/assess" className="btn primary">Start Assessment →</Link>
</div>
    </div>    
  )
}
