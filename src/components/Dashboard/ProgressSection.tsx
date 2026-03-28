import React from 'react';
import { motion } from 'framer-motion';
import { Award, Flame } from 'lucide-react';

interface ProgressSectionProps {
  progress: number;
  totalTopics: number;
  completedTopics: number;
  streak: number;
  weeklyActivity: boolean[]; // true = completed, false = pending
}

export const ProgressSection: React.FC<ProgressSectionProps> = ({
  progress,
  totalTopics,
  completedTopics,
  streak,
  weeklyActivity
}) => {
  const radius = 60;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* 1. Progress Ring Card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 flex items-center justify-between shadow-sm">
        <div className="relative flex items-center justify-center">
          <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
             <circle stroke="currentColor" fill="transparent" strokeWidth={strokeWidth} r={normalizedRadius} cx={radius} cy={radius} className="text-gray-50 dark:text-gray-800" />
             <motion.circle
               stroke="url(#progGradient)"
               fill="transparent"
               strokeWidth={strokeWidth}
               strokeDasharray={circumference + ' ' + circumference}
               initial={{ strokeDashoffset: circumference }}
               animate={{ strokeDashoffset }}
               transition={{ duration: 1.5, ease: "easeInOut" }}
               strokeLinecap="round"
               r={normalizedRadius}
               cx={radius}
               cy={radius}
             />
             <defs>
               <linearGradient id="progGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                 <stop offset="0%" stopColor="#6C5CE7" />
                 <stop offset="100%" stopColor="#A29BFE" />
               </linearGradient>
             </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
             <span className="text-2xl font-black text-dark dark:text-white leading-none">{progress}%</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Overall Path</p>
          <p className="text-lg font-bold text-dark dark:text-white leading-tight">
             {completedTopics} <span className="text-xs text-gray-400">/ {totalTopics} topics</span>
          </p>
          <div className="mt-2 text-[10px] font-bold text-brand-500 bg-brand-500/10 px-2 py-0.5 rounded-full inline-block">
             On Track
          </div>
        </div>
      </div>

      {/* 2. Streak Widget */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 flex items-center gap-6 shadow-sm">
         <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-500 overflow-hidden">
               <motion.div
                 animate={{ 
                   scale: [1, 1.1, 1],
                   opacity: [0.8, 1, 0.8],
                   filter: ['blur(1px)', 'blur(0px)', 'blur(1px)']
                 }}
                 transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
               >
                  <Flame size={32} fill="currentColor" />
               </motion.div>
            </div>
            {/* Flickering glow */}
            <div className="absolute inset-0 bg-orange-500/20 blur-xl animate-pulse -z-10" />
         </div>
         <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Current Streak</p>
            <p className="text-2xl font-black text-dark dark:text-white">{streak} <span className="text-gray-400 text-sm">Days</span></p>
            <p className="text-xs font-medium text-orange-600 dark:text-orange-400 mt-1">Keep it up! 🔥</p>
         </div>
      </div>

      {/* 3. Weekly Mini-Chart */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-sm">
         <div className="flex justify-between items-center mb-4">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">This Week</p>
            <Award size={14} className="text-amber-500" />
         </div>
         <div className="flex items-end justify-between h-10 gap-1.5 px-1">
            {weeklyActivity.map((active, i) => {
              const isToday = i === new Date().getDay() - 1; // Simplistic today detection
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                   <motion.div 
                     initial={{ height: 0 }}
                     animate={{ height: active ? '100%' : '30%' }}
                     className={`w-full rounded-t-[4px] transition-all duration-500 ${
                       active 
                         ? 'bg-brand-500 shadow-[0_0_8px_rgba(108,92,231,0.3)]' 
                         : 'bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                     } ${isToday ? 'animate-pulse' : ''}`}
                   />
                   <span className="text-[8px] font-bold text-gray-400 uppercase">
                     {['M','T','W','T','F','S','S'][i]}
                   </span>
                </div>
              );
            })}
         </div>
      </div>
    </div>
  );
};
