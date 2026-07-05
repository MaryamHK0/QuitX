import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'quitx_reminders';

// Required so notifications actually display while the app is open (foreground).
// Without this, iOS in particular schedules but never shows them.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Habit Reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

async function getStoredReminders() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function setStoredReminders(reminders) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
}

export async function requestNotificationPermission() {
  await ensureAndroidChannel();
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
}

export async function scheduleDailyReminder(hour, minute, habitName) {
  await ensureAndroidChannel();

  // If a reminder already exists for this habit, cancel it first to avoid duplicates.
  await cancelReminderForHabit(habitName);

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🔔 Habit Reminder',
      body: `Time for: ${habitName}`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  const reminders = await getStoredReminders();
  reminders.push({ id: identifier, habitName, hour, minute, enabled: true });
  await setStoredReminders(reminders);

  return identifier;
}

export async function cancelReminderForHabit(habitName) {
  const reminders = await getStoredReminders();
  const existing = reminders.find((r) => r.habitName === habitName);
  if (existing) {
    await Notifications.cancelScheduledNotificationAsync(existing.id);
  }
  const updated = reminders.filter((r) => r.habitName !== habitName);
  await setStoredReminders(updated);
  return null;
}

export async function cancelAllReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await setStoredReminders([]);
  return null;
}

export async function getAllReminders() {
  return await getStoredReminders();
}

export async function toggleReminder(habitName, enabled, hour, minute) {
  if (enabled) {
    await scheduleDailyReminder(hour, minute, habitName);
  } else {
    await cancelReminderForHabit(habitName);
  }
  return { success: true };
}

export async function sendTestNotification() {
  await ensureAndroidChannel();
  return await Notifications.scheduleNotificationAsync({
    content: {
      title: '✅ Test Notification',
      body: 'If you can see this, local reminders are working.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      repeats: false,
    },
  });
}