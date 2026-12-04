package io.github.usamaawol.goldenakhira;

import java.util.Calendar;
import java.util.TimeZone;

/**
 * Pure-Java offline astronomical prayer-time calculator (NOAA solar equations).
 * Computes Fajr, Dhuhr, Asr, Maghrib, and Isha in local epoch milliseconds.
 */
public final class PrayerTimeCalculator {
    public static final int PRAYER_FAJR = 0;
    public static final int PRAYER_DHUHR = 1;
    public static final int PRAYER_ASR = 2;
    public static final int PRAYER_MAGHRIB = 3;
    public static final int PRAYER_ISHA = 4;

    public static final String[] PRAYER_KEYS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
    public static final String[] PRAYER_LABELS = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};

    private PrayerTimeCalculator() {}

    private static double[] methodAngles(String method) {
        if (method == null) return new double[]{18.0, 17.0, 0.0};
        switch (method) {
            case "UmmAlQura":
                return new double[]{18.5, 0.0, 90.0}; // 90 min after Maghrib
            case "Egyptian":
                return new double[]{19.5, 17.5, 0.0};
            case "Karachi":
                return new double[]{18.0, 18.0, 0.0};
            case "Dubai":
                return new double[]{18.2, 18.2, 0.0};
            case "NorthAmerica":
                return new double[]{15.0, 15.0, 0.0};
            case "Kuwait":
                return new double[]{18.0, 17.5, 0.0};
            case "Qatar":
                return new double[]{18.0, 0.0, 90.0};
            case "Singapore":
                return new double[]{20.0, 18.0, 0.0};
            case "Tehran":
                return new double[]{17.7, 14.0, 0.0};
            case "Turkey":
                return new double[]{18.0, 17.0, 0.0};
            case "MoonsightingCommittee":
                return new double[]{18.0, 18.0, 0.0};
            case "MuslimWorldLeague":
            default:
                return new double[]{18.0, 17.0, 0.0};
        }
    }

    /**
     * Returns epoch millis for [Fajr, Dhuhr, Asr, Maghrib, Isha] on the given local date.
     */
    public static long[] calculateForDate(
            Calendar date,
            double lat,
            double lng,
            String method,
            String madhab) {
        int year = date.get(Calendar.YEAR);
        int month = date.get(Calendar.MONTH) + 1;
        int day = date.get(Calendar.DAY_OF_MONTH);

        TimeZone tz = date.getTimeZone();
        double tzHours = tz.getOffset(date.getTimeInMillis()) / 3600000.0;

        double jd = julianDate(year, month, day) - lng / (15.0 * 24.0);
        double d = jd - 2451545.0;

        double g = Math.toRadians(fixAngle(357.529 + 0.98560028 * d));
        double q = fixAngle(280.459 + 0.98564736 * d);
        double l = Math.toRadians(fixAngle(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2.0 * g)));
        double e = Math.toRadians(23.439 - 0.00000036 * d);

        double ra = Math.toDegrees(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l))) / 15.0;
        double eqt = q / 15.0 - fixHour(ra);
        double decl = Math.asin(Math.sin(e) * Math.sin(l));

        double solarNoon = 12.0 + tzHours - lng / 15.0 - eqt;
        double dhuhrHours = solarNoon + (2.0 / 60.0); // 2-minute safety margin after zenith

        double[] angles = methodAngles(method);
        double fajrHours = solarNoon - hourAngle(lat, decl, -angles[0]);
        double maghribHours = solarNoon + hourAngle(lat, decl, -0.8333);

        double asrFactor = "Hanafi".equalsIgnoreCase(madhab) ? 2.0 : 1.0;
        double asrAlt = Math.atan(1.0 / (asrFactor + Math.tan(Math.abs(Math.toRadians(lat) - decl))));
        double asrHours = solarNoon + hourAngle(lat, decl, Math.toDegrees(asrAlt));

        double ishaHours = angles[2] > 0.0
                ? maghribHours + (angles[2] / 60.0)
                : solarNoon + hourAngle(lat, decl, -angles[1]);

        Calendar base = (Calendar) date.clone();
        base.set(Calendar.HOUR_OF_DAY, 0);
        base.set(Calendar.MINUTE, 0);
        base.set(Calendar.SECOND, 0);
        base.set(Calendar.MILLISECOND, 0);
        long midnight = base.getTimeInMillis();

        return new long[]{
                midnight + Math.round(fajrHours * 3600000.0),
                midnight + Math.round(dhuhrHours * 3600000.0),
                midnight + Math.round(asrHours * 3600000.0),
                midnight + Math.round(maghribHours * 3600000.0),
                midnight + Math.round(ishaHours * 3600000.0),
        };
    }

    private static double hourAngle(double latDeg, double declRad, double targetAltDeg) {
        double latRad = Math.toRadians(latDeg);
        double altRad = Math.toRadians(targetAltDeg);
        double cosH = (Math.sin(altRad) - Math.sin(latRad) * Math.sin(declRad))
                / (Math.cos(latRad) * Math.cos(declRad));
        cosH = Math.max(-1.0, Math.min(1.0, cosH));
        return Math.toDegrees(Math.acos(cosH)) / 15.0;
    }

    private static double julianDate(int year, int month, int day) {
        if (month <= 2) {
            year -= 1;
            month += 12;
        }
        int a = year / 100;
        int b = 2 - a + (a / 4);
        return Math.floor(365.25 * (year + 4716))
                + Math.floor(30.6001 * (month + 1))
                + day + b - 1524.5;
    }

    private static double fixAngle(double a) {
        double res = a % 360.0;
        return res < 0 ? res + 360.0 : res;
    }

    private static double fixHour(double h) {
        double res = h % 24.0;
        return res < 0 ? res + 24.0 : res;
    }
}
