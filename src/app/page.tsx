"use client";
import { useEffect, useState, useContext, useCallback } from "react";
import Link from 'next/link';
import { motion } from 'framer-motion';
import { supabase } from "@/lib/supabase";
import { 
  ArrowRight, GraduationCap, Target, Loader2, 
  ShieldCheck, Beaker, Clock, FileText 
} from 'lucide-react';
import { LanguageContext } from "./layout";
import { translations } from "./translations";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const { lang } = useContext(LanguageContext);
  const t = translations[lang as 'en' | 'fr'];
  const router = useRouter();
  
  const [userName, setUserName] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalFocusTime, setTotalFocusTime] = useState({ hours: 0, minutes: 0 });
  const [overallStats, setOverallStats] = useState({ totalItems: 0, totalDone: 0, percent: 0 });

  const fetchAllData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      setUserName(user.email?.split('@')[0] || "Student");
      if (user.user_metadata?.role === 'admin') setIsAdmin(true);

      // Fetch Focus Time
      const { data: sessions } = await supabase.from('study_sessions').select('duration_seconds').eq('user_id', user.id);
      if (sessions) {
        const totalSeconds = sessions.reduce((acc, s) => acc + s.duration_seconds, 0);
        setTotalFocusTime({
          hours: Math.floor(totalSeconds / 3600),
          minutes: Math.floor((totalSeconds % 3600) / 60)
        });
      }

      // Fetch Progress Stats
      const { data: progressData } = await supabase.from('user_progress').select('chapter_id').eq('user_id', user.id);
      const completedIds = progressData?.map((p: any) => p.chapter_id) || [];
      
      // Fetch Main Subjects (Categories)
      const { data: subData } = await supabase.from('subjects').select('*').is('parent_slug', null).order('slug', { ascending: true });
      
      // Fetch Total Chapters to calculate %
      const { data: chapData } = await supabase.from('chapters').select('id');

      if (subData) {
        const totalItems = chapData?.length || 0;
        const totalDone = completedIds.length;
        setSubjects(subData);
        setOverallStats({
          totalItems,
          totalDone,
          percent: totalItems > 0 ? Math.round((totalDone / totalItems) * 100) : 0
        });
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllData();
    const handleFocus = () => fetchAllData(true);
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchAllData]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505]">
      <Loader2 className="animate-spin text-[#3A6EA5]" size={40} />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-5 py-10 md:py-20">
        
        {/* HEADER SECTION */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 mb-16">
          <div className="flex-1">
            <motion.div 
              initial={{ opacity: 0, x: -20 }} 
              animate={{ opacity: 1, x: 0 }}
              className="inline-flex items-center gap-2 text-amber-500 font-black text-[9px] md:text-[10px] uppercase tracking-widest mb-4 bg-amber-500/10 px-4 py-1.5 rounded-full border border-amber-500/20"
            >
              <Beaker size={14} /> Official LU Academic Portal
              {isAdmin && (
                <button onClick={() => router.push('/admin')} className="ml-2 text-[#3A6EA5] flex items-center gap-1 hover:opacity-70 transition-opacity">
                  <ShieldCheck size={12}/> Admin Panel
                </button>
              )}
            </motion.div>

            <h1 className="text-4xl md:text-7xl font-black tracking-tighter mb-4 leading-tight">
              {t.welcome} <br /> 
              <span className="brand-gradient italic">{userName || "Student"}</span>
            </h1>
            <p className="text-sm md:text-lg opacity-50 max-w-md border-l-2 border-[#3A6EA5] pl-4 md:pl-6">
              {t.heroSub}
            </p>
          </div>

          {/* PROGRESS STATS CARD */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] w-full lg:w-[380px] shadow-2xl"
          >
            <div className="flex items-center gap-6 mb-6">
              <div className="relative w-16 h-16 md:w-20 md:h-20 shrink-0">
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.05)" strokeWidth="10" fill="transparent" />
                  <circle 
                    cx="50" cy="50" r="44" stroke="#3A6EA5" strokeWidth="10" fill="transparent" 
                    strokeDasharray="276.5" 
                    strokeDashoffset={276.5 - (276.5 * overallStats.percent) / 100} 
                    strokeLinecap="round" 
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center font-black text-lg text-[#3A6EA5]">
                  {overallStats.percent}%
                </div>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase text-amber-500 tracking-widest flex items-center gap-2">
                  <Target size={12}/> {t.masterGoal}
                </p>
                <p className="text-xs font-bold opacity-60 mt-1">{overallStats.totalDone} / {overallStats.totalItems} {t.files}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-5 border-t border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                  <Clock size={16} />
                </div>
                <div>
                  <p className="text-[9px] font-black opacity-40 uppercase">Focus Time</p>
                  <p className="text-xs font-black">{totalFocusTime.hours}h {totalFocusTime.minutes}m</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black opacity-40 uppercase">Status</p>
                <p className="text-[9px] font-black text-emerald-500 uppercase tracking-tighter">Verified Scholar</p>
              </div>
            </div>
          </motion.div>
        </header>

        {/* QUICK ACCESS TO ARCHIVE */}
        <section className="mb-10">
          <Link href="/archives">
            <motion.div 
              whileTap={{ scale: 0.97 }}
              className="bg-gradient-to-br from-[#3A6EA5] to-[#1a3a5a] p-6 md:p-8 rounded-[2.5rem] flex items-center justify-between shadow-xl border border-white/10 group cursor-pointer"
            >
              <div className="flex items-center gap-5">
                <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md group-hover:scale-110 transition-transform">
                  <GraduationCap className="text-white" size={28} />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black tracking-tight leading-none uppercase text-white">Archives & Past Exams</h2>
                  <p className="text-[10px] md:text-xs font-bold opacity-70 uppercase tracking-widest mt-2 text-white/80">Access B1100, P1104, and all solved sessions</p>
                </div>
              </div>
              <ArrowRight className="text-white/40 group-hover:translate-x-3 transition-all hidden md:block" size={32} />
            </motion.div>
          </Link>
        </section>

        {/* SUBJECT GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-8 pb-32">
          {subjects.map((subject: any, index: number) => (
            <Link href={`/${subject.slug}`} key={subject.id}>
              <motion.div 
                whileHover={{ y: -8, backgroundColor: "rgba(255,255,255,0.03)" }}
                whileTap={{ scale: 0.98 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="glass-card group p-8 md:p-10 rounded-[2.5rem] h-full flex flex-col relative overflow-hidden cursor-pointer"
              >
                {/* Background Decor - CHANGED BACK TO 1, 2, 3... */}
                <span className="absolute -right-2 -top-4 text-[10rem] font-black opacity-[0.03] pointer-events-none uppercase">
                  {index + 1}
                </span>

                <div className="text-5xl md:text-6xl mb-8 transform group-hover:-rotate-12 transition-transform duration-300">
                  {subject.icon}
                </div>
                
                <div className="flex-grow">
                  <h2 className="text-2xl md:text-3xl font-black mb-3 tracking-tighter uppercase leading-none">
                    {subject.title}
                  </h2>
                  <span className="inline-block px-3 py-1 bg-white/5 rounded-lg text-[10px] font-black text-[#3A6EA5] tracking-widest uppercase mb-8">
                    {subject.slug}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[#3A6EA5] font-black text-[11px] uppercase tracking-widest">
                  {t.viewResources} <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      </div>

      {/* MOBILE BOTTOM NAV */}
      <div className="md:hidden fixed bottom-6 left-6 right-6 h-16 glass-card rounded-full flex items-center justify-around px-8 z-50 shadow-2xl border-white/20 backdrop-blur-xl">
        <button onClick={() => router.push('/')} className="text-[#3A6EA5]"><Target size={24} /></button>
        <button onClick={() => router.push('/archives')} className="opacity-30 text-white"><FileText size={24} /></button>
        <button onClick={() => router.push('/timer')} className="opacity-30 text-white"><Clock size={24} /></button>
      </div>
    </div>
  );
}