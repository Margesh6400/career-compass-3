import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { 
  MessageSquare, 
  BookOpen, 
  BarChart2, 
  Menu, 
  X, 
  Sparkles,
  Zap,
  LayoutDashboard,
  Check
} from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import Skeleton from '../components/Skeleton';
import { useToastStore } from '../store/toastStore';
import { usePlanEnrichment } from '../hooks/usePlanEnrichment';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

// --- Sub-components ---
import { TodayFocus } from '../components/Dashboard/TodayFocus';
import { ProgressSection } from '../components/Dashboard/ProgressSection';
import { WeekNavigator } from '../components/Dashboard/WeekNavigator';
import { DayCard, MilestoneMarker } from '../components/Dashboard/DayCard';
import { DashboardSidebar } from '../components/Dashboard/DashboardSidebar';
import { GlassCard } from '../components/ui/GlassCard';

// --- Types ---
interface Plan {
  id: string;
  course_name: string;
  role: string;
  total_weeks: number;
  total_days: number;
  hours_per_day: number;
  ai_schedule?: any;
}

interface ScheduleDay {
  id: string;
  day_of_plan: number;
  week_number: number;
  day_number: number;
  topic: string;
  subtopics: string[];
  duration_mins: number;
  is_completed: boolean;
  is_test_day: boolean;
  youtube_search_query?: string;
  is_enriched?: boolean;
}

// --- Empty State ---
const EmptyState = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
       <div className="w-32 h-32 bg-brand-500/10 rounded-full flex items-center justify-center mb-6">
          <LayoutDashboard size={48} className="text-brand-500" />
       </div>
       <h2 className="text-3xl font-extrabold text-dark dark:text-white mb-4">You haven't created a path yet</h2>
       <p className="text-gray-500 max-w-md mx-auto mb-8 text-lg">Use our AI to generate a highly personalized, day-by-day learning schedule tailored exactly to your goals.</p>
       <button onClick={() => window.location.href = '/wizard'} className="px-8 py-4 bg-brand-500 text-white rounded-full font-bold text-lg shadow-xl shadow-brand-500/25 hover:bg-brand-600 transition-all active:scale-95">
          Create Your Path
       </button>
    </div>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [schedule, setSchedule] = useState<ScheduleDay[]>([]);
  const [activeWeek, setActiveWeek] = useState(1);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [enrichmentStatus, setEnrichmentStatus] = useState<string>('none');

  useEffect(() => {
    async function loadPlan() {
      setLoading(true);
      const planId = searchParams.get('plan');
      
      try {
        let query = supabase.from('learning_plans').select('*, daily_schedules(*)');
        if (planId) {
          query = query.eq('id', planId).limit(1);
        } else {
          query = query.eq('is_active', true).order('created_at', { ascending: false }).limit(1);
        }
        
        const { data: planData, error: planError } = await query.maybeSingle();
        if (planError) throw planError;
        
        if (planData) {
          setPlan(planData);
          setEnrichmentStatus(planData.enrichment_status || 'none');
          setSchedule(planData.daily_schedules || []);
          
          // Set active week to current day's week
          const currentDay = planData.daily_schedules?.find((d: any) => !d.is_completed);
          if (currentDay) setActiveWeek(currentDay.week_number);

          // If skeleton or fallback, trigger background enrichment for Week 1
          if (planData.enrichment_status === 'skeleton' || planData.enrichment_status === 'fallback') {
            enrichWeek(planData.id, 1, planData);
          }
        }
      } catch (e: any) {
        console.error("Dashboard Error", e);
        useToastStore.getState().addToast(e.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    loadPlan();
  }, [searchParams]);

  // Background enrichment function
  async function enrichWeek(planId: string, weekNum: number, currentPlan: any) {
    const weekData = currentPlan.ai_schedule?.weeks?.find((w: any) => w.week === weekNum);
    if (!weekData) return;

    try {
      const { data } = await supabase.functions.invoke('enrich-week', {
        body: {
          planId,
          weekNumber: weekNum,
          courseName: currentPlan.course_name,
          weekTitle: weekData.title,
          weekTheme: weekData.theme || '',
          days: weekData.days,
          userLevel: currentPlan.difficulty_level || 'beginner',
          hoursPerDay: currentPlan.hours_per_day,
        },
      });

      if (data?.success) {
        // Refresh schedules for this week
        const { data: updated } = await supabase
          .from('daily_schedules')
          .select('*')
          .eq('plan_id', planId)
          .eq('week_number', weekNum);

        if (updated) {
          setSchedule(prev =>
            prev.map(s => {
              const match = updated.find((u: any) => u.id === s.id);
              return match || s;
            })
          );
        }

        // If this was the last week, update the plan status
        if (weekNum === currentPlan.total_weeks) {
          setEnrichmentStatus('complete');
          await supabase.from('learning_plans').update({ enrichment_status: 'complete' }).eq('id', planId);
        } else {
          // Pre-enrich next week
          enrichWeek(planId, weekNum + 1, currentPlan);
        }
      }
    } catch (err) {
      console.error('Enrichment failed for week', weekNum, err);
    }
  }

  const skeletonMemo = useMemo(() => {
    return plan ? { courseName: plan.course_name, totalWeeks: plan.total_weeks, weeks: plan.ai_schedule?.weeks || [] } : null;
  }, [plan?.id, plan?.course_name, plan?.total_weeks, plan?.ai_schedule]);

  const noopEnrich = useCallback(async () => { /* No-op, managed by manual enrichWeek */ }, []);

  // Keep the hook for potential future use or localized state, but prioritization goes to the manual enricher for now
  const { onWeekViewed } = usePlanEnrichment(
    plan?.id, 
    skeletonMemo,
    noopEnrich
  );

  useEffect(() => {
    if (activeWeek) {
        onWeekViewed(activeWeek);
    }
  }, [activeWeek, onWeekViewed]);

  if (loading) return <div className="p-10"><Skeleton height="400px" className="rounded-3xl" /></div>;
  if (!plan || schedule.length === 0) return <EmptyState />;

  const completedCount = schedule.filter(d => d.is_completed).length;
  const progressPercent = Math.round((completedCount / schedule.length) * 100);
  const currentDay = schedule.find(d => !d.is_completed) || schedule[schedule.length - 1];
  const completedWeeks = Array.from({ length: plan.total_weeks }).map((_, i) => i + 1).filter(w => 
    schedule.filter(d => d.week_number === w).every(d => d.is_completed)
  );

  const handleComplete = async () => {
    if (!currentDay) return;
    const now = new Date().toISOString();
    setSchedule(prev => prev.map(d => d.id === currentDay.id ? { ...d, is_completed: true } : d));
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2000);
    await supabase.from('daily_schedules').update({ is_completed: true, completed_at: now }).eq('id', currentDay.id);
  };

  const handleWatch = (topic: string, query?: string) => {
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query || topic + ' tutorial')}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 pb-20 md:pb-0">
      <Helmet>
        <title>{plan.course_name} | Dashboard</title>
      </Helmet>

      {/* --- DASHBOARD LAYOUT GRID --- */}
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row min-h-screen relative">
        
        {/* --- DESKTOP SIDEBAR --- */}
        <DashboardSidebar plan={plan} onAction={(id) => navigate(`/${id}`)} />

        {/* --- MAIN CONTENT AREA --- */}
        <main className="flex-1 px-4 md:px-8 pt-6 md:pt-10 overflow-hidden">
          
          {/* Mobile Header */}
          <header className="lg:hidden sticky top-0 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md py-4 mb-6 flex justify-between items-center border-b border-gray-100 dark:border-gray-800">
             <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white">
                   <Zap size={16} />
                </div>
                <h1 className="font-bold text-dark dark:text-white truncate max-w-[200px]">{plan.course_name}</h1>
             </div>
             <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full">
                {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
             </button>
          </header>

          <AnimatePresence>
            {enrichmentStatus === 'skeleton' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800 rounded-2xl px-5 py-4 mb-8 flex items-center gap-4 shadow-sm"
              >
                <div className="relative flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-brand-500 animate-spin flex-shrink-0" />
                  <div className="absolute inset-0 bg-brand-500/20 blur-lg rounded-full animate-pulse" />
                </div>
                <p className="text-sm font-medium text-brand-700 dark:text-brand-300">
                  Adding detailed resources and exercises to your schedule... You can start learning the basics now!
                </p>
              </motion.div>
            )}

            {enrichmentStatus === 'fallback' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl px-5 py-4 mb-8 flex items-center gap-4 shadow-sm"
              >
                <div className="relative flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
                </div>
                <div>
                  <p className="text-sm font-bold text-amber-700 dark:text-amber-300">
                    Basic plan generated
                  </p>
                  <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mt-0.5">
                    AI is adding detailed topics and subtopics in the background. Your learning path is ready to start!
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-10"
          >
            {/* Today's Hero - 40vh on mobile */}
            <section className="h-auto md:min-h-[300px] md:h-auto">
               <TodayFocus 
                 day={currentDay} 
                 onStart={(t) => navigate(`/chat?topic=${t}`)}
                 onComplete={handleComplete}
                 onWatch={handleWatch}
                 showConfetti={showConfetti}
                 isEnriched={currentDay.is_enriched}
               />
            </section>

            {/* Progress Section */}
            <section>
               <ProgressSection 
                 progress={progressPercent}
                 totalTopics={schedule.length}
                 completedTopics={completedCount}
                 streak={completedCount > 0 ? 12 : 0} // Placeholder streak logic
                 weeklyActivity={[true, true, true, false, false, false, false]} // Placeholder
               />
            </section>

            {/* Week Navigator & Days List */}
            <section className="space-y-6">
               <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-dark dark:text-white flex items-center gap-2">
                     <BookOpen size={20} className="text-brand-500" />
                     Learning Timeline
                  </h3>
               </div>
               
               <WeekNavigator 
                 totalWeeks={plan.total_weeks}
                 activeWeek={activeWeek}
                 onWeekChange={setActiveWeek}
                 completedWeeks={completedWeeks}
               />

               {/* Day Cards with AnimatePresence for Week Switching */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeWeek}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      className="col-span-full space-y-3"
                    >
                       {schedule.filter(d => d.week_number === activeWeek).map((day, idx, arr) => (
                         <div key={day.id}>
                            <DayCard 
                              day={day}
                              isCurrent={day.day_of_plan === currentDay.day_of_plan}
                              isLocked={day.day_of_plan > currentDay.day_of_plan + 7}
                              isMilestone={day.day_number === 7}
                              onComplete={handleComplete}
                              onChat={(d) => navigate(`/chat?topic=${d.topic}`)}
                            />
                           {/* Milestone Marker at end of week if applicable */}
                           {idx === arr.length - 1 && day.week_number % 4 === 0 && (
                             <MilestoneMarker 
                               title="Advanced Proficiency" 
                               description="You've mastered the core concepts of this segment!" 
                             />
                           )}
                         </div>
                       ))}
                    </motion.div>
                  </AnimatePresence>
               </div>
            </section>
          </motion.div>
        </main>

        {/* --- RIGHT PANEL (Desktop Only) --- */}
        <aside className="hidden xl:flex flex-col gap-8 w-[320px] pt-10 px-8 border-l border-gray-100 dark:border-gray-800">
           <GlassCard variant="elevated" hoverEffect="none" className="p-6">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Upcoming Milestones</h4>
              <div className="space-y-6">
                 {[4, 8, 12].map(w => (
                   <div key={w} className={`flex items-start gap-4 ${activeWeek >= w ? 'opacity-50' : ''}`}>
                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${activeWeek >= w ? 'border-emerald-500 text-emerald-500' : 'border-gray-200 dark:border-gray-800 text-gray-400'}`}>
                         {activeWeek >= w ? <Check size={16} /> : <Sparkles size={16} />}
                      </div>
                      <div>
                         <p className="text-xs font-bold text-dark dark:text-white">Week {w} Assessment</p>
                         <p className="text-[10px] text-gray-500">Master fundamental patterns</p>
                      </div>
                   </div>
                 ))}
              </div>
           </GlassCard>

           <div className="flex-1 flex flex-col justify-end pb-10">
              <div className="p-6 bg-brand-500/5 rounded-[2rem] border border-brand-500/10">
                 <p className="text-[10px] font-black text-brand-500 uppercase tracking-widest mb-2">Tutor Insight</p>
                 <p className="text-sm font-medium text-gray-600 dark:text-blue-200 leading-relaxed italic">
                    "Focus on the 'Async Logic' module today. Your last quiz suggested you're ready for more complex patterns."
                 </p>
              </div>
           </div>
        </aside>
      </div>

      {/* --- MOBILE FIXED BOTTOM BAR --- */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-t border-gray-200 dark:border-gray-800 pb-safe">
         <div className="flex items-center justify-around h-[64px] px-6">
            <button onClick={() => navigate('/chat')} className="flex flex-col items-center gap-1 text-gray-400 hover:text-brand-500 transition-colors">
               <MessageSquare size={20} />
               <span className="text-[10px] font-bold">Chat</span>
            </button>
            <button onClick={() => navigate('/wizard?test=quiz')} className="flex flex-col items-center gap-1 text-brand-500">
               <div className="w-12 h-12 bg-brand-500 rounded-full flex items-center justify-center text-white -mt-8 shadow-lg shadow-brand-500/30">
                  <Zap size={24} />
               </div>
               <span className="text-[10px] font-bold">Quiz</span>
            </button>
            <button onClick={() => navigate('/analytics')} className="flex flex-col items-center gap-1 text-gray-400 hover:text-brand-500 transition-colors">
               <BarChart2 size={20} />
               <span className="text-[10px] font-bold">Stats</span>
            </button>
         </div>
      </div>
    </div>
  );
}
