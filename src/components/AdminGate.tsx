import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { isAdminUserData } from "@/lib/adminAuthorization";

/** UI convenience only. Firestore rules are the authoritative authorization boundary. */
export default function AdminGate({ children }: { children: React.ReactNode }) {
  const { user, loading, userData } = useAuth();
  const { t, dir } = useLang();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="admin-loading">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !isAdminUserData(userData)) {
    return (
      <div className="min-h-screen px-4 pt-10 max-w-lg mx-auto" dir={dir} data-testid="admin-forbidden">
        <div className="glass-card rounded-3xl p-6 text-center premium-shadow">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={30} className="text-destructive" />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-2">{t.adminForbidden}</h2>
          <p className="text-sm text-muted-foreground mb-5">{t.adminAccessHelp}</p>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            {t.home || "Home"}
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
