import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import type { SensorConnectionStatus } from '../types';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-3xl bg-white shadow-[0_2px_20px_rgba(18,60,45,0.06)] ring-1 ring-black/[0.04] ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function Sparkline({ data, color, width = 120, height = 36 }: { data: number[]; color: string; width?: number; height?: number }) {
  if (data.length < 2) return <div style={{ width, height }} className="flex items-center text-[10px] text-gray-300">awaiting data…</div>;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = Math.max(1, max - min);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - 3 - ((v - min) / range) * (height - 6)}`).join(' ');
  const id = `g-${color.replace('#', '')}`;
  return (
    <svg width={width} height={height} className="shrink-0">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${pts} ${width},${height}`} fill={`url(#${id})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={width} cy={height - 3 - ((data[data.length - 1] - min) / range) * (height - 6)} r="3" fill={color} />
    </svg>
  );
}

export function ScoreRing({ score, color, size = 150 }: { score: number; color: string; size?: number }) {
  const r = (size - 16) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF2EC" strokeWidth="10" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extrabold tracking-tight" style={{ color }}>{score}</span>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">Freshness</span>
      </div>
    </div>
  );
}

export function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0.4, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="inline-block tabular-nums"
    >
      {value}{suffix}
    </motion.span>
  );
}

export function StatusPill({ label, color, bg, text, border }: { label: string; color: string; bg: string; text: string; border: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
      style={{ background: bg, color: text, border: `1px solid ${border}` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

export function ConnectionDot({ connected, status }: { connected: boolean; status: SensorConnectionStatus }) {
  const labels: Record<SensorConnectionStatus, string> = {
    waiting: 'Waiting for Sensor Data',
    error: 'Connection Error',
    offline: 'OFFLINE',
    stale: 'STALE',
    unknown: 'Status Unavailable',
    online: 'ONLINE',
    demo: 'DEMONSTRATION DATA',
  };
  const demo = status === 'demo';
  const indicatorColor = connected ? 'bg-[#37D67A]' : demo ? 'bg-blue-500' : 'bg-red-400';
  return (
    <div className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 shadow-sm ring-1 ring-black/5">
      <span className="relative flex h-2.5 w-2.5">
        <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${indicatorColor}`} />
        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${connected ? 'bg-[#16A36A]' : demo ? 'bg-blue-600' : 'bg-red-500'}`} />
      </span>
      <span className="text-xs font-bold text-[#123C2D]">{labels[status]}</span>
      <span className="hidden text-[10px] font-medium text-gray-400 sm:inline">{demo ? 'Illustrative presets' : 'ESP32 · Firebase RTDB'}</span>
    </div>
  );
}
