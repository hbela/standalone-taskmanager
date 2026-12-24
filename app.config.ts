import { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  name: 'standalone-taskmanager',
  slug: 'standalone-taskmanager',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icons/icon.png',
  scheme: 'standalone-taskmanager',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  ios: {
    supportsTablet: true,
    infoPlist: {
      NSSpeechRecognitionUsageDescription: 'Allow $(PRODUCT_NAME) to use speech recognition for voice dictation.',
      NSMicrophoneUsageDescription: 'Allow $(PRODUCT_NAME) to access your microphone for voice dictation.',
    },
  },
  owner: 'elyscom',
  android: {
    package: 'com.standalonetaskmanager.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/icons/adaptive-icon.png',
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    permissions: [
      'POST_NOTIFICATIONS',
      'SCHEDULE_EXACT_ALARM',
      'READ_CONTACTS',
      'WRITE_CONTACTS',
      'RECORD_AUDIO',
      'android.permission.READ_CONTACTS',
      'android.permission.WRITE_CONTACTS',
      'android.permission.RECORD_AUDIO',
    ],
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
  web: {
    output: 'static',
    favicon: './assets/images/icons/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/images/icons/icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#1C1C1E',
        dark: {
          backgroundColor: '#1C1C1E',
        },
      },
    ],
    'expo-secure-store',
    [
      'expo-notifications',
      {
        icon: './assets/images/icons/notification-icon.png',
        color: '#7845AC',
      },
    ],
    '@react-native-community/datetimepicker',
    [
      'expo-contacts',
      {
        contactsPermission: 'The app accesses your contacts to help you manage tasks with people.',
      },
    ],
    [
      'expo-speech-recognition',
      {
        microphonePermission: 'Allow $(PRODUCT_NAME) to access your microphone for voice dictation.',
        speechRecognitionPermission: 'Allow $(PRODUCT_NAME) to use speech recognition for voice dictation.',
      },
    ],
    "expo-web-browser",
    'expo-localization',
    'expo-sqlite',
    'expo-font',
    '@react-native-firebase/app',
    '@react-native-firebase/auth',
    '@react-native-firebase/crashlytics',
    [
      '@react-native-google-signin/google-signin',
      {
        webClientId: process.env.EXPO_PUBLIC_WEB_CLIENT_ID,
        iosUrlScheme: 'com.googleusercontent.apps.13205155505-h8notg3rkd4bgr1151s4re3fn4s6u6f1',
      },
    ],
    'react-native-iap',
    [
      'expo-build-properties',
      {
        android: {
          // R8: shrinks, optimizes and obfuscates release builds (Play's DEX optimization check)
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          // expo-notifications ships this rule but does not apply it. Without it, R8 strips
          // NotificationContent.writeObject and renames the stored classes, so scheduling a
          // reminder fails (NotSerializableException: android.net.Uri) and reminders saved by
          // older builds could not be read back.
          extraProguardRules: [
            '-keep class expo.modules.notifications.** { *; }',
            '-keepclassmembers class * implements java.io.Serializable {',
            '    static final long serialVersionUID;',
            '    private void writeObject(java.io.ObjectOutputStream);',
            '    private void readObject(java.io.ObjectInputStream);',
            '    java.lang.Object writeReplace();',
            '    java.lang.Object readResolve();',
            '}',
          ].join('\n'),
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: false,
  },
  extra: {
    router: {},
    eas: {
      projectId: 'a3b2021f-b56f-4d8f-895b-079c14265e32',
    },
  },
});
