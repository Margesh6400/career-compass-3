import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, useScroll, useMotionValueEvent, AnimatePresence, useSpring, useTransform, useMotionValue } from 'framer-motion';
import { Menu, X, User, LogOut } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from './ThemeToggle';

const navLinks = [
  { name: 'Home', path: '/' },
  { name: 'Languages', path: '/languages' },
  { name: 'Courses', path: '/courses' },
  { name: 'Roles', path: '/roles' },
  { name: 'Analytics', path: '/analytics' },
];

const Navbar = () => {
  const [isHidden, setIsHidden] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { scrollY } = useScroll();
  const location = useLocation();
  const setAuthModalOpen = useAuthStore((s) => s.setAuthModalOpen);
  const signOut = useAuthStore((s) => s.signOut);
  const { user, isAuthenticated } = useAuth();
  
  // Levitation Animation Setup (as requested: useMotionValue + useTransform + useSpring)
  const time = useMotionValue(0);
  
  useEffect(() => {
    let rafId: number;
    const start = performance.now();
    const loop = () => {
      const now = performance.now();
      time.set(now - start);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [time]);

  // Map time to a sine wave oscillating between -4 and 4 with a 4000ms period
  const yLevitation = useTransform(time, (t) => Math.sin((t * Math.PI * 2) / 4000) * 4);
  const smoothYLevitation = useSpring(yLevitation, { stiffness: 100, damping: 30, restDelta: 0.001 });

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    
    // Scroll effects for compact mode vs larger padding mode
    if (latest > 20) {
      setIsScrolled(true);
    } else {
      setIsScrolled(false);
    }

    // Scroll HIDE logic when scrolling down > 100px
    if (latest > 100 && latest > previous) {
      setIsHidden(true);
    } else if (latest < previous) {
      setIsHidden(false);
    }
  });

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <motion.div
        initial={{ y: -100 }}
        animate={{ y: isHidden ? -100 : 0 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="fixed top-5 left-0 right-0 z-50 flex justify-center px-4"
      >
        <motion.div
          style={{ y: smoothYLevitation }}
          className={`
            flex items-center justify-between w-full max-w-[720px] rounded-full backdrop-blur-xl transition-[padding,background-color,border-color] duration-300
            ${isScrolled 
              ? 'py-2 bg-white/90 dark:bg-gray-900/90 border-gray-200/50 dark:border-gray-700/50' 
              : 'py-4 bg-white/80 dark:bg-gray-900/80 border-white/20 dark:border-gray-800/30'}
            border shadow-lg shadow-primary/10 px-4 md:px-6
          `}
        >
          {/* Left: Logo */}
          <NavLink to="/" className="flex-shrink-0 relative z-20" onClick={() => setIsMobileMenuOpen(false)}>
            <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Career Compass
            </span>
          </NavLink>

          {/* Center: Desktop Nav Links */}
          <ul className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <li key={link.name}>
                  <NavLink
                    to={link.path}
                    className="relative px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-primary transition-colors z-10 block"
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeNavPill"
                        className="absolute inset-0 bg-primary/10 dark:bg-primary/20 rounded-full -z-10"
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{link.name}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>

          {/* Right: Desktop Auth / Actions */}
          <div className="hidden md:flex items-center space-x-3">
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                <ThemeToggle />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}
                </span>
                <button
                  onClick={() => signOut()}
                  className="text-gray-500 hover:text-red-500 transition-colors p-2"
                  title="Sign Out"
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <ThemeToggle />
                <button 
                  onClick={() => setAuthModalOpen(true)}
                  aria-label="User Profile" 
                  className="text-gray-600 dark:text-gray-300 hover:text-primary dark:hover:text-primary transition-colors p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <User size={20} />
                </button>
                <button 
                  onClick={() => setAuthModalOpen(true)}
                  className="bg-primary hover:bg-primary/90 text-white px-5 py-2 rounded-full text-sm font-medium transition-colors shadow-sm shadow-primary/30"
                >
                  Get Started
                </button>
              </div>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="md:hidden flex items-center space-x-2 relative z-20">
             <ThemeToggle />
             <button 
               className="p-2 text-gray-600 dark:text-gray-300"
               onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
               aria-label="Toggle Menu"
             >
               {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
             </button>
          </div>
        </motion.div>
      </motion.div>

      {/* Mobile Full Screen Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white dark:bg-gray-950 flex flex-col"
          >
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800 mt-[env(safe-area-inset-top)]">
              <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Career Compass
              </span>
              <motion.button 
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-gray-600 dark:text-gray-400"
                aria-label="Close Menu"
              >
                <X size={28} />
              </motion.button>
            </div>

            <div className="flex flex-col p-8 space-y-6 mt-4 flex-1 overflow-y-auto">
              {navLinks.map((link, i) => {
                const isActive = location.pathname === link.path;
                return (
                  <motion.div
                    key={link.name}
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 50, opacity: 0 }}
                    transition={{ delay: i * 0.05 + 0.1, type: "spring", stiffness: 300, damping: 30 }}
                  >
                    <NavLink 
                      to={link.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`text-3xl font-bold block ${isActive ? 'text-primary' : 'text-gray-800 dark:text-gray-100'}`}
                    >
                      {link.name}
                    </NavLink>
                  </motion.div>
                );
              })}
              
              <motion.div
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 50, opacity: 0 }}
                  transition={{ delay: navLinks.length * 0.05 + 0.1, type: "spring", stiffness: 300, damping: 30 }}
                  className="pt-10 flex flex-col space-y-4"
              >
                  {isAuthenticated ? (
                    <button 
                      onClick={() => { signOut(); setIsMobileMenuOpen(false); }}
                      className="flex items-center justify-center space-x-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 py-4 rounded-xl text-lg font-medium w-full active:scale-[0.98] transition-all"
                    >
                        <LogOut size={20} />
                        <span>Sign Out</span>
                    </button>
                  ) : (
                    <>
                      <button 
                        onClick={() => { setAuthModalOpen(true); setIsMobileMenuOpen(false); }}
                        className="bg-primary text-white py-4 rounded-xl text-lg font-medium shadow-md w-full active:scale-[0.98] transition-transform"
                      >
                          Get Started
                      </button>
                      <button 
                        onClick={() => { setAuthModalOpen(true); setIsMobileMenuOpen(false); }}
                        className="flex items-center justify-center space-x-2 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 py-4 rounded-xl text-lg font-medium w-full active:scale-[0.98] transition-transform"
                      >
                          <User size={20} />
                          <span>Log In</span>
                      </button>
                    </>
                  )}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
