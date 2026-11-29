import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyState, setActivityStatus } from '../src/data/domain.ts';
import { bmiEstimate, copyReviewedWeek, phaseForDay, previewWeek } from '../src/features/program/model.ts';

const prefs = { wake: '06:00', workStart: '09:00', workEnd: '17:00', bedtime: '22:30', commuteMinutes: 25 };

test('program preview crosses months and uses weekday and recovery templates', () => {
  const week = previewWeek('2026-11-29', prefs);
  assert.equal(week.length, 7);
  assert.equal(week[2].day, '2026-12-01');
  assert.equal(week[0].blocks.some(({ slot }) => slot === 'work'), false);
  assert.equal(week[1].blocks.find(({ slot }) => slot === 'departure')?.time, '08:35');
  assert.match(week[1].workout, /pending/);
  assert.ok(week.every(({ meals }) => meals.length === 4));
});

test('repeated schedule imports preserve completed activities and avoid duplicates', () => {
  const week = previewWeek('2026-11-29', prefs);
  const initial = copyReviewedWeek(emptyState, week);
  const completed = setActivityStatus(initial, initial.activities[0].id, 'completed');
  assert.deepEqual(copyReviewedWeek(completed, week), completed);
});

test('program validates dates and timing and uses confirmed numeric inputs for BMI', () => {
  assert.throws(() => previewWeek('2026-02-30', prefs));
  assert.throws(() => previewWeek('2026-11-29', { ...prefs, commuteMinutes: 181 }));
  assert.throws(() => previewWeek('2026-11-29', { ...prefs, bedtime: '17:25' }));
  assert.equal(phaseForDay(31), 'Consistency');
  assert.equal(phaseForDay(181), null);
  assert.equal(bmiEstimate(80, 180), 24.7);
  assert.throws(() => bmiEstimate(80, 0));
});
