import { requireOptionalNativeModule } from 'expo';

interface ExactAlarmNativeModule {
  canScheduleExactAlarms(): boolean;
  openExactAlarmSettings(): boolean;
}

// Optional: missing on iOS, on the web and in builds made before this module existed.
export default requireOptionalNativeModule<ExactAlarmNativeModule>('ExactAlarm');
