export const dietDailyTargets = [
  { label: 'Calories', target: '2,300–2,500 kcal/day', note: 'Adjust after 2–3 weeks from weight and waist trend.' },
  { label: 'Protein', target: '150–170 g/day', note: '1.4–2.0 g/kg/day; aim for 20–40 g high-quality protein per feeding.' },
  { label: 'Fluids', target: '2.5–3.0 L/day', note: 'More with heavy sweating; generally aim for pale-yellow urine.' },
  { label: 'Fruit', target: '2 servings/day', note: 'Includes pre-workout banana and snack fruit.' },
  { label: 'Vegetables', target: '2–4 cups/day', note: 'Split across lunch and dinner.' },
  { label: 'Sleep', target: '11:00 PM–6:30 AM min.', note: '10:30 PM bedtime is better when recovery is poor.' },
] as const;

export const dailyNutritionTimetable = [
  { time: '6:30 AM', action: 'Wake + hydrate', plan: '400–500 mL plain water. Lemon is optional; added salt is not routinely needed.' },
  { time: '6:40 AM', action: 'Pre-workout', plan: '1 banana. Optional coffee/tea if tolerated. No supplement stack needed here.' },
  { time: '7:00–8:10 AM', action: 'Workout', plan: 'Resistance training. Sip water as needed.' },
  { time: '8:10 AM', action: 'Post-workout', plan: '1 scoop whey protein + creatine monohydrate 3–5 g in water.' },
  { time: '8:40 AM', action: 'Breakfast', plan: '3 whole eggs + 2 egg whites + 1/2–1 cup dry oats cooked + 1 fruit. Alternative: Greek yogurt + oats + fruit.' },
  { time: '1:00 PM', action: 'Lunch', plan: '150–200 g cooked chicken + 1–1.5 cups cooked rice + 1–2 cups vegetables + a small amount of olive oil/ghee.' },
  { time: '1:30 PM', action: 'Supplements', plan: 'Omega-3 with lunch per label. Follow the supplement safety schedule for D3, zinc, vitamin C, and multivitamin.' },
  { time: '2:00–2:30 PM', action: 'Pack work food', plan: 'Pack protein snack + dinner so you do not depend on late-night takeout.' },
  { time: '5:30–6:00 PM', action: 'Protein snack', plan: 'Choose 1: Greek yogurt + fruit; 2 boiled eggs + fruit; tuna packet + fruit; or whey shake if food is impractical.' },
  { time: '7:30–8:30 PM', action: 'Dinner', plan: '150–200 g chicken/fish OR paneer + 1–2 cups vegetables. Add 1/2–1 cup cooked rice if hungry or training recovery requires it.' },
  { time: '10:00 PM', action: 'Home', plan: 'Water if thirsty. Avoid turning this into a second dinner.' },
  { time: '10:15–10:30 PM', action: 'Night supplement', plan: 'Magnesium only according to the elemental-magnesium amount on the label; see safety caution.' },
  { time: '10:30–11:00 PM', action: 'Wind down', plan: 'No heavy meal. Optional warm milk if genuinely hungry. Aim to sleep by 11 PM.' },
] as const;

export const sevenDayFoodRotation = [
  {
    meal: 'Breakfast',
    groupA: 'Eggs + egg whites + oats + fruit',
    groupB: 'Greek yogurt + oats + fruit; add eggs if protein is low',
  },
  {
    meal: 'Lunch',
    groupA: 'Chicken + rice + vegetables',
    groupB: 'Chicken or fish + rice + vegetables',
  },
  {
    meal: 'Snack',
    groupA: 'Greek yogurt + fruit',
    groupB: 'Eggs/tuna + fruit',
  },
  {
    meal: 'Dinner',
    groupA: 'Chicken/fish + vegetables + optional rice',
    groupB: 'Paneer/fish + vegetables + optional rice',
  },
] as const;

export const mealPrepRules = [
  'Protein first: every main meal should contain a meaningful protein source.',
  'Batch cook: prepare chicken, rice, and vegetables for 2–3 days at a time and refrigerate safely.',
  'Do not fear carbohydrates: rice at dinner is allowed; total calorie intake matters more than an arbitrary evening carbohydrate ban.',
  'Do not crash diet: if energy, training performance, sleep, or mood deteriorates, the deficit may be too aggressive.',
  'Weekly check: weigh under similar morning conditions 3 times/week and use the weekly average; also measure waist once weekly.',
] as const;

export const supplementSchedule = [
  {
    name: 'Creatine monohydrate',
    when: '8:10 AM daily',
    caution: false,
    guidance: '3–5 g every day, including rest days. No loading phase required.',
  },
  {
    name: 'Whey protein',
    when: '8:10 AM training days',
    caution: false,
    guidance: '1 scoop post-workout. On rest days use only if needed to reach the daily protein target.',
  },
  {
    name: 'Omega-3',
    when: 'With lunch',
    caution: false,
    guidance: 'Use the serving on your bottle with food. Track EPA + DHA, not merely total fish oil mg.',
  },
  {
    name: 'Multivitamin',
    when: 'With breakfast',
    caution: false,
    guidance: 'Use the label serving. Do not double-dose; check whether it already contains vitamin D and zinc.',
  },
  {
    name: 'Vitamin D3 (125 mcg / 5,000 IU)',
    when: 'With a meal containing fat',
    caution: true,
    guidance: 'Caution: do NOT automatically use 5,000 IU every day long-term. Adult UL for routine intake is 4,000 IU/day. Obtain a 25-OH vitamin D blood test and clinician-guided dosing.',
  },
  {
    name: 'Zinc (50 mg)',
    when: 'With food only',
    caution: true,
    guidance: 'Caution: do NOT make this a daily long-term tablet. 50 mg exceeds the adult UL of 40 mg/day and chronic excess can impair copper status. Use only on clinician advice or replace with a lower-dose product.',
  },
  {
    name: 'Vitamin C (1,000 mg)',
    when: 'With breakfast or lunch',
    caution: false,
    guidance: 'Optional rather than essential if fruit/vegetable intake is good. Avoid treating high doses as a skin treatment; reduce or stop if GI upset occurs.',
  },
  {
    name: 'Magnesium',
    when: '10:15–10:30 PM',
    caution: true,
    guidance: 'Caution: check the label for ELEMENTAL magnesium. Do not exceed 350 mg/day from supplements unless a clinician recommends more (food magnesium does not count toward this supplement UL).',
  },
] as const;

export const weeklyGroceryChecklist = [
  { category: 'Protein', items: 'Chicken breast 2–2.5 kg; eggs 18–24; Greek yogurt; fish and/or paneer; tuna packets; whey protein' },
  { category: 'Carbohydrates', items: 'Rice; oats; bananas; 5–7 additional fruit servings' },
  { category: 'Vegetables', items: 'Frozen or fresh mixed vegetables, enough for at least 2 servings/day' },
  { category: 'Fats / extras', items: 'Olive oil or small amount of ghee; seasonings; optional milk' },
  { category: 'Supplements', items: 'Creatine, multivitamin, omega-3, vitamin D3, zinc, vitamin C, magnesium — follow the safety schedule' },
] as const;

export const medicalSafetyCheckpoint = {
  summary:
    'For persistent changes in energy or wellbeing, seek individual guidance from a qualified clinician.',
  urgent:
    'Do not wait on a diet plan for urgent symptoms: chest pain, fainting, severe shortness of breath, rapidly worsening swelling, severe weakness, or any acute/worsening symptom warrants prompt medical evaluation.',
  evidence:
    'References: NIH Office of Dietary Supplements fact sheets (adult ULs: 4,000 IU/day vitamin D, 40 mg/day zinc, 350 mg/day supplemental magnesium) and ISSN position stands on protein (1.4–2.0 g/kg/day) and creatine (3–5 g/day).',
} as const;
