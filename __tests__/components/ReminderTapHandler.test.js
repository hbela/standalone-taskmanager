/* global beforeEach, describe, expect, it, jest */
import React from 'react';
import { act, create } from 'react-test-renderer';
import ReminderTapHandler from '../../components/ReminderTapHandler';

const mockPush = jest.fn();
const mockClear = jest.fn();
let mockResponse;

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockRouter = { push: (...args) => mockPush(...args) };
jest.mock('expo-notifications', () => ({
  useLastNotificationResponse: () => mockResponse,
  clearLastNotificationResponse: () => mockClear(),
}));

const tapWith = (data) => ({ notification: { request: { content: { data } } } });
const render = async () => {
  await act(async () => {
    create(<ReminderTapHandler />);
  });
};

describe('ReminderTapHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens the task of a tap that started the app, once', async () => {
    mockResponse = tapWith({ taskId: '7', type: 'task-reminder' });
    await render();
    expect(mockPush.mock.calls).toEqual([['/(app)/task/7']]);
    expect(mockClear).toHaveBeenCalledTimes(1);
  });

  it('ignores the daily summary, which belongs to no task', async () => {
    mockResponse = tapWith({ type: 'daily-summary' });
    await render();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('does nothing without a tap', async () => {
    mockResponse = null;
    await render();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
