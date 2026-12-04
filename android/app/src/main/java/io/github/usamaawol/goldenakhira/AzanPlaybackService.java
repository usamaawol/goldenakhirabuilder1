package io.github.usamaawol.goldenakhira;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

public class AzanPlaybackService extends Service {
    public static final String ACTION_START_AZAN = "io.github.usamaawol.goldenakhira.ACTION_START_AZAN";
    public static final String ACTION_STOP_AZAN = "io.github.usamaawol.goldenakhira.ACTION_STOP_AZAN";
    public static final String EXTRA_PRAYER_LABEL = "prayer_label";
    private static final String CHANNEL_ID = "golden_akhira_azan_channel";
    private static final int NOTIFICATION_ID = 9001;

    private MediaPlayer mediaPlayer;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP_AZAN.equals(intent.getAction())) {
            stopPlaybackAndService();
            return START_NOT_STICKY;
        }

        String prayerLabel = intent != null ? intent.getStringExtra(EXTRA_PRAYER_LABEL) : null;
        if (prayerLabel == null || prayerLabel.isEmpty()) {
            prayerLabel = "Prayer Time";
        }

        ensureNotificationChannel();
        Notification notification = buildNotification(prayerLabel);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        startAzanPlayback();
        return START_NOT_STICKY;
    }

    private void startAzanPlayback() {
        stopMediaPlayer();
        try {
            MediaPlayer mp = MediaPlayer.create(this, R.raw.makkah_azan);
            if (mp == null) {
                stopPlaybackAndService();
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                mp.setAudioAttributes(
                        new AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_ALARM)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .build());
            }
            float vol = AzanConfigStore.getVolume(this);
            mp.setVolume(vol, vol);
            mp.setOnCompletionListener(player -> stopPlaybackAndService());
            mp.setOnErrorListener((player, what, extra) -> {
                stopPlaybackAndService();
                return true;
            });
            mediaPlayer = mp;
            mp.start();
        } catch (Exception e) {
            stopPlaybackAndService();
        }
    }

    private void stopMediaPlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
                mediaPlayer.release();
            } catch (Exception ignored) {
            }
            mediaPlayer = null;
        }
    }

    private void stopPlaybackAndService() {
        stopMediaPlayer();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        stopSelf();
    }

    private void ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
            if (existing == null) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "Azan & Prayer Alerts",
                        NotificationManager.IMPORTANCE_HIGH);
                channel.setDescription("Offline Makkah Azan playback and prayer alerts");
                channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                channel.setSound(null, null); // Audio is played via MediaPlayer
                nm.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification(String prayerLabel) {
        Intent openIntent = new Intent(this, LauncherActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
                this,
                9002,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent stopIntent = new Intent(this, AzanPlaybackService.class);
        stopIntent.setAction(ACTION_STOP_AZAN);
        PendingIntent stopPi = PendingIntent.getService(
                this,
                9003,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification_icon)
                .setContentTitle("Golden Ahkira — " + prayerLabel)
                .setContentText("Makkah Azan is playing")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setContentIntent(openPi)
                .addAction(0, "Stop Azan", stopPi)
                .build();
    }

    @Override
    public void onDestroy() {
        stopMediaPlayer();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
