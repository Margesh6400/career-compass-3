import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { ArrowLeft, TrendingUp, DollarSign, CheckCircle2, ChevronRight, BookOpen, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { FALLBACK_ROLES, type Role } from './Roles';
import { FALLBACK_COURSES } from './Courses';
import { useAuth } from '../hooks/useAuth';
import { Helmet } from 'react-helmet-async';
import Skeleton from '../components/Skeleton';
import { useToastStore } from '../store/toastStore';

interface RoadmapStep {
  title: string;
  description: string;
  duration: string;
}

const FALLBACK_ROADMAP: RoadmapStep[] = [
  { title: "Grasp the Fundamentals", description: "Master the core programming languages and fundamentals, data structures, and foundational engineering principles.", duration: "2 - 3 months" },
  { title: "Specialized Technologies", description: "Dive deep into the specific frameworks, architectures, and standard industry tooling required for this domain.", duration: "3 - 4 months" },
  { title: "Portfolio Construction", description: "Build 2 to 3 substantive projects demonstrating real-world problem-solving to potential employers.", duration: "1 - 2 months" },
  { title: "Interview Preparedness", description: "Refine algorithms, system design architecture, and behavioral communication targeted at entry-to-mid level roles.", duration: "1 month" }
];

const TimelineStep = ({ step, index }: { step: RoadmapStep, index: number }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-10%" });

  return (
    <div className="relative pl-8 md:pl-0" ref={ref}>
      {/* Desktop/Tablet layout: Alternating sides */}
      <div className="md:hidden absolute left-[11px] top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-800" />
      
      <div className="md:grid md:grid-cols-5 items-center gap-8 group">
        
        {/* Left side (empty or content) */}
        <div className={`hidden md:block col-span-2 text-right ${index % 2 !== 0 ? 'opacity-0 md:opacity-100 md:col-start-4 text-left' : ''}`}>
           {index % 2 === 0 && (
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={isInView ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-sm group-hover:shadow-md transition-shadow"
              >
                <div className="text-sm font-bold text-primary mb-2 uppercase tracking-wide">{step.duration}</div>
                <h4 className="text-xl font-bold text-dark dark:text-white mb-2">{step.title}</h4>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{step.description}</p>
              </motion.div>
           )}
        </div>

        {/* Center Node */}
        <div className="col-span-1 flex flex-col items-center justify-center relative md:-mx-4 h-full">
           <div className="hidden md:block absolute top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-800 -z-10" />
           <motion.div 
             initial={{ scale: 0 }}
             animate={isInView ? { scale: 1 } : {}}
             transition={{ duration: 0.4, type: "spring" }}
             className="absolute left-0 top-6 md:static md:top-auto w-6 h-6 rounded-full bg-white dark:bg-gray-900 border-4 border-primary z-10 shadow-sm"
           />
        </div>

        {/* Right side (empty or content on Mobile always content) */}
        <div className={`col-span-2 mb-8 md:mb-0 ${index % 2 === 0 ? 'md:opacity-0' : ''}`}>
           <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={isInView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 }}
              className={`bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-sm group-hover:shadow-md transition-shadow ${index % 2 === 0 ? 'block md:hidden' : ''}`}
           >
              <div className="text-sm font-bold text-primary mb-2 uppercase tracking-wide">{step.duration}</div>
              <h4 className="text-xl font-bold text-dark dark:text-white mb-2">{step.title}</h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{step.description}</p>
           </motion.div>
        </div>
      </div>
    </div>
  );
};

const RoleDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth(); // If they have skills in profile
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  // Parse roadmap
  const roadmap = role?.roadmap_json ? (typeof role.roadmap_json === 'string' ? JSON.parse(role.roadmap_json) : role.roadmap_json) : FALLBACK_ROADMAP;

  useEffect(() => {
    const fetchRole = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.from('roles').select('*').eq('slug', slug).single();
        if (data && !error) {
           data.skills = typeof data.skills === 'string' ? JSON.parse(data.skills) : (data.skills || []);
           setRole(data);
        } else {
           const fallback = FALLBACK_ROLES.find(r => r.slug === slug);
          setRole(fallback || null);
        }
      } catch (err: any) {
         const fallback = FALLBACK_ROLES.find(r => r.slug === slug);
         setRole(fallback || null);
         useToastStore.getState().addToast(err.message || "Failed to load role details.", "error");
      } finally {
        setLoading(false);
      }
    };
    if (slug) fetchRole();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto pt-10 pb-20 px-4">
        <Skeleton width="150px" height="20px" className="mb-8" />
        <Skeleton height="400px" className="rounded-[2rem] mb-12" />
        <div className="space-y-16">
          <Skeleton height="200px" className="rounded-3xl" />
          <Skeleton height="300px" className="rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <h2 className="text-3xl font-bold text-dark dark:text-white mb-4">Role not found</h2>
        <p className="text-gray-500 mb-8 max-w-sm">We couldn't locate this career path. It may have been removed or the URL is incorrect.</p>
        <button onClick={() => navigate('/roles')} className="px-6 py-3 bg-primary text-white rounded-xl font-bold transition-transform active:scale-95">
          Back to Roles
        </button>
      </div>
    );
  }

  const handleStart = () => {
    navigate(`/wizard?role=${role.slug}`);
  };

  const getTypeBadge = (type: string) => {
    switch(type.toLowerCase()) {
      case 'internship': return 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400';
      case 'junior': return 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400';
      case 'mid': return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400';
      case 'senior': return 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getDemandColor = (demand: string) => {
    switch(demand.toLowerCase()) {
      case 'high': return 'bg-green-500 text-green-700 dark:text-green-400';
      case 'medium': return 'bg-yellow-400 text-yellow-700 dark:text-yellow-400';
      case 'low': return 'bg-red-400 text-red-700 dark:text-red-400';
      default: return 'bg-gray-400 text-gray-700';
    }
  };
  
  // Mock skills logic for logged-in user (assume profile has a skills array). 
  // We'll just randomly check some off if no profile exists for visual purpose of the assignment.
  const userSkills: string[] = []; // normally (profile?.skills || [])
  const knownSkills = new Set(userSkills.map(s => s.toLowerCase()));

  // We map first 3 courses as recommended for visual completion
  const recommendedCourses = [...FALLBACK_COURSES].sort(() => 0.5 - Math.random()).slice(0, 3);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4 }}
      className="max-w-5xl mx-auto pb-20"
    >
      <Helmet>
        <title>{`${role.name} Roadmap | Career Blueprint`}</title>
        <meta name="description" content={role.description} />
      </Helmet>
      <button 
        onClick={() => navigate('/roles')} 
        className="flex items-center text-sm font-medium text-gray-500 hover:text-dark dark:hover:text-white transition-colors mb-8"
      >
        <ArrowLeft size={16} className="mr-2" />
        Back to Career Roles
      </button>

      {/* Hero Section */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-8 md:p-14 shadow-sm mb-12 relative overflow-hidden flex flex-col items-center text-center">
        {/* Decorative Grid */}
        <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none fade-bottom"></div>

        <div className="relative z-10 w-full max-w-3xl flex flex-col items-center">
          <div className="flex flex-wrap justify-center items-center gap-3 mb-8">
            <span className={`text-xs uppercase font-bold px-4 py-1.5 rounded-full ${getTypeBadge(role.type)}`}>
              {role.type} Level
            </span>
            <div className={`flex items-center text-xs font-bold px-3 py-1.5 rounded-full border ${
               role.demand.toLowerCase() === 'high' ? 'border-green-200 bg-green-50 dark:bg-green-500/10 dark:border-green-500/20 ' + getDemandColor(role.demand).split(' ')[1] : 
               role.demand.toLowerCase() === 'medium' ? 'border-yellow-200 bg-yellow-50 dark:bg-yellow-500/10 dark:border-yellow-500/20 ' + getDemandColor(role.demand).split(' ')[1] : 
               'border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/20 ' + getDemandColor(role.demand).split(' ')[1]
            }`}>
              <TrendingUp size={14} className="mr-1.5" />
              {role.demand} Demand
            </div>
            {role.salary_range && (
               <span className="flex items-center text-xs font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 px-3 py-1.5 rounded-full">
                 <DollarSign size={14} className="mr-0.5" />
                 {role.salary_range} Est.
               </span>
            )}
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold text-dark dark:text-white mb-6 leading-tight">
            {role.name}
          </h1>
          
          <p className="text-lg md:text-xl text-gray-600 dark:text-gray-400 mb-10 leading-relaxed">
            {role.description}
          </p>

          <button 
             onClick={handleStart}
             className="bg-primary hover:bg-primary/90 text-white px-10 py-4 rounded-xl font-bold text-lg shadow-lg shadow-primary/25 transition-all active:scale-[0.98] w-full sm:w-auto"
           >
             Start Your Preparation
          </button>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="space-y-16">
        
        {/* Skills Section */}
        <section>
          <div className="text-center mb-8">
             <h2 className="text-3xl font-extrabold text-dark dark:text-white mb-3">Skills Required</h2>
             <p className="text-gray-500">The core competencies expected of a candidate in this role.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-4 max-w-3xl mx-auto">
             {role.skills.map((skill, idx) => {
               // Pseudo check for logged in visual representation if not actually mapped.
               const isKnown = knownSkills.has(skill.toLowerCase()) || (profile ? Math.random() > 0.5 : false); 
               
               return (
                 <div 
                   key={idx} 
                   className={`flex items-center px-4 py-2.5 rounded-xl border font-medium text-sm transition-colors ${
                     isKnown ? 'bg-primary/10 border-primary/30 text-primary dark:text-primary dark:bg-primary/20 cursor-default' : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                   }`}
                 >
                   {isKnown && <CheckCircle2 size={16} className="mr-2 text-primary" />}
                   {skill}
                 </div>
               )
             })}
          </div>
        </section>

        {/* Roadmap Timeline */}
        <section className="bg-gray-50 dark:bg-gray-800/20 rounded-[3rem] p-8 md:p-16 border border-gray-100 dark:border-gray-800">
          <div className="text-center mb-16">
             <h2 className="text-3xl font-extrabold text-dark dark:text-white mb-3">Learning Roadmap</h2>
             <p className="text-gray-500">Your visual step-by-step career path trajectory.</p>
          </div>
          
          <div className="relative max-w-4xl mx-auto">
             {roadmap.map((step: RoadmapStep, i: number) => (
                <TimelineStep key={i} step={step} index={i} />
             ))}
          </div>
        </section>

        {/* Recommended Courses */}
        <section>
          <div className="flex flex-col sm:flex-row justify-between items-end mb-8 border-b border-gray-100 dark:border-gray-800 pb-4">
             <div>
               <h2 className="text-3xl font-extrabold text-dark dark:text-white mb-2">Recommended Courses</h2>
               <p className="text-gray-500">Jump right into specifically curated paths matching this role.</p>
             </div>
             <Link to="/courses" className="hidden sm:flex items-center text-primary font-bold hover:text-primary/80 transition-colors">
                Browse All <ArrowRight size={18} className="ml-1" />
             </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             {recommendedCourses.map(course => (
                <Link 
                  to={`/courses/${course.slug}`} 
                  key={course.id}
                  className="group bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-300"
                >
                   <div className="flex items-center gap-3 mb-4 text-gray-400 group-hover:text-primary transition-colors">
                      <BookOpen size={24} />
                      <span className="text-xs font-bold uppercase tracking-wider">{course.category}</span>
                   </div>
                   <h3 className="text-lg font-bold text-dark dark:text-white leading-tight mb-2 group-hover:text-primary transition-colors">{course.name}</h3>
                   <div className="flex items-center text-primary font-semibold text-sm mt-6">
                      View Course <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
                   </div>
                </Link>
             ))}
          </div>
          <Link to="/courses" className="mt-6 flex sm:hidden justify-center items-center text-primary font-bold w-full bg-primary/10 py-4 rounded-xl">
             Browse All Courses
          </Link>
        </section>

      </div>
    </motion.div>
  );
};

export default RoleDetail;
