import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addGoal, agenda, emptyState, fictionalState, planActivity, projectDay, setActivityStatus, updateGoal } from '../src/data/domain.ts';

test('activity is scheduled locally, sorted, and editable without duplication', () => {
  const day = '2026-11-29';
  let state = fictionalState(day);
  state = planActivity(state, { id: 'a', title: '  Practice  ', day, time: '07:15' });
  assert.equal(agenda(state, day)[0].title, 'Practice');
  state = setActivityStatus(state, 'a', 'completed');
  state = planActivity(state, { id: 'a', title: 'Practice', day: '2026-11-30', time: '17:15' });
  assert.equal(state.activities.filter((item) => item.id === 'a').length, 1);
  assert.equal(agenda(state, '2026-11-30')[0].status, 'completed');
});

test('rejects impossible dates, times and blank titles', () => {
  const item = { id: 'b', title: 'Practice', day: '2026-11-29', time: '12:00' };
  assert.throws(() => planActivity(emptyState, { ...item, day: '2026-02-29' }), /calendar date/);
  assert.throws(() => planActivity(emptyState, { ...item, time: '24:00' }), /24-hour/);
  assert.throws(() => planActivity(emptyState, { ...item, title: ' ' }), /title/);
});

test('goal increment and correction stay within the target', () => {
  const state = addGoal(emptyState, 'one', 'Practice', 3);
  assert.throws(() => addGoal(emptyState, 'one', 'Practice', 0), /target/);
  assert.equal(updateGoal(state, 'one', 9).goals[0].progress, 3);
  assert.equal(updateGoal(state, 'one', -9).goals[0].progress, 0);
});

test('Project 180 counts calendar days consistently across DST and caps the range', () => {
  assert.equal(projectDay('2026-03-08', '2026-03-09'), 2);
  assert.equal(projectDay('2026-03-08', '2026-03-07'), 0);
  assert.equal(projectDay('2026-03-08', '2027-03-08'), 180);
});
