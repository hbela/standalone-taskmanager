const mockInstance = { name: 'crashlytics' };
const mockGetCrashlytics = jest.fn(() => mockInstance);
const mockRecordError = jest.fn();
const mockCrash = jest.fn();

jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: (...args) => mockGetCrashlytics(...args),
  recordError: (...args) => mockRecordError(...args),
  crash: (...args) => mockCrash(...args),
}));

const { initCrashReporting, reportError, sendTestCrash } = require('@/lib/crashReporting');

describe('crashReporting', () => {
  let warn;

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCrashlytics.mockImplementation(() => mockInstance);
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
    jest.useRealTimers();
  });

  it('creates the Crashlytics instance at start, which installs its error handlers', () => {
    initCrashReporting();
    expect(mockGetCrashlytics).toHaveBeenCalledTimes(1);
  });

  it('does not stop the app when Crashlytics is unavailable', () => {
    mockGetCrashlytics.mockImplementation(() => {
      throw new Error('No Firebase App');
    });
    expect(() => initCrashReporting()).not.toThrow();
    expect(() => reportError(new Error('boom'))).not.toThrow();
  });

  it('reports the error itself', () => {
    const error = new Error('boom');
    reportError(error);
    expect(mockRecordError).toHaveBeenCalledWith(mockInstance, error);
  });

  it('wraps values that are not errors, which Crashlytics would ignore', () => {
    reportError('boom');
    const reported = mockRecordError.mock.calls[0][1];
    expect(reported).toBeInstanceOf(Error);
    expect(reported.message).toBe('boom');
  });

  it('records the test error before it crashes the app', () => {
    jest.useFakeTimers();
    sendTestCrash();
    expect(mockRecordError).toHaveBeenCalledTimes(1);
    expect(mockCrash).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1000);
    expect(mockCrash).toHaveBeenCalledWith(mockInstance);
  });
});
