import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Logo } from './Layout';
import { Card } from './ui';

export function FirebaseSignIn({
  onSignIn, authError,
}: {
  onSignIn: (email: string, password: string) => Promise<User>;
  authError: string | null;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await onSignIn(email.trim(), password);
    } catch (error: unknown) {
      setFormError(error instanceof Error ? error.message : 'Unable to sign in to Firebase.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F5] px-4 py-10">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <Logo />
        <h1 className="mt-8 text-2xl font-extrabold tracking-tight text-[#123C2D]">Sign in to FreshSense AI</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          Sign in with an existing Firebase Email/Password account to access live readings, history, and calibration references.
        </p>
        {(formError || authError) && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-semibold leading-relaxed text-red-700 ring-1 ring-red-200">
            {formError ?? authError}
          </p>
        )}
        <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-xs font-bold text-gray-600">Email</span>
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-xl bg-gray-50 px-4 py-3 text-sm font-semibold text-[#123C2D] outline-none ring-1 ring-gray-100 focus:ring-emerald-300"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-600">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-xl bg-gray-50 px-4 py-3 text-sm font-semibold text-[#123C2D] outline-none ring-1 ring-gray-100 focus:ring-emerald-300"
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center rounded-full bg-[#123C2D] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/20 transition hover:bg-[#1B6B4A] disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <p className="mt-5 text-[11px] leading-relaxed text-gray-400">
          Sign-in only. Ask your Firebase project administrator to create or authorize your account; public account registration is disabled.
        </p>
      </Card>
    </main>
  );
}
