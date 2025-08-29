import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { QUESTIONS } from './questions'
import { calcSimple, calcWeighted } from './model'
import type { Q } from './questions'
import type { Scores } from './model'


type Answers = Record<string,string>

function Input({q, value, onChange}:{q:Q, value:string, onChange:(v:string)=>void}) {
  if (q.type==='yesno') {
    return (
      <select value={value} onChange={e=>onChange(e.target.value)}>
        <option value="">Select…</option>
        <option>Yes</option><option>No</option>
      </select>
    )
  }
  if (q.type==='select') {
    return (
      <select value={value} onChange={e=>onChange(e.target.value)}>
        <option value="">Select…</option>
        {q.options?.map(o=><option key={o}>{o}</option>)}
      </select>
    )
  }
  if (q.type==='percent') {
    return <input value={value} placeholder="e.g., 22%" onChange={e=>onChange(e.target.value)} />
  }
  return <input value={value} onChange={e=>onChange(e.target.value)} />
}

export default function Rubric(){
  const [answers,setAnswers] = useState<Answers>({})
  const nav = useNavigate()

  function score(): {scores: Scores, simple:number, weighted:number} {
    const scores: Scores = {}
    QUESTIONS.forEach(q=>{
      const raw = answers[q.id] ?? ''
      const s = q.interpret(raw)
      if (s!==null) {
        const k = q.step
        scores[k] = Math.max(0, Math.min(4, Math.max(scores[k] ?? 0, s))) // take the max anchor from that step's questions
      }
    })
    const simple = calcSimple(scores)
    const weighted = calcWeighted(scores)
    // stash in session for Results page
    sessionStorage.setItem('el:scores', JSON.stringify({scores,simple,weighted}))
    return {scores, simple, weighted}
  }

  function handleSubmit(e:React.FormEvent){
    e.preventDefault()
    score()
    nav('/results')
  }

  return (
    <div style={{maxWidth: 900, margin:'40px auto', padding:16}}>
      <h2>Assessment</h2>
      <form onSubmit={handleSubmit}>
        {QUESTIONS.map(q=>(
          <div key={q.id} style={{margin:'16px 0', padding:'12px 0', borderBottom:'1px solid #eee'}}>
            <label style={{display:'block', fontWeight:600, marginBottom:8}}>{q.prompt}</label>
            <Input q={q} value={answers[q.id] || ''} onChange={(v)=>setAnswers(a=>({...a, [q.id]: v}))}/>
          </div>
        ))}
        <button type="submit">Calculate Score →</button>
      </form>
    </div>
  )
}
