import { saveMovement, type Movement, type MovementLog, type TrainingSession, type TrainingState } from './model.ts';

export interface PlannedExercise {
  movementId: string;
  name: string;
  setsReps: string;
  defaultSets: number;
  defaultReps: number;
  mainArea: string;
  executionCue: string;
  category: 'strength' | 'mobility';
  defaultDurationMinutes?: number;
  restrictionTags: readonly string[];
}

export interface WorkoutDayPlan {
  dayIndex: number;
  dayName: string;
  shortDay: string;
  focus: string;
  sessionType: string;
  warmupFocus: string;
  isRestOrRecovery: boolean;
  summaryNote: string;
  exercises: readonly PlannedExercise[];
}

export const workoutSequence = [
  { time: '6:30 AM', title: 'Wake & hydrate', detail: '400–500 mL plain water and pre-workout food (1 banana; optional coffee/tea).' },
  { time: '6:55 AM', title: '5–8 min warm-up', detail: 'Easy treadmill/bike plus shoulder or hip movement relevant to today’s session.' },
  { time: '7:00–8:00 AM', title: 'Lifting session', detail: 'Start with the largest compound movement and finish with smaller isolation work.' },
  { time: 'Between sets', title: 'Rest intervals', detail: '2–3 minutes for heavy compound lifts; 60–90 seconds for smaller isolation movements.' },
  { time: 'Effort rule', title: '1–3 reps in reserve', detail: 'End most working sets with roughly 1–3 good repetitions still possible. Do not take every set to failure.' },
  { time: '8:00–8:10 AM', title: 'Easy cooldown', detail: 'Easy wind-down. No long static stretching is required unless it feels useful.' },
] as const;

export const thirtyDayProgression = [
  { week: 'Week 1', target: 'Technique week. Choose conservative weights. Learn the movements and record every working set.' },
  { week: 'Week 2', target: 'Try to add 1 repetition to some sets while maintaining the same form and weight.' },
  { week: 'Week 3', target: 'When all prescribed sets reach the top of the rep target cleanly, increase weight by the smallest practical increment.' },
  { week: 'Week 4', target: 'Continue progression if recovery is good. If unusually fatigued, reduce working sets by about 25–30% for the week instead of forcing progress.' },
] as const;

export const doubleProgressionRule =
  'Use double progression: if a lift is programmed for 3 × 8–10, start with a weight you can perform for three controlled sets within that range. Build repetitions across sessions with clean form, then increase load slightly once all sets reach the target cleanly. Progress also includes cleaner technique, greater control, or a pain-free range.';

export const thirtyDayEvaluationRule =
  'Do not judge the program from one workout or one mirror check. Follow the plan for four weeks, record weights/repetitions, keep nutrition and sleep consistent, and compare strength, waist measurement, body weight trend, energy, and standardized progress photos.';

export const painAndRecoveryRule =
  'Normal muscular effort, mild post-workout soreness, and fatigue differ from sharp or worsening joint pain. Do not push through sharp knee pain, instability, significant swelling, or pain that changes your walking pattern. Stop the provoking movement and seek clinical assessment if symptoms persist or worsen, and reduce volume if sleep is consistently poor or performance drops across sessions.';

export const morningMobilitySteps = [
  ['Supine pelvic tilts', '10 reps', 'Lie on your back with knees bent. Flatten your lower back toward the mat, then release to a comfortable neutral position.'],
  ['Cat–cow', '8 reps', 'Move slowly through a comfortable range without forcing the lower-back arch.'],
  ['Hip-flexor stretch', '30 sec each side', 'Gently tuck your pelvis and keep your torso upright. Use a folded towel under your knee.'],
  ['Glute bridges', '2 × 10', 'Squeeze your glutes and lift without exaggerating the arch in your lower back.'],
  ['Dead bugs', '2 × 6 each side', 'Keep your ribs and pelvis controlled. Shorten the movement if your back starts arching.'],
  ['Open-book rotations', '6 each side', 'Rotate gently through your upper back.'],
  ['Standing hip hinges', '10 reps', 'Move your hips backward with slightly bent knees. Stand tall without leaning backward.'],
] as const;

export const morningMobility = {
  id: 'morning-mobility-20',
  name: '20-minute mobility routine',
  timing: '7:05 AM · 20 minutes',
  defaultMinutes: 20,
  purpose: 'Proposed seven-movement routine. Skip positions that conflict with your current restrictions.',
  restrictionTags: ['knee-conscious'],
} as const;

export const mobilityProtocol = [
  {
    id: 'pre-workout-warmup',
    name: 'Pre-workout dynamic warm-up',
    timing: '6:55 AM (5–8 min)',
    defaultMinutes: 7,
    purpose: 'Easy treadmill/bike plus controlled shoulder or hip prep matched to the day’s lifts.',
    restrictionTags: [] as const,
  },
  {
    id: 'post-workout-cooldown',
    name: 'Post-workout easy cooldown',
    timing: '8:00–8:10 AM (5–10 min)',
    defaultMinutes: 8,
    purpose: 'Gradual heart-rate wind-down. Long static stretching is optional and only used if it feels helpful.',
    restrictionTags: [] as const,
  },
  {
    id: 'saturday-walk-mobility',
    name: 'Saturday active recovery walk & gentle mobility',
    timing: 'Saturday (30–45 min walk + 10–15 min mobility)',
    defaultMinutes: 15,
    purpose: 'Comfortable-pace walk or optional easy swim plus 10–15 minutes of gentle mobility. Recovery only, not a sixth hard workout.',
    restrictionTags: [] as const,
  },
  {
    id: 'knee-range-check',
    name: 'Knee-conscious pain-free range check',
    timing: 'Before lower-body work (Wednesday)',
    defaultMinutes: 5,
    purpose: 'Verify pain-free range before Leg Press; never force deep knee flexion and stop if sharp pain, instability, or swelling appears.',
    restrictionTags: ['knee-conscious'] as const,
  },
] as const;

const previousWorkoutPlan: readonly WorkoutDayPlan[] = [
  {
    dayIndex: 0,
    dayName: 'Monday',
    shortDay: 'Mon',
    focus: 'Chest + Triceps',
    sessionType: 'Strength/hypertrophy',
    warmupFocus: '5–8 min easy cardio + scapular/shoulder warm-up',
    isRestOrRecovery: false,
    summaryNote: 'Start with heavy barbell pressing, leave 1–3 reps in reserve, and finish with triceps isolation.',
    exercises: [
      {
        movementId: 'mon-bench-press', name: 'Bench Press', setsReps: '4 x 8', defaultSets: 4, defaultReps: 8,
        mainArea: 'Chest/triceps', executionCue: 'Controlled lowering; shoulder blades stable.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'mon-incline-db-press', name: 'Incline Dumbbell Press', setsReps: '3 x 10', defaultSets: 3, defaultReps: 10,
        mainArea: 'Upper chest', executionCue: 'Use a moderate incline; do not turn it into a shoulder press.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'mon-cable-fly', name: 'Cable Fly', setsReps: '3 x 12', defaultSets: 3, defaultReps: 12,
        mainArea: 'Chest', executionCue: 'Slow stretch; bring hands together without bouncing.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'mon-triceps-pushdown', name: 'Triceps Pushdown', setsReps: '3 x 12', defaultSets: 3, defaultReps: 12,
        mainArea: 'Triceps', executionCue: 'Elbows stay close to torso.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'mon-push-ups', name: 'Push-ups', setsReps: '2 sets', defaultSets: 2, defaultReps: 12,
        mainArea: 'Chest/triceps', executionCue: 'Stop when form starts breaking; failure is not required.',
        category: 'strength', restrictionTags: [],
      },
    ],
  },
  {
    dayIndex: 1,
    dayName: 'Tuesday',
    shortDay: 'Tue',
    focus: 'Back + Biceps',
    sessionType: 'Strength/hypertrophy',
    warmupFocus: '5–8 min easy cardio + thoracic/shoulder pull prep',
    isRestOrRecovery: false,
    summaryNote: 'Drive pulls with elbows without torso swing; keep curls strict.',
    exercises: [
      {
        movementId: 'tue-lat-pulldown', name: 'Lat Pulldown', setsReps: '4 x 8-10', defaultSets: 4, defaultReps: 9,
        mainArea: 'Lats', executionCue: 'Pull toward upper chest; avoid swinging.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'tue-seated-cable-row', name: 'Seated Cable Row', setsReps: '3 x 10', defaultSets: 3, defaultReps: 10,
        mainArea: 'Mid-back', executionCue: 'Drive elbows backward and control return.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'tue-one-arm-db-row', name: 'One-arm Dumbbell Row', setsReps: '3 x 10/side', defaultSets: 3, defaultReps: 10,
        mainArea: 'Back', executionCue: 'Keep torso stable; pull toward hip.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'tue-ez-bar-curl', name: 'EZ-bar / Barbell Curl', setsReps: '3 x 10', defaultSets: 3, defaultReps: 10,
        mainArea: 'Biceps', executionCue: 'Avoid leaning backward.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'tue-hammer-curl', name: 'Hammer Curl', setsReps: '3 x 12', defaultSets: 3, defaultReps: 12,
        mainArea: 'Biceps/forearms', executionCue: 'Neutral grip; controlled reps.',
        category: 'strength', restrictionTags: [],
      },
    ],
  },
  {
    dayIndex: 2,
    dayName: 'Wednesday',
    shortDay: 'Wed',
    focus: 'Legs + Core',
    sessionType: 'Knee-conscious lower body',
    warmupFocus: '5–8 min easy bike + pain-free hip and knee range check',
    isRestOrRecovery: false,
    summaryNote: 'Use a pain-free range on Leg Press; stop immediately if sharp knee pain, instability, or swelling appears.',
    exercises: [
      {
        movementId: 'wed-leg-press', name: 'Leg Press', setsReps: '3 x 10-12', defaultSets: 3, defaultReps: 10,
        mainArea: 'Quads/glutes', executionCue: 'Use a pain-free range; do not force deep knee flexion.',
        category: 'strength', restrictionTags: ['knee-conscious'],
      },
      {
        movementId: 'wed-leg-curl', name: 'Leg Curl', setsReps: '3 x 12', defaultSets: 3, defaultReps: 12,
        mainArea: 'Hamstrings', executionCue: 'Controlled full range.',
        category: 'strength', restrictionTags: ['knee-conscious'],
      },
      {
        movementId: 'wed-glute-bridge', name: 'Glute Bridge / Hip Thrust', setsReps: '3 x 12', defaultSets: 3, defaultReps: 12,
        mainArea: 'Glutes', executionCue: 'Pause briefly at the top.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'wed-calf-raise', name: 'Calf Raise', setsReps: '3 x 15-20', defaultSets: 3, defaultReps: 15,
        mainArea: 'Calves', executionCue: 'Full controlled stretch and contraction.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'wed-plank', name: 'Plank', setsReps: '3 x 30-45 sec', defaultSets: 3, defaultReps: 1,
        mainArea: 'Core', executionCue: 'Brace abdomen; maintain neutral spine (30–45 sec holds).',
        category: 'mobility', defaultDurationMinutes: 3, restrictionTags: [],
      },
    ],
  },
  {
    dayIndex: 3,
    dayName: 'Thursday',
    shortDay: 'Thu',
    focus: 'Chest + Shoulders',
    sessionType: 'Upper-body hypertrophy',
    warmupFocus: '5–8 min easy cardio + rotator cuff and shoulder prep',
    isRestOrRecovery: false,
    summaryNote: 'Focus on controlled upper-chest pressing and clean side/rear delt isolation.',
    exercises: [
      {
        movementId: 'thu-incline-bench', name: 'Incline Bench Press', setsReps: '4 x 8', defaultSets: 4, defaultReps: 8,
        mainArea: 'Upper chest', executionCue: 'Controlled reps; no bouncing.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'thu-db-shoulder-press', name: 'Dumbbell Shoulder Press', setsReps: '3 x 10', defaultSets: 3, defaultReps: 10,
        mainArea: 'Shoulders', executionCue: 'Keep ribs controlled; avoid excessive back arch.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'thu-lateral-raise', name: 'Lateral Raise', setsReps: '3 x 12-15', defaultSets: 3, defaultReps: 12,
        mainArea: 'Side delts', executionCue: 'Light/moderate weight; lead with elbows.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'thu-chest-fly', name: 'Cable / Machine Chest Fly', setsReps: '3 x 12', defaultSets: 3, defaultReps: 12,
        mainArea: 'Chest', executionCue: 'Smooth stretch and squeeze.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'thu-rear-delt-fly', name: 'Rear-delt Fly', setsReps: '3 x 15', defaultSets: 3, defaultReps: 15,
        mainArea: 'Rear shoulders', executionCue: 'Keep movement controlled.',
        category: 'strength', restrictionTags: [],
      },
    ],
  },
  {
    dayIndex: 4,
    dayName: 'Friday',
    shortDay: 'Fri',
    focus: 'Back + Arms',
    sessionType: 'Upper-body hypertrophy',
    warmupFocus: '5–8 min easy cardio + shoulder/elbow warm-up',
    isRestOrRecovery: false,
    summaryNote: 'Use shoulder-friendly grips on pulldowns, chest support on rows, and clean arm reps.',
    exercises: [
      {
        movementId: 'fri-wide-pulldown', name: 'Lat Pulldown / Wide Pulldown', setsReps: '3 x 10', defaultSets: 3, defaultReps: 10,
        mainArea: 'Back', executionCue: 'Use a grip that is comfortable for shoulders.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'fri-machine-row', name: 'Machine Row', setsReps: '3 x 10-12', defaultSets: 3, defaultReps: 10,
        mainArea: 'Mid-back', executionCue: 'Chest-supported if available.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'fri-rear-delt-fly', name: 'Rear-delt Fly', setsReps: '3 x 15', defaultSets: 3, defaultReps: 15,
        mainArea: 'Rear delts', executionCue: 'No momentum.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'fri-ez-curl', name: 'EZ-bar Curl', setsReps: '3 x 10', defaultSets: 3, defaultReps: 10,
        mainArea: 'Biceps', executionCue: 'Controlled eccentric.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'fri-rope-pushdown', name: 'Rope Pushdown', setsReps: '3 x 12', defaultSets: 3, defaultReps: 12,
        mainArea: 'Triceps', executionCue: 'Spread rope slightly at bottom.',
        category: 'strength', restrictionTags: [],
      },
      {
        movementId: 'fri-hammer-curl', name: 'Hammer Curl', setsReps: '2 x 12', defaultSets: 2, defaultReps: 12,
        mainArea: 'Biceps/forearms', executionCue: 'Finish with clean reps, not swinging.',
        category: 'strength', restrictionTags: [],
      },
    ],
  },
  {
    dayIndex: 5,
    dayName: 'Saturday',
    shortDay: 'Sat',
    focus: 'Active recovery',
    sessionType: '30–45 min walk + optional easy swim/mobility',
    warmupFocus: 'Easy pace — recovery only, not a sixth hard workout',
    isRestOrRecovery: true,
    summaryNote: 'Walk 30–45 minutes at a comfortable pace. Optional easy swimming and 10–15 minutes of gentle mobility if it feels good.',
    exercises: [
      {
        movementId: 'sat-recovery-walk', name: 'Comfortable Recovery Walk', setsReps: '30–45 min', defaultSets: 1, defaultReps: 1,
        mainArea: 'Cardiovascular recovery', executionCue: 'Comfortable pace; optional easy swim instead.',
        category: 'mobility', defaultDurationMinutes: 35, restrictionTags: [],
      },
      {
        movementId: 'saturday-walk-mobility', name: 'Gentle Mobility Session', setsReps: '10–15 min', defaultSets: 1, defaultReps: 1,
        mainArea: 'Full body', executionCue: 'Only if it feels good; this is recovery, not a sixth hard workout.',
        category: 'mobility', defaultDurationMinutes: 12, restrictionTags: [],
      },
    ],
  },
  {
    dayIndex: 6,
    dayName: 'Sunday',
    shortDay: 'Sun',
    focus: 'Rest',
    sessionType: 'No required training',
    warmupFocus: 'Complete rest from structured training',
    isRestOrRecovery: true,
    summaryNote: 'Complete rest from structured training. Casual walking is fine.',
    exercises: [],
  },
];

function revise(day: number, index: number, change: Partial<PlannedExercise>): PlannedExercise {
  return { ...previousWorkoutPlan[day].exercises[index], ...change };
}

const revisedExercises: readonly (readonly PlannedExercise[])[] = [
  [
    revise(0, 0, { movementId: 'mon-machine-or-barbell-bench', name: 'Machine or barbell bench press', setsReps: '3 × 8–10', defaultSets: 3 }),
    revise(0, 1, { setsReps: '3 × 10' }),
    revise(0, 2, { name: 'Cable chest fly', setsReps: '2 × 12–15', defaultSets: 2 }),
    revise(0, 3, { movementId: 'mon-rope-pushdown', name: 'Triceps rope pushdown', setsReps: '3 × 10–12', defaultReps: 10 }),
  ],
  [
    revise(1, 0, { setsReps: '3 × 8–12', defaultSets: 3, defaultReps: 8 }),
    revise(1, 1, { setsReps: '3 × 10' }),
    revise(1, 2, { movementId: 'tue-chest-supported-db-row', name: 'Chest-supported dumbbell row', setsReps: '2 × 10', defaultSets: 2 }),
    revise(1, 3, { movementId: 'tue-db-biceps-curl', name: 'Dumbbell biceps curl', setsReps: '3 × 10–12' }),
    revise(1, 4, { setsReps: '2 × 12', defaultSets: 2 }),
  ],
  [
    revise(2, 0, { setsReps: '3 × 10–12' }),
    revise(2, 1, { movementId: 'wed-seated-leg-curl', name: 'Seated leg curl', setsReps: '3 × 10–12', defaultReps: 10 }),
    revise(2, 2, { setsReps: '3 × 10–12', defaultReps: 10 }),
    revise(2, 0, { movementId: 'wed-leg-extension', name: 'Leg extension', setsReps: '2 × 12', defaultSets: 2, defaultReps: 12,
      mainArea: 'Quadriceps', executionCue: 'Review current knee restrictions before selecting this movement.' }),
    revise(2, 3, { name: 'Standing calf raise', setsReps: '3 × 15' }),
    revise(2, 2, { movementId: 'wed-dead-bug', name: 'Dead bug', setsReps: '2 × 8 each side', defaultSets: 2, defaultReps: 8,
      mainArea: 'Core', executionCue: 'Keep ribs and pelvis steady as you move.' }),
  ],
  [
    revise(3, 0, { movementId: 'thu-incline-machine-press', name: 'Incline machine chest press', setsReps: '3 × 8–10', defaultSets: 3 }),
    revise(3, 1, { name: 'Seated dumbbell shoulder press', setsReps: '3 × 10' }),
    revise(3, 3, { movementId: 'thu-cable-chest-fly', name: 'Cable chest fly', setsReps: '2 × 12', defaultSets: 2 }),
    revise(3, 2, { name: 'Dumbbell lateral raise', setsReps: '3 × 12–15' }),
    revise(3, 4, { movementId: 'thu-reverse-pec-deck', name: 'Reverse pec deck', setsReps: '2 × 12–15', defaultSets: 2, defaultReps: 12 }),
  ],
  [
    revise(4, 0, { movementId: 'fri-neutral-pulldown', name: 'Neutral-grip lat pulldown', setsReps: '3 × 10' }),
    revise(4, 1, { setsReps: '3 × 10' }),
    revise(4, 3, { name: 'EZ-bar biceps curl', setsReps: '3 × 10' }),
    revise(4, 4, { name: 'Rope triceps pushdown', setsReps: '3 × 12' }),
    revise(4, 5, { setsReps: '2 × 12' }),
  ],
];

export const weeklyWorkoutPlan: readonly WorkoutDayPlan[] = previousWorkoutPlan.map((day, index) => ({
  ...day,
  ...(index === 0 ? { summaryNote: 'Start with your selected bench press variation and finish with rope pushdowns.' } : {}),
  exercises: revisedExercises[index] ?? day.exercises,
}));

export function planMovements(): Movement[] {
  const map = new Map<string, Movement>();
  for (const day of [...previousWorkoutPlan, ...weeklyWorkoutPlan]) {
    for (const ex of day.exercises) {
      map.set(ex.movementId, {
        id: ex.movementId,
        name: ex.name,
        category: ex.category,
        equipment: [],
        restrictionTags: [...ex.restrictionTags],
      });
    }
  }
  for (const mob of [morningMobility, ...mobilityProtocol]) {
    map.set(mob.id, {
      id: mob.id,
      name: mob.name,
      category: 'mobility',
      equipment: [],
      restrictionTags: [...mob.restrictionTags],
    });
  }
  return Array.from(map.values());
}

export function ensurePlanMovements(state: TrainingState): TrainingState {
  let next = state;
  for (const movement of planMovements()) {
    if (!Object.hasOwn(next.movements, movement.id)) {
      next = saveMovement(next, movement);
    }
  }
  return next;
}

export function weekdayPlanIndex(day: string): number {
  const date = new Date(`${day}T12:00:00`);
  if (!Number.isFinite(date.getTime())) return 0;
  return (date.getDay() + 6) % 7; // Monday = 0 .. Sunday = 6
}

export function latestMovementLog(state: TrainingState, movementId: string): { day: string; log: MovementLog } | null {
  const sessions = Object.values(state.sessions).sort((a, b) => b.day.localeCompare(a.day));
  for (const session of sessions) {
    const match = session.entries.find((entry) => entry.movementId === movementId);
    if (match) return { day: session.day, log: match };
  }
  return null;
}

export function mergeSessionEntry(
  existing: TrainingSession | undefined,
  sessionId: string,
  day: string,
  entry: MovementLog,
): TrainingSession {
  const entries = existing ? existing.entries.filter((item) => item.movementId !== entry.movementId) : [];
  return {
    id: existing?.id ?? sessionId,
    day,
    entries: [...entries, entry],
  };
}
