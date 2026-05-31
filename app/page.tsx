'use client';

import React, { useEffect } from 'react';
import { useSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ShieldCheck, Mail, BellRing, BarChart3, ArrowRight } from 'lucide-react';
import ThreeBackground from '@/components/ThreeBackground';

export default function LandingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // If already authenticated, redirect to /dashboard immediately
  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/dashboard');
    }
  }, [status, router]);

  const handleConnectGmail = () => {
    signIn('google', { callbackUrl: '/dashboard?first_login=true' });
  };

  return (
    <div className="relative min-h-screen bg-darkBg text-white overflow-x-hidden flex flex-col justify-between">
      {/* 3D Orbiting Cards Background Canvas */}
      <ThreeBackground />

      {/* Grid overlay for futuristic vibe */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none z-0" />

      {/* Top Header Navigation */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between relative z-10">
        <div className="flex items-center space-x-2">
          <span className="text-2xl font-bold font-syne tracking-tight text-white flex items-center">
            Sub<span className="text-electricPurple">Radar</span>
          </span>
        </div>
        <div className="flex items-center space-x-4">
          {status === 'loading' ? (
            <div className="w-20 h-8 rounded-lg bg-slate-800/40 animate-pulse" />
          ) : (
            <button
              onClick={handleConnectGmail}
              className="text-xs font-semibold uppercase tracking-wider font-inter text-slate-400 hover:text-white px-4 py-2 rounded-lg border border-white/5 hover:border-white/20 transition-all duration-300 bg-white/5 backdrop-blur-md"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Hero Visual Section */}
      <main className="flex-grow flex flex-col justify-center max-w-7xl mx-auto px-6 py-12 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-electricPurple/10 border border-electricPurple/30 text-electricPurple text-xs font-semibold uppercase tracking-widest font-inter"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Secure OAuth Connection</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="text-5xl md:text-6xl lg:text-7xl font-extrabold font-syne tracking-tight leading-none text-white"
            >
              Know before <br />
              you&apos;re <span className="bg-gradient-to-r from-electricPurple to-electricCyan bg-clip-text text-transparent">charged.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="text-slate-400 font-inter text-base md:text-lg leading-relaxed max-w-xl"
            >
              SubRadar connects directly to your Gmail and automatically tracks every single subscription—renewals, amounts, and upcoming forecasts. Zero manual entry. Setup in seconds.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4"
            >
              <button
                onClick={handleConnectGmail}
                className="group px-8 py-4 rounded-xl bg-electricPurple hover:bg-electricPurple/95 hover:shadow-[0_0_30px_rgba(124,58,237,0.45)] text-white font-bold font-syne text-base tracking-wide flex items-center justify-center space-x-2.5 transition-all duration-300 border border-electricPurple/50"
              >
                <span>Connect Gmail</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
              </button>
            </motion.div>
          </div>
        </div>

        {/* Below fold: Three Glassmorphism Feature Cards */}
        <section className="mt-24 pt-12 border-t border-white/5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Feature 1 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="glass-card p-6 rounded-2xl border border-white/10 hover:border-electricPurple/30 transition-all duration-300 hover:shadow-[0_0_20px_rgba(124,58,237,0.1)] group"
            >
              <div className="w-10 h-10 rounded-xl bg-electricPurple/10 border border-electricPurple/30 flex items-center justify-center text-electricPurple mb-4 group-hover:scale-105 transition-transform duration-300">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-white mb-2">Auto-scan Gmail</h3>
              <p className="text-sm text-slate-400 font-inter leading-relaxed">
                Connect once and our secure parser scans receipts, invoices, and payment confirmations from top services automatically.
              </p>
            </motion.div>

            {/* Feature 2 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="glass-card p-6 rounded-2xl border border-white/10 hover:border-electricCyan/30 transition-all duration-300 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)] group"
            >
              <div className="w-10 h-10 rounded-xl bg-electricCyan/10 border border-electricCyan/30 flex items-center justify-center text-electricCyan mb-4 group-hover:scale-105 transition-transform duration-300">
                <BellRing className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-white mb-2">Renewal Alerts</h3>
              <p className="text-sm text-slate-400 font-inter leading-relaxed">
                Receive gorgeous dark-themed HTML emails and direct Telegram notifications 7 days and 3 days before any charge hits.
              </p>
            </motion.div>

            {/* Feature 3 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="glass-card p-6 rounded-2xl border border-white/10 hover:border-electricPurple/30 transition-all duration-300 hover:shadow-[0_0_20px_rgba(124,58,237,0.1)] group"
            >
              <div className="w-10 h-10 rounded-xl bg-electricPurple/10 border border-electricPurple/30 flex items-center justify-center text-electricPurple mb-4 group-hover:scale-105 transition-transform duration-300">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-white mb-2">Spend Analytics</h3>
              <p className="text-sm text-slate-400 font-inter leading-relaxed">
                Visualize monthly trends, category divisions, and annual projection curves to trim down unused trials and save money.
              </p>
            </motion.div>

          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-6 border-t border-white/5 text-center text-xs text-slate-500 font-inter relative z-10">
        <p>&copy; {new Date().getFullYear()} SubRadar. Built with Next.js, Framer Motion, and Three.js. Direct standard PostgreSQL data tier.</p>
      </footer>
    </div>
  );
}
