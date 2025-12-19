"use client";
import { useState, useEffect, useRef } from "react";
import { Search, FileText, BookOpen, X, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export default function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ subjects: any[]; chapters: any[] }>({ subjects: [], chapters: [] });
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const searchData = async () => {
      if (query.length < 2) {
        setResults({ subjects: [], chapters: [] });
        return;
      }
      setLoading(true);

      // Search Subjects (Modules/Codes)
      const { data: subData } = await supabase
        .from("subjects")
        .select("*")
        .ilike("title", `%${query}%`);

      // Search Chapters (PDFs/Lessons)
      const { data: chapData } = await supabase
        .from("chapters")
        .select("*, subjects!inner(parent_slug)")
        .ilike("title", `%${query}%`)
        .limit(5);

      setResults({ subjects: subData || [], chapters: chapData || [] });
      setLoading(false);
    };

    const timer = setTimeout(searchData, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Close search on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleNavigate = (path: string) => {
    setIsOpen(false);
    setQuery("");
    router.push(path);
  };

  return (
    <div className="relative" ref={searchRef}>
      <div className="relative flex items-center">
        <Search className="absolute left-3 text-white/50" size={16} />
        <input
          type="text"
          placeholder="Search modules, codes, or lessons..."
          className="bg-black/20 border border-white/10 rounded-2xl py-2 pl-10 pr-4 text-sm w-[200px] md:w-[300px] focus:w-[350px] focus:bg-black/40 outline-none transition-all placeholder:text-white/30"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button onClick={() => setQuery("")} className="absolute right-3 text-white/50 hover:text-white">
            <X size={14} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (query.length > 1) && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute top-full mt-3 w-full md:w-[450px] right-0 glass-card shadow-2xl rounded-[2rem] border border-white/10 overflow-hidden z-[100] p-2"
            style={{ backgroundColor: 'var(--card)', color: 'var(--foreground)' }}
          >
            {loading ? (
              <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-[#3A6EA5]" /></div>
            ) : (
              <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                {/* SUBJECTS RESULTS */}
                {results.subjects.length > 0 && (
                  <div className="p-2">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-40 px-3 mb-2">Modules & Codes</p>
                    {results.subjects.map(sub => (
                      <button 
                        key={sub.id}
                        onClick={() => handleNavigate(`/${sub.parent_slug || sub.slug}`)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-[#3A6EA5]/10 rounded-2xl transition-all text-left group"
                      >
                        <div className="w-10 h-10 bg-[#3A6EA5]/10 rounded-xl flex items-center justify-center text-xl">
                          {sub.icon}
                        </div>
                        <div>
                          <p className="font-bold text-sm group-hover:text-[#3A6EA5]">{sub.title}</p>
                          <p className="text-[10px] opacity-50 uppercase tracking-tighter">{sub.slug}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* CHAPTERS RESULTS */}
                {results.chapters.length > 0 && (
                  <div className="p-2 border-t border-white/5">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-40 px-3 my-2">Lessons & Documents</p>
                    {results.chapters.map(chap => (
                      <button 
                        key={chap.id}
                        onClick={() => handleNavigate(`/${chap.subjects.parent_slug}`)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-[#3A6EA5]/10 rounded-2xl transition-all text-left group"
                      >
                        <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500">
                          <FileText size={18} />
                        </div>
                        <div>
                          <p className="font-bold text-sm group-hover:text-[#3A6EA5]">{chap.title}</p>
                          <p className="text-[10px] opacity-50 uppercase tracking-tighter">Found in {chap.subject_key}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {results.subjects.length === 0 && results.chapters.length === 0 && (
                  <div className="p-12 text-center opacity-40 text-sm italic">
                    No resources found for "{query}"
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}