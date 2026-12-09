import { NavLink, useLocation } from "react-router-dom";
import { Home, BookOpen, Compass, Users, User } from "lucide-react";
import { motion } from "framer-motion";
import { useLang } from "@/contexts/langContext";

export default function BottomNav() {
  const location = useLocation();
  const { t } = useLang();

  // Hide global bottom nav inside Quran reader so the Mushaf page + audio player fit full-screen on mobile
  if (location.pathname.startsWith("/quran")) {
    return null;
  }

  const tabs = [
    { to: "/", icon: Home, label: t.home },
    { to: "/quran", icon: BookOpen, label: t.quran, tourId: "quran-nav" },
    { to: "/qibla", icon: Compass, label: t.qibla, center: true, tourId: "qibla-nav" },
    { to: "/community", icon: Users, label: t.community, tourId: "community-nav" },
    { to: "/profile", icon: User, label: t.profile, tourId: "profile-nav" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 px-4 sm:px-6 pb-5 sm:pb-6 safe-bottom pointer-events-none md:hidden">
      <nav
        aria-label="Mobile navigation"
        className="max-w-md mx-auto rounded-[2.5rem] overflow-visible pointer-events-auto bg-background/95 backdrop-blur-2xl border border-border shadow-2xl dark:bg-[#121215]/95 dark:border-[#28282D] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.6)]"
      >
        <div className="flex items-center justify-around px-2 py-2.5">
          {tabs.map(({ to, icon: Icon, label, center, tourId }) => {
            const active =
              location.pathname === to ||
              (to !== "/" && location.pathname.startsWith(to));

            if (center) {
              return (
                <NavLink
                  key={to}
                  to={to}
                  data-tour="qibla-nav"
                  aria-label={label}
                  className="flex flex-col items-center gap-0.5 relative -mt-8 px-2"
                >
                  <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/30 border-4 border-background transition-transform active:scale-95">
                    <Icon size={24} />
                  </div>
                  <span
                    className={`text-[9px] font-bold uppercase tracking-tighter transition-colors ${
                      active ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {label}
                  </span>
                </NavLink>
              );
            }

            return (
              <NavLink
                key={to}
                to={to}
                data-tour={tourId}
                className="flex flex-col items-center gap-1 px-3 py-1 relative group"
              >
                {active && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute inset-0 bg-primary/10 rounded-2xl -z-10"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon
                  size={20}
                  className={
                    active
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-primary transition-colors"
                  }
                />
                <span
                  className={`text-[9px] font-bold uppercase tracking-tighter transition-colors ${
                    active
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-primary"
                  }`}
                >
                  {label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
