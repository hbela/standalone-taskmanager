import { useTranslation } from '@/hooks/useTranslation';
import {
  canScheduleExactAlarms,
  onExactAlarmPromptRequest,
  openExactAlarmSettings,
  rescheduleReminders,
} from '@/lib/notifications/exactAlarm';
import { logError } from '@/utils/errorHandler';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Button, Dialog, Paragraph, Portal } from 'react-native-paper';

/**
 * Asks for the "Alarms & reminders" permission when a reminder was scheduled
 * without it, and makes the waiting reminders exact once it is granted.
 */
export default function ExactAlarmPrompt() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const waitingForSettings = useRef(false);

  useEffect(() => onExactAlarmPromptRequest(() => setVisible(true)), []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active' || !waitingForSettings.current) return;
      waitingForSettings.current = false;
      if (canScheduleExactAlarms()) {
        rescheduleReminders().catch(error => logError('ExactAlarm', error));
      }
    });
    return () => subscription.remove();
  }, []);

  const openSettings = () => {
    setVisible(false);
    waitingForSettings.current = openExactAlarmSettings();
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={() => setVisible(false)}>
        <Dialog.Title>{t('exactAlarm.title')}</Dialog.Title>
        <Dialog.Content>
          <Paragraph>{t('exactAlarm.body')}</Paragraph>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setVisible(false)}>{t('exactAlarm.notNow')}</Button>
          <Button mode="contained" onPress={openSettings}>{t('exactAlarm.openSettings')}</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
