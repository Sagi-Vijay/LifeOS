import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fictionalState } from '../src/data/domain.ts';
import { changeNutrition } from '../src/data/feature-state.ts';
import { createSnapshots, readSnapshot, writeSnapshot } from '../src/data/snapshot-sql.ts';
import {
  buildFoodRecord,
  calculateKitchenPortion,
  formatGrams,
  formatNutrients,
  hasStockForRecipe,
  recipeEstimatedNutrients,
  recipeRawMg,
} from '../src/features/nutrition/kitchen.ts';
import {
  applyStockEvent,
  dailyNutrientEstimate,
  gramsToMg,
  saveFood,
  saveRecipe,
} from '../src/features/nutrition/model.ts';

test('kitchen helpers format weights, validate decimals, and check portion bounds', () => {
  const dal = buildFoodRecord({
    id: 'fictional-dal',
    name: 'Fictional split moong dal',
    source: 'Fictional label',
    foodState: 'raw',
    energyKcal: '350',
    proteinG: '24',
    carbohydrateG: '60',
    fatG: '1.5',
    fiberG: '16',
  });
  const oil = buildFoodRecord({
    id: 'fictional-oil',
    name: 'Fictional cooking oil',
    source: 'Fictional label',
    foodState: 'as-sold',
    energyKcal: '884',
    proteinG: '0',
    carbohydrateG: '0',
    fatG: '100',
    fiberG: '0',
  });
  assert.throws(() => buildFoodRecord({
    id: 'bad-energy',
    name: 'Missing energy',
    source: 'Fictional label',
    foodState: 'raw',
    energyKcal: '',
    proteinG: '1',
    carbohydrateG: '0',
    fatG: '0',
    fiberG: '0',
  }), /energy/);

  const day = '2026-11-29';
  let app = fictionalState(day);
  app = changeNutrition(app, (state) => saveFood(saveFood(state, dal), oil));
  app = changeNutrition(app, (state) => applyStockEvent(state, {
    type: 'receive', id: 'receive-dal', foodId: dal.id, mg: gramsToMg(500),
  }));
  app = changeNutrition(app, (state) => applyStockEvent(state, {
    type: 'receive', id: 'receive-oil', foodId: oil.id, mg: gramsToMg(50),
  }));
  app = changeNutrition(app, (state) => saveRecipe(state, {
    id: 'fictional-dal-recipe',
    name: 'Fictional moong dal',
    ingredients: [{ foodId: dal.id, mg: gramsToMg(200) }, { foodId: oil.id, mg: gramsToMg(10) }],
  }));

  const recipe = app.nutrition!.recipes['fictional-dal-recipe'];
  assert.equal(recipeRawMg(recipe), 210_000);
  assert.equal(hasStockForRecipe(app.nutrition!, recipe), true);
  assert.equal(Math.round(recipeEstimatedNutrients(app.nutrition!, recipe).energyKcal), 788);

  app = changeNutrition(app, (state) => applyStockEvent(state, {
    type: 'cook', id: 'cook-dal', recipeId: recipe.id, batchId: 'batch-1', yieldMg: gramsToMg(800),
  }));
  assert.equal(app.nutrition!.stockMg[dal.id], 300_000);
  assert.equal(app.nutrition!.stockMg[oil.id], 40_000);

  const batch = app.nutrition!.batches['batch-1'];
  const portion = calculateKitchenPortion(batch, 'weight', '200');
  assert.equal(portion.mg, 200_000);
  assert.equal(formatGrams(portion.mg), '200 g');
  assert.match(formatNutrients(portion.estimated), /197 kcal/);

  app = changeNutrition(app, (state) => applyStockEvent(state, {
    type: 'serve', id: 'serve-1', batchId: batch.id, mg: portion.mg, day,
  }));
  assert.equal(app.nutrition!.batches['batch-1'].remainingMg, 600_000);
  assert.equal(Math.round(dailyNutrientEstimate(app.nutrition!, day).energyKcal), 197);
  assert.throws(() => calculateKitchenPortion(app.nutrition!.batches['batch-1'], 'weight', '700'), /available cooked stock/);
});

test('kitchen raw and cooked balances persist across SQLite reopen', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lifeos-kitchen-sqlite-'));
  const file = join(dir, 'kitchen.db');
  let db: DatabaseSync | undefined;
  try {
    db = new DatabaseSync(file);
    db.exec(createSnapshots);
    const day = '2026-11-29';
    const oat = buildFoodRecord({
      id: 'fictional-oats',
      name: 'Fictional rolled oats',
      source: 'Fictional label',
      foodState: 'raw',
      energyKcal: '380',
      proteinG: '13',
      carbohydrateG: '67',
      fatG: '7',
      fiberG: '10',
    });
    let app = fictionalState(day);
    app = changeNutrition(app, (state) => saveFood(state, oat));
    app = changeNutrition(app, (state) => applyStockEvent(state, {
      type: 'receive', id: 'rec-oats', foodId: oat.id, mg: gramsToMg(400),
    }));
    app = changeNutrition(app, (state) => saveRecipe(state, {
      id: 'porridge', name: 'Fictional porridge', ingredients: [{ foodId: oat.id, mg: gramsToMg(100) }],
    }));
    app = changeNutrition(app, (state) => applyStockEvent(state, {
      type: 'cook', id: 'cook-porridge', recipeId: 'porridge', batchId: 'porridge-batch', yieldMg: gramsToMg(400),
    }));
    const portion = calculateKitchenPortion(app.nutrition!.batches['porridge-batch'], 'energy', '190');
    app = changeNutrition(app, (state) => applyStockEvent(state, {
      type: 'serve', id: 'serve-porridge', batchId: 'porridge-batch', mg: portion.mg, day,
    }));

    db.prepare(writeSnapshot).run(JSON.stringify(app));
    db.close();
    db = new DatabaseSync(file);
    const reloaded = JSON.parse(String(db.prepare(readSnapshot).get()?.payload));
    assert.equal(reloaded.nutrition.stockMg[oat.id], 300_000);
    assert.equal(reloaded.nutrition.batches['porridge-batch'].remainingMg, 200_000);
    assert.equal(reloaded.nutrition.servings['serve-porridge'].mg, 200_000);
  } finally {
    db?.close();
    await rm(dir, { recursive: true });
  }
});
