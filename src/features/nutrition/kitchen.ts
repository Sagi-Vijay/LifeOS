import {
  estimatePortion,
  estimateServingForEnergy,
  gramsToMg,
  type CookedBatch,
  type Food,
  type Nutrients,
  type NutritionState,
  type Recipe,
} from './model.ts';

export type FoodStateKind = Food['foodState'];
export type PortionMode = 'energy' | 'weight';

const nutrientKeys: (keyof Nutrients)[] = ['energyKcal', 'proteinG', 'carbohydrateG', 'fatG', 'fiberG'];

export function nextNutritionId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'item';
  const suffix = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanPrefix}-${suffix}`.slice(0, 120);
}

export function parseDecimal(value: string, label: string, options: { allowZero?: boolean } = {}): number {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`Enter ${label}.`);
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || (!options.allowZero && parsed === 0)) {
    throw new Error(`Enter a valid ${label}.`);
  }
  return parsed;
}

export function formatGrams(mg: number): string {
  const grams = Math.round(mg) / 1000;
  return `${Number.isInteger(grams) ? grams : Number(grams.toFixed(3))} g`;
}

function formatNumber(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatNutrients(nutrients: Nutrients): string {
  return [
    `${Math.round(nutrients.energyKcal)} kcal`,
    `${formatNumber(nutrients.proteinG)} g protein`,
    `${formatNumber(nutrients.carbohydrateG)} g carbs`,
    `${formatNumber(nutrients.fatG)} g fat`,
    `${formatNumber(nutrients.fiberG)} g fiber`,
  ].join(' · ');
}

export function buildFoodRecord(input: {
  id?: string;
  name: string;
  source: string;
  foodState: FoodStateKind;
  energyKcal: string;
  proteinG: string;
  carbohydrateG: string;
  fatG: string;
  fiberG: string;
}): Food {
  return {
    id: input.id ?? nextNutritionId('food'),
    name: input.name.trim(),
    source: input.source.trim(),
    foodState: input.foodState,
    per100g: {
      energyKcal: parseDecimal(input.energyKcal, 'energy per 100 g', { allowZero: true }),
      proteinG: parseDecimal(input.proteinG, 'protein per 100 g', { allowZero: true }),
      carbohydrateG: parseDecimal(input.carbohydrateG, 'carbs per 100 g', { allowZero: true }),
      fatG: parseDecimal(input.fatG, 'fat per 100 g', { allowZero: true }),
      fiberG: parseDecimal(input.fiberG, 'fiber per 100 g', { allowZero: true }),
    },
  };
}

export function recipeRawMg(recipe: Recipe): number {
  return recipe.ingredients.reduce((sum, item) => sum + item.mg, 0);
}

export function recipeEstimatedNutrients(state: NutritionState, recipe: Recipe): Nutrients {
  const total: Nutrients = { energyKcal: 0, proteinG: 0, carbohydrateG: 0, fatG: 0, fiberG: 0 };
  for (const ingredient of recipe.ingredients) {
    const food = Object.hasOwn(state.foods, ingredient.foodId) ? state.foods[ingredient.foodId] : undefined;
    if (!food) continue;
    for (const key of nutrientKeys) total[key] += food.per100g[key] * ingredient.mg / 100000;
  }
  return total;
}

export function hasStockForRecipe(state: NutritionState, recipe: Recipe): boolean {
  const required = new Map<string, number>();
  for (const ingredient of recipe.ingredients) {
    required.set(ingredient.foodId, (required.get(ingredient.foodId) ?? 0) + ingredient.mg);
  }
  for (const [foodId, neededMg] of required) {
    const available = Object.hasOwn(state.stockMg, foodId) ? state.stockMg[foodId] : 0;
    if (available < neededMg) return false;
  }
  return true;
}

export function calculateKitchenPortion(batch: CookedBatch, mode: PortionMode, rawInput: string) {
  if (mode === 'energy') {
    const targetKcal = parseDecimal(rawInput, 'target energy in kcal');
    return estimateServingForEnergy(batch, targetKcal);
  }
  const grams = parseDecimal(rawInput, 'portion weight in grams');
  const portion = estimatePortion(batch, gramsToMg(grams));
  if (portion.mg > batch.remainingMg) {
    throw new Error('The portion exceeds available cooked stock.');
  }
  return portion;
}
