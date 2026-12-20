package io.github.usamaawol.goldenakhira;

import java.util.Objects;

final class AzanSyncConfig {
    final boolean enabled;
    final boolean prayerNotificationsEnabled;
    final double latitude;
    final double longitude;
    final String method;
    final String madhab;
    final int prayersMask;
    final float volume;
    final boolean remindersEnabled;
    final int reminderPrayersMask;
    final int reminderOffsetMinutes;

    AzanSyncConfig(
            boolean enabled,
            boolean prayerNotificationsEnabled,
            double latitude,
            double longitude,
            String method,
            String madhab,
            int prayersMask,
            float volume,
            boolean remindersEnabled,
            int reminderPrayersMask,
            int reminderOffsetMinutes) {
        this.enabled = enabled;
        this.prayerNotificationsEnabled = prayerNotificationsEnabled;
        this.latitude = latitude;
        this.longitude = longitude;
        this.method = method;
        this.madhab = madhab;
        this.prayersMask = prayersMask;
        this.volume = volume;
        this.remindersEnabled = remindersEnabled;
        this.reminderPrayersMask = reminderPrayersMask;
        this.reminderOffsetMinutes = reminderOffsetMinutes;
    }

    boolean matches(AzanSyncConfig other) {
        return other != null
                && enabled == other.enabled
                && prayerNotificationsEnabled == other.prayerNotificationsEnabled
                && Double.compare(latitude, other.latitude) == 0
                && Double.compare(longitude, other.longitude) == 0
                && Objects.equals(method, other.method)
                && Objects.equals(madhab, other.madhab)
                && prayersMask == other.prayersMask
                && Float.compare(volume, other.volume) == 0
                && remindersEnabled == other.remindersEnabled
                && reminderPrayersMask == other.reminderPrayersMask
                && reminderOffsetMinutes == other.reminderOffsetMinutes;
    }

    boolean shouldRescheduleAzanComparedTo(AzanSyncConfig previous) {
        return enabled != previous.enabled
                || prayerNotificationsEnabled != previous.prayerNotificationsEnabled
                || ((enabled || prayerNotificationsEnabled)
                && (calculationChanged(previous) || prayersMask != previous.prayersMask));
    }

    boolean shouldRescheduleRemindersComparedTo(AzanSyncConfig previous) {
        return remindersEnabled != previous.remindersEnabled
                || (remindersEnabled
                && (calculationChanged(previous)
                || reminderPrayersMask != previous.reminderPrayersMask
                || reminderOffsetMinutes != previous.reminderOffsetMinutes));
    }

    private boolean calculationChanged(AzanSyncConfig other) {
        return Double.compare(latitude, other.latitude) != 0
                || Double.compare(longitude, other.longitude) != 0
                || !Objects.equals(method, other.method)
                || !Objects.equals(madhab, other.madhab);
    }
}
