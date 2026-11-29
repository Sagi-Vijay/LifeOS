import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fictionalState } from '../src/data/domain.ts';
import { createSnapshots, readSnapshot, writeSnapshot } from '../src/data/snapshot-sql.ts';
import { changeNutrition, changeTraining } from '../src/data/feature-state.ts';
import { emptyTraining, saveMovement, setRestriction, availableMovements, saveTrainingSession, summarizeTrainingSession } from '../src/features/training/model.ts';
import { emptyNutrition, saveFood, saveRecipe, applyStockEvent, estimatePortion, estimateServingForEnergy, gramsToMg } from '../src/features/nutrition/model.ts';
import { enqueue, flushQueue, prepareOperation, type ShareCandidate } from '../src/data/sync/queue.ts';
import { forgetMemory, relevantMemory, saveLocalMemory, type Memory } from '../src/features/companion/memory.ts';
import { activityNotices, selectNotices, needsScheduleConfirmation, type Notice } from '../src/features/notifications/policy.ts';

const movement = { id: 'exercise', name: 'Fictional exercise', category: 'strength' as const, equipment: ['band'], restrictionTags: ['owner-hold'] };
const stretch = { id: 'mobility', name: 'Fictional mobility', category: 'mobility' as const, equipment: [], restrictionTags: [] };
const food = { id: 'demo-food', name: 'Fictional ingredient', source: 'Synthetic fixture', foodState: 'raw' as const,
  per100g: { energyKcal: 200, proteinG: 10, carbohydrateG: 20, fatG: 5, fiberG: 3 } };
const receive = { type: 'receive' as const, id: 'receipt', foodId: food.id, mg: 200_000 };
const recipe = { id: 'recipe', name: 'Fictional recipe', ingredients: [{ foodId: food.id, mg: 60_000 }, { foodId: food.id, mg: 40_000 }] };
const cook = { type: 'cook' as const, id: 'cook', recipeId: recipe.id, batchId: 'batch', yieldMg: 80_000 };

function groceryFixture() {
  return saveRecipe(applyStockEvent(saveFood(emptyNutrition, food), receive), recipe);
}

test('training respects equipment and active restrictions while retaining actual history', () => {
  const state = saveMovement(saveMovement(emptyTraining, movement), stretch);
  assert.deepEqual(availableMovements(state, []).map(({ id }) => id), ['mobility']);
  const limited = setRestriction(state, { tag: 'owner-hold', note: 'Fictional hold', active: true });
  assert.deepEqual(availableMovements(limited, ['band']).map(({ id }) => id), ['mobility']);
  const session = { id: 'session', day: '2026-11-29', entries: [
    { movementId: 'exercise', status: 'stopped' as const },
    { movementId: 'mobility', status: 'completed' as const, durationSeconds: 30 },
  ] };
  assert.deepEqual(saveTrainingSession(limited, session).sessions.session, session);
  assert.deepEqual(summarizeTrainingSession({ ...session, entries: [...session.entries,
    { movementId: 'exercise', status: 'completed', sets: [{ reps: 8, loadKg: 5 }] },
  ] }), { completed: 2, skipped: 0, stopped: 1, strengthSets: 1, strengthReps: 8,
    loggedLoadKgReps: 40, mobilitySeconds: 30 });
  assert.throws(() => saveTrainingSession(limited, { ...session, entries: [
    { movementId: 'exercise', status: 'completed', sets: [{ reps: 0, loadKg: 0 }] },
  ] }), /positive rep/);
});

test('cooking deducts raw stock atomically and portion estimates use measured cooked yield', () => {
  const initial = groceryFixture();
  const cooked = applyStockEvent(initial, cook);
  assert.equal(cooked.stockMg[food.id], 100_000);
  assert.equal(estimatePortion(cooked.batches.batch, gramsToMg(20)).estimated.energyKcal, 50);
  assert.equal(estimatePortion(cooked.batches.batch, 20_000).estimated.proteinG, 2.5);
  assert.equal(estimateServingForEnergy(cooked.batches.batch, 50).mg, 20_000);
  assert.throws(() => estimateServingForEnergy(cooked.batches.batch, 300), /remaining/);
  assert.equal(applyStockEvent(cooked, cook), cooked);
  assert.throws(() => applyStockEvent(initial, { ...cook, yieldMg: 0 }), /quantity/);
  const low = { ...initial, stockMg: { [food.id]: 90_000 } };
  assert.throws(() => applyStockEvent(low, cook), /insufficient/);
  assert.equal(low.stockMg[food.id], 90_000);
  assert.equal(Object.keys(low.batches).length, 0);
});

test('serving corrections replace the previous quantity and retry cannot subtract twice', () => {
  const cooked = applyStockEvent(groceryFixture(), cook);
  const serve = { type: 'serve' as const, id: 'serve', batchId: 'batch', mg: 20_000 };
  const served = applyStockEvent(cooked, serve);
  assert.equal(applyStockEvent(served, serve), served);
  assert.throws(() => applyStockEvent(served, { ...serve, mg: 10_000 }), /already used/);
  const correct = { type: 'correct-serving' as const, id: 'correction', servingId: 'serve', mg: 15_000 };
  const corrected = applyStockEvent(served, correct);
  assert.equal(corrected.batches.batch.remainingMg, 65_000);
  assert.equal(applyStockEvent(corrected, correct), corrected);
  assert.throws(() => applyStockEvent(corrected, { ...serve, id: 'too-large', mg: 90_000 }), /available/);
});

test('existing snapshots reopen and feature records persist using the actual SQLite statements', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lifeos-fictional-sqlite-'));
  const file = join(dir, 'test.db');
  let db: DatabaseSync | undefined;
  try {
    db = new DatabaseSync(file);
    db.exec(createSnapshots);
    const original = fictionalState('2026-11-29');
    db.prepare(writeSnapshot).run(JSON.stringify(original));
    const withTraining = changeTraining(original, (state) => saveMovement(state, movement));
    const { recordObjectiveCheckIn } = await import('../src/features/project180/objectives.ts');
    const projectStart = '2026-11-29';
    const withObjective = { ...withTraining, projectStart,
      projectCheckIns: recordObjectiveCheckIn([], { objectiveId: 'mobility', day: projectStart }, projectStart) };
    const extended = changeNutrition(withObjective, () => applyStockEvent(groceryFixture(), cook));
    db.prepare(writeSnapshot).run(JSON.stringify(extended));
    db.close();
    db = new DatabaseSync(file);
    const payload = db.prepare(readSnapshot).get()?.payload;
    assert.equal(typeof payload, 'string');
    assert.deepEqual(JSON.parse(String(payload)), extended);
    assert.deepEqual(extended.activities, original.activities);
  } finally {
    db?.close();
    await rm(dir, { recursive: true });
  }
});

test('outbox gates sharing and preserves conflicts and interrupted writes', async () => {
  const kinds = new Set(['activity'] as const);
  const candidate: ShareCandidate = { operationId: 'one', recordId: 'a', kind: 'activity',
    baseRevision: 0, mutation: { type: 'delete' }, policy: 'authorized' };
  assert.equal(prepareOperation({ ...candidate, policy: 'local-only' }, kinds), null);
  assert.equal(prepareOperation({ ...candidate, kind: 'memory' }, kinds), null);
  const first = prepareOperation(candidate, kinds)!;
  const second = { ...first, operationId: 'two' };
  const third = { ...first, operationId: 'three', recordId: 'b' };
  const queue = enqueue(enqueue(enqueue([], first), second), third);
  assert.equal(enqueue(queue, first), queue);
  const calls: string[] = [];
  const attempt = await flushQueue(queue, { async push(operation) {
    calls.push(operation.operationId);
    if (operation.recordId === 'b') throw new Error('Offline');
    return { status: 'conflict', revision: 2, remote: {} };
  } }, kinds);
  assert.deepEqual(calls, ['one', 'three']);
  assert.deepEqual(attempt.remaining, queue);
  assert.equal(attempt.conflicts.length, 1);
  assert.equal(attempt.interrupted, true);
  assert.deepEqual(await flushQueue([first], {
    async push() { return { status: 'duplicate', revision: 2 }; },
  }, kinds), { remaining: [], conflicts: [], interrupted: false });
});

test('companion retrieval excludes expired or unauthorized memory and retains provenance', () => {
  const shared: Memory = { id: 'a', kind: 'preference', summary: 'Fictional evening practice',
    sourceRecordId: 'record', observedDay: '2026-11-20', approved: true, sharing: 'authorized' };
  const records: Memory[] = [shared, { ...shared, id: 'b', sharing: 'local-only' },
    { ...shared, id: 'c', approved: false }, { ...shared, id: 'd', expiresDay: '2026-11-28' }];
  assert.deepEqual(relevantMemory(records, 'practice', '2026-11-29', 'shared'), [shared]);
  assert.deepEqual(relevantMemory(records, 'practice', '2026-11-29', 'local').map(({ id }) => id), ['a', 'b']);
  const pending = saveLocalMemory(records, { ...shared, id: 'pending' });
  assert.equal(pending.at(-1)?.sharing, 'local-only');
  assert.equal(relevantMemory(pending, 'practice', '2026-11-29', 'local').some(({ id }) => id === 'pending'), false);
  const saved = saveLocalMemory(pending, { ...shared, id: 'pending' }, true);
  assert.equal(relevantMemory(saved, 'practice', '2026-11-29', 'shared').some(({ id }) => id === 'pending'), false);
  assert.equal(forgetMemory(saved, 'pending').some(({ id }) => id === 'pending'), false);
});

test('reminder policy respects overnight quiet hours, daily cap, replay and confirmation', () => {
  const planned = activityNotices(fictionalState('2026-11-29').activities, '2026-11-29');
  assert.deepEqual(planned.map(({ localMinute }) => localMinute), [750, 1080]);
  const notices: Notice[] = [30, 480, 600, 1380].map((localMinute) =>
    ({ id: String(localMinute), kind: 'activity', localMinute, route: '/today' }));
  const policy = { enabled: new Set(['activity'] as const), generalDailyCap: 2,
    quietHours: { startMinute: 1320, endMinute: 420 } };
  assert.deepEqual(selectNotices(notices, policy, ['480']).map(({ id }) => id), ['600']);
  assert.equal(needsScheduleConfirmation({ protectedActivity: true, occurrenceCount: 1, movesOtherActivities: false }), true);
  assert.equal(needsScheduleConfirmation({ protectedActivity: false, occurrenceCount: 1, movesOtherActivities: false }), false);
});

test('companion keeps recorded facts available when optional inference fails', async () => {
  const { buildCompanionContext, companionSummary } = await import('../src/features/companion/context.ts');
  const day = '2026-11-29';
  const context = buildCompanionContext(fictionalState(day), [], 'What did I finish?', day, { scope: 'local' });
  const fallback = await companionSummary('What did I finish?', context, {
    async suggest() { throw new Error('Local runtime unavailable'); },
  });
  assert.equal(fallback.facts, '1 of 3 scheduled activities completed; 0 of 1 goals reached.');
  assert.equal(fallback.suggestion, null);
  const response = await companionSummary('What did I finish?', context, {
    async suggest() { return 'Review the remaining sessions.'; },
  });
  assert.equal(response.facts, fallback.facts);
  assert.equal(response.suggestion, 'Review the remaining sessions.');
  const shared = buildCompanionContext(fictionalState(day), [], 'Practice', day,
    { scope: 'shared', activityIds: new Set(['demo-walk']), goalIds: new Set() });
  assert.deepEqual(shared.activities, { planned: 1, started: 0, completed: 0, skipped: 0 });
  assert.equal(shared.goals.tracked, 0);
});

test('remote reconciliation rejects stale resurrection and protects private and pending records', async () => {
  const { reconcileRemote } = await import('../src/data/sync/queue.ts');
  const base = { kind: 'activity' as const, fields: { title: 'Fictional' }, revision: 1 };
  const local = [{ ...base, policy: 'local-only' as const, recordId: 'private' },
    { ...base, policy: 'authorized' as const, recordId: 'deleted', revision: 3, fields: null }];
  const pending = [{ kind: 'activity' as const, recordId: 'pending', operationId: 'op', baseRevision: 1,
    policy: 'authorized' as const, mutation: { type: 'delete' as const } }];
  const next = reconcileRemote(local, [
    { ...base, recordId: 'private', revision: 2 }, { ...base, recordId: 'deleted' },
    { ...base, recordId: 'pending', revision: 2 }, { ...base, recordId: 'fresh' },
  ], pending, new Set(['activity']));
  assert.deepEqual(next.records, [...local, { ...base, recordId: 'fresh', policy: 'authorized' }]);
  assert.deepEqual(next.conflicts.map(({ remote }) => remote.recordId), ['pending']);
});

test('Project 180 catalogs all confirmed objectives and check-ins are idempotent per day', async () => {
  const { objectives, objectiveCounts, recordObjectiveCheckIn } = await import('../src/features/project180/objectives.ts');
  assert.equal(objectives.length, 15);
  assert.equal(new Set(objectives.map(({ id }) => id)).size, 15);
  const day = '2026-11-29';
  const entry = { objectiveId: 'fluency' as const, day };
  const once = recordObjectiveCheckIn([], entry, day);
  assert.deepEqual(recordObjectiveCheckIn(once, entry, day), once);
  assert.equal(objectiveCounts(once, day, day).find(({ id }) => id === 'fluency')?.checkIns, 1);
  assert.throws(() => recordObjectiveCheckIn([], { ...entry, day: '2027-12-01' }, day), /horizon/);
});

test('practice observations support a weekly review without including older or future records', async () => {
  const { savePractice, reviewPractice } = await import('../src/features/practice/model.ts');
  const start = { id: 'demo', kind: 'communication' as const, day: '2026-11-29', prompt: 'A fictional pitch', observation: ' Clear opening ' };
  const entries = [start, { ...start, id: 'old', day: '2026-11-22' }, { ...start, id: 'future', day: '2026-11-30' }]
    .reduce<ReturnType<typeof savePractice>>((history, entry) => savePractice(history, entry), []);
  assert.equal(reviewPractice(entries, start.day).length, 1);
  assert.equal(entries[0].observation, 'Clear opening');
  assert.throws(() => savePractice([], { ...start, observation: '' }), /observation/);
});

test('local provider tool calls are bounded and reject unauthorized or malformed requests', async () => {
  const { runLocalProvider, runCompanionTool } = await import('../src/features/companion/tools.ts');
  const { buildCompanionContext } = await import('../src/features/companion/context.ts');
  const day = '2026-11-29';
  const context = buildCompanionContext(fictionalState(day), [], 'Practice', day,
    { scope: 'shared', activityIds: new Set(['demo-walk']), goalIds: new Set() });
  assert.deepEqual(runCompanionTool({ name: 'delete_record', arguments: {} }, context), { ok: false, error: 'unsupported-tool' });
  assert.deepEqual(runCompanionTool({ name: 'daily_counts', arguments: { day: '2026-11-30' } }, context), { ok: false, error: 'invalid-arguments' });
  assert.equal(await runLocalProvider('test', context, { async request() { return { type: 'tool' }; } }), null);
  let calls = 0;
  assert.equal(await runLocalProvider('test', context, { async request() {
    calls++;
    return { type: 'tool', call: { name: 'approved_memory', arguments: { limit: 1 } } };
  } }), null);
  assert.equal(calls, 4);
  assert.equal(await runLocalProvider('test', context, { async request(_, result) {
    if (!result) return { type: 'tool', call: { name: 'daily_counts', arguments: { day } } };
    assert.deepEqual(result, { ok: true, data: { day, activities: context.activities, goals: context.goals } });
    return { type: 'answer', text: 'One authorized activity.' };
  } }), 'One authorized activity.');
});

test('dated serving corrections update the original day of nutrition', async () => {
  const { dailyNutrientEstimate } = await import('../src/features/nutrition/model.ts');
  const cooked = applyStockEvent(groceryFixture(), cook);
  const served = applyStockEvent(cooked, { type: 'serve', id: 'serve-day', batchId: 'batch', mg: 20_000, day: '2026-11-29' });
  const revised = applyStockEvent(served, { type: 'correct-serving', id: 'update-day', servingId: 'serve-day', mg: 10_000 });
  assert.equal(dailyNutrientEstimate(revised, '2026-11-29').energyKcal, 25);
  assert.equal(dailyNutrientEstimate(revised, '2026-11-30').energyKcal, 0);
});

test('notification reconciliation cancels stale slots and retains identical occurrences', async () => {
  const { reconcileNotices } = await import('../src/features/notifications/policy.ts');
  const keep: Notice = { id: 'unchanged', kind: 'activity', localMinute: 660, route: '/' };
  const changed: Notice = { ...keep, id: 'changed', localMinute: 720 };
  const after = { ...changed, localMinute: 780 };
  assert.deepEqual(reconcileNotices([keep, after], [keep, changed]), { cancel: ['changed'], schedule: [after] });
});

test('sync pull checkpoints validate pages before advancing and retain pending conflicts', async () => {
  const { applyPullPage, emptyCheckpoint } = await import('../src/data/sync/checkpoint.ts');
  const kinds = new Set(['activity'] as const);
  const pending = [{ kind: 'activity' as const, recordId: 'pending', operationId: 'op', baseRevision: 1,
    policy: 'authorized' as const, mutation: { type: 'delete' as const } }];
  const initial = { ...emptyCheckpoint, pending };
  assert.throws(() => applyPullPage(initial, { cursor: 'c1', changes: [{ revision: 0 }] }, kinds), /Malformed/);
  assert.equal(initial.cursor, null);
  const result = applyPullPage(initial, { cursor: 'c2', changes: [
    { kind: 'activity', recordId: 'pending', revision: 2, fields: null },
    { kind: 'activity', recordId: 'pending', revision: 3, fields: { title: 'Edited' } },
    { kind: 'memory', recordId: 'private', revision: 3, fields: { note: 'Fictional' } },
  ] }, kinds);
  assert.equal(result.cursor, 'c2');
  assert.deepEqual(result.pending, pending);
  assert.deepEqual(result.records, []);
  assert.deepEqual(result.pullConflicts.map(({ revision }) => revision), [3]);
});
