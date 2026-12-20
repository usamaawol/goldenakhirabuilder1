package io.github.usamaawol.goldenakhira;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public final class AzanScheduler {
    private static final String TAG = "AzanScheduler";
    private static final int REQUEST_CODE_BASE = 4100;
    private static final int REMINDER_REQUEST_CODE_BASE = 4200;

    private AzanScheduler() {}

    public static void cancelAll(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int i = 0; i < 5; i++) {
            PendingIntent pi = buildAlarmPendingIntent(context, i, "", "", PendingIntent.FLAG_NO_CREATE);
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }
    }

    public static void cancelReminders(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int i = 0; i < 5; i++) {
            PendingIntent pi = buildReminderPendingIntent(context, i, "", "", 0, PendingIntent.FLAG_NO_CREATE);
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }
    }

    public static void scheduleAll(Context context) {
        scheduleAzanAlarms(context);
        scheduleReminders(context);
    }

    public static void scheduleAzan(Context context) {
        scheduleAzanAlarms(context);
    }

    private static void scheduleAzanAlarms(Context context) {
        cancelAll(context);
        if (!AzanConfigStore.isEnabled(context)
                && !AzanConfigStore.arePrayerNotificationsEnabled(context)) return;

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        double lat = AzanConfigStore.getLat(context);
        double lng = AzanConfigStore.getLng(context);
        String method = AzanConfigStore.getMethod(context);
        String madhab = AzanConfigStore.getMadhab(context);

        long now = System.currentTimeMillis();
        Calendar today = Calendar.getInstance();
        Calendar tomorrow = (Calendar) today.clone();
        tomorrow.add(Calendar.DAY_OF_YEAR, 1);

        long[] todayTimes = PrayerTimeCalculator.calculateForDate(today, lat, lng, method, madhab);
        long[] tomorrowTimes = PrayerTimeCalculator.calculateForDate(tomorrow, lat, lng, method, madhab);

        SimpleDateFormat dateFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);

        for (int i = 0; i < 5; i++) {
            if (!AzanConfigStore.isPrayerEnabled(context, i)) continue;

            long targetTime = todayTimes[i] > now + 2000L ? todayTimes[i] : tomorrowTimes[i];
            String dateKey = dateFmt.format(new Date(targetTime));
            String prayerKey = PrayerTimeCalculator.PRAYER_KEYS[i];
            String dedupeKey = dateKey + ":" + prayerKey;

            if (dedupeKey.equals(AzanConfigStore.getLastFiredKey(context))) {
                targetTime = tomorrowTimes[i];
                dateKey = dateFmt.format(new Date(targetTime));
                dedupeKey = dateKey + ":" + prayerKey;
            }

            PendingIntent alarmPi = buildAlarmPendingIntent(
                    context,
                    i,
                    prayerKey,
                    dedupeKey,
                    PendingIntent.FLAG_UPDATE_CURRENT);
            if (alarmPi == null) continue;

            Intent showIntent = new Intent(context, LauncherActivity.class);
            PendingIntent showPi = PendingIntent.getActivity(
                    context,
                    REQUEST_CODE_BASE + 100 + i,
                    showIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            scheduleAlarm(am, alarmPi, showPi, targetTime);
        }
    }

    public static void scheduleReminders(Context context) {
        cancelReminders(context);
        if (!AzanConfigStore.isReminderEnabled(context)) return;

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        double lat = AzanConfigStore.getLat(context);
        double lng = AzanConfigStore.getLng(context);
        String method = AzanConfigStore.getMethod(context);
        String madhab = AzanConfigStore.getMadhab(context);
        int offsetMinutes = AzanConfigStore.getReminderOffsetMinutes(context);
        long leadMs = offsetMinutes * 60_000L;

        long now = System.currentTimeMillis();
        Calendar today = Calendar.getInstance();
        Calendar tomorrow = (Calendar) today.clone();
        tomorrow.add(Calendar.DAY_OF_YEAR, 1);

        long[] todayTimes = PrayerTimeCalculator.calculateForDate(today, lat, lng, method, madhab);
        long[] tomorrowTimes = PrayerTimeCalculator.calculateForDate(tomorrow, lat, lng, method, madhab);

        SimpleDateFormat dateFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);

        for (int i = 0; i < 5; i++) {
            if (!AzanConfigStore.isReminderPrayerEnabled(context, i)) continue;

            long todayTarget = todayTimes[i] - leadMs;
            long tomorrowTarget = tomorrowTimes[i] - leadMs;
            long targetTime = todayTarget > now + 2000L ? todayTarget : tomorrowTarget;
            String dateKey = dateFmt.format(new Date(targetTime));
            String prayerKey = PrayerTimeCalculator.PRAYER_KEYS[i];
            String dedupeKey = dateKey + ":reminder:" + prayerKey;

            if (dedupeKey.equals(AzanConfigStore.getLastFiredReminderKey(context))) {
                targetTime = tomorrowTarget;
                dateKey = dateFmt.format(new Date(targetTime));
                dedupeKey = dateKey + ":reminder:" + prayerKey;
            }

            PendingIntent remPi = buildReminderPendingIntent(
                    context,
                    i,
                    prayerKey,
                    dedupeKey,
                    offsetMinutes,
                    PendingIntent.FLAG_UPDATE_CURRENT);
            if (remPi == null) continue;

            Intent showIntent = new Intent(context, LauncherActivity.class);
            PendingIntent showPi = PendingIntent.getActivity(
                    context,
                    REMINDER_REQUEST_CODE_BASE + 100 + i,
                    showIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            scheduleAlarm(am, remPi, showPi, targetTime);
        }
    }

    private static void scheduleAlarm(
            AlarmManager alarmManager,
            PendingIntent alarmIntent,
            PendingIntent showIntent,
            long targetTime) {
        if (canScheduleExact(alarmManager)) {
            try {
                alarmManager.setAlarmClock(
                        new AlarmManager.AlarmClockInfo(targetTime, showIntent),
                        alarmIntent);
                return;
            } catch (SecurityException exception) {
                Log.e(TAG, "Exact-alarm access changed while scheduling; using an inexact fallback.", exception);
            }
        } else {
            Log.w(TAG, "Exact-alarm access is unavailable; background Azan playback may be delayed or blocked.");
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, targetTime, alarmIntent);
        } else {
            alarmManager.set(AlarmManager.RTC_WAKEUP, targetTime, alarmIntent);
        }
    }

    private static PendingIntent buildReminderPendingIntent(
            Context context,
            int prayerIndex,
            String prayerKey,
            String dedupeKey,
            int offsetMinutes,
            int baseFlags) {
        Intent intent = new Intent(context, AzanAlarmReceiver.class);
        intent.setAction(AzanAlarmReceiver.ACTION_PRAYER_REMINDER);
        intent.putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, prayerIndex);
        intent.putExtra(AzanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKey);
        intent.putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, dedupeKey);
        intent.putExtra(AzanAlarmReceiver.EXTRA_OFFSET_MINUTES, offsetMinutes);
        return PendingIntent.getBroadcast(
                context,
                REMINDER_REQUEST_CODE_BASE + prayerIndex,
                intent,
                baseFlags | PendingIntent.FLAG_IMMUTABLE);
    }

    public static boolean canScheduleExact(AlarmManager am) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return am.canScheduleExactAlarms();
        }
        return true;
    }

    public static String getNextScheduledSummary(Context context) {
        if (!AzanConfigStore.isEnabled(context)) return "Disabled";
        double lat = AzanConfigStore.getLat(context);
        double lng = AzanConfigStore.getLng(context);
        String method = AzanConfigStore.getMethod(context);
        String madhab = AzanConfigStore.getMadhab(context);

        long now = System.currentTimeMillis();
        Calendar today = Calendar.getInstance();
        Calendar tomorrow = (Calendar) today.clone();
        tomorrow.add(Calendar.DAY_OF_YEAR, 1);

        long[] todayTimes = PrayerTimeCalculator.calculateForDate(today, lat, lng, method, madhab);
        long[] tomorrowTimes = PrayerTimeCalculator.calculateForDate(tomorrow, lat, lng, method, madhab);

        long bestTime = Long.MAX_VALUE;
        int bestIdx = -1;
        for (int i = 0; i < 5; i++) {
            if (!AzanConfigStore.isPrayerEnabled(context, i)) continue;
            long candidate = todayTimes[i] > now + 2000L ? todayTimes[i] : tomorrowTimes[i];
            if (candidate < bestTime) {
                bestTime = candidate;
                bestIdx = i;
            }
        }
        if (bestIdx < 0) return "No prayers enabled";
        SimpleDateFormat timeFmt = new SimpleDateFormat("EEE HH:mm", Locale.getDefault());
        return PrayerTimeCalculator.PRAYER_LABELS[bestIdx] + " at " + timeFmt.format(new Date(bestTime));
    }

    private static PendingIntent buildAlarmPendingIntent(
            Context context,
            int prayerIndex,
            String prayerKey,
            String dedupeKey,
            int baseFlags) {
        Intent intent = new Intent(context, AzanAlarmReceiver.class);
        intent.setAction(AzanAlarmReceiver.ACTION_AZAN_ALARM);
        intent.putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, prayerIndex);
        intent.putExtra(AzanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKey);
        intent.putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, dedupeKey);
        return PendingIntent.getBroadcast(
                context,
                REQUEST_CODE_BASE + prayerIndex,
                intent,
                baseFlags | PendingIntent.FLAG_IMMUTABLE);
    }
}
