'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, RefreshCw } from 'lucide-react';

const STATUS_STEPS = [
  'Establishing secure connection to Google OAuth Gateway...',
  'Querying Gmail search index for subscription receipts & invoices...',
  'Extracting price details and converting foreign currencies at ₹84/USD...',
  'Analyzing syntax keywords to determine monthly/annual cycles...',
  'Performing database upserts and resolving subscription overlaps...',
  'Finalizing dashboard statistics and charts...',
];

export default function ScanProgress() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    // Increment step every 700ms to span the 3-5s load phase perfectly
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev < STATUS_STEPS.length - 1 ? prev + 1 : prev));
    }, 700);

    return () => clearInterval(interval);
  }, []);

  const progressPercentage = ((stepIndex + 1) / STATUS_STEPS.length) * 100;

  return (
    <div className="w-full max-w-lg mx-auto bg-[#0F1424]/70 border border-white/10 rounded-2xl p-6 backdrop-blur-xl relative overflow-hidden shadow-2xl z-10">
      {/* Decorative radial glows */}
      <div className="absolute -left-10 -top-10 w-24 h-24 bg-electricPurple/15 rounded-full blur-xl pointer-events-none" />
      <div className="absolute -right-10 -bottom-10 w-24 h-24 bg-electricCyan/15 rounded-full blur-xl pointer-events-none" />

      <div className="flex items-center space-x-4 mb-5 relative z-10">
        <div className="p-3 bg-electricPurple/10 border border-electricPurple/20 text-electricPurple rounded-2xl animate-spin" style={{ animationDuration: '4s' }}>
          <RefreshCw className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold text-white font-syne text-lg flex items-center space-x-1.5 leading-tight">
            <span>Retrieving Subscriptions</span>
            <Sparkles className="w-4 h-4 text-electricCyan animate-pulse" />
          </h3>
          <p className="text-xs text-slate-400 font-inter mt-1 leading-relaxed">
            Constructing your real-time spend dashboard...
          </p>
        </div>
      </div>

      <div className="space-y-4 relative z-10">
        {/* Status text */}
        <div className="h-5 overflow-hidden relative">
          <motion.p
            key={stepIndex}
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -15, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="text-sm font-semibold text-slate-300 font-inter leading-none"
          >
            {STATUS_STEPS[stepIndex]}
          </motion.p>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2 bg-slate-950/60 rounded-full overflow-hidden border border-white/5 relative">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 0.6, ease: 'easeInOut' }}
            className="h-full bg-gradient-to-r from-electricPurple to-electricCyan rounded-full"
          />
        </div>

        {/* Percentage text */}
        <div className="flex justify-between items-center text-[10px] text-slate-500 font-semibold tracking-wider font-inter">
          <span>STEP {stepIndex + 1} OF {STATUS_STEPS.length}</span>
          <span>{Math.round(progressPercentage)}% COMPLETE</span>
        </div>
      </div>
    </div>
  );
}
