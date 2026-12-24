import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getDatabase, ref, onValue, type Database, type Unsubscribe } from 'firebase/database';
import type { ScanRecord, SensorReading } from '../types';
import type { CalibrationSettings } from './calibration';
import { parseCalibrationSettings } from './calibration';
import { explainFirebaseError, parseHistory, parseLiveReading } from './sensorData';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
};

const isConfiguredValue = (value: string) => Boolean(value.trim()) && !/your[-_]|xxxxxxxx/i.test(value);

// Public Realtime Database reads only need the database URL.
export const isFirebaseConfigured = isConfiguredValue(firebaseConfig.databaseURL);

let app: FirebaseApp | null = null;
let db: Database | null = null;

function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase configuration is missing. Set VITE_FIREBASE_DATABASE_URL to connect.');
  }
  if (!app) {
    app = getApps().find((existingApp) => existingApp.name === '[DEFAULT]')
      ?? initializeApp(firebaseConfig);
  }
  return app;
}

function getDb(): Database {
  if (!db) db = getDatabase(getFirebaseApp());
  if (!db) throw new Error('Firebase Realtime Database could not be initialized.');
  return db;
}

export function subscribeLiveReadings(
  onData: (r: SensorReading | null) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  let unsubscribe: Unsubscribe = () => {};

  try {
    const database = getDb();
    unsubscribe = onValue(
      ref(database, 'vegetable_monitor'),
      (snap) => {
        onData(parseLiveReading(snap.val()));
      },
      (error) => onError(explainFirebaseError(error, 'vegetable_monitor')),
    );
  } catch (error: unknown) {
    onError(explainFirebaseError(error, 'vegetable_monitor'));
  }

  return unsubscribe;
}

export function subscribeHistory(
  onData: (records: ScanRecord[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  let unsubscribe: Unsubscribe = () => {};

  try {
    const database = getDb();
    unsubscribe = onValue(
      ref(database, 'vegetable_monitor_history'),
      (snap) => {
        onData(parseHistory(snap.val()));
      },
      (error) => onError(explainFirebaseError(error, 'vegetable_monitor_history')),
    );
  } catch (error: unknown) {
    onError(explainFirebaseError(error, 'vegetable_monitor_history'));
  }

  return unsubscribe;
}

export function subscribeCalibrationSettings(
  onData: (settings: CalibrationSettings) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  let unsubscribe: Unsubscribe = () => {};

  try {
    const database = getDb();
    unsubscribe = onValue(
      ref(database, 'vegetable_calibration'),
      (snap) => onData(parseCalibrationSettings(snap.val())),
      (error) => onError(explainFirebaseError(error, 'vegetable_calibration')),
    );
  } catch (error: unknown) {
    onError(explainFirebaseError(error, 'vegetable_calibration'));
  }

  return unsubscribe;
}
