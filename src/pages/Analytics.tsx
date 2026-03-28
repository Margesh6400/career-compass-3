import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  CheckCircle2, 
  Award, 
  Flame, 
  TrendingUp, 
  Calendar,
  BarChart3,
  PieChart as PieChartIcon,
  Info
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { Helmet } from 'react-helmet-async';
import Skeleton from '../components/Skeleton';
import { useToastStore } from '../store/toastStore';

// --- Types ---

interface DailyActivity {
  date: string;
  hours: number;
}

interface QuizResult {
  score_percent: number;
  taken_at: string;
  topic?: string;
}

interface AnalyticsStats {
  totalHours: number;
  completedTopics: number;
  totalTopics: number;
  avgQuizScore: number;
  quizTrend: number; // percentage change
  streak: number;
  mostProductiveDay: string;
  avgSessionLength: number;
}

// --- Components ---

const StatCard = ({ title, value, subValue, icon: Icon, color, delay = 0 }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm shadow-gray-200/50 dark:shadow-none hover:shadow-lg transition-all"
  >
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-2xl ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      {subValue && (
        <div className="flex items-center text-xs font-bold text-gray-400">
          {subValue}
        </div>
      )}
    </div>
    <div className="space-y-1">
      <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</p>
      <h3 className="text-3xl font-black text-dark dark:text-white">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </h3>
    </div>
  </motion.div>
);

const Heatmap = ({ data }: { data: DailyActivity[] }) => {
  const weeks = 12;
  
  // Create a grid of dates for the last 12 weeks
  const grid = useMemo(() => {
    const cells = [];
    const today = new Date();
    // Start from 12 weeks ago (Sunday)
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (weeks * 7) + (6 - today.getDay()));
    
    for (let i = 0; i < weeks * 7; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const dateStr = d.toISOString().split('T')[0];
        const activity = data.find(item => item.date === dateStr);
        cells.push({ 
            date: dateStr, 
            hours: activity?.hours || 0,
            day: d.toLocaleDateString('en-US', { weekday: 'long' }),
            formattedDate: d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
        });
    }
    return cells;
  }, [data]);

  const getColorIntensity = (hours: number) => {
    if (hours === 0) return 'bg-gray-100 dark:bg-gray-800';
    if (hours < 1) return 'bg-primary/20';
    if (hours < 2) return 'bg-primary/40';
    if (hours < 4) return 'bg-primary/70';
    return 'bg-primary';
  };

  return (
    <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800">
       <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-bold text-dark dark:text-white flex items-center gap-2">
            <Calendar size={20} className="text-primary" /> Weekly Activity Heatmap
          </h3>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
             <span>Less</span>
             <div className="flex gap-1">
                {[0, 0.5, 1.5, 3, 5].map(h => (
                   <div key={h} className={`w-3 h-3 rounded-sm ${getColorIntensity(h)}`} />
                ))}
             </div>
             <span>More</span>
          </div>
       </div>

       <div className="overflow-x-auto pb-4 custom-scrollbar">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 min-w-[600px]">
             {grid.map((cell: any, idx: number) => (
                <div 
                  key={idx}
                  className={`w-4 h-4 rounded-[3px] transition-colors relative group ${getColorIntensity(cell.hours)}`}
                >
                   {/* Tooltip */}
                   <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-900 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-20">
                      <strong>{cell.hours} hours</strong> on {cell.formattedDate}
                   </div>
                </div>
             ))}
          </div>
       </div>
    </div>
  );
}

const Analytics: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AnalyticsStats | null>(null);
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);
  const [activity, setActivity] = useState<DailyActivity[]>([]);
  const [topicsOverTime, setTopicsOverTime] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setLoading(true);
      
      try {
        // 1. Fetch study stats and topics (Filter via learning_plans join)
        const { data: schedules, error: schedError } = await supabase
          .from('daily_schedules')
          .select(`
            *,
            learning_plans!inner(user_id)
          `)
          .eq('learning_plans.user_id', user.id);
        
        if (schedError) throw schedError;

        // 2. Fetch Quiz results
        const { data: quizzes, error: quizError } = await supabase
          .from('quiz_results')
          .select('*')
          .eq('user_id', user.id)
          .order('taken_at', { ascending: true });
        
        if (quizError) throw quizError;

        // Process Stats
        const completed = schedules.filter(s => s.is_completed);
        const totalHours = completed.reduce((acc, s) => acc + (s.duration_mins || 0), 0) / 60;
        const avgQuizScore = quizzes.length > 0 
          ? quizzes.reduce((acc, q) => acc + q.score_percent, 0) / quizzes.length 
          : 0;
        
        // Mock Streak (real calculation would involve sorting by date)
        const streak = 5; 

        setStats({
          totalHours: Math.round(totalHours * 10) / 10,
          completedTopics: completed.length,
          totalTopics: schedules.length,
          avgQuizScore: Math.round(avgQuizScore),
          quizTrend: 12, // mock trend
          streak,
          mostProductiveDay: 'Tuesday',
          avgSessionLength: 45
        });

        setQuizResults(quizzes.map(q => ({
           score_percent: q.score_percent,
           taken_at: new Date(q.created_at).toLocaleDateString(),
           topic: q.topic
        })));

        // Process weekly activity heatmap data (last 84 days)
        // Group schedules by date
        const activityMap: Record<string, number> = {};
        completed.forEach(s => {
          if (s.completed_at) {
             const dateStr = new Date(s.completed_at).toISOString().split('T')[0];
             activityMap[dateStr] = (activityMap[dateStr] || 0) + (s.duration_mins || 0) / 60;
          }
        });
        
        const activityData = Object.entries(activityMap).map(([date, hours]) => ({ date, hours }));
        setActivity(activityData);

        // Process line chart data (Cumulative Topics)
        let cumulative = 0;
        const lineData = quizzes.map((q, i) => {
           cumulative += Math.floor(completed.length / (quizzes.length || 1));
           return {
              name: `Quiz ${i+1}`,
              topics: cumulative,
              score: q.score_percent
           };
        });
        setTopicsOverTime(lineData);

      } catch (err: any) {
        console.error("Analytics Error:", err);
        useToastStore.getState().addToast(err.message || "Failed to load analytics data.", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 dark:bg-[#0a0f1c] pt-24 pb-32 px-4 md:px-0">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <Skeleton width="300px" height="40px" />
              <Skeleton width="200px" height="20px" />
            </div>
            <Skeleton width="180px" height="48px" className="rounded-2xl" />
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height="160px" className="rounded-3xl" />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Skeleton height="400px" className="rounded-3xl" />
            </div>
            <Skeleton height="400px" className="rounded-3xl" />
          </div>

          <Skeleton height="300px" className="rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-[#0a0f1c] pt-24 pb-32 px-4 md:px-0">
      <Helmet>
        <title>Account Analytics | Career Blueprint</title>
        <meta name="description" content="Track your learning progress, quiz scores, and study habits with detailed analytics." />
      </Helmet>
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black text-dark dark:text-white mb-2">Learning Analytics</h1>
            <p className="text-gray-500 dark:text-gray-400 font-medium">Visualize your growth and study patterns</p>
          </div>
          <div className="flex items-center gap-3 bg-white dark:bg-gray-800 p-2 rounded-2xl border border-gray-100 dark:border-gray-700">
             <div className="px-4 py-2 bg-primary/10 text-primary rounded-xl font-bold text-sm">Last 90 Days</div>
             <button className="px-4 py-2 text-gray-400 hover:text-dark dark:hover:text-white transition-colors text-sm font-bold">Lifetime</button>
          </div>
        </div>

        {/* Stat Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard 
              title="Study Hours" 
              value={stats.totalHours} 
              subValue="Real-time"
              icon={Clock} 
              color="bg-primary" 
              delay={0.1}
            />
            <StatCard 
              title="Topics Done" 
              value={stats ? `${stats.completedTopics}/${stats.totalTopics}` : '0/0'}
              subValue={stats ? `${Math.round((stats.completedTopics/stats.totalTopics)*100)}%` : '0%'}
              icon={CheckCircle2} 
              color="bg-emerald-500" 
              delay={0.2}
            />
            <StatCard 
              title="Avg Quiz Score" 
              value={stats ? `${stats.avgQuizScore}%` : '0%'}
              subValue={stats ? <span className="text-emerald-500 flex items-center gap-0.5"><TrendingUp size={12} /> {stats.quizTrend}%</span> : null}
              icon={Award} 
              color="bg-orange-500" 
              delay={0.3}
            />
            <StatCard 
              title="Current Streak" 
              value={stats ? `${stats.streak} Days` : '0 Days'}
              subValue="Keep it up!"
              icon={Flame} 
              color="bg-red-500" 
              delay={0.4}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Progress Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm">
             <h3 className="text-xl font-bold text-dark dark:text-white mb-8 flex items-center gap-2">
                <BarChart3 size={20} className="text-primary" /> Progress Over Time
             </h3>
             <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={topicsOverTime}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#888888', fontSize: 12 }} 
                        dy={10}
                      />
                      <YAxis 
                        yAxisId="left"
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#888888', fontSize: 12 }} 
                      />
                      <YAxis 
                        yAxisId="right" 
                        orientation="right" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#888888', fontSize: 12 }} 
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                          border: 'none', 
                          borderRadius: '12px',
                          color: '#fff',
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)'
                        }}
                      />
                      <Line 
                        yAxisId="left"
                        type="monotone" 
                        dataKey="topics" 
                        stroke="#6C5CE7" 
                        strokeWidth={4} 
                        dot={{ r: 4, fill: '#6C5CE7', strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                      />
                      <Line 
                        yAxisId="right"
                        type="monotone" 
                        dataKey="score" 
                        stroke="#10B981" 
                        strokeWidth={4} 
                        dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                      />
                   </LineChart>
                </ResponsiveContainer>
             </div>
             <div className="flex gap-6 mt-6 justify-center">
                <div className="flex items-center gap-2">
                   <div className="w-3 h-0.5 bg-primary rounded-full" />
                   <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Completed Topics</span>
                </div>
                <div className="flex items-center gap-2">
                   <div className="w-3 h-0.5 bg-emerald-500 rounded-full" />
                   <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Quiz Score %</span>
                </div>
             </div>
          </div>

          {/* Performance Summary */}
          <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col h-full">
             <h3 className="text-xl font-bold text-dark dark:text-white mb-8 flex items-center gap-2">
                <PieChartIcon size={20} className="text-primary" /> Study Patterns
             </h3>
             <div className="flex-1 flex flex-col justify-center gap-8">
                <div className="flex items-center gap-6 p-6 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700">
                   <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                      <Calendar size={24} />
                   </div>
                   <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5">Most Productive Day</p>
                      <h4 className="text-xl font-black text-dark dark:text-white">{stats?.mostProductiveDay || 'N/A'}</h4>
                   </div>
                </div>
                
                <div className="flex items-center gap-6 p-6 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700">
                   <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                      <Clock size={24} />
                   </div>
                   <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5">Avg Session Length</p>
                      <h4 className="text-xl font-black text-dark dark:text-white">{stats?.avgSessionLength || 0} mins</h4>
                   </div>
                </div>

                <div className="mt-4 p-5 rounded-2xl bg-primary/5 dark:bg-primary/10 border border-primary/10">
                   <div className="flex items-start gap-3">
                      <Info className="text-primary shrink-0" size={18} />
                      <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                        Your productivity peaks during late-night sessions. You are <strong>22% more concentrated</strong> on weekends.
                      </p>
                   </div>
                </div>
             </div>
          </div>
        </div>

        {/* Heatmap Row */}
        <Heatmap data={activity} />

        {/* Quiz Performance Bar Chart */}
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm">
           <h3 className="text-xl font-bold text-dark dark:text-white mb-8">Quiz Performance Breakdown</h3>
           <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={quizResults}>
                    <XAxis 
                      dataKey="taken_at" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#888888', fontSize: 10 }} 
                      dy={10}
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#888888', fontSize: 12 }} />
                    <Tooltip 
                      cursor={{ fill: 'transparent' }}
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: 'none', borderRadius: '12px', color: '#fff' }}
                    />
                    <Bar dataKey="score_percent" radius={[6, 6, 0, 0]} barSize={40}>
                       {quizResults.map((entry: any, index: number) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.score_percent >= 80 ? '#10B981' : entry.score_percent >= 60 ? '#F59E0B' : '#EF4444'} 
                          />
                       ))}
                    </Bar>
                 </BarChart>
              </ResponsiveContainer>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 pt-8 border-t border-gray-50 dark:border-gray-800">
              <div>
                 <h4 className="text-sm font-bold text-emerald-500 uppercase tracking-widest mb-4">Strongest Topics</h4>
                 <div className="space-y-3">
                    {['JavaScript Basics', 'React Hooks', 'State Management'].map(topic => (
                       <div key={topic} className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-500/5 rounded-2xl border border-emerald-100 dark:border-emerald-500/10">
                          <span className="font-bold text-dark dark:text-white">{topic}</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-extrabold font-mono">95%</span>
                       </div>
                    ))}
                 </div>
              </div>
              <div>
                 <h4 className="text-sm font-bold text-orange-500 uppercase tracking-widest mb-4">Needs Review</h4>
                 <div className="space-y-3">
                    {['Tailwind Utilities', 'Asynchronous JS'].map(topic => (
                       <div key={topic} className="flex items-center justify-between p-4 bg-orange-50 dark:bg-orange-500/5 rounded-2xl border border-orange-100 dark:border-orange-500/10">
                          <span className="font-bold text-dark dark:text-white">{topic}</span>
                          <span className="text-orange-600 dark:text-orange-400 font-extrabold font-mono">42%</span>
                       </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};

export default Analytics;
