"use client";
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, ArrowRight, Loader2, GraduationCap } from 'lucide-react';

export default function AuthPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert("Check your email for the confirmation link!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/');
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gray-50 dark:bg-[#050505] transition-colors duration-500">
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-[#3A6EA5]/10 rounded-full blur-[120px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative"
      >
        {/* Added var(--card) to ensure the box flips color */}
        <div 
          className="glass-card p-10 rounded-[3rem] border border-gray-200 dark:border-white/10 backdrop-blur-2xl shadow-2xl transition-all duration-500"
          style={{ backgroundColor: 'var(--card)', color: 'var(--foreground)' }}
        >
          
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-[#3A6EA5] text-white mb-6 shadow-lg shadow-[#3A6EA5]/30">
              <GraduationCap size={64} />
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic" style={{ color: 'var(--foreground)' }}>
              {isSignUp ? 'Create Profile' : 'Student Portal'}
            </h1>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 mt-2">
              University of Science Archives
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleAuth} className="space-y-4">
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#3A6EA5] opacity-50 group-focus-within:opacity-100 transition-opacity z-10" size={18} />
              <input 
                type="email" 
                placeholder="Student Email" 
                style={{ backgroundColor: 'var(--background)', color: 'var(--foreground)' }}
                className="w-full border border-transparent focus:border-[#3A6EA5]/50 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-bold text-sm placeholder:opacity-30"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#3A6EA5] opacity-50 group-focus-within:opacity-100 transition-opacity z-10" size={18} />
              <input 
                type="password" 
                placeholder="Secure Access Code" 
                style={{ backgroundColor: 'var(--background)', color: 'var(--foreground)' }}
                className="w-full border border-transparent focus:border-[#3A6EA5]/50 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-bold text-sm placeholder:opacity-30"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <AnimatePresence>
              {error && (
                <motion.p 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="text-red-500 text-[10px] font-black uppercase tracking-widest text-center"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <button 
              disabled={loading}
              className="w-full bg-[#3A6EA5] hover:bg-[#2e5a8a] text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-all shadow-xl shadow-[#3A6EA5]/20 active:scale-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : (
                <> {isSignUp ? 'Initialize Profile' : 'Authorize Access'} <ArrowRight size={16} /> </>
              )}
            </button>
          </form>

          {/* Switcher */}
          <div className="mt-8 text-center">
            <button 
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-[10px] font-black uppercase tracking-widest opacity-40 hover:opacity-100 hover:text-[#3A6EA5] transition-all"
              style={{ color: 'var(--foreground)' }}
            >
              {isSignUp ? 'Already have a profile? Sign In' : 'New Scientist? Request Access'}
            </button>
          </div>
        </div>
      </motion.div>
    </main>
  );
}