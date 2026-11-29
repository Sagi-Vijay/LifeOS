import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DashboardAction, Label, Panel, PanelTitle } from '../../ui/dashboard';
import { Button, Copy, Field, styles } from '../../ui/system';
import { useTheme } from '../../ui/theme';
import {
  doubleProgressionRule,
  painAndRecoveryRule,
  thirtyDayEvaluationRule,
  thirtyDayProgression,
  weeklyWorkoutPlan,
  workoutSequence,
} from './plan';
import type { TrainingModel } from './useTraining';

export function FitnessWorkspace({ model }: { model: TrainingModel }) {
  const router = useRouter();
  const { color } = useTheme();
  const {
    ready, busy, error, issue, notice, dayPlan, selectedDayIndex, setSelectedDayIndex,
    sessionDate, setSessionDate, activeExerciseId, setActiveExerciseId, selectExercise,
    setsCount, setSetsCount, repsCount, setRepsCount, loadKg, setLoadKg, durationMinutes, setDurationMinutes,
    note, setNote, logStrengthOrMobility, logStatusOnly, isKneePaused, toggleKneeRestriction,
    movementAllowed, existingDaySession, sessions, latestFor, summarize, training,
  } = model;

  return <View style={styles.stack}>
    {(error || issue || notice) && <Copy error={Boolean(error || issue)}>{error || issue || notice}</Copy>}

    <Panel>
      <PanelTitle icon="fitness" badgeColor={color.move}>Proposed weekly workout plan</PanelTitle>
      <Copy>Example Monday–Friday split, with Saturday recovery and Sunday rest. Review exercise tolerance and restrictions before following it. Logging records activities you already performed.</Copy>
      <DashboardAction label="Open 7:05 AM Mobility Routine" icon="arrow" subtle onPress={() => router.push('/sections/mobility')} />
      <View style={styles.row}>
        {weeklyWorkoutPlan.map((day) => {
          const selected = day.dayIndex === selectedDayIndex;
          return <Pressable key={day.dayName} accessibilityRole="button" accessibilityState={{ selected }}
            onPress={() => setSelectedDayIndex(day.dayIndex)}
            style={({ pressed }) => [
              local.dayChip,
              { backgroundColor: selected ? color.brand : color.softNeutral },
              pressed && { opacity: 0.8 },
            ]}>
            <Text style={[local.dayChipText, { color: selected ? '#FFFFFF' : color.ink }]}>{day.shortDay}</Text>
          </Pressable>;
        })}
      </View>

      <View style={[local.focusBox, { backgroundColor: color.softNeutral }]}>
        <Label>{dayPlan.dayName} · {dayPlan.focus}</Label>
        <Label muted>{dayPlan.sessionType}</Label>
        <Copy>{dayPlan.summaryNote}</Copy>
        <Label muted>Warm-up: {dayPlan.warmupFocus}</Label>
      </View>

      <Field label="Workout log date (YYYY-MM-DD)" value={sessionDate} onChangeText={setSessionDate} placeholder="YYYY-MM-DD" />
    </Panel>

    <Panel>
      <PanelTitle icon="calendar" badgeColor={color.brand}>
        {dayPlan.exercises.length ? `${dayPlan.dayName} Exercises & Log` : `${dayPlan.dayName} · Full Rest`}
      </PanelTitle>
      {dayPlan.exercises.length === 0 ? (
        <Copy>Complete rest from structured training today. Casual walking is fine; prioritize sleep and meal prep.</Copy>
      ) : (
        <View style={local.list}>
          {dayPlan.exercises.map((exercise) => {
            const allowed = movementAllowed(exercise.movementId);
            const prev = latestFor(exercise.movementId);
            const loggedToday = existingDaySession?.entries.find((entry) => entry.movementId === exercise.movementId);
            const expanded = activeExerciseId === exercise.movementId;

            return <View key={exercise.movementId} style={[local.exerciseCard, {
              backgroundColor: color.softNeutral,
              borderColor: expanded ? color.brand : color.line,
            }]}>
              <View style={local.between}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Label>{exercise.name} · {exercise.setsReps}</Label>
                  <Label muted>{exercise.mainArea} — {exercise.executionCue}</Label>
                  {!allowed && (
                    <Text style={[local.warningInline, { color: color.warningText }]}>
                      Knee-conscious hold active — pause if symptomatic
                    </Text>
                  )}
                  {prev && prev.log.status === 'completed' && (
                    <Label muted>
                      Last ({prev.day}): {prev.log.sets
                        ? `${prev.log.sets.length}×${prev.log.sets[0].reps} @ ${prev.log.sets[0].loadKg} kg`
                        : `${Math.round((prev.log.durationSeconds ?? 0) / 60)} min`}
                    </Label>
                  )}
                  {loggedToday && (
                    <Text style={[local.loggedTag, { color: color.exercise }]}>
                      Logged for {sessionDate}: {loggedToday.status}
                    </Text>
                  )}
                </View>
                <Button
                  label={expanded ? 'Close' : 'Log'}
                  secondary={!expanded}
                  onPress={() => expanded ? setActiveExerciseId('') : selectExercise(exercise)}
                />
              </View>

              {expanded && <View style={[local.editor, { borderTopColor: color.line }]}>
                {exercise.category === 'strength' ? (
                  <View style={local.grid}>
                    <View style={local.cell}><Field label="Working sets" value={setsCount} onChangeText={setSetsCount} keyboardType="number-pad" /></View>
                    <View style={local.cell}><Field label="Reps per set" value={repsCount} onChangeText={setRepsCount} keyboardType="number-pad" /></View>
                    <View style={local.cell}><Field label="Weight (kg)" value={loadKg} onChangeText={setLoadKg} keyboardType="decimal-pad" /></View>
                  </View>
                ) : (
                  <Field label="Duration (minutes)" value={durationMinutes} onChangeText={setDurationMinutes} keyboardType="decimal-pad" />
                )}
                <Field label="Session notes (optional)" value={note} onChangeText={setNote} placeholder="e.g., pain-free range, 2 RIR" />
                <View style={styles.row}>
                  <Button label={`Save ${exercise.name}`} disabled={!ready || busy}
                    onPress={() => logStrengthOrMobility(exercise.movementId, exercise.category, exercise.name)} />
                  <Button label="Skip" secondary disabled={!ready || busy}
                    onPress={() => logStatusOnly(exercise.movementId, 'skipped', exercise.name)} />
                  <Button label="Stop (pain/fatigue)" secondary disabled={!ready || busy}
                    onPress={() => logStatusOnly(exercise.movementId, 'stopped', exercise.name)} />
                </View>
              </View>}
            </View>;
          })}
        </View>
      )}
    </Panel>

    <Panel>
      <PanelTitle icon="play" badgeColor={color.stand}>Earlier workout timing · reference only</PanelTitle>
      {workoutSequence.map((step) => (
        <View key={step.time} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
          <Label>{step.time} · {step.title}</Label>
          <Label muted>{step.detail}</Label>
        </View>
      ))}
    </Panel>

    <Panel>
      <PanelTitle icon="analytics" badgeColor={color.exercise}>30-Day Progression &amp; Double Progression</PanelTitle>
      {thirtyDayProgression.map((item) => (
        <View key={item.week} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
          <Label>{item.week}</Label>
          <Label muted>{item.target}</Label>
        </View>
      ))}
      <Copy>{doubleProgressionRule}</Copy>
      <Copy>{thirtyDayEvaluationRule}</Copy>
    </Panel>

    <Panel style={{ backgroundColor: color.warningBg, borderColor: color.warningBorder }}>
      <PanelTitle icon="bell" iconColor={color.energy}>Pain &amp; Recovery Rules (Knee-Conscious)</PanelTitle>
      <Text style={[local.warningBody, { color: color.warningText }]}>{painAndRecoveryRule}</Text>
      <Button
        label={isKneePaused ? 'Clear knee-conscious hold' : 'Activate knee-conscious hold'}
        secondary={isKneePaused}
        disabled={!ready || busy}
        onPress={toggleKneeRestriction}
      />
    </Panel>

    <Panel>
      <PanelTitle icon="check" badgeColor={color.sleep}>Saved Training Log ({sessions.length} sessions)</PanelTitle>
      {sessions.length === 0 ? (
        <Label muted>No workout sessions logged yet. Open any exercise above and tap Log.</Label>
      ) : (
        sessions.slice(0, 6).map((session) => {
          const stats = summarize(session);
          return <View key={session.id} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
            <Label>{session.day} · {stats.completed} completed, {stats.skipped} skipped, {stats.stopped} stopped</Label>
            <Label muted>
              {stats.strengthSets} sets · {stats.strengthReps} reps · {Math.round(stats.loggedLoadKgReps)} kg·reps
              {stats.mobilitySeconds ? ` · ${Math.round(stats.mobilitySeconds / 60)} min mobility` : ''}
            </Label>
            <Label muted>
              {session.entries.map((entry) => training.movements[entry.movementId]?.name ?? entry.movementId).join(', ')}
            </Label>
          </View>;
        })
      )}
    </Panel>
  </View>;
}

const local = StyleSheet.create({
  dayChip: { borderRadius: 10, paddingHorizontal: 13, paddingVertical: 8, minHeight: 38, justifyContent: 'center' },
  dayChipText: { fontSize: 13, fontWeight: '600' },
  focusBox: { borderRadius: 14, padding: 14, gap: 4 },
  list: { gap: 10 },
  exerciseCard: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  editor: { borderTopWidth: 1, paddingTop: 10, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { flexGrow: 1, flexBasis: 110, minWidth: 100 },
  rowItem: { borderRadius: 12, padding: 12, gap: 3 },
  warningInline: { fontSize: 12, fontWeight: '600' },
  loggedTag: { fontSize: 12, fontWeight: '600' },
  warningBody: { fontSize: 14, lineHeight: 20 },
});
