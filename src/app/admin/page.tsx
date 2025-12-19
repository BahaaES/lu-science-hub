"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { 
  Plus, Trash2, Edit3, Save, X, FileText, 
  LayoutGrid, Loader2, Check, ArrowLeft, ShieldCheck, 
  ShieldAlert, Link2, BarChart3, Users, GraduationCap, Hash
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function AdminPage() {
  const router = useRouter();
  const [view, setView] = useState<'modules' | 'subjects' | 'insights' | 'archives'>('modules');
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  
  const [subjects, setSubjects] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editType, setEditType] = useState<'subject' | 'chapter' | 'exam'>('chapter');

  const [newSub, setNewSub] = useState({ slug: '', title: '', icon: '', parent_slug: '' });
  const [newChap, setNewChap] = useState({ subject_key: '', title: '', file_url: '' });
  const [newExam, setNewExam] = useState({ 
    module_code: '', 
    year: new Date().getFullYear(), 
    session_type: 'First', 
    file_url: '', 
    has_solution: false 
  });

  const fetchData = useCallback(async () => {
    // Fetch all data in parallel for speed
    const [subRes, chapRes, examRes, progRes] = await Promise.all([
      supabase.from('subjects').select('*').order('title'),
      supabase.from('chapters').select('*').order('created_at', { ascending: false }),
      supabase.from('past_exams').select('*').order('year', { ascending: false }),
      supabase.from('user_progress').select('chapter_id')
    ]);

    if (subRes.data) setSubjects(subRes.data);
    if (examRes.data) setExams(examRes.data);
    if (chapRes.data) {
      setChapters(chapRes.data);
      const stats = chapRes.data.map(chap => ({
        id: chap.id,
        title: chap.title,
        subject: chap.subject_key,
        count: progRes.data?.filter(p => p.chapter_id === chap.id).length || 0
      }));
      setInsights(stats);
    }
  }, []);

  useEffect(() => {
    async function checkUser() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.role === 'admin') {
        setIsAdmin(true);
        await fetchData();
      } else {
        setIsAdmin(false);
      }
      setLoading(false);
    }
    checkUser();
  }, [fetchData]);

  // CRUD HANDLERS
  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('subjects').insert([{
      ...newSub,
      parent_slug: newSub.parent_slug === "" ? null : newSub.parent_slug
    }]);
    if (error) alert(error.message);
    else { setNewSub({ slug: '', title: '', icon: '', parent_slug: '' }); fetchData(); }
  };

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('chapters').insert([newChap]);
    if (error) alert(error.message);
    else { setNewChap({ ...newChap, title: '', file_url: '' }); fetchData(); }
  };

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    // Logic: If user didn't select a subject but typed a code, we use module_code
    const { error } = await supabase.from('past_exams').insert([newExam]);
    if (error) alert(error.message);
    else { 
      setNewExam({ ...newExam, module_code: '', file_url: '', has_solution: false }); 
      fetchData(); 
    }
  };

  const handleDelete = async (table: string, id: string) => {
    if (confirm("Permanently delete this item?")) {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) alert(error.message);
      else fetchData();
    }
  };

  const handleSaveEdit = async () => {
    const tableMap: any = { subject: 'subjects', chapter: 'chapters', exam: 'past_exams' };
    const { id, created_at, subjects: _, ...updateData } = editingItem; // Strip relational data
    
    const { error } = await supabase.from(tableMap[editType]).update(updateData).eq('id', id);
    if (error) alert(error.message);
    else { setEditingItem(null); fetchData(); }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505]">
      <Loader2 className="animate-spin text-[#3A6EA5]" size={40} />
    </div>
  );

  if (!isAdmin) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#050505] text-white p-6 text-center">
      <ShieldAlert size={60} className="text-red-500 mb-4" />
      <h1 className="text-4xl font-black uppercase italic tracking-tighter">Access Denied</h1>
      <p className="opacity-50 mt-2">Admin privileges are required to view this sector.</p>
      <button onClick={() => router.push('/')} className="mt-8 flex items-center gap-2 px-8 py-4 bg-white/5 border border-white/10 hover:bg-white/10 rounded-2xl font-black transition-all">
        <ArrowLeft size={18} /> BACK TO HUB
      </button>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 min-h-screen pb-32">
      {/* NAVIGATION HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-12">
        <div className="flex flex-col gap-1">
          <button onClick={() => router.push('/')} className="flex items-center gap-2 opacity-40 hover:opacity-100 font-bold transition-all text-white text-xs mb-2 uppercase tracking-widest">
            <ArrowLeft size={14} /> Exit Admin
          </button>
          <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-500 px-4 py-1.5 rounded-full border border-emerald-500/20 text-[10px] font-black uppercase tracking-[0.2em]">
            <ShieldCheck size={14} /> System Administrator
          </div>
        </div>

        <div className="flex bg-white/5 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md overflow-x-auto max-w-full">
          {['modules', 'archives', 'subjects', 'insights'].map((t) => (
            <button 
              key={t}
              onClick={() => setView(t as any)} 
              className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all whitespace-nowrap ${view === t ? 'bg-[#3A6EA5] text-white shadow-lg' : 'opacity-40 text-white hover:opacity-70'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* ADD FORMS PANEL */}
        {view !== 'insights' && (
          <div className="lg:col-span-1">
            <div className="glass-card p-8 rounded-[2.5rem] sticky top-24 border border-white/10 bg-white/[0.02] shadow-2xl">
              {view === 'subjects' ? (
                <form onSubmit={handleAddSubject} className="space-y-4">
                  <h2 className="text-xl font-black text-white flex items-center gap-2 mb-2"><LayoutGrid size={20} className="text-[#3A6EA5]"/> New Module</h2>
                  <input required placeholder="slug (e.g. m1101)" value={newSub.slug} onChange={e => setNewSub({...newSub, slug: e.target.value.toLowerCase().replace(/\s/g, '-')})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-sm focus:border-[#3A6EA5]" />
                  <input required placeholder="Display Title" value={newSub.title} onChange={e => setNewSub({...newSub, title: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-sm focus:border-[#3A6EA5]" />
                  <input required placeholder="Icon (Emoji)" value={newSub.icon} onChange={e => setNewSub({...newSub, icon: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-2xl text-center text-white" />
                  <select value={newSub.parent_slug} onChange={e => setNewSub({...newSub, parent_slug: e.target.value})} className="w-full p-4 rounded-2xl bg-[#0a0a0a] border border-white/10 text-white text-sm outline-none">
                    <option value="">Main Category (Year/Department)</option>
                    {subjects.filter(s => !s.parent_slug).map(s => <option key={s.id} value={s.slug}>{s.title}</option>)}
                  </select>
                  <button className="w-full bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-2xl font-black transition-all flex items-center justify-center gap-2">
                    <Plus size={18} /> Create Module
                  </button>
                </form>
              ) : view === 'archives' ? (
                <form onSubmit={handleAddExam} className="space-y-4">
                  <h2 className="text-xl font-black text-white flex items-center gap-2 mb-2"><GraduationCap size={20} className="text-purple-500"/> New Exam</h2>
                  <div className="relative">
                    <Hash size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                    <input required placeholder="Module Code (B1100)" value={newExam.module_code} onChange={e => setNewExam({...newExam, module_code: e.target.value.toUpperCase()})} className="w-full p-4 pl-12 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-sm font-black focus:border-purple-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" placeholder="Year" value={newExam.year} onChange={e => setNewExam({...newExam, year: parseInt(e.target.value)})} className="p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-sm" />
                    <select value={newExam.session_type} onChange={e => setNewExam({...newExam, session_type: e.target.value})} className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/10 text-white text-sm outline-none">
                      <option value="First">First</option>
                      <option value="Second">Second</option>
                      <option value="Partial">Partial</option>
                      <option value="Concours">Concours</option>
                    </select>
                  </div>
                  <input required placeholder="Google Drive Link" value={newExam.file_url} onChange={e => setNewExam({...newExam, file_url: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-xs" />
                  <label className="flex items-center gap-3 p-4 bg-white/5 rounded-2xl cursor-pointer border border-white/5 hover:bg-white/10 transition-all">
                    <input type="checkbox" checked={newExam.has_solution} onChange={e => setNewExam({...newExam, has_solution: e.target.checked})} className="w-5 h-5 accent-purple-500" />
                    <span className="text-[10px] font-black uppercase opacity-60">Verified Solution Attached</span>
                  </label>
                  <button className="w-full bg-purple-600 hover:bg-purple-500 text-white p-4 rounded-2xl font-black transition-all flex items-center justify-center gap-2">
                    <Plus size={18} /> Upload Exam
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAddChapter} className="space-y-4">
                  <h2 className="text-xl font-black text-white flex items-center gap-2 mb-2"><Link2 size={20} className="text-[#3A6EA5]"/> Link Resource</h2>
                  <select required value={newChap.subject_key} onChange={e => setNewChap({...newChap, subject_key: e.target.value})} className="w-full p-4 rounded-2xl bg-[#0a0a0a] border border-white/10 text-white text-sm outline-none focus:border-[#3A6EA5]">
                    <option value="">Select Target Module</option>
                    {subjects.filter(s => s.parent_slug).map(s => <option key={s.id} value={s.slug}>{s.title} ({s.slug})</option>)}
                  </select>
                  <input required placeholder="Resource Title (e.g. Chapter 1)" value={newChap.title} onChange={e => setNewChap({...newChap, title: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-sm focus:border-[#3A6EA5]" />
                  <input required placeholder="Google Drive Link" value={newChap.file_url} onChange={e => setNewChap({...newChap, file_url: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-xs font-mono" />
                  <button className="w-full bg-[#3A6EA5] hover:bg-[#4a82bd] text-white p-4 rounded-2xl font-black transition-all">Link Document</button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* DATA LISTS DISPLAY */}
        <div className={view === 'insights' ? "lg:col-span-3" : "lg:col-span-2"}>
          <AnimatePresence mode="wait">
            {view === 'insights' ? (
              <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {insights.map(item => (
                  <div key={item.id} className="glass-card p-6 rounded-3xl border border-white/5 flex items-center justify-between bg-white/[0.02]">
                    <div>
                      <p className="text-[9px] font-black text-[#3A6EA5] uppercase tracking-[0.2em] mb-1">{item.subject}</p>
                      <p className="font-bold text-white text-sm truncate max-w-[150px]">{item.title}</p>
                    </div>
                    <div className="flex items-center gap-2 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
                      <Users size={14} className="text-emerald-500" />
                      <span className="font-black text-emerald-500 text-sm">{item.count}</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            ) : view === 'archives' ? (
              <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-3">
                {exams.map(e => (
                  <div key={e.id} className="glass-card p-4 rounded-3xl flex items-center justify-between border border-white/5 bg-white/[0.01] hover:border-white/10 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="bg-purple-500/10 w-12 h-12 rounded-2xl flex items-center justify-center text-purple-500 font-black text-xs">{e.year.toString().slice(-2)}</div>
                      <div>
                        <p className="font-black text-sm text-white uppercase">{e.module_code} — {e.session_type}</p>
                        <p className="text-[10px] font-black opacity-30 text-white uppercase mt-0.5">{e.year} {e.has_solution ? '• Solved' : '• Unsolved'}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => {setEditingItem(e); setEditType('exam')}} className="p-3 text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all"><Edit3 size={18}/></button>
                      <button onClick={() => handleDelete('past_exams', e.id)} className="p-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-all"><Trash2 size={18}/></button>
                    </div>
                  </div>
                ))}
              </motion.div>
            ) : view === 'subjects' ? (
              <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-3">
                {subjects.map(s => (
                  <div key={s.id} className="glass-card p-4 rounded-3xl flex items-center justify-between border border-white/5 bg-white/[0.01]">
                    <div className="flex items-center gap-4">
                      <span className="text-3xl">{s.icon}</span>
                      <div>
                        <p className="font-black text-lg text-white uppercase tracking-tighter leading-none">{s.title}</p>
                        <p className="text-[9px] font-black uppercase opacity-20 text-white tracking-[0.2em] mt-1">{s.parent_slug ? `Branch: ${s.parent_slug}` : 'Master Node'}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => {setEditingItem(s); setEditType('subject')}} className="p-3 text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all"><Edit3 size={18}/></button>
                      <button onClick={() => handleDelete('subjects', s.id)} className="p-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-all"><Trash2 size={18}/></button>
                    </div>
                  </div>
                ))}
              </motion.div>
            ) : (
              <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-12">
                {subjects.filter(s => s.parent_slug).map(s => {
                  const subChapters = chapters.filter(c => c.subject_key === s.slug);
                  return (
                    <div key={s.id}>
                      <div className="flex items-center gap-3 mb-4 ml-4">
                        <span className="text-xl">{s.icon}</span>
                        <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-[#3A6EA5]">{s.title}</h3>
                        <div className="h-[1px] flex-grow bg-white/5"></div>
                      </div>
                      <div className="space-y-2">
                        {subChapters.map(c => (
                          <div key={c.id} className="glass-card p-4 rounded-2xl flex items-center justify-between border border-white/5 bg-white/[0.01]">
                            <div className="flex items-center gap-4">
                              <Link2 size={18} className="text-[#3A6EA5]/50"/>
                              <p className="font-bold text-xs text-white opacity-80">{c.title}</p>
                            </div>
                            <div className="flex gap-1">
                              <button onClick={() => {setEditingItem(c); setEditType('chapter')}} className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all"><Edit3 size={16}/></button>
                              <button onClick={() => handleDelete('chapters', c.id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-all"><Trash2 size={16}/></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* REUSABLE EDIT MODAL */}
      <AnimatePresence>
        {editingItem && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={() => setEditingItem(null)} className="absolute inset-0 bg-black/95 backdrop-blur-xl" />
            <motion.div initial={{scale:0.95, opacity:0, y: 20}} animate={{scale:1, opacity:1, y: 0}} exit={{scale:0.95, opacity:0, y: 20}} className="relative glass-card p-10 rounded-[3rem] w-full max-w-lg border border-white/20 shadow-2xl bg-[#0a0a0a]">
              <h2 className="text-3xl font-black mb-8 text-white uppercase italic tracking-tighter">Modify {editType}</h2>
              <div className="space-y-5">
                {editType === 'exam' ? (
                  <>
                    <div>
                      <label className="text-[10px] font-black uppercase opacity-30 ml-2 mb-1 block">Module Identification</label>
                      <input value={editingItem.module_code} onChange={e => setEditingItem({...editingItem, module_code: e.target.value.toUpperCase()})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white font-black focus:border-purple-500 transition-all" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase opacity-30 ml-2 mb-1 block">Source Link</label>
                      <input value={editingItem.file_url} onChange={e => setEditingItem({...editingItem, file_url: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-xs font-mono" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input type="number" value={editingItem.year} onChange={e => setEditingItem({...editingItem, year: parseInt(e.target.value)})} className="p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-sm" />
                      <select value={editingItem.session_type} onChange={e => setEditingItem({...editingItem, session_type: e.target.value})} className="p-4 rounded-2xl bg-black border border-white/10 text-white text-sm outline-none">
                        <option value="First">First</option>
                        <option value="Second">Second</option>
                        <option value="Partial">Partial</option>
                        <option value="Concours">Concours</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="text-[10px] font-black uppercase opacity-30 ml-2 mb-1 block">Display Name</label>
                      <input value={editingItem.title} onChange={e => setEditingItem({...editingItem, title: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white font-bold" />
                    </div>
                    {editType === 'subject' ? (
                       <div>
                        <label className="text-[10px] font-black uppercase opacity-30 ml-2 mb-1 block">Emoji Icon</label>
                        <input value={editingItem.icon} onChange={e => setEditingItem({...editingItem, icon: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white text-center text-3xl" />
                      </div>
                    ) : (
                      <div>
                        <label className="text-[10px] font-black uppercase opacity-30 ml-2 mb-1 block">Document URL</label>
                        <input value={editingItem.file_url} onChange={e => setEditingItem({...editingItem, file_url: e.target.value})} className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white font-mono text-xs" />
                      </div>
                    )}
                  </>
                )}
                <div className="flex gap-3 pt-6">
                  <button onClick={handleSaveEdit} className="flex-grow bg-[#3A6EA5] text-white p-5 rounded-2xl font-black flex items-center justify-center gap-2 hover:scale-[1.02] transition-all">
                    <Check size={20}/> Push Updates
                  </button>
                  <button onClick={() => setEditingItem(null)} className="bg-white/5 p-5 rounded-2xl text-white font-bold hover:bg-white/10 transition-all">
                    <X size={20}/>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}