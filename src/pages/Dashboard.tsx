import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Play, ScanLine, ShieldAlert, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import { SensorStrip } from '../components/SensorCards';
import { Card } from '../components/ui';
import { assessCalibration, validateCalibrationValues, type CalibrationSettings, type CalibrationVerdict } from '../lib/calibration';
import { DEMO_CONDITIONS, type DemoConditionId, getDemoCondition } from '../lib/demoData';
import { CLASSIFICATION_META, VEGETABLES } from '../lib/profiles';
import type { DataMode, PageId, ScanRecord, SensorConnectionStatus, SensorReading, SensorSample, VegetableId } from '../types';

function StatCard({ label, value, sub, icon: Icon, color, bg, delay }: {
  label: string; value: number | null; sub: string; icon: any; color: string; bg: string; delay: number;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.5 }} whileHover={{ y: -3 }}>
      <Card className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: bg }}>
            <Icon className="h-5 w-5" style={{ color }} />
          </div>
          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
            <TrendingUp className="h-3 w-3" /> {label === 'Average Freshness Score' ? 'Saved scans' : 'Detection history'}
          </span>
        </div>
        <p className="mt-4 text-3xl font-extrabold tracking-tight text-[#123C2D]">{value ?? '—'}</p>
        <p className="text-sm font-bold text-gray-600">{label}</p>
        <p className="text-[11px] text-gray-400">{sub}</p>
      </Card>
    </motion.div>
  );
}

export function Dashboard({
  records, reading, history, setPage, selectedVeg, setSelectedVeg, onStartScan, sensorStatus, sensorError,
  liveReading, liveHistory, liveConnected, liveStatus, calibrationSettings, calibrationLoading, calibrationError,
  mode, onModeChange, demoConditionId, onDemoConditionChange,
}: {
  records: ScanRecord[]; reading: SensorReading; history: SensorSample[];
  setPage: (p: PageId) => void; selectedVeg: VegetableId; setSelectedVeg: (v: VegetableId) => void;
  onStartScan: () => void; sensorStatus: SensorConnectionStatus; sensorError: string | null;
  liveReading: SensorReading; liveHistory: SensorSample[]; liveConnected: boolean; liveStatus: SensorConnectionStatus;
  calibrationSettings: CalibrationSettings; calibrationLoading: boolean; calibrationError: string | null;
  mode: DataMode; onModeChange: (mode: DataMode) => void;
  demoConditionId: DemoConditionId; onDemoConditionChange: (condition: DemoConditionId) => void;
}) {
  const stats = useMemo(() => {
    const total = records.length;
    const fresh = records.filter((r) => r.classification === 'FRESH').length;
    const spoiled = records.filter((r) => r.classification === 'SPOILED').length;
    const scored = records.filter((r): r is ScanRecord & { freshness_score: number } => r.freshness_score !== null);
    const avg = scored.length
      ? Math.round(scored.reduce((a, r) => a + r.freshness_score, 0) / scored.length)
      : null;
    return { total, fresh, spoiled, avg };
  }, [records]);

  const demoCondition = getDemoCondition(demoConditionId);
  const liveValues = {
    MQ2: liveReading.MQ2,
    MQ3: liveReading.MQ3,
    MQ4: liveReading.MQ4,
    temperature: liveReading.temperature,
    humidity: liveReading.humidity,
  };
  const liveValuesValid = validateCalibrationValues(liveValues) === null;
  const liveAssessment = useMemo(() => {
    if (mode === 'demo' || calibrationLoading || calibrationError || !liveConnected || !liveValuesValid) return null;
    if (selectedVeg !== 'beetroot') {
      return { verdict: 'UNCERTAIN' as const, freshnessScore: null, readingsUsed: 0, averaged: null, reason: 'The saved reference profiles are configured for Beetroot only.' };
    }
    const now = Date.now();
    const recentHistory = liveHistory.filter((sample) => sample.t <= now + 60_000 && now - sample.t <= 15_000);
    return assessCalibration(recentHistory, calibrationSettings);
  }, [mode, calibrationLoading, calibrationError, liveConnected, liveValuesValid, selectedVeg, liveHistory, calibrationSettings]);
  const demoClassification = mode === 'demo' ? reading.freshness_status ?? null : null;
  const resultLabel = mode === 'demo'
    ? demoClassification ? CLASSIFICATION_META[demoClassification].label : null
    : liveAssessment?.verdict.replace(/_/g, ' ') ?? null;
  const resultScore = mode === 'demo' ? reading.freshness_score ?? null : liveAssessment?.freshnessScore ?? null;
  const liveResultVisual: Record<CalibrationVerdict, { color: string; bg: string; text: string; border: string }> = {
    FRESH: { color: '#16A36A', bg: '#E6F7EE', text: '#0E7A4F', border: '#A7E8C5' },
    SPOILED: { color: '#E65353', bg: '#FDECEC', text: '#B91C1C', border: '#F5B5B5' },
    NO_VEGETABLE_DETECTED: { color: '#6B7280', bg: '#F3F4F6', text: '#374151', border: '#D1D5DB' },
    UNCERTAIN: { color: '#E7A83E', bg: '#FEF6E0', text: '#9A6B0F', border: '#F5D98B' },
  };
  const resultVisual = mode === 'demo' && demoClassification
    ? CLASSIFICATION_META[demoClassification]
    : liveAssessment ? liveResultVisual[liveAssessment.verdict] : null;
  const ResultIcon = (mode === 'demo' ? demoClassification : liveAssessment?.verdict) === 'FRESH' ? CheckCircle2
    : (mode === 'demo' ? demoClassification : liveAssessment?.verdict) === 'SPOILED' ? ShieldAlert : ScanLine;
  const displayedVeg = mode === 'demo' ? 'beetroot' : selectedVeg;
  const liveResultUnavailable = calibrationLoading ? 'Loading Reference Profiles'
    : calibrationError ? 'REFERENCE LOAD ERROR'
      : liveStatus === 'waiting' ? 'Waiting for Sensor Data'
      : liveStatus === 'stale' ? 'STALE SENSOR DATA'
        : liveStatus === 'offline' ? 'OFFLINE'
          : liveStatus === 'error' ? 'FIREBASE CONNECTION ERROR'
            : !liveValuesValid ? 'Incomplete Sensor Data' : 'Waiting for Sensor Data';

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-white via-[#F2F8F0] to-[#E4F5E8] p-6 shadow-[0_8px_40px_rgba(18,60,45,0.08)] ring-1 ring-black/[0.04] sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#37D67A]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#123C2D] shadow-sm ring-1 ring-black/5">
                <span className={`h-2 w-2 rounded-full ${mode === 'demo' ? 'bg-blue-500' : 'animate-pulse bg-[#37D67A]'}`} />
                {mode === 'demo' ? 'DEMONSTRATION DATA · ILLUSTRATIVE PRESETS' : 'LIVE HARDWARE DATA · ESP32 · FIREBASE RTDB'}
              </span>
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-[#123C2D] sm:text-5xl lg:text-[3.4rem]">
              BEETROOT<br /><span className="text-[#16A36A]">FRESHNESS MONITOR</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-4 max-w-md text-[15px] leading-relaxed text-gray-500">
              {mode === 'demo'
                ? 'Explore illustrative Beetroot sensor presets for a practical project demonstration.'
                : 'Compare live Firebase sensor readings with room-air, fresh beetroot, and spoiled beetroot reference profiles.'}
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mt-7 flex flex-wrap gap-3">
              <button onClick={() => setPage('live')} className="group flex items-center gap-2 rounded-full bg-[#123C2D] px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-900/25 transition hover:bg-[#1B6B4A]">
                <Play className="h-4 w-4 fill-current" /> {mode === 'demo' ? 'Start Demo Monitor' : 'Start Live Scan'}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </button>
              <button onClick={() => setPage('analytics')} className="rounded-full bg-white px-6 py-3.5 text-sm font-bold text-[#123C2D] shadow-sm ring-1 ring-black/10 transition hover:bg-emerald-50">
                View Analytics
              </button>
            </motion.div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-[11px] font-semibold text-gray-400">
              <span>✓ RAW ADC · 0–4095 · not ppm</span>
              {mode === 'demo'
                ? <span>✓ Illustrative data · not measured</span>
                : <><span>✓ Website reference-distance detection</span><span>✓ Firebase live updates</span></>}
            </div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.6 }} className="relative">
            <img src="/images/hero-produce.png" alt="Fresh produce" className="h-56 w-full rounded-[1.75rem] object-cover shadow-2xl sm:h-64" />
            <div className="absolute -bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-xl backdrop-blur">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50"><ScanLine className="h-4 w-4 text-[#16A36A]" /></div>
              <div>
                <p className="text-xs font-extrabold text-[#123C2D]">{mode === 'demo' ? 'Beetroot Demo Preview' : 'Scanner Chamber Ready'}</p>
                <p className="text-[10px] text-gray-400">{mode === 'demo' ? 'Illustrative presets · not sensor measurements' : 'Place produce inside · press Start Analysis'}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-[220px] flex-1">
          <h2 className="text-sm font-extrabold text-[#123C2D]">Data source & practical demonstration</h2>
          <p className="mt-1 text-xs text-gray-500">
            {mode === 'demo'
              ? 'Demonstration values are illustrative presets, not experimentally measured results. They never write to Firebase.'
              : 'Live mode reads sensor values from Firebase Realtime Database and calculates the Beetroot result from saved references.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full bg-gray-100 p-1" role="group" aria-label="Sensor data source">
            <button type="button" aria-pressed={mode === 'live'} onClick={() => onModeChange('live')}
              className={`rounded-full px-3 py-2 text-[11px] font-bold transition ${mode === 'live' ? 'bg-[#123C2D] text-white shadow' : 'text-gray-500 hover:text-[#123C2D]'}`}>
              LIVE HARDWARE DATA
            </button>
            <button type="button" aria-pressed={mode === 'demo'} onClick={() => onModeChange('demo')}
              className={`rounded-full px-3 py-2 text-[11px] font-bold transition ${mode === 'demo' ? 'bg-blue-700 text-white shadow' : 'text-gray-500 hover:text-[#123C2D]'}`}>
              DEMONSTRATION DATA
            </button>
          </div>
          {mode === 'demo' && (
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500">
              Test condition
              <select value={demoConditionId} onChange={(event) => onDemoConditionChange(event.target.value as DemoConditionId)}
                className="max-w-[190px] rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-[#123C2D] ring-1 ring-black/10">
                {DEMO_CONDITIONS.map((condition) => <option key={condition.id} value={condition.id}>{condition.label}</option>)}
              </select>
            </label>
          )}
        </div>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Vegetables Scanned" value={stats.total} sub={mode === 'demo' ? 'Live Firebase history' : 'All detection sessions'} icon={ScanLine} color="#123C2D" bg="#EEF2EC" delay={0} />
        <StatCard label="Fresh Vegetables" value={stats.fresh} sub={mode === 'demo' ? 'Live Firebase history' : 'Classified FRESH'} icon={CheckCircle2} color="#16A36A" bg="#E6F7EE" delay={0.07} />
        <StatCard label="Spoiled Vegetables" value={stats.spoiled} sub={mode === 'demo' ? 'Live Firebase history' : 'Classified SPOILED'} icon={ShieldAlert} color="#E65353" bg="#FDECEC" delay={0.14} />
        <StatCard label="Average Freshness Score" value={stats.avg} sub={mode === 'demo' ? 'Live Firebase history' : 'Across all scans'} icon={TrendingUp} color="#0EA5E9" bg="#E8F4FD" delay={0.21} />
      </div>

      {/* Detection + result */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <div className="flex items-center gap-2.5">
            <ScanLine className="h-5 w-5 text-[#123C2D]" />
            <h2 className="text-base font-extrabold text-[#123C2D]">Vegetable Detection</h2>
          </div>
          <label className="mt-5 block text-[11px] font-bold uppercase tracking-widest text-gray-400">Select vegetable</label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {VEGETABLES.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedVeg(v.id)}
                disabled={mode === 'demo'}
                className={`rounded-2xl border px-2 py-3 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${displayedVeg === v.id ? 'border-[#123C2D] bg-[#123C2D] text-white shadow-lg' : 'border-gray-100 bg-gray-50/60 hover:border-emerald-200'}`}
              >
                <span className="block text-xl">{v.emoji}</span>
                <span className="mt-1 block text-[11px] font-bold">{v.name}</span>
              </button>
            ))}
          </div>
          {displayedVeg !== 'beetroot' && mode === 'live' && (
            <div className="mt-4 rounded-2xl bg-gray-50 p-3.5 text-xs font-semibold text-gray-600 ring-1 ring-gray-200">
              Automatic reference-based detection is currently configured for Beetroot only.
            </div>
          )}
          <button onClick={onStartScan} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#123C2D] py-4 text-sm font-bold text-white shadow-xl shadow-emerald-900/25 transition hover:bg-[#1B6B4A]">
            <Play className="h-4 w-4 fill-current" /> {mode === 'demo' ? 'Open Demo Monitor' : 'Start Analysis'}
          </button>
          <p className="mt-3 text-center text-[11px] text-gray-400">Experimental sensor assessment — not a food-safety certification.</p>
        </Card>

        <Card className="overflow-hidden lg:col-span-1">
          <div className="relative h-full min-h-[280px]">
            <img src="/images/scanner-chamber.png" alt="Scanner chamber" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#123C2D]/70 via-transparent to-transparent" />
            <motion.div animate={{ top: ['12%', '82%', '12%'] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }} className="absolute left-[18%] right-[18%] h-[3px] rounded-full bg-[#37D67A] shadow-[0_0_18px_#37D67A]" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl bg-white/90 px-4 py-3 backdrop-blur">
              <div>
                <p className="text-xs font-extrabold text-[#123C2D]">FS-Chamber v1</p>
                <p className="text-[10px] text-gray-400">ESP32 · 4-sensor array</p>
              </div>
              <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${mode === 'demo' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${mode === 'demo' ? 'bg-blue-500' : 'animate-pulse bg-emerald-500'}`} /> {mode === 'demo' ? 'DEMO PRESET' : 'SCANNING READY'}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          {resultLabel && resultVisual ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 12 }} className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: resultVisual.color, boxShadow: `0 12px 32px ${resultVisual.color}55` }}>
                <ResultIcon className="h-8 w-8 text-white" />
              </motion.div>
              <h3 className="mt-4 text-2xl font-extrabold" style={{ color: resultVisual.color }}>{resultLabel}</h3>
              <p className="mt-1 text-sm text-gray-500">
                {mode === 'demo'
                  ? `${demoCondition.label} · illustrative preset, not measured`
                  : liveAssessment?.reason ?? ''}
              </p>
              {resultScore !== null && (
                <div className="mt-4 rounded-full border px-5 py-2 text-sm font-bold" style={{ borderColor: resultVisual.border, background: resultVisual.bg, color: resultVisual.text }}>
                  {mode === 'demo' ? 'Illustrative freshness score' : 'Estimated freshness score'}: <span className="text-lg font-extrabold">{resultScore}%</span>
                </div>
              )}
              {mode === 'live' && liveAssessment && resultScore === null && (
                <p className="mt-3 text-xs font-semibold text-gray-400">Freshness score unavailable for this classification.</p>
              )}
              {mode === 'live' && resultScore !== null && <p className="mt-2 text-[10px] text-gray-400">Reference similarity index, not a scientifically validated probability or food-safety result.</p>}
              {mode === 'live' && <p className="mt-2 text-xs font-semibold text-gray-400">{liveReading.vegetable ?? 'Beetroot'} · Calculated from Firebase sensor values</p>}
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                <ScanLine className="h-8 w-8 text-[#16A36A]" />
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-[#123C2D]">{mode === 'demo' ? 'Waiting for Demonstration Data' : liveResultUnavailable}</h3>
              <p className="mt-1 max-w-[260px] text-sm text-gray-500">
                {mode === 'demo' ? 'Select an illustrative demonstration condition.' : liveAssessment?.reason ?? (calibrationLoading
                  ? 'Loading Firebase reference profiles.'
                  : calibrationError ? calibrationError
                    : liveStatus === 'stale' ? 'The latest Firebase sensor timestamp is stale.'
                    : liveStatus === 'offline' ? 'The sensor device is offline.'
                      : liveStatus === 'error' ? sensorError ?? 'Firebase sensor data is unavailable.'
                        : !liveValuesValid ? 'All five live sensor readings are required before classification.'
                          : 'Waiting for complete live readings from Firebase.')}
              </p>
              <button onClick={() => setPage('live')} className="mt-4 rounded-full bg-[#123C2D] px-5 py-2.5 text-xs font-bold text-white">Go to Live Detection</button>
            </div>
          )}
        </Card>
      </div>

      <SensorStrip reading={reading} history={history} status={sensorStatus} error={sensorError} mode={mode} />

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#123C2D]">SENSOR REFERENCE COMPARISON</h2>
            <p className="mt-1 text-xs text-gray-500">Live values come from Firebase; gas readings are raw ADC (0–4095), not ppm.</p>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${[calibrationSettings.room_air, calibrationSettings.fresh_vegetable, calibrationSettings.spoiled_vegetable].some((profile) => profile.source === 'example') ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {[calibrationSettings.room_air, calibrationSettings.fresh_vegetable, calibrationSettings.spoiled_vegetable].some((profile) => profile.source === 'example')
              ? 'INITIAL EXAMPLE REFERENCES · NOT MEASURED'
              : 'SAVED REFERENCE PROFILES'}
          </span>
        </div>
        {calibrationError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-200">
            Saved reference profiles could not be loaded. Classification is paused; example references are not being used. {calibrationError}
          </p>
        )}
        {calibrationLoading && <p className="mt-3 animate-pulse text-xs font-semibold text-gray-400">Loading saved reference profiles…</p>}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                <th className="px-3 py-3">Sensor</th>
                <th className="px-3 py-3">Room Air</th>
                <th className="px-3 py-3">Fresh Beetroot</th>
                <th className="px-3 py-3">Spoiled Beetroot</th>
                <th className="px-3 py-3">Live Firebase Reading</th>
              </tr>
            </thead>
            <tbody>
              {([
                ['MQ2 · RAW ADC', calibrationSettings.room_air.MQ2, calibrationSettings.fresh_vegetable.MQ2, calibrationSettings.spoiled_vegetable.MQ2, liveReading.MQ2, ''],
                ['MQ3 · RAW ADC', calibrationSettings.room_air.MQ3, calibrationSettings.fresh_vegetable.MQ3, calibrationSettings.spoiled_vegetable.MQ3, liveReading.MQ3, ''],
                ['MQ4 · RAW ADC', calibrationSettings.room_air.MQ4, calibrationSettings.fresh_vegetable.MQ4, calibrationSettings.spoiled_vegetable.MQ4, liveReading.MQ4, ''],
                ['Temperature', calibrationSettings.room_air.temperature, calibrationSettings.fresh_vegetable.temperature, calibrationSettings.spoiled_vegetable.temperature, liveReading.temperature, '°C'],
                ['Humidity', calibrationSettings.room_air.humidity, calibrationSettings.fresh_vegetable.humidity, calibrationSettings.spoiled_vegetable.humidity, liveReading.humidity, '%'],
              ] as const).map(([label, room, fresh, spoiled, current, unit]) => (
                <tr key={label} className="border-b border-gray-50 last:border-0">
                  <td className="px-3 py-3 font-bold text-[#123C2D]">{label}</td>
                  {[room, fresh, spoiled].map((value, index) => (
                    <td key={`${label}-${index}`} className="px-3 py-3 font-semibold text-gray-600">
                      {calibrationError || value === null ? 'Unavailable' : `${value}${unit}`}
                    </td>
                  ))}
                  <td className="px-3 py-3 font-extrabold text-[#123C2D]">
                    {current === null ? 'Waiting for Sensor Data' : `${current}${unit}`}
                    {liveStatus === 'stale' && current !== null && <span className="ml-2 text-[9px] font-bold text-amber-700">STALE</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[10px] text-gray-400">
          Estimated freshness score is a reference similarity index, not a scientifically validated probability. This prototype does not guarantee food safety.
        </p>
      </Card>

      {/* Algorithm explainer */}
      <Card className="p-6">
        <h3 className="text-sm font-extrabold text-[#123C2D]">{mode === 'demo' ? 'About demonstration data' : 'How the detection engine works'}</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(mode === 'demo'
            ? [
                ['1 · Select', 'Choose a supplied Beetroot demonstration condition.'],
                ['2 · Compare', 'Review its raw ADC and DHT11 preset values.'],
                ['3 · Illustrate', 'Scores and statuses are sample inputs, not measured results.'],
                ['4 · Isolate', 'Demo mode never writes to or replaces Firebase readings.'],
              ]
            : [
                ['1 · Sense', 'MQ2, MQ3, MQ4, temperature and humidity arrive from the live Firebase sensor record.'],
                ['2 · Normalize', 'Gas sensors are the primary inputs; temperature and humidity provide supporting context.'],
                ['3 · Compare', 'The website compares the reading with room-air, fresh beetroot and spoiled beetroot references.'],
                ['4 · Classify', 'The website displays FRESH, SPOILED, NO VEGETABLE DETECTED or UNCERTAIN.'],
              ]).map(([t, d]) => (
            <div key={t} className="rounded-2xl bg-gray-50/70 p-4">
              <p className="text-xs font-extrabold text-[#123C2D]">{t}</p>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">{d}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
