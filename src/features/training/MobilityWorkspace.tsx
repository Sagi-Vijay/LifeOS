import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DashboardAction, Label, Panel, PanelTitle } from '../../ui/dashboard';
import { Button, Copy, Field, styles } from '../../ui/system';
import { useTheme } from '../../ui/theme';
import { morningMobility, morningMobilitySteps, painAndRecoveryRule } from './plan';
import type { TrainingModel } from './useTraining';

export function MobilityWorkspace({ model }: { model: TrainingModel }) {
  const router = useRouter();
  const { color } = useTheme();
  const {
    ready, busy, error, issue, notice, sessionDate, setSessionDate,
    activeExerciseId, setActiveExerciseId, durationMinutes, setDurationMinutes,
    note, setNote, logStrengthOrMobility, isKneePaused, toggleKneeRestriction,
    movementAllowed, mobilityItems, sessions, summarize, training,
  } = model;

  return <View style={styles.stack}>
    {(error || issue || notice) && <Copy error={Boolean(error || issue)}>{error || issue || notice}</Copy>}

    <Panel>
      <PanelTitle icon="fitness" badgeColor={color.stand}>Morning mobility</PanelTitle>
      <Copy>Proposed start at 7:05 AM. Use the steps below and review any kneeling positions against your restrictions.</Copy>
      <Field label="Mobility log date (YYYY-MM-DD)" value={sessionDate} onChangeText={setSessionDate} placeholder="YYYY-MM-DD" />
      <DashboardAction label="Open 5-Day Workout Plan" icon="arrow" subtle onPress={() => router.push('/sections/fitness')} />
    </Panel>

    <Panel>
      <PanelTitle icon="play" badgeColor={color.exercise}>Mobility routines</PanelTitle>
      {[morningMobility, ...mobilityItems].map((item) => {
        const expanded = activeExerciseId === item.id;
        const available = movementAllowed(item.id);
        return <View key={item.id} style={[local.block, { backgroundColor: color.softNeutral, borderColor: expanded ? color.brand : color.line }]}>
          <View style={local.between}>
            <View style={{ flex: 1, gap: 3 }}>
              <Label>{item.name}</Label>
              <Label muted>{item.timing}</Label>
              <Copy>{item.purpose}</Copy>
            </View>
            <Button label={expanded ? 'Close' : 'Log'} secondary={!expanded} disabled={!available && !expanded} onPress={() => {
              if (expanded) setActiveExerciseId('');
              else {
                setActiveExerciseId(item.id);
                setDurationMinutes(String(item.defaultMinutes));
                setNote('');
              }
            }} />
          </View>
          {item.id === morningMobility.id && morningMobilitySteps.map(([name, amount, cue], index) =>
            <View key={name} style={local.rowItem}><Label>{index + 1}. {name} · {amount}</Label><Copy>{cue}</Copy></View>)}
          {!available && <Label muted>Paused by your current movement restriction.</Label>}
          {expanded && <View style={[local.editor, { borderTopColor: color.line }]}>
            <Field label="Duration (minutes)" value={durationMinutes} onChangeText={setDurationMinutes} keyboardType="decimal-pad" />
            <Field label="Mobility notes (optional)" value={note} onChangeText={setNote} placeholder="e.g., pain-free hip and shoulder prep" />
            <Button label={`Save ${item.name}`} disabled={!ready || busy || !available}
              onPress={() => logStrengthOrMobility(item.id, 'mobility', item.name)} />
          </View>}
        </View>;
      })}
    </Panel>

    <Panel style={{ backgroundColor: color.warningBg, borderColor: color.warningBorder }}>
      <PanelTitle icon="bell" iconColor={color.energy}>Knee-Conscious Protection &amp; Stop Rules</PanelTitle>
      <Text style={[local.warningBody, { color: color.warningText }]}>{painAndRecoveryRule}</Text>
      <Label>Status: {isKneePaused ? 'Knee-conscious hold ACTIVE' : 'No knee-conscious hold set'}</Label>
      <Button
        label={isKneePaused ? 'Clear knee-conscious hold' : 'Activate knee-conscious hold'}
        secondary={isKneePaused}
        disabled={!ready || busy}
        onPress={toggleKneeRestriction}
      />
    </Panel>

    <Panel>
      <PanelTitle icon="check" badgeColor={color.sleep}>Mobility &amp; Recovery History</PanelTitle>
      {sessions.filter((s) => summarize(s).mobilitySeconds > 0).length === 0 ? (
        <Label muted>No mobility or recovery blocks logged yet.</Label>
      ) : (
        sessions
          .filter((s) => summarize(s).mobilitySeconds > 0)
          .slice(0, 6)
          .map((session) => {
            const stats = summarize(session);
            return <View key={session.id} style={[local.rowItem, { backgroundColor: color.softNeutral }]}>
              <Label>{session.day} · {Math.round(stats.mobilitySeconds / 60)} min mobility</Label>
              <Label muted>
                {session.entries
                  .filter((entry) => entry.status === 'completed' && entry.durationSeconds)
                  .map((entry) => training.movements[entry.movementId]?.name ?? entry.movementId)
                  .join(', ')}
              </Label>
            </View>;
          })
      )}
    </Panel>
  </View>;
}

const local = StyleSheet.create({
  block: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  editor: { borderTopWidth: 1, paddingTop: 10, gap: 10 },
  rowItem: { borderRadius: 12, padding: 12, gap: 3 },
  warningBody: { fontSize: 14, lineHeight: 20 },
});
