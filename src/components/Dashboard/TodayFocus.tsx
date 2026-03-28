import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, BrainCircuit, CheckCircle2, ChevronDown, BookOpen, Youtube, Check } from 'lucide-react';
import { GlassCard } from '../ui/GlassCard';
import { MagneticButton } from '../ui/MagneticButton';

interface TodayFocusProps {
  day: {
    day_of_plan: number;
    topic: string;
    subtopics: string[];
    duration_mins: number;
    is_completed: boolean;
    is_test_day: boolean;
    youtube_search_query?: string;
    is_enriched?: boolean;
  };
  onStart: (topic: string) => void;
  onComplete: () => void;
  onWatch: (topic: string, query?: string) => void;
  showConfetti: boolean;
  isEnriched?: boolean;
}

export const TodayFocus: React.FC<TodayFocusProps> = ({ 
  day, 
  onStart, 
  onComplete, 
  onWatch,
  showConfetti,
  isEnriched: manualIsEnriched
}) => {
  const isEnriched = manualIsEnriched ?? day.is_enriched ?? true;
  const [expandedChip, setExpandedChip] = useState<number | null>(null);

  // Mock descriptions for chips (in a real app, these would come from the AI or DB)
  const getSubtopicDesc = (subtopic: string) => `Detailed overview and hands-on practice for ${subtopic}.`;

  return (
    <GlassCard variant="colored" hoverEffect="none" className="relative group overflow-hidden border-brand-500/20">
       {/* Decorative Gradient Line */}
       <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-gradient-to-b from-brand-500 to-accent" />
       
       <div className="flex flex-col md:flex-row justify-between items-start gap-8">
          <div className="flex-1 space-y-6">
             <div className="flex items-center gap-3">
                <span className="bg-brand-500 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                   Day {day.day_of_plan}
                </span>
                <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 text-xs font-bold">
                   <Clock size={14} />
                   ~{Math.round(day.duration_mins / 60)} Hours
                </div>
             </div>

             <h2 className="font-display text-3xl md:text-4xl text-dark dark:text-white leading-tight font-bold">
                {day.topic}
             </h2>

              {/* Interactive Chips or Shimmer */}
              <div className="flex flex-wrap gap-2 min-h-[40px]">
                {isEnriched ? (
                  day.subtopics.map((sub, i) => (
                    <div key={i} className="flex flex-col">
                      <motion.button
                        layout
                        onClick={() => setExpandedChip(expandedChip === i ? null : i)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1.5
                          ${expandedChip === i 
                            ? 'bg-brand-500 text-white' 
                            : 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/50'}`}
                      >
                        {sub}
                        <motion.div animate={{ rotate: expandedChip === i ? 180 : 0 }}>
                           <ChevronDown size={12} />
                        </motion.div>
                      </motion.button>
                      <AnimatePresence>
                         {expandedChip === i && (
                           <motion.p
                             initial={{ height: 0, opacity: 0 }}
                             animate={{ height: 'auto', opacity: 1 }}
                             exit={{ height: 0, opacity: 0 }}
                             className="text-[10px] text-gray-500 dark:text-gray-400 mt-2 ml-1 max-w-[200px] leading-relaxed overflow-hidden"
                           >
                             {getSubtopicDesc(sub)}
                           </motion.p>
                         )}
                      </AnimatePresence>
                    </div>
                  ))
                ) : (
                  <div className="flex gap-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-6 w-20 bg-gray-200 dark:bg-gray-800 rounded-full animate-pulse" />
                    ))}
                  </div>
                )}
              </div>
              
              {!isEnriched && (
                <div className="space-y-2 mt-4">
                  <div className="h-3 w-3/4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
                  <div className="h-3 w-1/2 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
                </div>
              )}
          </div>

          <div className="w-full md:w-auto flex flex-col gap-3 shrink-0 pt-2">
             {day.is_test_day ? (
               <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-2xl mb-2">
                  <p className="text-xs font-bold text-orange-600 dark:text-orange-400 mb-3 flex items-center gap-2">
                     <AlertTriangle size={14} /> Today is Assessment Day
                  </p>
                  <MagneticButton>
                    <button 
                      onClick={() => onStart(day.topic)}
                      className="w-full md:w-56 py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-black text-sm shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
                    >
                      <BookOpen size={18} /> Take Today's Quiz
                    </button>
                  </MagneticButton>
               </div>
             ) : (
               <MagneticButton>
                 <button 
                   onClick={() => onStart(day.topic)}
                   className="w-full md:w-64 py-4 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-black text-sm shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center gap-2 group"
                 >
                   <BrainCircuit size={18} className="group-hover:rotate-12 transition-transform" /> Start Learning
                 </button>
               </MagneticButton>
             )}

             <button 
               onClick={() => onWatch(day.topic, day.youtube_search_query)}
               className="w-full flex items-center justify-center gap-2 py-4 bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 rounded-xl font-bold text-sm text-gray-700 dark:text-gray-200 hover:border-red-500 hover:text-red-500 transition-all"
             >
               <Youtube size={18} /> Watch Video
             </button>

             {day.is_completed ? (
               <div className="w-full py-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center gap-2 text-emerald-600 font-black text-sm">
                  <CheckCircle2 size={18} /> Completed
               </div>
             ) : (
               <button 
                 onClick={onComplete}
                 className="relative w-full py-4 text-gray-400 hover:text-brand-500 font-bold text-sm transition-colors flex items-center justify-center gap-2"
               >
                 <Check size={18} /> Mark Complete
                 <AnimatePresence>
                    {showConfetti && (
                      <motion.div 
                        initial={{ scale: 0, opacity: 1 }}
                        animate={{ scale: 2, opacity: 0 }}
                        className="absolute inset-0 bg-brand-500 rounded-xl"
                      />
                    )}
                 </AnimatePresence>
               </button>
             )}
          </div>
       </div>

       {/* Background Decoration */}
       <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-brand-500/5 rounded-full blur-2xl group-hover:bg-brand-500/10 transition-colors pointer-events-none" />
    </GlassCard>
  );
};

const AlertTriangle = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
);
