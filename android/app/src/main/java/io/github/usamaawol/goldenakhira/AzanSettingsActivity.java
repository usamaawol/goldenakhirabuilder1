package io.github.usamaawol.goldenakhira;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Locale;

public class AzanSettingsActivity extends Activity {
    private static final int REQ_POST_NOTIFICATIONS = 501;

    private TextView statusText;
    private Switch enabledSwitch;
    private Button notifBtn;
    private Button exactAlarmBtn;
    private Button batteryBtn;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleSyncIntent(getIntent());
        buildUi();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleSyncIntent(intent);
        refreshStatus();
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshStatus();
    }

    private void handleSyncIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        if (!"goldenakhira".equals(data.getScheme())) return;
        if (!"azan-sync".equals(data.getHost())) return;

        try {
            double lat = parseDoubleOr(data.getQueryParameter("lat"), AzanConfigStore.getLat(this));
            double lng = parseDoubleOr(data.getQueryParameter("lng"), AzanConfigStore.getLng(this));
            String method = data.getQueryParameter("method");
            String madhab = data.getQueryParameter("madhab");
            String enabledParam = data.getQueryParameter("enabled");
            boolean enabled = enabledParam != null
                    ? ("1".equals(enabledParam) || "true".equalsIgnoreCase(enabledParam))
                    : AzanConfigStore.isEnabled(this);
            int mask = parseIntOr(data.getQueryParameter("prayers"), AzanConfigStore.getPrayersMask(this));
            float vol = (float) parseDoubleOr(data.getQueryParameter("volume"), AzanConfigStore.getVolume(this));

            AzanConfigStore.saveConfig(this, enabled, lat, lng, method, madhab, mask, vol);
            AzanScheduler.scheduleAll(this);
            Toast.makeText(this, "Native Azan settings synced", Toast.LENGTH_SHORT).show();
        } catch (Exception ignored) {
        }
    }

    private void buildUi() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#0A362B"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(20);
        root.setPadding(pad, dp(32), pad, dp(32));

        TextView title = new TextView(this);
        title.setText("Golden Ahkira — Native Azan");
        title.setTextColor(Color.WHITE);
        title.setTextSize(20f);
        root.addView(title);

        statusText = new TextView(this);
        statusText.setTextColor(Color.parseColor("#D9E8E3"));
        statusText.setTextSize(13f);
        statusText.setPadding(0, dp(12), 0, dp(16));
        root.addView(statusText);

        enabledSwitch = new Switch(this);
        enabledSwitch.setText("Enable Offline Background Azan");
        enabledSwitch.setTextColor(Color.WHITE);
        enabledSwitch.setChecked(AzanConfigStore.isEnabled(this));
        enabledSwitch.setOnCheckedChangeListener((buttonView, isChecked) -> {
            AzanConfigStore.setEnabled(this, isChecked);
            if (isChecked) {
                AzanScheduler.scheduleAll(this);
            } else {
                AzanScheduler.cancelAll(this);
            }
            refreshStatus();
        });
        root.addView(enabledSwitch);

        notifBtn = addActionButton(root, "Grant Notification Permission", v -> requestOrOpenNotificationSettings());
        exactAlarmBtn = addActionButton(root, "Allow Exact Alarms (Screen-Off Azan)", v -> openExactAlarmSettings());
        batteryBtn = addActionButton(root, "Disable Battery Optimization", v -> openBatterySettings());

        addActionButton(root, "Test Offline Makkah Azan", v -> {
            Intent svc = new Intent(this, AzanPlaybackService.class);
            svc.setAction(AzanPlaybackService.ACTION_START_AZAN);
            svc.putExtra(AzanPlaybackService.EXTRA_PRAYER_LABEL, "Test Azan");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        });

        addActionButton(root, "Stop Azan", v -> {
            Intent svc = new Intent(this, AzanPlaybackService.class);
            svc.setAction(AzanPlaybackService.ACTION_STOP_AZAN);
            startService(svc);
        });

        addActionButton(root, "Return to App", v -> finish());

        scroll.addView(root);
        setContentView(scroll);
        refreshStatus();
    }

    private Button addActionButton(LinearLayout parent, String label, android.view.View.OnClickListener listener) {
        Button btn = new Button(this);
        btn.setText(label);
        btn.setAllCaps(false);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        btn.setLayoutParams(lp);
        btn.setOnClickListener(listener);
        parent.addView(btn);
        return btn;
    }

    private void refreshStatus() {
        boolean notifGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
                || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;

        AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
        boolean exactAllowed = am != null && AzanScheduler.canScheduleExact(am);

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        boolean batteryUnrestricted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M
                || (pm != null && pm.isIgnoringBatteryOptimizations(getPackageName()));

        String nextSummary = AzanScheduler.getNextScheduledSummary(this);
        String msg = String.format(
                Locale.US,
                "Location: %.4f, %.4f (%s / %s)\nNext Azan: %s\nNotifications: %s\nExact Alarms: %s\nBattery Unrestricted: %s",
                AzanConfigStore.getLat(this),
                AzanConfigStore.getLng(this),
                AzanConfigStore.getMethod(this),
                AzanConfigStore.getMadhab(this),
                nextSummary,
                notifGranted ? "Granted" : "Required",
                exactAllowed ? "Allowed" : "Needs Permission",
                batteryUnrestricted ? "Yes" : "Recommended");
        statusText.setText(msg);

        notifBtn.setEnabled(!notifGranted);
        exactAlarmBtn.setEnabled(!exactAllowed);
        batteryBtn.setEnabled(!batteryUnrestricted);
    }

    private void requestOrOpenNotificationSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_POST_NOTIFICATIONS);
            return;
        }
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
        startActivity(intent);
    }

    private void openExactAlarmSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                    .setData(Uri.parse("package:" + getPackageName()));
            startActivity(intent);
        }
    }

    private void openBatterySettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            startActivity(intent);
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private static double parseDoubleOr(String raw, double fallback) {
        if (raw == null || raw.isEmpty()) return fallback;
        try {
            return Double.parseDouble(raw);
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private static int parseIntOr(String raw, int fallback) {
        if (raw == null || raw.isEmpty()) return fallback;
        try {
            return Integer.parseInt(raw);
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
