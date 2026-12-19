import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

/**
 * Opens the task when its reminder is tapped.
 *
 * Reads the last response instead of only listening for new ones: when the tap
 * starts the app, it arrives before any listener exists. Render it inside the
 * (app) layout, so that the start-up redirect cannot replace the task screen.
 */
export default function ReminderTapHandler() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const taskId = response?.notification.request.content.data?.taskId;
    if (!taskId) return;

    // Handled once: the response would otherwise be found again on the next mount
    Notifications.clearLastNotificationResponse();
    router.push(`/(app)/task/${taskId}`);
  }, [response, router]);

  return null;
}
