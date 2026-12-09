import { NavLink, useLocation } from "react-router-dom";
import {
  Home, BookOpen, Users, User,
  Moon, Sun, Globe,
} from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { useTheme } from "@/contexts/ThemeContext";
import { tr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LANG_LABELS: Record<string, string> = {
  en: "English",
  ar: "العربية",
  om: "Afan Oromo",
  am: "አማርኛ",
};

export default function DesktopSidebar() {
  const location = useLocation();
  const { t, lang, dir } = useLang();
  const { theme, toggleTheme } = useTheme();

  const menuItems = [
    { to: "/", icon: Home, label: t.home },
    { to: "/quran", icon: BookOpen, label: t.quran, tourId: "quran-nav" },
    { to: "/community", icon: Users, label: t.community, tourId: "community-nav" },
    { to: "/profile", icon: User, label: t.profile, tourId: "profile-nav" },
  ];

  return (
    <aside
      dir={dir}
      className="hidden md:flex flex-col w-64 h-screen sticky top-0 bg-sidebar border-e border-sidebar-border p-6 z-40 shrink-0"
    >
      <div className="mb-10 flex items-center gap-3">
        <img
          src="/icon-192.png"
          alt="Golden Ahkira"
          className="w-10 h-10 rounded-xl border border-gold-premium/40 shadow-sm shrink-0 object-cover"
        />
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tighter text-primary truncate">
            Golden Ahkira
          </h1>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
            {tr(lang, {
              en: "Building Akhirah, One Day at a Time",
              ar: "بناء الآخرة، يوماً بعد يوم",
              om: "Aakhira kee ijaari, Guyyaa guyyaan",
              am: "አኺራህን በየቀኑ መገንባት",
            })}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-2" aria-label="Main navigation">
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-3 mb-4">
          {tr(lang, {
            en: "Main Menu",
            ar: "القائمة الرئيسية",
            om: "Baafata Ijoo",
            am: "ዋና ማውጫ",
          })}
        </p>
        {menuItems.map((item) => {
          const active =
            location.pathname === item.to ||
            (item.to !== "/" && location.pathname.startsWith(item.to));
          return (
            <NavLink
              key={item.to}
              to={item.to}
              data-tour={item.tourId}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all group",
                active
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 font-semibold"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <item.icon
                size={20}
                className={active ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"}
              />
              <span className="text-sm">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-3 pt-6 border-t border-sidebar-border">
        {/* Dark / Light mode toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-all group"
          aria-label="Toggle dark mode"
        >
          {theme === "dark" ? (
            <Sun size={20} className="group-hover:text-foreground shrink-0" />
          ) : (
            <Moon size={20} className="group-hover:text-foreground shrink-0" />
          )}
          <span className="text-sm">{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
          {/* pill indicator */}
          <span className={cn(
            "ms-auto text-[9px] font-bold px-2 py-0.5 rounded-full",
            theme === "dark"
              ? "bg-primary/20 text-primary"
              : "bg-secondary text-muted-foreground"
          )}>
            {theme === "dark" ? "ON" : "OFF"}
          </span>
        </button>

        {/* Current language */}
        <NavLink
          to="/profile"
          className="flex items-center gap-3 px-4 py-3 rounded-2xl text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-all group"
        >
          <Globe size={20} className="group-hover:text-foreground shrink-0" />
          <span className="text-sm">{LANG_LABELS[lang] ?? "Language"}</span>
          <span className="ms-auto text-[9px] font-bold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
            {lang.toUpperCase()}
          </span>
        </NavLink>
      </div>
    </aside>
  );
}
