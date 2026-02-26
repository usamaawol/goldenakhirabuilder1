import { NavLink, useLocation } from "react-router-dom";
import { Home, BookOpen, Moon, Trophy, Users, User } from "lucide-react";
import { motion } from "framer-motion";
import { useLang } from "@/contexts/LanguageContext";

export default function BottomNav() {
  const location = useLocation();
  const { t } = useLang();

  const tabs = [
    { to: "/", icon: Home, label: t.home },
    { to: "/quran", icon: BookOpen, label: t.quran },
    { to: "/azkar", icon: Moon, label: t.azkar },
    { to: "/leaderboard", icon: Trophy, label: t.leaderboard },
    { to: "/community", icon: Users, label: t.community },
    { to: "/profile", icon: User, label: t.profile },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border safe-bottom">
      <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto">
        {tabs.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to || (to !== "/" && location.pathname.startsWith(to));
          return (
            <NavLink key={to} to={to} className="flex flex-col items-center gap-0.5 px-2 py-1 relative">
              {active && (
                <motion.div layoutId="nav-indicator"
                  className="absolute -top-2 w-8 h-1 rounded-full gold-gradient-bg"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }} />
              )}
              <Icon size={20} className={active ? "nav-active" : "text-muted-foreground"} />
              <span className={`text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
