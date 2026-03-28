import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Search, X, ChevronDown, Clock, Flame, Code2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Helmet } from 'react-helmet-async';
import Skeleton, { SkeletonGrid } from '../components/Skeleton';
import { useToastStore } from '../store/toastStore';

// --- Types ---
export interface Course {
  id: string | number;
  slug: string;
  name: string;
  description: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | string;
  weeks: number;
  popularity: number;
  created_at?: string;
  prerequisites?: string[];
  prereq_slugs?: string[];
  syllabus_json?: any;
}

// --- Fallback Data ---
export const FALLBACK_COURSES: Course[] = [
  { 
    id: '1', slug: 'react-mastery', name: 'React Frontend Mastery', category: 'Frontend', 
    difficulty: 'Intermediate', weeks: 8, popularity: 95, created_at: '2025-01-01',
    description: 'Master modern React with Hooks, Context, Next.js, and advanced performance patterns.',
    prerequisites: ['JavaScript', 'HTML/CSS'], prereq_slugs: ['javascript', 'html']
  },
  { 
    id: '2', slug: 'cloud-devops', name: 'Cloud & DevOps Engineering', category: 'DevOps', 
    difficulty: 'Advanced', weeks: 12, popularity: 88, created_at: '2025-02-15',
    description: 'Learn CI/CD, Docker, Kubernetes, and AWS infrastructure as code using Terraform.',
    prerequisites: ['Linux', 'Python'], prereq_slugs: ['linux', 'python']
  },
  { 
    id: '3', slug: 'modern-backend-go', name: 'Modern Backend with Go', category: 'Backend', 
    difficulty: 'Intermediate', weeks: 6, popularity: 92, created_at: '2025-03-01',
    description: 'Build fast, scalable, and highly concurrent microservices using Go and gRPC.',
    prerequisites: ['Programming Basics'], prereq_slugs: []
  },
  { 
    id: '4', slug: 'fullstack-nextjs', name: 'Fullstack Next.js Apps', category: 'Frontend', 
    difficulty: 'Beginner', weeks: 10, popularity: 98, created_at: '2025-01-20',
    description: 'Go from zero to fullstack by building real-time applications with Next.js and Supabase.',
    prerequisites: ['JavaScript'], prereq_slugs: ['javascript']
  },
  { 
    id: '5', slug: 'ai-engineering', name: 'AI & LLM Engineering', category: 'AI/ML', 
    difficulty: 'Advanced', weeks: 16, popularity: 85, created_at: '2025-03-10',
    description: 'Learn to build, fine-tune, and deploy large language models and intelligent agents.',
    prerequisites: ['Python', 'Math'], prereq_slugs: ['python']
  },
  { 
    id: '6', slug: 'data-science-bootcamp', name: 'Applied Data Science', category: 'Data', 
    difficulty: 'Intermediate', weeks: 14, popularity: 80, created_at: '2025-02-05',
    description: 'Analyze data, build predictive models, and deploy machine learning pipelines.',
    prerequisites: ['Python', 'SQL'], prereq_slugs: ['python', 'sql']
  },
  { 
    id: '7', slug: 'ios-swiftui', name: 'iOS App Development', category: 'Mobile', 
    difficulty: 'Beginner', weeks: 8, popularity: 75, created_at: '2025-01-15',
    description: 'Create beautiful, native iOS applications from scratch using Swift and SwiftUI.',
    prerequisites: [], prereq_slugs: []
  },
  { 
    id: '8', slug: 'aws-architect', name: 'AWS Solutions Architect', category: 'Cloud', 
    difficulty: 'Intermediate', weeks: 12, popularity: 90, created_at: '2025-02-28',
    description: 'Prepare for the AWS Certified Solutions Architect exam with hands-on labs.',
    prerequisites: ['Networking'], prereq_slugs: []
  },
];

const CATEGORIES = ['All', 'Frontend', 'Backend', 'DevOps', 'Cloud', 'Mobile', 'Data', 'AI/ML'];
const SORT_OPTIONS = [
  { id: 'popular', label: 'Most Popular' },
  { id: 'shortest', label: 'Shortest First' },
  { id: 'newest', label: 'Newest' },
];

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const CourseCard = ({ course }: { course: Course }) => {
  const getDiffColor = (level: string) => {
    switch(level.toLowerCase()) {
      case 'beginner': return 'text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-500/20';
      case 'intermediate': return 'text-yellow-700 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-500/20';
      case 'advanced': return 'text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-500/20';
      default: return 'text-gray-700 bg-gray-100';
    }
  };

  const getCatColor = (cat: string) => {
    switch(cat.toLowerCase()) {
      case 'frontend': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30';
      case 'backend': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30';
      case 'devops': return 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-500/30';
      case 'cloud': return 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-200 dark:border-cyan-500/30';
      case 'mobile': return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/30';
      case 'data': return 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-500/30';
      case 'ai/ml': return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30';
      default: return 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-500/30';
    }
  };

  return (
    <motion.div
      layout
      initial="rest"
      whileHover="hover"
      variants={{
        rest: { y: 0, scale: 1 },
        hover: { y: -6, scale: 1.01 },
      }}
      className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:shadow-primary/10 transition-shadow duration-300 relative overflow-hidden flex flex-col h-full"
    >
      <Link to={`/courses/${course.slug}`} className="flex flex-col h-full z-10 relative">
        <div className="flex justify-between items-start mb-4">
          <span className={`text-[10px] uppercase tracking-wider font-bold px-3 py-1 rounded-full border ${getCatColor(course.category)}`}>
            {course.category}
          </span>
          <span className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-md ${getDiffColor(course.difficulty)}`}>
            {course.difficulty}
          </span>
        </div>

        <h3 className="text-xl font-bold text-dark dark:text-white leading-tight mb-2">{course.name}</h3>
        
        <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mb-6">
          {course.description}
        </p>

        <div className="mt-auto space-y-4">
          {/* Properties */}
          <div className="flex flex-wrap items-center text-xs font-medium text-gray-500 dark:text-gray-400 gap-y-2">
            <div className="flex items-center mr-4">
              <Clock size={16} className="mr-1.5 opacity-70 text-primary" />
              ~{course.weeks} weeks
            </div>
            {course.prerequisites && course.prerequisites.length > 0 && (
              <div className="flex items-center text-gray-500 truncate mr-4">
                <Code2 size={16} className="mr-1.5 opacity-70" />
                <span className="truncate">Prereqs: {course.prerequisites.join(', ')}</span>
              </div>
            )}
          </div>

          {/* Popularity indicator */}
          <div className="flex items-center gap-3">
             <Flame size={16} className={course.popularity > 90 ? 'text-orange-500' : 'text-gray-400'} />
             <div className="h-1.5 flex-1 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full ${course.popularity > 90 ? 'bg-gradient-to-r from-orange-400 to-red-500' : 'bg-primary'}`} 
                  style={{ width: `${Math.max(10, course.popularity)}%` }} 
                />
             </div>
          </div>
        </div>

        {/* Hover CTA Button */}
        <motion.div
           variants={{
             rest: { y: 20, opacity: 0 },
             hover: { y: 0, opacity: 1 },
           }}
           transition={{ duration: 0.2 }}
           className="mt-6 -mx-1 -mb-1"
        >
          <div className="flex items-center justify-center w-full bg-primary text-white py-3 rounded-xl font-bold text-sm shadow-md">
             Start This Course
          </div>
        </motion.div>
      </Link>
    </motion.div>
  );
};

// --- Page ---
const CoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  
  const [activeTab, setActiveTab] = useState('All');
  const [diffFilters, setDiffFilters] = useState<string[]>([]);
  
  const [sortOption, setSortOption] = useState('popular');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      try {
        const { data } = await supabase.from('courses').select('*');
        if (data && data.length > 0) {
          setCourses(data);
        } else {
          setCourses(FALLBACK_COURSES);
        }
      } catch (err: any) {
        setCourses(FALLBACK_COURSES);
        useToastStore.getState().addToast(err.message || "Failed to load courses.", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  // Close sort dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter & Sort Logic
  const processedCourses = useMemo(() => {
    let result = [...courses];

    // Category
    if (activeTab !== 'All') {
      result = result.filter(c => c.category.toLowerCase() === activeTab.toLowerCase());
    }

    // Difficulty
    if (diffFilters.length > 0) {
      result = result.filter(c => diffFilters.includes(c.difficulty.toLowerCase()));
    }

    // Search
    if (debouncedSearch) {
      const term = debouncedSearch.toLowerCase();
      result = result.filter(c => 
        c.name.toLowerCase().includes(term) || 
        c.description.toLowerCase().includes(term)
      );
    }

    // Sort
    result.sort((a, b) => {
      if (sortOption === 'popular') return b.popularity - a.popularity;
      if (sortOption === 'shortest') return a.weeks - b.weeks;
      // newest
      if (a.created_at && b.created_at) {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return 0;
    });

    return result;
  }, [courses, activeTab, diffFilters, debouncedSearch, sortOption]);

  const toggleDiff = (level: string) => {
    setDiffFilters(prev => 
      prev.includes(level) ? prev.filter(f => f !== level) : [...prev, level]
    );
  };

  const clearFilters = () => {
    setDiffFilters([]);
    setSearchTerm('');
    setActiveTab('All');
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Helmet>
        <title>Professional Courses | Career Blueprint</title>
        <meta name="description" content="Browse our curated selection of AI-powered learning paths for high-demand careers." />
      </Helmet>
       <div className="flex flex-col mb-10">
         <motion.h1 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5 }}
           className="text-4xl md:text-5xl font-extrabold text-dark dark:text-white mb-4 tracking-tight"
         >
           Learning Courses
         </motion.h1>
         <motion.p
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5, delay: 0.1 }}
           className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mb-10"
         >
           Structured paths from beginner to job-ready.
         </motion.p>
         
         {/* Top Control Bar: Search & Category Tabs */}
         <motion.div 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5, delay: 0.2 }}
           className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-gray-100 dark:border-gray-800 pb-6"
         >
            {/* Category Tabs (Scrollable on mobile) */}
            <div className="flex-1 overflow-x-auto pb-2 -mb-2 hide-scrollbar">
               <div className="flex space-x-1 min-w-max px-1">
                 {CATEGORIES.map(cat => {
                   const isActive = activeTab === cat;
                   return (
                     <button
                       key={cat}
                       onClick={() => setActiveTab(cat)}
                       className={`relative px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${
                         isActive ? 'text-primary' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
                       }`}
                     >
                       {isActive && (
                         <motion.div 
                           layoutId="courseTab"
                           className="absolute inset-0 bg-primary/10 dark:bg-primary/20 rounded-full"
                           transition={{ type: "spring", stiffness: 300, damping: 30 }}
                         />
                       )}
                       <span className="relative z-10">{cat}</span>
                     </button>
                   );
                 })}
               </div>
            </div>

            {/* Search Bar */}
            <div className="relative w-full lg:max-w-xs shrink-0">
               <Search className="absolute left-3.5 top-3 text-gray-400 w-4 h-4 pointer-events-none" />
               <input
                 type="text"
                 placeholder="Search courses..."
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
                 className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full shadow-sm text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-dark dark:text-white"
               />
               <AnimatePresence>
                 {searchTerm && (
                   <motion.button
                     initial={{ opacity: 0, scale: 0.8 }}
                     animate={{ opacity: 1, scale: 1 }}
                     exit={{ opacity: 0, scale: 0.8 }}
                     onClick={() => setSearchTerm('')}
                     className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                   >
                     <X size={18} />
                   </motion.button>
                 )}
               </AnimatePresence>
            </div>
         </motion.div>
         
         {/* Bottom Control Bar: Difficulties & Sort */}
         <motion.div 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5, delay: 0.3 }}
           className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
         >
           <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-gray-500 mr-2">Difficulty:</span>
              {['beginner', 'intermediate', 'advanced'].map((lvl) => {
                 const isActive = diffFilters.includes(lvl);
                 return (
                   <button
                     key={lvl}
                     onClick={() => toggleDiff(lvl)}
                     className={`px-3 py-1.5 rounded-lg border text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] ${
                       isActive 
                        ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20' 
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                     }`}
                   >
                     {lvl}
                   </button>
                 );
              })}
           </div>

           <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-gray-500">
                {processedCourses.length} results
              </span>
              
              <div className="relative" ref={sortRef}>
                <button 
                  onClick={() => setIsSortOpen(!isSortOpen)}
                  className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-dark dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <span className="text-gray-500">Sort by:</span>
                  {SORT_OPTIONS.find(o => o.id === sortOption)?.label}
                  <ChevronDown size={16} className={`text-gray-400 transition-transform ${isSortOpen ? 'rotate-180' : ''}`} />
                </button>
                
                <AnimatePresence>
                  {isSortOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-xl shadow-gray-200/50 dark:shadow-none z-20 py-1 overflow-hidden"
                    >
                      {SORT_OPTIONS.map(opt => (
                        <button
                          key={opt.id}
                          onClick={() => { setSortOption(opt.id); setIsSortOpen(false); }}
                          className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                            sortOption === opt.id 
                              ? 'bg-primary/10 text-primary font-semibold' 
                              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
           </div>
         </motion.div>
       </div>

       {/* Loading State */}
       {loading && (
          <SkeletonGrid count={8}>
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 h-[340px]">
              <div className="flex justify-between mb-4">
                <Skeleton width="60px" height="24px" />
                <Skeleton width="80px" height="24px" />
              </div>
              <Skeleton width="80%" height="28px" className="mb-4 mt-2" />
              <div className="space-y-2 mb-6">
                <Skeleton />
                <Skeleton width="90%" />
              </div>
              <div className="mt-auto pt-6 space-y-4">
                <Skeleton width="120px" height="16px" />
                <Skeleton height="6px" className="rounded-full" />
              </div>
            </div>
          </SkeletonGrid>
       )}

       {/* Data State */}
       {!loading && (
         <motion.div layout className="min-h-[40vh]">
           <AnimatePresence mode="popLayout">
             {processedCourses.length > 0 ? (
               <motion.div 
                 layout
                 className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
               >
                 {processedCourses.map((course, idx) => (
                   <motion.div
                     layout
                     key={course.id}
                     initial={{ opacity: 0, y: 30 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, scale: 0.95 }}
                     transition={{ duration: 0.4, delay: idx * 0.05 }}
                     className="h-full"
                   >
                     <CourseCard course={course} />
                   </motion.div>
                 ))}
               </motion.div>
             ) : (
               <motion.div
                 layout
                 initial={{ opacity: 0, scale: 0.95 }}
                 animate={{ opacity: 1, scale: 1 }}
                 exit={{ opacity: 0, scale: 0.95 }}
                 className="flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-800 border-dashed"
               >
                 <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 text-gray-400">
                    <AlertCircle size={40} />
                 </div>
                 <h3 className="text-2xl font-bold text-dark dark:text-white mb-3">No courses found</h3>
                 <p className="text-gray-500 max-w-sm text-center mb-8">
                   Try adjusting your search terms or relaxing your difficulty filters.
                 </p>
                 <button 
                   onClick={clearFilters}
                   className="px-8 py-3.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-primary hover:text-primary text-dark dark:text-white rounded-xl font-bold shadow-sm transition-all active:scale-[0.98]"
                 >
                   Clear all filters
                 </button>
               </motion.div>
             )}
           </AnimatePresence>
         </motion.div>
       )}
    </div>
  );
};

export default CoursesPage;
