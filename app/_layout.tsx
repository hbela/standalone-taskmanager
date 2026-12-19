import ErrorBoundary from '@/components/ErrorBoundary';
import LoadingSpinner from '@/components/LoadingSpinner';
import { LanguageProvider } from '@/context/LanguageContext';
// import { ScreenshotProvider } from '@/context/ScreenshotContext';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { initCrashReporting } from '@/lib/crashReporting';
import { initializeDatabase } from '@/lib/database';
import { configureErrorHandling, logError, logInfo } from '@/utils/errorHandler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { PaperProvider } from 'react-native-paper';

initCrashReporting();

// Configure error handling (disables console logs in production)
configureErrorHandling();

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes (formerly cacheTime)
      retry: 1,
    },
  },
});

function RootLayoutNav() {
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize database
  useEffect(() => {
    const init = async () => {
      try {
        await initializeDatabase();
        logInfo('Database', 'Database initialized');
        
        // Sample tasks are for development only: a real install starts empty.
        // SQL seed scripts depend on native SQLite and should not run on web.
        if (__DEV__ && Platform.OS !== 'web') {
          try {
            const { seedDatabaseEn } = await import('@/lib/seedTasks');
            await seedDatabaseEn();
            logInfo('Database', 'Seeding completed');
          } catch (seedError) {
            logError('Database', 'Seeding failed: ' + seedError);
          }
        }

        setIsInitialized(true);
      } catch (error) {
        logError('Database', error);
        // Still set initialized to true to allow app to load
        setIsInitialized(true);
      }
    };

    init();
  }, []);

  // Initialize notifications
  useEffect(() => {
    const initNotifications = async () => {
      try {
        const { notificationService } = await import('@/lib/notifications');
        await notificationService.initialize();
        
        // Schedule daily summary at 9 AM
        await notificationService.scheduleDailySummary(9);
        
        logInfo('Notifications', 'Notifications initialized successfully');
      } catch (error) {
        logError('Notifications', error);
      }
    };

    if (isInitialized) {
      initNotifications();
    }
  }, [isInitialized]);

  if (!isInitialized) {
    return <LoadingSpinner message="Initializing app..." />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(app)" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

function InnerRootLayout() {
    const { theme, isDark } = useAppTheme();
    
    return (
        <PaperProvider theme={theme}>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <LanguageProvider>
                {/* <ScreenshotProvider> */}
                <QueryClientProvider client={queryClient}>
                    <RootLayoutNav />
                </QueryClientProvider>
                {/* </ScreenshotProvider> */}
            </LanguageProvider>
        </PaperProvider>
    );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <InnerRootLayout />
      </ThemeProvider>
    </ErrorBoundary>
  );
}
