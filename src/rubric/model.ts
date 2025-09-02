export type StepKey = '0_profile'|'1_time'|'2_mission'|'3_strategy'|'4_desired'|'5_values'|'6_kra'|'7_leadership'|'8_1on1'|'9_finance'|'10_quarterly'

export const STEP_WEIGHTS: Record<StepKey, number> = {
  '0_profile': 1,
  '1_time': 1.5,
  '2_mission': 1,
  '3_strategy': 1,
  '4_desired': 1.5,
  '5_values': 1,
  '6_kra': 1,
  '7_leadership': 1,
  '8_1on1': 1,
  '9_finance': 1.5,
  '10_quarterly': 1.5,
}

export type Scores = Partial<Record<StepKey, number>>

export function calcSimple(scores: Scores) {
  const vals = Object.values(scores)
  if (!vals.length) return 0
  const avg = vals.reduce((a,b)=>a+(b??0),0) / vals.length
  return Math.round(avg * 25)
}

export function calcWeighted(scores: Scores) {
  const totalWeight = Object.values(STEP_WEIGHTS).reduce((a,b)=>a+b,0)
  let weightedSum = 0
  ;(Object.keys(STEP_WEIGHTS) as StepKey[]).forEach((k: StepKey) => {
    const w = STEP_WEIGHTS[k]
    const s = scores[k] ?? 0
    weightedSum += s * w
  })
  const max = 4 * totalWeight
  return Math.round((weightedSum / max) * 100)
}

export function tierLabel(score:number){
  if (score>=85) return 'Embedded'
  if (score>=70) return 'Operating'
  if (score>=50) return 'Building'
  if (score>=25) return 'Starting'
  return 'Ad Hoc'
}
