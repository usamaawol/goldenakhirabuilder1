import { useCallback, useEffect, useMemo, useState } from "react";
import { useLang } from "@/contexts/langContext";
import { listAdminUsers, listAnalyticsEvents, listUserSasScores } from "@/lib/adminDataService";
import { toDate } from "@/lib/adminParsers";
import { adminErrorMessage } from "@/lib/adminErrors";
import type { AdminUserSummary, AnalyticsEvent } from "@/lib/adminTypes";
import { adminInputClass, AdminCard, AdminEmpty, AdminError, AdminHeader } from "@/components/AdminUi";

export default function AdminUsersPage() {
  const { t, lang } = useLang();
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [sasScores, setSasScores] = useState<Map<string, number>>(new Map());
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activityError, setActivityError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setActivityError(false);
    try {
      const [userRows, scoreMap] = await Promise.all([
        listAdminUsers(),
        listUserSasScores().catch(() => new Map<string, number>()),
      ]);
      setUsers(userRows);
      setSasScores(scoreMap);
    } catch (loadError) {
      setError(adminErrorMessage(t, loadError));
    }
    // Activity is supplementary. An analytics-events denial must not hide the
    // user directory, whose collection read is independently authorized.
    try {
      setEvents(await listAnalyticsEvents());
    } catch {
      setActivityError(true);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const rankedUsers = useMemo(() => {
    const sorted = [...users].sort((a, b) => {
      const scoreB = sasScores.get(b.uid) ?? 0;
      const scoreA = sasScores.get(a.uid) ?? 0;
      return scoreB - scoreA;
    });
    return sorted.map((user, idx) => ({
      ...user,
      sasScore: sasScores.get(user.uid) ?? 0,
      rank: idx + 1,
    }));
  }, [users, sasScores]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rankedUsers;
    return rankedUsers.filter((user) => user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query));
  }, [rankedUsers, search]);

  const activityByUser = useMemo(() => {
    const map = new Map<string, Date>();
    for (const event of events) {
      if (!event.userId) continue;
      const at = toDate(event.timestamp);
      if (!at) continue;
      const previous = map.get(event.userId);
      if (!previous || at > previous) map.set(event.userId, at);
    }
    return map;
  }, [events]);

  const formatter = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
    year: "numeric", month: "short", day: "numeric",
  });

  return (
    <div data-testid="admin-users">
      <AdminHeader title={t.adminUsersTitle} subtitle={t.adminUsersHelp} />
      <AdminCard>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t.adminSearchUsers}
          className={adminInputClass}
          data-testid="admin-users-search"
        />
        {activityError && !error && (
          <div
            className="mt-3 rounded-xl bg-secondary/60 p-2 text-[10px] text-muted-foreground"
            role="status"
            data-testid="admin-users-activity-error"
          >
            {t.adminActivityUnavailable}
            <button type="button" onClick={() => void load()} className="mx-2 underline">{t.retry}</button>
          </div>
        )}
        {error ? <AdminError message={error} onRetry={() => void load()} testId="admin-users-error" /> : (
          loading ? <p className="py-8 text-center text-xs text-muted-foreground">{t.loading}</p> : (
            filtered.length === 0 ? <AdminEmpty message={t.adminNoUsers} testId="admin-users-empty" /> : (
              <div className="mt-3 divide-y divide-border">
                {filtered.map((user) => {
                  const joined = toDate(user.createdAt);
                  const lastActivity = activityByUser.get(user.uid);
                  return (
                    <div key={user.uid} className="flex flex-wrap items-center justify-between gap-2 py-3" data-testid="admin-user-row">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex items-center justify-center min-w-[2.25rem] h-8 px-2 rounded-xl bg-primary/15 text-primary text-xs font-bold shrink-0">
                          #{user.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground" dir="auto">{user.name}</p>
                          <p className="truncate text-xs text-muted-foreground" dir="auto">{user.email}</p>
                        </div>
                      </div>
                      <div className="text-left">
                        <div className="flex items-center gap-1.5 justify-end">
                          <span className="rounded-lg bg-gold-premium/15 px-2 py-1 text-[10px] font-bold text-primary">
                            {user.sasScore} SAS
                          </span>
                          <span className="rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary">
                            {user.role === "admin" ? t.adminRoleAdmin : t.adminRoleUser}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {t.adminJoined}: {joined ? formatter.format(joined) : t.adminUnknown}
                        </p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {t.adminLastActivity}: {lastActivity ? formatter.format(lastActivity) : t.adminUnknown}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )
        )}
      </AdminCard>
    </div>
  );
}
