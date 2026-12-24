/* global beforeEach, describe, expect, it, jest */
jest.mock('expo-notifications', () => ({
  AndroidNotificationPriority: { HIGH: 'high' },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
}));

const mockNative = {
  canScheduleExactAlarms: jest.fn(),
  openExactAlarmSettings: jest.fn(),
};
jest.mock('../../modules/exact-alarm', () => ({ __esModule: true, default: mockNative }));

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));

const Notifications = require('expo-notifications');
const exactAlarm = require('../../lib/notifications/exactAlarm');

describe('exact alarm prompt', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    exactAlarm.resetExactAlarmPromptForTests();
  });

  it('asks once per session when the permission is missing', () => {
    mockNative.canScheduleExactAlarms.mockReturnValue(false);
    const listener = jest.fn();
    exactAlarm.onExactAlarmPromptRequest(listener);

    exactAlarm.requestExactAlarmPromptIfNeeded();
    exactAlarm.requestExactAlarmPromptIfNeeded();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not ask when the permission is granted', () => {
    mockNative.canScheduleExactAlarms.mockReturnValue(true);
    const listener = jest.fn();
    exactAlarm.onExactAlarmPromptRequest(listener);

    exactAlarm.requestExactAlarmPromptIfNeeded();

    expect(listener).not.toHaveBeenCalled();
  });

  it('does not use up the question before the prompt is mounted', () => {
    mockNative.canScheduleExactAlarms.mockReturnValue(false);
    exactAlarm.requestExactAlarmPromptIfNeeded();

    const listener = jest.fn();
    exactAlarm.onExactAlarmPromptRequest(listener);
    exactAlarm.requestExactAlarmPromptIfNeeded();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('treats a failing native check as granted', () => {
    mockNative.canScheduleExactAlarms.mockImplementation(() => {
      throw new Error('no context');
    });
    expect(exactAlarm.canScheduleExactAlarms()).toBe(true);
  });
});

describe('rescheduleReminders', () => {
  beforeEach(() => jest.clearAllMocks());

  it('schedules future one-time reminders again with the same id, time and channel', async () => {
    const future = Date.now() + 60 * 60 * 1000;
    Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([
      {
        identifier: 'future',
        content: { title: 'Due in 1 hour', body: 'Plumber', data: { taskId: '7' }, categoryIdentifier: 'TASK_REMINDER' },
        trigger: { type: 'date', value: future, channelId: 'task-reminders-badge' },
      },
      {
        identifier: 'past',
        content: { title: 'Old', body: 'Old', data: {} },
        trigger: { type: 'date', value: Date.now() - 1000, channelId: 'task-reminders-badge' },
      },
      {
        identifier: 'daily',
        content: { title: 'Daily', body: 'Daily', data: { type: 'daily-summary' } },
        trigger: { type: 'daily', hour: 9, minute: 0, channelId: 'task-reminders-badge' },
      },
    ]);

    const count = await exactAlarm.rescheduleReminders();

    expect(count).toBe(1);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('future');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: 'future',
        content: expect.objectContaining({ title: 'Due in 1 hour', body: 'Plumber', data: { taskId: '7' } }),
        trigger: { type: 'date', date: future, channelId: 'task-reminders-badge' },
      })
    );
  });
});
