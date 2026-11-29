import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import type { Activity } from '../../data/domain';
import { ActivityRings, Banner, DashboardAction, Label, Panel, PanelTitle, ProgressBar } from '../../ui/dashboard';
import { Icon, type IconName } from '../../ui/Icon';
import { Button, Copy, Field, theme } from '../../ui/system';
import { useTheme } from '../../ui/theme';
import type { TodayModel } from './useToday';

const status = { planned: 'Planned', started: 'In progress', completed: 'Completed', skipped: 'Skipped' };

export function TodayDashboard({ model }: { model: TodayModel }) {
  const router = useRouter();
  const { color } = useTheme();
  const { today, week, dayInProject, workouts, loggedExercises, workoutPlan, calories, proteinGrams, next } = model;
  const wide = useWindowDimensions().width >= 920;
  const [editor, setEditor] = useState(false);
  const [selected, setSelected] = useState<string>();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.';
  const done = week.reduce((sum, item) => sum + item.done, 0);
  const total = week.reduce((sum, item) => sum + item.total, 0);
  const progress = model.entries.length ? model.complete / model.entries.length : 0;
  const exerciseRatio = workoutPlan.exercises.length
    ? Math.min(1, loggedExercises / workoutPlan.exercises.length)
    : (workouts > 0 ? 1 : 0);
  const nutritionRatio = calories !== null ? Math.min(1, calories / 2400) : 0;

  const dayLabel = /^\d{4}-\d{2}-\d{2}$/.test(model.day) && Number.isFinite(new Date(`${model.day}T12:00:00`).getTime())
    ? new Date(`${model.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : 'Choose a date';

  const metrics: { title: string; value: string; sub: string; icon: IconName; accent: string; route: '/sections/fitness' | '/sections/nutrition' | '/sections/recovery' }[] = [
    {
      title: 'Workout',
      value: workouts ? `${workouts} logged` : workoutPlan.focus,
      sub: workouts ? `${loggedExercises} movements logged` : workoutPlan.sessionType,
      icon: 'fitness',
      accent: color.move,
      route: '/sections/fitness',
    },
    {
      title: 'Nutrition',
      value: calories === null ? 'No log today' : `${calories} kcal est.`,
      sub: proteinGrams === null ? 'Target 150–170 g protein' : `${proteinGrams} g protein logged`,
      icon: 'food',
      accent: color.exercise,
      route: '/sections/nutrition',
    },
    {
      title: 'Recovery',
      value: '11:00 PM target',
      sub: '2.5–3.0 L fluids · 6:30 AM wake',
      icon: 'moon',
      accent: color.sleep,
      route: '/sections/recovery',
    },
  ];

  function openEditor(activity?: Activity) {
    if (activity) model.edit(activity);
    else model.cancelEdit();
    setEditor(true);
  }

  return <ScrollView style={{ backgroundColor: color.canvas }} contentContainerStyle={[s.content, wide && s.desktop]}>
    <Banner compact={!wide}>
      <Pressable accessibilityRole="button" accessibilityLabel="Change schedule date" onPress={() => openEditor()}
        style={[s.date, { backgroundColor: color.softNeutral }]}>
        <Icon name="calendar" size={16} color={color.brand} /><Label>{dayLabel}</Label>
      </Pressable>
      <Text accessibilityRole="header" style={[s.greeting, { color: color.ink }]}>{greeting}</Text>
      <Text style={[s.sub, { color: color.muted }]}>Summary · {workoutPlan.dayName}: {workoutPlan.focus}</Text>
    </Banner>

    <View style={[s.summary, wide && s.summaryWide]}>
      <Panel style={wide ? { flex: 1.45 } : { width: '100%' }}>
        <View style={s.summaryProgress}>
          <View style={{ gap: 4, flex: 1 }}>
            <Label>{model.day === today ? 'Today’s Progress' : 'Daily progress'}</Label>
            <Text style={[s.stat, { color: color.ink }]}>{Math.round(progress * 100)}%</Text>
            <Label muted>{model.complete} of {model.entries.length} activities</Label>
            <Label muted>Move · Training · Nutrition</Label>
          </View>
          <ActivityRings move={progress} exercise={exerciseRatio} stand={nutritionRatio} />
        </View>
      </Panel>
      {metrics.map((item) => (
        <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(item.route)}
          style={({ pressed }) => [{ flex: 1, minWidth: 140 }, pressed && { opacity: 0.85 }]}>
          <Panel style={{ flex: 1, padding: 13 }}>
            <View style={{ gap: 6 }}>
              <View style={[s.metricBadge, { backgroundColor: item.accent }]}>
                <Icon name={item.icon} size={16} color="#FFFFFF" />
              </View>
              <Label>{item.title}</Label>
              <Text style={[s.metric, { color: color.ink }]}>{item.value}</Text>
              <Label muted>{item.sub}</Label>
            </View>
          </Panel>
        </Pressable>
      ))}
      {wide && <Panel style={{ flex: 1 }}>
        <PanelTitle icon="target" badgeColor={color.brand}>Project 180</PanelTitle>
        <Label>{dayInProject === null ? 'Set a start date' : `Day ${dayInProject} of 180`}</Label>
        <ProgressBar value={(dayInProject ?? 0) / 180} color={color.brand} />
      </Panel>}
    </View>

    {(model.error || model.issue || model.notice) && !editor && <Copy error={Boolean(model.error || model.issue)}>
      {model.error || model.issue || model.notice}
    </Copy>}

    <View style={[s.columns, wide && s.columnsWide]}>
      <Panel style={wide ? { flex: 1.6 } : {}}>
        <View style={s.between}>
          <PanelTitle icon="calendar" badgeColor={color.move}>{model.day === today ? 'Today’s Schedule' : 'Daily Schedule'}</PanelTitle>
          <Pressable accessibilityRole="button" onPress={() => openEditor()}>
            <Text style={[s.link, { color: color.brand }]}>Add activity +</Text>
          </Pressable>
        </View>
        {!model.entries.length && <Label muted>{model.ready ? 'Nothing scheduled for this date.' : 'Opening local storage…'}</Label>}
        {model.entries.map((activity) => <View key={activity.id} style={{ gap: 5 }}>
          <View style={[s.timeline, activity.id === next?.id && { backgroundColor: color.soft, borderRadius: 12 }]}>
            <Text style={[s.time, { color: color.muted }]}>{activity.time}</Text>
            <View style={[s.dot, { borderColor: color.brand }, activity.status === 'completed' && { backgroundColor: color.exercise, borderColor: color.exercise }]}>
              {activity.status === 'completed' && <Icon name="check" size={11} color="#FFFFFF" />}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Label>{activity.title}</Label>
              <Label muted>{activity.id === next?.id && activity.status === 'planned' ? 'Up next' : status[activity.status]}</Label>
            </View>
            {activity.id === next?.id && activity.status === 'planned' && <Pressable accessibilityRole="button"
              accessibilityLabel={`Start ${activity.title}`} onPress={() => model.changeStatus(activity.id, 'started')}
              style={[s.play, { backgroundColor: color.brand }]}>
              <Icon name="play" size={17} color="#FFFFFF" />
            </Pressable>}
            <Pressable accessibilityRole="button" accessibilityLabel={`Actions for ${activity.title}`}
              accessibilityState={{ expanded: selected === activity.id }}
              onPress={() => setSelected(selected === activity.id ? undefined : activity.id)}
              style={s.more}><Icon name="more" size={18} color={color.muted} /></Pressable>
          </View>
          {selected === activity.id && <View style={s.context}>
            {activity.status === 'planned' && <Button label="Start" secondary disabled={model.busy} onPress={() => model.changeStatus(activity.id, 'started')} />}
            {activity.status === 'completed' || activity.status === 'skipped'
              ? <Button label="Reopen" secondary disabled={model.busy} onPress={() => model.changeStatus(activity.id, 'planned')} />
              : <>
                <Button label="Complete" disabled={model.busy} onPress={() => model.changeStatus(activity.id, 'completed')} />
                <Button label="Skip" secondary disabled={model.busy} onPress={() => model.changeStatus(activity.id, 'skipped')} />
              </>}
            <Button label="Edit" secondary disabled={model.busy} onPress={() => openEditor(activity)} />
          </View>}
        </View>)}
      </Panel>

      <Panel style={wide ? { flex: 1 } : {}}>
        <PanelTitle icon="target" badgeColor={color.brand}>Project 180</PanelTitle>
        <Label muted>Your 180-day transformation</Label>
        <Text style={[s.stat, { color: color.ink }]}>{dayInProject === null ? 'Ready to start' : `Day ${dayInProject} of 180`}</Text>
        <ProgressBar value={(dayInProject ?? 0) / 180} color={color.brand} />
        <View style={s.context}>
          {['Aesthetic', 'Mental', 'Physical'].map((item) => (
            <View key={item} style={[s.pill, { backgroundColor: color.softNeutral }]}><Label>{item}</Label></View>
          ))}
        </View>
        <DashboardAction label="Open Project 180" icon="arrow" subtle onPress={() => router.push('/goals')} />
      </Panel>

      <Panel style={wide ? { flex: 1 } : {}}>
        <PanelTitle icon="sparkle" badgeColor={color.sleep}>AI Companion</PanelTitle>
        <Label>Your day at a glance</Label>
        <Label muted>{next ? `Up next at ${next.time}: ${next.title}.` : 'No remaining activity is scheduled for this date.'}</Label>
        <DashboardAction label="Open Companion" icon="arrow" onPress={() => router.push('/sections/companion')} />
      </Panel>
    </View>

    <View style={[s.columns, wide && s.columnsWide]}>
      <Panel style={wide ? { flex: 1 } : {}}>
        <PanelTitle icon="add" badgeColor={color.stand}>Quick Actions</PanelTitle>
        <View style={s.context}>
          <DashboardAction label="Add activity" icon="add" subtle onPress={() => openEditor()} />
          <DashboardAction label="Fitness" icon="fitness" subtle onPress={() => router.push('/sections/fitness')} />
          <DashboardAction label="Kitchen" icon="food" subtle onPress={() => router.push('/sections/kitchen')} />
          {Platform.OS === 'android' && <DashboardAction label="Test a local reminder" icon="bell" subtle onPress={model.requestTestReminder} />}
        </View>
      </Panel>
      <Panel style={wide ? { flex: 1 } : {}}>
        <View style={s.between}>
          <PanelTitle icon="analytics" badgeColor={color.exercise}>This Week at a Glance</PanelTitle>
          <Label>{total ? `${Math.round(done / total * 100)}% complete` : 'No activity logs'}</Label>
        </View>
        <View accessibilityLabel={`Last seven days: ${done} of ${total} activities completed`} style={s.chart}>
          {week.map((item) => <View key={item.day} style={s.barGroup}
            accessible accessibilityLabel={`${item.label}: ${item.done} of ${item.total} activities completed`}>
            <View style={[s.barTrack, { backgroundColor: color.softNeutral }]}>
              <View style={[s.bar, { height: item.total ? `${item.done / item.total * 100}%` : '0%', backgroundColor: color.exercise }]} />
            </View>
            <Label muted>{item.label}</Label>
          </View>)}
        </View>
      </Panel>
    </View>

    <Modal visible={editor} transparent animationType="fade" onRequestClose={() => setEditor(false)}>
      <View style={s.scrim}>
        <Panel style={{ width: '100%', maxWidth: 460, padding: 22 }}>
          <PanelTitle icon="calendar" badgeColor={color.brand}>{model.editing ? 'Edit activity' : 'Schedule'}</PanelTitle>
          <Field label="Schedule date" value={model.day} onChangeText={model.setDay} placeholder="YYYY-MM-DD" />
          <Field label="Activity title" value={model.title} onChangeText={model.setTitle} maxLength={100} />
          <Field label="Time (24-hour)" value={model.time} onChangeText={model.setTime} placeholder="14:30" maxLength={5} />
          {(model.issue || model.notice) && <Copy error={Boolean(model.issue)}>{model.issue || model.notice}</Copy>}
          <Button label="Save activity" disabled={!model.ready || model.busy} onPress={model.save} />
          <Button label="Done" secondary onPress={() => { model.cancelEdit(); setEditor(false); }} />
        </Panel>
      </View>
    </Modal>
  </ScrollView>;
}

const s = StyleSheet.create({
  content: { padding: 14, gap: 14, width: '100%', maxWidth: 1450, alignSelf: 'center' },
  desktop: { padding: 24, gap: 16 },
  date: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    minHeight: 32,
    borderRadius: 10,
  },
  greeting: { fontFamily: theme.font.display, fontSize: 32, letterSpacing: -1.1 },
  sub: { fontFamily: theme.font.regular, fontSize: 14 },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  summaryWide: { flexWrap: 'nowrap', gap: 12 },
  summaryProgress: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  metricBadge: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  stat: { fontFamily: theme.font.display, fontSize: 24, letterSpacing: -0.7 },
  metric: { fontFamily: theme.font.strong, fontSize: 14 },
  columns: { gap: 14 },
  columnsWide: { flexDirection: 'row', alignItems: 'stretch' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  link: { fontFamily: theme.font.strong, fontSize: 13, paddingVertical: 8 },
  timeline: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, minHeight: 44 },
  time: { fontFamily: theme.font.strong, fontSize: 12, width: 40 },
  dot: { width: 16, height: 16, borderWidth: 1.5, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  play: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  more: { minWidth: 32, minHeight: 42, justifyContent: 'center', alignItems: 'center' },
  context: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, alignItems: 'flex-end' },
  barGroup: { alignItems: 'center', gap: 5, flex: 1 },
  barTrack: { height: 52, width: 16, borderRadius: 6, overflow: 'hidden', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6 },
  scrim: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,.45)', padding: 14 },
});
