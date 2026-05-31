'use client';

import React, { useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Send,
  Plus,
  LogOut,
  FolderOpen,
  PieChart,
  LayoutDashboard
} from 'lucide-react';
import { Subscription } from '@/types';

// Widgets
import MetricCard from '@/components/MetricCard';
import SubscriptionCard from '@/components/SubscriptionCard';
import SkeletonCard from '@/components/SkeletonCard';
import FilterTabs from '@/components/FilterTabs';
import AddModal from '@/components/AddModal';
import ScanProgress from '@/components/ScanProgress';

function DashboardContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  // State Management
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isSendingAlert, setIsSendingAlert] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  // Authenticate user client-side
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/');
    }
  }, [status, router]);

  // Load subscriptions or trigger onboarding scan
  useEffect(() => {
    if (status !== 'authenticated') return;

    const firstLogin = searchParams.get('first_login') === 'true';

    if (firstLogin) {
      triggerOnboardingScan();
    } else {
      fetchSubscriptions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Fetch subscriptions from database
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

  // Run initial onboarding Gmail scan
  const triggerOnboardingScan = async () => {
    setIsOnboarding(true);
    setLoading(true);
    const toastId = toast.loading('Initiating automated Gmail scan...');

    try {
      const res = await fetch('/api/scan-gmail', { method: 'POST' });
      if (!res.ok) throw new Error('Gmail scan failed');
      const data = await res.json();

      toast.success(`Scan complete! Auto-detected ${data.count} active subscriptions.`, {
        id: toastId,
        duration: 5000,
      });

      // Update state
      setSubscriptions(data.subscriptions || []);

      // Clean up URL query parameters
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);

    } catch (err: any) {
      console.error(err);
      toast.error('Onboarding scan failed. Try scanning manually.', { id: toastId });
      // Fetch whatever is in DB if scan crashed
      fetchSubscriptions();
    } finally {
      setIsOnboarding(false);
      setLoading(false);
    }
  };

  // Manual rescan action
  const handleRescan = async () => {
    setIsScanning(true);
    const toastId = toast.loading('Rescanning Gmail inbox for receipts...');

    try {
      const res = await fetch('/api/scan-gmail', { method: 'POST' });
      if (!res.ok) throw new Error('Gmail scan failed');
      const data = await res.json();

      toast.success(`Scan finished! Found ${data.count} active subscriptions.`, { id: toastId });
      setSubscriptions(data.subscriptions || []);
    } catch (err: any) {
      console.error(err);
      toast.error('Rescan failed. Please check your connection.', { id: toastId });
    } finally {
      setIsScanning(false);
    }
  };

  // Manual add action
  const handleAddSubscription = async (data: {
    name: string;
    amount: number;
    cycle: 'monthly' | 'yearly' | 'quarterly';
    next_renewal: string;
    last_billed: string;
  }) => {
    setIsAddModalOpen(false);
    const toastId = toast.loading('Adding custom subscription...');

    try {
      const res = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to add subscription');
      }

      toast.success(`${data.name} is now tracked!`, { id: toastId });
      fetchSubscriptions();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Could not add subscription.', { id: toastId });
    }
  };

  // Delete action
  const handleDeleteSubscription = async (id: string) => {
    const toastId = toast.loading('Removing subscription...');

    try {
      const res = await fetch(`/api/subscriptions?id=${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to delete subscription');

      toast.success('Subscription deleted successfully.', { id: toastId });
      setSubscriptions((prev) => prev.filter((sub) => sub.id !== id));
    } catch (err: any) {
      console.error(err);
      toast.error('Could not delete subscription.', { id: toastId });
    }
  };

  // Send Alert notification forecast action
  const handleSendAlerts = async () => {
    setIsSendingAlert(true);
    const toastId = toast.loading('Dispatching upcoming renewal alerts...');

    try {
      const res = await fetch('/api/send-alert', { method: 'POST' });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to send alerts');

      if (data.alertCount === 0) {
        toast.success('No renewals due in the next 7 days. Alerts skipped.', { id: toastId });
      } else {
        toast.success(
          `Alerts dispatched! Sent to: ${data.channels.join(' and ')} for ${data.alertCount} services.`,
          { id: toastId, duration: 4000 }
        );
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to dispatch alerts.', { id: toastId });
    } finally {
      setIsSendingAlert(false);
    }
  };

  // Helper calculation details
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const parsedSubs = subscriptions.map(sub => {
    const renewalDate = new Date(sub.next_renewal);
    renewalDate.setHours(0, 0, 0, 0);
    const diffTime = renewalDate.getTime() - today.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return { ...sub, daysLeft };
  });

  // Category Filtering logic
  const filteredSubscriptions = parsedSubs.filter((sub) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'urgent') return sub.daysLeft <= 7;
    if (activeFilter === 'monthly') return sub.cycle === 'monthly';
    if (activeFilter === 'yearly') return sub.cycle === 'yearly';
    return true;
  });

  const urgentCount = parsedSubs.filter((sub) => sub.daysLeft <= 7).length;

  // Numerical spend forecasts
  const totalCount = parsedSubs.length;
  
  const monthlySpend = parsedSubs.reduce((acc, sub) => {
    const amount = parseFloat(sub.amount as any);
    if (sub.cycle === 'yearly') return acc + amount / 12;
    if (sub.cycle === 'quarterly') return acc + amount / 3;
    return acc + amount;
  }, 0);

  const yearlySpend = monthlySpend * 12;

  const renewingThisWeekCount = parsedSubs.filter(
    (sub) => sub.daysLeft >= 0 && sub.daysLeft <= 7
  ).length;

  // Staggered layout animations config
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08, // 80ms stagger per card as requested
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } },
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
      {/* Decorative backdrop gradients */}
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
                className="text-xs font-semibold uppercase tracking-wider text-white flex items-center space-x-1.5 py-1.5 border-b border-electricPurple"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => router.push('/analytics')}
                className="text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-white flex items-center space-x-1.5 py-1.5 transition-colors duration-300"
              >
                <PieChart className="w-3.5 h-3.5" />
                <span>Analytics</span>
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* User Profile Info */}
            <div className="hidden sm:flex items-center space-x-3 bg-white/5 border border-white/5 px-3 py-1.5 rounded-xl">
              {session?.user?.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={session.user.image}
                  alt={session.user.name || 'User'}
                  className="w-6 h-6 rounded-full border border-white/10"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-electricPurple/25 border border-electricPurple/30 flex items-center justify-center text-[10px] font-bold text-white font-syne">
                  U
                </div>
              )}
              <span className="text-xs font-semibold text-slate-300 truncate max-w-[100px]">
                {session?.user?.name || 'User'}
              </span>
            </div>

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

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 mt-8 space-y-8 relative z-10">
        
        {/* Onboarding Gmail scan progress modal banner overlay */}
        <AnimatePresence>
          {isOnboarding && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6"
            >
              <ScanProgress />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dashboard Title & Quick Actions Row */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold font-syne text-white tracking-tight">
              Subscription Desk
            </h2>
            <p className="text-sm text-slate-400 font-inter mt-1 leading-none">
              Your real-time automated subscription forecast and billing pipeline.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Send manual email alert warnings */}
            <button
              onClick={handleSendAlerts}
              disabled={isSendingAlert || loading || subscriptions.length === 0}
              className="px-4 py-2.5 rounded-xl bg-slate-950/60 border border-white/5 hover:border-electricPurple/30 text-slate-300 hover:text-white font-semibold text-xs uppercase tracking-wider font-inter flex items-center space-x-2 transition-all duration-300 disabled:opacity-40"
            >
              <Send className={`w-3.5 h-3.5 ${isSendingAlert ? 'animate-bounce' : ''}`} />
              <span>Send Alert Email</span>
            </button>

            {/* Rescan Gmail manual trigger */}
            <button
              onClick={handleRescan}
              disabled={isScanning || loading}
              className="px-4 py-2.5 rounded-xl bg-slate-950/60 border border-white/5 hover:border-electricCyan/30 text-slate-300 hover:text-white font-semibold text-xs uppercase tracking-wider font-inter flex items-center space-x-2 transition-all duration-300 disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Rescan Gmail</span>
            </button>
          </div>
        </div>

        {/* 4 Animated Counter Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Total Subscriptions"
            value={loading ? 0 : totalCount}
            icon={CreditCard}
            description="Active billing tracks in your vault"
            glowColor="purple"
          />
          <MetricCard
            title="Monthly Spend"
            value={loading ? 0 : monthlySpend}
            isCurrency
            icon={DollarSign}
            description="Normalized recurring monthly billings"
            glowColor="cyan"
          />
          <MetricCard
            title="Yearly Spend"
            value={loading ? 0 : yearlySpend}
            isCurrency
            icon={TrendingUp}
            description="Full-year projected portfolio cost"
            glowColor="purple"
          />
          <MetricCard
            title="Renewing This Week"
            value={loading ? 0 : renewingThisWeekCount}
            icon={AlertTriangle}
            description="Critical renewals remaining in 7 days"
            glowColor="cyan"
          />
        </div>

        {/* Filters & Add Row */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-4 border-t border-white/5">
          <FilterTabs
            activeTab={activeFilter}
            setActiveTab={setActiveFilter}
            urgentCount={urgentCount}
          />
          
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-5 py-3 rounded-xl bg-electricPurple hover:bg-electricPurple/95 hover:shadow-[0_0_15px_rgba(124,58,237,0.3)] text-white font-bold text-xs uppercase tracking-wider font-syne flex items-center justify-center space-x-2 transition-all duration-300 border border-electricPurple/50 w-full md:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Manually</span>
          </button>
        </div>

        {/* Subscription Cards Shimmer loading or interactive grids */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredSubscriptions.length === 0 ? (
          /* Empty state block */
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel border-white/5 rounded-3xl p-12 text-center flex flex-col items-center justify-center max-w-xl mx-auto h-80"
          >
            <div className="w-16 h-16 rounded-2xl bg-electricPurple/10 border border-electricPurple/30 flex items-center justify-center text-electricPurple mb-5 animate-pulse">
              <FolderOpen className="w-8 h-8" />
            </div>
            <h4 className="font-bold text-white font-syne text-lg">No active subscriptions detected</h4>
            <p className="text-xs text-slate-400 font-inter max-w-sm mt-2 leading-relaxed">
              We couldn&apos;t find any tracked recurring billings matching this filter in your vault. Try adding a custom subscription manually to get started!
            </p>
          </motion.div>
        ) : (
          /* Staggered entry animation grid */
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredSubscriptions.map((sub) => (
              <motion.div key={sub.id || sub.name} variants={itemVariants}>
                <SubscriptionCard
                  subscription={sub}
                  onDelete={handleDeleteSubscription}
                />
              </motion.div>
            ))}
          </motion.div>
        )}

      </main>

      {/* Manual Track Modal */}
      <AddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleAddSubscription}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense fallback={
      <div className="min-h-screen bg-darkBg text-white flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-t-2 border-electricPurple animate-spin" />
      </div>
    }>
      <DashboardContent />
    </React.Suspense>
  );
}
