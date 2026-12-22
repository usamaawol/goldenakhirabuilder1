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
import android.app.AlarmManager;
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
import android.graphics.Matrix;
import android.util.Log;

import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import androidx.core.content.ContextCompat;

import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata;
import com.google.androidbrowserhelper.trusted.splashscreens.PwaWrapperSplashScreenStrategy;

public class LauncherActivity
        extends com.google.androidbrowserhelper.trusted.LauncherActivity {

    private static final int REQ_LOCATION = 601;
    private static final int REQ_NOTIFICATIONS = 602;

    private boolean locationPrompted = false;
    private boolean notificationPrompted = false;
    private boolean awaitingSettingsReturn = false;
    private boolean awaitingExactAlarmSettings = false;
    private boolean permissionFlowActive = false;
    private boolean twaLaunched = false;
    private boolean storedAlarmsScheduled;
    private boolean exactAlarmPermissionInitialized;
    private boolean exactAlarmPermissionAtLastSchedule;
    private PwaWrapperSplashScreenStrategy splashScreenStrategy;
    private static final String TAG = "LauncherActivity";

    @Override
    protected boolean shouldLaunchImmediately() {
        return false;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (isFinishing()) return;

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
        scheduleStoredAlarms();
        InstallReferrerHelper.fetchIfNeeded(this, code ->
                ((Application) getApplication()).getTwaAzanBridge().sendInstallReferrer(code));

        if (savedInstanceState == null) {
            if (!AzanConfigStore.isOnboardingCompleted(this)) {
                runNextRuntimePermissionStep();
            } else if (hasAzanOrReminderEnabled()) {
                requestExactAlarmAccessIfNeeded();
            }
        }
        launchTwaWithNativeSession();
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
            } else {
                permissionFlowActive = false;
                finishIfReady();
            }
        }
        if (awaitingExactAlarmSettings) {
            awaitingExactAlarmSettings = false;
            exactAlarmPermissionAtLastSchedule = canScheduleExactAlarms();
            exactAlarmPermissionInitialized = true;
            if (exactAlarmPermissionAtLastSchedule) {
                AzanScheduler.scheduleAll(this);
            }
            permissionFlowActive = false;
            finishIfReady();
        }
        scheduleStoredAlarms();
        InstallReferrerHelper.fetchIfNeeded(this, code ->
                ((Application) getApplication()).getTwaAzanBridge().sendInstallReferrer(code));
    }

    @Override
    public void onEnterAnimationComplete() {
        super.onEnterAnimationComplete();
        if (splashScreenStrategy != null) {
            splashScreenStrategy.onActivityEnterAnimationComplete();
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
                runNextRuntimePermissionStep();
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
                        this::runNextRuntimePermissionStep);
            }
        }
    }

    private void runNextRuntimePermissionStep() {
        permissionFlowActive = true;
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
        if ((!AzanConfigStore.isOnboardingCompleted(this) || hasAzanOrReminderEnabled())
                && !canScheduleExactAlarms()) {
            requestExactAlarmAccessIfNeeded();
            return;
        }
        AzanConfigStore.setOnboardingCompleted(this, true);
        permissionFlowActive = false;
        finishIfReady();
    }

    private void requestExactAlarmAccessIfNeeded() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || canScheduleExactAlarms()) return;

        permissionFlowActive = true;
        new AlertDialog.Builder(this)
                .setTitle("Reliable Prayer Alarms")
                .setMessage("Allow exact alarms so Golden Ahkira can start the offline Azan at the correct prayer time while the app is closed or the screen is locked.")
                .setCancelable(false)
                .setPositiveButton("Allow", (dialog, which) -> {
                    awaitingExactAlarmSettings = true;
                    try {
                        startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                                .setData(Uri.parse("package:" + getPackageName())));
                    } catch (RuntimeException exception) {
                        Log.e(TAG, "Unable to open Android exact-alarm settings.", exception);
                        awaitingExactAlarmSettings = false;
                        permissionFlowActive = false;
                        finishIfReady();
                    }
                })
                .setNegativeButton("Not Now", (dialog, which) -> {
                    AzanConfigStore.setOnboardingCompleted(this, true);
                    permissionFlowActive = false;
                    finishIfReady();
                })
                .show();
    }

    private boolean canScheduleExactAlarms() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager alarmManager = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
        return alarmManager != null && AzanScheduler.canScheduleExact(alarmManager);
    }

    private boolean hasAzanOrReminderEnabled() {
        return AzanConfigStore.isEnabled(this)
                || AzanConfigStore.arePrayerNotificationsEnabled(this)
                || AzanConfigStore.isReminderEnabled(this);
    }

    private void finishIfReady() {
        if (twaLaunched && !permissionFlowActive && !isFinishing()) finish();
    }

    private void scheduleStoredAlarms() {
        boolean exactAlarmPermission = canScheduleExactAlarms();
        if (storedAlarmsScheduled) {
            if (exactAlarmPermissionInitialized
                    && exactAlarmPermission != exactAlarmPermissionAtLastSchedule
                    && hasAzanOrReminderEnabled()) {
                AzanScheduler.scheduleAll(this);
            }
            exactAlarmPermissionAtLastSchedule = exactAlarmPermission;
            exactAlarmPermissionInitialized = true;
            return;
        }
        if (AzanConfigStore.isEnabled(this)
                || AzanConfigStore.arePrayerNotificationsEnabled(this)) {
            AzanScheduler.scheduleAll(this);
        } else if (AzanConfigStore.isReminderEnabled(this)) {
            AzanScheduler.scheduleReminders(this);
        }
        exactAlarmPermissionAtLastSchedule = exactAlarmPermission;
        exactAlarmPermissionInitialized = true;
        storedAlarmsScheduled = true;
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
                boolean locationChanged = Double.compare(
                        AzanConfigStore.getLat(this), loc.getLatitude()) != 0
                        || Double.compare(AzanConfigStore.getLng(this), loc.getLongitude()) != 0;
                AzanConfigStore.saveConfig(
                        this,
                        AzanConfigStore.isEnabled(this),
                        loc.getLatitude(),
                        loc.getLongitude(),
                        AzanConfigStore.getMethod(this),
                        AzanConfigStore.getMadhab(this),
                        AzanConfigStore.getPrayersMask(this),
                        AzanConfigStore.getVolume(this));
                if (locationChanged && (AzanConfigStore.isEnabled(this)
                        || AzanConfigStore.arePrayerNotificationsEnabled(this))) {
                    AzanScheduler.scheduleAzan(this);
                }
                if (locationChanged && AzanConfigStore.isReminderEnabled(this)) {
                    AzanScheduler.scheduleReminders(this);
                }
            }
        } catch (SecurityException ignored) {
        }
    }

    private void launchTwaWithNativeSession() {
        Uri launchUrl = getLaunchingUrl();
        LauncherActivityMetadata metadata = getMetadata();
        TrustedWebActivityIntentBuilder builder = new TrustedWebActivityIntentBuilder(launchUrl);
        metadata.configureIntentBuilder(builder, this);
        builder.setDisplayMode(getDisplayMode());

        Uri intentUrl = getUrlForIntent(getIntent());
        if (intentUrl != null && !launchUrl.equals(intentUrl) && isTrustedIntentUrl(intentUrl)) {
            builder.setOriginalLaunchUrl(intentUrl);
        }

        if (metadata.splashImageDrawableId != 0 && isTaskRoot()) {
            Matrix transformation = getSplashImageTransformationMatrix();
            splashScreenStrategy = new PwaWrapperSplashScreenStrategy(
                    this,
                    metadata.splashImageDrawableId,
                    ContextCompat.getColor(this, metadata.splashScreenBackgroundColorId),
                    getSplashImageScaleType(),
                    transformation,
                    metadata.splashScreenFadeOutDurationMillis,
                    metadata.fileProviderAuthority,
                    metadata.startChromeBeforeAnimationComplete);
        }

        ((Application) getApplication()).getTwaAzanBridge().launch(
                this,
                builder,
                metadata.launchingBrowser,
                metadata.launchingBrowserToken,
                splashScreenStrategy,
                () -> {
                    twaLaunched = true;
                    finishIfReady();
                },
                () -> {
                    if (!isFinishing()) {
                        super.launchTwa();
                    }
                });
    }

    @Override
    protected Uri getLaunchingUrl() {
        Uri baseUrl = super.getLaunchingUrl();
        String savedRef = InstallReferrerHelper.getSavedReferralCode(this);
        return InstallReferrerHelper.appendReferralParam(baseUrl, savedRef);
    }
}
