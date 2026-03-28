import { MessageSquare, BookOpen, Settings, Calendar, TrendingUp, AlertCircle, ChevronRight } from 'lucide-react';
import { GlassCard } from '../ui/GlassCard';

interface DashboardSidebarProps {
  plan: any;
  onAction: (action: string) => void;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({ plan, onAction }) => {
  return (
    <div className="hidden lg:flex flex-col gap-6 w-[280px] h-fit sticky top-32">
       {/* 1. Plan Info Card */}
       <GlassCard variant="elevated" hoverEffect="none" className="p-6">
          <div className="flex flex-col gap-4">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center text-brand-500">
                   <Calendar size={20} />
                </div>
                <div>
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Plan Duration</p>
                   <p className="text-sm font-bold text-dark dark:text-white">{plan.total_weeks || 12} Weeks</p>
                </div>
             </div>
             
             <div className="space-y-2">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Target Goal</p>
                <div className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-800 text-xs font-bold text-dark dark:text-gray-300">
                   {plan.role || 'General Mastery'}
                </div>
             </div>
          </div>
       </GlassCard>

       {/* 2. Quick Actions */}
       <div className="space-y-2">
          {[
            { id: 'chat', label: 'Open Chat', icon: MessageSquare, color: 'text-brand-500', bg: 'bg-brand-500/10' },
            { id: 'quiz', label: 'Take Quiz', icon: BookOpen, color: 'text-orange-500', bg: 'bg-orange-500/10' },
            { id: 'stats', label: 'View Analytics', icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
            { id: 'edit', label: 'Edit Plan', icon: Settings, color: 'text-gray-400', bg: 'bg-gray-100 dark:bg-gray-800' }
          ].map((action) => (
            <button
              key={action.id}
              onClick={() => onAction(action.id)}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 hover:border-brand-500/50 hover:bg-brand-500/5 transition-all group"
            >
               <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl ${action.bg} flex items-center justify-center ${action.color}`}>
                     <action.icon size={18} />
                  </div>
                  <span className="text-sm font-bold text-gray-600 dark:text-gray-300 group-hover:text-brand-500">{action.label}</span>
               </div>
               <ChevronRight size={16} className="text-gray-300 group-hover:text-brand-500 group-hover:translate-x-1 transition-all" />
            </button>
          ))}
       </div>

       {/* 3. Strengths Section */}
       <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-sm">
          <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
             <TrendingUp size={12} className="text-emerald-500" /> Your Strengths
          </h4>
          <div className="space-y-3">
             <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500">React Components</span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded font-black">92%</span>
             </div>
             <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500">Modern ES6</span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded font-black">88%</span>
             </div>
          </div>

          <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 mt-8 flex items-center gap-2">
             <AlertCircle size={12} className="text-orange-500" /> Needs Review
          </h4>
          <div className="space-y-3">
             <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500">Async Logic</span>
                <span className="text-[10px] bg-orange-500/10 text-orange-600 px-2 py-0.5 rounded font-black">45%</span>
             </div>
          </div>
       </div>
    </div>
  );
};
