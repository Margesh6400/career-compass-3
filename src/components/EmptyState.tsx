import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ 
  icon: Icon, 
  title, 
  description, 
  actionText, 
  onAction 
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="flex flex-col items-center justify-center py-20 px-4 bg-gray-50/50 dark:bg-gray-800/20 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 border-dashed text-center"
    >
      <div className="w-20 h-20 bg-white dark:bg-gray-900 rounded-full flex items-center justify-center mb-6 text-gray-400 shadow-sm border border-gray-100 dark:border-gray-800">
        <Icon size={40} className="text-primary/40" />
      </div>
      <h3 className="text-2xl font-bold text-dark dark:text-white mb-3">{title}</h3>
      <p className="text-gray-500 dark:text-gray-400 max-w-sm mb-10 leading-relaxed font-medium">
        {description}
      </p>
      {actionText && onAction && (
        <button 
          onClick={onAction}
          className="px-8 py-3.5 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-700 hover:border-primary hover:text-primary text-dark dark:text-white rounded-2xl font-bold shadow-sm transition-all active:scale-[0.98]"
        >
          {actionText}
        </button>
      )}
    </motion.div>
  );
};

export default EmptyState;
