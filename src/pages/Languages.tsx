import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Helmet } from 'react-helmet-async';
import Skeleton, { SkeletonGrid } from '../components/Skeleton';
import { useToastStore } from '../store/toastStore';

// --- Types ---
export interface Language {
  id: string | number;
  slug: string;
  name: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | string;
  tags: string[];
  icon_url?: string;
}

// --- Fallback Data ---
const FALLBACK_LANGUAGES: Language[] = [
  { id: '1', slug: 'javascript', name: 'JavaScript', difficulty: 'Beginner', tags: ['Web', 'Frontend', 'Backend'], description: 'The programming language of the Web. Essential for front-end development.' },
  { id: '2', slug: 'python', name: 'Python', difficulty: 'Beginner', tags: ['Data Science', 'AI', 'Backend'], description: 'A versatile, easy-to-read language perfect for data, AI, and backend.' },
  { id: '3', slug: 'rust', name: 'Rust', difficulty: 'Advanced', tags: ['Systems', 'Performance'], description: 'A language empowering everyone to build reliable and efficient software.' },
  { id: '4', slug: 'go', name: 'Go', difficulty: 'Intermediate', tags: ['Backend', 'Cloud'], description: 'An open source programming language that makes it simple to build secure, scalable systems.' },
  { id: '5', slug: 'java', name: 'Java', difficulty: 'Intermediate', tags: ['Enterprise', 'Backend', 'Mobile'], description: 'A high-level, class-based, object-oriented programming language designed for enterprise.' },
  { id: '6', slug: 'csharp', name: 'C#', difficulty: 'Intermediate', tags: ['Enterprise', 'Game Dev'], description: 'A modern, object-oriented, and type-safe programming language developed by Microsoft.' },
  { id: '7', slug: 'cpp', name: 'C++', difficulty: 'Advanced', tags: ['Systems', 'Game Dev', 'Performance'], description: 'A cross-platform language that can be used to create high-performance applications.' },
  { id: '8', slug: 'typescript', name: 'TypeScript', difficulty: 'Intermediate', tags: ['Web', 'Frontend', 'Enterprise'], description: 'A strongly typed programming language that builds on JavaScript.' },
];

// --- Helpers ---
const getDifficultyColor = (level: string) => {
  switch (level.toLowerCase()) {
    case 'beginner': return 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 border-green-200 dark:border-green-500/30';
    case 'intermediate': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400 border-yellow-200 dark:border-yellow-500/30';
    case 'advanced': return 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30';
    default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700';
  }
};

const getIconColor = (name: string) => {
  const colors = [
    'bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 
    'bg-pink-500', 'bg-rose-500', 'bg-orange-500', 
    'bg-yellow-500', 'bg-teal-500', 'bg-cyan-500'
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
};

// --- Custom Hook: Debounce ---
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

// --- Components ---
const LanguageCard = ({ lang }: { lang: Language }) => {
  return (
    <motion.div
      layout
      whileHover={{ y: -4 }}
      className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:shadow-primary/10 transition-shadow duration-300"
    >
      <Link to={`/languages/${lang.slug}`} className="block h-full flex flex-col">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-4">
            {lang.icon_url ? (
              <img src={lang.icon_url} alt={lang.name} className="w-12 h-12 rounded-xl object-contain drop-shadow-sm" />
            ) : (
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-md ${getIconColor(lang.name)}`}>
                {lang.name.charAt(0)}
              </div>
            )}
            <div>
              <h3 className="text-xl font-bold text-dark dark:text-white leading-none">{lang.name}</h3>
            </div>
          </div>
        </div>

        <div className="mb-4">
           <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getDifficultyColor(lang.difficulty)}`}>
             {lang.difficulty}
           </span>
        </div>

        <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mb-6 flex-1">
          {lang.description}
        </p>

        <div className="flex flex-wrap gap-2 mt-auto">
          {lang.tags.slice(0, 3).map(tag => (
            <span key={tag} className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs px-2.5 py-1 rounded-lg border border-gray-100 dark:border-gray-700">
              {tag}
            </span>
          ))}
          {lang.tags.length > 3 && (
            <span className="bg-gray-50 dark:bg-gray-800 text-gray-400 text-xs px-2 py-1 rounded-lg border border-gray-100 dark:border-gray-700">
              +{lang.tags.length - 3}
            </span>
          )}
        </div>
      </Link>
    </motion.div>
  );
};

// Handled by shared Skeleton component

// --- Page ---
const LanguagesPage: React.FC = () => {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  
  // Filter state
  const [filters, setFilters] = useState<string[]>([]);
  
  // Fetch from Supabase
  useEffect(() => {
    const fetchLangs = async () => {
      setLoading(true);
      try {
        const { data } = await supabase.from('languages').select('*');
        if (data && data.length > 0) {
          // Parse JSON/Arrays string to array if necessary, based on schema
          const formattedData = data.map(item => ({
             ...item,
             tags: typeof item.tags === 'string' ? JSON.parse(item.tags) : (item.tags || [])
          }));
          setLanguages(formattedData);
        } else {
          setLanguages(FALLBACK_LANGUAGES);
        }
      } catch (err: any) {
        setLanguages(FALLBACK_LANGUAGES);
        useToastStore.getState().addToast(err.message || "Failed to load languages.", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchLangs();
  }, []);

  // Filtering Logic
  const filteredLanguages = useMemo(() => {
    return languages.filter(lang => {
      // 1. Tag / Difficulty filter
      let passesFilter = true;
      if (filters.length > 0) {
         passesFilter = filters.includes(lang.difficulty.toLowerCase());
      }
      
      // 2. Search filter
      let passesSearch = true;
      if (debouncedSearch) {
        const term = debouncedSearch.toLowerCase();
        passesSearch = 
          lang.name.toLowerCase().includes(term) || 
          lang.tags.some(tag => tag.toLowerCase().includes(term));
      }
      
      return passesFilter && passesSearch;
    });
  }, [languages, debouncedSearch, filters]);

  const toggleFilter = (level: string) => {
    setFilters(prev => 
      prev.includes(level) ? prev.filter(f => f !== level) : [...prev, level]
    );
  };

  const clearFilters = () => {
    setFilters([]);
    setSearchTerm('');
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Helmet>
        <title>Programming Languages | Career Blueprint</title>
        <meta name="description" content="Discover and learn the most popular programming languages for your career." />
      </Helmet>
       <div className="flex flex-col mb-10">
         <motion.h1 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5 }}
           className="text-4xl md:text-5xl font-extrabold text-dark dark:text-white mb-6 tracking-tight"
         >
           Programming Languages
         </motion.h1>
         <motion.p
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5, delay: 0.1 }}
           className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mb-10"
         >
           Browse the most in-demand technologies. Filter by your skill level or search by specific domains to tailor your next learning path.
         </motion.p>
         
         <motion.div 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5, delay: 0.2 }}
           className="flex flex-col md:flex-row md:items-center gap-4 border-b border-gray-100 dark:border-gray-800 pb-8"
         >
           {/* Search Bar */}
           <div className="relative w-full md:max-w-md">
             <Search className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 pointer-events-none" />
             <input
               type="text"
               placeholder="Search by name 'Python' or tag 'AI'..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="w-full pl-11 pr-10 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-dark dark:text-white"
             />
             <AnimatePresence>
               {searchTerm && (
                 <motion.button
                   initial={{ opacity: 0, scale: 0.8 }}
                   animate={{ opacity: 1, scale: 1 }}
                   exit={{ opacity: 0, scale: 0.8 }}
                   onClick={() => setSearchTerm('')}
                   className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                 >
                   <X size={20} />
                 </motion.button>
               )}
             </AnimatePresence>
           </div>
           
           {/* Filters */}
           <div className="flex flex-wrap items-center gap-2">
              {['beginner', 'intermediate', 'advanced'].map((lvl) => {
                 const isActive = filters.includes(lvl);
                 return (
                   <button
                     key={lvl}
                     onClick={() => toggleFilter(lvl)}
                     className={`px-4 py-2 rounded-xl border text-sm font-medium capitalize transition-all active:scale-[0.98] ${
                       isActive 
                        ? 'bg-primary text-white border-primary shadow-md shadow-primary/20' 
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-primary/50 hover:bg-primary/5'
                     }`}
                   >
                     {lvl}
                   </button>
                 );
              })}
           </div>
         </motion.div>
         
         <div className="mt-6 flex items-center justify-between">
           <AnimatePresence mode="wait">
             <motion.p 
               key="results-count"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="text-gray-500 font-medium"
             >
               Showing <span className="text-dark dark:text-white font-bold">{filteredLanguages.length}</span> of {languages.length} languages
             </motion.p>
           </AnimatePresence>
         </div>
       </div>

       {/* Loading State */}
       {loading && (
          <SkeletonGrid count={8}>
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 h-64">
              <div className="flex space-x-4 mb-5">
                <Skeleton variant="circle" width="48px" height="48px" />
                <div className="flex-1 space-y-2 py-2">
                  <Skeleton width="60%" />
                </div>
              </div>
              <Skeleton width="40%" height="20px" className="mb-4" />
              <div className="space-y-2 mb-6">
                <Skeleton />
                <Skeleton width="80%" />
              </div>
              <div className="flex gap-2">
                <Skeleton width="60px" height="24px" />
                <Skeleton width="60px" height="24px" />
              </div>
            </div>
          </SkeletonGrid>
       )}

       {/* Data State */}
       {!loading && (
         <motion.div layout className="min-h-[40vh]">
           <AnimatePresence mode="popLayout">
             {filteredLanguages.length > 0 ? (
               <motion.div 
                 layout
                 className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
               >
                 {filteredLanguages.map((lang, idx) => (
                   <motion.div
                     layout
                     key={lang.id}
                     initial={{ opacity: 0, y: 30 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -20, scale: 0.95 }}
                     transition={{ duration: 0.4, delay: idx * 0.05 }}
                   >
                     <LanguageCard lang={lang} />
                   </motion.div>
                 ))}
               </motion.div>
             ) : (
               <motion.div
                 layout
                 initial={{ opacity: 0, scale: 0.95 }}
                 animate={{ opacity: 1, scale: 1 }}
                 exit={{ opacity: 0, scale: 0.95 }}
                 className="flex flex-col items-center justify-center py-20 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-800 border-dashed"
               >
                 <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 text-gray-400">
                    <AlertCircle size={40} />
                 </div>
                 <h3 className="text-xl font-bold text-dark dark:text-white mb-2">No languages found</h3>
                 <p className="text-gray-500 max-w-sm text-center mb-6">
                   We couldn't find any programming languages matching your strict filters.
                 </p>
                 <button 
                   onClick={clearFilters}
                   className="px-6 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-primary text-dark dark:text-white rounded-xl font-medium shadow-sm transition-all"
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

export default LanguagesPage;
