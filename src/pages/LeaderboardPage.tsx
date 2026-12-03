import { motion } from "framer-motion";
import { Trophy, Flame, Medal, Info } from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { useAuth } from "@/contexts/authContext";
import { useEffect, useState } from "react";
import { getLeaderboard, type LeaderboardEntry } from "@/lib/leaderboardService";

function getRankIcon(rank: number) {
  if (rank === 1) return <Medal size={20} className="text-primary" />;
  if (rank === 2) return <Medal size={20} className="text-foreground/60" />;
  if (rank === 3) return <Medal size={20} className="text-accent" />;
  return <span className="text-sm font-bold text-muted-foreground w-5 text-center">{rank}</span>;
}

export default function LeaderboardPage() {
  const { t } = useLang();
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const loadLeaderboard = async () => {
      try {
        const data = await getLeaderboard(100);
        if (isMounted) {
          setLeaderboard(data);
          setLoading(false);
        }
      } catch (error) {
        console.error("Error loading leaderboard:", error);
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    loadLeaderboard();
    
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <Trophy size={22} className="text-primary" /> {t.leaderboard}
        </h1>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="card-elevated animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary" />
                <div className="flex-1">
                  <div className="h-4 bg-secondary rounded w-24 mb-1" />
                  <div className="h-3 bg-secondary rounded w-16" />
                </div>
                <div className="h-4 bg-secondary rounded w-12" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const promotionZone = leaderboard.slice(0, 7);
  const rest = leaderboard.slice(7);

  return (
    <div className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-xl font-bold text-foreground mb-2 flex items-center gap-2">
          <Trophy size={22} className="text-primary" /> {t.leaderboard}
        </h1>
        <p className="text-[11px] text-muted-foreground leading-relaxed mb-4 flex items-start gap-1.5">
          <Info size={13} className="mt-0.5 shrink-0" /> {t.sasLeaderboardNotice}
        </p>

        {/* Promotion Zone - Top 7 */}
        {promotionZone.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-primary">🏆 Promotion Zone (Top 7)</h2>
            </div>
            <div className="card-elevated gold-glow-strong space-y-2 bg-gradient-to-b from-primary/5 to-transparent">
              {promotionZone.map((u, i) => {
                const rank = i + 1;
                const isCurrentUser = user && u.userId === user.uid;
                return (
                  <motion.div key={u.userId}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex items-center justify-between p-3 rounded-xl ${
                      isCurrentUser ? "bg-primary/20 border border-primary/50" : "bg-card/50"
                    }`}>
                    <div className="flex items-center gap-3">
                      {getRankIcon(rank)}
                      {u.photoURL ? (
                        <img src={u.photoURL} alt={u.name} className="w-8 h-8 rounded-full" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                          {u.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-foreground">{u.name} {isCurrentUser && "(You)"}</p>
                        <div className="flex items-center gap-1">
                          <Flame size={12} className="text-primary" />
                          <span className="text-[10px] text-muted-foreground">{u.streak} {t.days}</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-primary">{u.totalPoints}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Rest of Leaderboard */}
        {rest.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-muted-foreground mb-3">All Rankings</h2>
            <div className="space-y-2">
              {rest.map((u, i) => {
                const rank = i + 8;
                const isCurrentUser = user && u.userId === user.uid;
                return (
                  <motion.div key={u.userId}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.02 }}
                    className={`card-elevated flex items-center justify-between ${isCurrentUser ? "border-primary/50 gold-glow" : ""}`}>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-muted-foreground w-6 text-center">{rank}</span>
                      {u.photoURL ? (
                        <img src={u.photoURL} alt={u.name} className="w-8 h-8 rounded-full" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-foreground">
                          {u.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-foreground">{u.name} {isCurrentUser && "(You)"}</p>
                        <div className="flex items-center gap-1">
                          <Flame size={12} className="text-primary" />
                          <span className="text-[10px] text-muted-foreground">{u.streak} {t.days}</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-primary">{u.totalPoints}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {leaderboard.length === 0 && (
          <div className="text-center py-8">
            <p className="text-muted-foreground">{t.noDataYet || "No data yet"}</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
