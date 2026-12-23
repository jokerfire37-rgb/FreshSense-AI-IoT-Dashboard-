import { motion } from 'framer-motion';
import { Cloud, Droplets, Flame, Thermometer, Waves } from 'lucide-react';
import type { DataMode, SensorConnectionStatus, SensorReading, SensorSample } from '../types';
import { AnimatedNumber, Card, Sparkline } from './ui';

function LevelBadge({ level }: { level: string }) {
  const map: Record<string, string> = {
    Normal: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Elevated: 'bg-amber-50 text-amber-700 ring-amber-200',
    High: 'bg-red-50 text-red-600 ring-red-200',
    Received: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    'Demo preset': 'bg-blue-50 text-blue-700 ring-blue-200',
    'No Data': 'bg-gray-50 text-gray-400 ring-gray-200',
  };
  return <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ring-1 ${map[level]}`}>{level}</span>;
}

function statusLabel(status: SensorConnectionStatus): string {
  if (status === 'online') return 'ONLINE';
  if (status === 'stale') return 'STALE';
  if (status === 'waiting') return 'WAITING';
  if (status === 'unknown') return 'UNKNOWN';
  if (status === 'demo') return 'DEMO DATA';
  if (status === 'error') return 'ERROR';
  return 'OFFLINE';
}

function GasCard({ name, desc, value, data, color, icon: Icon, status }: {
  name: string; desc: string; value: number | null; data: number[]; color: string; icon: any; status: SensorConnectionStatus;
}) {
  const connected = status === 'online';
  const demo = status === 'demo';
  const indicatorColor = connected ? 'text-emerald-600' : demo ? 'text-blue-600' : 'text-red-500';
  const dotColor = connected ? 'bg-emerald-500' : demo ? 'bg-blue-500' : 'bg-red-500';
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: `${color}18` }}>
            <Icon className="h-5 w-5" style={{ color }} />
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#123C2D]">{name}</p>
            <p className="text-[11px] text-gray-400">{desc}</p>
          </div>
        </div>
        <span className={`flex items-center gap-1.5 text-[10px] font-bold ${indicatorColor}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
          {statusLabel(status)}
        </span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-[#123C2D]">
            {value !== null ? <AnimatedNumber value={value} /> : <span className="text-sm">Waiting for Sensor Data</span>}
          </p>
          <p className="text-[11px] font-semibold text-gray-400">RAW ADC · 0–4095 · NOT ppm</p>
        </div>
        <Sparkline data={data} color={color} />
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-gray-50 pt-3">
        <LevelBadge level={value === null ? 'No Data' : demo ? 'Demo preset' : 'Received'} />
        <p className="text-[10px] text-gray-400">{demo ? 'Illustrative preset' : 'Firebase reading'}</p>
      </div>
    </Card>
  );
}

export function SensorCards({ reading, history, status, mode = 'live' }: {
  reading: SensorReading; history: SensorSample[]; status: SensorConnectionStatus; mode?: DataMode;
}) {
  const connected = status === 'online';
  const demo = mode === 'demo';
  const indicatorColor = connected ? 'text-emerald-600' : demo ? 'text-blue-600' : 'text-red-500';
  const dotColor = connected ? 'bg-emerald-500' : demo ? 'bg-blue-500' : 'bg-red-500';
  const series = (k: 'MQ2' | 'MQ3' | 'MQ4') => history.map((h) => h[k]).filter((v): v is number => typeof v === 'number');
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <GasCard name="MQ2" desc="Smoke · combustible gas" value={reading.MQ2} data={series('MQ2')} color="#16A36A" icon={Cloud} status={status} />
      <GasCard name="MQ3" desc="Alcohol · VOC" value={reading.MQ3} data={series('MQ3')} color="#F97316" icon={Flame} status={status} />
      <GasCard name="MQ4" desc="Methane · CH₄" value={reading.MQ4} data={series('MQ4')} color="#8B5CF6" icon={Waves} status={status} />

      <Card className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50">
              <Thermometer className="h-5 w-5 text-sky-500" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#123C2D]">DHT11</p>
              <p className="text-[11px] text-gray-400">Temperature · Humidity</p>
            </div>
          </div>
          <span className={`flex items-center gap-1.5 text-[10px] font-bold ${indicatorColor}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
            {statusLabel(status)}
          </span>
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div>
            <p className="text-3xl font-extrabold tracking-tight text-[#123C2D]">
              {reading.temperature !== null ? <AnimatedNumber value={Math.round(reading.temperature * 10) / 10} suffix="°C" /> : <span className="text-sm">Waiting for Sensor Data</span>}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-sky-600">
              <Droplets className="h-3.5 w-3.5" />
              {reading.humidity !== null ? `${Math.round(reading.humidity)}% RH` : 'Waiting for Sensor Data'}
            </p>
          </div>
          <Sparkline data={history.map((h) => h.temperature).filter((v): v is number => typeof v === 'number')} color="#0EA5E9" />
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-gray-50 pt-3">
          <LevelBadge level={reading.humidity !== null ? demo ? 'Demo preset' : 'Received' : 'No Data'} />
          <p className="text-[10px] text-gray-400">{demo ? 'Illustrative preset' : 'Firebase reading'}</p>
        </div>
      </Card>
    </div>
  );
}

export function SensorStrip({ reading, history, status, error, mode = 'live' }: {
  reading: SensorReading; history: SensorSample[]; status: SensorConnectionStatus; error: string | null; mode?: DataMode;
}) {
  const items = [
    { label: 'MQ2', value: reading.MQ2, color: '#16A36A', bg: '#E6F7EE', icon: Cloud, data: history.map((h) => h.MQ2).filter((v): v is number => typeof v === 'number') },
    { label: 'MQ3', value: reading.MQ3, color: '#F97316', bg: '#FFF3E8', icon: Flame, data: history.map((h) => h.MQ3).filter((v): v is number => typeof v === 'number') },
    { label: 'MQ4', value: reading.MQ4, color: '#8B5CF6', bg: '#F3EFFF', icon: Waves, data: history.map((h) => h.MQ4).filter((v): v is number => typeof v === 'number') },
  ];
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-sm font-extrabold text-[#123C2D]">
            Sensor Readings
            <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${mode === 'demo' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
              {mode === 'demo' ? 'DEMO DATA' : 'REAL-TIME'}
            </span>
          </p>
          <p className="mt-1 text-[10px] text-gray-400">
            {reading.vegetable ? `Vegetable: ${reading.vegetable} · ` : ''}Status: {statusLabel(status)}
          </p>
        </div>
        <p className="text-[10px] text-gray-400">
          {mode === 'demo'
            ? 'Illustrative preset · no measurement timestamp'
            : `Last update: ${reading.timestamp === null ? 'Unavailable' : new Date(reading.timestamp).toLocaleString()}`}
        </p>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((it) => (
          <motion.div key={it.label} whileHover={{ y: -2 }} className="flex items-center justify-between gap-2 rounded-2xl border border-gray-100 bg-gray-50/60 p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: it.bg }}>
                <it.icon className="h-5 w-5" style={{ color: it.color }} />
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-400">{it.label} · RAW ADC (0–4095, not ppm)</p>
                <p className="text-lg font-extrabold text-[#123C2D]">{it.value ?? 'Waiting for Sensor Data'}</p>
              </div>
            </div>
            <Sparkline data={it.data} color={it.color} width={80} height={30} />
          </motion.div>
        ))}
        <motion.div whileHover={{ y: -2 }} className="flex items-center justify-between gap-2 rounded-2xl border border-gray-100 bg-gray-50/60 p-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50">
              <Thermometer className="h-5 w-5 text-sky-500" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-400">DHT11</p>
              <p className="text-lg font-extrabold text-[#123C2D]">{reading.temperature !== null && reading.humidity !== null ? `${reading.temperature}°C · ${reading.humidity}%` : 'Waiting for Sensor Data'}</p>
            </div>
          </div>
          <Sparkline data={history.map((h) => h.temperature).filter((v): v is number => typeof v === 'number')} color="#0EA5E9" width={80} height={30} />
        </motion.div>
      </div>
    </Card>
  );
}
