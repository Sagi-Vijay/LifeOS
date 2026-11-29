import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Page } from '../../ui/Page';
import { Button, Copy, Field, styles, theme } from '../../ui/system';
import { Banner, Label, Panel, PanelTitle, ProgressBar } from '../../ui/dashboard';
import { useTheme } from '../../ui/theme';
import type { GoalsModel } from './useGoals';

const tabs = ['Overview', 'Objectives', 'Milestones'] as const;

export function GoalsPrototype({ model }: { model: GoalsModel }) {
  const { color } = useTheme();
  const {
    projectStart, elapsed, canCheckIn, objectives, logObjective, goals, ready, name, setName, target, setTarget,
    start, setStart, issue, error, busy, saveStart, adjustGoal, saveGoal,
  } = model;
  const [tab, setTab] = useState<(typeof tabs)[number]>('Overview');
  const [editingStart, setEditingStart] = useState(false);
  const compact = useWindowDimensions().width < 920;

  return <Page title="Project 180" subtitle="Your 180-day transformation">
    {(error || issue) && <Copy error>{error || issue}</Copy>}
    <Banner compact={compact}>
      <Text style={[decor.title, { color: color.ink }]}>
        {projectStart ? `Day ${elapsed} of 180` : 'Start your next chapter.'}
      </Text>
      <View style={{ maxWidth: 440 }}><ProgressBar value={(elapsed ?? 0) / 180} color={color.brand} /></View>
    </Banner>
    <View style={styles.row}>
      {tabs.map((item) => <Button key={item} label={item} secondary={tab !== item} onPress={() => setTab(item)} />)}
    </View>
    {tab === 'Overview' && <>
      <View style={styles.row}>{['Aesthetic', 'Mental', 'Physical'].map((group) =>
        <Panel key={group} style={{ flex: 1, minWidth: 96 }}>
          <PanelTitle icon="target" badgeColor={color.brand}>{group}</PanelTitle>
          <Label muted>{objectives.filter((item) => item.group === group && item.checkIns > 0).length} objectives checked in</Label>
        </Panel>)}</View>
      <Panel>
        <PanelTitle icon="calendar" badgeColor={color.move}>Project dates</PanelTitle>
        <Copy>{projectStart ? `Started ${projectStart}` : 'Set a start date to begin tracking the 180-day horizon.'}</Copy>
        {(!projectStart || editingStart) && <>
          <Field label="Start date" placeholder={projectStart ?? 'YYYY-MM-DD'} value={start} onChangeText={setStart} />
          <Button label="Set start date" disabled={!ready || busy} onPress={saveStart} />
        </>}
        {projectStart && !editingStart && <Button label="Change start date" secondary onPress={() => setEditingStart(true)} />}
      </Panel>
    </>}
    {tab === 'Objectives' && <Panel>
      <PanelTitle icon="target" badgeColor={color.exercise}>All 15 objectives</PanelTitle>
      {!projectStart && <Copy>Set a start date in Overview to track your objectives.</Copy>}
      {objectives.map(({ id, label, group, checkIns, checkedToday }) =>
        <View key={id} style={[styles.row, decor.objective, { borderTopColor: color.line }]}>
          <View style={{ flex: 1, minWidth: 130, gap: 4 }}><Label>{label}</Label><Label muted>{group} · {checkIns} check-ins</Label></View>
          <Button label={checkedToday ? 'Checked in today' : `Check in: ${label}`} secondary
            disabled={busy || checkedToday || !canCheckIn} onPress={() => logObjective(id)} />
        </View>)}
    </Panel>}
    {tab === 'Milestones' && <>
      <Panel>
        <PanelTitle icon="analytics" badgeColor={color.exercise}>Goal progress</PanelTitle>
        {goals.map((goal) => <View key={goal.id} style={{ gap: 8, paddingVertical: 5 }}>
          <Label>{goal.title} · {goal.progress} of {goal.target}</Label>
          <ProgressBar value={goal.progress / goal.target} color={color.exercise} />
          <View style={styles.row}>
            <Button label="Log progress" disabled={busy || goal.progress >= goal.target} onPress={() => adjustGoal(goal.id, 1)} />
            <Button label="Subtract one" secondary disabled={busy || goal.progress === 0} onPress={() => adjustGoal(goal.id, -1)} />
          </View>
        </View>)}
      </Panel>
      <Panel>
        <PanelTitle icon="add" badgeColor={color.brand}>Add a goal</PanelTitle>
        <Field label="Goal title" value={name} onChangeText={setName} maxLength={100} />
        <Field label="Target count" inputMode="numeric" value={target} onChangeText={setTarget} maxLength={4} />
        <Button label="Save goal" disabled={!ready || busy} onPress={saveGoal} />
      </Panel>
    </>}
  </Page>;
}

const decor = StyleSheet.create({
  title: { fontFamily: theme.font.display, fontSize: 28, letterSpacing: -0.6 },
  objective: { justifyContent: 'space-between', borderTopWidth: 1, paddingVertical: 10 },
});
