package io.github.usamaawol.goldenakhira;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

public class AzanPlaybackService extends Service {
    public static final String ACTION_START_AZAN = "io.github.usamaawol.goldenakhira.ACTION_START_AZAN";
    public static final String ACTION_STOP_AZAN = "io.github.usamaawol.goldenakhira.ACTION_STOP_AZAN";
    public static final String EXTRA_PRAYER_LABEL = "prayer_label";
    private static final String CHANNEL_ID = "golden_akhira_azan_channel";
    private static final int NOTIFICATION_ID = 9001;
    private static final String TAG = "AzanPlaybackService";

    private MediaPlayer mediaPlayer;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private boolean resumeAfterFocusGain;

    private final AudioManager.OnAudioFocusChangeListener audioFocusChangeListener = focusChange -> {
        if (mediaPlayer == null) return;
        if (focusChange == AudioManager.AUDIOFOCUS_GAIN && resumeAfterFocusGain) {
            resumeAfterFocusGain = false;
            mediaPlayer.start();
        } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
                || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
            if (mediaPlayer.isPlaying()) {
                mediaPlayer.pause();
                resumeAfterFocusGain = true;
            }
        } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
            stopPlaybackAndService();
        }
    };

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

        if (!requestAudioFocus()) {
            Log.e(TAG, "Audio focus was denied; Azan playback cannot start.");
            stopPlaybackAndService();
            return START_NOT_STICKY;
        }
        startAzanPlayback();
        return START_NOT_STICKY;
    }

    private boolean requestAudioFocus() {
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (audioManager == null) return false;

        AudioAttributes attributes = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attributes)
                    .setOnAudioFocusChangeListener(audioFocusChangeListener)
                    .setWillPauseWhenDucked(true)
                    .build();
            return audioManager.requestAudioFocus(audioFocusRequest)
                    == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        }
        return audioManager.requestAudioFocus(
                audioFocusChangeListener,
                AudioManager.STREAM_ALARM,
                AudioManager.AUDIOFOCUS_GAIN) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }

    private void startAzanPlayback() {
        stopMediaPlayer();
        try {
            AudioAttributes attributes = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            MediaPlayer mp = MediaPlayer.create(this, R.raw.makkah_azan, attributes, 0);
            if (mp == null) {
                Log.e(TAG, "The bundled Azan audio resource could not be opened.");
                stopPlaybackAndService();
                return;
            }
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            float vol = AzanConfigStore.getVolume(this);
            mp.setVolume(vol, vol);
            mp.setOnCompletionListener(player -> stopPlaybackAndService());
            mp.setOnErrorListener((player, what, extra) -> {
                Log.e(TAG, "Azan MediaPlayer error: what=" + what + ", extra=" + extra);
                stopPlaybackAndService();
                return true;
            });
            mediaPlayer = mp;
            mp.start();
        } catch (RuntimeException e) {
            Log.e(TAG, "Unable to start the bundled Azan audio.", e);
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
        resumeAfterFocusGain = false;
        abandonAudioFocus();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        stopSelf();
    }

    private void abandonAudioFocus() {
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && audioFocusRequest != null) {
            audioManager.abandonAudioFocusRequest(audioFocusRequest);
            audioFocusRequest = null;
        } else {
            audioManager.abandonAudioFocus(audioFocusChangeListener);
        }
        audioManager = null;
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
        abandonAudioFocus();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
