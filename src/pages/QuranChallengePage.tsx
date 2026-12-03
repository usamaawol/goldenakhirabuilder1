import { motion } from "framer-motion";
import { CalendarCheck, Target, Undo2, Plus, Minus } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { useLang } from "@/contexts/langContext";
import { useAuth } from "@/contexts/authContext";
import { saveQuranGoal, getQuranGoal, updateQuranProgress, markGoalCompleted, type Period, type Unit } from "@/lib/quranGoalService";
import { requestSasAward } from "@/lib/sasAwardService";
import { QURAN_GOAL_POINTS } from "@/lib/sasScoring";
import { getLocalDateKey } from "@/lib/dailyChallengeCalculations";
import { toast } from "sonner";
import DailyChallengesSection from "@/components/DailyChallengesSection";

const PRESETS: Record<Unit, number[]> = {
  pages: [5, 10, 20, 30],
  surah: [1, 2, 3, 5],
  juz: [1, 2, 3, 4],
};

// Increment amounts based on unit and period
const getIncrementAmount = (unit: Unit, period: Period): number => {
  if (period === "daily") {
    if (unit === "pages") return 5;
    if (unit === "surah") return 1;
    if (unit === "juz") return 1;
  }
  if (period === "weekly") {
    if (unit === "pages") return 10;
    if (unit === "surah") return 2;
    if (unit === "juz") return 1;
  }
  return 1;
};

export default function QuranChallengePage() {
  const { t } = useLang();
  const { user } = useAuth();
  const [period, setPeriod] = useState<Period>("daily");
  const [unit, setUnit] = useState<Unit>("pages");
  const [targetVal, setTargetVal] = useState(10);
  const [progressVal, setProgressVal] = useState(0);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthlyCompletions, setMonthlyCompletions] = useState(1); // For monthly: how many times to complete Quran
  const [goalCompleted, setGoalCompleted] = useState(false); // Track if goal was already completed
  const [showCompletionCard, setShowCompletionCard] = useState(false);

  // Load goal from Firebase when period changes
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    
    const loadGoal = async () => {
      setLoading(true);
      const goal = await getQuranGoal(user.uid, period);
      if (goal) {
        setUnit(goal.unit);
        setTargetVal(goal.target);
        setProgressVal(goal.progress);
        // Check if already completed from Firebase
        setGoalCompleted(goal.completed || false);
      } else {
        // Reset to defaults
        setUnit("pages");
        setTargetVal(10);
        setProgressVal(0);
        setGoalCompleted(false);
      }
      setHistory([]);
      setShowCompletionCard(false);
      setLoading(false);
    };
    
    loadGoal();
  }, [user, period]);

  const pct = targetVal > 0 ? Math.min(100, Math.round((progressVal / targetVal) * 100)) : 0;
  const remaining = Math.max(0, targetVal - progressVal);
  const incrementAmount = getIncrementAmount(unit, period);

  const addProgress = useCallback(async (amount: number) => {
    if (!user) return;
    
    setHistory(prev => [...prev, amount]);
    const newProgress = Math.min(targetVal, progressVal + amount);
    const wasCompleted = goalCompleted;
    const isNowCompleted = newProgress >= targetVal;
    
    setProgressVal(newProgress);
    
    try {
      await updateQuranProgress(user.uid, period, amount);
      
      // Record goal completion once. No protected profile field is written.
      if (!wasCompleted && isNowCompleted) {
        const reward = QURAN_GOAL_POINTS[period];
        await markGoalCompleted(user.uid, period);
        const result = await requestSasAward({
          userId: user.uid,
          activityId: `quran-goal:${user.uid}:${period}`,
          activityType: "quran-goal",
          dateKey: getLocalDateKey(new Date()),
          points: reward,
        });

        setGoalCompleted(true);
        setShowCompletionCard(true);
        toast.success(`${t.completed}: ${t[result.messageKey as keyof typeof t] ?? t.sasActivitySaved}`);

        setTimeout(() => setShowCompletionCard(false), 5000);
      }
    } catch (error) {
      toast.error("Failed to save progress");
      console.error("Failed to save Quran progress");
    }
  }, [targetVal, progressVal, user, period, goalCompleted, t]);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setProgressVal(prev => Math.max(0, prev - last));
  }, [history]);

  const handleSave = async () => {
    if (!user) return;
    
    try {
      // For monthly, calculate target based on completions
      const finalTarget = period === "monthly" ? monthlyCompletions * 604 : targetVal;
      await saveQuranGoal(user.uid, period, unit, finalTarget);
      setSaved(true);
      toast.success(t.goalSaved || "Goal saved!");
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      toast.error("Failed to save goal");
      console.error(error);
    }
  };

  const incrementTarget = () => {
    setTargetVal(prev => prev + incrementAmount);
    setProgressVal(0);
    setHistory([]);
  };

  const decrementTarget = () => {
    setTargetVal(prev => Math.max(incrementAmount, prev - incrementAmount));
    setProgressVal(0);
    setHistory([]);
  };

  // SVG circle dimensions
  const size = 180;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const periodLabels: Record<Period, string> = { daily: t.daily, weekly: t.weekly, monthly: t.monthly };
  const unitLabels: Record<Unit, string> = { pages: t.pages, surah: t.surah, juz: t.juz };

  return (
    <div className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t.islamicEducation}</p>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <CalendarCheck size={22} className="text-primary" /> {t.dailyChallenges}
            </h1>
            <p className="text-xs text-muted-foreground mt-1">{t.dailyChallengesDesc}</p>
          </div>
          <div className="w-11 h-11 rounded-2xl gold-gradient-bg text-primary-foreground flex items-center justify-center shrink-0">
            <Target size={20} />
          </div>
        </div>

        {/* The existing Quran goal tracker is preserved below this unified list. */}
        <DailyChallengesSection />

        <div className="border-t border-border pt-5 mt-6">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Target size={18} className="text-primary" /> {t.quranReadingGoal}
          </h2>
          <p className="text-xs text-muted-foreground mt-1 mb-3">{t.quranReadingGoalDesc}</p>
          {!user && <p className="text-xs text-muted-foreground mb-3">{t.signInToSaveChallenges}</p>}

          {loading ? (
            <p className="text-sm text-muted-foreground animate-pulse">{t.loading}</p>
          ) : (
            <>
        {/* Completion Card */}
        {showCompletionCard && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4 p-4 rounded-xl gold-gradient-bg text-primary-foreground"
          >
            <div className="text-center">
              <div className="text-3xl mb-2">🎉</div>
              <h3 className="font-bold text-lg mb-1">{t.completed}</h3>
              <p className="text-sm opacity-90">
                {t.sasAwardUnavailable}
              </p>
            </div>
          </motion.div>
        )}

        {/* Period Tabs */}
        <div className="flex gap-2 mb-4">
          {(["daily", "weekly", "monthly"] as Period[]).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                period === p ? "gold-gradient-bg text-primary-foreground" : "bg-card border border-border text-muted-foreground"
              }`}
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>

        {/* Main Card */}
        <div className="card-elevated">
          {/* Circular Progress */}
          <div className="flex flex-col items-center py-4">
            <div className="relative" style={{ width: size, height: size }}>
              <svg width={size} height={size} className="-rotate-90">
                <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
                  stroke="hsl(var(--secondary))" strokeWidth={stroke} />
                <motion.circle cx={size / 2} cy={size / 2} r={radius} fill="none"
                  stroke="hsl(var(--primary))" strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: offset }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span key={pct} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  className="text-3xl font-bold text-primary"
                >
                  {pct}%
                </motion.span>
                <span className="text-xs text-muted-foreground">{t.complete}</span>
              </div>
              {/* Dot indicator at top */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full gold-gradient-bg" />
            </div>

            {/* Progress text */}
            <p className="text-lg font-bold text-foreground mt-3">
              {unitLabels[unit]} {targetVal} / {progressVal}
            </p>
            <p className="text-sm text-muted-foreground">
              {unit} {t.remaining} {remaining}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 mb-3">
            <button onClick={() => addProgress(1)} disabled={!user}
              className="flex-none w-14 h-14 rounded-xl bg-card border border-border text-foreground font-bold text-sm flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
            >
              1+
            </button>
            <button onClick={() => addProgress(incrementAmount)} disabled={!user}
              className="flex-1 h-14 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm flex items-center justify-center gap-1 active:scale-95 transition-transform disabled:opacity-50"
            >
              ✓ {unitLabels[unit]} {incrementAmount}+
            </button>
          </div>

          {history.length > 0 && (
            <button onClick={undo}
              className="w-full text-center text-sm text-muted-foreground py-2 flex items-center justify-center gap-1"
            >
              <Undo2 size={14} /> {t.undoLast} (+{history[history.length - 1]})
            </button>
          )}

          {/* Unit selection */}
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground mb-2">{t.readingUnit}</p>
            <div className="flex gap-2">
              {(["pages", "surah", "juz"] as Unit[]).map(u => (
                <button key={u} onClick={() => { setUnit(u); setTargetVal(PRESETS[u][1]); setProgressVal(0); setHistory([]); }}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                    unit === u ? "gold-gradient-bg text-primary-foreground" : "bg-card border border-border text-muted-foreground"
                  }`}
                >
                  {unitLabels[u]}
                </button>
              ))}
            </div>
          </div>

          {/* Monthly: Quran completions selector */}
          {period === "monthly" && (
            <div className="mt-3">
              <p className="text-sm text-muted-foreground mb-2">How many full Quran completions this month?</p>
              <div className="flex gap-2 flex-wrap">
                {[1, 2, 3, 4, 5, 6].map(num => (
                  <button key={num} onClick={() => setMonthlyCompletions(num)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      monthlyCompletions === num ? "gold-gradient-bg text-primary-foreground" : "bg-card border border-border text-muted-foreground"
                    }`}
                  >
                    {num}x
                  </button>
                ))}
              </div>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Daily pages needed</span>
                  <span className="text-primary font-bold">{Math.ceil((monthlyCompletions * 604) / 30)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Daily Juz needed</span>
                  <span className="text-primary font-bold">{Math.ceil((monthlyCompletions * 30) / 30)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total pages</span>
                  <span className="text-primary font-bold">{monthlyCompletions * 604}</span>
                </div>
              </div>
            </div>
          )}

          {/* Daily/Weekly: Target selector with +/- buttons */}
          {period !== "monthly" && (
            <div className="mt-3">
              <p className="text-sm text-muted-foreground mb-2">{period === "weekly" ? "Weekly Target" : "Change target"}</p>
              <div className="flex items-center gap-3 mb-3">
                <button onClick={decrementTarget}
                  className="w-12 h-12 rounded-xl bg-card border border-border flex items-center justify-center active:scale-95 transition-transform"
                >
                  <Minus size={20} className="text-foreground" />
                </button>
                <div className="flex-1 text-center">
                  <span className="text-4xl font-bold text-primary">{targetVal}</span>
                </div>
                <button onClick={incrementTarget}
                  className="w-12 h-12 rounded-xl bg-card border border-border flex items-center justify-center active:scale-95 transition-transform"
                >
                  <Plus size={20} className="text-foreground" />
                </button>
              </div>
              <div className="flex gap-2">
                {PRESETS[unit].map(val => (
                  <button key={val} onClick={() => { setTargetVal(val); setProgressVal(0); setHistory([]); }}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                      targetVal === val ? "gold-gradient-bg text-primary-foreground" : "bg-card border border-border text-muted-foreground"
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
              {period === "weekly" && (
                <div className="mt-3 text-center">
                  <p className="text-xs text-muted-foreground">Daily target needed</p>
                  <p className="text-2xl font-bold text-primary">{Math.ceil(targetVal / 7)} {unit}</p>
                  <p className="text-xs text-muted-foreground">per day</p>
                </div>
              )}
            </div>
          )}

          <button onClick={handleSave} disabled={!user}
            className="mt-4 w-full py-3 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm active:scale-[0.98] transition-transform disabled:opacity-50"
          >
            {saved ? "✓ Goal Saved" : period === "monthly" ? "Save Monthly Goal" : period === "weekly" ? "Save Weekly Goal" : t.setGoal}
          </button>
        </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
