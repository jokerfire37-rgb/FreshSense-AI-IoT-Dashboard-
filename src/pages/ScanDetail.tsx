import { ArrowLeft, CheckCircle2, ShieldAlert, TriangleAlert } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, ScoreRing, StatusPill } from '../components/ui';
import { CLASSIFICATION_META, VEGETABLES } from '../lib/profiles';
import type { ScanRecord } from '../types';

export function ScanDetail({ record, onBack }: { record: ScanRecord; onBack: () => void }) {
  const veg = VEGETABLES.find((v) => v.id === record.vegetable_type);
  const meta = record.classification ? CLASSIFICATION_META[record.classification] : null;
  const statusColor = meta?.color ?? '#6B7280';
  const Icon = record.classification === 'FRESH' ? CheckCircle2 : record.classification === 'SPOILED' ? ShieldAlert : TriangleAlert;

  const gasData = [
    { name: 'MQ2', value: record.MQ2, fill: '#16A36A' },
    { name: 'MQ3', value: record.MQ3, fill: '#F97316' },
    { name: 'MQ4', value: record.MQ4, fill: '#8B5CF6' },
  ];
  const envData = [
    { name: 'Temp °C', value: record.temperature },
    { name: 'Humidity %', value: record.humidity },
  ];

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-[#123C2D] hover:text-[#16A36A]">
        <ArrowLeft className="h-4 w-4" /> Back to History
      </button>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full" style={{ background: statusColor, boxShadow: `0 14px 36px ${statusColor}55` }}>
            <Icon className="h-8 w-8 text-white" />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold" style={{ color: statusColor }}>{meta?.label ?? 'Freshness status unavailable'}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {record.classification === 'FRESH' ? 'The vegetable appears fresh.'
              : record.classification === 'POSSIBLY_SPOILING' ? 'Early signs of quality deterioration detected.'
                : record.classification === 'SPOILED' ? 'Significant spoilage-related sensor changes detected.'
                  : record.classification === 'NO_VEGETABLE_DETECTED' ? 'The sensor reading is closest to the room-air baseline.'
                    : record.classification === 'INCONCLUSIVE' ? 'The available reference comparison is ambiguous.'
                      : 'No valid freshness classification is available for this record.'}
          </p>
          {record.freshness_score !== null ? (
            <div className="mt-4 flex justify-center"><ScoreRing score={record.freshness_score} color={statusColor} size={150} /></div>
          ) : (
            <p className="mt-4 text-sm font-semibold text-gray-400">Freshness score unavailable</p>
          )}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {meta && <StatusPill label={meta.label} color={meta.color} bg={meta.bg} text={meta.text} border={meta.border} />}
            {record.confidence !== null && <span className="rounded-full bg-gray-50 px-3 py-1 text-xs font-bold text-gray-600 ring-1 ring-gray-200">Confidence {record.confidence}%</span>}
          </div>
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
            Experimental sensor-based assessment — not a food-safety certification.
          </p>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#123C2D]">{veg ? `${veg.emoji} ${veg.name}` : record.vegetable_name ?? 'Produce'} · {record.scan_id}</h2>
              <p className="text-xs text-gray-400">{record.timestamp === null ? 'Timestamp unavailable' : `${new Date(record.timestamp).toLocaleString('en-GB')} · Firebase sensor record`}</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">Firebase RTDB</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ['MQ2', record.MQ2 ?? '—', '#16A36A'], ['MQ3', record.MQ3 ?? '—', '#F97316'], ['MQ4', record.MQ4 ?? '—', '#8B5CF6'],
              ['Temp', record.temperature === null ? '—' : `${record.temperature}°C`, '#0EA5E9'],
              ['Humidity', record.humidity === null ? '—' : `${record.humidity}%`, '#37D67A'],
            ].map(([label, val, color]) => (
              <div key={label as string} className="rounded-2xl bg-gray-50/70 p-4 text-center">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{label}</p>
                <p className="mt-1 text-xl font-extrabold" style={{ color: color as string }}>{val}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs font-extrabold text-[#123C2D]">Gas sensor readings (raw ADC)</p>
              <div className="mt-2 h-[180px]">
                <ResponsiveContainer>
                  <BarChart data={gasData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #EEF2EC', fontSize: 12 }} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#16A36A" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#123C2D]">Environmental context</p>
              <div className="mt-2 h-[180px]">
                <ResponsiveContainer>
                  <AreaChart data={envData}>
                    <defs><linearGradient id="env" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0EA5E9" stopOpacity={0.3} /><stop offset="100%" stopColor="#0EA5E9" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #EEF2EC', fontSize: 12 }} />
                    <Area type="monotone" dataKey="value" stroke="#0EA5E9" strokeWidth={2.5} fill="url(#env)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
