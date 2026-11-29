import { useState } from 'react';
import { localDay } from '../../data/domain';
import { changeNutrition } from '../../data/feature-state';
import { useSession } from '../../data/session';
import {
  buildFoodRecord,
  calculateKitchenPortion,
  hasStockForRecipe,
  nextNutritionId,
  parseDecimal,
  recipeEstimatedNutrients,
  recipeRawMg,
  type FoodStateKind,
  type PortionMode,
} from './kitchen';
import {
  applyStockEvent,
  dailyNutrientEstimate,
  emptyNutrition,
  gramsToMg,
  saveFood,
  saveRecipe,
  type Ingredient,
  type Nutrients,
} from './model';

export interface CalculatedPortion {
  batchId: string;
  mg: number;
  estimated: Nutrients;
}

export function useKitchen() {
  const { value, error, change } = useSession();
  const nutrition = value?.nutrition ?? emptyNutrition;

  const [foodName, setFoodName] = useState('');
  const [foodSource, setFoodSource] = useState('Fictional label');
  const [foodState, setFoodState] = useState<FoodStateKind>('raw');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('0');
  const [fat, setFat] = useState('0');
  const [fiber, setFiber] = useState('0');

  const [receiveFoodId, setReceiveFoodId] = useState('');
  const [receiveGrams, setReceiveGrams] = useState('');
  const [receiveBestBy, setReceiveBestBy] = useState('');

  const [recipeName, setRecipeName] = useState('');
  const [draftFoodId, setDraftFoodId] = useState('');
  const [draftGrams, setDraftGrams] = useState('');
  const [draftIngredients, setDraftIngredients] = useState<Ingredient[]>([]);

  const [cookRecipeId, setCookRecipeId] = useState('');
  const [cookYieldGrams, setCookYieldGrams] = useState('');

  const [serveBatchId, setServeBatchId] = useState('');
  const [portionMode, setPortionMode] = useState<PortionMode>('energy');
  const [portionInput, setPortionInput] = useState('');
  const [calculatedPortion, setCalculatedPortion] = useState<CalculatedPortion | null>(null);
  const [servingDay, setServingDay] = useState(localDay);

  const [issue, setIssue] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const foodList = Object.values(nutrition.foods);
  const recipeList = Object.values(nutrition.recipes);
  const batchList = Object.values(nutrition.batches);
  const availableBatches = batchList.filter((batch) => batch.remainingMg > 0);

  const activeReceiveFoodId = receiveFoodId && Object.hasOwn(nutrition.foods, receiveFoodId)
    ? receiveFoodId : (foodList[0]?.id ?? '');
  const activeDraftFoodId = draftFoodId && Object.hasOwn(nutrition.foods, draftFoodId)
    ? draftFoodId : (foodList[0]?.id ?? '');
  const activeCookRecipeId = cookRecipeId && Object.hasOwn(nutrition.recipes, cookRecipeId)
    ? cookRecipeId : (recipeList[0]?.id ?? '');
  const activeServeBatchId = serveBatchId && Object.hasOwn(nutrition.batches, serveBatchId)
    && nutrition.batches[serveBatchId].remainingMg > 0
    ? serveBatchId : (availableBatches[0]?.id ?? '');

  async function perform(task: () => Promise<void>) {
    setIssue('');
    setNotice('');
    setBusy(true);
    try {
      await task();
    } catch (cause) {
      setIssue(cause instanceof Error ? cause.message : 'The kitchen update could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  function saveIngredient() {
    void perform(async () => {
      const food = buildFoodRecord({
        name: foodName,
        source: foodSource,
        foodState,
        energyKcal: kcal,
        proteinG: protein,
        carbohydrateG: carbs,
        fatG: fat,
        fiberG: fiber,
      });
      await change((state) => changeNutrition(state, (current) => saveFood(current, food)));
      setReceiveFoodId(food.id);
      if (!activeDraftFoodId) setDraftFoodId(food.id);
      setFoodName('');
      setKcal('');
      setProtein('');
      setCarbs('0');
      setFat('0');
      setFiber('0');
      setNotice(`Saved ingredient "${food.name}" locally.`);
    });
  }

  function receiveStock() {
    void perform(async () => {
      if (!activeReceiveFoodId) throw new Error('Save an ingredient before receiving stock.');
      const grams = parseDecimal(receiveGrams, 'received quantity in grams');
      const mg = gramsToMg(grams);
      const bestBy = receiveBestBy.trim();
      await change((state) => changeNutrition(state, (current) => applyStockEvent(current, {
        type: 'receive',
        id: nextNutritionId('receive'),
        foodId: activeReceiveFoodId,
        mg,
        ...(bestBy ? { bestBy } : {}),
      })));
      setReceiveGrams('');
      setReceiveBestBy('');
      setNotice(`Received ${grams} g of ${nutrition.foods[activeReceiveFoodId]?.name ?? 'ingredient'}.`);
    });
  }

  function addDraftIngredient() {
    setIssue('');
    setNotice('');
    try {
      if (!activeDraftFoodId) throw new Error('Save an ingredient first.');
      const grams = parseDecimal(draftGrams, 'ingredient quantity in grams');
      const mg = gramsToMg(grams);
      setDraftIngredients((items) => [...items, { foodId: activeDraftFoodId, mg }]);
      setDraftGrams('');
    } catch (cause) {
      setIssue(cause instanceof Error ? cause.message : 'Could not add ingredient.');
    }
  }

  function removeDraftIngredient(index: number) {
    setDraftIngredients((items) => items.filter((_, itemIndex) => itemIndex !== index));
  }

  function createRecipe() {
    void perform(async () => {
      const id = nextNutritionId('recipe');
      const name = recipeName.trim();
      await change((state) => changeNutrition(state, (current) =>
        saveRecipe(current, { id, name, ingredients: draftIngredients })));
      setCookRecipeId(id);
      setRecipeName('');
      setDraftIngredients([]);
      setDraftGrams('');
      setNotice(`Saved recipe "${name}" locally.`);
    });
  }

  function cookBatch() {
    void perform(async () => {
      if (!activeCookRecipeId) throw new Error('Save a recipe before cooking a batch.');
      const grams = parseDecimal(cookYieldGrams, 'measured cooked yield in grams');
      const yieldMg = gramsToMg(grams);
      const batchId = nextNutritionId('batch');
      await change((state) => changeNutrition(state, (current) => applyStockEvent(current, {
        type: 'cook',
        id: nextNutritionId('cook'),
        recipeId: activeCookRecipeId,
        batchId,
        yieldMg,
      })));
      setServeBatchId(batchId);
      setCalculatedPortion(null);
      setCookYieldGrams('');
      setNotice(`Recorded ${grams} g cooked batch and deducted raw ingredients from stock.`);
    });
  }

  function calculatePortion() {
    setIssue('');
    setNotice('');
    try {
      const batch = activeServeBatchId ? nutrition.batches[activeServeBatchId] : undefined;
      if (!batch) throw new Error('Cook a batch with remaining stock first.');
      const portion = calculateKitchenPortion(batch, portionMode, portionInput);
      setCalculatedPortion({ batchId: batch.id, mg: portion.mg, estimated: portion.estimated });
    } catch (cause) {
      setCalculatedPortion(null);
      setIssue(cause instanceof Error ? cause.message : 'Could not calculate portion.');
    }
  }

  function logPortion() {
    void perform(async () => {
      if (!calculatedPortion || calculatedPortion.batchId !== activeServeBatchId) {
        throw new Error('Calculate a portion for the selected batch first.');
      }
      const day = servingDay.trim();
      await change((state) => changeNutrition(state, (current) => applyStockEvent(current, {
        type: 'serve',
        id: nextNutritionId('serve'),
        batchId: calculatedPortion.batchId,
        mg: calculatedPortion.mg,
        ...(day ? { day } : {}),
      })));
      setCalculatedPortion(null);
      setPortionInput('');
      setNotice('Logged portion and updated remaining cooked batch balance.');
    });
  }

  function cancelServing(servingId: string) {
    void perform(async () => {
      await change((state) => changeNutrition(state, (current) => applyStockEvent(current, {
        type: 'correct-serving',
        id: nextNutritionId('correct'),
        servingId,
        mg: 0,
      })));
      setCalculatedPortion(null);
      setNotice('Cancelled logged serving and restored cooked batch balance.');
    });
  }

  let dailyTotals: Nutrients | null = null;
  const trimmedDay = servingDay.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedDay)) {
    try {
      dailyTotals = dailyNutrientEstimate(nutrition, trimmedDay);
    } catch {
      dailyTotals = null;
    }
  }

  const foods = foodList.map((food) => ({
    food,
    stockMg: Object.hasOwn(nutrition.stockMg, food.id) ? nutrition.stockMg[food.id] : 0,
  }));

  const recipes = recipeList.map((recipe) => ({
    recipe,
    totalRawMg: recipeRawMg(recipe),
    estimated: recipeEstimatedNutrients(nutrition, recipe),
    inStock: hasStockForRecipe(nutrition, recipe),
  }));

  const batches = batchList.map((batch) => ({
    batch,
    recipeName: nutrition.recipes[batch.recipeId]?.name ?? batch.recipeId,
  }));

  const servings = Object.entries(nutrition.servings)
    .filter(([, serving]) => serving.mg > 0)
    .map(([id, serving]) => {
      const batch = nutrition.batches[serving.batchId];
      const recipeTitle = batch ? (nutrition.recipes[batch.recipeId]?.name ?? batch.recipeId) : serving.batchId;
      const estimated = batch ? calculateKitchenPortion(
        { ...batch, remainingMg: batch.yieldMg },
        'weight',
        String(serving.mg / 1000),
      ).estimated : null;
      return { id, ...serving, recipeName: recipeTitle, estimated };
    });

  return {
    ready: Boolean(value),
    busy,
    error,
    issue,
    notice,
    foods,
    recipes,
    batches,
    availableBatches: batches.filter(({ batch }) => batch.remainingMg > 0),
    servings,
    dailyTotals,
    foodName, setFoodName,
    foodSource, setFoodSource,
    foodState, setFoodState,
    kcal, setKcal,
    protein, setProtein,
    carbs, setCarbs,
    fat, setFat,
    fiber, setFiber,
    saveIngredient,
    activeReceiveFoodId, setReceiveFoodId,
    receiveGrams, setReceiveGrams,
    receiveBestBy, setReceiveBestBy,
    receiveStock,
    recipeName, setRecipeName,
    activeDraftFoodId, setDraftFoodId,
    draftGrams, setDraftGrams,
    draftIngredients,
    addDraftIngredient,
    removeDraftIngredient,
    createRecipe,
    activeCookRecipeId, setCookRecipeId,
    cookYieldGrams, setCookYieldGrams,
    cookBatch,
    activeServeBatchId,
    selectServeBatch(batchId: string) { setServeBatchId(batchId); setCalculatedPortion(null); },
    portionMode,
    selectPortionMode(mode: PortionMode) { setPortionMode(mode); setCalculatedPortion(null); },
    portionInput,
    changePortionInput(text: string) { setPortionInput(text); setCalculatedPortion(null); },
    calculatedPortion,
    servingDay, setServingDay,
    calculatePortion,
    logPortion,
    cancelServing,
    foodById: nutrition.foods,
  };
}

export type KitchenModel = ReturnType<typeof useKitchen>;
