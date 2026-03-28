import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, useScroll, useMotionValueEvent, AnimatePresence, useSpring, useTransform, useMotionValue } from 'framer-motion';
import { Menu, X, LogOut, Compass } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from './ThemeToggle';


const Navbar = () => {
  const [isHidden, setIsHidden] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { scrollY } = useScroll();
  const location = useLocation();
  const setAuthModalOpen = useAuthStore((s) => s.setAuthModalOpen);
  const signOut = useAuthStore((s) => s.signOut);
  const { user, isAuthenticated } = useAuth();

  const navLinks = [
    { name: 'Home', path: '/' },
    ...(isAuthenticated ? [{ name: 'Dashboard', path: '/dashboard' }] : []),
    { name: 'Languages', path: '/languages' },
    { name: 'Courses', path: '/courses' },
    { name: 'Roles', path: '/roles' },
    { name: 'Analytics', path: '/analytics' },
  ];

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

  const yLevitation = useTransform(time, (t) => Math.sin((t * Math.PI * 2) / 4000) * 3);
  const smoothYLevitation = useSpring(yLevitation, { stiffness: 100, damping: 30, restDelta: 0.001 });

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    setIsScrolled(latest > 20);
    if (latest > 100 && latest > previous) {
      setIsHidden(true);
    } else if (latest < previous) {
      setIsHidden(false);
    }
  });

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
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
            flex items-center justify-between w-full max-w-[780px] rounded-full backdrop-blur-xl
            transition-[padding,background-color,box-shadow] duration-300
            ${isScrolled
              ? 'py-2 bg-white/95 dark:bg-gray-900/95 shadow-xl shadow-black/10 dark:shadow-black/30'
              : 'py-3 bg-white/85 dark:bg-gray-900/85 shadow-lg shadow-primary/10'}
            border border-gray-200/60 dark:border-gray-700/40 px-4 md:px-6
          `}
        >
          {/* Logo */}
          <NavLink to="/" className="flex-shrink-0 flex items-center gap-2 relative z-20" onClick={() => setIsMobileMenuOpen(false)}>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
              <Compass className="text-white w-4 h-4" />
            </div>
            <span className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent tracking-tight">
              Career Blueprint
            </span>
          </NavLink>

          {/* Center: Desktop Nav Links */}
          <ul className="hidden md:flex items-center space-x-0.5">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <li key={link.name}>
                  <NavLink
                    to={link.path}
                    className="relative px-3.5 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-primary dark:hover:text-primary transition-colors z-10 block"
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeNavPill"
                        className="absolute inset-0 bg-primary/10 dark:bg-primary/20 rounded-full -z-10"
                        transition={{ type: "spring", stiffness: 350, damping: 35 }}
                      />
                    )}
                    <span className={`relative z-10 ${isActive ? 'text-primary font-semibold' : ''}`}>{link.name}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>

          {/* Right: Desktop Auth */}
          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200 px-1">
                  {user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}
                </span>
                <button
                  onClick={() => signOut()}
                  className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-500/10"
                  title="Sign Out"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white px-5 py-2 rounded-full text-sm font-semibold transition-all shadow-md shadow-primary/25 hover:scale-105 active:scale-95"
              >
                Get Started
              </button>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="md:hidden flex items-center gap-1.5 relative z-20">
            <ThemeToggle />
            <button
              className="p-2 text-gray-600 dark:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </motion.div>
      </motion.div>

      {/* Mobile Full Screen Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] bg-white dark:bg-gray-950 flex flex-col"
          >
            <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Compass className="text-white w-4 h-4" />
                </div>
                <span className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent tracking-tight">
                  Career Blueprint
                </span>
              </div>
              <motion.button
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-gray-500 dark:text-gray-400 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                aria-label="Close Menu"
              >
                <X size={24} />
              </motion.button>
            </div>

            <div className="flex flex-col px-8 pt-8 pb-10 space-y-2 flex-1 overflow-y-auto">
              {navLinks.map((link, i) => {
                const isActive = location.pathname === link.path;
                return (
                  <motion.div
                    key={link.name}
                    initial={{ x: 40, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 40, opacity: 0 }}
                    transition={{ delay: i * 0.05 + 0.05, type: "spring", stiffness: 300, damping: 30 }}
                  >
                    <NavLink
                      to={link.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`text-3xl font-bold block py-2 ${isActive ? 'text-primary' : 'text-gray-800 dark:text-gray-100'}`}
                    >
                      {link.name}
                    </NavLink>
                  </motion.div>
                );
              })}

              <motion.div
                initial={{ x: 40, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 40, opacity: 0 }}
                transition={{ delay: navLinks.length * 0.05 + 0.1, type: "spring", stiffness: 300, damping: 30 }}
                className="pt-8 flex flex-col gap-3"
              >
                {isAuthenticated ? (
                  <button
                    onClick={() => { signOut(); setIsMobileMenuOpen(false); }}
                    className="flex items-center justify-center gap-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 py-4 rounded-2xl text-lg font-semibold w-full active:scale-[0.98] transition-all"
                  >
                    <LogOut size={20} />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => { setAuthModalOpen(true); setIsMobileMenuOpen(false); }}
                      className="bg-gradient-to-r from-primary to-accent text-white py-4 rounded-2xl text-lg font-semibold shadow-lg shadow-primary/25 w-full active:scale-[0.98] transition-all"
                    >
                      Get Started
                    </button>
                    <button
                      onClick={() => { setAuthModalOpen(true); setIsMobileMenuOpen(false); }}
                      className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 py-4 rounded-2xl text-lg font-semibold w-full active:scale-[0.98] transition-all"
                    >
                      Log In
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
