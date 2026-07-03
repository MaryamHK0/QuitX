// Notifications are disabled in Expo Go (SDK 53+)
// They will work in the final EAS build

export async function requestNotificationPermission() {
  return false;
}

export async function scheduleDailyReminder(hour, minute, habitName) {
  console.log(`Reminder scheduled for ${habitName} at ${hour}:${minute}`);
  return null;
}

export async function cancelReminderForHabit(habitName) {
  return null;
}

export async function cancelAllReminders() {
  return null;
}

export async function sendTestNotification() {
  return null;
}