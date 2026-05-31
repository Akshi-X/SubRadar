'use client';

import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="glass-card p-6 rounded-2xl relative flex flex-col justify-between h-[15.5rem] border-white/5 overflow-hidden shimmer-element">
      <div className="flex items-start justify-between">
        {/* Brand Initial Circle & Name */}
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-slate-800/60 border border-slate-700/20" />
          <div className="space-y-2">
            <div className="h-4 w-20 rounded bg-slate-800/60" />
            <div className="h-3 w-16 rounded bg-slate-800/40" />
          </div>
        </div>

        {/* Circular Progress Ring Placeholder */}
        <div className="w-14 h-14 rounded-full bg-slate-800/60 flex items-center justify-center border border-slate-700/20" />
      </div>

      {/* Pricing / renewal section */}
      <div className="mt-4 flex items-baseline justify-between">
        <div className="space-y-1.5">
          <div className="h-3 w-8 rounded bg-slate-800/40" />
          <div className="h-6 w-16 rounded bg-slate-800/60" />
        </div>
        <div className="space-y-1.5 flex flex-col items-end">
          <div className="h-3 w-14 rounded bg-slate-800/40" />
          <div className="h-4 w-12 rounded bg-slate-800/60" />
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between">
        {/* Urgency Badge Placeholder */}
        <div className="h-6 w-24 rounded-full bg-slate-800/60" />

        {/* Delete action button Placeholder */}
        <div className="h-7 w-7 rounded-lg bg-slate-800/60" />
      </div>
    </div>
  );
}
