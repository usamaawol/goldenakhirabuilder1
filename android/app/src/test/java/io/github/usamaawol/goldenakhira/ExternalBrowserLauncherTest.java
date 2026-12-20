package io.github.usamaawol.goldenakhira;

import android.app.Application;
import android.content.Intent;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.RuntimeEnvironment;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class ExternalBrowserLauncherTest {
    @Test
    public void opensOnlyThePublicPolicyInTheConfiguredBrowser() {
        Application application = RuntimeEnvironment.getApplication();

        boolean handled = ExternalBrowserLauncher.handle(
                application,
                "com.android.chrome",
                ExternalBrowserLauncher.OPEN_PRIVACY_POLICY_MESSAGE);

        Intent intent = shadowOf(application).getNextStartedActivity();
        assertTrue(handled);
        assertNotNull(intent);
        assertEquals(Intent.ACTION_VIEW, intent.getAction());
        assertEquals(
                "https://goldenakhirabuilder1.vercel.app/privacy-policypolicy",
                intent.getData().toString());
        assertEquals("com.android.chrome", intent.getPackage());
        assertTrue((intent.getFlags() & Intent.FLAG_ACTIVITY_NEW_TASK) != 0);
    }

    @Test
    public void ignoresMessagesThatDoNotRequestTheApprovedPolicy() {
        Application application = RuntimeEnvironment.getApplication();

        boolean handled = ExternalBrowserLauncher.handle(
                application,
                "com.android.chrome",
                "{\"type\":\"golden-akhira/open-privacy-policy\",\"version\":2}");

        assertFalse(handled);
        assertEquals(null, shadowOf(application).getNextStartedActivity());
    }
}
