import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import { UserCircle, Sparkles, TrendingUp, Clock, Signal, ArrowRight, BrainCircuit, Youtube, BarChart2, CheckSquare, MessageSquare, Map } from 'lucide-react';
import { supabase } from '../lib/supabase';

// --- Types ---
interface Course {
  id: number;
  name: string;
  category: string;
  difficulty: string;
  weeks: number;
}

// --- Data & Constants ---
const TYPEWRITER_WORDS = [
  "Frontend Developer",
  "DevOps Engineer",
  "Python Expert",
  "Cloud Architect"
];

const FALLBACK_COURSES: Course[] = [
  { id: 1, name: "Advanced React Patterns", category: "Frontend", difficulty: "Advanced", weeks: 4 },
  { id: 2, name: "Docker & Kubernetes Basics", category: "DevOps", difficulty: "Beginner", weeks: 6 },
  { id: 3, name: "Python Data Structures", category: "Backend", difficulty: "Intermediate", weeks: 5 },
  { id: 4, name: "AWS Cloud Fundamentals", category: "Cloud", difficulty: "Beginner", weeks: 3 },
];

const HOW_IT_WORKS_STEPS = [
  {
    title: "Tell Us About You",
    description: "Share your background and learning goals",
    icon: <UserCircle className="w-8 h-8 text-primary" />,
  },
  {
    title: "AI Creates Your Path",
    description: "Get a personalized day-by-day schedule",
    icon: <Sparkles className="w-8 h-8 text-accent" />,
  },
  {
    title: "Learn & Track",
    description: "Study with AI companion, track your progress",
    icon: <TrendingUp className="w-8 h-8 text-primary" />,
  }
];

// --- Helpers/Components ---
const Counter = ({ end, suffix = "" }: { end: number, suffix?: string }) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });

  useEffect(() => {
    if (inView) {
      let startTime: number;
      const duration = 2000;

      const animate = (time: number) => {
        if (!startTime) startTime = time;
        const progress = Math.min((time - startTime) / duration, 1);
        const easeProgress = 1 - Math.pow(1 - progress, 4); // easeOutQuart
        setCount(Math.floor(easeProgress * end));

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }
  }, [inView, end]);

  return <span ref={ref}>{count}{suffix}</span>;
};

// --- Main Page ---
const Landing: React.FC = () => {
  const [wordIndex, setWordIndex] = useState(0);
  const [courses, setCourses] = useState<Course[]>(FALLBACK_COURSES);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % TYPEWRITER_WORDS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const { data } = await supabase
          .from('courses')
          .select('*')
          .order('popularity', { ascending: false })
          .limit(4);

        if (data && data.length > 0) {
          setCourses(data);
        }
      } catch (err) {
        console.warn("Could not fetch from supabase, using fallbacks.", err);
      }
    };
    fetchCourses();
  }, []);

  return (
    <div className="relative w-full overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-grid-pattern z-0 opacity-50 dark:opacity-20"></div>
      <div className="animated-orb orb-primary"></div>
      <div className="animated-orb orb-accent"></div>

      {/* --- SECTION 1: HERO --- */}
      <section className="relative z-10 flex flex-col items-center justify-center min-h-[85vh] text-center px-4 pt-0 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto space-y-8"
        >
          <h1 className="font-display text-hero-mobile md:text-hero text-dark dark:text-white leading-tight">
            <span className="block mb-2">Your Personalized</span>
            <span className="block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-2">
              Learning Compass
            </span>
          </h1>

          <div className="h-12 md:h-16 flex items-center justify-center text-2xl md:text-4xl font-semibold text-gray-600 dark:text-gray-300">
            <span>to become a&nbsp;</span>
            <div className="relative inline-block text-primary w-[280px] md:w-[400px] text-left">
              <AnimatePresence mode="wait">
                <motion.span
                  key={wordIndex}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                  className="absolute left-0"
                >
                  {TYPEWRITER_WORDS[wordIndex]}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          <p className="text-body md:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto font-sans">
            AI-powered learning paths tailored to your goals, pace, and schedule.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link to="/wizard">
              <button className="px-8 py-4 bg-primary hover:bg-primary/90 text-white rounded-full font-bold text-lg shadow-xl shadow-primary/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
                Create Your Path
                <ArrowRight size={20} />
              </button>
            </Link>
            <Link to="/courses">
              <button className="px-8 py-4 bg-white dark:bg-gray-800 text-gray-800 dark:text-white border-2 border-gray-200 dark:border-gray-700 hover:border-primary dark:hover:border-primary rounded-full font-bold text-lg shadow-sm transition-all hover:scale-105 active:scale-95">
                Browse Courses
              </button>
            </Link>
          </div>

          {/* StatsRow */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-16 border-t border-gray-200/50 dark:border-gray-700/50 mt-16 max-w-3xl mx-auto">
            <div className="flex flex-col items-center">
              <div className="text-4xl font-black text-dark dark:text-white mb-1 tracking-tight">
                <Counter end={500} suffix="+" />
              </div>
              <p className="text-gray-500 font-medium">Topics</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-4xl font-black text-dark dark:text-white mb-1 tracking-tight">
                <Counter end={50} suffix="+" />
              </div>
              <p className="text-gray-500 font-medium">Courses</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-4xl font-black text-dark dark:text-white mb-1 tracking-tight">
                <Counter end={10} suffix="K+" />
              </div>
              <p className="text-gray-500 font-medium">Learners</p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* --- SECTION 2: HOW IT WORKS --- */}
      <section className="relative z-10 py-24 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm border-y border-gray-100 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-sans text-section-mobile md:text-section font-bold text-dark dark:text-white mb-4">How It Works</h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto text-lg">
              Three simple steps to supercharge your career.
            </p>
          </div>

          <div className="relative flex flex-col md:flex-row justify-between items-center gap-8 md:gap-4">
            {/* Connecting line for desktop */}
            <div className="hidden md:block absolute top-[20%] left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-gray-200 dark:via-gray-700 to-transparent -z-10"></div>

            {HOW_IT_WORKS_STEPS.map((step, idx) => {
              const ref = useRef(null);
              const inView = useInView(ref, { once: true, margin: "-100px" });

              return (
                <motion.div
                  key={step.title}
                  ref={ref}
                  initial={{ opacity: 0, y: 50 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.6, delay: idx * 0.2 }}
                  className="flex flex-col items-center text-center max-w-xs bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-xl shadow-gray-200/50 dark:shadow-none border border-gray-100 dark:border-gray-700"
                >
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                    {step.icon}
                  </div>
                  <h3 className="text-xl font-bold text-dark dark:text-white mb-3">
                    {idx + 1}. {step.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- SECTION 3: FEATURED COURSES --- */}
      <section className="relative z-10 py-24">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12">
            <div>
              <h2 className="font-sans text-section-mobile md:text-section font-bold text-dark dark:text-white mb-4">Featured Courses</h2>
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                Top rated programs by our community.
              </p>
            </div>
            <Link to="/courses" className="text-primary font-semibold flex items-center hover:underline mt-4 md:mt-0">
              View All Courses <ArrowRight size={18} className="ml-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {courses.map((course, idx) => {
              const ref = useRef(null);
              const inView = useInView(ref, { once: true, margin: "-50px" });

              return (
                <motion.div
                  key={course.id}
                  ref={ref}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={inView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  whileHover={{ scale: 1.02, y: -5 }}
                  className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-lg shadow-gray-200/30 dark:shadow-none flex flex-col h-full cursor-pointer transition-shadow hover:shadow-xl hover:shadow-primary/10"
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full uppercase tracking-wider">
                      {course.category}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-dark dark:text-white mb-4 line-clamp-2 mt-2">
                    {course.name}
                  </h3>
                  <div className="mt-auto flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 font-medium border-t border-gray-100 dark:border-gray-700 pt-4">
                    <div className="flex items-center">
                      <Signal size={16} className="mr-1.5 opacity-70" />
                      {course.difficulty}
                    </div>
                    <div className="flex items-center">
                      <Clock size={16} className="mr-1.5 opacity-70" />
                      {course.weeks} wks
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
      {/* --- SECTION 4: WHY CAREER COMPASS --- */}
      <section className="relative z-10 py-24 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-sans text-section-mobile md:text-section font-bold text-dark dark:text-white mb-4">Why Career Blueprint?</h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto text-lg">
              Everything you need to succeed, all in one platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: "AI-Powered Schedules", desc: "Dynamic week-by-week learning curriculums.", icon: BrainCircuit, color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-500/10" },
              { title: "YouTube Integration", desc: "Curated video tutorials mapped to each topic.", icon: Youtube, color: "text-red-500", bg: "bg-red-100 dark:bg-red-500/10" },
              { title: "Progress Tracking", desc: "Detailed analytics on your study streaks.", icon: BarChart2, color: "text-accent", bg: "bg-accent/10" },
              { title: "Personalized Quizzes", desc: "Test your knowledge dynamically at your pace.", icon: CheckSquare, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-500/10" },
              { title: "Daily AI Chatbot", desc: "24/7 tutor context-aware of your current lesson.", icon: MessageSquare, color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-500/10" },
              { title: "Role Roadmaps", desc: "Clear paths from beginner to hired professional.", icon: Map, color: "text-orange-500", bg: "bg-orange-100 dark:bg-orange-500/10" }
            ].map((feature, idx) => {
              // eslint-disable-next-line react-hooks/rules-of-hooks
              const ref = useRef(null);
              // eslint-disable-next-line react-hooks/rules-of-hooks
              const inView = useInView(ref, { once: true, margin: "-50px" });

              return (
                <motion.div
                  key={feature.title}
                  ref={ref}
                  initial={{ opacity: 0, y: 30 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="bg-white dark:bg-gray-800 p-8 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-lg transition-shadow"
                >
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${feature.bg}`}>
                    <feature.icon className={`w-7 h-7 ${feature.color}`} />
                  </div>
                  <h3 className="text-xl font-bold text-dark dark:text-white mb-2">{feature.title}</h3>
                  <p className="text-gray-500 dark:text-gray-400">{feature.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- SECTION 5: CTA BANNER --- */}
      <section className="relative z-10 py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary to-accent transform -skew-y-2 scale-110 z-0"></div>

        {/* Floating Shapes */}
        <motion.div
          animate={{ y: [0, -20, 0], rotate: [0, 10, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-20 left-20 w-32 h-32 rounded-full border-4 border-white/20 z-0"
        />
        <motion.div
          animate={{ y: [0, 30, 0], rotate: [0, -15, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-20 right-20 w-48 h-48 rounded-3xl border-4 border-white/20 z-0"
        />

        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          <h2 className="font-display text-hero-mobile md:text-hero text-white mb-8">
            Ready to Start Your Journey?
          </h2>
          <Link to="/wizard">
            <button className="px-10 py-5 bg-white text-primary hover:bg-gray-50 hover:scale-105 active:scale-95 rounded-full font-bold text-xl shadow-2xl transition-all">
              Create Your Path
            </button>
          </Link>
        </div>
      </section>

      {/* --- SECTION 6: FOOTER --- */}
      <footer className="relative z-10 bg-white dark:bg-[#0a0f1c] pt-20 pb-10 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-12 mb-16">
            <div>
              <div className="text-2xl font-black text-dark dark:text-white tracking-tighter flex items-center gap-2 mb-6">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center pointer-events-none">
                  <Sparkles className="text-white w-5 h-5" />
                </div>
                Career Blueprint
              </div>
              <p className="text-gray-500 dark:text-gray-400 max-w-sm">
                AI-powered learning platform dynamically adapting schedules, roadmaps, and tutors to your exact career goals.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-dark dark:text-white mb-6 uppercase tracking-wider text-sm">Product</h4>
              <ul className="space-y-4 text-gray-500 dark:text-gray-400">
                <li><Link to="/wizard" className="hover:text-primary transition-colors">Path Generator</Link></li>
                <li><Link to="/roles" className="hover:text-primary transition-colors">Career Roles</Link></li>
                <li><Link to="/languages" className="hover:text-primary transition-colors">Skill Library</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-dark dark:text-white mb-6 uppercase tracking-wider text-sm">Courses</h4>
              <ul className="space-y-4 text-gray-500 dark:text-gray-400">
                <li><Link to="/courses" className="hover:text-primary transition-colors">Frontend Mastery</Link></li>
                <li><Link to="/courses" className="hover:text-primary transition-colors">Backend Engineering</Link></li>
                <li><Link to="/courses" className="hover:text-primary transition-colors">Cloud & DevOps</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-dark dark:text-white mb-6 uppercase tracking-wider text-sm">Connect</h4>
              <ul className="space-y-4 text-gray-500 dark:text-gray-400">
                <li><a href="#" className="hover:text-primary transition-colors">Twitter / X</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">GitHub</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Discord Community</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-100 dark:border-gray-800 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-sm">
              &copy; {new Date().getFullYear()} Career Blueprint. All rights reserved.
            </p>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 dark:text-gray-400">
              <Sparkles size={14} className="text-accent" /> Built with AI
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
