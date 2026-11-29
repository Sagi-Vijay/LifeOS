import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fictionalState } from '../src/data/domain.ts';
import { changeTraining } from '../src/data/feature-state.ts';
import { createSnapshots, readSnapshot, writeSnapshot } from '../src/data/snapshot-sql.ts';
import {
  availableMovements,
  emptyTraining,
  saveTrainingSession,
  setRestriction,
  summarizeTrainingSession,
} from '../src/features/training/model.ts';
import {
  ensurePlanMovements,
  latestMovementLog,
  mergeSessionEntry,
  mobilityProtocol,
  morningMobility,
  morningMobilitySteps,
  weeklyWorkoutPlan,
  weekdayPlanIndex,
} from '../src/features/training/plan.ts';
import {
  dailyNutritionTimetable,
  dietDailyTargets,
  supplementSchedule,
} from '../src/features/nutrition/plan.ts';

test('30-day workout plan covers 7 days, seeds movements cleanly, and respects knee-conscious restriction', () => {
  assert.equal(weeklyWorkoutPlan.length, 7);
  assert.equal(weekdayPlanIndex('2026-11-30'), 0); // Monday
  assert.equal(weekdayPlanIndex('2026-12-06'), 6); // Sunday
  assert.equal(weeklyWorkoutPlan[2].focus, 'Legs + Core');
  assert.equal(weeklyWorkoutPlan[6].exercises.length, 0);
  assert.equal(mobilityProtocol.length, 4);
  assert.deepEqual(weeklyWorkoutPlan.slice(0, 5).map(({ exercises }) => exercises.length), [4, 5, 6, 5, 5]);
  assert.equal(weeklyWorkoutPlan[0].exercises[0].setsReps, '3 × 8–10');
  assert.equal(weeklyWorkoutPlan[2].exercises.at(-1)?.setsReps, '2 × 8 each side');
  assert.equal(morningMobility.defaultMinutes, 20);
  assert.equal(morningMobilitySteps.length, 7);

  const seeded = ensurePlanMovements(emptyTraining);
  assert.ok(Object.keys(seeded.movements).length >= 26);
  assert.equal(availableMovements(seeded, []).some(({ id }) => id === 'wed-leg-press'), true);

  const paused = setRestriction(seeded, {
    tag: 'knee-conscious',
    note: 'Pause on sharp knee pain',
    active: true,
  });
  assert.equal(availableMovements(paused, []).some(({ id }) => id === 'wed-leg-press'), false);
  assert.equal(availableMovements(paused, []).some(({ id }) => id === 'wed-leg-extension' || id === morningMobility.id), false);
});

test('workout and mobility logs merge per day, track double progression, and persist in SQLite', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lifeos-training-sqlite-'));
  const file = join(dir, 'training.db');
  let db: DatabaseSync | undefined;
  try {
    db = new DatabaseSync(file);
    db.exec(createSnapshots);
    const day = '2026-11-30';
    let app = fictionalState(day);
    app = changeTraining(app, (state) => {
      const seeded = ensurePlanMovements(state);
      const s1 = mergeSessionEntry(undefined, `session-${day}`, day, {
        movementId: 'mon-bench-press',
        status: 'completed',
        sets: [
          { reps: 8, loadKg: 50 },
          { reps: 8, loadKg: 50 },
          { reps: 8, loadKg: 50 },
          { reps: 8, loadKg: 50 },
        ],
      });
      const s2 = mergeSessionEntry(s1, `session-${day}`, day, {
        movementId: 'pre-workout-warmup',
        status: 'completed',
        durationSeconds: 420,
      });
      return saveTrainingSession(seeded, s2);
    });

    db.prepare(writeSnapshot).run(JSON.stringify(app));
    db.close();
    db = new DatabaseSync(file);
    const reloaded = JSON.parse(String(db.prepare(readSnapshot).get()?.payload));
    const latest = latestMovementLog(reloaded.training, 'mon-bench-press');
    assert.equal(latest?.day, day);
    assert.equal(latest?.log.status, 'completed');
    const summary = summarizeTrainingSession(reloaded.training.sessions[`session-${day}`]);
    assert.equal(summary.strengthSets, 4);
    assert.equal(summary.strengthReps, 32);
    assert.equal(summary.loggedLoadKgReps, 1600);
    assert.equal(summary.mobilitySeconds, 420);
  } finally {
    db?.close();
    await rm(dir, { recursive: true });
  }
});

test('30-day nutrition plan preserves targets, timetable, and supplement safety cautions', () => {
  assert.equal(dietDailyTargets.length, 6);
  assert.equal(dailyNutritionTimetable.length, 13);
  assert.equal(supplementSchedule.filter((item) => item.caution).length, 3);
  assert.ok(supplementSchedule.some((item) => item.name.includes('Zinc') && item.guidance.includes('40 mg/day')));
  assert.ok(supplementSchedule.some((item) => item.name.includes('Vitamin D3') && item.guidance.includes('4,000 IU/day')));
});
