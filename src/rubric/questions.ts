import type { StepKey } from './model'

export type Q = {
  id: string
  step: StepKey
  prompt: string
  type: 'yesno'|'percent'|'text'|'select'
  options?: string[]
  interpret: (answer: string, allAnswers?: Record<string,string>) => number | null // 0–4 or null (non-scoring)
}

// helpers
const yes = (a:string)=>/^y(es)?$/i.test((a||'').trim())
const pct = (a:string)=>{
  const m = (a||'').match(/(\d{1,3})(?=%)?/)
  if(!m) return null
  const num = Math.max(0, Math.min(100, parseInt(m[1],10)))
  return num
}
const nonempty = (a:string)=> (a||'').trim().length >= 3

export const QUESTIONS: Q[] = [

  // STEP 1 — TIME
  { id:'s1_q1', step:'1_time', type:'yesno',
  prompt:'Have you measured exactly how you spend your time—hour by hour—in the last two months?',
  interpret: a => yes(a) ? 2 : 0
},
  { id:'s1_q2', step:'1_time', type:'percent',
    prompt:'In the past month, how much of your time was spent working on the business—leading and building—versus being stuck in the grind?',
    interpret: a => {
      const p = pct(a); if(p===null) return 0
      if (p < 10) return 0
      if (p < 15) return 1
      if (p < 20) return 2
      if (p < 25) return 3
      return 4
    }
  },
  { id:'s1_q3', step:'1_time', type:'yesno',
    prompt:'Have you had weeks where your time ON the business dropped under 15%?',
    interpret: _ => null // collected for context; not changing the score directly
  },

  // STEP 2 — MISSION & VISION
  { id:'s2_q1', step:'2_mission', type:'yesno',
    prompt:'Have you put your mission in writing—or is it still just an idea in your head?',
    interpret: a => yes(a) ? 2 : 0
  },
  { id:'s2_q2', step:'2_mission', type:'yesno',
    prompt:'Have you defined a measurable 3–5 year vision for your business that you actually use to make decisions—or is it still only a dream in your head?',
    interpret: a => yes(a) ? 3 : 1
  },
  { id:'s2_q3', step:'2_mission', type:'text',
    prompt:'When’s the last time you shared your mission and vision with your leadership team? (month/year is fine)',
    interpret: a => nonempty(a) ? 3 : 0
  },

  // STEP 3 — STRATEGY / BUSINESS MODEL (4 short prompts)
  { id:'s3_q1', step:'3_strategy', type:'text',
    prompt:'Can you name your ideal customer in one clear sentence?',
    interpret: _ => null
  },
  { id:'s3_q2', step:'3_strategy', type:'text',
    prompt:'What promise do you make that sets you apart?',
    interpret: _ => null
  },
  { id:'s3_q3', step:'3_strategy', type:'text',
    prompt:'How do you keep that promise consistently—not just on your best days?',
    interpret: _ => null
  },
  { id:'s3_q4', step:'3_strategy', type:'text',
    prompt:'What’s the one thing that makes you different—why should they choose you over the competition?',
    interpret: (_, all) => {
      // Score Step 3 by how many of the 4 prompts are actually answered
      const ids = ['s3_q1','s3_q2','s3_q3','s3_q4']
      const count = ids.reduce((n,id)=> n + (nonempty(all?.[id]||'') ? 1 : 0), 0)
      if (count === 0) return 0
      if (count <= 2) return 2
      if (count === 3) return 3
      return 4
    }
  },

  // STEP 4 — 12-MONTH OBJECTIVES
  { id:'s4_q1', step:'4_desired', type:'yesno',
    prompt:'Do you have 4–6 measurable objectives for the next 12 months, each owned by someone on your team—or is it still just big ideas with nobody responsible?',
    interpret: a => yes(a) ? 3 : 1
  },
  { id:'s4_q2', step:'4_desired', type:'yesno',
    prompt:'Do you review your 12-month objectives every week with your leaders and check in on them quarterly?',
    interpret: a => yes(a) ? 4 : 1
  },

  // STEP 5 — CORE VALUES
  { id:'s5_q1', step:'5_values', type:'text',
    prompt:'Can you name your 3–5 core values?',
    interpret: a => nonempty(a) ? 2 : 0
  },
  { id:'s5_q2', step:'5_values', type:'text',
    prompt:'How do you reinforce those values with your team—through hiring, recognition, and correction?',
    interpret: a => nonempty(a) ? 4 : 1
  },

  // STEP 6 — CLEAR ROLES / KRAs
  { id:'s6_q1', step:'6_kra', type:'yesno',
    prompt:'Does every role on your team have 3–5 clear results they’re responsible for?',
    interpret: a => yes(a) ? 3 : 0
  },

  // STEP 7 — WEEKLY LEADERSHIP MEETING
  { id:'s7_q1', step:'7_leadership', type:'yesno',
    prompt:'Do you meet with your leadership team every week on a set agenda and capture clear action items?',
    interpret: a => yes(a) ? 3 : 1
  },

  // STEP 8 — WEEKLY 1:1s + TEAM FEEDBACK
  { id:'s8_q1', step:'8_1on1', type:'yesno',
    prompt:'Does every team member in your business have a weekly one-on-one with their leader?',
    interpret: a => yes(a) ? 3 : 1
  },
  { id:'s8_q2', step:'8_1on1', type:'yesno',
    prompt:'Do you get regular feedback from your team each week—and do you act on what it tells you?',
    interpret: a => yes(a) ? 4 : 1
  },

  // STEP 9 — MONTHLY FINANCE RHYTHM
  { id:'s9_q1', step:'9_finance', type:'yesno',
    prompt:'Do you close the books every month and review your numbers—trends, margins, and cash flow?',
    interpret: a => yes(a) ? 3 : 0
  },
  { id:'s9_q2', step:'9_finance', type:'yesno',
    prompt:'When you review the numbers, do they actually drive decisions—or do you just look at them?',
    interpret: a => yes(a) ? 4 : 2
  },

  // STEP 10 — QUARTERLY REVIEWS
  { id:'s10_q1', step:'10_quarterly', type:'yesno',
    prompt:'Do you run a quarterly review of your 12-month objectives with your leadership team?',
    interpret: a => yes(a) ? 3 : 1
  },
]
