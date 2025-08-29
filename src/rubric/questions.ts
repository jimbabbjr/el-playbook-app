import type { StepKey } from './model'

export type Q = {
  id: string
  step: StepKey
  prompt: string
  type: 'yesno'|'percent'|'text'|'select'
  options?: string[]
  interpret: (answer: string) => number | null // returns 0–4 or null if non-scoring
}

const yes = (a:string)=>/^y(es)?$/i.test(a.trim())
const pct = (a:string)=>{
  const m = a.match(/(\d{1,3})(?=%)?/); return m? Math.min(100, Math.max(0, parseInt(m[1],10))) : null
}

export const QUESTIONS: Q[] = [
  // Step 1 — Time
  { id:'q1a', step:'1_time', type:'yesno', prompt:'Have you done a time audit in the last 8 weeks?', interpret: a => yes(a)?2:0 },
  { id:'q1b', step:'1_time', type:'percent', prompt:'Over the last 4 weeks, what % of your time was ON the business?', interpret: a => {
      const p = pct(a); if(p===null) return 0
      if (p<10) return 0; if (p<15) return 1; if (p<20) return 2; if (p<25) return 3; return 4
    }},
  { id:'q1c', step:'1_time', type:'yesno', prompt:'Do you track ON vs IN weekly and correct if ON < 15%?', interpret: a => yes(a)?4:1 },

  // Step 2 — Mission & Vision
  { id:'q2a', step:'2_mission', type:'yesno', prompt:'Written mission owned by the owner?', interpret:a=> yes(a)?2:0 },
  { id:'q2b', step:'2_mission', type:'yesno', prompt:'Measurable 3–5 year vision used in decisions?', interpret:a=> yes(a)?3:1 },

  // Step 3 — Strategy
  { id:'q3a', step:'3_strategy', type:'yesno', prompt:'Have you validated target customer & value promise with customer feedback in the last year?', interpret:a=> yes(a)?3:1 },

  // Step 4 — Desired Future (12-mo)
  { id:'q4a', step:'4_desired', type:'yesno', prompt:'Do you have 4–6 measurable 12-month objectives each with an owner?', interpret:a=> yes(a)?3:1 },
  { id:'q4b', step:'4_desired', type:'yesno', prompt:'Do you review progress weekly and run quarterly checkpoints?', interpret:a=> yes(a)?4:1 },

  // Step 5 — Values
  { id:'q5a', step:'5_values', type:'yesno', prompt:'Do you hire/recognize/correct using 3–5 core values with behaviors?', interpret:a=> yes(a)?3:1 },

  // Step 6 — KRAs
  { id:'q6a', step:'6_kra', type:'select', options:['None','Some roles','All roles'], prompt:'KRAs (3–5 per role with metrics) exist for…', interpret:a=>{
      if(a==='All roles') return 3; if(a==='Some roles') return 2; return 0
    }},
  { id:'q6b', step:'6_kra', type:'yesno', prompt:'Do KRAs map to your 12-month objectives?', interpret:a=> yes(a)?4:1 },

  // Step 7 — Leadership meeting
  { id:'q7a', step:'7_leadership', type:'yesno', prompt:'Weekly leadership meeting with agenda and captured actions?', interpret:a=> yes(a)?3:1 },
  { id:'q7b', step:'7_leadership', type:'yesno', prompt:'Unified messaging cascaded after the meeting?', interpret:a=> yes(a)?4:2 },

  // Step 8 — 1:1s + Pulse
  { id:'q8a', step:'8_1on1', type:'select', options:['None','Some','All'], prompt:'Weekly 1:1s for direct reports?', interpret:a=> a==='All'?3 : a==='Some'?2 : 0 },
  { id:'q8b', step:'8_1on1', type:'yesno', prompt:'Do you review a weekly team pulse and act on it?', interpret:a=> yes(a)?4:1 },

  // Step 9 — Finance
  { id:'q9a', step:'9_finance', type:'yesno', prompt:'Close the books monthly and review trends/margins?', interpret:a=> yes(a)?3:0 },
  { id:'q9b', step:'9_finance', type:'yesno', prompt:'Did last month’s review change any decisions?', interpret:a=> yes(a)?4:2 },

  // Step 10 — Quarterly reviews
  { id:'q10a', step:'10_quarterly', type:'yesno', prompt:'Run quarterly reviews against the 12-month objectives?', interpret:a=> yes(a)?3:1 },
  { id:'q10b', step:'10_quarterly', type:'yesno', prompt:'Do objectives/owners/resources get adjusted after the review?', interpret:a=> yes(a)?4:2 },
]
