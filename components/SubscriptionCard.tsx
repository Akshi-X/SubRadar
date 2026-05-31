'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Trash2, Mail, User, AlertCircle, Calendar } from 'lucide-react';
import { Subscription } from '@/types';

interface SubscriptionCardProps {
  subscription: Subscription;
  onDelete: (id: string) => void;
}

// Brand color mapper for popular services to enhance aesthetics
const BRAND_COLORS: Record<string, { bg: string; text: string }> = {
  'Netflix': { bg: 'bg-red-950/40 border-red-500/30', text: 'text-red-500' },
  'Spotify': { bg: 'bg-green-950/40 border-green-500/30', text: 'text-green-400' },
  'YouTube Premium': { bg: 'bg-red-950/40 border-red-600/30', text: 'text-red-600' },
  'Amazon Prime': { bg: 'bg-cyan-950/40 border-cyan-500/30', text: 'text-cyan-400' },
  'Apple': { bg: 'bg-slate-900/40 border-slate-400/30', text: 'text-slate-200' },
  'Google One': { bg: 'bg-blue-950/40 border-blue-500/30', text: 'text-blue-400' },
  'Claude Pro': { bg: 'bg-amber-950/40 border-amber-500/30', text: 'text-amber-500' },
  'Figma': { bg: 'bg-purple-950/40 border-purple-500/30', text: 'text-purple-400' },
  'GitHub': { bg: 'bg-zinc-950/40 border-zinc-700/30', text: 'text-zinc-300' },
  'Notion': { bg: 'bg-stone-900/40 border-stone-400/30', text: 'text-stone-200' },
};

export default function SubscriptionCard({ subscription, onDelete }: SubscriptionCardProps) {
  const { id, name, amount, cycle, next_renewal, source } = subscription;

  // 1. Calculate remaining days & urgency
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const renewalDate = new Date(next_renewal);
  renewalDate.setHours(0, 0, 0, 0);

  const diffTime = renewalDate.getTime() - today.getTime();
  const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // Determine urgency tier
  let urgency: 'safe' | 'warn' | 'critical' = 'safe';
  let glowClass = 'glow-cyan';
  let badgeColor = 'bg-electricCyan/10 text-electricCyan border-electricCyan/20';
  let ringColor = 'stroke-electricCyan';
  
  if (daysLeft <= 3) {
    urgency = 'critical';
    glowClass = 'glow-red';
    badgeColor = 'bg-red-500/10 text-red-400 border-red-500/20';
    ringColor = 'stroke-red-500';
  } else if (daysLeft <= 7) {
    urgency = 'warn';
    glowClass = 'glow-amber';
    badgeColor = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    ringColor = 'stroke-amber-500';
  }

  // 2. Calculate cycle metrics & progress circle percentage
  const totalDays = cycle === 'yearly' ? 365 : cycle === 'quarterly' ? 90 : 30;
  const percentage = daysLeft < 0 ? 0 : Math.max(0, Math.min(100, (daysLeft / totalDays) * 100));

  // SVG parameters for progress ring
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  // 3. Brand initials & color styling
  const initials = name
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'SU';

  const brandStyle = BRAND_COLORS[name] || {
    bg: 'bg-electricPurple/10 border-electricPurple/20',
    text: 'text-electricPurple',
  };

  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);

  return (
    <motion.div
      layout
      className={`glass-card p-6 rounded-2xl relative flex flex-col justify-between h-[15.5rem] group ${glowClass}`}
    >
      <div className="flex items-start justify-between">
        {/* Brand Initial Icon Circle & Name */}
        <div className="flex items-center space-x-3.5">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold font-syne text-lg border-2 ${brandStyle.bg} ${brandStyle.text} shadow-inner relative`}
          >
            {initials}
            
            {/* Dynamic source icon badge */}
            <div className="absolute -bottom-1 -right-1 bg-slate-900/90 border border-slate-700/50 p-0.5 rounded-md">
              {source === 'gmail' ? (
                <Mail className="w-3 h-3 text-electricCyan" />
              ) : (
                <User className="w-3 h-3 text-electricPurple" />
              )}
            </div>
          </div>
          <div>
            <h4 className="font-bold text-white font-syne text-lg leading-tight truncate max-w-[120px]">
              {name}
            </h4>
            <span className="text-xs text-slate-400 capitalize font-inter tracking-wider">
              {cycle} billing
            </span>
          </div>
        </div>

        {/* Circular Progress Ring */}
        <div className="relative w-14 h-14 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background ring */}
            <circle
              cx="28"
              cy="28"
              r={radius}
              className="stroke-slate-800"
              strokeWidth="3.5"
              fill="transparent"
            />
            {/* Animated Progress ring */}
            <motion.circle
              cx="28"
              cy="28"
              r={radius}
              className={`${ringColor} transition-all duration-1000 ease-out`}
              strokeWidth="3.5"
              fill="transparent"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              strokeLinecap="round"
            />
          </svg>
          {/* Inner Text percentage */}
          <div className="absolute font-inter text-[10px] font-semibold text-slate-300">
            {Math.round(percentage)}%
          </div>
        </div>
      </div>

      {/* Pricing / renewal section */}
      <div className="mt-4 flex items-baseline justify-between">
        <div>
          <span className="text-xs text-slate-500 font-inter">Price</span>
          <p className="text-2xl font-bold font-syne text-white tracking-tight">
            {formattedAmount}
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-500 font-inter">Next Renewal</span>
          <div className="flex items-center space-x-1.5 text-xs text-slate-300 font-inter mt-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>
              {new Date(next_renewal).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between">
        {/* Urgency Badge */}
        <span
          className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold border font-inter uppercase tracking-wider ${badgeColor}`}
        >
          {daysLeft <= 0 ? (
            <AlertCircle className="w-3.5 h-3.5" />
          ) : null}
          <span>
            {daysLeft < 0
              ? 'Overdue'
              : daysLeft === 0
              ? 'Renewing today!'
              : daysLeft === 1
              ? '1 day left'
              : `${daysLeft} days left`}
          </span>
        </span>

        {/* Delete action button */}
        <button
          onClick={() => onDelete(id)}
          className="p-1.5 rounded-lg bg-red-500/5 hover:bg-red-500/15 border border-red-500/0 hover:border-red-500/20 text-red-400/80 hover:text-red-400 transition-all duration-300"
          title="Delete subscription"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
