import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface WeekNavigatorProps {
  totalWeeks: number;
  activeWeek: number;
  onWeekChange: (week: number) => void;
  completedWeeks: number[];
}

export const WeekNavigator: React.FC<WeekNavigatorProps> = ({
  totalWeeks,
  activeWeek,
  onWeekChange,
  completedWeeks
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      const activeBtn = scrollRef.current.querySelector('[data-active="true"]');
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [activeWeek]);

  return (
    <div className="relative">
      <div 
        ref={scrollRef}
        className="flex items-center gap-2 overflow-x-auto pb-4 hide-scrollbar snap-x cursor-grab active:cursor-grabbing"
        style={{ scrollBehavior: 'smooth' }}
      >
        {Array.from({ length: totalWeeks }).map((_, i) => {
          const week = i + 1;
          const isActive = activeWeek === week;
          const isCompleted = completedWeeks.includes(week);
          
          return (
            <button
              key={week}
              data-active={isActive}
              onClick={() => onWeekChange(week)}
              className={`relative shrink-0 snap-center min-w-[100px] px-6 py-3 rounded-full text-sm font-black transition-all border-2
                ${isActive 
                  ? 'bg-brand-500 border-brand-500 text-white shadow-lg shadow-brand-500/20' 
                  : 'bg-white/50 dark:bg-gray-900/50 border-gray-100 dark:border-gray-800 text-gray-400 hover:border-gray-200 dark:hover:border-gray-700'}`}
            >
              <div className="flex items-center justify-center gap-2">
                 Week {week}
                 {isCompleted && (
                   <motion.div 
                     initial={{ scale: 0 }} 
                     animate={{ scale: 1 }} 
                     className="w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center"
                   >
                     <Check size={10} strokeWidth={4} />
                   </motion.div>
                 )}
              </div>
              
              {isActive && (
                <motion.div
                  layoutId="active-pill-pulse"
                  className="absolute -inset-1 border-2 border-brand-500/30 rounded-full animate-pulse-slow"
                />
              )}
            </button>
          );
        })}
      </div>
      
      {/* Decorative Shadow Gradients */}
      <div className="absolute top-0 bottom-4 left-0 w-8 bg-gradient-to-r from-white dark:from-gray-950 to-transparent pointer-events-none" />
      <div className="absolute top-0 bottom-4 right-0 w-8 bg-gradient-to-l from-white dark:from-gray-950 to-transparent pointer-events-none" />
    </div>
  );
};
