import { useState } from 'react';
import { View } from 'react-native';
import { localDay } from '../src/data/domain';
import { useSession } from '../src/data/session';
import { copyReviewedWeek, phases, previewWeek, type ProgramDay } from '../src/features/program/model';
import { Page } from '../src/ui/Page';
import { Button, Card, Copy, Field, Section, styles } from '../src/ui/system';

export default function Program() {
  const { value, change } = useSession();
  const [date, setDate] = useState(localDay);
  const [wake, setWake] = useState('06:00');
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('17:00');
  const [bedtime, setBedtime] = useState('22:30');
  const [commute, setCommute] = useState('');
  const [week, setWeek] = useState<ProgramDay[]>([]);
  const [selected, setSelected] = useState(0);
  const [issue, setIssue] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  function generate() {
    setIssue(''); setNotice(''); setWeek([]); setSelected(0);
    try {
      if (!/^\d{1,3}$/.test(commute.trim())) throw new Error('Enter a one-way commute, or 0 for remote work.');
      setWeek(previewWeek(date.trim(), { wake, workStart, workEnd, bedtime, commuteMinutes: Number(commute) }));
    } catch (error) { setIssue((error as Error).message); }
  }

  function edit(set: (text: string) => void) {
    return (text: string) => { set(text); setWeek([]); setNotice(''); };
  }

  async function save() {
    setIssue(''); setNotice(''); setSaving(true);
    try {
      await change((current) => copyReviewedWeek(current, week));
      setNotice('Schedule copied to Today in the fictional workspace. Existing activities and edits were kept.');
    } catch (error) { setIssue((error as Error).message); }
    finally { setSaving(false); }
  }

  const day = week[selected];
  return <Page title="Your seven-day program" subtitle="Review an editable schedule, meal ideas and a Project 180 starting week.">
    <Card>
      <Section>Set your schedule</Section>
      <Copy>Personal profile intake is pending a storage privacy check. Use example times here. Preview values stay in memory until you copy the schedule to the fictional workspace.</Copy>
      <View style={styles.row}>
        <Field label="Start date (YYYY-MM-DD)" value={date} onChangeText={edit(setDate)} />
        <Field label="Wake time" value={wake} onChangeText={edit(setWake)} />
        <Field label="Work starts" value={workStart} onChangeText={edit(setWorkStart)} />
        <Field label="Work ends" value={workEnd} onChangeText={edit(setWorkEnd)} />
        <Field label="Bedtime" value={bedtime} onChangeText={edit(setBedtime)} />
        <Field label="One-way commute (minutes)" keyboardType="number-pad" value={commute} onChangeText={edit(setCommute)} />
      </View>
      <Button label="Preview seven days" onPress={generate} />
      {issue ? <Copy error>{issue}</Copy> : null}
      {notice ? <Copy>{notice}</Copy> : null}
    </Card>
    {day && <>
      <Card>
        <View style={styles.row}>
          {week.map((entry, index) => <Button key={entry.day} label={entry.day} secondary={selected !== index}
            onPress={() => setSelected(index)} />)}
        </View>
        <Section>{day.day}</Section>
        {day.blocks.map((block) => <Copy key={block.slot}>{block.time} · {block.title}</Copy>)}
        <Button label="Copy reviewed schedule to Today" disabled={saving || !value} onPress={() => void save()} />
      </Card>
      <Card>
        <Section>Training and recovery</Section>
        <Copy>{day.workout}</Copy>
        <Section>Meal ideas</Section>
        <Copy>Review allergies, dietary restrictions and ingredient availability before using these ideas.</Copy>
        {day.meals.map((meal, index) => <Copy key={meal}>{['Breakfast', 'Lunch', 'Snack', 'Dinner'][index]} · {meal}</Copy>)}
      </Card>
    </>}
    <Card>
      <Section>Project 180 phases</Section>
      {phases.map((phase, index) => <Copy key={phase}>Days {index * 30 + 1}–{(index + 1) * 30} · {phase}</Copy>)}
    </Card>
  </Page>;
}
