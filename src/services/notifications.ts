import notifee, { AndroidImportance, AuthorizationStatus, TriggerType } from '@notifee/react-native';
import {
  getMessaging,
  onMessage,
  setBackgroundMessageHandler,
  type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import { fromDayKey } from '../domain/dates';
import type { Recurring } from '../domain/models';
import { nextDue } from '../domain/recurrence';

const CHANNEL = 'spendlyst-general';
const PREFIX = 'bill-';

const createChannel = () =>
  notifee.createChannel({ id: CHANNEL, name: 'Reminders', importance: AndroidImportance.HIGH });

const androidOptions = {
  channelId: CHANNEL,
  smallIcon: 'ic_stat_notification',
  pressAction: { id: 'default' },
};

/** Call only from a user action. */
export async function requestNotificationPermission(): Promise<boolean> {
  const { authorizationStatus } = await notifee.requestPermission();
  return authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}

/** Replaces all scheduled bill reminders with one at 9 am on each next due day. */
export async function syncBillReminders(recurring: Recurring[], enabled: boolean) {
  const scheduled = await notifee.getTriggerNotificationIds();
  await Promise.all(
    scheduled.filter(id => id.startsWith(PREFIX)).map(id => notifee.cancelTriggerNotification(id)),
  );
  if (!enabled) {
    return;
  }
  await createChannel();
  for (const item of recurring) {
    const due = fromDayKey(nextDue(item));
    due.setHours(9);
    if (item.active && item.type === 'expense' && due.getTime() > Date.now()) {
      await notifee.createTriggerNotification(
        { id: PREFIX + item.id, title: `${item.name} is due today`, body: 'Open Spendlyst to record it.', android: androidOptions },
        { type: TriggerType.TIMESTAMP, timestamp: due.getTime() },
      );
    }
  }
}

async function displayRemote({ data, notification }: FirebaseMessagingTypes.RemoteMessage) {
  const title = notification?.title ?? (data?.title as string | undefined);
  const body = notification?.body ?? (data?.body as string | undefined);
  if (!title && !body) {
    return;
  }
  if (Platform.OS === 'android') {
    await createChannel();
  }
  await notifee.displayNotification({ title: title ?? 'Spendlyst', body, android: androidOptions });
}

/** Handlers that must be registered outside the React tree. */
export function registerBackgroundHandlers() {
  setBackgroundMessageHandler(getMessaging(), async message => {
    // The system already shows messages that carry a notification block.
    if (!message.notification) {
      await displayRemote(message);
    }
  });
  notifee.onBackgroundEvent(async () => {});
}

export const listenForForegroundMessages = () => onMessage(getMessaging(), displayRemote);
