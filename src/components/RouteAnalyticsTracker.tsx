import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/authContext";
import { featureForPath, trackAnalyticsEvent } from "@/lib/analyticsService";

/** Minimal best-effort page/feature tracking. No personal data is collected. */
export default function RouteAnalyticsTracker() {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    // Waiting for auth avoids writing an anonymous event that would be rejected
    // once Firebase restores a signed-in session.
    if (loading || lastPath.current === pathname) return;
    lastPath.current = pathname;
    const userId = user?.uid ?? null;
    const featureId = featureForPath(pathname);
    void trackAnalyticsEvent({ userId, eventType: "page_view", path: pathname })
      .then(() => {
        if (featureId) {
          void trackAnalyticsEvent({ userId, eventType: "feature_view", path: pathname, featureId });
        }
      });
  }, [pathname, user?.uid, loading]);

  return null;
}
