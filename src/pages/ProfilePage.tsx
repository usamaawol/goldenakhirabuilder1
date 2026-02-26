import { motion } from "framer-motion";
import { User, LogOut, Share2, Copy, Check, Globe, ChevronRight, Flame, Star, BookOpen, Moon, Calendar, Edit2, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toast } from "sonner";

export default function ProfilePage() {
  const { user, userData, loginWithGoogle, logout, loading } = useAuth();
  const { t, lang, setLang } = useLang();
  const [copied, setCopied] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState("");

  const handleCopyReferral = () => {
    if (userData?.referralCode) {
      const link = `${window.location.origin}?ref=${userData.referralCode}`;
      navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = () => {
    if (userData?.referralCode && navigator.share) {
      navigator.share({
        title: "Ramadan Faith",
        text: t.sasForFriend,
        url: `${window.location.origin}?ref=${userData.referralCode}`,
      }).catch(() => {});
    } else {
      handleCopyReferral();
    }
  };

  const handleEditName = () => {
    setNewName(userData?.name || "");
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    if (!user || !newName.trim()) return;
    
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, { name: newName.trim() });
      toast.success("Name updated successfully!");
      setIsEditingName(false);
      // Reload page to refresh userData
      window.location.reload();
    } catch (error) {
      toast.error("Failed to update name");
      console.error(error);
    }
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setNewName("");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen pb-24 px-4 pt-6 max-w-lg mx-auto flex flex-col items-center justify-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
          <div className="w-20 h-20 rounded-full gold-gradient-bg flex items-center justify-center mx-auto mb-4 gold-glow-strong">
            <User size={36} className="text-primary-foreground" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">{t.welcomeTo}</h2>
          <p className="text-sm text-muted-foreground mb-6">{t.signInToTrack}</p>
          <button onClick={loginWithGoogle}
            className="px-8 py-3 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm active:scale-95 transition-transform gold-glow flex items-center gap-2 mx-auto">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            {t.signInWithGoogle}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-lg mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Avatar */}
        <div className="flex flex-col items-center mb-4">
          {user.photoURL ? (
            <img src={user.photoURL} alt="avatar" className="w-20 h-20 rounded-full border-2 border-primary/50 mb-2" />
          ) : (
            <div className="w-20 h-20 rounded-full gold-gradient-bg flex items-center justify-center text-2xl font-bold text-primary-foreground mb-2">
              {userData?.name?.charAt(0) || "U"}
            </div>
          )}
          
          {isEditingName ? (
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="px-3 py-1 rounded-lg bg-secondary border border-border text-foreground text-sm"
                placeholder="Enter name"
                autoFocus
              />
              <button onClick={handleSaveName} className="p-1.5 rounded-lg bg-primary text-primary-foreground">
                <Check size={16} />
              </button>
              <button onClick={handleCancelEdit} className="p-1.5 rounded-lg bg-secondary text-foreground">
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-1">
              <p className="text-lg font-bold text-foreground">{userData?.name}</p>
              <button onClick={handleEditName} className="p-1 rounded-lg hover:bg-secondary transition-colors">
                <Edit2 size={14} className="text-muted-foreground" />
              </button>
            </div>
          )}
          
          <p className="text-xs text-muted-foreground">{userData?.email}</p>
          <div className="mt-2 px-5 py-2 rounded-full gold-gradient-bg gold-glow">
            <span className="text-sm font-bold text-primary-foreground">{t.sasPoints} {userData?.totalPoints ?? 0} ⭐</span>
          </div>
        </div>

        {/* Statistics Grid */}
        <div className="card-elevated mb-4">
          <h3 className="text-sm font-bold text-foreground text-right flex items-center justify-end gap-1 mb-3">
            {t.statistics} 🏆
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: t.weeklyScore, value: "0", icon: Calendar, suffix: t.pts },
              { label: t.totalScore, value: String(userData?.totalPoints ?? 0), icon: Star, suffix: t.pts },
              { label: t.azkarStreak, value: "0", icon: Moon, suffix: t.days },
              { label: t.quranStreak, value: "0", icon: BookOpen, suffix: t.days },
              { label: t.totalStreakLabel, value: String(userData?.streak ?? 0), icon: Flame, suffix: t.days },
              { label: t.salahStreak, value: "0", icon: Star, suffix: t.days },
            ].map((stat, i) => (
              <div key={i} className="bg-secondary/50 rounded-xl p-3 text-right">
                <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground mb-1">
                  {stat.label} <stat.icon size={12} />
                </div>
                <p className="text-xl font-bold text-primary">{stat.value} <span className="text-xs text-muted-foreground">{stat.suffix}</span></p>
              </div>
            ))}
          </div>
        </div>

        {/* Invite Card */}
        <div className="card-elevated mb-4">
          <div className="flex justify-center mb-3">
            <div className="w-14 h-14 rounded-xl gold-gradient-bg flex items-center justify-center">
              <Share2 size={24} className="text-primary-foreground" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-foreground text-center mb-1">{t.inviteFriends}</h3>
          <p className="text-xs text-muted-foreground text-center mb-1">{t.shareInviteLink}</p>
          <p className="text-xs text-primary text-center mb-3">🎁 {t.sasForFriend}</p>

          <div className="bg-secondary/50 rounded-xl p-3 mb-3">
            <p className="text-[10px] text-muted-foreground mb-1">{t.yourInviteLink}</p>
            <p className="text-xs text-foreground font-mono break-all">
              {window.location.origin}?ref={userData?.referralCode || "------"}
            </p>
          </div>

          <button onClick={handleShare}
            className="w-full py-3 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2">
            {t.shareInviteLink} <Share2 size={16} />
          </button>
        </div>

        {/* Settings */}
        <div className="card-elevated mb-4 space-y-0 divide-y divide-border">
          {/* Language */}
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <Globe size={18} className="text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{t.language}</p>
                <p className="text-[10px] text-muted-foreground">{t.chooseLanguage}</p>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setLang("en")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${lang === "en" ? "gold-gradient-bg text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                {t.english}
              </button>
              <button onClick={() => setLang("ar")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${lang === "ar" ? "gold-gradient-bg text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                {t.arabic}
              </button>
            </div>
          </div>
        </div>

        {/* Sign Out */}
        <button onClick={logout}
          className="w-full card-elevated border-destructive/30 flex items-center justify-center gap-2 text-destructive py-3">
          <LogOut size={16} />
          <span className="text-sm font-medium">{t.signOut}</span>
        </button>

        <p className="text-center text-xs text-muted-foreground mt-4">
          RAMADAN FAITH 🌙 – Building Akhirah, One Day at a Time
        </p>
      </motion.div>
    </div>
  );
}
