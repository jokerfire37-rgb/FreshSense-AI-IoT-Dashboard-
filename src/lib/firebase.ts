import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
  type Unsubscribe as AuthUnsubscribe,
} from 'firebase/auth';
import { getDatabase, ref, onValue, set, type Database, type Unsubscribe } from 'firebase/database';
import type { ScanRecord, SensorReading } from '../types';
import type { CalibrationSettings } from './calibration';
import { parseCalibrationSettings } from './calibration';
import { explainFirebaseError, parseHistory, parseLiveReading } from './sensorData';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
};

const isConfiguredValue = (value: string) => Boolean(value.trim()) && !/your-|xxxxxxxx/i.test(value);

export const isFirebaseConfigured = isConfiguredValue(firebaseConfig.databaseURL)
  && isConfiguredValue(firebaseConfig.apiKey);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Database | null = null;

function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase configuration is missing. Set the VITE_FIREBASE_* values to connect.');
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

function getAuthClient(): Auth {
  if (!auth) auth = getAuth(getFirebaseApp());
  return auth;
}

function requireAuthenticatedUser(): void {
  const user = getAuthClient().currentUser;
  if (!user || user.isAnonymous) {
    throw new Error('Sign in with an authorized Firebase email/password account to access the database.');
  }
}

function explainAuthError(error: unknown): Error {
  const candidate = error as { code?: string; message?: string };
  const code = candidate?.code?.toLowerCase() ?? '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return new Error('Email or password is incorrect.');
  }
  if (code.includes('invalid-email')) return new Error('Enter a valid email address.');
  if (code.includes('user-disabled')) return new Error('This Firebase account has been disabled.');
  if (code.includes('too-many-requests')) return new Error('Too many sign-in attempts. Wait a while and try again.');
  if (code.includes('network-request-failed')) return new Error('Unable to reach Firebase Authentication. Check the network connection.');
  if (code.includes('operation-not-allowed')) {
    return new Error('Email/Password sign-in is disabled. Enable the Email/Password provider in Firebase Authentication.');
  }
  return new Error(`Firebase Authentication error: ${candidate?.message ?? String(error)}`);
}

export function subscribeFirebaseAuth(
  onUser: (user: User | null) => void,
  onError: (error: Error) => void,
): AuthUnsubscribe {
  try {
    return onAuthStateChanged(
      getAuthClient(),
      (user) => onUser(user && !user.isAnonymous ? user : null),
      (error) => onError(explainAuthError(error)),
    );
  } catch (error: unknown) {
    onError(explainAuthError(error));
    return () => {};
  }
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  try {
    const credential = await signInWithEmailAndPassword(getAuthClient(), email.trim(), password);
    return credential.user;
  } catch (error: unknown) {
    throw explainAuthError(error);
  }
}

export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(getAuthClient());
  } catch (error: unknown) {
    throw explainAuthError(error);
  }
}

export function subscribeLiveReadings(
  onData: (r: SensorReading | null) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  let unsubscribe: Unsubscribe = () => {};

  try {
    requireAuthenticatedUser();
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
    requireAuthenticatedUser();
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
    requireAuthenticatedUser();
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

export async function saveCalibrationNode<K extends keyof CalibrationSettings>(
  node: K,
  value: CalibrationSettings[K],
): Promise<void> {
  try {
    requireAuthenticatedUser();
    await set(ref(getDb(), `vegetable_calibration/${node}`), value);
  } catch (error: unknown) {
    throw explainFirebaseError(error, 'vegetable_calibration', 'write');
  }
}
