"use client";
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useState, useEffect, useContext } from 'react';
import { 
  FileText, ArrowLeft, Download, Loader2, CheckCircle2, 
  Trophy, Beaker, X, ExternalLink, GraduationCap 
} from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { LanguageContext } from '../layout';
import { translations } from '../translations';

export default function SubjectPage() {
  const { subject: slug } = useParams();
  const { lang } = useContext(LanguageContext);
  const t = translations[lang as 'en' | 'fr'];

  const [parent, setParent] = useState<any>(null);
  const [subSubjects, setSubSubjects] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [completedChapters, setCompletedChapters] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  
  // PDF Viewer State
  const [selectedPdf, setSelectedPdf] = useState<string | null>(null);

  useEffect(() => {
    async function getData() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);

      const { data: p } = await supabase.from('subjects').select('*').eq('slug', slug).single();
      const { data: subs } = await supabase.from('subjects').select('*').eq('parent_slug', slug).order('title', { ascending: true });
      const { data: chaps } = await supabase.from('chapters').select('*');
      
      if (user) {
        const { data: progress } = await supabase.from('user_progress').select('chapter_id').eq('user_id', user.id);
        if (progress) setCompletedChapters(progress.map((p: any) => p.chapter_id));
      }

      setParent(p);
      setSubSubjects(subs || []);
      setChapters(chaps || []);
      setLoading(false);
    }
    getData();
  }, [slug]);

  // Transform Drive Link to Embeddable Preview Link
  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    if (url.includes('drive.google.com')) {
      return url.replace('/view?usp=sharing', '/preview').replace('/view', '/preview');
    }
    return url;
  };

  const relevantChapters = chapters.filter(c => subSubjects.some(s => s.slug === c.subject_key));
  const totalInModule = relevantChapters.length;
  const totalDone = relevantChapters.filter(c => completedChapters.includes(c.id)).length;
  const percentDone = totalInModule > 0 ? Math.round((totalDone / totalInModule) * 100) : 0;
  const isMastered = percentDone === 100 && totalInModule > 0;

  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentDone / 100) * circumference;

  const toggleProgress = async (chapterId: string) => {
    if (!userId) return alert(t.unauthorized);
    const isDone = completedChapters.includes(chapterId);
    if (isDone) {
      await supabase.from('user_progress').delete().eq('user_id', userId).eq('chapter_id', chapterId);
      setCompletedChapters(prev => prev.filter(id => id !== chapterId));
    } else {
      await supabase.from('user_progress').insert([{ user_id: userId, chapter_id: chapterId }]);
      setCompletedChapters(prev => [...prev, chapterId]);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
      <Loader2 className="animate-spin text-[#3A6EA5]" size={40} />
    </div>
  );

  return (
    <main className="max-w-5xl mx-auto px-6 py-12 min-h-screen relative" style={{ color: 'var(--foreground)' }}>
      
      {/* NAVIGATION */}
      <Link href="/" className="group inline-flex items-center gap-2 font-black text-[10px] uppercase tracking-[0.3em] mb-12 opacity-50 hover:opacity-100 hover:text-[#3A6EA5] transition-all">
        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> {t.back}
      </Link>

      {/* HEADER SECTION */}
      <header className="mb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-10">
          <div className="flex-grow">
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 text-amber-500 font-black text-[10px] uppercase tracking-widest mb-4">
              <Beaker size={14} /> LU {parent?.slug?.toUpperCase()} UNIT
            </motion.div>
            <div className="flex items-center gap-6">
               <span className="text-7xl md:text-8xl">{parent?.icon}</span>
               <div>
                  <h1 className="text-5xl md:text-7xl font-black tracking-tighter uppercase leading-none italic brand-gradient">
                    {parent?.title}
                  </h1>
                  <p className="text-[#3A6EA5] font-black tracking-[0.2em] uppercase text-[10px] mt-4 opacity-60">
                    Faculty of Science • L1 Semester 1
                  </p>
               </div>
            </div>
          </div>

          {/* MASTERY GAUGE */}
          <motion.div whileHover={{ scale: 1.05 }} className="flex items-center gap-6 p-6 rounded-[2.5rem] border glass-card shadow-xl" style={{ borderColor: 'var(--border)' }}>
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r={radius} stroke="currentColor" strokeWidth="6" fill="transparent" className="opacity-10" />
                <motion.circle cx="32" cy="32" r={radius} stroke="#3A6EA5" strokeWidth="6" fill="transparent" strokeDasharray={circumference} animate={{ strokeDashoffset }} strokeLinecap="round" />
              </svg>
              <span className="absolute text-[10px] font-black text-[#3A6EA5]">{percentDone}%</span>
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-[#3A6EA5]">{t.status}</p>
              <p className="text-xl font-black">{totalDone}<span className="opacity-20 mx-1">/</span>{totalInModule}</p>
            </div>
          </motion.div>
        </div>

        {/* CONGRATS MESSAGE */}
        <AnimatePresence>
          {isMastered && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8 p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-lg">
                <Trophy size={24} />
              </div>
              <div>
                <h3 className="font-black text-emerald-500 uppercase tracking-tight">{t.mastered}</h3>
                <p className="text-xs opacity-70">{t.congrats}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* SUB-SUBJECTS LOOP */}
      <div className="space-y-20">
        {subSubjects.map((sub: any) => (
          <section key={sub.id} className="relative">
            <div className="sticky top-24 z-10 py-4 bg-[var(--background)] flex items-center gap-4 mb-8 border-b border-[#3A6EA5]/20">
              <span className="text-3xl filter drop-shadow-md">{sub.icon}</span>
              <h2 className="text-2xl md:text-3xl font-black tracking-tighter uppercase italic">{sub.title}</h2>
              <div className="ml-auto text-[10px] font-mono opacity-30 uppercase tracking-widest">
                Code: {sub.slug}
              </div>
            </div>
            
            <div className="grid gap-4">
              {chapters.filter((c: any) => c.subject_key === sub.slug).map((chap: any) => {
                const isDone = completedChapters.includes(chap.id);
                return (
                  <motion.div 
                    key={chap.id} 
                    layout
                    className={`p-1 pl-6 rounded-[2rem] flex flex-col md:flex-row justify-between items-center border transition-all duration-500 glass-card group ${isDone ? 'border-emerald-500/50 bg-emerald-500/[0.02]' : 'hover:border-[#3A6EA5]/50'}`}
                    style={{ borderColor: isDone ? undefined : 'var(--border)' }}>
                    
                    <div className="flex items-center gap-6 py-4 flex-grow">
                      <button 
                        onClick={() => toggleProgress(chap.id)} 
                        className={`transition-all duration-300 transform active:scale-90 ${isDone ? 'text-emerald-500' : 'opacity-20 hover:opacity-100 hover:scale-110'}`}
                      >
                        <CheckCircle2 size={28} fill={isDone ? "currentColor" : "none"} />
                      </button>
                      <div className="flex flex-col">
                        <span className={`font-black text-lg tracking-tight transition-all ${isDone ? 'opacity-30 line-through' : ''}`}>
                          {chap.title}
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                           <FileText size={12} className="opacity-30" />
                           <span className="text-[9px] font-bold uppercase tracking-widest opacity-30">DOC_{chap.id.slice(0,4)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 w-full md:w-auto">
                      {/* PDF VIEWER BUTTON */}
                      <button 
                        onClick={() => setSelectedPdf(chap.file_url)}
                        className="flex-1 md:flex-none text-center px-6 py-3 rounded-2xl border text-[10px] font-black uppercase tracking-widest opacity-60 hover:opacity-100 hover:bg-[var(--foreground)] hover:text-[var(--background)] transition-all flex items-center justify-center gap-2" 
                        style={{ borderColor: 'var(--border)' }}>
                        <GraduationCap size={14} /> {t.preview}
                      </button>
                      
                      <a href={chap.file_url} target="_blank" rel="noopener noreferrer" className="flex-1 md:flex-none text-center px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest bg-[#3A6EA5] text-white hover:bg-[#2d5682] shadow-lg shadow-[#3A6EA5]/20 transition-all flex items-center justify-center gap-2">
                        <Download size={14} /> {t.download}
                      </a>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* PDF VIEWER MODAL */}
      <AnimatePresence>
        {selectedPdf && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPdf(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full h-full max-w-6xl bg-[#0a0a0a] rounded-[2.5rem] border border-white/10 overflow-hidden flex flex-col shadow-2xl"
            >
              {/* MODAL HEADER */}
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-3 ml-4">
                  <div className="w-8 h-8 rounded-full bg-[#3A6EA5]/20 flex items-center justify-center">
                    <GraduationCap className="text-[#3A6EA5]" size={16} />
                  </div>
                  <span className="font-black uppercase text-[10px] tracking-widest opacity-50">Scholar Hub • Reader</span>
                </div>
                <div className="flex gap-2">
                  <a href={selectedPdf} target="_blank" className="p-3 hover:bg-white/5 rounded-xl transition-all text-white/40 hover:text-white" title="Open in New Tab">
                    <ExternalLink size={20} />
                  </a>
                  <button onClick={() => setSelectedPdf(null)} className="p-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl transition-all">
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* IFRAME CONTAINER */}
              <div className="flex-grow bg-white">
                <iframe 
                  src={getEmbedUrl(selectedPdf)}
                  className="w-full h-full border-none"
                  allow="autoplay"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}