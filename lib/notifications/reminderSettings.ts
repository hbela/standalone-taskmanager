import { logError } from '@/utils/errorHandler';
import * as Device from 'expo-device';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

const ANDROID_12 = 31;

/** Android 12 added the "Alarms & reminders" switch; without it reminders can be minutes late. */
export function hasExactAlarmSetting(): boolean {
  return Platform.OS === 'android' && Number(Platform.Version) >= ANDROID_12;
}

/** Xiaomi, Redmi and POCO phones do not start a closed app for its reminders unless Autostart is on. */
export function hasAutostartSetting(): boolean {
  return Platform.OS === 'android' && Device.manufacturer?.toLowerCase() === 'xiaomi';
}

async function openSettingsPage(action: string, params: IntentLauncher.IntentLauncherParams) {
  try {
    await IntentLauncher.startActivityAsync(action, params);
  } catch (error) {
    // The page is missing on some versions: the app's own settings page always exists
    logError('ReminderSettings', error);
    await Linking.openSettings();
  }
}

export function openExactAlarmSettings(packageName: string) {
  return openSettingsPage('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', {
    data: `package:${packageName}`,
  });
}

export function openAutostartSettings() {
  return openSettingsPage('miui.intent.action.OP_AUTO_START', {
    packageName: 'com.miui.securitycenter',
    className: 'com.miui.permcenter.autostart.AutoStartManagementActivity',
  });
}
