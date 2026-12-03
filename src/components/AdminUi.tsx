import { AlertCircle, Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { useLang } from "@/contexts/langContext";

export function AdminHeader({ title, subtitle, testId }: { title: string; subtitle?: string; testId?: string }) {
  return (
    <div className="mb-5" data-testid={testId}>
      <h1 className="text-xl font-bold text-foreground">{title}</h1>
      {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
    </div>
  );
}

export function AdminCard({ children, className = "", testId }: {
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <section className={`glass-card rounded-3xl p-4 premium-shadow ${className}`} data-testid={testId}>
      {children}
    </section>
  );
}

export function MetricCard({ label, value, testId }: { label: string; value: string | number; testId?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card/80 p-3" data-testid={testId}>
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="text-lg font-bold text-foreground mt-1">{value}</p>
    </div>
  );
}

export function AdminEmpty({ message, testId }: { message: string; testId?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground" data-testid={testId}>
      <Inbox size={24} className="mb-2" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function AdminError({ message, onRetry, testId }: {
  message?: string;
  onRetry?: () => void;
  testId?: string;
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center" role="alert" data-testid={testId}>
      <AlertCircle size={24} className="mb-2 text-destructive" />
      <p className="text-sm text-destructive">{message ?? t.adminLoadError}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
          data-testid="admin-error-retry"
        >
          {t.retry}
        </button>
      )}
    </div>
  );
}

export function AdminField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-foreground">{label}</span>
      {children}
    </label>
  );
}

export const adminInputClass = "w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30";
