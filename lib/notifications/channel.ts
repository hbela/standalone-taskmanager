import * as Notifications from 'expo-notifications';

/**
 * Android fixes a channel's badge setting when the channel is created, so turning the badge on
 * needed a new channel ID. Changing it again needs another new ID.
 */
export const REMINDER_CHANNEL_ID = 'task-reminders-badge';

/** The channel of earlier versions, without the icon badge. */
const OLD_REMINDER_CHANNEL_ID = 'task-reminders';

export async function configureReminderChannel(): Promise<void> {
  const oldChannel = await Notifications.getNotificationChannelAsync(OLD_REMINDER_CHANNEL_ID);

  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Task Reminders',
    // Keep the user's choice if they had muted the old channel
    importance: oldChannel?.importance ?? Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#007AFF',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true, // Bypass Do Not Disturb for important task reminders
    sound: 'default',
    enableVibrate: true,
    showBadge: true, // Mark the app icon while a reminder is waiting
  });

  if (oldChannel) {
    await removeOldChannelWhenUnused();
  }
}

/**
 * Reminders scheduled by an earlier version still use the old channel, and deleting a channel also
 * clears the reminders it is showing. So it stays until neither kind is left.
 */
async function removeOldChannelWhenUnused(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const presented = await Notifications.getPresentedNotificationsAsync();
  const requests = [...scheduled, ...presented.map((notification) => notification.request)];

  if (!requests.some((request) => usesOldChannel(request.trigger))) {
    await Notifications.deleteNotificationChannelAsync(OLD_REMINDER_CHANNEL_ID);
  }
}

function usesOldChannel(trigger: Notifications.NotificationTrigger): boolean {
  return (
    trigger !== null && 'channelId' in trigger && trigger.channelId === OLD_REMINDER_CHANNEL_ID
  );
}
