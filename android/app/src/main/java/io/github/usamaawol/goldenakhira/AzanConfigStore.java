package io.github.usamaawol.goldenakhira;

import android.content.Context;
import android.content.SharedPreferences;

public final class AzanConfigStore {
    private static final String PREFS_NAME = "golden_akhira_azan";
    private static final String KEY_ENABLED = "enabled";
    private static final String KEY_PRAYER_NOTIFICATIONS_ENABLED = "prayer_notifications_enabled";
    private static final String KEY_LAT = "lat";
    private static final String KEY_LNG = "lng";
    private static final String KEY_METHOD = "method";
    private static final String KEY_MADHAB = "madhab";
    private static final String KEY_PRAYERS_MASK = "prayers_mask";
    private static final String KEY_VOLUME = "volume";
    private static final String KEY_LAST_FIRED_KEY = "last_fired_key";
    private static final String KEY_ONBOARDING_COMPLETED = "onboarding_completed";
    private static final String KEY_MANUAL_LOCATION_CONFIRMED = "manual_location_confirmed";
    private static final String KEY_REMINDER_ENABLED = "reminder_enabled";
    private static final String KEY_REMINDER_MASK = "reminder_prayers_mask";
    private static final String KEY_REMINDER_OFFSET_MINUTES = "reminder_offset_minutes";
    private static final String KEY_LAST_FIRED_REMINDER_KEY = "last_fired_reminder_key";

    // Default Makkah coordinates if user hasn't synced yet
    public static final double DEFAULT_LAT = 21.4225;
    public static final double DEFAULT_LNG = 39.8262;
    public static final int ALL_PRAYERS_MASK = 0b11111; // Fajr(1), Dhuhr(2), Asr(4), Maghrib(8), Isha(16)

    private AzanConfigStore() {}

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static boolean isEnabled(Context context) {
        return prefs(context).getBoolean(KEY_ENABLED, false);
    }

    public static void setEnabled(Context context, boolean enabled) {
        prefs(context).edit().putBoolean(KEY_ENABLED, enabled).apply();
    }

    public static boolean arePrayerNotificationsEnabled(Context context) {
        return prefs(context).getBoolean(KEY_PRAYER_NOTIFICATIONS_ENABLED, false);
    }

    public static double getLat(Context context) {
        return Double.longBitsToDouble(
                prefs(context).getLong(KEY_LAT, Double.doubleToRawLongBits(DEFAULT_LAT)));
    }

    public static double getLng(Context context) {
        return Double.longBitsToDouble(
                prefs(context).getLong(KEY_LNG, Double.doubleToRawLongBits(DEFAULT_LNG)));
    }

    public static String getMethod(Context context) {
        return prefs(context).getString(KEY_METHOD, "MuslimWorldLeague");
    }

    public static String getMadhab(Context context) {
        return prefs(context).getString(KEY_MADHAB, "Shafi");
    }

    public static int getPrayersMask(Context context) {
        return prefs(context).getInt(KEY_PRAYERS_MASK, ALL_PRAYERS_MASK);
    }

    public static boolean isPrayerEnabled(Context context, int prayerIndex) {
        return (getPrayersMask(context) & (1 << prayerIndex)) != 0;
    }

    public static float getVolume(Context context) {
        return prefs(context).getFloat(KEY_VOLUME, 1.0f);
    }

    public static String getLastFiredKey(Context context) {
        return prefs(context).getString(KEY_LAST_FIRED_KEY, "");
    }

    public static void setLastFiredKey(Context context, String key) {
        prefs(context).edit().putString(KEY_LAST_FIRED_KEY, key).apply();
    }

    public static boolean isOnboardingCompleted(Context context) {
        return prefs(context).getBoolean(KEY_ONBOARDING_COMPLETED, false);
    }

    public static void setOnboardingCompleted(Context context, boolean completed) {
        prefs(context).edit().putBoolean(KEY_ONBOARDING_COMPLETED, completed).apply();
    }

    public static boolean isManualLocationConfirmed(Context context) {
        return prefs(context).getBoolean(KEY_MANUAL_LOCATION_CONFIRMED, false);
    }

    public static void setManualLocationConfirmed(Context context, boolean confirmed) {
        prefs(context).edit().putBoolean(KEY_MANUAL_LOCATION_CONFIRMED, confirmed).apply();
    }

    public static boolean isReminderEnabled(Context context) {
        return prefs(context).getBoolean(KEY_REMINDER_ENABLED, false);
    }

    public static int getReminderPrayersMask(Context context) {
        return prefs(context).getInt(KEY_REMINDER_MASK, ALL_PRAYERS_MASK);
    }

    public static boolean isReminderPrayerEnabled(Context context, int prayerIndex) {
        return (getReminderPrayersMask(context) & (1 << prayerIndex)) != 0;
    }

    public static int getReminderOffsetMinutes(Context context) {
        return prefs(context).getInt(KEY_REMINDER_OFFSET_MINUTES, 0);
    }

    public static String getLastFiredReminderKey(Context context) {
        return prefs(context).getString(KEY_LAST_FIRED_REMINDER_KEY, "");
    }

    public static void setLastFiredReminderKey(Context context, String key) {
        prefs(context).edit().putString(KEY_LAST_FIRED_REMINDER_KEY, key).apply();
    }

    public static void saveReminderConfig(
            Context context,
            boolean enabled,
            int prayersMask,
            int offsetMinutes) {
        int clampedOffset = Math.max(0, Math.min(60, offsetMinutes));
        prefs(context)
                .edit()
                .putBoolean(KEY_REMINDER_ENABLED, enabled)
                .putInt(KEY_REMINDER_MASK, prayersMask)
                .putInt(KEY_REMINDER_OFFSET_MINUTES, clampedOffset)
                .apply();
    }

    public static void saveConfig(
            Context context,
            boolean enabled,
            double lat,
            double lng,
            String method,
            String madhab,
            int prayersMask,
            float volume) {
        saveConfig(
                context,
                enabled,
                lat,
                lng,
                method,
                madhab,
                prayersMask,
                volume,
                arePrayerNotificationsEnabled(context));
    }

    public static void saveConfig(
            Context context,
            boolean enabled,
            double lat,
            double lng,
            String method,
            String madhab,
            int prayersMask,
            float volume,
            boolean prayerNotificationsEnabled) {
        float clampedVol = Math.max(0.0f, Math.min(1.0f, volume));
        prefs(context)
                .edit()
                .putBoolean(KEY_ENABLED, enabled)
                .putBoolean(KEY_PRAYER_NOTIFICATIONS_ENABLED, prayerNotificationsEnabled)
                .putLong(KEY_LAT, Double.doubleToRawLongBits(lat))
                .putLong(KEY_LNG, Double.doubleToRawLongBits(lng))
                .putString(KEY_METHOD, method != null && !method.isEmpty() ? method : "MuslimWorldLeague")
                .putString(KEY_MADHAB, "Hanafi".equalsIgnoreCase(madhab) ? "Hanafi" : "Shafi")
                .putInt(KEY_PRAYERS_MASK, prayersMask)
                .putFloat(KEY_VOLUME, clampedVol)
                .apply();
    }
}
