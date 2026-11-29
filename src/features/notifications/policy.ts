import type { Activity } from '../../data/domain';

export type NoticeKind = 'activity' | 'meal' | 'workout' | 'missed' | 'summary' | 'review' | 'milestone';
export interface Notice {
  id: string;
  kind: NoticeKind;
  localMinute: number;
  route: string;
}

export function activityNotices(activities: readonly Activity[], day: string): Notice[] {
  return activities.filter((activity) => activity.day === day && activity.status === 'planned')
    .map((activity) => {
      const [hours, minutes] = activity.time.split(':').map(Number);
      return { id: JSON.stringify(['activity', activity.id, day, activity.time]),
        kind: 'activity', localMinute: hours * 60 + minutes, route: '/' };
    });
}

export type ReminderPolicy = {
  enabled: ReadonlySet<NoticeKind>;
  generalDailyCap: number;
  quietHours?: { startMinute: number; endMinute: number };
};

export function selectNotices(candidates: readonly Notice[], policy: ReminderPolicy, deliveredIds: readonly string[]) {
  if (!Number.isSafeInteger(policy.generalDailyCap) || policy.generalDailyCap < 0 ||
    candidates.some(({ localMinute }) => !validMinute(localMinute)) ||
    (policy.quietHours && (!validMinute(policy.quietHours.startMinute) || !validMinute(policy.quietHours.endMinute)))) {
    throw new Error('Invalid reminder policy or local time.');
  }
  const seen = new Set(deliveredIds);
  const limit = Math.max(0, policy.generalDailyCap - seen.size);
  const result: Notice[] = [];
  for (const notice of [...candidates].sort((a, b) => a.localMinute - b.localMinute || a.id.localeCompare(b.id))) {
    if (result.length === limit) break;
    if (!policy.enabled.has(notice.kind) || seen.has(notice.id) || withinQuietHours(notice.localMinute, policy.quietHours)) continue;
    seen.add(notice.id);
    result.push(notice);
  }
  return result;
}

function validMinute(minute: number) {
  return Number.isSafeInteger(minute) && minute >= 0 && minute < 1440;
}

function withinQuietHours(minute: number, quiet: ReminderPolicy['quietHours']) {
  if (!quiet || quiet.startMinute === quiet.endMinute) return false;
  return quiet.startMinute < quiet.endMinute
    ? minute >= quiet.startMinute && minute < quiet.endMinute
    : minute >= quiet.startMinute || minute < quiet.endMinute;
}

export function needsScheduleConfirmation(change: {
  protectedActivity: boolean; occurrenceCount: number; movesOtherActivities: boolean;
}) {
  return change.protectedActivity || change.occurrenceCount !== 1 || change.movesOtherActivities;
}

export function reconcileNotices(wanted: readonly Notice[], scheduled: readonly Notice[]) {
  const byId = new Map(wanted.map((notice) => [notice.id, notice]));
  const kept = new Set<string>();
  const cancel: string[] = [];
  for (const notice of scheduled) {
    const desired = byId.get(notice.id);
    if (!desired || desired.localMinute !== notice.localMinute || desired.kind !== notice.kind || desired.route !== notice.route) {
      cancel.push(notice.id);
    } else {
      kept.add(notice.id);
    }
  }
  return { cancel, schedule: [...byId.values()].filter((notice) => !kept.has(notice.id)) };
}
