import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { localDay } from '../../src/data/domain';
import { useSession } from '../../src/data/session';
import { buildCompanionContext, companionSummary } from '../../src/features/companion/context';
import { KitchenWorkspace } from '../../src/features/nutrition/KitchenWorkspace';
import { NutritionWorkspace } from '../../src/features/nutrition/NutritionWorkspace';
import { useKitchen } from '../../src/features/nutrition/useKitchen';
import { StarterContent } from '../../src/features/program/StarterContent';
import { FitnessWorkspace } from '../../src/features/training/FitnessWorkspace';
import { MobilityWorkspace } from '../../src/features/training/MobilityWorkspace';
import { useTraining } from '../../src/features/training/useTraining';
import { Banner, DashboardAction, Label, Panel, PanelTitle } from '../../src/ui/dashboard';
import { Icon, type IconName } from '../../src/ui/Icon';
import { Page } from '../../src/ui/Page';
import { Copy, Field, Heading } from '../../src/ui/system';
import { useTheme } from '../../src/ui/theme';

const sections: Record<string, { name: string; subtitle: string; icon: IconName; cards: readonly string[] }> = {
  fitness: { name: 'Fitness & Mobility', subtitle: '30-day strength plan, cues, and training log', icon: 'fitness', cards: ['Movements saved locally', 'Movement history', 'Restrictions'] },
  mobility: { name: 'Mobility & Stretching', subtitle: 'Pre-workout prep, recovery, and knee protection', icon: 'fitness', cards: ['Movement history', 'Restrictions'] },
  nutrition: { name: 'Nutrition & Kitchen', subtitle: '30-day targets, timetable, and supplement safety guide', icon: 'food', cards: ['Meal history', 'Recipes', 'Grocery inventory'] },
  kitchen: { name: 'Kitchen', subtitle: 'Local inventory, recipes, cooked batches, and example calculator', icon: 'food', cards: ['Grocery inventory', 'Recipes', 'Cooked batches'] },
  communication: { name: 'Communication', subtitle: 'Weekly speaking prompts and local records', icon: 'voice', cards: ['Speaking practice'] },
  development: { name: 'Personal Development', subtitle: 'Focused weekly reflection and learning', icon: 'book', cards: ['Reflection'] },
  recovery: { name: 'Recovery & Health', subtitle: 'Sleep window, hydration, and local health boundaries', icon: 'moon', cards: ['Sleep', 'Recovery', 'Private health records'] },
  analytics: { name: 'Progress & Analytics', subtitle: 'Local completion and 30-day trends', icon: 'analytics', cards: ['Activity completion', 'Goal progress'] },
  companion: { name: 'AI Companion', subtitle: 'Local grounded daily summary', icon: 'sparkle', cards: [] },
};

function KitchenSection() {
  const model = useKitchen();
  return <KitchenWorkspace model={model} />;
}

function FitnessSection() {
  const model = useTraining();
  return <FitnessWorkspace model={model} />;
}

function MobilitySection() {
  const model = useTraining();
  return <MobilityWorkspace model={model} />;
}

export default function SectionRoute() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const router = useRouter();
  const { color } = useTheme();
  const { value } = useSession();
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const spec = section && Object.hasOwn(sections, section) ? sections[section] : undefined;
  if (!spec) return <Page title="Section unavailable" subtitle="This destination is not part of the current build.">
    <DashboardAction label="Return to Today" icon="home" onPress={() => router.replace('/')} />
  </Page>;

  function displayCount(card: string) {
    if (!value) return 'Opening local storage…';
    switch (card) {
      case 'Activity completion': return `${value.activities.filter((entry) => entry.status === 'completed').length} of ${value.activities.length} activities completed`;
      case 'Goal progress': return `${value.goals.filter((goal) => goal.progress >= goal.target).length} of ${value.goals.length} goals reached`;
      case 'Movements saved locally': return `${Object.keys(value.training?.movements ?? {}).length || 29} plan movements ready`;
      case 'Movement history': return `${Object.keys(value.training?.sessions ?? {}).length} sessions on this device`;
      case 'Restrictions': return `${value.training?.restrictions.filter((item) => item.active).length ?? 0} active restrictions`;
      case 'Meal history': return `${Object.values(value.nutrition?.servings ?? {}).filter(({ mg }) => mg > 0).length} portions recorded`;
      case 'Recipes': return `${Object.keys(value.nutrition?.recipes ?? {}).length} recipes saved`;
      case 'Grocery inventory': return `${Object.values(value.nutrition?.stockMg ?? {}).filter((amount) => amount > 0).length} stocked ingredients`;
      case 'Cooked batches': return `${Object.values(value.nutrition?.batches ?? {}).filter(({ remainingMg }) => remainingMg > 0).length} batches available`;
      case 'Speaking practice': return `${value.practice?.filter(({ kind }) => kind === 'communication').length ?? 0} practice records`;
      case 'Reflection': return `${value.practice?.filter(({ kind }) => kind === 'reflection').length ?? 0} reflections`;
      case 'Sleep': return '11:00 PM–6:30 AM target (10:30 PM when fatigued)';
      case 'Recovery': return '2.5–3.0 L fluids/day · Saturday active recovery walk';
      default: return 'Stored separately in LifeOS-Private';
    }
  }

  async function summarize() {
    if (!value || !prompt.trim()) return;
    const context = buildCompanionContext(value, value.memoryEntries ?? [], prompt, localDay(), { scope: 'local' });
    const result = await companionSummary(prompt, context);
    setResponse(result.facts);
  }

  const badgeAccent = section === 'fitness' || section === 'mobility'
    ? color.move
    : section === 'nutrition' || section === 'kitchen'
      ? color.exercise
      : section === 'recovery'
        ? color.sleep
        : color.brand;

  return <Page key={section} title={spec.name} subtitle={spec.subtitle}>
    <Banner compact>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: badgeAccent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={spec.icon} size={22} color="#FFFFFF" />
        </View>
        <Heading>{spec.name}</Heading>
      </View>
    </Banner>
    {section === 'fitness' && <FitnessSection />}
    {section === 'mobility' && <MobilitySection />}
    {section === 'nutrition' && <NutritionWorkspace />}
    {section === 'kitchen' && <KitchenSection />}
    <StarterContent key={section} section={section} />
    {section === 'companion' ? <Panel>
      <PanelTitle icon="sparkle" badgeColor={color.sleep}>Local daily summary</PanelTitle>
      <Copy>Ask for a summary of today’s activities and goals. Generative AI and cloud sync are unavailable in this build.</Copy>
      <Field label="Message LifeOS" placeholder="How is today going?" value={prompt} onChangeText={setPrompt} maxLength={300} />
      <DashboardAction label="Get local summary" icon="arrow" onPress={() => void summarize()} />
      {response ? <Copy>{response}</Copy> : null}
    </Panel> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {spec.cards.map((card) => <Panel key={card} style={{ flexBasis: 220, flexGrow: 1 }}>
        <PanelTitle icon={spec.icon} badgeColor={badgeAccent}>{card}</PanelTitle>
        <Label muted>{displayCount(card)}</Label>
      </Panel>)}
    </View>}
    {section === 'analytics' && <DashboardAction label="View Project 180" icon="target" onPress={() => router.push('/goals')} />}
  </Page>;
}
