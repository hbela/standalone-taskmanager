// Crashlytics has no web version, so the web build only logs errors.

export function initCrashReporting(): void {}

export function reportError(error: unknown): void {
  console.error(error);
}

export function sendTestCrash(): void {}
