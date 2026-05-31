'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface FilterTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  urgentCount: number;
}

export default function FilterTabs({ activeTab, setActiveTab, urgentCount }: FilterTabsProps) {
  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'urgent', label: 'Urgent', count: urgentCount },
    { id: 'monthly', label: 'Monthly' },
    { id: 'yearly', label: 'Yearly' },
  ];

  return (
    <div className="flex p-1 bg-slate-950/60 border border-white/5 rounded-xl max-w-sm w-full md:w-auto relative shadow-inner">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 md:flex-none md:px-5 py-2 relative rounded-lg text-xs font-semibold uppercase tracking-wider font-inter transition-all duration-300 flex items-center justify-center space-x-1.5 ${
              isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {/* Sliding spring background highlight */}
            {isActive && (
              <motion.div
                layoutId="activeFilterTab"
                className="absolute inset-0 bg-electricPurple/20 border border-electricPurple/30 rounded-lg"
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              />
            )}
            
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 ? (
              <span
                className={`relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                  isActive ? 'bg-red-500 text-white' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
