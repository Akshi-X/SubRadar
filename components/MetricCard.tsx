'use client';

import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform, animate } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: number;
  isCurrency?: boolean;
  icon: LucideIcon;
  description?: string;
  glowColor?: 'purple' | 'cyan';
}

export default function MetricCard({
  title,
  value,
  isCurrency = false,
  icon: Icon,
  description,
  glowColor = 'purple',
}: MetricCardProps) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    // Smoothly animate the count from 0 to the target value
    const controls = animate(0, value, {
      duration: 1.2,
      ease: 'easeOut',
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest));
      },
    });

    return () => controls.stop();
  }, [value]);

  // Format amount as INR ₹X,XXX
  const formatNumber = (num: number) => {
    if (isCurrency) {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(num);
    }
    return num.toString();
  };

  const glowClass =
    glowColor === 'cyan'
      ? 'hover:border-electricCyan/30 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]'
      : 'hover:border-electricPurple/30 hover:shadow-[0_0_20px_rgba(124,58,237,0.15)]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      whileHover={{ y: -4 }}
      className={`glass-card p-6 rounded-2xl relative overflow-hidden group flex flex-col justify-between h-40 ${glowClass}`}
    >
      {/* Decorative ambient background glows */}
      <div
        className={`absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-10 transition-opacity duration-500 group-hover:opacity-20 ${
          glowColor === 'cyan' ? 'bg-electricCyan' : 'bg-electricPurple'
        }`}
      />

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400 font-inter tracking-wide uppercase">
          {title}
        </span>
        <div
          className={`p-2 rounded-xl border ${
            glowColor === 'cyan'
              ? 'bg-electricCyan/5 border-electricCyan/20 text-electricCyan'
              : 'bg-electricPurple/5 border-electricPurple/20 text-electricPurple'
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-3xl font-bold font-syne tracking-tight text-white">
          {formatNumber(displayValue)}
        </h3>
        {description && (
          <p className="text-xs text-slate-500 font-inter mt-1.5 leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </motion.div>
  );
}
