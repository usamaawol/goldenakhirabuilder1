package io.github.usamaawol.goldenakhira;

import android.content.Context;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

final class AzanSyncMessageHandler {
    private static final String TAG = "AzanSyncBridge";
    private static final String MESSAGE_TYPE = "golden-akhira/azan-settings";

    private AzanSyncMessageHandler() {}

    static void handle(Context context, String message) {
        try {
            JSONObject envelope = new JSONObject(message);
            if (!MESSAGE_TYPE.equals(requireString(envelope, "type"))
                    || requireInt(envelope, "version") != 1) {
                Log.w(TAG, "Ignoring unsupported settings message.");
                return;
            }

            if ("missing-location".equals(envelope.optString("status"))) {
                Log.w(TAG, "Settings sync skipped because the web app has no saved location.");
                return;
            }

            JSONObject settings = requireObject(envelope, "settings");
            JSONObject location = requireObject(settings, "location");
            JSONObject reminder = requireObject(settings, "reminder");
            double latitude = requireNumber(location, "lat");
            double longitude = requireNumber(location, "lng");
            if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
                throw new IllegalArgumentException("Invalid coordinates.");
            }

            String method = requireString(settings, "method");
            if (!isSupportedMethod(method)) {
                throw new IllegalArgumentException("Unsupported prayer calculation method.");
            }
            String madhab = requireString(settings, "madhab");
            if (!"Hanafi".equals(madhab) && !"Shafi".equals(madhab)) {
                throw new IllegalArgumentException("Unsupported madhab.");
            }

            int prayerMask = requireMask(settings, "prayersMask");
            double rawVolume = requireNumber(settings, "volume");
            if (rawVolume < 0 || rawVolume > 1) {
                throw new IllegalArgumentException("Invalid Azan volume.");
            }
            int reminderMask = requireMask(reminder, "prayersMask");
            int reminderOffset = requireInt(reminder, "offsetMinutes");
            if (reminderOffset < 0 || reminderOffset > 60) {
                throw new IllegalArgumentException("Invalid reminder offset.");
            }

            AzanSyncConfig incoming = new AzanSyncConfig(
                    requireBoolean(settings, "enabled"),
                    optionalBoolean(
                            settings,
                            "notificationsEnabled",
                            AzanConfigStore.arePrayerNotificationsEnabled(context)),
                    latitude,
                    longitude,
                    method,
                    madhab,
                    prayerMask,
                    (float) rawVolume,
                    requireBoolean(reminder, "enabled"),
                    reminderMask,
                    reminderOffset);
            AzanSyncConfig current = readCurrentConfig(context);
            if (incoming.matches(current)) return;

            boolean rescheduleAzan = incoming.shouldRescheduleAzanComparedTo(current);
            boolean rescheduleReminders = incoming.shouldRescheduleRemindersComparedTo(current);
            AzanConfigStore.saveConfig(
                    context,
                    incoming.enabled,
                    incoming.latitude,
                    incoming.longitude,
                    incoming.method,
                    incoming.madhab,
                    incoming.prayersMask,
                    incoming.volume,
                    incoming.prayerNotificationsEnabled);
            AzanConfigStore.saveReminderConfig(
                    context,
                    incoming.remindersEnabled,
                    incoming.reminderPrayersMask,
                    incoming.reminderOffsetMinutes);

            if (rescheduleAzan) {
                if (incoming.enabled || incoming.prayerNotificationsEnabled) {
                    AzanScheduler.scheduleAzan(context);
                } else {
                    AzanScheduler.cancelAll(context);
                }
            }
            if (rescheduleReminders) {
                AzanScheduler.scheduleReminders(context);
            }
        } catch (JSONException | IllegalArgumentException exception) {
            Log.e(TAG, "Unable to apply Azan synchronization settings.", exception);
        }
    }

    private static AzanSyncConfig readCurrentConfig(Context context) {
        return new AzanSyncConfig(
                AzanConfigStore.isEnabled(context),
                AzanConfigStore.arePrayerNotificationsEnabled(context),
                AzanConfigStore.getLat(context),
                AzanConfigStore.getLng(context),
                AzanConfigStore.getMethod(context),
                AzanConfigStore.getMadhab(context),
                AzanConfigStore.getPrayersMask(context),
                AzanConfigStore.getVolume(context),
                AzanConfigStore.isReminderEnabled(context),
                AzanConfigStore.getReminderPrayersMask(context),
                AzanConfigStore.getReminderOffsetMinutes(context));
    }

    private static JSONObject requireObject(JSONObject object, String key) throws JSONException {
        Object value = object.get(key);
        if (!(value instanceof JSONObject)) {
            throw new IllegalArgumentException("Expected object for " + key + ".");
        }
        return (JSONObject) value;
    }

    private static String requireString(JSONObject object, String key) throws JSONException {
        Object value = object.get(key);
        if (!(value instanceof String)) {
            throw new IllegalArgumentException("Expected string for " + key + ".");
        }
        return (String) value;
    }

    private static boolean requireBoolean(JSONObject object, String key) throws JSONException {
        Object value = object.get(key);
        if (!(value instanceof Boolean)) {
            throw new IllegalArgumentException("Expected boolean for " + key + ".");
        }
        return (Boolean) value;
    }

    private static boolean optionalBoolean(JSONObject object, String key, boolean fallback)
            throws JSONException {
        return object.has(key) && !object.isNull(key)
                ? requireBoolean(object, key)
                : fallback;
    }

    private static double requireNumber(JSONObject object, String key) throws JSONException {
        Object value = object.get(key);
        if (!(value instanceof Number)) {
            throw new IllegalArgumentException("Expected number for " + key + ".");
        }
        double result = ((Number) value).doubleValue();
        if (!Double.isFinite(result)) {
            throw new IllegalArgumentException("Invalid number for " + key + ".");
        }
        return result;
    }

    private static int requireInt(JSONObject object, String key) throws JSONException {
        double value = requireNumber(object, key);
        if (value != Math.rint(value) || value < Integer.MIN_VALUE || value > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Expected integer for " + key + ".");
        }
        return (int) value;
    }

    private static int requireMask(JSONObject object, String key) throws JSONException {
        int mask = requireInt(object, key);
        if (mask < 0 || (mask & ~AzanConfigStore.ALL_PRAYERS_MASK) != 0) {
            throw new IllegalArgumentException("Invalid prayer mask.");
        }
        return mask;
    }

    private static boolean isSupportedMethod(String method) {
        return "UmmAlQura".equals(method)
                || "Egyptian".equals(method)
                || "Karachi".equals(method)
                || "Dubai".equals(method)
                || "NorthAmerica".equals(method)
                || "Kuwait".equals(method)
                || "Qatar".equals(method)
                || "Singapore".equals(method)
                || "Tehran".equals(method)
                || "Turkey".equals(method)
                || "MoonsightingCommittee".equals(method)
                || "MuslimWorldLeague".equals(method);
    }
}
