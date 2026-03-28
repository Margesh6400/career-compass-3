import React from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'elevated' | 'colored' | 'ghost' | 'none';
  hoverEffect?: 'lift' | 'shine' | 'none';
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({ 
  children, 
  className = "", 
  variant = 'elevated',
  hoverEffect = 'lift',
  onClick
}) => {
  const variants = {
    elevated: 'bg-white/70 dark:bg-gray-900/70 backdrop-blur-md border border-white/20 dark:border-white/10 shadow-xl',
    colored: 'bg-brand-500/10 dark:bg-brand-500/20 backdrop-blur-lg border border-brand-500/30 shadow-2xl shadow-brand-500/10',
    ghost: 'bg-transparent border border-gray-100 dark:border-gray-800 hover:bg-white/50 dark:hover:bg-gray-900/50',
    none: ''
  };

  const hoverStyles = {
    lift: { y: -5, transition: { type: 'spring' as any, stiffness: 300 } },
    shine: { scale: 1.02, transition: { duration: 0.3 } },
    none: {}
  };

  return (
    <motion.div
      whileHover={hoverEffect !== 'none' ? hoverStyles[hoverEffect] : {}}
      onClick={onClick}
      className={`rounded-[2rem] p-6 transition-colors ${variants[variant]} ${className} ${onClick ? 'cursor-pointer' : ''}`}
    >
      {children}
    </motion.div>
  );
};
