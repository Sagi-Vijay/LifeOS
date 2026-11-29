import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { localDay } from '../../data/domain';
import { useSession } from '../../data/session';
import { DashboardAction, Label, Panel, PanelTitle, ProgressBar } from '../../ui/dashboard';
import { Button, Copy, styles } from '../../ui/system';
import { useTheme } from '../../ui/theme';
import { dailyNutrientEstimate, emptyNutrition } from './model';
import {
  dailyNutritionTimetable,
  dietDailyTargets,
  mealPrepRules,
  medicalSafetyCheckpoint,
  sevenDayFoodRotation,
  supplementSchedule,
  weeklyGroceryChecklist,
} from './plan';

const tabs = ['Timetable', 'Rotation', 'Supplements', 'Grocery & Safety'] as const;

export function NutritionWorkspace() {
  const router = useRouter();
  const { color } = useTheme();
  const { value } = useSession();
  const [tab, setTab] = useState<(typeof tabs)[number]>('Timetable');
  const today = localDay();
  const nutrition = value?.nutrition ?? emptyNutrition;
  const loggedToday = dailyNutrientEstimate(nutrition, today);
  const kcal = Math.round(loggedToday.energyKcal);
  const protein = Math.round(loggedToday.proteinG);

  return <View style={styles.stack}>
    <Panel>
      <PanelTitle icon="food" badgeColor={color.exercise}>30-Day Diet &amp; Targets · Today ({today})</PanelTitle>
      <Copy>Example timetable and nutrition targets for a fictional routine. Review personal targets with your nutrition professional.</Copy>

      <View style={local.progressGrid}>
        <View style={[local.metricCard, { backgroundColor: color.softNeutral }]}>
          <Label>Logged Energy</Label>
          <Text style={[local.bigNum, { color: color.ink }]}>{kcal} <Text style={{ fontSize: 13, color: color.muted }}>/ 2,300–2,500 kcal</Text></Text>
          <ProgressBar value={kcal / 2400} color={color.energy} />
        </View>
        <View style={[local.metricCard, { backgroundColor: color.softNeutral }]}>
          <Label>Logged Protein</Label>
          <Text style={[local.bigNum, { color: color.ink }]}>{protein} g <Text style={{ fontSize: 13, color: color.muted }}>/ 150–170 g</Text></Text>
          <ProgressBar value={protein / 160} color={color.exercise} />
        </View>
      </View>

      <View style={local.targetsGrid}>
        {dietDailyTargets.map((item) => (
          <View key={item.label} style={[local.targetTile, { backgroundColor: color.softNeutral }]}>
            <Label>{item.label}: {item.target}</Label>
            <Label muted>{item.note}</Label>
          </View>
        ))}
      </View>

      <DashboardAction label="Open Kitchen & Portion Calculator" icon="food" onPress={() => router.push('/sections/kitchen')} />
    </Panel>

    <View style={styles.row}>
      {tabs.map((item) => (
        <Button key={item} label={item} secondary={tab !== item} onPress={() => setTab(item)} />
      ))}
    </View>

    {tab === 'Timetable' && (
      <Panel>
        <PanelTitle icon="calendar" badgeColor={color.brand}>Exact Daily Timetable (6:30 AM–11:00 PM)</PanelTitle>
        {dailyNutritionTimetable.map((row) => (
          <View key={row.time} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
            <Label>{row.time} · {row.action}</Label>
            <Label muted>{row.plan}</Label>
          </View>
        ))}
      </Panel>
    )}

    {tab === 'Rotation' && <>
      <Panel>
        <PanelTitle icon="food" badgeColor={color.exercise}>Simple 7-Day Food Rotation</PanelTitle>
        {sevenDayFoodRotation.map((row) => (
          <View key={row.meal} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
            <Label>{row.meal}</Label>
            <Label muted>Mon / Wed / Fri / Sun: {row.groupA}</Label>
            <Label muted>Tue / Thu / Sat: {row.groupB}</Label>
          </View>
        ))}
      </Panel>
      <Panel>
        <PanelTitle icon="check" badgeColor={color.stand}>Meal-Prep &amp; Weekly Check Rules</PanelTitle>
        {mealPrepRules.map((rule) => (
          <View key={rule} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
            <Copy>{rule}</Copy>
          </View>
        ))}
      </Panel>
    </>}

    {tab === 'Supplements' && (
      <Panel>
        <PanelTitle icon="bell" badgeColor={color.energy}>Informational Supplement Schedule</PanelTitle>
        <Copy>Read-only examples without automated dosing reminders. Items highlighted in amber exceed standard daily upper limits or need label/lab verification.</Copy>
        {supplementSchedule.map((item) => (
          <View key={item.name} style={[
            local.rowItem,
            {
              backgroundColor: item.caution ? color.warningBg : color.softNeutral,
              borderColor: item.caution ? color.warningBorder : 'transparent',
              borderWidth: item.caution ? 1 : 0,
            },
          ]}>
            <Label>{item.name} · {item.when}</Label>
            <Text style={[local.bodyText, { color: item.caution ? color.warningText : color.muted }]}>{item.guidance}</Text>
          </View>
        ))}
      </Panel>
    )}

    {tab === 'Grocery & Safety' && <>
      <Panel>
        <PanelTitle icon="food" badgeColor={color.brand}>Weekly Grocery Checklist</PanelTitle>
        {weeklyGroceryChecklist.map((row) => (
          <View key={row.category} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
            <Label>{row.category}</Label>
            <Label muted>{row.items}</Label>
          </View>
        ))}
      </Panel>
      <Panel style={{ backgroundColor: color.warningBg, borderColor: color.warningBorder }}>
        <PanelTitle icon="bell" iconColor={color.energy}>Medical &amp; Safety Checkpoint</PanelTitle>
        <Text style={[local.bodyText, { color: color.warningText }]}>{medicalSafetyCheckpoint.summary}</Text>
        <Text style={[local.bodyText, { color: color.warningText, fontWeight: '600' }]}>{medicalSafetyCheckpoint.urgent}</Text>
        <Copy>{medicalSafetyCheckpoint.evidence}</Copy>
      </Panel>
    </>}
  </View>;
}

const local = StyleSheet.create({
  progressGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metricCard: { flexGrow: 1, flexBasis: 200, borderRadius: 14, padding: 12, gap: 6 },
  bigNum: { fontSize: 22, fontWeight: '700' },
  targetsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  targetTile: { flexGrow: 1, flexBasis: 170, borderRadius: 12, padding: 10, gap: 2 },
  rowItem: { borderRadius: 12, padding: 12, gap: 4 },
  bodyText: { fontSize: 14, lineHeight: 20 },
});
