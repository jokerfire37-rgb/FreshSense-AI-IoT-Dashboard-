import { CheckCircle2, Database, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Card } from '../components/ui';
import { SensorCalibrationPanel } from '../components/SensorCalibrationPanel';
import { isFirebaseConfigured } from '../lib/firebase';
import type { ResetCalibrationNode, SaveCalibrationNode } from '../hooks/useCalibrationSettings';
import type { CalibrationSettings } from '../lib/calibration';
import type { AppSettings, SensorConnectionStatus, SensorReading, SensorSample } from '../types';

function Slider({ label, value, min, max, step, onChange, unit }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; unit: string;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs font-bold">
        <span className="text-gray-500">{label}</span>
        <span className="text-[#123C2D]">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[#16A36A]" />
    </div>
  );
}

export function Settings({
  settings, setSettings, connected, status, error, reading, history,
  calibrationSettings, localCalibrationNodes, saveCalibrationNode, resetCalibrationNode, calibrationLoading, calibrationError,
}: {
  settings: AppSettings; setSettings: (s: AppSettings) => void; connected: boolean; status: SensorConnectionStatus; error: string | null;
  reading: SensorReading; history: SensorSample[];
  calibrationSettings: CalibrationSettings; localCalibrationNodes: (keyof CalibrationSettings)[];
  saveCalibrationNode: SaveCalibrationNode; resetCalibrationNode: ResetCalibrationNode;
  calibrationLoading: boolean; calibrationError: string | null;
}) {
  const [saved, setSaved] = useState(false);

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2000); };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#123C2D] sm:text-3xl">Administrator Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Thresholds, scoring weights, device status and Firebase connection.</p>
      </div>

      <SensorCalibrationPanel reading={reading} history={history} connected={connected} status={status}
        calibrationSettings={calibrationSettings} localNodes={localCalibrationNodes}
        saveNode={saveCalibrationNode} resetNode={resetCalibrationNode}
        loading={calibrationLoading} firebaseError={calibrationError} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-[#123C2D]" />
            <h2 className="text-base font-extrabold text-[#123C2D]">Detection Parameters</h2>
          </div>
          <div className="mt-5 space-y-5">
            <Slider label="Stabilization duration" value={settings.stabilizationSeconds} min={3} max={20} step={1} unit="s" onChange={(v) => setSettings({ ...settings, stabilizationSeconds: v })} />
            <Slider label="Minimum samples" value={settings.minSamples} min={3} max={15} step={1} unit="" onChange={(v) => setSettings({ ...settings, minSamples: v })} />
            <Slider label="Detection sensitivity" value={settings.sensitivity} min={0.5} max={2} step={0.1} unit="×" onChange={(v) => setSettings({ ...settings, sensitivity: v })} />
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-widest text-gray-400">Scoring weights (normalized automatically)</p>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <Slider label="MQ2 weight" value={settings.weights.MQ2} min={0} max={0.6} step={0.05} unit="" onChange={(v) => setSettings({ ...settings, weights: { ...settings.weights, MQ2: v } })} />
            <Slider label="MQ3 weight" value={settings.weights.MQ3} min={0} max={0.6} step={0.05} unit="" onChange={(v) => setSettings({ ...settings, weights: { ...settings.weights, MQ3: v } })} />
            <Slider label="MQ4 weight" value={settings.weights.MQ4} min={0} max={0.6} step={0.05} unit="" onChange={(v) => setSettings({ ...settings, weights: { ...settings.weights, MQ4: v } })} />
            <Slider label="Environment weight" value={settings.weights.env} min={0} max={0.4} step={0.05} unit="" onChange={(v) => setSettings({ ...settings, weights: { ...settings.weights, env: v } })} />
          </div>
          <button onClick={save} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#123C2D] py-3.5 text-sm font-bold text-white shadow-lg hover:bg-[#1B6B4A]">
            {saved ? <><CheckCircle2 className="h-4 w-4" /> Saved</> : 'Save Parameters'}
          </button>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-[#123C2D]" />
            <h2 className="text-base font-extrabold text-[#123C2D]">Firebase & Device</h2>
          </div>
          <div className="mt-5 space-y-3">
            <div className={`rounded-2xl p-4 ring-1 ${isFirebaseConfigured ? 'bg-emerald-50 ring-emerald-200' : 'bg-amber-50 ring-amber-200'}`}>
              <p className="text-sm font-extrabold">{isFirebaseConfigured ? '✓ Firebase configured' : '⚠ Firebase not configured'}</p>
              <p className="mt-1 text-xs text-gray-500">
                {isFirebaseConfigured
                  ? 'Listening in real time to /vegetable_monitor and /vegetable_monitor_history.'
                  : 'Set VITE_FIREBASE_DATABASE_URL (see .env.example) to connect the ESP32. Sensor readings are not simulated.'}
              </p>
              {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
            </div>
            <div className="rounded-2xl bg-gray-50 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Device status</p>
              <div className="mt-2 flex items-center gap-2 text-sm font-bold">
                <span className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                {status === 'online' ? 'ONLINE — recent sensor update' : status === 'waiting' ? 'Waiting for Sensor Data' : status === 'stale' ? 'STALE — timestamp is old or unavailable' : status === 'offline' ? 'OFFLINE — device reported offline' : status === 'error' ? 'Firebase connection error' : 'Realtime Database disconnected'}
              </div>
              <p className="mt-1 text-[11px] text-gray-400">Expected nodes: MQ2 · MQ3 · MQ4 · temperature · humidity · timestamp · device_status</p>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500">Database URL override</label>
              <input value={settings.firebaseUrl} onChange={(e) => setSettings({ ...settings, firebaseUrl: e.target.value })} placeholder="https://your-project-default-rtdb.firebaseio.com"
                className="mt-1.5 w-full rounded-2xl bg-gray-50 px-4 py-3 text-sm font-semibold outline-none ring-1 ring-gray-100 focus:ring-emerald-300" />
              <p className="mt-1 text-[11px] text-gray-400">Stored locally. Restart required after changing Firebase env variables.</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="text-base font-extrabold text-[#123C2D]">Beetroot Detection Profile</h2>
        <p className="mt-1 text-xs leading-relaxed text-gray-500">
          The live monitor compares Firebase sensor readings with the room-air, fresh beetroot, and spoiled beetroot references above. Other vegetable profiles are not inferred from beetroot references.
        </p>
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
          This is an experimental sensor prototype, not a food-safety guarantee.
        </p>
      </Card>
    </div>
  );
}
