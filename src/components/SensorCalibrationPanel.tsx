import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ChevronDown, RotateCcw, Save } from 'lucide-react';
import { Card } from './ui';
import {
  assessCalibration,
  averageReadings,
  CALIBRATION_FIELDS,
  isCompleteCalibration,
  validateCalibrationValues,
  validateDetectionConfiguration,
  type CalibrationField,
  type CalibrationProfileId,
  type CalibrationReference,
  type CalibrationSettings,
  type DetectionConfiguration,
} from '../lib/calibration';
import type { ResetCalibrationNode, SaveCalibrationNode } from '../hooks/useCalibrationSettings';
import type { SensorConnectionStatus, SensorReading, SensorSample } from '../types';

const PROFILE_SECTIONS: { id: CalibrationProfileId; title: string; description: string }[] = [
  { id: 'room_air', title: 'Room Air Calibration', description: 'Reference air values are not classified as a vegetable.' },
  { id: 'fresh_vegetable', title: 'Fresh Beetroot Calibration', description: 'Initial example values can be replaced with measured averages.' },
  { id: 'spoiled_vegetable', title: 'Spoiled Beetroot Calibration', description: 'Initial example values can be replaced with measured averages.' },
];

function profileReady(profile: CalibrationReference): boolean {
  return isCompleteCalibration(profile);
}

function formattedDate(timestamp: number | null): string {
  return timestamp === null ? 'Never' : new Date(timestamp).toLocaleString();
}

function fieldError(key: CalibrationField, value: number | null): string | null {
  const field = CALIBRATION_FIELDS.find((item) => item.key === key)!;
  if (value === null || !Number.isFinite(value)) return 'Required';
  return value < field.min || value > field.max ? `${field.min}–${field.max}` : null;
}

function ReferenceSection({
  id, title, description, profile, editing, onEdit, onFieldChange, onSave, onReset, onCapture,
  captureSeconds, captureTarget, captureCount, minimumValidReadings, connected, saving,
}: {
  id: CalibrationProfileId; title: string; description: string; profile: CalibrationReference;
  editing: boolean; onEdit: (id: CalibrationProfileId, editing: boolean) => void;
  onFieldChange: (id: CalibrationProfileId, field: CalibrationField, value: number | null) => void;
  onSave: (id: CalibrationProfileId) => void; onReset: (id: CalibrationProfileId) => void;
  onCapture: (id: CalibrationProfileId) => void;
  captureSeconds: number;
  captureTarget: CalibrationProfileId | null; captureCount: number; minimumValidReadings: number;
  connected: boolean; saving: boolean;
}) {
  const activeCapture = captureTarget === id;
  const validationError = validateCalibrationValues(profile);
  const isAvailable = profileReady(profile);
  const isExample = profile.source === 'example';
  const statusClass = isAvailable ? isExample ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700';

  return (
    <details open={id === 'room_air'} className="group rounded-2xl border border-gray-100 bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4">
        <span>
          <span className="block text-sm font-extrabold text-[#123C2D]">{title}</span>
          <span className="mt-1 block text-xs text-gray-500">{description}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusClass}`}>
            {isAvailable ? isExample ? 'INITIAL EXAMPLE' : 'SAVED' : 'INCOMPLETE'}
          </span>
          <ChevronDown className="h-4 w-4 text-gray-400 transition group-open:rotate-180" />
        </span>
      </summary>
      <div className="border-t border-gray-100 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CALIBRATION_FIELDS.map((field) => {
            const error = fieldError(field.key, profile[field.key]);
            return (
              <label key={field.key} className="block">
                <span className="text-[11px] font-bold text-gray-500">{field.label}</span>
                <div className="mt-1 flex items-center rounded-xl bg-gray-50 ring-1 ring-gray-100 focus-within:ring-emerald-300">
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={profile[field.key] ?? ''}
                    disabled={!editing || saving}
                    onChange={(event) => onFieldChange(id, field.key, event.target.value === '' ? null : Number(event.target.value))}
                    className="w-full min-w-0 bg-transparent px-3 py-2.5 text-sm font-bold text-[#123C2D] outline-none disabled:opacity-70"
                  />
                  <span className="pr-3 text-[10px] text-gray-400">{field.unit}</span>
                </div>
                {editing && error && <span className="mt-1 block text-[10px] text-red-600">{error}</span>}
              </label>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onEdit(id, !editing)} disabled={saving || activeCapture}
            className="rounded-full bg-white px-3.5 py-2 text-[11px] font-bold text-[#123C2D] ring-1 ring-black/10 hover:bg-emerald-50 disabled:opacity-50">
            {editing ? 'Cancel Editing' : 'Edit Values'}
          </button>
          <button type="button" onClick={() => onCapture(id)} disabled={!connected || captureTarget !== null || saving}
            className="rounded-full bg-blue-50 px-3.5 py-2 text-[11px] font-bold text-blue-700 ring-1 ring-blue-100 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50">
            {activeCapture ? `Capturing · ${captureCount} readings` : `Capture Live Readings · ${captureSeconds}s`}
          </button>
          {activeCapture && <span className="text-[10px] font-semibold text-blue-700">Needs {minimumValidReadings} valid readings</span>}
          <button type="button" onClick={() => onSave(id)} disabled={!editing || validationError !== null || saving || activeCapture}
            className="flex items-center gap-1.5 rounded-full bg-[#123C2D] px-3.5 py-2 text-[11px] font-bold text-white hover:bg-[#1B6B4A] disabled:cursor-not-allowed disabled:opacity-40">
            <Save className="h-3.5 w-3.5" /> Save Reference
          </button>
          <button type="button" onClick={() => onReset(id)} disabled={saving || activeCapture}
            className="flex items-center gap-1.5 rounded-full bg-gray-50 px-3.5 py-2 text-[11px] font-bold text-gray-600 ring-1 ring-gray-100 hover:bg-gray-100 disabled:opacity-50">
            <RotateCcw className="h-3.5 w-3.5" /> Reset Values
          </button>
        </div>

        {!connected && (
          <p className="mt-3 text-[11px] text-gray-400">Live capture requires a current ONLINE Firebase sensor stream.</p>
        )}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10px] text-gray-400">
          <span>Last calibration: {profile.calibratedAt === null && isExample ? 'Example values · not calibrated' : formattedDate(profile.calibratedAt)}</span>
          <span>Source: {profile.source === 'example' ? 'Initial example · not measured' : profile.source ?? 'not saved'}</span>
        </div>
      </div>
    </details>
  );
}

function ConfigurationInput({ label, value, min, max, step, onChange, help, disabled }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void; help: string; disabled: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-gray-600">{label}</span>
      <input type="number" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full rounded-xl bg-gray-50 px-3 py-2.5 text-sm font-bold text-[#123C2D] outline-none ring-1 ring-gray-100 focus:ring-emerald-300" />
      <span className="mt-1 block text-[10px] text-gray-400">{help}</span>
    </label>
  );
}

export function SensorCalibrationPanel({
  reading, history, connected, status, calibrationSettings: saved, localNodes, saveNode, resetNode, loading, firebaseError,
}: {
  reading: SensorReading; history: SensorSample[]; connected: boolean; status: SensorConnectionStatus;
  calibrationSettings: CalibrationSettings;
  localNodes: (keyof CalibrationSettings)[]; saveNode: SaveCalibrationNode; resetNode: ResetCalibrationNode;
  loading: boolean; firebaseError: string | null;
}) {
  const [draft, setDraft] = useState<CalibrationSettings>(saved);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [editing, setEditing] = useState<Partial<Record<CalibrationProfileId, boolean>>>({});
  const [captureTarget, setCaptureTarget] = useState<CalibrationProfileId | null>(null);
  const [captureCount, setCaptureCount] = useState(0);
  const [configurationEditing, setConfigurationEditing] = useState(false);
  const captureSamplesRef = useRef<SensorReading[]>([]);
  const lastCapturedTimestampRef = useRef<number | null>(null);
  const captureTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (captureTarget === null && !Object.values(editing).some(Boolean) && !configurationEditing) {
      setDraft(saved);
    }
  }, [saved, captureTarget, editing, configurationEditing]);

  useEffect(() => () => {
    if (captureTimerRef.current !== null) window.clearTimeout(captureTimerRef.current);
  }, []);

  useEffect(() => {
    if (!captureTarget) return;
    if (!connected) {
      if (captureTimerRef.current !== null) window.clearTimeout(captureTimerRef.current);
      captureTimerRef.current = null;
      setCaptureTarget(null);
      setFeedback({ kind: 'error', message: 'Live capture stopped because the sensor stream is no longer ONLINE.' });
      return;
    }
    if (reading.timestamp === null
      || (lastCapturedTimestampRef.current !== null && reading.timestamp <= lastCapturedTimestampRef.current)) return;
    lastCapturedTimestampRef.current = reading.timestamp;
    if (averageReadings([reading])) {
      captureSamplesRef.current.push(reading);
      setCaptureCount(captureSamplesRef.current.length);
    }
  }, [captureTarget, connected, reading]);

  const captureStart = (id: CalibrationProfileId) => {
    if (!connected) {
      setFeedback({ kind: 'error', message: 'Capture requires an ONLINE Firebase sensor stream.' });
      return;
    }
    if (captureTarget !== null) return;
    setFeedback(null);
    setCaptureCount(0);
    captureSamplesRef.current = [];
    lastCapturedTimestampRef.current = reading.timestamp;
    setCaptureTarget(id);
    const minimum = saved.detection.minimumValidReadings;
    captureTimerRef.current = window.setTimeout(() => {
      const readings = captureSamplesRef.current;
      const average = averageReadings(readings);
      setCaptureTarget(null);
      captureTimerRef.current = null;
      if (readings.length < minimum || average === null) {
        setFeedback({ kind: 'error', message: `Capture collected ${readings.length} valid readings; at least ${minimum} are required. No reference was changed.` });
        return;
      }
      setDraft((current) => ({
        ...current,
        [id]: { ...current[id], ...average, source: 'capture' },
      }));
      setEditing((current) => ({ ...current, [id]: true }));
      setFeedback({ kind: 'success', message: `Captured ${readings.length} live readings over ${saved.detection.captureSeconds} seconds. Review the average and select Save Reference.` });
    }, saved.detection.captureSeconds * 1000);
  };

  const saveProfile = (id: CalibrationProfileId, profile: CalibrationReference, source: 'manual' | 'capture') => {
    const validation = validateCalibrationValues(profile);
    if (validation) {
      setFeedback({ kind: 'error', message: validation });
      return;
    }
    const nextProfile = { ...profile, calibratedAt: Date.now(), source };
    setFeedback(null);
    try {
      saveNode(id, nextProfile);
      setDraft((current) => ({ ...current, [id]: nextProfile }));
      setEditing((current) => ({ ...current, [id]: false }));
      setFeedback({ kind: 'success', message: `${PROFILE_SECTIONS.find((section) => section.id === id)?.title} saved in this browser.` });
    } catch (error: unknown) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Unable to save calibration reference.' });
    }
  };

  const saveDetection = () => {
    const validation = validateDetectionConfiguration(draft.detection);
    if (validation) {
      setFeedback({ kind: 'error', message: validation });
      return;
    }
    const nextDetection: DetectionConfiguration = { ...draft.detection, savedAt: Date.now() };
    setFeedback(null);
    try {
      saveNode('detection', nextDetection);
      setDraft((current) => ({ ...current, detection: nextDetection }));
      setConfigurationEditing(false);
      setFeedback({ kind: 'success', message: 'Detection configuration saved in this browser.' });
    } catch (error: unknown) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Unable to save detection configuration.' });
    }
  };

  const resetProfile = (id: CalibrationProfileId) => {
    setFeedback(null);
    try {
      const shared = resetNode(id);
      setDraft((current) => ({ ...current, [id]: shared }));
      setEditing((current) => ({ ...current, [id]: false }));
      setFeedback({ kind: 'success', message: `${PROFILE_SECTIONS.find((section) => section.id === id)?.title} reset to the shared values.` });
    } catch (error: unknown) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Unable to reset calibration reference.' });
    }
  };

  const resetDetection = () => {
    setFeedback(null);
    try {
      const shared = resetNode('detection');
      setDraft((current) => ({ ...current, detection: shared }));
      setConfigurationEditing(false);
      setFeedback({ kind: 'success', message: 'Detection configuration reset to the shared values.' });
    } catch (error: unknown) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Unable to reset detection configuration.' });
    }
  };

  const activeHistory = useMemo(() => {
    if (!connected) return [];
    const now = Date.now();
    return history.filter((sample) => sample.t <= now + 60_000 && now - sample.t <= 15_000);
  }, [connected, history]);
  const assessment = useMemo(
    () => firebaseError ? null : connected
      ? assessCalibration(activeHistory, saved)
      : { verdict: 'UNCERTAIN' as const, freshnessScore: null, readingsUsed: 0, reason: `Live device status is ${status.toUpperCase()}; waiting for current readings.`, averaged: null },
    [activeHistory, connected, saved, status, firebaseError],
  );
  const calibratedCount = PROFILE_SECTIONS.filter(({ id }) => profileReady(saved[id])).length;
  const detectionError = validateDetectionConfiguration(draft.detection);
  const configurationDisabled = !configurationEditing || loading;

  const updateProfileField = (id: CalibrationProfileId, field: CalibrationField, value: number | null) => {
    setDraft((current) => ({ ...current, [id]: { ...current[id], [field]: value, source: 'manual' } }));
  };

  const updateDetection = (field: keyof DetectionConfiguration, value: number) => {
    setDraft((current) => ({ ...current, detection: { ...current.detection, [field]: value } }));
  };

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50">
          <Activity className="h-5 w-5 text-[#16A36A]" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-[#123C2D]">SENSOR CALIBRATION &amp; REFERENCE SETTINGS</h2>
          <p className="mt-1 text-xs text-gray-500">Shared references are read from Firebase under /vegetable_calibration. Changes you save here apply to this browser only; resetting returns to the shared values. Initial example references are not measured results; replace them with experimental averages.</p>
        </div>
      </div>

      {loading && <p className="mt-4 animate-pulse text-xs font-semibold text-gray-400">Loading saved calibration settings from Firebase…</p>}
      {firebaseError && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{firebaseError}</p>}
      {feedback && (
        <p role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-xl px-3 py-2 text-xs font-semibold ${feedback.kind === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
          {feedback.message}
        </p>
      )}

      <div className="mt-5 space-y-3">
        {PROFILE_SECTIONS.map((section) => (
          <ReferenceSection
            key={section.id}
            {...section}
            profile={draft[section.id]}
            editing={editing[section.id] === true}
            onEdit={(id, nextEditing) => {
              if (nextEditing) {
                setDraft((current) => ({ ...current, [id]: saved[id] }));
              } else {
                setDraft((current) => ({ ...current, [id]: saved[id] }));
              }
              setEditing((current) => ({ ...current, [id]: nextEditing }));
            }}
            onFieldChange={updateProfileField}
            onSave={(id) => saveProfile(id, draft[id], draft[id].source === 'capture' ? 'capture' : 'manual')}
            onReset={(id) => resetProfile(id)}
            onCapture={captureStart}
            captureSeconds={saved.detection.captureSeconds}
            captureTarget={captureTarget}
            captureCount={captureCount}
            minimumValidReadings={saved.detection.minimumValidReadings}
            connected={connected}
            saving={loading}
          />
        ))}
      </div>

      <details open className="group mt-3 rounded-2xl border border-gray-100 bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4">
          <span>
            <span className="block text-sm font-extrabold text-[#123C2D]">Detection Configuration</span>
            <span className="mt-1 block text-xs text-gray-500">Controls for the calibration-based live assessment.</span>
          </span>
          <ChevronDown className="h-4 w-4 text-gray-400 transition group-open:rotate-180" />
        </summary>
        <div className="border-t border-gray-100 p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <ConfigurationInput label="Detection sensitivity" value={draft.detection.sensitivity} min={0.5} max={2} step={0.1}
              help="0.5–2. Higher sensitivity makes the uncertainty band narrower."
              onChange={(value) => updateDetection('sensitivity', value)} disabled={configurationDisabled} />
            <ConfigurationInput label="Readings used for averaging" value={draft.detection.averagingCount} min={1} max={100} step={1}
              help="Uses the most recent complete Firebase sensor samples."
              onChange={(value) => updateDetection('averagingCount', value)} disabled={configurationDisabled} />
            <ConfigurationInput label="Minimum valid readings" value={draft.detection.minimumValidReadings} min={1} max={100} step={1}
              help="Classification remains UNCERTAIN until this count is available."
              onChange={(value) => updateDetection('minimumValidReadings', value)} disabled={configurationDisabled} />
            <ConfigurationInput label="Uncertain detection threshold" value={draft.detection.uncertainThreshold} min={0.01} max={1} step={0.01}
              help="Normalized distance margin; 0.01–1."
              onChange={(value) => updateDetection('uncertainThreshold', value)} disabled={configurationDisabled} />
            <label className="block">
              <span className="text-xs font-bold text-gray-600">Live capture window</span>
              <select value={draft.detection.captureSeconds} disabled={configurationDisabled}
                onChange={(event) => updateDetection('captureSeconds', Number(event.target.value))}
                className="mt-1 w-full rounded-xl bg-gray-50 px-3 py-2.5 text-sm font-bold text-[#123C2D] ring-1 ring-gray-100 focus:ring-emerald-300">
                <option value={30}>30 seconds</option>
                <option value={45}>45 seconds</option>
                <option value={60}>60 seconds</option>
              </select>
              <span className="mt-1 block text-[10px] text-gray-400">Saved in this browser with detection settings.</span>
            </label>
          </div>
          {detectionError && <p className="mt-3 text-xs font-semibold text-red-600">{detectionError}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => {
              if (configurationEditing) {
                setDraft((current) => ({ ...current, detection: saved.detection }));
              }
              setConfigurationEditing((current) => !current);
            }} disabled={loading}
              className="rounded-full bg-white px-3.5 py-2 text-[11px] font-bold text-[#123C2D] ring-1 ring-black/10 hover:bg-emerald-50">
              {configurationEditing ? 'Cancel Editing' : 'Edit Configuration'}
            </button>
            <button type="button" onClick={() => saveDetection()} disabled={!configurationEditing || detectionError !== null}
              className="flex items-center gap-1.5 rounded-full bg-[#123C2D] px-3.5 py-2 text-[11px] font-bold text-white hover:bg-[#1B6B4A] disabled:cursor-not-allowed disabled:opacity-40">
              <Save className="h-3.5 w-3.5" /> Save Configuration
            </button>
            {localNodes.includes('detection') && (
              <button type="button" onClick={resetDetection}
                className="flex items-center gap-1.5 rounded-full bg-gray-50 px-3.5 py-2 text-[11px] font-bold text-gray-600 ring-1 ring-gray-100 hover:bg-gray-100">
                <RotateCcw className="h-3.5 w-3.5" /> Reset Configuration
              </button>
            )}
            <span className="text-[10px] text-gray-400">Last saved: {formattedDate(saved.detection.savedAt)}</span>
          </div>
        </div>
      </details>

      <details open className="group mt-3 rounded-2xl border border-gray-100 bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4">
          <span>
            <span className="block text-sm font-extrabold text-[#123C2D]">Calibration Status</span>
            <span className="mt-1 block text-xs text-gray-500">{calibratedCount} of 3 reference profiles are complete. Initial example profiles are not experimental calibration data.</span>
          </span>
          <ChevronDown className="h-4 w-4 text-gray-400 transition group-open:rotate-180" />
        </summary>
        <div className="border-t border-gray-100 p-4">
          <div className="grid gap-2 sm:grid-cols-3">
            {PROFILE_SECTIONS.map(({ id, title }) => (
              <div key={id} className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs font-bold text-[#123C2D]">{title}</p>
                <p className={`mt-1 text-[10px] font-bold ${saved[id].source === 'example' ? 'text-blue-600' : profileReady(saved[id]) ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {saved[id].source === 'example' ? 'INITIAL EXAMPLE' : profileReady(saved[id]) ? 'CALIBRATED' : 'INCOMPLETE'}
                </p>
                <p className="mt-1 text-[10px] text-gray-400">
                  Last calibration: {saved[id].source === 'example' ? 'Not calibrated · example only' : formattedDate(saved[id].calibratedAt)}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-gray-50 p-4">
            {!assessment && firebaseError ? (
              <p className="text-xs font-semibold text-gray-500">
                Calibration-based assessment is paused until Firebase references are readable. See the error above for details.
              </p>
            ) : assessment && (
              <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#123C2D]">Calibration-based live assessment</p>
              <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold ${assessment.verdict === 'FRESH' ? 'bg-emerald-50 text-emerald-700' : assessment.verdict === 'SPOILED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                {assessment.verdict}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-gray-500">{assessment.reason}</p>
            {assessment.averaged && (
              <p className="mt-1 text-[10px] text-gray-400">Using {assessment.readingsUsed} recent valid Firebase readings; room-air proximity returns NO VEGETABLE DETECTED.</p>
            )}
            <p className="mt-2 text-[10px] text-gray-400">
              This reference-based assessment uses Firebase sensor values and never changes sensor data. It is an experimental prototype, not a food-safety guarantee.
            </p>
              </>
            )}
          </div>
        </div>
      </details>
    </Card>
  );
}
