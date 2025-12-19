"use client";
import { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Timer, X, Coffee, Trophy, Target, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase"; // MAKE SURE THIS IMPORT IS HERE

export default function StudyTimer() {
  const [isOpen, setIsOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [time, setTime] = useState(0); 
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [isSaving, setIsSaving] = useState(false); // New state for loading feedback
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs > 0 ? hrs + ":" : ""}${mins < 10 ? "0" + mins : mins}:${secs < 10 ? "0" + secs : secs}`;
  };

  // UPDATED HANDLE STOP LOGIC
  const handleStop = async () => {
    setIsActive(false);
    setIsFocusMode(false);

    // Only save if session is longer than 10 seconds to avoid spam
    if (time > 10) {
      setIsSaving(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          const { error } = await supabase
            .from('study_sessions')
            .insert([
              { 
                user_id: user.id, 
                duration_seconds: time 
              }
            ]);

          if (error) throw error;
          console.log("Session saved successfully!");
        }
      } catch (error) {
        console.error("Error saving session:", error);
      } finally {
        setIsSaving(false);
        setShowSummary(true);
      }
    } else if (time > 0) {
      // Show summary but don't save to DB if under 10 seconds
      setShowSummary(true);
    }
  };

  const reset = () => {
    setTime(0);
    setShowSummary(false);
  };

  return (
    <>
      {/* FOCUS MODE OVERLAY */}
      <AnimatePresence>
        {isFocusMode && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md pointer-events-none flex items-center justify-center"
          >
            <div className="text-center">
              <p className="text-[#3A6EA5] font-black tracking-[0.5em] uppercase mb-4">Deep Work Mode</p>
              <h2 className="text-8xl font-black text-white tabular-nums">{formatTime(time)}</h2>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING TRIGGER */}
      <motion.button
        drag
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 left-8 z-[70] w-14 h-14 bg-[#3A6EA5] text-white rounded-2xl shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-transform"
      >
        <Timer size={28} />
        {isActive && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full animate-pulse border-2 border-white" />
        )}
      </motion.button>

      {/* TIMER MODAL */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-24 left-8 z-[70] w-80 glass-card rounded-[2.5rem] border border-white/10 p-6 shadow-2xl overflow-hidden"
            style={{ backgroundColor: 'var(--card)' }}
          >
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-[#3A6EA5]/10 rounded-lg text-[#3A6EA5]">
                  <Coffee size={18} />
                </div>
                <span className="font-black text-xs uppercase tracking-widest">Study Session</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="opacity-30 hover:opacity-100 transition-opacity">
                <X size={20} />
              </button>
            </div>

            {showSummary ? (
              <div className="text-center py-4">
                <Trophy size={40} className="mx-auto text-amber-500 mb-2" />
                <h3 className="font-black text-lg">Session Complete!</h3>
                <p className="text-sm opacity-50 mb-6">
                  {time < 10 ? "Session too short to save." : `You focused for ${Math.floor(time/60)} minutes.`}
                </p>
                <button onClick={reset} className="w-full py-3 bg-[#3A6EA5] text-white rounded-2xl font-black text-xs uppercase tracking-widest">
                  Start New
                </button>
              </div>
            ) : (
              <>
                <div className="text-center mb-8">
                  <h2 className="text-5xl font-black tracking-tighter tabular-nums brand-gradient">
                    {formatTime(time)}
                  </h2>
                </div>

                <div className="flex gap-3">
                  {!isActive ? (
                    <button 
                      onClick={() => setIsActive(true)}
                      className="flex-grow flex items-center justify-center gap-2 bg-[#3A6EA5] text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#2d5682] transition-all"
                    >
                      <Play size={16} fill="white" /> Start
                    </button>
                  ) : (
                    <button 
                      onClick={handleStop}
                      disabled={isSaving}
                      className="flex-grow flex items-center justify-center gap-2 bg-red-500/10 text-red-500 py-4 rounded-2xl font-black text-xs uppercase tracking-widest border border-red-500/20 disabled:opacity-50"
                    >
                      {isSaving ? <Loader2 className="animate-spin" size={16} /> : <><Pause size={16} fill="currentColor" /> Stop</>}
                    </button>
                  )}
                  
                  <button 
                    onClick={() => setIsFocusMode(!isFocusMode)}
                    className={`px-4 rounded-2xl border transition-all ${isFocusMode ? 'bg-amber-500 text-white border-amber-500' : 'border-white/10 opacity-50 hover:opacity-100'}`}
                  >
                    <Target size={20} />
                  </button>

                  <button onClick={reset} className="p-4 bg-white/5 rounded-2xl opacity-30 hover:opacity-100 transition-opacity">
                    <RotateCcw size={18} />
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}