package io.github.usamaawol.goldenakhira;

import android.net.Uri;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class InstallReferrerHelperTest {

    @Test
    public void parseReferralCode_extractsValidCodeFromRawOrEncodedReferrer() {
        assertEquals("4DANYW", InstallReferrerHelper.parseReferralCode("ref=4danyw"));
        assertEquals("ABC123", InstallReferrerHelper.parseReferralCode("utm_source=play&ref=abc123&utm_medium=share"));
        assertEquals("XYZ789", InstallReferrerHelper.parseReferralCode("ref%3Dxyz789"));
        assertNull(InstallReferrerHelper.parseReferralCode("utm_source=google-play&utm_medium=organic"));
        assertNull(InstallReferrerHelper.parseReferralCode("ref=bad!"));
        assertNull(InstallReferrerHelper.parseReferralCode(null));
    }

    @Test
    public void appendReferralParam_preservesExistingRefAndAppendsWhenMissing() {
        Uri base = Uri.parse("https://goldenakhirabuilder1.vercel.app/");
        assertEquals(
                "https://goldenakhirabuilder1.vercel.app/?ref=4DANYW",
                InstallReferrerHelper.appendReferralParam(base, "4DANYW").toString());

        Uri alreadyHasRef = Uri.parse("https://goldenakhirabuilder1.vercel.app/?ref=FIRST1");
        assertEquals(
                "https://goldenakhirabuilder1.vercel.app/?ref=FIRST1",
                InstallReferrerHelper.appendReferralParam(alreadyHasRef, "4DANYW").toString());
    }
}
