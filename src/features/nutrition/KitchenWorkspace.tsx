import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Panel, PanelTitle, Label } from '../../ui/dashboard';
import { Button, Copy, Field, styles } from '../../ui/system';
import { useTheme } from '../../ui/theme';
import { formatGrams, formatNutrients, type FoodStateKind } from './kitchen';
import type { KitchenModel } from './useKitchen';

const foodStates: FoodStateKind[] = ['raw', 'as-sold', 'cooked'];

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { color } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={({ pressed }) => [
      local.chip,
      { backgroundColor: selected ? color.brand : color.softNeutral },
      pressed && { opacity: 0.8 },
    ]}>
    <Text style={[local.chipText, { color: selected ? '#FFFFFF' : color.ink }]}>{label}</Text>
  </Pressable>;
}

export function KitchenWorkspace({ model }: { model: KitchenModel }) {
  const { color } = useTheme();
  const {
    ready, busy, error, issue, notice, foods, recipes, batches, availableBatches, servings, dailyTotals,
    foodName, setFoodName, foodSource, setFoodSource, foodState, setFoodState,
    kcal, setKcal, protein, setProtein, carbs, setCarbs, fat, setFat, fiber, setFiber, saveIngredient,
    activeReceiveFoodId, setReceiveFoodId, receiveGrams, setReceiveGrams, receiveBestBy, setReceiveBestBy, receiveStock,
    recipeName, setRecipeName, activeDraftFoodId, setDraftFoodId, draftGrams, setDraftGrams,
    draftIngredients, addDraftIngredient, removeDraftIngredient, createRecipe,
    activeCookRecipeId, setCookRecipeId, cookYieldGrams, setCookYieldGrams, cookBatch,
    activeServeBatchId, selectServeBatch, portionMode, selectPortionMode,
    portionInput, changePortionInput, calculatedPortion, servingDay, setServingDay,
    calculatePortion, logPortion, cancelServing, foodById,
  } = model;

  return <View style={styles.stack}>
    {(error || issue || notice) && <Copy error={Boolean(error || issue)}>{error || issue || notice}</Copy>}

    <Panel>
      <PanelTitle icon="food" badgeColor={color.exercise}>1. Ingredients &amp; raw stock</PanelTitle>
      <Copy>Local pantry persisted on this device. Receive stock in grams before cooking a recipe.</Copy>
      {foods.length === 0
        ? <Label muted>No ingredients saved yet.</Label>
        : <View style={local.list}>{foods.map(({ food, stockMg }) =>
          <View key={food.id} style={[local.item, { backgroundColor: color.softNeutral }]}>
            <Label>{food.name} · {formatGrams(stockMg)} in stock</Label>
            <Label muted>{food.foodState} · {formatNutrients(food.per100g)} per 100 g</Label>
          </View>)}</View>}

      <View style={[local.subsection, { borderTopColor: color.line }]}>
        <Label>Add fictional ingredient</Label>
        <View style={local.grid}>
          <View style={local.cell}><Field label="Ingredient name" value={foodName} onChangeText={setFoodName} placeholder="Fictional split moong dal" /></View>
          <View style={local.cell}><Field label="Nutrition source" value={foodSource} onChangeText={setFoodSource} placeholder="Fictional label" /></View>
        </View>
        <View style={styles.row}>
          {foodStates.map((item) => <Chip key={item} label={item} selected={foodState === item} onPress={() => setFoodState(item)} />)}
        </View>
        <View style={local.grid}>
          <View style={local.cell}><Field label="Energy (kcal / 100 g)" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" placeholder="350" /></View>
          <View style={local.cell}><Field label="Protein (g / 100 g)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="24" /></View>
          <View style={local.cell}><Field label="Carbs (g / 100 g)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" /></View>
          <View style={local.cell}><Field label="Fat (g / 100 g)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" /></View>
          <View style={local.cell}><Field label="Fiber (g / 100 g)" value={fiber} onChangeText={setFiber} keyboardType="decimal-pad" /></View>
        </View>
        <Button label="Save ingredient" disabled={!ready || busy} onPress={saveIngredient} />
      </View>

      {foods.length > 0 && <View style={[local.subsection, { borderTopColor: color.line }]}>
        <Label>Receive stock</Label>
        <View style={styles.row}>
          {foods.map(({ food }) => <Chip key={food.id} label={food.name}
            selected={activeReceiveFoodId === food.id} onPress={() => setReceiveFoodId(food.id)} />)}
        </View>
        <View style={local.grid}>
          <View style={local.cell}><Field label="Received quantity (g)" value={receiveGrams} onChangeText={setReceiveGrams} keyboardType="decimal-pad" placeholder="500" /></View>
          <View style={local.cell}><Field label="Best-by date (optional)" value={receiveBestBy} onChangeText={setReceiveBestBy} placeholder="YYYY-MM-DD" /></View>
        </View>
        <Button label="Receive stock" disabled={!ready || busy} onPress={receiveStock} />
      </View>}
    </Panel>

    <Panel>
      <PanelTitle icon="food" badgeColor={color.brand}>2. Recipes</PanelTitle>
      <Copy>Combine saved ingredients into a recipe using raw weights in grams.</Copy>
      {recipes.length === 0
        ? <Label muted>No recipes saved yet.</Label>
        : <View style={local.list}>{recipes.map(({ recipe, totalRawMg, estimated, inStock }) =>
          <View key={recipe.id} style={[local.item, { backgroundColor: color.softNeutral }]}>
            <Label>{recipe.name} · {formatGrams(totalRawMg)} raw · {inStock ? 'Stock ready' : 'Needs stock'}</Label>
            <Label muted>{recipe.ingredients.map((item) =>
              `${formatGrams(item.mg)} ${foodById[item.foodId]?.name ?? item.foodId}`).join(', ')}</Label>
            <Label muted>Batch estimate: {formatNutrients(estimated)}</Label>
          </View>)}</View>}

      {foods.length === 0
        ? <Label muted>Save at least one ingredient above to build a recipe.</Label>
        : <View style={[local.subsection, { borderTopColor: color.line }]}>
          <Field label="Recipe name" value={recipeName} onChangeText={setRecipeName} placeholder="Fictional moong dal" />
          <Label>Choose ingredient to add</Label>
          <View style={styles.row}>
            {foods.map(({ food }) => <Chip key={food.id} label={food.name}
              selected={activeDraftFoodId === food.id} onPress={() => setDraftFoodId(food.id)} />)}
          </View>
          <View style={local.grid}>
            <View style={local.cell}><Field label="Ingredient quantity (g)" value={draftGrams} onChangeText={setDraftGrams} keyboardType="decimal-pad" placeholder="200" /></View>
          </View>
          <Button label="Add ingredient" secondary disabled={!ready || busy} onPress={addDraftIngredient} />
          {draftIngredients.length > 0 && <View style={local.list}>
            {draftIngredients.map((item, index) => <View key={`${item.foodId}-${index}`}
              style={[styles.row, local.draftRow, { backgroundColor: color.softNeutral }]}>
              <Label>{foodById[item.foodId]?.name ?? item.foodId} · {formatGrams(item.mg)}</Label>
              <Button label="Remove" secondary onPress={() => removeDraftIngredient(index)} />
            </View>)}
          </View>}
          <Button label="Save recipe" disabled={!ready || busy} onPress={createRecipe} />
        </View>}
    </Panel>

    <Panel>
      <PanelTitle icon="food" badgeColor={color.energy}>3. Cook batch &amp; measured yield</PanelTitle>
      <Copy>Cooking deducts the recipe’s raw ingredients from stock and stores the measured cooked weight.</Copy>
      {batches.length === 0
        ? <Label muted>No cooked batches recorded yet.</Label>
        : <View style={local.list}>{batches.map(({ batch, recipeName: name }) =>
          <View key={batch.id} style={[local.item, { backgroundColor: color.softNeutral }]}>
            <Label>{name} · {formatGrams(batch.remainingMg)} remaining of {formatGrams(batch.yieldMg)} cooked</Label>
            <Label muted>Total batch nutrients: {formatNutrients(batch.estimatedTotal)}</Label>
          </View>)}</View>}

      {recipes.length === 0
        ? <Label muted>Save a recipe above before recording a cooked yield.</Label>
        : <View style={[local.subsection, { borderTopColor: color.line }]}>
          <Label>Select recipe to cook</Label>
          <View style={styles.row}>
            {recipes.map(({ recipe, inStock }) => <Chip key={recipe.id}
              label={`${recipe.name}${inStock ? '' : ' (low stock)'}`}
              selected={activeCookRecipeId === recipe.id} onPress={() => setCookRecipeId(recipe.id)} />)}
          </View>
          <Field label="Measured cooked yield (g)" value={cookYieldGrams} onChangeText={setCookYieldGrams} keyboardType="decimal-pad" placeholder="800" />
          <Button label="Record cooked batch" disabled={!ready || busy} onPress={cookBatch} />
        </View>}
    </Panel>

    <Panel>
      <PanelTitle icon="food" badgeColor={color.stand}>4. Cooked batch portion &amp; meal log</PanelTitle>
      <Copy>Calculate a serving from your local cooked batch, log it to a date, and track remaining cooked stock.</Copy>
      {availableBatches.length === 0
        ? <Label muted>No cooked batch with remaining stock is available.</Label>
        : <View style={[local.subsection, { borderTopColor: color.line }]}>
          <Label>Select cooked batch</Label>
          <View style={styles.row}>
            {availableBatches.map(({ batch, recipeName: name }) => <Chip key={batch.id}
              label={`${name} (${formatGrams(batch.remainingMg)} left)`}
              selected={activeServeBatchId === batch.id} onPress={() => selectServeBatch(batch.id)} />)}
          </View>
          <View style={styles.row}>
            <Button label="By target energy (kcal)" secondary={portionMode !== 'energy'} onPress={() => selectPortionMode('energy')} />
            <Button label="By cooked weight (g)" secondary={portionMode !== 'weight'} onPress={() => selectPortionMode('weight')} />
          </View>
          <Field label={portionMode === 'energy' ? 'Target energy (kcal)' : 'Portion weight (g)'}
            value={portionInput} onChangeText={changePortionInput} keyboardType="decimal-pad"
            placeholder={portionMode === 'energy' ? '250' : '200'} />
          <Button label="Calculate portion" disabled={!ready || busy} onPress={calculatePortion} />
          {calculatedPortion && <View style={[local.estimateBox, { backgroundColor: color.soft }]}>
            <Label>Calculated portion: {formatGrams(calculatedPortion.mg)} cooked</Label>
            <Label muted>{formatNutrients(calculatedPortion.estimated)}</Label>
          </View>}
          <Field label="Serving date (YYYY-MM-DD)" value={servingDay} onChangeText={setServingDay} placeholder="YYYY-MM-DD" />
          <Button label="Log portion" disabled={!ready || busy || !calculatedPortion} onPress={logPortion} />
        </View>}

      <View style={[local.subsection, { borderTopColor: color.line }]}>
        <Label>Daily nutrition estimate ({servingDay.trim() || 'enter date'})</Label>
        <Label muted>{dailyTotals ? formatNutrients(dailyTotals) : 'Enter a valid YYYY-MM-DD date to view daily totals.'}</Label>
        {servings.length === 0
          ? <Label muted>No portions logged yet.</Label>
          : <View style={local.list}>{servings.map((serving) =>
            <View key={serving.id} style={[styles.row, local.draftRow, { backgroundColor: color.softNeutral }]}>
              <View style={{ flex: 1, minWidth: 160, gap: 2 }}>
                <Label>{serving.recipeName} · {formatGrams(serving.mg)} cooked · {serving.day ?? 'Undated'}</Label>
                {serving.estimated && <Label muted>{formatNutrients(serving.estimated)}</Label>}
              </View>
              <Button label="Cancel serving" secondary disabled={busy} onPress={() => cancelServing(serving.id)} />
            </View>)}</View>}
      </View>
    </Panel>
  </View>;
}

const local = StyleSheet.create({
  subsection: { borderTopWidth: 1, paddingTop: 12, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { flexGrow: 1, flexBasis: 160, minWidth: 140 },
  list: { gap: 8 },
  item: { borderRadius: 12, padding: 12, gap: 3 },
  draftRow: { justifyContent: 'space-between', borderRadius: 12, padding: 12 },
  estimateBox: { borderRadius: 12, padding: 12, gap: 3 },
  chip: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, minHeight: 38, justifyContent: 'center' },
  chipText: { fontSize: 12, fontWeight: '600' },
});
