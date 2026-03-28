import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User as UserIcon, Loader2, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

const AuthModal: React.FC = () => {
  const { isAuthModalOpen, setAuthModalOpen, signInWithEmail, signUp, signInWithGoogle, error } = useAuthStore();
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [localLoading, setLocalLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const navigate = useNavigate();

  // Reset local state when modal toggles
  useEffect(() => {
    if (isAuthModalOpen) {
      setEmail('');
      setPassword('');
      setShowPassword(false);
      setFullName('');
      setLocalLoading(false);
    }
  }, [isAuthModalOpen]);

  // Trigger shake on error
  useEffect(() => {
    if (error) {
      setShake(true);
      const t = setTimeout(() => setShake(false), 500);
      return () => clearTimeout(t);
    }
  }, [error]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalLoading(true);
    if (tab === 'signin') {
      await signInWithEmail(email, password);
    } else {
      await signUp(email, password, fullName);
    }
    setLocalLoading(false);
    
    // Check global store if auth was successful 
    // Wait, the store closes the modal automatically, so we just check user state.
    const err = useAuthStore.getState().error;
    const user = useAuthStore.getState().user;
    
    if (!err && user) {
       // redirect to dashboard if active plan else wizard. We'll default to wizard if no plan is detected.
       // Without full plan state, defaulting to dashboard 
       navigate('/dashboard'); 
    }
  };

  const handleGoogleAuth = async () => {
     await signInWithGoogle();
  };

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4">
           {/* Backdrop */}
           <motion.div 
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             exit={{ opacity: 0 }}
             className="absolute inset-0 bg-black/60 backdrop-blur-sm"
             onClick={() => setAuthModalOpen(false)}
           />

           {/* Modal Container */}
           <motion.div
             initial={{ opacity: 0, y: 100, scale: 0.95 }}
             animate={{ opacity: 1, y: 0, scale: 1 }}
             exit={{ opacity: 0, y: 100, scale: 0.95 }}
             transition={{ type: 'spring', damping: 25, stiffness: 300 }}
             className="relative w-full sm:w-[400px] bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden mt-auto mb-0 sm:m-auto"
           >
             {/* Header */}
             <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-100 dark:border-gray-800">
               <h2 className="font-sans text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                 Career Blueprint
               </h2>
               <button 
                 onClick={() => setAuthModalOpen(false)} 
                 className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-1"
               >
                 <X size={24} />
               </button>
             </div>
             
             <div className="p-6">
               {/* Tab Headers */}
               <div className="flex relative mb-6 border-b border-gray-200 dark:border-gray-800">
                  <button 
                    onClick={() => setTab('signin')}
                    className={`pb-3 flex-1 text-center font-sans font-medium transition-colors ${tab === 'signin' ? 'text-primary' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                  >
                     Sign In
                  </button>
                  <button 
                    onClick={() => setTab('signup')}
                    className={`pb-3 flex-1 text-center font-sans font-medium transition-colors ${tab === 'signup' ? 'text-primary' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                  >
                     Sign Up
                  </button>
                  <motion.div 
                     layoutId="auth-tab-indicator"
                     className="absolute bottom-0 left-0 h-0.5 bg-primary w-1/2"
                     initial={false}
                     animate={{ x: tab === 'signin' ? '0%' : '100%' }}
                     transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                  />
               </div>

               {/* Google Auth */}
               <button 
                 onClick={handleGoogleAuth}
                 className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium text-gray-700 dark:text-gray-200 active:scale-[0.98]"
               >
                 <svg className="w-5 h-5" viewBox="0 0 24 24">
                   <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                   <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                   <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                   <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                 </svg>
                 Continue with Google
               </button>

               <div className="flex items-center gap-4 my-6">
                 <div className="h-px bg-gray-200 dark:bg-gray-800 flex-1" />
                 <span className="text-sm text-gray-500">or continue with email</span>
                 <div className="h-px bg-gray-200 dark:bg-gray-800 flex-1" />
               </div>

               {/* Form */}
               <form onSubmit={handleSubmit} className="space-y-4">
                 <AnimatePresence mode="popLayout">
                   {tab === 'signup' && (
                     <motion.div
                       initial={{ height: 0, opacity: 0 }}
                       animate={{ height: 'auto', opacity: 1 }}
                       exit={{ height: 0, opacity: 0 }}
                       transition={{ duration: 0.2 }}
                       className="relative overflow-hidden"
                     >
                       <UserIcon className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                       <input 
                         type="text" 
                         placeholder="Full Name" 
                         required
                         value={fullName}
                         onChange={(e) => setFullName(e.target.value)}
                         className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none text-dark dark:text-white" 
                       />
                     </motion.div>
                   )}
                 </AnimatePresence>
                 
                 <div className="relative">
                   <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                   <input 
                     type="email" 
                     placeholder="Email address" 
                     required
                     value={email}
                     onChange={(e) => setEmail(e.target.value)}
                     className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none text-dark dark:text-white" 
                   />
                 </div>

                  <div className="relative">
                    <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      placeholder="Password" 
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none text-dark dark:text-white font-sans text-sm" 
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                 
                 <AnimatePresence>
                   {error && (
                     <motion.div 
                       initial={{ opacity: 0, y: -10 }} 
                       animate={{ 
                         opacity: 1, 
                         y: 0,
                         x: shake ? [-5, 5, -5, 5, 0] : 0 
                       }} 
                       exit={{ opacity: 0, y: -10 }}
                       transition={{ duration: 0.3 }}
                       className="text-red-600 dark:text-red-400 text-sm font-medium bg-red-50 dark:bg-red-500/10 p-3 rounded-lg border border-red-100 dark:border-red-500/20"
                     >
                       {error}
                     </motion.div>
                   )}
                 </AnimatePresence>

                 <button 
                   type="submit" 
                   disabled={localLoading}
                   className="w-full mt-2 bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.98] flex items-center justify-center h-[52px]"
                 >
                   {localLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : (tab === 'signin' ? 'Sign In' : 'Create Account')}
                 </button>
               </form>
             </div>
           </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
