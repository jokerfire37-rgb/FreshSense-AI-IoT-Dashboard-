import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Play, RotateCcw, ShieldAlert, Square, TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SensorCards } from '../components/SensorCards';
import { Card, ScoreRing } from '../components/ui';
import { assessCalibration, validateCalibrationValues, type CalibrationSettings, type CalibrationVerdict } from '../lib/calibration';
import { getDemoCondition, type DemoConditionId } from '../lib/demoData';
import { CLASSIFICATION_META, VEGETABLES } from '../lib/profiles';
import type { AppSettings, DataMode, SensorConnectionStatus, SensorReading, SensorSample, VegetableId } from '../types';

type Phase = 'idle' | 'scanning' | 'done';

export function LiveDetection({
  reading, history, connected, status, settings, mode, demoConditionId,
  calibrationSettings, calibrationLoading, calibrationError,
}: {
  reading: SensorReading; history: SensorSample[]; connected: boolean; status: SensorConnectionStatus; settings: AppSettings;
  mode: DataMode; demoConditionId: DemoConditionId;
  calibrationSettings: CalibrationSettings; calibrationLoading: boolean; calibrationError: string | null;
}) {
  const [veg, setVeg] = useState<VegetableId>('beetroot');
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const samplesRef = useRef<SensorSample[]>([]);
  const timerRef = useRef<number | null>(null);
  const displayedVeg = mode === 'demo' ? 'beetroot' : veg;
  const demoCondition = getDemoCondition(demoConditionId);

  const liveValuesValid = validateCalibrationValues({
    MQ2: reading.MQ2,
    MQ3: reading.MQ3,
    MQ4: reading.MQ4,
    temperature: reading.temperature,
    humidity: reading.humidity,
  }) === null;
  const assessment = useMemo(() => {
    if (mode === 'demo' || calibrationLoading || calibrationError || !connected || !liveValuesValid) return null;
    if (displayedVeg !== 'beetroot') {
      return { verdict: 'UNCERTAIN' as const, freshnessScore: null, readingsUsed: 0, averaged: null, reason: 'Reference-based classification is configured for Beetroot only.' };
    }
    const now = Date.now();
    const recentHistory = history.filter((sample) => sample.t <= now + 60_000 && now - sample.t <= 15_000);
    return assessCalibration(recentHistory, calibrationSettings);
  }, [mode, calibrationLoading, calibrationError, connected, liveValuesValid, displayedVeg, history, calibrationSettings]);
  const demoClassification = mode === 'demo' ? reading.freshness_status ?? null : null;
  const verdict = mode === 'demo' ? demoClassification : assessment?.verdict ?? null;
  const score = mode === 'demo' ? reading.freshness_score ?? null : assessment?.freshnessScore ?? null;
  const verdictLabel = mode === 'demo'
    ? demoClassification ? CLASSIFICATION_META[demoClassification].label : null
    : assessment?.verdict.replace(/_/g, ' ') ?? null;
  const verdictVisual: Record<CalibrationVerdict, { color: string; bg: string; text: string }> = {
    FRESH: { color: '#16A36A', bg: '#E6F7EE', text: '#0E7A4F' },
    SPOILED: { color: '#E65353', bg: '#FDECEC', text: '#B91C1C' },
    NO_VEGETABLE_DETECTED: { color: '#6B7280', bg: '#F3F4F6', text: '#374151' },
    UNCERTAIN: { color: '#E7A83E', bg: '#FEF6E0', text: '#9A6B0F' },
  };
  const resultColor = mode === 'demo' && demoClassification
    ? CLASSIFICATION_META[demoClassification].color
    : assessment ? verdictVisual[assessment.verdict].color : '#6B7280';
  const ResultIcon = verdict === 'FRESH' ? CheckCircle2
    : verdict === 'SPOILED' ? ShieldAlert
      : verdict ? TriangleAlert : Play;
  const resultUnavailable = calibrationLoading ? 'Loading Reference Profiles'
    : calibrationError ? 'REFERENCE LOAD ERROR'
      : status === 'waiting' ? 'Waiting for Sensor Data'
      : status === 'stale' ? 'STALE SENSOR DATA'
        : status === 'offline' ? 'OFFLINE'
          : status === 'error' ? 'FIREBASE CONNECTION ERROR'
            : !liveValuesValid ? 'Incomplete Sensor Data' : 'Awaiting Analysis';
  const usesInitialExamples = [calibrationSettings.room_air, calibrationSettings.fresh_vegetable, calibrationSettings.spoiled_vegetable]
    .some((profile) => profile.source === 'example');
  const resultUnavailableReason = mode === 'demo' ? 'Select an illustrative demonstration condition.'
    : assessment?.reason ?? (calibrationLoading
      ? 'Loading reference profiles from Firebase.'
      : calibrationError ? calibrationError
        : status === 'stale' ? 'The Firebase sensor timestamp is stale; classification is paused.'
        : status === 'offline' ? 'The sensor device is offline; classification is paused.'
          : status === 'error' ? calibrationError ?? 'Firebase sensor data is unavailable.'
            : !liveValuesValid ? 'All five valid readings are required before classification.'
              : calibrationError ?? 'Waiting for live sensor readings from Firebase.');

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const start = () => {
    if (status === 'error') return;
    samplesRef.current = [];
    setPhase('scanning');
    setProgress(0);
    const duration = settings.stabilizationSeconds * 1000;
    const started = Date.now();
    timerRef.current = window.setInterval(() => {
      const p = Math.min(100, ((Date.now() - started) / duration) * 100);
      setProgress(p);
      if (p >= 100) {
        if (timerRef.current) clearInterval(timerRef.current);
        setPhase('done');
      }
    }, 100);
  };

  const stop = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase('idle');
    setProgress(0);
  };

  // Collect samples while scanning
  useEffect(() => {
    if (phase !== 'scanning') return;
    if (mode === 'live' && connected && reading.timestamp !== null) {
      const sample = { ...reading, t: reading.timestamp };
      if (!samplesRef.current.some((existing) => existing.t === sample.t)) {
        samplesRef.current.push(sample);
      }
      if (samplesRef.current.length > 200) samplesRef.current.shift();
    }
  }, [reading, phase, connected, mode]);

  useEffect(() => {
    if (phase !== 'scanning' || status !== 'error') return;
    if (timerRef.current) clearInterval(timerRef.current);
    setProgress(0);
    setPhase('idle');
  }, [phase, status]);

  const deviceStatusColor = mode === 'demo' ? 'text-blue-600' : connected ? 'text-emerald-600' : 'text-red-500';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#123C2D] sm:text-3xl">Live Detection</h1>
        <p className="mt-1 text-sm text-gray-500">
          {mode === 'demo'
            ? 'DEMONSTRATION DATA · Illustrative classroom presets, not experimentally measured.'
            : 'LIVE HARDWARE DATA · Website classification from Firebase sensor readings and saved references.'}
        </p>
        {mode === 'live' && calibrationError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-200">
            Saved reference profiles could not be loaded. Classification is paused; example references are not being used. {calibrationError}
          </p>
        )}
        {mode === 'live' && !calibrationLoading && !calibrationError && usesInitialExamples && (
          <p className="mt-3 rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
            Initial example references are active; they are not experimentally measured.
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Control */}
        <Card className="p-6">
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Vegetable profile</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {VEGETABLES.map((v) => (
              <button key={v.id} disabled={phase === 'scanning' || mode === 'demo'} onClick={() => { setVeg(v.id); setPhase('idle'); }}
                className={`rounded-2xl border px-2 py-3 text-center transition disabled:opacity-50 ${displayedVeg === v.id ? 'border-[#123C2D] bg-[#123C2D] text-white shadow-lg' : 'border-gray-100 bg-gray-50/60 hover:border-emerald-200'}`}>
                <span className="block text-xl">{v.emoji}</span>
                <span className="mt-1 block text-[11px] font-bold">{v.name}</span>
              </button>
            ))}
          </div>

          {mode === 'demo' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-200">
              <p className="text-sm font-extrabold text-blue-800">{demoCondition.label} · {demoCondition.testCondition}</p>
              <p className="mt-1 text-xs leading-relaxed text-blue-700">Illustrative preset for demonstration only; it is not a measured result and does not change Firebase.</p>
            </motion.div>
          )}

          {displayedVeg !== 'beetroot' && mode === 'live' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
              <p className="text-sm font-extrabold text-amber-800">Beetroot References Selected</p>
              <p className="mt-1 text-xs leading-relaxed text-amber-700">Automatic reference-based classification is configured for Beetroot only.</p>
            </motion.div>
          )}

          {phase === 'idle' && (
            <button onClick={start} disabled={status === 'error'}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#123C2D] py-4 text-sm font-bold text-white shadow-xl shadow-emerald-900/25 transition hover:bg-[#1B6B4A] disabled:cursor-not-allowed disabled:opacity-40">
              <Play className="h-4 w-4 fill-current" /> {mode === 'demo' ? 'START DEMO MONITOR' : 'START LIVE MONITOR'}
            </button>
          )}
          {phase === 'scanning' && (
            <button onClick={stop} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-red-500 py-4 text-sm font-bold text-white shadow-xl shadow-red-500/25 transition hover:bg-red-600">
              <Square className="h-4 w-4 fill-current" /> STOP
            </button>
          )}
          {phase === 'done' && (
            <button onClick={start} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#123C2D] py-4 text-sm font-bold text-white shadow-xl shadow-emerald-900/25 transition hover:bg-[#1B6B4A]">
              <RotateCcw className="h-4 w-4" /> MONITOR AGAIN
            </button>
          )}

          <div className="mt-5 space-y-2 text-xs text-gray-500">
            <div className="flex justify-between"><span>Stabilization</span><b className="text-[#123C2D]">{settings.stabilizationSeconds}s</b></div>
            <div className="flex justify-between"><span>Sensitivity</span><b className="text-[#123C2D]">×{settings.sensitivity}</b></div>
            <div className="flex justify-between"><span>Device</span><b className={deviceStatusColor}>{status.toUpperCase()}</b></div>
          </div>
        </Card>

        {/* Scanner visual */}
        <Card className="overflow-hidden">
          <div className="relative flex h-full min-h-[340px] flex-col">
            <img src="/images/scanner-chamber.png" alt="Scanner" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#123C2D]/80 via-[#123C2D]/10 to-transparent" />
            {phase === 'scanning' && (
              <>
                <motion.div animate={{ top: ['10%', '85%', '10%'] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} className="absolute left-[16%] right-[16%] h-[3px] rounded-full bg-[#37D67A] shadow-[0_0_22px_#37D67A]" />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <svg width="150" height="150" className="-rotate-90">
                    <circle cx="75" cy="75" r="66" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="8" />
                    <circle cx="75" cy="75" r="66" fill="none" stroke="#37D67A" strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 66} strokeDashoffset={2 * Math.PI * 66 - (progress / 100) * 2 * Math.PI * 66} />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                    <span className="text-3xl font-extrabold">{Math.round(progress)}%</span>
                    <span className="text-[10px] font-bold uppercase tracking-widest">Analyzing</span>
                  </div>
                </div>
              </>
            )}
            <div className="relative mt-auto p-5 text-white">
              <p className="text-sm font-extrabold">{phase === 'scanning' ? mode === 'demo' ? 'Reviewing demonstration preset…' : 'Monitoring live sensor stream…' : phase === 'done' ? 'Monitoring period complete' : 'Scanner idle'}</p>
              <p className="text-xs text-emerald-100/80">
                {mode === 'demo'
                  ? `${demoCondition.label} · illustrative preset, not measured`
                  : phase === 'scanning' ? `Firebase updates received · ${samplesRef.current.length} captured` : 'Website classification uses saved sensor references.'}
              </p>
              {phase === 'scanning' && (
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
                  <motion.div className="h-full rounded-full bg-[#37D67A]" animate={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Result */}
        <Card className="p-6">
          <AnimatePresence mode="wait">
            {phase === 'scanning' && (
              <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex gap-1.5">
                  {[0, 1, 2].map((i) => <motion.span key={i} animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, delay: i * 0.15, duration: 0.8 }} className="h-2.5 w-2.5 rounded-full bg-[#37D67A]" />)}
                </div>
                <p className="mt-4 text-sm font-bold text-[#123C2D]">{mode === 'demo' ? 'Demonstration preset selected' : 'Monitoring Firebase sensor updates…'}</p>
                <p className="mt-1 max-w-[260px] text-xs text-gray-400">
                  {mode === 'demo'
                    ? 'Illustrative values for project demonstration; no experimental measurement or Firebase write is performed.'
                    : 'The website compares the latest valid Firebase readings with the three Beetroot reference profiles.'}
                </p>
                <div className="mt-5 grid w-full grid-cols-3 gap-2 text-center">
                  {['MQ2', 'MQ3', 'MQ4'].map((s) => (
                    <div key={s} className="rounded-xl bg-gray-50 p-2.5">
                      <p className="text-[10px] font-bold text-gray-400">{s} · RAW ADC (0–4095)</p>
                      <p className="text-sm font-extrabold text-[#123C2D]">{reading[s as 'MQ2'] ?? '—'}</p>
                      <p className="text-[9px] text-gray-400">not ppm</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
            {phase === 'done' && (
              <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex h-full flex-col items-center text-center">
                {verdictLabel && (
                  <>
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 11 }} className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: resultColor, boxShadow: `0 14px 36px ${resultColor}55` }}>
                      <ResultIcon className="h-8 w-8 text-white" />
                    </motion.div>
                    <h3 className="mt-4 text-2xl font-extrabold" style={{ color: resultColor }}>{verdictLabel}</h3>
                    {score !== null && <div className="mt-4"><ScoreRing score={score} color={resultColor} size={140} /></div>}
                    {score !== null && <p className="mt-2 text-xs font-bold text-gray-500">{mode === 'demo' ? 'Illustrative freshness score' : 'Estimated freshness score'}</p>}
                    {mode === 'live' && score !== null && <p className="mt-1 text-[10px] text-gray-400">Reference similarity index, not a probability.</p>}
                    {mode === 'live' && score === null && <p className="mt-2 text-xs font-semibold text-gray-400">Freshness score unavailable for this classification.</p>}
                    {mode === 'live' && assessment?.reason && <p className="mt-3 max-w-[280px] text-xs text-gray-500">{assessment.reason}</p>}
                  </>
                )}
                {!verdictLabel && (
                  <>
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                      <Play className="h-7 w-7 text-[#16A36A]" />
                    </div>
                    <p className="mt-4 text-sm font-bold text-[#123C2D]">{mode === 'demo' ? 'Awaiting demonstration selection' : resultUnavailable}</p>
                    <p className="mt-1 max-w-[280px] text-xs text-gray-400">
                      {resultUnavailableReason}
                    </p>
                  </>
                )}
                <p className="mt-3 text-[10px] text-gray-400">
                  {mode === 'demo'
                    ? 'Demonstration values are illustrative, not measured.'
                    : 'Reference-based prototype assessment; not a food-safety guarantee.'}
                </p>
              </motion.div>
            )}
            {phase === 'idle' && (
              <motion.div key={verdictLabel ?? resultUnavailable} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full flex-col items-center justify-center text-center">
                {verdictLabel ? (
                  <>
                    <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: resultColor }}>
                      <ResultIcon className="h-8 w-8 text-white" />
                    </div>
                    <p className="mt-4 text-2xl font-extrabold" style={{ color: resultColor }}>{verdictLabel}</p>
                    {score !== null && <div className="mt-4"><ScoreRing score={score} color={resultColor} size={140} /></div>}
                    {score !== null && <p className="mt-2 text-xs font-bold text-gray-500">{mode === 'demo' ? 'Illustrative freshness score' : 'Estimated freshness score'}</p>}
                    {mode === 'live' && score !== null && <p className="mt-1 text-[10px] text-gray-400">Reference similarity index, not a probability.</p>}
                    {mode === 'live' && score === null && <p className="mt-2 text-xs font-semibold text-gray-400">Freshness score unavailable for this classification.</p>}
                    {mode === 'live' && assessment?.reason && <p className="mt-3 max-w-[280px] text-xs text-gray-500">{assessment.reason}</p>}
                  </>
                ) : (
                  <>
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                      <Play className="h-7 w-7 text-[#16A36A]" />
                    </div>
                    <p className="mt-4 text-sm font-bold text-[#123C2D]">{mode === 'demo' ? 'Awaiting analysis' : resultUnavailable}</p>
                    <p className="mt-1 max-w-[280px] text-xs text-gray-400">
                      {resultUnavailableReason}
                    </p>
                  </>
                )}
                <p className="mt-3 text-[10px] text-gray-400">
                  {mode === 'demo'
                    ? 'Demonstration values are illustrative, not measured.'
                    : 'Reference-based prototype assessment; not a food-safety guarantee.'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>

      <SensorCards reading={reading} history={history} status={status} mode={mode} />
    </div>
  );
}
