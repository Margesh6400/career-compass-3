import React from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, Lock, Star, Loader2 } from 'lucide-react';

interface DayCardProps {
  day: {
    id: string;
    day_number: number;
    day_of_plan: number;
    topic: string;
    subtopics: string[];
    duration_mins: number;
    is_completed: boolean;
    is_test_day: boolean;
    description?: string;
    practice?: string;
    is_enriched?: boolean;
  };
  isCurrent: boolean;
  isLocked: boolean;
  isMilestone?: boolean;
  onComplete: (id: string) => void;
  onChat: (day: any) => void;
}

export const DayCard: React.FC<DayCardProps> = ({
  day,
  isCurrent,
  isLocked,
  isMilestone,
  onComplete,
  onChat
}) => {
  const isEnriched = day.is_enriched;

  return (
    <motion.div
      layout
      className={`relative p-5 rounded-2xl transition-all border-2
        ${isCurrent 
          ? 'bg-white dark:bg-gray-900 border-brand-500 shadow-lg shadow-brand-500/10 z-10' 
          : isLocked
            ? 'bg-gray-50/50 dark:bg-gray-950/20 border-transparent opacity-60'
            : 'bg-white dark:bg-gray-900 border-transparent hover:border-gray-100 dark:hover:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
    >
       {/* Top Row: Topic and status indicator */}
       <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 min-w-0">
             <div className="flex items-center gap-2 mb-1">
                <h4 className={`text-base font-bold truncate transition-all
                  ${day.is_completed ? 'text-gray-400 line-through' : 'text-dark dark:text-white'}`}>
                   {day.topic}
                </h4>
                {day.is_test_day && (
                  <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400 text-[8px] font-black uppercase tracking-widest">
                     Quiz
                  </span>
                )}
             </div>
             
             {/* Subtopics from skeleton */}
             <div className="flex flex-wrap gap-1.5">
                {day.subtopics?.map((sub, i) => (
                  <span key={i} className="px-2 py-0.5 text-[10px] rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium">
                     {sub}
                  </span>
                ))}
             </div>
          </div>

          <div className="shrink-0 flex items-center gap-3">
             <div className="flex items-center text-[10px] font-bold text-gray-400">
                <Clock size={12} className="mr-1" />
                {Math.round(day.duration_mins / 60) || 1}h
             </div>
             {isLocked ? <Lock size={14} className="text-gray-300" /> : isMilestone ? <Star size={14} className="text-amber-500 fill-amber-500" /> : null}
          </div>
       </div>

       {/* Enriched content or skeleton placeholder */}
       <div className="min-h-[60px]">
          {isEnriched ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-3"
            >
               <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-medium">
                  {day.description}
               </p>
               {day.practice && (
                 <div className="text-xs bg-green-50 dark:bg-green-900/20 p-3 rounded-xl border border-green-100 dark:border-green-900/30">
                    <span className="font-bold text-green-700 dark:text-green-400 uppercase tracking-tighter mr-2">Practice:</span>
                    <span className="text-green-800 dark:text-green-300">{day.practice}</span>
                 </div>
               )}
            </motion.div>
          ) : (
            <div className="space-y-2 py-1 animate-pulse">
               <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full w-full" />
               <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full w-5/6" />
               <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2 flex items-center gap-2">
                 <Loader2 size={10} className="animate-spin" />
                 Loading detailed content...
               </p>
            </div>
          )}
       </div>

       {/* Action Buttons */}
       <div className="flex gap-2 mt-5">
          <button 
            onClick={() => onComplete(day.id)}
            className={`px-4 py-2 text-xs rounded-xl font-bold transition-all flex items-center gap-2
              ${day.is_completed 
                ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' 
                : 'bg-dark dark:bg-white text-white dark:text-dark hover:scale-105 active:scale-95'}`}
          >
             {day.is_completed ? (
               <>
                 <Check size={14} strokeWidth={3} />
                 Completed
               </>
             ) : 'Mark Complete'}
          </button>
          
          <button 
            onClick={() => onChat(day)}
            className="px-4 py-2 text-xs rounded-xl bg-brand-500/10 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400 font-bold hover:scale-105 active:scale-95 transition-all"
          >
             Ask AI Agent
          </button>
       </div>

       {isLocked && (
         <div className="absolute inset-0 bg-white/20 dark:bg-black/20 backdrop-blur-[2px] cursor-not-allowed rounded-2xl z-20" />
       )}
    </motion.div>
  );
};

export const MilestoneMarker: React.FC<{ title: string; description: string }> = ({ title, description }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    whileInView={{ opacity: 1, scale: 1 }}
    className="my-6 p-6 bg-gradient-to-br from-brand-500 to-accent rounded-3xl text-white shadow-xl shadow-brand-500/20 relative overflow-hidden group"
  >
     <div className="relative z-10 flex items-center gap-6">
        <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
           <Star size={32} fill="white" className="group-hover:rotate-12 transition-transform" />
        </div>
        <div>
           <h4 className="text-lg font-black uppercase tracking-widest mb-1">Milestone: {title}</h4>
           <p className="text-sm font-medium opacity-90">{description}</p>
        </div>
     </div>
     <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
  </motion.div>
);
