import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';

import type { Tables } from '@/lib/database.types';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

export type Profile = Tables<'profiles'>;

type SessionState = {
  /** True until we know who is logged in and have their profile. */
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  error?: string;
  retry: () => void;
};

const SessionContext = createContext<SessionState | null>(null);

/** Knows who is logged in, and loads their row from `profiles`. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>();
  const [result, setResult] = useState<{ userId: string; profile: Profile | null; error?: string }>();
  const userId = session?.user.id;

  useEffect(() => {
    // Runs once at the start with the saved login, then on every log in and log out
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const loadProfile = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    setResult({ userId, profile: data, error: error ? errorText(error) : undefined });
  }, [userId]);

  useEffect(() => {
    // The state update happens after the request finishes
    void loadProfile();
  }, [loadProfile]);

  // Ignore a profile that belongs to someone who has since logged out
  const current = result?.userId === userId ? result : undefined;

  return (
    <SessionContext
      value={{
        loading: session === undefined || (!!userId && !current),
        session: session ?? null,
        profile: (userId && current?.profile) || null,
        error: userId ? current?.error : undefined,
        retry: () => {
          setResult(undefined);
          void loadProfile();
        },
      }}>
      {children}
    </SessionContext>
  );
}

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

/** For screens that only open after log in, where the profile is always there. */
export function useProfile() {
  const { profile } = useSession();
  return profile;
}

export async function logOut() {
  // 'local' logs out this device only
  await supabase.auth.signOut({ scope: 'local' });
}
