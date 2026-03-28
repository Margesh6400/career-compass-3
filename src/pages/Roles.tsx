import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Search, X, Briefcase, TrendingUp, DollarSign, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Helmet } from 'react-helmet-async';
import Skeleton, { SkeletonGrid } from '../components/Skeleton';
import { useToastStore } from '../store/toastStore';

// --- Types ---
export interface Role {
  id: string | number;
  slug: string;
  name: string;
  description: string;
  type: 'Internship' | 'Junior' | 'Mid' | 'Senior' | string;
  demand: 'High' | 'Medium' | 'Low' | string;
  salary_range?: string;
  skills: string[];
  roadmap_json?: any;
}

// --- Fallback Data ---
export const FALLBACK_ROLES: Role[] = [
  { 
    id: '1', slug: 'frontend-developer', name: 'Frontend Developer', type: 'Junior',
    demand: 'High', salary_range: '$70k - $110k',
    description: 'Build user-facing features, optimize applications for maximum speed, and ensure cross-platform compatibility.',
    skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Tailwind', 'Git', 'TypeScript']
  },
  { 
    id: '2', slug: 'backend-engineer', name: 'Backend Engineer', type: 'Mid',
    demand: 'High', salary_range: '$100k - $150k',
    description: 'Design and implement server-side logic, integrate APIs, and optimize database architectures.',
    skills: ['Node.js', 'Python', 'SQL', 'REST APIs', 'Docker', 'AWS', 'Redis']
  },
  { 
    id: '3', slug: 'devops-engineer', name: 'DevOps Engineer', type: 'Senior',
    demand: 'High', salary_range: '$130k - $180k',
    description: 'Bridge software development and operations. Automate CI/CD pipelines and manage scalable cloud infrastructure.',
    skills: ['Linux', 'Kubernetes', 'Terraform', 'CI/CD', 'AWS', 'Python', 'Monitoring']
  },
  { 
    id: '4', slug: 'data-scientist', name: 'Data Scientist', type: 'Mid',
    demand: 'Medium', salary_range: '$110k - $160k',
    description: 'Analyze complex data sets to identify trends, build predictive models, and drive strategic business decisions.',
    skills: ['Python', 'SQL', 'Pandas', 'Machine Learning', 'Statistics', 'Tableau']
  },
  { 
    id: '5', slug: 'ai-researcher', name: 'AI/ML Engineer', type: 'Mid',
    demand: 'High', salary_range: '$130k - $190k',
    description: 'Develop machine learning models and artificial intelligence systems to solve complex technical problems.',
    skills: ['Python', 'PyTorch', 'TensorFlow', 'Deep Learning', 'NLP', 'Math']
  },
  { 
    id: '6', slug: 'mobile-developer', name: 'Mobile Developer', type: 'Junior',
    demand: 'Medium', salary_range: '$80k - $120k',
    description: 'Create native and cross-platform applications for iOS and Android devices.',
    skills: ['Swift', 'Kotlin', 'React Native', 'UI/UX', 'API Integration']
  },
  { 
    id: '7', slug: 'cloud-architect', name: 'Cloud Architect', type: 'Senior',
    demand: 'High', salary_range: '$150k - $220k',
    description: 'Oversee a company\'s cloud computing strategy, including cloud adoption, application design, and management.',
    skills: ['AWS', 'Azure', 'GCP', 'System Design', 'Security', 'Networking']
  },
  { 
    id: '8', slug: 'ui-ux-designer', name: 'UI/UX Designer', type: 'Junior',
    demand: 'Low', salary_range: '$65k - $95k',
    description: 'Design intuitive, user-centric interfaces and experiences for web and mobile products.',
    skills: ['Figma', 'Wireframing', 'Prototyping', 'User Research', 'CSS']
  },
];

const TYPES = ['All', 'Internship', 'Junior', 'Mid', 'Senior'];
const DEMANDS = ['All', 'High', 'Medium', 'Low'];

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

const RoleCard = ({ role }: { role: Role }) => {
  const getDemandColor = (demand: string) => {
    if (!demand) return 'bg-gray-400 text-gray-700';
    switch(demand.toLowerCase()) {
      case 'high': return 'bg-green-500 text-green-700 dark:text-green-400';
      case 'medium': return 'bg-yellow-400 text-yellow-700 dark:text-yellow-400';
      case 'low': return 'bg-red-400 text-red-700 dark:text-red-400';
      default: return 'bg-gray-400 text-gray-700';
    }
  };

  const getTypeBadge = (type: string) => {
    if (!type) return 'bg-gray-100 text-gray-700';
    switch(type.toLowerCase()) {
      case 'internship': return 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400';
      case 'junior': return 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400';
      case 'mid': return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400';
      case 'senior': return 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <motion.div
      layout
      className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 relative overflow-hidden flex flex-col h-full group"
    >
      {/* Left accent border strictly colored by demand */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${getDemandColor(role.demand).split(' ')[0]}`} />

      <div className="p-6 md:p-8 flex flex-col h-full pl-8 md:pl-10 relative z-10">
        <Link to={`/roles/${role.slug}`} className="flex flex-col h-full">
          <div className="flex justify-between items-start mb-4">
            <span className={`text-[10px] sm:text-xs uppercase font-bold px-3 py-1.5 rounded-md ${getTypeBadge(role.type)}`}>
              {role.type}
            </span>
            
            <div className={`flex items-center text-xs font-bold px-2 py-1 rounded border ${
               role.demand?.toLowerCase() === 'high' ? 'border-green-200 bg-green-50 dark:bg-green-500/10 dark:border-green-500/20 ' + getDemandColor(role.demand).split(' ')[1] : 
               role.demand?.toLowerCase() === 'medium' ? 'border-yellow-200 bg-yellow-50 dark:bg-yellow-500/10 dark:border-yellow-500/20 ' + getDemandColor(role.demand).split(' ')[1] : 
               'border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/20 ' + getDemandColor(role.demand).split(' ')[1]
            }`}>
              <TrendingUp size={14} className="mr-1.5" />
              {role.demand || 'Common'} Demand
            </div>
          </div>

          <h3 className="text-2xl font-bold text-dark dark:text-white leading-tight mb-3 group-hover:text-primary transition-colors">
            {role.name}
          </h3>
          
          <p className="text-gray-600 dark:text-gray-400 text-sm mb-6 flex-1">
            {role.description}
          </p>

          <div className="mt-auto">
            {/* Skills */}
            <div className="mb-5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Required Skills</p>
              <div className="flex flex-wrap gap-2">
                {role.skills.slice(0, 5).map(skill => (
                  <span key={skill} className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-xs px-2.5 py-1 rounded-lg border border-gray-100 dark:border-gray-700">
                    {skill}
                  </span>
                ))}
                {role.skills.length > 5 && (
                  <span className="bg-gray-50 dark:bg-gray-800 text-gray-400 text-xs px-2 py-1 rounded-lg border border-gray-100 dark:border-gray-700">
                    +{role.skills.length - 5}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 dark:border-gray-800 pt-5">
              <div className="flex items-center text-gray-500 dark:text-gray-400 font-medium text-sm">
                <DollarSign size={16} className="text-emerald-500 mr-1" />
                {role.salary_range || "varies"}
              </div>
              
              <div className="flex items-center text-primary font-semibold text-sm group-hover:translate-x-1 transition-transform">
                View Roadmap
                <ArrowRight size={16} className="ml-1" />
              </div>
            </div>
          </div>
        </Link>
      </div>
    </motion.div>
  );
};

// --- Page ---
const RolesPage: React.FC = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  
  const [activeType, setActiveType] = useState('All');
  const [activeDemand, setActiveDemand] = useState('All');

  useEffect(() => {
    const fetchRoles = async () => {
      setLoading(true);
      try {
        const { data } = await supabase.from('roles').select('*');
        if (data && data.length > 0) {
          const formatted = data.map(item => ({
             ...item,
             skills: typeof item.skills === 'string' ? JSON.parse(item.skills) : (item.skills || [])
          }));
          setRoles(formatted);
        } else {
          setRoles(FALLBACK_ROLES);
        }
      } catch (err: any) {
        setRoles(FALLBACK_ROLES);
        useToastStore.getState().addToast(err.message || "Failed to load roles.", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchRoles();
  }, []);

  const processedRoles = useMemo(() => {
    let result = [...roles];

    if (activeType !== 'All') {
      result = result.filter(r => r.type?.toLowerCase() === activeType.toLowerCase());
    }

    if (activeDemand !== 'All') {
      result = result.filter(r => r.demand?.toLowerCase() === activeDemand.toLowerCase());
    }

    if (debouncedSearch) {
      const term = debouncedSearch.toLowerCase();
      result = result.filter(r => 
        r.name.toLowerCase().includes(term) || 
        r.skills.some(skill => skill.toLowerCase().includes(term))
      );
    }

    return result;
  }, [roles, activeType, activeDemand, debouncedSearch]);

  const clearFilters = () => {
    setActiveType('All');
    setActiveDemand('All');
    setSearchTerm('');
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Helmet>
        <title>Career Roles & Roadmaps | Career Blueprint</title>
        <meta name="description" content="Explore high-demand tech roles and follow step-by-step career roadmaps." />
      </Helmet>
       <div className="flex flex-col mb-10">
         <motion.h1 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5 }}
           className="text-4xl md:text-5xl font-extrabold text-dark dark:text-white mb-4 tracking-tight"
         >
           Career Roles
         </motion.h1>
         <motion.p
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5, delay: 0.1 }}
           className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mb-10"
         >
           Complete roadmaps from learning to landing the job.
         </motion.p>
         
         {/* Top Control Bar */}
         <motion.div 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.5, delay: 0.2 }}
           className="flex flex-col gap-6"
         >
            {/* Search */}
            <div className="relative w-full max-w-md">
               <Search className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 pointer-events-none" />
               <input
                 type="text"
                 placeholder="Search by role name or skill (e.g. 'React')..."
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

            {/* Filters Row */}
            <div className="flex flex-col sm:flex-row gap-6 sm:items-center border-b border-gray-100 dark:border-gray-800 pb-6">
              <div className="flex items-center gap-3 overflow-x-auto hide-scrollbar pb-1">
                <span className="text-sm font-semibold text-gray-500 uppercase tracking-widest hidden sm:block shrink-0">Level</span>
                {TYPES.map(type => (
                  <button
                    key={type}
                    onClick={() => setActiveType(type)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all shrink-0 ${
                      activeType === type 
                        ? 'bg-dark text-white dark:bg-white dark:text-dark shadow-md' 
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="hidden sm:block w-px h-8 bg-gray-200 dark:bg-gray-700 shrink-0" />

              <div className="flex items-center gap-3 overflow-x-auto hide-scrollbar pb-1">
                <span className="text-sm font-semibold text-gray-500 uppercase tracking-widest hidden sm:block shrink-0">Demand</span>
                {DEMANDS.map(d => (
                  <button
                    key={d}
                    onClick={() => setActiveDemand(d)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all shrink-0 ${
                      activeDemand === d 
                        ? 'bg-primary text-white shadow-md shadow-primary/20' 
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-primary/50'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
         </motion.div>
         
         <div className="mt-8 flex items-center justify-between">
           <AnimatePresence mode="wait">
             <motion.p 
               key="results-count"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="text-gray-500 font-medium"
             >
               Showing <span className="text-dark dark:text-white font-bold">{processedRoles.length}</span> of {roles.length} roles
             </motion.p>
           </AnimatePresence>
         </div>
       </div>

       {loading && (
          <SkeletonGrid count={4}>
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-8 h-[340px]">
              <div className="flex justify-between mb-4">
                <Skeleton width="60px" height="24px" />
                <Skeleton width="80px" height="24px" />
              </div>
              <Skeleton width="70%" height="32px" className="mb-4 mt-2" />
              <div className="space-y-2 mb-10">
                <Skeleton />
                <Skeleton width="90%" />
              </div>
              <div className="mt-auto">
                <Skeleton width="100px" height="12px" className="mb-4" />
                <div className="flex gap-2">
                  <Skeleton width="60px" height="24px" />
                  <Skeleton width="60px" height="24px" />
                  <Skeleton width="60px" height="24px" />
                </div>
              </div>
            </div>
          </SkeletonGrid>
       )}

       {!loading && (
         <motion.div layout className="min-h-[40vh] pb-20">
           <AnimatePresence mode="popLayout">
             {processedRoles.length > 0 ? (
               <motion.div 
                 layout
                 className="grid grid-cols-1 md:grid-cols-2 gap-6"
               >
                 {processedRoles.map((role, idx) => (
                   <motion.div
                     layout
                     key={role.id}
                     initial={{ opacity: 0, y: 30 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, scale: 0.95 }}
                     transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3) }}
                   >
                     <RoleCard role={role} />
                   </motion.div>
                 ))}
               </motion.div>
             ) : (
               <motion.div
                 layout
                 initial={{ opacity: 0, scale: 0.95 }}
                 animate={{ opacity: 1, scale: 1 }}
                 exit={{ opacity: 0, scale: 0.95 }}
                 className="flex flex-col items-center justify-center py-24 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-800 border-dashed"
               >
                 <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 text-gray-400">
                    <Briefcase size={40} />
                 </div>
                 <h3 className="text-2xl font-bold text-dark dark:text-white mb-3">No roles matches found</h3>
                 <p className="text-gray-500 max-w-sm text-center mb-8">
                   Try adjusting your filters or searching for something else.
                 </p>
                 <button 
                   onClick={clearFilters}
                   className="px-8 py-3.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-primary text-dark dark:text-white rounded-xl font-bold shadow-sm transition-all active:scale-[0.98]"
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

export default RolesPage;
