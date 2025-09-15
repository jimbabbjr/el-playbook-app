import type { StepKey } from './model'

export type Q = {
  id: string
  step: StepKey
  prompt: string
  type: 'yesno' | 'percent' | 'text' | 'select'
  options?: string[]
  placeholder?: string
  suggestions?: string[]
  interpret: (answer: string, allAnswers?: Record<string, string>) => number | null // 0–4 or null (non-scoring)
}

// % parser
const pct = (a:string)=>{
  const m = (a||'').match(/(\d{1,3})(?=%)?/)
  if(!m) return null
  const n = parseInt(m[1],10)
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null
}

// Non-answers to reject outright (normalized to lowercase, straight apostrophes)
const NONANS = new Set([
  "i don't know","i dont know","dont know","don't know","idk",
  "not sure","no clue","unsure","tbd","n/a","na","none","unknown",
  "?", "??", "???", "working on it","coming soon","no","nope","nah"
])

// Must be real content (length, chars, not in NONANS)
const isSubstantive = (a:string)=>{
  if (!a) return false
  const s = a.trim().toLowerCase().replace(/[’]/g, "'") // normalize smart quote
  if (s.length < 4) return false
  if (NONANS.has(s)) return false
  if (!/[a-z0-9]/i.test(s)) return false
  return true
}

/* ----------------------- questions ----------------------- */

export const QUESTIONS: Q[] = [
  {
    id: 's0_email',
    step: '0_profile',
    type: 'text',
    prompt: 'What email should we use to send your Next Best Action? (optional)',
    placeholder: 'you@company.com',
    interpret: () => null
  },
  // --- Step 0: Profile (non-scoring, used for recommendations) ---
{
  id: 's0_stage',
  step: '0_profile',
  type: 'select',
  prompt: 'What best describes your current stage of business?',
  options: [
    'I\'m not sure',
    'Treadmill Operator',
    'Pathfinder',
    'Trailblazer',
    'Peak Performer',
    'Legacy Builder'
  ],
  interpret: _ => null
},
{
  id: 's0_team_size',
  step: '0_profile',
  type: 'select',
  prompt: 'How many people are on your team (including you)?',
  options: [
    '1',
    '2–4',
    '5–9',
    '10–24',
    '25–49',
    '50–99',
    '100+'
  ],
  interpret: _ => null
},
{
  id: 's0_revenue',
  step: '0_profile',
  type: 'select',
  prompt: 'What’s your approximate annual revenue?',
  options: [
    '< $250k',
    '$250k–$1M',
    '$1M–$3M',
    '$3M–$10M',
    '$10M–$25M',
    '$25M+'
  ],
  interpret: _ => null
},
    // STEP 1 — TIME
  {
    id: 's1_q1',
    step: '1_time',
    type: 'select',
    prompt: 'When did you last measure exactly how you spend your time—hour by hour?',
    options: ['Never','Over 6 months ago','Last 3–6 months','Last 1–2 months','This month'],
    interpret: a => ({ 'Never':0, 'Over 6 months ago':1, 'Last 3–6 months':2, 'Last 1–2 months':3, 'This month':4 } as Record<string,number>)[a] ?? 0
  },
  {
    id: 's1_q2',
    step: '1_time',
    type: 'percent',
    prompt: 'In the past month, how much of your time was spent working on the business—leading and building—versus being stuck in the grind?',
    placeholder: 'e.g., 22%',
    interpret: a => {
      const p = pct(a); if (p === null) return 0
      if (p < 10) return 0
      if (p < 20) return 1
      if (p < 40) return 2
      if (p < 60) return 3
      return 4
    }
  },
  {
  id: 's1_q3',
  step: '1_time',
  type: 'yesno',
  prompt: 'In the last two months, have you had weeks where your time ON the business dropped under 15%?',
  interpret: _ => null // still non-scoring, just diagnostic
},

  // STEP 2 — MISSION & VISION
  {
  id: 's2_q1',
  step: '2_mission',
  type: 'select',
  prompt: 'Do you have a clear, written mission your team can point to?',
  options: [
    'No — we don’t have a mission written down',
    'We’ve sketched something, but it isn’t final',
    'It’s written, but it mostly sits in a document',
    'It’s written and the team has seen it',
    'It’s written, the team knows it, and we use it to guide decisions'
  ],
  interpret: a => ({
    'No — we don’t have a mission written down': 0,
    'We’ve sketched something, but it isn’t final': 1,
    'It’s written, but it mostly sits in a document': 2,
    'It’s written and the team has seen it': 3,
    'It’s written, the team knows it, and we use it to guide decisions': 4
  } as Record<string, number>)[a] ?? 0
},
  {
  id: 's2_q2',
  step: '2_mission',
  type: 'select',
  prompt: 'Do you have a clear, measurable 3–5 year vision—and do you use it to guide decisions?',
  options: [
    'No 3–5 year vision',
    'We have a rough idea, but it’s not specific',
    'It’s written and measurable, but we don’t reference it much',
    'It’s clear, measurable, and we use it in planning',
    'It’s clear, measurable, and actively drives our decisions'
  ],
  interpret: a => ({
    'No 3–5 year vision': 0,
    'We have a rough idea, but it’s not specific': 1,
    'It’s written and measurable, but we don’t reference it much': 2,
    'It’s clear, measurable, and we use it in planning': 3,
    'It’s clear, measurable, and actively drives our decisions': 4
  } as Record<string, number>)[a] ?? 0
},
  {
  id: 's2_q3',
  step: '2_mission',
  type: 'select',
  prompt: 'When did you last share your mission and vision with your leadership team?',
  options: ['Never','Over 6 months ago','Last 3–6 months','Last 1–2 months','This month'],
  interpret: a => ({
    'Never': 0,
    'Over 6 months ago': 1,
    'Last 3–6 months': 2,
    'Last 1–2 months': 3,
    'This month': 4
  } as Record<string, number>)[a] ?? 0
},

  // STEP 3 — STRATEGY / BUSINESS MODEL (4 short prompts → one score)
  { id:'s3_q1', step:'3_strategy', type:'text',
  prompt:'Can you name your ideal customer in one clear sentence?',
  placeholder: 'One clear sentence',
  suggestions: ['Homeowners 35–55 in Nashville','Mid-market ecommerce brands','Commercial clients within 50 miles'],
  interpret: _ => null
},
{ id:'s3_q2', step:'3_strategy', type:'text',
  prompt:'What promise do you make that sets you apart?',
  placeholder: 'Finish the sentence: We promise…',
  suggestions: ['On-time delivery','24‑hour response','No‑surprise pricing'],
  interpret: _ => null
},
{ id:'s3_q3', step:'3_strategy', type:'text',
  prompt:'How do you keep that promise consistently—not just on your best days?',
  placeholder: 'How you keep the promise every week',
  suggestions: ['Weekly QA checklist','Standard work for installs','Same‑day ticket triage'],
  interpret: _ => null
},
{
  id:'s3_q4', step:'3_strategy', type:'text',
  prompt:'What’s the one thing that makes you different—why should they choose you over the competition?',
  placeholder: 'What makes you different?',
  suggestions: ['Specialize in X','Lifetime warranty','Local, same‑day service'],
  interpret: (_ , all) => {
    const ids = ['s3_q1','s3_q2','s3_q3','s3_q4']
    const count = ids.reduce((n,id)=> n + (isSubstantive(all?.[id]||'') ? 1 : 0), 0)
    return Math.max(0, Math.min(4, count)) // <-- linear 0..4
  }
},

  // STEP 4 — 12-MONTH OBJECTIVES
  {
  id: 's4_q1',
  step: '4_desired',
  type: 'select',
  prompt: 'Do you have 4–6 clear objectives for the next 12 months, each with an owner?',
  options: [
    'No — we don’t have 12-month objectives',
    'We’ve set some goals, but no one owns them',
    'We have goals with owners, but not a focused set of 4–6 objectives',
    'We have 4–6 objectives, each measurable and owned',
    'We have 4–6 measurable objectives, owned and tied to quarterly targets'
  ],
  interpret: a => ({
    'No — we don’t have 12-month objectives': 0,
    'We’ve set some goals, but no one owns them': 1,
    'We have goals with owners, but not a focused set of 4–6 objectives': 2,
    'We have 4–6 objectives, each measurable and owned': 3,
    'We have 4–6 measurable objectives, owned and tied to quarterly targets': 4
  } as Record<string, number>)[a] ?? 0
},
  {
  id: 's4_q2',
  step: '4_desired',
  type: 'select',
  prompt: 'What’s your rhythm for reviewing and adjusting your 12-month objectives?',
  options: [
    'We rarely or never review them',
    'We check in occasionally, but not on a set schedule',
    'We review them monthly',
    'We review them weekly with leadership and quarterly with checkpoints',
    'We review them weekly with leadership and quarterly with checkpoints, making adjustments as needed'
  ],
  interpret: a => ({
    'We rarely or never review them': 0,
    'We check in occasionally, but not on a set schedule': 1,
    'We review them monthly': 2,
    'We review them weekly with leadership and quarterly with checkpoints': 3,
    'We review them weekly with leadership and quarterly with checkpoints, making adjustments as needed': 4
  } as Record<string, number>)[a] ?? 0
},

  // STEP 5 — CORE VALUES
  {
    id: 's5_q1',
    step: '5_values',
    type: 'text',
    prompt: 'Can you name your 3–5 core values?',
    placeholder: 'List 3–5 values',
    suggestions: ['Ownership','Candor','Serve others'],
    interpret: a => isSubstantive(a) ? 2 : 0
  },
  {
  id: 's5_q2',
  step: '5_values',
  type: 'text',
  prompt: 'How do you reinforce those values with your team—through hiring, recognition, and correction?',
  placeholder: 'Hiring • recognition • correction examples',
  suggestions: ['Hire to values','Shout‑outs in huddles','Coaching tied to values'],
  interpret: a => isSubstantive(a) ? 4 : 1
},

  // STEP 6 — CLEAR ROLES / KRAs (select scale)
  {
    id: 's6_q1',
    step: '6_kra',
    type: 'select',
    prompt: 'How many roles on your team have 3–5 clear results they’re responsible for?',
    options: ['None','Some roles (<50%)','Most roles (≈50–90%)','All roles (≈90–100%)','Every role, reviewed this quarter'],
    interpret: a => ({
      'None':0, 'Some roles (<50%)':1, 'Most roles (≈50–90%)':3, 'All roles (≈90–100%)':4, 'Every role, reviewed this quarter':4
    } as Record<string,number>)[a] ?? 0
  },

  // STEP 7 — WEEKLY LEADERSHIP MEETING (select scale)
  {
    id: 's7_q1',
    step: '7_leadership',
    type: 'select',
    prompt: 'How often do you meet with your leadership team on a set agenda and capture clear action items?',
    options: ['Never/Rarely','Monthly','Most weeks','Every week','Every week with follow-through tracking'],
    interpret: a => ({
      'Never/Rarely':0, 'Monthly':1, 'Most weeks':3, 'Every week':3, 'Every week with follow-through tracking':4
    } as Record<string,number>)[a] ?? 0
  },

  // STEP 8 — WEEKLY 1:1s + TEAM FEEDBACK (select scales)
  {
    id: 's8_q1',
    step: '8_1on1',
    type: 'select',
    prompt: 'Who gets a weekly one-on-one with their leader?',
    options: ['No one','Some team members','Most team members','Every team member','Every team member (documented notes)'],
    interpret: a => ({
      'No one':0, 'Some team members':1, 'Most team members':3, 'Every team member':4, 'Every team member (documented notes)':4
    } as Record<string,number>)[a] ?? 0
  },
  {
    id: 's8_q2',
    step: '8_1on1',
    type: 'select',
    prompt: 'How do you gather and act on weekly feedback from the team?',
    options: ['We don’t collect it','Collected sometimes','Collected weekly, action is rare','Collected weekly, action taken monthly','Collected weekly, action tracked weekly'],
    interpret: a => ({
      'We don’t collect it':0, 'Collected sometimes':1, 'Collected weekly, action is rare':2, 'Collected weekly, action taken monthly':3, 'Collected weekly, action tracked weekly':4
    } as Record<string,number>)[a] ?? 0
  },

  // STEP 9 — MONTHLY FINANCE RHYTHM (select scales)
  {
    id: 's9_q1',
    step: '9_finance',
    type: 'select',
    prompt: 'How consistently do you close the books and review trends, margins, and cash flow?',
    options: ['Rarely/Never','Some months','Most months','Every month','Every month on time with a review meeting'],
    interpret: a => ({
      'Rarely/Never':0, 'Some months':1, 'Most months':2, 'Every month':3, 'Every month on time with a review meeting':4
    } as Record<string,number>)[a] ?? 0
  },
  {
    id: 's9_q2',
    step: '9_finance',
    type: 'select',
    prompt: 'When you review the numbers, how much do they drive real decisions?',
    options: ['Not at all','Occasionally','About half the time','Most decisions','Consistently (decisions logged with owners)'],
    interpret: a => ({
      'Not at all':0, 'Occasionally':2, 'About half the time':3, 'Most decisions':4, 'Consistently (decisions logged with owners)':4
    } as Record<string,number>)[a] ?? 0
  },

  // STEP 10 — QUARTERLY REVIEWS (select scale)
  {
    id: 's10_q1',
    step: '10_quarterly',
    type: 'select',
    prompt: 'How do you run quarterly reviews of your 12-month objectives?',
    options: ['We don’t','Ad-hoc / some quarters','Every quarter (light updates)','Every quarter with owners & adjustments','Every quarter with owners, adjustments, and resource shifts'],
    interpret: a => ({
      'We don’t':0, 'Ad-hoc / some quarters':1, 'Every quarter (light updates)':3, 'Every quarter with owners & adjustments':4, 'Every quarter with owners, adjustments, and resource shifts':4
    } as Record<string,number>)[a] ?? 0
  },
]
