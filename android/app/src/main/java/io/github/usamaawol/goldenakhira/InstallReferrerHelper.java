package io.github.usamaawol.goldenakhira;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.RemoteException;
import android.util.Log;

import androidx.annotation.Nullable;

import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.android.installreferrer.api.ReferrerDetails;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.function.Consumer;
import java.util.regex.Pattern;

final class InstallReferrerHelper {
    private static final String TAG = "InstallReferrerHelper";
    private static final String PREFS_NAME = "golden_akhira_install_referrer";
    private static final String KEY_CHECKED = "checked";
    private static final String KEY_REFERRAL_CODE = "referral_code";
    private static final Pattern CODE_PATTERN = Pattern.compile("^[A-Z0-9]{4,16}$");

    private InstallReferrerHelper() {}

    @Nullable
    static String parseReferralCode(@Nullable String rawReferrer) {
        if (rawReferrer == null || rawReferrer.trim().isEmpty()) return null;
        String decoded;
        try {
            decoded = URLDecoder.decode(rawReferrer.trim(), StandardCharsets.UTF_8.name());
        } catch (IllegalArgumentException | java.io.UnsupportedEncodingException e) {
            decoded = rawReferrer.trim();
        }
        String[] pairs = decoded.split("&");
        for (String pair : pairs) {
            int eq = pair.indexOf('=');
            if (eq <= 0) continue;
            String key = pair.substring(0, eq).trim().toLowerCase(Locale.US);
            if ("ref".equals(key)) {
                String value = pair.substring(eq + 1).trim().toUpperCase(Locale.US);
                if (CODE_PATTERN.matcher(value).matches()) {
                    return value;
                }
            }
        }
        return null;
    }

    static Uri appendReferralParam(Uri baseUrl, @Nullable String referralCode) {
        if (referralCode == null || referralCode.isEmpty()) return baseUrl;
        if (baseUrl.getQueryParameter("ref") != null) return baseUrl;
        return baseUrl.buildUpon().appendQueryParameter("ref", referralCode).build();
    }

    @Nullable
    static String getSavedReferralCode(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String code = prefs.getString(KEY_REFERRAL_CODE, null);
        return (code != null && CODE_PATTERN.matcher(code).matches()) ? code : null;
    }

    static void fetchIfNeeded(Context context, Consumer<String> onReferralResolved) {
        Context appContext = context.getApplicationContext();
        SharedPreferences prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String existing = getSavedReferralCode(appContext);
        if (existing != null) {
            onReferralResolved.accept(existing);
            return;
        }
        if (prefs.getBoolean(KEY_CHECKED, false)) {
            return;
        }

        InstallReferrerClient client = InstallReferrerClient.newBuilder(appContext).build();
        try {
            client.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int responseCode) {
                    try {
                        if (responseCode == InstallReferrerClient.InstallReferrerResponse.OK) {
                            ReferrerDetails details = client.getInstallReferrer();
                            String raw = details != null ? details.getInstallReferrer() : null;
                            String code = parseReferralCode(raw);
                            SharedPreferences.Editor editor = prefs.edit().putBoolean(KEY_CHECKED, true);
                            if (code != null) {
                                editor.putString(KEY_REFERRAL_CODE, code);
                            }
                            editor.apply();
                            if (code != null) {
                                onReferralResolved.accept(code);
                            }
                        } else if (responseCode == InstallReferrerClient.InstallReferrerResponse.FEATURE_NOT_SUPPORTED
                                || responseCode == InstallReferrerClient.InstallReferrerResponse.DEVELOPER_ERROR) {
                            prefs.edit().putBoolean(KEY_CHECKED, true).apply();
                        }
                    } catch (RemoteException | RuntimeException e) {
                        Log.w(TAG, "Unable to read Play Install Referrer.", e);
                    } finally {
                        try {
                            client.endConnection();
                        } catch (RuntimeException ignored) {
                        }
                    }
                }

                @Override
                public void onInstallReferrerServiceDisconnected() {
                    // Retry on next launch if not yet marked checked
                }
            });
        } catch (RuntimeException e) {
            Log.w(TAG, "InstallReferrerClient startConnection failed.", e);
        }
    }
}
