import { TodayDashboard } from '../src/features/today/TodayDashboard';
import { useToday } from '../src/features/today/useToday';

export default function Today() {
  return <TodayDashboard model={useToday()} />;
}
