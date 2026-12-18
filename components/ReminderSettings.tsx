import { Spacing } from '@/constants/theme';
import { useTranslation } from '@/hooks/useTranslation';
import {
  hasAutostartSetting,
  hasExactAlarmSetting,
  openAutostartSettings,
  openExactAlarmSettings,
} from '@/lib/notifications/reminderSettings';
import Constants from 'expo-constants';
import React from 'react';
import { StyleSheet } from 'react-native';
import { Card, List } from 'react-native-paper';

/** Links to the phone settings that reminders depend on. Renders nothing where none apply. */
export default function ReminderSettings() {
  const { t } = useTranslation();
  const packageName = Constants.expoConfig?.android?.package;
  const showExactAlarms = hasExactAlarmSetting() && !!packageName;
  const showAutostart = hasAutostartSetting();

  if (!showExactAlarms && !showAutostart) return null;

  return (
    <List.Section>
      <List.Subheader>{t('settings.reliableReminders')}</List.Subheader>
      <Card style={styles.card} mode="elevated">
        <Card.Content style={styles.content}>
          {showExactAlarms && (
            <List.Item
              title={t('settings.exactAlarms')}
              description={t('settings.exactAlarmsDescription')}
              descriptionNumberOfLines={4}
              left={props => <List.Icon {...props} icon="alarm" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => openExactAlarmSettings(packageName)}
            />
          )}
          {showAutostart && (
            <List.Item
              title={t('settings.autostart')}
              description={t('settings.autostartDescription', { app: Constants.expoConfig?.name })}
              descriptionNumberOfLines={4}
              left={props => <List.Icon {...props} icon="power" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={openAutostartSettings}
            />
          )}
        </Card.Content>
      </Card>
    </List.Section>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.lg,
  },
  content: {
    padding: 0,
  },
});
