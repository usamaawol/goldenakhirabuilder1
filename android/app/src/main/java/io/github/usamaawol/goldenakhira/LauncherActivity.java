/*
 * Copyright 2020 Google Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
package io.github.usamaawol.goldenakhira;

import android.Manifest;
import android.app.AlertDialog;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;

public class LauncherActivity
        extends com.google.androidbrowserhelper.trusted.LauncherActivity {

    private static final int REQ_LOCATION = 601;
    private static final int REQ_NOTIFICATIONS = 602;

    private boolean locationPrompted = false;
    private boolean notificationPrompted = false;
    private boolean awaitingSettingsReturn = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Setting an orientation crashes the app due to the transparent background on Android 8.0
        // Oreo and below. We only set the orientation on Oreo and above.
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.O) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        } else {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        }

        // Migrate existing users who already enabled Azan or already granted location & notifications
        if (!AzanConfigStore.isOnboardingCompleted(this)
                && (AzanConfigStore.isEnabled(this) || (isLocationGranted() && isNotificationsGranted()))) {
            AzanConfigStore.setOnboardingCompleted(this, true);
        }

        if (AzanConfigStore.isEnabled(this)) {
            AzanScheduler.scheduleAll(this);
        } else if (AzanConfigStore.isReminderEnabled(this)) {
            AzanScheduler.scheduleReminders(this);
        }

        if (savedInstanceState == null && !AzanConfigStore.isOnboardingCompleted(this)) {
            runNextRuntimePermissionStep();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (awaitingSettingsReturn) {
            awaitingSettingsReturn = false;
            if (isLocationGranted()) {
                updateLocationFromDevice();
            }
            if (!AzanConfigStore.isOnboardingCompleted(this)) {
                runNextRuntimePermissionStep();
            }
        }
        if (AzanConfigStore.isEnabled(this)) {
            AzanScheduler.scheduleAll(this);
        } else if (AzanConfigStore.isReminderEnabled(this)) {
            AzanScheduler.scheduleReminders(this);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOCATION) {
            if (isLocationGranted()) {
                updateLocationFromDevice();
                runNextRuntimePermissionStep();
            } else {
                showPermissionRationaleDialog(
                        "Location Access",
                        "Golden Ahkira uses your location to calculate accurate local prayer times and Qibla direction.",
                        () -> {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                                    && shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_COARSE_LOCATION)) {
                                requestLocationPermission();
                            } else {
                                openAppSettings();
                            }
                        },
                        this::runNextRuntimePermissionStep);
            }
        } else if (requestCode == REQ_NOTIFICATIONS) {
            if (isNotificationsGranted()) {
                AzanConfigStore.setOnboardingCompleted(this, true);
            } else {
                showPermissionRationaleDialog(
                        "Prayer Notifications",
                        "Allow notifications so Golden Ahkira can alert you when each prayer time begins.",
                        () -> {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                                    && shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
                                requestNotificationPermission();
                            } else {
                                openNotificationSettings();
                            }
                        },
                        () -> AzanConfigStore.setOnboardingCompleted(this, true));
            }
        }
    }

    private void runNextRuntimePermissionStep() {
        if (!isLocationGranted() && !locationPrompted) {
            locationPrompted = true;
            requestLocationPermission();
            return;
        }
        if (!isNotificationsGranted() && !notificationPrompted) {
            notificationPrompted = true;
            requestNotificationPermission();
            return;
        }
        AzanConfigStore.setOnboardingCompleted(this, true);
    }

    private void requestLocationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !isLocationGranted()) {
            requestPermissions(
                    new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION},
                    REQ_LOCATION);
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFICATIONS);
            return;
        }
        if (!isNotificationsGranted()) {
            openNotificationSettings();
            return;
        }
        AzanConfigStore.setOnboardingCompleted(this, true);
    }

    private void showPermissionRationaleDialog(
            String title,
            String message,
            Runnable onRetry,
            Runnable onSkip) {
        new AlertDialog.Builder(this)
                .setTitle(title)
                .setMessage(message)
                .setCancelable(false)
                .setPositiveButton("Retry", (d, w) -> onRetry.run())
                .setNegativeButton("Not Now", (d, w) -> onSkip.run())
                .show();
    }

    private void openAppSettings() {
        awaitingSettingsReturn = true;
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                .setData(Uri.parse("package:" + getPackageName()));
        startActivity(intent);
    }

    private void openNotificationSettings() {
        awaitingSettingsReturn = true;
        try {
            Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            startActivity(intent);
        } catch (Exception e) {
            openAppSettings();
        }
    }

    private boolean isLocationGranted() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isNotificationsGranted() {
        boolean runtimeGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
                || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        boolean systemEnabled = nm == null || nm.areNotificationsEnabled();
        return runtimeGranted && systemEnabled;
    }

    private void updateLocationFromDevice() {
        if (!isLocationGranted()) return;
        try {
            LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return;
            Location loc = lm.getLastKnownLocation(LocationManager.PASSIVE_PROVIDER);
            if (loc == null) loc = lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
            if (loc == null) loc = lm.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            if (loc != null) {
                AzanConfigStore.saveConfig(
                        this,
                        AzanConfigStore.isEnabled(this),
                        loc.getLatitude(),
                        loc.getLongitude(),
                        AzanConfigStore.getMethod(this),
                        AzanConfigStore.getMadhab(this),
                        AzanConfigStore.getPrayersMask(this),
                        AzanConfigStore.getVolume(this));
                if (AzanConfigStore.isEnabled(this)) {
                    AzanScheduler.scheduleAll(this);
                }
            }
        } catch (SecurityException ignored) {
        }
    }

    @Override
    protected Uri getLaunchingUrl() {
        return super.getLaunchingUrl();
    }
}
