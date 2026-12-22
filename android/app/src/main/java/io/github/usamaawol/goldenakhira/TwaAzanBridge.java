package io.github.usamaawol.goldenakhira;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.net.Uri;
import android.util.Log;

import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsService;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.Token;
import androidx.browser.trusted.TrustedWebActivityIntent;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

import com.google.androidbrowserhelper.trusted.SharedPreferencesTokenStore;
import com.google.androidbrowserhelper.trusted.splashscreens.SplashScreenStrategy;

final class TwaAzanBridge {
    private static final String TAG = "TwaAzanBridge";
    private static final Uri APP_ORIGIN =
            Uri.parse("https://goldenakhirabuilder1.vercel.app");
    private static final String SYNC_REQUEST = "golden-akhira-twa-bridge-v2";

    private final Context appContext;
    private CustomTabsClient client;
    private CustomTabsSession session;
    private CustomTabsServiceConnection serviceConnection;
    private PendingLaunch pendingLaunch;
    private String providerPackage;
    private boolean binding;
    private boolean relationshipValidated;
    private boolean navigationFinished;
    private boolean channelRequested;
    private String pendingReferralCode;

    TwaAzanBridge(Context context) {
        appContext = context.getApplicationContext();
    }

    void launch(
            Activity activity,
            TrustedWebActivityIntentBuilder builder,
            String browserPackage,
            Token expectedToken,
            SplashScreenStrategy splashScreenStrategy,
            Runnable onLaunched,
            Runnable fallback) {
        PendingLaunch request = new PendingLaunch(
                activity, builder, splashScreenStrategy, onLaunched, fallback);
        if (session != null) {
            launchWithSession(request);
            return;
        }
        if (binding) {
            Log.w(TAG, "TWA session connection is already in progress.");
            fallback.run();
            return;
        }

        providerPackage = browserPackage != null
                ? browserPackage
                : CustomTabsClient.getPackageName(appContext, null);
        if (providerPackage == null || !matchesExpectedBrowser(expectedToken)) {
            fallback.run();
            return;
        }

        pendingLaunch = request;
        binding = true;
        serviceConnection = new CustomTabsServiceConnection() {
            @Override
            public void onCustomTabsServiceConnected(
                    ComponentName name,
                    CustomTabsClient connectedClient) {
                binding = false;
                client = connectedClient;
                client.warmup(0L);
                session = client.newSession(callback);
                if (session == null) {
                    failPendingLaunch();
                    return;
                }
                new SharedPreferencesTokenStore(appContext).store(
                        Token.create(providerPackage, appContext.getPackageManager()));
                session.validateRelationship(
                        CustomTabsService.RELATION_USE_AS_ORIGIN,
                        APP_ORIGIN,
                        null);
                launchPendingSession();
            }

            @Override
            public void onServiceDisconnected(ComponentName name) {
                binding = false;
                client = null;
                session = null;
                relationshipValidated = false;
                navigationFinished = false;
                channelRequested = false;
                failPendingLaunch();
            }
        };

        if (!CustomTabsClient.bindCustomTabsService(appContext, providerPackage, serviceConnection)) {
            binding = false;
            serviceConnection = null;
            pendingLaunch = null;
            fallback.run();
        }
    }

    private boolean matchesExpectedBrowser(Token expectedToken) {
        if (expectedToken == null) return true;
        try {
            return expectedToken.matches(providerPackage, appContext.getPackageManager());
        } catch (RuntimeException exception) {
            Log.e(TAG, "Unable to validate the configured TWA provider.", exception);
            return false;
        }
    }

    private final CustomTabsCallback callback = new CustomTabsCallback() {
        @Override
        public void onRelationshipValidationResult(
                int relation,
                Uri requestedOrigin,
                boolean result,
                android.os.Bundle extras) {
            if (relation != CustomTabsService.RELATION_USE_AS_ORIGIN
                    || !APP_ORIGIN.equals(requestedOrigin)) {
                return;
            }
            relationshipValidated = result;
            if (!result) {
                Log.e(TAG, "TWA postMessage origin validation failed; synchronization is unavailable.");
                return;
            }
            requestMessageChannelIfReady();
        }

        @Override
        public void onNavigationEvent(int navigationEvent, android.os.Bundle extras) {
            if (navigationEvent == NAVIGATION_STARTED) {
                navigationFinished = false;
                channelRequested = false;
            } else if (navigationEvent == NAVIGATION_FINISHED) {
                navigationFinished = true;
                requestMessageChannelIfReady();
            }
        }

        @Override
        public void onMessageChannelReady(android.os.Bundle extras) {
            Log.i(TAG, "TWA message channel ready.");
            int result = session == null ? CustomTabsService.RESULT_FAILURE_REMOTE_ERROR
                    : session.postMessage(SYNC_REQUEST, null);
            Log.i(TAG, "TWA bridge postMessage result: " + result);
            if (result != CustomTabsService.RESULT_SUCCESS) {
                Log.e(TAG, "Unable to request settings over the TWA message channel: " + result);
            }
            if (pendingReferralCode != null && session != null) {
                session.postMessage("golden-akhira-install-referrer-v1:" + pendingReferralCode, null);
            }
        }

        @Override
        public void onPostMessage(String message, android.os.Bundle extras) {
            Log.i(TAG, "Received TWA postMessage; dispatching to native handlers.");
            if (ExternalBrowserLauncher.handle(appContext, providerPackage, message)) return;
            AzanSyncMessageHandler.handle(appContext, message);
        }
    };

    void sendInstallReferrer(String referralCode) {
        if (referralCode == null || referralCode.isEmpty()) return;
        pendingReferralCode = referralCode;
        if (session != null && relationshipValidated && navigationFinished) {
            session.postMessage("golden-akhira-install-referrer-v1:" + referralCode, null);
        }
    }

    private void requestMessageChannelIfReady() {
        if (!relationshipValidated || !navigationFinished || channelRequested || session == null) {
            return;
        }
        channelRequested = session.requestPostMessageChannel(APP_ORIGIN, APP_ORIGIN, null);
        if (!channelRequested) {
            Log.e(TAG, "Chrome rejected the TWA postMessage channel request.");
        }
    }

    private void launchPendingSession() {
        PendingLaunch request = pendingLaunch;
        pendingLaunch = null;
        if (request != null) launchWithSession(request);
    }

    private void launchWithSession(PendingLaunch request) {
        if (request.activity.isFinishing()) return;
        try {
            if (request.splashScreenStrategy != null) {
                request.splashScreenStrategy.onTwaLaunchInitiated(providerPackage, request.builder);
                request.splashScreenStrategy.configureTwaBuilder(
                        request.builder,
                        session,
                        () -> launchIntent(request));
            } else {
                launchIntent(request);
            }
        } catch (RuntimeException exception) {
            Log.e(TAG, "Unable to launch the Trusted Web Activity.", exception);
            request.fallback.run();
        }
    }

    private void launchIntent(PendingLaunch request) {
        if (request.activity.isFinishing() || session == null) return;
        try {
            TrustedWebActivityIntent intent = request.builder.build(session);
            intent.launchTrustedWebActivity(request.activity);
            request.onLaunched.run();
        } catch (RuntimeException exception) {
            Log.e(TAG, "Unable to launch the Trusted Web Activity.", exception);
            request.fallback.run();
        }
    }

    private void failPendingLaunch() {
        PendingLaunch request = pendingLaunch;
        pendingLaunch = null;
        if (request != null && !request.activity.isFinishing()) request.fallback.run();
    }

    private static final class PendingLaunch {
        final Activity activity;
        final TrustedWebActivityIntentBuilder builder;
        final SplashScreenStrategy splashScreenStrategy;
        final Runnable onLaunched;
        final Runnable fallback;

        PendingLaunch(
                Activity activity,
                TrustedWebActivityIntentBuilder builder,
                SplashScreenStrategy splashScreenStrategy,
                Runnable onLaunched,
                Runnable fallback) {
            this.activity = activity;
            this.builder = builder;
            this.splashScreenStrategy = splashScreenStrategy;
            this.onLaunched = onLaunched;
            this.fallback = fallback;
        }
    }
}
