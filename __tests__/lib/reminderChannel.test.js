/* global beforeEach, describe, expect, it, jest */
jest.mock('expo-notifications', () => ({
  AndroidImportance: { NONE: 2, MAX: 7 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  getNotificationChannelAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  deleteNotificationChannelAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  getPresentedNotificationsAsync: jest.fn(),
}));

const Notifications = require('expo-notifications');
const { configureReminderChannel, REMINDER_CHANNEL_ID } = require('../../lib/notifications/channel');

const OLD_ID = 'task-reminders';
const request = (channelId) => ({ trigger: { type: 'date', channelId } });

describe('configureReminderChannel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Notifications.getNotificationChannelAsync.mockResolvedValue({ id: OLD_ID, importance: 7 });
    Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    Notifications.getPresentedNotificationsAsync.mockResolvedValue([]);
  });

  it('creates a new channel with the icon badge on', async () => {
    Notifications.getNotificationChannelAsync.mockResolvedValue(null);
    await configureReminderChannel();
    expect(REMINDER_CHANNEL_ID).not.toBe(OLD_ID);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      REMINDER_CHANNEL_ID,
      expect.objectContaining({ showBadge: true, importance: 7 })
    );
    expect(Notifications.deleteNotificationChannelAsync).not.toHaveBeenCalled();
  });

  it('keeps reminders muted if the user had muted the old channel', async () => {
    Notifications.getNotificationChannelAsync.mockResolvedValue({ id: OLD_ID, importance: 2 });
    await configureReminderChannel();
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      REMINDER_CHANNEL_ID,
      expect.objectContaining({ importance: 2 })
    );
  });

  it('removes the old channel once nothing uses it', async () => {
    Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([
      request(REMINDER_CHANNEL_ID),
      { trigger: null },
    ]);
    await configureReminderChannel();
    expect(Notifications.deleteNotificationChannelAsync).toHaveBeenCalledWith(OLD_ID);
  });

  it('keeps the old channel while a scheduled reminder uses it', async () => {
    Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([request(OLD_ID)]);
    await configureReminderChannel();
    expect(Notifications.deleteNotificationChannelAsync).not.toHaveBeenCalled();
  });

  it('keeps the old channel while it is showing a reminder', async () => {
    Notifications.getPresentedNotificationsAsync.mockResolvedValue([{ request: request(OLD_ID) }]);
    await configureReminderChannel();
    expect(Notifications.deleteNotificationChannelAsync).not.toHaveBeenCalled();
  });
});
