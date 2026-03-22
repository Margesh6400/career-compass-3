import React from 'react';

interface SkeletonProps {
  variant?: 'text' | 'circle' | 'card' | 'rectangle';
  width?: string | number;
  height?: string | number;
  className?: string;
}

const Skeleton: React.FC<SkeletonProps> = ({ 
  variant = 'text', 
  width, 
  height, 
  className = '' 
}) => {
  const baseStyles = "animate-pulse bg-gray-200 dark:bg-gray-800";
  
  const variantStyles = {
    text: "rounded-md h-4 w-full mb-2",
    circle: "rounded-full",
    card: "rounded-3xl h-64 w-full",
    rectangle: "rounded-2xl"
  };

  const style = {
    width: width || (variant === 'circle' ? '50px' : undefined),
    height: height || (variant === 'circle' ? '50px' : undefined),
  };

  return (
    <div 
      className={`${baseStyles} ${variantStyles[variant]} ${className}`} 
      style={style}
      aria-hidden="true"
    />
  );
};

export default Skeleton;

export const SkeletonGrid = ({ count = 6, children }: { count?: number, children: React.ReactNode }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="opacity-50">
        {children}
      </div>
    ))}
  </div>
);
