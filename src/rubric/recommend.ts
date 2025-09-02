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
    const why = (() => {
      switch (step) {
        case '1_time':
          return 'If you’re trapped in the grind, you can’t implement anything else. Audit the week and lock strategic blocks.'; // :contentReference[oaicite:7]{index=7}
        case '2_mission':
          return 'Write it and share it—clarity first, then alignment. Use it to guide decisions.'; // :contentReference[oaicite:8]{index=8}
        case '3_strategy':
          return 'Nail customer • promise • delivery • difference before scaling execution.'; // :contentReference[oaicite:9]{index=9}
        case '4_desired':
          return 'Translate vision into 4–6 annual objectives with owners and key results.'; // :contentReference[oaicite:10]{index=10}
        case '5_values':
          return 'Values drive hiring, recognition, and tough calls—document and use them.'; // :contentReference[oaicite:11]{index=11}
        case '6_kra':
          return 'Role clarity reduces overlap and raises accountability—create KRAs for each role.'; // :contentReference[oaicite:12]{index=12}
        case '7_leadership':
          return 'A weekly leadership meeting creates alignment and follow-through.'; // :contentReference[oaicite:13]{index=13}
        case '8_1on1':
          return 'Weekly 1:1s grow people and surface issues early.'; // :contentReference[oaicite:14]{index=14}
        case '9_finance':
          return 'Close the books monthly so decisions ride on real numbers, not vibes.'; // :contentReference[oaicite:15]{index=15}
        case '10_quarterly':
          return 'Quarterly reviews keep you on track to the 12-month Desired Future.'; // :contentReference[oaicite:16]{index=16}
      }
    })();

    const priority = ORDER.indexOf(step) + stageNudge(step) + (score === 0 ? -0.5 : 0);
    return { step, title: TITLES[step], why, priority };
  });

  // 4) Filter out already-strong steps (>=3/4), then return top N
  const filtered = recs.filter(r => (scores[r.step] ?? 0) < 3)
                       .sort((a,b)=>a.priority-b.priority)
                       .slice(0, topN);

  return filtered;
}
