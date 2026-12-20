import { useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { deleteAuthenticatedAccount } from "@/lib/accountDeletionService";
import { openPrivacyPolicyOutsideApp } from "@/lib/androidBridge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { tr } from "@/lib/i18n";

export default function DeleteAccountPage() {
  const { user, userData } = useAuth();
  const { lang, dir } = useLang();
  const navigate = useNavigate();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasPasswordProvider = Boolean(
    user?.providerData.some((p) => p.providerId === "password"),
  );
  const canSubmit =
    Boolean(user) &&
    confirmedCheck &&
    confirmWord.trim().toUpperCase() === "DELETE" &&
    (!hasPasswordProvider || password.length > 0) &&
    !submitting;

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canSubmit) return;

    setSubmitting(true);
    setErrorMessage(null);
    try {
      await deleteAuthenticatedAccount(user, {
        password: hasPasswordProvider ? password : undefined,
      });
      toast.success("Your Golden Ahkira account and cloud data have been permanently deleted.");
      navigate("/", { replace: true });
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code ?? "")
          : "";
      const message =
        code === "auth/wrong-password" || code === "auth/invalid-credential"
          ? "Incorrect password. Please verify your password and try again."
          : code === "auth/popup-closed-by-user"
            ? "Re-authentication was cancelled. Please complete Google verification to delete your account."
            : err instanceof Error
              ? err.message
              : "Failed to delete account. Please try again later.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-12 px-4 sm:px-6 pt-6" dir={dir}>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors"
            aria-label={tr(lang, { en: "Back", ar: "رجوع", om: "Deebi'i", am: "ተመለስ" })}
          >
            <BackIcon size={18} />
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-destructive">
              Golden Ahkira
            </p>
            <h1 className="text-2xl font-bold text-foreground">Delete Account</h1>
          </div>
        </div>

        <div className="card-elevated border-destructive/30 space-y-5">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-destructive/10 border border-destructive/25">
            <AlertTriangle className="text-destructive shrink-0 mt-0.5" size={20} />
            <div className="text-sm space-y-1">
              <p className="font-bold text-destructive">This action is permanent and cannot be undone.</p>
              <p className="text-muted-foreground text-xs leading-relaxed">
                Deleting your Golden Ahkira account permanently removes your Firebase Authentication account and all associated user-owned cloud records, including your profile, SAS score, streaks, referrals, journal entries, Qur&apos;an bookmarks/notes/memorization/goals, Azkar &amp; prayer progress, learning &amp; quiz history, feedback, and community posts/comments/likes.
              </p>
            </div>
          </div>

          {!user ? (
            <div className="p-4 rounded-2xl bg-muted/50 border border-border space-y-3 text-sm">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <ShieldAlert size={18} className="text-primary" />
                <span>Sign in required</span>
              </div>
              <p className="text-muted-foreground text-xs leading-relaxed">
                To verify account ownership before permanent deletion, you must be signed in to the Golden Ahkira account you wish to delete.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild className="rounded-xl">
                  <Link to="/auth">Sign In to Continue</Link>
                </Button>
                <Button asChild variant="outline" className="rounded-xl">
                  <a
                    href="https://goldenakhirabuilder1.vercel.app/privacy-policypolicy"
                    onClick={(event) => {
                      if (openPrivacyPolicyOutsideApp()) event.preventDefault();
                    }}
                  >
                    Read Privacy Policy
                  </a>
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleDelete} className="space-y-4">
              <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs">
                <p className="text-muted-foreground">Signed in as:</p>
                <p className="font-semibold text-foreground mt-0.5">
                  {userData?.name ? `${userData.name} (${user.email ?? user.uid})` : (user.email ?? user.uid)}
                </p>
              </div>

              {hasPasswordProvider && (
                <div className="space-y-1.5">
                  <label htmlFor="delete-password" className="text-xs font-semibold text-foreground block">
                    Current Password (required for re-authentication)
                  </label>
                  <Input
                    id="delete-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    required
                  />
                </div>
              )}

              <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmedCheck}
                  onChange={(e) => setConfirmedCheck(e.target.checked)}
                  className="mt-0.5 rounded border-border"
                />
                <span>
                  I understand that deleting my account is permanent and all my Golden Ahkira cloud data will be permanently erased.
                </span>
              </label>

              <div className="space-y-1.5">
                <label htmlFor="delete-confirm-word" className="text-xs font-semibold text-foreground block">
                  Type <span className="font-mono text-destructive">DELETE</span> to confirm
                </label>
                <Input
                  id="delete-confirm-word"
                  type="text"
                  value={confirmWord}
                  onChange={(e) => setConfirmWord(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                />
              </div>

              {errorMessage && (
                <div role="alert" className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <a
                  href="https://goldenakhirabuilder1.vercel.app/privacy-policypolicy"
                  onClick={(event) => {
                    if (openPrivacyPolicyOutsideApp()) event.preventDefault();
                  }}
                  className="text-xs text-primary hover:underline"
                >
                  Privacy Policy
                </a>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={!canSubmit}
                  className="rounded-xl gap-2"
                >
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {submitting ? "Deleting Account..." : "Permanently Delete Account"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
