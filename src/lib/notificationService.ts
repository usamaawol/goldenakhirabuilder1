export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) {
    console.log("This browser does not support notifications");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
}

export function showNotification(title: string, options?: NotificationOptions) {
  if (Notification.permission === "granted") {
    new Notification(title, {
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      ...options,
    });
  }
}

export function scheduleDailyReminders() {
  // Schedule morning azkar reminder (6 AM)
  scheduleNotification("Morning Azkar Reminder", "Time for your morning azkar! 🌅", 6, 0);
  
  // Schedule evening azkar reminder (6 PM)
  scheduleNotification("Evening Azkar Reminder", "Don't forget your evening azkar! 🌆", 18, 0);
  
  // Schedule sleep azkar reminder (10 PM)
  scheduleNotification("Sleep Azkar Reminder", "Complete your sleep azkar before bed! 🌙", 22, 0);
}

function scheduleNotification(title: string, body: string, hour: number, minute: number) {
  const now = new Date();
  const scheduledTime = new Date();
  scheduledTime.setHours(hour, minute, 0, 0);
  
  // If time has passed today, schedule for tomorrow
  if (scheduledTime <= now) {
    scheduledTime.setDate(scheduledTime.getDate() + 1);
  }
  
  const timeUntilNotification = scheduledTime.getTime() - now.getTime();
  
  setTimeout(() => {
    showNotification(title, { body });
    // Reschedule for next day
    scheduleNotification(title, body, hour, minute);
  }, timeUntilNotification);
}
