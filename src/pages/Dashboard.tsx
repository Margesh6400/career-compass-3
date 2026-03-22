import { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, animate, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { Check, CheckCircle2, PlayCircle, BookOpen, BrainCircuit, Activity, CalendarDays, Award, Clock, Star, Settings, MessageSquare, AlertTriangle, X, LayoutDashboard } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import Skeleton, { SkeletonGrid } from '../components/Skeleton';
import { useToastStore } from '../store/toastStore';

// --- Types ---
interface Plan {
  id?: string;
  course_name: string;
  plan_type: string;
  target_role: string;
  total_weeks?: number;
  total_days?: number;
  hours_per_day?: number;
  days_per_week?: number;
  test_frequency?: string;
}

interface ScheduleDay {
  id?: string;
  day_of_plan: number;
  week_number: number;
  day_number: number;
  topic: string;
  subtopics: string[];
  duration_mins: number;
  is_completed: boolean;
  is_test_day: boolean;
  youtube_search_query?: string;
}

// --- Components ---
const AnimatedCounter = ({ value, prefix = "", suffix = "" }: { value: number, prefix?: string, suffix?: string }) => {
  const number = useMotionValue(0);
  const rounded = useTransform(number, (latest) => Math.round(latest));
  
  useEffect(() => {
    const controls = animate(number, value, { duration: 1.5, type: 'spring', bounce: 0 });
    return controls.stop;
  }, [value, number]);

  return (
    <span className="flex items-center">
      {prefix}<motion.span>{rounded}</motion.span>{suffix}
    </span>
  );
};

const ProgressRing = ({ progress }: { progress: number }) => {
  const radius = 45;
  const strokeWidth = 8;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center">
      <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
        <circle stroke="currentColor" fill="transparent" strokeWidth={strokeWidth} r={normalizedRadius} cx={radius} cy={radius} className="text-gray-100 dark:text-gray-800" />
        <motion.circle
          stroke="url(#gradient)"
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference + ' ' + circumference}
          style={{ strokeDashoffset }}
          strokeLinecap="round"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          className="drop-shadow-lg"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
        />
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6C5CE7" />
            <stop offset="100%" stopColor="#00B894" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span className="text-xl font-black text-dark dark:text-white">
          <AnimatedCounter value={progress} />%
        </span>
      </div>
    </div>
  );
};

// --- Empty State ---
const EmptyState = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
       <div className="w-32 h-32 bg-primary/10 rounded-full flex items-center justify-center mb-6">
          <LayoutDashboard size={48} className="text-primary" />
       </div>
       <h2 className="text-3xl font-extrabold text-dark dark:text-white mb-4">You haven't created a path yet</h2>
       <p className="text-gray-500 max-w-md mx-auto mb-8 text-lg">Use our AI to generate a highly personalized, day-by-day learning schedule tailored exactly to your goals.</p>
       <a href="/wizard" className="px-8 py-4 bg-primary text-white rounded-full font-bold text-lg shadow-xl shadow-primary/25 hover:bg-primary/90 transition-all active:scale-95">
          Create Your Path
       </a>
    </div>
);

// --- Edit Plan Modal ---
const EditPlanModal = ({ plan, onClose, onRegenerate }: { plan: Plan, onClose: () => void, onRegenerate: (hrs: number, days: number, freq: string) => void }) => {
    const [hrs, setHrs] = useState(plan.hours_per_day || 2);
    const [days, setDays] = useState(plan.days_per_week || 5);
    const [freq, setFreq] = useState(plan.test_frequency || 'weekly');

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
           <motion.div 
             initial={{ opacity: 0, scale: 0.95 }}
             animate={{ opacity: 1, scale: 1 }}
             exit={{ opacity: 0, scale: 0.95 }}
             className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
           >
              <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800">
                 <h3 className="text-xl font-bold text-dark dark:text-white">Edit Learning Plan</h3>
                 <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full text-gray-500 hover:text-dark dark:hover:text-white"><X size={18} /></button>
              </div>
              <div className="p-6 space-y-6">
                 <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 mt-4 flex justify-between">
                       Hours per Day <span className="text-primary bg-primary/10 px-2 py-0.5 rounded">{hrs} hrs</span>
                    </label>
                    <input type="range" min="1" max="8" value={hrs} onChange={e => setHrs(Number(e.target.value))} className="w-full accent-primary" />
                 </div>
                 <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 mt-4 flex justify-between">
                       Days per Week <span className="text-primary bg-primary/10 px-2 py-0.5 rounded">{days} days</span>
                    </label>
                    <input type="range" min="1" max="7" value={days} onChange={e => setDays(Number(e.target.value))} className="w-full accent-primary" />
                 </div>
                 <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 mt-4">Test Frequency</label>
                    <select value={freq} onChange={e => setFreq(e.target.value)} className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white">
                       <option value="after_topic">After Every Topic</option>
                       <option value="weekly">Weekly</option>
                       <option value="final_only">Final Exam Only</option>
                       <option value="none">None</option>
                    </select>
                 </div>
                 
                 <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-xl p-4 flex items-start gap-3 mt-8">
                    <AlertTriangle className="text-orange-500 shrink-0 mt-0.5" size={20} />
                    <p className="text-sm text-orange-700 dark:text-orange-400 font-medium leading-relaxed">
                        Warning: Regenerating your schedule will wipe your future day timeline. Completed days remain saved.
                    </p>
                 </div>
              </div>
              <div className="p-6 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3">
                 <button onClick={onClose} className="px-5 py-2.5 rounded-xl font-bold text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">Cancel</button>
                 <button onClick={() => { onRegenerate(hrs, days, freq); onClose(); }} className="px-5 py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 shadow-md shadow-primary/20 transition-all">Regenerate Schedule</button>
              </div>
           </motion.div>
        </div>
    );
};

// --- Main Page ---
export default function Dashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [schedule, setSchedule] = useState<ScheduleDay[]>([]);
  const [activeWeek, setActiveWeek] = useState(1);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data: planData, error: planError } = await supabase.from('learning_plans').select('*').eq('is_active', true).maybeSingle();
        if (planError) throw planError;
        
        if (planData) {
          setPlan(planData);
          const { data: schedData, error: schedError } = await supabase.from('daily_schedules').select('*').eq('plan_id', planData.id).order('day_of_plan', { ascending: true });
          if (schedError) throw schedError;
          
          if (schedData && schedData.length > 0) {
            setSchedule(schedData);
          }
        }
      } catch (e: any) {
        console.error("Dashboard Fetch Error", e);
        useToastStore.getState().addToast(e.message || "Failed to load dashboard data.", 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto pb-32">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 mb-10">
          <div className="space-y-4">
            <Skeleton width="300px" height="48px" />
            <Skeleton width="200px" height="24px" />
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-4 flex items-center gap-6 shadow-sm w-[240px]">
            <Skeleton variant="circle" width="60px" height="60px" />
            <div className="flex-1 space-y-2">
              <Skeleton height="12px" />
              <Skeleton height="16px" />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height="120px" className="rounded-2xl" />
          ))}
        </div>

        <div className="mb-14">
          <Skeleton width="150px" height="20px" className="mb-6" />
          <div className="group relative bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-10 h-64 overflow-hidden">
            <Skeleton height="100%" />
          </div>
        </div>

        <div className="space-y-4">
          <Skeleton width="200px" height="24px" className="mb-4" />
          <SkeletonGrid count={3}>
            <Skeleton height="80px" className="rounded-2xl" />
          </SkeletonGrid>
        </div>
      </div>
    );
  }

  if (!plan || schedule.length === 0) {
    return <EmptyState />;
  }

  // Compute metrics
  const completedDays = schedule.filter(d => d.is_completed).length;
  const totalDaysRecord = schedule.length;
  const progressPercent = totalDaysRecord > 0 ? Math.round((completedDays / totalDaysRecord) * 100) : 0;
  
  // Find current day
  const currentDayIndex = schedule.findIndex(d => !d.is_completed);
  const todaySchedule = currentDayIndex !== -1 ? schedule[currentDayIndex] : schedule[schedule.length - 1]; 
  
  // Total Weeks max
  const weeksTotal = Math.max(...schedule.map(d => d.week_number));

  const handleCompleteToday = async () => {
    if (!todaySchedule) return;
    const now = new Date().toISOString();
    setSchedule(prev => prev.map(day => day.id === todaySchedule.id ? { ...day, is_completed: true, completed_at: now } : day));
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2000);
    if (todaySchedule.id) await supabase.from('daily_schedules').update({ is_completed: true, completed_at: now }).eq('id', todaySchedule.id);
  };

  const handleRegenerate = async (hrs: number, days: number, freq: string) => {
     console.log("Regenerating for:", hrs, days, freq);
     alert("Regenerating logic via Edge Function queued... (Backend rebuild required for this demo feature)");
  };

  const openYoutube = (topic: string, query?: string) => {
    const searchString = query || topic + ' tutorial';
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(searchString)}`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 pb-32">
       <Helmet>
          <title>{plan.course_name} Dashboard | Career Compass</title>
          <meta name="description" content={`Continue your journey learning ${plan.course_name} on day ${todaySchedule?.day_of_plan}.`} />
       </Helmet>
       
       <div className="flex-1 min-w-0">
         {/* 1. HEADER SECTION */}
         <header className="mb-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 mb-10">
               <div>
                  <motion.h1 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="text-3xl md:text-5xl font-extrabold text-dark dark:text-white mb-3 flex items-center"
                  >
                    Welcome back, {profile?.full_name?.split(' ')[0] || 'Student'} 
                    <motion.span 
                      animate={{ rotate: [0, 14, -8, 14, -4, 10, 0] }}
                      transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 5 }}
                      className="inline-block ml-3 origin-bottom-right"
                    >
                      👋
                    </motion.span>
                  </motion.h1>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="flex items-center gap-3 text-gray-500 font-medium"
                  >
                     <span className="text-primary bg-primary/10 px-3 py-1 rounded-md text-sm font-bold uppercase tracking-wider">Active Plan</span>
                     <span>•</span>
                     <span className="capitalize">{plan.target_role || "Custom Path"}</span>
                  </motion.div>
               </div>
               
               <motion.div 
                 initial={{ opacity: 0, scale: 0.8 }}
                 animate={{ opacity: 1, scale: 1 }}
                 transition={{ type: "spring", delay: 0.1 }}
                 className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-4 flex items-center gap-6 shadow-sm"
               >
                  <ProgressRing progress={progressPercent} />
                  <div className="pr-4">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Overall Progress</div>
                    <div className="text-dark dark:text-white font-bold">{completedDays} of {totalDaysRecord} days</div>
                  </div>
               </motion.div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
               {[
                 { label: "Current Day", value: todaySchedule?.day_of_plan || 0, total: totalDaysRecord, icon: CalendarDays },
                 { label: "Current Week", value: todaySchedule?.week_number || 0, total: weeksTotal, icon: BookOpen },
                 { label: "Current Streak", value: completedDays > 0 ? 1 : 0, suffix: " Days", icon: Activity, color: "text-orange-500" },
                 { label: "Topics Mastered", value: completedDays, icon: Award, color: "text-emerald-500" }
               ].map((stat, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * i }}
                    className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-3">
                       <div className="text-xs font-bold text-gray-400 uppercase">{stat.label}</div>
                       <stat.icon size={16} className={stat.color || "text-gray-400"} />
                    </div>
                    <div className="text-2xl font-black text-dark dark:text-white flex items-baseline gap-1">
                       <AnimatedCounter value={stat.value} />
                       {stat.total && <span className="text-sm font-medium text-gray-400">/ {stat.total}</span>}
                       {stat.suffix && <span className="text-sm font-medium text-gray-400">{stat.suffix}</span>}
                    </div>
                  </motion.div>
               ))}
            </div>
         </header>

         {/* 4. PROGRESS TIMELINE (Visual Scroll) */}
         <section className="mb-14">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Journey Map</h3>
            <div className="flex items-center gap-4 overflow-x-auto pb-4 hide-scrollbar">
               {Array.from({ length: weeksTotal }).map((_, i) => {
                 const weekNum = i + 1;
                 const isCompletedWeek = schedule.filter(d => d.week_number === weekNum).every(d => d.is_completed);
                 const isCurrentWeek = weekNum === (todaySchedule?.week_number || 1);
                 const isMilestone = weekNum % 4 === 0;

                 return (
                   <div key={weekNum} className="flex items-center shrink-0">
                      <div className="flex flex-col items-center gap-2 group relative cursor-pointer">
                         {isMilestone && (
                            <div className="absolute -top-6 text-amber-500">
                               <Star size={16} fill="currentColor" />
                            </div>
                         )}
                         <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm transition-all border-2 ${
                           isCompletedWeek 
                             ? 'bg-emerald-500 border-emerald-500 text-white' 
                             : isCurrentWeek 
                               ? 'bg-white dark:bg-gray-900 border-primary text-primary shadow-lg shadow-primary/20 scale-110 relative z-10' 
                               : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-400'
                         }`}>
                           {isCompletedWeek ? <Check size={20} strokeWidth={3} /> : `W${weekNum}`}
                         </div>
                         
                         {/* Tooltip */}
                         <div className="absolute top-14 opacity-0 group-hover:opacity-100 transition-opacity bg-dark text-white text-xs px-2 py-1 rounded whitespace-nowrap z-20 pointer-events-none">
                            Week {weekNum} {isMilestone ? 'Milestone' : ''}
                         </div>
                      </div>
                      
                      {weekNum < weeksTotal && (
                         <div className={`w-8 h-1 ${weekNum < (todaySchedule?.week_number || 0) ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-gray-800'}`} />
                      )}
                   </div>
                 )
               })}
            </div>
         </section>

         {/* 2. TODAY'S FOCUS HERO CARD */}
         <section className="mb-14">
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-2xl font-bold text-dark dark:text-white">Today's Focus</h2>
              <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800"></div>
              <span className="text-sm font-semibold text-gray-400">Day {todaySchedule?.day_of_plan}</span>
            </div>

            <motion.div 
              layout
              className="group relative bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-8 md:p-10 shadow-md hover:shadow-xl transition-shadow overflow-hidden"
            >
               <div className="absolute top-0 bottom-0 left-0 w-2 bg-gradient-to-b from-primary to-accent" />
               <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors pointer-events-none" />

               {todaySchedule && (
                  <div className="relative z-10 flex flex-col md:flex-row gap-10 justify-between items-start">
                    <div className="flex-1">
                       <div className="flex items-center gap-3 mb-4">
                          <span className={`px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                            todaySchedule.is_test_day ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                          }`}>
                            {todaySchedule.is_test_day ? 'Assessment' : 'Learning Module'}
                          </span>
                          <div className="flex items-center text-gray-500 text-sm font-medium">
                             <Clock size={14} className="mr-1 mt-px" />
                             ~{Math.round(todaySchedule.duration_mins / 60)} hrs
                          </div>
                       </div>
                       <h3 className="text-3xl md:text-4xl font-extrabold text-dark dark:text-white mb-6 leading-tight">
                          {todaySchedule.topic}
                       </h3>
                       <div className="space-y-3 mb-8">
                         {todaySchedule.subtopics.map((t, idx) => (
                            <div key={idx} className="flex items-start text-gray-600 dark:text-gray-300">
                               <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 mr-3 opacity-60 flex-shrink-0" />
                               <span>{t}</span>
                            </div>
                         ))}
                       </div>
                    </div>

                    <div className="flex flex-col w-full md:w-auto gap-3 shrink-0">
                       {todaySchedule.is_test_day ? (
                          <button 
                            onClick={() => navigate(`/wizard?test=${todaySchedule.day_of_plan}`)}
                            className="w-full md:w-64 flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-4 rounded-xl font-bold shadow-lg shadow-orange-500/25 transition-all active:scale-95"
                          >
                            <BookOpen size={20} /> Take Quiz
                          </button>
                       ) : (
                          <button 
                            onClick={() => navigate(`/chat?topic=${encodeURIComponent(todaySchedule.topic)}`)}
                            className="w-full md:w-64 flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-4 rounded-xl font-bold shadow-lg shadow-primary/25 transition-all active:scale-95"
                          >
                            <BrainCircuit size={20} /> Start Learning
                          </button>
                       )}
                       
                       <button 
                         onClick={() => openYoutube(todaySchedule.topic, todaySchedule.youtube_search_query)}
                         className="w-full md:w-64 flex items-center justify-center gap-2 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 hover:border-red-500 hover:text-red-500 dark:hover:border-red-500 dark:hover:text-red-400 text-gray-700 dark:text-gray-200 px-6 py-4 rounded-xl font-bold transition-all active:scale-95"
                       >
                         <PlayCircle size={20} /> Watch on YouTube
                       </button>
                       
                       {!todaySchedule.is_completed ? (
                         <button 
                           onClick={handleCompleteToday}
                           className="relative w-full md:w-64 flex items-center justify-center gap-2 bg-transparent text-gray-500 hover:text-emerald-600 dark:hover:text-emerald-400 px-6 py-4 rounded-xl font-bold transition-colors mt-2"
                         >
                           <Check size={20} /> Mark as Complete
                           <AnimatePresence>
                             {showConfetti && (
                               <motion.div 
                                 initial={{ scale: 0, opacity: 1 }}
                                 animate={{ scale: 2, opacity: 0 }}
                                 exit={{ opacity: 0 }}
                                 transition={{ duration: 0.6 }}
                                 className="absolute inset-0 bg-emerald-400 rounded-xl"
                               />
                             )}
                           </AnimatePresence>
                         </button>
                       ) : (
                         <div className="w-full md:w-64 flex items-center justify-center gap-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-6 py-4 rounded-xl font-bold border border-emerald-200 dark:border-emerald-500/20 mt-2">
                           <CheckCircle2 size={20} /> Completed
                         </div>
                       )}
                    </div>
                  </div>
               )}
            </motion.div>
         </section>

         {/* 3. WEEKLY SCHEDULE VIEW */}
         <section>
            <div className="flex items-center gap-3 mb-8">
              <h2 className="text-2xl font-bold text-dark dark:text-white">Schedule Overview</h2>
              <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800"></div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar mb-8 pb-2">
              {Array.from({ length: weeksTotal }).map((_, i) => {
                 const week = i + 1;
                 const isActive = activeWeek === week;
                 return (
                   <button
                     key={week}
                     onClick={() => setActiveWeek(week)}
                     className={`relative px-6 py-3 rounded-full text-sm font-bold transition-all shrink-0 ${
                       isActive 
                         ? 'text-white' 
                         : 'bg-white dark:bg-gray-900 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-800'
                     }`}
                   >
                     {isActive && (
                        <motion.div 
                          layoutId="activeWeekTab"
                          className="absolute inset-0 bg-dark dark:bg-white rounded-full"
                          style={{ zIndex: -1 }}
                          transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        />
                     )}
                     <span className={isActive ? "dark:text-dark relative z-10" : ""}>Week {week}</span>
                   </button>
                 )
              })}
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-4 md:p-8 shadow-sm min-h-[400px]">
               <AnimatePresence mode="wait">
                  <motion.div 
                    key={activeWeek}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-2"
                  >
                     {schedule.filter(d => d.week_number === activeWeek).map((day) => (
                        <div 
                          key={day.id} 
                          className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl transition-colors ${
                            day.day_of_plan === todaySchedule?.day_of_plan ? 'bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30' : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                          }`}
                        >
                           <div className="flex items-center gap-4 sm:w-32 shrink-0">
                             {day.is_completed ? (
                                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                   <Check size={16} strokeWidth={3} />
                                </div>
                             ) : (
                                <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 ${
                                  day.day_of_plan === todaySchedule?.day_of_plan ? 'border-primary text-primary bg-white dark:bg-gray-900' : 'border-gray-300 dark:border-gray-700 text-gray-400'
                                }`}>
                                  {day.day_number}
                                </div>
                             )}
                             <span className={`text-sm font-semibold uppercase tracking-wide ${day.is_completed ? 'text-gray-400' : 'text-gray-500'}`}>
                               Day {day.day_number}
                             </span>
                           </div>
                           
                           <div className="flex-1 min-w-0">
                              <h4 className={`text-lg font-bold truncate transition-colors ${
                                day.is_completed ? 'text-gray-400 line-through' : 'text-dark dark:text-white'
                              }`}>
                                {day.topic}
                              </h4>
                              <div className="text-gray-500 text-sm truncate mt-0.5">
                                {day.subtopics.join(' • ')}
                              </div>
                           </div>
                           
                           <div className="flex items-center gap-3 sm:w-48 justify-end shrink-0">
                              {day.is_test_day && (
                                 <span className="hidden md:inline-flex px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                                   Assessment
                                 </span>
                              )}
                              <div className="flex items-center text-gray-400 text-sm font-medium">
                                 <Clock size={14} className="mr-1.5" />
                                 {Math.round(day.duration_mins / 60)}h
                              </div>
                           </div>
                        </div>
                     ))}
                  </motion.div>
               </AnimatePresence>
            </div>
         </section>
       </div>

       {/* 5. QUICK ACTIONS SIDEBAR (desktop) / BOTTOM BAR (mobile via classes) */}
       <div className="lg:w-80 shrink-0">
          <div className="sticky top-32 space-y-4">
             <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-sm">
                <h3 className="text-xl font-bold text-dark dark:text-white mb-6">Quick Actions</h3>
                <div className="space-y-3">
                   <button 
                     onClick={() => navigate('/chat')}
                     className="w-full flex items-center gap-4 p-4 rounded-2xl bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-bold text-left"
                   >
                      <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center">
                         <MessageSquare size={18} />
                      </div>
                      Open AI Chatbot
                   </button>
                   <button 
                     onClick={() => navigate('/wizard?test=quiz')}
                     className="w-full flex items-center gap-4 p-4 rounded-2xl bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-500/20 transition-colors font-bold text-left"
                   >
                      <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center">
                         <BookOpen size={18} />
                      </div>
                      Take a Quiz
                   </button>
                   <button 
                     onClick={() => setShowEditModal(true)}
                     className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors font-bold text-left border border-gray-200 dark:border-gray-700"
                   >
                      <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-900 flex items-center justify-center border border-gray-200 dark:border-gray-700">
                         <Settings size={18} />
                      </div>
                      Edit My Plan
                   </button>
                   <button 
                     onClick={() => navigate('/wizard')}
                     className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors font-bold text-left border border-gray-200 dark:border-gray-700 mt-6"
                   >
                      <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-900 flex items-center justify-center border border-gray-200 dark:border-gray-700">
                         <LayoutDashboard size={18} />
                      </div>
                      Switch Plan
                   </button>
                </div>
             </div>
          </div>
       </div>

       <AnimatePresence>
         {showEditModal && plan && (
           <EditPlanModal 
             plan={plan} 
             onClose={() => setShowEditModal(false)} 
             onRegenerate={handleRegenerate}
           />
         )}
       </AnimatePresence>
    </div>
  );
}
