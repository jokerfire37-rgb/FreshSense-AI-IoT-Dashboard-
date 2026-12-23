import { useMemo, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  Legend, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Card } from '../components/ui';
import { distribution, exportCSV, filterByRange, trendData, vegetableComparison, type RangeKey } from '../lib/analytics';
import { DEMO_CONDITIONS, getDemoCondition, type DemoConditionId } from '../lib/demoData';
import { CLASSIFICATION_META } from '../lib/profiles';
import type { DataMode, ScanRecord } from '../types';

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'custom', label: 'Custom Range' },
];

function ChartCard({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-extrabold text-[#123C2D]">{title}</h3>
      <p className="text-[11px] text-gray-400">{sub}</p>
      <div className="mt-4 h-[260px]">{children}</div>
    </Card>
  );
}

const tooltipStyle = { borderRadius: 14, border: '1px solid #EEF2EC', fontSize: 12, fontWeight: 600 };

function DemoAnalytics({ selectedConditionId }: { selectedConditionId: DemoConditionId }) {
  const selectedCondition = getDemoCondition(selectedConditionId);
  const chartData = DEMO_CONDITIONS.map((condition) => ({
    id: condition.id,
    condition: condition.label,
    MQ2: condition.reading.MQ2,
    MQ3: condition.reading.MQ3,
    MQ4: condition.reading.MQ4,
    temp: condition.reading.temperature,
    hum: condition.reading.humidity,
    score: condition.reading.freshness_score,
    status: condition.reading.freshness_status,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#123C2D] sm:text-3xl">Demonstration Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">Beetroot condition comparison · supplied illustrative presets, not experimentally measured results.</p>
        <p className="mt-1 text-xs font-bold text-blue-700">Selected condition: {selectedCondition.label} · {selectedCondition.testCondition}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Gas Sensor Comparison" sub="RAW ADC (0–4095) · not ppm · selected condition highlighted">
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
              <XAxis dataKey="condition" angle={-12} textAnchor="end" interval={0} height={58} tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 4095]} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              {([
                ['MQ2', '#16A36A'],
                ['MQ3', '#F97316'],
                ['MQ4', '#8B5CF6'],
              ] as const).map(([key, color]) => (
                <Bar key={key} dataKey={key} name={`${key} · raw ADC`} radius={[5, 5, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.id} fill={color} fillOpacity={entry.id === selectedConditionId ? 1 : 0.55} />
                  ))}
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Temperature & Humidity" sub="Temperature °C and relative humidity % across demo conditions">
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
              <XAxis dataKey="condition" angle={-12} textAnchor="end" interval={0} height={58} tick={{ fontSize: 10 }} />
              <YAxis yAxisId="temperature" domain={[0, 40]} tick={{ fontSize: 11 }} />
              <YAxis yAxisId="humidity" orientation="right" domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Line yAxisId="temperature" type="monotone" dataKey="temp" name="Temperature °C" stroke="#0EA5E9" strokeWidth={2.5} />
              <Line yAxisId="humidity" type="monotone" dataKey="hum" name="Humidity %" stroke="#37D67A" strokeWidth={2.5} />
              {selectedCondition.reading.temperature !== null && <ReferenceDot x={selectedCondition.label} y={selectedCondition.reading.temperature} yAxisId="temperature" r={6} fill="#0EA5E9" stroke="#fff" strokeWidth={2} />}
              {selectedCondition.reading.humidity !== null && <ReferenceDot x={selectedCondition.label} y={selectedCondition.reading.humidity} yAxisId="humidity" r={6} fill="#37D67A" stroke="#fff" strokeWidth={2} />}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Freshness Score Comparison" sub="Score is unavailable for the room-air baseline; it is not treated as fresh or spoiled">
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
              <XAxis dataKey="condition" angle={-12} textAnchor="end" interval={0} height={58} tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="score" name="Illustrative freshness score" radius={[8, 8, 0, 0]}>
                {chartData.map((entry) => (
                  <Cell key={entry.id} fill={CLASSIFICATION_META[entry.status].color} fillOpacity={entry.id === selectedConditionId ? 1 : 0.55} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <Card className="p-5">
          <h3 className="text-sm font-extrabold text-[#123C2D]">Condition & Freshness Status</h3>
          <p className="text-[11px] text-gray-400">All values below are illustrative demonstration inputs.</p>
          <div className="mt-4 space-y-2">
            {chartData.map((condition) => {
              const meta = CLASSIFICATION_META[condition.status];
              return (
                <div key={condition.id} className={`flex items-center justify-between gap-3 rounded-2xl p-3 ${condition.id === selectedConditionId ? 'bg-blue-50 ring-1 ring-blue-200' : 'bg-gray-50'}`}>
                  <div>
                    <p className="text-xs font-bold text-[#123C2D]">{condition.condition}</p>
                    <p className="mt-0.5 text-[10px] text-gray-400">{condition.score === null ? 'Score: Not tested' : `Score: ${condition.score}%`}</p>
                  </div>
                  <span className="rounded-full px-3 py-1 text-[10px] font-bold" style={{ color: meta.text, background: meta.bg, border: `1px solid ${meta.border}` }}>
                    {meta.label}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[10px] font-semibold text-gray-500">Room-air baseline is a sensor reference only and is never freshness-classified.</p>
        </Card>
      </div>
    </div>
  );
}

export function Analytics({ records, mode = 'live', demoConditionId = 'room-baseline' }: {
  records: ScanRecord[]; mode?: DataMode; demoConditionId?: DemoConditionId;
}) {
  const [range, setRange] = useState<RangeKey>('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const filtered = useMemo(() => filterByRange(records, range, from, to), [records, range, from, to]);
  const trend = useMemo(() => trendData(filtered), [filtered]);
  const dist = useMemo(() => distribution(filtered), [filtered]);
  const vegComp = useMemo(() => vegetableComparison(filtered), [filtered]);
  const hasData = filtered.length > 0;

  if (mode === 'demo') return <DemoAnalytics selectedConditionId={demoConditionId} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#123C2D] sm:text-3xl">Freshness Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Trends, distributions and sensor comparisons from real detection sessions.</p>
        </div>
        <button onClick={() => exportCSV(filtered)} className="rounded-full bg-[#123C2D] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-900/20 hover:bg-[#1B6B4A]">
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map((r) => (
          <button key={r.key} onClick={() => setRange(r.key)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${range === r.key ? 'bg-[#123C2D] text-white shadow-lg' : 'bg-white text-gray-500 ring-1 ring-black/10 hover:bg-emerald-50'}`}>
            {r.label}
          </button>
        ))}
        {range === 'custom' && (
          <div className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 ring-1 ring-black/10">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-transparent text-xs font-semibold text-gray-600 outline-none" />
            <span className="text-xs text-gray-400">→</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="bg-transparent text-xs font-semibold text-gray-600 outline-none" />
          </div>
        )}
        <span className="ml-auto text-xs font-semibold text-gray-400">{filtered.length} scans in range</span>
      </div>

      {!hasData ? (
        <Card className="p-12 text-center">
          <p className="text-lg font-extrabold text-[#123C2D]">No data in this range</p>
          <p className="mt-1 text-sm text-gray-400">Run a live detection scan — analytics update automatically from real sessions. No fake data is shown.</p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title="Freshness Score Trend" sub="Score progression across sessions">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <defs><linearGradient id="score" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16A36A" stopOpacity={0.3} /><stop offset="100%" stopColor="#16A36A" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="score" name="Freshness" stroke="#16A36A" strokeWidth={2.5} fill="url(#score)" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Gas Sensor Comparison" sub="RAW ADC (0–4095) · not ppm — MQ2 vs MQ3 vs MQ4">
            <ResponsiveContainer>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Line type="monotone" dataKey="MQ2" name="MQ2 · raw ADC" stroke="#16A36A" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="MQ3" name="MQ3 · raw ADC" stroke="#F97316" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="MQ4" name="MQ4 · raw ADC" stroke="#8B5CF6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Detection Distribution" sub="Website classifications from saved Beetroot references">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={dist} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3} strokeWidth={0}>
                  {dist.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4">
              {dist.map((d) => (
                <span key={d.name} className="flex items-center gap-1.5 text-[11px] font-bold text-gray-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} /> {d.name} · {d.value}
                </span>
              ))}
            </div>
          </ChartCard>

          <ChartCard title="Temperature & Humidity Trend" sub="Environmental context per session">
            <ResponsiveContainer>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Line type="monotone" dataKey="temp" name="Temp °C" stroke="#0EA5E9" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="hum" name="Humidity %" stroke="#37D67A" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Vegetable-wise Freshness" sub="Average score per vegetable">
            <ResponsiveContainer>
              <BarChart data={vegComp}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
                <XAxis dataKey="vegetable" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="avgScore" name="Avg Score" radius={[8, 8, 0, 0]}>
                  {vegComp.map((v) => <Cell key={v.vegetable} fill={v.avgScore >= 90 ? '#16A36A' : v.avgScore >= 40 ? '#E7A83E' : '#E65353'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Spoilage Progression" sub="Freshness decline over time (inverse view)">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <defs><linearGradient id="spoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#E65353" stopOpacity={0.25} /><stop offset="100%" stopColor="#E65353" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2EC" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="score" name="Freshness" stroke="#E65353" strokeWidth={2.5} fill="url(#spoil)" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
