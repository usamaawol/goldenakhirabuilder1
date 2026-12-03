import {
  BarChart3, BookOpen, Flag, Home, LayoutDashboard, Megaphone, MessageSquare, ShieldCheck, Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useLang } from "@/contexts/langContext";

interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  testId: string;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t, dir } = useLang();
  const items: AdminNavItem[] = [
    { to: "/admin", label: t.adminNavOverview, icon: LayoutDashboard, testId: "admin-nav-overview" },
    { to: "/admin/analytics", label: t.adminNavAnalytics, icon: BarChart3, testId: "admin-nav-analytics" },
    { to: "/admin/users", label: t.adminNavUsers, icon: Users, testId: "admin-nav-users" },
    { to: "/admin/feedback", label: t.adminNavFeedback, icon: MessageSquare, testId: "admin-nav-feedback" },
    { to: "/admin/content", label: t.adminNavContent, icon: BookOpen, testId: "admin-nav-content" },
    { to: "/admin/moderation", label: t.adminNavModeration, icon: Flag, testId: "admin-nav-moderation" },
    { to: "/admin/announcements", label: t.adminNavAnnouncements, icon: Megaphone, testId: "admin-nav-announcements" },
  ];

  return (
    <div className="min-h-screen pb-10 lg:pb-8 px-3 sm:px-4 pt-4 sm:pt-6 max-w-6xl mx-auto" dir={dir} data-testid="admin-layout">
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-5">
        <aside className="lg:w-64 shrink-0">
          <div className="glass-card rounded-3xl p-3.5 sm:p-4 premium-shadow lg:sticky lg:top-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl emerald-gradient-bg flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} className="text-primary-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{t.adminDashboard}</p>
                  <p className="text-[10px] text-muted-foreground">{t.admin}</p>
                </div>
              </div>
              <NavLink
                to="/"
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary/70 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary shrink-0 transition-colors"
              >
                <Home size={14} /> {t.home}
              </NavLink>
            </div>
            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar" data-testid="admin-nav">
              {items.map(({ to, label, icon: Icon, testId }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/admin"}
                  data-testid={testId}
                  className={({ isActive }) =>
                    `flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition-colors shrink-0 ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`
                  }
                >
                  <Icon size={15} />
                  {label}
                </NavLink>
              ))}
            </nav>
            <NavLink
              to="/"
              className="hidden lg:flex mt-3 items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted-foreground hover:bg-secondary"
            >
              <Home size={15} /> {t.home}
            </NavLink>
          </div>
        </aside>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
