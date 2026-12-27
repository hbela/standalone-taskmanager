import { useTranslation } from '@/hooks/useTranslation';
import { MaterialIcons } from '@expo/vector-icons';
import { useSpeechRecognitionEvent } from 'expo-speech-recognition';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Alert,
    PermissionsAndroid,
    Platform,
    StyleSheet,
    View
} from 'react-native';
import { ActivityIndicator, Text, TouchableRipple, useTheme } from 'react-native-paper';

// Safely import the module
let SpeechModule: any = null;
try {
  SpeechModule = require('expo-speech-recognition');
} catch (e) {
  console.log('[DictationButton] expo-speech-recognition not available:', e);
}

// Global state to track which button instance is currently listening
let activeButtonId: string | null = null;
// Resets that button when another one takes over
let resetActiveButton: (() => void) | null = null;

// Keep listening briefly after release. The recognizer answers as soon as it is told to stop,
// so stopping at once loses the last words, or everything.
const STOP_DELAY_MS = 800;

interface DictationButtonProps {
  id: string; // Unique identifier for this button instance
  onDictationComplete: (text: string) => void;
  disabled?: boolean;
}

export default function DictationButton({ id, onDictationComplete, disabled }: DictationButtonProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [isListening, setIsListening] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [currentText, setCurrentText] = useState('');
  const [nothingHeard, setNothingHeard] = useState(false);
  const partialText = useRef('');
  const isDelivered = useRef(false);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // The actual API is in ExpoSpeechRecognitionModule
  const Speech = SpeechModule?.ExpoSpeechRecognitionModule;
  const moduleAvailable = Speech && typeof Speech.requestSpeechRecognizerPermissionsAsync === 'function';

  const clearStopTimer = useCallback(() => {
    if (stopTimer.current) {
      clearTimeout(stopTimer.current);
      stopTimer.current = null;
    }
  }, []);

  const finishListening = useCallback(() => {
    clearStopTimer();
    partialText.current = '';
    setIsListening(false);
    setCurrentText('');
    if (activeButtonId === id) activeButtonId = null;
  }, [clearStopTimer, id]);

  // Nothing (more) will be recognised: use the words heard so far, or tell the user
  const finishWithoutResult = () => {
    const heard = partialText.current.trim();
    finishListening();
    if (heard) {
      onDictationComplete(heard);
    } else {
      setNothingHeard(true);
    }
  };

  // Do not leave the microphone on when the screen closes
  useEffect(() => () => {
    clearStopTimer();
    if (activeButtonId === id) {
      activeButtonId = null;
      Speech?.abort?.();
    }
  }, [Speech, clearStopTimer, id]);

  // Listen for speech recognition results - only process if this is the active button
  useSpeechRecognitionEvent('result', (event: any) => {
    if (activeButtonId !== id) {
      console.log(`[DictationButton:${id}] Ignoring result event - not active (active: ${activeButtonId})`);
      return;
    }
    
    console.log(`[DictationButton:${id}] Result event:`, event);
    if (event.results && event.results.length > 0) {
      const transcript: string = event.results[0]?.transcript ?? '';
      console.log(`[DictationButton:${id}] Transcript:`, transcript);
      setCurrentText(transcript);
      if (transcript.trim()) partialText.current = transcript;
      
      // If this is the final result, call the completion handler
      if (event.isFinal && transcript.trim()) {
        console.log(`[DictationButton:${id}] Final result, calling onDictationComplete`);
        isDelivered.current = true;
        onDictationComplete(transcript);
      }
    }
  });

  // Listen for speech recognition end - only process if this is the active button
  useSpeechRecognitionEvent('end', () => {
    if (activeButtonId !== id) {
      console.log(`[DictationButton:${id}] Ignoring end event - not active`);
      return;
    }
    
    console.log(`[DictationButton:${id}] Speech ended`);
    if (isDelivered.current) {
      finishListening();
    } else {
      finishWithoutResult();
    }
  });

  // Listen for errors - only process if this button was listening
  useSpeechRecognitionEvent('error', (event: any) => {
    // Check if this button was the one listening (either still active or just stopped)
    const wasActive = activeButtonId === id || isListening;
    
    if (!wasActive) {
      console.log(`[DictationButton:${id}] Ignoring error event - not active`);
      return;
    }

    if (event.error === 'no-speech' || event.error === 'speech-timeout') {
      finishWithoutResult();
      return;
    }

    if (event.error === 'aborted') {
      finishListening();
      return;
    }

    // Log genuine errors
    console.error(`[DictationButton:${id}] Error event:`, JSON.stringify(event, null, 2));
    console.error(`[DictationButton:${id}] Error type:`, event.error);
    console.error(`[DictationButton:${id}] Error message:`, event.message);
    
    finishListening();

    // Show alert for actual errors
    Alert.alert(
      t('common.error'), 
      `${t('dictation.startError')}\n\nError: ${event.error || 'Unknown'}`
    );
  });

  // Check microphone permission on component mount
  useEffect(() => {
    if (!moduleAvailable) {
      console.log(`[DictationButton:${id}] Module not available`);
      return;
    }

    (async () => {
      try {
        if (Platform.OS === 'android') {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            {
              title: t('dictation.permissionRequired') || 'Microphone Permission',
              message: t('dictation.permissionExplanation') || 'App needs access to your microphone to recognize speech.',
              buttonNeutral: t('common.askLater') || 'Ask Me Later',
              buttonNegative: t('common.cancel') || 'Cancel',
              buttonPositive: 'OK',
            }
          );
        }

        const { status } = await Speech.requestSpeechRecognizerPermissionsAsync();
        setPermissionGranted(status === 'granted');
        if (status !== 'granted') {
          Alert.alert(
            t('dictation.permissionRequired'),
            t('dictation.permissionExplanation'),
            [{ text: 'OK' }]
          );
        }
      } catch (error) {
        console.error(`[DictationButton:${id}] Permission request error:`, error);
      }
    })();
  }, [moduleAvailable, t, Speech, id]);

  // Function to START listening
  const startListening = async () => {
    if (!permissionGranted || disabled || !moduleAvailable) {
      console.log(`[DictationButton:${id}] Cannot start - permission:`, permissionGranted, 'disabled:', disabled, 'available:', moduleAvailable);
      return;
    }

    try {
      if (activeButtonId !== null && activeButtonId !== id) resetActiveButton?.();
      clearStopTimer();
      partialText.current = '';
      isDelivered.current = false;
      setNothingHeard(false);

      // Set this button as the active one
      activeButtonId = id;
      resetActiveButton = finishListening;
      setIsListening(true);
      
      // The recognizer needs the region too: with only "en" it finds no offline language pack
      const lang = t('common.locale');
      console.log(`[DictationButton:${id}] Starting speech recognition with locale:`, lang);
      
      // Try to start speech recognition
      if (typeof Speech.start === 'function') {
        await Speech.start({ lang, interimResults: true });
        console.log(`[DictationButton:${id}] Started listening`);
      } else {
        console.error(`[DictationButton:${id}] No start method found`);
        Alert.alert(t('common.error'), 'Speech recognition API not available');
        finishListening();
      }
    } catch (error) {
      console.error(`[DictationButton:${id}] START error:`, error);
      Alert.alert(t('common.error'), t('dictation.startError'));
      finishListening();
    }
  };

  // Function to STOP listening, shortly after the button is released
  const stopListening = () => {
    if (!Speech || activeButtonId !== id) return;

    clearStopTimer();
    stopTimer.current = setTimeout(() => {
      stopTimer.current = null;
      // Another button may have started in the meantime
      if (activeButtonId !== id) return;

      try {
        // The 'result', 'error' and 'end' listeners handle the rest
        Speech.stop();
      } catch (error) {
        console.error(`[DictationButton:${id}] STOP error:`, error);
        finishListening();
      }
    }, STOP_DELAY_MS);
  };

  // If module is not available, show a message
  if (!moduleAvailable) {
    return (
      <View style={[styles.container, styles.disabledContainer]}>
        <MaterialIcons name="build" size={22} color="#FF9500" />
        <Text style={styles.rebuildText}>
          Rebuild required for voice dictation
        </Text>
      </View>
    );
  }

  // If permission was denied, show a disabled state
  if (!permissionGranted) {
    return (
      <View style={[styles.container, styles.disabledContainer]}>
        <MaterialIcons name="mic-off" size={22} color="#999" />
        <Text style={styles.disabledText}>
          {t('dictation.micDisabled')}
        </Text>
      </View>
    );
  }

  // Main render: Button
  return (
    <View style={styles.wrapper}>
      <TouchableRipple
        onPressIn={startListening}
        onPressOut={stopListening}
        disabled={disabled}
        rippleColor={theme.colors.primaryContainer}
        style={[
          styles.container,
          { 
              borderColor: disabled ? theme.colors.surfaceDisabled : (isListening ? theme.colors.error : theme.colors.primary),
              backgroundColor: disabled ? theme.colors.surfaceDisabled : (isListening ? theme.colors.errorContainer : theme.colors.surfaceVariant) // 'surfaceVariant' or similar for non-listening, errorContainer for listening
          }
        ]}
      >
        <View style={styles.contentRow}>
            {isListening ? (
            <ActivityIndicator size="small" color={theme.colors.error} />
            ) : (
            <MaterialIcons name="mic" size={22} color={disabled ? theme.colors.onSurfaceDisabled : theme.colors.primary} />
            )}
            <Text
            style={[
                styles.buttonText,
                { color: disabled ? theme.colors.onSurfaceDisabled : (isListening ? theme.colors.error : theme.colors.primary) }
            ]}
            >
            {isListening
                ? t('dictation.listening')
                : t('dictation.holdToTalk')}
            </Text>
        </View>
      </TouchableRipple>

      {/* Real-time transcription preview */}
      {currentText ? (
        <View style={styles.previewBox}>
          <Text style={styles.previewLabel}>
            {t('dictation.preview')}:
          </Text>
          <Text style={styles.previewText}>{currentText}</Text>
        </View>
      ) : null}

      {nothingHeard ? (
        <Text style={[styles.hintText, { color: theme.colors.error }]} accessibilityLiveRegion="polite">
          {t('dictation.noSpeech')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 8,
  },
  container: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  disabledContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#F2F2F7',
    borderColor: '#C7C7CC',
  },
  contentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
  },
  buttonText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '600',
    color: '#007AFF',
  },
  listeningText: {
    color: '#FF3B30',
  },
  disabledText: {
    color: '#999',
  },
  rebuildText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#FF9500',
    fontWeight: '500',
  },
  previewBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#34C759', // Keep green for success/preview
  },
  previewLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginBottom: 4,
  },
  hintText: {
    marginTop: 8,
    fontSize: 13,
  },
  previewText: {
    fontSize: 15,
    lineHeight: 20,
  },
});
