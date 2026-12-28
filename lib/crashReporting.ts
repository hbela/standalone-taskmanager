import { crash, getCrashlytics, recordError } from '@react-native-firebase/crashlytics';

/**
 * Crash reporting through Firebase Crashlytics: crashes and unexpected errors only.
 *
 * The support screen promises "No ad tracking", so never attach a user id, an email address or
 * task text here, and do not add Firebase Analytics or Performance Monitoring.
 *
 * Crashlytics is off in debug builds and on in release builds (preview and production) by default.
 */
export function initCrashReporting(): void {
  try {
    // Creating the instance installs the handlers for uncaught errors and unhandled rejections.
    getCrashlytics();
  } catch (error) {
    // A problem with crash reporting must never stop the app from starting.
    console.warn('Crash reporting is unavailable', error);
  }
}

export function reportError(error: unknown): void {
  try {
    recordError(getCrashlytics(), error instanceof Error ? error : new Error(String(error)));
  } catch (reportingError) {
    console.warn('Could not report the error', reportingError);
  }
}

/** Demo Tools only: reports a test error, then closes the app with a real native crash. */
export function sendTestCrash(): void {
  reportError(new Error('Test error from Demo Tools'));
  // The error is recorded asynchronously, so give it a moment before crashing.
  setTimeout(() => crash(getCrashlytics()), 1000);
}
