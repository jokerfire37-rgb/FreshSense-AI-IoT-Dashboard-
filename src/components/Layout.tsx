import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, History, Leaf, LayoutDashboard, LogOut, Menu, ScanLine, Settings, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { DataMode, PageId, SensorConnectionStatus } from '../types';
import { ConnectionDot } from './ui';

const NAV: { id: PageId; label: string; icon: any }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live', label: 'Live Detection', icon: ScanLine },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'history', label: 'Detection History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#123C2D] to-[#1B6B4A] shadow-lg shadow-emerald-900/20">
        <Leaf className="h-5 w-5 text-[#37D67A]" strokeWidth={2.4} />
      </div>
      <div className="leading-tight">
        <p className="text-[17px] font-extrabold tracking-tight text-[#123C2D]">
          Fresh<span className="text-[#16A36A]">Sense</span> <span className="font-semibold text-gray-500">AI</span>
        </p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400">FoodTech Intelligence</p>
      </div>
    </div>
  );
}

export function Layout({
  page, setPage, connected, status, mode, children, userEmail, onSignOut, authError,
}: {
  page: PageId; setPage: (p: PageId) => void; connected: boolean; status: SensorConnectionStatus; mode: DataMode; children: ReactNode;
  userEmail: string; onSignOut: () => void; authError: string | null;
}) {
  const [open, setOpen] = useState(false);
  const active = page === 'detail' ? 'history' : page;

  const sidebar = (
    <div className="flex h-full flex-col p-5">
      <Logo />
      <nav className="mt-8 flex flex-col gap-1.5">
        {NAV.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { setPage(item.id); setOpen(false); }}
              className={`group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all ${
                isActive ? 'bg-[#123C2D] text-white shadow-lg shadow-emerald-900/20' : 'text-gray-500 hover:bg-emerald-50 hover:text-[#123C2D]'
              }`}
            >
              <Icon className={`h-[18px] w-[18px] ${isActive ? 'text-[#37D67A]' : 'text-gray-400 group-hover:text-[#16A36A]'}`} />
              {item.label}
              {item.id === 'live' && connected && (
                <span className="ml-auto flex h-2 w-2"><span className="absolute h-2 w-2 animate-ping rounded-full bg-[#37D67A] opacity-70" /><span className="relative h-2 w-2 rounded-full bg-[#37D67A]" /></span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto rounded-3xl bg-gradient-to-br from-[#123C2D] to-[#1B6B4A] p-4 text-white">
        <p className="text-xs font-bold uppercase tracking-widest text-[#37D67A]">{mode === 'demo' ? 'Demonstration Data' : 'ESP32 Node'}</p>
        <p className="mt-1.5 text-sm font-semibold leading-snug">{mode === 'demo' ? 'Beetroot · 4 test conditions' : 'MQ2 · MQ3 · MQ4 · DHT11'}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/70">
          {mode === 'demo' ? 'Illustrative presets only; no Firebase data is changed.' : 'Streaming raw ADC + environment to Firebase Realtime Database.'}
        </p>
        <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold">
          <span className={`h-2 w-2 rounded-full ${connected ? 'bg-[#37D67A]' : 'bg-red-400'}`} />
          {status === 'online' ? 'Device online' : status === 'waiting' ? 'Waiting for Sensor Data' : status === 'stale' ? 'Sensor data stale' : status === 'offline' ? 'ESP32 offline' : status === 'error' ? 'Firebase connection error' : 'Device status unavailable'}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8F5] font-sans text-[#1A1A1A]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-black/[0.05] bg-white/80 backdrop-blur-xl lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden" />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', damping: 28 }} className="fixed inset-y-0 left-0 z-50 w-[270px] bg-white lg:hidden">
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-black/[0.05] bg-[#F7F8F5]/85 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-black/5 lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5 text-[#123C2D]" />
            </button>
            <div className="lg:hidden"><Logo /></div>
            <div className="hidden lg:block">
              <p className="text-sm font-bold capitalize text-[#123C2D]">{NAV.find((n) => n.id === active)?.label ?? 'Detail'}</p>
              <p className="text-[11px] text-gray-400">FreshSense AI · Intelligent Produce Monitoring</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2 py-2 text-[9px] font-extrabold tracking-wide sm:px-3 sm:text-[10px] ${mode === 'demo' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
              <span className="sm:hidden">{mode === 'demo' ? 'DEMO DATA' : 'LIVE DATA'}</span>
              <span className="hidden sm:inline">{mode === 'demo' ? 'DEMONSTRATION DATA' : 'LIVE HARDWARE DATA'}</span>
            </span>
            <ConnectionDot connected={connected} status={status} />
            <button onClick={() => setPage('dashboard')} className="hidden items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#123C2D] shadow-sm ring-1 ring-black/5 hover:bg-emerald-50 sm:flex">
              <LayoutDashboard className="h-3.5 w-3.5" /> Home
            </button>
            <button onClick={onSignOut} aria-label={`Sign out ${userEmail}`} title={`Sign out ${userEmail}`}
              className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-bold text-[#123C2D] shadow-sm ring-1 ring-black/5 hover:bg-emerald-50">
              <LogOut className="h-3.5 w-3.5" /><span className="hidden sm:inline">Sign out</span>
            </button>
            {open && <button onClick={() => setOpen(false)} className="rounded-full bg-white p-2 shadow-sm lg:hidden"><X className="h-4 w-4" /></button>}
          </div>
        </header>
        <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {authError && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-200">{authError}</p>}
          <AnimatePresence mode="wait">
            <motion.div key={page} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
