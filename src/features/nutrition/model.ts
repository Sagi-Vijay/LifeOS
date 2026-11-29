import { dayNumber } from '../../data/domain.ts';

export interface Nutrients {
  energyKcal: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
  fiberG: number;
}

export interface Food {
  id: string;
  name: string;
  source: string;
  foodState: 'raw' | 'as-sold' | 'cooked';
  per100g: Nutrients;
}

export type Ingredient = { foodId: string; mg: number };
export type Recipe = { id: string; name: string; ingredients: readonly Ingredient[] };
export type CookedBatch = { id: string; recipeId: string; yieldMg: number; remainingMg: number; estimatedTotal: Nutrients };
export type StockEvent =
  | { type: 'receive'; id: string; foodId: string; mg: number; costCents?: number; bestBy?: string }
  | { type: 'cook'; id: string; recipeId: string; batchId: string; yieldMg: number }
  | { type: 'serve'; id: string; batchId: string; mg: number; day?: string }
  | { type: 'correct-serving'; id: string; servingId: string; mg: number };

type Serving = { batchId: string; mg: number; day?: string };
export interface NutritionState {
  foods: Readonly<Record<string, Food>>;
  recipes: Readonly<Record<string, Recipe>>;
  stockMg: Readonly<Record<string, number>>;
  batches: Readonly<Record<string, CookedBatch>>;
  servings: Readonly<Record<string, Serving>>;
  events: Readonly<Record<string, StockEvent>>;
}

export const emptyNutrition: NutritionState = { foods: {}, recipes: {}, stockMg: {}, batches: {}, servings: {}, events: {} };
const nutrientKeys: (keyof Nutrients)[] = ['energyKcal', 'proteinG', 'carbohydrateG', 'fatG', 'fiberG'];
const zero: Nutrients = { energyKcal: 0, proteinG: 0, carbohydrateG: 0, fatG: 0, fiberG: 0 };

function checkId(id: string) {
  if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) throw new Error('Invalid record ID.');
}

function get<T>(records: Readonly<Record<string, T>>, id: string): T | undefined {
  return Object.hasOwn(records, id) ? records[id] : undefined;
}

function quantity(mg: number, min = 1) {
  if (!Number.isSafeInteger(mg) || mg < min) throw new Error('Enter a valid quantity.');
  return mg;
}

export function gramsToMg(grams: number) {
  const mg = Math.round(grams * 1000);
  if (Math.abs(grams * 1000 - mg) > 1e-6) throw new Error('Use at most three decimal places for grams.');
  return quantity(mg);
}

export function saveFood(state: NutritionState, food: Food): NutritionState {
  checkId(food.id);
  if (!food.name.trim() || !food.source.trim() || nutrientKeys.some((key) => !Number.isFinite(food.per100g[key]) || food.per100g[key] < 0)) {
    throw new Error('Enter a food name, source and valid nutrient estimates per 100 grams.');
  }
  return { ...state, foods: { ...state.foods, [food.id]: food } };
}

export function saveRecipe(state: NutritionState, recipe: Recipe): NutritionState {
  checkId(recipe.id);
  if (!recipe.name.trim() || !recipe.ingredients.length) throw new Error('A recipe needs a name and ingredients.');
  for (const ingredient of recipe.ingredients) {
    if (!get(state.foods, ingredient.foodId)) throw new Error('Unknown ingredient.');
    quantity(ingredient.mg);
  }
  return { ...state, recipes: { ...state.recipes, [recipe.id]: recipe } };
}

function amountNutrients(total: Nutrients, ratio: number): Nutrients {
  const scaled = { ...zero };
  for (const key of nutrientKeys) scaled[key] = total[key] * ratio;
  return scaled;
}

export function estimatePortion(batch: CookedBatch, mg: number) {
  quantity(mg);
  if (mg > batch.yieldMg) throw new Error('This portion exceeds the recorded batch yield.');
  return { mg, estimated: amountNutrients(batch.estimatedTotal, mg / batch.yieldMg) };
}

export function estimateServingForEnergy(batch: CookedBatch, targetKcal: number) {
  const totalKcal = batch.estimatedTotal.energyKcal;
  if (!Number.isFinite(targetKcal) || targetKcal <= 0 || !Number.isFinite(totalKcal) || totalKcal <= 0) {
    throw new Error('A positive energy target and batch energy estimate are required.');
  }
  const mg = Math.round(targetKcal / totalKcal * batch.yieldMg);
  if (mg > batch.remainingMg) throw new Error('The target exceeds the remaining cooked stock.');
  return estimatePortion(batch, mg);
}

export function applyStockEvent(state: NutritionState, event: StockEvent): NutritionState {
  checkId(event.id);
  const previous = get(state.events, event.id);
  if (previous) {
    const fields = new Set([...Object.keys(previous), ...Object.keys(event)] as (keyof StockEvent)[]);
    if (Array.from(fields).some((key) => previous[key] !== event[key])) {
      throw new Error('This operation ID was already used for a different action.');
    }
    return state;
  }
  const events = { ...state.events, [event.id]: event };
  if (event.type === 'receive') {
    if (!get(state.foods, event.foodId)) throw new Error('Unknown food.');
    if (event.costCents !== undefined) quantity(event.costCents, 0);
    if (event.bestBy !== undefined) dayNumber(event.bestBy);
    const mg = quantity(quantity(event.mg) + (get(state.stockMg, event.foodId) ?? 0));
    return { ...state, events, stockMg: { ...state.stockMg, [event.foodId]: mg } };
  }
  if (event.type === 'cook') {
    checkId(event.batchId);
    const recipe = get(state.recipes, event.recipeId);
    if (!recipe || get(state.batches, event.batchId)) throw new Error('Select a recipe and a new batch ID.');
    const yieldMg = quantity(event.yieldMg);
    const stockMg = { ...state.stockMg };
    const estimatedTotal = { ...zero };
    for (const ingredient of recipe.ingredients) {
      const available = get(stockMg, ingredient.foodId) ?? 0;
      if (available < ingredient.mg) throw new Error('There is insufficient stock for this recipe.');
      stockMg[ingredient.foodId] = available - ingredient.mg;
      const food = get(state.foods, ingredient.foodId)!;
      for (const key of nutrientKeys) estimatedTotal[key] += food.per100g[key] * ingredient.mg / 100000;
    }
    if (nutrientKeys.some((key) => !Number.isFinite(estimatedTotal[key]))) throw new Error('The estimated nutrient total is out of range.');
    const batch = { id: event.batchId, recipeId: recipe.id, yieldMg, remainingMg: yieldMg, estimatedTotal };
    return { ...state, events, stockMg, batches: { ...state.batches, [batch.id]: batch } };
  }
  if (event.type === 'serve' && event.day !== undefined) dayNumber(event.day);
  const servingId = event.type === 'serve' ? event.id : event.servingId;
  const serving = get(state.servings, servingId);
  const batchId = event.type === 'serve' ? event.batchId : serving?.batchId;
  const batch = batchId ? get(state.batches, batchId) : undefined;
  if (!batch) throw new Error('Select an existing cooked batch or serving.');
  const mg = quantity(event.mg, event.type === 'serve' ? 1 : 0);
  const remainingMg = batch.remainingMg + (serving?.mg ?? 0) - mg;
  if (remainingMg < 0) throw new Error('The portion exceeds available cooked stock.');
  const day = event.type === 'serve' ? event.day : serving?.day;
  return {
    ...state, events,
    batches: { ...state.batches, [batch.id]: { ...batch, remainingMg } },
    servings: { ...state.servings, [servingId]: { batchId: batch.id, mg, ...(day ? { day } : {}) } },
  };
}

export function dailyNutrientEstimate(state: NutritionState, day: string) {
  dayNumber(day);
  const total = { ...zero };
  for (const serving of Object.values(state.servings)) {
    if (serving.day !== day || serving.mg === 0) continue;
    const batch = get(state.batches, serving.batchId);
    if (!batch) throw new Error('A serving has no matching cooked batch.');
    const { estimated } = estimatePortion(batch, serving.mg);
    for (const key of nutrientKeys) total[key] += estimated[key];
  }
  return total;
}
