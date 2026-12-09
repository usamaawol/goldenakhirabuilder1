package io.github.usamaawol.goldenakhira;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/**
 * Headless (Theme.NoDisplay) receiver activity for internal web-to-native Azan configuration updates.
 * Never renders any UI or custom control center.
 */
public class AzanSettingsActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleInternalUpdate(getIntent());
        finish();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleInternalUpdate(intent);
        finish();
    }

    private void handleInternalUpdate(Intent intent) {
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

            String remEnabledParam = data.getQueryParameter("remEnabled");
            if (remEnabledParam != null) {
                boolean remEnabled = "1".equals(remEnabledParam) || "true".equalsIgnoreCase(remEnabledParam);
                int remMask = parseIntOr(data.getQueryParameter("remPrayers"), AzanConfigStore.getReminderPrayersMask(this));
                int remOffset = parseIntOr(data.getQueryParameter("remOffset"), AzanConfigStore.getReminderOffsetMinutes(this));
                AzanConfigStore.saveReminderConfig(this, remEnabled, remMask, remOffset);
            }

            if (enabled) {
                AzanScheduler.scheduleAll(this);
            } else {
                AzanScheduler.cancelAll(this);
                AzanScheduler.scheduleReminders(this);
            }
        } catch (Exception ignored) {
        }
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
