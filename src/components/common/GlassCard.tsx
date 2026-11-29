import React, { useRef } from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  hoverEffect = false,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hoverEffect || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`
        bg-white dark:bg-zinc-900
        border border-slate-200 dark:border-zinc-800
        rounded-xl shadow-sm transition-all duration-200
        ${
          hoverEffect
            ? 'spotlight-card hover:-translate-y-1 hover:border-blue-300/80 dark:hover:border-blue-700/60 hover:shadow-lg hover:shadow-blue-500/5 active:translate-y-0 active:scale-[0.99]'
            : ''
        }
        ${className}
      `}
    >
      {children}
    </div>
  );
};
