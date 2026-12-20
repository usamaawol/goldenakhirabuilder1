package io.github.usamaawol.goldenakhira;

import android.Manifest;
import android.app.Application;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.media.AudioManager;
import android.media.MediaPlayer;

import org.junit.Before;
import org.junit.After;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowMediaPlayer;
import org.robolectric.shadows.ShadowAlarmManager;
import org.robolectric.util.ReflectionHelpers;
import org.robolectric.RuntimeEnvironment;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class AzanAlarmFlowTest {
    private Application application;
    private NotificationManager notificationManager;

    @Before
    public void setUp() {
        application = RuntimeEnvironment.getApplication();
        ShadowAlarmManager.reset();
        ShadowMediaPlayer.setMediaInfoProvider(source -> new ShadowMediaPlayer.MediaInfo(200_000, 0));
        application.getSharedPreferences("golden_akhira_azan", Context.MODE_PRIVATE)
                .edit()
                .clear()
                .commit();
        notificationManager = (NotificationManager)
                application.getSystemService(Context.NOTIFICATION_SERVICE);
        notificationManager.cancelAll();
    }

    @After
    public void tearDown() {
        ShadowMediaPlayer.resetStaticState();
        ShadowAlarmManager.reset();
    }

    @Test
    public void prayerAlarmStartsForegroundPlaybackFromBundledAudio() throws Exception {
        AzanConfigStore.saveConfig(
                application, true, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.8f);
        Intent alarm = new Intent(application, AzanAlarmReceiver.class)
                .setAction(AzanAlarmReceiver.ACTION_AZAN_ALARM)
                .putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, PrayerTimeCalculator.PRAYER_FAJR)
                .putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, "2026-12-10:fajr");

        new AzanAlarmReceiver().onReceive(application, alarm);

        Intent playbackIntent = shadowOf(application).getNextStartedService();
        assertNotNull(playbackIntent);
        assertEquals(AzanPlaybackService.class.getName(), playbackIntent.getComponent().getClassName());
        assertEquals(AzanPlaybackService.ACTION_START_AZAN, playbackIntent.getAction());
        assertEquals("Fajr", playbackIntent.getStringExtra(AzanPlaybackService.EXTRA_PRAYER_LABEL));

        try (AssetFileDescriptor audio = application.getResources()
                .openRawResourceFd(R.raw.makkah_azan)) {
            assertTrue("Azan must be packaged for offline playback", audio.getLength() > 0);
        }

        ServiceController<AzanPlaybackService> controller =
                Robolectric.buildService(AzanPlaybackService.class, playbackIntent).create();
        AzanPlaybackService service = controller.get();
        AudioManager audioManager = (AudioManager) application.getSystemService(Context.AUDIO_SERVICE);
        shadowOf(audioManager).setNextFocusRequestResponse(AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        service.onStartCommand(playbackIntent, 0, 1);
        assertEquals(9001, shadowOf(service).getLastForegroundNotificationId());
        MediaPlayer mediaPlayer = ReflectionHelpers.getField(service, "mediaPlayer");
        assertNotNull(mediaPlayer);
        ShadowMediaPlayer shadowPlayer = ShadowMediaPlayer.class.cast(
                org.robolectric.shadow.api.Shadow.extract(mediaPlayer));
        assertEquals("Bundled player should be active after the alarm service starts",
                ShadowMediaPlayer.State.STARTED, shadowPlayer.getState());

        service.onStartCommand(
                new Intent(application, AzanPlaybackService.class)
                        .setAction(AzanPlaybackService.ACTION_STOP_AZAN),
                0,
                2);
        assertTrue(shadowOf(service).isForegroundStopped());
        assertFalse(shadowPlayer.isReallyPlaying());

        controller.destroy();
    }

    @Test
    public void duplicatePrayerAlarmDoesNotStartPlaybackTwice() {
        AzanConfigStore.saveConfig(
                application, true, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.8f);
        Intent alarm = new Intent(application, AzanAlarmReceiver.class)
                .setAction(AzanAlarmReceiver.ACTION_AZAN_ALARM)
                .putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, PrayerTimeCalculator.PRAYER_FAJR)
                .putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, "2026-12-10:fajr");
        AzanAlarmReceiver receiver = new AzanAlarmReceiver();

        receiver.onReceive(application, alarm);
        assertNotNull(shadowOf(application).getNextStartedService());
        receiver.onReceive(application, alarm);

        assertNull(shadowOf(application).getNextStartedService());
    }

    @Test
    public void zeroOffsetReminderDoesNotDuplicateEnabledAzanNotification() {
        AzanConfigStore.saveConfig(
                application, true, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.8f);
        AzanConfigStore.saveReminderConfig(application, true, 31, 0);
        Intent reminder = new Intent(application, AzanAlarmReceiver.class)
                .setAction(AzanAlarmReceiver.ACTION_PRAYER_REMINDER)
                .putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, PrayerTimeCalculator.PRAYER_FAJR)
                .putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, "2026-12-10:reminder:fajr")
                .putExtra(AzanAlarmReceiver.EXTRA_OFFSET_MINUTES, 0);

        new AzanAlarmReceiver().onReceive(application, reminder);

        assertEquals(0, notificationManager.getActiveNotifications().length);
        assertEquals("2026-12-10:reminder:fajr", AzanConfigStore.getLastFiredReminderKey(application));
    }

    @Test
    public void prayerNotificationWithoutAzanUsesOneNativeNotificationPath() {
        shadowOf(application).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
        AzanConfigStore.saveConfig(
                application, false, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.8f, true);
        AzanConfigStore.saveReminderConfig(application, true, 31, 0);
        AzanAlarmReceiver receiver = new AzanAlarmReceiver();
        Intent prayerAlarm = new Intent(application, AzanAlarmReceiver.class)
                .setAction(AzanAlarmReceiver.ACTION_AZAN_ALARM)
                .putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, PrayerTimeCalculator.PRAYER_FAJR)
                .putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, "2026-12-10:fajr");
        Intent sameTimeReminder = new Intent(application, AzanAlarmReceiver.class)
                .setAction(AzanAlarmReceiver.ACTION_PRAYER_REMINDER)
                .putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, PrayerTimeCalculator.PRAYER_FAJR)
                .putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, "2026-12-10:reminder:fajr")
                .putExtra(AzanAlarmReceiver.EXTRA_OFFSET_MINUTES, 0);

        receiver.onReceive(application, prayerAlarm);
        receiver.onReceive(application, sameTimeReminder);

        android.service.notification.StatusBarNotification[] active =
                notificationManager.getActiveNotifications();
        assertEquals(1, active.length);
        assertEquals(9300, active[0].getId());
    }

    @Test
    public void missingNotificationPermissionDoesNotCrashOrPostNotification() {
        AzanConfigStore.saveConfig(
                application, false, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.8f, true);
        Intent prayerAlarm = new Intent(application, AzanAlarmReceiver.class)
                .setAction(AzanAlarmReceiver.ACTION_AZAN_ALARM)
                .putExtra(AzanAlarmReceiver.EXTRA_PRAYER_INDEX, PrayerTimeCalculator.PRAYER_FAJR)
                .putExtra(AzanAlarmReceiver.EXTRA_DEDUPE_KEY, "2026-12-10:fajr");

        new AzanAlarmReceiver().onReceive(application, prayerAlarm);

        assertEquals(0, notificationManager.getActiveNotifications().length);
    }

    @Test
    public void schedulerUsesExactAlarmsWhenAllowedAndIdleFallbackWhenDenied() {
        AzanConfigStore.saveConfig(
                application, true, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.8f, false);
        AlarmManager alarmManager =
                (AlarmManager) application.getSystemService(Context.ALARM_SERVICE);

        ShadowAlarmManager.setCanScheduleExactAlarms(true);
        AzanScheduler.scheduleAzan(application);
        assertNotNull(alarmManager.getNextAlarmClock());
        assertEquals(5, shadowOf(alarmManager).getScheduledAlarms().size());

        ShadowAlarmManager.setCanScheduleExactAlarms(false);
        AzanScheduler.scheduleAzan(application);
        assertNull(alarmManager.getNextAlarmClock());
        assertEquals(5, shadowOf(alarmManager).getScheduledAlarms().size());
        for (ShadowAlarmManager.ScheduledAlarm alarm
                : shadowOf(alarmManager).getScheduledAlarms()) {
            assertTrue(alarm.isAllowWhileIdle());
        }
    }

    @Test
    public void synchronizedSettingsPersistAndScheduleLocallyForOfflineRecovery() {
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
        String message = "{\"type\":\"golden-akhira/azan-settings\",\"version\":1,"
                + "\"settings\":{\"enabled\":true,\"notificationsEnabled\":false,"
                + "\"prayersMask\":31,\"volume\":0.8,"
                + "\"location\":{\"lat\":9.03,\"lng\":38.74},"
                + "\"method\":\"MuslimWorldLeague\",\"madhab\":\"Shafi\","
                + "\"reminder\":{\"enabled\":false,\"prayersMask\":31,\"offsetMinutes\":0}}}";

        AzanSyncMessageHandler.handle(application, message);

        assertTrue(AzanConfigStore.isEnabled(application));
        assertFalse(AzanConfigStore.arePrayerNotificationsEnabled(application));
        assertEquals(9.03, AzanConfigStore.getLat(application), 0.0001);
        AlarmManager alarmManager =
                (AlarmManager) application.getSystemService(Context.ALARM_SERVICE);
        assertEquals(5, shadowOf(alarmManager).getScheduledAlarms().size());

        new BootReceiver().onReceive(application, new Intent(Intent.ACTION_TIMEZONE_CHANGED));
        assertEquals(5, shadowOf(alarmManager).getScheduledAlarms().size());
        assertNotNull(alarmManager.getNextAlarmClock());
    }

    @Test
    public void timeZoneChangeRebuildsPersistedLocalSchedules() {
        AzanConfigStore.saveConfig(
                application, true, 9.03, 38.74, "MuslimWorldLeague", "Shafi", 31, 0.8f, false);
        ShadowAlarmManager.setCanScheduleExactAlarms(true);

        new BootReceiver().onReceive(
                application,
                new Intent(Intent.ACTION_TIMEZONE_CHANGED));

        AlarmManager alarmManager =
                (AlarmManager) application.getSystemService(Context.ALARM_SERVICE);
        assertEquals(5, shadowOf(alarmManager).getScheduledAlarms().size());
        assertNotNull(alarmManager.getNextAlarmClock());
    }
}
