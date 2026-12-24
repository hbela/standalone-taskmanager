import ExactAlarm from '@/modules/exact-alarm';
import { logError, logInfo } from '@/utils/errorHandler';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Exact alarms on Android ("Alarms & reminders").
 *
 * Android 14+ does not give this permission to apps installed from Google Play,
 * so reminders are scheduled as inexact alarms and can arrive minutes late.
 * When a reminder is scheduled without it, the app asks the user once per
 * session to turn it on, and reschedules the reminders once it is granted.
 */

/** True where exact alarms need no permission or the user has granted it. */
export function canScheduleExactAlarms(): boolean {
  if (Platform.OS !== 'android' || !ExactAlarm) return true;
  try {
    return ExactAlarm.canScheduleExactAlarms();
  } catch (error) {
    logError('ExactAlarm', error);
    return true;
  }
}

/** Opens this app's "Alarms & reminders" settings page. */
export function openExactAlarmSettings(): boolean {
  if (Platform.OS !== 'android' || !ExactAlarm) return false;
  try {
    return ExactAlarm.openExactAlarmSettings();
  } catch (error) {
    logError('ExactAlarm', error);
    return false;
  }
}

type Listener = () => void;
const listeners = new Set<Listener>();
let askedThisSession = false;

/** The prompt component subscribes here. Returns the unsubscribe function. */
export function onExactAlarmPromptRequest(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Asks for the permission if it is missing, at most once per app session. */
export function requestExactAlarmPromptIfNeeded(): void {
  if (askedThisSession || listeners.size === 0) return;
  if (canScheduleExactAlarms()) return;
  askedThisSession = true;
  listeners.forEach(listener => listener());
}

/** For tests only. */
export function resetExactAlarmPromptForTests(): void {
  askedThisSession = false;
  listeners.clear();
}

/**
 * Schedules every waiting one-time reminder again, so the alarms that were set
 * without the permission become exact. Repeating ones (the daily summary) are
 * left alone: they are set again each time they fire, and at app start.
 */
export async function rescheduleReminders(): Promise<number> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const now = Date.now();
  let count = 0;

  for (const request of scheduled) {
    const trigger = request.trigger as { type?: string; value?: number; channelId?: string } | null;
    if (trigger?.type !== 'date' || typeof trigger.value !== 'number' || trigger.value <= now) continue;

    const { content } = request;
    try {
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
      await Notifications.scheduleNotificationAsync({
        identifier: request.identifier,
        content: {
          title: content.title,
          body: content.body,
          data: content.data,
          sound: 'default',
          categoryIdentifier: content.categoryIdentifier ?? undefined,
          priority: Notifications.AndroidNotificationPriority.HIGH,
          autoDismiss: true,
          sticky: false,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: trigger.value,
          channelId: trigger.channelId,
        },
      });
      count++;
    } catch (error) {
      logError('ExactAlarm', error);
    }
  }

  logInfo('ExactAlarm', `Rescheduled ${count} reminders as exact alarms`);
  return count;
}
