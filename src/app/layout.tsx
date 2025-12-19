"use client";
import { useState, useEffect, useRef, createContext } from "react";
import "./globals.css";
import Link from 'next/link';
import { usePathname, useRouter } from "next/navigation";
import { 
  LogOut, 
  ShieldCheck, 
  Globe, 
  ChevronDown,
  User as UserIcon,
  GraduationCap
} from "lucide-react"; 
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

import StudyTimer from "./components/StudyTimer";
import GlobalSearch from "./components/GlobalSearch";

export const LanguageContext = createContext({ lang: 'en' as 'en' | 'fr', setLang: (l: 'en' | 'fr') => {} });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Set to true if you want Dark Mode by default, false for Light
  const [isDark] = useState(true); 
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [lang, setLang] = useState<'en' | 'fr'>('en');
  
  const pathname = usePathname();
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedLang = localStorage.getItem("hub_lang") as 'en' | 'fr';
    if (savedLang) setLang(savedLang);

    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event: any, session: any) => {
      setUser(session?.user ?? null);
      if (event === 'SIGNED_IN') router.refresh();
    });

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  // Keep this to apply the CSS class to the HTML tag
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const handleLanguageToggle = () => {
    const newLang = lang === 'en' ? 'fr' : 'en';
    setLang(newLang);
    localStorage.setItem("hub_lang", newLang);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsProfileOpen(false);
    router.push('/auth');
  };

  return (
    <html lang={lang} className={isDark ? "dark" : ""}>
      <body className="min-h-screen flex flex-col transition-colors duration-500" style={{ backgroundColor: 'var(--background)', color: 'var(--foreground)' }}>
        <LanguageContext.Provider value={{ lang, setLang }}>
          
          <nav className="bg-[#3A6EA5] text-white p-4 sticky top-0 z-50 shadow-lg border-b border-white/10">
            <div className="max-w-6xl mx-auto flex justify-between items-center gap-4">
              
              <Link href="/" className="flex items-center gap-3 group transition-transform active:scale-95">
                <div className="relative">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg rotate-3 group-hover:rotate-0 transition-transform">
                    <GraduationCap className="text-[#3A6EA5]" size={24} />
                  </div>
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full border-2 border-[#3A6EA5]" />
                </div>

                <div className="flex flex-col">
                  <span className="text-xl font-black tracking-tighter leading-none italic uppercase">
                    LU <span className="text-amber-400">SCIENCE</span> HUB
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.1em] opacity-80">
                    Faculty of Science • L1 {lang === 'en' ? 'Bio / Biochem' : 'Bio / Biochimie'}
                  </span>
                </div>
              </Link>
              
              <div className="flex items-center gap-3">
                <GlobalSearch />
                
                {/* MODE SWITCH REMOVED FROM HERE */}

                {user ? (
                  <div className="flex items-center gap-3">
                    {user.user_metadata?.role === 'admin' && (
                      <Link href="/admin">
                        <motion.button 
                          whileHover={{ scale: 1.05 }}
                          className="bg-amber-400 hover:bg-amber-500 text-amber-950 px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center gap-2"
                        >
                          <ShieldCheck size={14} /> {lang === 'en' ? 'Upload' : 'Publier'}
                        </motion.button>
                      </Link>
                    )}

                    <div className="relative" ref={dropdownRef}>
                      <button 
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-2 bg-black/20 p-1 pr-3 rounded-full border border-white/10 hover:bg-black/30 transition-all"
                      >
                        <div className="w-8 h-8 bg-white text-[#3A6EA5] rounded-full flex items-center justify-center font-bold overflow-hidden">
                           <UserIcon size={16} />
                        </div>
                        <span className="text-xs font-bold hidden sm:block">
                          {user.email?.split('@')[0]}
                        </span>
                        <ChevronDown size={14} className={`transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {isProfileOpen && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute right-0 mt-3 w-64 rounded-[2rem] shadow-2xl overflow-hidden z-[100] p-2 border border-white/10"
                            style={{ backgroundColor: 'var(--card)', color: 'var(--foreground)' }}
                          >
                            <div className="p-4 border-b mb-2" style={{ borderColor: 'var(--border)' }}>
                              <p className="font-black text-sm leading-none mb-1 truncate">{user.email}</p>
                              <p className="text-[9px] uppercase tracking-widest opacity-50 font-bold">LU Verified Student</p>
                            </div>

                            <button onClick={handleLanguageToggle} className="w-full flex items-center justify-between p-3 hover:bg-[#3A6EA5]/10 rounded-2xl transition-all">
                              <div className="flex items-center gap-3">
                                <Globe size={18} className="text-[#3A6EA5]" />
                                <span className="text-sm font-bold">{lang === 'en' ? 'English' : 'Français'}</span>
                              </div>
                              <span className="text-[9px] font-black bg-[#3A6EA5]/10 text-[#3A6EA5] px-2 py-1 rounded-lg">
                                {lang === 'en' ? 'FR' : 'EN'}
                              </span>
                            </button>

                            <div className="h-[1px] my-2 mx-2" style={{ backgroundColor: 'var(--border)' }} />

                            <button onClick={handleLogout} className="w-full flex items-center gap-3 p-3 hover:bg-red-500/10 rounded-2xl transition-all text-sm font-bold text-red-500">
                              <LogOut size={18} /> {lang === 'en' ? 'Sign Out' : 'Déconnexion'}
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                ) : (
                  <Link href="/auth" className="bg-white text-[#3A6EA5] px-6 py-2 rounded-xl font-bold text-sm shadow-md hover:bg-gray-100 transition-colors">
                    Login
                  </Link>
                )}
              </div>
            </div>
          </nav>

          <AnimatePresence mode="wait">
            <motion.main
              key={pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-grow"
            >
              {children}
            </motion.main>
          </AnimatePresence>

          <StudyTimer />
          
          <footer className="py-12 border-t mt-auto" style={{ borderColor: 'var(--border)' }}>
            <div className="max-w-6xl mx-auto px-6 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">
                Lebanese University &bull; Faculty of Science &bull; 2025
              </p>
              <p className="text-[8px] mt-2 opacity-20 uppercase tracking-widest">
                Developed for L1 Biology & Biochemistry Students
              </p>
            </div>
          </footer>

        </LanguageContext.Provider>
      </body>
    </html>
  );
}