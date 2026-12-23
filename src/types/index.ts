export type Classification = 'FRESH' | 'MODERATE' | 'POSSIBLY_SPOILING' | 'SPOILED' | 'NOT_TESTED' | 'NO_VEGETABLE_DETECTED' | 'INCONCLUSIVE';
export type SensorConnectionStatus = 'waiting' | 'error' | 'offline' | 'stale' | 'unknown' | 'online' | 'demo';
export type DataMode = 'live' | 'demo';
export type VegetableId = 'tomato' | 'potato' | 'onion' | 'beetroot' | 'carrot' | 'cabbage';
export type SensorKey = 'MQ2' | 'MQ3' | 'MQ4';

export interface SensorReading {
  MQ2: number | null;
  MQ3: number | null;
  MQ4: number | null;
  temperature: number | null;
  humidity: number | null;
  timestamp: number | null;
  device_status?: string | boolean | number;
  vegetable?: string | null;
  freshness_score?: number | null;
  freshness_status?: Classification | null;
}

export interface SensorSample extends SensorReading {
  t: number;
}

export interface ReferenceReadings {
  MQ2: number;
  MQ3: number;
  MQ4: number;
  temperature: number;
  humidity: number;
}

export interface VegetableProfile {
  id: VegetableId;
  name: string;
  emoji: string;
  color: string;
  calibrated: boolean;
  freshRef: ReferenceReadings | null;
  spoiledRef: ReferenceReadings | null;
  warningThreshold: number; // freshness score below this = warning
  spoiledThreshold: number; // freshness score below this = spoiled
  weights: { MQ2: number; MQ3: number; MQ4: number; env: number };
  confidence: number; // 0-100
  lastCalibration: string | null;
  sampleCount: number;
  notes: string;
}

export interface DetectionResult {
  classification: Classification;
  freshnessScore: number | null;
  confidence: number;
  sensorScores: Record<SensorKey, number | null>;
  deviations: Record<SensorKey, number | null>;
  envScore: number | null;
  valid: boolean;
  reasons: string[];
  missingSensors: string[];
  stable: boolean;
  sampleCount: number;
  averaged: ReferenceReadings | null;
}

export interface ScanRecord {
  scan_id: string;
  data_source: 'firebase';
  vegetable_type: VegetableId | 'unknown';
  vegetable_name?: string | null;
  MQ2: number | null;
  MQ3: number | null;
  MQ4: number | null;
  temperature: number | null;
  humidity: number | null;
  freshness_score: number | null;
  classification: Classification | null;
  confidence: number | null;
  timestamp: number | null;
}

export interface AppSettings {
  stabilizationSeconds: number;
  minSamples: number;
  sensitivity: number; // 0.5 - 2
  weights: { MQ2: number; MQ3: number; MQ4: number; env: number };
  firebaseUrl: string;
}

export type PageId = 'dashboard' | 'live' | 'analytics' | 'history' | 'settings' | 'detail';
