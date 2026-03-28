import { useEffect, useState } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWizardStore, type PositionType, type GoalType } from '../store/wizardStore';
import { supabase } from '../lib/supabase';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, GraduationCap, School, Briefcase, BookOpen, Code2, TrendingUp, Sparkles, Calendar, Award, XCircle, ChevronRight } from 'lucide-react';
import { ScheduleLoader } from '../components/ScheduleLoader';
import { useToastStore } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';

const TOTAL_STEPS = 5;
const STEP_LABELS = ['Current Position', 'Learning Goal', 'Time Commitment', 'Testing Format', 'Review & Generate'];

// Framer Motion Variants
const containerVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 300, damping: 30 }
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
    transition: { type: 'spring', stiffness: 300, damping: 30 }
  })
};

// --- Step 1 Component ---
const Step1Position = () => {
  const { position, grade, collegeName, semester, gradYear, gradSituation, jobTitle, experienceYears, updatePosition } = useWizardStore();

  const handleSelect = (pos: PositionType) => {
    updatePosition({ position: pos });
  };

  const PositionCard = ({ type, icon: Icon, title, description }: { type: PositionType, icon: any, title: string, description: string }) => {
    const isSelected = position === type;
    return (
      <button
        onClick={() => handleSelect(type)}
        className={`w-full flex items-start p-5 rounded-2xl border-2 text-left transition-all duration-300 relative ${
          isSelected 
            ? 'border-primary bg-primary/5 shadow-md shadow-primary/10' 
            : 'border-gray-200 dark:border-gray-700 hover:border-primary/50 bg-white dark:bg-gray-800'
        }`}
      >
        <div className={`p-3 rounded-xl mr-4 ${isSelected ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
           <Icon size={24} />
        </div>
        <div className="flex-1">
          <h4 className={`text-lg font-bold mb-1 ${isSelected ? 'text-primary' : 'text-dark dark:text-white'}`}>{title}</h4>
          <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
        </div>
        {isSelected && (
          <div className="absolute top-5 right-5 text-primary">
             <CheckCircle2 size={24} className="fill-white dark:fill-gray-900" />
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <h2 className="text-3xl font-extrabold text-dark dark:text-white text-center mb-8">Where are you right now?</h2>
      
      <PositionCard type="school" icon={School} title="In School" description="High school or equivalent education." />
      <AnimatePresence>
        {position === 'school' && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
             <div className="pl-16 pr-5 pb-6">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">What grade are you in?</label>
                <select 
                  value={grade || ''} 
                  onChange={(e) => updatePosition({ grade: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="" disabled>Select your grade</option>
                  <option value="9th">9th Grade</option>
                  <option value="10th">10th Grade</option>
                  <option value="11th">11th Grade</option>
                  <option value="12th">12th Grade</option>
                </select>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PositionCard type="college" icon={GraduationCap} title="In College" description="Pursuing an undergraduate or graduate degree." />
      <AnimatePresence>
        {position === 'college' && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
             <div className="pl-16 pr-5 pb-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">College/University Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Stanford University"
                    value={collegeName || ''}
                    onChange={(e) => updatePosition({ collegeName: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Current Semester</label>
                  <select 
                    value={semester || ''} 
                    onChange={(e) => updatePosition({ semester: Number(e.target.value) })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white focus:ring-2 focus:ring-primary outline-none"
                  >
                    <option value="" disabled>Select semester</option>
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PositionCard type="graduate" icon={BookOpen} title="College Graduate" description="Completed your degree and looking for next steps." />
      <AnimatePresence>
        {position === 'graduate' && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
             <div className="pl-16 pr-5 pb-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Graduation Year</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 2024"
                    value={gradYear || ''}
                    onChange={(e) => updatePosition({ gradYear: Number(e.target.value) })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Current Situation</label>
                  <select 
                    value={gradSituation || ''} 
                    onChange={(e) => updatePosition({ gradSituation: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white focus:ring-2 focus:ring-primary outline-none"
                  >
                    <option value="" disabled>Select situation</option>
                    <option value="job_hunting">Actively looking for a job</option>
                    <option value="preparing">Preparing for masters / exams</option>
                    <option value="gap_year">Taking a gap year</option>
                  </select>
                </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PositionCard type="working" icon={Briefcase} title="Already Working" description="Employed but looking to upskill or switch careers." />
      <AnimatePresence>
        {position === 'working' && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
             <div className="pl-16 pr-5 pb-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Job Title</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Support Specialist"
                    value={jobTitle || ''}
                    onChange={(e) => updatePosition({ jobTitle: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Years of Experience</label>
                  <input 
                    type="number" 
                    min="0"
                    placeholder="e.g. 2"
                    value={experienceYears || ''}
                    onChange={(e) => updatePosition({ experienceYears: Number(e.target.value) })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-dark dark:text-white focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Step 2 Component ---
const Step2Goal = () => {
  const { goalType, goalSlug, updateGoal } = useWizardStore();
  const [items, setItems] = useState<any[]>([]);

  // Simple mock fetch based on selection. normally hits supabase.
  useEffect(() => {
    if (goalType === 'language') {
      setItems([{ slug: 'javascript', name: 'JavaScript' }, { slug: 'python', name: 'Python' }, { slug: 'typescript', name: 'TypeScript' }]);
    } else if (goalType === 'course') {
      setItems([{ slug: 'frontend-mastery', name: 'Frontend React Mastery' }, { slug: 'cloud-devops', name: 'Cloud & DevOps' }]);
    } else if (goalType === 'role') {
      setItems([{ slug: 'frontend-developer', name: 'Frontend Developer' }, { slug: 'backend-engineer', name: 'Backend Engineer' }]);
    } else {
      setItems([]);
    }
  }, [goalType]);

  const PathCard = ({ type, icon: Icon, title }: { type: GoalType, icon: any, title: string }) => {
    const isSelected = goalType === type;
    return (
      <button
        onClick={() => { updateGoal(type, undefined); }}
        className={`flex-1 flex flex-col items-center justify-center p-6 rounded-3xl border-2 transition-all duration-300 ${
          isSelected 
            ? 'border-primary bg-primary/5 text-primary shadow-lg shadow-primary/20 scale-105' 
            : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:border-primary/50 bg-white dark:bg-gray-800 hover:text-dark dark:hover:text-white hover:-translate-y-1'
        }`}
      >
        <Icon size={40} className="mb-4" />
        <h4 className="font-bold text-center">{title}</h4>
      </button>
    );
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-3xl font-extrabold text-dark dark:text-white text-center mb-8">What's your learning goal?</h2>
      
      <div className="flex flex-col md:flex-row gap-6 mb-12">
         <PathCard type="language" icon={Code2} title="Learn a Language" />
         <PathCard type="course" icon={BookOpen} title="Take a Full Course" />
         <PathCard type="role" icon={TrendingUp} title="Prepare for a Role" />
      </div>

      <AnimatePresence mode="wait">
        {goalType && items.length > 0 && (
          <motion.div 
            key={goalType}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-gray-50 dark:bg-gray-800/30 rounded-[2rem] p-8 border border-gray-100 dark:border-gray-800"
          >
            <h3 className="font-bold text-lg mb-6 text-dark dark:text-white text-center">Select your specific path</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {items.map(item => (
                <button
                  key={item.slug}
                  onClick={() => updateGoal(goalType, item.slug)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    goalSlug === item.slug 
                      ? 'bg-primary text-white border-primary shadow-md' 
                      : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-dark dark:text-white hover:border-primary/50'
                  }`}
                >
                  <div className="font-bold">{item.name}</div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Step 3 Component ---

const getRealisticFallbacks = (position: string | null, goalType: string | null, goalSlug: string | null) => {
  const name = goalSlug ? goalSlug.replace(/-/g, ' ') : 'your goal';

  // Base weeks/hours by goal type
  const goalDefaults: Record<string, { weeks: [number, number, number]; hours: [number, number, number] }> = {
    language:  { weeks: [16, 10, 6],  hours: [1, 2, 4] },
    course:    { weeks: [12, 8,  4],  hours: [2, 3, 5] },
    role:      { weeks: [24, 16, 8],  hours: [2, 3, 5] },
  };
  const defaults = goalDefaults[goalType ?? ''] ?? goalDefaults.course;

  // Day cadence by position
  const daysByPosition: Record<string, [number, number, number]> = {
    school:   [3, 4, 5],
    college:  [4, 5, 6],
    graduate: [4, 5, 6],
    working:  [3, 4, 5],
  };
  const days = daysByPosition[position ?? ''] ?? [4, 5, 6];

  const positionLabel = position === 'working' ? 'professional' : position === 'graduate' ? 'grad' : 'learner';

  return {
    comfortable: {
      label: "Comfortable Pace",
      weeks: defaults.weeks[0],
      hours_per_day: defaults.hours[0],
      days_per_week: days[0],
      description: `A relaxed schedule ideal for a busy ${positionLabel} picking up ${name} steadily.`,
    },
    balanced: {
      label: "Balanced",
      weeks: defaults.weeks[1],
      hours_per_day: defaults.hours[1],
      days_per_week: days[1],
      description: `Consistent daily sessions to build solid ${name} skills without burnout.`,
    },
    intensive: {
      label: "Intensive",
      weeks: defaults.weeks[2],
      hours_per_day: defaults.hours[2],
      days_per_week: days[2],
      description: `Fast-track ${name} — best if you can fully commit for a short sprint.`,
    },
  };
};

const Step3Time = () => {
  const { hoursPerDay, daysPerWeek, totalWeeks, updateTime, position, goalType, goalSlug } = useWizardStore();
  const [aiSuggestions, setAiSuggestions] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSuggestions = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("suggest-time", {
          body: { courseName: goalSlug || 'the target', userLevel: position || 'student', goalType: goalType || 'skill' }
        });
        if (data && !error) {
           setAiSuggestions(data);
        } else {
           setAiSuggestions(getRealisticFallbacks(position ?? null, goalType ?? null, goalSlug ?? null));
        }
      } catch (e) {
        setAiSuggestions(getRealisticFallbacks(position ?? null, goalType ?? null, goalSlug ?? null));
      } finally {
        setLoading(false);
      }
    };
    fetchSuggestions();
  }, [position, goalType, goalSlug]);

  const applyAiSuggestion = (suggestion: any) => {
    updateTime(suggestion.hours_per_day, suggestion.days_per_week, suggestion.weeks);
  };

  const totalHours = hoursPerDay * daysPerWeek * totalWeeks;

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-3xl font-extrabold text-dark dark:text-white text-center mb-8">How much time can you dedicate?</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Sliders */}
        <div className="space-y-10 bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm shadow-gray-200/50 dark:shadow-none">
           <div>
              <div className="flex justify-between items-center mb-4">
                 <label className="font-bold text-dark dark:text-white">Hours per day</label>
                 <span className="text-sm font-semibold bg-primary/10 text-primary px-3 py-1 rounded-md">{hoursPerDay} hrs</span>
              </div>
              <input 
                type="range" min="1" max="8" value={hoursPerDay} 
                onChange={(e) => updateTime(Number(e.target.value), daysPerWeek, totalWeeks)}
                className="w-full accent-primary h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
           </div>
           
           <div>
              <div className="flex justify-between items-center mb-4">
                 <label className="font-bold text-dark dark:text-white">Days per week</label>
                 <span className="text-sm font-semibold bg-primary/10 text-primary px-3 py-1 rounded-md">{daysPerWeek} days</span>
              </div>
              <input 
                type="range" min="1" max="7" value={daysPerWeek} 
                onChange={(e) => updateTime(hoursPerDay, Number(e.target.value), totalWeeks)}
                className="w-full accent-primary h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between mt-3 px-1">
                 {['S','M','T','W','T','F','S'].map((d, i) => (
                    <div key={i} className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i < daysPerWeek ? 'bg-dark dark:bg-white text-white dark:text-dark' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}>
                      {d}
                    </div>
                 ))}
              </div>
           </div>

           <div>
              <div className="flex justify-between items-center mb-4">
                 <label className="font-bold text-dark dark:text-white">Total weeks</label>
                 <span className="text-sm font-semibold bg-primary/10 text-primary px-3 py-1 rounded-md">~{Math.round(totalWeeks/4.3)} months</span>
              </div>
              <input 
                type="range" min="1" max="52" value={totalWeeks} 
                onChange={(e) => updateTime(hoursPerDay, daysPerWeek, Number(e.target.value))}
                className="w-full accent-primary h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="text-gray-400 text-sm mt-2">{totalWeeks} weeks to finish</div>
           </div>
           
           <div className="pt-6 border-t border-gray-100 dark:border-gray-800">
              <div className="flex justify-between items-center font-bold text-lg text-dark dark:text-white">
                 <span>Expected Effort</span>
                 <span className="text-primary">~{totalHours} hrs total</span>
              </div>
           </div>
        </div>

        {/* AI Suggestions */}
        <div>
           <h3 className="flex items-center gap-2 text-xl font-bold text-dark dark:text-white mb-6">
              <Sparkles className="text-accent" /> AI Recommended Plans
           </h3>
           
           {loading ? (
             <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="animate-pulse bg-white dark:bg-gray-800 h-28 rounded-2xl border border-gray-100 dark:border-gray-700" />
                ))}
             </div>
           ) : !aiSuggestions ? (
             <div className="p-6 bg-red-50 text-red-500 rounded-2xl">Unable to generate suggestions at this time. Please adjust sliders manually.</div>
           ) : (
             <div className="space-y-4">
                {Object.entries<{label: string, weeks: number, hours_per_day: number, days_per_week: number, description: string}>(aiSuggestions).map(([key, opt]) => (
                  <button 
                    key={key}
                    onClick={() => applyAiSuggestion(opt)}
                    className="w-full flex items-center justify-between p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 hover:border-primary hover:shadow-md transition-all text-left group"
                  >
                     <div>
                        <h4 className="font-bold text-dark dark:text-white flex items-center gap-2">
                           {opt.label} 
                           <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 px-2 py-0.5 rounded uppercase">{key}</span>
                        </h4>
                        <div className="text-sm text-gray-500 mt-1 mb-2">{opt.description}</div>
                        <div className="text-xs font-bold text-primary">
                          {opt.weeks} weeks • {opt.hours_per_day} hrs/day • {opt.days_per_week} days/week
                        </div>
                     </div>
                     <ChevronRight className="text-gray-300 group-hover:text-primary transition-colors" />
                  </button>
                ))}
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

// --- Step 4 Component ---
const Step4Testing = () => {
  const { testFrequency, setTestFrequency } = useWizardStore();

  const options = [
    { id: "after_topic", icon: CheckCircle2, title: "After Every Topic", desc: "Short quiz after each topic is completed." },
    { id: "weekly", icon: Calendar, title: "Weekly Tests", desc: "One comprehensive test per week." },
    { id: "final_only", icon: Award, title: "Final Exam Only", desc: "One big test at the end." },
    { id: "none", icon: XCircle, title: "No Tests", desc: "Just learning, no pressure." },
  ];

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-extrabold text-dark dark:text-white text-center mb-8">How do you want to test your knowledge?</h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
         {options.map(opt => {
           const isSelected = testFrequency === opt.id;
           return (
             <button
               key={opt.id}
               onClick={() => setTestFrequency(opt.id)}
               className={`p-6 rounded-2xl border-2 text-left transition-all ${
                 isSelected 
                   ? 'bg-primary text-white border-primary shadow-lg scale-[1.02]' 
                   : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-dark dark:text-white hover:border-primary/50 hover:scale-[1.01]'
               }`}
             >
               <opt.icon size={32} className={`mb-4 ${isSelected ? 'text-white' : 'text-primary'}`} />
               <h4 className="font-bold text-lg mb-2">{opt.title}</h4>
               <p className={isSelected ? 'text-white/80' : 'text-gray-500'}>{opt.desc}</p>
             </button>
           )
         })}
      </div>
    </div>
  );
};

// --- Summary & Submission ---
const StepSummary = ({ setSubmitting, setWizardData }: { setSubmitting: (val: boolean) => void, setWizardData: (data: any) => void }) => {
  const state = useWizardStore();
  const { addToast } = useToastStore();
  const { user, setAuthModalOpen } = useAuthStore();

  const getPosFormat = () => {
    switch (state.position) {
      case 'school': return `School (${state.grade})`;
      case 'college': return `College (${state.semester} Sem)`;
      case 'graduate': return `Graduate (${state.gradSituation})`;
      case 'working': return `Professional (${state.jobTitle})`;
      default: return 'Not specified';
    }
  };

  const handleStartGeneration = () => {
    if (!state.goalSlug || !state.hoursPerDay) {
      addToast('Please complete all steps before generating.', 'error');
      return;
    }

    if (!user) {
      addToast('Please sign in to save and generate your learning path.', 'info');
      setAuthModalOpen(true);
      return;
    }

    const payload = {
      userId: user.id,
      currentStatus: state.position,
      educationLevel: getPosFormat(),
      goalType: state.goalType,
      courseName: state.goalSlug?.replace(/-/g, ' '),
      hoursPerDay: state.hoursPerDay,
      daysPerWeek: state.daysPerWeek,
      totalWeeks: state.totalWeeks,
      testFrequency: state.testFrequency,
      difficultyLevel: "beginner"
    };
    
    setWizardData(payload);
    setSubmitting(true);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-extrabold text-dark dark:text-white text-center mb-8">Ready to build your path?</h2>
      
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-8 mb-8 shadow-sm shadow-gray-200/50 dark:shadow-none">
         <div className="space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-800">
               <div>
                 <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Your Profile</div>
                 <div className="font-bold text-dark dark:text-white text-lg">{getPosFormat()}</div>
               </div>
               <button onClick={() => state.setStep(1)} className="text-primary text-sm font-bold hover:underline">Edit</button>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-800">
               <div>
                 <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Learning Goal</div>
                 <div className="font-bold text-dark dark:text-white text-lg capitalize">{state.goalSlug?.replace(/-/g, ' ')} ({state.goalType})</div>
               </div>
               <button onClick={() => state.setStep(2)} className="text-primary text-sm font-bold hover:underline">Edit</button>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-800">
               <div>
                 <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Pace & Commitment</div>
                 <div className="font-bold text-dark dark:text-white text-lg">
                   {state.hoursPerDay}h/day • {state.daysPerWeek} days/w • {state.totalWeeks} weeks
                 </div>
               </div>
               <button onClick={() => state.setStep(3)} className="text-primary text-sm font-bold hover:underline">Edit</button>
            </div>
            <div className="flex justify-between items-center">
               <div>
                 <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Testing Format</div>
                 <div className="font-bold text-dark dark:text-white text-lg capitalize">{state.testFrequency?.replace('_', ' ')}</div>
               </div>
               <button onClick={() => state.setStep(4)} className="text-primary text-sm font-bold hover:underline">Edit</button>
            </div>
         </div>
      </div>

      <button 
        onClick={handleStartGeneration}
        className="w-full relative group bg-primary hover:bg-primary/90 text-white p-6 rounded-2xl font-bold text-lg shadow-xl shadow-primary/25 transition-all overflow-hidden flex items-center justify-center gap-3"
      >
        <Sparkles className="animate-pulse" /> Generate My Learning Path
        <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 skew-x-12" />
      </button>
    </div>
  );
};

// --- Wizard Container ---
export default function Wizard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentStep, setStep, updateGoal, position, grade, collegeName, goalType, goalSlug, testFrequency } = useWizardStore();
  const [[page, direction], setPage] = useState([currentStep, 0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [wizardData, setWizardData] = useState<any>(null);
  const { addToast } = useToastStore();

  useEffect(() => {
    const course = searchParams.get('course');
    const role = searchParams.get('role');
    const lang = searchParams.get('lang');

    if (course) { updateGoal('course', course); if (currentStep < 2) handleNavigation(2, 1); }
    else if (role) { updateGoal('role', role); if (currentStep < 2) handleNavigation(2, 1); }
    else if (lang) { updateGoal('language', lang); if (currentStep < 2) handleNavigation(2, 1); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleNavigation = (newStep: number, dir: number) => {
    setPage([newStep, dir]);
    setStep(newStep);
  };

  const handleGenerationComplete = (planId: string) => {
    setIsGenerating(false);
    useWizardStore.getState().resetWizard();
    navigate('/dashboard?plan=' + planId);
  };

  const handleGenerationError = (error: string) => {
    setIsGenerating(false);
    addToast(error, 'error');
  };

  const handleRetry = () => {
    setIsGenerating(true);
  };

  const onNext = () => {
    if (currentStep < TOTAL_STEPS) handleNavigation(currentStep + 1, 1);
  };

  const onPrev = () => {
    if (currentStep > 1) handleNavigation(currentStep - 1, -1);
  };

  const isNextDisabled = () => {
    if (currentStep === 1) {
      if (!position) return true;
      if (position === 'school' && !grade) return true;
      if (position === 'college' && !collegeName) return true;
      return false;
    }
    if (currentStep === 2) return !(goalType && goalSlug);
    if (currentStep === 3) return false; // Sliders always have defaults
    if (currentStep === 4) return !testFrequency;
    return false;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0f1c] flex flex-col items-center pt-24 pb-32 px-4 md:px-0 transition-colors duration-300" style={{ overflowX: 'hidden' }}>
       
       {!isGenerating && (
         <div className="w-full max-w-4xl mb-12 relative z-20">
           <div className="flex justify-between relative z-10">
             {Array.from({ length: TOTAL_STEPS }).map((_, i) => {
               const stepNum = i + 1;
               const isCompleted = stepNum < currentStep;
               const isCurrent = stepNum === currentStep;

               return (
                 <div key={i} className="flex flex-col items-center gap-3">
                   <div 
                     className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all duration-500 ${
                       isCompleted ? 'bg-primary text-white shadow-md shadow-primary/20' : 
                       isCurrent ? 'bg-white dark:bg-gray-800 border-2 border-primary text-primary shadow-lg scale-110' : 
                       'bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-800 text-gray-400'
                     }`}
                   >
                     {isCompleted ? <Check size={20} /> : stepNum}
                   </div>
                   <span className={`text-xs font-semibold hidden md:block transition-colors ${
                     isCurrent || isCompleted ? 'text-dark dark:text-white' : 'text-gray-400'
                   }`}>
                     {STEP_LABELS[i]}
                   </span>
                 </div>
               );
             })}
           </div>

           <div className="absolute top-5 left-5 right-5 h-1 bg-gray-200 dark:bg-gray-800 -z-10 rounded-full">
              <motion.div 
                className="h-full bg-primary rounded-full relative"
                initial={{ width: 0 }}
                animate={{ width: `${((currentStep - 1) / (TOTAL_STEPS - 1)) * 100}%` }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
              />
           </div>
         </div>
       )}

       <div className="w-full max-w-4xl flex-1 relative min-h-[500px]">
          <AnimatePresence initial={false} custom={direction} mode="wait">
            <motion.div
              key={page}
              custom={direction}
              variants={containerVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="w-full pb-20"
            >
              {currentStep === 1 && <Step1Position />}
              {currentStep === 2 && <Step2Goal />}
              {currentStep === 3 && <Step3Time />}
              {currentStep === 4 && <Step4Testing />}
              {currentStep === 5 && (
                <StepSummary setSubmitting={setIsGenerating} setWizardData={setWizardData} /> 
              )}
            </motion.div>
          </AnimatePresence>
       </div>

       {!isGenerating && (
         <div className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-t border-gray-200 dark:border-gray-800 py-4 px-6 z-30">
           <div className="max-w-4xl mx-auto flex items-center justify-between">
             <button 
               onClick={onPrev}
               disabled={currentStep === 1}
               className={`flex items-center px-6 py-3 rounded-xl font-bold transition-colors ${
                 currentStep === 1 ? 'opacity-0 pointer-events-none' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-gray-400 hover:text-dark dark:hover:text-white'
               }`}
             >
               <ArrowLeft size={18} className="mr-2" /> Back
             </button>
             
             {currentStep === TOTAL_STEPS && testFrequency ? (
                <button 
                  onClick={() => setIsGenerating(true)}
                  className="flex items-center px-8 py-3 rounded-xl font-bold text-white shadow-lg bg-primary hover:bg-primary/90 shadow-primary/25 transition-all active:scale-95"
                >
                  Review & Generate <ArrowRight size={18} className="ml-2" />
                </button>
             ) : (
                <button 
                  onClick={onNext}
                  disabled={isNextDisabled()}
                  className={`flex items-center px-8 py-3 rounded-xl font-bold text-white shadow-lg transition-all active:scale-95 ${
                    isNextDisabled() ? 'bg-gray-300 dark:bg-gray-700 shadow-none cursor-not-allowed text-gray-400 dark:text-gray-500' : 'bg-primary hover:bg-primary/90 shadow-primary/25'
                  }`}
                >
                  Continue <ArrowRight size={18} className="ml-2" />
                </button>
             )}
           </div>
         </div>
       )}
       {isGenerating && wizardData && (
         <ScheduleLoader 
           wizardData={wizardData}
           onComplete={handleGenerationComplete}
           onError={handleGenerationError}
           onRetry={handleRetry}
         />
       )}
    </div>
  );
}
