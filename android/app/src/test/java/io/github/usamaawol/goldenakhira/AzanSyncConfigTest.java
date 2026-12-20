package io.github.usamaawol.goldenakhira;

import org.junit.Test;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class AzanSyncConfigTest {
    private AzanSyncConfig config(
            boolean enabled,
            double latitude,
            int prayersMask,
            boolean remindersEnabled,
            int reminderMask,
            int reminderOffset) {
        return config(enabled, false, latitude, prayersMask, remindersEnabled, reminderMask, reminderOffset);
    }

    private AzanSyncConfig config(
            boolean enabled,
            boolean prayerNotificationsEnabled,
            double latitude,
            int prayersMask,
            boolean remindersEnabled,
            int reminderMask,
            int reminderOffset) {
        return new AzanSyncConfig(
                enabled,
                prayerNotificationsEnabled,
                latitude,
                38.74,
                "MuslimWorldLeague",
                "Shafi",
                prayersMask,
                0.85f,
                remindersEnabled,
                reminderMask,
                reminderOffset);
    }

    @Test
    public void identicalConfigurationDoesNotRescheduleAlarms() {
        AzanSyncConfig current = config(true, 9.03, 31, true, 21, 15);
        AzanSyncConfig repeated = config(true, 9.03, 31, true, 21, 15);

        assertTrue(repeated.matches(current));
        assertFalse(repeated.shouldRescheduleAzanComparedTo(current));
        assertFalse(repeated.shouldRescheduleRemindersComparedTo(current));
    }

    @Test
    public void locationChangeReschedulesOnlyEnabledAlarmTypes() {
        AzanSyncConfig current = config(false, 9.03, 31, true, 21, 15);
        AzanSyncConfig changedLocation = config(false, 9.04, 31, true, 21, 15);

        assertFalse(changedLocation.shouldRescheduleAzanComparedTo(current));
        assertTrue(changedLocation.shouldRescheduleRemindersComparedTo(current));
    }

    @Test
    public void changingAzanVolumeDoesNotRescheduleAlarmTimes() {
        AzanSyncConfig current = config(true, 9.03, 31, false, 21, 15);
        AzanSyncConfig changedVolume = new AzanSyncConfig(
                true, false, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.5f,
                false, 21, 15);

        assertFalse(changedVolume.matches(current));
        assertFalse(changedVolume.shouldRescheduleAzanComparedTo(current));
    }

    @Test
    public void changedPrayerSelectionReschedulesOnlyEnabledAzan() {
        AzanSyncConfig current = config(true, 9.03, 31, false, 21, 15);
        AzanSyncConfig changedPrayerSelection = config(true, 9.03, 15, false, 21, 15);

        assertFalse(changedPrayerSelection.matches(current));
        assertTrue(changedPrayerSelection.shouldRescheduleAzanComparedTo(current));
        assertFalse(changedPrayerSelection.shouldRescheduleRemindersComparedTo(current));
    }

    @Test
    public void changedReminderOffsetReschedulesOnlyEnabledReminders() {
        AzanSyncConfig current = config(false, 9.03, 31, true, 21, 15);
        AzanSyncConfig changedReminderOffset = config(false, 9.03, 31, true, 21, 10);

        assertFalse(changedReminderOffset.matches(current));
        assertFalse(changedReminderOffset.shouldRescheduleAzanComparedTo(current));
        assertTrue(changedReminderOffset.shouldRescheduleRemindersComparedTo(current));
    }

    @Test
    public void prayerNotificationToggleReschedulesNativePrayerAlarmsWithoutEnablingAudio() {
        AzanSyncConfig current = config(false, false, 9.03, 31, false, 31, 0);
        AzanSyncConfig notificationsEnabled = config(false, true, 9.03, 31, false, 31, 0);

        assertTrue(notificationsEnabled.shouldRescheduleAzanComparedTo(current));
        assertFalse(notificationsEnabled.enabled);
        assertTrue(notificationsEnabled.prayerNotificationsEnabled);
    }
}
