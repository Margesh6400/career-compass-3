import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info as InfoIcon, AlertTriangle } from 'lucide-react';
import { useToastStore } from '../store/toastStore';
import type { ToastType } from '../store/toastStore';

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle className="text-emerald-500" size={20} />,
  error: <AlertCircle className="text-red-500" size={20} />,
  warning: <AlertTriangle className="text-orange-500" size={20} />,
  info: <InfoIcon className="text-blue-500" size={20} />,
};

const bgColors: Record<ToastType, string> = {
  success: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20',
  error: 'bg-red-50 dark:bg-red-500/10 border-red-100 dark:border-red-500/20',
  warning: 'bg-orange-50 dark:bg-orange-500/10 border-orange-100 dark:border-orange-500/20',
  info: 'bg-blue-50 dark:bg-blue-500/10 border-blue-100 dark:border-blue-500/20',
};

const ToastContainer = () => {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-6 right-6 z-[300] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9 }}
            className={`
              pointer-events-auto flex items-center gap-3 p-4 pr-12 rounded-2xl border shadow-xl backdrop-blur-md min-w-[300px] max-w-md
              ${bgColors[toast.type]}
            `}
          >
            <div className="shrink-0">{icons[toast.type]}</div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">{toast.message}</p>
            <button 
              onClick={() => removeToast(toast.id)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
            >
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;
