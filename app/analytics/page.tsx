'use client';

import React, { useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  Calendar,
  PieChart as PieIcon,
  TrendingUp,
  LayoutDashboard,
  LogOut,
  CalendarDays,
  LineChart
} from 'lucide-react';
import { Subscription } from '@/types';

// Brand colors for popular services
const COLORS = ['#7C3AED', '#06B6D4', '#EF4444', '#1DB954', '#FF9900', '#4285F4', '#D97706', '#8B5CF6', '#EC4899', '#10B981'];

export default function AnalyticsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // State Management
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  // Authenticate user client-side
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/');
    }
  }, [status, router]);

  // Load subscriptions from database
  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchSubscriptions();
  }, [status]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/subscriptions');
      if (!res.ok) throw new Error('Failed to retrieve subscriptions');
      const data = await res.json();
      setSubscriptions(data.subscriptions || []);
    } catch (err: any) {
      console.error(err);
      toast.error('Could not fetch subscriptions.');
    } finally {
      setLoading(false);
    }
  };

  // Helper calculations
  const totalCount = subscriptions.length;
  
  const parsedSubs = subscriptions.map((sub) => {
    const amount = parseFloat(sub.amount as any);
    // Normalize to monthly
    let monthlyAmount = amount;
    if (sub.cycle === 'yearly') monthlyAmount = amount / 12;
    if (sub.cycle === 'quarterly') monthlyAmount = amount / 3;

    return {
      ...sub,
      amount,
      monthlyAmount,
    };
  });

  const totalMonthlySpend = parsedSubs.reduce((acc, sub) => acc + sub.monthlyAmount, 0);
  const projectedYearlySpend = totalMonthlySpend * 12;

  // Calculate actual elapsed spent this year (2026) so far
  // Let's assume we sum the portion of billing occurring since Jan 1, 2026.
  const currentMonthIndex = new Date().getMonth() + 1; // 1-12
  const spentThisYear = parsedSubs.reduce((acc, sub) => {
    if (sub.cycle === 'yearly') {
      // If billed this year, add full amount, otherwise fraction
      const billedDate = sub.last_billed ? new Date(sub.last_billed) : new Date();
      if (billedDate.getFullYear() === 2026) {
        return acc + sub.amount;
      }
      return acc + (sub.amount / 12) * currentMonthIndex;
    }
    if (sub.cycle === 'quarterly') {
      // roughly billed every 3 months
      const quartersElapsed = Math.ceil(currentMonthIndex / 3);
      return acc + sub.amount * quartersElapsed;
    }
    // Monthly
    return acc + sub.amount * currentMonthIndex;
  }, 0);

  // Preparing Data for Charts
  const barChartData = parsedSubs.map((sub) => ({
    name: sub.name,
    spend: Math.round(sub.monthlyAmount),
  })).sort((a, b) => b.spend - a.spend);

  const pieChartData = parsedSubs.map((sub) => ({
    name: sub.name,
    value: Math.round(sub.monthlyAmount),
  })).sort((a, b) => b.value - a.value);

  // Generate 30 Days Horizontal Timeline Calendar from Today
  const timelineDays = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    d.setHours(0, 0, 0, 0);
    return d;
  });

  // Map renewals to calendar dates
  const timelineData = timelineDays.map((date) => {
    const matchedSubs = parsedSubs.filter((sub) => {
      const renewalDate = new Date(sub.next_renewal);
      renewalDate.setHours(0, 0, 0, 0);
      return renewalDate.getTime() === date.getTime();
    });

    return {
      date,
      dayLabel: date.toLocaleDateString('en-IN', { day: '2-digit' }),
      monthLabel: date.toLocaleDateString('en-IN', { month: 'short' }),
      weekdayLabel: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      isToday: date.getTime() === new Date().setHours(0, 0, 0, 0),
      renewals: matchedSubs,
    };
  });

  // Custom tooltips inside Recharts
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0F1424]/90 border border-white/10 p-3 rounded-xl shadow-xl backdrop-blur-md text-xs font-inter">
          <p className="font-bold text-white font-syne">{payload[0].name}</p>
          <p className="text-electricCyan mt-1 font-semibold">
            {new Intl.NumberFormat('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 0,
            }).format(payload[0].value)} / mo
          </p>
        </div>
      );
    }
    return null;
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-darkBg text-white flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-t-2 border-electricPurple animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-darkBg text-white pb-16 font-inter overflow-hidden">
      {/* Decorative glows */}
      <div className="absolute top-[-300px] left-[-300px] w-[600px] h-[600px] rounded-full bg-electricPurple/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-300px] right-[-300px] w-[600px] h-[600px] rounded-full bg-electricCyan/5 blur-[120px] pointer-events-none" />

      {/* Navigation Header */}
      <nav className="w-full bg-[#0F1424]/40 border-b border-white/5 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <span
              onClick={() => router.push('/')}
              className="text-xl font-bold font-syne tracking-tight text-white cursor-pointer flex items-center"
            >
              Sub<span className="text-electricPurple">Radar</span>
            </span>
            <div className="hidden md:flex items-center space-x-6">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-white flex items-center space-x-1.5 py-1.5 transition-colors duration-300"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => router.push('/analytics')}
                className="text-xs font-semibold uppercase tracking-wider text-white flex items-center space-x-1.5 py-1.5 border-b border-electricPurple"
              >
                <PieIcon className="w-3.5 h-3.5" />
                <span>Analytics</span>
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="px-4 py-2 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 text-xs font-semibold uppercase tracking-wider font-inter text-slate-300 hover:text-white transition-all duration-300"
            >
              Back to Dashboard
            </button>
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="p-2 rounded-xl bg-white/5 border border-white/5 hover:bg-red-500/10 hover:border-red-500/25 hover:text-red-400 text-slate-400 transition-all duration-300"
              title="Sign Out"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 mt-8 space-y-8 relative z-10">
        <div>
          <h2 className="text-3xl font-extrabold font-syne text-white tracking-tight">
            Spend Analytics
          </h2>
          <p className="text-sm text-slate-400 font-inter mt-1 leading-none">
            Detailed visualization of monthly footprints, brand shares, and renewal calendar timelines.
          </p>
        </div>

        {/* Spend Comparison Box */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 rounded-2xl md:col-span-2 flex flex-col justify-between border border-white/10 hover:border-electricPurple/30 transition-all duration-300"
          >
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider font-inter">
                Spend Comparison (2026 Year-to-Date)
              </span>
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div>
                  <p className="text-xs text-slate-500 font-inter">Total Spent This Year</p>
                  <h4 className="text-4xl font-bold font-syne text-electricCyan mt-1 tracking-tight">
                    {new Intl.NumberFormat('en-IN', {
                      style: 'currency',
                      currency: 'INR',
                      maximumFractionDigits: 0,
                    }).format(spentThisYear)}
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-2 font-inter leading-relaxed">
                    Actual calculated payments elapsed since Jan 1st.
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-inter">Projected Full-Year Spend</p>
                  <h4 className="text-4xl font-bold font-syne text-electricPurple mt-1 tracking-tight">
                    {new Intl.NumberFormat('en-IN', {
                      style: 'currency',
                      currency: 'INR',
                      maximumFractionDigits: 0,
                    }).format(projectedYearlySpend)}
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-2 font-inter leading-relaxed">
                    Forecasted full year cost based on current portfolio.
                  </p>
                </div>
              </div>
            </div>

            {/* Projection Indicator Bar */}
            <div className="mt-6 pt-4 border-t border-white/5">
              <div className="w-full h-3 bg-slate-950/60 rounded-full overflow-hidden border border-white/5 relative">
                <div
                  className="h-full bg-gradient-to-r from-electricCyan to-electricPurple rounded-full"
                  style={{ width: `${Math.min(100, (spentThisYear / projectedYearlySpend) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 mt-2 font-semibold font-inter">
                <span>YEARLY ELAPSED PROGRESS</span>
                <span>{Math.round((spentThisYear / projectedYearlySpend) * 100 || 0)}% FORECAST MET</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6 rounded-2xl flex flex-col justify-between border border-white/10 hover:border-electricCyan/30 transition-all duration-300"
          >
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider font-inter">
                Subscription Count
              </span>
              <div className="mt-4 flex flex-col items-center">
                <div className="w-24 h-24 rounded-full border border-electricCyan/30 bg-electricCyan/5 flex items-center justify-center text-4xl font-extrabold font-syne text-white shadow-inner relative mt-2">
                  {loading ? 0 : totalCount}
                  <div className="absolute inset-0 rounded-full border-2 border-dashed border-electricCyan animate-spin" style={{ animationDuration: '20s' }} />
                </div>
                <p className="text-sm font-semibold text-slate-300 mt-4 font-inter text-center">
                  Active Recurring Tracks
                </p>
                <p className="text-[10px] text-slate-500 font-inter text-center mt-1 leading-normal max-w-[200px]">
                  Unlocking direct Gmail automation sync pipelines.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 30-Day Upcoming Renewals Horizontal Calendar scroll */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel border-white/5 rounded-3xl p-6 relative overflow-hidden"
        >
          <div className="flex items-center space-x-2.5 mb-5">
            <CalendarDays className="w-5 h-5 text-electricPurple" />
            <h3 className="font-bold text-white font-syne text-lg">Upcoming Renewals Calendar</h3>
            <span className="text-[10px] bg-electricPurple/10 border border-electricPurple/30 text-electricPurple px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider font-inter">
              Next 30 Days
            </span>
          </div>

          {/* Horizontal Timeline Calendar */}
          <div className="flex space-x-3.5 overflow-x-auto pb-4 pt-1 no-scrollbar select-none cursor-grab active:cursor-grabbing">
            {timelineData.map((day, idx) => {
              const hasRenewals = day.renewals.length > 0;
              const cellGlowClass = day.isToday
                ? 'border-electricPurple bg-electricPurple/10 shadow-[0_0_15px_rgba(124,58,237,0.3)]'
                : hasRenewals
                ? 'border-electricCyan/40 bg-electricCyan/5 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
                : 'border-white/5 hover:border-white/15 bg-white/3';

              return (
                <div
                  key={idx}
                  className={`flex-shrink-0 w-24 rounded-2xl border p-4.5 flex flex-col items-center justify-between text-center relative transition-all duration-300 ${cellGlowClass}`}
                >
                  {/* Today Badge */}
                  {day.isToday && (
                    <span className="absolute -top-2 bg-electricPurple text-white px-2 py-0.5 rounded-full text-[8px] font-bold font-inter tracking-wider uppercase">
                      Today
                    </span>
                  )}

                  <span className="text-[10px] font-semibold text-slate-500 font-inter uppercase tracking-widest leading-none">
                    {day.weekdayLabel}
                  </span>
                  
                  <h4 className="text-2xl font-black font-syne text-white tracking-tight my-1 leading-none">
                    {day.dayLabel}
                  </h4>
                  
                  <span className="text-[10px] font-semibold text-slate-400 font-inter uppercase tracking-wider leading-none">
                    {day.monthLabel}
                  </span>

                  {/* Renewals Brand Circle preview */}
                  <div className="mt-3 min-h-6 flex items-center justify-center space-x-1">
                    {hasRenewals ? (
                      day.renewals.slice(0, 2).map((sub, i) => {
                        const init = sub.name.substring(0, 2).toUpperCase();
                        return (
                          <div
                            key={i}
                            className="w-6 h-6 rounded-md bg-electricCyan/20 border border-electricCyan/40 flex items-center justify-center font-bold text-[9px] font-syne text-electricCyan"
                            title={`${sub.name} - ₹${sub.amount}`}
                          >
                            {init}
                          </div>
                        );
                      })
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Recharts Graphical Visualizations */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-96">
            <div className="glass-card rounded-3xl animate-pulse shimmer-element relative" />
            <div className="glass-card rounded-3xl animate-pulse shimmer-element relative" />
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="glass-panel border-white/5 rounded-3xl p-12 text-center flex flex-col items-center justify-center h-80">
            <div className="w-16 h-16 rounded-2xl bg-electricPurple/10 border border-electricPurple/30 flex items-center justify-center text-electricPurple mb-5">
              <LineChart className="w-8 h-8" />
            </div>
            <h4 className="font-bold text-white font-syne text-lg">No chart analytics available</h4>
            <p className="text-xs text-slate-400 font-inter max-w-sm mt-2 leading-relaxed">
              Charts require active subscription data. Please add a subscription or trigger your Gmail scan to unlock spend visualizations.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Bar Chart Breakdown */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-panel border-white/5 rounded-3xl p-6 flex flex-col h-[28rem] relative"
            >
              <div className="mb-6">
                <h3 className="font-bold text-white font-syne text-lg">Monthly Cost Breakdown</h3>
                <p className="text-xs text-slate-400 font-inter mt-1 leading-none">
                  Normalized monthly recurring costs compared across services.
                </p>
              </div>

              <div className="flex-grow w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barChartData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                  >
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'Inter' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'Inter' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val}`}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.02)' }} />
                    <Bar dataKey="spend" radius={[6, 6, 0, 0]}>
                      {barChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* 2. Donut Chart Share */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-panel border-white/5 rounded-3xl p-6 flex flex-col h-[28rem] relative"
            >
              <div className="mb-6">
                <h3 className="font-bold text-white font-syne text-lg">Spend Share</h3>
                <p className="text-xs text-slate-400 font-inter mt-1 leading-none">
                  Recurring monthly cost percentage share per service.
                </p>
              </div>

              <div className="flex-grow w-full flex flex-col md:flex-row items-center justify-center">
                <div className="w-full md:w-3/5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Custom Legend list */}
                <div className="w-full md:w-2/5 flex flex-col space-y-2 mt-4 md:mt-0 font-inter max-h-60 overflow-y-auto no-scrollbar pl-4 border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0">
                  {pieChartData.map((entry, index) => {
                    const pct = Math.round((entry.value / totalMonthlySpend) * 100 || 0);
                    return (
                      <div key={index} className="flex items-center justify-between text-xs font-semibold">
                        <div className="flex items-center space-x-2">
                          <div
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="text-slate-300 truncate max-w-[80px]">{entry.name}</span>
                        </div>
                        <span className="text-slate-400">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
}
