package io.github.usamaawol.goldenakhira;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

public class AzanAlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_AZAN_ALARM = "io.github.usamaawol.goldenakhira.ACTION_AZAN_ALARM";
    public static final String ACTION_PRAYER_REMINDER = "io.github.usamaawol.goldenakhira.ACTION_PRAYER_REMINDER";
    public static final String EXTRA_PRAYER_INDEX = "prayer_index";
    public static final String EXTRA_PRAYER_KEY = "prayer_key";
    public static final String EXTRA_DEDUPE_KEY = "dedupe_key";
    public static final String EXTRA_OFFSET_MINUTES = "offset_minutes";
    private static final String FALLBACK_CHANNEL_ID = "golden_akhira_prayer_fallback";
    private static final String REMINDER_CHANNEL_ID = "golden_akhira_prayer_reminders";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (ACTION_PRAYER_REMINDER.equals(action)) {
            handlePrayerReminder(context, intent);
            return;
        }
        if (!AzanConfigStore.isEnabled(context)) return;

        int prayerIndex = intent.getIntExtra(EXTRA_PRAYER_INDEX, -1);
        String dedupeKey = intent.getStringExtra(EXTRA_DEDUPE_KEY);
        if (dedupeKey != null && !dedupeKey.isEmpty()) {
            if (dedupeKey.equals(AzanConfigStore.getLastFiredKey(context))) {
                return;
            }
            AzanConfigStore.setLastFiredKey(context, dedupeKey);
        }

        String prayerLabel = (prayerIndex >= 0 && prayerIndex < PrayerTimeCalculator.PRAYER_LABELS.length)
                ? PrayerTimeCalculator.PRAYER_LABELS[prayerIndex]
                : "Prayer Time";

        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        PowerManager.WakeLock wakeLock = null;
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "GoldenAhkira:AzanWakeLock");
            wakeLock.acquire(15000L);
        }

        try {
            Intent serviceIntent = new Intent(context, AzanPlaybackService.class);
            serviceIntent.setAction(AzanPlaybackService.ACTION_START_AZAN);
            serviceIntent.putExtra(AzanPlaybackService.EXTRA_PRAYER_LABEL, prayerLabel);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(serviceIntent);
                } else {
                    context.startService(serviceIntent);
                }
            } catch (RuntimeException blockedEx) {
                // On Android 12+, if exact-alarm permission is not granted, OS may block background FGS start.
                postFallbackNotification(context, prayerLabel);
            }
            AzanScheduler.scheduleAll(context);
        } finally {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        }
    }

    private void postFallbackNotification(Context context, String prayerLabel) {
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(FALLBACK_CHANNEL_ID) == null) {
            NotificationChannel ch = new NotificationChannel(
                    FALLBACK_CHANNEL_ID,
                    "Prayer Reminders",
                    NotificationManager.IMPORTANCE_HIGH);
            nm.createNotificationChannel(ch);
        }
        Intent openIntent = new Intent(context, LauncherActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
                context,
                9101,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(context, FALLBACK_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification_icon)
                .setContentTitle("Golden Ahkira — " + prayerLabel)
                .setContentText("It is time for " + prayerLabel + " prayer. Grant Exact Alarms for automatic Azan.")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(openPi)
                .build();
        nm.notify(9102, n);
    }

    private void handlePrayerReminder(Context context, Intent intent) {
        if (!AzanConfigStore.isReminderEnabled(context)) return;

        int prayerIndex = intent.getIntExtra(EXTRA_PRAYER_INDEX, -1);
        String dedupeKey = intent.getStringExtra(EXTRA_DEDUPE_KEY);
        if (dedupeKey != null && !dedupeKey.isEmpty()) {
            if (dedupeKey.equals(AzanConfigStore.getLastFiredReminderKey(context))) {
                return;
            }
            AzanConfigStore.setLastFiredReminderKey(context, dedupeKey);
        }

        String prayerLabel = (prayerIndex >= 0 && prayerIndex < PrayerTimeCalculator.PRAYER_LABELS.length)
                ? PrayerTimeCalculator.PRAYER_LABELS[prayerIndex]
                : "Prayer Time";
        int offsetMinutes = intent.getIntExtra(EXTRA_OFFSET_MINUTES, AzanConfigStore.getReminderOffsetMinutes(context));

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(REMINDER_CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                        REMINDER_CHANNEL_ID,
                        "Prayer Reminders",
                        NotificationManager.IMPORTANCE_HIGH);
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
            Intent openIntent = new Intent(context, LauncherActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openPi = PendingIntent.getActivity(
                    context,
                    9200 + Math.max(0, prayerIndex),
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

            String body = offsetMinutes > 0
                    ? prayerLabel + " prayer will be in " + offsetMinutes + " minutes."
                    : "It is now time for " + prayerLabel + " prayer.";

            Notification n = new NotificationCompat.Builder(context, REMINDER_CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_notification_icon)
                    .setContentTitle("Golden Ahkira — " + prayerLabel)
                    .setContentText(body)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setDefaults(NotificationCompat.DEFAULT_ALL)
                    .setAutoCancel(true)
                    .setContentIntent(openPi)
                    .build();
            nm.notify(9200 + Math.max(0, prayerIndex), n);
        }

        AzanScheduler.scheduleReminders(context);
    }
}
