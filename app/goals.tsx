import { GoalsPrototype } from '../src/features/goals/GoalsPrototype';
import { useGoals } from '../src/features/goals/useGoals';

export default function Goals() {
  return <GoalsPrototype model={useGoals()} />;
}
