import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Megaphone } from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { listPublishedAnnouncements } from "@/lib/adminDataService";
import type { Announcement } from "@/lib/adminTypes";

export default function AnnouncementsPanel() {
  const { t, dir } = useLang();
  const [items, setItems] = useState<Announcement[]>([]);

  useEffect(() => {
    let active = true;
    void listPublishedAnnouncements()
      .then((rows) => { if (active) setItems(rows.slice(0, 3)); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, []);

  if (items.length === 0) return null;

  return (
    <section data-testid="announcements-panel" dir={dir}>
      <div className="bg-card border border-gold-premium/30 rounded-3xl p-4 premium-shadow">
        <div className="mb-3 flex items-center gap-2">
          <Megaphone size={16} className="text-primary" />
          <h2 className="text-sm font-bold text-foreground">{t.adminPublishedAnnouncements}</h2>
        </div>
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="rounded-2xl bg-secondary/50 p-3 border border-border/40" data-testid="announcement-item">
              <p className="text-xs font-semibold text-foreground" dir="auto">{item.title}</p>
              <p className="mt-1 whitespace-pre-wrap text-[11px] text-muted-foreground" dir="auto">{item.body}</p>
              <p className="mt-1 text-[9px] text-muted-foreground">
                {item.type === "reminder" ? t.adminAnnouncementReminder : t.adminAnnouncement} · {t.adminInAppNotice}
              </p>
            </div>
          ))}
        </div>
        <Link to="/notifications" className="mt-3 inline-block text-[10px] font-medium text-primary underline">
          {t.adminNotificationLink}
        </Link>
      </div>
    </section>
  );
}
