import { useState } from 'react';
import { estimateServingForEnergy, type CookedBatch } from '../nutrition/model';
import { previewWeek } from './model';
import { Panel, PanelTitle } from '../../ui/dashboard';
import { Button, Copy, Field } from '../../ui/system';
import { useTheme } from '../../ui/theme';

const sampleWeek = previewWeek('2026-01-05', {
  wake: '06:00', workStart: '09:00', workEnd: '17:00', bedtime: '22:30', commuteMinutes: 0,
});
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const sampleBatch: CookedBatch = {
  id: 'example-dal', recipeId: 'example-dal', yieldMg: 1000000, remainingMg: 1000000,
  estimatedTotal: { energyKcal: 1000, proteinG: 50, carbohydrateG: 150, fatG: 22, fiberG: 30 },
};

function BatchExample() {
  const { color } = useTheme();
  const [target, setTarget] = useState('300');
  const [result, setResult] = useState('');
  const [error, setError] = useState(false);

  function calculate() {
    try {
      const portion = estimateServingForEnergy(sampleBatch, Number(target));
      setResult(`${portion.mg / 1000} g cooked · approximately ${Math.round(portion.estimated.proteinG)} g protein`);
      setError(false);
    } catch (cause) {
      setResult((cause as Error).message);
      setError(true);
    }
  }

  return <Panel>
    <PanelTitle icon="food" badgeColor={color.stand}>Try the cooked portion calculator</PanelTitle>
    <Copy>Example batch only · 1,000 g cooked dal with an illustrative total of 1,000 kcal. Nothing is logged to your inventory.</Copy>
    <Field label="Example portion energy (kcal)" value={target} keyboardType="decimal-pad"
      onChangeText={(value) => { setTarget(value); setResult(''); }} />
    <Button label="Calculate example portion" onPress={calculate} />
    {result ? <Copy error={error}>{result}</Copy> : null}
  </Panel>;
}

export function StarterContent({ section }: { section: string }) {
  const { color } = useTheme();

  switch (section) {
    case 'kitchen':
      return <>
        <Panel>
          <PanelTitle icon="food" badgeColor={color.brand}>Starter recipe · Moong dal</PanelTitle>
          <Copy>Sample batch ingredients · 200 g dry split moong dal, 100 g onion, 150 g tomato, 10 g oil, water and spices to taste.</Copy>
          <Copy>Rinse the dal. Cook it in water until tender. Soften the onion and tomato in the measured oil, season, and stir into the dal. Weigh the finished batch before calculating a serving.</Copy>
        </Panel>
        <BatchExample />
      </>;
    case 'communication':
      return <Panel>
        <PanelTitle icon="voice" badgeColor={color.brand}>Speaking practice for the week</PanelTitle>
        {sampleWeek.map(({ blocks }, index) => <Copy key={days[index]}>{days[index]} · {blocks.find(({ kind }) => kind === 'practice')?.title}</Copy>)}
      </Panel>;
    case 'development':
      return <Panel>
        <PanelTitle icon="book" badgeColor={color.sleep}>Choose a practice for this week</PanelTitle>
        <Copy>Professional learning · explain a small retrieval experiment with fictional data and log one lesson.</Copy>
        <Copy>Reflection · write down one decision and what you might change next time.</Copy>
        <Copy>Personal presentation · prepare one outfit for a specific occasion.</Copy>
        <Copy>Creativity · choose guitar or dance practice and note a skill you want to repeat.</Copy>
      </Panel>;
    default:
      return null;
  }
}
