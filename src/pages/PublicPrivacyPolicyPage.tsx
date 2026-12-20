import { ShieldCheck, ArrowLeft, ExternalLink, Mail, Lock, Database, Globe, Bell } from "lucide-react";
import { Link } from "react-router-dom";

export default function PublicPrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0B0B0D] text-[#103C32] dark:text-[#FAFAFA] selection:bg-[#D5B66D]/30">
      {/* Decorative Header */}
      <div className="bg-[#103C32] dark:bg-[#18181B] py-12 px-4 border-b border-[#D5B66D]/20">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#D5B66D] flex items-center justify-center mb-6 shadow-lg shadow-black/20">
            <ShieldCheck size={32} className="text-[#103C32]" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">Privacy Policy</h1>
          <p className="text-[#D5B66D] font-medium tracking-wide uppercase text-sm">Golden Ahkira Companion</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white dark:bg-[#18181B] rounded-[2rem] shadow-xl shadow-black/5 dark:shadow-black/20 border border-[#103C32]/5 dark:border-white/5 overflow-hidden">
          <div className="p-8 md:p-12 space-y-12">
            
            {/* Introduction */}
            <section className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#103C32]/5 dark:bg-white/5 text-[#103C32] dark:text-[#D5B66D] text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#D5B66D] animate-pulse" />
                Effective Date: December 20, 2026
              </div>
              <p className="text-lg leading-relaxed text-[#103C32]/80 dark:text-white/70">
                Golden Ahkira is committed to protecting your privacy and providing a secure experience. This policy explains how we handle data within our web application and Android mobile experience.
              </p>
            </section>

            {/* Data Collection */}
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#103C32]/5 dark:bg-white/5 flex items-center justify-center text-[#103C32] dark:text-[#D5B66D]">
                  <Database size={20} />
                </div>
                <h2 className="text-2xl font-bold">1. Information We Collect</h2>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-6 rounded-2xl bg-[#FAFAFA] dark:bg-[#222226] border border-[#103C32]/5 dark:border-white/5 space-y-3">
                  <h3 className="font-bold flex items-center gap-2 italic">
                    <Lock size={16} className="text-[#D5B66D]" />
                    Account Data
                  </h3>
                  <p className="text-sm text-[#103C32]/70 dark:text-white/60 leading-relaxed">
                    If you choose to create an account, we store your email, display name, and profile photo via Google Firebase. This allows you to sync your progress across devices.
                  </p>
                </div>
                <div className="p-6 rounded-2xl bg-[#FAFAFA] dark:bg-[#222226] border border-[#103C32]/5 dark:border-white/5 space-y-3">
                  <h3 className="font-bold flex items-center gap-2 italic">
                    <Globe size={16} className="text-[#D5B66D]" />
                    Usage & Progress
                  </h3>
                  <p className="text-sm text-[#103C32]/70 dark:text-white/60 leading-relaxed">
                    We securely store your Quran reading goals, bookmarks, notes, memorization progress, and challenge completions in Cloud Firestore.
                  </p>
                </div>
              </div>
            </section>

            {/* Local Data */}
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#103C32]/5 dark:bg-white/5 flex items-center justify-center text-[#103C32] dark:text-[#D5B66D]">
                  <Lock size={20} />
                </div>
                <h2 className="text-2xl font-bold">2. On-Device & Offline Data</h2>
              </div>
              <p className="text-[#103C32]/80 dark:text-white/70 leading-relaxed">
                Golden Ahkira is designed for 100% offline functionality. To achieve this, we use local device storage for the following:
              </p>
              <ul className="space-y-4">
                <li className="flex gap-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#D5B66D] mt-2.5 shrink-0" />
                  <div>
                    <span className="font-bold block mb-1 italic">Location Data (GPS)</span>
                    <p className="text-sm text-[#103C32]/70 dark:text-white/60">Your device coordinates are used locally to calculate prayer times and Qibla. We do <span className="text-[#103C32] dark:text-white font-bold underline decoration-[#D5B66D]">never</span> upload your GPS location to any server.</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#D5B66D] mt-2.5 shrink-0" />
                  <div>
                    <span className="font-bold block mb-1 italic">Local Storage & IndexedDB</span>
                    <p className="text-sm text-[#103C32]/70 dark:text-white/60">We cache Quran text, audio files, and your app preferences locally on your device to ensure the app works without an internet connection.</p>
                  </div>
                </li>
              </ul>
            </section>

            {/* Notifications */}
            <section className="space-y-6 bg-[#103C32]/5 dark:bg-white/5 p-8 rounded-3xl border border-[#103C32]/10 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#18181B] flex items-center justify-center text-[#103C32] dark:text-[#D5B66D] shadow-sm">
                  <Bell size={20} />
                </div>
                <h2 className="text-2xl font-bold">3. Notifications</h2>
              </div>
              <p className="text-[#103C32]/80 dark:text-white/70 leading-relaxed">
                Prayer reminders and Azan notifications are triggered locally by your device. We do not use third-party notification servers that track your activity.
              </p>
            </section>

            {/* Third Party */}
            <section className="space-y-6">
              <h2 className="text-2xl font-bold">4. Third-Party Services</h2>
              <p className="text-[#103C32]/80 dark:text-white/70 leading-relaxed">
                To provide specific features, we interact with the following trusted services:
              </p>
              <div className="space-y-3">
                {[
                  { name: "Google Firebase", use: "Authentication & Cloud Storage" },
                  { name: "Islamic Network", use: "Quran Audio Recitations" },
                  { name: "Google Fonts", use: "Typography" }
                ].map((service) => (
                  <div key={service.name} className="flex items-center justify-between p-4 rounded-xl border border-[#103C32]/5 dark:border-white/5 bg-[#FAFAFA] dark:bg-[#222226]">
                    <span className="font-bold italic">{service.name}</span>
                    <span className="text-xs font-medium text-[#103C32]/60 dark:text-white/40">{service.use}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Rights & Deletion */}
            <section className="space-y-6">
              <h2 className="text-2xl font-bold">5. Your Rights & Data Control</h2>
              <p className="text-[#103C32]/80 dark:text-white/70 leading-relaxed">
                You have full control over your data. You can:
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3 p-4">
                  <div className="w-2 h-2 rounded-full bg-[#D5B66D] mt-2 shrink-0" />
                  <p className="text-sm italic">Request a copy of your stored data.</p>
                </div>
                <div className="flex items-start gap-3 p-4">
                  <div className="w-2 h-2 rounded-full bg-[#D5B66D] mt-2 shrink-0" />
                  <p className="text-sm italic">Request permanent deletion of your account and all associated data.</p>
                </div>
              </div>
              <div className="p-6 rounded-2xl bg-destructive/5 border border-destructive/20 text-destructive text-sm font-medium">
                To delete your account, sign in to the app and navigate to the Account Deletion section in your Profile.
              </div>
            </section>

            {/* Contact */}
            <section className="space-y-6 pt-8 border-t border-[#103C32]/10 dark:border-white/10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Contact Us</h2>
                  <p className="text-sm text-[#103C32]/60 dark:text-white/40 italic">
                    For privacy inquiries, please use the in-app feedback system.
                  </p>
                </div>
                <Link to="/" className="inline-flex items-center gap-2 px-8 py-3 rounded-2xl bg-[#103C32] text-white font-bold hover:bg-[#103C32]/90 transition-all shadow-lg shadow-[#103C32]/20">
                  Return to App
                  <ArrowLeft size={18} className="rotate-180" />
                </Link>
              </div>
            </section>
          </div>
        </div>
        
        <p className="mt-8 text-center text-xs text-[#103C32]/40 dark:text-white/30 uppercase tracking-[0.2em] font-bold">
          Golden Ahkira 🌙 Building Akhirah, One Day at a Time
        </p>
      </div>
    </div>
  );
}
