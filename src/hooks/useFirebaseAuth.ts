import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithEmailPassword, signOutFirebase, subscribeFirebaseAuth } from '../lib/firebase';

export function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeFirebaseAuth(
    (nextUser) => {
      setUser(nextUser);
      setLoading(false);
      setError(null);
    },
    (authError) => {
      setLoading(false);
      setError(authError.message);
    },
  ), []);

  const signIn = useCallback((email: string, password: string) => (
    signInWithEmailPassword(email, password)
  ), []);
  const signOut = useCallback(() => signOutFirebase(), []);

  return { user, loading, error, signIn, signOut };
}
