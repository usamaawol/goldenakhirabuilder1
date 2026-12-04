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
    public static final String EXTRA_PRAYER_INDEX = "prayer_index";
    public static final String EXTRA_PRAYER_KEY = "prayer_key";
    public static final String EXTRA_DEDUPE_KEY = "dedupe_key";
    private static final String FALLBACK_CHANNEL_ID = "golden_akhira_prayer_fallback";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !AzanConfigStore.isEnabled(context)) return;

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
}
