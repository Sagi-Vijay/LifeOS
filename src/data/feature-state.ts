import type { LifeState } from './domain';
import { emptyNutrition, type NutritionState } from '../features/nutrition/model.ts';
import { emptyTraining, type TrainingState } from '../features/training/model.ts';

export function changeTraining(state: LifeState, update: (current: TrainingState) => TrainingState): LifeState {
  return { ...state, training: update(state.training ?? emptyTraining) };
}

export function changeNutrition(state: LifeState, update: (current: NutritionState) => NutritionState): LifeState {
  return { ...state, nutrition: update(state.nutrition ?? emptyNutrition) };
}
