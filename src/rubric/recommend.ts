// src/rubric/recommend.ts
export type StepKey =
  | '1_time' | '2_mission' | '3_strategy' | '4_desired'
  | '5_values' | '6_kra' | '7_leadership' | '8_1on1'
  | '9_finance' | '10_quarterly';

export type Profile = {
  stage: '' | 'Treadmill Operator' | 'Pathfinder' | 'Trailblazer' | 'Peak Performer' | 'Legacy Builder';
  teamSize: '' | '1–4' | '5–9' | '10–24' | '25–49' | '50+';
  revenue: '' | '<$500k' | '$500k–$1M' | '$1M–$3M' | '$3M–$10M' | '$10M+';
};

export type Scores = Partial<Record<StepKey, number>>;

export type Rec = {
  step: StepKey;
  title: string;
  why: string;        // short rationale shown to the user
  priority: number;   // lower = sooner
  actions?: string[];
};

// Base order from the Playbook
const ORDER: StepKey[] = [
  '1_time','2_mission','3_strategy','4_desired','5_values',
  '6_kra','7_leadership','8_1on1','9_finance','10_quarterly'
];

// Human-readable titles
const TITLES: Record<StepKey,string> = {
  '1_time':'Protecting Time ON the Business',
  '2_mission':'Mission & Vision',
  '3_strategy':'Strategy (Customer • Promise • Delivery • Difference)',
  '4_desired':'12-Month Objectives',
  '5_values':'Core Values',
  '6_kra':'Clear Roles (KRAs)',
  '7_leadership':'Weekly Leadership Meeting',
  '8_1on1':'Weekly 1:1s & Team Feedback',
  '9_finance':'Monthly Finance Rhythm',
  '10_quarterly':'Quarterly Reviews'
};

function getWhyAndActions(step: StepKey): { why: string; actions: string[] } {
  switch (step) {
    case '1_time':
      return {
        why: 'If you’re buried in day‑to‑day, nothing else sticks—audit last week and block real ON‑time.',
        actions: [
          'Review last week’s calendar and label each block as “working on the business” or “in the business.”',
          'Put two 45‑minute “work on the business” blocks on your calendar for this week.',
          'Pick one recurring task to hand off by Friday.'
        ]
      };
    case '2_mission':
      return {
        why: 'Write a mission you believe, share it, and use it as the yes/no filter for decisions.',
        actions: [
          'Write one sentence for mission and a simple 3–5 year vision.',
          'Share it with your leaders and capture their feedback.',
          'Add “mission fit?” as a quick check on big decisions.'
        ]
      };
    case '3_strategy':
      return {
        why: 'Get crystal on customer • promise • delivery • difference—and stop doing what doesn’t fit.',
        actions: [
          'Describe your ideal customer in one clear sentence.',
          'State your core promise and three delivery standards.',
          'List three things you’ll stop because they don’t fit.'
        ]
      };
    case '4_desired':
      return {
        why: 'Turn vision into 4–6 annual objectives with owners, measures, and a simple dashboard.',
        actions: [
          'Set 4–6 year objectives with an owner and a measure each.',
          'Make a one‑page dashboard and plan to update it weekly.',
          'Put a monthly review on the calendar to adjust as needed.'
        ]
      };
    case '5_values':
      return {
        why: 'Name 3–5 real values and hire, coach, and celebrate against them—especially when it’s hard.',
        actions: [
          'Write 3–5 values with one example behavior for each.',
          'Work a values check into hiring and recognition this month.',
          'Have one kind, direct conversation where values aren’t lived.'
        ]
      };
    case '6_kra':
      return {
        why: 'Give every role 3–5 results—who owns what, how success is measured, and where boundaries are.',
        actions: [
          'Draft 3–5 results for each role and review with the owner.',
          'Add how success is measured and who’s consulted or informed.',
          'Set a reminder to revisit KRAs in six months.'
        ]
      };
    case '7_leadership':
      return {
        why: 'A tight weekly leadership meeting builds alignment, decisions, and follow‑through—every week.',
        actions: [
          'Book a weekly 60‑minute leadership meeting.',
          'Use a simple agenda: metrics, priorities, issues, decisions.',
          'Track decisions and next steps in one shared list.'
        ]
      };
    case '8_1on1':
      return {
        why: 'Weekly 1:1s grow people and surface issues early—growth plan, blockers, commitments.',
        actions: [
          'Schedule weekly 30‑minute one‑on‑ones for everyone on the team.',
          'Use a light template: wins, blockers, growth, commitments.',
          'Write down follow‑ups so nothing gets lost.'
        ]
      };
    case '9_finance':
      return {
        why: 'Close monthly, read the trends, and let numbers—not hunches—drive decisions.',
        actions: [
          'Close the books by day 10 each month.',
          'Review 3‑month trends and make one decision from the data.',
          'Share one useful metric with the team each week.'
        ]
      };
    case '10_quarterly':
      return {
        why: 'Every 90 days, review the year plan, adjust, and cascade—stay on the rails.',
        actions: [
          'Block a 3‑hour quarterly review 90 days from now.',
          'Score each annual objective and adjust owners or scope.',
          'Share the updates with teams and dashboards within a week.'
        ]
      };
  }
}

export function getRecommendations(scores: Scores, profile: Profile, topN = 3): Rec[] {
  // 1) Start with lowest scoring steps (0/4 first, then 1/4, etc.)
  const scored = ORDER.map(step => ({
    step,
    score: scores[step] ?? 0
  })).sort((a,b)=>a.score-b.score || ORDER.indexOf(a.step)-ORDER.indexOf(b.step));

  // 2) Stage modifiers from the Playbook (lightweight rules)
  //    Examples: small/early teams should prioritize KRAs/leadership rhythm later than clarity basics.
  const stage = profile.stage;
  function stageNudge(s: StepKey) {
    // Favor early clarity steps for all; add nudges per stage
    let nudge = 0;

    // For Pathfinder and up, push KRAs earlier than Values if roles are fuzzy. :contentReference[oaicite:4]{index=4}
    if (stage === 'Pathfinder' || stage === 'Trailblazer') {
      if (s === '6_kra') nudge -= 0.25;
    }

    // For small teams (1–4), leadership meeting rhythm can be simpler—slightly lower priority. :contentReference[oaicite:5]{index=5}
    if (profile.teamSize === '1–4' && s === '7_leadership') nudge += 0.25;

    // Quarterly reviews always after Desired Future/12-month objectives. :contentReference[oaicite:6]{index=6}
    if (s === '10_quarterly' && (scores['4_desired'] ?? 0) < 2) nudge += 0.5;

    return nudge;
  }

  // 3) Build recs with rationale pulled from Playbook intent
  const recs = scored.map(({step, score}) => {
    const { why, actions } = getWhyAndActions(step);

    const priority = ORDER.indexOf(step) + stageNudge(step) + (score === 0 ? -0.5 : 0);
    return { step, title: TITLES[step], why, priority, actions };
  });

  // 4) Filter out already-strong steps (>=3/4), then return top N
  const filtered = recs.filter(r => (scores[r.step] ?? 0) < 3)
                       .sort((a,b)=>a.priority-b.priority)
                       .slice(0, topN);

  return filtered;
}
