import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Clock, BookOpen, Code2, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { FALLBACK_COURSES, type Course } from './Courses';

interface SyllabusItem {
  week: number;
  title: string;
  topics: string[];
}

// Fallback syllabus so the UI always works
const FALLBACK_SYLLABUS: SyllabusItem[] = [
  { week: 1, title: 'Introduction & Foundations', topics: ['Core concepts', 'Environment setup', 'Basic tooling'] },
  { week: 2, title: 'Deep Dive into Mechanics', topics: ['Component architecture', 'State management', 'Data flow'] },
  { week: 3, title: 'Advanced Patterns', topics: ['Optimization', 'Testing strategies', 'Deployment'] }
];

const CourseDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [openWeek, setOpenWeek] = useState<number>(1);

  // Parse or default syllabus
  const syllabus = course?.syllabus_json ? (typeof course.syllabus_json === 'string' ? JSON.parse(course.syllabus_json) : course.syllabus_json) : FALLBACK_SYLLABUS;

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.from('courses').select('*').eq('slug', slug).single();
        if (data && !error) {
          setCourse(data);
        } else {
           // Fallback
           const fallback = FALLBACK_COURSES.find(c => c.slug === slug);
           setCourse(fallback || null);
        }
      } catch (err) {
         const fallback = FALLBACK_COURSES.find(c => c.slug === slug);
         setCourse(fallback || null);
      } finally {
        setLoading(false);
      }
    };
    if (slug) fetchCourse();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 bg-gray-200 dark:bg-gray-800 rounded-full mb-4"></div>
          <div className="h-6 bg-gray-200 dark:bg-gray-800 rounded w-48"></div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <h2 className="text-3xl font-bold text-dark dark:text-white mb-4">Course not found</h2>
        <p className="text-gray-500 mb-8 max-w-sm">We couldn't locate the course you're looking for. It may have been removed or the URL is incorrect.</p>
        <button onClick={() => navigate('/courses')} className="px-6 py-3 bg-primary text-white rounded-xl font-bold transition-transform active:scale-95">
          Back to Courses
        </button>
      </div>
    );
  }

  const handleStart = () => {
    navigate(`/wizard?course=${course.slug}`);
  };

  const handleCustomize = () => {
    navigate(`/wizard?course=${course.slug}&edit=true`);
  };

  const getDiffColor = (level: string) => {
    switch(level.toLowerCase()) {
      case 'beginner': return 'text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-500/20';
      case 'intermediate': return 'text-yellow-700 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-500/20';
      case 'advanced': return 'text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-500/20';
      default: return 'text-gray-700 bg-gray-100';
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4 }}
      className="max-w-4xl mx-auto pb-20"
    >
      <button 
        onClick={() => navigate('/courses')} 
        className="flex items-center text-sm font-medium text-gray-500 hover:text-dark dark:hover:text-white transition-colors mb-8"
      >
        <ArrowLeft size={16} className="mr-2" />
        Back to Courses
      </button>

      {/* Hero Section */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-8 md:p-12 shadow-sm mb-12 relative overflow-hidden">
        {/* Decorative Grid */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-grid-pattern opacity-30 pointer-events-none fade-left"></div>

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="text-xs uppercase tracking-wider font-bold px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              {course.category}
            </span>
            <span className={`text-xs uppercase font-bold px-3 py-1.5 rounded-md ${getDiffColor(course.difficulty)}`}>
              {course.difficulty}
            </span>
            <span className="flex items-center text-xs font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-md">
              <Clock size={14} className="mr-1.5 opacity-70" />
              {course.weeks} weeks
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold text-dark dark:text-white mb-6 leading-tight max-w-2xl">
            {course.name}
          </h1>
          
          <p className="text-lg md:text-xl text-gray-600 dark:text-gray-400 mb-10 max-w-3xl leading-relaxed">
            {course.description}
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
             <button 
               onClick={handleStart}
               className="bg-primary hover:bg-primary/90 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg shadow-primary/25 transition-all active:scale-[0.98] w-full sm:w-auto text-center"
             >
               Start This Course
             </button>
             <button 
               onClick={handleCustomize}
               className="bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 hover:border-primary text-gray-800 dark:text-white px-8 py-4 rounded-xl font-bold text-lg transition-all active:scale-[0.98] w-full sm:w-auto text-center"
             >
               Customize Schedule
             </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        {/* Main Content: Syllabus */}
        <div className="md:col-span-2 space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-dark dark:text-white flex items-center mb-6">
              <BookOpen size={24} className="mr-3 text-primary" />
              Course Syllabus
            </h2>
            <div className="space-y-4">
               {syllabus.map((weekItem: SyllabusItem) => {
                 const isOpen = openWeek === weekItem.week;
                 return (
                   <div key={weekItem.week} className="border border-gray-200 dark:border-gray-800 rounded-2xl bg-white dark:bg-gray-900 overflow-hidden">
                     <button
                       onClick={() => setOpenWeek(isOpen ? 0 : weekItem.week)}
                       className="w-full flex items-center justify-between p-5 md:p-6 text-left"
                     >
                       <div className="flex items-center gap-4">
                         <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary font-bold">
                           W{weekItem.week}
                         </div>
                         <h3 className="font-semibold text-lg text-dark dark:text-white">{weekItem.title}</h3>
                       </div>
                       <ChevronDown size={20} className={`text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                     </button>
                     <AnimatePresence>
                       {isOpen && (
                         <motion.div
                           initial={{ height: 0, opacity: 0 }}
                           animate={{ height: 'auto', opacity: 1 }}
                           exit={{ height: 0, opacity: 0 }}
                           transition={{ duration: 0.3 }}
                         >
                           <div className="px-5 md:px-6 pb-6 pt-2 border-t border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">
                              <ul className="space-y-3">
                                {weekItem.topics.map((t, i) => (
                                  <li key={i} className="flex items-start">
                                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 mr-3 opacity-60 flex-shrink-0" />
                                    <span>{t}</span>
                                  </li>
                                ))}
                              </ul>
                           </div>
                         </motion.div>
                       )}
                     </AnimatePresence>
                   </div>
                 );
               })}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
           {/* Prerequisites */}
           <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 rounded-3xl p-6">
             <h3 className="text-lg font-bold text-dark dark:text-white flex items-center mb-4">
               <Code2 size={20} className="mr-2 text-primary" />
               Prerequisites
             </h3>
             
             {course.prerequisites && course.prerequisites.length > 0 ? (
               <ul className="space-y-3">
                 {course.prerequisites.map((req, idx) => {
                   const s = course.prereq_slugs?.[idx];
                   return (
                     <li key={idx}>
                       {s ? (
                         <Link to={`/languages/${s}`} className="flex items-center p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-primary transition-colors text-dark dark:text-white font-medium hover:text-primary">
                           <span className="w-2 h-2 rounded-full bg-accent mr-3"></span>
                           {req}
                         </Link>
                       ) : (
                         <div className="flex items-center p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-dark dark:text-white font-medium">
                           <span className="w-2 h-2 rounded-full bg-accent mr-3"></span>
                           {req}
                         </div>
                       )}
                     </li>
                   );
                 })}
               </ul>
             ) : (
               <p className="text-gray-500 text-sm">None! You are ready to start right away.</p>
             )}
           </div>

           {/* Metrics */}
           <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6">
             <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Course Stats</h3>
             <div className="space-y-4">
               <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">Popularity Score</span>
                    <span className="font-bold text-dark dark:text-white">{course.popularity}/100</span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all duration-1000" 
                      style={{ width: `${Math.max(10, course.popularity)}%` }} 
                    />
                  </div>
               </div>
               <div>
                  <div className="flex flex-col text-sm border-t border-gray-100 dark:border-gray-800 pt-4 mt-2">
                    <span className="text-gray-500 mb-1">Estimated Effort</span>
                    <span className="font-bold text-dark dark:text-white flex items-center">
                      ~10 hours per week
                    </span>
                  </div>
               </div>
             </div>
           </div>
        </div>
      </div>
    </motion.div>
  );
};

export default CourseDetail;
