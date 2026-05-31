'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, DollarSign, PlusCircle } from 'lucide-react';

interface AddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    amount: number;
    cycle: 'monthly' | 'yearly' | 'quarterly';
    next_renewal: string;
    last_billed: string;
  }) => void;
}

export default function AddModal({ isOpen, onClose, onSave }: AddModalProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [cycle, setCycle] = useState<'monthly' | 'yearly' | 'quarterly'>('monthly');
  const [nextRenewal, setNextRenewal] = useState('');
  const [lastBilled, setLastBilled] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Subscription name is required.');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid amount.');
      return;
    }

    if (!nextRenewal) {
      setError('Next renewal date is required.');
      return;
    }

    onSave({
      name: name.trim(),
      amount: parsedAmount,
      cycle,
      next_renewal: nextRenewal,
      last_billed: lastBilled || '',
    });

    // Reset fields
    setName('');
    setAmount('');
    setCycle('monthly');
    setNextRenewal('');
    setLastBilled('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Glass Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          {/* Modal Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="w-full max-w-md bg-[#0F1424]/90 border border-white/10 rounded-2xl relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.7)] z-10 p-6 backdrop-blur-2xl"
          >
            {/* Ambient Accent Glows */}
            <div className="absolute -left-12 -top-12 w-28 h-28 rounded-full bg-electricPurple/10 blur-2xl pointer-events-none" />
            <div className="absolute -right-12 -bottom-12 w-28 h-28 rounded-full bg-electricCyan/10 blur-2xl pointer-events-none" />

            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-5">
              <h3 className="text-xl font-bold font-syne text-white flex items-center space-x-2">
                <PlusCircle className="w-5 h-5 text-electricPurple" />
                <span>Track Subscription</span>
              </h3>
              <button
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-white/5 border border-white/0 hover:border-white/10 text-slate-400 hover:text-white transition-all duration-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg p-3 text-xs mb-4 font-inter leading-relaxed">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 font-inter">
              {/* Name Input */}
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Service Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Netflix, ChatGPT, GitHub"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-electricPurple/60 focus:ring-1 focus:ring-electricPurple/40 transition-all duration-300"
                />
              </div>

              {/* Price & Cycle Layout */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 199, 649"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-950/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-electricPurple/60 focus:ring-1 focus:ring-electricPurple/40 transition-all duration-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Billing Cycle
                  </label>
                  <select
                    value={cycle}
                    onChange={(e) => setCycle(e.target.value as any)}
                    className="w-full bg-[#0B0F19] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-electricPurple/60 focus:ring-1 focus:ring-electricPurple/40 transition-all duration-300 appearance-none"
                    style={{ backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 16px center', backgroundSize: '14px' }}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="quarterly">Quarterly</option>
                  </select>
                </div>
              </div>

              {/* Renewal Date */}
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Next Renewal Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={nextRenewal}
                    onChange={(e) => setNextRenewal(e.target.value)}
                    className="w-full bg-slate-950/40 border border-white/10 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-electricPurple/60 focus:ring-1 focus:ring-electricPurple/40 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Last Billed Date */}
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center space-x-1">
                  <span>Last Billing Date</span>
                  <span className="text-[10px] text-slate-600 font-normal lowercase">(optional)</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={lastBilled}
                    onChange={(e) => setLastBilled(e.target.value)}
                    className="w-full bg-slate-950/40 border border-white/10 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-electricPurple/60 focus:ring-1 focus:ring-electricPurple/40 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center space-x-3.5 pt-4 border-t border-white/5 mt-5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-slate-300 hover:text-white font-semibold text-sm transition-all duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-electricPurple hover:bg-electricPurple/95 hover:shadow-[0_0_15px_rgba(124,58,237,0.4)] text-white font-semibold text-sm transition-all duration-300 border border-electricPurple/50"
                >
                  Start Tracking
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
