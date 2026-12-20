package io.github.usamaawol.goldenakhira;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;

final class ExternalBrowserLauncher {
    static final String OPEN_PRIVACY_POLICY_MESSAGE =
            "{\"type\":\"golden-akhira/open-privacy-policy\",\"version\":1}";
    private static final String TAG = "ExternalBrowserLauncher";
    private static final Uri PRIVACY_POLICY_URL =
            Uri.parse("https://goldenakhirabuilder1.vercel.app/privacy-policypolicy");

    private ExternalBrowserLauncher() {}

    static boolean handle(Context context, String browserPackage, String message) {
        if (!OPEN_PRIVACY_POLICY_MESSAGE.equals(message)) return false;
        Log.i(TAG, "Accepted the privacy-policy browser handoff message.");
        if (browserPackage == null) {
            Log.e(TAG, "Cannot open the privacy policy because no TWA browser is available.");
            return true;
        }

        Intent intent = new Intent(Intent.ACTION_VIEW, PRIVACY_POLICY_URL);
        intent.setPackage(browserPackage);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            Log.i(TAG, "Launching privacy policy in browser package " + browserPackage
                    + " at " + PRIVACY_POLICY_URL + ".");
            context.startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException exception) {
            Log.e(TAG, "Unable to open the privacy policy in the browser.", exception);
        }
        return true;
    }
}
