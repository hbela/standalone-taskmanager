/* global beforeEach, describe, expect, it, jest */
import { Linking, Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import {
  hasAutostartSetting,
  hasExactAlarmSetting,
  openAutostartSettings,
  openExactAlarmSettings,
} from '../../lib/notifications/reminderSettings';

let mockManufacturer;
jest.mock('expo-device', () => ({
  get manufacturer() {
    return mockManufacturer;
  },
}));
jest.mock('expo-intent-launcher', () => ({ startActivityAsync: jest.fn() }));

describe('reminderSettings', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    Platform.OS = 'android';
    Object.defineProperty(Platform, 'Version', { value: 36, configurable: true });
    mockManufacturer = 'Xiaomi';
    IntentLauncher.startActivityAsync.mockReset().mockResolvedValue({});
  });

  it('offers Autostart on Xiaomi phones only', () => {
    expect(hasAutostartSetting()).toBe(true);
    mockManufacturer = 'samsung';
    expect(hasAutostartSetting()).toBe(false);
  });

  it('offers exact alarms from Android 12', () => {
    expect(hasExactAlarmSetting()).toBe(true);
    Object.defineProperty(Platform, 'Version', { value: 30, configurable: true });
    expect(hasExactAlarmSetting()).toBe(false);
  });

  it('offers neither outside Android', () => {
    Platform.OS = 'ios';
    expect(hasAutostartSetting()).toBe(false);
    expect(hasExactAlarmSetting()).toBe(false);
  });

  it('opens the exact alarm page of this app', async () => {
    await openExactAlarmSettings('com.example.app');
    expect(IntentLauncher.startActivityAsync).toHaveBeenCalledWith(
      'android.settings.REQUEST_SCHEDULE_EXACT_ALARM',
      { data: 'package:com.example.app' }
    );
  });

  it("falls back to the app's settings page when the Autostart page is missing", async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    IntentLauncher.startActivityAsync.mockRejectedValue(new Error('No Activity found'));
    await openAutostartSettings();
    expect(openSettings).toHaveBeenCalledTimes(1);
  });
});
