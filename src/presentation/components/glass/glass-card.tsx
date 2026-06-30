'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'className'> {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
}

export function GlassCard({
  children,
  className,
  hoverEffect = false,
  ...props
}: GlassCardProps) {
  const cn = twMerge(
    'glass-panel rounded-2xl p-6 shadow-[0_8px_32px_0_rgba(31,38,135,0.04)]',
    hoverEffect && 'glass-panel-hover',
    className
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn}
      {...props}
    >
      {children}
    </motion.div>
  );
}
